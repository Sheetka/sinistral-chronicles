(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // RENDER3D · BATTLE (E35-L3, D121–D143) — the 3D "diorama" battle renderer.
  //
  // It REPLACES src/render/battleCanvas.js at the same contract: it extends
  // BattleCanvasRenderer, so every caller (main.js, battleUI.js, Dev Tools)
  // keeps talking to the exact same object — update · render · setRenderMode ·
  // resetEffects · triggerEvent · setTargetState · setPointerNormalized ·
  // toLogicalPoint · getUnitAtPoint · selectedTargetIds / _lastUnitRects. The
  // engine, the data tables and the HTML UI never learn the frame is 3D (D121).
  //
  // How the frame is made (two canvases, one display canvas):
  //   1. a 1920 x 920 WebGL canvas (D145: GL_SCALE x the 960 x 460 logical
  //      stage — pixel ratio 1, no antialias) — the slab, the backdrop plate
  //      (D134), the units, the ink outline pass (D122, sampled at 2 device
  //      px = the shipped 1 logical px ring) — through the locked front-on
  //      diorama lens (D141 · D212 · D263: yaw 0, pitch 20, fov 40 — the view
  //      from BEHIND the party row, straight at the foe rank);
  //   2. blitted into the game's own 2D canvas (`#battle-canvas`) over the
  //      logical 960 x 460 rect, then the 2D HUD is drawn ON TOP in logical
  //      960 x 460 units: nameplates, HP bars, weaknesses, status pills,
  //      recruit / catch badges, target arrows, the guarded bubble, VFX,
  //      impact sparks, float text, the action banner, the spotlight veil
  //      and the debug HUD. Those are the 2D that stays (D132 / D133) —
  //      every anchor comes from the 3D projection.
  //
  // Units (D126–D140):
  //   · heroes  → the scripted Blender rig (units.js): tinted from heroes.js,
  //               the D128 identity piece + weapon / shield gear, the 5 STEP
  //               clips driven by the battle's own lunge / hit poses.
  //   · monsters → the shipped PNG as a camera-facing cutout (D129 / D139)
  //               with a blob shadow (D138); a hero whose mesh fails to load
  //               falls back to its PNG cutout the same way.
  //   · dead enemies vanish (as in 2D), a dead hero falls backwards onto the
  //               slab, a dead companion cutout dims.
  //
  // The choreography (lunge, knockback, shake, step-forward, hover bob) is the
  // 2D battleCanvas's OWN anim numbers converted from logical pixels to world
  // units at the unit's own depth — so the scene moves exactly like the 2D one
  // did and the 2D overlay (drawn from the same anim) stays glued to it.
  //
  // The module loads headless (no THREE, no DOM): THREE is only touched inside
  // functions, so smoke-test.js / validate-art.js assert the pure layout. If
  // anything 3D is unavailable (no vendor/three.min.js, no WebGL) every call
  // degrades to the shipped 2D battleCanvas (D129 spirit: per-piece fallback,
  // never a black screen).
  // =========================================================================

  var Base = RPG.Render.BattleBaseRenderer || null;
  var DEG = Math.PI / 180;

  // ---- the stage layout (pure — asserted headless) -------------------------
  // 1 tile = 1 unit (bible §14.1). The slab is a 40 x 20 tile table (D145: 24
  // wide; D148: grown 4 tiles forward so the ground runs past the bottom of the
  // frame; v0.8.15-alpha.009 "Wide Floor": 24 -> 40 wide so the far edge runs
  // off BOTH sides of the stage — world x -20..20, z -8..12, centre z +2). The
  // bottom row unprojects to z 7.56 (inside the slab at every camera sway), so
  // the near edge is off-screen. The far edge stays z -8: under the D263 front-on
  // lens it projects to y 148.68 at BOTH corners (x -105..1065 at rest, still
  // off-screen at the widest sway) — one dead-straight horizon line edge to edge,
  // no apron step corner in frame (D213's horizon starts there).
  // (half-width 12 -> 20 is an EVEN shift, so the world-anchored checker parity
  //  in _buildSlab is unchanged: every pre-existing tile keeps its colour.)
  var SLAB = { cols: 40, rows: 20, thickness: 0.2, top: 0.004, centerZ: 2 };
  // D263 "Front Rank" (user, 2026-12-19 — the straight-on rear-facing JRPG view,
  // Lufia II style; supersedes v0.8.16-alpha.008 "Stage Left"'s opposite diagonals;
  // re-cut v0.8.20-alpha.002 after the user's note: "move the hero party a little
  // more to the left and the enemy team a little more to the right and let them
  // face each other a bit more diagonally"):
  // the party stands in ONE HORIZONTAL ROW across the lower foreground (offset
  // a step to the LEFT) with its BACKS to the camera, and the foe rank stands in
  // the mid-upper arena offset a step to the RIGHT — the two ranks face each
  // other DIAGONALLY: every hero turns toward FOE_FOCUS (the foe rank's centre,
  // right of stage centre) and every foe mesh turns toward HERO_FOCUS (the
  // party's centre, left of stage centre).
  //
  //   · hero row — 5 slots left -> right, centred symmetrically at x = 0
  //     (dx 1.8 u, B0030: was skewed a step left, centre x -3.08 u): the row
  //     reads centred on the stage with its BACKS to the camera, feet
  //     y 326 (even slots) / 344 (odd), ~93-98 px tall. The F0045 wider
  //     formation gives every hero a clean breathing room for its floating
  //     unit card (adjacent slots are >1.8 u apart so the projected cards
  //     never overlap).
  var HERO_SLOTS = [[-3.6, 4.5], [-1.8, 5.05], [0, 4.5], [1.8, 5.05], [3.6, 4.5]];
  //   · foe rank — index 1 is the CENTRE slot ([2.8, -5.0]): the three-enemy
  //     encounters (every ENCOUNTERS row) read L · C · R symmetric about the
  //     row centre at stage x ~440 / 575 / 710 (134 px apart — the compact
  //     plate is 96 px wide, so nameplates never overlap), and the boss (index
  //     1 of the throne row) steps back to BOSS_SLOT between the two flankers.
  //     Slots 3 / 4 / 5 are the extra flankers for a 4-6 foe battle: a wide
  //     even row (~140 px apart; stage x ~299 / 849 / 160).
  //     Feet y 166..174 — pulled forward off the far horizon seam (y 148.68)
  //     with a slight z stagger. Each foe mesh turns toward HERO_FOCUS (the
  //     party's mean slot): the rank leans back at the party.
  var ENEMY_SLOTS = [
  [-1.2, -5.0], [2.8, -5.0], [6.8, -5.0],
  [-5.6, -5.8], [11.4, -5.8], [-9.9, -5.8]
];
  // the boss: centre-back between the flankers
  var BOSS_SLOT = [1.5, -6.6];
  // the point on the enemy line the heroes face (mean of front-3 ENEMY_SLOTS) — right
  // of stage centre, so the party leans diagonally at the foes
  // the party's centre (mean of HERO_SLOTS) — the point every foe mesh turns to,
  // so the two ranks face each other diagonally across the arena
  function meanSlots(slots) {
    var n = slots.length, sx = 0, sz = 0;
    for (var mi = 0; mi < n; mi++) { sx += slots[mi][0]; sz += slots[mi][1]; }
    return [Number((sx / n).toFixed(2)), Number((sz / n).toFixed(2))];
  }
  var FOE_FOCUS = meanSlots(ENEMY_SLOTS.slice(0, 3)); // front rank only: [2.8, -5.0]
  var HERO_FOCUS = meanSlots(HERO_SLOTS);
  // Extra turn toward the foes for the left-hand heroes (radians subtracted
  // from the facing angle in facingFor): the left two lean further at the
  // enemy rank, while the right end stays square to the lens (the D263 fan).
  var HERO_TURN_BIAS = [0.19, 0.12, 0, 0, 0];
  // D145: the WebGL canvas + its ink target render at this multiple of the
  // 960 x 460 logical stage (1920 x 920) — a TRUE double-resolution render,
  // not an upscaled blit; the blit maps it onto the logical stage rect.
  var GL_SCALE = 2;
  // D145 / D146: the light rig was authored against a +30 battle yaw; the rig
  // turns by the difference between the lens yaw and that authoring yaw, so the
  // key light stays top-left ON SCREEN (materials.makeLightRig yawDeg). D212:
  // the lens yaw is 0, so the rig turns -30.
  var LIGHT_BASE_YAW = 30;
  // D213: the far backdrop WALL (it carries the arena picture, D134/D156) sits
  // this far behind the target along the view ray — the same 15 D145 chose, and
  // at the front-on lens the far slab edge is only 7.54 u along the ray.
  var PLATE_BACK = 15;
  // world height of a unit (the rig is 1.55 u, D136/D128) — the boss and the
  // recruitable champions read taller, as they do in the 2D scale table
  var BODY = { hero: 1.55, companion: 1.5, enemy: 1.55, recruitable: 1.66, boss: 1.9 };

  // ---- D213: the horizon past the straight far edge --------------------------
  // The slab's far edge (z -8) is a dead-straight line under the D212 lens, and
  // with the slab 40 wide it runs past BOTH stage edges (x -121..1081 at rest;
  // still off-screen at the widest sway) — the horizon is ONE straight line
  // across the whole stage. Behind it stands the far WALL carrying the arena
  // backdrop picture (D134 / D156). Nothing may show black above that line: the
  // wall is wider and taller than the frame at its own plane, the scene
  // background takes the same horizon tone as the wall's base colour, and the
  // wall's foot sinks well below the ground so its bottom edge projects BELOW
  // the floor's far edge at every sway — the picture meets the checker in one
  // line, with no haze step between them.
  //
  // v0.8.15-alpha.009 "Wide Floor" (user, 2026-12-19): the D213 stepped apron
  // (`bands` / stepOut / stepDown / steps) is PARKED at 0 — its haze steps read
  // as extra background lines above the floor. `bands: 4` restores them.
  var HORIZON = {
    bands: 0,                          // 0 = no stepped apron: the picture meets the floor edge in ONE line (D213's 4 bands parked)
    stepOut: 3,                        // each band grows this much in every direction, in tiles
    stepDown: 0.02,                    // each band a hair lower than the one inside it (no z-fight)
    steps: [0.20, 0.40, 0.58, 0.72],   // Palette.mix(base -> haze) per band
    base: "moss",
    haze: "slate",
    sky: 0.80,                         // the tone above the wall (moss -> haze)
    wallMargin: 1.2,                  // B0005: the wall is this much wider than the frame at its plane (widened 1.04 -> 1.2 so no edge/seam shows at ultrawide)
    wallFoot: 2.6,                     // sunk well below the ground so the wall's bottom edge projects BELOW the floor's far edge (>= 3 px at the widest sway)
    wallHead: 0.5,                     // rises this far above the frame's top row — never a sky gap
    picAspect: 576 / 294               // every arena backdrop PNG is 576 x 294 (D134)
  };

  // B0003 hotfix: the cyclorama sky ramps - 4 steps per encounter theme, bottom
  // (horizon glow) -> top (night). Entries are palette colour names; skyRampFor()
  // resolves them to hex. Without this table _buildHorizon() threw inside
  // _init3D() and the whole 3D battle pass fell back to the no-WebGL notice.
  var SKY_BY_THEME = {
    meadow:  ["line", "slate", "hazeDeep", "night"],
    woods:   ["mossDark", "slate", "hazeDeep", "night"],
    cavern:  ["stoneDark", "hazeDeep", "night", "ink"],
    peak:    ["haze", "slate", "hazeDeep", "night"],
    elcid:   ["stoneDark", "hazeDeep", "night", "ink"],
    shrine:  ["crimson", "hazeDeep", "night", "ink"]
  };
  // T0153: per-theme sky ramp as hexes (bottom -> ... -> night)
  function skyRampFor(theme) {
    var Pal = RPG.Render3D.Palette;
    var t = SKY_BY_THEME[theme] || SKY_BY_THEME.meadow;
    var out = [];
    for (var i = 0; i < t.length; i++) out.push(Pal.COLORS[t[i]]);
    return out;
  }
  // T0153: keep the PNG plate path off by default — the cyclorama sky wall renders
  // instead. Flip to true for a one-line revert to the old picture-on-wall layer.
  var USE_PLATE = false;

  // F0027: per-theme arena ground textures (the embedded surface PNGs registered
  // in TextureStore via spriteAssets.js SURFACES / embed-textures.js). meadow ->
  // moss grass, woods -> forest leaf litter, peak/cavern -> wet stone quay,
  // elcid -> cobble plaza slab, shrine -> stone slab. Unknown theme -> meadow.
  var FLOOR_TEX = {
    meadow: "tex_grass_moss",
    woods: "tex_forest_leaflet",
    peak: "tex_quay_wetstone",
    cavern: "tex_quay_wetstone",
    elcid: "tex_plaza_slab",
    shrine: "tex_plaza_slab"
  };

  // T0153: THEME_PROPS — deterministic per-theme cyclorama midground prop sets.
  // Each entry: { model, count, zmin, zmax } — models mount between z -9..-15
  // (slab far edge -8 → far wall -16.10), feet sunk 0.1-0.3 u, seed-hashed scale

  // 0.75-1.35, rotY ±0.5 rad, no shadow casters, no ink. tint via PROP_TINT_KEYS.
  var THEME_PROPS = {
    meadow: [
      { model: "bg_deadtree", count: 4, zmin: -13, zmax: -15 },
      { model: "bg_conifer", count: 4, zmin: -10, zmax: -13 },
      { model: "bg_boulder", count: 3, zmin: -9, zmax: -12 },
      { model: "bg_pikes", count: 2, zmin: -11, zmax: -14 }
    ],
    woods: [
      { model: "bg_deadtree", count: 4, zmin: -13, zmax: -15 },
      { model: "bg_conifer", count: 4, zmin: -10, zmax: -13 },
      { model: "bg_boulder", count: 3, zmin: -9, zmax: -12 },
      { model: "bg_pikes", count: 2, zmin: -11, zmax: -14 }
    ],
    cavern: [
      { model: "bg_stalagmite", count: 4, zmin: -13, zmax: -15 },
      { model: "bg_pillar_ruin", count: 3, zmin: -10, zmax: -13 },
      { model: "bg_boulder", count: 3, zmin: -9, zmax: -12 },
      { model: "bg_deadtree", count: 2, zmin: -11, zmax: -14 }
    ],
    peak: [
      { model: "bg_conifer", count: 4, zmin: -10, zmax: -13 },
      { model: "bg_boulder", count: 3, zmin: -9, zmax: -12 },
      { model: "bg_deadtree", count: 2, zmin: -11, zmax: -14 },
      { model: "bg_pikes", count: 2, zmin: -12, zmax: -15 }
    ],
    elcid: [
      { model: "bg_brazier", count: 4, zmin: -11, zmax: -14 },
      { model: "bg_pillar_ruin", count: 3, zmin: -10, zmax: -13 },
      { model: "bg_arch_ruin", count: 2, zmin: -12, zmax: -15 },
      { model: "bg_pikes", count: 2, zmin: -10, zmax: -12 }
    ],
    shrine: [
      { model: "bg_brazier", count: 4, zmin: -11, zmax: -14 },
      { model: "bg_pillar_ruin", count: 3, zmin: -10, zmax: -13 },
      { model: "bg_arch_ruin", count: 2, zmin: -12, zmax: -15 },
      { model: "bg_pikes", count: 2, zmin: -10, zmax: -12 }
    ],
    framing: [
      { model: "bg_deadtree", count: 4, zmin: -9, zmax: -7 },
      { model: "bg_conifer", count: 4, zmin: -10, zmax: -8 },
      { model: "bg_boulder", count: 3, zmin: -9, zmax: -8 },
      { model: "bg_pikes", count: 2, zmin: -11, zmax: -9 },
      { model: "bg_stalagmite", count: 3, zmin: -13, zmax: -11 },
      { model: "bg_pillar_ruin", count: 3, zmin: -10, zmax: -12 },
      { model: "bg_arch_ruin", count: 2, zmin: -12, zmax: -14 },
      { model: "bg_brazier", count: 3, zmin: -11, zmax: -13 }
    ]
  };

  // bg_* tint slots mirror world3d PROP_TINT_KEYS (rock → highland etc.)
  var BG_TINT_KEYS = {
    bark: "grip", leaf: "moss", leaf_dark: "mossDark",
    rock: "highland", rock_light: "stone",
    stone: "stone", stone_dark: "stoneDark",
    plaster: "plaster", wall: "stoneDark",
    cloth: "ochre", ember: "ember"
  };

  // tiny deterministic hash in [0,1)
  function cycHash(a, b) {
    var x = Math.sin((a || 0) * 127.1 + (b || 0) * 31.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // the tone above the wall / behind the whole scene (never black)
  function horizonSky() {
    var Pal = RPG.Render3D.Palette;
    return Pal.mix(Pal.COLORS[HORIZON.base], Pal.COLORS[HORIZON.haze], HORIZON.sky);
  }

  // the stepped apron: nested rectangles around the slab, hazier outward
  function horizonBands() {
    var Pal = RPG.Render3D.Palette, out = [];
    var hw = SLAB.cols * 0.5;
    var back = SLAB.centerZ - SLAB.rows * 0.5, front = SLAB.centerZ + SLAB.rows * 0.5;
    for (var i = 0; i < HORIZON.bands; i++) {
      var grow = (i + 1) * HORIZON.stepOut;
      out.push({
        band: i,
        x0: -hw - grow, x1: hw + grow,
        z0: back - grow, z1: front + grow,
        y: -HORIZON.stepDown * (i + 1),
        color: Pal.mix(Pal.COLORS[HORIZON.base], Pal.COLORS[HORIZON.haze], HORIZON.steps[i] || 0)
      });
    }
    return out;
  }

  // where the locked frame's corner rays cross the plane z = zW (D213) — the
  // rectangle of world this lens can see at that depth
  function frameAtZ(cam, zW) {
    var Pj = RPG.Render3D.Projection, bs = Pj.basis(cam), o = Pj.cameraPosition(cam);
    var k = Math.tan(cam.fovDeg * DEG * 0.5);
    var asp = Pj.STAGE.width / Pj.STAGE.height;
    function hit(xc, yc) {
      var d = [
        bs.right[0] * xc + bs.up[0] * yc + bs.forward[0],
        bs.right[1] * xc + bs.up[1] * yc + bs.forward[1],
        bs.right[2] * xc + bs.up[2] * yc + bs.forward[2]
      ];
      var t = (zW - o[2]) / d[2];
      return [o[0] + d[0] * t, o[1] + d[1] * t];
    }
    var tl = hit(-k * asp, k), tr = hit(k * asp, k), br = hit(k * asp, -k);
    return { x0: Math.min(tl[0], tr[0]), x1: Math.max(tl[0], tr[0]), topY: tl[1], bottomY: br[1] };
  }

  // the far wall: where it stands (PLATE_BACK behind the target along the view
  // ray, measured at ground level), how wide / tall it is, and how much of the
  // arena picture it shows (the TOP of the picture — sky, trees, the cavern roof)
  function horizonWall(cam) {
    var Pj = RPG.Render3D.Projection, c = cam || Pj.CAMERAS.battleDiorama;
    var bs = Pj.basis(c), t = c.target, f = bs.forward;
    var zW = t[2] + (PLATE_BACK + t[1] * f[1]) / f[2];
    var fr = frameAtZ(c, zW);
    var width = (fr.x1 - fr.x0) * HORIZON.wallMargin;
    var bottomY = -HORIZON.wallFoot, topY = fr.topY + HORIZON.wallHead;
    var height = topY - bottomY;
    return {
      z: zW, x: (fr.x0 + fr.x1) * 0.5, width: width, height: height,
      bottomY: bottomY, topY: topY,
      repeatY: height / (width / HORIZON.picAspect)   // fraction of the picture's height the wall shows
    };
  }


  function slotFor(unit) {
    var si = (unit && unit.slotIndex) | 0;
    var i = Math.max(0, Math.min((unit && unit.side === "enemy") ? ENEMY_SLOTS.length - 1 : 4, si));
    if (unit && unit.side === "enemy") return unit.isBoss ? BOSS_SLOT : ENEMY_SLOTS[i];
    return HERO_SLOTS[i];
  }

  function bodyHeight(unit) {
    if (unit.isBoss) return BODY.boss;
    if (unit.isRecruitable) return BODY.recruitable;
    if (unit.isMonster) return BODY.companion;
    return unit.side === "enemy" ? BODY.enemy : BODY.hero;
  }

  // D145 / D146 / D263: the lens stands behind the party row, so each hero mesh
  // turns to face the foe line (FOE_FOCUS) and — since the v0.8.20-alpha.002
  // re-cut — each foe mesh turns to face the party (HERO_FOCUS), so the two
  // ranks face each other diagonally (the rig's forward is +Z;
  // rotation.y = atan2(dx, dz)). Hero and monster cutouts always face the camera
  // through the billboard quad (D139), so they keep facing 0.
  function facingFor(unit) {
    if (!unit) return 0;
    if (unit.side === "hero") {
      if (unit.isMonster) return 0;                    // the companion cutout faces the lens
      var hs = slotFor(unit);
      var si = (unit && unit.slotIndex) | 0;
      return Math.atan2(FOE_FOCUS[0] - hs[0], FOE_FOCUS[1] - hs[1]) - HERO_TURN_BIAS[Math.max(0, Math.min(4, si))];
    }
    if (unit.side === "enemy") {
      var es = slotFor(unit);
      return Math.atan2(HERO_FOCUS[0] - es[0], HERO_FOCUS[1] - es[1]);
    }
    return 0;
  }

  // D138 / D145: the blob shadow sits lower-right ON SCREEN whatever the lens
  // yaw — express Materials.BLOB_OFFSET (0.16 right, 0.11 down on a yaw-0
  // camera) in the battle camera's own right / ground-up axes.
  function blobOffsetFor(cam) {
    var Pj = RPG.Render3D.Projection;
    var Mat = RPG.Render3D.Materials;
    var bs = Pj.basis(cam || Pj.CAMERAS.battleDiorama);
    var gu = groundUp(bs);
    var ox = (Mat && Mat.BLOB_OFFSET && Mat.BLOB_OFFSET.x) || 0.16;
    var oy = (Mat && Mat.BLOB_OFFSET && Mat.BLOB_OFFSET.z) || 0.11;
    return { offsetX: bs.right[0] * ox - gu[0] * oy, offsetZ: bs.right[2] * ox - gu[2] * oy };
  }

  // SPRITE_OVERRIDES keys a cutout tries, in order (D129: the shipped PNG).
  function cutoutKeys(unit) {
    var sk = (unit && unit.spriteKey) || "";
    if (!sk) return [];
    return unit.view === "back" ? [sk + "_back", sk] : [sk];
  }

  // The pure anchor maths: a unit's slot + height → its feet point on the
  // 960 x 460 stage, and its on-screen height in px (→ every 2D overlay
  // offset, the way the 2D renderer sized them off the sprite).
  function stageGeo(unit, cam, buffer) {
    var Pj = RPG.Render3D.Projection;
    var s = slotFor(unit), h = bodyHeight(unit);
    var feet = Pj.project([s[0], 0, s[1]], cam, buffer);
    var head = Pj.project([s[0], h, s[1]], cam, buffer);
    var hpx = Math.max(20, feet.y - head.y);
    return { x: feet.x, y: feet.y, w: hpx * 0.74, h: hpx };
  }

  // F0045: project a unit's 3D foot position (y = 0) to stage screen coords.
  // Used by the floating per-hero unit cards so each card anchors to the
  // hero's own feet (living AND KO'd heroes get a card).
  function footScreenFor(unit, cam, buffer) {
    var Pj = RPG.Render3D.Projection;
    var s = slotFor(unit);
    var feet = Pj.project([s[0], 0, s[1]], cam, buffer);
    return { x: feet.x, y: feet.y };
  }

  function heroDefOf(heroId) {
    var H = (RPG.Data && RPG.Data.HEROES) || {};
    return heroId && H[heroId] ? H[heroId] : null;
  }

  // D128 identity piece + weapon / shield flags, read off heroes.js so the
  // scene can never drift from the data (same rules as the style sheet).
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

  // T0077 — the modular body + the equipped-armor eq_* toggles (same rules as
  // world3d.js so a hero looks identical on both screens).
  function heroModel(heroId) {
    var Units = RPG.Render3D.Units;
    return (Units && typeof Units.modelFor === "function")
      ? Units.modelFor(heroDefOf(heroId)) : "hero_rig";
  }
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
  // T0214 — default starter outfits for battle heroes (mirrors world3d.js).
  function heroOutfit(heroId) {
    var def = heroDefOf(heroId) || {};
    var armor = def && def.defaultGear ? def.defaultGear.armor : null;
    if (armor === "knights_plate") return "outfit_plate";
    if (armor === "glacial_mail" || armor === "ranger_vest") return "outfit_ranger";
    return "outfit_peasant";
  }

  function three() {
    if (typeof window === "undefined" || !window.THREE) {
      throw new Error("Render3D.Battle3D needs window.THREE (vendor/three.min.js r147)");
    }
    return window.THREE;
  }

  function clonePreset(p) {
    var o = {};
    for (var k in p) o[k] = p[k];
    o.target = (p.target || [0, 0, 0]).slice();
    return o;
  }

  // the camera's up axis projected on the ground = "up-screen" for a unit
  // standing on the floor (the lunge / bob / step-forward axis)
  function groundUp(bs) {
    var x = bs.up[0], z = bs.up[2];
    var len = Math.sqrt(x * x + z * z) || 1;
    return [x / len, 0, z / len];
  }

  var ZERO_ANIM = { offsetX: 0, offsetY: 0, flash: 0, shake: 0, pose: "idle", poseTimer: 0, scalePop: 1 };

  // ---- the renderer --------------------------------------------------------
  function Battle3DRenderer(canvas) {
    Base.call(this, canvas);
    this.glCanvas = null;
    this.renderer = null;
    this.scene = null;
    this.outline = null;
    this.camPersp = null;
    this.camOrtho = null;
    this._preset = null;
    this._plate = null;
    this._plateUrl = null;
    this._units = {};
    this._swayX = 0;
    this._swayY = 0;
    this.ready = false;
    this._notice = null;        // B0028: the failure the Base notice explains
    this._slabGroup = null;
    this._slabTop = null;
    try {
      this._init3D();
      this.ready = true;
    } catch (err) {
      // D129 spirit: a missing piece never blanks the screen — the shipped 2D
      // renderer keeps drawing every frame through the Base fallbacks below.
      this.ready = false;
      this._notice = err || new Error("the 3D battle renderer failed to start");
      if (typeof console !== "undefined" && console.warn) {
        console.warn("[render3d] battle3d unavailable — staying on the 2D battle canvas:", err && err.message);
      }
    }
  }
  Battle3DRenderer.prototype = Object.create(Base.prototype);
  Battle3DRenderer.prototype.constructor = Battle3DRenderer;

  Battle3DRenderer.prototype._init3D = function () {
    var T = three();
    var Pj = RPG.Render3D.Projection, Mat = RPG.Render3D.Materials, Pal = RPG.Render3D.Palette;
    if (!Pj || !Mat || !Pal || !RPG.Render3D.Billboards || !RPG.Render3D.Units) {
      throw new Error("render3d modules missing (palette · projection · materials · billboards · units)");
    }
    var w = this.width || Pj.STAGE.width, h = this.height || Pj.STAGE.height;
    // D145: the WebGL canvas + its ink target render at GL_SCALE x the logical
    // stage (1920 x 920); _blit3D maps that onto the 960 x 460 logical rect.
    var gw = w * GL_SCALE, gh = h * GL_SCALE;
    this.glCanvas = document.createElement("canvas");
    // T0198: antialias + device-pixel-ratio (capped 2) + PCF soft shadows for the
    // battle stage; keep the locked 3/4 perspective lens (D141).
    this.renderer = Mat.createRenderer(this.glCanvas, {
      width: gw, height: gh,
      antialias: true,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      shadowMapType: T.PCFSoftShadowMap
    });
    this.scene = new T.Scene();
    // D213: the frame is cleared to the horizon tone (moss -> slate haze), never
    // to a plain backdrop slate — nothing may read as black above the hedge line
    this.scene.background = new T.Color(horizonSky());
    // the lens is LOCKED (D141): one 3/4 perspective preset, plus the flat
    // ortho preset for the debug view — never a free orbit
    this._preset = clonePreset(Pj.CAMERAS.battleDiorama);
    this.camPersp = this._makeCamera(this._preset);
    this.camOrtho = this._makeCamera(Pj.CAMERAS.battle);
    this.outline = Mat.createOutlinePass({
      width: gw, height: gh, sampleScale: GL_SCALE,
      perspective: true, near: Pj.NEAR, far: Pj.FAR
    });
    this.scene.add(Mat.makeLightRig({
      target: [0, 0.4, 0], extent: 11, shadowMapSize: 2048,
      yawDeg: Pj.CAMERAS.battleDiorama.yawDeg - LIGHT_BASE_YAW
    }));
    // F0018: Hemisphere lighting for soft ambient ground fill — blends the
    // floor colours upward, never reads black above the horizon line.
    var hemi = new THREE.HemisphereLight(0x4488ff, 0x2244aa, 0.4);
    hemi.position.set(0, 20, 0);
    this.scene.add(hemi)
    this.scene.add(this._buildSlab());
    this.scene.add(this._buildHorizon());
  };

  Battle3DRenderer.prototype._makeCamera = function (preset) {
    var T = three(), Pj = RPG.Render3D.Projection;
    var cam;
    if (Pj.isPerspective(preset)) {
      cam = new T.PerspectiveCamera(preset.fovDeg, this.width / this.height, Pj.NEAR, Pj.FAR);
    } else {
      var b = Pj.orthoBounds(preset, { width: this.width, height: this.height });
      cam = new T.OrthographicCamera(b.left, b.right, b.top, b.bottom, b.near, b.far);
    }
    var pos = Pj.cameraPosition(preset);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.lookAt(preset.target[0], preset.target[1], preset.target[2]);
    return cam;
  };

  // The slab: one 40 x 20 tile plane of the meadow palette (D138/D143, D145,
  // D148) as a per-tile vertex tint over the moss toon material, on a short box
  // skirt so the table has a visible edge against the slate backdrop. F0027:
  // the stark dark/light CHECKER is retired — each tile now takes a subtle
  // deterministic jitter between the mossDark and moss tones (seeded by world
  // tile position + encounter theme), so the floor reads as softly textured
  // biome ground with faint tile boundaries (tactical readability stays) while
  // the surface texture (theme-matched via FLOOR_TEX) carries the material.
  // The plane is shifted forward by SLAB.centerZ (world z -8..12) and the tile
  // indices are computed from WORLD coordinates (D148), so the jitter stays
  // world-anchored (tile index = floor(z + 8)).
  Battle3DRenderer.prototype._buildSlab = function () {
    var T = three(), Mat = RPG.Render3D.Materials, Pal = RPG.Render3D.Palette;
    var g = new T.Group();
    g.name = "Slab";
    var plane = new T.PlaneGeometry(SLAB.cols, SLAB.rows, SLAB.cols, SLAB.rows);
    plane.rotateX(-Math.PI / 2);
    plane.translate(0, 0, SLAB.centerZ);
    var geo = plane.toNonIndexed();
    plane.dispose();
    var pos = geo.attributes.position, n = pos.count;
    var col = new Float32Array(n * 3);
    var dark = Pal.parse(Pal.COLORS.mossDark), light = Pal.parse(Pal.COLORS.moss);
    // the vertex tint MULTIPLIES the material's hi colour, so the darkest tile
    // is expressed as its ratio to the light one and the toon gradient still steps
    var d = [
      dark.r / Math.max(0.001, light.r),
      dark.g / Math.max(0.001, light.g),
      dark.b / Math.max(0.001, light.b)
    ];
    // F0027: deterministic per-tile jitter t in ~[0.35, 0.65] (a soft bias, never
    // the 0/1 checker) — sin/cos hash of the world tile position keeps the value
    // stable across frames, deterministic per battle, and slightly different
    // for every neighbouring tile so the 1-tile grid stays subtly readable.
    for (var q = 0; q * 6 < n; q++) {
      var cx = 0, cz = 0;
      for (var k = 0; k < 6; k++) { cx += pos.getX(q * 6 + k); cz += pos.getZ(q * 6 + k); }
      var ci = Math.floor(cx / 6 + SLAB.cols * 0.5);
      var ri = Math.floor(cz / 6 - SLAB.centerZ + SLAB.rows * 0.5);
      var h = Math.sin(ci * 12.9898 + ri * 78.233) * 43758.5453;
      h = h - Math.floor(h);                                   // 0..1 hash
      var t = 0.35 + 0.30 * h;                                 // 0.35..0.65 blend
      var c = [
        d[0] + (1 - d[0]) * t,
        d[1] + (1 - d[1]) * t,
        d[2] + (1 - d[2]) * t
      ];
      for (var k2 = 0; k2 < 6; k2++) {
        col[(q * 6 + k2) * 3] = c[0];
        col[(q * 6 + k2) * 3 + 1] = c[1];
        col[(q * 6 + k2) * 3 + 2] = c[2];
      }
    }
    geo.setAttribute("color", new T.BufferAttribute(col, 3));
    var top = new T.Mesh(
      geo,
      Mat.makeToonMaterial({ color: Pal.COLORS.moss, vertexColors: true, map: Mat.surfaceTexture(FLOOR_TEX.meadow), repeatU: 12, repeatV: 9 })
    );
    top.position.y = SLAB.top;
    top.receiveShadow = true;
    g.add(top);
    var skirt = new T.Mesh(
      new T.BoxGeometry(SLAB.cols, SLAB.thickness, SLAB.rows),
      Mat.makeToonMaterial({ color: Pal.COLORS.stoneDark })
    );
    skirt.position.set(0, -SLAB.thickness * 0.5, SLAB.centerZ);
    g.add(skirt);
    this._slabGroup = g;
    this._slabTop = top;
    return g;
  };

  // D213 — the horizon: the stepped haze apron around the table + the far wall
  // that carries the arena picture (see _ensurePlate). Unlit MeshBasicMaterial,
  // the same convention as the D210 sea bands, so the bands read as flat stepped
  // haze. The wall WRITES depth (D213, amended): the outer apron bands run far
  // past it (to z -20) and would otherwise paint over the picture, because the
  // bands have no depth to test against. It still never inks — the wall's foot
  // meets the apron at the same world z, so the depth field stays continuous
  // across the seam (the ink pass only fires on a second-difference step).
  Battle3DRenderer.prototype._buildHorizon = function () {
    var T = three(), Pj = RPG.Render3D.Projection;
    var g = new T.Group();
    g.name = "Horizon";
    horizonBands().forEach(function (b) {
      var plane = new T.Mesh(
        new T.PlaneGeometry(b.x1 - b.x0, b.z1 - b.z0),
        new T.MeshBasicMaterial({ color: b.color })
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.set((b.x0 + b.x1) * 0.5, b.y, (b.z0 + b.z1) * 0.5);
      plane.userData.noInk = true;
      plane.userData.horizonBand = b.band;
      g.add(plane);
    });
    var w = horizonWall(Pj.CAMERAS.battleDiorama);
    // T0153: sky gradient wall — stacked strips stepping from bottom (horizon tone) to top (night).
    // Replaces the PNG plate entirely (USE_PLATE flag controls revert).
    var theme = this._theme || "meadow";
    var ramp = skyRampFor(theme);
    var stripH = w.height / Math.max(1, ramp.length);
    var baseY = w.bottomY;
    this._skyStrips = [];
    for (var i = 0; i < ramp.length; i++) {
      var strip = new T.Mesh(
        new T.PlaneGeometry(w.width, stripH),
        new T.MeshBasicMaterial({ color: ramp[i] })
      );
      strip.position.set(w.x, baseY + stripH * (i + 0.5), w.z);
      strip.userData.noInk = true;
      strip.userData.skyStrip = i;
      g.add(strip);
      this._skyStrips.push(strip);
    }
    // T0153: midground prop scaffolding groups, populated _ensureCyclorama(theme) each frame
    this._bgProps = new T.Group(); this._bgProps.name = "BgProps"; g.add(this._bgProps);
    this._ridge = new T.Group(); this._ridge.name = "BgRidge"; g.add(this._ridge);
    return g;
  };

  // ---- the lens the pure projection maths and the THREE camera share --------
  Battle3DRenderer.prototype._cam = function () {
    if (this.renderMode === "debug") return RPG.Render3D.Projection.CAMERAS.battle;
    return this._preset || RPG.Render3D.Projection.CAMERAS.battleDiorama;   // never null: the anchor maths stays pure
  };
  Battle3DRenderer.prototype._activeCamera = function () {
    return this.renderMode === "debug" ? this.camOrtho : this.camPersp;
  };

  Battle3DRenderer.prototype._setTarget = function (x, y, z) {
    var t = this._preset.target;
    if (t[0] === x && t[1] === y && t[2] === z) return;
    t[0] = x; t[1] = y; t[2] = z;
    var pos = RPG.Render3D.Projection.cameraPosition(this._preset);
    this.camPersp.position.set(pos[0], pos[1], pos[2]);
    this.camPersp.lookAt(t[0], t[1], t[2]);
  };

  // The 2D diorama swayed the world by ±8 px (+ pointer ±14) — the same motion
  // as sliding the look-at target along the camera's own axes. The frame spans
  // ~9.6 world units over 460 px, so 1 px ≈ 0.021 u.
  Battle3DRenderer.prototype._syncCamera = function (dt) {
    var Pj = RPG.Render3D.Projection, base = Pj.CAMERAS.battleDiorama;
    if (this.renderMode === "debug") {
      this._swayX = 0;
      this._swayY = 0;
      this._setTarget(base.target[0], base.target[1], base.target[2]);
      return;
    }
    var wantX = Math.sin(this.time * 0.52) * 0.17 + this.pointerX * 0.30;
    var wantY = Math.cos(this.time * 0.37) * 0.06 - (this.pointerY || 0) * 0.11;
    var ease = 1 - Math.exp(-dt * 4.5);
    this._swayX += (wantX - this._swayX) * ease;
    this._swayY += (wantY - this._swayY) * ease;
    var bs = Pj.basis(base);
    this._setTarget(
      base.target[0] + bs.right[0] * this._swayX + bs.up[0] * this._swayY,
      base.target[1] + bs.right[1] * this._swayX + bs.up[1] * this._swayY,
      base.target[2] + bs.right[2] * this._swayX + bs.up[2] * this._swayY
    );
    // T0153: per-layer parallax — the cyclorama layers counter-drift with the sway
    // so far layers read further away than the midground props (ridge < props).
    if (this._ridge) this._ridge.position.x = -this._swayX * 0.15;
    if (this._bgProps) this._bgProps.position.x = -this._swayX * 0.35;
  };

  var POSE_CLIP = { attack: "attack", cast: "cast", hit: "hit" };

  Battle3DRenderer.prototype.update = function (dt) {
    Base.prototype.update.call(this, dt);
    if (!this.ready) return;
    // the 3D lens carries the sway now (the 2D ctx keeps its own screen shake)
    this.camX = 0;
    this.camY = 0;
    this._syncCamera(dt);
    var frozen = this.hitStop > 0;   // the 2D hit-stop freezes the clips too
    var ids = Object.keys(this._units);
    for (var i = 0; i < ids.length; i++) {
      var rec = this._units[ids[i]];
      if (!rec.hero) continue;
      if (rec.down) {
        rec.hero.play("downed");
        rec.down = false;
        rec.hero.update(dt);
        continue;
      }
      var anim = this.unitAnims[ids[i]] || ZERO_ANIM;
      var clip = POSE_CLIP[anim.pose] || "idle";
      // F0031: injured idle while HP < 10% of max (and > 0); restored once healed >= 10%
      if (clip === "idle") {
        var hpFrac = (rec.unit && rec.unit.maxHp > 0 && rec.unit.hp > 0) ? rec.unit.hp / rec.unit.maxHp : 1;
        if (hpFrac > 0 && hpFrac < 0.10 && rec.hero.actions && rec.hero.actions.idle_injured) {
          clip = "idle_injured";
        }
      }
      if (clip === "battle_idle" && rec.hero.actions && rec.hero.actions.battle_idle) {
        // battle_idle stance clip wired
        rec.hero.play("battle_idle");
        rec.clip = "battle_idle";
      } else if (rec.clip !== clip) { rec.hero.play(clip); rec.clip = clip; }
      rec.hero.update(frozen ? 0 : dt);
    }
  };

  Battle3DRenderer.prototype.render = function (engine) {
    if (!this.ready) return Base.prototype.render.call(this, engine);
    this._draw3D(engine);
    Base.prototype.render.call(this, engine);
  };

  Battle3DRenderer.prototype._draw3D = function (engine) {
    var Pj = RPG.Render3D.Projection;
    this._ensurePlate(engine.encounter && engine.encounter.theme);
    this._ensureCyclorama(engine.encounter && engine.encounter.theme);
    this._applyFloorTheme(engine.encounter && engine.encounter.theme);
    this._frameArenaProps(engine);

    this._syncUnits(engine);
    this.outline.material.uniforms.uPersp.value = Pj.isPerspective(this._cam()) ? 1 : 0;
    this.outline.render(this.renderer, this.scene, this._activeCamera());
  };

  // ---- the backdrop plate (D134 + D156: the 3 arena PNGs stay) --------------
  // D213: the plate is no longer a free-floating rectangle square to the lens —
  // it is the TEXTURE on the far horizon wall (built in _buildHorizon), so the
  // picture always stands on the distant ground strip. The wall is far wider
  // than the picture's natural 576 x 294, so only the TOP slice of the picture
  // shows (sky / trees / the cavern roof) and the rest is hidden below the
  // strip. Without a PNG the wall keeps its horizon haze colour — never black.
  Battle3DRenderer.prototype._ensurePlate = function (theme) {
    var Pj = RPG.Render3D.Projection, BB = RPG.Render3D.Billboards;
    var SA = RPG.Render.SpriteAssets;
    if (!USE_PLATE) { this._plateUrl = null; return; }   // T0153: cyclorama replaces the painted plate
    var url = (SA && SA.backdropUrl) ? SA.backdropUrl(theme) : null;
    if (!url || !this._plate) {
      this._plateUrl = null;
      return;
    }
    if (this._plateUrl === url) return;
    this._plateUrl = url;
    var w = horizonWall(Pj.CAMERAS.battleDiorama);
    var self = this;
    BB.loadTexture(url).then(function (tex) {
      if (self._plateUrl !== url || !self._plate) return;
      tex.repeat.set(1, w.repeatY);            // clamp to the picture's top slice
      tex.offset.set(0, 1 - w.repeatY);
      tex.needsUpdate = true;
      self._plate.material.map = tex;
      self._plate.material.color.set(0xffffff);   // the picture's own colours
      self._plate.material.needsUpdate = true;
    }, function () {
      /* no PNG (or file:// blocked): the haze wall colour stays — never black */
    });
  };

  // F0027 — retint the arena floor for the encounter's biome: swap the surface
  // texture map on the slab top mesh so the floor reads as the theme's own
  // ground (moss grass / forest leaf litter / wet stone / cobble plaza slab).
  // Called from _ensureCyclorama so a theme change re-skins the arena floor.
  Battle3DRenderer.prototype._applyFloorTheme = function (theme) {
    if (!this._slabTop) return;
    var Mat = RPG.Render3D.Materials;
    var texName = FLOOR_TEX[theme] || FLOOR_TEX.meadow;
    var tex = Mat.surfaceTexture(texName);
    if (tex) {
      this._slabTop.material.map = tex;
      this._slabTop.material.needsUpdate = true;
    }
  };

  // F0027 — a thin atmospheric gradient strip standing on the slab's far edge
  // (z = -8) that blends the floor tone up into the cyclorama haze tone, so the
  // sharp horizon line melts into the bg_* silhouettes instead of cutting a
  // hard edge. MeshBasicMaterial + 2-stop vertex colour (floor at the bottom,
  // haze at the top), transparent, depthWrite false, skipped by the ink pass.
  Battle3DRenderer.prototype._addHorizonHaze = function () {
    if (this._horizonHaze) return;
    var T = three(), Pal = RPG.Render3D.Palette;
    var y0 = SLAB.top, y1 = SLAB.top + 0.5;
    var z = -8.0;
    var w = SLAB.cols * 0.5;
    var verts = new Float32Array([
      -w, y0, z,  w, y0, z,  w, y1, z,
      -w, y0, z,  w, y1, z,  -w, y1, z
    ]);
    var c0 = new T.Color(Pal.COLORS.moss), c1 = new T.Color(Pal.COLORS.haze);
    var seq = [c0, c0, c1, c0, c1, c1];
    var cols = new Float32Array(18);
    for (var i = 0; i < 6; i++) {
      cols[i * 3] = seq[i].r; cols[i * 3 + 1] = seq[i].g; cols[i * 3 + 2] = seq[i].b;
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(verts, 3));
    g.setAttribute("color", new T.BufferAttribute(cols, 3));
    var band = new T.Mesh(g, new T.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false
    }));
    band.userData.noInk = true;
    band.renderOrder = 2;
    this.scene.add(band);
    this._horizonHaze = band;
  };

  // B0003 hotfix (T0153): mount the cyclorama per theme - the sky strips recolour
  // from SKY_BY_THEME, then the far ridge + the THEME_PROPS bg_* silhouettes mount
  // through ModelRegistry.load (async; every failure is swallowed so a missing
  // mesh never throws and never blanks the frame).
  Battle3DRenderer.prototype._ensureCyclorama = function (theme) {
    if (!theme || this._cycloramaTheme === theme) return;
    this._cycloramaTheme = theme;
    this._theme = theme;
    this._applyFloorTheme(theme);
    this._addHorizonHaze();
    var Pj = RPG.Render3D.Projection, Pal = RPG.Render3D.Palette;
    var MR = RPG.Render3D.ModelRegistry;
    var Units = RPG.Render3D.Units;
    // 1) recolour the sky strips for the encounter theme
    var ramp = skyRampFor(theme);
    if (this._skyStrips) {
      for (var si = 0; si < this._skyStrips.length; si++) {
        this._skyStrips[si].material.color.set(ramp[si % ramp.length]);
      }
    }
    // 2) clear the previous theme's silhouettes (registry geometry is shared, so
    //    a registry-flagged mesh keeps its buffers - same rule as world3dRenderer)
    function clearGroup(grp) {
      if (!grp) return;
      while (grp.children.length) {
        var c = grp.children[grp.children.length - 1];
        grp.remove(c);
        c.traverse(function (o) {
          var shared = o.userData && o.userData.registry;
          if (o.isMesh && !shared && o.geometry && o.geometry.dispose) o.geometry.dispose();
          if (o.material && o.material.dispose) {
            var mats = Array.isArray(o.material) ? o.material : [o.material];
            for (var mi = 0; mi < mats.length; mi++) if (mats[mi] && mats[mi].dispose) mats[mi].dispose();
          }
        });
      }
    }
    clearGroup(this._bgProps);
    clearGroup(this._ridge);
    if (!MR || typeof MR.load !== "function" || !Units || typeof Units.applyTint !== "function") return;

    var self = this;
    var cam = Pj.CAMERAS.battleDiorama;
    var w = horizonWall(cam);
    // silhouette tints: BG_TINT_KEYS slot -> palette tone, mixed a touch toward the
    // haze so the props read as distance rather than foreground scenery
    var tint = {};
    for (var slot in BG_TINT_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(BG_TINT_KEYS, slot)) continue;
      var base = Pal.COLORS[BG_TINT_KEYS[slot]] || Pal.COLORS.clay;
      tint[slot] = Pal.mix(base, Pal.COLORS.haze, 0.30);
    }
    var ridgeTint = {
      rock: Pal.mix(Pal.COLORS.highland, Pal.COLORS.haze, 0.5),
      rock_light: Pal.mix(Pal.COLORS.stone, Pal.COLORS.haze, 0.5)
    };
    // bg_ridge stands just in front of the sky wall - derived from the D263 wall z
    // (~ -14.3), never the stale -17.5 that would sit behind the wall
    var ridgeZ = w.z + 0.6;
    var sets = THEME_PROPS[theme] || THEME_PROPS.meadow;
    var wanted = ["bg_ridge"];
    sets.forEach(function (e2) { if (wanted.indexOf(e2.model) < 0) wanted.push(e2.model); });
    function place(gltf, opts) {
      if (!gltf || !gltf.root) return null;
      var root = gltf.root.clone(true);
      root.traverse(function (o) {
        if (o.isMesh) o.userData.registry = true;
      });
      Units.applyTint(root, opts.tint, { castShadow: false, receiveShadow: false });
      root.traverse(function (o) {
        if (!o.isMesh) return;
        o.userData.noInk = true;
        o.castShadow = false;
        o.receiveShadow = false;
      });
      root.scale.setScalar(opts.scale);
      root.rotation.y = opts.rotY;
      root.position.set(opts.x, opts.y, opts.z);
      opts.parent.add(root);
      return root;
    }
    Promise.all(wanted.map(function (name) {
      return MR.load(name).then(function (g) { return g; }, function () { return null; });
    })).then(function (list) {
      if (self._cycloramaTheme !== theme) return;
      var byName = {};
      wanted.forEach(function (name, i) { byName[name] = list[i]; });
      place(byName.bg_ridge, { tint: ridgeTint, scale: 1, rotY: 0, x: w.x, y: 0, z: ridgeZ, parent: self._ridge });
      sets.forEach(function (entry, ei) {
        for (var j = 0; j < entry.count; j++) {
          var seed = (ei + 1) * 101 + j * 17;
          // zmin = nearest bound, zmax = farthest bound (see THEME_PROPS)
          var zi = entry.zmin + (entry.zmax - entry.zmin) * cycHash(seed, 3);
          var fr = frameAtZ(cam, zi);
          var tx = (j + 0.5 + (cycHash(seed, 5) - 0.5) * 0.6) / entry.count;
          place(byName[entry.model], {
            tint: tint,
            scale: 0.75 + cycHash(seed, 7) * 0.60,          // 0.75 - 1.35
            rotY: (cycHash(seed, 11) - 0.5),                 // +/- 0.25 rad
            x: fr.x0 + (fr.x1 - fr.x0) * tx,
            y: -0.2,                                         // feet sunk ~0.2 u
            z: zi,
            parent: self._bgProps
          });
        }
      });
    }, function () { /* the cyclorama never throws */ });
  };

  // F0019 — scatter low-profile framing props (dead trees, conifers, boulders, pikes,
  // stalagmites…) around the arena slab's side/outer edges, reusing the shipped bg_* kits.
  // Deterministic scale + rotation per prop, feet sunk into the floor, placed behind the far
  // slab edge (z < -8) so central combat lanes (HERO_SLOTS/ENEMY_SLOTS) and the camera's
  // forward sightline stay completely clear. Fail-safe like the cyclorama: a missing mesh
  // never blanks the battle frame.
  Battle3DRenderer.prototype._frameArenaProps = function (engine) {
    var Pj = RPG.Render3D.Projection, cam = Pj.CAMERAS.battleDiorama;
    var MR = RPG.Render3D.ModelRegistry, Units = RPG.Render3D.Units;
    var Pal = RPG.Render3D.Palette;
    var theme = (engine && engine.encounter && engine.encounter.theme)
      || this._theme || "meadow";
    if (this._framingTheme === theme) return;   // once per theme (the _ridge group clears on theme change)
    this._framingTheme = theme;
    var framingSet = THEME_PROPS.framing || [];
    if (!MR || typeof MR.load !== "function" || !Units || typeof Units.applyTint !== "function") return;
    var self = this;
    var tint = {};
    for (var slot in BG_TINT_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(BG_TINT_KEYS, slot)) continue;
      tint[slot] = Pal.mix(Pal.COLORS[BG_TINT_KEYS[slot]] || Pal.COLORS.clay, Pal.COLORS.haze, 0.30);
    }
    function place(gltf, opts) {
      if (!gltf || !gltf.root) return null;
      var root = gltf.root.clone(true);
      root.traverse(function (o) {
        if (o.isMesh) o.userData.registry = true;
      });
      Units.applyTint(root, opts.tint, { castShadow: false, receiveShadow: false });
      root.traverse(function (o) {
        if (!o.isMesh) return;
        o.userData.noInk = true;
        o.castShadow = false;
        o.receiveShadow = false;
      });
      root.scale.setScalar(opts.scale);
      root.rotation.y = opts.rotY;
      root.position.set(opts.x, opts.y, opts.z);
      opts.parent.add(root);
      return root;
    }
    Promise.all(framingSet.map(function (entry) {
      return MR.load(entry.model).then(function (g) { return g; }, function () { return null; });
    })).then(function (list) {
      framingSet.forEach(function (entry, ei) {
        var gltf = list[ei];
        if (!gltf) return;
        for (var j = 0; j < entry.count; j++) {
          var seed = (ei + 1) * 101 + j * 17;
          var zi = entry.zmin + (entry.zmax - entry.zmin) * cycHash(seed, 3);
          var frz = frameAtZ(cam, zi);
          // even props line the left edge, odd props line the right edge (framing, never centre)
          var side = (j % 2 === 0);
          var x = frz.x0 + (frz.x1 - frz.x0)
            * (side ? 0.05 + cycHash(seed, 1) * 0.10 : 0.90 - cycHash(seed, 1) * 0.10);
          place(gltf, {
            tint: tint,
            scale: 0.75 + cycHash(seed, 7) * 0.60,      // 0.75 - 1.35
            rotY: (cycHash(seed, 11) - 0.5) * 0.8,       // +/- 0.4 rad
            x: x,
            y: -0.2,                                     // feet sunk ~0.2 u
            z: zi,
            parent: self._ridge
          });
        }
      });
    }, function () { /* framing never throws */ });
  };
  // ---- the blit + the 2D layers the 3D frame replaces ----------------------
  // D145: the GL canvas is GL_SCALE x the logical stage (1920 x 920). The 2D
  // context is pre-scaled by CanvasScale's stage scale s, so the destination
  // rect w x h lands on 960s x 460s device px: 1 : 1 at s = 2, a clean half-size
  // filter at s = 1 (smoothing stays on — nearest only matters for the 2D art).
  Battle3DRenderer.prototype._blit3D = function (ctx) {
    var w = this.width || 960, h = this.height || 460;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.glCanvas, 0, 0, w, h);
    ctx.restore();
  };

  Battle3DRenderer.prototype._drawDioramaBackdrop = function (ctx, theme) {
    if (!this.ready) return Base.prototype._drawDioramaBackdrop.call(this, ctx, theme);
    this._blit3D(ctx);
  };

  Battle3DRenderer.prototype._drawFlatDebugBackdrop = function (ctx, theme) {
    if (!this.ready) return Base.prototype._drawFlatDebugBackdrop.call(this, ctx, theme);
    this._blit3D(ctx);
  };

  // the 3D rig has its own key / rim light — no 2D light shafts or foreground
  // leaves over the rendered diorama (the vignette + motes stay: they are 2D)
  Battle3DRenderer.prototype._drawLightRays = function (ctx, theme, mult) {
    if (!this.ready) return Base.prototype._drawLightRays.call(this, ctx, theme, mult);
  };

  Battle3DRenderer.prototype._drawDioramaForeground = function (ctx, theme) {
    if (!this.ready) return Base.prototype._drawDioramaForeground.call(this, ctx, theme);
  };

  // ---- the units -----------------------------------------------------------
  Battle3DRenderer.prototype._syncUnits = function (engine) {
    var list = engine.getHeroes().concat(engine.getEnemies());
    var seen = {};
    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      seen[u.id] = true;
      var rec = this._units[u.id] || this._spawnUnit(u, engine);
      rec.unit = u;   // F0031: the live engine unit (hp / maxHp) rides the record
      this._syncUnit(rec, u, engine);
    }
    var ids = Object.keys(this._units);
    for (var j = 0; j < ids.length; j++) {
      if (!seen[ids[j]]) this._dropRec(ids[j]);   // a new encounter: sweep the old cast
    }
  };

  Battle3DRenderer.prototype._dropRec = function (id) {
    var rec = this._units[id];
    if (!rec) return;
    this.scene.remove(rec.anchor);
    rec.anchor.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    delete this._units[id];
  };

  Battle3DRenderer.prototype._spawnUnit = function (unit, engine) {
    var T = three(), Mat = RPG.Render3D.Materials;
    var slot = slotFor(unit);
    var anchor = new T.Group();
    anchor.name = "unit_" + unit.id;
    anchor.position.set(slot[0], 0, slot[1]);
    var rec = {
      id: unit.id, anchor: anchor, body: null, hero: null, cutoutMat: null,
      kind: "none", clip: "", down: false, h: bodyHeight(unit), w: 0,
      baseX: slot[0], baseZ: slot[1], ring: null, blob: null
    };
    this.scene.add(anchor);
    // the ground ring replaces the 2D ellipses: one flat annulus just above
    // the slab, recoloured per state (selected / active / candidate / aura)
    var ring = new T.Mesh(
      new T.RingGeometry(0.40, 0.50, 28),
      new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, side: T.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = SLAB.top + 0.012;
    ring.userData.noInk = true;
    ring.renderOrder = 2;
    ring.visible = false;
    anchor.add(ring);
    rec.ring = ring;
    this._units[unit.id] = rec;

    var heroId = unit.heroId || null;
    if (!heroId && unit.side === "hero" && !unit.isMonster && unit.spriteKey && unit.spriteKey.indexOf("hero_") === 0) {
      heroId = unit.spriteKey.slice(5);
    }
    var def = heroId ? heroDefOf(heroId) : null;
    if (def) {
      // a real hero → the scripted Blender rig (D126–D140)
      rec.kind = "mesh";
      var heroBlobOff = blobOffsetFor();
      rec.blob = Mat.makeBlobShadow({
        radius: 0.46, y: SLAB.top + 0.006,
        offsetX: heroBlobOff.offsetX, offsetZ: heroBlobOff.offsetZ
      });
      anchor.add(rec.blob);
      var self = this;
      // T0077 — the char_male/char_female pair + the equipped-armor eq_* toggles,
      // resolved through the battle engine's party reference.
      var ps = (engine && engine.partyState) || null;
      var heroInst = (ps && ps.roster && ps.roster[heroId]) || null;
      RPG.Render3D.Units.makeHero(def, {
        model: heroModel(heroId),
        identity: heroIdentity(heroId),
        gear: heroGear(heroId),
        outfit: heroOutfit(heroId),
        equipment: heroEquipment(heroInst, ps),
        castShadow: true
      }).then(function (hero) {
        if (self._units[unit.id] !== rec) return;   // the encounter changed while it loaded
        rec.hero = hero;
        rec.body = hero.root;
        rec.body.rotation.order = "YXZ";
        rec.body.rotation.y = facingFor(unit);
        anchor.add(rec.body);
        hero.play("idle");
        rec.clip = "idle";
      }, function () {
        // D129: a missing mesh falls back to the shipped PNG cutout
        if (self._units[unit.id] !== rec) return;
        rec.kind = "none";
        self._spawnCutout(rec, unit);
      });
    } else {
      this._spawnMonster(rec, unit);
    }
    return rec;
  };

  // D215 (2026-12-18): a monster's spawn order — the real `mon_*` mesh when
  // ModelRegistry has it (D216), else the code-built placeholder
  // (MonsterPlaceholders), else the shipped PNG cutout (D129). The placeholder
  // stands in at once so a unit is never missing; a mesh that resolves later
  // upgrades it (and drives the clips through rec.hero, like a hero rig).
  Battle3DRenderer.prototype._spawnMonster = function (rec, unit) {
    var MP = RPG.Render3D.MonsterPlaceholders, Mat = RPG.Render3D.Materials;
    var key = MP && typeof MP.speciesOf === "function" ? MP.speciesOf(unit) : "";
    var info = (MP && key) ? MP.forSpecies(key) : null;
    if (!info) { this._spawnCutout(rec, unit); return; }
    var self = this;
    var ph = MP.make(key, { castShadow: true });
    if (ph) {
      rec.kind = "mesh";
      rec.placeholder = true;          // a code-built stand-in until a mon_* mesh lands
      rec.body = ph;
      rec.body.rotation.order = "YXZ";
      rec.body.rotation.y = facingFor(unit);
      rec.anchor.add(ph);
      if (!rec.blob) {
        var bo = blobOffsetFor();
        rec.blob = Mat.makeBlobShadow({
          radius: 0.46, y: SLAB.top + 0.006,
          offsetX: bo.offsetX, offsetZ: bo.offsetZ
        });
        rec.anchor.add(rec.blob);
      }
    }
    if (typeof MP.makeMesh !== "function") return;
    MP.makeMesh(key, { castShadow: true }).then(function (mon) {
      if (self._units[unit.id] !== rec) return;      // the encounter changed while it loaded
      if (rec.body && rec.body !== ph) return;       // already upgraded
      if (rec.body) rec.anchor.remove(rec.body);     // drop the placeholder
      rec.body = mon.root;
      rec.body.rotation.order = "YXZ";
      rec.body.rotation.y = facingFor(unit);
      rec.anchor.add(rec.body);
      rec.hero = mon;                                // update() drives its clips
      rec.clip = "";
      mon.play("idle");
      rec.clip = "idle";
      rec.placeholder = false;
    }, function () { /* no mon_* mesh yet (D216): the placeholder stays (D129 spirit) */ });
  };

  // monsters (and any hero without a mesh) draw their shipped PNG as a
  // camera-facing quad (D129 / D139) with a blob shadow (D138)
  Battle3DRenderer.prototype._spawnCutout = function (rec, unit) {
    var BB = RPG.Render3D.Billboards, Mat = RPG.Render3D.Materials;
    var O = RPG.Render.SPRITE_OVERRIDES || {};
    var keys = cutoutKeys(unit), url = null;
    for (var i = 0; i < keys.length && !url; i++) url = O[keys[i]] || null;
    if (!url) return;   // no PNG for this key: nothing to draw (the 2D HUD stays)
    rec.kind = "cutout";
    var self = this;
    BB.loadTexture(url).then(function (tex) {
      if (self._units[unit.id] !== rec) return;
      var img = tex.image || {};
      var aspect = (img.width && img.height) ? img.width / img.height : 0.8;
      var h = rec.h, w = h * aspect;
      var mesh = BB.makeCutout(tex, { width: w, height: h });
      mesh.position.set(0, h * 0.5, 0);
      rec.body = mesh;
      rec.cutoutMat = mesh.material;
      rec.w = w;
      rec.anchor.add(mesh);
      if (!rec.blob) {
        var bo = blobOffsetFor();
        rec.blob = Mat.makeBlobShadow({
          radius: w * 0.34, y: SLAB.top + 0.006,
          offsetX: bo.offsetX, offsetZ: bo.offsetZ
        });
        rec.anchor.add(rec.blob);
      }
    }, function () { /* PNG missing: the unit is simply not drawn in 3D */ });
  };

  // the 2D choreography in logical px — the SAME numbers the base _drawEnemy /
  // _drawHero use, so the mesh and its 2D nameplate can never drift apart
  Battle3DRenderer.prototype._animDelta = function (unit, engine, isDebug) {
    var anim = this.unitAnims[unit.id] || ZERO_ANIM;
    var dx, dy;
    if (unit.side === "enemy") {
      var bob = isDebug ? 0 : Math.sin(this.time * 2.8 + unit.slotIndex) * 2.4;
      dx = anim.offsetX + (anim.shake > 0 ? Math.sin(this.time * 85) * 9 : 0);
      dy = anim.offsetY + bob;
    } else {
      var isActive = engine.activeUnitId === unit.id && engine.phase === "player_input";
      dx = anim.offsetX + (anim.shake > 0 ? Math.sin(this.time * 82) * 8 : 0);
      dy = anim.offsetY + (isActive ? -14 : 0);
      if (unit.isMonster && unit.alive) dy += Math.sin(this.time * 3.2 + 1.4) * 2.8;   // hover bob
    }
    return { dx: dx, dy: dy, anim: anim };
  };

  // D143 spotlight: the 2D pass lays a 46 % veil over the whole frame, so the
  // 3D side compensates — the acting pair is tinted up, the rest down, and
  // after the veil the actors stay bright while the table dims
  Battle3DRenderer.prototype._spotTint = function (unit, isDebug) {
    var sp = isDebug ? 0 : (this.actionSpotlight || 0);
    if (sp <= 0.15) return 1;
    var p = this.actionParticipants && this.actionParticipants[unit.id];
    return p ? 1 + sp * 0.75 : 1 - sp * 0.22;
  };

  function tintMaterial(m, k) {
    if (!m || !m.color) return;
    if (!m.userData._rgb) m.userData._rgb = [m.color.r, m.color.g, m.color.b];
    var c = m.userData._rgb;
    m.color.setRGB(c[0] * k, c[1] * k, c[2] * k);
  }

  function tintRoot(root, k) {
    root.traverse(function (o) {
      if (!o.material) return;
      if (Object.prototype.toString.call(o.material) === "[object Array]") {
        for (var i = 0; i < o.material.length; i++) tintMaterial(o.material[i], k);
      } else {
        tintMaterial(o.material, k);
      }
    });
  }

  Battle3DRenderer.prototype._syncUnit = function (rec, unit, engine) {
    var Pj = RPG.Render3D.Projection, bs = Pj.basis(this._cam());
    var isDebug = this.renderMode === "debug";
    var geo = this._unitGeo(unit);
    var delta = this._animDelta(unit, engine, isDebug);
    var perPx = rec.h / Math.max(16, geo.h);          // world units per logical px at this slot
    var gu = groundUp(bs);
    var ox = delta.dx * perPx, oy = delta.dy * perPx; // screen-right / screen-down in world space
    rec.anchor.position.set(
      rec.baseX + bs.right[0] * ox - gu[0] * oy,
      0,
      rec.baseZ + bs.right[2] * ox - gu[2] * oy
    );
    rec.anchor.scale.setScalar(delta.anim.scalePop || 1);

    var dead = !unit.alive;
    var isEnemy = unit.side === "enemy";
    if (rec.body) {
      if (rec.kind === "mesh") {
        rec.body.rotation.y = facingFor(unit);
        var tilt = dead ? -1.32 : 0;                   // a fallen hero lies back on the slab
        if (rec.body.rotation.x !== tilt) rec.body.rotation.x += (tilt - rec.body.rotation.x) * 0.22;
        rec.down = dead;
        if (dead) { rec.ring.visible = false; }        // T074 KO: the selection ring fades with the hero
        if (dead && rec.blob) { rec.blob.scale.set(1.5, 1.5, 1); rec.blob.position.z -= 0.16; } // wider, shifted blob under the crumpled pose
      } else {
        RPG.Render3D.Billboards.faceCamera(rec.body, this._activeCamera());
      }
    }

    // a dead foe simply vanishes, as in 2D; a dead companion cutout dims
    rec.anchor.visible = !(isEnemy && dead);
    var tint = this._spotTint(unit, isDebug);
    if (rec.kind === "cutout" && rec.cutoutMat) {
      var bright = delta.anim.flash > 0 ? 2.6 : 1;     // the 2D sprite flash, as a colour boost
      rec.cutoutMat.color.setScalar(tint * bright * (dead ? 0.45 : 1));
      rec.cutoutMat.opacity = dead ? 0.4 : 1;
    } else if (rec.kind === "mesh" && rec.body) {
      tintRoot(rec.body, dead ? 0.58 * (delta.anim.flash > 0 ? 2.2 : 1) : tint * (delta.anim.flash > 0 ? 2.2 : 1));
    }

    // the ground ring: selected / active / candidate / aura, 2D priority order
    var ring = rec.ring;
    if (ring) {
      var col = null, alpha = 0.9, radius = 1;
      var selected = this.selectedTargetIds.indexOf(unit.id) !== -1;
      var candidate = this.targetCandidateIds.indexOf(unit.id) !== -1;
      var active = engine.activeUnitId === unit.id;
      if (isEnemy && unit.alive) {
        if (selected) col = 0xd4af63;
        else if (active) col = 0xdc2626;
        else if (candidate) { col = 0xd4af63; alpha = 0.35; radius = 0.96; }
        else if (unit.isRecruitable) { col = 0xd4af63; alpha = 0.45 + Math.sin(this.time * 4.2) * 0.2; radius = 1.1; }
      } else if (!isEnemy && unit.alive) {
        if (selected) col = 0x4ade80;
        else if (active && engine.phase === "player_input") col = 0xd4af63;
        else if (unit.ip >= 50 && !unit.isMonster) {
          col = 0xd4af63;
          alpha = 0.28 + Math.sin(this.time * 5) * 0.14;
          radius = 1.12;
        }
      }
      ring.visible = !!col && rec.anchor.visible;
      if (col) {
        ring.material.color.setHex(col);
        ring.material.opacity = Math.max(0.06, Math.min(1, alpha));
        ring.scale.setScalar(radius);
      }
    }
  };

  // ---- anchors: every 2D overlay is drawn from the 3D projection ------------
  Battle3DRenderer.prototype._unitGeo = function (unit) {
    var g = stageGeo(unit, this._cam(), RPG.Render3D.Projection.STAGE);
    var rec = this._units[unit.id];
    if (rec && rec.w > 0) g.w = rec.w * (g.h / rec.h);   // the measured cutout aspect
    return g;
  };

  Battle3DRenderer.prototype.getUnitPosition = function (engine, unitId) {
    if (!this.ready) return Base.prototype.getUnitPosition.call(this, engine, unitId);
    var unit = engine.getUnit(unitId);
    if (!unit) return null;
    var g = this._unitGeo(unit);
    return { x: g.x, y: g.y - g.h * 0.5 };   // the body centre, as the 2D renderer returned
  };

  // ---- the 2D HUD that stays (D132 / D133) ---------------------------------
  // The frame and the cast are 3D now, so the enemy pass keeps everything the
  // 2D one drew EXCEPT the sprite, its ground shadow and its ground rings:
  // the hitbox rect, the debug box, the recruit / catch badges, the target
  // arrow, the nameplate + blood HP bar, the weakness line and the status pills.
  Battle3DRenderer.prototype._drawEnemy = function (ctx, engine, unit, isDebug) {
    if (!this.ready) return Base.prototype._drawEnemy.call(this, ctx, engine, unit, isDebug);
    if (!unit.alive) return;
    var geo = this._unitGeo(unit);
    var basePos = { x: geo.x, y: geo.y - geo.h * 0.5 };
    var delta = this._animDelta(unit, engine, isDebug);
    var anim = delta.anim;
    var pop = anim.scalePop || 1;
    var drawW = geo.w * pop, drawH = geo.h * pop;
    var x = basePos.x + delta.dx;
    var y = basePos.y + delta.dy;

    var isSelected = this.selectedTargetIds.indexOf(unit.id) !== -1;

    // clickable hitbox, following the animated x / y (lunge, knockback, shake, bob)
    var rect = {
      x: x - drawW / 2 - 12,
      y: y - drawH / 2 - 18,
      w: drawW + 24,
      h: drawH + 48
    };
    this._lastUnitRects[unit.id] = rect;

    if (isDebug) {
      ctx.save();
      ctx.strokeStyle = "rgba(248, 113, 113, 0.7)";
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.setLineDash([]);
      ctx.fillStyle = "#fca5a5";
      ctx.font = "600 10px monospace";
      ctx.textAlign = "left";
      ctx.fillText("E" + unit.slotIndex + " (" + Math.round(basePos.x) + "," + Math.round(basePos.y) + ")", rect.x, rect.y + rect.h + 11);
      ctx.restore();
    }

    // HUD pass (v0.7.15-alpha.005): no catch / recruit odds badges on the field
    // (the odds stay in the CATCH command button) — item 5.

    if (isSelected) {
      var arrowY = y - drawH / 2 - 20 + Math.sin(this.time * 8) * 4;
      ctx.fillStyle = "#d4af63";
      ctx.beginPath();
      ctx.moveTo(basePos.x, arrowY + 10);
      ctx.lineTo(basePos.x - 8, arrowY);
      ctx.lineTo(basePos.x + 8, arrowY);
      ctx.closePath();
      ctx.fill();
    }

    // HUD pass (v0.7.15-alpha.005) — same compact enemy nameplate as the 2D Base
    // (item 7: 11 px bold sans name + narrower HP bar; item 6: non-overlapping plates
    // from the shared enemyPlateLayout(); item 10: no "WK: …" line — weaknesses live
    // in the monster info window now).
    var Base3 = RPG.Render.BattleBaseRenderer;
    var plate = (this._enemyPlateMap(ctx, engine) || {})[unit.id] || null;
    var barW = plate ? plate.barW : (Base3 && Base3.enemyPlateWidth ? Base3.enemyPlateWidth(unit) : (unit.isBoss ? 112 : 96));
    var barY = basePos.y - drawH * 0.5 - 12;
    var nameFont = (Base3 && Base3.ENEMY_NAME_FONT) || "700 11px 'Segoe UI', system-ui, sans-serif";
    var nameX = plate ? plate.nameX : basePos.x;
    var barX;
    if (typeof this._drawEnemyNameRow === "function" && typeof this._enemyNameRowWidth === "function") {
      // Bug #3 (v0.8.14-alpha.005): the level chip rides the name row, mirrored from the 2D Base.
      if (!plate) {
        var nameRowW = this._enemyNameRowWidth(ctx, unit);
        nameX = Math.max(nameRowW / 2 + 8, Math.min(this.width - nameRowW / 2 - 8, basePos.x));
      }
      barX = plate ? plate.barX : Math.round(nameX - barW / 2);
      this._drawEnemyNameRow(ctx, unit, nameX, barY,
        (Base3 && Base3.enemyPartyLevel) ? Base3.enemyPartyLevel(engine) : 0);
    } else {
      // no Base loaded: keep the old centred name
      ctx.font = nameFont;
      ctx.textAlign = "center";
      if (!plate) {
        var nameW = ctx.measureText(unit.name).width;
        nameX = Math.max(nameW / 2 + 8, Math.min(this.width - nameW / 2 - 8, basePos.x));
      }
      barX = plate ? plate.barX : Math.round(nameX - barW / 2);
      ctx.strokeStyle = "rgba(6, 8, 12, 0.9)";
      ctx.lineWidth = 3;
      ctx.strokeText(unit.name, nameX, barY);
      ctx.fillStyle = unit.isRecruitable ? "#fef08a" : "#e8dfd0";
      ctx.fillText(unit.name, nameX, barY);
    }

    ctx.fillStyle = "rgba(10, 12, 18, 0.9)";
    ctx.fillRect(barX, barY + 5, barW, 8);
    var hpRatio = Math.max(0, unit.hp / unit.maxHp);
    var t = this._hpBarTween || (this._hpBarTween = {});
    var hpCur = t[unit.id] == null ? hpRatio : t[unit.id];
    hpCur += (hpRatio - hpCur) * 0.15;
    t[unit.id] = hpCur;
    ctx.fillStyle = hpRatio > 0.5 ? "#991b1b" : hpRatio > 0.25 ? "#b45309" : "#ef4444";
    ctx.fillRect(barX + 1, barY + 6, Math.round((barW - 2) * hpCur), 6);
    ctx.strokeStyle = "#6e5a39";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY + 5, barW, 8);

    // E56 (U-02): the earned-affinity micro-dots, mirrored from the 2D Base.
    this._drawAffinityMarks(ctx, engine, unit, nameX, barY + 22);
    this._drawStatusPills(ctx, unit, nameX, barY + 24);
    // E53 (M-02 · D189): the boss posture tell, mirrored from the 2D Base under the pills.
    this._drawEnemyIntentPill(ctx, engine, unit, nameX, barY + 45);
  };

  // the hero pass keeps ONLY what is not a sprite layer: the guard bubble,
  // the hitbox rect, the debug box, the selection arrow and the status pills
  // F0045 helper: project a unit's 3D foot position (y = 0) to stage screen coords.
