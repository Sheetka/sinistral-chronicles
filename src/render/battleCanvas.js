// ARCHIVED (T0129): legacy 2D battle canvas renderer (replaced by src/render3d/battleBase.js).
// index.html no longer boots this file; the lightweight bases in src/render3d/
// (worldBase.js / battleBase.js) replaced it on the live 3D boot path. Kept on disk
// as the historical 2D renderer reference + for the legacy-art smoke coverage.
(function (RPG) {
  RPG.Render = RPG.Render || {};

  // (asset pass) PNG sprite overrides are drawn at 1.5x the legacy canvas grid
  // (D90) — battleCanvas sizes its dest rect from sprite.width / sprite.height,
  // so it divides by the density the Sprites module reports (1 for canvas art).
  function spriteDensity(sprite) {
    var S = RPG.Render.Sprites;
    return S && S.pixelDensity ? S.pixelDensity(sprite) : 1;
  }

  // Lufia II rear-view Canvas battle renderer with 2.5D Diorama depth pass
  // (soft background DOF, drifting light rays, parallax camera sway, blurred foreground leaves/stones)
  // and a clean, flat Debug View toggle.
  function BattleCanvasRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 960;
    this.height = 460;
    // HiDPI backing store (E20b): drawing stays in logical 960 x 460 units, the
    // backing store is multiplied by CanvasScale (D48/D69); plain size without it.
    var CS = RPG.Render.CanvasScale;
    if (CS) CS.apply(this.canvas, this.width, this.height);
    else { this.canvas.width = this.width; this.canvas.height = this.height; }

    this.renderMode = "diorama"; // "diorama" | "debug"
    this.time = 0;
    this.fps = 60;

    // Subtle parallax camera state + Darkest Dungeon combat impact/zoom state
    this.pointerX = 0; // -1..1
    this.pointerY = 0; // -1..1
    this.camX = 0;
    this.camY = 0;

    // Combat impact feel ("juice"): hit-stop, directional flinch/shake, flash, dramatic action zoom
    this.hitStop = 0;
    this.screenShake = 0;
    this.shakeMax = 1;
    this.shakeAmp = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.screenFlash = 0;
    this.screenFlashColor = "255, 255, 255";
    this.actionZoom = 1.0;
    this.targetActionZoom = 1.0;
    this.actionFocusX = this.width * 0.5;
    this.actionFocusY = this.height * 0.5;
    this.actionTimer = 0;
    this.actionSpotlight = 0;
    this.actionParticipants = {};

    this.unitAnims = {}; // { [unitId]: { offsetX, offsetY, flash, shake, pose, poseTimer, scalePop } }
    this.vfxList = [];
    this.impactParticles = [];
    this.floatTexts = [];
    this.bannerText = "";
    this.bannerTimer = 0;
    this.bannerIsIp = false;
    this.bannerIsRecruit = false;
    // B0002: the banner's top offset in logical px (the 2D twin shares the
    // 30 px default + battleUI's measured clearance hand-off).
    this.bannerTop = 30;

    this.hoveredUnitId = null;
    this.targetCandidateIds = [];
    this.selectedTargetIds = [];

    this._lastUnitRects = {}; // Screen-space hit-testing rects
    // Battle hit-test hotfix (v0.7.13-alpha.004): this frame's camera transform as
    // screen = logical * z + d, written by render() and inverted by toLogicalPoint().
    this._viewT = { z: 1, dx: 0, dy: 0 };
    this._bgCache = {};
    this._midCache = {};
    this._fgCache = {};
    this._motes = this._initMotes(30);
  }

  BattleCanvasRenderer.prototype._initMotes = function (count) {
    var list = [];
    for (var i = 0; i < count; i++) {
      var seed = (i + 1) * 9301 + 49297;
      var r1 = ((seed * 17) % 1000) / 1000;
      var r2 = ((seed * 31) % 1000) / 1000;
      var r3 = ((seed * 47) % 1000) / 1000;
      var r4 = ((seed * 73) % 1000) / 1000;
      list.push({
        x: r1 * this.width,
        y: r2 * this.height,
        size: 1.4 + r3 * 2.8,
        speedX: (r4 - 0.5) * 14,
        speedY: -(6 + r3 * 14),
        phase: r1 * Math.PI * 2,
        depth: 0.4 + r2 * 1.1
      });
    }
    return list;
  };

  BattleCanvasRenderer.prototype.setRenderMode = function (mode) {
    this.renderMode = mode === "debug" ? "debug" : "diorama";
    if (this.renderMode === "debug") {
      this.camX = 0;
      this.camY = 0;
      this.actionZoom = 1.0;
      this.targetActionZoom = 1.0;
      // Battle hit-test hotfix (v0.7.13-alpha.004): no stale focus pan across modes.
      this.actionFocusX = this.width * 0.5;
      this.actionFocusY = this.height * 0.5;
    }
  };

  BattleCanvasRenderer.prototype.setPointerNormalized = function (nx, ny) {
    this.pointerX = Math.max(-1, Math.min(1, nx || 0));
    this.pointerY = Math.max(-1, Math.min(1, ny || 0));
  };

  BattleCanvasRenderer.prototype.resetEffects = function () {
    this.unitAnims = {};
    this.vfxList = [];
    this.impactParticles = [];
    this.floatTexts = [];
    this.bannerText = "";
    this.bannerTimer = 0;
    this.bannerIsIp = false;
    this.bannerIsRecruit = false;
    this.hitStop = 0;
    this.screenShake = 0;
    this.screenFlash = 0;
    this.actionZoom = 1.0;
    this.targetActionZoom = 1.0;
    // Battle hit-test hotfix (v0.7.13-alpha.004): never carry a focus pan between battles.
    this.actionFocusX = this.width * 0.5;
    this.actionFocusY = this.height * 0.5;
    this.actionTimer = 0;
    this.actionSpotlight = 0;
    this.actionParticipants = {};
  };

  BattleCanvasRenderer.prototype.setTargetState = function (candidateIds, selectedIds) {
    this.targetCandidateIds = candidateIds || [];
    this.selectedTargetIds = selectedIds || [];
  };

  // Battle hit-test hotfix (v0.7.13-alpha.004): undo the frame's camera transform
  // (action zoom + focus pan + shake) so a click lands in the same logical space
  // the hit rects live in.
  BattleCanvasRenderer.prototype.toLogicalPoint = function (canvasX, canvasY) {
    var t = this._viewT || { z: 1, dx: 0, dy: 0 };
    var z = t.z || 1;
    return { x: (canvasX - t.dx) / z, y: (canvasY - t.dy) / z };
  };

  BattleCanvasRenderer.prototype.getUnitAtPoint = function (canvasX, canvasY) {
    var pt = this.toLogicalPoint(canvasX, canvasY);
    var ids = Object.keys(this._lastUnitRects);
    var bestId = null;
    var bestDist = Infinity;
    for (var i = 0; i < ids.length; i++) {
      var r = this._lastUnitRects[ids[i]];
      if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
        // Overlapping rects: the unit whose centre is nearest the pointer wins.
        var ddx = pt.x - (r.x + r.w / 2);
        var ddy = pt.y - (r.y + r.h / 2);
        var dist = ddx * ddx + ddy * ddy;
        if (dist < bestDist) {
          bestDist = dist;
          bestId = ids[i];
        }
      }
    }
    return bestId;
  };

  BattleCanvasRenderer.prototype._spawnImpactParticles = function (x, y, element, count, power) {
    var paletteMap = {
      fire: ["#fef08a", "#fb923c", "#dc2626"],
      ice: ["#e0f2fe", "#7dd3fc", "#0284c7"],
      lightning: ["#fef9c3", "#facc15", "#38bdf8"],
      poison: ["#d9f99d", "#84cc16", "#7e22ce"],
      holy: ["#fef3c7", "#fde047", "#4ade80"],
      physical: ["#f8fafc", "#cbd5e1", "#dc2626"]
    };
    var cols = paletteMap[element] || paletteMap.physical;
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = (75 + Math.random() * 195) * (power || 1);
      this.impactParticles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: (2 + Math.random() * 3.5) * (power > 1.2 ? 1.25 : 1),
        color: cols[i % cols.length],
        age: 0,
        duration: 0.3 + Math.random() * 0.28
      });
    }
  };

  BattleCanvasRenderer.prototype.triggerEvent = function (ev, engine) {
    if (!ev) return;

    if (ev.type === "announce") {
      this.bannerText = ev.text;
      this.bannerTimer = 1.85;
      this.bannerIsIp = !!ev.isIp;
      this.bannerIsRecruit = !!ev.isRecruit;
    } else if (ev.type === "lunge") {
      var u = engine.getUnit(ev.unitId);
      if (u) {
        var anim = this._ensureAnim(ev.unitId);
        var isCast = ev.pose === "cast";
        // Darkest Dungeon style dramatic lunge & attack/cast stance!
        var dirX = u.side === "hero" ? 1 : -1;
        var dirY = u.side === "hero" ? -1 : 1;
        anim.offsetX = dirX * (isCast ? 24 : 52);
        anim.offsetY = dirY * (isCast ? 14 : 32);
        anim.pose = isCast ? "cast" : "attack";
        anim.poseTimer = isCast ? 0.56 : 0.48;
        anim.scalePop = isCast ? 1.09 : 1.16;

        // Dramatic action camera punch-in & Darkest Dungeon spotlight contrast
        var uPos = this.getUnitPosition(engine, ev.unitId);
        var tPos = ev.targetId ? this.getUnitPosition(engine, ev.targetId) : null;
        if (uPos && this.renderMode !== "debug") {
          this.targetActionZoom = ev.isIp ? 1.11 : 1.075;
          this.actionFocusX = tPos ? (uPos.x * 0.45 + tPos.x * 0.55) : uPos.x;
          this.actionFocusY = tPos ? (uPos.y * 0.45 + tPos.y * 0.55) : uPos.y;
          this.actionTimer = 0.52;
          this.actionParticipants = {};
          this.actionParticipants[ev.unitId] = true;
          if (ev.targetId) this.actionParticipants[ev.targetId] = true;
        }
      }
    } else if (ev.type === "vfx") {
      var targets = ev.targetIds || [];
      var casterPos = ev.casterId ? this.getUnitPosition(engine, ev.casterId) : null;
      if (ev.isMagic && casterPos) {
        // Dedicated arcane summoning circle beneath caster when casting magic!
        this.vfxList.push({
          effect: "cast_circle",
          element: ev.effect || "holy",
          x: casterPos.x,
          y: casterPos.y + 34,
          age: 0,
          duration: 0.52,
          isIp: !!ev.isIp
        });
      }
      for (var i = 0; i < targets.length; i++) {
        this.actionParticipants[targets[i]] = true;
        var pos = this.getUnitPosition(engine, targets[i]);
        if (pos) {
          this.vfxList.push({
            effect: ev.effect || "physical",
            x: pos.x,
            y: pos.y,
            fromX: casterPos ? casterPos.x : pos.x - 90,
            fromY: casterPos ? casterPos.y : pos.y + 70,
            age: 0,
            duration: ev.effect === "recruit_success" || ev.effect === "catch_success" ? 0.85 : ev.effect === "catch" ? 0.55 : ev.isIp ? 0.65 : ev.isMagic ? 0.56 : 0.42,
            isIp: !!ev.isIp,
            isMagic: !!ev.isMagic
          });
        }
      }
    } else if (ev.type === "damage") {
      var dAnim = this._ensureAnim(ev.targetId);
      var targetUnit = engine.getUnit(ev.targetId);
      var isCrit = !!ev.isCrit;
      var isWeak = ev.affinity === "weak";

      // Target flinch / knockback recoil pose!
      var knockDirX = targetUnit && targetUnit.side === "enemy" ? 1 : -1;
      var knockDirY = targetUnit && targetUnit.side === "enemy" ? -1 : 1;
      dAnim.flash = isCrit ? 0.38 : 0.26;
      dAnim.shake = isCrit ? 0.46 : 0.3;
      dAnim.pose = "hit";
      dAnim.poseTimer = isCrit ? 0.44 : 0.3;
      dAnim.offsetX += knockDirX * (isCrit ? 26 : isWeak ? 18 : 12);
      dAnim.offsetY += knockDirY * (isCrit ? 12 : 7);

      // VISCERAL SCREEN IMPACT: Hit-Stop Freeze + Directional Screen Flinch/Shake + Edge Flash!
      if (isCrit) {
        this.hitStop = 0.095; // Heavy Darkest Dungeon crit freeze-frame!
        this.screenShake = 0.44;
        this.shakeMax = 0.44;
        this.shakeAmp = 21;
        this.shakeDirX = knockDirX * 12;
        this.shakeDirY = knockDirY * 8;
        this.screenFlash = 0.32;
        this.screenFlashColor = "239, 68, 68";
        this.targetActionZoom = 1.13;
        this.actionTimer = Math.max(this.actionTimer, 0.52);
      } else if (isWeak) {
        this.hitStop = 0.055;
        this.screenShake = 0.32;
        this.shakeMax = 0.32;
        this.shakeAmp = 13;
        this.shakeDirX = knockDirX * 7;
        this.shakeDirY = knockDirY * 5;
        this.screenFlash = 0.2;
        this.screenFlashColor = "245, 158, 11";
      } else {
        this.hitStop = 0.028;
        this.screenShake = 0.2;
        this.shakeMax = 0.2;
        this.shakeAmp = 7;
        this.shakeDirX = knockDirX * 4;
        this.shakeDirY = knockDirY * 3;
      }

      var dPos = this.getUnitPosition(engine, ev.targetId);
      if (dPos) {
        this._spawnImpactParticles(dPos.x, dPos.y, ev.element || "physical", isCrit ? 26 : isWeak ? 16 : 10, isCrit ? 1.45 : 1.0);
        if (isCrit) {
          this.vfxList.push({
            effect: "crit_burst",
            x: dPos.x,
            y: dPos.y,
            age: 0,
            duration: 0.42,
            isIp: true
          });
        }
        var prefix = ev.label ? ev.label + " " : "-";
        var sub = isCrit
          ? (isWeak ? "CRITICAL WEAK!" : "CRITICAL STRIKE!")
          : isWeak ? "WEAK!" : ev.affinity === "resist" ? "RESIST" : "";
        this.floatTexts.push({
          text: prefix + ev.amount,
          subtext: sub,
          color: isCrit ? "#fde047" : (ev.color || "#f8fafc"),
          isCrit: isCrit,
          isWeak: isWeak,
          x: dPos.x + (Math.random() * 14 - 7),
          y: dPos.y - 42,
          age: 0,
          duration: isCrit ? 1.35 : 1.08
        });
      }
    } else if (ev.type === "float_text") {
      var fPos = this.getUnitPosition(engine, ev.targetId);
      if (fPos) {
        this.floatTexts.push({
          text: ev.text,
          subtext: ev.subtext || "",
          color: ev.color || "#f8fafc",
          x: fPos.x,
          y: fPos.y - 48,
          age: 0,
          duration: 1.15
        });
      }
    } else if (ev.type === "ip_gain") {
      var ipPos = this.getUnitPosition(engine, ev.targetId);
      if (ipPos && ev.amount > 0) {
        this.floatTexts.push({
          text: "+" + ev.amount + " IP",
          subtext: "",
          color: "#d4af63",
          x: ipPos.x + 24,
          y: ipPos.y - 18,
          age: 0,
          duration: 0.9
        });
      }
    }
  };

  BattleCanvasRenderer.prototype._ensureAnim = function (unitId) {
    if (!this.unitAnims[unitId]) {
      this.unitAnims[unitId] = { offsetX: 0, offsetY: 0, flash: 0, shake: 0, pose: "idle", poseTimer: 0, scalePop: 1.0 };
    }
    return this.unitAnims[unitId];
  };

  BattleCanvasRenderer.prototype.getUnitPosition = function (engine, unitId) {
    var unit = engine.getUnit(unitId);
    if (!unit) return null;

    if (unit.side === "enemy") {
      // Enemy party anchored top-right in a clean diagonal tactical spread
      var enemies = engine.getEnemies();
      var count = enemies.length;
      var spacingX = count <= 2 ? 156 : 134;
      var rightEdge = this.width - 115;
      var startX = rightEdge - (count - 1) * spacingX;
      var x = startX + unit.slotIndex * spacingX;
      var y = unit.isBoss
        ? 154
        : 162 + unit.slotIndex * 22;
      return { x: x, y: y };
    } else {
      // Hero party anchored bottom-left in a clean diagonal tactical spread
      // (up to 5 slots: 4 heroes + the companion monster in the last slot)
      var heroes = engine.getHeroes();
      var hCount = heroes.length;
      var hSpacingX = hCount >= 5 ? 98 : hCount <= 2 ? 132 : 112;
      var hStartX = hCount >= 5 ? 92 : 104;
      var hx = hStartX + unit.slotIndex * hSpacingX;
      var hy = 314 + unit.slotIndex * 20;
      return { x: hx, y: hy };
    }
  };

  BattleCanvasRenderer.prototype.update = function (dt) {
    if (dt > 0) {
      this.fps = Math.round(this.fps * 0.9 + (1 / dt) * 0.1);
    }

    // Hit-stop briefly freezes motion right on impact so critical hits punch hard!
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      if (this.screenFlash > 0) this.screenFlash = Math.max(0, this.screenFlash - dt * 0.6);
      return;
    }

    this.time += dt;

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt);
    }
    if (this.screenFlash > 0) {
      this.screenFlash = Math.max(0, this.screenFlash - dt);
    }

    if (this.actionTimer > 0) {
      this.actionTimer = Math.max(0, this.actionTimer - dt);
      this.actionSpotlight = Math.min(1, this.actionSpotlight + dt * 7);
    } else {
      this.targetActionZoom = 1.0;
      this.actionSpotlight = Math.max(0, this.actionSpotlight - dt * 4.5);
      if (this.actionSpotlight <= 0.01) this.actionParticipants = {};
      // Battle hit-test hotfix (v0.7.13-alpha.004): the action zoom eased home but the
      // focus never did, leaving the whole frame parked at the last attacker's pan.
      var focusEase = 1 - Math.exp(-dt * 11);
      this.actionFocusX += (this.width * 0.5 - this.actionFocusX) * focusEase;
      this.actionFocusY += (this.height * 0.5 - this.actionFocusY) * focusEase;
      if (Math.abs(this.actionFocusX - this.width * 0.5) < 0.05) this.actionFocusX = this.width * 0.5;
      if (Math.abs(this.actionFocusY - this.height * 0.5) < 0.05) this.actionFocusY = this.height * 0.5;
    }

    var zoomEase = 1 - Math.exp(-dt * 11);
    this.actionZoom += (this.targetActionZoom - this.actionZoom) * zoomEase;

    if (this.renderMode === "diorama") {
      var targetX = Math.sin(this.time * 0.52) * 8 + this.pointerX * 14;
      var targetY = Math.cos(this.time * 0.37) * 2.8 + this.pointerY * 5;
      var ease = 1 - Math.exp(-dt * 4.5);
      this.camX += (targetX - this.camX) * ease;
      this.camY += (targetY - this.camY) * ease;
    } else {
      this.camX = 0;
      this.camY = 0;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    }

    var self = this;
    Object.keys(this.unitAnims).forEach(function (id) {
      var a = self.unitAnims[id];
      a.offsetX *= Math.pow(0.002, dt);
      a.offsetY *= Math.pow(0.002, dt);
      if (Math.abs(a.offsetX) < 0.4) a.offsetX = 0;
      if (Math.abs(a.offsetY) < 0.4) a.offsetY = 0;
      a.flash = Math.max(0, a.flash - dt);
      a.shake = Math.max(0, a.shake - dt);
      a.scalePop += (1.0 - a.scalePop) * (1 - Math.exp(-dt * 9));
      if (a.poseTimer > 0) {
        a.poseTimer = Math.max(0, a.poseTimer - dt);
        if (a.poseTimer <= 0) a.pose = "idle";
      }
    });

    this.vfxList = this.vfxList.filter(function (v) {
      v.age += dt;
      return v.age < v.duration;
    });

    this.impactParticles = this.impactParticles.filter(function (pt) {
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 380 * dt; // Gravity on sparks/splinters
      pt.vx *= Math.pow(0.18, dt);
      return pt.age < pt.duration;
    });

    this.floatTexts = this.floatTexts.filter(function (ft) {
      ft.age += dt;
      ft.y -= dt * (ft.isCrit ? 42 : 34);
      return ft.age < ft.duration;
    });

    for (var m = 0; m < this._motes.length; m++) {
      var mote = this._motes[m];
      mote.x += (mote.speedX + Math.sin(this.time * 0.9 + mote.phase) * 8) * dt;
      mote.y += mote.speedY * dt;
      if (mote.y < -12) {
        mote.y = this.height + 12;
        mote.x = ((mote.x + 137) % this.width + this.width) % this.width;
      }
      if (mote.x < -16) mote.x = this.width + 16;
      if (mote.x > this.width + 16) mote.x = -16;
    }
  };

  BattleCanvasRenderer.prototype.render = function (engine) {
    var ctx = this.ctx;
    var theme = (engine.encounter && engine.encounter.theme) || "meadow";
    var isDebug = this.renderMode === "debug";

    // E20b: pre-scale the context so the whole frame draws in logical 960 x 460 units (D69).
    if (RPG.Render.CanvasScale) RPG.Render.CanvasScale.applyTransform(ctx);
    ctx.clearRect(0, 0, this.width, this.height);
    this._lastUnitRects = {};

    // Compute directional screen flinch + damped camera shake + Darkest Dungeon action zoom!
    var shakeOffsetX = 0;
    var shakeOffsetY = 0;
    if (this.screenShake > 0) {
      var sr = this.screenShake / Math.max(0.01, this.shakeMax);
      var env = sr * sr;
      shakeOffsetX = Math.sin(this.time * 95) * this.shakeAmp * env + this.shakeDirX * env;
      shakeOffsetY = Math.cos(this.time * 112) * (this.shakeAmp * 0.72) * env + this.shakeDirY * env;
    }

    ctx.save();
    if (!isDebug) {
      var z = this.actionZoom;
      var fx = this.width * 0.5 + (this.actionFocusX - this.width * 0.5) * 0.45;
      var fy = this.height * 0.5 + (this.actionFocusY - this.height * 0.5) * 0.45;
      ctx.translate(this.width * 0.5 + shakeOffsetX, this.height * 0.5 + shakeOffsetY);
      ctx.scale(z, z);
      ctx.translate(-fx, -fy);
      // Battle hit-test hotfix (v0.7.13-alpha.004): remember this frame's camera so
      // getUnitAtPoint() can undo it on the click (screen = logical * z + d).
      this._viewT = {
        z: z,
        dx: this.width * 0.5 + shakeOffsetX - fx * z,
        dy: this.height * 0.5 + shakeOffsetY - fy * z
      };
    } else if (this.screenShake > 0) {
      ctx.translate(shakeOffsetX, shakeOffsetY);
      this._viewT = { z: 1, dx: shakeOffsetX, dy: shakeOffsetY };
    } else {
      this._viewT = { z: 1, dx: 0, dy: 0 };
    }

    if (isDebug) {
      this._drawFlatDebugBackdrop(ctx, theme);
    } else {
      this._drawDioramaBackdrop(ctx, theme);
      this._drawLightRays(ctx, theme, 0.55);
      this._drawAmbientMotes(ctx, theme, false);
    }

    // Darkest Dungeon dramatic spotlight darkening during attacks/spells
    if (!isDebug && this.actionSpotlight > 0.02) {
      ctx.fillStyle = "rgba(4, 5, 10, " + (this.actionSpotlight * 0.46).toFixed(3) + ")";
      ctx.fillRect(-40, -40, this.width + 80, this.height + 80);
    }

    // Draw arcane ground casting circles underneath units first
    for (var vc = 0; vc < this.vfxList.length; vc++) {
      if (this.vfxList[vc].effect === "cast_circle") {
        this._drawVfx(ctx, this.vfxList[vc]);
      }
    }

    // Draw enemies (upper right diagonal spread)
    var enemies = engine.getEnemies();
    for (var i = 0; i < enemies.length; i++) {
      this._drawEnemy(ctx, engine, enemies[i], isDebug);
    }

    // Draw heroes (lower left diagonal spread - rear-view formation)
    var heroes = engine.getHeroes();
    for (var j = 0; j < heroes.length; j++) {
      this._drawHero(ctx, engine, heroes[j], isDebug);
    }

    // Draw foreground spell & weapon slash VFX
    for (var v = 0; v < this.vfxList.length; v++) {
      if (this.vfxList[v].effect !== "cast_circle") {
        this._drawVfx(ctx, this.vfxList[v]);
      }
    }

    // Draw flying impact sparks, embers & frost splinters
    this._drawImpactParticles(ctx);

    // Foreground diorama depth pass (blurred leaves/stones + foreground motes + gothic vignette)
    if (!isDebug) {
      this._drawAmbientMotes(ctx, theme, true);
      this._drawDioramaForeground(ctx, theme);
      this._drawSoftVignette(ctx);
    }

    ctx.restore();

    // Screen-space impact flash overlay (red/gold/white rim flash on crits & weakness strikes)
    if (this.screenFlash > 0) {
      var fAlpha = Math.min(0.42, this.screenFlash * 1.15);
      var fg = ctx.createRadialGradient(
        this.width * 0.5, this.height * 0.5, this.height * 0.18,
        this.width * 0.5, this.height * 0.5, this.width * 0.65
      );
      fg.addColorStop(0, "rgba(" + this.screenFlashColor + ", " + (fAlpha * 0.35).toFixed(3) + ")");
      fg.addColorStop(1, "rgba(" + this.screenFlashColor + ", " + fAlpha.toFixed(3) + ")");
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Draw floating numbers / CRITICAL callouts razor-sharp in screen space
    for (var f = 0; f < this.floatTexts.length; f++) {
      this._drawFloatText(ctx, this.floatTexts[f]);
    }

    // Draw gothic action announcement banner
    if (this.bannerTimer > 0 && this.bannerText) {
      this._drawBanner(ctx);
    }

    // Draw Debug View technical HUD overlay
    if (isDebug) {
      this._drawDebugHud(ctx, engine, theme);
    }
  };

  // --- CLEAN FLAT DEBUG BACKDROP (NO BLUR, NO SWAY, NO FOREGROUND LEAVES) ---
  BattleCanvasRenderer.prototype._drawFlatDebugBackdrop = function (ctx, theme) {
    var palettes = {
      meadow: { skyTop: "#0f172a", skyBot: "#1e3a5f", hill: "#1e293b", floorTop: "#14532d", floorBot: "#0f291e", grid: "rgba(134, 239, 172, 0.16)" },
      cavern: { skyTop: "#090d16", skyBot: "#172554", hill: "#1e293b", floorTop: "#1e293b", floorBot: "#0f172a", grid: "rgba(56, 189, 248, 0.18)" },
      shrine: { skyTop: "#12091c", skyBot: "#3b0764", hill: "#1f1235", floorTop: "#271738", floorBot: "#110a1a", grid: "rgba(250, 204, 21, 0.16)" }
    };
    var p = palettes[theme] || palettes.meadow;
    var horizonY = 128;

    ctx.fillStyle = p.skyTop;
    ctx.fillRect(0, 0, this.width, horizonY);

    ctx.fillStyle = p.hill;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(130, horizonY - 38);
    ctx.lineTo(290, horizonY - 12);
    ctx.lineTo(470, horizonY - 46);
    ctx.lineTo(660, horizonY - 16);
    ctx.lineTo(820, horizonY - 40);
    ctx.lineTo(this.width, horizonY - 10);
    ctx.lineTo(this.width, horizonY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.floorBot;
    ctx.fillRect(0, horizonY, this.width, this.height - horizonY);

    // Flat tactical perspective grid
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    var centerX = this.width / 2;
    for (var i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(centerX + i * 56, horizonY);
      ctx.lineTo(centerX + i * 155, this.height);
      ctx.stroke();
    }
    for (var r = 1; r <= 6; r++) {
      var t = r / 6;
      var y = horizonY + Math.pow(t, 1.45) * (this.height - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(this.width, horizonY);
    ctx.stroke();
  };

  // --- 2.5D DIORAMA DEPTH PASS LAYERS ---
  BattleCanvasRenderer.prototype._getDioramaBgLayer = function (theme) {
    if (this._bgCache[theme]) return this._bgCache[theme];

    var padX = 48;
    var c = document.createElement("canvas");
    c.width = this.width + padX * 2;
    c.height = 176;
    var g = c.getContext("2d");

    var palettes = {
      meadow: {
        skyTop: "#070b14", skyMid: "#132033", skyBot: "#243746",
        orb: "rgba(216, 228, 240, 0.42)",
        farMount: "#121b28", nearMount: "#16211e"
      },
      cavern: {
        skyTop: "#04070e", skyMid: "#0c172b", skyBot: "#182942",
        orb: "rgba(125, 211, 252, 0.28)",
        farMount: "#0d1626", nearMount: "#142033"
      },
      shrine: {
        skyTop: "#09050b", skyMid: "#220c18", skyBot: "#3b1424",
        orb: "rgba(220, 68, 55, 0.34)",
        farMount: "#190c14", nearMount: "#24111b"
      }
    };
    var p = palettes[theme] || palettes.meadow;
    var h = c.height;
    var w = c.width;

    // Rich multi-stop sky
    var sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, p.skyTop);
    sky.addColorStop(0.55, p.skyMid);
    sky.addColorStop(1, p.skyBot);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // Soft sun / aurora / moon bloom
    var orbX = theme === "meadow" ? w * 0.72 : theme === "cavern" ? w * 0.48 : w * 0.5;
    var orbY = theme === "meadow" ? 54 : 66;
    var orbGrad = g.createRadialGradient(orbX, orbY, 8, orbX, orbY, 150);
    orbGrad.addColorStop(0, p.orb);
    orbGrad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = orbGrad;
    g.fillRect(orbX - 160, 0, 320, h);

    // Far mountain / vault ridge
    g.fillStyle = p.farMount;
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, 108);
    g.lineTo(140, 62);
    g.lineTo(290, 96);
    g.lineTo(480, 44);
    g.lineTo(670, 92);
    g.lineTo(840, 54);
    g.lineTo(w, 88);
    g.lineTo(w, h);
    g.closePath();
    g.fill();

    // Distant biome silhouettes (pine canopy / stalactites / shrine spires)
    g.fillStyle = p.nearMount;
    if (theme === "meadow") {
      for (var t = 0; t < 24; t++) {
        var tx = t * 48 + (t % 3) * 8;
        var th = 38 + ((t * 19) % 34);
        g.beginPath();
        g.moveTo(tx, h);
        g.lineTo(tx + 24, h - th);
        g.lineTo(tx + 48, h);
        g.closePath();
        g.fill();
      }
    } else if (theme === "cavern") {
      // Hanging cavern stalactites
      g.fillStyle = "#081224";
      for (var s = 0; s < 18; s++) {
        var sx = s * 62 + 10;
        var sh = 26 + ((s * 23) % 44);
        g.beginPath();
        g.moveTo(sx, 0);
        g.lineTo(sx + 18, sh);
        g.lineTo(sx + 36, 0);
        g.closePath();
        g.fill();
      }
      // Glowing crystal clusters at base
      g.fillStyle = "rgba(56, 189, 248, 0.25)";
      for (var cr = 0; cr < 8; cr++) {
        var cx = 60 + cr * 130;
        g.beginPath();
        g.moveTo(cx - 12, h);
        g.lineTo(cx, h - 42 - (cr % 3) * 12);
        g.lineTo(cx + 14, h);
        g.closePath();
        g.fill();
      }
    } else {
      // Ancient broken shrine pillars & floating rune rings
      for (var pl = 0; pl < 7; pl++) {
        var px = 70 + pl * 150;
        var ph = 55 + (pl % 3) * 26;
        g.fillRect(px, h - ph, 26, ph);
        g.fillRect(px - 5, h - ph - 6, 36, 8);
      }
    }

    this._bgCache[theme] = c;
    return c;
  };

  BattleCanvasRenderer.prototype._getDioramaMidLayer = function (theme) {
    if (this._midCache[theme]) return this._midCache[theme];

    var padX = 64;
    var c = document.createElement("canvas");
    c.width = this.width + padX * 2;
    c.height = 170;
    var g = c.getContext("2d");

    if (theme === "meadow") {
      // Soft rolling midground tree clumps & mossy ruins
      for (var i = 0; i < 14; i++) {
        var bx = 30 + i * 78;
        var br = 28 + (i % 3) * 11;
        g.fillStyle = i % 2 === 0 ? "#14452f" : "#185437";
        g.beginPath();
        g.arc(bx, 134 - (i % 2) * 10, br, 0, Math.PI * 2);
        g.fill();
      }
      // Standing mossy stone arch on left midground
      g.fillStyle = "#334155";
      g.fillRect(154, 72, 22, 68);
      g.fillRect(210, 82, 20, 58);
      g.fillRect(148, 66, 88, 12);
    } else if (theme === "cavern") {
      for (var j = 0; j < 10; j++) {
        var rx = 40 + j * 104;
        g.fillStyle = "#172554";
        g.beginPath();
        g.moveTo(rx - 22, 146);
        g.lineTo(rx, 86 - (j % 3) * 16);
        g.lineTo(rx + 28, 146);
        g.closePath();
        g.fill();
        g.fillStyle = "rgba(125, 211, 252, 0.45)";
        g.beginPath();
        g.moveTo(rx - 6, 146);
        g.lineTo(rx + 2, 96 - (j % 3) * 12);
        g.lineTo(rx + 10, 146);
        g.closePath();
        g.fill();
      }
    } else {
      for (var k = 0; k < 8; k++) {
        var sx = 55 + k * 134;
        g.fillStyle = "#2b124c";
        g.fillRect(sx, 74 + (k % 2) * 18, 22, 72);
        g.fillStyle = "rgba(250, 204, 21, 0.35)";
        g.fillRect(sx + 8, 86 + (k % 2) * 18, 6, 28);
      }
    }

    this._midCache[theme] = c;
    return c;
  };

  BattleCanvasRenderer.prototype._getDioramaFgLayer = function (theme) {
    if (this._fgCache[theme]) return this._fgCache[theme];

    var padX = 80;
    var padY = 30;
    var c = document.createElement("canvas");
    c.width = this.width + padX * 2;
    c.height = this.height + padY * 2;
    var g = c.getContext("2d");
    var w = c.width;
    var h = c.height;

    if (theme === "meadow") {
      // Bottom-left mossy foreground stones + lush leaves
      g.fillStyle = "#1e293b";
      g.beginPath();
      g.ellipse(88, h - 18, 76, 40, -0.18, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#064e3b";
      g.beginPath();
      g.ellipse(48, h - 38, 62, 34, 0.25, 0, Math.PI * 2);
      g.fill();

      // Fanning foreground leaves bottom-left
      var leftLeaves = [
        [28, h - 55, 65, 16, -0.6],
        [72, h - 32, 74, 18, -0.35],
        [135, h - 12, 58, 14, -0.2]
      ];
      g.fillStyle = "#14532d";
      leftLeaves.forEach(function (lf) {
        g.save();
        g.translate(lf[0], lf[1]);
        g.rotate(lf[4]);
        g.beginPath();
        g.ellipse(0, 0, lf[2], lf[3], 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });

      // Bottom-right mossy stone & fern leaves
      g.fillStyle = "#1f2937";
      g.beginPath();
      g.ellipse(w - 94, h - 14, 84, 42, 0.14, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#166534";
      var rightLeaves = [
        [w - 40, h - 62, 70, 17, 0.65],
        [w - 92, h - 34, 68, 16, 0.35],
        [w - 154, h - 10, 56, 14, 0.18]
      ];
      rightLeaves.forEach(function (rf) {
        g.save();
        g.translate(rf[0], rf[1]);
        g.rotate(rf[4]);
        g.beginPath();
        g.ellipse(0, 0, rf[2], rf[3], 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });

      // Top corner overhanging soft tree foliage
      g.fillStyle = "rgba(6, 46, 30, 0.82)";
      g.beginPath();
      g.ellipse(76, 14, 118, 42, 0.22, 0, Math.PI * 2);
      g.ellipse(w - 78, 12, 122, 42, -0.22, 0, Math.PI * 2);
      g.fill();
    } else if (theme === "cavern") {
      // Out-of-focus foreground ice shards & cavern rocks
      g.fillStyle = "#0b1529";
      g.beginPath();
      g.moveTo(0, h);
      g.lineTo(0, h - 110);
      g.lineTo(130, h - 42);
      g.lineTo(185, h);
      g.closePath();
      g.fill();

      g.beginPath();
      g.moveTo(w, h);
      g.lineTo(w, h - 120);
      g.lineTo(w - 140, h - 46);
      g.lineTo(w - 195, h);
      g.closePath();
      g.fill();

      g.fillStyle = "rgba(56, 189, 248, 0.5)";
      g.beginPath();
      g.moveTo(42, h);
      g.lineTo(74, h - 115);
      g.lineTo(116, h);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(w - 46, h);
      g.lineTo(w - 84, h - 108);
      g.lineTo(w - 122, h);
      g.closePath();
      g.fill();

      // Top corner stalactites
      g.fillStyle = "rgba(9, 17, 36, 0.85)";
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(145, 0);
      g.lineTo(72, 62);
      g.lineTo(0, 46);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(w, 0);
      g.lineTo(w - 150, 0);
      g.lineTo(w - 76, 66);
      g.lineTo(w, 44);
      g.closePath();
      g.fill();
    } else {
      // Shrine obsidian rubble & fractured stone arches
      g.fillStyle = "#160a24";
      g.beginPath();
      g.ellipse(82, h - 16, 94, 48, -0.14, 0, Math.PI * 2);
      g.ellipse(w - 82, h - 16, 94, 48, 0.14, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = "rgba(126, 34, 206, 0.45)";
      g.fillRect(28, h - 98, 28, 98);
      g.fillRect(w - 58, h - 92, 28, 92);

      g.fillStyle = "rgba(18, 9, 28, 0.85)";
      g.beginPath();
      g.ellipse(72, 10, 128, 44, 0.18, 0, Math.PI * 2);
      g.ellipse(w - 72, 10, 128, 44, -0.18, 0, Math.PI * 2);
      g.fill();
    }

    this._fgCache[theme] = c;
    return c;
  };

  BattleCanvasRenderer.prototype._drawDioramaBackdrop = function (ctx, theme) {
    var horizonY = 134 + this.camY * 0.4;

    // 1. Far sky & mountains with soft depth-of-field blur (0.25x parallax)
    var bgCanvas = this._getDioramaBgLayer(theme);
    ctx.save();
    ctx.filter = "blur(3.2px)";
    ctx.drawImage(bgCanvas, Math.round(-48 - this.camX * 0.25), Math.round(-16 - this.camY * 0.25));
    ctx.restore();

    // 2. Midground props with lighter DOF blur (0.55x parallax)
    var midCanvas = this._getDioramaMidLayer(theme);
    ctx.save();
    ctx.filter = "blur(1.2px)";
    ctx.drawImage(midCanvas, Math.round(-64 - this.camX * 0.55), Math.round(horizonY - 134));
    ctx.restore();

    // 3. Arena ground plane (1.0x parallax)
    var floorPalettes = {
      meadow: { top: "#222e24", mid: "#19231c", bot: "#0e1411", pool: "rgba(148, 178, 165, 0.11)", grid: "rgba(180, 195, 175, 0.06)", haze: "rgba(120, 148, 168, 0.22)" },
      cavern: { top: "#1c2636", mid: "#141c28", bot: "#0a0e16", pool: "rgba(125, 211, 252, 0.13)", grid: "rgba(148, 184, 214, 0.08)", haze: "rgba(86, 138, 180, 0.2)" },
      shrine: { top: "#271822", mid: "#190f17", bot: "#0c070c", pool: "rgba(220, 96, 64, 0.14)", grid: "rgba(201, 162, 94, 0.08)", haze: "rgba(153, 46, 56, 0.24)" }
    };
    var fp = floorPalettes[theme] || floorPalettes.meadow;

    var floorGrad = ctx.createLinearGradient(0, horizonY, 0, this.height);
    floorGrad.addColorStop(0, fp.top);
    floorGrad.addColorStop(0.52, fp.mid);
    floorGrad.addColorStop(1, fp.bot);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, this.width, this.height - horizonY);

    // Sunlit / illuminated clearing center pool
    var cx = this.width / 2 - this.camX;
    var cy = 278 - this.camY * 0.6;
    var poolGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 340);
    poolGrad.addColorStop(0, fp.pool);
    poolGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = poolGrad;
    ctx.fillRect(0, horizonY, this.width, this.height - horizonY);

    // Subtle ground details (stepping stones / ice reflections / rune circle)
    ctx.save();
    ctx.translate(-this.camX, -this.camY * 0.5);
    if (theme === "meadow") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      for (var st = 0; st < 9; st++) {
        var sx = 120 + st * 92 + (st % 2) * 18;
        var sy = 210 + ((st * 43) % 150);
        ctx.beginPath();
        ctx.ellipse(sx, sy, 22 + (st % 3) * 8, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === "shrine") {
      ctx.strokeStyle = "rgba(250, 204, 21, 0.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(this.width / 2, 268, 250, 74, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(this.width / 2, 268, 170, 50, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle tactical perspective lines (softer in diorama mode)
    ctx.strokeStyle = fp.grid;
    ctx.lineWidth = 1;
    var centerX = this.width / 2;
    for (var i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(centerX + i * 56, horizonY);
      ctx.lineTo(centerX + i * 165, this.height + 20);
      ctx.stroke();
    }
    for (var r = 1; r <= 5; r++) {
      var t = r / 5;
      var y = horizonY + Math.pow(t, 1.48) * (this.height - horizonY);
      ctx.beginPath();
      ctx.moveTo(-40, y);
      ctx.lineTo(this.width + 40, y);
      ctx.stroke();
    }
    ctx.restore();

    // Soft atmospheric depth mist across the horizon seam
    var haze = ctx.createLinearGradient(0, horizonY - 26, 0, horizonY + 38);
    haze.addColorStop(0, "rgba(0,0,0,0)");
    haze.addColorStop(0.5, fp.haze);
    haze.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizonY - 26, this.width, 64);
  };

  BattleCanvasRenderer.prototype._drawLightRays = function (ctx, theme, parallaxMult) {
    var rayColors = {
      meadow: ["rgba(254, 249, 195, 0.13)", "rgba(254, 240, 138, 0.0)"],
      cavern: ["rgba(186, 230, 253, 0.12)", "rgba(56, 189, 248, 0.0)"],
      shrine: ["rgba(233, 213, 255, 0.12)", "rgba(250, 204, 21, 0.0)"]
    };
    var cols = rayColors[theme] || rayColors.meadow;
    var rays = [
      { baseX: 165, w: 96, slant: 130, phase: 0.0 },
      { baseX: 390, w: 120, slant: 145, phase: 1.7 },
      { baseX: 640, w: 105, slant: 125, phase: 3.1 },
      { baseX: 830, w: 88, slant: 115, phase: 4.4 }
    ];

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < rays.length; i++) {
      var r = rays[i];
      var drift = Math.sin(this.time * 0.42 + r.phase) * 26;
      var pulse = 0.65 + 0.35 * Math.sin(this.time * 0.7 + r.phase);
      var x0 = r.baseX + drift - this.camX * parallaxMult;

      var grad = ctx.createLinearGradient(x0, 0, x0 + r.slant, this.height * 0.92);
      grad.addColorStop(0, cols[0]);
      grad.addColorStop(1, cols[1]);

      ctx.globalAlpha = pulse;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x0, -10);
      ctx.lineTo(x0 + r.w, -10);
      ctx.lineTo(x0 + r.w + r.slant, this.height * 0.95);
      ctx.lineTo(x0 + r.slant * 0.72, this.height * 0.95);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawAmbientMotes = function (ctx, theme, foregroundOnly) {
    var moteColor = theme === "cavern"
      ? "rgba(186, 230, 253, 0.62)"
      : theme === "shrine"
        ? "rgba(250, 204, 21, 0.55)"
        : "rgba(254, 249, 195, 0.58)";

    ctx.save();
    ctx.fillStyle = moteColor;
    for (var i = 0; i < this._motes.length; i++) {
      var m = this._motes[i];
      var isFg = m.depth > 1.05;
      if (isFg !== foregroundOnly) continue;

      var sx = m.x - this.camX * m.depth;
      var sy = m.y - this.camY * m.depth * 0.5;
      var twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * 2.4 + m.phase));
      ctx.globalAlpha = twinkle * (foregroundOnly ? 0.5 : 0.75);
      ctx.beginPath();
      ctx.arc(sx, sy, m.size * (foregroundOnly ? 1.45 : 1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawDioramaForeground = function (ctx, theme) {
    var fgCanvas = this._getDioramaFgLayer(theme);
    ctx.save();
    ctx.filter = "blur(4.2px)";
    ctx.drawImage(
      fgCanvas,
      Math.round(-80 - this.camX * 1.65),
      Math.round(-30 - this.camY * 1.35)
    );
    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawSoftVignette = function (ctx) {
    var vGrad = ctx.createRadialGradient(
      this.width / 2, this.height / 2, this.width * 0.32,
      this.width / 2, this.height / 2, this.width * 0.62
    );
    vGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    vGrad.addColorStop(1, "rgba(5, 8, 16, 0.42)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, this.width, this.height);
  };

  // --- UNITS ---
  BattleCanvasRenderer.prototype._drawEnemy = function (ctx, engine, unit, isDebug) {
    if (!unit.alive) return;
    var rawPos = this.getUnitPosition(engine, unit.id);
    var basePos = {
      x: rawPos.x - this.camX,
      y: rawPos.y - this.camY * 0.5
    };
    var anim = this.unitAnims[unit.id] || { offsetX: 0, offsetY: 0, flash: 0, shake: 0, pose: "idle", scalePop: 1.0 };

    var bob = isDebug ? 0 : Math.sin(this.time * 2.8 + unit.slotIndex) * 2.4;
    var shakeX = anim.shake > 0 ? Math.sin(this.time * 85) * 9 : 0;
    var x = basePos.x + anim.offsetX + shakeX;
    var y = basePos.y + anim.offsetY + bob;

    var pose = anim.pose || "idle";
    var baseScale = unit.isBoss ? 2.3 : unit.isRecruitable ? 2.0 : 2.05;
    var scale = baseScale * (anim.scalePop || 1.0);
    var sprite = RPG.Render.Sprites.getSprite(unit.spriteKey, unit.palette, pose);
    // (asset pass) PNG overrides are 1.5x the legacy canvas grid (D90) — the
    // dest rect, and every shadow/ring that derives from it, stays the same.
    var dens = spriteDensity(sprite);
    var drawW = sprite ? (sprite.width / dens) * scale : 96;
    var drawH = sprite ? (sprite.height / dens) * scale : 104;

    var isSelected = this.selectedTargetIds.indexOf(unit.id) !== -1;
    var isCandidate = this.targetCandidateIds.indexOf(unit.id) !== -1;
    var isActive = engine.activeUnitId === unit.id;
    var dimmed = !isDebug && this.actionSpotlight > 0.15 && !this.actionParticipants[unit.id];

    // Ground shadow
    ctx.fillStyle = "rgba(4, 6, 10, 0.54)";
    ctx.beginPath();
    ctx.ellipse(basePos.x, basePos.y + drawH * 0.44, drawW * 0.42, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Recruitable hero golden aura ring
    if (unit.isRecruitable) {
      var rPulse = 0.45 + Math.sin(this.time * 4.2) * 0.2;
      ctx.strokeStyle = "rgba(212, 175, 99, " + rPulse.toFixed(2) + ")";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.44, drawW * 0.52, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active / target ground ring
    if (isSelected || isActive) {
      ctx.strokeStyle = isSelected ? "#d4af63" : "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.44, drawW * 0.48, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isCandidate) {
      ctx.strokeStyle = "rgba(212, 175, 99, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.44, drawW * 0.46, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sprite (+ Darkest Dungeon motion ghost during lunge!)
    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (dimmed) ctx.globalAlpha = 0.55;

      if ((pose === "attack" || pose === "cast") && Math.abs(anim.offsetX) > 8) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(sprite, Math.round(x - anim.offsetX * 0.45 - drawW / 2), Math.round(y - anim.offsetY * 0.45 - drawH / 2), drawW, drawH);
        ctx.restore();
      }

      if (anim.flash > 0) {
        ctx.filter = "brightness(3.0) contrast(1.25)";
      }
      ctx.drawImage(sprite, Math.round(x - drawW / 2), Math.round(y - drawH / 2), drawW, drawH);
      ctx.restore();
    }

    // Store clickable hitbox in screen-space coordinates
    // Battle hit-test hotfix (v0.7.13-alpha.004): the rect follows the animated x / y
    // (lunge, knockback, shake, hover bob) instead of the resting basePos.
    var rect = {
      x: x - drawW / 2 - 12,
      y: y - drawH / 2 - 18,
      w: drawW + 24,
      h: drawH + 48
    };
    this._lastUnitRects[unit.id] = rect;

    if (isDebug) {
      ctx.save();
      ctx.strokeStyle = "rgba(248, 113, 113, 0.7)";
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.setLineDash([]);
      ctx.fillStyle = "#fca5a5";
      ctx.font = "600 10px monospace";
      ctx.textAlign = "left";
      ctx.fillText("E" + unit.slotIndex + " (" + Math.round(basePos.x) + "," + Math.round(basePos.y) + ")", rect.x, rect.y + rect.h + 11);
      ctx.restore();
    }

    // HUD pass (v0.7.15-alpha.005): the on-canvas catch / recruit odds badges are gone —
    // the odds stay in the CATCH command button only (item 5).

    // Target arrow indicator above selected enemy
    if (isSelected) {
      var arrowY = y - drawH / 2 - 20 + Math.sin(this.time * 8) * 4;
      ctx.fillStyle = "#d4af63";
      ctx.beginPath();
      ctx.moveTo(basePos.x, arrowY + 10);
      ctx.lineTo(basePos.x - 8, arrowY);
      ctx.lineTo(basePos.x + 8, arrowY);
      ctx.closePath();
      ctx.fill();
    }

    // HUD pass (v0.7.15-alpha.005) — compact enemy nameplate:
    //  · 11 px bold sans name (was 17 px serif) with a narrower HP bar (item 7);
    //  · the x comes from the shared enemyPlateLayout() so two foes never stack their
    //    plates on top of each other (item 6);
    //  · the "WK: …" line is gone — weaknesses live in the monster info window (item 10).
    var plate = (this._enemyPlateMap(ctx, engine) || {})[unit.id] || null;
    var barW = plate ? plate.barW : enemyPlateWidth(unit);
    var barY = basePos.y + drawH * 0.49;

    var nameX = plate ? plate.nameX : basePos.x;
    if (!plate) {
      var nameRowW = this._enemyNameRowWidth(ctx, unit);
      nameX = Math.max(nameRowW / 2 + 8, Math.min(this.width - nameRowW / 2 - 8, basePos.x));
    }
    var barX = plate ? plate.barX : Math.round(nameX - barW / 2);
    // Bug #3 (v0.8.14-alpha.005): the level chip rides the name row ("Lv 3  Carrion").
    this._drawEnemyNameRow(ctx, unit, nameX, barY, enemyPartyLevel(engine));

    ctx.fillStyle = "rgba(10, 12, 18, 0.9)";
    ctx.fillRect(barX, barY + 5, barW, 8);
    var hpRatio = Math.max(0, unit.hp / unit.maxHp);
    var t = this._hpBarTween || (this._hpBarTween = {});
    var hpCur = t[unit.id] == null ? hpRatio : t[unit.id];
    hpCur += (hpRatio - hpCur) * 0.15;
    t[unit.id] = hpCur;
    ctx.fillStyle = hpRatio > 0.5 ? "#991b1b" : hpRatio > 0.25 ? "#b45309" : "#ef4444";
    ctx.fillRect(barX + 1, barY + 6, Math.round((barW - 2) * hpCur), 6);
    ctx.strokeStyle = "#6e5a39";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY + 5, barW, 8);
    // Affinity marks removed per F0040 — no W/R badges drawn.
    this._drawStatusPills(ctx, unit, nameX, barY + 24);
    // E53 (M-02 · D189): the boss's next posture, telegraphed on its own nameplate.
    this._drawEnemyIntentPill(ctx, engine, unit, nameX, barY + 45);
  };

  BattleCanvasRenderer.prototype._drawHero = function (ctx, engine, unit, isDebug) {
    var rawPos = this.getUnitPosition(engine, unit.id);
    var basePos = {
      x: rawPos.x - this.camX,
      y: rawPos.y - this.camY * 0.5
    };
    var anim = this.unitAnims[unit.id] || { offsetX: 0, offsetY: 0, flash: 0, shake: 0, pose: "idle", scalePop: 1.0 };
    var isActive = engine.activeUnitId === unit.id && engine.phase === "player_input";
    var isSelected = this.selectedTargetIds.indexOf(unit.id) !== -1;
    var dimmed = !isDebug && this.actionSpotlight > 0.15 && !this.actionParticipants[unit.id];

    var stepForward = isActive ? -14 : 0;
    var shakeX = anim.shake > 0 ? Math.sin(this.time * 82) * 8 : 0;
    var x = basePos.x + anim.offsetX + shakeX;
    var y = basePos.y + anim.offsetY + stepForward;

    var pose = anim.pose || "idle";
    var scale = unit.isMonster ? 2.0 : 2.18 * (anim.scalePop || 1.0);
    // Companion monsters are drawn from their back view, facing the enemy line.
    var sprite = RPG.Render.Sprites.getSprite(unit.spriteKey, unit.palette, pose, unit.view || "front");
    if (unit.isMonster && unit.alive) {
      y += Math.sin(this.time * 3.2 + 1.4) * 2.8; // hover bob
    }
    // (asset pass) PNG overrides are 1.5x the legacy canvas grid (D90).
    var dens = spriteDensity(sprite);
    var drawW = sprite ? (sprite.width / dens) * scale : 88;
    var drawH = sprite ? (sprite.height / dens) * scale : 104;

    // Ground shadow
    ctx.fillStyle = "rgba(4, 6, 10, 0.55)";
    ctx.beginPath();
    ctx.ellipse(basePos.x, basePos.y + drawH * 0.42 + stepForward, 38, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isActive || isSelected) {
      ctx.strokeStyle = isSelected ? "#4ade80" : "#d4af63";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.42 + stepForward, 46, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (unit.alive && unit.guarding) {
      ctx.strokeStyle = "rgba(125, 211, 252, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 44, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (unit.alive && unit.ip >= 50 && !unit.isMonster) {
      var pulse = 0.28 + Math.sin(this.time * 5) * 0.14;
      ctx.strokeStyle = "rgba(212, 175, 99, " + pulse.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.42 + stepForward, 50, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (!unit.alive) {
        ctx.globalAlpha = 0.28;
      } else if (dimmed) {
        ctx.globalAlpha = 0.58;
      }

      // Dramatic motion afterimage during Darkest Dungeon attack lunge
      if ((pose === "attack" || pose === "cast") && Math.abs(anim.offsetX) > 10) {
        ctx.save();
        ctx.globalAlpha = 0.26;
        ctx.drawImage(sprite, Math.round(x - anim.offsetX * 0.48 - drawW / 2), Math.round(y - anim.offsetY * 0.48 - drawH / 2), drawW, drawH);
        ctx.restore();
      }

      if (anim.flash > 0) {
        ctx.filter = "brightness(3.0)";
      }
      ctx.drawImage(sprite, Math.round(x - drawW / 2), Math.round(y - drawH / 2), drawW, drawH);
      ctx.restore();
    }

    // Battle hit-test hotfix (v0.7.13-alpha.004): the rect follows the animated x / y
    // (lunge, knockback, shake, active step-forward) instead of the resting basePos.
    var rect = {
      x: x - drawW / 2 - 12,
      y: y - drawH / 2 - 18,
      w: drawW + 24,
      h: drawH + 36
    };
    this._lastUnitRects[unit.id] = rect;

    if (isDebug) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.setLineDash([]);
      ctx.fillStyle = "#7dd3fc";
      ctx.font = "600 10px monospace";
      ctx.textAlign = "left";
      ctx.fillText("H" + unit.slotIndex + " (" + Math.round(basePos.x) + "," + Math.round(basePos.y) + ")", rect.x + 3, rect.y + rect.h - 4);
      ctx.restore();
    }

    if (isSelected) {
      var arrowY = y - drawH / 2 - 16 + Math.sin(this.time * 8) * 3;
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.moveTo(basePos.x, arrowY + 9);
      ctx.lineTo(basePos.x - 7, arrowY);
      ctx.lineTo(basePos.x + 7, arrowY);
      ctx.closePath();
      ctx.fill();
    }

    // E56 (U-05): the brass chevron marks the hero whose command is being chosen.
    if (engine && engine.activeUnitId === unit.id && engine.phase === "player_input") {
      this._drawActiveUnitChevron(ctx, basePos.x, y - drawH / 2 - 44);
    }

    this._drawStatusPills(ctx, unit, basePos.x, y - drawH / 2 - 10);
  };

  // F0039: much smaller, muted dark-ink badges instead of the old bright 42x17 pills.
  BattleCanvasRenderer.prototype._drawStatusPills = function (ctx, unit, cx, y) {
    var keys = Object.keys(unit.statuses || {});
    if (keys.length === 0) return;

    // small muted dark-ink badge (was a bright 42x17 neon pill).
    var pillW = 24;
    var pillH = 10;
    var gap = 3;
    var totalW = keys.length * pillW + (keys.length - 1) * gap;
    var startX = cx - totalW / 2;

    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.font = "700 8px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (var i = 0; i < keys.length; i++) {
      var def = RPG.Data.STATUSES[keys[i]];
      if (!def) continue;
      var px = startX + i * (pillW + gap);
      ctx.fillStyle = "rgba(10, 12, 16, 0.85)";
      ctx.fillRect(px, y, pillW, pillH);
      ctx.strokeStyle = "rgba(110, 90, 57, 0.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, y + 0.5, pillW - 1, pillH - 1);
      ctx.fillStyle = "#cbbf9f";
      ctx.fillText(def.short, px + pillW / 2, y + pillH / 2 + 0.5);
    }
    ctx.restore();
  };

  // E56 (U-02) — earned-affinity micro-dots under an enemy's HP bar: a tiny "W" (orange)
  // for every weakness the party has learned and an "R" (slate) for every resistance.
  // The knowledge itself lives in RPG.Engine.Bestiary (S-03) — nothing earned, nothing drawn.
  BattleCanvasRenderer.prototype._drawAffinityMarks = function (ctx, engine, unit, cx, y) {
    var Bes = RPG.Engine && RPG.Engine.Bestiary;
    var ps = engine && engine.partyState;
    if (!Bes || !ps || !unit || !unit.monsterId) return;
    var plate = Bes.plateMarks(ps, unit.monsterId);
    var marks = [];
    (plate.weak || []).forEach(function () { marks.push({ ch: "W", color: "#fb923c" }); });
    (plate.resist || []).forEach(function () { marks.push({ ch: "R", color: "#94a3b8" }); });
    if (!marks.length) return;
    var step = 11;
    var startX = cx - ((marks.length - 1) * step) / 2;
    ctx.save();
    ctx.font = AFFINITY_MARK_FONT;
    ctx.textAlign = "center";
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(6, 8, 12, 0.9)";
    marks.forEach(function (m, i) {
      var x = startX + i * step;
      ctx.strokeText(m.ch, x, y);
      ctx.fillStyle = m.color;
      ctx.fillText(m.ch, x, y);
    });
    ctx.restore();
  };

  // E56 (U-05) — the small brass chevron floating over the hero whose command is being chosen.
  BattleCanvasRenderer.prototype._drawActiveUnitChevron = function (ctx, cx, topY) {
    var bob = Math.sin(this.time * 4.2) * 2.5;
    var y = topY + bob;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 9, y);
    ctx.lineTo(cx, y + 8);
    ctx.lineTo(cx + 9, y);
    ctx.lineTo(cx + 9, y + 4.5);
    ctx.lineTo(cx, y + 12.5);
    ctx.lineTo(cx - 9, y + 4.5);
    ctx.closePath();
    ctx.fillStyle = "#d4af63";
    ctx.strokeStyle = "rgba(6, 8, 12, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // E53 (M-02 · D189) — the amber "NEXT · <skill>" tell for a boss with a posture cycle,
  // drawn directly under the status pills in the same palette as the Companion intent pill
  // (text #fde68a · border #f59e0b · bg #451a03). Only units the engine reports an intent
  // for are drawn (engine.getEnemyIntent is null for everything else).
  BattleCanvasRenderer.prototype._drawEnemyIntentPill = function (ctx, engine, unit, cx, y) {
    if (!engine || typeof engine.getEnemyIntent !== "function") return;
    var intent = engine.getEnemyIntent(unit);
    if (!intent) return;
    var label = "NEXT · " + intent.skillName;
    ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    var textW = ctx.measureText ? ctx.measureText(label).width : label.length * 6;
    var pillW = Math.max(64, Math.ceil(textW) + 14);
    var px = Math.round(cx - pillW / 2);
    ctx.fillStyle = "#451a03";
    ctx.fillRect(px, y, pillW, 17);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1;
    ctx.strokeRect(px, y, pillW, 17);
    ctx.fillStyle = "#fde68a";
    ctx.fillText(label, px + pillW / 2, y + 12);
  };

  BattleCanvasRenderer.prototype._drawImpactParticles = function (ctx) {
    if (this.impactParticles.length === 0) return;
    ctx.save();
    for (var i = 0; i < this.impactParticles.length; i++) {
      var pt = this.impactParticles[i];
      var alpha = Math.max(0, 1 - pt.age / pt.duration);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      var sx = pt.x - this.camX;
      var sy = pt.y - this.camY * 0.5;
      ctx.fillRect(sx - pt.size * 0.5, sy - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawVfx = function (ctx, v) {
    var t = Math.min(1, v.age / v.duration);
    var alpha = 1 - t;
    var vx = v.x - this.camX;
    var vy = v.y - this.camY * 0.5;
    ctx.save();

    // 1. Rotating Gothic Arcane Summoning Circle beneath Magic Casters!
    if (v.effect === "cast_circle") {
      var elColors = {
        fire: "249, 115, 22",
        ice: "56, 189, 248",
        lightning: "250, 204, 21",
        poison: "163, 230, 53",
        holy: "253, 224, 71",
        buff: "125, 211, 252"
      };
      var rgb = elColors[v.element] || "212, 175, 99";
      var rx = 44 + t * 14;
      var ry = 14 + t * 4;
      ctx.strokeStyle = "rgba(" + rgb + ", " + (alpha * 0.92).toFixed(2) + ")";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(vx, vy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(" + rgb + ", " + (alpha * 0.55).toFixed(2) + ")";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(vx, vy, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating arcane sigil spokes + rising mana pillar motes
      for (var s = 0; s < 6; s++) {
        var ang = this.time * 4 + (Math.PI / 3) * s;
        var px = vx + Math.cos(ang) * rx * 0.85;
        var py = vy + Math.sin(ang) * ry * 0.85;
        ctx.fillStyle = "rgba(" + rgb + ", " + (alpha * 0.85).toFixed(2) + ")";
        ctx.fillRect(px - 2, py - t * 52, 4, 8);
      }
      ctx.restore();
      return;
    }

    // 2. Critical Hit Impact Shockwave Starburst
    if (v.effect === "crit_burst") {
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(254, 240, 138, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.arc(vx, vy, 16 + t * 76, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(239, 68, 68, " + (alpha * 0.9).toFixed(2) + ")";
      ctx.lineWidth = 3;
      for (var c = 0; c < 8; c++) {
        var cAng = (Math.PI / 4) * c + 0.2;
        var r0 = 14 + t * 24;
        var r1 = 36 + t * 62;
        ctx.beginPath();
        ctx.moveTo(vx + Math.cos(cAng) * r0, vy + Math.sin(cAng) * r0);
        ctx.lineTo(vx + Math.cos(cAng) * r1, vy + Math.sin(cAng) * r1);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (v.isIp) {
      ctx.strokeStyle = "rgba(212, 175, 99, " + (alpha * 0.9).toFixed(2) + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(vx, vy, 20 + t * 64, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (v.effect === "catch" || v.effect === "catch_success") {
      // Phantom-stable swirl: violet/blue rings wrapping the target (collapsing on success)
      var catchSuccess = v.effect === "catch_success";
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(96, 165, 250, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = catchSuccess ? 4 : 3;
      for (var cRing = 0; cRing < 3; cRing++) {
        var cr = (catchSuccess ? 72 - t * 56 : 18 + t * 60) + cRing * 14;
        if (cr <= 4) continue;
        ctx.beginPath();
        ctx.ellipse(vx, vy + 8 - t * 26, cr, cr * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(192, 132, 252, " + (alpha * 0.9).toFixed(2) + ")";
      for (var pRing = 0; pRing < 2; pRing++) {
        var pr = 10 + (t * 46 + pRing * 22) % 60;
        ctx.beginPath();
        ctx.arc(vx, vy - t * 18, pr, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (catchSuccess) {
        ctx.fillStyle = "rgba(125, 211, 252, " + (alpha * 0.4).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(vx, vy, 30 + t * 50, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    } else if (v.effect === "recruit" || v.effect === "recruit_success") {
      var isSuccess = v.effect === "recruit_success";
      ctx.strokeStyle = "rgba(250, 204, 21, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = isSuccess ? 4 : 3;
      for (var ring = 0; ring < 3; ring++) {
        var r = 14 + (t * 62 + ring * 18) % 68;
        ctx.beginPath();
        ctx.ellipse(vx, vy + 10 - t * 34, r, r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (isSuccess) {
        ctx.fillStyle = "rgba(254, 240, 138, " + (alpha * 0.45).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(vx, vy, 26 + t * 54, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (v.effect === "fire") {
      // Erupting gothic flame pillar + scorching shockwave ring + embers
      ctx.globalCompositeOperation = "lighter";
      var fRad = 18 + t * 56;
      var fGrad = ctx.createRadialGradient(vx, vy, 4, vx, vy, fRad);
      fGrad.addColorStop(0, "rgba(254, 249, 195, " + (alpha * 0.95).toFixed(2) + ")");
      fGrad.addColorStop(0.45, "rgba(249, 115, 22, " + (alpha * 0.8).toFixed(2) + ")");
      fGrad.addColorStop(1, "rgba(185, 28, 28, 0)");
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.arc(vx, vy - t * 14, fRad, 0, Math.PI * 2);
      ctx.fill();

      // Rising jagged flame tongues
      for (var fl = -2; fl <= 2; fl++) {
        var fx = vx + fl * 13;
        var fh = (42 + Math.abs(2 - Math.abs(fl)) * 18) * Math.sin(t * Math.PI);
        ctx.fillStyle = "rgba(251, 146, 60, " + (alpha * 0.85).toFixed(2) + ")";
        ctx.beginPath();
        ctx.moveTo(fx - 8, vy + 22);
        ctx.lineTo(fx, vy + 22 - fh);
        ctx.lineTo(fx + 8, vy + 22);
        ctx.closePath();
        ctx.fill();
      }
    } else if (v.effect === "ice") {
      // Jagged crystalline frost spears piercing upward + icy burst
      ctx.globalCompositeOperation = "lighter";
      var iceGrad = ctx.createRadialGradient(vx, vy, 4, vx, vy, 24 + t * 44);
      iceGrad.addColorStop(0, "rgba(224, 242, 254, " + (alpha * 0.85).toFixed(2) + ")");
      iceGrad.addColorStop(1, "rgba(14, 165, 233, 0)");
      ctx.fillStyle = iceGrad;
      ctx.beginPath();
      ctx.arc(vx, vy, 24 + t * 44, 0, Math.PI * 2);
      ctx.fill();

      var spearOffsets = [-22, -8, 6, 20];
      for (var sp = 0; sp < spearOffsets.length; sp++) {
        var sx = vx + spearOffsets[sp];
        var sh = (36 + (sp % 2) * 20) * Math.min(1, t * 2.4);
        ctx.fillStyle = "rgba(186, 230, 253, " + (alpha * 0.92).toFixed(2) + ")";
        ctx.beginPath();
        ctx.moveTo(sx - 6, vy + 26);
        ctx.lineTo(sx, vy + 26 - sh);
        ctx.lineTo(sx + 6, vy + 26);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(56, 189, 248, " + alpha.toFixed(2) + ")";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else if (v.effect === "lightning") {
      // Multi-branch high-voltage lightning strike crashing down + ground electric ring
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(56, 189, 248, " + (alpha * 0.9).toFixed(2) + ")";
      ctx.lineWidth = 8 * alpha + 2;
      ctx.beginPath();
      ctx.moveTo(vx + 6, vy - 150);
      ctx.lineTo(vx - 18, vy - 92);
      ctx.lineTo(vx + 16, vy - 46);
      ctx.lineTo(vx - 10, vy - 8);
      ctx.lineTo(vx + 4, vy + 18);
      ctx.stroke();

      ctx.strokeStyle = "rgba(254, 249, 195, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Secondary fork
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(vx - 18, vy - 92);
      ctx.lineTo(vx - 36, vy - 50);
      ctx.moveTo(vx + 16, vy - 46);
      ctx.lineTo(vx + 36, vy - 12);
      ctx.stroke();

      ctx.strokeStyle = "rgba(250, 204, 21, " + (alpha * 0.85).toFixed(2) + ")";
      ctx.beginPath();
      ctx.ellipse(vx, vy + 22, 16 + t * 44, 6 + t * 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.effect === "poison") {
      // Churning noxious green-violet blight miasma cloud
      for (var pm = 0; pm < 5; pm++) {
        var angP = pm * 1.25 + t * 3;
        var px = vx + Math.cos(angP) * (10 + t * 24);
        var py = vy + Math.sin(angP) * (8 + t * 14) - t * 16;
        ctx.fillStyle = pm % 2 === 0
          ? "rgba(132, 204, 22, " + (alpha * 0.55).toFixed(2) + ")"
          : "rgba(126, 34, 206, " + (alpha * 0.45).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(px, py, 12 + t * 16, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (v.effect === "holy" || v.effect === "buff") {
      // Descending cathedral shaft of pale gold / ward blue light + ascending motes
      ctx.globalCompositeOperation = "lighter";
      var isHeal = v.effect === "holy";
      var beamCol = isHeal ? "74, 222, 128" : "125, 211, 252";
      var beamGrad = ctx.createLinearGradient(vx, vy - 120, vx, vy + 32);
      beamGrad.addColorStop(0, "rgba(" + beamCol + ", 0)");
      beamGrad.addColorStop(0.5, "rgba(" + beamCol + ", " + (alpha * 0.45).toFixed(2) + ")");
      beamGrad.addColorStop(1, "rgba(254, 240, 138, " + (alpha * 0.6).toFixed(2) + ")");
      ctx.fillStyle = beamGrad;
      ctx.fillRect(vx - 26, vy - 120, 52, 152);

      ctx.strokeStyle = "rgba(" + beamCol + ", " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(vx, vy + 26 - t * 62, 38, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.effect === "guard") {
      ctx.strokeStyle = "rgba(147, 197, 253, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(vx, vy, 26 + t * 24, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // DARKEST DUNGEON SWEEPING WEAPON CLEAVE ARC!
      ctx.globalCompositeOperation = "lighter";
      var sweepStart = -Math.PI * 0.85;
      var sweepEnd = sweepStart + Math.min(1, t * 2.2) * Math.PI * 0.95;
      ctx.strokeStyle = "rgba(220, 38, 38, " + (alpha * 0.85).toFixed(2) + ")";
      ctx.lineWidth = 10 * alpha + 2;
      ctx.beginPath();
      ctx.arc(vx - 6, vy + 6, 46, sweepStart, sweepEnd);
      ctx.stroke();

      ctx.strokeStyle = "rgba(248, 250, 252, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.arc(vx - 6, vy + 6, 46, sweepStart + 0.12, sweepEnd);
      ctx.stroke();
    }

    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawFloatText = function (ctx, ft) {
    var alpha = Math.min(1, 1.4 - (ft.age / ft.duration) * 1.4);
    var fx = ft.x - this.camX;
    var fy = ft.y - this.camY * 0.5;
    var popScale = ft.age < 0.12 ? (1 + (0.12 - ft.age) * (ft.isCrit ? 5.5 : 2.5)) : 1;

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(fx, fy);
    ctx.scale(popScale, popScale);
    ctx.textAlign = "center";
    ctx.font = ft.isCrit
      ? "900 28px Georgia, 'Times New Roman', serif"
      : "800 21px Georgia, 'Times New Roman', serif";
    ctx.lineWidth = ft.isCrit ? 6 : 4;
    ctx.strokeStyle = ft.isCrit ? "rgba(69, 10, 10, 0.96)" : "rgba(9, 9, 11, 0.92)";
    ctx.strokeText(ft.text, 0, 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 0);

    if (ft.subtext) {
      ctx.font = ft.isCrit
        ? "900 13px Georgia, serif"
        : "800 11px Georgia, serif";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(9, 9, 11, 0.95)";
      ctx.strokeText(ft.subtext, 0, ft.isCrit ? -28 : -22);
      ctx.fillStyle = ft.isCrit ? "#fca5a5" : "#fde047";
      ctx.fillText(ft.subtext, 0, ft.isCrit ? -28 : -22);
    }
    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawBanner = function (ctx) {
    var alpha = Math.min(1, this.bannerTimer * 2.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    // D147 (banner shrunk) + B0002 (banner clears the turn strip): the 2D
    // fallback twin keeps the exact same numbers as the 3D base — 11 px Cinzel
    // in a >= 264 px, 24 px-tall box starting at this.bannerTop (30 default;
    // battleUI pushes the measured DOM-strip clearance).
    // Ticket 17 (2026-12-22): the battle action banner now sets in the bundled Cinzel
    // gothic face (var(--font-gothic)) - crisp tracking, weight 600, ink shadow.
    ctx.font = BANNER_FONT;
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0.04em";
    var textW = ctx.measureText(this.bannerText).width;
    var w = Math.max(264, Math.min(this.width - 24, Math.ceil(textW) + 28));
    var h = 24;
    var x = (this.width - w) / 2;
    var y = this.bannerTop;

    // F0039 (notched dark-ink): the plaque keeps the pinned D147/B0002
    // geometry (11 px Cinzel, >= 264 x 24 box at this.bannerTop) but swaps the
    // flat olive rectangle for a dark-ink wash, a muted brass hairline and two
    // chamfered 45-degree corner notches (the T0034 chrome language, on canvas).
    var notch = 7;
    ctx.fillStyle = "rgba(10, 11, 14, 0.95)";
    ctx.beginPath();
    ctx.moveTo(x + notch, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + notch);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = this.bannerIsRecruit
      ? "#b9995a"
      : this.bannerIsIp
        ? "#b3905a"
        : "#7d6a48";
    ctx.lineWidth = 1.25;
    ctx.stroke();
    // thin brass inner hairline (the double-frame look, inset 3 px, unnotched)
    ctx.strokeStyle = "rgba(212, 175, 99, 0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(4, 6, 10, 0.8)";
    ctx.fillText(this.bannerText, this.width / 2 + 1, y + h / 2 + 2);
    ctx.fillStyle = this.bannerIsRecruit || this.bannerIsIp ? "#f3e4c0" : "#e2d8c5";
    ctx.fillText(this.bannerText, this.width / 2, y + h / 2 + 1);
    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawDebugHud = function (ctx, engine, theme) {
    ctx.save();
    var text =
      "DEBUG VIEW (FLAT) | THEME: " + theme.toUpperCase() +
      " | R" + engine.round +
      " | PHASE: " + engine.phase +
      " | HEROES: " + engine.getAliveBySide("hero").length + "/" + engine.getHeroes().length +
      " | FOES: " + engine.getAliveBySide("enemy").length + "/" + engine.getEnemies().length +
      " | FPS: " + this.fps;
    ctx.font = "600 11px monospace";
    var boxW = Math.ceil(ctx.measureText(text).width) + 18;
    ctx.fillStyle = "rgba(9, 13, 22, 0.84)";
    ctx.fillRect(8, 8, boxW, 22);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, boxW, 22);
    ctx.textAlign = "left";
    ctx.fillStyle = "#7dd3fc";
    ctx.fillText(text, 16, 23);
    ctx.restore();
  };

  // ==========================================================================
  // HUD pass (v0.7.15-alpha.005) — enemy nameplates that never overlap (item 6/7)
  //
  // Pure layout function (headless-testable, no canvas, no DOM): given the foes'
  // anchors and measured name / bar widths it returns one centre-x per foe so that
  // plates sharing a horizontal band never touch. Foes whose anchor y is closer
  // than `bandH` (26 px) are treated as one row and spread left-to-right; the row is
  // then clamped inside the stage from the right (pushing the row leftwards), so a
  // foe at the stage edge keeps its nameplate fully on-screen.
  // ==========================================================================
  // Ticket 17 (2026-12-22): the bundled Cinzel gothic face for the action banner.
  // B0002: 11 px so the box clears the DOM turn strip without growing wide.
  var BANNER_FONT = "600 11px Cinzel, " + "'Palatino Linotype', 'Book Antiqua', Georgia, serif";
  BattleCanvasRenderer.BANNER_FONT = BANNER_FONT;

  var ENEMY_NAME_FONT = "700 11px 'Segoe UI', system-ui, sans-serif";
  var ENEMY_PLATE_PAD = 2;   // 1 px breathing room each side of the widest part of the plate
  var ENEMY_PLATE_GAP = 6;   // minimum clear gap between two plates in one row

  // Bug #3 (v0.8.14-alpha.005) — the foe's level rides its nameplate as a small chip
  // left of the name ("Lv 3  Skeletal Revenant"): muted while the foe is at or below
  // the party's average level, amber one level above it, crimson two or more above.
  var ENEMY_LEVEL_FONT = "600 10px 'Segoe UI', system-ui, sans-serif";
  var ENEMY_LEVEL_GAP = 5;
  var ENEMY_LEVEL_COLORS = { muted: "#a8a394", warn: "#fbbf24", high: "#f87171" };
  // E56 (U-02) — the tiny W / R affinity micro-dots under an enemy plate's HP bar.
  var AFFINITY_MARK_FONT = "700 9px 'Segoe UI', system-ui, sans-serif";

  function enemyLevelOf(unit) {
    var lv = unit && unit.level != null ? Number(unit.level) : 0;
    return lv > 0 && isFinite(lv) ? Math.round(lv) : 0;
  }
  // "Lv 3", or "" when the unit carries no level (odd fixtures, unscaled spawns).
  function enemyLevelLabel(unit) {
    var lv = enemyLevelOf(unit);
    return lv ? "Lv " + lv : "";
  }
  // The party yardstick: the mean level of the living heroes (0 = unknown).
  function enemyPartyLevel(engine) {
    var hs = (engine && typeof engine.getHeroes === "function") ? engine.getHeroes() : [];
    var sum = 0, n = 0;
    (hs || []).forEach(function (u) {
      if (!u || u.isMonster || u.alive === false) return;
      var lv = enemyLevelOf(u);
      if (lv) { sum += lv; n++; }
    });
    return n ? Math.round(sum / n) : 0;
  }
  // Threat tint for the level chip: muted (<= party), amber (+1), crimson (+2 or more).
  function enemyLevelTint(unit, partyLevel) {
    var lv = enemyLevelOf(unit);
    var p = Math.round(Number(partyLevel) || 0);
    if (!lv || !p || lv <= p) return ENEMY_LEVEL_COLORS.muted;
    return lv >= p + 2 ? ENEMY_LEVEL_COLORS.high : ENEMY_LEVEL_COLORS.warn;
  }

  // Width of the whole enemy name row (chip + gap + name) in the plate's own fonts,
  // so enemyPlateLayout() spreads plates from the REAL text extent (Bug #3).
  BattleCanvasRenderer.prototype._enemyNameRowWidth = function (ctx, unit) {
    if (!ctx || typeof ctx.measureText !== "function") return 0;
    ctx.font = ENEMY_NAME_FONT;
    var w = ctx.measureText(unit && unit.name ? unit.name : "").width;
    var lvText = enemyLevelLabel(unit);
    if (lvText) {
      ctx.font = ENEMY_LEVEL_FONT;
      w += ctx.measureText(lvText).width + ENEMY_LEVEL_GAP;
    }
    return w;
  };

  // Draws the enemy name row centred on nameX: the small level chip, then the name.
  // Both runs get the 3 px ink outline the old centred name had.
  BattleCanvasRenderer.prototype._drawEnemyNameRow = function (ctx, unit, nameX, barY, partyLevel) {
    var lvText = enemyLevelLabel(unit);
    ctx.textAlign = "left";
    ctx.font = ENEMY_NAME_FONT;
    var nameW = ctx.measureText(unit.name).width;
    var lvW = 0;
    if (lvText) {
      ctx.font = ENEMY_LEVEL_FONT;
      lvW = ctx.measureText(lvText).width;
    }
    var x = nameX - (nameW + (lvText ? lvW + ENEMY_LEVEL_GAP : 0)) / 2;
    ctx.strokeStyle = "rgba(6, 8, 12, 0.9)";
    ctx.lineWidth = 3;
    if (lvText) {
      ctx.font = ENEMY_LEVEL_FONT;
      ctx.strokeText(lvText, x, barY);
      ctx.fillStyle = enemyLevelTint(unit, partyLevel);
      ctx.fillText(lvText, x, barY);
      x += lvW + ENEMY_LEVEL_GAP;
    }
    ctx.font = ENEMY_NAME_FONT;
    ctx.strokeText(unit.name, x, barY);
    ctx.fillStyle = unit.isRecruitable ? "#fef08a" : "#e8dfd0";
    ctx.fillText(unit.name, x, barY);
    ctx.textAlign = "center";
  };

  // narrower HP bar than the pre-HUD-pass 140 / 114 (item 7)
  function enemyPlateWidth(unit) {
    return unit && unit.isBoss ? 112 : 96;
  }

  // entries: [{ id, x, y, nameW, barW, index? }]  opts: { width, minGap, edge, bandH }
  // returns (input index order): [{ id, index, x, nameX, barX, barW, nameW, w }]
  function enemyPlateLayout(entries, opts) {
    var width = (opts && opts.width) || 960;
    var gap = opts && opts.minGap != null ? opts.minGap : ENEMY_PLATE_GAP;
    var edge = opts && opts.edge != null ? opts.edge : 8;
    var bandH = opts && opts.bandH != null ? opts.bandH : 26;
    var list = [];
    (entries || []).forEach(function (e, i) {
      var nameW = Math.max(0, Number(e.nameW) || 0);
      var barW = Math.max(0, Number(e.barW) || 0);
      var w = Math.max(nameW, barW) + ENEMY_PLATE_PAD;
      var cx = Math.max(w / 2 + edge, Math.min(width - w / 2 - edge, Number(e.x) || 0));
      list.push({
        id: e.id,
        index: e.index != null ? e.index : i,
        y: Number(e.y) || 0,
        nameW: nameW,
        barW: barW,
        w: w,
        cx: cx
      });
    });

    // group foes into horizontal bands (a band = anchors within bandH of its first entry)
    list.sort(function (a, b) { return a.y - b.y || a.cx - b.cx || a.index - b.index; });
    var bands = [];
    var band = null;
    list.forEach(function (item) {
      if (!band || Math.abs(item.y - band.y) >= bandH) {
        band = { y: item.y, items: [] };
        bands.push(band);
      }
      band.items.push(item);
    });

    bands.forEach(function (b) {
      var items = b.items;
      items.sort(function (p, q) { return p.cx - q.cx || p.index - q.index; });
      var i, cur, prev;
      // left -> right: push each plate clear of the one before it
      for (i = 1; i < items.length; i++) {
        prev = items[i - 1];
        cur = items[i];
        var minCx = prev.cx + (prev.w + cur.w) / 2 + gap;
        if (cur.cx < minCx) cur.cx = minCx;
      }
      // clamp inside the stage edges — never push an earlier plate leftwards,
      // because that can undo the left->right spacing pass above and let
      // foes' plates overlap again (T0198).
      for (i = items.length - 1; i >= 0; i--) {
        cur = items[i];
        var minEdge = cur.w / 2 + edge;
        var maxCx = width - minEdge;
        if (cur.cx < minEdge) cur.cx = minEdge;
        else if (cur.cx > maxCx) cur.cx = maxCx;
      }
      // spacing pass again: clamping to the stage edge can pull a later plate
      // left of the required gap, so re-push each plate clear of its
      // predecessor (guarantees the T0198 no-overlap invariant)
      for (i = 1; i < items.length; i++) {
        prev = items[i - 1];
        cur = items[i];
        var minCx2 = prev.cx + (prev.w + cur.w) / 2 + gap;
        if (cur.cx < minCx2) cur.cx = minCx2;
      }
      // final left-edge safety (only reachable when a row cannot fit the stage at all)
      for (i = 0; i < items.length; i++) {
        var minEdge = items[i].w / 2 + edge;
        if (items[i].cx < minEdge) items[i].cx = minEdge;
      }
    });

    var out = list.map(function (item) {
      return {
        id: item.id,
        index: item.index,
        x: item.cx,
        nameX: item.cx,
        barX: Math.round(item.cx - item.barW / 2),
        barW: item.barW,
        nameW: item.nameW,
        w: item.w
      };
    });
    out.sort(function (a, b) { return a.index - b.index; });
    return out;
  }

  // Cached per-frame lookup for the active enemies: { unitId: layoutEntry }.
  // Keyed by the enemy set + stage width + (2D) camera pan so the cache survives
  // frames while nothing moved. Missing getEnemies() (unit tests) -> empty map.
  BattleCanvasRenderer.prototype._enemyPlateMap = function (ctx, engine) {
    var enemies = (engine && typeof engine.getEnemies === "function") ? engine.getEnemies() : [];
    var self = this;
    var width = this.width || 960;
    var key = width + "|" + Math.round(this.camX || 0) + "|" + Math.round(this.camY || 0) + "|" +
      enemies.map(function (u) {
        return u.id + (u.alive ? "+" : "-") + (u.isBoss ? "B" : "") + ":" + u.name + ":L" +
          (u.level != null ? u.level : "");
      }).join(",");
    if (this._plateCache && this._plateCache.key === key) return this._plateCache.map;

    var entries = [];
    if (ctx && typeof ctx.measureText === "function") {
      ctx.save();
      ctx.font = ENEMY_NAME_FONT;
      enemies.forEach(function (u, idx) {
        if (!u.alive) return;
        var pos = self.getUnitPosition(engine, u.id) || { x: 0, y: 0 };
        entries.push({
          id: u.id,
          index: idx,
          x: pos.x,
          y: pos.y,
          nameW: self._enemyNameRowWidth(ctx, u),
          barW: enemyPlateWidth(u)
        });
      });
      ctx.restore();
    }
    var layout = enemyPlateLayout(entries, { width: width });
    var map = {};
    layout.forEach(function (e) { map[e.id] = e; });
    this._plateCache = { key: key, map: map };
    return map;
  };

  BattleCanvasRenderer.enemyPlateLayout = enemyPlateLayout;
  BattleCanvasRenderer.enemyPlateWidth = enemyPlateWidth;
  BattleCanvasRenderer.ENEMY_NAME_FONT = ENEMY_NAME_FONT;
  BattleCanvasRenderer.enemyLevelLabel = enemyLevelLabel;
  BattleCanvasRenderer.enemyLevelTint = enemyLevelTint;
  BattleCanvasRenderer.enemyPartyLevel = enemyPartyLevel;
  BattleCanvasRenderer.ENEMY_LEVEL_FONT = ENEMY_LEVEL_FONT;
  BattleCanvasRenderer.ENEMY_LEVEL_GAP = ENEMY_LEVEL_GAP;
  BattleCanvasRenderer.ENEMY_LEVEL_COLORS = ENEMY_LEVEL_COLORS;
  BattleCanvasRenderer.AFFINITY_MARK_FONT = AFFINITY_MARK_FONT;

  RPG.Render.BattleCanvasRenderer = BattleCanvasRenderer;
})((window.RPG = window.RPG || {}));
