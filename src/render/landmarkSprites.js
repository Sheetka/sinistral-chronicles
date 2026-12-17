(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // LANDMARK SPRITES (E29-L1 / D90) — the three overworld gates + the three
  // instance exit tiles, as cached pixel-art sprites.
  //
  // Convention (D90): sprite px = old art "sc units" x 1.5, so the world
  // renderer blits at `sc / 1.5` and the footprint on screen stays exactly
  // today's — only the pixel density goes up. `ax / ay` is the anchor inside
  // the sprite (the pixel the portal's projected anchor is pinned to).
  //
  // Live overlays are NOT baked (D90): window flicker frame, chimney smoke,
  // brazier flame, forest wisps stay in worldCanvas.js — EMITTERS gives their
  // anchors in sprite px.
  // =========================================================================
  function kit() { return RPG.Render.PixelKit || null; }

  var SIZES = {
    V: { w: 100, h: 96, ax: 50, ay: 68 },  // Elcid Village hamlet
    G: { w: 104, h: 88, ax: 52, ay: 62 },  // Whispering Woods arch
    D: { w: 104, h: 80, ax: 52, ay: 56 }   // Sinistral Peak crypt fortress
  };

  // Rows (from the sprite top) where the art starts — the label pass uses this.
  var ART_TOP = { V: 4, G: 4, D: 5 };

  // Same unit as the old WORLD_LABEL_TOPS (sc units) -> labels do not move.
  var LABEL_TOPS = {
    V: Math.round(((SIZES.V.ay - ART_TOP.V) / 1.5) * 10) / 10,
    G: Math.round(((SIZES.G.ay - ART_TOP.G) / 1.5) * 10) / 10,
    D: Math.round(((SIZES.D.ay - ART_TOP.D) / 1.5) * 10) / 10
  };

  // Live overlay anchors, in sprite px (worldCanvas keeps drawing the motion).
  var EMITTERS = {
    V: [{ k: "smoke", x: 57, y: 10 }],
    G: [{ k: "wisp", x: 28, y: 53 }, { k: "wisp", x: 75, y: 48 }],
    D: [{ k: "flame", x: 24, y: 50 }, { k: "flame", x: 80, y: 50 }]
  };

  // Instance exit tile: a 40-unit tile at the 1.5x atlas scale -> 60 px.
  var EXIT = 60;

  var cache = {};

  // --- shared gothic cottage (V gate) --------------------------------------
  function house(ctx, cx, baseY, hw, hh, roofH, frame) {
    var K = kit();
    var px = K.px;
    var left = Math.round(cx - hw / 2);
    var top = baseY - hh;
    var apex = top - roofH;

    // Steep slate roof: stepped gable, shingle rows every 3rd row.
    for (var i = 0; i < roofH; i++) {
      var half = Math.round((hw * 0.62) * (i + 1) / roofH);
      px(ctx, cx - half, apex + i, half * 2, 1, i % 3 === 0 ? "#2f3e54" : "#232e40");
      px(ctx, cx + 1, apex + i, half, 1, "rgba(8, 11, 16, 0.30)");
    }
    // eave shadow under the roof
    px(ctx, left, top, hw, 2, "#1b222d");

    // Weathered timber-and-stone wall, lit from the left
    px(ctx, left, top + 2, hw, hh - 2, "#4d5561");
    px(ctx, left + Math.round(hw * 0.62), top + 2, Math.ceil(hw * 0.38), hh - 2, "#363d47");
    px(ctx, left + 1, top + 2, 2, hh - 4, "#5b6470");
    // oak beams: edges + centre post + the top plate
    px(ctx, left, top + 4, 2, hh - 4, "#2a211c");
    px(ctx, left + hw - 2, top + 4, 2, hh - 4, "#221b17");
    px(ctx, cx - 1, top + 6, 2, hh - 6, "#2a211c");
    px(ctx, left + 2, top + 6, hw - 4, 2, "#2a211c");
    // stone plinth
    px(ctx, left, baseY - 3, hw, 3, "#2c333e");
    px(ctx, left + 2, baseY - 3, Math.round(hw * 0.3), 2, "#3b4450");

    // Warm leaded windows (frame 1 = the brighter flicker frame)
    var ww = Math.max(4, Math.round(hw * 0.2));
    var wh = Math.max(5, Math.round(hh * 0.32));
    var wy = top + Math.round(hh * 0.26);
    var xs = [cx - Math.round(hw * 0.34), cx + Math.round(hw * 0.1)];
    for (var w = 0; w < 2; w++) {
      px(ctx, xs[w] - 1, wy - 1, ww + 2, wh + 2, "#1a1f28");
      px(ctx, xs[w], wy, ww, wh, frame ? "#fcd34d" : "#fbbf24");
      px(ctx, xs[w], wy, Math.max(1, ww - 2), 2, frame ? "#fef3c7" : "#fde68a");
      px(ctx, xs[w] + Math.floor(ww / 2), wy, 1, wh, "#3a2b12");
    }
  }

  // --- V: ELCID VILLAGE — steep-roofed hamlet behind a crenellated wall ----
  function drawV(frame) {
    var K = kit();
    var px = K.px, ell = K.ell, speckle = K.speckle, rgba = K.rgba;
    var s = SIZES.V, ax = s.ax, ay = s.ay;
    var art = K.makeCanvas(s.w, s.h);
    var ctx = art.ctx;

    // Three gothic cottages: tall spired house at the back, two in front
    house(ctx, ax, ay - 18, 34, 24, 22, frame);
    house(ctx, ax - 27, ay - 6, 26, 19, 16, frame);
    house(ctx, ax + 26, ay - 5, 26, 19, 16, frame);

    // Chimney on the tall house + a brass peak cap on the ridge
    px(ctx, ax + 3, 12, 6, 13, "#3a424e");
    px(ctx, ax + 3, 12, 2, 13, "#48525f");
    px(ctx, ax + 2, 11, 8, 2, "#4e5967");
    px(ctx, ax + 6, 14, 2, 9, "#2a323e");
    px(ctx, ax - 1, 4, 3, 4, "#c9a25e");
    px(ctx, ax, 4, 1, 2, "#e7c87f");

    // Arched door on the left cottage
    px(ctx, ax - 30, ay - 10, 6, 4, "#120e0b");
    px(ctx, ax - 29, ay - 9, 4, 3, "#2b1d16");

    // Perimeter wall in front, lit from the left (old y -2..+5 sc)
    var wallY = ay - 3;
    px(ctx, ax - 45, wallY, 90, 11, "#363f4d");
    px(ctx, ax - 45, wallY, 90, 2, "#4a5462");
    px(ctx, ax - 45, wallY + 8, 90, 3, "#222a35");
    for (var mx = -44; mx < 45; mx += 12) px(ctx, ax + mx, wallY, 1, 6, "#242c38");
    // Crenellations (merlons)
    for (var cx2 = -43; cx2 < 40; cx2 += 12) {
      px(ctx, ax + cx2, wallY - 4, 8, 4, "#3d4756");
      px(ctx, ax + cx2, wallY - 4, 8, 1, "#505c6c");
      px(ctx, ax + cx2 + 6, wallY - 3, 2, 3, "#2a323e");
    }
    speckle(ctx, ax - 45, wallY + 2, 90, 6, "rgba(160, 176, 196, 0.16)", 24, 11);

    // Iron gate arch set into the wall
    ell(ctx, ax, ay - 2, 7, 5, "#0f141c");
    px(ctx, ax - 7, ay - 2, 14, 8, "#0f141c");
    for (var b = -5; b <= 5; b += 3) px(ctx, ax + b, ay - 5, 1, 11, "#3f4756");
    px(ctx, ax - 2, ay - 4, 4, 2, "#3f4756");
    px(ctx, ax - 1, ay - 7, 3, 3, "#5b6675");

    // Gatepost lanterns — the soft glow is baked, the flicker is the frame switch
    var lit = frame ? "#fef3c7" : "#fde68a";
    var lamp = frame ? "#fcd34d" : "#fbbf24";
    for (var l = -1; l <= 1; l += 2) {
      var lx = ax + l * 13;
      ell(ctx, lx, ay - 5, 7, 7, rgba("#fbbf24", 0.15));
      px(ctx, lx - 2, ay - 9, 4, 2, "#1b2230");
      px(ctx, lx - 2, ay - 7, 4, 5, lamp);
      px(ctx, lx - 1, ay - 6, 2, 3, lit);
    }
    return art.c;
  }

  // --- G: WHISPERING WOODS — overgrown mossy gothic arch under gnarled oaks --
  function drawG(frame) {
    var K = kit();
    var px = K.px, ell = K.ell, speckle = K.speckle;
    var s = SIZES.G, ax = s.ax, ay = s.ay;
    var art = K.makeCanvas(s.w, s.h);
    var ctx = art.ctx;
    var baseY = ay + 6;               // old y +4 sc

    // Trunks behind the canopy + roots
    px(ctx, ax - 30, ay - 24, 8, 30, "#2b2119");
    px(ctx, ax - 30, ay - 24, 3, 30, "#3a2c20");
    px(ctx, ax + 23, ay - 24, 8, 30, "#2b2119");
    px(ctx, ax + 23, ay - 24, 3, 30, "#3a2c20");
    px(ctx, ax - 35, baseY - 3, 7, 3, "#2b2119");
    px(ctx, ax + 26, baseY - 3, 7, 3, "#2b2119");

    // Canopy: three overlapping clumps, dark -> mid -> lit, then leaf flecks
    var clumps = [[-27, -24, 21], [27, -24, 21], [0, -36, 22]];
    for (var c = 0; c < clumps.length; c++) {
      ell(ctx, ax + clumps[c][0], ay + clumps[c][1], clumps[c][2], clumps[c][2], "#152219");
    }
    for (var c2 = 0; c2 < clumps.length; c2++) {
      ell(ctx, ax + clumps[c2][0], ay + clumps[c2][1] + 4, clumps[c2][2] - 6, clumps[c2][2] - 6, "#1e3327");
      ell(ctx, ax + clumps[c2][0] - 4, ay + clumps[c2][1] - 5,
        Math.round(clumps[c2][2] * 0.46), Math.round(clumps[c2][2] * 0.4), "#2c4637");
    }
    speckle(ctx, ax - 46, 8, 92, 50, "#3d5c48", 80, 23);
    speckle(ctx, ax - 46, 8, 92, 50, "#16241a", 64, 29);

    // Mossy gothic arch: legs + semicircular head (old radius 13 sc -> 20 px)
    var springY = ay - 19;
    var archR = 20, openR = 11;
    for (var y = springY - archR; y <= baseY; y++) {
      var dy = springY - y;
      var half = dy > 0 ? Math.round(Math.sqrt(Math.max(0, archR * archR - dy * dy))) : archR;
      if (half <= 0) continue;
      px(ctx, ax - half, y, half * 2, 1, "#525e66");
      px(ctx, ax - half, y, 2, 1, "#66737c");
      px(ctx, ax + half - 2, y, 2, 1, "#39434b");
    }
    speckle(ctx, ax - archR, springY - archR, archR * 2, baseY - springY + archR + 1, "#3f5a45", 44, 37);
    // stone course ticks on the two legs
    for (var cy = springY; cy < baseY; cy += 8) {
      px(ctx, ax - archR, cy, archR - openR, 1, "#3c464e");
      px(ctx, ax + openR, cy, archR - openR, 1, "#39434b");
    }

    // The dark passage: open head + jambs
    for (var y2 = springY - openR; y2 <= baseY; y2++) {
      var dy2 = springY - y2;
      var h2 = dy2 > 0 ? Math.round(Math.sqrt(Math.max(0, openR * openR - dy2 * dy2))) : openR;
      if (h2 <= 0) continue;
      px(ctx, ax - h2, y2, h2 * 2, 1, "#0e1b22");
    }
    px(ctx, ax + openR - 2, springY, 2, baseY - springY + 1, "#1b2830");
    px(ctx, ax - openR, baseY - 3, openR * 2, 4, "#0a1218");

    // Hanging vines over the stonework
    var vines = [[-18, 11], [-8, 17], [8, 13], [17, 19]];
    for (var v = 0; v < vines.length; v++) {
      var vx = ax + vines[v][0];
      var vTop = springY - archR + 3 + Math.abs(vines[v][0]);
      px(ctx, vx, vTop, 2, vines[v][1], "#2e4a36");
      px(ctx, vx, vTop, 1, 3, "#3f5f45");
    }
    return art.c;
  }

  // --- D: SINISTRAL PEAK — crypt gate carved into the obsidian cliffside ----
  function drawD(frame) {
    var K = kit();
    var px = K.px, speckle = K.speckle;
    var s = SIZES.D, ax = s.ax, ay = s.ay;
    var art = K.makeCanvas(s.w, s.h);
    var ctx = art.ctx;
    var baseY = ay + 6;               // old y +4 sc
    var topY = 5;                     // old y -34 sc  (ART_TOP.D)

    // Obsidian cliff massif: stepped rows, lit left facet, shaded right facet
    for (var y = topY; y <= baseY; y++) {
      var t = (y - topY) / (baseY - topY);
      var left = Math.round((ax - 18) + (ax - 48 - (ax - 18)) * t) + Math.round(Math.sin(y * 0.55) * 1.5);
      var right = Math.round((ax + 21) + (ax + 48 - (ax + 21)) * Math.max(0, (y - 8) / (baseY - 8)))
        + Math.round(Math.cos(y * 0.5) * 1.5);
      if (left < 2) left = 2;
      if (right > s.w - 3) right = s.w - 3;
      px(ctx, left, y, right - left + 1, 1, Math.floor(y / 9) % 2 === 0 ? "#262d38" : "#2c3542");
      px(ctx, left, y, 3, 1, "#3a4453");
      px(ctx, right - 2, y, 3, 1, "#1a2029");
      if (y % 17 === 0) px(ctx, left + 4, y, right - left - 8, 1, "#1f2630");
    }
    speckle(ctx, 8, topY, 88, baseY - topY, "#333d4b", 60, 41);

    // Carved gothic facade (old apex -30 sc -> ay - 45, shoulders +-16 sc)
    var apexY = ay - 45, shoulderY = ay - 24, facHalf = 24;
    for (var fy = apexY; fy <= baseY; fy++) {
      var gh = fy < shoulderY ? Math.round(facHalf * (fy - apexY) / (shoulderY - apexY)) : facHalf;
      px(ctx, ax - gh, fy, gh * 2, 1, Math.floor((fy - apexY) / 7) % 2 === 0 ? "#4a5361" : "#444d5a");
      px(ctx, ax - gh, fy, 2, 1, "#5c6776");
      px(ctx, ax + gh - 2, fy, 2, 1, "#333c48");
    }
    for (var cy = apexY + 7; cy < baseY; cy += 7) {
      var cw = cy < shoulderY ? Math.round(facHalf * (cy - apexY) / (shoulderY - apexY)) : facHalf;
      px(ctx, ax - cw, cy, cw * 2, 1, "#39424e");
    }
    speckle(ctx, ax - facHalf, apexY, facHalf * 2, baseY - apexY, "#5c6776", 40, 43);
    // Gable finial (the very top of the art)
    px(ctx, ax - 1, topY, 3, 7, "#5c6776");
    px(ctx, ax - 2, topY, 5, 2, "#6b7887");

    // Pointed-arch gate: stone rim, pitch-black opening (old -8..+8 sc, -21 top)
    var gateTop = ay - 29;
    for (var gy = gateTop; gy <= baseY; gy++) {
      var half;
      if (gy < gateTop + 15) {
        var tt = (gy - gateTop) / 15;
        half = Math.round(12 * Math.sqrt(Math.max(0, 1 - (1 - tt) * (1 - tt))));
      } else half = 12;
      if (half + 1 > 0) px(ctx, ax - half - 1, gy, (half + 1) * 2, 1, "#2b333d");
      if (half > 0) px(ctx, ax - half, gy, half * 2, 1, "#080a0f");
    }
    // Keystone
    px(ctx, ax - 2, gateTop - 2, 5, 4, "#6b7887");
    px(ctx, ax - 1, gateTop - 2, 3, 2, "#8a98a6");
    // Iron portcullis bars + crossbar
    var bars = [-6, -2, 2, 6];
    for (var b = 0; b < bars.length; b++) {
      px(ctx, ax + bars[b], gateTop + 6, 1, baseY - gateTop - 6, "#3f4756");
    }
    px(ctx, ax - 10, gateTop + 18, 21, 2, "#39424e");
    px(ctx, ax - 10, gateTop + 18, 21, 1, "#4b5563");

    // Twin ritual braziers (the flame is the live overlay, EMITTERS.D)
    var bowls = [ax - 28, ax + 28];
    for (var bi = 0; bi < bowls.length; bi++) {
      var bx = bowls[bi];
      for (var i = 0; i < 10; i++) {
        var bw = Math.round(6 - 2 * (i / 9));
        px(ctx, bx - bw, 50 + i, bw * 2, 1, i < 2 ? "#465162" : "#2c3340");
        px(ctx, bx - bw, 50 + i, 1, 1, "#3d4959");
      }
      px(ctx, bx - 3, 60, 2, 4, "#20262f");
      px(ctx, bx + 1, 60, 2, 4, "#20262f");
    }
    return art.c;
  }

  // --- EXIT TILES — the E glyph on the ground atlas (60 x 60) --------------
  // Brass/stone arch marker with a glowing doorway (village + woods).
  function marker(ctx, cx, cy, frame, brass, glowHex, coreHex) {
    var K = kit();
    var px = K.px, ell = K.ell, rgba = K.rgba;
    ell(ctx, cx, cy, 27, 27, rgba(glowHex, frame ? 0.26 : 0.17));
    ell(ctx, cx, cy, 17, 17, rgba(glowHex, frame ? 0.34 : 0.22));
    px(ctx, cx - 13, cy - 17, 27, 6, "#20262f");
    px(ctx, cx - 13, cy - 17, 27, 2, brass);
    px(ctx, cx - 11, cy - 12, 4, 24, "#242b35");
    px(ctx, cx + 7, cy - 12, 4, 24, "#242b35");
    px(ctx, cx - 11, cy - 12, 4, 2, brass);
    px(ctx, cx + 7, cy - 12, 4, 2, brass);
    px(ctx, cx - 11, cy - 12, 1, 24, rgba(brass, 0.5));
    px(ctx, cx - 7, cy - 9, 14, 21, rgba(coreHex, frame ? 0.95 : 0.7));
    px(ctx, cx - 4, cy - 5, 8, 15, frame ? "#ffffff" : coreHex);
    px(ctx, cx - 7, cy + 11, 14, 3, "#12161d");
    px(ctx, cx - 16, cy + 13, 33, 3, "#2c333e");
    px(ctx, cx - 16, cy + 13, 33, 1, rgba(brass, 0.6));
  }

  function exitTile(surface, frame) {
    var K = kit();
    if (!K) return null;
    var f = frame ? 1 : 0;
    // (asset pass) The delivered 60x60 exit tile PNG (assets/sprites/entrances)
    // wins as soon as it has loaded — same EXIT size, same atlas tile rect. The
    // procedural tile below stays the fallback while the PNG is still loading.
    var SA = RPG.Render.SpriteAssets;
    if (SA) {
      var png = SA.exitImage(surface);
      if (png) return png;
    }
    var key = "exit:" + surface + ":" + f;
    if (cache[key]) return cache[key];
    var N = EXIT;
    var cv = K.makeCanvas(N, N);
    var ctx = cv.ctx;
    var px = K.px, ell = K.ell, rng = K.rng;
    var rnd = rng(97);

    if (surface === "dungeon") {
      // cracked moonlit flagstones
      px(ctx, 0, 0, N, N, "#252d39");
      for (var gy = 0; gy < N; gy += 12) {
        for (var gx = 0; gx < N; gx += 12) {
          px(ctx, gx + 1, gy + 1, 10, 10, rnd() > 0.6 ? "#2b3441" : "#262f3b");
          px(ctx, gx + 2, gy + 2, 7, 2, "rgba(130, 152, 178, 0.14)");
        }
      }
      // the crypt exit stairs (four moonlit steps going up)
      ell(ctx, 30, 28, 25, 20, K.rgba("#93c5fd", f ? 0.22 : 0.15));
      for (var st = 0; st < 4; st++) {
        var sy = 9 + st * 13;
        px(ctx, 6, sy, 48, 9, st % 2 === 0 ? "#4b5563" : "#3b4454");
        px(ctx, 6, sy, 48, 2, "#64748b");
        px(ctx, 46, sy, 8, 9, "#2c3542");
        px(ctx, 8, sy + 2, 4, 6, f ? "#93c5fd" : "#64748b");
      }
      px(ctx, 6, 58, 48, 2, "#151a22");
      // moonlit haze over the stairs (drawn last so it reads as the exit glow)
      ell(ctx, 30, 30, 22, 14, K.rgba("#93c5fd", f ? 0.16 : 0.1));
      px(ctx, 6, 9, 48, 2, f ? "#bfdbfe" : "#7d9cc4");
      cache[key] = cv.c;
      return cv.c;
    }

    if (surface === "woods") {
      // mossy forest floor
      px(ctx, 0, 0, N, N, "#22301f");
      for (var wi = 0; wi < 26; wi++) {
        px(ctx, Math.round(rnd() * 56), Math.round(rnd() * 58), 4, 2, wi % 2 ? "#2b3d29" : "#19241a");
      }
      // mossy slate path
      for (var wy = 2; wy <= N - 13; wy += 14) {
        for (var wx = 2; wx <= N - 13; wx += 14) {
          px(ctx, wx, wy, 11, 10, rnd() > 0.5 ? "#3a4a3f" : "#33413a");
          px(ctx, wx + 1, wy + 1, 8, 2, "rgba(126, 168, 130, 0.18)");
        }
      }
      marker(ctx, 30, 28, f, "#6fb3c9", "#7dd3fc", "#bae6fd");
      cache[key] = cv.c;
      return cv.c;
    }

    // village: cobblestone lane
    px(ctx, 0, 0, N, N, "#2b333d");
    for (var r = 0; r < 5; r++) {
      var off = r % 2 ? 6 : 0;
      for (var c = 0; c < 5; c++) {
        var sx = 1 + c * 12 + off;
        if (sx + 10 > N) continue;
        px(ctx, sx, 1 + r * 12, 10, 10, rnd() > 0.6 ? "#4c5b6e" : rnd() > 0.3 ? "#3d4a5c" : "#333f4f");
        px(ctx, sx + 1, 2 + r * 12, 7, 2, "rgba(155, 182, 210, 0.18)");
      }
    }
    marker(ctx, 30, 28, f, "#d4a856", "#fbbf24", "#fde68a");
    cache[key] = cv.c;
    return cv.c;
  }

  // Ground-shadow ellipse per gate: [rx, ry, dy, alpha] — drawn under the art.
  var SHADOW = {
    V: [44, 9, 18, 0.5],
    G: [50, 15, 7, 0.5],
    D: [48, 13, 7, 0.55]
  };

  // Cached gate sprite. glyph: "V" | "G" | "D"; frame: 0 | 1 (lamp flicker).
  function gate(glyph, frame) {
    var K = kit();
    if (!K || !SIZES[glyph]) return null;
    var f = frame ? 1 : 0;
    // (asset pass) The delivered gate PNG carries the same SIZES / anchor and
    // its own baked ground shadow + 1 px ink outline, so it replaces the whole
    // procedural pass (shadow ellipse + outlined art) once loaded. EMITTERS,
    // LABEL_TOPS and the live overlays are untouched.
    var SA = RPG.Render.SpriteAssets;
    if (SA) {
      var png = SA.gateImage(glyph, f);
      if (png) return png;
    }
    var key = glyph + ":" + f;
    if (cache[key]) return cache[key];
    var art = glyph === "V" ? drawV(f) : glyph === "G" ? drawG(f) : drawD(f);
    var s = SIZES[glyph];
    var out = K.makeCanvas(s.w, s.h);
    var sh = SHADOW[glyph];
    K.ell(out.ctx, s.ax, s.ay + sh[2], sh[0], sh[1], "rgba(6, 9, 13, " + sh[3] + ")");
    out.ctx.drawImage(K.outlined(art, K.INK), 0, 0);
    cache[key] = out.c;
    return out.c;
  }

  RPG.Render.LandmarkSprites = {
    K: 1.5,                 // sprite px per old sc unit (blit at sc / K)
    SIZES: SIZES,
    ART_TOP: ART_TOP,
    LABEL_TOPS: LABEL_TOPS,
    EMITTERS: EMITTERS,
    EXIT: EXIT,
    gate: gate,
    exitTile: exitTile
  };
})((window.RPG = window.RPG || {}));
