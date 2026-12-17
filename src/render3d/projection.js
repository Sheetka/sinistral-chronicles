(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · PROJECTION (E35, D121/D122/D131) — the two locked orthographic
  // cameras + the pure math around them. Headless-safe: plain numbers only
  // (no THREE types), so the same functions run in Node and in the page — and
  // the hit-test inverse (D88) can be asserted without a browser.
  //
  //  - BUFFER        the low-res render buffer (D122): 480 x 230 — exactly
  //                  half the 960 x 460 logical stage both 2D renderers draw
  //                  in (battleCanvas.js:18, worldCanvas.js:86), so the game
  //                  shows it x2 nearest.
  //  - CAMERAS       the two locked presets (D121, the camera never orbits):
  //      battle · a side ortho "diorama", 22 deg down-tilt, no yaw. viewHeight
  //               8.8 units so a 1.55-unit hero spans ~40 buffer px = 80
  //               logical px ~ the shipped 66x78 battle PNG.
  //      world  · the 3/4 top-down ortho at **55 deg** down-tilt (D136 — the
  //               2D map used 73 deg; still strictly orthographic, D137). The
  //               viewHeight is derived from the REAL game zoom: the 2D
  //               instance camera draws a 40-unit tile at zoom 1.08 = 43.2
  //               logical px = 21.6 buffer px -> 230 / 21.6 = **10.65 units**
  //               -> ~22 x 13 tiles visible (the 2D view shows ~22 x 11).
  //  - WORLD_HERO_SCALE the world scene scales the 1.55-unit rig by **1.3**
  //               (D136) -> 2.015 units -> ~25 buffer px = ~50 logical px tall
  //               beside the shipped 48x60 world PNG. Battle size unchanged.
  //  - basis()          camera right / up / forward in world space
  //  - orthoBounds()    the six ortho planes for a w x h buffer
  //  - cameraPosition() target + toCam * distance
  //  - project()        world point -> buffer pixel (x right, y down)
  //  - unprojectGround() buffer pixel -> world point on the y = planeY plane
  //  - tileCenter()     tile (col, row) of a cols x rows grid -> world [x, 0, z]
  // =========================================================================

  var BUFFER = Object.freeze({ width: 480, height: 230 });
  var NEAR = 0.5;
  var FAR = 40;

  var CAMERAS = Object.freeze({
    battle: Object.freeze({ yawDeg: 0, pitchDeg: 22, viewHeight: 8.8, target: Object.freeze([0, 0.8, 0]), distance: 14 }),
    world: Object.freeze({ yawDeg: 0, pitchDeg: 55, viewHeight: 10.65, target: Object.freeze([0, 0, 0]), distance: 14 })
  });

  var WORLD_HERO_SCALE = 1.3;

  function rad(deg) { return (deg || 0) * Math.PI / 180; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }
  function normalize(v) {
    var len = Math.sqrt(dot(v, v)) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }

  // Camera axes in world space for a { yawDeg, pitchDeg } preset:
  //   toCam   unit vector from the target toward the camera
  //   forward the view direction (toCam negated) — the ortho ray direction
  //   right   screen-right in world space ([cos yaw, 0, -sin yaw])
  //   up      screen-up in world space
  function basis(cam) {
    var yaw = rad(cam.yawDeg), pitch = rad(cam.pitchDeg);
    var toCam = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    var forward = [-toCam[0], -toCam[1], -toCam[2]];
    var right = [Math.cos(yaw), 0, -Math.sin(yaw)];
    var up = normalize(cross(right, forward));
    return { toCam: toCam, forward: forward, right: right, up: up };
  }

  // The ortho planes for a buffer of buffer.width x buffer.height — feed this
  // straight into THREE.OrthographicCamera(left, right, top, bottom, near, far).
  function orthoBounds(cam, buffer) {
    var b = buffer || BUFFER;
    var halfH = (cam.viewHeight || 8) * 0.5;
    var halfW = halfH * (b.width / b.height);
    return { left: -halfW, right: halfW, top: halfH, bottom: -halfH, near: NEAR, far: FAR };
  }

  function cameraPosition(cam) {
    var bs = basis(cam), t = cam.target || [0, 0, 0], d = cam.distance || 14;
    return [t[0] + bs.toCam[0] * d, t[1] + bs.toCam[1] * d, t[2] + bs.toCam[2] * d];
  }

  // World point [x, y, z] -> buffer pixel { x, y } (y grows downward).
  function project(p, cam, buffer) {
    var b = buffer || BUFFER, bs = basis(cam), t = cam.target || [0, 0, 0];
    var v = [p[0] - t[0], p[1] - t[1], p[2] - t[2]];
    var sx = dot(v, bs.right), sy = dot(v, bs.up);
    var halfH = cam.viewHeight * 0.5, halfW = halfH * (b.width / b.height);
    return {
      x: (sx / halfW * 0.5 + 0.5) * b.width,
      y: (0.5 - sy / halfH * 0.5) * b.height
    };
  }

  // Buffer pixel -> the world point where that ortho ray crosses the
  // y = planeY plane (default y = 0, the tile floor). null when the camera
  // looks perfectly horizontal (no ground intersection).
  function unprojectGround(px, py, cam, buffer, planeY) {
    var b = buffer || BUFFER, bs = basis(cam);
    var halfH = cam.viewHeight * 0.5, halfW = halfH * (b.width / b.height);
    var u = (px / b.width - 0.5) * 2 * halfW;   // camera-right offset (world units)
    var v = (0.5 - py / b.height) * 2 * halfH;  // camera-up offset (world units)
    var o = cameraPosition(cam);
    var org = [
      o[0] + bs.right[0] * u + bs.up[0] * v,
      o[1] + bs.right[1] * u + bs.up[1] * v,
      o[2] + bs.right[2] * u + bs.up[2] * v
    ];
    var y = planeY === undefined ? 0 : planeY;
    if (Math.abs(bs.forward[1]) < 1e-6) return null;
    var k = (y - org[1]) / bs.forward[1];
    return [org[0] + bs.forward[0] * k, y, org[2] + bs.forward[2] * k];
  }

  // Tile (col, row) of a cols x rows grid, 1 tile = 1 unit (bible §14.1),
  // centred on the origin -> the tile's ground centre [x, 0, z].
  function tileCenter(col, row, cols, rows, tile) {
    var t = tile === undefined ? 1 : tile;
    return [
      (col - (cols - 1) * 0.5) * t,
      0,
      (row - (rows - 1) * 0.5) * t
    ];
  }

  RPG.Render3D.Projection = {
    BUFFER: BUFFER,
    NEAR: NEAR,
    FAR: FAR,
    CAMERAS: CAMERAS,
    WORLD_HERO_SCALE: WORLD_HERO_SCALE,
    basis: basis,
    orthoBounds: orthoBounds,
    cameraPosition: cameraPosition,
    project: project,
    unprojectGround: unprojectGround,
    tileCenter: tileCenter
  };
})((window.RPG = window.RPG || {}));

