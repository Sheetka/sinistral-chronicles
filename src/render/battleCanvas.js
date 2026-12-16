(function (RPG) {
  RPG.Render = RPG.Render || {};

  // Clean Lufia II rear-view Canvas battle arena renderer.
  // Designed for readability and easy art replacement later.
  function BattleCanvasRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 960;
    this.height = 460;
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    this.time = 0;
    this.unitAnims = {}; // { [unitId]: { offsetX, offsetY, flash, shake } }
    this.vfxList = [];
    this.floatTexts = [];
    this.bannerText = "";
    this.bannerTimer = 0;
    this.bannerIsIp = false;

    this.hoveredUnitId = null;
    this.targetCandidateIds = [];
    this.selectedTargetIds = [];

    this._lastUnitRects = {}; // Used for hit-testing clicks/hover on Canvas
  }

  BattleCanvasRenderer.prototype.resetEffects = function () {
    this.unitAnims = {};
    this.vfxList = [];
    this.floatTexts = [];
    this.bannerText = "";
    this.bannerTimer = 0;
    this.bannerIsIp = false;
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
      this.bannerTimer = 1.6;
      this.bannerIsIp = !!ev.isIp;
    } else if (ev.type === "lunge") {
      var u = engine.getUnit(ev.unitId);
      if (u) {
        var anim = this._ensureAnim(ev.unitId);
        anim.offsetY = u.side === "hero" ? -28 : 24;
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
            duration: ev.isIp ? 0.58 : 0.44,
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
          subtext: "",
          color: ev.color || "#f8fafc",
          x: fPos.x,
          y: fPos.y - 46,
          age: 0,
          duration: 1.05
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
      var enemies = engine.getEnemies();
      var count = enemies.length;
      var spacing = count <= 2 ? 220 : 195;
      var startX = this.width / 2 - ((count - 1) * spacing) / 2;
      var x = startX + unit.slotIndex * spacing;
      var y = unit.isBoss ? 158 : 178 + (unit.slotIndex % 2 === 1 ? -14 : 6);
      return { x: x, y: y };
    } else {
      var heroes = engine.getHeroes();
      var hCount = heroes.length;
      var hSpacing = 175;
      var hStartX = this.width / 2 - ((hCount - 1) * hSpacing) / 2;
      var hx = hStartX + unit.slotIndex * hSpacing;
      var hy = 358;
      return { x: hx, y: hy };
    }
  };

  BattleCanvasRenderer.prototype.update = function (dt) {
    this.time += dt;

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
  };

  BattleCanvasRenderer.prototype.render = function (engine) {
    var ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    this._lastUnitRects = {};

    this._drawBackdrop(ctx, engine.encounter.theme || "meadow");

    // Draw enemies (upper half)
    var enemies = engine.getEnemies();
    for (var i = 0; i < enemies.length; i++) {
      this._drawEnemy(ctx, engine, enemies[i]);
    }

    // Draw heroes (lower foreground - Lufia II rear-view formation)
    var heroes = engine.getHeroes();
    for (var j = 0; j < heroes.length; j++) {
      this._drawHero(ctx, engine, heroes[j]);
    }

    // Draw VFX
    for (var v = 0; v < this.vfxList.length; v++) {
      this._drawVfx(ctx, this.vfxList[v]);
    }

    // Draw floating numbers / status tags
    for (var f = 0; f < this.floatTexts.length; f++) {
      this._drawFloatText(ctx, this.floatTexts[f]);
    }

    // Draw action announcement banner
    if (this.bannerTimer > 0 && this.bannerText) {
      this._drawBanner(ctx);
    }
  };

  BattleCanvasRenderer.prototype._drawBackdrop = function (ctx, theme) {
    var palettes = {
      meadow: { skyTop: "#0f172a", skyBot: "#1e3a5f", hill: "#1e293b", floorTop: "#14532d", floorBot: "#0f291e", grid: "rgba(134, 239, 172, 0.1)" },
      cavern: { skyTop: "#090d16", skyBot: "#172554", hill: "#1e293b", floorTop: "#1e293b", floorBot: "#0f172a", grid: "rgba(56, 189, 248, 0.12)" },
      shrine: { skyTop: "#12091c", skyBot: "#3b0764", hill: "#1f1235", floorTop: "#271738", floorBot: "#110a1a", grid: "rgba(250, 204, 21, 0.1)" }
    };
    var p = palettes[theme] || palettes.meadow;
    var horizonY = 128;

    // Sky gradient
    var skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, p.skyTop);
    skyGrad.addColorStop(1, p.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, horizonY);

    // Subtle distant silhouettes (clean minimalist horizon)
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

    // Arena floor gradient
    var floorGrad = ctx.createLinearGradient(0, horizonY, 0, this.height);
    floorGrad.addColorStop(0, p.floorTop);
    floorGrad.addColorStop(1, p.floorBot);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, this.width, this.height - horizonY);

    // Clean tactical perspective grid lines (classic Lufia II stage depth)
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

    // Horizon rule
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(this.width, horizonY);
    ctx.stroke();
  };

  BattleCanvasRenderer.prototype._drawEnemy = function (ctx, engine, unit) {
    if (!unit.alive) return;
    var basePos = this.getUnitPosition(engine, unit.id);
    var anim = this.unitAnims[unit.id] || { offsetX: 0, offsetY: 0, flash: 0, shake: 0 };

    var bob = Math.sin(this.time * 3 + unit.slotIndex) * 2.5;
    var shakeX = anim.shake > 0 ? Math.sin(this.time * 65) * 6 : 0;
    var x = basePos.x + anim.offsetX + shakeX;
    var y = basePos.y + anim.offsetY + bob;

    var scale = unit.isBoss ? 6.5 : 5;
    var sprite = RPG.Render.Sprites.getSprite(unit.spriteKey);
    var drawW = sprite ? sprite.width * scale : 64;
    var drawH = sprite ? sprite.height * scale : 64;

    var isSelected = this.selectedTargetIds.indexOf(unit.id) !== -1;
    var isCandidate = this.targetCandidateIds.indexOf(unit.id) !== -1;
    var isActive = engine.activeUnitId === unit.id;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(basePos.x, basePos.y + drawH * 0.46, drawW * 0.44, 11, 0, 0, Math.PI * 2);
    ctx.fill();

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

    // Store clickable hitbox
    this._lastUnitRects[unit.id] = {
      x: basePos.x - drawW / 2 - 14,
      y: basePos.y - drawH / 2 - 20,
      w: drawW + 28,
      h: drawH + 54
    };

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
    var barW = unit.isBoss ? 132 : 104;
    var barX = basePos.x - barW / 2;
    var barY = basePos.y + drawH * 0.54;

    ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(unit.name, basePos.x, barY);

    // HP bar background
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(barX, barY + 5, barW, 7);
    var hpRatio = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = hpRatio > 0.5 ? "#22c55e" : hpRatio > 0.25 ? "#f59e0b" : "#ef4444";
    ctx.fillRect(barX + 1, barY + 6, Math.round((barW - 2) * hpRatio), 5);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY + 5, barW, 7);

    // Compact weakness pills (clean tactical info)
    if (unit.weaknesses && unit.weaknesses.length > 0) {
      var wText = "WK: " + unit.weaknesses.map(function (el) { return RPG.Data.ELEMENTS[el].short; }).join(" ");
      ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
      ctx.fillStyle = "#fdba74";
      ctx.fillText(wText, basePos.x, barY + 24);
    }

    this._drawStatusPills(ctx, unit, basePos.x, barY + 30);
  };

  BattleCanvasRenderer.prototype._drawHero = function (ctx, engine, unit) {
    var basePos = this.getUnitPosition(engine, unit.id);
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

    // Active hero turn ring or ally target ring
    if (isActive || isSelected) {
      ctx.strokeStyle = isSelected ? "#4ade80" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.42 + stepForward, 44, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Guard aura ring
    if (unit.alive && unit.guarding) {
      ctx.strokeStyle = "rgba(96, 165, 250, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 42, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Full IP glow aura (>= 50 IP subtle amber pulse)
    if (unit.alive && unit.ip >= 50) {
      var pulse = 0.25 + Math.sin(this.time * 5) * 0.12;
      ctx.strokeStyle = "rgba(245, 158, 11, " + pulse.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(basePos.x, basePos.y + drawH * 0.42 + stepForward, 48, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sprite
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

    // Hitbox for ally targeting on Canvas
    this._lastUnitRects[unit.id] = {
      x: basePos.x - drawW / 2 - 12,
      y: basePos.y - drawH / 2 - 18,
      w: drawW + 24,
      h: drawH + 36
    };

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
    ctx.save();

    if (v.isIp) {
      ctx.strokeStyle = "rgba(250, 204, 21, " + (alpha * 0.9).toFixed(2) + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 18 + t * 56, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (v.effect === "fire") {
      ctx.fillStyle = "rgba(251, 146, 60, " + (alpha * 0.65).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(v.x, v.y, 14 + t * 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(254, 240, 138, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (v.effect === "ice") {
      ctx.strokeStyle = "rgba(56, 189, 248, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      var r = 12 + t * 40;
      for (var i = 0; i < 6; i++) {
        var ang = (Math.PI / 3) * i + t;
        ctx.beginPath();
        ctx.moveTo(v.x, v.y);
        ctx.lineTo(v.x + Math.cos(ang) * r, v.y + Math.sin(ang) * r);
        ctx.stroke();
      }
    } else if (v.effect === "lightning") {
      ctx.strokeStyle = "rgba(250, 204, 21, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(v.x, v.y - 110);
      ctx.lineTo(v.x - 14, v.y - 58);
      ctx.lineTo(v.x + 12, v.y - 24);
      ctx.lineTo(v.x - 6, v.y + 8);
      ctx.stroke();
    } else if (v.effect === "holy" || v.effect === "buff") {
      ctx.strokeStyle = v.effect === "holy"
        ? "rgba(74, 222, 128, " + alpha.toFixed(2) + ")"
        : "rgba(96, 165, 250, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(v.x, v.y + 24 - t * 56, 36, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.effect === "guard") {
      ctx.strokeStyle = "rgba(96, 165, 250, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 24 + t * 24, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Physical slash
      ctx.strokeStyle = "rgba(248, 250, 252, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(v.x - 28, v.y - 28);
      ctx.lineTo(v.x - 28 + t * 56, v.y - 28 + t * 56);
      ctx.stroke();
    }

    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawFloatText = function (ctx, ft) {
    var alpha = Math.min(1, 1.4 - (ft.age / ft.duration) * 1.4);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.textAlign = "center";
    ctx.font = "800 20px 'Segoe UI', system-ui, sans-serif";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(9, 9, 11, 0.9)";
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);

    if (ft.subtext) {
      ctx.font = "800 11px 'Segoe UI', system-ui, sans-serif";
      ctx.strokeText(ft.subtext, ft.x, ft.y - 20);
      ctx.fillStyle = "#fde047";
      ctx.fillText(ft.subtext, ft.x, ft.y - 20);
    }
    ctx.restore();
  };

  BattleCanvasRenderer.prototype._drawBanner = function (ctx) {
    var alpha = Math.min(1, this.bannerTimer * 2.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    var w = 540;
    var h = 34;
    var x = (this.width - w) / 2;
    var y = 14;

    ctx.fillStyle = this.bannerIsIp ? "rgba(120, 53, 15, 0.92)" : "rgba(15, 23, 42, 0.88)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = this.bannerIsIp ? "#f59e0b" : "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);

    ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = this.bannerIsIp ? "#fef3c7" : "#f8fafc";
    ctx.fillText(this.bannerText, this.width / 2, y + 22);
    ctx.restore();
  };

  RPG.Render.BattleCanvasRenderer = BattleCanvasRenderer;
})((window.RPG = window.RPG || {}));