Battle3DRenderer.prototype.footScreenFor = function (unit, cam, buffer) {
  var Pj = RPG.Render3D.Projection;
  var s = slotFor(unit);
  var feet = Pj.project([s[0], 0, s[1]], cam, buffer);
  return { x: feet.x, y: feet.y };
};

Battle3DRenderer.prototype._drawHero = function (ctx, engine, unit, isDebug) {
    if (!this.ready) return Base.prototype._drawHero.call(this, ctx, engine, unit, isDebug);
    var geo = this._unitGeo(unit);
    var basePos = { x: geo.x, y: geo.y - geo.h * 0.5 };
    var delta = this._animDelta(unit, engine, isDebug);
    var anim = delta.anim;
    var pop = anim.scalePop || 1;
    var drawW = geo.w * pop, drawH = geo.h * pop;
    var x = basePos.x + delta.dx;
    var y = basePos.y + delta.dy;
    var isSelected = this.selectedTargetIds.indexOf(unit.id) !== -1;

    if (unit.alive && unit.guarding) {
      ctx.strokeStyle = "rgba(125, 211, 252, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, Math.min(drawW, drawH) * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }

    var rect = {
      x: x - drawW / 2 - 12,
      y: y - drawH / 2 - 18,
      w: drawW + 24,
      h: drawH + 36
    };
    this._lastUnitRects[unit.id] = rect;

    if (isDebug) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.setLineDash([]);
      ctx.fillStyle = "#7dd3fc";
      ctx.font = "600 10px monospace";
      ctx.textAlign = "left";
      ctx.fillText("H" + unit.slotIndex + " (" + Math.round(basePos.x) + "," + Math.round(basePos.y) + ")", rect.x + 3, rect.y + rect.h - 4);
      ctx.restore();
    }

    if (isSelected) {
      var arrowY = y - drawH / 2 - 16 + Math.sin(this.time * 8) * 3;
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.moveTo(basePos.x, arrowY + 9);
      ctx.lineTo(basePos.x - 7, arrowY);
      ctx.lineTo(basePos.x + 7, arrowY);
      ctx.closePath();
      ctx.fill();
    }

    // E56 (U-05): the brass chevron floats over the acting hero while the command is chosen.
    if (engine && engine.activeUnitId === unit.id && engine.phase === "player_input") {
      this._drawActiveUnitChevron(ctx, basePos.x, y - drawH / 2 - 44);
    }

    this._drawStatusPills(ctx, unit, basePos.x, y - drawH / 2 - 10);

    // F0045: draw a compact floating unit card under each hero's feet.
    this._drawHeroCard(ctx, unit, basePos, basePos.y + geo.h * 0.5, delta, engine);
  };

  Battle3DRenderer.prototype._drawHeroCard = function (ctx, unit, basePos, feetY, delta, engine) {
    if (!unit) return;
    var dead = !unit.alive;
    var active = engine && engine.activeUnitId === unit.id && engine.phase === "player_input";
    ctx.save();
    ctx.globalAlpha = dead ? 0.45 : 1;
    var cardW = 104, cardH = 56;
    var cx = basePos.x + (delta && delta.dx ? delta.dx : 0);
    var topY = feetY + 6 + (delta && delta.dy ? delta.dy : 0);
    var x = cx - cardW / 2, y = topY;
    ctx.fillStyle = "rgba(8, 10, 14, 0.92)";
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeStyle = active ? "#d4af63" : (dead ? "#555" : "rgba(110, 90, 57, 0.55)");
    ctx.lineWidth = active ? 2 : 1;
    ctx.strokeRect(x + 0.5, y + 0.5, cardW - 1, cardH - 1);
    ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillStyle = dead ? "#666" : "#e8dfd0";
    ctx.fillText(unit.name, x + 8, y + 6);
    var barX = x + 8, barW = cardW - 16, barH = 6;
    // HP
    var barY = y + 19;
    ctx.fillStyle = "rgba(10, 12, 18, 0.9)";
    ctx.fillRect(barX, barY, barW, barH);
    var hpRatio = Math.max(0, (unit.hp || 0) / Math.max(1, (unit.maxHp || 1)));
    ctx.fillStyle = hpRatio > 0.5 ? "#67b34d" : hpRatio > 0.25 ? "#d9a441" : "#c4433d";
    ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * hpRatio), barH - 2);
    ctx.fillStyle = "#b9c6d0"; ctx.font = "800 9px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.fillText(Math.floor(unit.hp || 0) + " / " + Math.floor(unit.maxHp || 1), cx, barY + barH + 7);
    // MP
    barY = y + 31;
    ctx.fillStyle = "rgba(10, 12, 18, 0.9)";
    ctx.fillRect(barX, barY, barW, barH);
    var mpRatio = Math.max(0, (unit.mp || 0) / Math.max(1, (unit.maxMp || 1)));
    ctx.fillStyle = "#6cc2e3";
    ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * mpRatio), barH - 2);
    ctx.fillStyle = "#b9c6d0"; ctx.fillText(Math.floor(unit.mp || 0) + " / " + Math.floor(unit.maxMp || 1), cx, barY + barH + 7);
    // IP
    barY = y + 43;
    ctx.fillStyle = "rgba(10, 12, 18, 0.9)";
    ctx.fillRect(barX, barY, barW, barH);
    var ipPct = Math.round(unit.ip || 0);
    ctx.fillStyle = "#e5e5e3";
    ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * ipPct / 100), barH - 2);
    ctx.fillStyle = "#b9c6d0"; ctx.fillText(ipPct + "%", cx, barY + barH + 7);
    ctx.restore();
  };

  // ---- registration --------------------------------------------------------
  RPG.Render3D.Battle3D = {
    Renderer: Battle3DRenderer,
    create: function (canvas) { return new Battle3DRenderer(canvas); },
    // the pure layout, exposed for the smoke test (D88): no THREE, no DOM
    layout: {
      SLAB: SLAB, HERO_SLOTS: HERO_SLOTS, ENEMY_SLOTS: ENEMY_SLOTS, BOSS_SLOT: BOSS_SLOT,
      FOE_FOCUS: FOE_FOCUS, HERO_FOCUS: HERO_FOCUS, HERO_TURN_BIAS: HERO_TURN_BIAS, GL_SCALE: GL_SCALE, LIGHT_BASE_YAW: LIGHT_BASE_YAW,
      PLATE_BACK: PLATE_BACK,
      BODY: BODY, POSE_CLIP: POSE_CLIP, footScreenFor: footScreenFor,
      slotFor: slotFor, bodyHeight: bodyHeight, facingFor: facingFor,
      blobOffsetFor: blobOffsetFor,
      HORIZON: HORIZON, horizonSky: horizonSky, horizonBands: horizonBands,
      horizonWall: horizonWall, frameAtZ: frameAtZ,
      cutoutKeys: cutoutKeys, heroIdentity: heroIdentity, heroGear: heroGear,
  heroModel: heroModel, heroEquipment: heroEquipment, heroOutfit: heroOutfit,
      stageGeo: function (unit, cam) {
        return stageGeo(unit, cam || RPG.Render3D.Projection.CAMERAS.battleDiorama, RPG.Render3D.Projection.STAGE);
      }
    }
  };
})((window.RPG = window.RPG || {}));

