(function (RPG) {
  RPG.Render = RPG.Render || {};

  // ============================================================================
  // T0129 — LIGHTWEIGHT BATTLE BASE RENDERER (extracted from battleCanvas.js)
  // battle3d.js extends this instead of the 2D BattleCanvasRenderer. It carries only
  // the shared state, the update loop, the event choreography and every 2D HUD
  // overlay the 3D pass still paints over its blit (enemy plates, status pills,
  // affinity marks, intent pill, chevron, VFX, float text, banner, debug HUD).
  // The 2D diorama layers / light shafts / foreground leaves / 2D sprite unit draws
  // stay archived in src/render/battleCanvas.js (no longer booted by index.html).
  // ============================================================================

  function BattleBaseRenderer(canvas) {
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
    // B0002: the banner's top offset in logical px. Default 30 clears the
    // DOM turn strip on its own; battleUI._renderTurnStrip measures the real
    // strip bottom each render and pushes the exact clearance here.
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

  BattleBaseRenderer.prototype._initMotes = function (count) {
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

  BattleBaseRenderer.prototype.setRenderMode = function (mode) {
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

  BattleBaseRenderer.prototype.setPointerNormalized = function (nx, ny) {
    this.pointerX = Math.max(-1, Math.min(1, nx || 0));
    this.pointerY = Math.max(-1, Math.min(1, ny || 0));
  };

  BattleBaseRenderer.prototype.resetEffects = function () {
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

  BattleBaseRenderer.prototype.setTargetState = function (candidateIds, selectedIds) {
    this.targetCandidateIds = candidateIds || [];
    this.selectedTargetIds = selectedIds || [];
  };

  // Battle hit-test hotfix (v0.7.13-alpha.004): undo the frame's camera transform
  // (action zoom + focus pan + shake) so a click lands in the same logical space
  // the hit rects live in.
  BattleBaseRenderer.prototype.toLogicalPoint = function (canvasX, canvasY) {
    var t = this._viewT || { z: 1, dx: 0, dy: 0 };
    var z = t.z || 1;
    return { x: (canvasX - t.dx) / z, y: (canvasY - t.dy) / z };
  };

  BattleBaseRenderer.prototype.getUnitAtPoint = function (canvasX, canvasY) {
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

  BattleBaseRenderer.prototype._spawnImpactParticles = function (x, y, element, count, power) {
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

  BattleBaseRenderer.prototype.triggerEvent = function (ev, engine) {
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

  BattleBaseRenderer.prototype._ensureAnim = function (unitId) {
    if (!this.unitAnims[unitId]) {
      this.unitAnims[unitId] = { offsetX: 0, offsetY: 0, flash: 0, shake: 0, pose: "idle", poseTimer: 0, scalePop: 1.0 };
    }
    return this.unitAnims[unitId];
  };

  BattleBaseRenderer.prototype.getUnitPosition = function (engine, unitId) {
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

  BattleBaseRenderer.prototype.update = function (dt) {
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

  BattleBaseRenderer.prototype.render = function (engine) {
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
  BattleBaseRenderer.prototype._drawAmbientMotes = function (ctx, theme, foregroundOnly) {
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
  BattleBaseRenderer.prototype._drawSoftVignette = function (ctx) {
    var vGrad = ctx.createRadialGradient(
      this.width / 2, this.height / 2, this.width * 0.32,
      this.width / 2, this.height / 2, this.width * 0.62
    );
    vGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    /* T0034: vignette alpha pinned to the locked pick, a ~ 0.22 */
    vGrad.addColorStop(1, "rgba(5, 8, 16, 0.22)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, this.width, this.height);
  };
  // F0039: much smaller, muted dark-ink badges instead of the old bright 42x17 pills.
  BattleBaseRenderer.prototype._drawStatusPills = function (ctx, unit, cx, y) {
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
  BattleBaseRenderer.prototype._drawAffinityMarks = function (ctx, engine, unit, cx, y) {
    // Affinity marks (W/R badges under HP bar) removed per F0040.
    var Bes = RPG.Engine && RPG.Engine.Bestiary;
    var ps = engine && engine.partyState;
    if (!Bes || !ps || !unit || !unit.monsterId) return;
    return;
  };

  // E56 (U-05) — the small brass chevron floating over the hero whose command is being chosen.
  BattleBaseRenderer.prototype._drawActiveUnitChevron = function (ctx, cx, topY) {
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
  BattleBaseRenderer.prototype._drawEnemyIntentPill = function (ctx, engine, unit, cx, y) {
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

  BattleBaseRenderer.prototype._drawImpactParticles = function (ctx) {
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

  BattleBaseRenderer.prototype._drawVfx = function (ctx, v) {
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

  BattleBaseRenderer.prototype._drawFloatText = function (ctx, ft) {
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

  BattleBaseRenderer.prototype._drawBanner = function (ctx) {
    var alpha = Math.min(1, this.bannerTimer * 2.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    // D147 (banner shrunk) + B0002 (banner clears the turn strip): the action
    // banner is the battle's status message. It was 17 px type in a >= 560 px
    // box — since the frame fills the window (D145) that magnifies to ~26 px on
    // a 1440 px screen and reached under the turn-order pills, so D147 cut it
    // to 12 px / >= 320 and B0002 cuts it further to 11 px in a >= 264 px,
    // 24 px-tall box that starts at this.bannerTop — below the DOM strip
    // (battleUI pushes the measured clearance; 30 px fallback headless).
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

  BattleBaseRenderer.prototype._drawDebugHud = function (ctx, engine, theme) {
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
  BattleBaseRenderer.BANNER_FONT = BANNER_FONT;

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
  BattleBaseRenderer.prototype._enemyNameRowWidth = function (ctx, unit) {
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
  BattleBaseRenderer.prototype._drawEnemyNameRow = function (ctx, unit, nameX, barY, partyLevel) {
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
  BattleBaseRenderer.prototype._enemyPlateMap = function (ctx, engine) {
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

  BattleBaseRenderer.enemyPlateLayout = enemyPlateLayout;
  BattleBaseRenderer.enemyPlateWidth = enemyPlateWidth;
  BattleBaseRenderer.ENEMY_NAME_FONT = ENEMY_NAME_FONT;
  BattleBaseRenderer.enemyLevelLabel = enemyLevelLabel;
  BattleBaseRenderer.enemyLevelTint = enemyLevelTint;
  BattleBaseRenderer.enemyPartyLevel = enemyPartyLevel;
  BattleBaseRenderer.ENEMY_LEVEL_FONT = ENEMY_LEVEL_FONT;
  BattleBaseRenderer.ENEMY_LEVEL_GAP = ENEMY_LEVEL_GAP;
  BattleBaseRenderer.ENEMY_LEVEL_COLORS = ENEMY_LEVEL_COLORS;
  BattleBaseRenderer.AFFINITY_MARK_FONT = AFFINITY_MARK_FONT;

  // --- T0129: the retired 2D-only layers --------------------------------------
  // A missing WebGL / THREE context no longer falls back to the 2D battle art;
  // the stage shows one quiet notice instead (no console errors, no blank frame).
  // B0028: the notice says WHY the 3D pass is not drawing - the renderer stores
  // its failure on `this._notice`; no error stored = the short one-line message.
  function notice3DLines(err) {
    var msg = err && err.message ? String(err.message) : (err ? String(err) : "");
    var detail = msg.replace(/\s+/g, " ").slice(0, 120);
    var reason = "The 3D scene failed to build.";
    if (/needs window\.THREE|render3d modules missing/i.test(msg)) {
      reason = "The 3D engine files did not load (three.js or a render3d module is missing).";
    } else if (/webgl|context/i.test(msg)) {
      reason = "WebGL is not available in this browser or graphics driver.";
    }
    return { reason: reason, detail: detail };
  }
  BattleBaseRenderer.notice3DLines = notice3DLines;

  BattleBaseRenderer.prototype._draw3DUnavailableNotice = function (ctx) {
    if (!ctx) return;
    var w = this.width || 960, h = this.height || 460;
    ctx.save();
    ctx.fillStyle = "#0b0f17";
    ctx.fillRect(0, 0, w, h);
    if (typeof ctx.fillText === "function") {
      ctx.fillStyle = "#e8dcc4";
      ctx.font = "600 14px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("3D battle view unavailable", w / 2, h / 2);
      if (this._notice) {
        var nl = notice3DLines(this._notice);
        ctx.font = "400 12px Georgia, serif";
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(nl.reason, w / 2, h / 2 + 22);
        if (nl.detail) {
          ctx.font = "400 11px monospace";
          ctx.fillStyle = "#6b7688";
          ctx.fillText(nl.detail, w / 2, h / 2 + 42);
        }
      }
    }
    ctx.restore();
  };
  BattleBaseRenderer.prototype._drawDioramaBackdrop = function (ctx) { this._draw3DUnavailableNotice(ctx); };
  BattleBaseRenderer.prototype._drawFlatDebugBackdrop = function (ctx) { this._draw3DUnavailableNotice(ctx); };
  BattleBaseRenderer.prototype._drawLightRays = function () {};
  BattleBaseRenderer.prototype._drawDioramaForeground = function () {};
  // the 2D sprite passes are retired; battle3d.js overrides both. The base keeps a
  // HUD-only pass: it registers the clickable hit rect (getUnitAtPoint) and paints the
  // nameplate / HP bar / status pills when no 3D context is available.
  BattleBaseRenderer.prototype._drawEnemy = function (ctx, engine, unit, isDebug) {
    if (!unit || !unit.alive) return;
    var rawPos = this.getUnitPosition(engine, unit.id);
    if (!rawPos) return;
    var basePos = { x: rawPos.x - this.camX, y: rawPos.y - this.camY * 0.5 };
    var anim = this.unitAnims[unit.id] || { offsetX: 0, offsetY: 0, flash: 0, shake: 0, pose: "idle", scalePop: 1.0 };
    var bob = isDebug ? 0 : Math.sin(this.time * 2.8 + unit.slotIndex) * 2.4;
    var shakeX = anim.shake > 0 ? Math.sin(this.time * 85) * 9 : 0;
    var x = basePos.x + anim.offsetX + shakeX;
    var y = basePos.y + anim.offsetY + bob;
    var pop = anim.scalePop || 1.0;
    var drawW = 96 * pop, drawH = 104 * pop;
    var rect = {
      x: x - drawW / 2 - 12,
      y: y - drawH / 2 - 18,
      w: drawW + 24,
      h: drawH + 48
    };
    this._lastUnitRects[unit.id] = rect;
    if (!ctx || typeof ctx.fillRect !== "function") return;
    var plate = (this._enemyPlateMap(ctx, engine) || {})[unit.id] || null;
    var barW = plate ? plate.barW : enemyPlateWidth(unit);
    var barY = basePos.y - drawH * 0.5 - 12;
    var nameX = plate ? plate.nameX : basePos.x;
    var barX = plate ? plate.barX : Math.round(nameX - barW / 2);
    this._drawEnemyNameRow(ctx, unit, nameX, barY, enemyPartyLevel(engine));
    ctx.fillStyle = "rgba(10, 12, 18, 0.9)";
    ctx.fillRect(barX, barY + 5, barW, 8);
    var hpRatio = Math.max(0, (unit.hp || 0) / (unit.maxHp || 1));
    var t = this._hpBarTween || (this._hpBarTween = {});
    var hpCur = t[unit.id] == null ? hpRatio : t[unit.id];
    hpCur += (hpRatio - hpCur) * 0.15;
    t[unit.id] = hpCur;
    ctx.fillStyle = hpRatio > 0.5 ? "#991b1b" : hpRatio > 0.25 ? "#b45309" : "#ef4444";
    ctx.fillRect(barX + 1, barY + 6, Math.round((barW - 2) * hpCur), 6);
    ctx.strokeStyle = "#6e5a39";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY + 5, barW, 8);
    this._drawAffinityMarks(ctx, engine, unit, nameX, barY + 22);
    this._drawStatusPills(ctx, unit, nameX, barY + 24);
    this._drawEnemyIntentPill(ctx, engine, unit, nameX, barY + 45);
  };

  BattleBaseRenderer.prototype._drawHero = function (ctx, engine, unit, isDebug) {
    if (!unit) return;
    var rawPos = this.getUnitPosition(engine, unit.id);
    if (!rawPos) return;
    var basePos = { x: rawPos.x - this.camX, y: rawPos.y - this.camY * 0.5 };
    var anim = this.unitAnims[unit.id] || { offsetX: 0, offsetY: 0, flash: 0, shake: 0, pose: "idle", scalePop: 1.0 };
    var isActive = engine && engine.activeUnitId === unit.id && engine.phase === "player_input";
    var stepForward = isActive ? -14 : 0;
    var shakeX = anim.shake > 0 ? Math.sin(this.time * 82) * 8 : 0;
    var x = basePos.x + anim.offsetX + shakeX;
    var y = basePos.y + anim.offsetY + stepForward;
    if (unit.isMonster && unit.alive) y += Math.sin(this.time * 3.2 + 1.4) * 2.8;
    var pop = anim.scalePop || 1.0;
    var drawW = 88 * pop, drawH = 104 * pop;
    var rect = {
      x: x - drawW / 2 - 12,
      y: y - drawH / 2 - 18,
      w: drawW + 24,
      h: drawH + 36
    };
    this._lastUnitRects[unit.id] = rect;
    if (!ctx || typeof ctx.fillRect !== "function") return;
    if (unit.alive && unit.guarding) {
      ctx.strokeStyle = "rgba(125, 211, 252, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, Math.min(drawW, drawH) * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (isActive) this._drawActiveUnitChevron(ctx, basePos.x, y - drawH / 2 - 44);
    this._drawStatusPills(ctx, unit, basePos.x, y - drawH / 2 - 10);
  };

  RPG.Render.BattleBaseRenderer = BattleBaseRenderer;
})((window.RPG = window.RPG || {}));
