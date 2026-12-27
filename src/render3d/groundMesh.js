(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  var GM = RPG.Render3D.GroundMesh = RPG.Render3D.GroundMesh || {};

  var BASE_Y = -1.2;   // SceneWorld.BASE_Y — columns start here
  var DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];   // N,S,W,E offsets
  var WET_Y = -0.44;   // T0131: in-tile embankment dip, just below the -0.35 water plane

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

  // 4x4 Bayer matrix (D164) for grain dither
  var BAYER4 = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];
  function bayer4(x, y) { return BAYER4[(y & 3) * 4 + (x & 3)] / 15.0; }

  function hexRgb(hex) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex));
    if (!m) return [1, 1, 1];
    return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255];
  }

  // neighbour height (BASE_Y for outside / water)
  function neighborHeight(cells, cols, rows, tx, ty) {
    if (!inGrid(tx, ty, cols, rows)) return BASE_Y;
    var t = cells[tx + "," + ty];
    return !!t && t.kind !== "water" ? t.height : BASE_Y;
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

      // T0131 — in-tile 3x3 rounded embankment: coastal land tiles (not
      // road/lane/bridge) round each water-touching corner/mid down to WET_Y
      // (-0.44, just below the -0.35 water plane); the tile centre and every
      // dry corner/mid stay at h. Wetness includes diagonal water; road,
      // lane and bridge neighbours never count as water. Non-coastal tiles
      // keep the previous flat-top output unchanged.
      var embankable = t.kind !== "road" && t.kind !== "lane"
        && t.kind !== "bridge" && t.kind !== "timberBridge";
      var mm = embankable ? shoreMaskAt(cells, cols, rows, tx, ty, openSea) : null;
      var coastal = !!(mm && (mm.N || mm.S || mm.W || mm.E));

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
        // height blend: dry top (y == h) keeps the base colour, dipped wet
        // corners/mids read the stone bank colour; anything in between lerps.
        var t = y >= h - 0.001 ? 0.0 : 1.0;
        return [
          baseRGB[0] * (1.0 - t) + BANK_WET[0] * t,
          baseRGB[1] * (1.0 - t) + BANK_WET[1] * t,
          baseRGB[2] * (1.0 - t) + BANK_WET[2] * t
        ];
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
        // 3x3 ring around the centre, CCW: NW, W, SW, S, SE, E, NE, N
        var ringPos = [
          [x - half, z - half], [x - half, z], [x - half, z + half],
          [x, z + half], [x + half, z + half], [x + half, z],
          [x + half, z - half], [x, z - half]
        ];
        var ringWet = [
          mm.N || mm.W || mm.NW, mm.W,
          mm.S || mm.W || mm.SW, mm.S,
          mm.S || mm.E || mm.SE, mm.E,
          mm.N || mm.E || mm.NE, mm.N
        ];
        var ringUv = [
          [0, 0], [0, 0.5], [0, 1], [0.5, 1],
          [1, 1], [1, 0.5], [1, 0], [0.5, 0]
        ];
        var ringAo = [
          cornerAO(cells, cols, rows, tx, ty),        // NW corner
          0,                                           // W mid
          cornerAO(cells, cols, rows, tx, ty + 1),     // SW corner
          0,                                           // S mid
          cornerAO(cells, cols, rows, tx + 1, ty + 1), // SE corner
          0,                                           // E mid
          cornerAO(cells, cols, rows, tx + 1, ty),     // NE corner
          0                                            // N mid
        ];
        var dipY = h > WET_Y ? WET_Y : h;

        // tile centre: always dry, always at h
        var ci = ladd(x, h, z, topShade(h), 0, 0.5, 0.5);
        var ringVid = [];
        for (var k = 0; k < 8; k++) {
          var ry = ringWet[k] ? dipY : h;
          ringVid.push(ladd(ringPos[k][0], ry, ringPos[k][1],
            topShade(ry), ringAo[k], ringUv[k][0], ringUv[k][1]));
        }
        // top fan, CCW (normal +Y when flat)
        for (var k = 0; k < 8; k++) ltri(ci, ringVid[k], ringVid[(k + 1) % 8]);
      } else {
        // flat top quad (at tile height y=h): CCW winding, normal +Y
        var cornersTop = [
          [x - half, z - half, tx, ty, 0, 0],
          [x + half, z - half, tx + 1, ty, 1, 0],
          [x + half, z + half, tx + 1, ty + 1, 1, 1],
          [x - half, z + half, tx, ty + 1, 0, 1]
        ];

        for (var ci = 0; ci < 4; ci++) {
          var ct = cornersTop[ci];
          ladd(ct[0], h, ct[1], baseRGB,
            cornerAO(cells, cols, rows, ct[2], ct[3]), ct[4], ct[5], 0, 1, 0);
        }

        // top quad indices (CCW): 0,3,2 / 0,2,1
        ltri(0, 3, 2);
        ltri(0, 2, 1);
      }

      // T0131 coastal side quads: non-water neighbours lower than h;
      // water sides are skipped - the embankment / ShoreBanks cover them
      if (coastal) {
        var sideDefs = [
          ['N', mm.N, [0, 7, 6], [0, -1]],
          ['S', mm.S, [4, 3, 2], [0, 1]],
          ['W', mm.W, [2, 1, 0], [-1, 0]],
          ['E', mm.E, [6, 5, 4], [1, 0]]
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
            var ua = ringUv[i][0], ub = ringUv[j][0];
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
  // Pure, no THREE: same output contract as groundMesh() (positions/colors/
  // normals/uvs/index) plus a deterministic `rocks` scatter list.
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
    if (!inGrid(tx, ty, cols, rows)) return !!openSea;
    var t = cells[tx + "," + ty];
    return !!(t && t.kind === "water");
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
      rocks: rockScatter(desc, o)
    };
  }

  // deterministic small coastal rocks/reeds (optional T0119 AC)
  function rockScatter(desc, opts) {
    var cells = cellsOf(desc);
    var openSea = openSeaOfDesc(desc);
    var out = [];
    (desc.tiles || []).forEach(function (t) {
      if (!isCoastalTileOf(cells, desc.cols, desc.rows, t, openSea)) return;
      var s = hashPos(t.x * 1.7 + 7, t.z * 1.3 + 14);
      if (s < 0.35) {
        out.push({
          kind: "rock",
          x: t.x + (hashPos(t.x + 1, t.z + 2) - 0.5) * 0.6,
          z: t.z + (hashPos(t.x + 2, t.z + 1) - 0.5) * 0.6,
          y: t.height - 0.15,
          rotY: Math.floor(hashPos(t.x + 3, t.z + 4) * 6),
          scale: 0.5 + (hashPos(t.x + 4, t.z + 5) - 0.5) * 0.5
        });
      }
    });
    return out;
  }

  GM.isCoastal = isCoastal;
  GM.shoreMaskAt = shoreMaskAt;
  GM.shoreBank = shoreBank;
})((window.RPG = window.RPG || {}));

