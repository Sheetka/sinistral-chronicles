(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // STRUCTURE SPRITES (E30 / D90 · D97 · D98) — the instance masonry + border
  // planting as cached pixel-art sprites: the gothic inn, the wrought-iron
  // fence, the stone post, the dungeon wall block, the pillar + brazier and
  // the border tree (2-frame sway).
  // All sizes follow D90: sprite px = old sc-units x 1.5, blitted at sc / 1.5.
  // DEPTH PASS (D97/D98): light from the top-left at ~45° — 4 stepped tones
  // per surface, lit top/left faces, AO creases under overhangs, and a baked
  // ground shadow falling to the lower-right on its own layer (depthPass), so
  // the ink outline wraps the art only. The anchors moved up 1–2 px (fence 30
  // · post 44 · pillar 66 · brazier 17 · tree 64; the inn's base is h-6) to
  // leave the shadow some floor room. The dungeon wall tiles, so it gets AO
  // creases instead of a ground shadow (a shadow would break the seam).
  // =========================================================================
  function kit() { return RPG.Render.PixelKit || null; }

  // Sprite size + anchor (bottom-centre unless noted) for every structure.
  var SIZES = {
    building: { w: 342, h: 149 },   // the 6x3 Elcid inn (base at h-6)
    fence: { w: 60, h: 36, ax: 30, ay: 30 },
    post: { w: 28, h: 48, ax: 14, ay: 44 },
    wall: { w: 60, h: 44 },         // tileable dungeon wall block
    pillar: { w: 40, h: 72, ax: 20, ay: 66 },
    brazier: { w: 26, h: 20, ax: 13, ay: 17 },
    tree: { w: 64, h: 70, ax: 32, ay: 64 }
  };

  // Where the live brazier flame is drawn on the pillar sprite (worldCanvas).
  var PILLAR_FLAME = { x: 20, y: 10 };

  var cache = {};

  // One depth-passed sprite: an art layer + a baked shadow layer, joined by
  // PixelKit.depthPass so the shadow sits under the ink-outlined art.
  function depthSprite(w, h, art, shadow) {
    var K = kit();
    var a = K.makeCanvas(w, h);
    art(a.ctx);
    var s = null;
    if (shadow) {
      s = K.makeCanvas(w, h);
      shadow(s.ctx);
    }
    return K.depthPass(a.c, s ? s.c : null, K.INK);
  }

  // --- THE GOTHIC INN — shaded, depth-passed building renderer ---------------
  function drawBuilding(ctx, w, h, frame) {
    var K = kit();
    var px = K.px, ell = K.ell, speckle = K.speckle, ao = K.ao, bevel = K.bevel;
    var ax = Math.round(w / 2), ay = h - 6;
    var wallH = Math.round(h * 0.35);
    var timberH = Math.round(h * 0.2);
    var roofH = h - wallH - timberH - 12;
    var wallTop = ay - wallH;
    var timTop = wallTop - timberH;
    var apexY = timTop - roofH;
    var m = Math.round(w * 0.07);
    var x0 = m, x1 = w - m, ww = x1 - x0;
    var stone = K.ramp("#3c4554");
    var plaster = K.ramp("#5b6472");
    var slate = K.ramp("#2c3a4e");
    var timber = "#261f1b";

    // stone ground floor — lit cap course, sunlit left third / shaded right,
    // foreshortened ashlar courses (packed towards the top under the camera)
    px(ctx, x0, wallTop, ww, wallH, stone.base);
    px(ctx, x0, wallTop, ww, 3, stone.hi);
    px(ctx, x0, wallTop + 3, Math.round(ww * 0.36), wallH - 9, K.rgba("#a9b8cf", 0.10));
    px(ctx, x1 - Math.round(ww * 0.24), wallTop + 3, Math.round(ww * 0.24), wallH - 9,
      K.rgba("#05070c", 0.26));
    K.perspRows(ctx, x0 + 2, wallTop + 6, ww - 6, wallH - 16, 4, stone.lo);
    for (var cl = 0; cl < 4; cl++) {
      var cy0 = wallTop + 7 + Math.round((wallH - 16) * Math.pow(cl / 4, 1.5));
      if (cy0 < ay - 12) px(ctx, x0 + 2, cy0, ww - 6, 1, K.rgba("#b9c6dc", 0.07));
    }
    px(ctx, x0, ay - 8, ww, 8, stone.deep);              // plinth in ground shade
    px(ctx, x0, ay - 8, ww, 1, stone.lo);
    px(ctx, x0 + 3, wallTop + 4, 2, wallH - 12, stone.hi);// sunlit corner quoin
    px(ctx, x1 - 5, wallTop, 5, wallH, stone.lo);        // right corner turns away
    px(ctx, x1 - 3, wallTop, 3, wallH, stone.deep);
    speckle(ctx, x0 + 3, wallTop + 4, ww - 8, wallH - 10, "#4a5464", Math.round(ww / 5), 61);
    speckle(ctx, x0 + 3, wallTop + 4, ww - 8, wallH - 10, "#262e39", Math.round(ww / 8), 67);

    // half-timbered upper storey — plaster sunlit on the left half, shaded on
    // the right; every oak beam gets a lit face and a dark edge
    px(ctx, x0 + 4, timTop, ww - 8, timberH, plaster.base);
    px(ctx, x0 + 4, timTop, ww - 8, 3, plaster.hi);
    px(ctx, x0 + 4, timTop + 3, Math.round(ww * 0.5), timberH - 3, K.rgba("#c2cfe4", 0.12));
    px(ctx, x0 + 4 + Math.round(ww * 0.7), timTop + 3, Math.round(ww * 0.3) - 8, timberH - 3,
      K.rgba("#05070c", 0.26));
    for (var b = 0; b <= 6; b++) {
      var bx = Math.round(x0 + 4 + (ww - 8) * (b / 6));
      px(ctx, bx - 2, timTop, 4, timberH, timber);
      px(ctx, bx - 2, timTop, 1, timberH, "#3a3029");
      px(ctx, bx + 1, timTop, 1, timberH, "#1a1512");
    }
    var midTim = timTop + Math.round(timberH * 0.5) - 2;
    px(ctx, x0 + 4, midTim, ww - 8, 4, timber);
    px(ctx, x0 + 4, midTim, ww - 8, 1, "#3a3029");
    px(ctx, x0 + 4, midTim + 3, ww - 8, 1, "#1a1512");

    // thick oak jetty beam — beveled; throws an AO band on the stone below it
    bevel(ctx, x0 + 2, wallTop - 6, ww - 4, 6, "#33291f", 2);
    px(ctx, x0 + 4, wallTop - 4, ww - 8, 1, "#1a1512");
    ao(ctx, x0 + 2, wallTop, ww - 4, 6, 0.32);

    // steep slate roof: left slope faces the sun, right slope is in shade;
    // shingle courses are foreshortened rows packed towards the ridge
    for (var i = 0; i < roofH; i++) {
      var half = Math.round((ww * 0.5 + 6) * ((i + 1) / roofH));
      var ry = apexY + i;
      var course = i % 5 === 0;
      px(ctx, ax - half, ry, half, 1, course ? slate.hi : slate.base);
      px(ctx, ax, ry, half, 1, course ? slate.deep : slate.lo);
    }
    for (var r = 1; r <= 8; r++) {
      var f = Math.pow(r / 9, 1.55);
      var yy = apexY + Math.round(roofH * 0.1) + Math.round(roofH * 0.84 * f);
      var hr = Math.round((ww * 0.5 + 6) * ((yy - apexY + 1) / roofH));
      px(ctx, ax - hr, yy, hr, 1, slate.deep);
      px(ctx, ax, yy, hr, 1, slate.deep);
      if (yy + 1 < timTop) px(ctx, ax - hr, yy + 1, hr, 1, K.rgba("#c7d6f0", 0.09));
    }
    // ridge crest + the dark eave board under the roof lip (AO on the plaster)
    bevel(ctx, ax - 4, apexY - 5, 8, 7, "#3d4e66", 2);
    px(ctx, ax - 4, apexY - 5, 2, 3, "#7d94b8");
    bevel(ctx, x0 - 8, timTop - 4, ww + 16, 5, "#1e2632", 1);
    ao(ctx, x0 + 4, timTop, ww - 8, 5, 0.30);

    // chimney on the right slope — cylinder ramp + beveled cap + AO at the foot
    var chX = x1 - Math.round(ww * 0.16);
    var chY = apexY + Math.round(roofH * 0.3);
    var chH = roofH - Math.round(roofH * 0.3) - 4;
    K.cyl(ctx, chX, chY, 18, chH, "#3a424e");
    px(ctx, chX, chY, 18, 1, "#48525f");
    bevel(ctx, chX - 3, chY - 5, 24, 6, "#4e5967", 2);
    ao(ctx, chX + 2, chY + chH - 4, 26, 5, 0.30);

    // roof dormers with lit leaded glass — gable caps + beveled frames
    var dormY = apexY + Math.round(roofH * 0.62);
    var dxs = [Math.round(ax - ww * 0.24), Math.round(ax + ww * 0.16)];
    for (var d = 0; d < dxs.length; d++) {
      var dx = dxs[d];
      px(ctx, dx + 1, dormY - 6, 12, 6, slate.hi);
      px(ctx, dx + 13, dormY - 6, 12, 6, slate.lo);
      px(ctx, dx + 1, dormY - 6, 12, 1, "#7d94b8");
      bevel(ctx, dx, dormY, 26, 22, "#2b3648", 2);
      px(ctx, dx + 5, dormY + 5, 16, 14, frame ? "#fcd34d" : "#fbbf24");
      px(ctx, dx + 5, dormY + 5, 16, 3, frame ? "#fef3c7" : "#fde68a");
      px(ctx, dx + 8, dormY + 11, 9, 2, K.rgba("#fffbe8", 0.5));
      px(ctx, dx + 12, dormY + 5, 2, 14, "#2b1d16");
      px(ctx, dx + 5, dormY + 19, 16, 1, "#2b1d16");
      ao(ctx, dx + 4, dormY + 22, 20, 4, 0.30);
    }

    // arched gothic door: recessed surround, arch head stones lit upper-left,
    // oak leaf in shade under the head, iron straps with a lit top edge
    var doorW = 34, doorX = ax - Math.round(doorW / 2);
    px(ctx, doorX - 6, ay - 53, doorW + 12, 53, "#171c24");
    ell(ctx, ax, ay - 51, Math.round(doorW / 2) + 6, 18, "#171c24");
    px(ctx, doorX - 6, ay - 53, 3, 53, "#3a4655");
    px(ctx, doorX + doorW + 3, ay - 53, 3, 53, "#0f141b");
    for (var at = 0; at < 7; at++) {
      var ang = Math.PI * (0.08 + 0.84 * (at / 6));
      var hx = ax - Math.round(Math.cos(ang) * (doorW / 2 + 10));
      var hy = ay - 51 - Math.round(Math.sin(ang) * 20);
      px(ctx, hx, hy, 7, 4, at < 3 ? "#4a5668" : at < 5 ? "#2c3541" : "#1e252f");
    }
    px(ctx, doorX, ay - 44, doorW, 44, "#2b1d16");
    ell(ctx, ax, ay - 44, Math.round(doorW / 2), 12, "#2b1d16");
    px(ctx, doorX + 2, ay - 40, 3, 40, "#3d2a1f");
    px(ctx, doorX + 12, ay - 42, 2, 42, "#3d2a1f");
    px(ctx, doorX + 24, ay - 42, 2, 42, "#3d2a1f");
    px(ctx, doorX + doorW - 4, ay - 42, 4, 42, "#1b120d");
    ell(ctx, ax, ay - 42, Math.round(doorW / 2) - 2, 8, K.rgba("#090b10", 0.34));
    px(ctx, doorX, ay - 34, doorW, 3, "#12161e");
    px(ctx, doorX, ay - 34, doorW, 1, "#3a4655");
    px(ctx, doorX, ay - 16, doorW, 3, "#12161e");
    px(ctx, doorX, ay - 16, doorW, 1, "#3a4655");
    px(ctx, ax + 6, ay - 26, 4, 4, "#c9a25e");
    px(ctx, ax + 6, ay - 26, 2, 2, "#e7c87f");
    bevel(ctx, doorX - 8, ay - 4, doorW + 16, 4, "#3a4554", 1);

    // glowing leaded windows, four across the stone storey — beveled frames,
    // wet gloss, and a sill shadow on the wall under every one
    var fr = [0.16, 0.34, 0.66, 0.84];
    for (var wi = 0; wi < fr.length; wi++) {
      var wx = Math.round(x0 + ww * fr[wi]);
      if (Math.abs(wx - ax) < 40) continue;
      bevel(ctx, wx - 13, wallTop + 5, 26, 30, "#1b222c", 2);
      px(ctx, wx - 9, wallTop + 9, 18, 22, frame ? "#fcd34d" : "#fbbf24");
      px(ctx, wx - 9, wallTop + 9, 18, 4, frame ? "#fef3c7" : "#fde68a");
      px(ctx, wx - 6, wallTop + 15, 11, 2, K.rgba("#fffbe8", 0.45));
      px(ctx, wx - 1, wallTop + 9, 2, 22, "#2b1d16");
      px(ctx, wx - 9, wallTop + 19, 18, 2, "#2b1d16");
      ao(ctx, wx - 12, wallTop + 35, 24, 4, 0.30);
    }

    // hanging brass lanterns flanking the door — bracket, beveled frame, glow
    var lxs = [doorX - 24, doorX + doorW + 14];
    for (var li = 0; li < lxs.length; li++) {
      var lx = lxs[li];
      ell(ctx, lx + 5, ay - 56, 11, 11, K.rgba("#fbbf24", 0.16));
      px(ctx, lx + 1, ay - 69, 9, 3, "#1b2230");
      px(ctx, lx + 1, ay - 69, 9, 1, "#3a4655");
      bevel(ctx, lx, ay - 65, 11, 13, "#3a3029", 1);
      px(ctx, lx + 2, ay - 63, 7, 9, frame ? "#fcd34d" : "#fbbf24");
      px(ctx, lx + 3, ay - 62, 4, 5, frame ? "#fef3c7" : "#fde68a");
      ao(ctx, lx - 1, ay - 52, 13, 4, 0.24);
    }
  }

  // The inn's baked shadow layer: the facade throws one long block of shade to
  // the lower-right, deepest where the wall meets the ground.
  function drawBuildingShadow(ctx, w, h) {
    var K = kit();
    var ay = h - 6;
    var m = Math.round(w * 0.07), ww = w - 2 * m;
    K.castShadow(ctx, Math.round(w * 0.5) + 52, ay + 3, Math.round(ww * 0.5), 6, 0.24);
    K.castShadow(ctx, w - m - 20, ay + 2, 44, 4, 0.34);
  }

  function villageBuilding(wTiles, hTiles, frame) {
    var K = kit();
    if (!K) return null;
    var wt = wTiles || 6, ht = hTiles || 3;
    var w = wt * 57, h = 116 + ht * 11;
    var key = "bld:" + wt + "x" + ht + ":" + (frame ? 1 : 0);
    if (cache[key]) return cache[key];
    cache[key] = depthSprite(w, h, function (ctx) {
      drawBuilding(ctx, w, h, frame ? 1 : 0);
    }, function (sctx) {
      drawBuildingShadow(sctx, w, h);
    });
    return cache[key];
  }

  // --- WROUGHT-IRON FENCE (60 x 36, tiles across a 40-unit tile) -------------
  // Kerb: lit top face with foreshortened joint rows, shaded front, deep foot;
  // bars: lit left flank + shaded right flank; the ground shadow is a
  // full-width strip so neighbouring tiles seam cleanly.
  function fence() {
    var K = kit();
    if (cache.fence) return cache.fence;
    var S = SIZES.fence;
    var kerb = K.ramp("#384252");
    var iron = K.ramp("#10141c");
    cache.fence = depthSprite(S.w, S.h, function (ctx) {
      var px = K.px, ao = K.ao;
      px(ctx, 0, 20, S.w, 10, kerb.lo);                   // front face in half shade
      px(ctx, 0, 20, S.w, 4, kerb.base);                  // top face catches the sun
      px(ctx, 0, 20, S.w, 1, kerb.hi);
      K.perspRows(ctx, 0, 21, S.w, 3, 2, kerb.lo);
      px(ctx, 0, 28, S.w, 2, kerb.deep);                  // foot band
      for (var jx = 14; jx < S.w; jx += 15) px(ctx, jx, 22, 1, 6, "#262e3a");
      px(ctx, 0, 6, S.w, 2, iron.base);                   // top rail
      px(ctx, 0, 6, S.w, 1, "#3a4655");                   // wet-sky glint
      px(ctx, 0, 14, S.w, 2, iron.base);                  // lower rail
      px(ctx, 0, 14, S.w, 1, "#2a3442");
      for (var x = 4; x < S.w - 4; x += 12) {
        px(ctx, x, 1, 2, 19, iron.base);
        px(ctx, x, 1, 1, 19, "#2c3644");                  // lit flank
        px(ctx, x + 1, 3, 1, 16, iron.deep);              // shaded flank
        px(ctx, x, 1, 2, 1, "#4a586c");                   // spear-tip glint
      }
      ao(ctx, 0, 18, S.w, 2, 0.30);                       // bars sit into the stone
    }, function (sh) {
      // tileable ground shadow: full-width strip, no ellipse (keeps the seam)
      K.px(sh, 0, 30, S.w, 2, K.rgba("#090b10", 0.28));
      K.px(sh, 0, 32, S.w, 2, K.rgba("#090b10", 0.16));
      K.px(sh, 0, 34, S.w, 1, K.rgba("#090b10", 0.08));
    });
    return cache.fence;
  }

  // --- STONE POST (28 x 48) — gate pier with a brass finial -----------------
  function post() {
    var K = kit();
    if (cache.post) return cache.post;
    var S = SIZES.post;
    cache.post = depthSprite(S.w, S.h, function (ctx) {
      var px = K.px, ao = K.ao, bevel = K.bevel;
      // plinth: beveled block, lit top face, AO where the shaft meets it
      bevel(ctx, 3, 36, 22, 8, "#384252", 2);
      // shaft: cylinder ramp + one carved band + AO under the cap
      K.cyl(ctx, 6, 16, 16, 20, "#414b5a");
      bevel(ctx, 6, 24, 16, 3, "#4a5566", 1);
      ao(ctx, 6, 16, 16, 3, 0.32);
      // cap: two stepped bevels
      bevel(ctx, 3, 6, 22, 7, "#4e5a6b", 2);
      bevel(ctx, 5, 12, 18, 4, "#44505f", 1);
      // brass finial — stepped sphere on the cap
      K.sphere(ctx, 14, 4, 3, 3, "#c9a25e");
      px(ctx, 13, 2, 2, 2, "#e7c87f");
    }, function (sh) {
      K.castShadow(sh, 17, 45, 10, 3, 0.32);
    });
    return cache.post;
  }

  // --- DUNGEON WALL BLOCK (60 x 44, tiles) — merlons + parapet + masonry ---
  // Tileable, so NO ground shadow (it would break the seam): the depth comes
  // from beveled merlons / parapet and an AO band the parapet throws on the
  // face, plus lit course lips and staggered joints.
  function dungeonWall() {
    var K = kit();
    if (cache.wall) return cache.wall;
    var S = SIZES.wall;
    var face = K.ramp("#2b3340");
    cache.wall = depthSprite(S.w, S.h, function (ctx) {
      var px = K.px, bevel = K.bevel, ao = K.ao;
      // merlons: beveled blocks, lit top faces; the gap between them is deep shade
      for (var mx = 0; mx < S.w; mx += 22) {
        if (mx + 22 <= S.w) px(ctx, mx + 16, 5, 6, 5, face.deep);
        bevel(ctx, mx, 0, 16, 9, "#2a3240", 1);
      }
      // parapet course: sunlit top face (foreshortened rows), shaded front
      px(ctx, 0, 9, S.w, 6, face.base);
      K.perspRows(ctx, 0, 9, S.w, 5, 3, face.lo);
      bevel(ctx, 0, 8, S.w, 2, "#3a4656", 1);
      // masonry face: base, lit cap band, even courses with joints
      px(ctx, 0, 15, S.w, S.h - 15, face.base);
      px(ctx, 0, 15, S.w, 3, face.hi);
      for (var cy = 22; cy < S.h - 5; cy += 7) {
        px(ctx, 0, cy, S.w, 1, face.deep);
        px(ctx, 0, cy + 1, S.w, 1, K.rgba("#b9c6dc", 0.07));
      }
      for (var r = 0; r < 3; r++) {
        var off = r % 2 ? 7 : 0;
        for (var vx = off + 6; vx < S.w; vx += 15) {
          px(ctx, vx, 23 + r * 7, 1, 6, "#232b37");
          px(ctx, vx + 1, 23 + r * 7, 1, 6, K.rgba("#b9c6dc", 0.05));
        }
      }
      px(ctx, 0, S.h - 4, S.w, 4, face.lo);         // block foot turns away
      px(ctx, 0, S.h - 2, S.w, 2, face.deep);
      ao(ctx, 0, 15, S.w, 4, 0.34);                 // parapet crease on the face
      K.speckle(ctx, 0, 16, S.w, S.h - 18, "#36404f", 14, 71);
      K.speckle(ctx, 0, 16, S.w, S.h - 18, "#1c232e", 12, 73);
    });
    return cache.wall;
  }

  // --- PILLAR + BRAZIER (40 x 72) — fluted stone column, iron fire bowl -----
  // Shaft = cylinder ramp + flute grooves; capital and plinth = bevels; AO
  // under the capital and the bowl; the bowl rim is a lit bevel with the coals
  // at PILLAR_FLAME so the live flame overlay still anchors on them.
  function pillar(frame) {
    var K = kit();
    if (!K) return null;
    var key = "pillar:" + (frame ? 1 : 0);
    if (cache[key]) return cache[key];
    var S = SIZES.pillar;
    var iron = K.ramp("#1b2029");
    cache[key] = depthSprite(S.w, S.h, function (ctx) {
      var px = K.px, ao = K.ao, bevel = K.bevel;
      // plinth
      bevel(ctx, 5, 58, 30, 8, "#333c4a", 2);
      // fluted shaft: cylinder ramp + grooves (shade) + lit ridge beside them
      K.cyl(ctx, 9, 24, 22, 34, "#414b5a");
      for (var fx = 12; fx < 30; fx += 5) {
        px(ctx, fx, 26, 2, 30, K.rgba("#090b10", 0.24));
        px(ctx, fx + 2, 26, 1, 30, K.rgba("#c7d6f0", 0.14));
      }
      px(ctx, 9, 57, 22, 1, "#2a323e");                 // shaft foot
      // capital — beveled abacus with an AO band on the shaft under it
      bevel(ctx, 5, 17, 30, 8, "#566376", 2);
      ao(ctx, 9, 25, 22, 4, 0.34);
      // fire bowl: iron body lit on the left flank, shaded right, lit rim
      px(ctx, 6, 8, 28, 9, iron.base);
      px(ctx, 6, 8, 4, 9, iron.hi);
      px(ctx, 30, 8, 4, 9, iron.lo);
      px(ctx, 33, 8, 1, 9, iron.deep);
      bevel(ctx, 5, 6, 30, 3, "#3a4655", 1);
      px(ctx, 5, 6, 30, 1, "#7d8ea6");                  // rim glint
      px(ctx, 10, 9, 20, 2, frame ? "#f59e0b" : "#7c2d12");   // coals
      px(ctx, 16, 9, 8, 2, frame ? "#fde047" : "#9a3412");    // hot core
      ao(ctx, 9, 17, 22, 3, 0.30);                      // bowl crease on the capital
    }, function (sh) {
      K.castShadow(sh, 21, 68, 16, 3, 0.34);
    });
    return cache[key];
  }

  // --- STANDALONE BRAZIER (26 x 20) — tapered iron bowl on three legs --------
  function brazier(frame) {
    var K = kit();
    if (!K) return null;
    var key = "brazier:" + (frame ? 1 : 0);
    if (cache[key]) return cache[key];
    var S = SIZES.brazier;
    var bowl = K.ramp("#2c3340");
    cache[key] = depthSprite(S.w, S.h, function (ctx) {
      var px = K.px, bevel = K.bevel, ao = K.ao;
      // legs first (under the bowl): lit outer edge, AO in the body's shade
      px(ctx, 6, 14, 3, 3, "#20262f");
      px(ctx, 6, 14, 1, 3, "#3a4655");
      px(ctx, 17, 14, 3, 3, "#1a1f26");
      // tapered bowl: row-by-row cylinder shading (hi left, lo + deep right)
      for (var i = 0; i < 10; i++) {
        var half = Math.round(10 - 4 * (i / 9));
        px(ctx, 13 - half, 5 + i, half * 2, 1, bowl.base);
        px(ctx, 13 - half, 5 + i, Math.max(1, Math.round(half * 0.35)), 1, bowl.hi);
        px(ctx, 13 + half - Math.max(1, Math.round(half * 0.4)), 5 + i,
          Math.max(1, Math.round(half * 0.4)), 1, bowl.lo);
      }
      px(ctx, 9, 14, 5, 1, bowl.deep);
      bevel(ctx, 2, 3, 24, 3, "#3a4655", 1);            // rim
      px(ctx, 2, 3, 24, 1, "#7d8ea6");
      px(ctx, 7, 3, 12, 2, frame ? "#f59e0b" : "#7c2d12");
      px(ctx, 11, 3, 5, 2, frame ? "#fde047" : "#9a3412");
      ao(ctx, 4, 5, 18, 2, 0.28);                       // rim shade on the bowl
    }, function (sh) {
      K.castShadow(sh, 14, 18, 10, 2, 0.30);
    });
    return cache[key];
  }

  // --- BORDER TREE (64 x 70) — 2-frame swaying pine --------------------------
  // Canopy = three overlapping stepped spheres (right clump furthest from the
  // light: darker + cooler), trunk = cylinder ramp with root flares, and an AO
  // band where the canopy shades the trunk. Frame 1 sways the canopy 2 px.
  function borderTree(frame) {
    var K = kit();
    if (!K) return null;
    var key = "tree:" + (frame ? 1 : 0);
    if (cache[key]) return cache[key];
    var S = SIZES.tree;
    var dx = frame ? 2 : 0;
    cache[key] = depthSprite(S.w, S.h, function (ctx) {
      var px = K.px, ao = K.ao, sphere = K.sphere;
      // trunk: cylinder ramp + bark ridges + root flares
      K.cyl(ctx, 26, 32, 12, 32, "#2d221c");
      px(ctx, 30, 36, 1, 22, "#3f3027");
      px(ctx, 34, 40, 1, 20, "#1a130f");
      px(ctx, 23, 60, 7, 4, "#33261f");                 // left root (lit)
      px(ctx, 36, 60, 7, 4, "#1e1612");                 // right root (shade)
      px(ctx, 23, 60, 7, 1, "#4a382d");
      px(ctx, 36, 60, 7, 1, "#2d221c");
      // canopy: far right clump first (shade), then left, then the crown
      sphere(ctx, 44 + dx, 34, 16, 16, "#152219");
      sphere(ctx, 21 + dx, 34, 18, 18, "#1b2f23");
      sphere(ctx, 32 + dx, 23, 20, 20, "#22402f");
      K.speckle(ctx, 4, 4, 56, 46, "#3d5c48", 44, 83);
      K.speckle(ctx, 4, 4, 56, 46, "#0f1a14", 36, 89);
      ao(ctx, 24, 46, 16, 16, 0.34);                    // canopy shade on the trunk
    }, function (sh) {
      K.castShadow(sh, 36, 65, 22, 4, 0.32);
    });
    return cache[key];
  }

  RPG.Render.StructureSprites = {
    SIZES: SIZES,
    PILLAR_FLAME: PILLAR_FLAME,
    villageBuilding: villageBuilding,
    fence: fence,
    post: post,
    dungeonWall: dungeonWall,
    pillar: pillar,
    brazier: brazier,
    borderTree: borderTree
  };
})((window.RPG = window.RPG || {}));
