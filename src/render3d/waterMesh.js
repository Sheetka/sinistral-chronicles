(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · WATER MESH (E69, D222 · D210) — PURE & headless-safe: no
  // THREE, no DOM. Builds the merged water surface the E69 water shader draws
  // and the merged sea-apron mesh (D210's four bands → one draw call).
  //
  //  - shoreField(desc)   BFS over the `~` tiles: the tile distance to the
  //      nearest land (0 = touches land, higher = further out to sea). A tile
  //      outside the grid counts as open sea, so the map's own rim never gets
  //      a false foam line. Water that no land touches gets SHORE_DEEP.
  //  - waterMesh(desc)    ONE quad per `~` tile at the tile's own height
  //      (STEP.WATER, −0.35 u) with a per-vertex `aShore` attribute: 0 at the
  //      shore corner → 1 out in the open sea (replaces the per-tile depth
  //      colour pick — the shader does it now, D222).
  //  - apronMesh(desc)    SceneWorld.seaBands(desc) merged into one
  //      vertex-coloured geometry (unlit), so the apron is one draw call.
  //
  // Outputs are plain typed arrays: { positions, shores, colors, index,
  // verts, tris, ... } — the thin THREE layer (world3d.js) only wraps them.
  // =========================================================================

  var WM = RPG.Render3D.WaterMesh = RPG.Render3D.WaterMesh || {};

  var SHORE_DEEP = 4;    // tiles from the shore where aShore reaches 1 (open sea)
  var DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function cellsOf(desc) {
    var m = {};
    var tiles = desc.tiles || [];
    for (var i = 0; i < tiles.length; i++) m[tiles[i].tx + "," + tiles[i].ty] = tiles[i];
    return m;
  }
  function inGrid(tx, ty, cols, rows) { return tx >= 0 && ty >= 0 && tx < cols && ty < rows; }
  // T0089 — a `=` tile flagged `overWater` (the Elcid canal bridges) IS water for
  // this module: the canal flows beneath the arched deck, so the BFS field and
  // the emitted quads both treat it as wet. Maps without the flag (everything
  // except the Elcid crossings) behave exactly as before.
  function isWater(cells, tx, ty, cols, rows) {
    if (!inGrid(tx, ty, cols, rows)) return true;   // outside the grid = open sea
    var t = cells[tx + "," + ty];
    return !!t && (t.kind === "water" || t.overWater === true);
  }
  function isLand(cells, tx, ty, cols, rows) {
    if (!inGrid(tx, ty, cols, rows)) return false;
    var t = cells[tx + "," + ty];
    return !!t && t.kind !== "water" && t.overWater !== true;
  }

  // the BFS shore field: { cols, rows, dist: { "tx,ty": n } (water only),
  // tiles: number of water tiles, max: the deepest distance found }
  function shoreField(desc) {
    var cols = desc.cols, rows = desc.rows, cells = cellsOf(desc);
    var dist = {}, queue = [], max = 0;
    (desc.tiles || []).forEach(function (t) {
      if (t.kind !== "water") return;
      var near = false;
      for (var d = 0; d < DIRS.length && !near; d++) {
        if (isLand(cells, t.tx + DIRS[d][0], t.ty + DIRS[d][1], cols, rows)) near = true;
      }
      var k = t.tx + "," + t.ty;
      if (near) { dist[k] = 0; queue.push(t); }
      else dist[k] = -1;
    });
    for (var h = 0; h < queue.length; h++) {
      var c = queue[h], cd = dist[c.tx + "," + c.ty];
      for (var j = 0; j < DIRS.length; j++) {
        var nx = c.tx + DIRS[j][0], ny = c.ty + DIRS[j][1];
        if (!isWater(cells, nx, ny, cols, rows)) continue;
        var nk = nx + "," + ny;
        if (dist[nk] !== -1) continue;
        dist[nk] = cd + 1;
        if (cd + 1 > max) max = cd + 1;
        queue.push({ tx: nx, ty: ny });
      }
    }
    // water no land reaches (a map that is all sea) → deepest, no foam line
    for (var k in dist) if (dist[k] === -1) dist[k] = SHORE_DEEP;
    return { cols: cols, rows: rows, dist: dist, tiles: Object.keys(dist).length, max: max };
  }

  // the corner's shore measure in tiles: the minimum over the (up to) four
  // tiles that meet at that corner — land = 0, a water tile with BFS distance
  // d = d + 1. The min is what lets the foam line wrap a shore corner.
  function cornerMeasure(cells, field, cx, cy) {
    var m = SHORE_DEEP + 1;
    for (var dx = -1; dx <= 0; dx++) {
      for (var dy = -1; dy <= 0; dy++) {
        var tx = cx + dx, ty = cy + dy;
        var v;
        if (isLand(cells, tx, ty, field.cols, field.rows)) v = 0;
        else {
          var d = field.dist[tx + "," + ty];
          v = (d === undefined ? SHORE_DEEP : d) + 1;
        }
        if (v < m) m = v;
      }
    }
    return m;
  }

  // ONE quad per water tile (4 verts, 6 indices), y = the tile's own height,
  // `aShore` = clamp(corner tiles / SHORE_DEEP, 0, 1). T0089 — the flagged
  // canal-bridge tiles join the mesh at the water level of the water they span
  // (their own `height` is the walk plane, NOT the surface), so the canal reads
  // as one continuous sheet under the arched decks.
  function waterMesh(desc) {
    var cols = desc.cols, rows = desc.rows, cells = cellsOf(desc);
    var field = shoreField(desc);
    var AROUND = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]];
    // a multi-tile crossing spans the channel completely, so an interior deck
    // tile has no direct water neighbour — walk the flagged deck tiles (BFS,
    // depth-capped) out to the first real water tile and take its level.
    function spannedWaterY(t) {
      var seenW = {}, queueW = [{ x: t.tx, y: t.ty, d: 0 }];
      seenW[t.tx + "," + t.ty] = true;
      while (queueW.length) {
        var qw = queueW.shift();
        for (var d = 0; d < AROUND.length; d++) {
          var nx = qw.x + AROUND[d][0], ny = qw.y + AROUND[d][1], nk = nx + "," + ny;
          if (seenW[nk]) continue;
          seenW[nk] = true;
          var n = cells[nk];
          if (!n) continue;
          if (n.kind === "water") return n.height;
          if (n.overWater === true && qw.d < 6) queueW.push({ x: nx, y: ny, d: qw.d + 1 });
        }
      }
      return null;   // a bridge tile that spans nothing emits no quad
    }
    var quads = [], bridgeCount = 0;
    (desc.tiles || []).forEach(function (t) {
      var y;
      if (t.kind === "water") y = t.height;
      else if (t.overWater === true) { y = spannedWaterY(t); if (y !== null) bridgeCount++; }
      else return;
      if (y === null || typeof y !== "number" || !isFinite(y)) return;
      quads.push({ t: t, y: y });
    });
    var n = quads.length;
    var positions = new Float32Array(n * 12);
    var shores = new Float32Array(n * 4);
    var index = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6);
    // T0119/B0011: extend each water quad outward by ~0.5 u on sides that face land,
    // so the water surface covers the submerged bank trough inside the land tile.
    var EXTEND = 0.5;
    for (var i = 0; i < n; i++) {
      var t = quads[i].t, y = quads[i].y;
      var tx = t.tx, ty = t.ty;
      var isLand = function (dx, dy) {
        var nx = tx + dx, ny = ty + dy;
        if (!inGrid(nx, ny, cols, rows)) return false;
        var ncell = cells[nx + "," + ny];
        return !!ncell && ncell.kind !== "water" && ncell.overWater !== true;
      };
      var x0 = t.x - 0.5, x1 = t.x + 0.5, z0 = t.z - 0.5, z1 = t.z + 0.5;
      if (isLand(-1, 0)) x0 -= EXTEND;
      if (isLand(1, 0)) x1 += EXTEND;
      if (isLand(0, -1)) z0 -= EXTEND;
      if (isLand(0, 1)) z1 += EXTEND;
      var p = i * 12;
      // a (x0,z0) · b (x1,z0) · c (x1,z1) · d (x0,z1); winding a, d, c / a, c, b = +Y
      positions[p] = x0; positions[p + 1] = y; positions[p + 2] = z0;
      positions[p + 3] = x1; positions[p + 4] = y; positions[p + 5] = z0;
      positions[p + 6] = x1; positions[p + 7] = y; positions[p + 8] = z1;
      positions[p + 9] = x0; positions[p + 10] = y; positions[p + 11] = z1;
      var s = i * 4;
      shores[s] = Math.min(1, cornerMeasure(cells, field, t.tx, t.ty) / SHORE_DEEP);
      shores[s + 1] = Math.min(1, cornerMeasure(cells, field, t.tx + 1, t.ty) / SHORE_DEEP);
      shores[s + 2] = Math.min(1, cornerMeasure(cells, field, t.tx + 1, t.ty + 1) / SHORE_DEEP);
      shores[s + 3] = Math.min(1, cornerMeasure(cells, field, t.tx, t.ty + 1) / SHORE_DEEP);
      var q = i * 6, v = i * 4;
      index[q] = v; index[q + 1] = v + 3; index[q + 2] = v + 2;
      index[q + 3] = v; index[q + 4] = v + 2; index[q + 5] = v + 1;
    }
    return {
      tileCount: n, verts: n * 4, tris: n * 2,
      positions: positions, shores: shores, index: index,
      field: field, shoreDeep: SHORE_DEEP,
      bridgeCount: bridgeCount   // T0089: quads emitted beneath canal-bridge decks
    };
  }

  // the D210 sea apron merged: 4 nested squares, one quad each, vertex-coloured
  // (an unlit MeshBasicMaterial with vertexColors). Needs SceneWorld.seaBands.
  // B0029: the outermost band now spans 2x SEA.REACH (1040 u wide), far past
  // the camera far plane in all directions, so the apron dissolves into the
  // horizon fog instead of showing a hard rectangular cutoff.
  function apronMesh(desc) {
    var SW = RPG.Render3D.SceneWorld, Pal = RPG.Render3D.Palette;
    var bands = SW && SW.seaBands ? SW.seaBands(desc) : [];
    var n = bands.length;
    var positions = new Float32Array(n * 12);
    var colors = new Float32Array(n * 12);
    var index = new Uint16Array(n * 6);
    var skyHex = (SW && SW.skyColor) ? SW.skyColor(desc) : null;
    for (var i = 0; i < n; i++) {
      var b = bands[i], h = b.size * 0.5, y = b.y;
      var p = i * 12;
      positions[p] = -h; positions[p + 1] = y; positions[p + 2] = -h;
      positions[p + 3] = h; positions[p + 4] = y; positions[p + 5] = -h;
      positions[p + 6] = h; positions[p + 7] = y; positions[p + 8] = h;
      positions[p + 9] = -h; positions[p + 10] = y; positions[p + 11] = h;
      var cHex = b.color;
      // blend the outermost band toward the sky tone so it melts into the backdrop
      if (i === n - 1 && skyHex) {
        cHex = Pal.mix(cHex, skyHex, 0.5);
      }
      var c = Pal.parse(cHex);
      for (var k = 0; k < 4; k++) {
        colors[p + k * 3] = c.r / 255;
        colors[p + k * 3 + 1] = c.g / 255;
        colors[p + k * 3 + 2] = c.b / 255;
      }
      var q = i * 6, v = i * 4;
      index[q] = v; index[q + 1] = v + 3; index[q + 2] = v + 2;
      index[q + 3] = v; index[q + 4] = v + 2; index[q + 5] = v + 1;
    }
    return {
      bands: n, verts: n * 4, tris: n * 2,
      positions: positions, colors: colors, index: index, bandInfo: bands
    };
  }

  WM.SHORE_DEEP = SHORE_DEEP;
  WM.shoreField = shoreField;
  WM.waterMesh = waterMesh;
  WM.apronMesh = apronMesh;
})((window.RPG = window.RPG || {}));
