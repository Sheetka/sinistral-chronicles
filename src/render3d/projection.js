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
  // E35-L1 pass 2 (D142): the CRISP render target — the game's own 960 x 460
  // logical stage drawn 1:1 (retires the 480 x 230 chunky buffer as the look's
  // source; the pixel charm comes from the palette ramps, the toon bands and
  // the 1 px ink outline instead). BUFFER stays for the shipped 2D stage size.
  var STAGE = Object.freeze({ width: 960, height: 460 });
  var NEAR = 0.5;
  var FAR = 60;

  // The two ORTHO presets are the shipped lock (D121 / D136-D137). The two
  // DIORAMA presets are the E35-L1 pass 2 proposal (D141 / D144, pending
  // sign-off): the same locked cameras — never orbits — but a 3/4 yaw and a
  // PERSPECTIVE lens, so the ground recedes and the scene reads as a diorama.
  // A preset with `fovDeg` is perspective; without it, orthographic.
  // D146 ("Over the Shoulder"): the BATTLE lens drops to a low, tight shoulder
  // view — yaw -18 (still behind the hero line, D145), pitch 17, fov 38,
  // distance 16, target [1.80, 0.19, 0.68] — so the party reads big in the near
  // foreground (bottom-left) and the foe line recedes to the far top-right.
  // D158 (answered 2026-12-18): the world diorama's pitch drops 52 -> **45**
  // so cliffs, buildings, trees and heroes read as true 2.5D (E35-L4), and
  // (amended 2026-12-18, user review of the layer-A sheet) its yaw turns
  // 30 -> **0** — straight on, left-right symmetric, the most map-like: the
  // +30 diagonal read as the wrong side of the island. Measured on the real
  // slots (battle3d.js, STAGE
  // 960 x 460): heroes ~91 px tall with feet at y 342, centroid x ~370; foes
  // 44-50 px tall at y 170-190; every hero view-forward dot 0.89-0.96.
  // D210 ("Open Sea", 2026-12-18): the world lens pulls back 20 -> **26** so the
  // island sits in open sea with room around the party (fov 30, pitch 45 and yaw 0
  // unchanged).
  // D253 ("Breathing Room", 2026-12-19 — picked on the docs/samples/e79-breathing-room.html
  // sheet, wired in the E79 lens pass): the world takes its breathing room from the
  // distance — pitch 45 -> **40**, distance 26 -> **32** (+23 %), fov stays **30** and
  // yaw **0**. The renderer aims World3D.AHEAD (1.5 u) north of the leader so the
  // leader reads lower-centre, and World3D.softClampTarget holds the frame near the shore.
  // D212 ("Straight Horizon", 2026-12-18 — supersedes the D146 -18 shoulder yaw):
  // the BATTLE lens goes FRONT-ON — yaw 0 — so the slab's far edge (z -8) reads
  // as a straight horizontal line at BOTH corners, pixel-identical left and
  // right. The slab is 40 tiles wide since v0.8.15-alpha.009 ("Wide Floor",
  // battle3d.js SLAB.cols), so those corners run off both stage edges at rest
  // and at the widest sway, i.e. one straight horizon line edge to edge.
  // D263 ("Front Rank", 2026-12-19 — the user's straight-on rear-facing JRPG
  // view, Lufia II style; supersedes the "Stage Left" diagonal formation and
  // retunes D212's numbers): the battle lens sits LOWER and CLOSER to the party
  // row and opens up a touch — yaw **0**, pitch **23 -> 20**, fov **36 -> 40**,
  // distance **16 -> 12.5**, target **[0, 0.45, 0] -> [0, 0.5, 1.5]** (the
  // camera drops from y 6.70 to 4.78 and the target moves 1.5 u toward the
  // party). Measured on STAGE 960 x 460: the far edge (z -8) still sits in the
  // upper third at y **148.68**, x -105..1065 (still past both stage edges at
  // the widest sway); the party row (battle3d.js HERO_SLOTS) stands across the
  // lower foreground a step LEFT of centre at x **256..589** (row mid 422.5),
  // feet y **326 (even slots) / 344 (odd)**, ~93-98 px tall with backs to the
  // lens, leaning diagonally at the foes (28.7 deg / 21.3 / 15.6 / 7.8 / 0.6 off
  // straight-away, left -> right); the foe rank (ENEMY_SLOTS, index 1 = centre)
  // stands a step RIGHT of centre at x **429 / 539 / 654** (111-115 px apart —
  // clear of the 96 px nameplates), feet y 166..174, ~51-53 px tall, each foe
  // mesh turned toward the party's centre (3.6 deg / -14.9 / -32.5); the boss
  // (BOSS_SLOT) stands centre-back at x 536, head y 98.
  var CAMERAS = Object.freeze({
    battle: Object.freeze({ yawDeg: 0, pitchDeg: 22, viewHeight: 8.8, target: Object.freeze([0, 0.8, 0]), distance: 14 }),
    world: Object.freeze({ yawDeg: 0, pitchDeg: 55, viewHeight: 10.65, target: Object.freeze([0, 0, 0]), distance: 14 }),
    battleDiorama: Object.freeze({ yawDeg: 0, pitchDeg: 20, fovDeg: 40, distance: 12.5, target: Object.freeze([0, 0.5, 1.5]) }),
    worldDiorama: Object.freeze({ yawDeg: 0, pitchDeg: 40, fovDeg: 30, distance: 42, target: Object.freeze([0, 0.4, 0]) })
  });

  // Is this preset a perspective lens? (a `fovDeg` field makes it one)
  function isPerspective(cam) {
    return !!cam && typeof cam.fovDeg === "number";
  }

  // Vertical focal length in pixels for a perspective preset — the same
  // (height / 2) / tan(fov / 2) a THREE.PerspectiveCamera derives.
  function focalPx(cam, buffer) {
    var b = buffer || STAGE;
    return (b.height * 0.5) / Math.tan(rad(cam.fovDeg) * 0.5);
  }

  // Camera-scale switch (2026-12-28, user pick): the overworld hero is the
  // SMALLER scale (was 1.7) and instances/towns the LARGER one (was 1.15) —
  // the per-area camera distances in World3D (WORLD_CAM_DIST / INSTANCE_CAM_DIST)
  // pair with these so the overworld reads wide and the instances read street-close.
  var WORLD_HERO_SCALE = 2.0; // T0230: bumped from 1.55 -> 2.0 for clearer overworld readability
  var TOWN_HERO_SCALE = 1.7;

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
  // Orthographic presets default to BUFFER; perspective presets to STAGE.
  function project(p, cam, buffer) {
    var persp = isPerspective(cam);
    var b = buffer || (persp ? STAGE : BUFFER), bs = basis(cam), t = cam.target || [0, 0, 0];
    if (persp) {
      var o = cameraPosition(cam);
      var w = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
      var depth = Math.max(0.001, dot(w, bs.forward));
      var f = focalPx(cam, b);
      return {
        x: b.width * 0.5 + (dot(w, bs.right) / depth) * f,
        y: b.height * 0.5 - (dot(w, bs.up) / depth) * f
      };
    }
    var v = [p[0] - t[0], p[1] - t[1], p[2] - t[2]];
    var sx = dot(v, bs.right), sy = dot(v, bs.up);
    var halfH = cam.viewHeight * 0.5, halfW = halfH * (b.width / b.height);
    return {
      x: (sx / halfW * 0.5 + 0.5) * b.width,
      y: (0.5 - sy / halfH * 0.5) * b.height
    };
  }

  // Buffer pixel -> the world point where that camera ray crosses the
  // y = planeY plane (default y = 0, the tile floor). Ortho: the ray is the
  // forward vector; perspective: the ray through the pixel (D88 hit-test
  // inverse — project a floor point, unproject it, get it back). null when the
  // ray cannot reach the plane (camera horizontal / behind the pixel).
  function unprojectGround(px, py, cam, buffer, planeY) {
    var y = planeY === undefined ? 0 : planeY;
    var bs = basis(cam), o = cameraPosition(cam);
    if (isPerspective(cam)) {
      var pb = buffer || STAGE;
      var f = focalPx(cam, pb);
      var xc = (px - pb.width * 0.5) / f;
      var yc = (pb.height * 0.5 - py) / f;
      var d = [
        bs.right[0] * xc + bs.up[0] * yc + bs.forward[0],
        bs.right[1] * xc + bs.up[1] * yc + bs.forward[1],
        bs.right[2] * xc + bs.up[2] * yc + bs.forward[2]
      ];
      if (Math.abs(d[1]) < 1e-6) return null;
      var t = (y - o[1]) / d[1];
      if (t <= 0) return null;
      return [o[0] + d[0] * t, y, o[2] + d[2] * t];
    }
    var b = buffer || BUFFER;
    var halfH = cam.viewHeight * 0.5, halfW = halfH * (b.width / b.height);
    var u = (px / b.width - 0.5) * 2 * halfW;   // camera-right offset (world units)
    var v = (0.5 - py / b.height) * 2 * halfH;  // camera-up offset (world units)
    var org = [
      o[0] + bs.right[0] * u + bs.up[0] * v,
      o[1] + bs.right[1] * u + bs.up[1] * v,
      o[2] + bs.right[2] * u + bs.up[2] * v
    ];
    if (Math.abs(bs.forward[1]) < 1e-6) return null;
    var k = (y - org[1]) / bs.forward[1];
    return [org[0] + bs.forward[0] * k, y, org[2] + bs.forward[2] * k];
  }

  // E69 (D227) — the pixel-snap step for the moving world camera. At a
  // perspective preset one logical STAGE px is `worldPerPx` world units at the
  // target plane (worldDiorama: 2 * 32 * tan(15 deg) / 460 = 0.0373 u / px — D253).
  // Snapping the target in camera-right / camera-up space to a whole number of
  // pixels keeps tile edges and the 1 px ink ring from shimmering while the
  // camera follows the party; the depth (forward) component is left untouched,
  // so the camera distance never changes. Pure numbers -> Node-safe.
  function worldPerPx(cam, buffer) {
    var b = buffer || STAGE;
    var fov = cam && typeof cam.fovDeg === "number" ? cam.fovDeg : 30;
    var d = (cam && cam.distance) || 14;
    return (2 * d * Math.tan(rad(fov) * 0.5)) / b.height;
  }
  function snapTarget(p, cam, buffer) {
    var u = worldPerPx(cam, buffer), bs = basis(cam);
    var r = Math.round(dot(p, bs.right) / u) * u;
    var v = Math.round(dot(p, bs.up) / u) * u;
    var f = dot(p, bs.forward);
    return [
      bs.right[0] * r + bs.up[0] * v + bs.forward[0] * f,
      bs.right[1] * r + bs.up[1] * v + bs.forward[1] * f,
      bs.right[2] * r + bs.up[2] * v + bs.forward[2] * f
    ];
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
    STAGE: STAGE,
    NEAR: NEAR,
    FAR: FAR,
    CAMERAS: CAMERAS,
    WORLD_HERO_SCALE: WORLD_HERO_SCALE,
    TOWN_HERO_SCALE: TOWN_HERO_SCALE,
    isPerspective: isPerspective,
    focalPx: focalPx,
    basis: basis,
    orthoBounds: orthoBounds,
    cameraPosition: cameraPosition,
    project: project,
    unprojectGround: unprojectGround,
    worldPerPx: worldPerPx,
    snapTarget: snapTarget,
    tileCenter: tileCenter
  };
})((window.RPG = window.RPG || {}));

