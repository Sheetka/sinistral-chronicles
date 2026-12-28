// ARCHIVED (T0129): legacy 2D world canvas renderer (replaced by src/render3d/worldBase.js).
// index.html no longer boots this file; the lightweight bases in src/render3d/
// (worldBase.js / battleBase.js) replaced it on the live 3D boot path. Kept on disk
// as the historical 2D renderer reference + for the legacy-art smoke coverage.
(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // 2.5D PERSPECTIVE CAMERA FOUNDATION (Locked high-angle top-down for gameplay,
  // tilt-ready via pitchDeg so camera angle can be tilted cleanly in the future).
  // =========================================================================
  function Camera25D(viewportW, viewportH) {
    this.width = viewportW || 960;
    this.height = viewportH || 460;
    this.targetX = 0;
    this.targetY = 0;
    this.pitchDeg = 76; // High-angle top-down 3/4 (90 = flat top-down, 48 = deep tilt)
    this.fovDeg = 28;
    this.zoom = 1.0;
    this._sync();
  }

  Camera25D.prototype._sync = function () {
    var p = Math.max(36, Math.min(89.5, this.pitchDeg)) * Math.PI / 180;
    var fov = Math.max(12, Math.min(60, this.fovDeg)) * Math.PI / 180;
    this._sinP = Math.sin(p);
    this._cosP = Math.cos(p);
    this._focal = (this.height * 0.5) / Math.tan(fov * 0.5);
    this._camDist = this._focal / Math.max(0.25, this.zoom);
    this._cx = this.width * 0.5;
    this._cy = this.height * 0.5;
  };

  Camera25D.prototype.configure = function (opts) {
    if (opts.targetX !== undefined) this.targetX = opts.targetX;
    if (opts.targetY !== undefined) this.targetY = opts.targetY;
    if (opts.pitchDeg !== undefined) this.pitchDeg = opts.pitchDeg;
    if (opts.fovDeg !== undefined) this.fovDeg = opts.fovDeg;
    if (opts.zoom !== undefined) this.zoom = opts.zoom;
    this._sync();
  };

  // Exact 3D pinhole projection: (wx, wy, wz) -> { x, y, scale, camZ }
  // wx = east, wy = south, wz = height upward above ground plane.
  Camera25D.prototype.project = function (wx, wy, wz) {
    var dx = wx - this.targetX;
    var dy = wy - this.targetY;
    var z = wz || 0;
    var camZ = this._camDist - dy * this._cosP - z * this._sinP;
    if (camZ < 24) camZ = 24;
    var scale = this._focal / camZ;
    var camYDown = dy * this._sinP - z * this._cosP;
    return {
      x: this._cx + dx * scale,
      y: this._cy + camYDown * scale,
      scale: scale,
      camZ: camZ
    };
  };

  // Exact inverse raycast onto wz = 0 ground plane for pixel-accurate tap/click-to-walk at ANY tilt!
  Camera25D.prototype.unprojectGround = function (sx, sy) {
    var ny = (sy - this._cy) / this._focal;
    var denom = this._sinP + ny * this._cosP;
    if (Math.abs(denom) < 0.001) return null;
    var dy = (ny * this._camDist) / denom;
    var camZ = this._camDist - dy * this._cosP;
    if (camZ < 24) return null;
    var dx = ((sx - this._cx) / this._focal) * camZ;
    return {
      wx: this.targetX + dx,
      wy: this.targetY + dy
    };
  };

  RPG.Render.Camera25D = Camera25D;

  // Deterministic pseudo-random helper for organic pixel detail
  function hash2(x, y, salt) {
    var n = Math.sin(x * 127.1 + y * 311.7 + (salt || 0) * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  // =========================================================================
  // GOTHIC 2.5D WORLD & INSTANCE RENDERER
  // =========================================================================
  function TileWorldCanvasRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 960;
    this.height = 460;

    this.renderMode = "diorama"; // "diorama" (2.5D Gothic) | "debug" (Flat tile grid)
    this.time = 0;
    this.fps = 60;

    // Locked high-angle top-down camera defaults; optional Dev Tools pitch override for testing tilt
    this.camera = new Camera25D(this.width, this.height);
    this.cameraPitchOverride = null; // null = locked default (78° overworld / 74° instance)
    this._camX = 0;
    this._camY = 0;

    this._groundCache = {};
    this._rainDrops = this._initRain(56);
    this._mistBands = this._initMist(7);
    this._embers = this._initEmbers(28);
  }

  TileWorldCanvasRenderer.prototype._initRain = function (count) {
    var list = [];
    for (var i = 0; i < count; i++) {
      list.push({
        x: hash2(i, 1, 11) * this.width,
        y: hash2(i, 2, 19) * this.height,
        len: 9 + hash2(i, 3, 23) * 11,
        speed: 230 + hash2(i, 4, 29) * 120,
        alpha: 0.08 + hash2(i, 5, 31) * 0.14
      });
    }
    return list;
  };

  TileWorldCanvasRenderer.prototype._initMist = function (count) {
    var list = [];
    for (var i = 0; i < count; i++) {
      list.push({
        x: hash2(i, 7, 41) * this.width,
        y: 40 + hash2(i, 8, 43) * (this.height - 80),
        w: 170 + hash2(i, 9, 47) * 180,
        h: 44 + hash2(i, 10, 53) * 42,
        speed: 8 + hash2(i, 11, 59) * 10,
        alpha: 0.055 + hash2(i, 12, 61) * 0.05
      });
    }
    return list;
  };

  TileWorldCanvasRenderer.prototype._initEmbers = function (count) {
    var list = [];
    for (var i = 0; i < count; i++) {
      list.push({
        x: hash2(i, 13, 67) * this.width,
        y: hash2(i, 14, 71) * this.height,
        size: 1.2 + hash2(i, 15, 73) * 1.8,
        speedY: -(12 + hash2(i, 16, 79) * 20),
        phase: hash2(i, 17, 83) * Math.PI * 2
      });
    }
    return list;
  };

  TileWorldCanvasRenderer.prototype.setRenderMode = function (mode) {
    this.renderMode = mode === "debug" ? "debug" : "diorama";
  };

  TileWorldCanvasRenderer.prototype.setCameraPitchOverride = function (pitchDeg) {
    if (pitchDeg === null || pitchDeg === undefined || isNaN(pitchDeg)) {
      this.cameraPitchOverride = null;
    } else {
      this.cameraPitchOverride = Math.max(46, Math.min(89, Number(pitchDeg)));
    }
  };

  TileWorldCanvasRenderer.prototype.getEffectivePitch = function (world) {
    if (this.renderMode === "debug") return 89.5;
    if (this.cameraPitchOverride !== null) return this.cameraPitchOverride;
    return world && world.areaType === "overworld" ? 78 : 73;
  };

  TileWorldCanvasRenderer.prototype.update = function (dt) {
    this.time += dt;
    if (dt > 0) {
      this.fps = Math.round(this.fps * 0.9 + (1 / dt) * 0.1);
    }

    for (var i = 0; i < this._rainDrops.length; i++) {
      var r = this._rainDrops[i];
      r.x -= r.speed * 0.22 * dt;
      r.y += r.speed * dt;
      if (r.y > this.height + 20) {
        r.y = -20;
        r.x = Math.random() * (this.width + 120);
      }
      if (r.x < -40) r.x = this.width + 20;
    }

    for (var m = 0; m < this._mistBands.length; m++) {
      var b = this._mistBands[m];
      b.x += b.speed * dt;
      if (b.x > this.width + b.w) b.x = -b.w;
    }

    for (var e = 0; e < this._embers.length; e++) {
      var em = this._embers[e];
      em.y += em.speedY * dt;
      em.x += Math.sin(this.time * 1.6 + em.phase) * 10 * dt;
      if (em.y < -10) {
        em.y = this.height + 10;
        em.x = Math.random() * this.width;
      }
    }
  };

  TileWorldCanvasRenderer.prototype._syncCameraForWorld = function (world) {
    var m = world.currentMap;
    var ts = m.tileSize;
    var mapW = m.cols * ts;
    var mapH = m.rows * ts;

    var leader = world.getLeader();
    var lx = (leader.prevTx + (leader.tx - leader.prevTx) * world.stepProgress + 0.5) * ts;
    var ly = (leader.prevTy + (leader.ty - leader.prevTy) * world.stepProgress + 0.5) * ts;

    var isOverworld = world.areaType === "overworld";
    var pitch = this.getEffectivePitch(world);

    // Choose crisp comfortable zoom so the full Alefia continent (including Sinistral Peak) fits cleanly,
    // and Instances frame tightly with high-angle 2.5D richness.
    var zoom = isOverworld ? 0.97 : 1.08;
    if (this.renderMode === "debug") {
      zoom = 0.94;
    }

    // Phones show the 960x460 canvas at ~360 CSS px; zoom the camera in a little so tiles and
    // characters stay readable while still showing plenty of the map (1.35 = wider view than
    // the old 1.85). Tap-to-walk uses this same camera, so hit-testing stays exact.
    var viewportW = (typeof window !== "undefined" && window.innerWidth) ? window.innerWidth : 0;
    if (viewportW > 0 && viewportW < 560) {
      zoom *= 1.35;
    }

    // Center map when smaller than view, or smoothly follow leader with soft clamping
    var halfVisW = (this.width * 0.5) / zoom;
    var halfVisH = (this.height * 0.5) / (zoom * Math.sin(pitch * Math.PI / 180));
    var tx = mapW <= halfVisW * 2
      ? mapW * 0.5
      : Math.max(halfVisW * 0.72, Math.min(mapW - halfVisW * 0.72, lx));
    var ty = mapH <= halfVisH * 2
      ? mapH * 0.5
      : Math.max(halfVisH * 0.65, Math.min(mapH - halfVisH * 0.65, ly));

    this._camX = tx;
    this._camY = ty;
    this.camera.configure({
      targetX: tx,
      targetY: ty,
      pitchDeg: pitch,
      fovDeg: this.renderMode === "debug" ? 20 : 28,
      zoom: zoom
    });
  };

  TileWorldCanvasRenderer.prototype.getTileAtPoint = function (canvasX, canvasY, world) {
    this._syncCameraForWorld(world);
    var hit = this.camera.unprojectGround(canvasX, canvasY);
    if (!hit) return null;
    var m = world.currentMap;
    var ts = m.tileSize;
    var tx = Math.floor(hit.wx / ts);
    var ty = Math.floor(hit.wy / ts);
    if (tx < 0 || tx >= m.cols || ty < 0 || ty >= m.rows) return null;
    return { tx: tx, ty: ty };
  };

  // =========================================================================
  // PRE-RENDERED HIGH-RES GOTHIC GROUND ATLAS BUFFER (with striated cliff drops!)
  // =========================================================================
  TileWorldCanvasRenderer.prototype._getGroundBuffer = function (world) {
    var m = world.currentMap;
    // D70: the ground atlas is the one cache that follows the HiDPI scale (1.5x,
    // doubling at 2x DPR and capped there) - the scale is part of the cache key.
    var CS = RPG.Render.CanvasScale;
    var scale = CS ? CS.atlasScale() : 1.5; // High-res crisp internal ground texture (48px-60px per tile at 1x)
    var key = m.id + ":" + this.renderMode + ":" + scale;
    if (this._groundCache[key]) return this._groundCache[key];

    var ts = m.tileSize;
    var bts = Math.round(ts * scale);
    var c = document.createElement("canvas");
    c.width = m.cols * bts;
    c.height = m.rows * bts;
    var g = c.getContext("2d");
    g.imageSmoothingEnabled = false;

    var isOverworld = world.areaType === "overworld";
    var isDungeon = m.theme === "dungeon";

    // Pass 1: Base water / floor fill
    if (isOverworld) {
      g.fillStyle = "#101e33";
      g.fillRect(0, 0, c.width, c.height);
    } else if (isDungeon) {
      g.fillStyle = "#0b0e14";
      g.fillRect(0, 0, c.width, c.height);
    } else {
      g.fillStyle = "#122132";
      g.fillRect(0, 0, c.width, c.height);
    }

    function tileAt(tx, ty) {
      if (ty < 0 || ty >= m.rows || tx < 0 || tx >= m.cols) return isOverworld ? "~" : "#";
      return m.grid[ty][tx];
    }

    function isLand(ch) {
      return ch !== "~";
    }

    // Pass 2: Draw rich gothic tiles & organic shorelines with underwater cliff drop-offs
    for (var ty = 0; ty < m.rows; ty++) {
      for (var tx = 0; tx < m.cols; tx++) {
        var ch = m.grid[ty][tx];
        var px = tx * bts;
        var py = ty * bts;

        // Bug #2 (v0.8.14-alpha.005): a fishing spot `F` sits in the water, so the
        // 2D ground under it is painted as water (the ripple prop draws on top).
        if (ch === "~" || (ch === "F" && !isOverworld)) {
          this._paintWaterTile(g, m, tx, ty, px, py, bts, tileAt);
        } else if (isOverworld) {
          this._paintOverworldGroundTile(g, m, tx, ty, ch, px, py, bts, tileAt);
        } else {
          this._paintInstanceGroundTile(g, m, tx, ty, ch, px, py, bts, tileAt);
        }
      }
    }

    // Pass 3: Coastal vertical cliff drop-offs & underwater rock ledges (inspired by high-angle 2.5D ref!)
    for (var cy = 0; cy < m.rows; cy++) {
      for (var cx = 0; cx < m.cols; cx++) {
        var cur = m.grid[cy][cx];
        if (!isLand(cur)) continue;
        var s = tileAt(cx, cy + 1);
        var w = tileAt(cx - 1, cy);
        var e = tileAt(cx + 1, cy);
        var n = tileAt(cx, cy - 1);
        var ox = cx * bts;
        var oy = cy * bts;

        // Thick striated dark-slate cliff dropping south into water + submerged stone shadow
        if (s === "~") {
          var cliffH = Math.round(bts * 0.34);
          var subH = Math.round(bts * 0.24);
          // Submerged underwater rock shadow (2.5D water depth!)
          g.fillStyle = "rgba(8, 17, 30, 0.56)";
          g.fillRect(ox, oy + bts + cliffH - 2, bts, subH);
          g.fillStyle = "rgba(116, 152, 176, 0.24)";
          g.fillRect(ox + 2, oy + bts + cliffH - 1, bts - 4, 2);

          // Vertical striated slate cliff face
          g.fillStyle = "#2b3340";
          g.fillRect(ox, oy + bts - 3, bts, cliffH + 3);
          g.fillStyle = "#1c222c";
          g.fillRect(ox, oy + bts + Math.round(cliffH * 0.5), bts, Math.round(cliffH * 0.5));
          // Vertical rock strata fissures
          for (var st = 0; st < 5; st++) {
            var sx = ox + Math.round((st + 0.4) * (bts / 5));
            g.fillStyle = st % 2 === 0 ? "#434f61" : "#151a22";
            g.fillRect(sx, oy + bts - 2, 3, cliffH + 1);
          }
          // Mossy grassy overhang lip
          g.fillStyle = cur === "s" ? "#5a636e" : "#3a4d34";
          g.fillRect(ox, oy + bts - 5, bts, 4);
        }

        // Subtle rocky west/east/north bank edges
        if (w === "~") {
          g.fillStyle = "#252d3a";
          g.fillRect(ox - 3, oy, 5, bts);
          g.fillStyle = "rgba(130, 168, 190, 0.22)";
          g.fillRect(ox - 5, oy + 2, 2, bts - 4);
        }
        if (e === "~") {
          g.fillStyle = "#1d2430";
          g.fillRect(ox + bts - 2, oy, 5, bts);
          g.fillStyle = "rgba(130, 168, 190, 0.22)";
          g.fillRect(ox + bts + 3, oy + 2, 2, bts - 4);
        }
        if (n === "~") {
          g.fillStyle = "#364150";
          g.fillRect(ox, oy - 2, bts, 4);
        }
      }
    }

    var entry = { canvas: c, bts: bts, scale: scale };
    this._groundCache[key] = entry;
    return entry;
  };

  TileWorldCanvasRenderer.prototype._paintWaterTile = function (g, m, tx, ty, px, py, bts, tileAt) {
    // Check proximity to land for shallow slate-teal shelf vs deep moonlit abyssal blue
    // (Bug #2, v0.8.14-alpha.005: a fishing spot `F` is water too, not land).
    var wet = function (gx) { return gx === "~" || gx === "F"; };
    var nearLand =
      !wet(tileAt(tx - 1, ty)) || !wet(tileAt(tx + 1, ty)) ||
      !wet(tileAt(tx, ty - 1)) || !wet(tileAt(tx, ty + 1));
    var nearDiag =
      !wet(tileAt(tx - 1, ty - 1)) || !wet(tileAt(tx + 1, ty - 1)) ||
      !wet(tileAt(tx - 1, ty + 1)) || !wet(tileAt(tx + 1, ty + 1));

    var base = nearLand ? "#1e374b" : nearDiag ? "#162b40" : "#102035";
    g.fillStyle = base;
    g.fillRect(px, py, bts, bts);

    // Subtle painterly underwater depths & rock reflections
    var h1 = hash2(tx, ty, 3);
    if (h1 > 0.45) {
      g.fillStyle = nearLand ? "rgba(42, 74, 96, 0.42)" : "rgba(11, 22, 38, 0.45)";
      g.fillRect(px + Math.round(h1 * 12), py + Math.round(hash2(tx, ty, 4) * 14), Math.round(bts * 0.55), Math.round(bts * 0.32));
    }
    // Fine horizontal moonlit wave glints
    g.fillStyle = nearLand ? "rgba(148, 186, 206, 0.22)" : "rgba(100, 140, 175, 0.14)";
    g.fillRect(px + 6 + Math.round(h1 * 14), py + Math.round(bts * 0.35), 10, 2);
    g.fillRect(px + 14 + Math.round(hash2(tx, ty, 5) * 14), py + Math.round(bts * 0.72), 8, 2);
  };

  TileWorldCanvasRenderer.prototype._paintOverworldGroundTile = function (g, m, tx, ty, ch, px, py, bts, tileAt) {
    // Base desaturated gothic moorland turf (mossy olive-slate, inspired by image_2!)
    var n1 = hash2(tx, ty, 1);
    var n2 = hash2(tx, ty, 2);
    var turf = n1 > 0.65 ? "#334232" : n1 > 0.32 ? "#2d3b2d" : "#283529";
    if (ch === "w") turf = "#1a251f";
    else if (ch === "g") turf = "#344631";
    else if (ch === "s") turf = n1 > 0.5 ? "#3d444d" : "#343b44";
    else if (ch === "^") turf = n1 > 0.5 ? "#262d38" : "#212731";

    g.fillStyle = turf;
    g.fillRect(px, py, bts, bts);

    // Subtle organic moss & soil speckling (eliminates flat 2D blockiness!)
    for (var s = 0; s < 7; s++) {
      var rx = Math.floor(hash2(tx * 7 + s, ty, 10) * (bts - 4));
      var ry = Math.floor(hash2(tx, ty * 7 + s, 11) * (bts - 4));
      if (ch === "s" || ch === "^") {
        g.fillStyle = s % 2 === 0 ? "#3c4553" : "#181d25";
        g.fillRect(px + rx, py + ry, 5, 4);
      } else {
        g.fillStyle = s % 2 === 0 ? "rgba(84, 108, 72, 0.36)" : "rgba(18, 26, 20, 0.38)";
        g.fillRect(px + rx, py + ry, 4, 2);
      }
    }

    // Soft transition shading where highland pass meets plains or woods meet plains
    if (ch === "w") {
      // Dark woodland floor roots & fallen needles
      g.fillStyle = "rgba(10, 16, 13, 0.45)";
      g.fillRect(px + 2, py + 2, bts - 4, bts - 4);
      g.fillStyle = "#26362b";
      g.fillRect(px + Math.round(n2 * 18), py + Math.round(n1 * 18), 10, 4);
    } else if (ch === "d") {
      // Weathered cobbled stone road with mossy borders
      g.fillStyle = "#3a3836";
      g.fillRect(px + 5, py, bts - 10, bts);
      for (var row = 0; row < 4; row++) {
        for (var col = 0; col < 3; col++) {
          var sx = px + 7 + col * 11 + (row % 2) * 3;
          var sy = py + 3 + row * 11;
          g.fillStyle = (row + col) % 2 === 0 ? "#5a5753" : "#4b4946";
          g.fillRect(sx, sy, 8, 8);
          g.fillStyle = "#252423";
          g.fillRect(sx, sy + 8, 8, 1);
          g.fillStyle = "#6e6b65";
          g.fillRect(sx + 1, sy + 1, 4, 2);
        }
      }
    } else if (ch === "=") {
      // Gothic carved-stone bridge deck & parapet
      g.fillStyle = "#16293d";
      g.fillRect(px, py, bts, bts);
      g.fillStyle = "#4d5561";
      g.fillRect(px + 3, py, bts - 6, bts);
      // Stone deck masonry seams
      for (var by = 0; by < bts; by += 8) {
        g.fillStyle = "#2d333d";
        g.fillRect(px + 4, py + by, bts - 8, 2);
        g.fillStyle = "#697382";
        g.fillRect(px + 6, py + by + 2, bts - 12, 2);
      }
      // Carved stone side railings
      g.fillStyle = "#778291";
      g.fillRect(px + 2, py, 4, bts);
      g.fillRect(px + bts - 6, py, 4, bts);
      g.fillStyle = "#252b34";
      g.fillRect(px + 6, py, 2, bts);
      g.fillRect(px + bts - 8, py, 2, bts);
    } else if (ch === "s") {
      // Cracked gothic highland slate flagstones & shale
      g.strokeStyle = "rgba(18, 22, 28, 0.55)";
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(px + 4, py + 12);
      g.lineTo(px + bts * 0.55, py + 18);
      g.lineTo(px + bts - 6, py + 10);
      g.stroke();
      g.fillStyle = "#5c6572";
      g.fillRect(px + 8 + Math.round(n1 * 16), py + 22, 7, 5);
    } else if (ch === ".") {
      // Occasional tiny pale-blue gothic wildflowers & mossy pebbles (image_2 accent!)
      if (n2 > 0.78) {
        g.fillStyle = "#60a5fa";
        g.fillRect(px + 10 + Math.round(n1 * 20), py + 12 + Math.round(n2 * 18), 2, 2);
        g.fillStyle = "#93c5fd";
        g.fillRect(px + 13 + Math.round(n1 * 20), py + 14 + Math.round(n2 * 18), 2, 2);
      }
    }
  };

  TileWorldCanvasRenderer.prototype._paintInstanceGroundTile = function (g, m, tx, ty, ch, px, py, bts, tileAt) {
    var isDungeon = m.theme === "dungeon";
    var n1 = hash2(tx, ty, 21);

    if (isDungeon) {
      // Cracked moonlit blue-slate flagstones (directly inspired by image_3!)
      var baseStone = (tx + ty) % 2 === 0 ? "#2b3441" : "#252d39";
      g.fillStyle = ch === "#" ? "#171c24" : baseStone;
      g.fillRect(px, py, bts, bts);

      // Recessed stone flagstone grid + worn highlights + mossy cracks
      g.strokeStyle = "#12161e";
      g.lineWidth = 2;
      g.strokeRect(px + 1, py + 1, bts - 2, bts - 2);
      g.fillStyle = "rgba(130, 152, 178, 0.14)";
      g.fillRect(px + 3, py + 3, bts - 10, 3);
      g.fillRect(px + 3, py + 3, 3, bts - 10);

      if (n1 > 0.62) {
        g.strokeStyle = "#11151c";
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(px + 8, py + 8);
        g.lineTo(px + bts * 0.5, py + bts * 0.45);
        g.lineTo(px + bts - 10, py + bts * 0.65);
        g.stroke();
      }
      if (ch === "E") {
        // E29-L1 / D90: the moonlit crypt exit stairs are the dungeon exit sprite.
        var LDx = RPG.Render.LandmarkSprites;
        var dExit = LDx && LDx.exitTile ? LDx.exitTile("dungeon", 0) : null;
        if (dExit) {
          g.imageSmoothingEnabled = false;
          g.drawImage(dExit, px, py, bts, bts);
        } else {
          // Glowing moonlit crypt exit stairs
          g.fillStyle = "#4b5563";
          for (var st = 0; st < 4; st++) {
            g.fillRect(px + 4, py + 6 + st * 11, bts - 8, 7);
            g.fillStyle = st % 2 === 0 ? "#64748b" : "#3b4454";
          }
        }
      }
      return;
    }

    // Village / Whispering Woods Instance Ground
    var turf = m.theme === "woods"
      ? (n1 > 0.5 ? "#243227" : "#1e2a21")
      : (n1 > 0.5 ? "#303f2f" : "#2a382a");
    g.fillStyle = turf;
    g.fillRect(px, py, bts, bts);

    for (var k = 0; k < 6; k++) {
      var rx = Math.floor(hash2(tx * 5 + k, ty, 31) * (bts - 5));
      var ry = Math.floor(hash2(tx, ty * 5 + k, 32) * (bts - 5));
      g.fillStyle = k % 2 === 0 ? "rgba(86, 110, 74, 0.34)" : "rgba(16, 22, 18, 0.36)";
      g.fillRect(px + rx, py + ry, 5, 2);
    }

    if (ch === "," || ch === "E") {
      // Cobblestone village lane / mossy slate path (image_2 palette!)
      g.fillStyle = "#2b333d";
      g.fillRect(px + 2, py + 2, bts - 4, bts - 4);
      var rows = 4;
      var cols = 4;
      var cw = Math.floor((bts - 6) / cols);
      var rh = Math.floor((bts - 6) / rows);
      for (var r = 0; r < rows; r++) {
        for (var c2 = 0; c2 < cols; c2++) {
          var sx = px + 3 + c2 * cw + (r % 2 ? 2 : 0);
          var sy = py + 3 + r * rh;
          var sh = hash2(tx * 4 + c2, ty * 4 + r, 40);
          g.fillStyle = sh > 0.6 ? "#4c5b6e" : sh > 0.25 ? "#3d4a5c" : "#333f4f";
          g.fillRect(sx, sy, cw - 2, rh - 2);
          g.fillStyle = "rgba(155, 182, 210, 0.18)";
          g.fillRect(sx + 1, sy + 1, cw - 5, 2);
        }
      }
      if (ch === "E") {
        // E29-L1 / D90: the exit tile art (village / woods / dungeon) replaces the
        // flat glow rectangle — 60 px sprite drawn at the atlas tile size.
        var LSx = RPG.Render.LandmarkSprites;
        var exitArt = LSx && LSx.exitTile ? LSx.exitTile(m.theme, 0) : null;
        if (exitArt) {
          g.imageSmoothingEnabled = false;
          g.drawImage(exitArt, px, py, bts, bts);
        } else {
          g.fillStyle = "rgba(212, 168, 86, 0.16)";
          g.fillRect(px + 4, py + 4, bts - 8, bts - 8);
        }
      }
    } else if (ch === "=") {
      // Heavy timber & iron-bolted gothic bridge
      g.fillStyle = "#162a3d";
      g.fillRect(px, py, bts, bts);
      g.fillStyle = "#4b382a";
      g.fillRect(px, py + 3, bts, bts - 6);
      for (var px2 = 0; px2 < bts; px2 += 9) {
        g.fillStyle = "#33241a";
        g.fillRect(px + px2, py + 3, 2, bts - 6);
        g.fillStyle = "#624a38";
        g.fillRect(px + px2 + 2, py + 5, 4, bts - 10);
      }
      // Stone/timber railings top & bottom
      g.fillStyle = "#2d3542";
      g.fillRect(px, py + 1, bts, 5);
      g.fillRect(px, py + bts - 6, bts, 5);
    } else if (ch === "f") {
      // Nightshade / pale moonlit wildflowers (image_2 style!)
      var pts = [[12, 14], [32, 18], [20, 34], [38, 36]];
      for (var f = 0; f < pts.length; f++) {
        g.fillStyle = "#1d3a2c";
        g.fillRect(px + pts[f][0] - 2, py + pts[f][1], 6, 4);
        g.fillStyle = f % 2 === 0 ? "#60a5fa" : "#93c5fd";
        g.fillRect(px + pts[f][0], py + pts[f][1] - 2, 3, 3);
      }
    }
  };

  // =========================================================================
  // MAIN RENDER PIPELINE (2.5D Perspective Ground -> Depth-Sorted 3D Props &
  // Sprites -> Warm Lantern Lighting -> Weather -> Atmospheric Vignette)
  // =========================================================================
  TileWorldCanvasRenderer.prototype.render = function (world, transitionProgress) {
    var ctx = this.ctx;
    var m = world.currentMap;
    var ts = m.tileSize;
    var isDebug = this.renderMode === "debug";

    // E20b: pre-scale the context so the whole frame draws in logical 960 x 460 units (D69).
    if (RPG.Render.CanvasScale) RPG.Render.CanvasScale.applyTransform(ctx);
    this._syncCameraForWorld(world);

    // 1. Deep atmospheric sky/void backdrop
    var bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    if (world.areaType === "overworld") {
      bgGrad.addColorStop(0, "#091322");
      bgGrad.addColorStop(1, "#0d1a2c");
    } else if (m.theme === "dungeon") {
      bgGrad.addColorStop(0, "#06080d");
      bgGrad.addColorStop(1, "#0b0f17");
    } else {
      bgGrad.addColorStop(0, "#0b1420");
      bgGrad.addColorStop(1, "#101b29");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Project pre-rendered high-res Gothic Ground Plane in smooth 2.5D perspective strips!
    var ground = this._getGroundBuffer(world);
    this._renderProjectedGround(ctx, ground, m, ts);

    // 3. Subtle animated moonlit water shimmer overlay on projected water tiles
    if (!isDebug && m.theme !== "dungeon") {
      this._drawWaterShimmer(ctx, m, ts);
    }

    // 4. Tap/click destination highlight & breadcrumb path on ground plane
    this._drawTapPathOverlay(ctx, world, ts);

    // 5. Debug View tile overlay (flat grid + collision + wild overlays)
    if (isDebug) {
      this._drawDebugTileOverlay(ctx, world, m, ts);
    }

    // 6. Build Y/Depth-Sorted 2.5D Draw List (Blended Mountains, Trees, Wild Grass,
    //    3D Buildings, Dungeon Walls/Pillars, Foreground Arches, Hero, Followers, NPCs, Monsters)
    var drawables = [];
    var lights = [];
    this._collectWorldDrawables(world, drawables, lights);

    drawables.sort(function (a, b) {
      if (a.sortY !== b.sortY) return a.sortY - b.sortY;
      return (a.layer || 0) - (b.layer || 0);
    });

    for (var i = 0; i < drawables.length; i++) {
      drawables[i].draw(ctx);
    }

    // 6b. World name plates (E21 / D54) — a dedicated label post-pass over every prop
    if (world.areaType === "overworld") {
      this._drawNamePlate(ctx, this._collectWorldLabels(m, ts));
    }

    // 7. Dynamic Warm Lantern / Brazier Light Pools (HD-2D contrast against cool moonlight!)
    if (!isDebug && lights.length > 0) {
      this._drawPointLights(ctx, lights);
    }

    // 8. World floating toasts
    this._drawToasts(ctx, world, ts);

    // 9. Subtle Gothic Weather Effects (Drifting Mist + Gentle Rain / Dungeon Embers)
    if (!isDebug) {
      this._drawWeatherAndAtmosphere(ctx, world);
    }

    // 10. NPC dialogue overlay
    if (world.activeDialog) {
      this._drawDialogBox(ctx, world.activeDialog);
    }

    // 11. Debug HUD
    if (isDebug) {
      this._drawDebugHud(ctx, world);
    }

    // 12. Battle transition flash/wipe
    if (transitionProgress > 0) {
      this._drawBattleTransition(ctx, transitionProgress);
    }
  };

  TileWorldCanvasRenderer.prototype._renderProjectedGround = function (ctx, ground, m, ts) {
    var mapW = m.cols * ts;
    var mapH = m.rows * ts;
    var bts = ground.bts;
    var srcW = ground.canvas.width;
    var srcH = ground.canvas.height;

    // Horizontal scan-band projection: since camera yaw = 0, every horizontal row wy
    // maps to a horizontal screen line with exact perspective foreshortening!
    var stripCount = m.rows * 6;
    var dWy = mapH / stripCount;
    var dSrcY = srcH / stripCount;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (var i = 0; i < stripCount; i++) {
      var wy0 = i * dWy;
      var wy1 = wy0 + dWy;
      var pL0 = this.camera.project(0, wy0, 0);
      var pR0 = this.camera.project(mapW, wy0, 0);
      var pL1 = this.camera.project(0, wy1, 0);

      var dstY = Math.floor(pL0.y);
      var dstH = Math.ceil(pL1.y - dstY) + 1;
      if (dstY + dstH < -4 || dstY > this.height + 4) continue;

      var dstX = pL0.x;
      var dstW = pR0.x - pL0.x;
      ctx.drawImage(
        ground.canvas,
        0, i * dSrcY, srcW, dSrcY + 0.5,
        dstX, dstY, dstW, dstH
      );
    }
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawWaterShimmer = function (ctx, m, ts) {
    ctx.save();
    for (var ty = 0; ty < m.rows; ty++) {
      for (var tx = 0; tx < m.cols; tx++) {
        var wch = m.grid[ty][tx];
        if (wch !== "~" && wch !== "F") continue;   // Bug #2: the fishing spot tile shimmers too
        var phase = this.time * 2.0 + tx * 0.9 + ty * 1.3;
        var alpha = 0.08 + Math.sin(phase) * 0.07;
        if (alpha <= 0.04) continue;
        var p = this.camera.project((tx + 0.5) * ts, (ty + 0.5) * ts, 0);
        var w = 10 * p.scale;
        ctx.fillStyle = "rgba(165, 204, 228, " + alpha.toFixed(2) + ")";
        ctx.fillRect(p.x - w * 0.5 + Math.sin(phase) * 3, p.y, w, Math.max(1.2, 1.5 * p.scale));
      }
    }
    ctx.restore();
  };

  // =========================================================================
  // COLLECT ALL 2.5D DEPTH-SORTED WORLD PROPS, BLENDED MOUNTAINS & ENTITIES
  // =========================================================================
  TileWorldCanvasRenderer.prototype._collectWorldDrawables = function (world, drawables, lights) {
    var self = this;
    var m = world.currentMap;
    var ts = m.tileSize;
    var isOverworld = world.areaType === "overworld";

    function tileAt(tx, ty) {
      if (ty < 0 || ty >= m.rows || tx < 0 || tx >= m.cols) return isOverworld ? "~" : "#";
      return m.grid[ty][tx];
    }

    if (isOverworld) {
      // 1) Blended Contiguous Mountain Ridges ('^'), Dense Gnarled Woodland ('w'), and Swaying Tall Grass ('g')
      for (var ty = 0; ty < m.rows; ty++) {
        for (var tx = 0; tx < m.cols; tx++) {
          var ch = m.grid[ty][tx];
          if (ch === "^") {
            (function (x, y) {
              var hasN = tileAt(x, y - 1) === "^";
              var hasS = tileAt(x, y + 1) === "^";
              var hasW = tileAt(x - 1, y) === "^";
              var hasE = tileAt(x + 1, y) === "^";
              var neighborCount = (hasN ? 1 : 0) + (hasS ? 1 : 0) + (hasW ? 1 : 0) + (hasE ? 1 : 0);
              var wx = (x + 0.5) * ts;
              var wy = (y + 0.72) * ts;
              drawables.push({
                sortY: wy,
                layer: 1,
                draw: function (ctx) {
                  self._drawBlendedMountain(ctx, x, y, wx, wy, ts, hasN, hasS, hasW, hasE, neighborCount);
                }
              });
            })(tx, ty);
          } else if (ch === "w") {
            (function (x, y) {
              var wx = (x + 0.5) * ts;
              var wy = (y + 0.78) * ts;
              drawables.push({
                sortY: wy,
                layer: 2,
                draw: function (ctx) {
                  self._drawWoodlandCluster(ctx, x, y, wx, wy, ts);
                }
              });
            })(tx, ty);
          } else if (ch === "g") {
            (function (x, y) {
              var wx = (x + 0.5) * ts;
              var wy = (y + 0.75) * ts;
              drawables.push({
                sortY: wy,
                layer: 0,
                draw: function (ctx) {
                  self._drawWildGrassTufts(ctx, x, y, wx, wy, ts);
                }
              });
            })(tx, ty);
          }
        }
      }

      // 2) Upgraded Gothic Overworld Landmarks (Elcid Village, Whispering Woods, Sinistral Peak)
      var portals = m.portals || [];
      for (var pIdx = 0; pIdx < portals.length; pIdx++) {
        (function (prt) {
          var cx = (prt.tx + (prt.w || 1) * 0.5) * ts;
          var cy = (prt.ty + (prt.h || 1) * 0.65) * ts;
          drawables.push({
            sortY: cy + 2,
            layer: 3,
            draw: function (ctx) {
              self._drawOverworldLandmark(ctx, prt, cx, cy, ts);
            }
          });
          // Register warm lantern/brazier light pools
          if (prt.tileChar === "V") {
            lights.push({ wx: cx - 10, wy: cy - 4, wz: 12, radius: 74, color: "245, 172, 72", intensity: 0.36 });
            lights.push({ wx: cx + 12, wy: cy - 2, wz: 12, radius: 66, color: "245, 165, 65", intensity: 0.32 });
          } else if (prt.tileChar === "D") {
            lights.push({ wx: cx - 18, wy: cy, wz: 12, radius: 64, color: "249, 115, 22", intensity: 0.45 });
            lights.push({ wx: cx + 18, wy: cy, wz: 12, radius: 64, color: "249, 115, 22", intensity: 0.45 });
          } else if (prt.tileChar === "G") {
            lights.push({ wx: cx, wy: cy - 6, wz: 14, radius: 72, color: "96, 185, 210", intensity: 0.28 });
          }
        })(portals[pIdx]);
      }

      // 2b) E74 — the overworld's authored buildings (`buildings[]`, the Watchtower beside the
      // Phenomenon Gate): a stone tower in the 2D fallback. The 3D pass mounts the scene's
      // building prop instead (sceneWorld.build → world3d placeholder box + roof).
      var owBlds = m.buildings || [];
      for (var owBIdx = 0; owBIdx < owBlds.length; owBIdx++) {
        (function (bld) {
          var bWx = (bld.tx + (bld.w || 1) * 0.5) * ts;
          var bWy = (bld.ty + (bld.h || 1)) * ts;
          drawables.push({
            sortY: bWy - 4,
            layer: 2,
            draw: function (ctx) {
              self._drawOverworldWatchtower(ctx, bld, ts);
            }
          });
          lights.push({ wx: bWx - 8, wy: bWy - 6, wz: 14, radius: 70, color: "245, 172, 72", intensity: 0.34 });
        })(owBlds[owBIdx]);
      }
    } else {
      // INSTANCE 3D STRUCTURES: Walls, Trees, Dungeon Pillars + Braziers, Gothic Buildings, Foreground Arches
      for (var ity = 0; ity < m.rows; ity++) {
        for (var itx = 0; itx < m.cols; itx++) {
          var ich = m.grid[ity][itx];
          if (ich === "#") {
            (function (x, y) {
              var wx = (x + 0.5) * ts;
              var wy = (y + 0.85) * ts;
              drawables.push({
                sortY: wy,
                layer: 1,
                draw: function (ctx) {
                  self._drawInstanceBorderProp(ctx, m, x, y, wx, wy, ts);
                }
              });
            })(itx, ity);
          } else if (ich === "P") {
            (function (x, y) {
              var wx = (x + 0.5) * ts;
              var wy = (y + 0.82) * ts;
              drawables.push({
                sortY: wy,
                layer: 2,
                draw: function (ctx) {
                  self._drawDungeonPillarBrazier(ctx, wx, wy, ts);
                }
              });
              lights.push({ wx: wx, wy: wy - 4, wz: 28, radius: 115, color: "249, 128, 36", intensity: 0.44 });
            })(itx, ity);
          } else if (ich === "O" || ich === "C" || ich === "X" || ich === "F") {
            (function (x, y, kind) {
              var wx = (x + 0.5) * ts;
              var wy = (y + 0.78) * ts;
              drawables.push({
                sortY: wy,
                layer: 2,
                draw: function (ctx) {
                  self._drawResourceProp(ctx, kind, wx, wy, ts);
                }
              });
              if (kind === "X") {
                lights.push({ wx: wx, wy: wy, wz: 14, radius: 68, color: "96, 175, 235", intensity: 0.26 });
              }
            })(itx, ity, ich);
          }
        }
      }

      // E24 — objects layer: chests in closed / opened-lid states, and traps as a
      // faint floor mark drawn only when the leader is within ~2 tiles (D81/D83).
      var objs = m.objects || [];
      var obLeader = world.getLeader ? world.getLeader() : null;
      for (var oIdx = 0; oIdx < objs.length; oIdx++) {
        (function (obj) {
          var owx = (obj.tx + 0.5) * ts;
          var owy = (obj.ty + 0.78) * ts;
          if (obj.kind === "chest") {
            var openMap = (world.openedChestsByInstance && world.openedChestsByInstance[world.currentInstanceId]) || {};
            var isOpen = !!openMap[obj.id];
            drawables.push({
              sortY: owy,
              layer: 2,
              draw: function (ctx) {
                // E5 — tier "red" / "blue" adds the floor ring that tells the two apart.
                self._drawObjectProp(ctx, "chest", owx, owy, ts, { opened: isOpen, tier: obj.tier || null });
              }
            });
          } else if (obj.kind === "trap") {
            var reveal = (RPG.Data.OBJECTS && RPG.Data.OBJECTS.trapRevealTiles) || 2;
            var dist = obLeader ? (Math.abs(obLeader.tx - obj.tx) + Math.abs(obLeader.ty - obj.ty)) : 99;
            if (dist <= reveal) {
              drawables.push({
                sortY: owy,
                layer: 1,
                draw: function (ctx) {
                  self._drawObjectProp(ctx, "trap", owx, owy, ts, null);
                }
              });
            }
          }
        })(objs[oIdx]);
      }

      // 3D Extruded Gothic Buildings (Elcid Village Inn & Shop)
      var blds = m.buildings || [];
      for (var bIdx = 0; bIdx < blds.length; bIdx++) {
        (function (bld) {
          var bWy = (bld.ty + bld.h) * ts;
          drawables.push({
            sortY: bWy - 4,
            layer: 2,
            draw: function (ctx) {
              self._drawGothicBuilding3D(ctx, bld, ts);
            }
          });
          var doorTxL = (typeof bld.doorTx === "number") ? bld.doorTx : ((bld.tx | 0) + Math.floor((bld.w || 1) / 2));
          var doorWx = (doorTxL + 0.5) * ts;
          lights.push({ wx: doorWx - 28, wy: bWy, wz: 18, radius: 110, color: "245, 175, 72", intensity: 0.42 });
          lights.push({ wx: doorWx + 28, wy: bWy, wz: 18, radius: 110, color: "245, 175, 72", intensity: 0.42 });
        })(blds[bIdx]);
      }

      // Foreground Gothic Stone Entrance Archway (characters walk BEHIND the arch in true 2.5D depth!)
      // E81 — an instance may carry its own arch anchor (`m.arch`, the town's South Gate);
      // the old hard-coded Elcid spot stays the fallback.
      if (m.kind === "village" || m.kind === "dungeon") {
        (function () {
          var archAt = m.arch || { tx: 10, ty: 11.45 };
          var archWx = (archAt.tx + 0.5) * ts;
          var archWy = archAt.ty * ts;
          drawables.push({
            sortY: archWy + 10,
            layer: 5,
            draw: function (ctx) {
              self._drawForegroundGothicArch(ctx, archWx, archWy, ts, m.kind === "dungeon");
            }
          });
          lights.push({ wx: archWx - ts * 1.1, wy: archWy - 6, wz: 28, radius: 85, color: "245, 165, 65", intensity: 0.36 });
          lights.push({ wx: archWx + ts * 1.1, wy: archWy - 6, wz: 28, radius: 85, color: "245, 165, 65", intensity: 0.36 });
        })();
      }

      // Village courtyard mossy well & lantern post for Elcid Village atmosphere.
      // E81 — the town carries its own well anchor (`m.well`, the Town Well); the old
      // hard-coded spot stays the fallback for any other village-kind map.
      if (m.kind === "village") {
        (function () {
          var wellAt = m.well || { tx: 14, ty: 6.6 };
          var wellWx = (wellAt.tx + 0.5) * ts;
          var wellWy = (wellAt.ty + 0.8) * ts;
          drawables.push({
            sortY: wellWy,
            layer: 2,
            draw: function (ctx) {
              self._drawMossyWell(ctx, wellWx, wellWy, ts);
            }
          });
          lights.push({ wx: (wellAt.tx - 5.5) * ts, wy: (wellAt.ty - 1.4) * ts, wz: 22, radius: 86, color: "245, 172, 72", intensity: 0.32 });
        })();
      }
    }

    // 3) NPCs
    for (var n = 0; n < world.npcs.length; n++) {
      (function (npc) {
        var wx = (npc.tx + 0.5) * ts;
        var wy = (npc.ty + 0.72) * ts;
        drawables.push({
          sortY: wy,
          layer: 3,
          draw: function (ctx) {
            self._drawActorBillboard(ctx, "npc_villager", npc.facing, 0, npc.palette, wx, wy, ts, npc.name, false);
          }
        });
      })(world.npcs[n]);
    }

    // 4) Roaming Instance Monsters (scary undead sprites!)
    for (var k = 0; k < world.monsters.length; k++) {
      var mon = world.monsters[k];
      if (mon.defeated) continue;
      (function (enemy) {
        var interp = enemy.moveProgress;
        var wx = (enemy.prevTx + (enemy.tx - enemy.prevTx) * interp + 0.5) * ts;
        var wy = (enemy.prevTy + (enemy.ty - enemy.prevTy) * interp + 0.74) * ts;
        var frame = enemy.moveProgress < 1 ? enemy.stepFrame : (Math.floor(self.time * 2.2) % 2);
        var isBoss = enemy.spriteKey === "enemy_sinistral";
        drawables.push({
          sortY: wy,
          layer: 3,
          draw: function (ctx) {
            self._drawMonsterBillboard(ctx, enemy, wx, wy, ts, frame, isBoss);
          }
        });
        if (isBoss) {
          lights.push({ wx: wx, wy: wy, wz: 20, radius: 98, color: "220, 50, 50", intensity: 0.32 });
        }
      })(mon);
    }

    // 5) Party Characters:
    //    - Village Instance ONLY: full 4-hero single-file snake!
    //    - Overworld & Dungeons / Woods: SINGLE high-res lead hero only!
    var activeIds = (world.partyState && world.partyState.activeIds) || [];
    var roster = (world.partyState && world.partyState.roster) || {};
    var activeHeroes = activeIds.map(function (id) { return roster[id]; }).filter(Boolean);
    var showFollowers = world.shouldRenderPartyFollowers();
    var maxSlots = showFollowers ? Math.min(world.partyChain.length, activeHeroes.length) : 1;

    for (var slot = maxSlots - 1; slot >= 0; slot--) {
      (function (slotIdx) {
        var node = world.partyChain[slotIdx];
        var hero = activeHeroes[slotIdx];
        if (!node || !hero) return;
        // E10a: one visual lookup for lore heroes and created avatars alike.
        // E11: hand over the party so equipped gear ids land on the palette.
        var visual = RPG.Engine.Avatar.getHeroVisual(hero, world.partyState);
        var spriteKey = visual.spriteKey;
        var palette = visual.palette;
        var wx = (node.prevTx + (node.tx - node.prevTx) * world.stepProgress + 0.5) * ts;
        var wy = (node.prevTy + (node.ty - node.prevTy) * world.stepProgress + 0.74) * ts;
        var frame = world.stepProgress < 1 ? (world.stepCount % 2) : 0;
        drawables.push({
          sortY: wy + (slotIdx === 0 ? 0.5 : 0),
          layer: 3,
          draw: function (ctx) {
            self._drawActorBillboard(ctx, spriteKey, node.facing, frame, palette, wx, wy, ts, null, slotIdx === 0);
          }
        });
      })(slot);
    }

    // 6) Companion Monster Follower (cosmetic): floats behind the party with a gentle sine bob.
    //    Overworld + Villages only — Dungeons / Towers skip it.
    var companionMonster = world.partyState && world.partyState.companionMonster;
    if (companionMonster && world.shouldRenderCompanionFollower && world.shouldRenderCompanionFollower()) {
      var compSpecies = (RPG.Data && RPG.Data.MONSTERS && RPG.Data.MONSTERS[companionMonster.monsterId]) || null;
      var compSpriteKey = compSpecies ? compSpecies.spriteKey : "mon_wayay";
      // Villages: trails the last drawn hero. Overworld: hovers one tile behind the solo lead.
      var compSlotIdx = showFollowers ? Math.min(activeHeroes.length, world.partyChain.length - 1) : 1;
      var compNode = world.partyChain[compSlotIdx];
      if (compNode) {
        var compWx = (compNode.prevTx + (compNode.tx - compNode.prevTx) * world.stepProgress + 0.5) * ts;
        var compWy = (compNode.prevTy + (compNode.ty - compNode.prevTy) * world.stepProgress + 0.74) * ts;
        drawables.push({
          sortY: compWy,
          layer: 3,
          draw: function (ctx) {
            self._drawCompanionFollower(ctx, compSpriteKey, compNode.facing, compWx, compWy, ts);
          }
        });
      }
    }
  };

  // =========================================================================
  // BLENDED CONTIGUOUS MOUNTAINS, WOODLAND & WILD GRASS (OVERWORLD)
  // =========================================================================
  TileWorldCanvasRenderer.prototype._drawBlendedMountain = function (ctx, tx, ty, wx, wy, ts, hasN, hasS, hasW, hasE, nCount) {
    var seed = hash2(tx, ty, 51);
    var seed2 = hash2(tx, ty, 52);

    // Contiguous craggy slate mountain massif: broad interlocking ridges that fuse with neighbors!
    var heightZ = 18 + nCount * 7 + seed * 9;
    var base = this.camera.project(wx, wy, 0);
    var peak = this.camera.project(wx + (seed - 0.5) * 8, wy - 2, heightZ);
    var sc = base.scale;

    var leftSpan = (hasW ? 0.98 : 0.64) * ts * sc;
    var rightSpan = (hasE ? 0.98 : 0.64) * ts * sc;
    var baseY = base.y + (hasS ? 7 : 3) * sc;
    var shoulderY = baseY - (heightZ * 0.42) * sc;

    // Ground contact shadow on outer foothills only
    if (!hasS) {
      ctx.fillStyle = "rgba(6, 9, 14, 0.44)";
      ctx.beginPath();
      ctx.ellipse(base.x + 2 * sc, baseY + 3 * sc, (leftSpan + rightSpan) * 0.48, 6 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Continuous dark granite ridge saddle linking left/right neighboring mountains
    if (hasW || hasE) {
      ctx.fillStyle = "#262d38";
      ctx.beginPath();
      ctx.moveTo(base.x - leftSpan, baseY + 1 * sc);
      ctx.lineTo(base.x - leftSpan, hasW ? shoulderY + 3 * sc : baseY);
      ctx.lineTo(peak.x, peak.y + 4 * sc);
      ctx.lineTo(base.x + rightSpan, hasE ? shoulderY + 3 * sc : baseY);
      ctx.lineTo(base.x + rightSpan, baseY + 1 * sc);
      ctx.closePath();
      ctx.fill();
    }

    // Main broad craggy massif — moonlit slate left flank (multi-segmented rocky contour)
    ctx.fillStyle = "#485364";
    ctx.beginPath();
    ctx.moveTo(base.x - leftSpan * 0.92, baseY);
    ctx.lineTo(base.x - leftSpan * 0.62, shoulderY + 2 * sc);
    ctx.lineTo(base.x - leftSpan * 0.28, (shoulderY + peak.y) * 0.52);
    ctx.lineTo(peak.x, peak.y);
    ctx.lineTo(base.x + 2 * sc, baseY + 1 * sc);
    ctx.closePath();
    ctx.fill();

    // Deep gothic shadowed right flank
    ctx.fillStyle = "#202732";
    ctx.beginPath();
    ctx.moveTo(peak.x, peak.y);
    ctx.lineTo(base.x + rightSpan * 0.34, (shoulderY + peak.y) * 0.48);
    ctx.lineTo(base.x + rightSpan * 0.66, shoulderY + 3 * sc);
    ctx.lineTo(base.x + rightSpan * 0.92, baseY);
    ctx.lineTo(base.x + 1 * sc, baseY + 1 * sc);
    ctx.closePath();
    ctx.fill();

    // Secondary interlocking crag ridge for layered alpine depth
    if (seed2 > 0.25) {
      var side = seed > 0.5 ? -1 : 1;
      var crX = base.x + side * ts * 0.36 * sc;
      var crY = peak.y + 8 * sc;
      ctx.fillStyle = side < 0 ? "#3c4656" : "#1a202a";
      ctx.beginPath();
      ctx.moveTo(crX - 13 * sc, baseY);
      ctx.lineTo(crX, crY);
      ctx.lineTo(crX + 13 * sc, baseY);
      ctx.closePath();
      ctx.fill();
    }

    // Moonlit ridge highlight along left crest
    ctx.strokeStyle = "rgba(148, 166, 188, 0.55)";
    ctx.lineWidth = Math.max(1, 1.4 * sc);
    ctx.beginPath();
    ctx.moveTo(base.x - leftSpan * 0.62, shoulderY + 2 * sc);
    ctx.lineTo(base.x - leftSpan * 0.28, (shoulderY + peak.y) * 0.52);
    ctx.lineTo(peak.x, peak.y);
    ctx.stroke();

    // Soft pale frost/mist dusting on interior high peaks
    if (nCount >= 3 || seed > 0.72) {
      ctx.fillStyle = "rgba(182, 198, 218, 0.38)";
      ctx.beginPath();
      ctx.moveTo(peak.x, peak.y);
      ctx.lineTo(peak.x - 7 * sc, peak.y + 8 * sc);
      ctx.lineTo(peak.x - 1 * sc, peak.y + 5 * sc);
      ctx.lineTo(peak.x + 5 * sc, peak.y + 8 * sc);
      ctx.closePath();
      ctx.fill();
    }

    // Mossy scree foothills blending cleanly into plains on southern edge
    if (!hasS) {
      ctx.fillStyle = "rgba(42, 57, 43, 0.78)";
      ctx.beginPath();
      ctx.ellipse(base.x, baseY, (leftSpan + rightSpan) * 0.44, 3.2 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  TileWorldCanvasRenderer.prototype._drawWoodlandCluster = function (ctx, tx, ty, wx, wy, ts) {
    var count = hash2(tx, ty, 60) > 0.35 ? 3 : 2;
    var trees = [];
    for (var t = 0; t < count; t++) {
      var jx = (hash2(tx, ty, 61 + t * 4) - 0.5) * ts * 0.72;
      var jy = (hash2(tx, ty, 62 + t * 4) - 0.5) * ts * 0.58;
      var hScale = 0.8 + hash2(tx, ty, 63 + t * 4) * 0.44;
      var isPine = hash2(tx, ty, 64 + t * 4) > 0.28;
      trees.push({ wx: wx + jx, wy: wy + jy, hScale: hScale, isPine: isPine, seed: t });
    }
    // Depth-sort sub-trees back to front
    trees.sort(function (a, b) { return a.wy - b.wy; });

    for (var i = 0; i < trees.length; i++) {
      var tr = trees[i];
      var base = this.camera.project(tr.wx, tr.wy, 0);
      var sc = base.scale * tr.hScale;
      var sway = Math.sin(this.time * 1.4 + tx * 0.7 + ty * 0.5 + tr.seed * 1.9) * 1.15 * sc;

      // Grounded canopy shadow
      ctx.fillStyle = "rgba(6, 10, 9, 0.42)";
      ctx.beginPath();
      ctx.ellipse(base.x + 2.5 * sc, base.y + 1 * sc, 12.5 * sc, 5 * sc, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gnarled dark trunk
      ctx.fillStyle = "#241b17";
      ctx.fillRect(base.x - 1.8 * sc, base.y - 8 * sc, 3.6 * sc, 9 * sc);

      if (tr.isPine) {
        // Jagged 3-tier gothic conifer silhouette
        var tiers = [
          { y0: -6, y1: -17, w: 12.5, col: "#111f18" },
          { y0: -13, y1: -24, w: 10.0, col: "#182b21" },
          { y0: -20, y1: -31, w: 7.2, col: "#233c2e" }
        ];
        for (var k = 0; k < tiers.length; k++) {
          var tier = tiers[k];
          var sw = sway * (k + 1) * 0.35;
          ctx.fillStyle = tier.col;
          ctx.beginPath();
          ctx.moveTo(base.x + sw, base.y + tier.y1 * sc);
          ctx.lineTo(base.x + tier.w * sc + sw * 0.4, base.y + tier.y0 * sc);
          ctx.lineTo(base.x + 3.2 * sc + sw * 0.3, base.y + (tier.y0 - 2.2) * sc);
          ctx.lineTo(base.x - 3.2 * sc + sw * 0.3, base.y + (tier.y0 - 2.2) * sc);
          ctx.lineTo(base.x - tier.w * sc + sw * 0.4, base.y + tier.y0 * sc);
          ctx.closePath();
          ctx.fill();
        }
        // Subtle moonlit edge on left-top crown
        ctx.fillStyle = "rgba(116, 152, 126, 0.24)";
        ctx.beginPath();
        ctx.moveTo(base.x + sway, base.y - 31 * sc);
        ctx.lineTo(base.x - 5.5 * sc + sway * 0.5, base.y - 21 * sc);
        ctx.lineTo(base.x - 0.5 * sc + sway * 0.6, base.y - 23 * sc);
        ctx.closePath();
        ctx.fill();
      } else {
        // Irregular dark oak cluster
        var lobes = [
          { ox: -6.5, oy: -11, r: 8.2, col: "#132119" },
          { ox: 6.2, oy: -10.5, r: 7.8, col: "#101c15" },
          { ox: -0.8, oy: -17.5, r: 9.0, col: "#1c3024" },
          { ox: -3.2, oy: -20.5, r: 5.2, col: "#2a4333" }
        ];
        for (var l = 0; l < lobes.length; l++) {
          var L = lobes[l];
          ctx.fillStyle = L.col;
          ctx.beginPath();
          ctx.arc(base.x + L.ox * sc + sway * (l * 0.28), base.y + L.oy * sc, L.r * sc, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  };

  TileWorldCanvasRenderer.prototype._drawWildGrassTufts = function (ctx, tx, ty, wx, wy, ts) {
    var base = this.camera.project(wx, wy, 0);
    var sc = base.scale;
    var sway = Math.sin(this.time * 2.6 + tx * 0.9 + ty * 0.6) * 2.2 * sc;

    ctx.strokeStyle = "#485e3e";
    ctx.lineWidth = Math.max(1.2, 1.5 * sc);
    var offsets = [-9, -3, 3, 9];
    for (var i = 0; i < offsets.length; i++) {
      var gx = base.x + offsets[i] * sc;
      var gy = base.y + ((i % 2) * 3 - 2) * sc;
      var h = (7 + (i % 2) * 3) * sc;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + sway - 1.5 * sc, gy - h);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + sway + 2.5 * sc, gy - h * 0.85);
      ctx.stroke();
    }
  };

  // =========================================================================
  // WORLD NAME PLATES (E21 / D54) — a dedicated label post-pass
  // Landmarks only *register* their label (_collectWorldLabels); the
  // _drawNamePlate pass paints every banner AFTER all props, anchored ABOVE the
  // art, so a later-sorting prop (e.g. the mountain row) can never clip a name.
  // =========================================================================
  // Top of each landmark's art above its anchor, in `sc` units (D54).
  // (E29-L1 / D90) Derived from the landmark art module (anchor - art top, sprite
  // px / K) and rounded to whole sc units, so the plates keep their D54 places
  // (43 / 39 / 34). The literal map covers a load order where the art module
  // is not attached yet; index.html loads landmarkSprites.js before this file.
  var WORLD_LABEL_TOPS = (function () {
    var LS = RPG.Render.LandmarkSprites;
    var tops = { V: 43, G: 39, D: 34 };
    if (!LS || !LS.LABEL_TOPS) return tops;
    ["V", "G", "D"].forEach(function (g) {
      var t = Math.round(LS.LABEL_TOPS[g]);
      if (isFinite(t) && t > 0) tops[g] = t;
    });
    return tops;
  })();
  var WORLD_LABEL_GAP = 5;   // air above the art top, in `sc` units (D54)
  var WORLD_LABEL_BH = 16;   // banner height in CSS px (unchanged look)

  // Pure: builds the label list from a map's portals (no canvas, no `this`).
  TileWorldCanvasRenderer.prototype._collectWorldLabels = function (m, ts) {
    var out = [];
    var portals = (m && m.portals) || [];
    for (var i = 0; i < portals.length; i++) {
      var prt = portals[i];
      if (!prt || !prt.label) continue;
      var topSc = WORLD_LABEL_TOPS[prt.tileChar];
      if (!topSc) continue;
      out.push({
        label: prt.label,
        tileChar: prt.tileChar,
        // Same anchor the landmark art projects from (world px).
        wx: (prt.tx + (prt.w || 1) * 0.5) * ts,
        wy: (prt.ty + (prt.h || 1) * 0.65) * ts,
        topSc: topSc
      });
    }
    return out;
  };

  // Paints every registered banner, above its landmark art.
  TileWorldCanvasRenderer.prototype._drawNamePlate = function (ctx, labels) {
    if (!labels || labels.length === 0) return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    for (var i = 0; i < labels.length; i++) {
      var l = labels[i];
      var base = this.camera.project(l.wx, l.wy, 0);
      var sc = base.scale;
      ctx.font = "700 " + Math.max(10, Math.round(11 * sc)) + "px Georgia, 'Times New Roman', serif";
      var tw = Math.ceil(ctx.measureText(l.label).width) + 14;
      var bh = WORLD_LABEL_BH;
      var bx = base.x - tw * 0.5;
      // Anchored ABOVE the art: art top is topSc above the anchor, then the gap, then the banner.
      var by = base.y - (l.topSc + WORLD_LABEL_GAP) * sc - bh;
      ctx.fillStyle = "rgba(17, 20, 26, 0.9)";
      ctx.fillRect(bx, by, tw, bh);
      ctx.strokeStyle = "#8a6d3b";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, tw, bh);
      ctx.fillStyle = "#e7dcc5";
      ctx.fillText(l.label, base.x, by + 12);
    }
    ctx.restore();
  };

  // D54 constants exposed for the smoke test.
  TileWorldCanvasRenderer.LABEL_TOPS = WORLD_LABEL_TOPS;
  TileWorldCanvasRenderer.LABEL_GAP = WORLD_LABEL_GAP;
  TileWorldCanvasRenderer.LABEL_HEIGHT = WORLD_LABEL_BH;

  // =========================================================================
  // OVERWORLD LANDMARK GATES (E29-L1 / D90): pixel sprites + live overlays
  // (Elcid Village, Whispering Woods, Sinistral Peak)
  // =========================================================================
  TileWorldCanvasRenderer.prototype._drawOverworldLandmark = function (ctx, prt, cx, cy, ts) {
    var LS = RPG.Render.LandmarkSprites;
    var glyph = prt && prt.tileChar;
    if (!LS || !LS.SIZES || !LS.SIZES[glyph]) return;

    var base = this.camera.project(cx, cy, 0);
    var sc = base.scale;
    var flicker = 0.85 + Math.sin(this.time * 9.2 + cx) * 0.15;

    // (E29-L1 / D90) the gate art is the cached pixel sprite: sprite px = old sc
    // units x K, so we blit at sc / K with the sprite anchor (ax, ay) pinned to
    // the portal anchor — the footprint on screen stays exactly the old one.
    var size = LS.SIZES[glyph];
    var k = sc / LS.K;
    var ox = base.x - size.ax * k;
    var oy = base.y - size.ay * k;
    // V: the lamp / window flicker is the sprite's brighter frame (D90: the
    // motion stays live, only the static art is baked).
    var frame = glyph === "V" && Math.sin(this.time * 9.2 + cx) > 0.35 ? 1 : 0;
    var art = LS.gate(glyph, frame);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (art) ctx.drawImage(art, ox, oy, size.w * k, size.h * k);

    // Kept live overlays, anchored in sprite px by the art module (EMITTERS).
    var emitters = LS.EMITTERS[glyph] || [];
    for (var ei = 0; ei < emitters.length; ei++) {
      var em = emitters[ei];
      var ex = ox + em.x * k;
      var ey = oy + em.y * k;
      if (em.k === "smoke") {
        // Rising gentle chimney smoke (V) — starts at the chimney mouth.
        var smY = (this.time * 10) % 14;
        ctx.fillStyle = "rgba(180, 192, 208, " + (0.28 * (1 - smY / 14)).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(ex + Math.sin(this.time * 2) * 2 * sc, ey - smY * sc, 3.5 * sc, 0, Math.PI * 2);
        ctx.fill();
      } else if (em.k === "wisp") {
        // Drifting eerie pale-blue forest wisps (G) — one rises, one sinks.
        var wispY = Math.sin(this.time * 2.8) * 3 * sc * (ei === 0 ? 1 : -1);
        ctx.fillStyle = "rgba(125, 211, 252, 0.85)";
        ctx.beginPath();
        ctx.arc(ex, ey + wispY, (ei === 0 ? 2.3 : 2.0) * sc, 0, Math.PI * 2);
        ctx.fill();
      } else if (em.k === "flame") {
        // Twin flickering orange fire braziers (D) — the flame licks up off the coals.
        var fr = 4.2 * flicker * sc;
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.arc(ex, ey - fr * 0.8, fr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(ex, ey - fr * 0.8 - 0.5 * sc, 2.1 * flicker * sc, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // (E21 / D54) The name plate is NOT drawn here any more: the landmark only
    // registers its label (_collectWorldLabels) and _drawNamePlate paints it in
    // the post-pass after every prop — so a later-sorting prop (the mountain row)
    // can no longer clip the banner.
    ctx.restore();
  };

  // E74 — the overworld's authored buildings (`buildings[]`): the Watchtower on the east
  // flank of the Phenomenon Gate (cols 15-16, row 6). A squat stone tower — a narrowing
  // shaft with stone courses, one lamp slit, a slate cap with a brass crenellated crown —
  // drawn in the 2D fallback from the map's own px footprint through the same 2.5D camera
  // as the landmarks. (The 3D pass mounts the scene's building prop instead.)
  TileWorldCanvasRenderer.prototype._drawOverworldWatchtower = function (ctx, bld, ts) {
    var x0 = bld.tx * ts;
    var x1 = (bld.tx + (bld.w || 1)) * ts;
    var y0 = bld.ty * ts;
    var y1 = (bld.ty + (bld.h || 1)) * ts;
    var wallH = 78;
    var crownH = 104;

    var gL = this.camera.project(x0, y1, 0);
    var gR = this.camera.project(x1, y1, 0);
    // the shaft narrows a little toward the top
    var eL = this.camera.project(x0 + (x1 - x0) * 0.16, y1, wallH);
    var eR = this.camera.project(x1 - (x1 - x0) * 0.16, y1, wallH);
    var rBL = this.camera.project(x0, y0, wallH);
    var rBR = this.camera.project(x1, y0, wallH);
    var cL = this.camera.project(x0 + (x1 - x0) * 0.16, y1, crownH);
    var cR = this.camera.project(x1 - (x1 - x0) * 0.16, y1, crownH);
    var sc = gL.scale;
    var flicker = 0.86 + Math.sin(this.time * 6.4) * 0.14;

    // ground shadow
    ctx.fillStyle = "rgba(6, 9, 14, 0.5)";
    ctx.beginPath();
    ctx.ellipse((gL.x + gR.x) * 0.5 + 3 * sc, gL.y + 1 * sc, (gR.x - gL.x) * 0.5 + 4 * sc, 5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // front stone face
    ctx.fillStyle = "#3c4554";
    ctx.beginPath();
    ctx.moveTo(eL.x, eL.y);
    ctx.lineTo(eR.x, eR.y);
    ctx.lineTo(gR.x, gR.y);
    ctx.lineTo(gL.x, gL.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#10141c";
    ctx.lineWidth = 2;
    ctx.stroke();

    // stone courses
    ctx.strokeStyle = "rgba(16, 20, 28, 0.5)";
    ctx.lineWidth = 1;
    for (var c = 1; c <= 3; c++) {
      var f = c / 4;
      ctx.beginPath();
      ctx.moveTo(gL.x + (eL.x - gL.x) * f, gL.y + (eL.y - gL.y) * f);
      ctx.lineTo(gR.x + (eR.x - gR.x) * f, gR.y + (eR.y - gR.y) * f);
      ctx.stroke();
    }

    // the lit lamp slit (one narrow lancet window, warm flicker)
    var lx = (eL.x + eR.x) * 0.5;
    var ly = eL.y + (gL.y - eL.y) * 0.36;
    ctx.fillStyle = "#12161e";
    ctx.fillRect(lx - 4 * sc, ly - 3 * sc, 8 * sc, 16 * sc);
    ctx.fillStyle = "rgba(248, 184, 72, " + flicker.toFixed(2) + ")";
    ctx.fillRect(lx - 2.5 * sc, ly - 1 * sc, 5 * sc, 12 * sc);

    // slate cap + brass crenellated crown
    ctx.fillStyle = "#1d2736";
    ctx.beginPath();
    ctx.moveTo(rBL.x - 3 * sc, rBL.y);
    ctx.lineTo(rBR.x + 3 * sc, rBR.y);
    ctx.lineTo(cR.x + 2 * sc, cR.y);
    ctx.lineTo(cL.x - 2 * sc, cL.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#0e131b";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    var mw = (cR.x - cL.x) / 3;   // three merlons
    ctx.fillStyle = "#c9a25e";
    for (var mi = 0; mi < 3; mi++) {
      ctx.fillRect(cL.x + mw * mi + mw * 0.18, cL.y - 5 * sc, mw * 0.64, 5 * sc);
    }
  };

  // =========================================================================
  // 2.5D INSTANCE PROPS (3D Gothic Buildings, Walls, Pillars, Braziers, Arches)
  // =========================================================================
  TileWorldCanvasRenderer.prototype._drawInstanceBorderProp = function (ctx, m, tx, ty, wx, wy, ts) {
    if (m.theme === "dungeon") {
      // Extruded 3D carved gothic stone dungeon wall block!
      var topL = this.camera.project(tx * ts, ty * ts, 30);
      var topR = this.camera.project((tx + 1) * ts, ty * ts, 30);
      var botL = this.camera.project(tx * ts, (ty + 1) * ts, 30);
      var botR = this.camera.project((tx + 1) * ts, (ty + 1) * ts, 30);
      var grdL = this.camera.project(tx * ts, (ty + 1) * ts, 0);
      var grdR = this.camera.project((tx + 1) * ts, (ty + 1) * ts, 0);

      // Front vertical carved stone masonry face
      ctx.fillStyle = "#2b3340";
      ctx.beginPath();
      ctx.moveTo(botL.x, botL.y);
      ctx.lineTo(botR.x, botR.y);
      ctx.lineTo(grdR.x, grdR.y);
      ctx.lineTo(grdL.x, grdL.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#11151d";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Top parapet cap
      ctx.fillStyle = "#191e27";
      ctx.beginPath();
      ctx.moveTo(topL.x, topL.y);
      ctx.lineTo(topR.x, topR.y);
      ctx.lineTo(botR.x, botR.y);
      ctx.lineTo(botL.x, botL.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#3a4557";
      ctx.stroke();
      return;
    }

    // E81 — the town wall: a carved stone block (the town's `#` is masonry, not a tree)
    if (m.town) {
      var wTopL = this.camera.project(tx * ts, ty * ts, 34);
      var wTopR = this.camera.project((tx + 1) * ts, ty * ts, 34);
      var wBotL = this.camera.project(tx * ts, (ty + 1) * ts, 34);
      var wBotR = this.camera.project((tx + 1) * ts, (ty + 1) * ts, 34);
      var wGrdL = this.camera.project(tx * ts, (ty + 1) * ts, 0);
      var wGrdR = this.camera.project((tx + 1) * ts, (ty + 1) * ts, 0);
      ctx.fillStyle = "#3b4452";
      ctx.beginPath();
      ctx.moveTo(wBotL.x, wBotL.y);
      ctx.lineTo(wBotR.x, wBotR.y);
      ctx.lineTo(wGrdR.x, wGrdR.y);
      ctx.lineTo(wGrdL.x, wGrdL.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#11151d";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#4b5666";
      ctx.beginPath();
      ctx.moveTo(wTopL.x, wTopL.y);
      ctx.lineTo(wTopR.x, wTopR.y);
      ctx.lineTo(wBotR.x, wBotR.y);
      ctx.lineTo(wBotL.x, wBotL.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#6d7a8c";
      ctx.stroke();
      return;
    }

    // Village wrought-iron fence / gnarled gothic trees around perimeter
    var base = this.camera.project(wx, wy, 0);
    var sc = base.scale;
    if (m.kind === "village" && (ty === m.rows - 1 || ty === 8)) {
      // Wrought-iron gothic railing & stone post (inspired by image_2!)
      ctx.fillStyle = "#384252";
      ctx.fillRect(base.x - ts * 0.5 * sc, base.y - 7 * sc, ts * sc, 7 * sc);
      ctx.fillStyle = "#10141c";
      for (var sp = -14; sp <= 14; sp += 7) {
        ctx.fillRect(base.x + sp * sc, base.y - 20 * sc, 2 * sc, 15 * sc);
      }
      ctx.fillRect(base.x - ts * 0.5 * sc, base.y - 16 * sc, ts * sc, 2 * sc);
      ctx.fillRect(base.x - ts * 0.5 * sc, base.y - 8 * sc, ts * sc, 2 * sc);
    } else {
      // Tall gnarled gothic pine / dark oak border tree
      ctx.fillStyle = "rgba(6, 10, 10, 0.48)";
      ctx.beginPath();
      ctx.ellipse(base.x + 3 * sc, base.y + 2 * sc, 18 * sc, 7 * sc, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#2d221c";
      ctx.fillRect(base.x - 4 * sc, base.y - 18 * sc, 8 * sc, 19 * sc);

      var sway = Math.sin(this.time * 1.3 + tx + ty) * 1.4 * sc;
      ctx.fillStyle = "#13211a";
      ctx.beginPath();
      ctx.arc(base.x - 8 * sc + sway * 0.4, base.y - 20 * sc, 13 * sc, 0, Math.PI * 2);
      ctx.arc(base.x + 8 * sc + sway * 0.4, base.y - 19 * sc, 12 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1e3327";
      ctx.beginPath();
      ctx.arc(base.x + sway, base.y - 28 * sc, 14 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2c4637";
      ctx.beginPath();
      ctx.arc(base.x - 4 * sc + sway, base.y - 32 * sc, 8 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  TileWorldCanvasRenderer.prototype._drawDungeonPillarBrazier = function (ctx, wx, wy, ts) {
    var base = this.camera.project(wx, wy, 0);
    var top = this.camera.project(wx, wy, 36);
    var sc = base.scale;
    var flicker = 0.85 + Math.sin(this.time * 10 + wx) * 0.15;

    // Ground cast shadow
    ctx.fillStyle = "rgba(5, 7, 11, 0.56)";
    ctx.beginPath();
    ctx.ellipse(base.x + 6 * sc, base.y + 2 * sc, 17 * sc, 7 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fluted carved stone column
    var pw = 18 * sc;
    ctx.fillStyle = "#414b5a";
    ctx.fillRect(base.x - pw * 0.5, top.y, pw, base.y - top.y);
    ctx.fillStyle = "#272e3a";
    ctx.fillRect(base.x, top.y, pw * 0.5, base.y - top.y);
    ctx.strokeStyle = "#11151d";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(base.x - pw * 0.5, top.y, pw, base.y - top.y);

    // Carved capital & iron brazier bowl
    ctx.fillStyle = "#566376";
    ctx.fillRect(top.x - 12 * sc, top.y - 3 * sc, 24 * sc, 6 * sc);
    ctx.fillStyle = "#1b2029";
    ctx.fillRect(top.x - 8 * sc, top.y - 8 * sc, 16 * sc, 6 * sc);

    // Flickering gothic brazier flame
    ctx.fillStyle = "#ea580c";
    ctx.beginPath();
    ctx.moveTo(top.x - 6 * sc, top.y - 8 * sc);
    ctx.lineTo(top.x, top.y - (21 * flicker) * sc);
    ctx.lineTo(top.x + 6 * sc, top.y - 8 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(top.x - 3 * sc, top.y - 8 * sc);
    ctx.lineTo(top.x, top.y - (15 * flicker) * sc);
    ctx.lineTo(top.x + 3 * sc, top.y - 8 * sc);
    ctx.closePath();
    ctx.fill();
  };

  // E24 — objects layer props (D81/D83):
  //   chest — one small iron-banded chest in two states (closed lid / opened lid)
  //   trap  — a faint, half-hidden floor snare (the caller only feeds it when the leader is near)
  TileWorldCanvasRenderer.prototype._drawObjectProp = function (ctx, kind, wx, wy, ts, opts) {
    var base = this.camera.project(wx, wy, 0);
    var sc = base.scale;
    var opened = !!(opts && opts.opened);

    if (kind === "chest") {
      // E5 — Red / Blue chest tier ring: a pulsing floor halo under the chest (works with
      // both the PNG art and the vector fallback). Authored chests (no tier) draw none.
      var tier = (opts && opts.tier) || "";
      if (tier === "blue" || tier === "red") {
        var ring = tier === "blue" ? "56, 189, 248" : "239, 68, 68";
        var ringPulse = 0.42 + Math.sin(this.time * 2.6 + wx * 0.07) * 0.16;
        ctx.save();
        ctx.globalAlpha = ringPulse;
        ctx.strokeStyle = "rgb(" + ring + ")";
        ctx.lineWidth = Math.max(1, 1.6 * sc);
        ctx.beginPath();
        ctx.ellipse(base.x, base.y + 1.5 * sc, 13 * sc, 5.5 * sc, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // (asset pass 2 / §10) PNG-first: props/chest_closed.png / chest_open.png
      // (64x72, anchor art px (32, 58), baked shadow) — the vector chest below
      // stays as the fallback while the PNG is not loaded.
      var SA = RPG.Render.SpriteAssets;
      var chestArt = SA && SA.chestPropImage ? SA.chestPropImage(opened) : null;
      if (chestArt) {
        var ck = sc / (SA.PROP_K || 1.5);
        var ca = SA.PROP_ANCHOR || { x: 32, y: 58 };
        var cs = SA.PROP_SIZE || { w: 64, h: 72 };
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(chestArt, base.x - ca.x * ck, base.y - ca.y * ck, cs.w * ck, cs.h * ck);
        ctx.restore();
        return;
      }
      ctx.fillStyle = "rgba(6, 9, 13, 0.45)";
      ctx.beginPath();
      ctx.ellipse(base.x + 2 * sc, base.y + 2 * sc, 12 * sc, 4.5 * sc, 0, 0, Math.PI * 2);
      ctx.fill();

      // oak body + iron band
      ctx.fillStyle = "#5b3a1e";
      ctx.fillRect(base.x - 10 * sc, base.y - 10 * sc, 20 * sc, 12 * sc);
      ctx.strokeStyle = "#11151d";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(base.x - 10 * sc, base.y - 10 * sc, 20 * sc, 12 * sc);
      ctx.fillStyle = "#9ca3af";
      ctx.fillRect(base.x - 10 * sc, base.y - 4 * sc, 20 * sc, 2 * sc);

      if (!opened) {
        // closed lid: rounded cap + gold lock
        ctx.fillStyle = "#6b4423";
        ctx.beginPath();
        ctx.moveTo(base.x - 11 * sc, base.y - 10 * sc);
        ctx.quadraticCurveTo(base.x, base.y - 21 * sc, base.x + 11 * sc, base.y - 10 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#11151d";
        ctx.stroke();
        ctx.fillStyle = "#facc15";
        ctx.fillRect(base.x - 2 * sc, base.y - 9 * sc, 4 * sc, 4 * sc);
      } else {
        // opened lid: flipped up behind the body, dark empty interior
        ctx.fillStyle = "#3f2a14";
        ctx.beginPath();
        ctx.moveTo(base.x - 10 * sc, base.y - 10 * sc);
        ctx.lineTo(base.x - 8 * sc, base.y - 22 * sc);
        ctx.lineTo(base.x + 8 * sc, base.y - 22 * sc);
        ctx.lineTo(base.x + 10 * sc, base.y - 10 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#11151d";
        ctx.stroke();
        ctx.fillStyle = "#0b0d12";
        ctx.fillRect(base.x - 8 * sc, base.y - 10 * sc, 16 * sc, 4 * sc);
      }
      return;
    }

    if (kind === "trap") {
      // Faint iron jaw ring set into the floor, with a slow warning pulse (D83).
      var pulse = 0.55 + Math.sin(this.time * 3.1) * 0.14;
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.strokeStyle = "rgba(214, 168, 108, " + pulse.toFixed(3) + ")";
      ctx.lineWidth = Math.max(1, 1.4 * sc);
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, 10 * sc, 4.5 * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#374151";
      for (var i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(base.x + i * 5 * sc - 1.6 * sc, base.y + 1 * sc);
        ctx.lineTo(base.x + i * 5 * sc, base.y - 4 * sc);
        ctx.lineTo(base.x + i * 5 * sc + 1.6 * sc, base.y + 1 * sc);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  };

  // E8 — gathering node props (glyph <-> art contract, see RPG.Data.LIFE_SKILLS.NODES):
  //   O oak tree · C copper vein (old boulder) · X Sinistral crystal vein (old spire) · F fishing spot (ripple)
  TileWorldCanvasRenderer.prototype._drawResourceProp = function (ctx, kind, wx, wy, ts) {
    var base = this.camera.project(wx, wy, 0);
    var sc = base.scale;

    // (asset pass 2 / §10) PNG-first: props/node_*.png is 64x72 with the ground
    // anchor at art px (32, 58) and the round-4 density (D90): blit at sc / K,
    // nearest-neighbour. The shadow is baked into the PNG (node_fishing has none)
    // so the vector ellipse is skipped; the vector art below is the fallback
    // while the PNG is still loading. kind "F" keeps its live ripple + bob on top.
    var SA = RPG.Render.SpriteAssets;
    var prop = SA && SA.nodePropImage ? SA.nodePropImage(kind) : null;
    if (prop) {
      var pk = sc / (SA.PROP_K || 1.5);
      var pa = SA.PROP_ANCHOR || { x: 32, y: 58 };
      var ps = SA.PROP_SIZE || { w: 64, h: 72 };
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(prop, base.x - pa.x * pk, base.y - pa.y * pk, ps.w * pk, ps.h * pk);
      ctx.restore();
      if (kind !== "F") return;
    } else if (kind !== "F") {
      ctx.fillStyle = "rgba(6, 9, 13, 0.45)";
      ctx.beginPath();
      ctx.ellipse(base.x + 2 * sc, base.y + 2 * sc, 13 * sc, 5 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (kind === "O" && !prop) {
      // Oak tree: trunk + three-blob crown
      ctx.fillStyle = "#5b3a1e";
      ctx.fillRect(base.x - 3 * sc, base.y - 13 * sc, 6 * sc, 15 * sc);
      ctx.fillStyle = "#14532d";
      ctx.beginPath();
      ctx.arc(base.x - 9 * sc, base.y - 16 * sc, 9 * sc, 0, Math.PI * 2);
      ctx.arc(base.x + 9 * sc, base.y - 17 * sc, 9 * sc, 0, Math.PI * 2);
      ctx.arc(base.x, base.y - 26 * sc, 11 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#166534";
      ctx.beginPath();
      ctx.arc(base.x - 5 * sc, base.y - 27 * sc, 7 * sc, 0, Math.PI * 2);
      ctx.arc(base.x + 7 * sc, base.y - 20 * sc, 5 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(base.x - 6 * sc, base.y - 30 * sc, 3 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#7c4a22";
      ctx.fillRect(base.x - 7 * sc, base.y - 1 * sc, 14 * sc, 3 * sc);
    } else if (kind === "C") {
      // Copper vein: the old slate boulder, now flecked with copper
      ctx.fillStyle = "#48515f";
      ctx.beginPath();
      ctx.moveTo(base.x - 11 * sc, base.y + 2 * sc);
      ctx.lineTo(base.x - 8 * sc, base.y - 12 * sc);
      ctx.lineTo(base.x + 4 * sc, base.y - 14 * sc);
      ctx.lineTo(base.x + 12 * sc, base.y + 2 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#11161e";
      ctx.stroke();
      ctx.fillStyle = "#c98b44";
      ctx.fillRect(base.x - 4 * sc, base.y - 8 * sc, 4 * sc, 3 * sc);
      ctx.fillRect(base.x + 3 * sc, base.y - 5 * sc, 3 * sc, 3 * sc);
      ctx.fillStyle = "#f0b46a";
      ctx.fillRect(base.x - 7 * sc, base.y - 4 * sc, 2 * sc, 2 * sc);
    } else if (kind === "X") {
      // Sinistral crystal vein: the glowing pale-blue spire (blue light pushed by the caller)
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(base.x - 6 * sc, base.y + 2 * sc);
      ctx.lineTo(base.x - 2 * sc, base.y - 20 * sc);
      ctx.lineTo(base.x + 5 * sc, base.y + 2 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#bae6fd";
      ctx.beginPath();
      ctx.moveTo(base.x - 2 * sc, base.y - 20 * sc);
      ctx.lineTo(base.x + 1 * sc, base.y - 2 * sc);
      ctx.lineTo(base.x - 4 * sc, base.y - 2 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath();
      ctx.moveTo(base.x + 5 * sc, base.y + 2 * sc);
      ctx.lineTo(base.x + 8 * sc, base.y - 11 * sc);
      ctx.lineTo(base.x + 9 * sc, base.y + 2 * sc);
      ctx.closePath();
      ctx.fill();
    } else if (kind === "F") {
      // Fishing spot: ripples on the water + a bobbing float
      var bob = Math.sin(this.time * 2.4) * 1.5 * sc;
      ctx.lineWidth = Math.max(1, 1.3 * sc);
      ctx.strokeStyle = "rgba(186, 230, 253, 0.85)";
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + 1 * sc, 12 * sc, 4.5 * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + 1 * sc, 6 * sc, 2.2 * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#f87171";
      ctx.beginPath();
      ctx.arc(base.x, base.y - 4 * sc + bob, 2.2 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef2f2";
      ctx.beginPath();
      ctx.arc(base.x - 0.7 * sc, base.y - 4.8 * sc + bob, 0.8 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  TileWorldCanvasRenderer.prototype._drawGothicBuilding3D = function (ctx, bld, ts) {
    var x0 = bld.tx * ts;
    var x1 = (bld.tx + bld.w) * ts;
    var y0 = bld.ty * ts;
    var y1 = (bld.ty + bld.h) * ts;
    var wallH = 44;
    var roofH = 74;

    var gL = this.camera.project(x0, y1, 0);
    var gR = this.camera.project(x1, y1, 0);
    var eL = this.camera.project(x0, y1, wallH);
    var eR = this.camera.project(x1, y1, wallH);
    var rBL = this.camera.project(x0, y0, wallH);
    var rBR = this.camera.project(x1, y0, wallH);
    var ridgeL = this.camera.project(x0 + 10, (y0 + y1) * 0.5, roofH);
    var ridgeR = this.camera.project(x1 - 10, (y0 + y1) * 0.5, roofH);
    var sc = gL.scale;
    var flicker = 0.88 + Math.sin(this.time * 7.5) * 0.12;

    // Ground shadow cast beneath facade
    ctx.fillStyle = "rgba(6, 9, 14, 0.52)";
    ctx.fillRect(gL.x - 4 * sc, gL.y - 2 * sc, (gR.x - gL.x) + 12 * sc, 10 * sc);

    // Front vertical 3D facade: carved stone lower level + weathered timber-and-plaster upper story
    ctx.fillStyle = "#3c4554";
    ctx.beginPath();
    ctx.moveTo(eL.x, eL.y);
    ctx.lineTo(eR.x, eR.y);
    ctx.lineTo(gR.x, gR.y);
    ctx.lineTo(gL.x, gL.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#10141c";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Upper half-timbered gothic plaster band
    var midY = (eL.y + gL.y) * 0.52;
    ctx.fillStyle = "#5b6472";
    ctx.fillRect(eL.x + 2, eL.y + 2, eR.x - eL.x - 4, midY - eL.y);
    // Dark oak vertical timber beams
    ctx.fillStyle = "#261f1b";
    for (var tb = 0; tb <= 5; tb++) {
      var bx = eL.x + (eR.x - eL.x) * (tb / 5);
      ctx.fillRect(bx - 2 * sc, eL.y, 4 * sc, gL.y - eL.y);
    }
    ctx.fillRect(eL.x, midY - 2 * sc, eR.x - eL.x, 4 * sc);

    // Arched gothic Inn door (E81: a building with no doorTx centres its door)
    var doorTxAt = (typeof bld.doorTx === "number") ? bld.doorTx : ((bld.tx | 0) + Math.floor((bld.w || 1) / 2));
    var doorP = this.camera.project((doorTxAt + 0.5) * ts, y1, 0);
    ctx.fillStyle = "#2b1d16";
    ctx.beginPath();
    ctx.moveTo(doorP.x - 13 * sc, doorP.y);
    ctx.lineTo(doorP.x - 13 * sc, doorP.y - 22 * sc);
    ctx.quadraticCurveTo(doorP.x, doorP.y - 32 * sc, doorP.x + 13 * sc, doorP.y - 22 * sc);
    ctx.lineTo(doorP.x + 13 * sc, doorP.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#11151d";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glowing leaded-glass gothic windows + hanging brass lanterns
    var winXs = [0.16, 0.34, 0.66, 0.84];
    for (var wi = 0; wi < winXs.length; wi++) {
      var wx2 = eL.x + (eR.x - eL.x) * winXs[wi];
      var wy2 = eL.y + (midY - eL.y) * 0.28;
      ctx.fillStyle = "#12161e";
      ctx.fillRect(wx2 - 8 * sc, wy2 - 2 * sc, 16 * sc, 18 * sc);
      ctx.fillStyle = "rgba(248, 184, 72, " + flicker.toFixed(2) + ")";
      ctx.fillRect(wx2 - 6 * sc, wy2, 12 * sc, 14 * sc);
      ctx.fillStyle = "#261f1b";
      ctx.fillRect(wx2 - 1 * sc, wy2, 2 * sc, 14 * sc);
      ctx.fillRect(wx2 - 6 * sc, wy2 + 6 * sc, 12 * sc, 2 * sc);
    }

    // Steep pitched dark-slate shingle roof (true 3D extruded ridge!)
    ctx.fillStyle = "#1d2736";
    ctx.beginPath();
    ctx.moveTo(rBL.x - 5 * sc, rBL.y);
    ctx.lineTo(rBR.x + 5 * sc, rBR.y);
    ctx.lineTo(ridgeR.x, ridgeR.y);
    ctx.lineTo(ridgeL.x, ridgeL.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#283549";
    ctx.beginPath();
    ctx.moveTo(eL.x - 6 * sc, eL.y + 3 * sc);
    ctx.lineTo(eR.x + 6 * sc, eR.y + 3 * sc);
    ctx.lineTo(ridgeR.x, ridgeR.y);
    ctx.lineTo(ridgeL.x, ridgeL.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#0e131b";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Slate shingle rows
    ctx.strokeStyle = "rgba(12, 18, 28, 0.55)";
    ctx.lineWidth = 1;
    for (var sr = 1; sr <= 4; sr++) {
      var f = sr / 5;
      ctx.beginPath();
      ctx.moveTo(eL.x + (ridgeL.x - eL.x) * f, eL.y + (ridgeL.y - eL.y) * f);
      ctx.lineTo(eR.x + (ridgeR.x - eR.x) * f, eR.y + (ridgeR.y - eR.y) * f);
      ctx.stroke();
    }

    // Engraved gothic wooden Inn sign mounted high on the slate roof gable above Innkeeper.
    // E81 — the sign reads the building's own `sign` (capped at 22 characters).
    if (bld.sign) {
      var signText = String(bld.sign).toUpperCase().slice(0, 22);
      var signX = (eL.x + eR.x) * 0.5;
      var signY = (eL.y + ridgeL.y) * 0.5 - 4 * sc;
      var signW = Math.max(64, signText.length * 6.6 + 16);
      ctx.fillStyle = "#1a1715";
      ctx.fillRect(signX - signW * 0.5 * sc, signY - 8 * sc, signW * sc, 15 * sc);
      ctx.strokeStyle = "#a3834a";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(signX - signW * 0.5 * sc, signY - 8 * sc, signW * sc, 15 * sc);
      ctx.font = "700 " + Math.max(9, Math.round(10 * sc)) + "px Georgia, serif";
      ctx.fillStyle = "#e8dcc4";
      ctx.textAlign = "center";
      ctx.fillText(signText, signX, signY + 3 * sc);
    }
  };

  TileWorldCanvasRenderer.prototype._drawForegroundGothicArch = function (ctx, wx, wy, ts, isDungeon) {
    var leftB = this.camera.project(wx - ts * 1.15, wy, 0);
    var rightB = this.camera.project(wx + ts * 1.15, wy, 0);
    var leftT = this.camera.project(wx - ts * 1.15, wy, 48);
    var rightT = this.camera.project(wx + ts * 1.15, wy, 48);
    var sc = leftB.scale;
    var pillarW = 14 * sc;
    var flicker = 0.85 + Math.sin(this.time * 8.4) * 0.15;

    ctx.save();
    // Long directional shadow across the exit cobbles
    ctx.fillStyle = "rgba(6, 9, 14, 0.42)";
    ctx.fillRect(leftB.x - pillarW * 0.5, leftB.y - 4 * sc, (rightB.x - leftB.x) + pillarW, 9 * sc);

    // Stone arch pillars
    ctx.fillStyle = isDungeon ? "#333d4c" : "#444e5e";
    ctx.fillRect(leftB.x - pillarW * 0.5, leftT.y, pillarW, leftB.y - leftT.y);
    ctx.fillRect(rightB.x - pillarW * 0.5, rightT.y, pillarW, rightB.y - rightT.y);
    ctx.strokeStyle = "#10141c";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(leftB.x - pillarW * 0.5, leftT.y, pillarW, leftB.y - leftT.y);
    ctx.strokeRect(rightB.x - pillarW * 0.5, rightT.y, pillarW, rightB.y - rightT.y);

    // Pointed gothic stone arch span overhead
    var midX = (leftT.x + rightT.x) * 0.5;
    var archPeakY = leftT.y - 16 * sc;
    ctx.strokeStyle = isDungeon ? "#3f4a5c" : "#515e72";
    ctx.lineWidth = 9 * sc;
    ctx.beginPath();
    ctx.moveTo(leftT.x, leftT.y + 4 * sc);
    ctx.quadraticCurveTo(midX, archPeakY, rightT.x, rightT.y + 4 * sc);
    ctx.stroke();

    ctx.strokeStyle = "#0f131b";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hanging wrought-iron amber lanterns under arch
    var lPts = [leftT.x + 12 * sc, rightT.x - 12 * sc];
    for (var i = 0; i < lPts.length; i++) {
      ctx.fillStyle = "#11151d";
      ctx.fillRect(lPts[i] - 3 * sc, leftT.y + 4 * sc, 6 * sc, 9 * sc);
      ctx.fillStyle = "rgba(251, 191, 36, " + flicker.toFixed(2) + ")";
      ctx.fillRect(lPts[i] - 2 * sc, leftT.y + 6 * sc, 4 * sc, 5 * sc);
    }
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawMossyWell = function (ctx, wx, wy, ts) {
    var base = this.camera.project(wx, wy, 0);
    var sc = base.scale;
    ctx.fillStyle = "rgba(7, 10, 14, 0.48)";
    ctx.beginPath();
    ctx.ellipse(base.x + 3 * sc, base.y + 2 * sc, 15 * sc, 6 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone cylinder
    ctx.fillStyle = "#475569";
    ctx.fillRect(base.x - 11 * sc, base.y - 11 * sc, 22 * sc, 12 * sc);
    ctx.fillStyle = "#16293d";
    ctx.beginPath();
    ctx.ellipse(base.x, base.y - 11 * sc, 10 * sc, 4 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Small slate roof canopy
    ctx.fillStyle = "#3b2c23";
    ctx.fillRect(base.x - 10 * sc, base.y - 26 * sc, 2.5 * sc, 16 * sc);
    ctx.fillRect(base.x + 7.5 * sc, base.y - 26 * sc, 2.5 * sc, 16 * sc);
    ctx.fillStyle = "#263242";
    ctx.beginPath();
    ctx.moveTo(base.x - 15 * sc, base.y - 23 * sc);
    ctx.lineTo(base.x, base.y - 33 * sc);
    ctx.lineTo(base.x + 15 * sc, base.y - 23 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#0e131b";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  };

  // =========================================================================
  // UPRIGHT 2.5D BILLBOARD ACTORS (Heroes, NPCs, Scary Undead Monsters)
  // =========================================================================
  TileWorldCanvasRenderer.prototype._drawActorBillboard = function (ctx, spriteKey, dir, frame, palette, wx, wy, ts, nameTag, isLeader) {
    var base = this.camera.project(wx, wy, 0);
    var sc = base.scale;
    var sprite = RPG.Render.Sprites.getDirectionalSprite(spriteKey, dir, frame, palette);
    var drawW = (ts * 1.12) * sc;
    var drawH = drawW * (sprite ? sprite.height / sprite.width : 1.25);

    // Grounded directional shadow (Octopath / 2.5D style)
    ctx.fillStyle = "rgba(5, 8, 12, 0.56)";
    ctx.beginPath();
    ctx.ellipse(base.x + 2 * sc, base.y + 1 * sc, drawW * 0.34, drawW * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle warm iron-gold ring under the single lead hero on overworld for readability
    if (isLeader) {
      ctx.strokeStyle = "rgba(201, 162, 94, 0.35)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + 1 * sc, drawW * 0.4, drawW * 0.17, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, Math.round(base.x - drawW * 0.5), Math.round(base.y - drawH + 4 * sc), Math.round(drawW), Math.round(drawH));
      ctx.restore();
    }

    if (nameTag) {
      ctx.save();
      ctx.font = "600 " + Math.max(9, Math.round(10 * sc)) + "px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(14, 17, 24, 0.84)";
      var w2 = Math.ceil(ctx.measureText(nameTag).width) + 10;
      ctx.fillRect(base.x - w2 * 0.5, base.y - drawH - 13 * sc, w2, 14);
      ctx.strokeStyle = "rgba(163, 131, 74, 0.6)";
      ctx.lineWidth = 1;
      ctx.strokeRect(base.x - w2 * 0.5, base.y - drawH - 13 * sc, w2, 14);
      ctx.fillStyle = "#e8dcc4";
      ctx.fillText(nameTag, base.x, base.y - drawH - 3 * sc);
      ctx.restore();
    }
  };

  // Cosmetic companion follower: soft phantom glow, shrunken shadow and a gentle sine bob.
  TileWorldCanvasRenderer.prototype._drawCompanionFollower = function (ctx, spriteKey, dir, wx, wy, ts) {
    var bob = Math.sin(this.time * 3.4) * 3.2;
    var base = this.camera.project(wx, wy, 0);
    var sc = base.scale;
    var sprite = RPG.Render.Sprites.getDirectionalSprite(spriteKey, dir, 0);
    var drawW = (ts * 0.86) * sc;
    var drawH = drawW * (sprite ? sprite.height / sprite.width : 1.2);
    var centerY = base.y - drawH * 0.45 + bob * sc;

    // Shadow shrinks slightly while the companion rises.
    var shadowScale = bob > 0 ? 1 - Math.min(0.3, bob / 14) : 1;
    ctx.fillStyle = "rgba(5, 8, 12, 0.42)";
    ctx.beginPath();
    ctx.ellipse(base.x + 1 * sc, base.y + 1 * sc, drawW * 0.3 * shadowScale, drawW * 0.12 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Phantom halo
    var glow = ctx.createRadialGradient(base.x, centerY, 2, base.x, centerY, drawW * 0.8);
    glow.addColorStop(0, "rgba(167, 139, 250, 0.26)");
    glow.addColorStop(1, "rgba(167, 139, 250, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(base.x, centerY, drawW * 0.8, 0, Math.PI * 2);
    ctx.fill();

    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        sprite,
        Math.round(base.x - drawW * 0.5),
        Math.round(base.y - drawH + 2 * sc + bob * sc),
        Math.round(drawW),
        Math.round(drawH)
      );
      ctx.restore();
    }
  };

  TileWorldCanvasRenderer.prototype._drawMonsterBillboard = function (ctx, mon, wx, wy, ts, frame, isBoss) {
    var base = this.camera.project(wx, wy, 0);
    var sc = base.scale;
    var sprite = RPG.Render.Sprites.getDirectionalSprite(mon.spriteKey, mon.facing, frame);
    var sizeMul = isBoss ? 1.55 : 1.15;
    var drawW = (ts * sizeMul) * sc;
    var drawH = drawW * (sprite ? sprite.height / sprite.width : 1.06);

    // Eerie crimson shadow ring for menacing undead monsters
    ctx.fillStyle = isBoss ? "rgba(127, 29, 29, 0.55)" : "rgba(5, 8, 12, 0.58)";
    ctx.beginPath();
    ctx.ellipse(base.x + 2 * sc, base.y + 1 * sc, drawW * 0.36, drawW * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    if (sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, Math.round(base.x - drawW * 0.5), Math.round(base.y - drawH + 5 * sc), Math.round(drawW), Math.round(drawH));
      ctx.restore();
    }

    if (isBoss) {
      ctx.save();
      ctx.font = "700 10px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(42, 10, 16, 0.9)";
      var bw = Math.ceil(ctx.measureText(mon.label).width) + 12;
      ctx.fillRect(base.x - bw * 0.5, base.y - drawH - 13 * sc, bw, 15);
      ctx.strokeStyle = "#b91c1c";
      ctx.lineWidth = 1;
      ctx.strokeRect(base.x - bw * 0.5, base.y - drawH - 13 * sc, bw, 15);
      ctx.fillStyle = "#fecaca";
      ctx.fillText(mon.label, base.x, base.y - drawH - 2 * sc);
      ctx.restore();
    }
  };

  // =========================================================================
  // LIGHTING, WEATHER, TAP OVERLAYS & DIALOGUE
  // =========================================================================
  TileWorldCanvasRenderer.prototype._drawPointLights = function (ctx, lights) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < lights.length; i++) {
      var L = lights[i];
      var p = this.camera.project(L.wx, L.wy, L.wz || 0);
      var flick = 0.92 + Math.sin(this.time * 7.5 + i * 2.1) * 0.08;
      var r = L.radius * p.scale * flick;
      var grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r);
      grad.addColorStop(0, "rgba(" + L.color + ", " + (L.intensity * flick).toFixed(3) + ")");
      grad.addColorStop(0.45, "rgba(" + L.color + ", " + (L.intensity * 0.35 * flick).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(" + L.color + ", 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawWeatherAndAtmosphere = function (ctx, world) {
    var isDungeon = world.currentMap && world.currentMap.theme === "dungeon";
    ctx.save();

    // 1. Subtle drifting gothic mist bands
    for (var m = 0; m < this._mistBands.length; m++) {
      var b = this._mistBands[m];
      var mg = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.w * 0.55);
      var mistColor = isDungeon ? "115, 135, 165" : "150, 178, 198";
      mg.addColorStop(0, "rgba(" + mistColor + ", " + b.alpha.toFixed(3) + ")");
      mg.addColorStop(1, "rgba(" + mistColor + ", 0)");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, b.w * 0.55, b.h * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Gentle diagonal drizzle outdoors; glowing ash/embers inside Sinistral Peak dungeon
    if (!isDungeon) {
      ctx.lineWidth = 1;
      for (var i = 0; i < this._rainDrops.length; i++) {
        var r = this._rainDrops[i];
        ctx.strokeStyle = "rgba(186, 212, 232, " + r.alpha.toFixed(2) + ")";
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - r.len * 0.22, r.y + r.len);
        ctx.stroke();
      }
    } else {
      for (var e = 0; e < this._embers.length; e++) {
        var em = this._embers[e];
        ctx.fillStyle = "rgba(251, 146, 60, 0.34)";
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Subtle HD-2D moonlit edge vignette + soft top horizon mist
    var topFade = ctx.createLinearGradient(0, 0, 0, 44);
    topFade.addColorStop(0, "rgba(7, 11, 18, 0.45)");
    topFade.addColorStop(1, "rgba(7, 11, 18, 0)");
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, this.width, 44);

    var vig = ctx.createRadialGradient(
      this.width * 0.5, this.height * 0.5, this.height * 0.42,
      this.width * 0.5, this.height * 0.5, this.width * 0.66
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(5, 7, 12, 0.48)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawTapPathOverlay = function (ctx, world, ts) {
    var pathTiles = world.autoPathTiles || [];
    ctx.save();
    for (var i = 0; i < pathTiles.length; i++) {
      var pt = pathTiles[i];
      var p = this.camera.project((pt.tx + 0.5) * ts, (pt.ty + 0.5) * ts, 1);
      var isLast = i === pathTiles.length - 1;
      if (isLast) {
        ctx.strokeStyle = "rgba(201, 162, 94, 0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 10 * p.scale, 6 * p.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(201, 162, 94, 0.52)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5 * p.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (world.tapIndicator && world.tapIndicator.timer > 0) {
      var ind = world.tapIndicator;
      var ip = this.camera.project((ind.tx + 0.5) * ts, (ind.ty + 0.5) * ts, 1);
      var alpha = Math.min(1, ind.timer * 2.4);
      ctx.strokeStyle = ind.kind === "blocked"
        ? "rgba(239, 68, 68, " + alpha.toFixed(2) + ")"
        : "rgba(201, 162, 94, " + alpha.toFixed(2) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ip.x, ip.y, 12 * ip.scale, 7 * ip.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawToasts = function (ctx, world, ts) {
    var list = world.toasts || [];
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "700 13px Georgia, serif";
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      var p = this.camera.project((t.tx + 0.5) * ts, (t.ty + 0.2) * ts, 30 + t.age * 24);
      var alpha = Math.max(0, 1 - t.age / t.duration);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "rgba(7, 9, 13, 0.9)";
      ctx.lineWidth = 3;
      ctx.strokeText(t.text, p.x, p.y);
      ctx.fillStyle = t.color || "#e8dcc4";
      ctx.fillText(t.text, p.x, p.y);
    }
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawDialogBox = function (ctx, dialog) {
    var w = this.width - 80;
    var h = 88;
    var x = 40;
    var y = this.height - h - 18;
    ctx.save();
    ctx.fillStyle = "rgba(14, 17, 23, 0.95)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#8a6d3b";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = "rgba(201, 162, 94, 0.28)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);

    ctx.font = "700 14px Georgia, serif";
    ctx.fillStyle = "#d9b46c";
    ctx.textAlign = "left";
    ctx.fillText(dialog.speaker, x + 18, y + 26);

    ctx.font = "400 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#e2ddd3";
    ctx.fillText(dialog.text, x + 18, y + 50, w - 36);

    ctx.font = "600 11px Georgia, serif";
    ctx.fillStyle = "#94a3b8";
    ctx.textAlign = "right";
    ctx.fillText("Click or press E / Space to continue", x + w - 16, y + h - 12);
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawDebugTileOverlay = function (ctx, world, m, ts) {
    ctx.save();
    for (var ty = 0; ty < m.rows; ty++) {
      for (var tx = 0; tx < m.cols; tx++) {
        var ch = m.grid[ty][tx];
        var p0 = this.camera.project(tx * ts, ty * ts, 0);
        var p1 = this.camera.project((tx + 1) * ts, (ty + 1) * ts, 0);
        var w = p1.x - p0.x;
        var h = p1.y - p0.y;
        ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
        ctx.lineWidth = 1;
        ctx.strokeRect(p0.x, p0.y, w, h);

        if (!world.isTileWalkable(tx, ty)) {
          ctx.fillStyle = "rgba(239, 68, 68, 0.2)";
          ctx.fillRect(p0.x, p0.y, w, h);
        } else if (world.areaType === "overworld" && m.wildTiles && m.wildTiles[ch]) {
          ctx.fillStyle = "rgba(250, 204, 21, 0.18)";
          ctx.fillRect(p0.x, p0.y, w, h);
        }
      }
    }
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawDebugHud = function (ctx, world) {
    var l = world.getLeader();
    var pitch = this.getEffectivePitch(world);
    var text =
      "DEBUG FLAT | AREA: " + world.currentMap.name.toUpperCase() +
      " | TILE: (" + l.tx + "," + l.ty + ")" +
      " | PITCH: " + Math.round(pitch) + "°" +
      " | FOLLOWERS: " + (world.shouldRenderPartyFollowers() ? "ON (Village)" : "OFF (Single Hero)") +
      " | FPS: " + this.fps;
    ctx.save();
    ctx.font = "600 11px monospace";
    var bw = Math.ceil(ctx.measureText(text).width) + 18;
    ctx.fillStyle = "rgba(9, 13, 22, 0.86)";
    ctx.fillRect(8, 8, bw, 22);
    ctx.strokeStyle = "rgba(201, 162, 94, 0.6)";
    ctx.strokeRect(8, 8, bw, 22);
    ctx.fillStyle = "#e8dcc4";
    ctx.textAlign = "left";
    ctx.fillText(text, 16, 23);
    ctx.restore();
  };

  TileWorldCanvasRenderer.prototype._drawBattleTransition = function (ctx, progress) {
    ctx.save();
    var alpha = Math.min(1, progress * 1.45);
    ctx.fillStyle = "rgba(8, 6, 10, " + alpha.toFixed(2) + ")";
    ctx.fillRect(0, 0, this.width, this.height);
    if (progress < 0.35) {
      var flash = (0.35 - progress) / 0.35;
      ctx.fillStyle = "rgba(220, 38, 38, " + (flash * 0.35).toFixed(2) + ")";
      ctx.fillRect(0, 0, this.width, this.height);
    }
    ctx.restore();
  };

  RPG.Render.TileWorldCanvasRenderer = TileWorldCanvasRenderer;
})((window.RPG = window.RPG || {}));
