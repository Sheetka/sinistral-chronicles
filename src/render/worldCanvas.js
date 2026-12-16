(function (RPG) {
  RPG.Render = RPG.Render || {};

  // Crisp 16-bit SNES tile-grid renderer for both:
  // - Base Overworld (world map with ocean shorelines, mountains, wild areas, landmarks, drifting clouds)
  // - Instances (Villages, Overworld Instances, Dungeons with wooden bridges, rivers, buildings, roaming 4-dir monsters)
  function TileWorldCanvasRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 960;
    this.height = 460;

    this.renderMode = "diorama"; // "diorama" (normal SNES art + clouds) | "debug" (flat grid + collision/wild overlays)
    this.time = 0;
    this.fps = 60;
    this._camX = 0;
    this._camY = 0;

    this._clouds = [
      { x: 140, y: 58, w: 140, h: 46, speed: 11 },
      { x: 520, y: 118, w: 170, h: 52, speed: 8.5 },
      { x: 820, y: 290, w: 150, h: 48, speed: 9.8 },
      { x: 260, y: 360, w: 130, h: 42, speed: 7.4 }
    ];
  }

  TileWorldCanvasRenderer.prototype.setRenderMode = function (mode) {
    this.renderMode = mode === "debug" ? "debug" : "diorama";
  };

  TileWorldCanvasRenderer.prototype.update = function (dt) {
    this.time += dt;
    if (dt > 0) {
      this.fps = Math.round(this.fps * 0.9 + (1 / dt) * 0.1);
    }
    for (var i = 0; i < this._clouds.length; i++) {
      var c = this._clouds[i];
      c.x += c.speed * dt;
      if (c.x > this.width + 180) c.x = -180;
    }
  };

  TileWorldCanvasRenderer.prototype._computeCamera = function (world) {
    var m = world.currentMap;
    var ts = m.tileSize;
    var mapW = m.cols * ts;
    var mapH = m.rows * ts;

    var leader = world.getLeader();
    var lx = (leader.prevTx + (leader.tx - leader.prevTx) * world.stepProgress + 0.5) * ts;
    var ly = (leader.prevTy + (leader.ty - leader.prevTy) * world.stepProgress + 0.5) * ts;

    var cx = mapW <= this.width
      ? Math.round((mapW - this.width) / 2)
      : Math.round(Math.max(0, Math.min(mapW - this.width, lx - this.width / 2)));
    var cy = mapH <= this.height
      ? Math.round((mapH - this.height) / 2)
      : Math.round(Math.max(0, Math.min(mapH - this.height, ly - this.height / 2)));

    this._camX = cx;
    this._camY = cy;
    return { x: cx, y: cy };
  };

  TileWorldCanvasRenderer.prototype.getTileAtPoint = function (canvasX, canvasY, world) {
    var m = world.currentMap;
    var ts = m.tileSize;
    var worldX = canvasX + this._camX;
    var worldY = canvasY + this._camY;
    var tx = Math.floor(worldX / ts);
    var ty = Math.floor(worldY / ts);
    if (tx < 0 || tx >= m.cols || ty < 0 || ty >= m.rows) return null;
    return { tx: tx, ty: ty };
  };

  TileWorldCanvasRenderer.prototype.render = function (world, transitionProgress) {
    var ctx = this.ctx;
    var m = world.currentMap;
    var ts = m.tileSize;
    var isDebug = this.renderMode === "debug";
    var cam = this._computeCamera(world);

    ctx.fillStyle = world.areaType === "overworld" ? "#081242" : "#0b111c";
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    // 1. Draw strict tile grid
    for (var ty = 0; ty < m.rows; ty++) {
      for (var tx = 0; tx < m.cols; tx++) {
        var ch = m.grid[ty][tx];
        var px = tx * ts;
        var py = ty * ts;
        if (world.areaType === "overworld") {
          this._drawOverworldTile(ctx, m, tx, ty, ch, px, py, ts);
        } else {
          this._drawInstanceTile(ctx, m, tx, ty, ch, px, py, ts);
        }
      }
    }

    // 2. Draw multi-tile Overworld portals (e.g. 2-tile Elcid Village) or Instance buildings
    if (world.areaType === "overworld" && m.portals) {
      for (var p = 0; p < m.portals.length; p++) {
        this._drawOverworldPortal(ctx, m.portals[p], ts);
      }
    } else if (world.areaType === "instance" && m.buildings) {
      for (var b = 0; b < m.buildings.length; b++) {
        this._drawBuilding(ctx, m.buildings[b], ts);
      }
    }

    // 3. Draw tap/click destination highlight & subtle tile path breadcrumbs
    this._drawTapPathOverlay(ctx, world, ts);

    // 4. Debug View tile overlay (grid lines, collision blocks, wild encounter areas)
    if (isDebug) {
      this._drawDebugTileOverlay(ctx, world, m, ts);
    }

    // 5. Collect Y-sorted actors (party caterpillar, NPCs, roaming instance monsters)
    var actors = [];
    var activeIds = world.partyState.activeIds || [];
    var stepFrame = world.stepProgress < 1 ? (world.stepCount % 2) : 0;

    for (var i = 0; i < Math.min(activeIds.length, world.partyChain.length); i++) {
      var slot = world.partyChain[i];
      var interpX = (slot.prevTx + (slot.tx - slot.prevTx) * world.stepProgress + 0.5) * ts;
      var interpY = (slot.prevTy + (slot.ty - slot.prevTy) * world.stepProgress + 0.5) * ts;
      actors.push({
        kind: "hero",
        heroId: activeIds[i],
        isLeader: i === 0,
        x: interpX,
        y: interpY,
        facing: slot.facing,
        frame: stepFrame
      });
    }

    for (var n = 0; n < world.npcs.length; n++) {
      var npc = world.npcs[n];
      actors.push({
        kind: "npc",
        data: npc,
        x: (npc.tx + 0.5) * ts,
        y: (npc.ty + 0.5) * ts,
        facing: npc.facing || "down",
        frame: 0
      });
    }

    for (var mo = 0; mo < world.monsters.length; mo++) {
      var mon = world.monsters[mo];
      if (mon.defeated) continue;
      var mx = (mon.prevTx + (mon.tx - mon.prevTx) * mon.moveProgress + 0.5) * ts;
      var my = (mon.prevTy + (mon.ty - mon.prevTy) * mon.moveProgress + 0.5) * ts;
      actors.push({
        kind: "monster",
        data: mon,
        x: mx,
        y: my,
        facing: mon.facing || "down",
        frame: mon.stepFrame
      });
    }

    actors.sort(function (a, b) { return a.y - b.y; });

    for (var a = 0; a < actors.length; a++) {
      var act = actors[a];
      if (act.kind === "hero") {
        this._drawHeroActor(ctx, world.partyState, act, ts);
      } else if (act.kind === "npc") {
        this._drawNpcActor(ctx, act, ts);
      } else if (act.kind === "monster") {
        this._drawMonsterActor(ctx, act, ts, isDebug);
      }
    }

    // 6. Floating toasts
    for (var t = 0; t < world.toasts.length; t++) {
      var toast = world.toasts[t];
      var alpha = Math.min(1, 1.4 - (toast.age / toast.duration) * 1.4);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(9, 13, 22, 0.9)";
      var txp = (toast.tx + 0.5) * ts;
      var typ = toast.ty * ts - 12 - toast.age * 20;
      ctx.strokeText(toast.text, txp, typ);
      ctx.fillStyle = toast.color;
      ctx.fillText(toast.text, txp, typ);
      ctx.restore();
    }

    ctx.restore();

    // 7. Translucent drifting SNES clouds on the Overworld map (non-debug mode, matching Screenshot 1)
    if (world.areaType === "overworld" && !isDebug) {
      this._drawOverworldClouds(ctx);
    }

    // 8. Classic JRPG Dialogue box when talking to an NPC
    if (world.activeDialog) {
      this._drawDialogBox(ctx, world.activeDialog);
    }

    // 9. Debug HUD telemetry bar
    if (isDebug) {
      this._drawDebugHud(ctx, world);
    }

    // 10. Crisp JRPG battle flash + iris wipe transition
    if (transitionProgress > 0) {
      var l = world.getLeader();
      var screenLx = (l.tx + 0.5) * ts - cam.x;
      var screenLy = (l.ty + 0.5) * ts - cam.y;
      this._drawBattleTransition(ctx, screenLx, screenLy, transitionProgress);
    }
  };

  // --- OVERWORLD 16-BIT SNES TILE ART (Screenshot 1 inspired) ---
  TileWorldCanvasRenderer.prototype._drawOverworldTile = function (ctx, map, tx, ty, ch, px, py, ts) {
    if (ch === "~") {
      // Deep royal blue ocean with animated wave ripples
      ctx.fillStyle = "#0b1a99";
      ctx.fillRect(px, py, ts, ts);
      var waveShift = Math.floor(this.time * 2.5 + ty) % 2 === 0 ? 0 : 4;
      ctx.fillStyle = "#1d3bd4";
      ctx.fillRect(px + 2 + waveShift, py + 6, 10, 2);
      ctx.fillRect(px + 16 - waveShift, py + 14, 10, 2);
      ctx.fillRect(px + 4 + waveShift, py + 24, 12, 2);

      // Cyan coastal foam where adjacent to land
      ctx.fillStyle = "#38bdf8";
      if (ty > 0 && map.grid[ty - 1][tx] !== "~") ctx.fillRect(px, py, ts, 4);
      if (ty < map.rows - 1 && map.grid[ty + 1][tx] !== "~") ctx.fillRect(px, py + ts - 4, ts, 4);
      if (tx > 0 && map.grid[ty][tx - 1] !== "~") ctx.fillRect(px, py, 4, ts);
      if (tx < map.cols - 1 && map.grid[ty][tx + 1] !== "~") ctx.fillRect(px + ts - 4, py, 4, ts);
      return;
    }

    // Base lush grass tile under all land tiles
    ctx.fillStyle = "#4d8a2d";
    ctx.fillRect(px, py, ts, ts);
    ctx.fillStyle = "#5c9e38";
    ctx.fillRect(px + 4, py + 5, 3, 2);
    ctx.fillRect(px + 18, py + 15, 3, 2);
    ctx.fillRect(px + 9, py + 24, 3, 2);

    // Coastal brown earth cliff edge where land borders ocean
    ctx.fillStyle = "#78350f";
    if (ty > 0 && map.grid[ty - 1][tx] === "~") ctx.fillRect(px, py, ts, 3);
    if (ty < map.rows - 1 && map.grid[ty + 1][tx] === "~") ctx.fillRect(px, py + ts - 4, ts, 4);
    if (tx > 0 && map.grid[ty][tx - 1] === "~") ctx.fillRect(px, py, 3, ts);
    if (tx < map.cols - 1 && map.grid[ty][tx + 1] === "~") ctx.fillRect(px + ts - 3, py, 3, ts);

    if (ch === "d") {
      // Warm tan dirt clearing / road (safe, matches reference north of village!)
      ctx.fillStyle = "#a17d47";
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
      ctx.fillStyle = "#8a6838";
      ctx.fillRect(px + 5, py + 6, 4, 3);
      ctx.fillRect(px + 18, py + 12, 5, 3);
      ctx.fillRect(px + 9, py + 22, 4, 3);
      ctx.fillStyle = "#c29b5e";
      ctx.fillRect(px + 12, py + 8, 4, 2);
      ctx.fillRect(px + 20, py + 22, 4, 2);
    } else if (ch === "s") {
      // Rocky highland pass (Wild Area)
      ctx.fillStyle = "#525866";
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = "#3f4654";
      for (var sy = 2; sy < ts; sy += 6) {
        for (var sx = (sy % 12 === 2 ? 2 : 5); sx < ts; sx += 8) {
          ctx.fillRect(px + sx, py + sy, 4, 3);
        }
      }
      ctx.fillStyle = "#788091";
      ctx.fillRect(px + 6, py + 8, 3, 2);
      ctx.fillRect(px + 20, py + 20, 3, 2);
    } else if (ch === "g") {
      // Tall light-green wild grass patch (Pokémon-style wild area, east of village in reference!)
      ctx.fillStyle = "#488f27";
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = "#74c236";
      for (var gy = 3; gy < ts - 2; gy += 7) {
        for (var gx = (gy % 14 === 3 ? 2 : 5); gx < ts - 3; gx += 7) {
          ctx.fillRect(px + gx, py + gy, 2, 5);
          ctx.fillRect(px + gx + 2, py + gy + 1, 2, 4);
        }
      }
      ctx.fillStyle = "#2b6318";
      ctx.fillRect(px + 4, py + 12, 3, 3);
      ctx.fillRect(px + 20, py + 22, 3, 3);
    } else if (ch === "w") {
      // Dense dark-green wild woods (southwest of village in reference!)
      ctx.fillStyle = "#123820";
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = "#1c542d";
      ctx.beginPath();
      ctx.arc(px + 9, py + 10, 8, 0, Math.PI * 2);
      ctx.arc(px + 23, py + 12, 8, 0, Math.PI * 2);
      ctx.arc(px + 15, py + 22, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2b753f";
      ctx.fillRect(px + 6, py + 6, 4, 3);
      ctx.fillRect(px + 20, py + 8, 4, 3);
      ctx.fillRect(px + 13, py + 18, 4, 3);
    } else if (ch === "^") {
      // Grey-tan rocky mountain ridge (matches reference!)
      ctx.fillStyle = "#524c44";
      ctx.beginPath();
      ctx.moveTo(px + 1, py + ts - 2);
      ctx.lineTo(px + 16, py + 3);
      ctx.lineTo(px + ts - 1, py + ts - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#8a8275";
      ctx.beginPath();
      ctx.moveTo(px + 3, py + ts - 4);
      ctx.lineTo(px + 16, py + 5);
      ctx.lineTo(px + 20, py + ts - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#bfb6a6";
      ctx.beginPath();
      ctx.moveTo(px + 9, py + 15);
      ctx.lineTo(px + 16, py + 5);
      ctx.lineTo(px + 20, py + 14);
      ctx.closePath();
      ctx.fill();
    } else if (ch === "=") {
      // Stone bridge between inland bays (matches reference!)
      ctx.fillStyle = "#475569";
      ctx.fillRect(px + 2, py, ts - 4, ts);
      ctx.fillStyle = "#94a3b8";
      for (var by = 2; by < ts; by += 6) {
        ctx.fillRect(px + 5, py + by, ts - 10, 4);
      }
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(px + 2, py, 3, ts);
      ctx.fillRect(px + ts - 5, py, 3, ts);
    }
  };

  TileWorldCanvasRenderer.prototype._drawOverworldPortal = function (ctx, prt, ts) {
    var px = prt.tx * ts;
    var py = prt.ty * ts;
    var w = (prt.w || 1) * ts;
    var h = (prt.h || 1) * ts;

    if (prt.tileChar === "V") {
      // Iconic 2-tile Elcid Village cluster (blue, red, and tan pitched-roof houses spanning 2 grid tiles!)
      // Left blue-roof house
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(px + 3, py + 8, 17, 16);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(px + 4, py + 14, 15, 9);
      ctx.fillStyle = "#2563eb";
      ctx.beginPath();
      ctx.moveTo(px + 2, py + 15);
      ctx.lineTo(px + 11, py + 4);
      ctx.lineTo(px + 21, py + 15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#93c5fd";
      ctx.fillRect(px + 9, py + 7, 3, 6);

      // Front-left warm red-roof cottage
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(px + 14, py + 18, 15, 11);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(px + 15, py + 22, 13, 6);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(px + 14, py + 17, 15, 5);

      // Center-right red-roofed tower/hall
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(px + 30, py + 6, 16, 17);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(px + 31, py + 13, 14, 9);
      ctx.fillStyle = "#b91c1c";
      ctx.beginPath();
      ctx.moveTo(px + 28, py + 14);
      ctx.lineTo(px + 38, py + 3);
      ctx.lineTo(px + 48, py + 14);
      ctx.closePath();
      ctx.fill();

      // Far-right blue-roof house + green-roof longhouse
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(px + 44, py + 11, 16, 15);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(px + 45, py + 17, 14, 8);
      ctx.fillStyle = "#1d4ed8";
      ctx.beginPath();
      ctx.moveTo(px + 43, py + 18);
      ctx.lineTo(px + 52, py + 8);
      ctx.lineTo(px + 61, py + 18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      ctx.fillRect(px + 31, py + 19, 17, 10);
      ctx.fillStyle = "#d9f99d";
      ctx.fillRect(px + 32, py + 23, 15, 5);
      ctx.fillStyle = "#4d7c0f";
      ctx.fillRect(px + 31, py + 18, 17, 5);
    } else if (prt.tileChar === "G") {
      // 2-tile Whispering Woods grove entrance
      ctx.fillStyle = "#14532d";
      ctx.fillRect(px + 4, py + 5, w - 8, h - 8);
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(px + 18, py + 13, 12, 0, Math.PI * 2);
      ctx.arc(px + w - 18, py + 13, 12, 0, Math.PI * 2);
      ctx.arc(px + w / 2, py + 10, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#78350f";
      ctx.fillRect(px + w / 2 - 12, py + 14, 5, 14);
      ctx.fillRect(px + w / 2 + 7, py + 14, 5, 14);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(px + w / 2 - 5, py + 17, 10, 10);
    } else if (prt.tileChar === "D") {
      // 2-tile brown mountain/volcano peak dungeon entrance (matches the large brown peaks in reference!)
      ctx.fillStyle = "#451a03";
      ctx.beginPath();
      ctx.moveTo(px + 4, py + h - 2);
      ctx.lineTo(px + w / 2, py + 2);
      ctx.lineTo(px + w - 4, py + h - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#92400e";
      ctx.beginPath();
      ctx.moveTo(px + 8, py + h - 3);
      ctx.lineTo(px + w / 2, py + 4);
      ctx.lineTo(px + w / 2 + 12, py + h - 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#d97706";
      ctx.beginPath();
      ctx.moveTo(px + w / 2 - 10, py + 15);
      ctx.lineTo(px + w / 2, py + 4);
      ctx.lineTo(px + w / 2 + 8, py + 15);
      ctx.closePath();
      ctx.fill();
      // Dark cave mouth
      ctx.fillStyle = "#090d16";
      ctx.beginPath();
      ctx.arc(px + w / 2, py + h - 4, 8, Math.PI, 0);
      ctx.fill();
    }

    // Crisp label centered below the multi-tile landmark so standing north of the village never overlaps it
    var lx = px + w / 2;
    var ly = py + h + 11;
    ctx.save();
    ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(8, 12, 24, 0.94)";
    ctx.strokeText(prt.label, lx, ly);
    ctx.fillStyle = "#fef08a";
    ctx.fillText(prt.label, lx, ly);
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawSmallPine = function (ctx, cx, cy) {
    ctx.fillStyle = "#064e3b";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11);
    ctx.lineTo(cx - 7, cy + 4);
    ctx.lineTo(cx + 7, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#16a34a";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx - 5, cy + 1);
    ctx.lineTo(cx + 5, cy + 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#78350f";
    ctx.fillRect(cx - 2, cy + 4, 4, 4);
  };

  // --- INSTANCE 16-BIT SNES TILE ART (Screenshot 2 inspired) ---
  TileWorldCanvasRenderer.prototype._drawInstanceTile = function (ctx, map, tx, ty, ch, px, py, ts) {
    if (map.theme === "dungeon") {
      if (ch === "#") {
        ctx.fillStyle = "#1e1b2e";
        ctx.fillRect(px, py, ts, ts);
        ctx.fillStyle = "#312e4a";
        ctx.fillRect(px + 2, py + 2, ts - 4, ts - 10);
        ctx.strokeStyle = "#0f0d1a";
        ctx.strokeRect(px + 1, py + 1, ts - 2, ts - 2);
        return;
      }
      // Obsidian dungeon floor
      ctx.fillStyle = (tx + ty) % 2 === 0 ? "#252038" : "#211c33";
      ctx.fillRect(px, py, ts, ts);
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);

      if (ch === "P") {
        ctx.fillStyle = "#475569";
        ctx.fillRect(px + 7, py + 4, ts - 14, ts - 8);
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(px + 5, py + 4, ts - 10, 6);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(px + ts / 2 - 3, py + 14, 6, 8);
      } else if (ch === "C") {
        // Sinistral Crystal Ore placeholder
        ctx.fillStyle = "#3b0764";
        ctx.beginPath();
        ctx.arc(px + ts / 2, py + ts / 2 + 4, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#c084fc";
        ctx.beginPath();
        ctx.moveTo(px + ts / 2, py + 6);
        ctx.lineTo(px + ts / 2 + 10, py + ts - 10);
        ctx.lineTo(px + ts / 2 - 10, py + ts - 10);
        ctx.closePath();
        ctx.fill();
      } else if (ch === "E") {
        this._drawExitMat(ctx, px, py, ts);
      }
      return;
    }

    // Village & Woods base grass
    ctx.fillStyle = "#4f8a2e";
    ctx.fillRect(px, py, ts, ts);
    ctx.fillStyle = "#3f7322";
    for (var gx = 3; gx < ts; gx += 8) {
      ctx.fillRect(px + gx, py + ((gx * 3 + ty * 7) % (ts - 8)), 2, 6);
    }

    if (ch === "," || ch === "E") {
      // Warm tan dirt / cobble path (Screenshot 2 style!)
      ctx.fillStyle = "#b8b06c";
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = "#9e9654";
      ctx.fillRect(px + 5, py + 6, 6, 3);
      ctx.fillRect(px + 22, py + 18, 7, 3);
      ctx.fillRect(px + 10, py + 30, 6, 3);
      if (ch === "E") {
        this._drawExitMat(ctx, px, py, ts);
      }
    } else if (ch === "~") {
      // Flowing slate-blue river with sky-blue shore highlights (Screenshot 2 style!)
      ctx.fillStyle = "#4b627d";
      ctx.fillRect(px, py, ts, ts);
      var rShift = Math.floor(this.time * 4 + tx) % 2 === 0 ? 0 : 4;
      ctx.fillStyle = "#647f9e";
      ctx.fillRect(px + 4, py + 6 + rShift, 12, 3);
      ctx.fillRect(px + 20, py + 18 - rShift, 12, 3);
      ctx.fillRect(px + 8, py + 30 + rShift, 10, 2);
      ctx.fillStyle = "#7dd3fc";
      if (tx > 0 && map.grid[ty][tx - 1] !== "~" && map.grid[ty][tx - 1] !== "=") ctx.fillRect(px, py, 4, ts);
      if (tx < map.cols - 1 && map.grid[ty][tx + 1] !== "~" && map.grid[ty][tx + 1] !== "=") ctx.fillRect(px + ts - 4, py, 4, ts);
    } else if (ch === "=") {
      // Wooden plank bridge over river (Screenshot 2 iconic bridge!)
      ctx.fillStyle = "#5c2d16";
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = "#8c4a27";
      for (var bx = 3; bx < ts; bx += 8) {
        ctx.fillRect(px + bx, py + 4, 6, ts - 8);
      }
      // Top & bottom timber bridge rails
      ctx.fillStyle = "#451a03";
      if (ty > 0 && map.grid[ty - 1][tx] !== "=") {
        ctx.fillRect(px, py, ts, 6);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(px + 2, py + 1, ts - 4, 3);
      }
      ctx.fillStyle = "#451a03";
      if (ty < map.rows - 1 && map.grid[ty + 1][tx] !== "=") {
        ctx.fillRect(px, py + ts - 6, ts, 6);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(px + 2, py + ts - 5, ts - 4, 3);
      }
    } else if (ch === "#") {
      // Wooden village post-and-rail fence (Screenshot 2 style!)
      ctx.fillStyle = "#451a03";
      ctx.fillRect(px + 4, py + 12, ts - 8, 16);
      ctx.fillStyle = "#92400e";
      ctx.fillRect(px + 2, py + 14, ts - 4, 5);
      ctx.fillRect(px + 2, py + 23, ts - 4, 5);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(px + 13, py + 6, 14, 28);
      ctx.fillStyle = "#b45309";
      ctx.fillRect(px + 15, py + 8, 10, 6);
    } else if (ch === "f") {
      // Pixel wildflowers
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(px + 8, py + 10, 5, 5);
      ctx.fillRect(px + 22, py + 22, 5, 5);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(px + 24, py + 9, 5, 5);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(px + 10, py + 12, 2, 2);
      ctx.fillRect(px + 26, py + 11, 2, 2);
    } else if (ch === "O") {
      // Oak resource tree (placeholder for Woodcutting skill)
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath();
      ctx.ellipse(px + ts / 2, py + ts - 6, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#78350f";
      ctx.fillRect(px + ts / 2 - 4, py + ts - 16, 8, 12);
      ctx.fillStyle = "#14532d";
      ctx.beginPath();
      ctx.arc(px + ts / 2, py + 15, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(px + ts / 2 - 3, py + 12, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (ch === "C") {
      // Copper ore rock vein (placeholder for Mining skill)
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.ellipse(px + ts / 2, py + ts / 2 + 4, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ea580c";
      ctx.fillRect(px + 12, py + 14, 6, 5);
      ctx.fillRect(px + 22, py + 20, 6, 5);
      ctx.fillStyle = "#fdba74";
      ctx.fillRect(px + 13, py + 15, 3, 2);
    }
  };

  TileWorldCanvasRenderer.prototype._drawExitMat = function (ctx, px, py, ts) {
    ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
    ctx.fillRect(px + 4, py + 4, ts - 8, ts - 8);
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.moveTo(px + ts / 2, py + ts - 8);
    ctx.lineTo(px + ts / 2 - 7, py + ts - 17);
    ctx.lineTo(px + ts / 2 + 7, py + ts - 17);
    ctx.closePath();
    ctx.fill();
  };

  // Detailed timber-framed Shop/Inn building (matching Screenshot 2!)
  TileWorldCanvasRenderer.prototype._drawBuilding = function (ctx, b, ts) {
    var x = b.tx * ts;
    var y = b.ty * ts;
    var w = b.w * ts;
    var h = b.h * ts;

    // Base stone foundation & timber wall
    ctx.fillStyle = "#451a03";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#7c3f1c";
    ctx.fillRect(x + 4, y + h * 0.45, w - 8, h * 0.55 - 4);

    // Shingled pitched roof
    ctx.fillStyle = "#9a5b32";
    ctx.beginPath();
    ctx.moveTo(x - 4, y + h * 0.52);
    ctx.lineTo(x + w / 2, y + 4);
    ctx.lineTo(x + w + 4, y + h * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#3f1c0b";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Horizontal roof shingles
    ctx.strokeStyle = "rgba(45, 20, 8, 0.45)";
    ctx.lineWidth = 2;
    for (var ry = y + 18; ry < y + h * 0.5; ry += 10) {
      ctx.beginPath();
      ctx.moveTo(x + 14, ry);
      ctx.lineTo(x + w - 14, ry);
      ctx.stroke();
    }

    // Wooden door
    var dx = b.doorTx * ts + 6;
    var dy = b.doorTy * ts + 6;
    ctx.fillStyle = "#291408";
    ctx.fillRect(dx, dy, ts - 12, ts - 6);
    ctx.fillStyle = "#92400e";
    ctx.fillRect(dx + 3, dy + 3, ts - 18, ts - 10);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(dx + ts - 20, dy + 16, 4, 4);

    // Hanging "Shop" sign
    if (b.sign) {
      var sx = dx - 44;
      var sy = dy + 4;
      ctx.fillStyle = "#291408";
      ctx.fillRect(sx, sy, 38, 22);
      ctx.fillStyle = "#d97706";
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 1;
      ctx.fillRect(sx + 2, sy + 2, 34, 18);
      ctx.strokeRect(sx + 2, sy + 2, 34, 18);
      ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#1c1917";
      ctx.fillText(b.sign, sx + 19, sy + 14);
    }
  };

  // --- ACTORS (4-DIRECTIONAL SPRITES) ---
  TileWorldCanvasRenderer.prototype._drawHeroActor = function (ctx, partyState, act, ts) {
    var tmpl = RPG.Data.HEROES[act.heroId];
    if (!tmpl) return;
    var sprite = RPG.Render.Sprites.getDirectionalHeroSprite(tmpl.spriteKey, tmpl.palette, act.facing, act.frame);
    var scale = ts >= 40 ? 2.6 : 2.1;
    var w = sprite ? sprite.width * scale : ts;
    var h = sprite ? sprite.height * scale : ts;

    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.beginPath();
    ctx.ellipse(act.x, act.y + ts * 0.3, w * 0.34, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, Math.round(act.x - w / 2), Math.round(act.y - h / 2 - 4), w, h);
      ctx.restore();
    }
  };

  TileWorldCanvasRenderer.prototype._drawNpcActor = function (ctx, act, ts) {
    var npc = act.data;
    var sprite = RPG.Render.Sprites.getDirectionalHeroSprite("npc_" + npc.id, npc.palette, act.facing, 0);
    var scale = 2.6;
    var w = sprite ? sprite.width * scale : ts;
    var h = sprite ? sprite.height * scale : ts;

    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.beginPath();
    ctx.ellipse(act.x, act.y + ts * 0.3, w * 0.34, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, Math.round(act.x - w / 2), Math.round(act.y - h / 2 - 4), w, h);
      ctx.restore();
    }

    ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(9, 13, 22, 0.9)";
    ctx.strokeText(npc.name, act.x, act.y - h / 2 - 6);
    ctx.fillStyle = npc.kind === "inn" ? "#86efac" : "#e2e8f0";
    ctx.fillText(npc.name, act.x, act.y - h / 2 - 6);
  };

  TileWorldCanvasRenderer.prototype._drawMonsterActor = function (ctx, act, ts, isDebug) {
    var mon = act.data;
    var sprite = RPG.Render.Sprites.getDirectionalEnemySprite(mon.spriteKey, act.facing, act.frame);
    var scale = mon.stationary ? 2.8 : 2.4;
    var w = sprite ? sprite.width * scale : ts;
    var h = sprite ? sprite.height * scale : ts;

    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(act.x, act.y + ts * 0.32, w * 0.38, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, Math.round(act.x - w / 2), Math.round(act.y - h / 2 - 2), w, h);
      ctx.restore();
    }

    if (isDebug) {
      ctx.font = "700 9px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fca5a5";
      ctx.fillText(mon.facing.toUpperCase() + " (" + mon.tx + "," + mon.ty + ")", act.x, act.y - h / 2 - 4);
    }
  };

  TileWorldCanvasRenderer.prototype._drawOverworldClouds = function (ctx) {
    ctx.save();
    for (var i = 0; i < this._clouds.length; i++) {
      var c = this._clouds[i];
      var grad = ctx.createRadialGradient(c.x, c.y, 8, c.x, c.y, c.w * 0.55);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.24)");
      grad.addColorStop(0.6, "rgba(241, 245, 249, 0.12)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.58, c.h * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawDialogBox = function (ctx, dialog) {
    var pad = 22;
    var h = 76;
    var w = this.width - pad * 2;
    var y = this.height - h - 14;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
    ctx.fillRect(pad, y, w, h);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, y, w, h);

    ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#fde047";
    ctx.textAlign = "left";
    ctx.fillText(dialog.speaker, pad + 14, y + 22);

    ctx.font = "500 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#f1f5f9";
    ctx.fillText(dialog.text, pad + 14, y + 46);

    ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.textAlign = "right";
    ctx.fillText("[E / Space] Close", pad + w - 12, y + h - 10);
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawTapPathOverlay = function (ctx, world, ts) {
    ctx.save();
    var tiles = world.autoPathTiles || [];
    if (tiles.length > 0) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
      for (var i = 0; i < tiles.length; i++) {
        var pt = tiles[i];
        var cx = (pt.tx + 0.5) * ts;
        var cy = (pt.ty + 0.5) * ts;
        ctx.beginPath();
        ctx.arc(cx, cy, i === tiles.length - 1 ? 4.2 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      var last = tiles[tiles.length - 1];
      ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
      ctx.lineWidth = 2;
      ctx.strokeRect(last.tx * ts + 2, last.ty * ts + 2, ts - 4, ts - 4);
    }

    if (world.tapIndicator) {
      var ti = world.tapIndicator;
      var alpha = Math.min(1, ti.timer * 2.2);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.strokeStyle = ti.kind === "blocked" ? "#f87171" : "#fde047";
      ctx.fillStyle = ti.kind === "blocked" ? "rgba(239, 68, 68, 0.22)" : "rgba(250, 204, 21, 0.16)";
      ctx.lineWidth = 2;
      ctx.fillRect(ti.tx * ts + 2, ti.ty * ts + 2, ts - 4, ts - 4);
      ctx.strokeRect(ti.tx * ts + 2, ti.ty * ts + 2, ts - 4, ts - 4);
    }
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawDebugTileOverlay = function (ctx, world, m, ts) {
    ctx.save();
    ctx.lineWidth = 1;
    for (var ty = 0; ty < m.rows; ty++) {
      for (var tx = 0; tx < m.cols; tx++) {
        var px = tx * ts;
        var py = ty * ts;
        var ch = m.grid[ty][tx];

        // Grid line
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);

        // Collision block tint
        if (!world.isTileWalkable(tx, ty)) {
          ctx.fillStyle = "rgba(239, 68, 68, 0.16)";
          ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);
        }

        // Wild encounter zone tint on Overworld
        if (world.areaType === "overworld" && m.wildTiles && m.wildTiles[ch]) {
          ctx.fillStyle = "rgba(192, 132, 252, 0.24)";
          ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);
        }
      }
    }
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawDebugHud = function (ctx, world) {
    var leader = world.getLeader();
    var terrain = world.getCurrentTerrainInfo();
    var text =
      "DEBUG VIEW (FLAT) | " + world.areaType.toUpperCase() +
      " | " + world.currentMap.name +
      " | TILE (" + leader.tx + "," + leader.ty + ")" +
      " | DIR: " + leader.facing.toUpperCase() +
      " | " + terrain.label +
      " | FPS: " + this.fps;

    ctx.save();
    ctx.font = "600 11px monospace";
    var boxW = Math.ceil(ctx.measureText(text).width) + 18;
    ctx.fillStyle = "rgba(9, 13, 22, 0.86)";
    ctx.fillRect(8, 8, boxW, 22);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.strokeRect(8, 8, boxW, 22);
    ctx.fillStyle = "#7dd3fc";
    ctx.textAlign = "left";
    ctx.fillText(text, 16, 23);
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawBattleTransition = function (ctx, cx, cy, progress) {
    ctx.save();
    if (progress < 0.35) {
      var flash = Math.sin((progress / 0.35) * Math.PI) * 0.75;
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

  RPG.Render.TileWorldCanvasRenderer = TileWorldCanvasRenderer;
})((window.RPG = window.RPG || {}));
