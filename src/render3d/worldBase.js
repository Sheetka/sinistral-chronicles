(function (RPG) {
  RPG.Render = RPG.Render || {};

  // ============================================================================
  // T0129 — LIGHTWEIGHT WORLD BASE RENDERER (extracted from worldCanvas.js)
  // world3dRenderer.js extends this instead of the 2D TileWorldCanvasRenderer. It
  // carries the shared camera / bounds state (Camera25D, the 2.5D projection the 3D
  // pass patches, tile hit-testing, the rain/mist/ember state) plus the 2D overlays
  // the 3D world screen still paints over its blit: name plates, tap path, toasts,
  // weather + vignette, dialogue box, debug tile overlay, debug HUD, battle
  // transition. The 2D tile / atlas / landmark / building painting stays archived in
  // src/render/worldCanvas.js (no longer booted by index.html).
  // ============================================================================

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
  function TileWorldBaseRenderer(canvas) {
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
    this._snowFlakes = this._initSnow(24);
  }
  TileWorldBaseRenderer.prototype._initRain = function (count) {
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

  // T0224 — enhanced rainy weather & storm atmosphere pass
  // Increases rain density, sharpens lightning, dims ambient light during rain
  TileWorldBaseRenderer.prototype._updateRain = function (dt) {
    var world = this.world;
    var isDungeon = world && world.currentMap && world.currentMap.theme === "dungeon";

    if (!isDungeon) {
      // Increase rain drop count for denser rainfall (T0224)
      if (this._rainDrops.length < 80) {
        // Add a few more rain drops for denser rain
        var newCount = Math.min(80, this._rainDrops.length + 4);
        for (var i = this._rainDrops.length; i < newCount; i++) {
          this._rainDrops.push({
            x: hash2(i, 1, 11) * this.width,
            y: hash2(i, 2, 19) * this.height,
            len: 9 + hash2(i, 3, 23) * 11,
            speed: 230 + hash2(i, 4, 29) * 120,
            alpha: 0.08 + hash2(i, 5, 31) * 0.14
          });
        }
        this._rainDrops.length = newCount;
      }

      // Faster rain fall speed for storm feel
      for (var i = 0; i < this._rainDrops.length; i++) {
        var r = this._rainDrops[i];
        // Slightly increased speed for storm atmosphere
        r.y += r.speed * dt * 1.3;
        r.x -= r.speed * 0.22 * dt * 1.1;

        // Reset rain drops when they go off-screen
        if (r.y > this.height + 50 || r.x < -50) {
          r.x = hash2(r.x, 0, 7) * this.width;
          r.y = -hash2(r.y, 0, 7) * 20;
        }
      }

      // Storm: more frequent lightning (every 4-7 seconds instead of 8-11)
      var lt = this.time || 0;
      var period = 5 + hash2(Math.floor(lt / 6), 41, 19) * 3; // 5-8 s cycle
      var cycle = Math.floor(lt / period);
      var phase = lt - cycle * period;
      var roll = hash2(cycle * 13.7, 5.2);

      if (roll < 0.70 && cycle % 3 === 0 && typeof ctx !== "undefined") {
        // More frequent ambient flash + sky/fog pulse
        var start = 2 + hash2(cycle * 7.3, 3.1) * (period - 2);
        var age = phase - start;
        if (age >= 0 && age < 0.5) {
          var a = age < 0.15 ? (0.15 - age) / 0.15 : 0.12 * Math.max(0, 1 - (age - 0.15) / 0.35);
          // Darker ambient flash for storm feel
          ctx.fillStyle = "rgba(200, 220, 240, " + (a * 0.08).toFixed(3) + ")";
          ctx.fillRect(0, 0, this.width, this.height);
          // Brighter, more jagged bolt
          var bx = hash2(cycle * 5.9, 8.4) * this.width * 0.5 + this.width * 0.25;
          var by = 0;
          var dir = hash2(cycle * 3.4, 6.2) > 0.5 ? 1 : -1;
          ctx.save();
          ctx.globalAlpha = a * 0.8;
          ctx.strokeStyle = "#e0f0ff";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          for (var j = 1; j < 7; j++) {
            bx += dir * (8 + hash2(cycle * 9 + j, 11 + j) * 10);
            by += (this.height / 6) * 0.5;
            ctx.lineTo(bx, by);
          }
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  };

  TileWorldBaseRenderer.prototype._initMist = function (count) {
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

  TileWorldBaseRenderer.prototype._initEmbers = function (count) {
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

  // F0012 — drifting snow flakes for Sinistral Peak / highland snow states
  TileWorldBaseRenderer.prototype._initSnow = function (count) {
    var list = [];
    for (var i = 0; i < count; i++) {
      list.push({
        x: hash2(i, 19, 101) * this.width,
        y: hash2(i, 20, 103) * this.height,
        size: 1.0 + hash2(i, 21, 107) * 1.4,
        speedY: 14 + hash2(i, 22, 109) * 26,
        drift: hash2(i, 23, 113) * Math.PI * 2,
        phase: hash2(i, 24, 127) * Math.PI * 2,
        sway: 0.8 + hash2(i, 25, 131) * 1.6
      });
    }
    return list;
  };

  TileWorldBaseRenderer.prototype.setRenderMode = function (mode) {
    this.renderMode = mode === "debug" ? "debug" : "diorama";
  };

  TileWorldBaseRenderer.prototype.setCameraPitchOverride = function (pitchDeg) {
    if (pitchDeg === null || pitchDeg === undefined || isNaN(pitchDeg)) {
      this.cameraPitchOverride = null;
    } else {
      this.cameraPitchOverride = Math.max(46, Math.min(89, Number(pitchDeg)));
    }
  };

  TileWorldBaseRenderer.prototype.getEffectivePitch = function (world) {
    if (this.renderMode === "debug") return 89.5;
    if (this.cameraPitchOverride !== null) return this.cameraPitchOverride;
    return world && world.areaType === "overworld" ? 78 : 73;
  };

  TileWorldBaseRenderer.prototype.update = function (dt) {
    this.time += dt;
    if (dt > 0) {
      this.fps = Math.round(this.fps * 0.9 + (1 / dt) * 0.1);
    }

    // T0224 — enhanced rainy weather & storm atmosphere pass
    this._updateRain(dt);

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

  TileWorldBaseRenderer.prototype._syncCameraForWorld = function (world) {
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

  TileWorldBaseRenderer.prototype.getTileAtPoint = function (canvasX, canvasY, world) {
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
  TileWorldBaseRenderer.prototype._collectWorldLabels = function (m, ts) {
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
        // F0002: the portal block rect, for the near/hover reveal tests.
        tx: prt.tx, ty: prt.ty, w: prt.w || 1, h: prt.h || 1,
        // Same anchor the landmark art projects from (world px).
        wx: (prt.tx + (prt.w || 1) * 0.5) * ts,
        wy: (prt.ty + (prt.h || 1) * 0.65) * ts,
        topSc: topSc
      });
    }
    return out;
  };

  // Paints every registered banner, above its landmark art.
  TileWorldBaseRenderer.prototype._drawNamePlate = function (ctx, labels) {
    if (!labels || labels.length === 0) return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    for (var i = 0; i < labels.length; i++) {
      var l = labels[i];
      var base = this.camera.project(l.wx, l.wy, 0);
      var sc = base.scale;
      ctx.font = "700 " + Math.max(10, Math.round(11 * sc)) + "px Georgia, 'Times New Roman', serif";
      var bh = WORLD_LABEL_BH;
      // Anchored ABOVE the art: art top is topSc above the anchor, then the gap, then the banner.
      var by = base.y - (l.topSc + WORLD_LABEL_GAP) * sc - bh;
      // F0002: the carved plaque (shared _drawPlaque) replaces the flat rect.
      this._drawPlaque(ctx, base.x, by, l.label, { scale: sc, tier: 'instance', alpha: this._labelFadeAlpha(l.label, true) });
    }
    ctx.restore();
    this._pruneLabelFade();
  };

  // D54 constants exposed for the smoke test.
  TileWorldBaseRenderer.LABEL_TOPS = WORLD_LABEL_TOPS;
  TileWorldBaseRenderer.LABEL_GAP = WORLD_LABEL_GAP;
  TileWorldBaseRenderer.LABEL_HEIGHT = WORLD_LABEL_BH;

// --- F0002: shared carved-plaque helper (inherited by World3DRenderer) ---
  // T0196 — gentle fade for the floating labels (subtle hover/proximity fade-in).
  var LABEL_FADE_MS = 180;
  TileWorldBaseRenderer.prototype._labelFadeAlpha = function (key, show) {
    var now = (typeof this.time === "number") ? this.time : 0;
    if (!this._labelFade) this._labelFade = {};
    var st = this._labelFade[key];
    if (!st) st = this._labelFade[key] = { a: 0, t: now, seen: now };
    var dt = now - st.t;
    st.t = now;
    st.seen = now;
    var step = (dt > 0) ? (dt * 1000 / LABEL_FADE_MS) : 0;
    if (step > 1) step = 1;
    var target = show ? 1 : 0;
    if (target > st.a) {
      st.a = Math.min(1, st.a + step);
    } else if (target < st.a) {
      st.a = Math.max(0, st.a - step);
    }
    return st.a;
  };
  TileWorldBaseRenderer.prototype._pruneLabelFade = function () {
    if (!this._labelFade) return;
    var now = (typeof this.time === "number") ? this.time : 0;
    var keys = Object.keys(this._labelFade);
    if (keys.length > 64) {
      for (var i = 0; i < keys.length; i++) {
        if (now - this._labelFade[keys[i]].seen > 5000) delete this._labelFade[keys[i]];
      }
    }
  };

TileWorldBaseRenderer.prototype._drawPlaque = function (ctx, cx, topSc, text, opts) {
  // T0196: the carved plaque is replaced by one subtle floating label —
  // no box, no border, no brass caps. Texturina stack with serif fallback.
  var sc = (opts && opts.scale) || 1;
  var tier = (opts && opts.tier) || 'instance';
  var alpha = (opts && typeof opts.alpha === "number") ? opts.alpha : 1;
  var isNpc = (tier === 'npc');
  var textSize = isNpc ? 10 : 11; // fixed screen-pixel size (no zoom scaling)
  var fontWeight = isNpc ? 600 : 500;
  var font = fontWeight + " " + Math.max(9, Math.round(textSize)) + "px 'Texturina', 'Palatino Linotype', 'Book Antiqua', Georgia, serif";
  var fillColor = "#f1ece1";
  var letterSpacing = isNpc ? "0.07em" : "0.08em";
  var band = isNpc ? 14 : 16;
  var baseY = topSc + band * 0.6;
  ctx.save();
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.globalAlpha = alpha;
  // soft translucent ink halo behind the text (never a box)
  ctx.lineWidth = Math.max(1.5, 2 * sc);
  ctx.strokeStyle = "rgba(8, 10, 14, 0.55)";
  ctx.lineJoin = "round";
  ctx.strokeText(text, cx, baseY);
  // soft dark drop shadow behind the glyph
  ctx.shadowColor = "rgba(4, 6, 9, 0.85)";
  ctx.shadowOffsetY = 1.2 * sc;
  ctx.shadowBlur = 5 * sc;
  ctx.fillStyle = isNpc ? "rgba(232, 220, 192, 0.68)" : fillColor;
  if (typeof ctx.letterSpacing === "string") {
    ctx.letterSpacing = letterSpacing;
    ctx.fillText(text, cx, baseY);
  } else {
    // per-glyph fallback: spread the characters by letterSpacing * size
    var track = Math.max(1, Math.round(textSize * 0.07));
    var total = 0, i;
    for (i = 0; i < text.length; i++) total += ctx.measureText(text.charAt(i)).width;
    var gx = cx - (total + track * (text.length - 1)) * 0.5;
    for (i = 0; i < text.length; i++) {
      var chw = ctx.measureText(text.charAt(i)).width;
      ctx.fillText(text.charAt(i), gx + chw * 0.5, baseY);
      gx += chw + track;
    }
  }
  ctx.shadowColor = "transparent";
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = 0;
  ctx.restore();
};
  TileWorldBaseRenderer.prototype._drawWeatherAndAtmosphere = function (ctx, world) {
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

    // F0012 — sunshine god-rays: soft additive angled light-shaft planes drifting over clear/sunny overworld
    if (world.areaType === "overworld" && !isDungeon) {
      ctx.save();
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = "rgba(255, 244, 212, 0.07)";
      var gx = this.time * 6; // shafts drift slowly rightward
      for (var g = 0; g < 3; g++) {
        var gq = gx + g * 260;
        var gg = -this.height * 0.35 + (g * 90);
        ctx.beginPath();
        ctx.moveTo(-this.width * 0.45, gg);
        ctx.lineTo(-this.width * 0.45 + gq, -this.height * 0.35);
        ctx.lineTo(this.width * 1.45, gg + this.height * 1.1 + gq * 0.16);
        ctx.lineTo(this.width * 1.45 + gq * 0.16, gg + this.height * 1.1);
        ctx.fill();
      }
      ctx.restore();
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

      // F0012 — lightning: occasional brief ambient flash + sky/fog pulse + jagged bolt during rain/storm
      // (seeded 4-11 s schedule via hash2, so flashes are deterministic and never jarring)
      var lt = this.time || 0;
      var period = 8 + hash2(Math.floor(lt / 9), 41, 19) * 3; // 8-11 s cycle
      var cycle = Math.floor(lt / period);
      var phase = lt - cycle * period;
      var roll = hash2(cycle * 13.7, 5.2);
      if (roll < 0.55) {
        var start = 2 + hash2(cycle * 7.3, 3.1) * (period - 4);
        var age = phase - start;
        if (age >= 0 && age < 0.5) {
          var a = age < 0.15 ? (0.15 - age) / 0.15 : 0.08 * Math.max(0, 1 - (age - 0.15) / 0.35);
          // ambient flash + sky/fog pulse
          ctx.fillStyle = "rgba(234, 246, 254, " + (a * 0.12).toFixed(3) + ")";
          ctx.fillRect(0, 0, this.width, this.height);
          // jagged bolt from the top edge down into the field
          var bx = hash2(cycle * 5.9, 8.4) * this.width * 0.5 + this.width * 0.25;
          var by = 0;
          var dir = hash2(cycle * 3.4, 6.2) > 0.5 ? 1 : -1;
          ctx.save();
          ctx.globalAlpha = a * 0.9;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          for (var j = 1; j < 5; j++) {
            bx += dir * (12 + hash2(cycle * 9 + j, 11 + j) * 14);
            by += (this.height / 5) * 0.6;
            ctx.lineTo(bx, by);
          }
          ctx.stroke();
          ctx.restore();
        }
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

    // F0012 — drifting snow particles around Sinistral Peak / highland dungeons with soft wind sway
    if (isDungeon) {
      var sw = Math.sin(this.time * 0.45) * 0.9; // gentle wind sway
      ctx.fillStyle = "rgba(240, 246, 252, 0.9)";
      for (var s = 0; s < this._snowFlakes.length; s++) {
        var f = this._snowFlakes[s];
        var sx = f.x + Math.sin((this.time + f.phase) * 0.02 + f.drift) * f.sway * sw;
        ctx.beginPath();
        ctx.arc(sx, f.y % this.height, f.size, 0, Math.PI * 2);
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
    /* T0034: vignette alpha pinned to the locked pick, a ~ 0.22 */
    vig.addColorStop(1, "rgba(5, 7, 12, 0.22)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.restore();
  };
  TileWorldBaseRenderer.prototype._drawTapPathOverlay = function (ctx, world, ts) {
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

  TileWorldBaseRenderer.prototype._drawToasts = function (ctx, world, ts) {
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
  TileWorldBaseRenderer.prototype._drawDialogBox = function (ctx, dialog) {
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

  TileWorldBaseRenderer.prototype._drawDebugTileOverlay = function (ctx, world, m, ts) {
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

  TileWorldBaseRenderer.prototype._drawDebugHud = function (ctx, world) {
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

  TileWorldBaseRenderer.prototype._drawBattleTransition = function (ctx, progress) {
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

  // --- T0129: the 2D tile frame is retired -------------------------------------
  // world3dRenderer.js paints the 3D frame and calls the overlays above; the old 2D
  // world pass no longer exists. Without WebGL / THREE the stage shows one quiet
  // notice instead (no console errors, no blank frame).
  // B0028: when the 3D renderer stored a failure (`this._notice`), the notice now
  // says WHY - a plain reason line plus the raw JS message underneath.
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
  TileWorldBaseRenderer.notice3DLines = notice3DLines;

  TileWorldBaseRenderer.prototype.render = function (world, transitionProgress) {
    var ctx = this.ctx;
    if (!ctx) return;
    if (RPG.Render.CanvasScale && RPG.Render.CanvasScale.applyTransform) RPG.Render.CanvasScale.applyTransform(ctx);
    var w = this.width || 960, h = this.height || 460;
    ctx.save();
    ctx.fillStyle = "#0b0f17";
    ctx.fillRect(0, 0, w, h);
    if (typeof ctx.fillText === "function") {
      ctx.fillStyle = "#e8dcc4";
      ctx.font = "600 14px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("3D world view unavailable", w / 2, h / 2);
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

  RPG.Render.TileWorldBaseRenderer = TileWorldBaseRenderer;
})((window.RPG = window.RPG || {}));
