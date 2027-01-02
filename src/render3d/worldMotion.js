(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · WORLD MOTION (E72 "Diegetic Motion", batch 1 — D236, 2026-12-19)
  // The cheap overworld life (D220's budget — a time value, a handful of
  // billboard quads, three tiny boats, no particle systems, no new lights, no
  // extra shadow casters):
  //
  //   1. the Elcid beacon breath — ONE additive ground decal on the village
  //      square, its opacity on a slow sine. `beaconRadius` is the parameter a
  //      later Brass Lamp Oil / Tether or Mirror-Tax wipe count scales (D236).
  //   2. chimney smoke — one soft grey puff quad per column (3) rising and
  //      fading over the Elcid inn roof.
  //   3. lantern sway — a tiny ember box + an additive halo hanging from each
  //      survived bridge post (the sceneWorld `rails` mask picks the posts:
  //      4 on the north bridge, 4 on the south bridge, 4 on the east causeway
  //      = LANTERN.max — the village crossing is flat tiles in the 3D pass).
  //   4. spore / dust motes — MOTES.count additive specks drifting over
  //      Whispering Woods (the instance + the overworld `w` / `g` tiles).
  //   5. the riverboats — T0089: BOATS.count (default 5) compact prop_riverboat
  //      skiffs on the ONE connected waterway — two glide it (ping-pong drift,
  //      under the arched canal bridges), three stay moored aligned to the
  //      channel; `boats` is the count parameter (clamped 0..BOATS.max).
  //   6. T0091 — the Elcid distant valley skyline ring: dark-slate silhouette
  //      cones (ONE InstancedMesh) + sparse dead-tree silhouettes beyond the
  //      perimeter walls; presentation only (never written into desc.tiles),
  //      no shadow casters, fogged like the rest of the scene.
  //
  // Headless-safe: THREE + the canvas are only touched INSIDE build(), so Node
  // (smoke-test) runs the pure half — the layouts and the wave functions.
  //
  //  - BEACON · SMOKE · LANTERN · MOTES · BOATS   the frozen knobs
  //  - breath(t, period, amp)   the sine factor (1 +- amp)
  //  - sway(t, phase, period, deg) / bob(t, phase, period, amp)   radians / units
  //  - smokeOf(t, phase) -> { u, y, scale, alpha }
  //  - beaconOf(desc, opts)        the village-square beacon anchor | null
  //  - smokeAnchors(desc)          [{ x, y, z, phase }]  (Elcid only)
  //  - lanternAnchors(desc)        [{ x, y, z, phase }]  (every kept bridge post)
  //  - moteTiles(desc) / motesOf(desc)   the drift seeds
  //  - boatsOf(desc, count)        [{ x, y, z, rotY, phase }]
  //  - skylineOf(desc)             T0091: { peaks: [{x,z,h,r,mix}], trees: [{x,z,h,lean,mix}] }  (Elcid only)
  //  - build(scene, desc, { camera, opts }) -> { group, update(time), counts } | null
  //      (adds ONE "Motion" group; nothing is added for a map with no anchors,
  //       e.g. the dungeon, so the frame costs nothing there)
  // =========================================================================

  var TAU = Math.PI * 2;

  var BEACON = Object.freeze({
    id: "instance_elcid",       // the town the brass lamp streetlamps belong to
    tx: 50, ty: 51,             // the first lamp: the Town Well on the market plaza (B0019: scaled 1.6x)
    radius: 1.9,                // T0089: the warm amber pool widened 1.7 -> 1.9 u (the avenue reads lit)
    period: 3.6,                // seconds per breath (slow — apart from the 7.5 rad/s pool flicker)
    amp: 0.16,                  // +-16 % of intensity
    color: Object.freeze([245, 172, 72]),
    intensity: 0.26,            // T0089: the amber breathe lifted 0.22 -> 0.26
    // E81 (D266) — the beacon is no longer one decal: the town's brass lamp streetlamps stand
    // at these tiles (the Town Well, the market corners, the avenue, the chapel path, the road).
    // B0019 — all lamp tiles scaled 1.6× from the 64×60 layout.
    lamps: Object.freeze([
      Object.freeze({ tx: 50, ty: 51, ox: -1.6 }),    // the Town Well — avenue west shoulder
      Object.freeze({ tx: 43, ty: 48, oz: -1.5 }),     // the market, west corner — across the plaza route
      Object.freeze({ tx: 58, ty: 48, oz: 1.5 }),      // the market, east corner — across the plaza route
      Object.freeze({ tx: 50, ty: 38, ox: 1.6 }),     // the avenue, by the Scalehouse — east shoulder
      Object.freeze({ tx: 50, ty: 74, ox: -1.6 }),    // the canal lamp — re-seated below the widened canal bridge, west shoulder
      Object.freeze({ tx: 50, ty: 78, ox: 1.6 }),     // the avenue, above the South Gate — east shoulder
      Object.freeze({ tx: 50, ty: 13, ox: 1.6 }),      // the avenue, below the North Gate — east shoulder
      Object.freeze({ tx: 78, ty: 42, ox: 0.6 }),     // the chapel path — onto the seam
      Object.freeze({ tx: 70, ty: 48, oz: -1.6 }),    // the east-west road, west end — north shoulder
      Object.freeze({ tx: 90, ty: 48, oz: 1.6 })      // the east-west road, by the woods gate — south shoulder
    ])
  });

  var SMOKE = Object.freeze({
    columns: 3,
    rise: 2.2,                  // units a puff climbs in one cycle
    period: 4.6,                // seconds per cycle
    size: 0.46,                 // quad size (u) at the chimney mouth
    grow: 1.9,                  // the puff widens to size * grow by the top
    drift: 0.18,                // sideways drift over the cycle (u)
    opacity: 0.30
  });

  var LANTERN = Object.freeze({
    max: 12,                    // the kept post corners: 4 north + 4 south bridge + 4 east causeway
    hang: 0.34,                 // the pivot sits this high above the bridge deck
    drop: 0.16,                 // the ember box hangs this far below the pivot
    box: 0.075,                 // the ember box edge (u)
    glow: 0.42,                 // the additive halo quad (u)
    glowOpacity: 0.5,
    color: Object.freeze([245, 172, 72]),
    swayDeg: 9,                 // pendulum swing either side
    period: 2.4
  });

  var MOTES = Object.freeze({
    count: 18,
    size: 0.11,
    period: 7.5,
    driftX: 0.45,
    driftZ: 0.30,
    rise: 0.30,                 // the loop climbs this much, then wraps
    opacity: 0.42,
    color: Object.freeze([207, 230, 164])   // pale spore green
  });

  var BOATS = Object.freeze({
    count: 5,                   // T0089: two gliding riverboats + three moored (was 3 moored)
    max: 5,
    period: 2.6,
    bob: 0.015,                 // T0089: small — a gliding boat must keep clearing the arch crowns
    rollDeg: 3.5,
    scaleGlide: 1.60,           // T0144: enlarged prop_riverboat scale for glide crafts (~2.0× original 0.80, ~2.2 u skiff)
    scaleMoored: 1.55,          // T0144: enlarged prop_riverboat scale for moored crafts (~1.9× original 0.80, ~2.1 u skiff)
    fallbackScale: 4.4,         // T0144: the procedural skiff scaled up with the mesh boat when no registry/model
    glide: 0.30,                // u/s drift along the patrol path
    model: "prop_riverboat",    // the T0090 Blender skiff; boatMesh stays the fallback
    // T0089 — the ONE connected waterway: two boats glide it (the canal row 41
    // straight through the avenue's arched bridge; the river col 18 under the
    // river bridge) and three stay moored (the west basin, the Canal Docks
    // pier, the Foundry Annex pier). `axis` is the channel direction — 0 = the
    // east-west canal, pi/2 = the north-south river.
    craft: Object.freeze([
      Object.freeze({ mode: "glide", axis: 0,
        path: Object.freeze([Object.freeze({ tx: 21, ty: 66 }), Object.freeze({ tx: 58, ty: 66 })]) }),
      Object.freeze({ mode: "glide", axis: Math.PI / 2,
        path: Object.freeze([Object.freeze({ tx: 29, ty: 32 }), Object.freeze({ tx: 29, ty: 58 })]) }),
      Object.freeze({ mode: "moored", axis: 0, spot: Object.freeze({ tx: 18, ty: 66 }) }),
      Object.freeze({ mode: "moored", axis: 0, spot: Object.freeze({ tx: 61, ty: 66 }) }),
      Object.freeze({ mode: "moored", axis: Math.PI / 2, spot: Object.freeze({ tx: 29, ty: 18 }) })
    ]),
    hull: "timberBridge", thwart: "ochre"
  });

  // F0017 - ambient non-attackable critters (Dev 2 meshes shipped 2026-12-29,
  // all <= 200 tris, 3-bone rigs, idle/move clips): a small deterministic roam
  // on overworld meadow/tallgrass tiles; mounts via ModelRegistry like the
  // riverboats, plays idle, bobs and sways on a slow cycle. Non-attackable,
  // no collision, no shadow casters - nothing appears when no registry lands.
  var CRITTERS = Object.freeze({
    count: 8,
    period: 1.6,         // seconds per hop/wander cycle
    bob: 0.06,           // vertical bob (u)
    swayDeg: 8,
    // GLB material names (bark / leaf / rock / leaf_dark) → palette key.
    // Without tinting the raw mesh renders as flat grey Icospheres → "bobbing rocks".
    tints: Object.freeze({
      critter_rabbit:  Object.freeze({ bark: "grip", leaf: "moss", leaf_dark: "mossDark", rock: "stoneDark" }),
      critter_squirrel: Object.freeze({ bark: "grip", leaf: "moss", leaf_dark: "mossDark", rock: "stoneDark" }),
      critter_frog: Object.freeze({ leaf: "moss", leaf_dark: "mossDark" }),
      critter_butterfly: Object.freeze({ bark: "grip" })
    }),
    models: ["critter_rabbit", "critter_squirrel", "critter_frog", "critter_butterfly"]
  });

  // F0017 - deterministic critter anchors on the overworld: one critter per N
  // eligible tiles, never on water/walls/roads/gates, spread by hash so fixed
  // and random worlds agree; pure numbers, no mesh (smoke-auditable headless).
  function critterTiles(desc) {
    var out = [];
    if (!desc || desc.areaType !== "overworld") return out;
    (desc.tiles || []).forEach(function (t) {
      if (t.kind === "meadow" || t.kind === "tallgrass") out.push(t);
    });
    return out;
  }
  function crittersOf(desc) {
    var tiles = critterTiles(desc);
    if (!tiles.length) return [];
    var cands = tiles.map(function (t) { return { t: t, h: hash(t.tx, t.ty, 501) }; });
    cands.sort(function (a, b) { return a.h - b.h; });
    var n = Math.min(CRITTERS.count, cands.length), out = [];
    for (var i = 0; i < n; i++) {
      var t = cands[i].t;
      out.push({
        model: CRITTERS.models[i % CRITTERS.models.length],
        tx: t.tx, ty: t.ty,
        x: t.x + (hash(t.tx, t.ty, 502 + i) - 0.5) * 0.6,
        y: t.height || 0,
        z: t.z + (hash(t.tx, t.ty, 503 + i) - 0.5) * 0.6,
        rotY: hash(t.tx, t.ty, 504 + i) * TAU,
        phase: i * 1.3
      });
    }
    return out;
  }

  // T0091 — the Elcid distant valley skyline ring: a low-cost silhouette ridge
  // band + sparse dead-tree silhouettes beyond the town's 64x60 perimeter
  // walls, so the view past the North Gate / Chapel towers reads as a misty
  // mountain valley instead of the flat dark apron. Presentation only: the
  // ring is NEVER written into desc.tiles, so walkability, the flood fill and
  // world3d.landBounds (the camera soft clamp) never see it.
  var SKYLINE = Object.freeze({
    id: "instance_elcid",    // the one town that sits in a valley
    peaks: 24,               // silhouette cones around the ring
    ringNear: 2.0,           // u beyond the map edge — the near low band
    ringFar: 8.5,            // u beyond the map edge — the far tall band
    hNear: 1.3, hFar: 3.8,   // the crown span, rising with distance
    radius: 1.9,             // the far band's cone footprint (u)
    toneNear: 0.34,          // Pal.mix(mountain, night) — near band
    toneFar: 0.68,           // Pal.mix(mountain, night) — far band (melts into the fog)
    trees: 10,               // sparse dead-tree silhouettes on the near band
    treeH: Object.freeze([1.1, 1.9]),   // trunk height span (u)
    treeTrunk: 0.07,         // trunk box edge (u)
    treeBranch: 0.05,        // branch box edge (u)
    southArc: 0.45,          // dz > this cosine window = the south band
    southDip: 0.58,          // the south band reads lower (the canal outlet stays the way out)
    baseY: -0.5              // below the apron bands (-0.37 .. -0.40) so nothing floats
  });

  // --- the pure wave functions (shared by build() and the smoke test) --------
  function frac(v) { return v - Math.floor(v); }
  function num(v) { return (typeof v === "number" && isFinite(v)) ? v : 0; }
  // deterministic 0..1 noise (same hash family as sceneWorld.js — reproducible)
  function hash(tx, ty, seed) {
    var n = Math.sin(tx * 127.1 + ty * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function breath(t, period, amp) {
    var p = period || 1, a = typeof amp === "number" ? amp : 0;
    return 1 + Math.sin((num(t) / p) * TAU) * a;
  }
  function sway(t, phase, period, deg) {
    var p = period || 1;
    return Math.sin((num(t) / p) * TAU + num(phase)) * (deg || 0) * Math.PI / 180;
  }
  function bob(t, phase, period, amp) {
    var p = period || 1;
    return Math.sin((num(t) / p) * TAU + num(phase)) * (amp || 0);
  }
  function smokeOf(t, phase) {
    var u = frac(num(t) / SMOKE.period + num(phase));
    return {
      u: u,
      y: u * SMOKE.rise,
      scale: 1 + u * (SMOKE.grow - 1),
      alpha: SMOKE.opacity * Math.min(1, u * 5) * (1 - u)
    };
  }

  // --- the layouts (pure: desc -> anchors) -----------------------------------
  function tileIndex(desc) {
    var by = {};
    (desc.tiles || []).forEach(function (t) { by[t.tx + "," + t.ty] = t; });
    return by;
  }
  // E81 (D266) — every brass lamp streetlamp anchor (one per spot in BEACON.lamps). The
  // `beaconRadius` option still scales each lamp's pool.
  function lampsOf(desc, opts) {
    if (!desc || desc.id !== BEACON.id) return [];
    var r = (opts && typeof opts.beaconRadius === "number" && isFinite(opts.beaconRadius))
      ? opts.beaconRadius : BEACON.radius;
    if (!(r > 0)) return [];
    var by = tileIndex(desc), out = [];
    BEACON.lamps.forEach(function (sp) {
      var t = by[sp.tx + "," + sp.ty];
      if (!t) return;
      // B0027: push the base outward onto the outer curb/grass edge. Walk along
      // the lamp's offset axis until the lane ("," glyph) ends and plant the
      // base flush on the curb boundary, so the whole cobblestone lane stays
      // open for walking and the arm arches inward cleanly over the road.
      var sx = typeof sp.ox === "number" ? (sp.ox > 0 ? 1 : -1) : 0;
      var sz = typeof sp.oz === "number" ? (sp.oz > 0 ? 1 : -1) : 0;
      var n = 1;
      while (n <= 4) {
        var g = by[(sp.tx + sx * n) + "," + (sp.ty + sz * n)];
        if (!g || g.kind !== "lane") break;
        n++;
      }
      // A big open plaza has no nearby curb — keep the original table offset.
      var foundCurb = n <= 4;
      var curbOx = sx ? (foundCurb ? sx * (n - 0.5) : sp.ox) : 0;
      var curbOz = sz ? (foundCurb ? sz * (n - 0.5) : sp.oz) : 0;
      out.push({
        tx: sp.tx, ty: sp.ty,
        x: t.x + curbOx, y: t.height || 0, z: t.z + curbOz, radius: r,
        ox: curbOx, oz: curbOz,
        color: BEACON.color, intensity: BEACON.intensity,
        period: BEACON.period, amp: BEACON.amp
      });
    });
    return out;
  }
  // The first streetlamp (the Town Well) — kept so the E72 batch-1 callers still work.
  function beaconOf(desc, opts) {
    var all = lampsOf(desc, opts);
    return all.length ? all[0] : null;
  }
  function smokeAnchors(desc) {
    if (!desc || desc.id !== BEACON.id) return [];
    var out = [];
    (desc.props || []).forEach(function (p) {
      if (p.kind !== "building") return;
      var w = p.width || 1, d = p.depth || 1;
      var top = (p.y || 0) + (p.height || 1.5);
      for (var i = 0; i < SMOKE.columns; i++) {
        var k = SMOKE.columns > 1 ? (i / (SMOKE.columns - 1)) - 0.5 : 0;
        out.push({
          x: p.x + k * w * 0.62,
          y: top + 0.04,
          z: p.z - d * 0.22,
          phase: i / SMOKE.columns
        });
      }
    });
    return out.slice(0, SMOKE.columns);
  }

  // the four post corners the sceneWorld `rails` mask keeps (world3d.js
  // BRIDGE_TRIMS: post_wn / post_ws / post_en / post_es). The bridge frame is
  // the sceneWorld one: rotY 0 -> local +X = +tx (east), local -Z = -ty (north);
  // rotY pi/2 -> local +X = -ty (north), local -Z = -tx (west).
  function lanternAnchors(desc) {
    if (!desc) return [];
    var out = [];
    (desc.props || []).forEach(function (p) {
      if (out.length >= LANTERN.max) return;
      if (p.kind !== "bridge" || !p.rails) return;
      var r = p.rails, rot = p.rotY ? 1 : 0, c = 0.42;
      var ax = rot ? [0, -1] : [1, 0];      // world step to the local +X side
      var az = rot ? [-1, 0] : [0, -1];     // world step to the local -Z end
      var corners = [
        { on: r.w && r.n, ox: -ax[0] * c + az[0] * c, oz: -ax[1] * c + az[1] * c },
        { on: r.w && r.s, ox: -ax[0] * c - az[0] * c, oz: -ax[1] * c - az[1] * c },
        { on: r.e && r.n, ox: ax[0] * c + az[0] * c, oz: ax[1] * c + az[1] * c },
        { on: r.e && r.s, ox: ax[0] * c - az[0] * c, oz: ax[1] * c - az[1] * c }
      ];
      for (var i = 0; i < corners.length; i++) {
        if (!corners[i].on || out.length >= LANTERN.max) continue;
        out.push({
          x: p.x + corners[i].ox,
          y: (p.y || 0) + LANTERN.hang,
          z: p.z + corners[i].oz,
          phase: out.length * 1.7
        });
      }
    });
    return out;
  }

  // the tiles the motes drift over: Whispering Woods (theme woods) walkable
  // ground, or the overworld's dark woods / tall grass (`w` / `g`)
  function moteTiles(desc) {
    var out = [];
    if (!desc) return out;
    var woods = desc.theme === "woods";
    var over = desc.areaType === "overworld";
    (desc.tiles || []).forEach(function (t) {
      if (woods) {
        if (t.kind === "water" || t.kind === "wall" || t.kind === "dungeonWall") return;
        out.push(t);
      } else if (over && (t.glyph === "w" || t.glyph === "g")) {
        out.push(t);
      }
    });
    return out;
  }
  function motesOf(desc) {
    var tiles = moteTiles(desc);
    if (!tiles.length) return [];
    var cands = tiles.map(function (t) { return { t: t, h: hash(t.tx, t.ty, 91) }; });
    cands.sort(function (a, b) { return a.h - b.h; });
    var n = Math.min(MOTES.count, cands.length), out = [];
    for (var i = 0; i < n; i++) {
      var t = cands[i].t;
      out.push({
        x: t.x + (hash(t.tx, t.ty, 92) - 0.5) * 0.7,
        y: (t.height || 0) + 0.55 + hash(t.tx, t.ty, 93) * 0.55, // F0044: track lowered water plane (-0.55)
        z: t.z + (hash(t.tx, t.ty, 94) - 0.5) * 0.7,
        phase: hash(t.tx, t.ty, 95) * TAU,
        speed: 0.7 + hash(t.tx, t.ty, 96) * 0.6
      });
    }
    return out;
  }
  // T0089 — the connected-waterway boats: `craft` replaces the flat moored-spots
  // list. A glide craft carries its two path endpoints (world x/z + the water
  // level from the tiles); a moored craft keeps its spot aligned to the channel
  // axis (±0.35 rad jitter) instead of the old random yaw, so no hull ever lies
  // across the channel clipping a quay. The count parameter still clamps 0..max.
  function boatsOf(desc, count) {
    if (!desc || desc.id !== BEACON.id) return [];
    var want = (typeof count === "number" && isFinite(count))
      ? Math.max(0, Math.min(BOATS.max, Math.round(count))) : BOATS.count;
    var by = tileIndex(desc), out = [];
    for (var i = 0; i < BOATS.craft.length && out.length < want; i++) {
      var c = BOATS.craft[i];
      if (c.mode === "glide") {
        var a = by[c.path[0].tx + "," + c.path[0].ty];
        var b = by[c.path[1].tx + "," + c.path[1].ty];
        if (!a || !b) continue;
        out.push({
          mode: "glide", phase: out.length * 0.37,
          ax: a.x, az: a.z, ay: a.height || 0,
          bx: b.x, bz: b.z, byY: b.height || 0,
          axis: c.axis
        });
      } else {
        var t = by[c.spot.tx + "," + c.spot.ty];
        if (!t || t.kind !== "water") continue;
        out.push({
          mode: "moored", phase: out.length * 2.1,
          x: t.x + (hash(c.spot.tx, c.spot.ty, 71) - 0.5) * 0.16,
          y: t.height || 0,
          z: t.z + (hash(c.spot.tx, c.spot.ty, 72) - 0.5) * 0.16,
          rotY: c.axis + (hash(c.spot.tx, c.spot.ty, 73) - 0.5) * 0.35,
          axis: c.axis
        });
      }
    }
    return out;
  }

  // T0091 — the valley skyline layout (PURE, headless-safe): where a ray from
  // the map centre crosses the rectangle edge, the ring stands ringNear..
  // ringFar u BEYOND it, so every entry is strictly outside desc.bounds.
  // Heights rise with distance (near band low, far band tall) and the south
  // band dips so the canal outlet / South Gate still read as the way out.
  function skylineOf(desc) {
    var out = { peaks: [], trees: [] };
    if (!desc || desc.id !== SKYLINE.id || !desc.bounds) return out;
    var hx = Math.max(1, (desc.bounds.maxX - desc.bounds.minX) * 0.5);
    var hz = Math.max(1, (desc.bounds.maxZ - desc.bounds.minZ) * 0.5);
    function edgeT(dx, dz) {
      var tx = Math.abs(dx) > 1e-6 ? hx / Math.abs(dx) : 1e9;
      var tz = Math.abs(dz) > 1e-6 ? hz / Math.abs(dz) : 1e9;
      return Math.min(tx, tz);
    }
    for (var i = 0; i < SKYLINE.peaks; i++) {
      var ang = (i / SKYLINE.peaks) * TAU + hash(i, 1, 51) * 0.12;
      var dx = Math.cos(ang), dz = Math.sin(ang);
      var k = hash(i, 2, 52);                     // 0..1 along the near -> far band
      var off = SKYLINE.ringNear + k * (SKYLINE.ringFar - SKYLINE.ringNear);
      var h = SKYLINE.hNear + k * (SKYLINE.hFar - SKYLINE.hNear);
      h *= 0.86 + hash(i, 3, 53) * 0.28;          // +-14 % silhouette jitter
      var south = dz > SKYLINE.southArc;
      if (south) h *= SKYLINE.southDip;
      out.peaks.push({
        x: dx * (edgeT(dx, dz) + off), z: dz * (edgeT(dx, dz) + off),
        h: Math.round(h * 100) / 100,
        r: Math.round(SKYLINE.radius * (0.55 + k * 0.45) * (0.85 + hash(i, 4, 54) * 0.3) * 100) / 100,
        mix: SKYLINE.toneNear + k * (SKYLINE.toneFar - SKYLINE.toneNear),
        south: south
      });
    }
    for (var j = 0; j < SKYLINE.trees; j++) {
      var tang = ((j + 0.5) / SKYLINE.trees) * TAU + hash(j, 5, 55) * 0.18;
      var tdx = Math.cos(tang), tdz = Math.sin(tang);
      var toff = SKYLINE.ringNear * 0.45 + hash(j, 6, 56) * SKYLINE.ringNear * 0.8;
      out.trees.push({
        x: tdx * (edgeT(tdx, tdz) + toff), z: tdz * (edgeT(tdx, tdz) + toff),
        h: Math.round((SKYLINE.treeH[0] + hash(j, 7, 57) * (SKYLINE.treeH[1] - SKYLINE.treeH[0])) * 100) / 100,
        lean: (hash(j, 8, 58) - 0.5) * 0.5,
        mix: SKYLINE.toneNear
      });
    }
    return out;
  }

  // F0013 — water shimmer, fireflies and ember sparks (pure layouts; headless-safe).
  // waterShimmer: water tiles touching a streetlamp anchor's tile (moonlight/lantern shimmer).
  function waterShimmer(desc) {
    var out = [];
    if (!desc || desc.id !== BEACON.id) return out;
    var by = tileIndex(desc);
    BEACON.lamps.forEach(function (sp, i) {
      var t = by[sp.tx + "," + sp.ty];
      if (!t) return;
      for (var d = 0; d < N4.length; d++) {
        var nt = by[(sp.tx + N4[d][0]) + "," + (sp.ty + N4[d][1])];
        if (!nt || nt.kind !== "water") continue;
        if (out.length >= SHIMMER.count) return;
        out.push({
          x: nt.x, y: (nt.height || 0) + 0.02, z: nt.z,
          phase: i * 0.7 + d * 0.4
        });
      }
    });
    return out;
  }

  // firefliesOf: warm drifting specks over the Whispering Woods tiles (woods theme / overworld w+g).
  function firefliesOf(desc) {
    var tiles = moteTiles(desc);
    if (!tiles.length) return [];
    var cands = tiles.map(function (t) { return { t: t, h: hash(t.tx, t.ty, 191) }; });
    cands.sort(function (a, b) { return a.h - b.h; });
    var n = Math.min(FIREFLIES.count, cands.length), out = [];
    for (var i = 0; i < n; i++) {
      var t = cands[i].t;
      out.push({
        x: t.x + (hash(t.tx, t.ty, 192) - 0.5) * 0.7,
        y: (t.height || 0) + 0.30 + hash(t.tx, t.ty, 193) * 0.55,
        z: t.z + (hash(t.tx, t.ty, 194) - 0.5) * 0.7,
        phase: hash(t.tx, t.ty, 195) * TAU,
        speed: 0.7 + hash(t.tx, t.ty, 196) * 0.6
      });
    }
    return out;
  }

  // emberSparks: rising embers from the village building tops (Inn / Foundry / Cottage chimneys)
  // — one anchor per building, at the same roof-line the chimney smoke uses.
  function emberSparks(desc) {
    if (!desc || desc.id !== BEACON.id) return [];
    var out = [];
    (desc.props || []).forEach(function (p) {
      if (p.kind !== "building") return;
      if (out.length >= EMBER.count) return;
      out.push({
        x: p.x,
        y: (p.y || 0) + (p.height || 1.5) + 0.04,
        z: p.z,
        phase: hash(p.x, p.z, 71)
      });
    });
    return out;
  }

  // =========================================================================
  // E72 batch 2 — FRAMING & DRIFT (D236 · D264 ✅ signed off 2026-12-19)
  // The four signed-off families, all code-built under the D220 budget (no micro
  // art files, no new light, no shadow caster, no PNG):
  //   6. the silhouette ridge band + dead pines   7. the road caps + shoulders
  //   8. the skyline anchors                      9. the streak drift (2D pass)
  //   (the two roadside signposts — E72 batch 2 — were REMOVED by Ticket 45.)
  // sceneWorld.build calls dress() when `diegetic: true` (the shipped world
  // renderer passes it; the style sheets keep the clean desc); the renderer's 2D
  // pass projects pineModels() and draws DRIFT.
  // =========================================================================
  var RIDGE = Object.freeze({ depth: 2, rimRow: 3, near: 0.40, far: 0.68, step: 0.42, lift: 0.22, pines: 8 });
  var CAPS = Object.freeze({ mix: 0.5, shoulder: 0.30 });
  var ANCHORS = Object.freeze({
    tower: Object.freeze({ w: 0.62, h: 3.5, back: 0.85, color: "night" }),
    arch: Object.freeze({ w: 0.34, h: 2.6, gap: 1.22, back: 0.35, color: "hazeDeep", crown: Object.freeze({ w: 0.95, h: 0.5 }) })
  });
  var DRIFT = Object.freeze({ count: 26, len: 46, slant: 0.30, width: 1.4, alpha: 0.12, travel: 140, period: 9, rgb: "200, 214, 224" });
  
  // SHIMMER: soft lantern/moonlight shimmer on adjacent water tiles near streetlamp anchors.
  var SHIMMER = Object.freeze({
    count: 8,
    size: 1.6,
    period: 3.2,
    alpha: 0.18,
    color: [200, 220, 255]
  });
  
  // FIREFLIES: warm drifting specks over Whispering Woods (theme woods, overworld w/g tiles).
  var FIREFLIES = Object.freeze({
    count: 12,
    size: 0.14,
    period: 6.0,
    driftX: 0.6,
    driftZ: 0.5,
    rise: 0.4,
    opacity: 0.55,
    color: [245, 172, 72]
  });
  
  // EMBER SPARKS: rising warm ember sparks from brazier/peak chimneys (foundry & peak braziers).
  var EMBER = Object.freeze({
    count: 10,
    size: 0.10,
    period: 3.0,
    grow: 2.0,
    opacity: 0.30,
    drift: 0.08
  });
  // BOAT WAKES: V-shaped foam wakes trailing behind gliding boats.
  var BOAT_WAKE = Object.freeze({
    count: 2,           // wake quads per glide boat (one per side of the V)
    size: 0.9,          // quad size (u) at the boat
    trail: 0.55,        // distance behind the boat along path direction (u)
    alpha: 0.14,        // base opacity
    period: 2.6,        // fade loop period
    color: [190, 200, 210]   // soft grey-blue foam
  });

  // FOOTPRINT SYSTEM: tiny dust puffs on dirt roads + fading footprint decals on snow.
  var DUST = Object.freeze({
    count: 6,           // number of puff instances per leader step
    size: 0.5,          // quad size (u)
    alpha: 0.22,        // base opacity
    life: 1.1,          // seconds a puff stays visible
    rise: 0.3,          // how high it rises above ground
    color: [200, 200, 200]   // dusty off-white
  });

  var lastLeaderPos = null;   // { tx, ty } — current leader tile position
  var footPuffs = [];         // array of active footprint quads: { m, phase, uTime }
  var _footprints = [];      // all created footprint records for smoke assertions

  function setLeaderPos(tx, ty) {
    if (!lastLeaderPos || Math.abs(tx - lastLeaderPos.tx) > 0.01 || Math.abs(ty - lastLeaderPos.ty) > 0.01) {
      lastLeaderPos = { tx: tx, ty: ty };
      // F0013 — record a footprint at the new leader tile (no THREE refs at module scope;
      // build() owns the puff materials, so this stays headless-safe and can never throw).
      if (DUST.count > 0 && _footprints.length < DUST.count) {
        _footprints.push({ id: 'f0013', type: 'footprint', pos: { x: tx, y: ty, z: 0 }, ph: 0, u: 0 });
      }
    }
  }

  function footPuff(t) {
    if (!footPuffs.length) return;
    var u = (num(t) % DUST.life) / DUST.life;
    for (var i = 0; i < footPuffs.length; i++) {
      var puff = footPuffs[i];
      if (!puff || !puff.m) continue;
      puff.m.opacity = DUST.alpha * Math.min(1, u * 5) * (1 - u);
    }
  }


  
  var N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  function glyphAt(map, tx, ty) {
    if (!map || !map.grid) return "~";
    if (ty < 0 || ty >= map.rows || tx < 0 || tx >= map.cols) return "~";
    return String(map.grid[ty]).charAt(tx);
  }
  // every column's FIRST land row — the north rim. Columns whose rim sits within
  // RIDGE.rimRow rows of the edge carry the silhouette band behind them.
  function rimColumns(map) {
    var out = [];
    if (!map || !map.grid) return out;
    for (var tx = 0; tx < map.cols; tx++) {
      for (var ty = 0; ty < map.rows; ty++) {
        var g = glyphAt(map, tx, ty);
        if (g === "~") continue;
        if (ty <= RIDGE.rimRow) out.push({ tx: tx, ty: ty, glyph: g });
        break;
      }
    }
    return out;
  }
  function roadTiles(map) {
    var out = [];
    if (!map || !map.grid) return out;
    for (var ty = 0; ty < map.rows; ty++) for (var tx = 0; tx < map.cols; tx++) {
      if (glyphAt(map, tx, ty) === "d") out.push([tx, ty]);
    }
    return out;
  }
  function roadNeighbours(map, tx, ty) {
    var n = 0;
    for (var i = 0; i < N4.length; i++) {
      if (glyphAt(map, tx + N4[i][0], ty + N4[i][1]) === "d") n++;
    }
    return n;
  }
  // the interface caps — road tiles that meet a bridge `=` or a gate V / G / D
  function roadCaps(map) {
    return roadTiles(map).filter(function (t) {
      for (var i = 0; i < N4.length; i++) {
        var g = glyphAt(map, t[0] + N4[i][0], t[1] + N4[i][1]);
        if (g === "=" || g === "V" || g === "G" || g === "D") return true;
      }
      return false;
    });
  }
  // the worn shoulders — ground tiles (not road / water / mountain / bridge /
  // gate) that touch a road tile
  function roadShoulders(map) {
    var out = [];
    if (!map || !map.grid) return out;
    for (var ty = 0; ty < map.rows; ty++) for (var tx = 0; tx < map.cols; tx++) {
      var g = glyphAt(map, tx, ty);
      if ("d~^=VGD".indexOf(g) >= 0) continue;
      for (var i = 0; i < N4.length; i++) {
        if (glyphAt(map, tx + N4[i][0], ty + N4[i][1]) === "d") { out.push([tx, ty, g]); break; }
      }
    }
    return out;
  }

  // the ridge band: extra dark ground columns BEHIND the north rim (outside the
  // playable grid — presentation only, no glyph or flood fill moves)
  function applyRidge(desc, map) {
    var R3 = RPG.Render3D, Pal = R3.Palette, SW = R3.SceneWorld;
    if (!desc || !map || !Pal || !SW || typeof Pal.mix !== "function") return 0;
    var C = Pal.COLORS, rim = rimColumns(map), add = [];
    rim.forEach(function (r) {
      var base = r.glyph === "^" ? 1.30 : r.glyph === "s" ? 1.10 : 0.82;
      for (var k = 1; k <= RIDGE.depth; k++) {
        var h = base - (k - 1) * RIDGE.step + (hash(r.tx, k, 31) - 0.5) * RIDGE.lift;
        add.push({
          tx: r.tx, ty: r.ty - k, glyph: "^", kind: "ridge",
          x: SW.worldX(r.tx, desc.cols), z: SW.worldZ(r.ty - k, desc.rows),
          height: Math.round(h * 100) / 100,
          color: Pal.mix(C.mountain, C.night, k === 1 ? RIDGE.near : RIDGE.far)
        });
      }
    });
    add.forEach(function (t) { desc.tiles.push(t); });
    return add.length;
  }
  // the road caps + worn shoulders — recoloured ground tiles (baked vertex tones,
  // no mesh): the cap blends toward the neighbour it meets (the bridge, or the
  // village door's own turf), the shoulder toward the road
  function applyCaps(desc, map) {
    var R3 = RPG.Render3D, Pal = R3.Palette;
    if (!desc || !map || !Pal || typeof Pal.mix !== "function") return { caps: 0, shoulders: 0 };
    var C = Pal.COLORS, cells = tileIndex(desc), caps = roadCaps(map), sh = roadShoulders(map);
    caps.forEach(function (c) {
      var t = cells[c[0] + "," + c[1]];
      if (!t) return;
      var toward = C.bridge;                       // a dirt cap meeting stone by default
      for (var i = 0; i < N4.length; i++) {
        var g = glyphAt(map, c[0] + N4[i][0], c[1] + N4[i][1]);
        if ("VGD".indexOf(g) >= 0) { toward = C.meadow; break; }   // the village door: the gate tile's own turf
        if (g === "=") toward = C.bridge;
      }
      t.color = Pal.mix(C.road, toward, CAPS.mix);
    });
    sh.forEach(function (s) {
      var t = cells[s[0] + "," + s[1]];
      if (!t) return;
      t.color = Pal.mix(t.color, C.road, CAPS.shoulder);
    });
    return { caps: caps.length, shoulders: sh.length };
  }
  // the skyline anchors — placeholder boxes behind the two gate meshes (the real
  // silhouettes are a Blender mesh later, D140 — box stand-ins as signed on D264)
  function applyAnchors(desc) {
    // B0009: retired. These code-built "tuft" boxes (a tower behind the Elcid
    // gate + a 3-piece arch behind the Grove gate, D264 box stand-ins) had no
    // Blender mesh, so world3d.js drew them as tall dark-grey placeholder
    // boxes sticking out of the gates. The real D140 gate meshes (town_elcid /
    // grove_woods) mount in place of the old PNG cutouts now, so the anchors
    // add nothing and the gates render clean.
    return 0;
  }
  // one call from sceneWorld.build (o.diegetic): the overworld's framing transforms
  function dress(desc, map) {
    if (!desc || desc.areaType !== "overworld") return null;
    var info = { ridge: 0, caps: 0, shoulders: 0, anchors: applyAnchors(desc) };
    var c = applyCaps(desc, map);
    info.caps = c.caps; info.shoulders = c.shoulders;
    return info;
  }
  // the dead-pine silhouettes: one per third north-rim column (RIDGE.pines at
  // most) on the near ridge column — unit coords + the pixel height / width the
  // 2D pass draws at (the sheet's drawPines numbers, D264)
  function pineModels(map) {
    if (!map || !map.grid) return [];
    var rim = rimColumns(map), out = [];
    for (var i = 0; i < rim.length && out.length < RIDGE.pines; i++) {
      if (i % 3 !== 1) continue;               // a broken line, not a fence
      var r = rim[i], hgt = 16 + hash(r.tx, 5, 21) * 18, wdt = hgt * 0.36;
      out.push({
        tx: r.tx, ty: r.ty - 1,
        x: r.tx - (map.cols - 1) * 0.5,
        z: (r.ty - 1) - (map.rows - 1) * 0.5,
        base: r.glyph === "^" ? 1.30 : r.glyph === "s" ? 1.10 : 0.82,
        h: hgt, w: wdt,
        lean: (hash(r.tx, 6, 23) - 0.5) * wdt * 0.5
      });
    }
    return out;
  }

  // --- the THREE half ---------------------------------------------------------
  function three() {
    if (typeof window === "undefined" || !window.THREE) {
      throw new Error("Render3D.WorldMotion needs window.THREE (vendor/three.min.js r147)");
    }
    return window.THREE;
  }
  // a soft radial canvas texture (the same trick world3d.js glowTexture uses —
  // no PNG, no fetch): inner / mid / edge are CSS colour strings
  function radialTexture(T, inner, mid, edge) {
    var doc = (typeof document !== "undefined") ? document : null;
    if (!doc || !doc.createElement) return null;
    var c = doc.createElement("canvas");
    c.width = 64; c.height = 64;
    var ctx = c.getContext("2d");
    if (!ctx) return null;
    var g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, edge);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    var tex = new T.CanvasTexture(c);
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }
  function rgb(T, c) { return new T.Color(c[0] / 255, c[1] / 255, c[2] / 255); }

  // the tiny low-poly moored boat: a hull box, a 4-sided bow wedge and a pale
  // thwart — three meshes, no shadow casters (D220) and no blob (it rides the
  // water, the node_fishing rule)
  function boatMesh(T, Mat, Pal, name) {
    var C = (Pal && Pal.COLORS) || {};
    function mat(key, fb) { return Mat.makeToonMaterial({ color: C[key] || fb }); }
    var g = new T.Group();
    g.name = name || "Boat";
    // Ticket 14b / T0089: the procedural skiff keeps its 2.2x footprint when it
    // stands in for the prop_riverboat mesh (which uses BOATS.scale instead).
    g.scale.setScalar(BOATS.fallbackScale || BOATS.scale || 1);
    var hull = new T.Mesh(new T.BoxGeometry(0.24, 0.10, 0.50), mat(BOATS.hull, "#4b382a"));
    hull.position.set(0, 0.05, 0);
    var bow = new T.Mesh(new T.ConeGeometry(0.12, 0.22, 4), mat(BOATS.hull, "#4b382a"));
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.position.set(0, 0.05, 0.35);
    var thwart = new T.Mesh(new T.BoxGeometry(0.20, 0.03, 0.08), mat(BOATS.thwart, "#8a6a3c"));
    thwart.position.set(0, 0.105, -0.06);
    [hull, bow, thwart].forEach(function (m) {
      m.castShadow = false;           // D220: no extra shadow casters
      m.receiveShadow = false;
      g.add(m);
    });
    return g;
  }

  // build(scene, desc, { camera, opts }) -> { group, update(time), counts } | null
  // `opts` carries the D236 parameters: { beaconRadius, boats }
  function build(scene, desc, o) {
    if (!scene || !desc) return null;
    var T = three();
    var opt = o || {};
    var prm = opt.opts || {};
    var Pal = RPG.Render3D.Palette, Mat = RPG.Render3D.Materials, BB = RPG.Render3D.Billboards;
    var camera = opt.camera || null;
    if (!Mat || typeof Mat.makeToonMaterial !== "function") return null;
    var group = new T.Group();
    group.name = "Motion";
    var ticks = [];
    var counts = { beacon: 0, smoke: 0, lanterns: 0, motes: 0, boats: 0, skyline: 0, critters: 0, shimmer: 0, embers: 0, fireflies: 0, wakes: 0 };
    var glow = radialTexture(T, "rgba(255,255,255,1)", "rgba(255,255,255,0.35)", "rgba(255,255,255,0)");
    var puff = radialTexture(T, "rgba(226,224,218,0.9)", "rgba(186,184,178,0.40)", "rgba(150,150,148,0)");

    // 1) E81 (D266) — the brass lamp streetlamps: one breathing additive ground pool under
    //    every lamp, plus a code-built post (stone foot, brass stem, ember head, halo).
    //    No new art file and no shadow caster (D220 budget).
    var lamps = lampsOf(desc, prm);
    if (lamps.length && glow) {
      var lC = (Pal && Pal.COLORS) || {};
      var postMat = Mat.makeToonMaterial({ color: lC.stoneDark || "#3a3f47" });
      var stemMat = Mat.makeToonMaterial({ color: lC.brass || "#c99a45" });
      var headMat = Mat.makeToonMaterial({ color: lC.ember || "#f97316" });
      var haloMat = new T.MeshBasicMaterial({
        map: glow, color: rgb(T, LANTERN.color), transparent: true, opacity: 0.45,
        blending: T.AdditiveBlending, depthWrite: false
      });
      var haloT = 0;
      lamps.forEach(function (bc, i) {
        // B0022 — the curb offset (ox/oz) says which way the lamp sits on a curb;
        // the lantern arm overhangs inward over the road, so the head + light pool
        // sit at the arm's inner end, past the post base.
        var inwardX = 0, inwardZ = 0;
        var ox = bc.ox || 0, oz = bc.oz || 0;
        if (ox !== 0) inwardX = ox < 0 ? 1 : -1;
        else if (oz !== 0) inwardZ = oz < 0 ? 1 : -1;
        var armLen = 1.0; // the arm length (units) inward over the road
        var bmat = new T.MeshBasicMaterial({
          map: glow, color: rgb(T, bc.color), transparent: true, opacity: bc.intensity,
          blending: T.AdditiveBlending, depthWrite: false
        });
        var bmesh = new T.Mesh(new T.PlaneGeometry(bc.radius * 2, bc.radius * 2), bmat);
        bmesh.rotation.x = -Math.PI / 2;
        bmesh.position.set(bc.x + inwardX * armLen, bc.y + 0.026, bc.z + inwardZ * armLen);
        bmesh.userData.noInk = true;
        bmesh.renderOrder = 2;
        bmesh.name = "Beacon" + i;
        group.add(bmesh);
        // the lamp post (code-built: stone foot, taller brass stem, ember head hanging
        // at the arm's inner end, the arm over the road, halo at the head)
        var post = new T.Group();
        post.name = "Streetlamp" + i;
        post.position.set(bc.x, bc.y, bc.z);
        var foot = new T.Mesh(new T.BoxGeometry(0.18, 0.10, 0.18), postMat);
        foot.position.y = 0.05;
        var stemH = 1.4; // taller lantern pole
        var stem = new T.Mesh(new T.BoxGeometry(0.06, stemH, 0.06), stemMat);
        stem.position.y = 0.10 + stemH / 2; // sits on foot top (0.10)
        var head = new T.Mesh(new T.BoxGeometry(0.16, 0.18, 0.16), headMat);
        head.position.y = 0.10 + stemH + 0.09; // on stem top
        // the head hangs at the arm's inner end (over the road)
        if (inwardX !== 0 || inwardZ !== 0) {
          head.position.x = inwardX * armLen;
          head.position.z = inwardZ * armLen;
        }
        [foot, stem, head].forEach(function (m) {
          m.castShadow = false;
          m.receiveShadow = false;
          m.userData.noInk = true;
          post.add(m);
        });
        // the arm overhanging inward over the road (from the post base toward the head)
        if (inwardX !== 0 || inwardZ !== 0) {
          var arm = new T.Mesh(new T.BoxGeometry(0.12, 0.12, armLen), stemMat);
          if (inwardX !== 0) {
            arm.rotation.y = inwardX > 0 ? Math.PI / 2 : -Math.PI / 2;
            arm.position.x = inwardX * (armLen / 2);
          } else {
            arm.rotation.y = inwardZ > 0 ? Math.PI : 0;
            arm.position.z = inwardZ * (armLen / 2);
          }
          arm.position.y = 0.10 + stemH; // connect to the pole top (stem top)
          arm.castShadow = false;
          arm.receiveShadow = false;
          arm.userData.noInk = true;
          post.add(arm);
        }
        var halo = new T.Mesh(new T.PlaneGeometry(LANTERN.glow, LANTERN.glow), haloMat);
        halo.position.set(head.position.x, head.position.y, head.position.z);
        if (camera && BB) BB.faceCamera(halo, camera);
        halo.userData.noInk = true;
        post.add(halo);
        group.add(post);
        ticks.push(function (t) {
          var b = breath(t, bc.period, bc.amp);
          bmat.opacity = bc.intensity * b;
          bmesh.scale.setScalar(0.94 + 0.06 * b);
          haloT = b;
        });
        counts.beacon++;
      });
      if (lamps.length) {
        ticks.push(function () { haloMat.opacity = 0.42 * haloT; });
      }
    }

    // 1b) F0013 — the water shimmer: soft moonlight/lantern glints on the water
    //     tiles that touch a streetlamp anchor — one additive quad per tile,
    //     alpha breathing on a per-tile phase (no new light, no shadow caster).
    var shims = glow ? waterShimmer(desc) : [];
    shims.forEach(function (a, i) {
      var smat = new T.MeshBasicMaterial({
        map: glow, color: rgb(T, SHIMMER.color), transparent: true, opacity: SHIMMER.alpha,
        blending: T.AdditiveBlending, depthWrite: false
      });
      var m = new T.Mesh(new T.PlaneGeometry(SHIMMER.size, SHIMMER.size), smat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(a.x, a.y + 0.03, a.z);
      m.userData.noInk = true;
      m.renderOrder = 2;
      m.name = "WaterShimmer" + i;
      group.add(m);
      ticks.push(function (t) {
        var b = breath(t, SHIMMER.period, 0.5);
        smat.opacity = SHIMMER.alpha * b;
        m.scale.setScalar(0.92 + 0.08 * b);
      });
      counts.shimmer++;
    });

    // 2) the chimney smoke — one puff quad per column, camera-facing (the lens
    //    never orbits, D141 — faced once at build, then only moved / scaled)
    var smokes = puff ? smokeAnchors(desc) : [];
    smokes.forEach(function (a, i) {
      var smat = new T.MeshBasicMaterial({
        map: puff, transparent: true, depthWrite: false, opacity: 0, side: T.DoubleSide
      });
      var m = new T.Mesh(new T.PlaneGeometry(1, 1), smat);
      m.position.set(a.x, a.y, a.z);
      if (camera && BB) BB.faceCamera(m, camera);
      m.userData.noInk = true;
      m.name = "Smoke" + i;
      group.add(m);
      ticks.push(function (t) {
        var s = smokeOf(t, a.phase);
        m.position.set(a.x + s.u * SMOKE.drift, a.y + s.y, a.z);
        m.scale.setScalar(SMOKE.size * s.scale);
        smat.opacity = s.alpha;
      });
      counts.smoke++;
    });

    // 2b) F0013 — the ember sparks: warm embers rising from the village building
    //     chimneys (Inn / Foundry / Cottage) — one small additive quad per
    //     building, looping rise + fade like the smoke but faster and warmer.
    var embers = glow ? emberSparks(desc) : [];
    embers.forEach(function (a, i) {
      var emat = new T.MeshBasicMaterial({
        map: glow, color: rgb(T, LANTERN.color), transparent: true, opacity: 0,
        blending: T.AdditiveBlending, depthWrite: false
      });
      var m = new T.Mesh(new T.PlaneGeometry(EMBER.size, EMBER.size), emat);
      m.position.set(a.x, a.y, a.z);
      if (camera && BB) BB.faceCamera(m, camera);
      m.userData.noInk = true;
      m.name = "EmberSpark" + i;
      group.add(m);
      ticks.push(function (t) {
        var u = frac(num(t) / EMBER.period + a.phase);
        m.position.set(a.x + u * EMBER.drift, a.y + u * (SMOKE.rise * 0.8), a.z);
        m.scale.setScalar(1 + u * (EMBER.grow - 1));
        emat.opacity = EMBER.opacity * Math.min(1, u * 5) * (1 - u);
      });
      counts.embers++;
    });

    // 3) the lantern sway — an ember box + an additive halo on a pivot that
    //    swings like a pendulum from each kept bridge post
    var posts = lanternAnchors(desc);
    if (posts.length) {
      var lgeo = new T.BoxGeometry(LANTERN.box, LANTERN.box * 1.35, LANTERN.box);
      var C = (Pal && Pal.COLORS) || {};
      var lmat = Mat.makeToonMaterial({ color: C.ember || "#f97316" });
      var gmat = glow ? new T.MeshBasicMaterial({
        map: glow, color: rgb(T, LANTERN.color), transparent: true, opacity: LANTERN.glowOpacity,
        blending: T.AdditiveBlending, depthWrite: false
      }) : null;
      var ggeo = new T.PlaneGeometry(LANTERN.glow, LANTERN.glow);
      posts.forEach(function (a, i) {
        var pivot = new T.Group();
        pivot.name = "Lantern" + i;
        pivot.position.set(a.x, a.y, a.z);
        var body = new T.Mesh(lgeo, lmat);
        body.position.set(0, -LANTERN.drop, 0);
        body.castShadow = false;
        body.receiveShadow = false;
        body.userData.noInk = true;
        pivot.add(body);
        if (gmat) {
          var halo = new T.Mesh(ggeo, gmat);
          halo.position.set(0, -LANTERN.drop, 0);
          if (camera && BB) BB.faceCamera(halo, camera);
          halo.userData.noInk = true;
          pivot.add(halo);
        }
        group.add(pivot);
        ticks.push(function (t) {
          pivot.rotation.z = sway(t, a.phase, LANTERN.period, LANTERN.swayDeg);
        });
        counts.lanterns++;
      });
    }

    // 4) the spore / dust motes — additive specks drifting in a slow loop
    var motes = glow ? motesOf(desc) : [];
    if (motes.length) {
      var mmat = new T.MeshBasicMaterial({
        map: glow, color: rgb(T, MOTES.color), transparent: true, opacity: MOTES.opacity,
        blending: T.AdditiveBlending, depthWrite: false
      });
      var mgeo = new T.PlaneGeometry(MOTES.size, MOTES.size);
      var mgroup = new T.Group();
      mgroup.name = "Motes";
      motes.forEach(function (a) {
        var m = new T.Mesh(mgeo, mmat);
        m.position.set(a.x, a.y, a.z);
        if (camera && BB) BB.faceCamera(m, camera);
        m.userData.noInk = true;
        mgroup.add(m);
        ticks.push(function (t) {
          var w = num(t) * a.speed;
          var ux = Math.sin((w / MOTES.period) * TAU + a.phase);
          var uz = Math.cos((w / (MOTES.period * 0.8)) * TAU + a.phase * 1.7);
          var uy = frac(num(t) / MOTES.period + a.phase / TAU);
          m.position.set(a.x + ux * MOTES.driftX, a.y + uy * MOTES.rise, a.z + uz * MOTES.driftZ);
        });
        counts.motes++;
      });
      group.add(mgroup);
    }

    // F0013 — the fireflies: warm amber specks drifting over the Whispering Woods tiles (woods theme / overworld w+g).
    var flies = glow ? firefliesOf(desc) : [];
    if (flies.length) {
      var fmat = new T.MeshBasicMaterial({
        map: glow, color: rgb(T, FIREFLIES.color), transparent: true, opacity: FIREFLIES.opacity,
        blending: T.AdditiveBlending, depthWrite: false
      });
      var fgeo = new T.PlaneGeometry(FIREFLIES.size, FIREFLIES.size);
      var fgroup = new T.Group();
      fgroup.name = "Fireflies";
      flies.forEach(function (a) {
        var m = new T.Mesh(fgeo, fmat);
        m.position.set(a.x, a.y, a.z);
        if (camera && BB) BB.faceCamera(m, camera);
        m.userData.noInk = true;
        fgroup.add(m);
        ticks.push(function (t) {
          var w = num(t) * a.speed;
          var ux = Math.sin((w / FIREFLIES.period) * TAU + a.phase);
          var uz = Math.cos((w / (FIREFLIES.period * 0.8)) * TAU + a.phase * 1.7);
          var uy = frac(num(t) / FIREFLIES.period + a.phase / TAU);
          m.position.set(a.x + ux * FIREFLIES.driftX, a.y + uy * FIREFLIES.rise, a.z + uz * FIREFLIES.driftZ);
        });
        counts.fireflies++;
      });
      group.add(fgroup);
    }


    //    registry is present (two glide the connected waterway — under the
    //    arched bridges — three stay moored); the procedural skiff is the
    //    fallback. Every hull bobs and rolls; a glide craft walks its path
    //    ping-pong with cosine-eased turnarounds and its yaw rides the travel
    //    direction (bow +X), so the channel axis keeps the hulls in line.
    var boats = boatsOf(desc, prm.boats);
    var boatHolders = [];
    boats.forEach(function (b, i) {
      var holder = new T.Group();
      holder.name = "Boat" + i;
      holder.add(boatMesh(T, Mat, Pal, "Boat" + i));
      group.add(holder);
      boatHolders.push(holder);
      counts.boats++;

      // F0013 boat wakes: create wake quads for glide boats only
      var wakes = [];
      if (b.mode === "glide" && glow) {
        for (var wi = 0; wi < BOAT_WAKE.count; wi++) {
          var plane = new T.PlaneGeometry(BOAT_WAKE.size, BOAT_WAKE.size);
          var mat = new T.MeshBasicMaterial({
            map: glow,
            color: rgb(T, BOAT_WAKE.color),
            transparent: true,
            opacity: 0,
            blending: T.AdditiveBlending,
            depthWrite: false
          });
          var quad = new T.Mesh(plane, mat);
          quad.rotation.x = -Math.PI / 2;
          quad.userData.noInk = true;
          quad.visible = false;
          group.add(quad);            // world-space parent: survives the holder mesh swap
          wakes.push(quad);
          counts.wakes++;
        }
      }
      b.wakes = wakes;
    });

    if (boats.length) {
      var MR = RPG.Render3D.ModelRegistry, Units = RPG.Render3D.Units;
      if (MR && typeof MR.load === "function") {
        MR.load(BOATS.model).then(function (gltf) {
          if (!gltf || !gltf.root) return;   // the fallback skiffs stay
          boatHolders.forEach(function (holder) {
            while (holder.children.length) holder.remove(holder.children[0]);
            var hull = gltf.root.clone(true);
            hull.traverse(function (o) { if (o.isMesh) o.userData.registry = true; });
            if (Units && typeof Units.applyTint === "function") {
              Units.applyTint(hull, {
                wood: (Pal.COLORS && Pal.COLORS.timberBridge) || "#4b382a",
                cloth: (Pal.COLORS && Pal.COLORS.ochre) || "#8a6a3c",
                stone_dark: (Pal.COLORS && Pal.COLORS.stoneDark) || "#333b47"
              }, { castShadow: true, receiveShadow: true });
            }
            hull.scale.setScalar((holder.userData && holder.userData.mode) === "glide" ? BOATS.scaleGlide : BOATS.scaleMoored);
            holder.add(hull);
          });
        }, function () { /* registry rejected — the fallback skiffs stay */ });
      }
    }

    // 5b) F0017 - ambient critters: bob/sway hosts at the deterministic anchors,
    // each playing its idle animation from the mesh registry (none => nothing).
    var critterHolders = [];
    crittersOf(desc).forEach(function (c, ci) {
      var holder = new T.Group(); holder.name = "Critter" + ci;
      holder.position.set(c.x, c.y, c.z); holder.rotation.y = c.rotY;
      group.add(holder); critterHolders.push(holder); counts.critters++;
    });
    if (critterHolders.length) {
      var MRc = RPG.Render3D.ModelRegistry;
      if (MRc && typeof MRc.load === "function") {
        var wanted = [];
        critterHolders.forEach(function (h, ci) {
          var m = crittersOf(desc)[ci].model; if (wanted.indexOf(m) < 0) wanted.push(m);
        });
        Promise.all(wanted.map(function (name) {
          return MRc.load(name).then(function (gltf) { return gltf; }, function () { return null; });
        })).then(function (list) {
          var byName = {}; wanted.forEach(function (name, i) { byName[name] = list[i]; });
          critterHolders.forEach(function (holder, ci) {
            var c = crittersOf(desc)[ci], gltf = byName[c.model];
            if (!gltf || !gltf.root) return;
            var root = gltf.root.clone(true);
            root.traverse(function (o) { if (o.isMesh) { o.userData.registry = true; } });
            // B0007: tint the raw GLB slot materials (flat grey → palette slots)
            // so the critters read as their actual meshes, never grey rock blobs.
            if (Units && typeof Units.applyTint === "function") {
              Units.applyTint(root, CRITTERS.tints[c.model] || {}, { castShadow: false, receiveShadow: false });
            }
            var mixer = null;
            if (gltf.animations && gltf.animations.length) {
              mixer = new T.AnimationMixer(root);
              for (var ai = 0; ai < gltf.animations.length; ai++) {
                if (gltf.animations[ai].name === "idle") { mixer.clipAction(gltf.animations[ai]).play(); break; }
              }
            }
            root.position.set(0, 0, 0); root.rotation.set(0, 0, 0);
            holder.add(root);
            var prevT = null;
            ticks.push(function (t) {
              holder.position.y = c.y + bob(t, c.phase, CRITTERS.period, CRITTERS.bob);
              holder.rotation.z = sway(t, c.phase + 0.5, CRITTERS.period * 1.3, CRITTERS.swayDeg);
              if (mixer) { var dt = prevT === null ? 1 / 60 : t - prevT; prevT = t; mixer.update(dt); }
            });
          });
        });
      }
    }

    boats.forEach(function (b, i) {
      var holder = boatHolders[i];
      if (b.mode === "glide") {
        var gLen = Math.sqrt((b.bx - b.ax) * (b.bx - b.ax) + (b.bz - b.az) * (b.bz - b.az)) || 1;
        var gPeriod = (gLen / (BOATS.glide || 0.3)) * 2;   // seconds for the round trip
        var gBaseY = (b.ay || 0) + 0.05; // T0202: enlarged hull sits higher flush on lowered canal water
        ticks.push(function (t) {
          var trip = frac(num(t) / gPeriod + b.phase);
          var s = trip < 0.5 ? trip * 2 : 2 - trip * 2;          // ping-pong 0 -> 1 -> 0
          var eased = 0.5 - 0.5 * Math.cos(Math.PI * s);         // slow drift at the turnarounds
          var fwd = trip < 0.5 ? 1 : -1;
          holder.position.set(
            b.ax + (b.bx - b.ax) * eased,
            gBaseY + bob(t, b.phase, BOATS.period, BOATS.bob),
            b.az + (b.bz - b.az) * eased);
          holder.rotation.z = sway(t, b.phase + 0.9, BOATS.period * 0.8, BOATS.rollDeg);
          var dx = fwd * (b.bx - b.ax), dz = fwd * (b.bz - b.az);

          // F0013 boat wakes: update per-side V wake quads
          if (b.wakes && b.wakes.length === BOAT_WAKE.count) {
            var baseAngle = Math.atan2(-dz, dx);
            var t = num(t);
            var alpha = BOAT_WAKE.alpha * (0.5 + 0.5 * Math.sin(t * TAU / BOAT_WAKE.period));
            var trail = BOAT_WAKE.trail;
            var V = Math.PI / 6; // 30 deg half-angle
            b.wakes.forEach(function (wq, i) {
              var side = i === 0 ? -1 : 1;
              var a = baseAngle + side * V;
              var tx = holder.position.x + Math.sin(a) * trail;
              var tz = holder.position.z - Math.cos(a) * trail;
              wq.position.set(tx, holder.position.y + 0.02, tz);
              wq.material.opacity = alpha;
              wq.visible = true;
            });
          }

          holder.rotation.y = Math.atan2(-dz, dx) + sway(t, b.phase * 0.5, BOATS.period * 2.6, 2);
        });
      } else {
        var mBaseY = (b.y || 0) + 0.05; // T0202: enlarged hull sits higher flush on lowered canal water
        holder.position.set(b.x, mBaseY, b.z);
        holder.rotation.y = b.rotY;
        ticks.push(function (t) {
          holder.position.y = mBaseY + bob(t, b.phase, BOATS.period, BOATS.bob);
          holder.rotation.z = sway(t, b.phase + 0.9, BOATS.period * 0.8, BOATS.rollDeg);
          holder.rotation.y = b.rotY + sway(t, b.phase * 0.5, BOATS.period * 2.6, 3);
        });
      }
    });

    // 6) T0091 — the distant valley skyline ring (Elcid only): dark-slate
    //    silhouette cones + sparse dead trees beyond the perimeter walls. The
    //    peaks ride ONE InstancedMesh, each tree is a tiny box build; no shadow
    //    casters (D220 budget), noInk (pure silhouettes), and the scene's fog
    //    pass (world3d applies it AFTER Motion builds) hazes them into the
    //    misty twilight horizon behind the North Gate / Chapel towers.
    var sky = skylineOf(desc);
    if (sky.peaks.length || sky.trees.length) {
      var sGroup = new T.Group();
      sGroup.name = "Skyline";
      sGroup.userData.polish = "skyline";
      var sC = (Pal && Pal.COLORS) || {};
      function skyHex(mix) {
        return (Pal && typeof Pal.mix === "function")
          ? Pal.mix(sC.mountain || "#262d38", sC.night || "#0d1016", mix)
          : "#1a212c";
      }
      if (sky.peaks.length) {
        var peakGeo = new T.ConeGeometry(1, 1, 5);
        if (T.InstancedMesh) {
          var pim = new T.InstancedMesh(peakGeo,
            Mat.makeToonMaterial({ color: "#ffffff" }), sky.peaks.length);
          pim.name = "SkylinePeaks";
          var pm4 = new T.Matrix4(), pq = new T.Quaternion(),
              pv = new T.Vector3(), ps = new T.Vector3(), pc = new T.Color();
          sky.peaks.forEach(function (p, i) {
            pv.set(p.x, SKYLINE.baseY + p.h * 0.5, p.z);
            ps.set(p.r, p.h, p.r);
            pm4.compose(pv, pq, ps);
            pim.setMatrixAt(i, pm4);
            pc.set(skyHex(p.mix));
            pim.setColorAt(i, pc);
          });
          pim.castShadow = false;
          pim.receiveShadow = false;
          pim.userData.noInk = true;
          sGroup.add(pim);
        } else {
          // the no-InstancedMesh fallback: one cone per peak, same numbers
          sky.peaks.forEach(function (p, i) {
            var cone = new T.Mesh(peakGeo, Mat.makeToonMaterial({ color: skyHex(p.mix) }));
            cone.scale.set(p.r, p.h, p.r);
            cone.position.set(p.x, SKYLINE.baseY + p.h * 0.5, p.z);
            cone.rotation.y = hash(i, 9, 59) * TAU;
            cone.castShadow = false;
            cone.receiveShadow = false;
            cone.userData.noInk = true;
            sGroup.add(cone);
          });
        }
        counts.skyline += sky.peaks.length;
      }
      if (sky.trees.length) {
        var trunkMat = Mat.makeToonMaterial({ color: skyHex(SKYLINE.toneNear) });
        var twigGeo = new T.BoxGeometry(1, 1, 1);
        sky.trees.forEach(function (tr, i) {
          var tg = new T.Group();
          tg.name = "DeadTree" + i;
          tg.position.set(tr.x, SKYLINE.baseY, tr.z);
          var trunk = new T.Mesh(twigGeo, trunkMat);
          trunk.scale.set(SKYLINE.treeTrunk, tr.h, SKYLINE.treeTrunk);
          trunk.position.y = tr.h * 0.5;
          tg.add(trunk);
          for (var b = 0; b < 3; b++) {
            var bh = tr.h * (0.34 + b * 0.18);          // the branch's height on the trunk
            var bl = tr.h * (0.16 + hash(i, 10 + b, 60) * 0.2);   // its reach
            var ba = b * 2.1 + hash(i, b, 61) * TAU;     // its heading
            var br = new T.Mesh(twigGeo, trunkMat);
            br.scale.set(SKYLINE.treeBranch, bl, SKYLINE.treeBranch);
            br.position.set(Math.cos(ba) * bl * 0.5, bh, Math.sin(ba) * bl * 0.5);
            br.rotation.z = Math.cos(ba) * (0.55 + hash(i, b, 62) * 0.35);
            br.rotation.x = -Math.sin(ba) * (0.55 + hash(i, b, 62) * 0.35);
            tg.add(br);
          }
          tg.rotation.y = hash(i, 13, 63) * TAU;
          tg.rotation.z = tr.lean * 0.3;
          tg.traverse(function (m) {
            if (!m.isMesh) return;
            m.castShadow = false;
            m.receiveShadow = false;
            m.userData.noInk = true;
          });
          sGroup.add(tg);
          counts.skyline++;
        });
      }
      group.add(sGroup);
    }

    if (!group.children.length) return null;
    scene.add(group);
    function update(t) {
      var tt = num(t);
      // F0013 footprints: advance puff animation
      if (footPuffs.length) footPuff(tt);
      for (var i = 0; i < ticks.length; i++) ticks[i](tt);
    }
    update(0);
    return { group: group, update: update, counts: counts };
  }

  RPG.Render3D.WorldMotion = {
    BEACON: BEACON, SMOKE: SMOKE, LANTERN: LANTERN, MOTES: MOTES, BOATS: BOATS,
    SKYLINE: SKYLINE, skylineOf: skylineOf,
    breath: breath, sway: sway, bob: bob, smokeOf: smokeOf, hash: hash,
    beaconOf: beaconOf, lampsOf: lampsOf, smokeAnchors: smokeAnchors, lanternAnchors: lanternAnchors,
    moteTiles: moteTiles, motesOf: motesOf, boatsOf: boatsOf,
    // E72 batch 2 (D264 ✅, 2026-12-19) — framing & drift
    RIDGE: RIDGE, CAPS: CAPS, ANCHORS: ANCHORS, DRIFT: DRIFT,
    glyphAt: glyphAt, rimColumns: rimColumns, roadTiles: roadTiles, roadNeighbours: roadNeighbours,
    roadCaps: roadCaps, roadShoulders: roadShoulders,
    applyRidge: applyRidge, applyCaps: applyCaps, applyAnchors: applyAnchors,
    dress: dress, pineModels: pineModels, crittersOf: crittersOf,
    build: build
  };
})((window.RPG = window.RPG || {}));

