(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  var GM = RPG.Render3D.GroundMesh = RPG.Render3D.GroundMesh || {};

  var BASE_Y = -1.2;   // SceneWorld.BASE_Y — columns start here
  var DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];   // N,S,W,E offsets
  var WET_Y = -0.64;   // B0029: in-tile embankment dip, below the -0.55 water plane (was -0.44)
  var CORNER_R = 0.26; // T0132: rounded wet-corner arc radius (3-point quarter arc)

  function cellsOf(desc) {
    var m = {};
    var tiles = (desc.allTiles || desc.tiles) || [];
    for (var i = 0; i < tiles.length; i++) m[tiles[i].tx + "," + tiles[i].ty] = tiles[i];
    return m;
  }
  function inGrid(tx, ty, cols, rows) { return tx >= 0 && ty >= 0 && tx < cols && ty < rows; }

  // deterministic 0..1 noise (reproducible)
  function hashPos(x, z) {
    var n = Math.sin(x * 127.1 + z * 311.7 + 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  // T0121 — low-frequency world-space value noise (2 octaves, periods ~7 and
  // ~3.5 tiles). Sampled in WORLD coordinates so the tint flows across tile
  // seams with zero visible repetition; deterministic, pure, no THREE.
  function fieldNoise(x, z) {
    function v(px, pz) {
      var xi = Math.floor(px), zi = Math.floor(pz);
      var xf = px - xi, zf = pz - zi;
      var u = xf * xf * (3 - 2 * xf), w = zf * zf * (3 - 2 * zf);
      var a = hashPos(xi, zi), b = hashPos(xi + 1, zi);
      var c = hashPos(xi, zi + 1), d = hashPos(xi + 1, zi + 1);
      return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
    }
    return 0.68 * v(x / 7, z / 7) + 0.32 * v(x / 3.5 + 17.3, z / 3.5 - 9.1);
  }
  GM.fieldNoise = fieldNoise;


  // 4x4 Bayer matrix (D164) for grain dither
  var BAYER4 = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];
  function bayer4(x, y) { return BAYER4[(y & 3) * 4 + (x & 3)] / 15.0; }

  // F0024 — per-tile deterministic UV rotations (0/90/180/270 deg) for the flat
  // top quads. The surface PNGs stay tileable 0..1 per tile (the T63/T69
  // contract); rotating WHICH corner gets which uv breaks the repeating grid
  // so meadow / cobblestone / road textures no longer read as a wallpaper.
  // One row per rotation; entry i = the uv of top corner i (NW, NE, SE, SW).
  var UV_ROT = [
    [[0, 0], [1, 0], [1, 1], [0, 1]],   // 0 deg
    [[0, 1], [0, 0], [1, 0], [1, 1]],   // 90 deg
    [[1, 1], [0, 1], [0, 0], [1, 0]],   // 180 deg
    [[1, 0], [1, 1], [0, 1], [0, 0]]    // 270 deg
  ];
  GM.UV_ROT = UV_ROT;

  function hexRgb(hex) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex));
    if (!m) return [1, 1, 1];
    return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255];
  }

  // neighbour height (BASE_Y for outside / water). Out-of-grid tiles first consult
  // the cells map so skirt tiles (B0026 outer grasslands ring) read their flat meadow
  // height instead of BASE_Y — no cliff seam between the map edge and the skirt.
  function neighborHeight(cells, cols, rows, tx, ty) {
    var t = cells[tx + "," + ty];
    if (t) return t.kind !== "water" ? t.height : BASE_Y;
    return BASE_Y;
  }

  // AO at a corner (tx,ty): the 4 tiles sharing this corner
  function cornerAO(cells, cols, rows, tx, ty) {
    var t = cells[tx + "," + ty];
    if (!t || t.kind === "water") return 0;
    var h = t.height;
    var darker = 0;
    for (var dx = -1; dx <= 0; dx++) {
      for (var dy = -1; dy <= 0; dy++) {
        var nh = neighborHeight(cells, cols, rows, tx + dx, ty + dy);
        if (nh > h + 0.05) darker += 1;
      }
    }
    return darker / 4.0;
  }


  // --- main: build ONE BufferGeometry for all non-water tiles ---
  function groundMesh(desc, opts) {
    var o = opts || {};
    var cols = desc.cols, rows = desc.rows;
    var cells = cellsOf(desc);
    var landTiles = (desc.tiles || []).filter(function (t) { return t.kind !== "water"; });
    var openSea = openSeaOfDesc(desc);

    var posArr = [], colArr = [], norArr = [], uvArr = [], idxArr = [];
    var vertIndex = 0;

    // colorMode "multiply" = vertex colours are AO/grain multipliers (~1.0)
    // the material supplies the base colour via its `color` property
    var multiplyMode = (o.colorMode || desc.colorMode) === "multiply";

    landTiles.forEach(function (t) {
      var tx = t.tx, ty = t.ty;
      var x = t.x, z = t.z;
      var h = t.height;
      var baseRGB = multiplyMode ? [1, 1, 1] : hexRgb(t.color);
      var half = 0.5;

      // T0121 — the grass macro-variation + road-edge feathering helpers.
      // isGrass tiles get a low-frequency world-space tint (damp moss <-> warm
      // olive) sampled per vertex, and the CORNERS touching a road/lane drift
      // warm-dust so trodden edges read (the tile-interior interpolation
      // feathers the blend). Road tiles feather back: corners touching grass
      // pick up a grassy multiplier, so the seam reads painted, not ruled.
      var isGrass = t.kind === "meadow" || t.kind === "tallgrass";
      var isRoad = t.kind === "road" || t.kind === "lane";
      function cornerTouches(ctx, cty, wantKind) {
        for (var dx = -1; dx <= 0; dx++) {
          for (var dy = -1; dy <= 0; dy++) {
            var c = cells[(ctx + dx) + "," + (cty + dy)];
            if (c && c.kind === wantKind) return true;
          }
        }
        return false;
      }
      function grassTint(px, pz) {
        var n = fieldNoise(px, pz);
        var f = (n - 0.5) * 0.16;   // +-8 % band
        if (n > 0.5) return [1 + f * 1.2, 1 + f * 0.5, 1 + f * -0.6];    // warm olive
        return [1 + f * 0.4, 1 + f * 0.5, 1 + f * -1.1];                  // damp moss
      }
      var DUST = [1.05, 0.99, 0.85], GRASSY = [0.95, 1.03, 0.95];
      // F0024 — deterministic per-tile variation, micro-depth & ground-class edge feathering.
      // tileVar gives each tile a subtle mid-frequency tint drift (±3.5% brightness & warm/cool);
      // grimeAt adds a finer luminance mottle (±5% micro-AO / moss patches) on top.
      // groundClassOf splits tiles into natural‑grass vs built‑stone (road/lane/bridge/plaza) so
      // plaza‑aprons and roads blend into grass instead of meeting it on a ruled square.
      function tileVar(px, pz) {
        var n = fieldNoise(px * 2.6 + 41.3, pz * 2.6 - 17.9);
        var b = 1 + (n - 0.5) * 0.07;    // +-3.5 % drift
        var h = (n - 0.5) * 0.03;        // +-1.5 % warm/cool drift
        return [b * (1 + h), b, b * (1 - h)];
      }
      function grimeAt(px, pz) {
        var n = fieldNoise(px * 9.7 + 5.1, pz * 9.7 + 27.3);
        return 1 + (n - 0.5) * 0.10;    // +-5 % mottle
      }
      function groundClassOf(c) {
        if (!c) return null;
        if (c.surface === "tex_plaza_slab") return "stone";
        if (c.kind === "road" || c.kind === "lane" || c.kind === "bridge" ||
            c.kind === "timberBridge") return "stone";
        if (c.kind === "meadow" || c.kind === "tallgrass" || c.kind === "turf") return "grass";
        return null;
      }
      function cornerTouchesClass(ctx, cty, cls) {
        for (var dx = -1; dx <= 0; dx++) {
          for (var dy = -1; dy <= 0; dy++) {
            if (groundClassOf(cells[(ctx + dx) + "," + (cty + dy)]) === cls) return true;
          }
        }
        return false;
      }
      var myClass = groundClassOf(t);
      // F0024: per‑tile deterministic variation + grime + softened ground‑class seams
      function topTintAt(px, pz, ctx, cty) {
        var c = [baseRGB[0], baseRGB[1], baseRGB[2]];
        var tv = tileVar(px, pz);
        var gr = grimeAt(px, pz);
        c = [c[0] * tv[0] * gr, c[1] * tv[1] * gr, c[2] * tv[2] * gr];
        if (isGrass) {
          var g = grassTint(px, pz);
          c = [c[0] * g[0], c[1] * g[1], c[2] * g[2]];
          if (cornerTouches(ctx, cty, "road") || cornerTouches(ctx, cty, "lane") ||
              cornerTouchesClass(ctx, cty, "stone")) {
            c = [c[0] * (1 - 0.5) + c[0] * DUST[0] * 0.5,
                 c[1] * (1 - 0.5) + c[1] * DUST[1] * 0.5,
                 c[2] * (1 - 0.5) + c[2] * DUST[2] * 0.5];
          }
        } else if (isRoad) {
          if (cornerTouches(ctx, cty, "meadow") || cornerTouches(ctx, cty, "tallgrass") ||
              cornerTouchesClass(ctx, cty, "grass")) {
            c = [c[0] * (1 - 0.4) + c[0] * GRASSY[0] * 0.4,
                 c[1] * (1 - 0.4) + c[1] * GRASSY[1] * 0.4,
                 c[2] * (1 - 0.4) + c[2] * GRASSY[2] * 0.4];
          }
        } else if (myClass === "stone") {
          if (cornerTouchesClass(ctx, cty, "grass")) {
            c = [c[0] * (1 - 0.4) + c[0] * GRASSY[0] * 0.4,
                 c[1] * (1 - 0.4) + c[1] * GRASSY[1] * 0.4,
                 c[2] * (1 - 0.4) + c[2] * GRASSY[2] * 0.4];
          }
        } else if (myClass === "grass") {
          if (cornerTouchesClass(ctx, cty, "stone")) {
            c = [c[0] * (1 - 0.5) + c[0] * DUST[0] * 0.5,
                 c[1] * (1 - 0.5) + c[1] * DUST[1] * 0.5,
                 c[2] * (1 - 0.5) + c[2] * DUST[2] * 0.5];
          }
        }
        return c;
      }

      // T0131 — in-tile 3x3 rounded embankment: coastal land tiles (not
      // road/lane/bridge) round each water-touching corner/mid down to WET_Y
      // (-0.44, just below the -0.35 water plane); the tile centre and every
      // dry corner/mid stay at h. Wetness includes diagonal water; road,
      // lane and bridge neighbours never count as water. Non-coastal tiles
      // keep the previous flat-top output unchanged.
      var shoreMaskAtData = shoreMaskAt(cells, cols, rows, tx, ty, openSea);
      var embankable = t.kind !== "bridge" && t.kind !== "timberBridge"
        && !(t.kind === "road" && (shoreMaskAtData.N || shoreMaskAtData.S || shoreMaskAtData.W || shoreMaskAtData.E))
        && !(t.kind === "lane" && (shoreMaskAtData.N || shoreMaskAtData.S || shoreMaskAtData.W || shoreMaskAtData.E));
      var mm = embankable ? shoreMaskAt(cells, cols, rows, tx, ty, openSea) : null;
      // T0132: the corner height is SHARED — a grid corner is wet when ANY of
      // the four tiles touching it is water, and every tile touching that
      // corner uses the same wet corner, so the diagonal-only land tile joins
      // the same rounded ring as its neighbours (no tear, notch or floating
      // flat corner at 1x1 water corners).
      var cWet = embankable ? {
        NW: cornerWetAt(cells, cols, rows, tx, ty, openSea),
        NE: cornerWetAt(cells, cols, rows, tx + 1, ty, openSea),
        SW: cornerWetAt(cells, cols, rows, tx, ty + 1, openSea),
        SE: cornerWetAt(cells, cols, rows, tx + 1, ty + 1, openSea)
      } : null;
      var coastal = !!(mm && cWet &&
        (mm.N || mm.S || mm.W || mm.E || cWet.NW || cWet.NE || cWet.SW || cWet.SE));

      // per-tile local sink: positions/colors/normals/uvs + index
      var lpos = [], lcol = [], lnor = [], luv = [], lidx = [];
      function ladd(x, y, z, c, ao, u, v, nx, ny, nz) {
        lpos.push(x, y, z);
        var gx = Math.floor(x * 1000) & 255;
        var gz = Math.floor(z * 1000) & 255;
        var grain = (bayer4(gx, gz) - 0.5) * 0.06;
        var aoDarken = 1.0 - ao * 0.35;
        lcol.push(c[0] * aoDarken + grain, c[1] * aoDarken + grain, c[2] * aoDarken + grain);
        lnor.push(nx == null ? 0 : nx, ny == null ? 0 : ny, nz == null ? 0 : nz);
        luv.push(u, v);
        return lpos.length / 3 - 1;
      }
      function laddRaw(x, y, z, c, u, v, nx, ny, nz) {   // side vertices: c pre-shaded
        lpos.push(x, y, z);
        lcol.push(c[0], c[1], c[2]);
        lnor.push(nx == null ? 0 : nx, ny == null ? 0 : ny, nz == null ? 0 : nz);
        luv.push(u, v);
        return lpos.length / 3 - 1;
      }
      function ltri(a, b, c) { lidx.push(a, b, c); }

      function topShade(y) {
        // T0132: continuous height ramp down the bank — base -> damp earth ->
        // bank stone -> wet stone toe (2 intermediate stops), so the rounded
        // corners read as the same band as the straight banks. The old binary
        // dry/wet colour switch (t = y >= h - 0.001 ? 0 : 1) is gone.
        var dip = h > WET_Y ? WET_Y : h;
        var t = dip < h ? (h - y) / (h - dip) : (y < h ? 1 : 0);
        if (t < 0) t = 0;
        if (t > 1) t = 1;
        var damp = [
          (baseRGB[0] * 0.65 + BANK_WET[0] * 0.35) * 0.88,
          (baseRGB[1] * 0.65 + BANK_WET[1] * 0.35) * 0.88,
          (baseRGB[2] * 0.65 + BANK_WET[2] * 0.35) * 0.88
        ];
        var stops = [
          [0.00, baseRGB], [0.30, damp], [0.65, BANK_WET], [1.00, BANK_TOE]
        ];
        for (var ri = 1; ri < stops.length; ri++) {
          if (t <= stops[ri][0]) {
            var s0 = stops[ri - 1], s1 = stops[ri];
            var u = (t - s0[0]) / (s1[0] - s0[0]);
            return [
              s0[1][0] + (s1[1][0] - s0[1][0]) * u,
              s0[1][1] + (s1[1][1] - s0[1][1]) * u,
              s0[1][2] + (s1[1][2] - s0[1][2]) * u
            ];
          }
        }
        return [BANK_TOE[0], BANK_TOE[1], BANK_TOE[2]];
      }
      function sideShade(y) {
        var t = h > WET_Y ? (h - y) / (h - WET_Y) : (y <= WET_Y ? 1.0 : 0.0);
        if (t < 0.0) t = 0.0;
        if (t > 1.0) t = 1.0;
        return [
          (baseRGB[0] * (1.0 - t) + BANK_WET[0] * t) * 0.85,
          (baseRGB[1] * (1.0 - t) + BANK_WET[1] * t) * 0.85,
          (baseRGB[2] * (1.0 - t) + BANK_WET[2] * t) * 0.85
        ];
      }
      if (coastal) {
        // T0121: coastal grass tops keep the bank ramp (topShade reads
        // baseRGB), so their macro tint is applied once per tile
        if (isGrass) {
          var gT = grassTint(x, z);
          baseRGB = [baseRGB[0] * gT[0], baseRGB[1] * gT[1], baseRGB[2] * gT[2]];
        }
        // T0132 rounded ring: each dry corner keeps one vertex at h; each wet
        // corner is resolved with a 3-point quarter arc (radius CORNER_R in
        // from the corner), all at the one SHARED bank dip height, so every
        // tile touching that corner agrees (no dark wedge / tear). Ring order
        // is the same CCW walk: NW group, W mid, SW group, S mid, SE group,
        // E mid, NE group, N mid.
        var dipY = h > WET_Y ? WET_Y : h;
        var cornerAoT = {
          NW: cornerAO(cells, cols, rows, tx, ty),
          NE: cornerAO(cells, cols, rows, tx + 1, ty),
          SW: cornerAO(cells, cols, rows, tx, ty + 1),
          SE: cornerAO(cells, cols, rows, tx + 1, ty + 1)
        };
        var cornerUvT = { NW: [0, 0], SW: [0, 1], SE: [1, 1], NE: [1, 0] };
        var ringVid = [], ringPos = [];
        var midIdx = {}, cEntryIdx = {}, cExitIdx = {};
        function ringAdd(px, pz, ry, ao, u, v) {
          ringVid.push(ladd(px, ry, pz, topShade(ry), ao, u, v));
          ringPos.push([px, pz]);
          return ringVid.length - 1;
        }
        // one corner: a single vertex when dry, a 3-point rounded arc when wet.
        // enterH = the ring traversal enters this corner along the horizontal
        // edge (H) first, else along the vertical edge (V).
        function cornerGroup(name, X, Z, sx, sz, enterH) {
          var ao = cornerAoT[name], uv = cornerUvT[name];
          if (!cWet[name]) {
            var id0 = ringAdd(X, Z, h, ao, uv[0], uv[1]);
            cEntryIdx[name] = id0; cExitIdx[name] = id0;
            return;
          }
          var H = [X - CORNER_R * sx, Z];   // on the horizontal edge
          var V = [X, Z - CORNER_R * sz];   // on the vertical edge
          var q = CORNER_R * (1 - Math.SQRT1_2);
          var M = [X - q * sx, Z - q * sz]; // the 45 deg arc mid
          var pts = enterH ? [H, M, V] : [V, M, H];
          var first = ringVid.length;
          for (var pi = 0; pi < 3; pi++) ringAdd(pts[pi][0], pts[pi][1], dipY, ao, uv[0], uv[1]);
          cEntryIdx[name] = first; cExitIdx[name] = first + 2;
        }
        cornerGroup('NW', x - half, z - half, -1, -1, true);
        midIdx.W = ringAdd(x - half, z, mm.W ? dipY : h, 0, 0, 0.5);
        cornerGroup('SW', x - half, z + half, -1, 1, false);
        midIdx.S = ringAdd(x, z + half, mm.S ? dipY : h, 0, 0.5, 1);
        cornerGroup('SE', x + half, z + half, 1, 1, true);
        midIdx.E = ringAdd(x + half, z, mm.E ? dipY : h, 0, 1, 0.5);
        cornerGroup('NE', x + half, z - half, 1, -1, false);
        midIdx.N = ringAdd(x, z - half, mm.N ? dipY : h, 0, 0.5, 0);

        // tile centre: always dry, always at h
        var ci = ladd(x, h, z, topShade(h), 0, 0.5, 0.5);
        // top fan, CCW (normal +Y when flat)
        var ringN = ringVid.length;
        for (var k = 0; k < ringN; k++) ltri(ci, ringVid[k], ringVid[(k + 1) % ringN]);
      } else {
        // flat top quad (at tile height y=h): CCW winding, normal +Y.
        // F0024 — the uv corners come from the per-tile deterministic rotation
        // (UV_ROT, hashed off the tile coords), so the tileable surface PNGs
        // break their repeating-grid read while staying 0..1 per tile.
        var rotF24 = UV_ROT[Math.floor(hashPos(tx + 13.7, ty + 91.3) * 4) % 4];
        var cornersTop = [
          [x - half, z - half, tx, ty, rotF24[0][0], rotF24[0][1]],
          [x + half, z - half, tx + 1, ty, rotF24[1][0], rotF24[1][1]],
          [x + half, z + half, tx + 1, ty + 1, rotF24[2][0], rotF24[2][1]],
          [x - half, z + half, tx, ty + 1, rotF24[3][0], rotF24[3][1]]
        ];

        for (var ci = 0; ci < 4; ci++) {
          var ct = cornersTop[ci];
          ladd(ct[0], h, ct[1], topTintAt(ct[0], ct[1], ct[2], ct[3]),
            cornerAO(cells, cols, rows, ct[2], ct[3]), ct[4], ct[5], 0, 1, 0);
        }

        // top quad indices (CCW): 0,3,2 / 0,2,1
        ltri(0, 3, 2);
        ltri(0, 2, 1);
      }

      // T0131 coastal side quads: non-water neighbours lower than h;
      // water sides are skipped - the embankment covers them
      if (coastal) {
        // T0131/T0132 coastal side quads: non-water neighbours lower than h;
        // water sides are skipped - the embankment covers them. The endpoints
        // come from the rounded ring (a dry corner's entry/exit vertex IS the
        // corner; a wet corner's is the arc endpoint on that edge).
        var sideDefs = [
          ['N', mm.N, [cEntryIdx.NW, midIdx.N, cExitIdx.NE], [0, -1]],
          ['S', mm.S, [cEntryIdx.SE, midIdx.S, cExitIdx.SW], [0, 1]],
          ['W', mm.W, [cEntryIdx.SW, midIdx.W, cExitIdx.NW], [-1, 0]],
          ['E', mm.E, [cEntryIdx.NE, midIdx.E, cExitIdx.SE], [1, 0]]
        ];
        for (var si = 0; si < 4; si++) {
          if (sideDefs[si][1]) continue;
          var nh = neighborHeight(cells, cols, rows,
            tx + sideDefs[si][3][0], ty + sideDefs[si][3][1]);
          if (h <= nh + 0.01) continue;
          var bottomY = nh < dipY ? nh : dipY;
          var ids = sideDefs[si][2];
          for (var qi = 0; qi < 2; qi++) {
            var i = ids[qi], j = ids[qi + 1];
            var a = ringVid[i], b = ringVid[j];
            var ax = ringPos[i][0], az = ringPos[i][1];
            var bx = ringPos[j][0], bz = ringPos[j][1];
            var ua = qi * 0.5, ub = (qi + 1) * 0.5;
            var ba = laddRaw(ax, bottomY, az, sideShade(bottomY), ua, 0);
            var bb = laddRaw(bx, bottomY, bz, sideShade(bottomY), ub, 0);
            // top edge at v = 1, bottom at v = 0; outward winding
            ltri(a, b, bb);
            ltri(a, bb, ba);
          }
        }

        // real area-weighted vertex normals (cross product magnitude = 2 x area)
        var nCount = lpos.length / 3;
        var norms = [];
        for (var k = 0; k < nCount; k++) norms.push([0, 0, 0]);
        for (var k = 0; k < lidx.length; k += 3) {
          var a = lidx[k], b = lidx[k + 1], c = lidx[k + 2];
          var ax = lpos[a * 3], ay = lpos[a * 3 + 1], az = lpos[a * 3 + 2];
          var bx = lpos[b * 3], by = lpos[b * 3 + 1], bz = lpos[b * 3 + 2];
          var cx = lpos[c * 3], cy = lpos[c * 3 + 1], cz = lpos[c * 3 + 2];
          var nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
          var ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
          var nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
          norms[a][0] += nx; norms[a][1] += ny; norms[a][2] += nz;
          norms[b][0] += nx; norms[b][1] += ny; norms[b][2] += nz;
          norms[c][0] += nx; norms[c][1] += ny; norms[c][2] += nz;
        }
        for (var k = 0; k < nCount; k++) {
          var n = norms[k];
          var len = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
          lnor[k * 3] = len ? n[0] / len : 0;
          lnor[k * 3 + 1] = len ? n[1] / len : 1;
          lnor[k * 3 + 2] = len ? n[2] / len : 0;
        }
      } else {
        // side quads where a neighbour is lower (cliff faces)
        var sideNormals = [[0,0,-1],[0,0,1],[-1,0,0],[1,0,0]];
        for (var dir = 0; dir < 4; dir++) {
          var nhx = tx + DIRS[dir][0], nhy = ty + DIRS[dir][1];
          var nh = neighborHeight(cells, cols, rows, nhx, nhy);
          if (h <= nh + 0.01) continue;

          var sn = sideNormals[dir];
          var cornersSide;
          if (dir === 0) {      // north (-Z)
            cornersSide = [
              [x - half, h, z - half], [x + half, h, z - half],
              [x + half, nh, z - half], [x - half, nh, z - half]
            ];
          } else if (dir === 1) { // south (+Z)
            cornersSide = [
              [x + half, h, z + half], [x - half, h, z + half],
              [x - half, nh, z + half], [x + half, nh, z + half]
            ];
          } else if (dir === 2) { // west (-X)
            cornersSide = [
              [x - half, h, z + half], [x - half, h, z - half],
              [x - half, nh, z - half], [x - half, nh, z + half]
            ];
          } else {             // east (+X)
            cornersSide = [
              [x + half, h, z - half], [x + half, h, z + half],
              [x + half, nh, z + half], [x + half, nh, z - half]
            ];
          }

          var s = lpos.length / 3;
          var sc = [baseRGB[0] * 0.85, baseRGB[1] * 0.85, baseRGB[2] * 0.85];
          for (var vi = 0; vi < 4; vi++) {
            var cs = cornersSide[vi];
            var u = (vi === 0 || vi === 3) ? 0 : 1;
            var v = (vi < 2) ? 1 : 0;
            laddRaw(cs[0], cs[1], cs[2], sc, u, v, sn[0], sn[1], sn[2]);
          }
          ltri(s, s + 1, s + 2);
          ltri(s, s + 2, s + 3);
        }
      }

      // append this tile's vertices (top + sides) to the merged buffers
      var baseVid = vertIndex;
      for (var k = 0; k < lpos.length / 3; k++) {
        posArr.push(lpos[k * 3], lpos[k * 3 + 1], lpos[k * 3 + 2]);
        colArr.push(lcol[k * 3], lcol[k * 3 + 1], lcol[k * 3 + 2]);
        norArr.push(lnor[k * 3], lnor[k * 3 + 1], lnor[k * 3 + 2]);
        uvArr.push(luv[k * 2], luv[k * 2 + 1]);
        vertIndex++;
      }
      for (var k = 0; k < lidx.length; k++) idxArr.push(baseVid + lidx[k]);
    });

    var posOut = new Float32Array(posArr);
    var colOut = new Float32Array(colArr);
    var norOut = new Float32Array(norArr);
    var uvOut = new Float32Array(uvArr);
    var idxOut = vertIndex > 65535 ? new Uint32Array(idxArr) : new Uint16Array(idxArr);

    return {
      tileCount: landTiles.length,
      verts: posOut.length / 3,
      tris: idxOut.length / 3,
      positions: posOut,
      colors: colOut,
      normals: norOut,
      uvs: uvOut,
      index: idxOut
    };
  }

  GM.groundMesh = groundMesh;

  // =========================================================================
  // T0119 — chamfered & sloped shorelines (Marching-Squares coastal banks).
  // Pure, no THREE: same output contract as groundMesh() plus an (always
  // empty) `rocks` list — the T0132 pass removed the shore scatter.
  // =========================================================================
  var WATER_Y = -0.35;   // SceneWorld.STEP.WATER (replicated; see sceneWorld.js)
  var TOE_DROP = 0.16;  // the bank toe dips this far below the water plane
  var TOE_Y = WATER_Y - TOE_DROP;
  var OUT_MAX = 0.46;   // max toe run past the tile edge (1-tile canals stay gap-free)
  var INSET_CAP = 0.30; // max top-edge inset for tall tiles
  var CHAMFER = 0.24;  // 45 deg chamfer length
  var TOP_DARKEN = 0.92;
  var BANK_WET = [0x5b / 255, 0x64 / 255, 0x72 / 255];  // stone #5b6472
  var BANK_TOE = [0x33 / 255, 0x3b / 255, 0x47 / 255]; // stoneDark #333b47

  function openSeaOfDesc(desc) {
    return !!(desc && desc.areaType === "overworld");
  }

  function isWaterAt(cells, cols, rows, tx, ty, openSea) {
    var t = cells[tx + "," + ty];
    if (t) return t.kind === "water";
    if (!inGrid(tx, ty, cols, rows)) return !!openSea;
    return false;
  }

  function shoreMaskAt(cells, cols, rows, tx, ty, openSea) {
    return {
      N: isWaterAt(cells, cols, rows, tx, ty - 1, openSea),
      S: isWaterAt(cells, cols, rows, tx, ty + 1, openSea),
      W: isWaterAt(cells, cols, rows, tx - 1, ty, openSea),
      E: isWaterAt(cells, cols, rows, tx + 1, ty, openSea),
      NW: isWaterAt(cells, cols, rows, tx - 1, ty - 1, openSea),
      NE: isWaterAt(cells, cols, rows, tx + 1, ty - 1, openSea),
      SW: isWaterAt(cells, cols, rows, tx - 1, ty + 1, openSea),
      SE: isWaterAt(cells, cols, rows, tx + 1, ty + 1, openSea)
    };
  }

  // T0132 — shared grid-corner wetness: corner (cx, cy) is wet when ANY of the
  // four tiles sharing it is water. Every tile touching the corner computes
  // the same value, so the embankment corner height is shared (no seam).
  function cornerWetAt(cells, cols, rows, cx, cy, openSea) {
    return isWaterAt(cells, cols, rows, cx - 1, cy - 1, openSea) ||
           isWaterAt(cells, cols, rows, cx, cy - 1, openSea) ||
           isWaterAt(cells, cols, rows, cx - 1, cy, openSea) ||
           isWaterAt(cells, cols, rows, cx, cy, openSea);
  }

  function isCoastalTileOf(cells, cols, rows, t, openSea) {
    if (!t || t.kind === "water" || t.kind === "bridge" || t.kind === "timberBridge") return false;
    if (!t || typeof t.tx !== "number" || typeof t.ty !== "number") return false;
    var m = shoreMaskAt(cells, cols, rows, t.tx, t.ty, openSea);
    return !!(m.N || m.S || m.W || m.E);
  }

  function isCoastal(desc, t) {
    if (!t || t.kind === "water" || t.kind === "bridge" || t.kind === "timberBridge") return false;
    if (!t || typeof t.tx !== "number" || typeof t.ty !== "number") return false;
    var cells = cellsOf(desc);
    return isCoastalTileOf(cells, desc.cols, desc.rows, t, openSeaOfDesc(desc));
  }

  // one merged "ShoreBanks" geometry for every coastal land tile: chamfered
  // top outline + sloped bank strips (top -> waterline -> toe), bevel strips
  // at convex corners and diagonal wedges at concave corners.
  function shoreBank(desc, opts) {
    var o = opts || {};
    var cols = desc.cols, rows = desc.rows;
    var cells = cellsOf(desc);
    var openSea = openSeaOfDesc(desc);
    var pos = [], col = [], nor = [], uv = [], idx = [];
    var nv = 0;

    function addV(x, y, z, c, u, v) {
      pos.push(x, y, z);
      col.push(c[0], c[1], c[2]);
      nor.push(0, 1, 0);
      uv.push(u, v);
      return nv++;
    }
    function addT(a, b, c) { idx.push(a, b, c); idx.push(a, c, b); }
    function topCol(t) {
      var rgb = hexRgb(t.color) || [1, 1, 1];
      return [rgb[0] * TOP_DARKEN, rgb[1] * TOP_DARKEN, rgb[2] * TOP_DARKEN];
    }
    function uAlong(p, a, b) {
      var dx = b[0] - a[0], dz = b[1] - a[1];
      if (dx === 0 && dz === 0) return 0;
      var tt = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz);
      return Math.max(0, Math.min(1, tt));
    }

    var tiles = (desc.tiles || []).filter(function (t) {
      return isCoastalTileOf(cells, cols, rows, t, openSea);
    });

    tiles.forEach(function (t) {
      var x = t.x, z = t.z, half = 0.5, h = t.height;
      var m = shoreMaskAt(cells, cols, rows, t.tx, t.ty, openSea);
      var tc = topCol(t);

      // top outline: side insets (tall tiles) + 45 deg convex corner cuts
      var c = [[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]];
      var runTotal = h - TOE_Y;
      var inset = 0;
      if (runTotal > OUT_MAX) { inset = runTotal - OUT_MAX; if (inset > INSET_CAP) inset = INSET_CAP; }
      if (m.S) { c[0][1] += inset; c[1][1] += inset; }
      if (m.E) { c[1][0] -= inset; c[2][0] -= inset; }
      if (m.N) { c[2][1] -= inset; c[3][1] -= inset; }
      if (m.W) { c[3][0] += inset; c[0][0] += inset; }
      var pts = [], ptv = [], bevels = [];
      for (var i = 0; i < 4; i++) {
        var p = c[i];
        var convex = (i === 1 && m.S && m.E) || (i === 2 && m.E && m.N) || (i === 3 && m.N && m.W) || (i === 0 && m.W && m.S);
        if (!convex) { pts.push(p); ptv.push(addV(p[0], h, p[1], tc, 0, 0)); continue; }
        var p1, p2, d1, d2;
        if (i === 1) { p1 = [p[0] - CHAMFER, p[1]]; p2 = [p[0], p[1] + CHAMFER]; d1 = 'S'; d2 = 'E'; }
        else if (i === 2) { p1 = [p[0] - CHAMFER, p[1]]; p2 = [p[0], p[1] - CHAMFER]; d1 = 'N'; d2 = 'E'; }
        else if (i === 3) { p1 = [p[0] + CHAMFER, p[1]]; p2 = [p[0], p[1] - CHAMFER]; d1 = 'N'; d2 = 'W'; }
        else { p1 = [p[0] + CHAMFER, p[1]]; p2 = [p[0], p[1] + CHAMFER]; d1 = 'S'; d2 = 'W'; }
        pts.push(p1); pts.push(p2);
        ptv.push(addV(p1[0], h, p1[1], tc, 0, 0));
        ptv.push(addV(p2[0], h, p2[1], tc, 0, 0));
        bevels.push({ p1: p1, p2: p2, d1: d1, d2: d2, i1: ptv[ptv.length - 2], i2: ptv[ptv.length - 1] });
      }
      // top fan (CCW from above)
      for (var fi = 1; fi < ptv.length - 1; fi++) addT(ptv[0], ptv[fi], ptv[fi + 1]);

      // side strips for the water-facing sides
      function sideStrip(dir, A, B, iA, iB) {
        var ox = (dir === 'E') ? OUT_MAX : (dir === 'W') ? -OUT_MAX : 0;
        var oz = (dir === 'S') ? OUT_MAX : (dir === 'N') ? -OUT_MAX : 0;
        var A2 = [A[0] + ox, A[1] + oz, TOE_Y];
        var B2 = [B[0] + ox, B[1] + oz, TOE_Y];
        var tt = (h - WATER_Y) / (h - TOE_Y);
        var Aw = [A[0] + (A2[0] - A[0]) * tt, A[1] + (A2[1] - A[1]) * tt, WATER_Y];
        var Bw = [B[0] + (B2[0] - B[0]) * tt, B[1] + (B2[1] - B[1]) * tt, WATER_Y];
        var iAw = addV(Aw[0], Aw[2], Aw[1], BANK_WET, uAlong(Aw, A, B), 1);
        var iBw = addV(Bw[0], Bw[2], Bw[1], BANK_WET, uAlong(Bw, A, B), 1);
        var iA2 = addV(A2[0], A2[2], A2[1], BANK_TOE, uAlong(A2, A, B), 1);
        var iB2 = addV(B2[0], B2[2], B2[1], BANK_TOE, uAlong(B2, A, B), 1);
        addT(iA, iB, iBw);
        addT(iA, iBw, iAw);
        addT(iAw, iBw, iB2);
        addT(iAw, iB2, iA2);
      }
      if (m.S && ptv.length > 1) sideStrip('S', pts[0], pts[1], ptv[0], ptv[1]);
      if (m.E && ptv.length > 2) sideStrip('E', pts[1], pts[2], ptv[1], ptv[2]);
      if (m.N && ptv.length > 3) sideStrip('N', pts[2], pts[3], ptv[2], ptv[3]);
      if (m.W && ptv.length > 0) sideStrip('W', pts[pts.length - 1], pts[0], ptv[ptv.length - 1], ptv[0]);

      // bevel strips at convex corners (cut segments p1 -> p2)
      bevels.forEach(function (bp) {
        var ox1 = (bp.d1 === 'E') ? OUT_MAX : (bp.d1 === 'W') ? -OUT_MAX : 0;
        var oz1 = (bp.d1 === 'S') ? OUT_MAX : (bp.d1 === 'N') ? -OUT_MAX : 0;
        var ox2 = (bp.d2 === 'E') ? OUT_MAX : (bp.d2 === 'W') ? -OUT_MAX : 0;
        var oz2 = (bp.d2 === 'S') ? OUT_MAX : (bp.d2 === 'N') ? -OUT_MAX : 0;
        var A2 = [bp.p1[0] + ox1, bp.p1[1] + oz1, TOE_Y];
        var B2 = [bp.p2[0] + ox2, bp.p2[1] + oz2, TOE_Y];
        var tt = (h - WATER_Y) / (h - TOE_Y);
        var Aw1 = [bp.p1[0] + (A2[0] - bp.p1[0]) * tt, bp.p1[1] + (A2[1] - bp.p1[1]) * tt, WATER_Y];
        var Bw1 = [bp.p2[0] + (B2[0] - bp.p2[0]) * tt, bp.p2[1] + (B2[1] - bp.p2[1]) * tt, WATER_Y];
        var iAw1 = addV(Aw1[0], Aw1[2], Aw1[1], BANK_WET, uAlong(Aw1, bp.p1, bp.p2), 1);
        var iBw1 = addV(Bw1[0], Bw1[2], Bw1[1], BANK_WET, uAlong(Bw1, bp.p1, bp.p2), 1);
        var iA2 = addV(A2[0], A2[2], A2[1], BANK_TOE, uAlong(A2, bp.p1, bp.p2), 1);
        var iB2 = addV(B2[0], B2[2], B2[1], BANK_TOE, uAlong(B2, bp.p1, bp.p2), 1);
        addT(bp.i1, bp.i2, iBw1);
        addT(bp.i1, iBw1, iAw1);
        addT(iAw1, iBw1, iB2);
        addT(iAw1, iB2, iA2);
      });

      // concave corner wedges (diagonal water, both cardinals land)
      var wedgeInfo = null;
      if (m.NE && !m.E && !m.N) wedgeInfo = { ax: x + half, az: z + half, sz: 1 };
      else if (m.SE && !m.S && !m.E) wedgeInfo = { ax: x + half, az: z - half, sz: -1 };
      else if (m.SW && !m.W && !m.S) wedgeInfo = { ax: x - half, az: z - half, sz: -1 };
      else if (m.NW && !m.W && !m.N) wedgeInfo = { ax: x - half, az: z + half, sz: 1 };
      if (wedgeInfo) {
        var wa = addV(wedgeInfo.ax, h, wedgeInfo.az, tc, 0, 0);
        var w1v = [wedgeInfo.ax + OUT_MAX, wedgeInfo.az, TOE_Y];
        var w2v = [wedgeInfo.ax, wedgeInfo.az + (wedgeInfo.sz > 0 ? OUT_MAX : -OUT_MAX), TOE_Y];
        var w1 = addV(w1v[0], w1v[2], w1v[1], BANK_TOE, 1, 1);
        var w2 = addV(w2v[0], w2v[2], w2v[1], BANK_TOE, 1, 1);
        addT(wa, w1, w2);
      }

      // vertical side quads on non-water sides where the neighbour is lower
      var dirsSide = [['S', 0, 1], ['N', 0, -1], ['E', 1, 0], ['W', -1, 0]];
      for (var di = 0; di < 4; di++) {
        var sdx = dirsSide[di][0], sdy = dirsSide[di][1], sname = dirsSide[di][2];
        if (m[sname]) continue;
        var nh = neighborHeight(cells, cols, rows, t.tx + sdx, t.ty + sdy);
        if (h <= nh + 0.01) continue;
        var sqA, sqB;
        if (sname === 'S') { sqA = [x - half, z + half]; sqB = [x + half, z + half]; }
        else if (sname === 'N') { sqA = [x - half, z - half]; sqB = [x + half, z - half]; }
        else if (sname === 'E') { sqA = [x + half, z - half]; sqB = [x + half, z + half]; }
        else { sqA = [x - half, z - half]; sqB = [x - half, z + half]; }
        var sc = [tc[0] * 0.85, tc[1] * 0.85, tc[2] * 0.85];
        var q0 = addV(sqA[0], h, sqA[1], sc, 0, 0);
        var q1 = addV(sqB[0], h, sqB[1], sc, 1, 0);
        var q2 = addV(sqB[0], nh, sqB[1], sc, 1, 1);
        var q3 = addV(sqA[0], nh, sqA[1], sc, 0, 1);
        addT(q0, q1, q2);
        addT(q0, q2, q3);
      }
    });   // tiles.forEach

    return {
      tileCount: tiles.length,
      verts: pos.length / 3,
      tris: idx.length / 3,
      positions: new Float32Array(pos),
      colors: new Float32Array(col),
      normals: new Float32Array(nor),
      uvs: new Float32Array(uv),
      index: idx.length > 65535 ? new Uint32Array(idx) : new Uint16Array(idx),
      rocks: []   // T0132: the shore rock scatter is removed — always empty
    };
  }

  GM.isCoastal = isCoastal;
  GM.shoreMaskAt = shoreMaskAt;
  GM.cornerWet = cornerWetAt;
  GM.shoreBank = shoreBank;
  GM.WET_Y = WET_Y;   // B0029: exported for smoke tests (embankment dip height)
})((window.RPG = window.RPG || {}));

