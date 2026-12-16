(function (RPG) {
  RPG.Render = RPG.Render || {};

  // 2.5D Diorama Overworld Clearing renderer with matching Debug View mode
  // and smooth JRPG battle transition wipe.
  function OverworldCanvasRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 960;
    this.height = 460;

    this.renderMode = "diorama"; // "diorama" | "debug"
    this.time = 0;
    this.fps = 60;
    this.camX = 0;
    this.camY = 0;
    this.pointerX = 0;
    this.pointerY = 0;

    this._fgCache = null;
    this._fireflies = this._initFireflies(24);
  }

  OverworldCanvasRenderer.prototype._initFireflies = function (count) {
    var list = [];
    for (var i = 0; i < count; i++) {
      var s = (i + 3) * 6131 + 12347;
      list.push({
        x: ((s * 13) % 1000) / 1000 * this.width,
        y: ((s * 29) % 1000) / 1000 * this.height,
        phase: ((s * 41) % 628) / 100,
        size: 1.8 + ((s * 53) % 100) / 50,
        speed: 10 + ((s * 67) % 100) / 8
      });
    }
    return list;
  };

  OverworldCanvasRenderer.prototype.setRenderMode = function (mode) {
    this.renderMode = mode === "debug" ? "debug" : "diorama";
    if (this.renderMode === "debug") {
      this.camX = 0;
      this.camY = 0;
    }
  };

  OverworldCanvasRenderer.prototype.setPointerNormalized = function (nx, ny) {
    this.pointerX = Math.max(-1, Math.min(1, nx || 0));
    this.pointerY = Math.max(-1, Math.min(1, ny || 0));
  };

  OverworldCanvasRenderer.prototype.update = function (dt) {
    this.time += dt;
    if (dt > 0) {
      this.fps = Math.round(this.fps * 0.9 + (1 / dt) * 0.1);
    }

    if (this.renderMode === "diorama") {
      var targetX = Math.sin(this.time * 0.45) * 5 + this.pointerX * 9;
      var targetY = Math.cos(this.time * 0.35) * 2.5 + this.pointerY * 4;
      var ease = 1 - Math.exp(-dt * 4);
      this.camX += (targetX - this.camX) * ease;
      this.camY += (targetY - this.camY) * ease;
    } else {
      this.camX = 0;
      this.camY = 0;
    }

    for (var i = 0; i < this._fireflies.length; i++) {
      var ff = this._fireflies[i];
      ff.x += Math.cos(this.time * 0.7 + ff.phase) * ff.speed * dt;
      ff.y += Math.sin(this.time * 0.9 + ff.phase * 1.4) * ff.speed * 0.7 * dt;
      if (ff.x < 10) ff.x = this.width - 10;
      if (ff.x > this.width - 10) ff.x = 10;
      if (ff.y < 10) ff.y = this.height - 10;
      if (ff.y > this.height - 10) ff.y = 10;
    }
  };

  OverworldCanvasRenderer.prototype._getForegroundLayer = function () {
    if (this._fgCache) return this._fgCache;
    var padX = 64;
    var padY = 24;
    var c = document.createElement("canvas");
    c.width = this.width + padX * 2;
    c.height = this.height + padY * 2;
    var g = c.getContext("2d");
    var w = c.width;
    var h = c.height;

    // Blurred overhanging canopy along top & lush leaves/stones in bottom corners
    g.fillStyle = "rgba(6, 42, 26, 0.88)";
    var topTufts = [
      [80, 14, 130, 44], [260, 4, 120, 36], [520, 0, 140, 32],
      [780, 6, 130, 38], [w - 80, 14, 140, 46]
    ];
    topTufts.forEach(function (t) {
      g.beginPath();
      g.ellipse(t[0], t[1], t[2], t[3], 0, 0, Math.PI * 2);
      g.fill();
    });

    // Bottom corner blurred leaves & mossy rocks
    g.fillStyle = "#16202e";
    g.beginPath();
    g.ellipse(72, h - 10, 88, 38, -0.15, 0, Math.PI * 2);
    g.ellipse(w - 78, h - 10, 92, 40, 0.14, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "#114429";
    g.beginPath();
    g.ellipse(38, h - 42, 68, 22, -0.45, 0, Math.PI * 2);
    g.ellipse(115, h - 14, 62, 16, -0.2, 0, Math.PI * 2);
    g.ellipse(w - 42, h - 44, 72, 22, 0.45, 0, Math.PI * 2);
    g.ellipse(w - 118, h - 14, 60, 16, 0.2, 0, Math.PI * 2);
    g.fill();

    this._fgCache = c;
    return c;
  };

  OverworldCanvasRenderer.prototype.render = function (overworld, transitionProgress) {
    var ctx = this.ctx;
    var isDebug = this.renderMode === "debug";
    ctx.clearRect(0, 0, this.width, this.height);

    ctx.save();
    if (!isDebug) {
      ctx.translate(-this.camX * 0.45, -this.camY * 0.45);
    }

    if (isDebug) {
      this._drawDebugGround(ctx, overworld);
    } else {
      this._drawDioramaGround(ctx, overworld);
    }

    // Draw click-to-walk destination ring
    if (overworld.player.moveTarget) {
      var mt = overworld.player.moveTarget;
      var pulse = 8 + Math.sin(this.time * 8) * 2.5;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(mt.x, mt.y, pulse, pulse * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Collect depth-sorted drawables (obstacles, landmarks, party, enemy packs) by Y
    var drawables = [];

    overworld.obstacles.forEach(function (ob) {
      drawables.push({ y: ob.y, kind: "obstacle", data: ob });
    });

    overworld.landmarks.forEach(function (lm) {
      drawables.push({ y: lm.y, kind: "landmark", data: lm });
    });

    overworld.packs.forEach(function (pk) {
      drawables.push({ y: pk.y, kind: "pack", data: pk });
    });

    var followers = overworld.getFollowerPositions();
    followers.forEach(function (f) {
      drawables.push({ y: f.y, kind: "follower", data: f });
    });

    drawables.push({ y: overworld.player.y, kind: "player", data: overworld.player });

    drawables.sort(function (a, b) { return a.y - b.y; });

    for (var i = 0; i < drawables.length; i++) {
      var item = drawables[i];
      if (item.kind === "obstacle") this._drawObstacle(ctx, item.data, isDebug);
      else if (item.kind === "landmark") this._drawLandmark(ctx, overworld, item.data, isDebug);
      else if (item.kind === "pack") this._drawPack(ctx, overworld, item.data, isDebug);
      else if (item.kind === "follower") this._drawHeroSprite(ctx, overworld.partyState, item.data.heroId, item.data.x, item.data.y, false, overworld.player.walkCycle);
      else if (item.kind === "player") {
        var leaderId = overworld.partyState.activeIds[0] || "maxim";
        this._drawHeroSprite(ctx, overworld.partyState, leaderId, item.data.x, item.data.y, true, item.data.walkCycle);
      }
    }

    // Nearby interaction prompt
    var nearby = overworld.getNearbyLandmark();
    if (nearby) {
      this._drawInteractPrompt(ctx, nearby);
    }

    // Floating overworld toasts
    for (var t = 0; t < overworld.toasts.length; t++) {
      var toast = overworld.toasts[t];
      var alpha = Math.min(1, 1.4 - (toast.age / toast.duration) * 1.4);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(9, 13, 22, 0.9)";
      ctx.strokeText(toast.text, toast.x, toast.y);
      ctx.fillStyle = toast.color;
      ctx.fillText(toast.text, toast.x, toast.y);
      ctx.restore();
    }

    ctx.restore();

    if (!isDebug) {
      this._drawOverworldAtmosphere(ctx);
      this._drawOverworldForeground(ctx);
    } else {
      this._drawDebugHud(ctx, overworld);
    }

    // Smooth JRPG encounter iris/flash transition
    if (transitionProgress > 0) {
      this._drawBattleTransition(ctx, overworld.player.x, overworld.player.y, transitionProgress);
    }
  };

  OverworldCanvasRenderer.prototype._drawDebugGround = function (ctx, overworld) {
    ctx.fillStyle = "#111b22";
    ctx.fillRect(0, 0, this.width, this.height);

    // 32px flat grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1;
    for (var x = 0; x <= this.width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (var y = 0; y <= this.height; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }

    // Walkable boundary box
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(60, 74, this.width - 120, this.height - 124);
    ctx.setLineDash([]);

    // Draw obstacle collision ellipses
    overworld.obstacles.forEach(function (ob) {
      ctx.strokeStyle = "rgba(244, 63, 94, 0.8)";
      ctx.fillStyle = "rgba(244, 63, 94, 0.12)";
      ctx.beginPath();
      ctx.ellipse(ob.x, ob.y, ob.rx, ob.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Draw patrol & aggro zones
    overworld.packs.forEach(function (pk) {
      if (pk.defeated) return;
      ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, pk.aggroRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(248, 113, 113, 0.85)";
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, pk.triggerRadius, 0, Math.PI * 2);
      ctx.stroke();
    });
  };

  OverworldCanvasRenderer.prototype._drawDioramaGround = function (ctx) {
    // Rich forest meadow clearing ground
    var bg = ctx.createRadialGradient(420, 240, 60, 480, 240, 560);
    bg.addColorStop(0, "#24663c");
    bg.addColorStop(0.55, "#17482b");
    bg.addColorStop(1, "#0b2418");
    ctx.fillStyle = bg;
    ctx.fillRect(-30, -30, this.width + 60, this.height + 60);

    // Biome edge accents: North-east Frost Cavern snow/ice patch
    var iceGrad = ctx.createRadialGradient(710, 125, 22, 700, 130, 165);
    iceGrad.addColorStop(0, "rgba(186, 230, 253, 0.34)");
    iceGrad.addColorStop(0.6, "rgba(56, 189, 248, 0.14)");
    iceGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = iceGrad;
    ctx.fillRect(520, 0, 420, 260);

    // Biome edge accents: South-east Sinistral Shrine obsidian stone circle
    var shrineGrad = ctx.createRadialGradient(796, 322, 16, 796, 322, 132);
    shrineGrad.addColorStop(0, "rgba(126, 34, 206, 0.38)");
    shrineGrad.addColorStop(0.65, "rgba(88, 28, 135, 0.16)");
    shrineGrad.addColorStop(1, "rgba(88, 28, 135, 0)");
    ctx.fillStyle = shrineGrad;
    ctx.fillRect(640, 200, 320, 250);

    ctx.strokeStyle = "rgba(250, 204, 21, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(796, 322, 74, 42, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Winding warm dirt / cobblestone clearing trails connecting Campfire -> Waystone -> 3 Zones
    ctx.save();
    ctx.strokeStyle = "rgba(180, 148, 102, 0.32)";
    ctx.lineWidth = 34;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(185, 266);
    ctx.quadraticCurveTo(330, 274, 515, 294);
    ctx.quadraticCurveTo(645, 308, 760, 320);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(260, 266);
    ctx.quadraticCurveTo(348, 198, 370, 152);
    ctx.quadraticCurveTo(510, 144, 650, 148);
    ctx.stroke();
    ctx.restore();

    // Subtle stepping stones along path
    ctx.fillStyle = "rgba(226, 232, 240, 0.16)";
    var stones = [
      [250, 268], [315, 275], [386, 282], [456, 288], [608, 304],
      [318, 212], [428, 152], [516, 148], [592, 148]
    ];
    stones.forEach(function (st) {
      ctx.beginPath();
      ctx.ellipse(st[0], st[1], 11, 6, 0.1, 0, Math.PI * 2);
      ctx.fill();
    });

    // Perimeter forest tree silhouettes around clearing border
    ctx.fillStyle = "#0b2e1c";
    for (var tx = 15; tx <= this.width; tx += 62) {
      ctx.beginPath();
      ctx.arc(tx, 34 + (tx % 2) * 8, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx, this.height - 16, 30, 0, Math.PI * 2);
      ctx.fill();
    }
    for (var ty = 60; ty <= this.height - 40; ty += 56) {
      ctx.beginPath();
      ctx.arc(22, ty, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(this.width - 20, ty, 32, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  OverworldCanvasRenderer.prototype._drawObstacle = function (ctx, ob, isDebug) {
    if (ob.kind === "pond") {
      ctx.save();
      ctx.fillStyle = isDebug ? "#1e3a5f" : "#0ea5e9";
      ctx.globalAlpha = isDebug ? 0.5 : 0.45;
      ctx.beginPath();
      ctx.ellipse(ob.x, ob.y, ob.rx, ob.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(186, 230, 253, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      if (!isDebug) {
        var shimmer = Math.sin(this.time * 2.6) * 6;
        ctx.strokeStyle = "rgba(224, 242, 254, 0.45)";
        ctx.beginPath();
        ctx.moveTo(ob.x - 24 + shimmer, ob.y - 6);
        ctx.lineTo(ob.x + 8 + shimmer, ob.y - 6);
        ctx.moveTo(ob.x - 8 - shimmer, ob.y + 8);
        ctx.lineTo(ob.x + 22 - shimmer, ob.y + 8);
        ctx.stroke();
      }
      ctx.restore();
    } else if (ob.kind === "tree") {
      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(ob.x, ob.y + 10, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Trunk
      ctx.fillStyle = "#5c3a21";
      ctx.fillRect(ob.x - 6, ob.y - 16, 12, 24);
      // Canopy
      ctx.fillStyle = "#15803d";
      ctx.beginPath();
      ctx.arc(ob.x, ob.y - 26, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(ob.x - 6, ob.y - 32, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (ob.kind === "stone") {
      // Waystone obelisk
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(ob.x, ob.y + 10, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#475569";
      ctx.fillRect(ob.x - 13, ob.y - 34, 26, 42);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(ob.x - 10, ob.y - 38, 20, 6);
      // Glowing carved rune
      var glow = 0.55 + Math.sin(this.time * 3.2) * 0.35;
      ctx.fillStyle = "rgba(56, 189, 248, " + glow.toFixed(2) + ")";
      ctx.fillRect(ob.x - 3, ob.y - 22, 6, 16);
    } else {
      // Mossy boulder
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(ob.x, ob.y + 8, ob.rx + 2, ob.ry * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.ellipse(ob.x, ob.y - 4, ob.rx, ob.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#166534";
      ctx.beginPath();
      ctx.ellipse(ob.x - 6, ob.y - 10, ob.rx * 0.55, ob.ry * 0.45, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  OverworldCanvasRenderer.prototype._drawLandmark = function (ctx, overworld, lm, isDebug) {
    if (lm.kind === "rest") {
      // Warm campfire radial light in diorama mode
      if (!isDebug) {
        var flicker = 64 + Math.sin(this.time * 11) * 6;
        var light = ctx.createRadialGradient(lm.x, lm.y, 4, lm.x, lm.y, flicker);
        light.addColorStop(0, "rgba(251, 146, 60, 0.36)");
        light.addColorStop(1, "rgba(251, 146, 60, 0)");
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.arc(lm.x, lm.y, flicker, 0, Math.PI * 2);
        ctx.fill();
      }
      // Stone ring & logs
      ctx.fillStyle = "#334155";
      for (var s = 0; s < 6; s++) {
        var ang = (Math.PI * 2 * s) / 6;
        ctx.beginPath();
        ctx.arc(lm.x + Math.cos(ang) * 14, lm.y + Math.sin(ang) * 9, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#78350f";
      ctx.fillRect(lm.x - 9, lm.y - 2, 18, 5);
      // Animated flame
      var flameH = 12 + Math.sin(this.time * 14) * 3;
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(lm.x - 7, lm.y);
      ctx.lineTo(lm.x, lm.y - flameH);
      ctx.lineTo(lm.x + 7, lm.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.moveTo(lm.x - 3, lm.y);
      ctx.lineTo(lm.x, lm.y - flameH * 0.6);
      ctx.lineTo(lm.x + 3, lm.y);
      ctx.closePath();
      ctx.fill();

      ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fed7aa";
      ctx.fillText("Campfire", lm.x, lm.y + 22);
    } else if (lm.kind === "lore") {
      ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText("Waystone", lm.x, lm.y + 16);
    }
  };

  OverworldCanvasRenderer.prototype._drawHeroSprite = function (ctx, partyState, heroId, x, y, isLeader, walkCycle) {
    var tmpl = RPG.Data.HEROES[heroId];
    if (!tmpl) return;
    var sprite = RPG.Render.Sprites.getSprite("ow_" + tmpl.spriteKey, tmpl.palette);
    var scale = isLeader ? 3.2 : 2.7;
    var w = sprite ? sprite.width * scale : 36;
    var h = sprite ? sprite.height * scale : 42;
    var bob = Math.abs(Math.sin(walkCycle + (isLeader ? 0 : 1.2))) * 2.5;

    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.ellipse(x, y + h * 0.36, w * 0.34, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isLeader) {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x, y + h * 0.36, w * 0.44, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, Math.round(x - w / 2), Math.round(y - h / 2 - bob), w, h);
      ctx.restore();
    }
  };

  OverworldCanvasRenderer.prototype._drawPack = function (ctx, overworld, pk, isDebug) {
    if (pk.defeated) {
      // Cleared marker on the ground
      ctx.save();
      ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(134, 239, 172, 0.65)";
      ctx.fillText("✓ " + pk.label + " Cleared", pk.homeX, pk.homeY);
      ctx.restore();
      return;
    }

    var sprite = RPG.Render.Sprites.getSprite(pk.spriteKey);
    var scale = pk.theme === "shrine" ? 3.3 : 2.9;
    var w = sprite ? sprite.width * scale : 42;
    var h = sprite ? sprite.height * scale : 42;
    var bob = isDebug ? 0 : Math.sin(this.time * 4 + pk.phase) * 2.5;

    // Ground shadow & threat ring
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(pk.x, pk.y + h * 0.38, w * 0.4, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pk.alerted ? "#ef4444" : "rgba(248, 113, 113, 0.45)";
    ctx.lineWidth = pk.alerted ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.ellipse(pk.x, pk.y + h * 0.38, w * 0.5, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, Math.round(pk.x - w / 2), Math.round(pk.y - h / 2 - bob), w, h);
      ctx.restore();
    }

    // Show recruitable star crest if that encounter's wandering hero hasn't been recruited yet
    var hasUnrecruited = pk.recruitHeroId && !overworld.partyState.roster[pk.recruitHeroId];
    if (hasUnrecruited) {
      var heroTmpl = RPG.Data.HEROES[pk.recruitHeroId];
      ctx.save();
      ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      ctx.fillText("★ " + (heroTmpl ? heroTmpl.name : "Hero") + " Recruitable", pk.x, pk.y - h / 2 - 14);
      ctx.restore();
    }

    // Alert exclamation popup when aggroed
    if (pk.alerted) {
      ctx.save();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(pk.x, pk.y - h / 2 - (hasUnrecruited ? 32 : 16), 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 13px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", pk.x, pk.y - h / 2 - (hasUnrecruited ? 28 : 12));
      ctx.restore();
    }

    // Pack label below sprite
    ctx.font = "600 11px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(pk.label, pk.x, pk.y + h * 0.58);
  };

  OverworldCanvasRenderer.prototype._drawInteractPrompt = function (ctx, lm) {
    var text = "[E] " + lm.actionLabel;
    ctx.save();
    ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
    var tw = ctx.measureText(text).width + 18;
    var px = lm.x - tw / 2;
    var py = lm.y - 44;
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(px, py, tw, 22);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px, py, tw, 22);
    ctx.fillStyle = "#e0f2fe";
    ctx.textAlign = "center";
    ctx.fillText(text, lm.x, py + 15);
    ctx.restore();
  };

  OverworldCanvasRenderer.prototype._drawOverworldAtmosphere = function (ctx) {
    // Drifting golden clearing sunbeams
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var rays = [
      { x: 180, w: 92, phase: 0.2 },
      { x: 470, w: 112, phase: 2.0 },
      { x: 740, w: 98, phase: 3.8 }
    ];
    for (var i = 0; i < rays.length; i++) {
      var r = rays[i];
      var x0 = r.x + Math.sin(this.time * 0.4 + r.phase) * 22 - this.camX * 0.7;
      var grad = ctx.createLinearGradient(x0, 0, x0 + 130, this.height);
      grad.addColorStop(0, "rgba(254, 249, 195, 0.11)");
      grad.addColorStop(1, "rgba(254, 249, 195, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x0, -10);
      ctx.lineTo(x0 + r.w, -10);
      ctx.lineTo(x0 + r.w + 135, this.height + 10);
      ctx.lineTo(x0 + 105, this.height + 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Floating sunlit fireflies
    ctx.save();
    ctx.fillStyle = "rgba(254, 240, 138, 0.72)";
    for (var f = 0; f < this._fireflies.length; f++) {
      var ff = this._fireflies[f];
      ctx.globalAlpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(this.time * 3 + ff.phase));
      ctx.beginPath();
      ctx.arc(ff.x - this.camX, ff.y - this.camY, ff.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  OverworldCanvasRenderer.prototype._drawOverworldForeground = function (ctx) {
    var fg = this._getForegroundLayer();
    ctx.save();
    ctx.filter = "blur(4px)";
    ctx.drawImage(fg, Math.round(-64 - this.camX * 1.45), Math.round(-24 - this.camY * 1.25));
    ctx.restore();

    // Soft diorama edge vignette
    var v = ctx.createRadialGradient(this.width / 2, this.height / 2, this.width * 0.34, this.width / 2, this.height / 2, this.width * 0.62);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(5, 8, 16, 0.38)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, this.width, this.height);
  };

  OverworldCanvasRenderer.prototype._drawDebugHud = function (ctx, overworld) {
    ctx.save();
    var activePacks = overworld.packs.filter(function (p) { return !p.defeated; }).length;
    var text =
      "DEBUG VIEW (FLAT) | OVERWORLD | POS: (" +
      Math.round(overworld.player.x) + "," + Math.round(overworld.player.y) +
      ") | PACKS: " + activePacks + "/" + overworld.packs.length +
      " | FPS: " + this.fps;
    ctx.font = "600 11px monospace";
    var boxW = Math.ceil(ctx.measureText(text).width) + 18;
    ctx.fillStyle = "rgba(9, 13, 22, 0.84)";
    ctx.fillRect(8, 8, boxW, 22);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.strokeRect(8, 8, boxW, 22);
    ctx.fillStyle = "#7dd3fc";
    ctx.textAlign = "left";
    ctx.fillText(text, 16, 23);
    ctx.restore();
  };

  OverworldCanvasRenderer.prototype._drawBattleTransition = function (ctx, cx, cy, progress) {
    // Classic JRPG flash + iris wipe straight into battle
    ctx.save();
    if (progress < 0.35) {
      var flash = Math.sin((progress / 0.35) * Math.PI) * 0.72;
      ctx.fillStyle = "rgba(255, 255, 255, " + flash.toFixed(2) + ")";
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      var t = (progress - 0.35) / 0.65;
      var maxR = Math.hypot(this.width, this.height);
      var r = Math.max(0, maxR * (1 - t));
      ctx.fillStyle = "#060913";
      ctx.beginPath();
      ctx.rect(0, 0, this.width, this.height);
      ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
      ctx.fill("evenodd");
    }
    ctx.restore();
  };

  RPG.Render.OverworldCanvasRenderer = OverworldCanvasRenderer;
})((window.RPG = window.RPG || {}));
