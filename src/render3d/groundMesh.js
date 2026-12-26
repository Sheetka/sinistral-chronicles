(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  var GM = RPG.Render3D.GroundMesh = RPG.Render3D.GroundMesh || {};

  var BASE_Y = -1.2;   // SceneWorld.BASE_Y — columns start here
  var DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];   // N,S,W,E offsets

  function cellsOf(desc) {
    var m = {};
    var tiles = desc.tiles || [];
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
    return !!t && t.kind !== "water" && !t.seaCrag ? t.height : BASE_Y;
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
    var landTiles = (desc.tiles || []).filter(function (t) { return t.kind !== "water" && !t.seaCrag; });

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

      // top quad (at tile height y=h): CCW winding, normal +Y
      var half = 0.5;
      var cornersTop = [
        [x - half, z - half, tx, ty],
        [x + half, z - half, tx + 1, ty],
        [x + half, z + half, tx + 1, ty + 1],
        [x - half, z + half, tx, ty + 1]
      ];

      for (var ci = 0; ci < 4; ci++) {
        var cx = cornersTop[ci][0], cz = cornersTop[ci][1];
        var ctx = cornersTop[ci][2], cty = cornersTop[ci][3];

        posArr.push(cx, h, cz);
        norArr.push(0, 1, 0);

        // baked AO at this corner
        var ao = cornerAO(cells, cols, rows, ctx, cty);
        // grain: per-vertex Bayer dither
        var gx = Math.floor(cx * 1000) & 255;
        var gz = Math.floor(cz * 1000) & 255;
        var grain = (bayer4(gx, gz) - 0.5) * 0.06;

        var aoDarken = 1.0 - ao * 0.35;
        colArr.push(baseRGB[0] * aoDarken + grain);
        colArr.push(baseRGB[1] * aoDarken + grain);
        colArr.push(baseRGB[2] * aoDarken + grain);

        vertIndex++;
      }

      // top quad indices (CCW): 0,3,2 / 0,2,1
      var v = vertIndex - 4;
      idxArr.push(v, v + 3, v + 2);
      idxArr.push(v, v + 2, v + 1);

      // top UVs — 0..1 across each tile so a tileable surface texture sits
      // flush on the terrace (u across +X, v across +Z)
      uvArr.push(0, 0, 1, 0, 1, 1, 0, 1);

      // side quads where a neighbour is lower (cliff faces)
      var sideNormals = [[0,0,-1],[0,0,1],[-1,0,0],[1,0,0]];
      for (var dir = 0; dir < 4; dir++) {
        var nx = tx + DIRS[dir][0], ny = ty + DIRS[dir][1];
        var nh = neighborHeight(cells, cols, rows, nx, ny);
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

        var s = vertIndex;
        for (var vi = 0; vi < 4; vi++) {
          posArr.push(cornersSide[vi][0], cornersSide[vi][1], cornersSide[vi][2]);
          norArr.push(sn[0], sn[1], sn[2]);
          colArr.push(baseRGB[0] * 0.85);
          colArr.push(baseRGB[1] * 0.85);
          colArr.push(baseRGB[2] * 0.85);
          // side UV: u across the edge (0..1), v from base (0) to top (1)
          var u = (vi === 0 || vi === 3) ? 0 : 1;
          var v = (vi < 2) ? 1 : 0;
          uvArr.push(u, v);
          vertIndex++;
        }
        idxArr.push(s, s + 1, s + 2);
        idxArr.push(s, s + 2, s + 3);
      }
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
})((window.RPG = window.RPG || {}));

