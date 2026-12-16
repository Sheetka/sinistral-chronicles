(function (RPG) {
  RPG.Render = RPG.Render || {};

  // Lufia II rear-view Canvas battle renderer with 2.5D Diorama depth pass
  // (soft background DOF, drifting light rays, parallax camera sway, blurred foreground leaves/stones)
  // and a clean, flat Debug View toggle.
  function BattleCanvasRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 960;
    this.height = 460;
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    this.renderMode = "diorama"; // "diorama" | "debug"
    this.time = 0;
    this.fps = 60;

    // Subtle parallax camera state
    this.pointerX = 0; // -1..1
    this.pointerY = 0; // -1..1
    this.camX = 0;
    this.camY = 0;

    this.unitAnims = {}; // { [unitId]: { offsetX, offsetY, flash, shake } }
    this.vfxList = [];
    this.floatTexts = [];
    this.bannerText = "";
    this.bannerTimer = 0;
    this.bannerIsIp = false;
    this.bannerIsRecruit = false;

    this.hoveredUnitId = null;
    this.targetCandidateIds = [];
    this.selectedTargetIds = [];

    this._lastUnitRects = {}; // Screen-space hit-testing rects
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
    }
  };

  BattleCanvasRenderer.prototype.setPointerNormalized = function (nx, ny) {
    this.pointerX = Math.max(-1, Math.min(1, nx || 0));
    this.pointerY = Math.max(-1, Math.min(1, ny || 0));
  };

  BattleCanvasRenderer.prototype.resetEffects = function () {
    this.unitAnims = {};
    this.vfxList = [];
    this.floatTexts = [];
    this.bannerText = "";
    this.bannerTimer = 0;
    this.bannerIsIp = false;
    this.bannerIsRecruit = false;
  };

  BattleCanvasRenderer.prototype.setTargetState = function (candidateIds, selectedIds) {
    this.targetCandidateIds = candidateIds || [];
    this.selectedTargetIds = selectedIds || [];
  };

  BattleCanvasRenderer.prototype.getUnitAtPoint = function (canvasX, canvasY) {
    var ids = Object.keys(this._lastUnitRects);
    for (var i = 0; i < ids.length; i++) {
      var r = this._lastUnitRects[ids[i]];
      if (canvasX >= r.x && canvasX <= r.x + r.w && canvasY >= r.y && canvasY <= r.y + r.h) {
        return ids[i];
      }
    }
    return null;
  };

  BattleCanvasRenderer.prototype.triggerEvent = function (ev, engine) {
    if (!ev) return;

    if (ev.type === "announce") {
      this.bannerText = ev.text;
      this.bannerTimer = 1.75;
      this.bannerIsIp = !!ev.isIp;
      this.bannerIsRecruit = !!ev.isRecruit;
    } else if (ev.type === "lunge") {
      var u = engine.getUnit(ev.unitId);
      if (u) {
        var anim = this._ensureAnim(ev.unitId);
        // Diagonal lunge: heroes bottom-left -> top-right; enemies top-right -> bottom-left
        anim.offsetX = u.side === "hero" ? 26 : -26;
        anim.offsetY = u.side === "hero" ? -18 : 18;
      }
    } else if (ev.type === "vfx") {
      var targets = ev.targetIds || [];
      for (var i = 0; i < targets.length; i++) {
        var pos = this.getUnitPosition(engine, targets[i]);
        if (pos) {
          this.vfxList.push({
            effect: ev.effect || "physical",
            x: pos.x,
            y: pos.y,
            age: 0,
            duration: ev.effect === "recruit_success" ? 0.85 : ev.isIp ? 0.58 : 0.44,
            isIp: !!ev.isIp
          });
        }
      }
    } else if (ev.type === "damage") {
      var dAnim = this._ensureAnim(ev.targetId);
      dAnim.flash = 0.28;
      dAnim.shake = 0.3;
      var dPos = this.getUnitPosition(engine, ev.targetId);
      if (dPos) {
        var prefix = ev.label ? ev.label + " " : "-";
        this.floatTexts.push({
          text: prefix + ev.amount,
          subtext: ev.affinity === "weak" ? "WEAK!" : ev.affinity === "resist" ? "RESIST" : ev.isCrit ? "CRIT!" : "",
          color: ev.color || "#f8fafc",
          x: dPos.x + (Math.random() * 14 - 7),
          y: dPos.y - 34,
          age: 0,
          duration: 1.05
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
          y: fPos.y - 46,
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
          color: "#f59e0b",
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
      this.unitAnims[unitId] = { offsetX: 0, offsetY: 0, flash: 0, shake: 0 };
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
      var spacingX = count <= 2 ? 148 : 128;
      var rightEdge = this.width - 110;
      var startX = rightEdge - (count - 1) * spacingX;
      var x = startX + unit.slotIndex * spacingX;
      var y = unit.isBoss
        ? 152
        : 162 + unit.slotIndex * 22;
      return { x: x, y: y };
    } else {
      // Hero party anchored bottom-left in a clean diagonal tactical spread
      var heroes = engine.getHeroes();
      var hCount = heroes.length;
      var hSpacingX = hCount <= 2 ? 128 : 108;
      var hStartX = 104;
      var hx = hStartX + unit.slotIndex * hSpacingX;
      var hy = 316 + unit.slotIndex * 20;
      return { x: hx, y: hy };
    }
  };

  BattleCanvasRenderer.prototype.update = function (dt) {
    this.time += dt;
    if (dt > 0) {
      this.fps = Math.round(this.fps * 0.9 + (1 / dt) * 0.1);
    }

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
      a.offsetX *= Math.pow(0.001, dt);
      a.offsetY *= Math.pow(0.001, dt);
      if (Math.abs(a.offsetY) < 0.4) a.offsetY = 0;
      a.flash = Math.max(0, a.flash - dt);
      a.shake = Math.max(0, a.shake - dt);
    });

    this.vfxList = this.vfxList.filter(function (v) {
      v.age += dt;
      return v.age < v.duration;
    });

    this.floatTexts = this.floatTexts.filter(function (ft) {
      ft.age += dt;
      ft.y -= dt * 34;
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

    ctx.clearRect(0, 0, this.width, this.height);
    this._lastUnitRects = {};

    if (isDebug) {
      this._drawFlatDebugBackdrop(ctx, theme);
    } else {
      this._drawDioramaBackdrop(ctx, theme);
      this._drawLightRays(ctx, theme, 0.72);
      this._drawAmbientMotes(ctx, theme, false);
    }

    // Draw enemies (upper half, affected by 1.0x camera sway in diorama mode)
    var enemies = engine.getEnemies();
    for (var i = 0; i < enemies.length; i++) {
      this._drawEnemy(ctx, engine, enemies[i], isDebug);
    }

    // Draw heroes (lower foreground - Lufia II rear-view formation)
    var heroes = engine.getHeroes();
    for (var j = 0; j < heroes.length; j++) {
      this._drawHero(ctx, engine, heroes[j], isDebug);
    }

    // Draw VFX in arena plane
    for (var v = 0; v < this.vfxList.length; v++) {
      this._drawVfx(ctx, this.vfxList[v]);
    }

    // Foreground diorama depth pass (blurred leaves/stones + foreground motes + vignette)
    if (!isDebug) {
      this._drawAmbientMotes(ctx, theme, true);
      this._drawDioramaForeground(ctx, theme);
      this._drawSoftVignette(ctx);
    }

    // Draw floating numbers / status tags on top of foreground blur for razor-sharp readability
    for (var f = 0; f < this.floatTexts.length; f++) {
      this._drawFloatText(ctx, this.floatTexts[f]);
    }

    // Draw action announcement banner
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
        skyTop: "#0c1e35", skyMid: "#1e4b6e", skyBot: "#4c8a8a",
        orb: "rgba(254, 243, 199, 0.55)",
        farMount: "#17374b", nearMount: "#12322b"
      },
      cavern: {
        skyTop: "#050914", skyMid: "#0f2144", skyBot: "#1e3a6e",
        orb: "rgba(125, 211, 252, 0.35)",
        farMount: "#0e1d36", nearMount: "#162a4d"
      },
      shrine: {
        skyTop: "#0d0618", skyMid: "#2e1065", skyBot: "#581c87",
        orb: "rgba(250, 204, 21, 0.32)",
        farMount: "#1e1038", nearMount: "#2a1242"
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
      meadow: { top: "#1b5e36", mid: "#134227", bot: "#0b2418", pool: "rgba(134, 239, 172, 0.16)", grid: "rgba(187, 247, 208, 0.08)", haze: "rgba(110, 200, 180, 0.24)" },
      cavern: { top: "#1e3a5f", mid: "#162947", bot: "#0b1426", pool: "rgba(125, 211, 252, 0.16)", grid: "rgba(125, 211, 252, 0.1)", haze: "rgba(56, 189, 248, 0.22)" },
      shrine: { top: "#3b1b59", mid: "#241138", bot: "#11081c", pool: "rgba(250, 204, 21, 0.12)", grid: "rgba(250, 204, 21, 0.08)", haze: "rgba(168, 85, 247, 0.24)" }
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
    var anim = this.unitAnims[unit.id] || { offsetX: 0, offsetY: 0, flash: 0, shake: 0 };

    var bob = isDebug ? 0 : Math.sin(this.time * 3 + unit.slotIndex) * 2.5;
    var shakeX = anim.shake > 0 ? Math.sin(this.time * 65) * 6 : 0;
    var x = basePos.x + anim.offsetX + shakeX;
    var y = basePos.y + anim.offsetY + bob;

    var scale = unit.isBoss ? 6.5 : unit.isRecruitable ? 4.8 : 5;
    var sprite = RPG.Render.Sprites.getSprite(unit.spriteKey, unit.palette);
    var drawW = sprite ? sprite.width * scale : 64;
    var drawH = sprite ? sprite.height * scale : 64;

    var isSelected = this.selectedTargetIds.indexOf(unit.id) !== -1;
    var isCandidate = this.targetCandidateIds.indexOf(unit.id) !== -1;
    var isActive = engine.activeUnitId === unit.id;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.44)";
    ctx.beginPath();
    ctx.ellipse(basePos.x, basePos.y + drawH * 0.46, drawW * 0.44, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Recruitable hero golden aura ring
    if (unit.isRecruitable) {
      var rPulse = 0.45 + Math.sin(this.time * 4.2) * 0.2;
      ctx.strokeStyle = "rgba(250, 204, 21, " + rPulse.toFixed(2) + ")";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.46, drawW * 0.56, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active / target ground ring
    if (isSelected || isActive) {
      ctx.strokeStyle = isSelected ? "#facc15" : "#ef4444";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.46, drawW * 0.52, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isCandidate) {
      ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.46, drawW * 0.5, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sprite
    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (anim.flash > 0) {
        ctx.filter = "brightness(2.8)";
      }
      ctx.drawImage(sprite, Math.round(x - drawW / 2), Math.round(y - drawH / 2), drawW, drawH);
      ctx.restore();
    }

    // Store clickable hitbox in screen-space coordinates
    var rect = {
      x: basePos.x - drawW / 2 - 14,
      y: basePos.y - drawH / 2 - 20,
      w: drawW + 28,
      h: drawH + 54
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

    // Recruitable badge above sprite
    if (unit.isRecruitable) {
      var activeActor = engine.getActiveUnit();
      var recruitInfo = RPG.Engine.Formulas.calculateRecruitChance(
        activeActor && activeActor.side === "hero" ? activeActor : null,
        unit
      );
      var tagY = y - drawH / 2 - (isSelected ? 34 : 18);
      var tagW = 94;
      ctx.save();
      ctx.fillStyle = "rgba(120, 53, 15, 0.9)";
      ctx.fillRect(basePos.x - tagW / 2, tagY - 12, tagW, 16);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 1;
      ctx.strokeRect(basePos.x - tagW / 2, tagY - 12, tagW, 16);
      ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef08a";
      ctx.fillText("★ RECRUIT " + recruitInfo.percent + "%", basePos.x, tagY);
      ctx.restore();
    }

    // Target arrow indicator above selected enemy
    if (isSelected) {
      var arrowY = y - drawH / 2 - 22 + Math.sin(this.time * 8) * 4;
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(basePos.x, arrowY + 10);
      ctx.lineTo(basePos.x - 8, arrowY);
      ctx.lineTo(basePos.x + 8, arrowY);
      ctx.closePath();
      ctx.fill();
    }

    // Clean enemy nameplate + HP bar + status badges below sprite
    var barW = unit.isBoss ? 132 : 108;
    var barX = basePos.x - barW / 2;
    var barY = basePos.y + drawH * 0.54;

    ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = unit.isRecruitable ? "#fef08a" : "#f8fafc";
    ctx.fillText(unit.name, basePos.x, barY);

    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(barX, barY + 5, barW, 7);
    var hpRatio = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = hpRatio > 0.5 ? "#22c55e" : hpRatio > 0.25 ? "#f59e0b" : "#ef4444";
    ctx.fillRect(barX + 1, barY + 6, Math.round((barW - 2) * hpRatio), 5);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY + 5, barW, 7);

    if (unit.weaknesses && unit.weaknesses.length > 0) {
      var wText = "WK: " + unit.weaknesses.map(function (el) { return RPG.Data.ELEMENTS[el].short; }).join(" ");
      ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
      ctx.fillStyle = "#fdba74";
      ctx.fillText(wText, basePos.x, barY + 24);
    }

    this._drawStatusPills(ctx, unit, basePos.x, barY + 30);
  };

  BattleCanvasRenderer.prototype._drawHero = function (ctx, engine, unit, isDebug) {
    var rawPos = this.getUnitPosition(engine, unit.id);
    var basePos = {
      x: rawPos.x - this.camX,
      y: rawPos.y - this.camY * 0.5
    };
    var anim = this.unitAnims[unit.id] || { offsetX: 0, offsetY: 0, flash: 0, shake: 0 };
    var isActive = engine.activeUnitId === unit.id && engine.phase === "player_input";
    var isSelected = this.selectedTargetIds.indexOf(unit.id) !== -1;

    var stepForward = isActive ? -14 : 0;
    var shakeX = anim.shake > 0 ? Math.sin(this.time * 65) * 6 : 0;
    var x = basePos.x + anim.offsetX + shakeX;
    var y = basePos.y + anim.offsetY + stepForward;

    var scale = 5.2;
    var sprite = RPG.Render.Sprites.getSprite(unit.spriteKey, unit.palette);
    var drawW = sprite ? sprite.width * scale : 72;
    var drawH = sprite ? sprite.height * scale : 84;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    ctx.beginPath();
    ctx.ellipse(basePos.x, basePos.y + drawH * 0.42 + stepForward, 36, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isActive || isSelected) {
      ctx.strokeStyle = isSelected ? "#4ade80" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.42 + stepForward, 44, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (unit.alive && unit.guarding) {
      ctx.strokeStyle = "rgba(96, 165, 250, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 42, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (unit.alive && unit.ip >= 50) {
      var pulse = 0.25 + Math.sin(this.time * 5) * 0.12;
      ctx.strokeStyle = "rgba(245, 158, 11, " + pulse.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.42 + stepForward, 48, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (!unit.alive) {
        ctx.globalAlpha = 0.28;
      } else if (anim.flash > 0) {
        ctx.filter = "brightness(2.8)";
      }
      ctx.drawImage(sprite, Math.round(x - drawW / 2), Math.round(y - drawH / 2), drawW, drawH);
      ctx.restore();
    }

    var rect = {
      x: basePos.x - drawW / 2 - 12,
      y: basePos.y - drawH / 2 - 18,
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

    this._drawStatusPills(ctx, unit, basePos.x, y - drawH / 2 - 10);
  };

  BattleCanvasRenderer.prototype._drawStatusPills = function (ctx, unit, cx, y) {
    var keys = Object.keys(unit.statuses || {});
    if (keys.length === 0) return;

    var pillW = 36;
    var gap = 4;
    var totalW = keys.length * pillW + (keys.length - 1) * gap;
    var startX = cx - totalW / 2;

    ctx.font = "700 9px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";

    for (var i = 0; i < keys.length; i++) {
      var def = RPG.Data.STATUSES[keys[i]];
      if (!def) continue;
      var px = startX + i * (pillW + gap);
      ctx.fillStyle = def.bg;
      ctx.fillRect(px, y, pillW, 14);
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(px, y, pillW, 14);
      ctx.fillStyle = def.color;
      ctx.fillText(def.short, px + pillW / 2, y + 10);
    }
  };

  BattleCanvasRenderer.prototype._drawVfx = function (ctx, v) {
    var t = v.age / v.duration;
    var alpha = 1 - t;
    var vx = v.x - this.camX;
    var vy = v.y - this.camY * 0.5;
    ctx.save();

    if (v.isIp) {
      ctx.strokeStyle = "rgba(250, 204, 21, " + (alpha * 0.9).toFixed(2) + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(vx, vy, 18 + t * 56, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (v.effect === "recruit" || v.effect === "recruit_success") {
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
      ctx.fillStyle = "rgba(251, 146, 60, " + (alpha * 0.65).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(vx, vy, 14 + t * 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(254, 240, 138, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (v.effect === "ice") {
      ctx.strokeStyle = "rgba(56, 189, 248, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      var ir = 12 + t * 40;
      for (var i = 0; i < 6; i++) {
        var ang = (Math.PI / 3) * i + t;
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(vx + Math.cos(ang) * ir, vy + Math.sin(ang) * ir);
        ctx.stroke();
      }
    } else if (v.effect === "lightning") {
      ctx.strokeStyle = "rgba(250, 204, 21, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(vx, vy - 110);
      ctx.lineTo(vx - 14, vy - 58);
      ctx.lineTo(vx + 12, vy - 24);
      ctx.lineTo(vx - 6, vy + 8);
      ctx.stroke();
    } else if (v.effect === "holy" || v.effect === "buff") {
      ctx.strokeStyle = v.effect === "holy"
        ? "rgba(74, 222, 128, " + alpha.toFixed(2) + ")"
        : "rgba(96, 165, 250, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(vx, vy + 24 - t * 56, 36, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.effect === "guard") {
      ctx.strokeStyle = "rgba(96, 165, 250, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(vx, vy, 24 + t * 24, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(248, 250, 252, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(vx - 28, vy - 28);
      ctx.lineTo(vx - 28 + t * 56, vy - 28 + t * 56);
      ctx.stroke();
    }

    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawFloatText = function (ctx, ft) {
    var alpha = Math.min(1, 1.4 - (ft.age / ft.duration) * 1.4);
    var fx = ft.x - this.camX;
    var fy = ft.y - this.camY * 0.5;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.textAlign = "center";
    ctx.font = "800 20px 'Segoe UI', system-ui, sans-serif";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(9, 9, 11, 0.9)";
    ctx.strokeText(ft.text, fx, fy);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, fx, fy);

    if (ft.subtext) {
      ctx.font = "800 11px 'Segoe UI', system-ui, sans-serif";
      ctx.strokeText(ft.subtext, fx, fy - 20);
      ctx.fillStyle = "#fde047";
      ctx.fillText(ft.subtext, fx, fy - 20);
    }
    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawBanner = function (ctx) {
    var alpha = Math.min(1, this.bannerTimer * 2.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    var w = 560;
    var h = 34;
    var x = (this.width - w) / 2;
    var y = 14;

    ctx.fillStyle = this.bannerIsRecruit
      ? "rgba(88, 28, 135, 0.92)"
      : this.bannerIsIp
        ? "rgba(120, 53, 15, 0.92)"
        : "rgba(15, 23, 42, 0.88)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = this.bannerIsRecruit
      ? "#fde047"
      : this.bannerIsIp
        ? "#f59e0b"
        : "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);

    ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = this.bannerIsRecruit || this.bannerIsIp ? "#fef3c7" : "#f8fafc";
    ctx.fillText(this.bannerText, this.width / 2, y + 22);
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

  RPG.Render.BattleCanvasRenderer = BattleCanvasRenderer;
})((window.RPG = window.RPG || {}));
