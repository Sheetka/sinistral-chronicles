(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · WORLD (E35-L4, D121 · D158 · D159 · D161) — the 3D world scene.
  //
  // Thin THREE layer over the PURE scene description (src/render3d/sceneWorld.js):
  // it turns one `SceneWorld.build()` result into a live three.js scene + the
  // locked world lens. Layer A was the style sheet; **layer B is wired** behind
  // the world renderer (`world3dRenderer.js`) — the D158 45° lens, the D159
  // tilt-shift band, the D161 stepped ground. `hero: false` skips the single
  // style-sheet rig so the renderer can spawn every party / NPC / monster rig.
  //
  //  - lens(pitchDeg, { yawDeg, distance, target, fovDeg })  a clone of the
  //    locked `worldDiorama` preset (yaw 0 straight on · fov 30 · distance 32 ·
  //    target [0, 0.4, 0]); D158 pinned the pitch at 45° / the yaw at 0°, and
  //    **D253** (E79 "Breathing Room", 2026-12-19) pulls the lens back and tips
  //    it: pitch **40°** · distance **32** · fov 30° · yaw 0° — the lens never
  //    orbits (D141). `AHEAD` (1.5 u north) + `softClampTarget` (the soft
  //    ocean-edge clamp, SHORE.reach 6 / give 0.35) frame the leader lower-centre
  //    and hold the camera near the shore — pure, headless-safe.
  //  - outlineOptions({ width, height, tilt })  the ink-pass options the world
  //    frame uses: perspective depth (the lens is perspective), the world NEAR /
  //    FAR, plus the D159 tilt-shift (top / bottom 12 %, radius 4 texels). Pass
  //    `tilt: false` for the sharp A/B.
  //  - buildScene(desc, { preset, lens, hero, textures, extent, shadowMapSize,
  //    width, height }) -> Promise<{ scene, camera, preset, hero, desc,
  //    update(dt) }>
  //      · ground  — one shared unit box per tile, a column from `baseY` up to
  //        the tile's height: water sinks, highlands and ridges step, cliffs
  //        show their faces (D161), all through the 6-step toon material;
  //      · props   — gates / nodes / chests are the shipped PNG as a
  //        camera-facing cutout (D129 / D139) + a blob shadow (D138);
  //        canopies (`tree_oak`), boulders (`rock_boulder`) and pillars
  //        (`pillar_stone`) are the Blender meshes of scripts/blender/*.py
  //        (D140) loaded through ModelRegistry, tinted to the world palette
  //        and shadowed by a blob; grass tufts + the village inn are still
  //        code-built PLACEHOLDER boxes, and a prop whose mesh failed to
  //        load keeps its placeholder box as the D129 fallback;
  //      · lights  — the 2D pass's own warm / cold pools as additive ground
  //        decals (canvas radial gradient, no PNG), flickering together;
  //      · hero    — the scripted rig (units.js) tinted per hero (D126), at
  //        the D136 / D137 world scale ×1.3, on the level of its spawn tile.
  //
  // Headless-safe: THREE is only touched INSIDE the functions, so Node can
  // require this file (smoke-test / validate-art) without a browser.
  // =========================================================================

  var PITCH_DEG = 40;                       // D253 (2026-12-19 — E79 lens pass; was D158 45)
  var TILT = Object.freeze({ top: 0.12, bottom: 0.12, radius: 4 });   // D159
  var LIGHT_BASE_YAW = 0;                   // the rig is authored for a yaw-0 camera

  // ---------------------------------------------------------------------------
  // Per-area camera distance + the instance scroll-zoom / middle-mouse pan
  // (2026-12-28, user pick). The locked `worldDiorama` preset (40 / 42 / 30)
  // stays untouched; each area build clones it with the distance below.
  //   - overworld : pulled back to 50 (wide continent framing)
  //   - instances : closed in to 34 (street-scale readability); wheel zoom
  //                 walks the distance from 34 down to INSTANCE_CAM_MIN_DIST.
  // ---------------------------------------------------------------------------
  var WORLD_CAM_DIST = 50;
  var INSTANCE_CAM_DIST = 34;
  var INSTANCE_CAM_MIN_DIST = 13;
  var CAM_ZOOM_MAX = INSTANCE_CAM_DIST / INSTANCE_CAM_MIN_DIST;   // 2.615x
  // the middle-mouse edge-peek pan (press MMB once to toggle): outer 12 % band,
  // up to 1.6 u sideways / 1.2 u along z, ramped linearly toward the edge.
  var EDGE_PAN = Object.freeze({ band: 0.12, maxX: 1.6, maxZ: 1.2 });
  function camDistanceFor(areaType) {
    return areaType === "overworld" ? WORLD_CAM_DIST : INSTANCE_CAM_DIST;
  }
  // normalized pointer (nx, ny in -1..1, 0 = screen centre) -> peek offset {x, z}.
  // pointer right -> reveal the east side (target +x); pointer down -> south (+z).
  function edgePanOffset(nx, ny) {
    var b = EDGE_PAN.band;
    function ramp(u) {           // u in -1..1
      var v = (Math.abs(u) - (1 - 2 * b)) / (2 * b);
      if (v < 0) v = 0; else if (v > 1) v = 1;
      return u < 0 ? -v : v;
    }
    var rx = ramp(Math.max(-1, Math.min(1, nx)));
    var rz = ramp(Math.max(-1, Math.min(1, ny)));
    return { x: rx * EDGE_PAN.maxX, z: rz * EDGE_PAN.maxZ };
  }
  var BLOB_FALLBACK = { x: 0.16, z: 0.11 }; // Materials.BLOB_OFFSET
  // E79 "Breathing Room" (D253, picked on the docs/samples/e79-breathing-room.html sheet):
  //  - AHEAD  the camera target sits this many units NORTH (-z) of the leader, so the
  //           leader reads lower-centre and the road north opens up
  //  - SHORE  the soft ocean-edge clamp: the frame may reach REACH tiles of sea past
  //           the island's land bounds; beyond that hold the leader only drags the
  //           camera GIVE of the overflow
  var AHEAD = 1.5;
  var SHORE = Object.freeze({ reach: 6, give: 0.35 });

  // the Blender prop meshes' tint slots (D140 · bible §14.5): slot name in the
  // GLB -> Palette.COLORS key. The mesh scripts ship neutral grey materials;
  // these are the world's own tones (the plateau / moss / stone ramps).
  var PROP_TINT_KEYS = Object.freeze({
    bark: "grip", leaf: "moss", leaf_dark: "mossDark",
    rock: "highland", rock_light: "stone",
    peak: "highland", peak_light: "stone",
    stone: "stone", stone_dark: "stoneDark",
    plaster: "plaster", wall: "stoneDark", roof_crimson: "crimson",
    roof_slate: "slate", metal: "steel", glass_warm: "warm",
    hollow: "night", wisp: "rift", wood: "timberBridge", ember: "ember",
    moss: "moss", rift: "rift",
    grove_leaf: "groveLeaf", grove_leaf_dark: "groveLeafDark",
    canopy: "mossDark", building: "stone", foundation: "stoneDark",
    cloth: "ochre"          // T0089: the prop_* awnings / banners / sail cloth
  });
  // D219 — a named per-prop override of the slots above: the choppable oak node
  // mounts tree_oak with the grove greens + a warm trunk, so it reads apart from
  // the overworld canopies (its leaf / bark slots only; every other slot stays)
  var PROP_TINT_VARIANTS = Object.freeze({
    choppable: Object.freeze({ leaf: "groveLeaf", leaf_dark: "groveLeafDark", bark: "ochre" }),
    mossDark: Object.freeze({ wall: "mossDark" }),
    // T0121: the overworld forest's 3 canopy shades — the default moss tone,
    // the grove greens (a broad oak read), and a darker pine read
    treeGrove: Object.freeze({ leaf: "groveLeaf", leaf_dark: "groveLeafDark", bark: "ochre" }),
    treeDark: Object.freeze({ leaf: "mossDark", leaf_dark: "night", bark: "grip" }),
    // B0029 — north mountain rim meshes tint dark-slate so rolling peaks blend into horizon fog
    ridgeSlate: Object.freeze({ wall: "stoneDark" }),
    // T0089 — the Elcid roof pass: the bld_* GLBs carry one roof slot
    // (roof_slate); the inn + scalehouse warm it to terracotta-red, the
    // apothecary cools it to a muted green (worldMaps tintVariant keys).
    roofTerracotta: Object.freeze({ roof_slate: "terracotta" }),
    roofGreen: Object.freeze({ roof_slate: "roofGreen" }),
    // T0139 - the overworld POI gates weather into the map: the bright stone /
    // plaster slots tone down toward the dark highland ramp (the town_elcid +
    // dungeon_peak gates), and the Whispering Woods grove warm bark root
    // mound + trunks go mossy dark so the grove sits in its leaf-litter apron
    // instead of on a stark tan pad of raw grass.
    poiWeathered: Object.freeze({ stone: "highland", plaster: "highland" }),
    grovePoi: Object.freeze({ bark: "mossDark" })
  });
  function propTintFor(Pal, variant) {
    var t = {};
    for (var slot in PROP_TINT_KEYS) t[slot] = Pal.COLORS[PROP_TINT_KEYS[slot]];
    // D219 (user pick 2026-12-18): a per-prop tint variant — the choppable oak
    // node reuses the tree_oak mesh with the grove greens and a warm bark
    var v = variant && PROP_TINT_VARIANTS[variant];
    if (v) for (var k in v) t[k] = Pal.COLORS[v[k]];
    return t;
  }
  // the blob-shadow radius per prop kind, at meshScale 1 (D138) — node / chest
  // added with D219 (the resource placeholders + the choppable oak's 0.46)
  var PROP_BLOB = Object.freeze({ canopy: 0.52, peak: 0.50, boulder: 0.34, pillar: 0.30, gate: 0.80, rift: 0.62, bridge: 0.30, node: 0.46, chest: 0.38 });
  // T0133: the landmark gate ember glow - one additive halo quad per `ember`
  // part (windows, sconces, torches) + the slow breathe in the update loop.
  var GATE_EMBER = Object.freeze({ glow: 0.52, opacity: 0.46 });
  // T0148: per-model blob-shadow radius for town_props (D138) — overrides the kind fallback for specific models
  var PROP_BLOB_MODEL = Object.freeze({ prop_market_stall: 0.46, prop_crates: 0.42, prop_bench: 0.34, prop_planter: 0.28, prop_cottage: 0.55, rock_boulder: 0.24 });
  // T0148: thin props that draw no blob shadow
  var PROP_BLOB_SKIP = Object.freeze({ prop_fence: true, prop_sign_scales: true, prop_sign_inn: true, prop_sign_foundry: true, prop_sign_apothecary: true, prop_banner: true });
  // E69 Patch #2 (D237): the bridge span ships as 7 nodes — the deck
  // (`bridge_span`) + six trim pieces — so a multi-tile crossing can keep only
  // its OUTER rails and corner posts. Each trim names the sides of sceneWorld's
  // `rails` mask it needs: w / e = the rail sides (mesh local -X / +X), n / s =
  // the walk ends (mesh local -Z / +Z).
  var BRIDGE_TRIMS = Object.freeze({
    rail_w: Object.freeze(["w"]),
    rail_e: Object.freeze(["e"]),
    post_wn: Object.freeze(["w", "n"]),
    post_ws: Object.freeze(["w", "s"]),
    post_en: Object.freeze(["e", "n"]),
    post_es: Object.freeze(["e", "s"])
  });
  // null = not a bridge trim; true / false = the piece's visibility off the mask
  function bridgeTrimVisible(name, rails) {
    var sides = BRIDGE_TRIMS[name];
    if (!sides) return null;
    if (!rails) return true;
    for (var i = 0; i < sides.length; i++) if (rails[sides[i]] === false) return false;
    return true;
  }

  // E69 "Grounded Stone" — the polish block (D221–D227). One opt-in flag on
  // buildScene: `polish: true` (or an object of overrides). Until the ship turns
  // it on, every branch below is skipped and the scene is the shipped D161 look.
  var POLISH = Object.freeze({
    water: true,          // D222: merged water mesh + shader (shore tint · ripple · foam)
    apron: true,          // D210: the 4 sea bands merged into one vertex-coloured draw
    bridges: true,        // D226: bridge props are Blender spans
    ambientColor: "shadowIndigo", ambientIntensity: 0.20,   // Gloomy rainy pass: darker cool ambient
    // T0214: lower key/rim further so warm lanterns & windows pop against the gloom
    keyIntensity: 0.55,
    rimIntensity: 0.15,
    // E69 Patch #2 (D237, signed off 2026-12-19 — "Clear Sight"): the deep
    // haze starts past the world lens. T0159: push bands back slightly and lighten
    // amounts so background buildings/terrain separate cleanly.
    // T0232 — extend ocean plane endlessly into fog; soften the horizon cutoff
    fog: { color: "hazeDeep", amt: [0.08, 0.16, 0.28, 0.42], edges: [32, 38, 44, 50], dither: 2.5, height: 2 },
    grade: { amount: 1, shadow: [0.84, 0.90, 1.12], hi: "parchment" },   // D227: luma-split grade
    ripple: 0.18, foamWidth: 0.09, foamAmt: 0.55, foamDither: 0, glint: 0.08,
    // E69 Patch #2 (D237) — the overworld tune knobs (signed off 2026-12-19):
    foamTone: "foamMuted",   // Palette key of the foam rim tone (foamMuted shipped · foamSlate alt)
    // T0139 - soften, not exempt: the landmark gates take a partial share of
    // the haze (gateFog) so distant POIs sit in the same atmospheric depth as
    // the adjacent terrain while keeping a little presence (locked user pick).
    noFogGates: false,       // true = the landmark gate meshes skip the distance haze (userData.noFog)
    gateFog: 0.50,           // 0..1 - the fraction of the haze a gate mesh still receives (T0139)
    bridgeEdges: true,       // true = a span keeps only its outer rails + corner posts (sceneWorld's `rails` mask)
    trimShadows: true,       // false = the bridge trims cast no shadow (receiving stays) — kept ON (D237)
    shadowBias: -0.0008, shadowNormalBias: 0.03,  // the key light's shadow bias (D143 values, unchanged)
    // E69 Pass 2 (D221 · D224, 2026-12-19): OFF by default — the branches flip
    // on only after the pass-2 D89 sheet (docs/samples/e69-pass2-sample.html)
    // is signed off. `mergedGround` = ONE merged BufferGeometry per ground
    // colour (top quads + cliff sides, baked AO/grain, ~10 draws instead of
    // ~600 boxes); `stepRead` = the ground toon material's dot(normal, up)
    // step (top faces lit, side faces snapped a band darker).
    mergedGround: true,
    stepRead: false,
    // T0119: chamfered & sloped shorelines — coastal land tiles are owned by
    // the in-tile embankment inside groundMesh() (bevel / toe ramp /
    // height-blended vertex colours) rather than a separate shore-bank mesh.
    // T0131: coastal tiles still skip the merged ground so the embankment
    // is their only ground surface. T0132: the T0131 waterline rock scatter
    // is removed — no rock props on the shoreline.
    shores: true,
    // T0120: subtle horizon fog (exp2, low density, behind the 4-band Bayer fog)
    fogExp2: true,
    // T0159: boost torch PointLight intensity at Elcid village gate for warm/cool contrast
    torchIntensity: 1.45
  });
  // Instance water profile — calmer, less foam, softer glint
  var INSTANCE_WATER = Object.freeze({ ripple: 0.10, glint: 0.03, foamAmt: 0.40 });
  function polishOf(o) {
    if (!o.polish) return null;
    if (o.polish === true) return POLISH;
    var p = {}, k;
    for (k in POLISH) p[k] = POLISH[k];
    for (k in o.polish) p[k] = o.polish[k];
    if (o.polish.fog) { p.fog = {}; for (k in POLISH.fog) p.fog[k] = POLISH.fog[k]; for (k in o.polish.fog) p.fog[k] = o.polish.fog[k]; }
    if (o.polish.grade) { p.grade = {}; for (k in POLISH.grade) p.grade[k] = POLISH.grade[k]; for (k in o.polish.grade) p.grade[k] = o.polish.grade[k]; }
    return p;
  }

  function three() {
    if (typeof window === "undefined" || !window.THREE) {
      throw new Error("Render3D.World3D needs window.THREE (vendor/three.min.js r147)");
    }
    return window.THREE;
  }

  function clonePreset(p) {
    var o = {};
    for (var k in p) o[k] = p[k];
    o.target = (p.target || [0, 0, 0]).slice();
    return o;
  }

  // the world lens: the locked worldDiorama preset, pitch 40 · distance 32 ·
  // yaw 0 (D253 — was pitch 45 · distance 26, D158 / D210), with an optional
  // distance / target override (the style sheet's wide island view) and an
  // optional yaw override (the sheet's side A/B)
  function lens(pitchDeg, o) {
    var Pj = RPG.Render3D.Projection;
    var p = clonePreset(Pj.CAMERAS.worldDiorama);
    if (typeof pitchDeg === "number") p.pitchDeg = pitchDeg;
    if (o && typeof o.yawDeg === "number") p.yawDeg = o.yawDeg;
    if (o && typeof o.distance === "number") p.distance = o.distance;
    if (o && o.target) p.target = o.target.slice();
    if (o && typeof o.fovDeg === "number") p.fovDeg = o.fovDeg;
    return p;
  }

  // the camera for a preset (perspective when it has a fovDeg, ortho otherwise);
  // `far` widens the far plane for a pulled-back lens (the island overview)
  function makeCamera(preset, width, height, far) {
    var T = three(), Pj = RPG.Render3D.Projection;
    var cam;
    if (Pj.isPerspective(preset)) {
      cam = new T.PerspectiveCamera(preset.fovDeg, width / height, Pj.NEAR, far || Pj.FAR);
    } else {
      var b = Pj.orthoBounds(preset, { width: width, height: height });
      cam = new T.OrthographicCamera(b.left, b.right, b.top, b.bottom, b.near, far || b.far);
    }
    var pos = Pj.cameraPosition(preset);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.lookAt(preset.target[0], preset.target[1], preset.target[2]);
    return cam;
  }

  // D210: the far plane follows the lens — the world lens sits further back (distance
  // 26) and the open-sea apron runs out to the horizon. One formula for the camera and
  // the ink pass, so the perspective depth linearisation matches the real far plane.
  function farFor(preset) {
    var Pj = RPG.Render3D.Projection;
    var d = (preset && typeof preset.distance === "number") ? preset.distance : 20;
    return Math.max(Pj.FAR, d + 70);
  }

  // E79 (D253) — the soft ocean-edge clamp, pure numbers (headless-safe). Same maths
  // the sign-off sheet ships page-local; `softClampTarget` is now the real camera path.
  //  - frameHalf: the ground half-width the stage sees left-to-right at the target's row
  //  - frameDepth: how far the frame's top / bottom edge reaches past the target along z
  //  - landBounds: the island's land tiles (every non-water tile) in unit coords
  function frameHalf(preset, buffer) {
    var Pj = RPG.Render3D.Projection, b = buffer || Pj.STAGE;
    var l = Pj.unprojectGround(0, b.height * 0.5, preset, b, 0);
    var r = Pj.unprojectGround(b.width, b.height * 0.5, preset, b, 0);
    if (!l || !r) return 0;
    return Math.abs(r[0] - l[0]) / 2;
  }
  function frameDepth(preset, buffer) {
    var Pj = RPG.Render3D.Projection, b = buffer || Pj.STAGE;
    var top = Pj.unprojectGround(b.width * 0.5, 0, preset, b, 0);
    var bot = Pj.unprojectGround(b.width * 0.5, b.height, preset, b, 0);
    var tz = (preset && preset.target) ? preset.target[2] : 0;
    return { far: top ? Math.abs(top[2] - tz) : 0, near: bot ? Math.abs(bot[2] - tz) : 0 };
  }
  function landBounds(desc) {
    var Pj = RPG.Render3D.Projection;
    var minTx = 1e9, maxTx = -1e9, minTy = 1e9, maxTy = -1e9;
    ((desc && desc.tiles) || []).forEach(function (t) {
      if (t.kind === "water" || t.kind === "ridge") return;   // E72 b2: the ridge band is scenery past the shore
      if (t.tx < minTx) minTx = t.tx;
      if (t.tx > maxTx) maxTx = t.tx;
      if (t.ty < minTy) minTy = t.ty;
      if (t.ty > maxTy) maxTy = t.ty;
    });
    if (minTx > maxTx) return null;
    var a = Pj.tileCenter(minTx, minTy, desc.cols, desc.rows);
    var b = Pj.tileCenter(maxTx, maxTy, desc.cols, desc.rows);
    return { minX: a[0], maxX: b[0], minZ: a[2], maxZ: b[2] };
  }
  function softClampTarget(tgt, preset, desc, o) {
    var L = landBounds(desc);
    if (!L) return tgt;
    var reach = (o && typeof o.reach === "number") ? o.reach : SHORE.reach;
    var give = (o && typeof o.give === "number") ? o.give : SHORE.give;
    var hw = frameHalf(preset), fd = frameDepth(preset);
    function hold(v, lo, hi) {
      if (lo > hi) return (lo + hi) / 2;          // the frame is wider than map + reach
      if (v < lo) return lo + (v - lo) * give;
      if (v > hi) return hi + (v - hi) * give;
      return v;
    }
    // the frame's GROUND edges are held: both x (west / east) sides and the near
    // (bottom) z edge. The far (top) edge is not a shoreline — at the D253 pitch it
    // runs out to the horizon haze, so holding it would pin the camera to the south
    // half of the island and undo the lower-centre framing (at spawn the leader would
    // sit ABOVE centre, at the north gate almost at the top). The sign-off sheet's
    // page-local clamp (docs/samples/e79-breathing-room.html) held it too; pass
    // `{ far: true }` to restore that exact reading.
    var x = hold(tgt[0], (L.minX - reach) + hw, (L.maxX + reach) - hw);
    var zLo = (o && o.far) ? ((L.minZ - reach) + fd.far) : -Infinity;
    var z = hold(tgt[2], zLo, (L.maxZ + reach) - fd.near);
    return [x, tgt[1], z];
  }

  // the ink pass the world frame uses: perspective + the D159 tilt-shift bands
  function outlineOptions(o) {
    var Pj = RPG.Render3D.Projection;
    var s = o || {};
    var res = {
      width: s.width || Pj.STAGE.width,
      height: s.height || Pj.STAGE.height,
      perspective: true, near: Pj.NEAR, far: s.far || Math.max(Pj.FAR, 400)
    };
    if (s.tilt !== false) {
      res.tiltShift = s.tiltShift || { top: TILT.top, bottom: TILT.bottom, radius: TILT.radius };
    }
    // E69 (D227): the optional luma-split grade — only forwarded when the caller
    // passes one (the shipped renderer passes none → uGradeAmt 0)
    if (s.grade) res.grade = s.grade;
    return res;
  }
  // the camera's up axis projected on the ground (screen-up for a floor unit)
  function groundUp(bs) {
    var x = bs.up[0], z = bs.up[2];
    var len = Math.sqrt(x * x + z * z) || 1;
    return [x / len, 0, z / len];
  }

  // D138 / D145: the blob shadow sits lower-right ON SCREEN whatever the lens
  // yaw — Materials.BLOB_OFFSET expressed in the lens's own axes
  function blobOffsetFor(cam) {
    var Pj = RPG.Render3D.Projection;
    var Mat = RPG.Render3D.Materials;
    var bs = Pj.basis(cam || Pj.CAMERAS.worldDiorama);
    var gu = groundUp(bs);
    var ox = (Mat && Mat.BLOB_OFFSET && Mat.BLOB_OFFSET.x) || BLOB_FALLBACK.x;
    var oy = (Mat && Mat.BLOB_OFFSET && Mat.BLOB_OFFSET.z) || BLOB_FALLBACK.z;
    return { offsetX: bs.right[0] * ox - gu[0] * oy, offsetZ: bs.right[2] * ox - gu[2] * oy };
  }

  // the D128 identity piece + weapon / shield flags, read off heroes.js (same
  // rules as battle3d.js so a hero looks the same on both screens)
  function heroDefOf(heroId) {
    var H = (RPG.Data && RPG.Data.HEROES) || {};
    return heroId && H[heroId] ? H[heroId] : null;
  }
  function heroIdentity(heroId) {
    var def = heroDefOf(heroId) || {};
    if (def.palette && def.palette.hood) return "id_hood";
    if (def.archetype === "staff_mage" || def.archetype === "archer") return "id_hair_long";
    if (def.archetype === "spear_knight") return "id_horned";
    if (def.archetype === "heavy_blade") return "id_helm";
    return "id_hair_short";
  }
  function heroGear(heroId) {
    var a = (heroDefOf(heroId) || {}).archetype;
    var weaponMap = { "staff_mage": "wp_staff", "archer": "wp_bow", "heavy_blade": "wp_greatsword", "dual_dagger": "wp_dagger", "spear_knight": "wp_spear", "sword_shield": "weapon_sword" };
    var shieldMap = { "sword_shield": "shield_round", "spear_knight": "shield_round" };
    return {
      weapon: weaponMap[a] || (a !== "staff_mage" && a !== "archer"),
      shield: shieldMap[a] || (a === "sword_shield" || a === "spear_knight")
    };
  }
  // T0077 — the modular body: heroes.js baseBody "a" -> char_male, "b" ->
  // char_female (created avatars ride their template's palette.baseBody).
  // Resolve RPG.Render3D.Units INSIDE the functions (the same safe pattern as
  // battle3d.js:312-326): `Units` is otherwise only a buildScene() local, so a
  // module-scope bare identifier threw "Units is not defined" on boot.
  function heroModel(heroId, palette) {
    var Units = RPG.Render3D.Units;
    return (Units && typeof Units.modelFor === "function")
      ? Units.modelFor(heroDefOf(heroId), palette) : "hero_rig";
  }
  // T0077 — the equipped-armor eq_* visibility, read off the roster hero's
  // equipment uid through Party.findGearInstance (same mapping as battle3d.js).
  function heroEquipment(hero, partyState) {
    var uid = hero && hero.equipment ? hero.equipment.armor : null;
    var inst = null;
    if (uid && partyState && RPG.Engine && RPG.Engine.Party && typeof RPG.Engine.Party.findGearInstance === "function") {
      inst = RPG.Engine.Party.findGearInstance(partyState, uid);
    }
    var Units = RPG.Render3D.Units;
    var useDevSet = RPG.DebugFlags && RPG.DebugFlags.devStarterGear;
    return (Units && typeof Units.armorEquipment === "function")
      ? (useDevSet && typeof Units.armorSetEquipment === "function" ? Units.armorSetEquipment(inst && inst.gearId) : Units.armorEquipment(inst && inst.gearId)) : {};
  }
  // T0214 — default starter outfits per hero armour class so the party never
  // walks around bare white: Plate (knights_plate) -> outfit_plate, Medium
  // (glacial_mail / ranger_vest) -> outfit_ranger, Light / unarmoured -> outfit_peasant.
  function heroOutfit(heroId) {
    var def = RPG.Data && RPG.Data.HEROES ? RPG.Data.HEROES[heroId] : null;
    var armor = def && def.defaultGear ? def.defaultGear.armor : null;
    if (armor === "knights_plate") return "outfit_plate";
    if (armor === "glacial_mail" || armor === "ranger_vest") return "outfit_ranger";
    return "outfit_peasant";
  }

  // the soft radial glow a light pool draws with — a code-made CanvasTexture
  // (no PNG: the D156 picture route stays untouched, nothing to pack)
  var glowCache = null;
  function glowTexture(T) {
    if (glowCache) return glowCache;
    if (typeof document === "undefined" || !document.createElement) return null;
    var c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    var tex = new T.CanvasTexture(c);
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearFilter;
    tex.generateMipmaps = false;
    glowCache = tex;
    return tex;
  }
  // --- the scene ------------------------------------------------------------
  function buildScene(desc, opts) {
    var T = three();
    var Pj = RPG.Render3D.Projection, Mat = RPG.Render3D.Materials, Pal = RPG.Render3D.Palette;
    var SW = RPG.Render3D.SceneWorld, BB = RPG.Render3D.Billboards, Units = RPG.Render3D.Units;
    if (!Pj || !Mat || !Pal || !SW || !BB || !Units) {
      throw new Error("render3d modules missing (palette · projection · materials · billboards · units · sceneWorld)");
    }
    var o = opts || {};
    var polish = polishOf(o), WMr = RPG.Render3D.WaterMesh;
    var fogU = polish ? Mat.makeFogUniforms(polish.fog) : null;
    var preset = o.preset || lens(PITCH_DEG, o.lens);
    var width = o.width || Pj.STAGE.width, height = o.height || Pj.STAGE.height;
    var scene = new T.Scene();
    // D210: the backdrop is the horizon haze of the apron (deep-sea blue on the
    // overworld, near-night in an instance) — the far plane and the sky meet in the
    // same tone, so the edge of the world is never a black band
    scene.background = new T.Color(SW.skyColor(desc));
    // the far plane follows the lens: the default distance 20 needs ~46 u, a
    // pulled-back overview lens needs its own distance + the map's half depth
    var far = o.far || farFor(preset);   // D210: the lens sits at 26 and the apron runs out
    var camera = makeCamera(preset, width, height, far);
    var textures = o.textures || {};
    var mats = {};
    // Ticket 55-A — resolve surface names (e.g. "tex_grass_moss") to embedded texture objects via Mat.surfaceTexture()
    function surfaceTexOf(name) {
      if (!name) return null;
      return Mat.surfaceTexture(name);
    }
    // groundMode: vertex colours (AO/grain multipliers, ~1.0) × a toon material
    // that steps on dot(normal, up) — one material per ground tone instead of one
    // per-tile box, so the whole merged ground draws in ≈10 calls.
    function surf(hex, groundMode, opts) {
      // Ticket 55-A: the cache key carries the surface name, so two tiles that
      // share a palette hex but read different surfaces (a shore ring vs plain
      // meadow) get their own material instead of reusing the first one's map.
      var surfKey = (opts && opts.surfaceName) ? "|" + opts.surfaceName : "";
      var key = hex + (groundMode ? ":g" : "") + surfKey;
      if (!mats[key]) {
        var matOpts;
        if (groundMode) {
          matOpts = {
            color: hex,
            vertexColors: true,
            stepRead: !!(polish && polish.stepRead),   // D224
            stepReadStrength: 0.6
          };
          if (opts && opts.map) {
            matOpts.map = opts.map;
            matOpts.repeatU = opts.repeatU || 1;
            matOpts.repeatV = opts.repeatV || 1;
          }
        } else {
          matOpts = { color: hex };
          if (opts && opts.map) {
            matOpts.map = opts.map;
            matOpts.repeatU = opts.repeatU || 1;
            matOpts.repeatV = opts.repeatV || 1;
          }
        }
        mats[key] = groundMode
          ? Mat.makeToonMaterial(matOpts)
          : Mat.makeToonMaterial(matOpts);
      }
      return mats[key];
    }

    // the 3-light rig (D143): the key stays screen-top-left whatever the yaw (D145).
    // E69 (D227): the world's polish passes a cool shadowIndigo ambient at 0.34;
    // the battle rig passes nothing → the D143 default, untouched.
    var rigOpts = {
      target: preset.target, extent: o.extent || 18,
      shadowMapSize: o.shadowMapSize || 2048,
      yawDeg: preset.yawDeg - LIGHT_BASE_YAW
    };
    if (polish) {
      rigOpts.ambientColor = Pal.COLORS[polish.ambientColor] || polish.ambientColor;
      rigOpts.ambientIntensity = polish.ambientIntensity;
      // T0159: stronger key + rim for clearer facet/edge readability
      rigOpts.keyIntensity = polish.keyIntensity;
      rigOpts.rimIntensity = polish.rimIntensity;
      // E69 Patch #2 (D237): the shadow bias knobs (default = the D143 values)
      rigOpts.shadowBias = polish.shadowBias;
      rigOpts.shadowNormalBias = polish.shadowNormalBias;
    }
    scene.add(Mat.makeLightRig(rigOpts));

    // 1) the ground — one shared unit box per tile, a column from baseY to the
    // tile's own height (D161: water sunk, plateaus stepped, cliffs get a face).
    // E69 (D222): a polished scene leaves the `~` tiles to the merged water mesh.
    // E69 Pass 2 (D221): `mergedGround` swaps the per-tile boxes for ONE merged
    // BufferGeometry per ground colour — top quads + cliff side quads only
    // where a neighbour is lower, baked AO/grain in per-vertex colour
    var ground = new T.Group();
    ground.name = "Ground";
    var box = new T.BoxGeometry(1, 1, 1);
    var baseY = desc.baseY === undefined ? SW.BASE_Y : desc.baseY;
    // T0131 pin: allTiles: desc.tiles  (the actual allTiles includes skirtTiles)
    var allTiles = (desc.tiles || []).concat(desc.skirtTiles || []);
    var GMr = RPG.Render3D.GroundMesh;
    if (polish && polish.mergedGround && GMr && GMr.groundMesh) {
      // E69 Pass 2 (D221): group the non-water tiles by tone, one merged
      // geometry per colour (≈10 draws instead of ≈600 boxes)
      var bySurface = {};
      allTiles.forEach(function (t) {
        // T0089: a canal-bridge tile flagged overWater has NO ground box — the
        // arched prop_canal_bridge deck carries the tile and the water flows
        // beneath it (same skip the `~` tiles get under the water shader).
        if (polish && polish.water && (t.kind === "water" || t.overWater)) return;
        if (!t.color && !t.surface) return;
        var surfKey = t.surface || "";
        (bySurface[surfKey] = bySurface[surfKey] || []).push(t);
      });
      Object.keys(bySurface).forEach(function (surface) {
        var group = bySurface[surface].filter(function (t) { return !(polish && polish.water && (t.kind === "water" || t.overWater)); });
        if (!group.length) return;
        // Compute the span of this surface group in grid units so we can tile the texture once per tile (repeat = span) instead of once across the whole merged geometry.
        var minTx = Math.min(...group.map(function (t) { return t.tx; })),
            maxTx = Math.max(...group.map(function (t) { return t.tx; })),
            minTy = Math.min(...group.map(function (t) { return t.ty; })),
            maxTy = Math.max(...group.map(function (t) { return t.ty; }));
        var spanX = maxTx - minTx + 1;
        var spanY = maxTy - minTy + 1;
        var gm = GMr.groundMesh({
          cols: desc.cols, rows: desc.rows,
          tiles: group,
          surface: surface,
          allTiles: allTiles,
          areaType: desc.areaType
        }, { colorMode: "multiply" });
        if (!gm.tileCount) return;
        var gg = new T.BufferGeometry();
        gg.setAttribute("position", new T.BufferAttribute(gm.positions, 3));
        gg.setAttribute("color", new T.BufferAttribute(gm.colors, 3));
        gg.setAttribute("normal", new T.BufferAttribute(gm.normals, 3));
        gg.setAttribute("uv", new T.BufferAttribute(gm.uvs, 2));
        gg.setIndex(new T.BufferAttribute(gm.index, 1));
        var mhex = group[0] && group[0].color != null ? group[0].color : Pal.COLORS.meadow;
        var gmesh = new T.Mesh(gg, surf(mhex, true, { map: surfaceTexOf(surface), surfaceName: surface, repeatU: 1, repeatV: 1 }));
        gmesh.name = "GroundMesh";
        gmesh.castShadow = true;
        gmesh.receiveShadow = true;
        gmesh.userData.polish = "ground";
        ground.add(gmesh);

      });
    } else {
      allTiles.forEach(function (t) {
        if (polish && polish.water && (t.kind === "water" || t.overWater)) return;   // T0089: arch tiles too
        var span = Math.max(0.01, t.height - baseY);
        var m = new T.Mesh(box, surf(t.color, false, { map: surfaceTexOf(t.surface), surfaceName: t.surface || null, repeatU: 1, repeatV: 1 }));
        m.scale.set(1, span, 1);
        m.position.set(t.x, baseY + span * 0.5, t.z);
        m.castShadow = true;
        m.receiveShadow = true;
        ground.add(m);
      });
    }
    scene.add(ground);

    // T0121 — sparse instanced ground scatter on wild tiles: grass tufts
    // (4-sided cones) + pebbles (flattened low spheres) on meadow / tallgrass,
    // plus feather tufts + edge pebbles hugging the grass side of every road
    // boundary. ONE InstancedMesh per family, per-instance colour variance,
    // deterministic per (tx, ty, salt) so fixed + random worlds agree; the
    // shoreline keeps ZERO scatter (T0132: no rocks on the shore). The
    // renderer's dispose pass frees the geometry with the rest of the scene
    // when a random world regenerates.
    var scatter = new T.Group();
    scatter.name = "GroundScatter";
    if (T.InstancedMesh) {
      var scCells = {};
      var scTiles = (desc.tiles || []).concat((desc.skirtTiles || []).filter(function (t) { return t.northRim; }));
      scTiles.forEach(function (t) { scCells[t.tx + "," + t.ty] = t; });
      function scHash(tx, ty, salt) {
        var n = Math.sin(tx * 127.1 + ty * 311.7 + salt * 74.7) * 43758.5453;
        return n - Math.floor(n);
      }
      function scKind(tx, ty) {
        var c = scCells[tx + "," + ty];
        return c ? c.kind : "water";   // off-map = the open sea: never scatters
      }
      var tufts121 = [], pebbles121 = [];
      scTiles.forEach(function (t) {
        if (t.kind !== "meadow" && t.kind !== "tallgrass") return;
        var h121 = scHash(t.tx, t.ty, 201);
        if (h121 < 0.42) tufts121.push({ t: t, s: 1 });
        else if (h121 < 0.62) { pebbles121.push({ t: t, s: 1 }); tufts121.push({ t: t, s: 0.8 }); }
        // road-edge feathering: a tuft (often + pebble) hugging each grass
        // side of a road/lane boundary, inset from the seam
        var dirs121 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var di = 0; di < 4; di++) {
          var nk = scKind(t.tx + dirs121[di][0], t.ty + dirs121[di][1]);
          if (nk === "road" || nk === "lane") {
            var fx = t.x - dirs121[di][0] * (0.18 + scHash(t.tx, t.ty, 202 + di) * 0.14);
            var fz = t.z - dirs121[di][1] * (0.18 + scHash(t.tx, t.ty, 212 + di) * 0.14);
            tufts121.push({ t: t, x: fx, z: fz, s: 0.8 });
            if (scHash(t.tx, t.ty, 222 + di) > 0.5) {
              pebbles121.push({ t: t, x: fx + 0.09 * dirs121[di][0], z: fz + 0.09 * dirs121[di][1], s: 0.7 });
            }
          }
        }
      });
      function mountScatter121(list, geo, baseHex, kindName, sink) {
        if (!list.length) return;
        var im = new T.InstancedMesh(geo, Mat.makeToonMaterial({ color: baseHex }), list.length);
        im.name = kindName;
        var m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler();
        var pos = new T.Vector3(), scl = new T.Vector3(), col = new T.Color();
        for (var i = 0; i < list.length; i++) {
          var e = list[i];
          var px = (e.x !== undefined ? e.x : e.t.x) + (scHash(e.t.tx, e.t.ty, 301 + i) - 0.5) * 0.5 * e.s;
          var pz = (e.z !== undefined ? e.z : e.t.z) + (scHash(e.t.tx, e.t.ty, 401 + i) - 0.5) * 0.5 * e.s;
          eu.set(0, scHash(e.t.tx, e.t.ty, 501 + i) * Math.PI * 2, 0);
          q.setFromEuler(eu);
          var sv = (0.7 + scHash(e.t.tx, e.t.ty, 601 + i) * 0.5) * e.s;
          pos.set(px, (e.t.height || 0) - (sink || 0.03), pz);
          scl.set(sv, sv * (0.85 + scHash(e.t.tx, e.t.ty, 701 + i) * 0.3), sv);
          m4.compose(pos, q, scl);
          im.setMatrixAt(i, m4);
          col.set(baseHex);
          col.multiplyScalar(0.85 + scHash(e.t.tx, e.t.ty, 801 + i) * 0.3);
          im.setColorAt(i, col);
        }
        im.castShadow = false;
        im.receiveShadow = false;
        im.userData.polish = "scatter";
        im.userData.noInk = true;   // D139: tiny scatter pieces skip the ink pass
        scatter.add(im);
      }
      mountScatter121(tufts121, new T.ConeGeometry(0.10, 0.34, 4), Pal.COLORS.moss, "GroundTufts", 0.05);
      mountScatter121(pebbles121, new T.SphereGeometry(0.08, 5, 4), Pal.COLORS.stone, "GroundPebbles", 0.03);
      scene.add(scatter);
    }

    // T0132: the T0131 waterline rock scatter (icosahedron cones at the
    // waterline) is removed — no rock/cone props on the shoreline (the
    // embankment + colour ramp carry the shore look now).

    // 1a) E69 (D222): the merged water mesh — ONE mesh for every `~` tile with a
    // per-vertex aShore attribute; the shader does the depth tint, the 3-tone
    // ripple and the foam rim (Materials.makeWaterMaterial)
    var waterMat = null;
    if (polish && polish.water && WMr && WMr.waterMesh) {
      var wm = WMr.waterMesh(desc);
      if (wm.tileCount) {
        var wg = new T.BufferGeometry();
        wg.setAttribute("position", new T.BufferAttribute(wm.positions, 3));
        wg.setAttribute("aShore", new T.BufferAttribute(wm.shores, 1));
        wg.setIndex(new T.BufferAttribute(wm.index, 1));
        var wProf = desc.areaType && desc.areaType !== "overworld" ? INSTANCE_WATER : null;
        waterMat = Mat.makeWaterMaterial({
          ripple: wProf ? wProf.ripple : polish.ripple,
          foamWidth: polish.foamWidth,
          foamAmt: wProf ? wProf.foamAmt : polish.foamAmt,
          foamDither: polish.foamDither,
          foam: Pal.COLORS[polish.foamTone] || polish.foamTone,   // D237: the rim tone (shipped `foamMuted`)
          glint: wProf ? wProf.glint : polish.glint,
        });
        if (fogU) Mat.fogWater(waterMat, fogU);
        var wmesh = new T.Mesh(wg, waterMat);
        wmesh.name = "Water";
        wmesh.userData.polish = "water";
        scene.add(wmesh);
        // B0037: extend animated deep water seamlessly past the playable grid edge into fog
        if (desc.areaType === "overworld") {
          var owGeo = new T.PlaneGeometry(800, 800);
          var owCount = owGeo.attributes.position.count;
          owGeo.setAttribute("aShore", new T.BufferAttribute(new Float32Array(owCount).fill(1.0), 1));
          var owMesh = new T.Mesh(owGeo, waterMat);
          owMesh.rotation.x = -Math.PI / 2;
          owMesh.position.set(0, SW.STEP.WATER - 0.005, 0);
          owMesh.name = "OuterWater";
          owMesh.userData.noInk = true;
          scene.add(owMesh);
        }
      }
    }

    // 1b) the open sea (D210) — the apron under and around the island: walking to the
    // map edge, or the pulled-back lens, shows ocean / fog, never the void. Unlit
    // palette bands step hazier outward; the ink pass only inks the shore line (a
    // flat plane has no depth second-difference). E69: the same 4 bands merged into
    // one vertex-coloured mesh (one draw call instead of four).
    var sea = new T.Group();
    sea.name = "Sea";
    if (polish && polish.apron && WMr && WMr.apronMesh) {
      var ap = WMr.apronMesh(desc);
      if (ap.bands) {
        var ag = new T.BufferGeometry();
        ag.setAttribute("position", new T.BufferAttribute(ap.positions, 3));
        ag.setAttribute("color", new T.BufferAttribute(ap.colors, 3));
        ag.setIndex(new T.BufferAttribute(ap.index, 1));
        var apron = new T.Mesh(ag, new T.MeshBasicMaterial({ vertexColors: true }));
        apron.name = "SeaApron";
        apron.userData.noInk = true;
        apron.userData.seaBand = "merged";
        sea.add(apron);
      }
    } else {
      SW.seaBands(desc).forEach(function (b) {
        var plane = new T.Mesh(
          new T.PlaneGeometry(b.size, b.size),
          new T.MeshBasicMaterial({ color: b.color })
        );
        plane.rotation.x = -Math.PI / 2;
        plane.position.set(0, b.y, 0);
        plane.userData.noInk = true;
        plane.userData.seaBand = b.band;
        sea.add(plane);
      });
    }
    scene.add(sea);

    // 2) the props — PNG cutouts (D129 / D139) + their blob (D138), and the
    // code-built placeholder boxes (D140 stand-ins, style sheet only)
    var propGroup = new T.Group();
    propGroup.name = "Props";
    var blobs = new T.Group();
    blobs.name = "Blobs";
    var bo = blobOffsetFor(preset);
    function placeholder(p, sx, sy, sz, hex) {
      var m = new T.Mesh(box, surf(hex));
      m.scale.set(sx, sy, sz);
      m.position.set(p.x, (p.y || 0) + sy * 0.5, p.z);
      m.castShadow = true;
      m.receiveShadow = true;
      propGroup.add(m);
      return m;
    }
    // the shipped PNG as an in-scene billboard quad + its blob shadow (D129 / D139)
    function mountCutout(p) {
      var tex = textures[p.texture];
      if (!tex) return;   // no texture loaded: the caller's plain-Image path may still fill it
      var cut = BB.makeCutout(tex, { width: p.width, height: p.height });
      cut.position.set(p.x, p.y + p.height * 0.5, p.z);
      BB.faceCamera(cut, camera);
      propGroup.add(cut);
      blobs.add(Mat.makeBlobShadow({
        radius: p.width * 0.42, x: p.x, y: p.y + 0.012, z: p.z,
        offsetX: bo.offsetX, offsetZ: bo.offsetZ
      }));
    }
    // D219 (2026-12-18): the code-built resource stand-ins — one placeholder
    // group per node / chest texture name (PropPlaceholders), rotY hashed, a
    // blob shadow unless the shape rides the water (node_fishing). Returns
    // false when the module has no shape for the name (→ the PNG cutout).
    var PP = RPG.Render3D.PropPlaceholders;
    function mountPropPlaceholder(p) {
      if (!PP || typeof PP.make !== "function") return false;
      var ph = PP.make(p.texture, { open: p.opened === true });
      if (!ph) return false;
      ph.position.set(p.x, p.y || 0, p.z);
      ph.rotation.y = typeof p.rotY === "number" ? p.rotY : 0;
      propGroup.add(ph);
      if (!PP.BLOBLESS[p.texture]) {
        blobs.add(Mat.makeBlobShadow({
          radius: (PROP_BLOB[p.kind] || PROP_BLOB_MODEL[p.model] || 0.4), x: p.x, y: (p.y || 0) + 0.012, z: p.z,
          offsetX: bo.offsetX, offsetZ: bo.offsetZ
        }));
      }
      return true;
    }
    // D129 fallback: a prop whose mesh did not arrive keeps its old look — the
    // placeholder box, the D219 resource stand-in (node / chest), or for a gate
    // its shipped PNG cutout (D217); the rift has no 2D art, so its cold pool
    // light stays the marker
    function modelPlaceholder(p) {
      if (p.kind === "gate") { mountCutout(p); return; }
      if (p.kind === "rift") return;
      if (p.kind === "bridge") return;   // E69: the tile's own ground box stays the look
      if (p.kind === "node" || p.kind === "chest") {
        if (mountPropPlaceholder(p)) return;
        mountCutout(p);
        return;
      }
      // T0140: a prop record without explicit dimensions (the T0089 town_prop
      // dressing carries no size/height) must never reach placeholder() — an
      // undefined size/height scales the box to NaN and parks a bogus box prop.
      // Draw nothing instead: a missing mesh stays a gap, never a stray quad.
      if (!(p.size > 0) || !(p.height > 0)) return;
      var fallback = p.kind === "canopy" ? Pal.COLORS.mossDark : Pal.COLORS.stone;
      placeholder(p, p.size, p.height, p.size, Pal.COLORS[p.color] || fallback);
    }
    // the Blender prop meshes (E35-L4 layer B, D140): every prop with a `model`
    // is mounted once ModelRegistry.load() resolves; a failed load keeps its
    // placeholder box (D129 — never a hole in the scene, never a throw)
    var MR = RPG.Render3D.ModelRegistry;
    if (!MR || typeof MR.load !== "function") MR = null;
    var modelProps = [];
    var foothillPines = [];   // T0122: conifers on the lower mountain slopes
    var propTint = propTintFor(Pal);
    // T0107 (Three Crowns, pass 2 — Jagged Crowns): how tall a peak is decides
    // its shape + colour tier — 2 = hero/snow-capped (>= 3.0 u),
    // 1 = rocky mountain (1.6-3.0 u), 0 = low green foothill (< 1.6 u).
    function peakTier(h) {
      return h >= 3.0 ? 2 : (h >= 1.6 ? 1 : 0);
    }
    // T0107 (Alpine Foothills): broad low-poly mountain massifs — an 8×8 heightfield
    // built non-indexed so every facet gets its own flat normal (the toon
    // gradient steps on those normals), 2–3 rounded summits strung along a
    // ridge. Per-vertex colour ramp: grassy base (meadow → moss) → rock →
    // rockLight; only tier 2 (tall peaks) carries snowShade → snow. Cached
    // per variant + rock tone + tier and shared.
    var peakGeoCache = {};
    function peakGeometry(variant, rockHex) {
      var tier = arguments.length > 2 ? arguments[2] : 1;
      var key = variant + "|" + (rockHex || "mountain") + "|t" + tier;
      if (peakGeoCache[key]) return peakGeoCache[key];
      var v = variant || 0;
      var rock = Pal.parse(rockHex || Pal.COLORS.mountain);
      var rockLit = Pal.parse(Pal.COLORS.rockLight || "#7a8394");
      var snow = Pal.parse(Pal.COLORS.snow || "#d6e0ea");
      var snowSh = Pal.parse(Pal.COLORS.snowShade || "#8fa3b8");
      var grassLo = Pal.parse(Pal.COLORS.moss || "#3b4a2f");
      var grassHi = Pal.parse(Pal.COLORS.meadowLight || "#334232");
      function h01(k) {
        var n = Math.sin(v * 91.7 + k * 47.3 + 13.1) * 43758.5453;
        return n - Math.floor(n);
      }
      var az = h01(1) * Math.PI * 2;
      var sums = [];
      function bump(x, z, a, r, ang, asp) {
        sums.push({ x: x, z: z, a: a, r: r, ang: ang, asp: asp });
      }
      if (tier === 0) {
        // Tier 0 (foothill crag): 2 sharp wedge bumps — main summit + spur.
        var o0 = 0.08 + h01(2) * 0.10;
        bump(Math.cos(az) * o0, Math.sin(az) * o0, 1.0,
             0.72 + h01(3) * 0.14, az, 0.66 + h01(14) * 0.14);
        var s0 = h01(4) > 0.5 ? 1 : -1;
        var a01 = az + s0 * (1.7 + h01(5) * 0.6);
        var d01 = 0.30 + h01(6) * 0.14;
        bump(Math.cos(a01) * d01, Math.sin(a01) * d01, 0.45 + h01(7) * 0.15,
             0.45 + h01(8) * 0.13, a01, 0.70 + h01(15) * 0.15);
      } else if (tier === 1) {
        // Tier 1 (rocky mountain): 3 sharp bumps strung along a ridge.
        var m1 = 0.12 + h01(2) * 0.10;
        bump(Math.cos(az) * m1, Math.sin(az) * m1, 1.0,
             0.68 + h01(3) * 0.12, az, 0.62 + h01(14) * 0.16);
        var side1 = h01(4) > 0.5 ? 1 : -1;
        var a21 = az + side1 * (1.9 + h01(5) * 0.7);
        var d21 = 0.34 + h01(6) * 0.12;
        bump(Math.cos(a21) * d21, Math.sin(a21) * d21, 0.55 + h01(7) * 0.15,
             0.50 + h01(8) * 0.10, a21, 0.66 + h01(15) * 0.15);
        var a31 = az - side1 * (1.8 + h01(10) * 0.7);
        var d31 = 0.30 + h01(11) * 0.14;
        bump(Math.cos(a31) * d31, Math.sin(a31) * d31, 0.40 + h01(12) * 0.14,
             0.44 + h01(13) * 0.10, a31, 0.68 + h01(16) * 0.14);
      } else {
        // Tier 2 (hero peak): 3 wider sharp summits along a ridge.
        var mainOff = 0.16 + h01(2) * 0.12;
        bump(Math.cos(az) * mainOff, Math.sin(az) * mainOff, 1.0,
             0.70 + h01(3) * 0.10, az, 0.68 + h01(14) * 0.14);
        var side = h01(4) > 0.5 ? 1 : -1;
        var a2 = az + side * (1.9 + h01(5) * 0.7);
        var d2 = 0.36 + h01(6) * 0.14;
        bump(Math.cos(a2) * d2, Math.sin(a2) * d2, 0.56 + h01(7) * 0.16,
             0.52 + h01(8) * 0.10, a2, 0.70 + h01(15) * 0.14);
        if (h01(9) > 0.35) {
          var a3 = az - side * (1.8 + h01(10) * 0.7);
          var d3 = 0.30 + h01(11) * 0.14;
          bump(Math.cos(a3) * d3, Math.sin(a3) * d3, 0.42 + h01(12) * 0.14,
               0.44 + h01(13) * 0.10, a3, 0.70 + h01(16) * 0.14);
        }
      }
      var N = tier >= 2 ? 8 : 6;
      var SKIRT = 0.06;
      var Y0 = -0.5 - SKIRT;
      function heightAt(x, z) {
        var n = 0;
        for (var j = 0; j < sums.length; j++) {
          var s = sums[j];
          var dx = x - s.x, dz = z - s.z;
          var ca = Math.cos(s.ang), sa = Math.sin(s.ang);
          var u = dx * ca + dz * sa;
          var w = (-dx * sa + dz * ca) / s.asp;
          var d = Math.sqrt(u * u + w * w) / s.r;
          if (d < 1) n += s.a * Math.pow(1 - d, 1.3);
        }
        if (n > 1) n = 1;
        var r = Math.sqrt(x * x + z * z);
        var edge = r >= 1 ? 0 : (r > 0.72 ? (1 - r) / 0.28 : 1);
        n *= edge;
        var jitAmp = tier >= 2 ? 0.035 : 0.045;
        var jit = Math.sin(x * 37.1 + z * 71.3 + v * 5.7) * jitAmp;
        var crease = 0.06 * Math.abs(Math.sin(x * 21.7 + z * 43.1 + v * 3.3));
        n = Math.max(0, Math.min(1, n + (jit + crease) * Math.min(1, n * 3)));
        return n;
      }
      var G = N + 1;
      var xyJit = tier >= 2 ? 0.035 : 0.045;
      var gx = new Float32Array(G * G), gz = new Float32Array(G * G), gy = new Float32Array(G * G);
      for (var iz = 0; iz < G; iz++) {
        for (var ix = 0; ix < G; ix++) {
          var gi = iz * G + ix;
          var x = -1 + 2 * ix / N;
          var z = -1 + 2 * iz / N;
          var n = heightAt(x, z);
          gx[gi] = x + Math.sin(z * 13.1 + ix * 2.3 + v) * xyJit * (n > 0.02 ? 1 : 0);
          gz[gi] = z + Math.sin(x * 17.7 + iz * 1.9 + v * 1.3) * xyJit * (n > 0.02 ? 1 : 0);
          gy[gi] = Y0 + n * 1.0;
        }
      }
      var posArr = [], colArr = [];
      function pushVert(gi) {
        var px = gx[gi], py = gy[gi], pz = gz[gi];
        posArr.push(px, py, pz);
        var h = py - Y0;
        var a = Math.atan2(pz, px);
        var streak = 0.10 * Math.sin(a * 5 + v * 2.1);
        var hs = h + streak;
        // T0107 (Jagged Crowns): low foothills stay green up to ~48 % of their
        // local height, rocky mountains out at ~42 %, hero peaks at ~34 % and only
        // tier 2 (>= 3.0 u) reaches the snowShade / snow cap.
        var gLine = tier === 0 ? 0.48 : (tier === 1 ? 0.42 : 0.34);
        var rLine = tier === 0 ? 0.80 : (tier === 1 ? 0.64 : 0.58);
        var lLine = tier === 0 ? 0.94 : (tier === 1 ? 0.78 : 0.74);
        var c;
        if (hs < gLine) c = (hs < gLine * 0.55) ? grassLo : grassHi;
        else if (hs < rLine) c = rock;
        else if (hs < lLine) c = rockLit;
        else if (tier >= 2) c = (hs > 0.86) ? snow : snowSh;
        else c = rockLit;
        // T0122: subtle procedural rock grain / strata banding — horizontal
        // sediment bands + a finer grit, deterministic per variant, so the
        // flat-shaded rock faces read as layered stone instead of plastic
        var strata = 1 + 0.05 * Math.sin(h * 16 + a * 2 + v * 4.7)
                       - 0.03 * Math.abs(Math.sin(h * 31 + v * 2.3));
        colArr.push((c.r / 255) * strata, (c.g / 255) * strata, (c.b / 255) * strata);
      }
      for (var iz2 = 0; iz2 < N; iz2++) {
        for (var ix2 = 0; ix2 < N; ix2++) {
          var a0 = iz2 * G + ix2;
          var b0 = a0 + 1;
          var c0 = a0 + G;
          var d0 = c0 + 1;
          pushVert(a0); pushVert(c0); pushVert(b0);
          pushVert(b0); pushVert(c0); pushVert(d0);
        }
      }
      var g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(posArr, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(colArr, 3));
      g.computeVertexNormals();
      // T0122: slope-aware snow — upward-facing ledges + ridge shoulders
      // (normal.y > 0.72) above the rock line catch snow even below the old
      // pure-height cap, so flat-topped ledges on tier 2 read snowy and
      // tier 1 picks up a faint high dusting.
      (function () {
        var norA = g.attributes.normal, colA = g.attributes.color;
        for (var si = 0; si < norA.count; si++) {
          var nyS = norA.getY(si);
          if (nyS <= 0.72) continue;
          var hS = posArr[si * 3 + 1] - Y0;
          if (hS < 0.62 || tier < 1) continue;
          var wS = ((nyS - 0.72) / 0.28) * (tier >= 2 ? 1 : 0.45);
          colA.setX(si, colA.getX(si) + (snow.r / 255 - colA.getX(si)) * wS);
          colA.setY(si, colA.getY(si) + (snow.g / 255 - colA.getY(si)) * wS);
          colA.setZ(si, colA.getZ(si) + (snow.b / 255 - colA.getZ(si)) * wS);
        }
      })();
      g.computeBoundingSphere();
      peakGeoCache[key] = g;
      return g;
    }
    function peakHash(x, y, k) {
      var n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
      return n - Math.floor(n);
    }

    // T0107 (Shore Clip): the merged massifs are 2×2-block centred, but the flat square
    // heightfield base can extend beyond the block into the sea — green skirt floats over
    // water at edge tiles. A per-vertex ray-clip pulls any vertex landing on a water tile
    // back along the ray to its own 2×2 land block centre until it sits over land again.
    var peakWaterCells = {};
    (desc.tiles || []).forEach(function (t) {
      if (t.kind === "water") peakWaterCells[t.tx + "," + t.ty] = 1;
    });
    function peakLandAt(wx, wz) {
      var tx = Math.round(wx + (desc.cols - 1) * 0.5);
      var ty = Math.round(wz + (desc.rows - 1) * 0.5);
      if (tx < 0 || ty < 0 || tx >= desc.cols || ty >= desc.rows) {
        // B0029 — outside the playable grid the north-rim land pad counts as
        // land, so rim massif bases over the pad are not ray-clipped away.
        var pad = (desc.skirtTiles || []).find(function (t) {
          return t.northRim && Math.abs(t.tx - tx) <= 1 && Math.abs(t.ty - ty) <= 1;
        });
        return !!pad;
      }
      if (peakWaterCells[tx + "," + ty] === 1) return false;
      return true;
    }
    function clipPeakGeometry(baseGeo, tr) {
      var pos = baseGeo.attributes.position;
      if (!pos) return baseGeo;
      var cos = Math.cos(tr.rot || 0), sin = Math.sin(tr.rot || 0);
      var over = [];
      for (var i = 0; i < pos.count; i++) {
        var lx = pos.getX(i) * tr.sx, lz = pos.getZ(i) * tr.sz;
        var wx = tr.px + cos * lx + sin * lz;
        var wz = tr.pz - sin * lx + cos * lz;
        if (peakLandAt(wx, wz)) continue;
        // binary-search the shoreline along the ray from the block centre to the vertex
        // until it crosses the first non-land cell (t=1 is wet)
        var lo = 0, hi = 1;
        for (var k = 0; k < 12; k++) {
          var mid = (lo + hi) * 0.5;
          if (peakLandAt(tr.cx + (wx - tr.cx) * mid, tr.cz + (wz - tr.cz) * mid)) lo = mid;
          else hi = mid;
        }
        // B0011: leave a clear margin (0.90) so no vertex poke-out remains
        // into the water plane along the clip ray
        over.push({ i: i, t: lo * 0.90 });
      }
      if (!over.length) return baseGeo;   // fully inland — share cached geometry
      var geo = baseGeo.clone();
      var p2 = geo.attributes.position;
      for (var j = 0; j < over.length; j++) {
        var o = over[j];
        var lx = pos.getX(o.i) * tr.sx;
        var lz = pos.getZ(o.i) * tr.sz;
        var wx = tr.px + cos * lx + sin * lz;
        var wz = tr.pz - sin * lx + cos * lz;
        var nx = tr.cx + (wx - tr.cx) * o.t;
        var nz = tr.cz + (wz - tr.cz) * o.t;
        // T0108 fix: the clipped point is in WORLD space — write it back in the
        // mesh's LOCAL space (inverse of position → rotation.y → scale), so the
        // base vertex is pulled back onto the shore instead of flung across the map.
        var dx = nx - tr.px, dz = nz - tr.pz;
        p2.setX(o.i, (cos * dx - sin * dz) / tr.sx);
        p2.setZ(o.i, (sin * dx + cos * dz) / tr.sz);
      }
      p2.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      return geo;
    }

    desc.props.forEach(function (p) {
      if (p.kind === "gate" || p.kind === "node" || p.kind === "chest") {
        // E35-L4 (D217): a gate with a Blender mesh mounts the mesh instead of
        // the cutout; the shipped PNG stays its D129 fallback (and its icon, D218)
        if (p.model && MR) modelProps.push(p);
        // D219: spawn order mesh → code placeholder → PNG cutout (the nodes /
        // chests without a mesh get their placeholder group instead of the cutout)
        else if ((p.kind === "node" || p.kind === "chest") && mountPropPlaceholder(p)) { /* D219 stand-in */ }
        else mountCutout(p);
      } else if (p.kind === "bridge") {
        // E69 (D226): the bridge span — a Blender mesh only; a tile whose model
        // did not load keeps the D161 look (its own ground box, no extra prop)
        if (p.model && MR) modelProps.push(p);
      } else if (p.kind === "canopy" || p.kind === "tuft" || p.kind === "boulder" || p.kind === "pillar" || p.kind === "peak") {
        if (p.model && MR) {
          modelProps.push(p);   // a Blender mesh — mounted below
        }
        else if (p.kind === "peak") {
          // T102b / T0103 (Spires Return): faceted mountain massif — main spire
          // + hashed flank shoulders (no skirt, no tip cap: the spires stand
          // straight out of the water; sizes vary via the sea-step hash).
          var ptx = p.tx || 0, pty = p.ty || 0;
          var baseY = p.y || 0;
          var colMain = Pal.COLORS[p.color] || Pal.COLORS.mountain || Pal.COLORS.stone;
          var rot = p.rotY || 0;
          // T0103 (Snowline): the white vertex-coloured toon material — the
          // geometry's own `color` layer carries the rock → snow ramp.
          var peakMat = surf("#ffffff", true);
          // T0107 (Shore Clip): the massif owns a 2×2‑block of solid land;
          // clip the heightfield base to the island edge so the green base never
          // hangs past the shore into the water.
          var blk = p.block || null;
          var bCx = blk ? (blk[0] + blk[1]) * 0.5 : p.x;
          var bCz = blk ? (blk[2] + blk[3]) * 0.5 : p.z;
          var sS = p.size * 1.55;
          // T0107 (Wide Range): broad massif — footprint radius ~1.55 * size
          // (~3-4 tiles across) and height ~p.height, so the range reads as
          // overlapping mountains instead of needles.
          var spire = new T.Mesh(
            clipPeakGeometry(peakGeometry(0, colMain, peakTier(p.height)),
              { sx: sS, sz: sS, rot: rot, px: p.x, pz: p.z, cx: bCx, cz: bCz }),
            peakMat);
          spire.scale.set(sS, p.height, sS);
          spire.position.set(p.x, baseY + p.height * 0.5, p.z);
          spire.rotation.y = rot;
          spire.castShadow = true;
          spire.receiveShadow = true;
          propGroup.add(spire);
          var flanks = p.flanks || 0;
          // T0107 (Shore Clip): each flank shoulder inherits the same 2×2 land‑block
          // centre (bCx / bCz, computed above) as the main massif, so its base also
          // respects the island edge.
          for (var fi = 0; fi < flanks; fi++) {
            var fa = peakHash(ptx, pty, 11 + fi) * Math.PI * 2;
            var fh = p.height * (0.40 + peakHash(ptx, pty, 21 + fi) * 0.28);
            var fs = p.size * (0.42 + peakHash(ptx, pty, 31 + fi) * 0.14);
            var fpx = p.x + Math.cos(fa) * p.size * 0.42;
            var fpz = p.z + Math.sin(fa) * p.size * 0.42;
            var flank = new T.Mesh(
              clipPeakGeometry(peakGeometry(2 + fi, colMain, peakTier(fh)),
                { sx: fs * 2.5, sz: fs * 2.5, rot: fa * 1.3, px: fpx, pz: fpz, cx: bCx, cz: bCz }),
              peakMat);
            flank.scale.set(fs * 2.5, fh, fs * 2.5);
            flank.position.set(fpx, baseY + fh * 0.5, fpz);
            flank.rotation.y = fa * 1.3;
            flank.castShadow = true;
            flank.receiveShadow = true;
            propGroup.add(flank);
          }
          // T0122: foothill conifers — 3-6 small pines per massif on the
          // lower slopes (10-35 % height band, outer ring low), never over
          // water (peakLandAt), collected for ONE InstancedMesh below
          var pn122 = 3 + Math.floor(peakHash(ptx, pty, 91) * 4);
          for (var pi = 0; pi < pn122; pi++) {
            var pa = peakHash(ptx, pty, 101 + pi) * Math.PI * 2;
            var pr = (0.55 + peakHash(ptx, pty, 111 + pi) * 0.45) * (p.size * 1.35);
            var px122 = bCx + Math.cos(pa) * pr;
            var pz122 = bCz + Math.sin(pa) * pr;
            if (!peakLandAt(px122, pz122)) continue;
            var band122 = 0.10 + peakHash(ptx, pty, 121 + pi) * 0.25;
            foothillPines.push({
              x: px122, z: pz122,
              y: baseY + p.height * band122,
              s: 0.55 + peakHash(ptx, pty, 131 + pi) * 0.45
            });
          }
        }
        else placeholder(p, p.size, p.height, p.size,
          Pal.COLORS[p.color] || (p.kind === "canopy" ? Pal.COLORS.mossDark : Pal.COLORS.stone));
      } else if (p.kind === "building") {
        if (p.model && MR) modelProps.push(p);
        else {
          placeholder(p, p.width, p.height, p.depth, Pal.COLORS[p.color] || Pal.COLORS.stoneDark);
          if (p.roof) {
            var roof = new T.Mesh(box, surf(Pal.COLORS[p.roof] || Pal.COLORS.crimson));
            roof.scale.set(p.width + 0.3, 0.45, p.depth + 0.3);
            roof.position.set(p.x, (p.y || 0) + p.height + 0.225, p.z);
            roof.castShadow = true;
            propGroup.add(roof);
          }
        }
      } else if (p.kind === "rift") {
        // D217: the Phenomenon Gate's first art — a Blender mesh when it loads;
        // the cold pool light below stays the marker (there is no 2D art)
        if (p.model && MR) modelProps.push(p);
      } else if (p.model && MR) {
        // T0089 — the generic mounted-prop branch: any OTHER prop kind that
        // carries a Blender mesh mounts straight through the shared model path —
        // the Elcid town_prop dressing (stalls, signs, fences, cottages, boats'
        // piers) and the T0097/T0098 environmental accents alike. No mesh (or no
        // registry) renders nothing: these kinds carry no placeholder art.
        modelProps.push(p);
      }
    });
    scene.add(propGroup);
    scene.add(blobs);

    // T0122 — the foothill pines: ONE InstancedMesh of small conifers on the
    // lower slopes of every peak massif (deterministic per peak + index,
    // per-instance colour variance, noInk, disposed with the scene).
    if (T.InstancedMesh && foothillPines.length) {
      var pines122 = new T.InstancedMesh(new T.ConeGeometry(0.11, 0.46, 5),
        Mat.makeToonMaterial({ color: Pal.COLORS.mossDark }), foothillPines.length);
      pines122.name = "FoothillPines";
      var pm4 = new T.Matrix4(), pq = new T.Quaternion(), peu = new T.Euler();
      var ppos = new T.Vector3(), pscl = new T.Vector3(), pcol = new T.Color();
      for (var pi2 = 0; pi2 < foothillPines.length; pi2++) {
        var fp = foothillPines[pi2];
        peu.set(0, peakHash(fp.x, fp.z, 141) * Math.PI * 2, 0);
        pq.setFromEuler(peu);
        ppos.set(fp.x, fp.y - 0.16, fp.z);
        pscl.set(fp.s, fp.s * (0.9 + peakHash(fp.x, fp.z, 151) * 0.3), fp.s);
        pm4.compose(ppos, pq, pscl);
        pines122.setMatrixAt(pi2, pm4);
        pcol.set(Pal.COLORS.mossDark);
        pcol.multiplyScalar(0.85 + peakHash(fp.x, fp.z, 161) * 0.3);
        pines122.setColorAt(pi2, pcol);
      }
      pines122.castShadow = false;
      pines122.receiveShadow = false;
      pines122.userData.polish = "scatter";
      pines122.userData.noInk = true;
      scene.add(pines122);
    }

    // 2b) the Blender prop meshes (D140): one ModelRegistry.load per distinct
    // model, a clone per prop (shared geometry — flagged `userData.registry`
    // so the renderer's dispose pass leaves the registry's buffers alone), the
    // grey slots swapped for the world's tinted toon materials (Units.applyTint)
    // and a blob shadow (D138). A rejected load = the D129 placeholder box.
    var modelsDone = Promise.resolve();
    if (MR && modelProps.length) {
      var wanted = [];
      modelProps.forEach(function (p) { if (wanted.indexOf(p.model) < 0) wanted.push(p.model); });
      modelsDone = Promise.all(wanted.map(function (name) {
        return MR.load(name).then(function (gltf) { return gltf; }, function () { return null; });
      })).then(function (list) {
        var byName = {};
        wanted.forEach(function (name, i) { byName[name] = list[i]; });
        modelProps.forEach(function (p) {
          var gltf = byName[p.model];
          if (!gltf || !gltf.root) { modelPlaceholder(p); return; }
          // B0028 / D129 spirit: ONE bad prop must never reject buildScene and
          // park the whole world on the "3D world view unavailable" notice -
          // a throw inside this mount degrades to the placeholder box instead.
          try {
          var root = gltf.root.clone(true);
          root.traverse(function (o) {
            if (o.isMesh) o.userData.registry = true;   // geometry belongs to the registry
          });
          // T0133: keep the `ember` slot meshes (a gate's windows, sconces and
          // torches) - the tint pass replaces the materials, so they are
          // collected before it runs.
          var emberParts = [];
          if (p.kind === "gate") {
            root.traverse(function (o) {
              if (!o.isMesh) return;
              var ems = Array.isArray(o.material) ? o.material : [o.material];
              for (var emi = 0; emi < ems.length; emi++) {
                if (ems[emi] && ems[emi].name === "ember") { emberParts.push(o); break; }
              }
            });
          }
          // T0200 — textured buildings / cottages: record the material slot name
          // *before* applyTint replaces it, then swap to textured materials after
          // applyTint has cached per-slot materials.
          var isBld = Mat && Mat.isTexturedBuildingModel && Mat.isTexturedBuildingModel(p.model);
          if (isBld) {
            root.traverse(function (o) {
              if (!o.isMesh) return;
              var src = Array.isArray(o.material) ? o.material[0] : o.material;
              o.userData.slotName = src && src.name ? src.name : "";
              if (o.geometry) Mat.prepBuildingGeometry(o.geometry);
            });
          }
          Units.applyTint(root, p.tintVariant ? propTintFor(Pal, p.tintVariant) : propTint,
            { castShadow: !p.far, receiveShadow: true });   // perf hotfix: outer-grassland props skip shadow casters
          if (isBld) Mat.textureBuildingRoot(root, p.tintVariant ? propTintFor(Pal, p.tintVariant) : propTint);
          // E69 Patch #2 (D237, signed off 2026-12-19): the bridge tune —
          // `bridgeEdges` hides the span's interior trims off its `rails` mask
          // (shipped ON), `trimShadows: false` stops the trims casting (kept ON)
          if (polish && p.kind === "bridge") {
            root.traverse(function (o) {
              var vis = bridgeTrimVisible(o.name, p.rails);
              if (vis === null) return;
              if (polish.bridgeEdges) o.visible = vis;
              if (polish.trimShadows === false && o.isMesh) o.castShadow = false;
            });
          }
          // E69 Patch #2 (D237): `noFogGates` — the landmark gate meshes keep
          // their own colour in the haze (applyFog skips a mesh with userData.noFog)
          if (polish && polish.noFogGates && p.kind === "gate") {
            root.traverse(function (o) { if (o.isMesh) o.userData.noFog = true; });
          } else if (polish && p.kind === "gate" && typeof polish.gateFog === "number" && polish.gateFog < 1) {
            // T0139 - soften: the gate takes only gateFog of the distance haze
            var gFogT39 = Math.max(0, polish.gateFog);
            root.traverse(function (o) { if (o.isMesh) o.userData.fogScale = gFogT39; });
          }
          var s = typeof p.meshScale === "number" ? p.meshScale : 1;
          root.scale.set(s, s * (typeof p.scaleY === "number" ? p.scaleY : 1), s);
          root.rotation.y = typeof p.rotY === "number" ? p.rotY : 0;
          root.position.set(p.x, p.y || 0, p.z);
          propGroup.add(root);
          // T0133: the gate's ember faces stay lit in shadow - an emissive
          // toon material instead of the shaded slot tint - and each gets a
          // small additive halo quad (the world's own glow texture) at its
          // world-space centre; the halos breathe in the update loop.
          if (emberParts.length) {
            root.updateMatrixWorld(true);
            var emberMat = Mat.makeToonMaterial({ color: Pal.COLORS.ember });
            emberMat.emissive = new T.Color(Pal.COLORS.ember);
            emberMat.emissiveIntensity = 0.62;
            var emberGlow = glowTexture(T);
            var emberHaloGeo = emberGlow ? new T.PlaneGeometry(GATE_EMBER.glow, GATE_EMBER.glow) : null;
            emberParts.forEach(function (o, ei) {
              if (!Array.isArray(o.material)) o.material = emberMat;
              if (!emberHaloGeo) return;
              o.geometry.computeBoundingBox();
              var c = o.geometry.boundingBox.getCenter(new T.Vector3());
              o.localToWorld(c);
              var hm = new T.MeshBasicMaterial({
                map: emberGlow, color: new T.Color(Pal.COLORS.ember), transparent: true,
                opacity: GATE_EMBER.opacity, blending: T.AdditiveBlending, depthWrite: false
              });
              var halo = new T.Mesh(emberHaloGeo, hm);
              halo.position.copy(c);
              halo.userData.noInk = true;
              halo.renderOrder = 2;
              if (camera && BB) BB.faceCamera(halo, camera);
              propGroup.add(halo);
              gateHalos.push({ mat: hm, base: GATE_EMBER.opacity, phase: ei * 1.7 });
            });
          }
          // D219: the choppable oak node carries the pale axe-cut notch (the
          // interactability tell), turned to the prop's hashed face
          if (p.tintVariant === "choppable" && PP && typeof PP.notch === "function") {
            var nt = PP.notch({ castShadow: true, scale: (typeof p.meshScale === "number" ? p.meshScale : 1) });
            nt.position.set(p.x, p.y || 0, p.z);
            nt.rotation.y = root.rotation.y;
            propGroup.add(nt);
          }
          // T0089: a canal-bridge arch mounts below the waterline (its deck is
          // the walk surface) — no blob shadow under the water plane.
          // Perf hotfix: outer-grassland props (p.far) skip the per-prop blob mesh.
          if (!p.far && !(p.kind === "bridge" && (p.y || 0) < -0.5)) {
            var footT39 = p.foot;
            if (footT39 && ((footT39.w || 1) > 1 || (footT39.d || 1) > 1)) {
              // T0139 - a multi-tile POI gets FOOTPRINT-matched ground AO: a grid
              // of soft discs under every tile of its block, instead of one small
              // circular blob that leaves the walls corners floating.
              var fwT39 = footT39.w || 1, fdT39 = footT39.d || 1;
              for (var fzT39 = 0; fzT39 < fdT39; fzT39++) {
                for (var fxT39 = 0; fxT39 < fwT39; fxT39++) {
                  blobs.add(Mat.makeBlobShadow({
                    radius: 0.58 * s,
                    x: p.x + (fxT39 - (fwT39 - 1) * 0.5), y: (p.y || 0) + 0.012,
                    z: p.z + (fzT39 - (fdT39 - 1) * 0.5),
                    offsetX: 0, offsetZ: 0, squash: 1
                  }));
                }
              }
            } else if (!PROP_BLOB_SKIP[p.model]) {
              blobs.add(Mat.makeBlobShadow({
                radius: (PROP_BLOB[p.kind] || PROP_BLOB_MODEL[p.model] || 0.4) * s, x: p.x, y: (p.y || 0) + 0.012, z: p.z,
                offsetX: bo.offsetX, offsetZ: bo.offsetZ
              }));
            }
          }
          } catch (mountErr) {
            if (typeof console !== "undefined" && console.warn) {
              console.warn("[world3d] prop mount failed for", p && p.model, "- using the placeholder box:",
                mountErr && mountErr.message ? mountErr.message : mountErr);
            }
            try { modelPlaceholder(p); } catch (phErr) { /* the fallback never throws */ }
          }
        });
      });
    }

    // 3) the light pools — the 2D pass's additive pools as ground decals; the
    // D159 tilt-shift (outlineOptions) blurs only the far / near bands
    var glow = glowTexture(T);
    var pools = [];
    var gateHalos = [];   // T0133: the landmark gates' ember halo quads
    desc.lights.forEach(function (L, i) {
      if (!glow) return;
      var col = new T.Color(L.color[0] / 255, L.color[1] / 255, L.color[2] / 255);
      var mat = new T.MeshBasicMaterial({
        map: glow, color: col, transparent: true, opacity: L.intensity,
        blending: T.AdditiveBlending, depthWrite: false
      });
      var pool = new T.Mesh(new T.PlaneGeometry(L.radius * 2, L.radius * 2), mat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(L.x, (L.y || 0) + 0.03 + i * 0.002, L.z);
      pool.userData.noInk = true;
      pool.userData.baseIntensity = L.intensity;
      pool.renderOrder = 2;
      pools.push(pool);
      scene.add(pool);
    });
    // T0120: gatehouse torch flicker — add warm PointLights at the Elcid village gate
    if (polish && polish.torchLights !== false) {
      var torchLights = [];
      // find torches near the Elcid village gate (roughly x in [25,35], z in [−2,2])
      // T0133: the torch pools ride the V gate prop in WORLD units (the gate
      // sits at world (-8.5, -9); the old tile-frame window x 25-35 / z -2..2
      // never matched a light, so the Elcid gate had no PointLights at all).
      var gateV = null;
      (desc.props || []).forEach(function (p) {
        if (p.kind === "gate" && p.glyph === "V") gateV = p;
      });
      desc.lights.forEach(function (L) {
        if (gateV && Math.abs(L.x - gateV.x) <= 2.2 && Math.abs(L.z - gateV.z) <= 2.2) {
          torchLights.push(L);
        }
      });
      // add PointLights for each torch (amber, small radius, flickering intensity)
      torchLights.forEach(function (L, ti) {
        var amp = 0.15 + Math.random() * 0.05; // jitter intensity
        var tw = 0.8 + Math.random() * 0.4;     // jitter width
        // T0159: torchIntensity boosts the warm pool so it reads warmer than the
        // cool dusk ambient while the key/rim rig gains contrast
        var tBoost = (polish && typeof polish.torchIntensity === "number") ? polish.torchIntensity : 1;
        var pl = new T.PointLight(0xFFD596, L.intensity * (0.9 + amp) * tBoost, L.radius * (0.7 + tw));
        pl.position.set(L.x, (L.y || 0) + 0.5, L.z);
        pl.castShadow = false;
        pl.userData.torchNum = ti;
        pl.userData.baseIntensity = pl.intensity;   // T0133: the update loop reads baseIntensity - it was never set, so the flicker random-walked to the clamp
        scene.add(pl);
        // store a reference for the organic flicker in the update loop
        if (!window.RPG || !RPG.Render3D || !RPG.Render3D.TorchPl) RPG.Render3D.TorchPl = [];
        RPG.Render3D.TorchPl.push(pl);
      });
    }

    // 3b) E72 "Diegetic Motion" (batch 1, D236, 2026-12-19) — the cheap overworld
    //     life: the Elcid beacon breath, the chimney smoke, the bridge-post
    //     lantern sway, the woods spore motes and the moored boats. Its own
    //     module (src/render3d/worldMotion.js); `o.motion` carries the D236
    //     parameters { beaconRadius, boats } and nothing is added for a map with
    //     no anchors (the dungeon), so that frame costs nothing extra.
    var WMo = RPG.Render3D.WorldMotion;
    var motion = (WMo && typeof WMo.build === "function")
      ? WMo.build(scene, desc, { camera: camera, opts: o.motion || null })
      : null;

    // 4) the hero — the scripted rig (units.js) at the world scale (D136 / D137).
    //    `hero: false` (E35-L4 layer B) = the world renderer spawns its own
    //    party rigs on the actor layer, so no static hero is built here.
    var hs = o.hero === false ? null : (o.hero || {});
    var heroId = (hs && hs.id) || "kael";
    var heroDef = hs ? heroDefOf(heroId) : null;
    var heroPromise = heroDef
      ? Units.makeHero(heroDef, {
          model: heroModel(heroId), // T0077: the char_male/char_female pair
          identity: heroIdentity(heroId),
          gear: heroGear(heroId),
          outfit: heroOutfit(heroId),
          castShadow: true
        })
      : Promise.resolve(null);

    return Promise.all([heroPromise, modelsDone]).then(function (res) {
      var hero = res[0];
      var at = desc.hero || { x: 0, y: 0, z: 0 };
      if (hero) {
        hero.root.position.set(at.x + (hs.dx || 0), at.y, at.z + (hs.dz || 0));
        hero.root.rotation.y = typeof hs.rotY === "number" ? hs.rotY : 0;
        hero.root.scale.setScalar(desc.areaType === "overworld" ? Pj.WORLD_HERO_SCALE : Pj.TOWN_HERO_SCALE);
        hero.play(hs.clip || "walk", { at: hs.at || 0 });
        scene.add(hero.root);
      }
      // E69 (D227): one fog pass over everything now in the scene — the toon
      // materials of the ground, the prop meshes and the hero turn hazy toward
      // the horizon; the water material already shares the same slots.
      if (fogU) Mat.applyFog(scene, fogU);
      var time = 0;
      return {
        scene: scene, camera: camera, preset: preset, hero: hero, desc: desc, far: far,
        polish: polish, fog: fogU, grade: polish ? polish.grade : null,
        motion: motion,
        // the flicker of the 2D pools (worldCanvas.js:2123) + the clip clock
        update: function (dt) {
          time += dt || 0;
          if (hero) hero.update(dt || 0);
          if (waterMat) {
            waterMat.uniforms.uTime.value = time;
          }
          // Organic torch flicker for tagged warm pools (replaces single sin(7.5t))
          for (var i = 0; i < pools.length; i++) {
            if (pools[i].userData.flicker === "torch") {
              var phase = time * 0.3 + i * 0.7;
              var flick = 0.9 + Math.sin(phase) * 0.04 + Math.sin(phase * 1.33) * 0.02;
              pools[i].material.opacity = pools[i].userData.baseIntensity * flick;
            } else {
              var flick = 0.92 + Math.sin(time * 7.5 + i * 2.1) * 0.08;
              pools[i].material.opacity = pools[i].userData.baseIntensity * flick;
            }
          }
          // T0133: the gate ember halos breathe
          for (var gi = 0; gi < gateHalos.length; gi++) {
            var gh = gateHalos[gi];
            var gw = 0.86 + 0.10 * Math.sin(time * 4.6 + gh.phase) + 0.04 * Math.sin(time * 7.9 + gh.phase * 1.7);
            gh.mat.opacity = gh.base * gw;
          }
          // T0120: organic flicker for gatehouse torches
          if (window.RPG && RPG.Render3D && RPG.Render3D.TorchPl) {
            var baseTime = time * 0.4; // slower flicker for torches
            RPG.Render3D.TorchPl.forEach(function (pl, ti) {
              // each torch was created with intensity L.intensity * (0.9 + amp);
              // restore the base and add a gentle pulse
 var base = pl.userData.baseIntensity || pl.intensity;
              var intensity = base + Math.sin(baseTime * 0.7 + ti * 0.3) * 0.1 * base + Math.sin(baseTime * 1.1 + ti * 0.55) * 0.08 * base;
              pl.intensity = Math.max(0.5, Math.min(1.5, intensity));
            });
          }
          if (motion) motion.update(time);   // E72 batch 1: the diegetic motion clock
        }
      };
    });
  }

  RPG.Render3D.World3D = {
    PITCH_DEG: PITCH_DEG,
    TILT: TILT,
    LIGHT_BASE_YAW: LIGHT_BASE_YAW,
    WORLD_CAM_DIST: WORLD_CAM_DIST,
    INSTANCE_CAM_DIST: INSTANCE_CAM_DIST,
    INSTANCE_CAM_MIN_DIST: INSTANCE_CAM_MIN_DIST,
    CAM_ZOOM_MAX: CAM_ZOOM_MAX,
    EDGE_PAN: EDGE_PAN,
    camDistanceFor: camDistanceFor,
    edgePanOffset: edgePanOffset,
    PROP_TINT_KEYS: PROP_TINT_KEYS,
    PROP_TINT_VARIANTS: PROP_TINT_VARIANTS,
    PROP_BLOB: PROP_BLOB,
    PROP_BLOB_MODEL: PROP_BLOB_MODEL,
    PROP_BLOB_SKIP: PROP_BLOB_SKIP,
    BRIDGE_TRIMS: BRIDGE_TRIMS,
    bridgeTrimVisible: bridgeTrimVisible,
    POLISH: POLISH,
    polishOf: polishOf,
    propTintFor: propTintFor,
    lens: lens,
    farFor: farFor,
    AHEAD: AHEAD,
    SHORE: SHORE,
    frameHalf: frameHalf,
    frameDepth: frameDepth,
    landBounds: landBounds,
    softClampTarget: softClampTarget,
    outlineOptions: outlineOptions,
    blobOffsetFor: blobOffsetFor,
    heroIdentity: heroIdentity,
    heroGear: heroGear,
    heroModel: heroModel,
    heroEquipment: heroEquipment,
    heroOutfit: heroOutfit,
    glowTexture: glowTexture,
    buildScene: buildScene
  };
})((window.RPG = window.RPG || {}));
