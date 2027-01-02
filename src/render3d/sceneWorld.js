(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D Â· SCENE WORLD (E35-L4, D121 Â· D158 Â· D161) â€” map data â†’ a scene
  // description. PURE: no THREE, no DOM, plain objects + numbers, so Node
  // (smoke-test Â· validate-art) runs the exact same build the renderer does.
  //
  // Input: a map object from src/data/worldMaps.js (OVERWORLD_MAP or one of
  // RPG.Data.INSTANCES) â€” `grid` glyphs, `portals[]`, `objects[]`, `buildings[]`
  // and `spawn`. Output:
  //
  //   {
  //     id, name, areaType ("overworld" | "instance"), theme,
  //     cols, rows, tile: 1, tilePx (the 2D px per tile â€” sizes the PNGs),
  //     baseY (the floor every terrain column starts from),
  //     bounds { minX, maxX, minZ, maxZ },
  //     tiles:  [{ tx, ty, x, z, glyph, kind, height, color }],
  //     props:  [{ kind, x, z, y, ... }]   gates Â· nodes Â· chests Â· rift Â·
  //             canopy (model tree_oak) Â· boulder (model rock_boulder) Â·
  //             pillar (model pillar_stone) Â· the placeholders that stay
  //             (tuft Â· building). Every model prop ALSO carries the
  //             placeholder `size` / `height` / `color` as the D129 fallback,
  //             plus a deterministic `meshScale` Â· `rotY`.
  //     lights: [{ x, z, y, radius, color: [r, g, b], intensity }],
  //     labels: [{ text, x, z, top, kind, glyph }],
  //     hero:   { tx, ty, x, y, z }
  //   }
  //
  // 1 tile = 1 unit, origin at the feet, +Y up (bible Â§14.1). Row 0 is the
  // BACK row (-Z), column 0 the LEFT one, and the grid is centred on the
  // origin â€” the same `tileCenter` maths as Projection.
  //
  // D161 height steps (world units, the plains top = 0):
  //   water `~`        -0.35  (recessed 0.3â€“0.4 u â€” cliff ledges + shore line)
  //   highland `s`     +0.30  (the first plateau)
  //   mountain `^`     +0.90  (the ridge; `T` dense canopy rides it too)
  //   instance `#`     +0.60  (wall / fence / hedge; the dungeon wall +0.90)
  // `build(map, { steps: false })` returns the FLAT map (every tile at 0) â€” the
  // A/B the style sheet shows beside the stepped terrain.
  //
  // The lights are the 2D pass's own pools (worldCanvas.js:849â€“855 the gates,
  // :887 the pillars, :901 the crystal veins, :956â€“957 the village doors), px â†’
  // units at the map's own `tileSize`; the rift gate's cold pool is the L4
  // proposal (it has no 2D art â€” its `kind: "rift"` portal draws nothing in 2D).
  // =========================================================================

  var SW = RPG.Render3D.SceneWorld = RPG.Render3D.SceneWorld || {};

  var BASE_Y = -1.2;   // every terrain column starts here, so cliffs have a face
  var TILE = 1;        // 1 tile = 1 unit (bible Â§14.1)

  var STEP = Object.freeze({
    WATER: -0.55,        // D161: recessed 0.3â€“0.4 u below the plains (F0044: lower Elcid canal water)
    PLAIN: 0,
    HIGHLAND: 0.30,
    RIDGE: 0.90,
    WALL: 0.60,
    DUNGEON_WALL: 0.90
  });

  // T0107 (Three Crowns): the hearts of the three overworld mountain clusters
  // (west band Â· north-east band Â· south strip) â€” the only snow-capped hero peaks.
  var HERO_PEAKS = Object.freeze([[4, 11], [50, 12], [41, 52]]);

  // D210 â€” the open sea (the "Open Sea" pass, 2026-12-18): the island floats in an
  // endless ocean and an instance sits in its own dark fog â€” never a slab on a void.
  // seaBands(desc) returns the concentric apron planes drawn under the grid: flat
  // squares centred on the map, each outer one a hair lower and one palette mix
  // closer to the horizon tone, so distance reads as BANDS (D122 â€” no smooth fog
  // gradient, no shader).
  var SEA = Object.freeze({
    MARGIN: 6,        // tiles of open water before the first haze step
    REACH: 1600,      // D161: extends the open-sea apron to cover the full sea mesh extent (~1527 tiles) so it blends seamlessly into fog (B0037)
    FAR_BAND: 26,     // multiplier for band-2 radius: half + m * FAR_BAND lands ~192 u out (B0029)
    DROP: 0.02,       // the apron sits this far UNDER the water tiles (STEP.WATER) â€” no z-fight
    STEP_DOWN: 0.01   // each outer band drops a hair so the inner band wins the depth test
  });
  var APRON = Object.freeze({
    overworld: Object.freeze({ base: "waterDeep", haze: "dim", steps: [0, 0.16, 0.34, 0.54], sky: 0.58 }),
    instance: Object.freeze({ base: "slate", haze: "night", steps: [0, 0.2, 0.44, 0.66], sky: 0.72 })
  });

  // gate art sizes (sprite px) â€” LandmarkSprites.SIZES is the source when it is
  // loaded; the literal table is the same numbers (landmarkSprites.js) so this
  // module also runs on its own (smoke-test sandbox).
  var GATE_FILES = { V: "gate_village", G: "gate_woods", D: "gate_peak" };
  // D217 (reworked 2026-12-18) â€” the landmark MESHES: the 2D PNGs above stay the
  // D129 cutout fallback, these are the Blender models the 3D pass mounts
  var GATE_MODELS = { V: "town_elcid", G: "grove_woods", D: "dungeon_peak" };
  var GATE_SIZES = {
    V: { w: 100, h: 96, ax: 50, ay: 68 },
    G: { w: 104, h: 88, ax: 52, ay: 62 },
    D: { w: 104, h: 80, ax: 52, ay: 56 }
  };
  var GATE_K = 1.5;   // sprite px per old sc unit (D90)
  // T0139 - Overworld POI integration: the real Blender mesh heights (u), the
  // name-plate clearance above them, the per-gate weather tint variant and the
  // terrain apron under each gate block (surface + colour keys; the tile KIND
  // is never touched, so walkability / heights / tile-count pins stay valid).
  var GATE_MESH_TOP = { V: 2.00, G: 1.84, D: 1.98 };
  var POI_LABEL_LIFT = 0.55;
  var GATE_TINT_VARIANT = { V: 'poiWeathered', G: 'grovePoi', D: 'poiWeathered' };
  var POI_APRON = Object.freeze({
    V: Object.freeze({ surface: 'tex_plaza_slab', color: 'road', ring: 1 }),
    G: Object.freeze({ surface: 'tex_forest_leaflet', color: 'woodsFloor', color2: 'woodsTurf', ring: 1 }),
    D: Object.freeze({ surface: 'tex_quay_wetstone', color: 'highland', ring: 1 })
  });
  // instance node + chest props (spriteAssets.js PROP_SIZE / PROP_K / NODE_PROPS)
  var NODE_FILES = { O: "node_oak", C: "node_copper", X: "node_crystal", F: "node_fishing" };
  var PROP_SIZE = { w: 64, h: 72 };
  var PROP_K = 1.5;
  // T0147 - big elder oaks: every INSTANCE oak (the woods gather-oaks + the
  // 24 Elcid village oaks) mounts tree_oak at 1.6 (~4 u tall, ~2.4x the hero)
  // with the choppable tint + notch kept. The overworld canopy band (T0121,
  // 0.75-1.30) is untouched.
  var INSTANCE_OAK_SCALE = 1.6;
  // T0201 â€” big elder oaks tower over hero_cc0 at ~1.8â€“2.4Ã—.
  // Floor 1.8 keeps canopies clear of doorways/bridges; high end 2.4 for open field.
  var INSTANCE_OAK_SCALE_MIN = 1.8;
  var INSTANCE_OAK_SCALE_MAX = 2.4;
  // F0037 - scale up instanced worlds & buildings: buildings, trees and props
  // across instanced maps mount at ~1.5-1.8x so characters stay human-sized
  // beside houses, doorways and bosses. The overworld is untouched.
  var INSTANCE_BUILDING_SCALE = 1.6;

  // F0016 - biome tree & plant pack: the Dev 2 meshes (9 models, all â‰¤300 tris)
  // mount into the existing prop lanes. Woodland canopies keep tree_oak
  // (validate-art pin) - the new tree meshes go into the edge-tree ring around
  // gates and the open-plain edge trees; plain-bush switches to the plant clumps
  // and tall-grass tiles carry plant_tall_grass / plant_reeds.
  var BIOME_TREES = Object.freeze(["tree_oak_tall", "tree_willow", "tree_birch", "tree_dead_twisted"]);
  var BIOME_BUSHES = Object.freeze(["plant_fern_cluster", "plant_bramble", "plant_wildflowers"]);
  var BIOME_GRASS = Object.freeze(["plant_tall_grass", "plant_reeds"]);
  function biomeTree(tx, ty) {
    return BIOME_TREES[(Math.floor(hash(tx, ty, 151) * BIOME_TREES.length)) % BIOME_TREES.length];
  }
  function biomeBush(tx, ty) {
    return BIOME_BUSHES[(Math.floor(hash(tx, ty, 161) * BIOME_BUSHES.length)) % BIOME_BUSHES.length];
  }
  function biomeGrass(tx, ty) {
    return BIOME_GRASS[(Math.floor(hash(tx, ty, 171) * BIOME_GRASS.length)) % BIOME_GRASS.length];
  }

  // kind â†’ Palette.COLORS key (the world ramp added for E35-L4)
  var COLOR_KEY = {
    water: "water", meadow: "meadow", turf: "woodsTurf", road: "road",
    tallgrass: "tallGrass", woods: "woodsFloor", highland: "highland",
    mountain: "meadow", bridge: "bridge", canopy: "woodsFloor",
    lane: "lane", timberBridge: "timberBridge", dungeonFloor: "dungeonFloor",
    dungeonWall: "dungeonWall", wall: "stoneDark"
  };

  // Ticket 55-A â€” surface texture per tile kind (D156 route: embedded base64 packs
  // in assets/textures/<name>.js, registered in SpriteAssets SURFACES). The ground
  // mesh samples these 512x512 tileable PNGs so every meadow reads grass/moss,
  // every road/plaza reads plaza slab, every woods reads forest leaf litter, and
  // the canal edge reads wet quay stone. A missing pack simply keeps the flat
  // toon colour, so this is a pure visual upgrade (never a hole).
  var SURFACE_MAP = {
    meadow: "tex_grass_moss",
    tallgrass: "tex_grass_moss",
    turf: "tex_grass_moss",
    woods: "tex_forest_leaflet",
    canopy: "tex_forest_leaflet",
    highland: "tex_quay_wetstone",
    mountain: "tex_grass_moss",
    road: "tex_plaza_slab",
    lane: "tex_plaza_slab",
    bridge: "tex_plaza_slab",
    timberBridge: "tex_plaza_slab",
    dungeonFloor: "tex_quay_wetstone",
    wall: "tex_quay_wetstone",
    dungeonWall: "tex_quay_wetstone"
  };
  // T0107 (Solid Ground, v0.8.78): every mountain tile is solid land now â€” the
  // ground mesh carries all of them at STEP.PLAIN (no offshore crag tips).
  // the shoreline / canal-edge bevel texture (T55-A) â€” a thin wet-stone ring on
  // the terrace that touches water, so land never cuts to water as a hard edge
  var SHORE_SURFACE = "tex_quay_wetstone";

  function surfaceOf(kind) { return SURFACE_MAP[kind] || null; }

  function pal() {
    var P = RPG.Render3D.Palette;
    if (!P || !P.COLORS) throw new Error("Render3D.SceneWorld needs Render3D.Palette (load palette.js first)");
    return P;
  }

  // deterministic 0..1 noise (no Math.random â€” the scene must be reproducible)
  function hash(tx, ty, seed) {
    var n = Math.sin(tx * 127.1 + ty * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }
  // T0122 â€” smooth world-space value noise + a ridged multifractal built on
  // it: one continuous heightfield over the whole overworld (fixed + random
  // worlds alike â€” block coords ARE world coords here), so adjacent
  // mountain blocks share ridge lines with zero seams. Pure + deterministic.
  function vn2(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, 121), b = hash(xi + 1, yi, 121);
    var c = hash(xi, yi + 1, 121), d = hash(xi + 1, yi + 1, 121);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  }
  function ridgeAt(bx, by) {
    var f = 1, amp = 1, sum = 0, norm = 0;
    for (var o = 0; o < 3; o++) {
      var n = vn2(bx * f * 0.9 + o * 13.7, by * f * 0.9 - o * 7.3);
      sum += (1 - Math.abs(2 * n - 1)) * amp;
      norm += amp;
      amp *= 0.55;
      f *= 2.1;
    }
    return sum / norm;   // 0..1, sharp creases along the ridge lines
  }
  // --- glyph â†’ kind / height / colour ---------------------------------------
  function kindOf(glyph, areaType, theme) {
    if (areaType === "overworld") {
      if (glyph === "~") return "water";
      if (glyph === "d") return "road";
      if (glyph === "g") return "tallgrass";
      if (glyph === "w") return "woods";
      if (glyph === "s") return "highland";
      if (glyph === "^") return "mountain";
      if (glyph === "=") return "bridge";
      if (glyph === "T") return "canopy";
      return "meadow";   // . and the V / G / D gate tiles (the gate art covers them)
    }
    if (glyph === "~") return "water";
    if (theme === "dungeon") return glyph === "#" ? "dungeonWall" : "dungeonFloor";
    // Bug #2 (v0.8.14-alpha.005): a fishing spot `F` sits IN the water â€” the tile
    // is water (water shader quad, shore field, STEP.WATER height) and the node
    // prop (ripple placeholder / PNG) rides on top of it.
    if (glyph === "F") return "water";
    if (glyph === "#") return "wall";
    if (glyph === "," || glyph === "E") return "lane";
    if (glyph === "=") return "timberBridge";
    return theme === "woods" ? "turf" : "meadow";   // . f H P O C X F + anything else
  }

  function heightOf(glyph, areaType, theme, tx, ty) {
    var k = kindOf(glyph, areaType, theme);
    if (k === "water") return STEP.WATER;
    if (k === "highland") return STEP.HIGHLAND;
    if (k === "canopy") return STEP.RIDGE;
    if (k === "mountain") return STEP.PLAIN;
    if (k === "wall") return STEP.WALL;
    if (k === "dungeonWall") return STEP.DUNGEON_WALL;
    return STEP.PLAIN;
  }

  // T0103 â€” how many land rings separate a tile from the sea: 1 = touches water,
  // 2 = one ring inland, 3 = deeper inland. Small bounded BFS, pure + deterministic.
  function seaStepOf(map, areaType, theme, tx, ty) {
    var g = gridAt(map, areaType);
    function wet(x, y) { return kindOf(g(x, y), areaType, theme) === "water"; }
    var frontier = [[tx, ty]];
    var seen = {};
    seen[tx + "," + ty] = true;
    // T0131/B0011 â€” include diagonal neighbours so a 2Ã—2 mountain block that
    // touches water diagonally is treated as shoreâ€‘blocked, eliminating the
    // overhang that used to let peaks dip into the corner gap.
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (var d = 1; d <= 2; d++) {
      var next = [];
      for (var i = 0; i < frontier.length; i++) {
        for (var k = 0; k < 8; k++) {
          var nx = frontier[i][0] + dirs[k][0], ny = frontier[i][1] + dirs[k][1];
          if (wet(nx, ny)) return d;
          var key = nx + "," + ny;
          if (!seen[key]) { seen[key] = true; next.push([nx, ny]); }
        }
      }
      frontier = next;
    }
    return 3;
  }

  // the colour key of one tile (water picks its depth by its neighbours, and
  // the plains get the 2D's 3-tone speckle: meadowLight / meadow / meadowDark)
  function colorKeyOf(tile, tileAt) {
    if (tile.kind === "water") {
      // Bug #2 (v0.8.14-alpha.005): a fishing spot `F` counts as water for depth.
      function wet(g) { return g === "~" || g === "F"; }
      var near4 = !wet(tileAt(tile.tx - 1, tile.ty)) || !wet(tileAt(tile.tx + 1, tile.ty)) ||
        !wet(tileAt(tile.tx, tile.ty - 1)) || !wet(tileAt(tile.tx, tile.ty + 1));
      if (near4) return "waterShallow";
      var nearDiag = !wet(tileAt(tile.tx - 1, tile.ty - 1)) || !wet(tileAt(tile.tx + 1, tile.ty - 1)) ||
        !wet(tileAt(tile.tx - 1, tile.ty + 1)) || !wet(tileAt(tile.tx + 1, tile.ty + 1));
      return nearDiag ? "water" : "waterDeep";
    }
    if (tile.kind === "meadow") {
      var v = hash(tile.tx, tile.ty, 1);
      return "meadow";
    }
    if (tile.kind === "wall") return tile.theme === "woods" ? "mossDark" : "stoneDark";
    return COLOR_KEY[tile.kind] || "meadow";
  }

  // --- grid helpers ---------------------------------------------------------
  function worldX(u, cols) { return u - (cols - 1) * 0.5; }   // u = a tile-centre coordinate
  function worldZ(v, rows) { return v - (rows - 1) * 0.5; }

  function gridAt(map, areaType) {
    var fallback = areaType === "overworld" ? "~" : "#";
    return function (tx, ty) {
      if (ty < 0 || ty >= map.rows || tx < 0 || tx >= map.cols) return fallback;
      var row = map.grid[ty];
      return row ? row.charAt(tx) : fallback;
    };
  }

  function areaOf(map, opts) {
    return (opts && opts.areaType) || (map.kind === "overworld" ? "overworld" : "instance");
  }
  function themeOf(map, areaType) {
    return map.theme || (areaType === "overworld" ? "overworld" : "village");
  }

  // the ground height a unit stands on (layer B: the hero follows this)
  function heightAt(map, tx, ty, opts) {
    var o = opts || {};
    var areaType = areaOf(map, o), theme = themeOf(map, areaType);
    if (o.steps === false) return STEP.PLAIN;
    return heightOf(gridAt(map, areaType)(tx, ty), areaType, theme, tx, ty);
  }

  // --- the PNG helpers (SpriteAssets when loaded, the same literals otherwise)
  function spriteAssets() { return RPG.Render && RPG.Render.SpriteAssets ? RPG.Render.SpriteAssets : null; }

  function gateName(glyph) {
    var SA = spriteAssets();
    return SA && SA.GATES && SA.GATES[glyph] ? SA.GATES[glyph] : GATE_FILES[glyph];
  }
  function gateUrl(glyph, frame) {
    var SA = spriteAssets();
    if (SA && SA.gateUrl) return SA.gateUrl(glyph, frame);
    var f = gateName(glyph);
    return f ? "assets/sprites/entrances/" + f + "_" + (frame ? 1 : 0) + ".png" : null;
  }
  function gateSize(glyph) {
    var LS = RPG.Render && RPG.Render.LandmarkSprites;
    if (LS && LS.SIZES && LS.SIZES[glyph] && LS.K) return { s: LS.SIZES[glyph], k: LS.K };
    return { s: GATE_SIZES[glyph], k: GATE_K };
  }
  function nodeName(glyph) {
    var SA = spriteAssets();
    return SA && SA.NODE_PROPS && SA.NODE_PROPS[glyph] ? SA.NODE_PROPS[glyph] : NODE_FILES[glyph];
  }
  function propUrl(name) {
    var SA = spriteAssets();
    if (SA && SA.propUrl) return SA.propUrl(name);
    return name ? "assets/sprites/props/" + name + ".png" : null;
  }
  function propK() {
    var SA = spriteAssets();
    return SA && SA.PROP_K ? SA.PROP_K : PROP_K;
  }
  function propSize() {
    var SA = spriteAssets();
    return SA && SA.PROP_SIZE ? SA.PROP_SIZE : PROP_SIZE;
  }
  // --- the scene ------------------------------------------------------------
  // --- the open sea apron (D210) ---------------------------------------------
  function apronOf(desc) {
    return (desc && desc.areaType === "overworld") ? APRON.overworld : APRON.instance;
  }
  // The concentric apron planes for a scene description: inner (darkest) -> outer
  // (haziest). Each entry: { band, size (square edge, world units), y, color }.
  function seaBands(desc) {
    var P = pal(), t = apronOf(desc);
    var d = desc || {};
    var half = Math.max(d.cols || 1, d.rows || 1) * 0.5;
    var m = SEA.MARGIN;
    var reach = [half + m, half + m * 3, half + m * SEA.FAR_BAND, SEA.REACH];
    var out = [];
    for (var i = 0; i < reach.length; i++) {
      var r = reach[i];
      if (i && r <= reach[i - 1] + 4) r = reach[i - 1] + 4;   // strictly nested
      reach[i] = r;
      out.push({
        band: i, size: r * 2,
        y: STEP.WATER - SEA.DROP - i * SEA.STEP_DOWN,
        color: P.mix(P.COLORS[t.base], P.COLORS[t.haze], t.steps[i])
      });
    }
    return out;
  }
  // the backdrop tone the outermost band melts into (never the void)
  function skyColor(desc) {
    var P = pal(), t = apronOf(desc);
    return P.mix(P.COLORS[t.base], P.COLORS[t.haze], t.sky);
  }

  function build(map, opts) {
    if (!map || !map.grid) throw new Error("Render3D.SceneWorld.build needs a map with a grid");
    var P = pal();
    var o = opts || {};
    var areaType = areaOf(map, o);
    var theme = themeOf(map, areaType);
    var cols = map.cols, rows = map.rows;
    var tilePx = map.tileSize || 32;          // 2D px per tile â€” only converts the PNG art sizes
    var steps = o.steps !== false;            // D161 on (false = the flat A/B)
    var tileAt = gridAt(map, areaType);
    var opened = o.openedChests || {};

    var tiles = [];
    var byCell = {};                          // "tx,ty" -> tile (props sit on it)
    var skirtTiles = [];
    for (var ty = 0; ty < rows; ty++) {
      for (var tx = 0; tx < cols; tx++) {
        var glyph = tileAt(tx, ty);
        var kind = kindOf(glyph, areaType, theme);
        var t = {
          tx: tx, ty: ty,
          x: worldX(tx, cols), z: worldZ(ty, rows),
          glyph: glyph, kind: kind, theme: theme,
          height: steps ? heightOf(glyph, areaType, theme, tx, ty) : STEP.PLAIN,
          surface: surfaceOf(kind)
        };
        var baseColor = P.COLORS[colorKeyOf(t, tileAt)] || P.COLORS.meadow;
        // T0214: nudge grass & cobble slightly darker + desaturated so the world
        // matches the muted dark-fantasy tone of new Blender houses & weapon icons.
        // T0232: also nudge north rim grass to match and remove visible seam
        if (t.kind === "meadow" || t.kind === "tallgrass" || t.kind === "turf"
            || t.kind === "road" || t.kind === "lane" || t.kind === "bridge"
            || (t.northRim && t.kind === "mountain")) {
          baseColor = P.shade(P.mix(baseColor, P.COLORS.stoneDark, 0.18), -0.10);
        }
        t.color = baseColor;
        delete t.theme;
        tiles.push(t);
        byCell[tx + "," + ty] = t;
      }
    }

    // Ticket 55-A â€” shoreline bevel: any land tile that touches water gets the
    // wet-stone quay surface, so the canal/river reads as a built edge with a
    // stone lip instead of land snapping to a hard water line. The bridge glyphs
    // keep their plaza/plank surface (a deck, not a bank). Runs after `byCell`
    // is fully populated so a 4-neighbour look-up is safe.
    for (var sy = 0; sy < rows; sy++) {
      for (var sx = 0; sx < cols; sx++) {
        var st = byCell[sx + "," + sy];
        if (!st || st.kind === "water" || st.kind === "bridge" || st.kind === "timberBridge" || st.kind === "road" || st.kind === "lane") continue;
        if (isWaterCell(sx - 1, sy) || isWaterCell(sx + 1, sy) ||
            isWaterCell(sx, sy - 1) || isWaterCell(sx, sy + 1)) {
          st.surface = SHORE_SURFACE;
          st.shore = true;
          // F0029 â€” deterministic shore bank variety: rocky / muddy / sandy edges
          var sbHash = hash(sx, sy, 99);
          var bankIdx = Math.floor(sbHash * 3); // 0=rocky, 1=muddy, 2=sandy
          st.shoreBankType = ["rocky", "muddy", "sandy"][bankIdx];
          // Per-tile tint variation stored on the tile to break up the rigid repeating block pattern
          st.shoreBankColor = bankIdx === 0 ? "stone" : bankIdx === 1 ? "mud" : "sand";
          // T0119 â€” the cardinal water mask of this shore tile (the ground
          // mesh's shore bank reads the same neighbours).
          st.shoreMask = {
            N: isWaterCell(sx, sy - 1), S: isWaterCell(sx, sy + 1),
            W: isWaterCell(sx - 1, sy), E: isWaterCell(sx + 1, sy)
          };
        }
      }
    }

    // T0139 - POI terrain aprons: the tiles under and around each overworld
    // gate pick up the apron surface + colour so the landmark model sits on
    // matching ground (Elcid cobbles, Peak wetstone, Woods leaf litter)
    // instead of raw meadow. Presentation only: tile KIND / height stay.
    if (areaType === 'overworld') {
      (map.portals || []).forEach(function (prt) {
        var apT39 = prt.tileChar && POI_APRON[prt.tileChar];
        if (!apT39) return;
        var ringT39 = apT39.ring || 0;
        var ax0 = (prt.tx | 0) - ringT39, ax1 = (prt.tx | 0) + (prt.w || 1) - 1 + ringT39;
        var ay0 = (prt.ty | 0) - ringT39, ay1 = (prt.ty | 0) + (prt.h || 1) - 1 + ringT39;
        for (var apy = ay0; apy <= ay1; apy++) {
          for (var apx = ax0; apx <= ax1; apx++) {
            var atT39 = byCell[apx + ',' + apy];
            if (!atT39) continue;
            if (atT39.kind === 'water' || atT39.kind === 'mountain' || atT39.kind === 'bridge' ||
                atT39.kind === 'timberBridge' || atT39.kind === 'canopy') continue;
            atT39.surface = apT39.surface;
            atT39.apron = prt.tileChar;
            var ckeyT39 = (apT39.color2 && hash(apx, apy, 31) > 0.5) ? apT39.color2 : apT39.color;
            atT39.color = P.COLORS[ckeyT39] || atT39.color;
          }
        }
      });
    }

    function heightAtTile(tx, ty) {
      var t = byCell[tx + "," + ty];
      return t ? t.height : STEP.PLAIN;
    }
    function isWaterCell(tx, ty) {
      var t = byCell[tx + "," + ty];
      return !!t && t.kind === "water";
    }
    // E69 Patch #2 (D237): a `=` tile â€” the bridge rail mask below looks across
    // each side to see whether a neighbouring span continues the crossing
    function isBridgeCell(tx, ty) {
      var t = byCell[tx + "," + ty];
      return !!t && t.kind === "bridge";
    }
    // T0201 â€” canopy clearance: true when a doorway / building footprint /
    // bridge / portal tile sits within Chebyshev distance 2 of (tx, ty), so an
    // oak there keeps the band floor and its canopy never overhangs an entrance.
    function oakOpeningNear(tx, ty) {
      var R = 2;
      for (var oy = -R; oy <= R; oy++) {
        for (var ox = -R; ox <= R; ox++) {
          var ct = byCell[(tx + ox) + "," + (ty + oy)];
          if (ct && (ct.glyph === "H" || ct.glyph === "=" || ct.glyph === "E")) return true;
        }
      }
      var blds = map.buildings || [];
      for (var i = 0; i < blds.length; i++) {
        var b = blds[i];
        var dtx = (b.doorTx === undefined) ? (b.tx | 0) + Math.floor((b.w || 1) * 0.5) : (b.doorTx | 0);
        var dty = (b.doorTy === undefined) ? ((b.ty | 0) + (b.h || 1)) : (b.doorTy | 0);
        if (Math.max(Math.abs(dtx - tx), Math.abs(dty - ty)) <= R) return true;
      }
      var prts = map.portals || [];
      for (var j = 0; j < prts.length; j++) {
        var p = prts[j];
        if (tx >= (p.tx | 0) - R && tx <= (p.tx | 0) + (p.w || 1) - 1 + R &&
            ty >= (p.ty | 0) - R && ty <= (p.ty | 0) + (p.h || 1) - 1 + R) return true;
      }
      return false;
    }
    function groundOf(portal) {
      var h = STEP.PLAIN;
      for (var dy = 0; dy < (portal.h || 1); dy++) {
        for (var dx = 0; dx < (portal.w || 1); dx++) {
          h = Math.max(h, heightAtTile((portal.tx | 0) + dx, (portal.ty | 0) + dy));
        }
      }
      return h;
    }

    var props = [], lights = [], labels = [];

    // --- the overworld portals: 3 gates (PNG cutouts) + the rift (light only)
    (map.portals || []).forEach(function (prt) {
      var gx = worldX((prt.tx | 0) + ((prt.w || 1) - 1) * 0.5, cols);
      var gz = worldZ((prt.ty | 0) + (prt.h || 1) * 0.65 - 0.5, rows);
      // T0109: an optional per-portal anchor override (tile-centre coordinates, the same
      // frame as worldX / worldZ) â€” the Elcid V block's 3 u x 2 u town_elcid mesh must sit
      // EXACTLY over its cols 26-28 x rows 18-19 footprint; the G / D gates carry no
      // `mount` and keep the 0.65-row cutout anchor above.
      if (prt.mount && typeof prt.mount.u === "number" && typeof prt.mount.v === "number") {
        gx = worldX(prt.mount.u, cols);
        gz = worldZ(prt.mount.v, rows);
      }
      var gy = groundOf(prt);
      function rel(dxPx, dyPx, radiusPx, color, intensity) {
        lights.push({ x: gx + dxPx / tilePx, z: gz + dyPx / tilePx, y: gy,
          radius: radiusPx / tilePx, color: color, intensity: intensity });
      }
      var pg = prt.tileChar;
      if (pg && GATE_SIZES[pg]) {
        var gs = gateSize(pg), s = gs.s, k = gs.k;
        var gw = s.w / k / tilePx, gh = s.h / k / tilePx;
        props.push({
          kind: "gate", glyph: pg, tx: prt.tx, ty: prt.ty,
          x: gx, y: gy, z: gz, width: gw, height: gh,
          texture: gateName(pg) + "_0", url: gateUrl(pg, 0),
          altTexture: gateName(pg) + "_1", altUrl: gateUrl(pg, 1),
          model: GATE_MODELS[pg], meshScale: 1, rotY: 0,
          tintVariant: GATE_TINT_VARIANT[pg] || null,
          foot: { w: prt.w || 1, d: prt.h || 1 },
          label: prt.label || null, portal: prt
        });
        // T0139 - the name plate clears the model roof / battlement top
        // (the Blender mesh height), not just the old 2D sprite height.
        var lTopT39 = Math.max(gh, GATE_MESH_TOP[pg] || gh) + POI_LABEL_LIFT;
        labels.push({ text: prt.label || "", x: gx, z: gz, top: gy + lTopT39, kind: "gate", glyph: pg });
        // the 2D pass's own lantern / brazier / wisp pools (worldCanvas.js:848â€“856)
        if (pg === "V") {
          rel(-10, -4, 74, [245, 172, 72], 0.36);
          rel(12, -2, 66, [245, 165, 65], 0.32);
        } else if (pg === "D") {
          // T0139 - the Peak orange brazier wash is softened (smaller + fainter)
          rel(-18, 0, 46, [249, 115, 22], 0.28);
          rel(18, 0, 46, [249, 115, 22], 0.28);
        } else if (pg === "G") {
          rel(0, -6, 72, [96, 185, 210], 0.28);
        }
        // T0139 - Whispering Woods transition props: a deterministic ring of
        // edge trees, low bushes and mossy stones around the grove gate so it
        // melts into the meadow + leaf-litter apron instead of ending on a hard
        // tile edge. Pure dressing (the T0097 model-prop kinds), never on the
        // gate block itself, water, mountains or roads.
        if (pg === "G") {
          var gtT39 = gridAt(map, areaType);
          var gwT39 = prt.w || 1, gdT39 = prt.h || 1;
          var gq0 = (prt.tx | 0) - 1, gq1 = (prt.tx | 0) + gwT39;
          var gr0 = (prt.ty | 0) - 1, gr1 = (prt.ty | 0) + gdT39;
          for (var gzy = gr0; gzy <= gr1; gzy++) {
            for (var gzx = gq0; gzx <= gq1; gzx++) {
              if (gzx >= (prt.tx | 0) && gzx < (prt.tx | 0) + gwT39 &&
                  gzy >= (prt.ty | 0) && gzy < (prt.ty | 0) + gdT39) continue;
              var qgT39 = gtT39(gzx, gzy);
              if (qgT39 === "~" || qgT39 === "^" || qgT39 === "G" || qgT39 === "d") continue;
              var qtT39 = byCell[gzx + ',' + gzy];
              if (!qtT39) continue;
              // skip tiles the T0097 meadow loop already dresses
              if (hash(gzx, gzy, 5) < 0.70 && (hash(gzx, gzy, 11) > 0.92 || hash(gzx, gzy, 16) > 0.93)) continue;
              var qhT39 = hash(gzx, gzy, 131);
              if (qhT39 < 0.34) {
                props.push({
                  kind: "edge_tree", tx: gzx, ty: gzy,
                  x: qtT39.x + (hash(gzx, gzy, 132) - 0.5) * 0.3, z: qtT39.z + (hash(gzx, gzy, 133) - 0.5) * 0.3,
                  y: qtT39.height - 0.05, model: biomeTree(gzx, gzy), meshScale: 0.58 + hash(gzx, gzy, 134) * 0.28,
                  rotY: hash(gzx, gzy, 135) * Math.PI * 2, tintVariant: "treeGrove", color: "mossDark"
                });
              } else if (qhT39 < 0.56) {
                props.push({
                  kind: "plain_bush", tx: gzx, ty: gzy,
                  x: qtT39.x + (hash(gzx, gzy, 136) - 0.5) * 0.2, z: qtT39.z + (hash(gzx, gzy, 137) - 0.5) * 0.2,
                  y: qtT39.height - 0.12, model: biomeBush(gzx, gzy), meshScale: 0.30 + hash(gzx, gzy, 138) * 0.12,
                  rotY: hash(gzx, gzy, 139) * Math.PI * 2, tintVariant: "treeGrove", color: "mossDark"
                });
              } else if (qhT39 < 0.72) {
                props.push({
                  kind: "plain_stone", tx: gzx, ty: gzy,
                  x: qtT39.x + (hash(gzx, gzy, 140) - 0.5) * 0.3, z: qtT39.z + (hash(gzx, gzy, 141) - 0.5) * 0.3,
                  y: qtT39.height - 0.10, model: "rock_boulder", meshScale: 0.30 + hash(gzx, gzy, 142) * 0.18,
                  rotY: hash(gzx, gzy, 143) * Math.PI * 2, color: "stoneDark"
                });
              }
            }
          }
        }
      } else if (prt.kind === "rift") {
        // E3 layer B's Phenomenon Gate â€” no 2D art: the D217 mesh (rift_gate â€”
        // the broken stone ring + cold glow plate) rides the portal on the same
        // cold pool light; a failed load leaves that pool as the marker (D129)
        props.push({ kind: "rift", x: gx, y: gy, z: gz, width: 1.86, height: 1.99,
          color: "stoneDark", model: "rift_gate", meshScale: 1, rotY: 0,
          label: prt.label || null, portal: prt });
        lights.push({ x: gx, z: gz, y: gy, radius: 2.4, color: [96, 185, 210], intensity: 0.34 });
        labels.push({ text: prt.label || "", x: gx, z: gz, top: gy + 1.99, kind: "rift", glyph: "" });
      }
    });
    // --- wall coping (Ticket 31b): every # wall / dungeonWall column gets a
    // chamfered stone cap (bld_coping model) so walls read as built masonry.
    // Overworld walls use stoneDark; woods/dungeon walls use mossDark.
    tiles.forEach(function (t) {
      if (t.kind === "wall" || t.kind === "dungeonWall") {
        var isWoods = (t.theme === "woods" || t.glyph === "w");
        var tintVar = isWoods ? "mossDark" : undefined;
        props.push({
          kind: "wallcap",
          tx: t.tx, ty: t.ty,
          x: t.x, z: t.z,
          y: t.height,                // sits atop the wall tile (STEP.WALL / STEP.DUNGEON_WALL)
          model: "bld_coping",
          meshScale: 1,
          rotY: 0,
          tintVariant: tintVar
        });
      }
    });
    // --- the overworld's props (E35-L4 layer B): the woodland canopy on `w`
    // and the highland boulders on `s` carry a Blender mesh (D140:
    // assets/models/<model>.js, loaded by world3d.js through ModelRegistry),
    // with the code-built placeholder box kept as the D129 fallback (size /
    // height / color); the tall-grass tufts on `g` are still placeholders only
    if (areaType === "overworld") {
      // T0107 (Colossal Crowns, pass 3): tracks which aligned 2x2 mountain blocks
      // have already emitted their merged peak prop (one massif per block).
      var peakEmitted = {};
      // B0029 â€” ONE merged 2x2 mountain block â†’ ONE `peak` prop. Shared by the
      // map's own `^` tiles and the north-rim land pad so the two read as the
      // same range: identical geometry, scale, colour tier and spacing.
      function pushPeakBlock(bx, by, sea, mask, dHeroB, isHero, peakTint) {
        var cKey = bx + "," + by;
        if (peakEmitted[cKey]) return;
        peakEmitted[cKey] = 1;
        var pCols;
        if (peakTint) {
          // Use the specified tint for varied peak clusters (T0232)
          pCols = [peakTint, "stoneDark", "highland"];
        } else {
          pCols = ["mountain", "stoneDark", "highland"];
        }
        var pCol = pCols[Math.floor(hash(bx, by, 86) * pCols.length) % pCols.length];
        var pH, flanksN, pSize;
        if (isHero) {
          pH = 6.6 + hash(bx, by, 84) * 1.2;
          flanksN = 2;
          pSize = 1.70 + hash(bx, by, 83) * 0.25;
        } else if (sea <= 1) {
          // T0132: no crag peaks on the shore â€” a 2x2 mountain block with
          // water within one tile emits NO peak prop at all (the old
          // 0.80-1.50 u low-crag branch stood cones on the shoreline).
          return;
        } else {
          // T0122 (Connected Ridges): heights come from the ridged
          // multifractal field in world block coords, tapered by a
          // neighbour-connectivity mask â€” a block fully surrounded by
          // mountain blocks keeps the full ridge height so ranges run
          // unbroken; blocks bordering non-mountain ground (grass, water,
          // road) taper toward the foothills so the massif sinks into the
          // meadow instead of ending in a wall. The lone block keeps a
          // modest crag (mask floor 0.35). Shore rule + HERO_PEAKS unchanged.
          var baseH = 1.25 + 3.55 * Math.pow(ridgeAt(bx, by), 1.25) * mask;
          pH = baseH + 0.65 * Math.exp(-(dHeroB * dHeroB) / 1.8);
          if (pH < 1.25) pH = 1.25;
          if (pH > 5.20) pH = 5.20;
          flanksN = (pH >= 3.60) ? 1 : 0;
          pSize = (sea === 2 ? 0.82 : 0.92) + hash(bx, by, 83) * 0.30;
        }
        props.push({
          kind: "peak", tx: bx * 2, ty: by * 2, span: 4,
          block: [
            worldX(bx * 2, cols) - 0.5,
            worldX(bx * 2 + 1, cols) + 0.5,
            worldZ(by * 2, rows) - 0.5,
            worldZ(by * 2 + 1, rows) + 0.5
          ],
          x: worldX(bx * 2 + 0.5, cols) + (hash(bx, by, 81) - 0.5) * 0.16,
          z: worldZ(by * 2 + 0.5, rows) + (hash(bx, by, 82) - 0.5) * 0.16,
          y: STEP.PLAIN,
          size: pSize,
          height: pH,
          flanks: flanksN,
          tip: false,
          color: pCol,
          variant: Math.floor(hash(bx, by, 89) * 4) % 4,
          rotY: hash(bx, by, 85) * Math.PI * 2
        });
      }
      tiles.forEach(function (t) {
        if (t.kind === "woods") {
          // T0121 â€” seeded per-tree variety + thinned outer forest edges:
          // edge tiles (any 4-neighbour not woods) drop ~40 % of their trees
          // and shrink the survivors so the woods taper into the meadow
          // instead of ending in a hard wall; interior trees get the full
          // 0.75-1.30 scale band + one of 3 deterministic shades (the default
          // moss tone, the grove greens, a darker pine read).
          var gAtw = gridAt(map, areaType);
          var edgeW = gAtw(t.tx - 1, t.ty) !== "w" || gAtw(t.tx + 1, t.ty) !== "w" ||
                      gAtw(t.tx, t.ty - 1) !== "w" || gAtw(t.tx, t.ty + 1) !== "w";
          if (edgeW && hash(t.tx, t.ty, 71) < 0.40) return;   // thinned edge tile
          var v121 = Math.floor(hash(t.tx, t.ty, 72) * 3) % 3;
          props.push({
            kind: "canopy", tx: t.tx, ty: t.ty,
            x: t.x + (hash(t.tx, t.ty, 5) - 0.5) * 0.3, z: t.z + (hash(t.tx, t.ty, 6) - 0.5) * 0.3,
            y: t.height, size: 0.58 + hash(t.tx, t.ty, 7) * 0.24,
            height: 0.55 + hash(t.tx, t.ty, 8) * 0.32, color: "mossDark",
            model: "tree_oak",
            meshScale: edgeW ? 0.62 + hash(t.tx, t.ty, 7) * 0.33
                             : 0.75 + hash(t.tx, t.ty, 7) * 0.55,
            rotY: hash(t.tx, t.ty, 9) * Math.PI * 2,
            tintVariant: v121 === 1 ? "treeGrove" : (v121 === 2 ? "treeDark" : null),
            forestEdge: edgeW ? 1 : 0
          });
        } else if (t.kind === "highland" && hash(t.tx, t.ty, 41) > 0.84) {
          // a sparse, deterministic scatter of boulders on the first plateau
          props.push({
            kind: "boulder", tx: t.tx, ty: t.ty,
            x: t.x + (hash(t.tx, t.ty, 42) - 0.5) * 0.5, z: t.z + (hash(t.tx, t.ty, 43) - 0.5) * 0.5,
            y: t.height, size: 0.42 + hash(t.tx, t.ty, 44) * 0.22,
            height: 0.30 + hash(t.tx, t.ty, 45) * 0.18, color: "stone",
            model: "rock_boulder",
            meshScale: 0.70 + hash(t.tx, t.ty, 46) * 0.35,
            rotY: hash(t.tx, t.ty, 47) * Math.PI * 2
          });

        } else if (t.kind === "mountain") {
          // T102b: every ridge tile gets a faceted peak massif â€” neighbour-aware:
          // tiles with 2+ mountain neighbours are interior (tall spire + 2 flanks),
          // shoulder tiles stay low. T0103 (Spires Return): the spires are built
          // from the game's own faceted cone geometry (no Peak Kit mesh / no cube),
          // and the tile sits at STEP.WATER so the water mesh wraps the shore.
          var gAt = gridAt(map, areaType);
          var bx = Math.floor(t.tx / 2), by = Math.floor(t.ty / 2);
          var cKey = bx + "," + by;
          if (!peakEmitted[cKey]) {
          var sea = Math.min(seaStepOf(map, areaType, theme, bx * 2, by * 2),
                             seaStepOf(map, areaType, theme, bx * 2 + 1, by * 2),
                             seaStepOf(map, areaType, theme, bx * 2, by * 2 + 1),
                             seaStepOf(map, areaType, theme, bx * 2 + 1, by * 2 + 1));
          // T0107 (Three Crowns, pass 2 â€” Jagged Crowns): one hero peak per mountain
          // cluster carries the only snow-capped summit; every other ridge tile is a
          // proper rocky mountain (median ~1.6 u, up to 2.95 u) lifted into a gaussian
          // shoulder ring around its nearest hero. Shore tiles stay small crags
          // (0.45-0.95 u); dense cores may carry one low spur flank.
          var dHeroB = 99, isHero = false;
          for (var hi = 0; hi < HERO_PEAKS.length; hi++) {
            var hbx = Math.floor(HERO_PEAKS[hi][0] / 2), hby = Math.floor(HERO_PEAKS[hi][1] / 2);
            var hdx = bx - hbx, hdy = by - hby;
            var hd = Math.sqrt(hdx * hdx + hdy * hdy);
            if (hd < dHeroB) dHeroB = hd;
            if (hdx === 0 && hdy === 0) isHero = true;
          }
          var nbs = 0;
          if (kindOf(gAt(t.tx + 2, t.ty), areaType, theme) === "mountain") nbs++;
          if (kindOf(gAt(t.tx - 1, t.ty), areaType, theme) === "mountain") nbs++;
          if (kindOf(gAt(t.tx, t.ty + 2), areaType, theme) === "mountain") nbs++;
          if (kindOf(gAt(t.tx, t.ty - 1), areaType, theme) === "mountain") nbs++;
          var mask = 0.35 + 0.65 * (nbs / 4);
          pushPeakBlock(bx, by, sea, mask, dHeroB, isHero);
          }
                } else if (t.kind === "bridge" && o.bridges) {
          // E69 (D226): the bridge span mesh â€” rails run along the walking axis:
          // water to the east / west means walking north / south (rotY 0), water
          // north / south means the east / west causeway (rotY Ï€/2)
          var wEW = isWaterCell(t.tx - 1, t.ty) || isWaterCell(t.tx + 1, t.ty);
          var wNS = isWaterCell(t.tx, t.ty - 1) || isWaterCell(t.tx, t.ty + 1);
          var rotY = (!wEW && wNS) ? Math.PI / 2 : 0;
          // E69 Patch #2 (D237): which trim pieces of the span stay. The mask is
          // in the MESH's own frame â€” w / e = the two rail sides (local -X / +X),
          // n / s = the walk ends (local -Z / +Z): false where the neighbour across
          // that side is a bridge tile too (a 2 x 2 crossing keeps its outer rails
          // + 4 corner posts, a 4-tile causeway 2 rails + 4 end posts). rotY 0 ->
          // local +X = +tx (east), local -Z = -ty (north); rotY pi/2 -> local +X =
          // -ty (north), local -Z = -tx (west).
          var ax = rotY ? [0, -1] : [1, 0];     // the world step to the local +X side
          var az = rotY ? [-1, 0] : [0, -1];    // the world step to the local -Z end
          props.push({
            kind: "bridge", tx: t.tx, ty: t.ty, x: t.x, y: t.height, z: t.z,
            size: 1, height: 0.40, color: "bridge",
            model: "bridge_span", meshScale: 1, rotY: rotY,
            rails: {
              w: !isBridgeCell(t.tx - ax[0], t.ty - ax[1]),
              e: !isBridgeCell(t.tx + ax[0], t.ty + ax[1]),
              n: !isBridgeCell(t.tx + az[0], t.ty + az[1]),
              s: !isBridgeCell(t.tx - az[0], t.ty - az[1])
            }
          });
        }
        // T0097 â€” Overworld environmental props: forest-edge taper, plain/highland accents, roadside markers
        if ((t.kind === "meadow" || t.kind === "tallgrass") && hash(t.tx, t.ty, 5) < 0.70) {
          var g = gridAt(map, areaType);
          var neighborIsWoods = g(t.tx-1,t.ty) === "w" || g(t.tx+1,t.ty) === "w" || g(t.tx,t.ty-1) === "w" || g(t.tx,t.ty+1) === "w";
          var neighborIsRoad = g(t.tx-1,t.ty) === "d" || g(t.tx+1,t.ty) === "d" || g(t.tx,t.ty-1) === "d" || g(t.tx,t.ty+1) === "d";
          if (neighborIsWoods && hash(t.tx, t.ty, 6) > 0.55) {
            // Forest Edge Breakup: sparse varied-scale tree_oak just outside the woods edge
            props.push({
              kind: "edge_tree", tx: t.tx, ty: t.ty,
              x: t.x + (hash(t.tx, t.ty, 7) - 0.5) * 0.3, z: t.z + (hash(t.tx, t.ty, 8) - 0.5) * 0.3,
              y: t.height - 0.05, model: biomeTree(t.tx, t.ty), meshScale: 0.55 + hash(t.tx, t.ty, 9) * 0.30,
              rotY: hash(t.tx, t.ty, 10) * Math.PI * 2, color: "mossDark"
            });
          } else if (!neighborIsRoad && hash(t.tx, t.ty, 11) > 0.92) {
            // Open Plain & Highland Accents: low sunken bushes
            props.push({
              kind: "plain_bush", tx: t.tx, ty: t.ty,
              x: t.x + (hash(t.tx, t.ty, 12) - 0.5) * 0.2, z: t.z + (hash(t.tx, t.ty, 13) - 0.5) * 0.2,
              y: t.height - 0.12, model: biomeBush(t.tx, t.ty), meshScale: 0.32 + hash(t.tx, t.ty, 14) * 0.13,
              rotY: hash(t.tx, t.ty, 15) * Math.PI * 2
            });
          } else if (hash(t.tx, t.ty, 16) > 0.93) {
            // Open Plain mossy stones
            props.push({
              kind: "plain_stone", tx: t.tx, ty: t.ty,
              x: t.x + (hash(t.tx, t.ty, 17) - 0.5) * 0.3, z: t.z + (hash(t.tx, t.ty, 18) - 0.5) * 0.3,
              y: t.height - 0.1, model: "rock_boulder", meshScale: 0.28 + hash(t.tx, t.ty, 19) * 0.20,
              rotY: hash(t.tx, t.ty, 20) * Math.PI * 2, color: "stone"
            });
          }
          // Roadside milestone marker: meadow near a road or bridge tile
          if (neighborIsRoad && hash(t.tx, t.ty, 21) > 0.90) {
            props.push({
              kind: "mile_marker", tx: t.tx, ty: t.ty,
              x: t.x + (hash(t.tx, t.ty, 22) - 0.5) * 0.2, z: t.z + (hash(t.tx, t.ty, 23) - 0.5) * 0.2,
              y: t.height - 0.1, model: "pillar_stone", meshScale: 0.35 + hash(t.tx, t.ty, 24) * 0.15,
              rotY: hash(t.tx, t.ty, 25) * Math.PI * 2, color: "stoneDark"
            });
          }
        } else if (t.kind === "highland" && hash(t.tx, t.ty, 5) < 0.70 && hash(t.tx, t.ty, 41) <= 0.84) {
          // T0097: occasional weathered ruin pillars on highland passes (non-boulder highland tiles)
          if (hash(t.tx, t.ty, 26) > 0.93) {
            props.push({
              kind: "pillar_ruin", tx: t.tx, ty: t.ty,
              x: t.x, z: t.z, y: t.height,
              model: "pillar_stone", meshScale: 0.55 + hash(t.tx, t.ty, 27) * 0.30,
              rotY: hash(t.tx, t.ty, 28) * Math.PI * 2, color: "stoneDark"
            });
          }
        }
      });
    }

    // F0029 â€” occasional reeds on overworld shorelines (deterministic, sparse;
    // T0132 invariant: no rock scatter on shore â€” only plant reeds at water's edge).
    if (areaType === "overworld") {
      tiles.forEach(function (t) {
        if (!t.shore) return;
        // ~10% of shore tiles get reeds, deterministic per-tile
        if (hash(t.tx, t.ty, 77) > 0.90) {
          props.push({
            kind: "reeds", tx: t.tx, ty: t.ty,
            x: t.x + (hash(t.tx, t.ty, 78) - 0.5) * 0.9,
            z: t.z + (hash(t.tx, t.ty, 79) - 0.5) * 0.9,
            y: t.height, model: "plant_reeds",
            meshScale: 0.5 + hash(t.tx, t.ty, 80) * 0.3,
            rotY: hash(t.tx, t.ty, 81) * Math.PI * 2,
            color: "leafGreen"
          });
        }
      });
      // B0029 â€” overworld north rim: the presentation-only north_ridge /
      // north_ridge_bg props are gone. The land-backed north span (cols 8-47)
      // is extended 4 tile rows north with real ground tiles, and the SAME
      // merged 2x2 massifs as the rest of the map stand on them (same
      // geometry, scale, colour tier and spacing), so the north edge reads
      // as one cohesive range instead of a thin picket fence of needles.
      // The row-0/1 north POIs (Sinistral Peak gate, the Phenomenon Gate
      // rift) stay clear: the pad sits at ty<=-1 and peaks at ty<=-2.
      if (map.id === "overworld_main") {
        var NRIM = { col0: 8, col1: 47, depth: 4 };
        var gRim = gridAt(map, areaType);
        function rimMountAt(rx, ry) {
          if (rx >= NRIM.col0 && rx <= NRIM.col1 && ry >= -NRIM.depth && ry <= -1) return 1;
          return kindOf(gRim(rx, ry), areaType, theme) === "mountain" ? 1 : 0;
        }
        for (var nrx = NRIM.col0; nrx <= NRIM.col1; nrx++) {
          var base0 = byCell[nrx + ",0"];
          var hasBase0 = !!(base0 && base0.kind !== "water");
          for (var nry = -NRIM.depth; nry <= -1; nry++) {
            var isRimEdge = (nrx === NRIM.col0 || nrx === NRIM.col1 || nry === -NRIM.depth);
            skirtTiles.push({
              tx: nrx, ty: nry,
              x: worldX(nrx, cols), z: worldZ(nry, rows),
              glyph: ".", kind: hasBase0 ? base0.kind : "meadow", skirt: true, northRim: true,
              shore: isRimEdge,
              height: hasBase0 ? base0.height : STEP.PLAIN,
              surface: isRimEdge ? SHORE_SURFACE : (hasBase0 && base0.surface ? base0.surface : "tex_grass_moss"),
              color: hasBase0 && base0.color ? base0.color : P.shade(P.mix(P.COLORS.meadow, P.COLORS.stoneDark, 0.18), -0.10)
            });
          }
        }
        // Add boulder scatter along the north ridge edge for a natural transition
         if (true) { // T0232: boulder scatter on north rim (pines removed to match smoke test)
           for (var bx = NRIM.col0; bx <= NRIM.col1; bx += 4) {
             for (var by = -1; by >= -NRIM.depth; by--) {
               // Random boulders every 4th tile
               if (hash(bx, by, 55) > 0.85) {
                 props.push({
                   kind: "boulder", tx: bx, ty: by,
                   x: worldX(bx, cols), z: worldZ(by, rows),
                   y: STEP.PLAIN - 0.05,
                   model: "rock_boulder",
                   meshScale: 0.8 + hash(bx, by, 56) * 0.3,
                   rotY: hash(bx, by, 57) * Math.PI * 2,
                   color: "stone"
                 });
               }
             }
           }
         }
         // one merged peak per 2x2 block of the land pad (bx 4..23, by -1/-2)
         var nrimPeakStart = props.length;
         for (var nbx = Math.floor(NRIM.col0 / 2); nbx <= Math.floor(NRIM.col1 / 2); nbx++) {
           for (var nby = -1; nby >= -2; nby--) {
             var tx0 = nbx * 2, ty0 = nby * 2;
             var nbs = 0;
             if (rimMountAt(tx0 + 2, ty0)) nbs++;
             if (rimMountAt(tx0 - 1, ty0)) nbs++;
             if (rimMountAt(tx0, ty0 + 2)) nbs++;
             if (rimMountAt(tx0, ty0 - 1)) nbs++;
             var mask = 0.35 + 0.65 * (nbs / 4);
             // T0232: varied peak clusters with mist tint
             var peakTint = "highland";
             if (hash(nbx, nby, 99) > 0.75) {
               // Scree/ mist tint for some peaks
               peakTint = "scree";
             }
             pushPeakBlock(nbx, nby, 3, mask, 99, false, peakTint);
           }
         }
         // Seat the north-rim peaks slightly into the pad so they don't read as floating
         for (var npi = nrimPeakStart; npi < props.length; npi++) {
           if (props[npi].kind === "peak") props[npi].y -= 0.18;
         }
       }
     }

    // --- the instances: nodes (PNG cutouts), chests, pillars (buildings: every map, below)
    // T0147 - big elder oaks: the module-level INSTANCE_OAK_SCALE (constants
    // block above) drives every INSTANCE oak.
    if (areaType !== "overworld") {
      var size = propSize(), k2 = propK();
      var pw = size.w / k2 / tilePx, ph = size.h / k2 / tilePx;
      tiles.forEach(function (t) {
        if (t.glyph === "O" || t.glyph === "C" || t.glyph === "X" || t.glyph === "F") {
          var name = nodeName(t.glyph);
          var node = {
            kind: "node", glyph: t.glyph, tx: t.tx, ty: t.ty,
            x: t.x, y: t.height, z: t.z + 0.28,          // the 2D anchor is 78 % down the tile
            width: pw, height: ph, texture: name, url: propUrl(name),
            rotY: hash(t.tx, t.ty, 61) * Math.PI * 2     // D219: the placeholder's hashed face
          };
          // D219 (2026-12-18, user pick): the oak node is the CHOPPABLE variant â€”
          // the shipped tree_oak mesh at 0.92 (Ticket 47 reverted Ticket 14b's 1.45
          // back to the original ~1.0 diorama proportion) with the grove-green /
          // warm-bark tint override + the pale axe-cut notch (world3d.js); its
          // placeholder mirrors the same look as the D129 fallback
          if (t.glyph === "O") {
            node.model = "tree_oak";
            // T0201 â€” deterministic per-tree scale across 1.8â€“2.4; clamped to band floor
            // near doorways / bridges so canopies never overhang entrances. Trunk + notch
            // live on the tile anchor so the chop hitbox (adjacent tile `O`) is untouched.
            var oakScale = INSTANCE_OAK_SCALE_MIN + hash(t.tx, t.ty, 211) * (INSTANCE_OAK_SCALE_MAX - INSTANCE_OAK_SCALE_MIN);
            if (oakOpeningNear(t.tx, t.ty)) oakScale = INSTANCE_OAK_SCALE_MIN;
            node.meshScale = oakScale;
            node.tintVariant = "choppable";
          }
          props.push(node);
          if (t.glyph === "X") {
            lights.push({ x: t.x, z: t.z + 0.28, y: t.height, radius: 68 / tilePx,
              color: [96, 175, 235], intensity: 0.26 });
          }
        } else if (t.glyph === "P") {
          props.push({ kind: "pillar", tx: t.tx, ty: t.ty, x: t.x, z: t.z, y: t.height,
            size: 0.42, height: 1.7, color: "stone", model: "pillar_stone",
            meshScale: 1, rotY: hash(t.tx, t.ty, 13) * Math.PI * 2 });
          lights.push({ x: t.x, z: t.z - 4 / tilePx, y: t.height, radius: 115 / tilePx,
            color: [249, 128, 36], intensity: 0.44 });
        }
      });
      (map.objects || []).forEach(function (obj) {
        if (!obj || obj.kind !== "chest") return;
        var cname = opened[obj.id] ? "chest_open" : "chest_closed";
        props.push({
          kind: "chest", id: obj.id, tx: obj.tx, ty: obj.ty,
          x: worldX(obj.tx, cols), y: heightAtTile(obj.tx, obj.ty), z: worldZ(obj.ty, rows) + 0.25,
          width: pw, height: ph, texture: cname, url: propUrl(cname), opened: !!opened[obj.id],
          rotY: hash(obj.tx, obj.ty, 62) * Math.PI * 2   // D219: the placeholder's hashed face
        });
      });
    }
    // --- instance environmental props (T0098): Whispering Woods & Sinistral Peak
    if (areaType !== "overworld") {
      var instSize = propSize(), instK2 = propK();
      var ipw = instSize.w / instK2 / tilePx, iph = instSize.h / instK2 / tilePx;
      function instIsRestricted(tx, ty) {
        var t = byCell[tx + "," + ty];
        if (!t) return true;
        // lanes, bridges, water, exit portals, gathering nodes, pillars, spawn, chests, npcs, monsters
        var g = t.glyph;
        // T0147 - no instance decor ever sits on a # wall tile (walls read as
        // clean stone coping; only authored content lives on them).
        if (t.kind === "wall" || t.kind === "dungeonWall") return true;
        if (g === "," || g === "=" || g === "~" || g === "E") return true;
        if (g === "O" || g === "C" || g === "X" || g === "F" || g === "P") return true;
        if (g === "S" || g === "spawn") return true;  // spawn tile guard
        return false;
      }
      function instNeighborIsWater(tx, ty) {
        // check 4-neighbour for water kind (avoid placing decor adjacent to water in ways that block)
        var dx = [1, -1, 0, 0], dy = [0, 0, 1, -1];
        for (var k = 0; k < 4; k++) {
          var nx = tx + dx[k], ny = ty + dy[k];
          if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
          var nt = gridAt(map, areaType)(nx, ny);
          if (nt === "~") return true;  // water neighbor
        }
        return false;
      }
      // Dense perimeter trees along `#` border tiles
      function onPerimeter(tx, ty) {
        return tx === 0 || tx === cols - 1 || ty === 0 || ty === rows - 1;
      }
      // Whispering Woods: theme === "woods"
      // T0147 - the tiny-tree `bush` loop and the `perimeter_tree` rim loop are
      // GONE: the only trees left in the woods are the 3 big elder oaks (the
      // walls read as clean stone coping, matching the Peak). A sparse 1-in-10
      // mossy-stone scatter stays - floor tiles only, never on # walls.
      if (theme === "woods") {
        tiles.forEach(function (t) {
          if (instIsRestricted(t.tx, t.ty)) return;
          if (hash(t.tx, t.ty, 42) < 0.10) {
            props.push({
              kind: "stone", tx: t.tx, ty: t.ty,
              x: t.x + (hash(t.tx, t.ty, 43) - 0.5) * 0.4, z: t.z + (hash(t.tx, t.ty, 44) - 0.5) * 0.4,
              y: t.height - 0.1, model: "rock_boulder", meshScale: 0.25 + hash(t.tx, t.ty, 45) * 0.20,
              rotY: hash(t.tx, t.ty, 46) * Math.PI * 2, color: "stone"
            });
          }
        });
      }
      // Sinistral Peak / Dungeons: theme === "dungeon"
      if (theme === "dungeon") {
        tiles.forEach(function (t) {
          if (instIsRestricted(t.tx, t.ty)) return;
          // Crumbled dungeon rubble (T0147: thinned to ~1 in 10 floor tiles)
          if (hash(t.tx, t.ty, 51) < 0.10) {
            props.push({
              kind: "rubble", tx: t.tx, ty: t.ty,
              x: t.x + (hash(t.tx, t.ty, 52) - 0.5) * 0.3, z: t.z + (hash(t.tx, t.ty, 53) - 0.5) * 0.3,
              y: t.height - 0.1, model: "rock_boulder", meshScale: 0.25 + hash(t.tx, t.ty, 54) * 0.25,
              rotY: hash(t.tx, t.ty, 55) * Math.PI * 2, color: "stone"
            });
          }
          // Weathered ruin / broken pillars (T0147: floor only, ~1 in 25 tiles)
          if (hash(t.tx, t.ty, 56) < 0.04) {
            props.push({
              kind: "pillar_ruin", tx: t.tx, ty: t.ty,
              x: t.x, z: t.z, y: t.height,
              model: "pillar_stone", meshScale: 0.60 + hash(t.tx, t.ty, 58) * 0.30,
              rotY: hash(t.tx, t.ty, 59) * Math.PI * 2, color: "stoneDark"
            });
          }
        });
      }
    }
    // --- buildings: every map (E74: the overworld's Watchtower beside the Phenomenon Gate;
    // Elcid's inn is an instance building) â€” a placeholder box + roof with the optional
    // per-building look keys `height` / `color` / `roof`; the defaults (1.5 u Â· stoneDark Â·
    // crimson) keep the village inn exactly as it was. The door pools stay the same.
    (map.buildings || []).forEach(function (b) {
      var bw = b.w || 1, bh = b.h || 1;
      // T0229: the record may carry explicit mesh width/depth (e.g. the Walled
      // Lamp Inn: w/h is the scaled grid footprint, width/depth the 6 x 5 mesh).
      var propW = (typeof b.width === "number") ? b.width : bw;
      var propD = (typeof b.depth === "number") ? b.depth : bh;
      var bx = worldX((b.tx | 0) + (bw - 1) * 0.5, cols);
      var bz = worldZ((b.ty | 0) + (bh - 1) * 0.5, rows);
      var building = { kind: "building", tx: b.tx, ty: b.ty, x: bx, z: bz, y: STEP.PLAIN,
        width: propW, depth: propD,
        height: typeof b.height === "number" ? b.height : 1.5,
        color: b.color || "stoneDark",
        roof: b.roof || "crimson",
        sign: b.sign || null, building: b };
      props.push(building);
      if (b.model) {
        building.model = b.model;
        // F0037 - instance buildings mount ~1.6x so they read human-sized
        // beside the hero; the overworld Watchtower stays at its authored scale.
        building.meshScale = (typeof b.meshScale === "number" ? b.meshScale : 1) *
          (areaType !== "overworld" ? INSTANCE_BUILDING_SCALE : 1);
        building.rotY = typeof b.rotY === "number" ? b.rotY : 0;
        building.tintVariant = b.tintVariant;
        // T0200 â€” vertical stretch so hero_cc0 fits through every arched doorway.
        // bld_* / cottages stretch ~1.45Ã— vertically; instance buildings already
        // carry INSTANCE_BUILDING_SCALE separately, so leave their authored Y.
        if (b.model && (b.model.indexOf("bld_") === 0 || b.model === "prop_cottage")) {
          building.scaleY = typeof b.scaleY === "number" ? b.scaleY : 1.45;
        }
      }
      var doorX = worldX((b.doorTx === undefined ? b.tx + (b.w || 1) * 0.5 : b.doorTx) + (b.doorTx === undefined ? 0 : 0.5), cols);
      var doorZ = worldZ((b.doorTy === undefined ? (b.ty | 0) + bh : b.doorTy) + 0.5, rows);
      [-28, 28].forEach(function (dx) {
        lights.push({ x: doorX + dx / tilePx, z: doorZ, y: STEP.PLAIN, radius: 110 / tilePx,
          color: [245, 175, 72], intensity: 0.42 });
      });
    });

    // F0026 â€” the Prop Gallery: every map.objects entry with a `model` field becomes
    // a mesh prop + a name label (works for both overworld and instance galleries).
    (map.objects || []).forEach(function (obj) {
      if (!obj || !obj.model) return;
      var t = byCell[obj.tx + "," + obj.ty];
      if (!t) return;
      props.push({
        kind: "gallery_prop",
        tx: obj.tx, ty: obj.ty,
        x: t.x, z: t.z,
        y: t.height,
        model: obj.model,
        meshScale: (typeof obj.meshScale === "number") ? obj.meshScale : 1,
        rotY: (typeof obj.rotY === "number") ? obj.rotY : 0
      });
      var labelTop = (typeof obj.labelTop === "number") ? obj.labelTop : t.height + 1.0;
      labels.push({ text: obj.model, x: t.x, z: t.z, top: labelTop, kind: "label", glyph: "" });
    });

    // --- T0089 â€” the Elcid canal bridges + the village dressing (instance maps) ---
    // `map.canalBridges` names the `=` groups that truly span water: every tile in
    // the rect is flagged `overWater` (WaterMesh flows beneath it, world3d drops
    // its ground box) and mounts ONE arched prop_canal_bridge per tile â€” the
    // deck's walk surface lands at +0.07 (flush with the bridge_span decks), the
    // arch interior crown at -0.08, i.e. 0.27 u of clearance above the -0.35
    // water for the compact riverboats to sail under. `walk` sets the deck axis:
    // "ew" = the deck runs east-west (rotY pi/2), "ns" = north-south (rotY 0).
    // The dock piers stay OUT of the list â€” they keep their solid flush decks.
    if (areaType !== "overworld") {
      (map.canalBridges || []).forEach(function (cb) {
        var rotY = cb.walk === "ew" ? Math.PI / 2 : 0;
        var startTx = cb.tx, endTx = cb.tx + (cb.w || 1) - 1;
        var startTy = cb.ty, endTy = cb.ty + (cb.h || 1) - 1;
        for (var cby = cb.ty; cby < cb.ty + (cb.h || 1); cby++) {
          for (var cbx = cb.tx; cbx < cb.tx + (cb.w || 1); cbx++) {
            var bt = byCell[cbx + "," + cby];
            if (!bt || (bt.kind !== "bridge" && bt.kind !== "timberBridge")) continue;
            bt.overWater = true;
            // T0143: each crossing's two end tiles get the ramp mesh (it
            // rises inward), interior tiles get the raised deck. The ramp
            // foot is flush with the road (STEP.PLAIN), the deck crown
            // lands ~+0.40 above the water (STEP.WATER = -0.35).
            var isEndTile = (cb.walk === "ew") ? (cbx === startTx || cbx === endTx) : (cby === startTy || cby === endTy);
            var model, y;
            if (isEndTile) {
              model = "prop_canal_bridge_ramp";
              y = STEP.PLAIN;
            } else {
              model = "prop_canal_bridge";
              y = STEP.WATER + 0.40;
            }
            props.push({
              kind: "bridge", tx: bt.tx, ty: bt.ty, x: bt.x, y: y, z: bt.z,
              size: 1, height: 1.15, color: "bridge",
              model: model, meshScale: 1, rotY: rotY
            });
          }
        }
      });
      // the village dressing: one Blender prop per record â€” market stalls, crates,
      // benches, planters, fences, cottages, ore piles, hanging signs, banners.
      // Visual only: the props never touch walkability, nodes or door pools.
      // F0037: every instance prop mounts at INSTANCE_BUILDING_SCALE (~1.6x)
      // so the dressing reads at the new building scale.
      (map.props || []).forEach(function (dp) {
        var dt = byCell[dp.tx + "," + dp.ty];
        if (!dt) return;
        props.push({
          kind: "town_prop", tx: dp.tx, ty: dp.ty,
          x: dt.x + (dp.ox || 0), z: dt.z + (dp.oz || 0), y: dt.height,
          model: dp.model,
          meshScale: (typeof dp.meshScale === "number" ? dp.meshScale : 1) * INSTANCE_BUILDING_SCALE,
          scaleY: typeof dp.scaleY === "number" ? dp.scaleY : (dp.model === "prop_cottage" ? 1.45 : null),
          rotY: typeof dp.rotY === "number" ? dp.rotY : 0,
          color: dp.color || null, tintVariant: dp.tintVariant || null
        });
      });
    // --- F0038: Elcid village low brick wall border + outer grasslands ---
    if (map.id === "instance_elcid") {
      var elcidCols = cols, elcidRows = rows;
      // Collect portal tile ranges to keep openings clear
      var portalBlocks = [];
      (map.portals || []).forEach(function (prt) {
        var tx0 = prt.tx | 0, ty0 = prt.ty | 0;
        var tw = prt.w || 1, th = prt.h || 1;
        portalBlocks.push({ tx0: tx0, ty0: ty0, tx1: tx0 + tw - 1, ty1: ty0 + th - 1 });
      });
      function portalOverlaps(tx, ty) {
        for (var i = 0; i < portalBlocks.length; i++) {
          var b = portalBlocks[i];
          if (tx >= b.tx0 && tx <= b.tx1 && ty >= b.ty0 && ty <= b.ty1) return true;
        }
        return false;
      }
      // Low weathered brick/stone wall (prop_hedge stone-tinted) along the
      // west/north/east land perimeter, 1 tile inset from map border.
      // Road exits (portals) and bridges stay clear.
      var wallInset = 1;
      var wallY = STEP.PLAIN;
      var wallScale = 1.2; // slightly taller hedge reads as low wall
      // North edge
      for (var wx = wallInset; wx < elcidCols - wallInset; wx++) {
        var wy = wallInset;
        if (portalOverlaps(wx, wy)) continue;
        var wt = byCell[wx + "," + wy];
        if (!wt || wt.kind === "water") continue;
        props.push({
          kind: "town_wall", tx: wx, ty: wy,
          x: wt.x, z: wt.z, y: wallY,
          model: "prop_hedge", meshScale: wallScale, rotY: 0,
          tintVariant: "stone", color: "stoneDark"
        });
      }

      // West edge
      for (wy = wallInset; wy < elcidRows - wallInset; wy++) {
        wx = wallInset;
        if (portalOverlaps(wx, wy)) continue;
        wt = byCell[wx + "," + wy];
        if (!wt || wt.kind === "water") continue;
        props.push({
          kind: "town_wall", tx: wx, ty: wy,
          x: wt.x, z: wt.z, y: wallY,
          model: "prop_hedge", meshScale: wallScale, rotY: Math.PI / 2,
          tintVariant: "stone", color: "stoneDark"
        });
      }
      // East edge
      for (wy = wallInset; wy < elcidRows - wallInset; wy++) {
        wx = elcidCols - 1 - wallInset;
        if (portalOverlaps(wx, wy)) continue;
        wt = byCell[wx + "," + wy];
        if (!wt || wt.kind === "water") continue;
        props.push({
          kind: "town_wall", tx: wx, ty: wy,
          x: wt.x, z: wt.z, y: wallY,
          model: "prop_hedge", meshScale: wallScale, rotY: Math.PI / 2,
          tintVariant: "stone", color: "stoneDark"
        });
      }
    }
    // Occasional barricades (prop_hedge) just outside the wall (2 tiles out)
    var barricadeOutset = 2;
    function addBarricade(tx, ty) {
      if (tx < 0 || tx >= elcidCols || ty < 0 || ty >= elcidRows) return;
      if (portalOverlaps(tx, ty)) return;
      var bt = byCell[tx + "," + ty];
      if (!bt || bt.kind === "water") return;
      if (hash(tx, ty, 201) < 0.15) { // ~15% chance per eligible tile
        props.push({
          kind: "town_barricade", tx: tx, ty: ty,
          x: bt.x + (hash(tx, ty, 202) - 0.5) * 0.3,
          z: bt.z + (hash(tx, ty, 203) - 0.5) * 0.3,
          y: bt.height,
          model: "prop_hedge",
          meshScale: 0.8 + hash(tx, ty, 204) * 0.4,
          rotY: hash(tx, ty, 205) * Math.PI * 2,
          color: "mossDark"
        });
      }
    }
    // North outside
    for (wx = wallInset; wx < elcidCols - wallInset; wx += 2) {
      addBarricade(wx, wallInset - barricadeOutset);
    }
    // South outside
    for (wx = wallInset; wx < elcidCols - wallInset; wx += 2) {
      addBarricade(wx, elcidRows - 1 - wallInset + barricadeOutset);
    }
    // West outside
    for (wy = wallInset; wy < elcidRows - wallInset; wy += 2) {
      addBarricade(wallInset - barricadeOutset, wy);
    }
    // East outside
    for (wy = wallInset; wy < elcidRows - wallInset; wy += 2) {
      addBarricade(elcidCols - 1 - wallInset + barricadeOutset, wy);
    }
    // Outer grasslands: extend trees, rocks, plants & ruins into the distance fog
    // (beyond the low brick wall, matched to Elcid's grass texture/tint).
    // Perf hotfix (v0.8.162): the band stops just inside the fog edge (fog is fully
    // opaque at ~50 u) and thins with distance; a hard cap keeps the scene graph small.
    // (B0026 spilled 300 tiles out = ~55k un-instanced shadow-casting props + blobs.)
    var outerMin = 4, outerMax = 44;
    var outerCount = 0, outerCap = 1600;
    function addOuterGrassland(tx, ty, od) {
      if (outerCount >= outerCap) return;
      // When outside the map grid, compute world coordinates from tile index so props
      // can sit beyond the playable area; inside the map keep the original deterministic look.
      var inside = tx >= 0 && tx < elcidCols && ty >= 0 && ty < elcidRows;
      var gt;
      if (inside) {
        gt = byCell[tx + "," + ty];
        if (!gt || gt.kind === "water") return;
      } else {
        // Outside grid: place directly in world coordinates (tile centre + jitter).
        // Skip if the nearest in-grid edge tile is water, so props never float off a riverbank.
        var cx = tx < 0 ? 0 : (tx >= elcidCols ? elcidCols - 1 : tx);
        var cy = ty < 0 ? 0 : (ty >= elcidRows ? elcidRows - 1 : ty);
        var edge = byCell[cx + "," + cy];
        if (!edge || edge.kind === "water") return;
        gt = {
          x: worldX(tx, elcidCols),
          z: worldZ(ty, elcidRows),
          height: STEP.PLAIN
        };
      }
      // Distance falloff (perf hotfix): full density near the wall, thinning to
      // nothing at the fog edge. Independent gate hash (329) keeps the kind mix
      // (h 301 thresholds) unchanged among the spawned props.
      var fade = 1 - ((od - outerMin) / (outerMax - outerMin));
      if (fade <= 0) return;
      if (hash(tx, ty, 329) >= 0.16 * fade) return;
      var h = hash(tx, ty, 301);
      if (h >= 0.48) return;
      outerCount++;
      if (h < 0.12) {
        props.push({
          kind: "outer_tree", tx: tx, ty: ty, far: true,
          x: gt.x + (hash(tx, ty, 302) - 0.5) * 0.6,
          z: gt.z + (hash(tx, ty, 303) - 0.5) * 0.6,
          y: gt.height,
          model: biomeTree(tx, ty),
          meshScale: 1.4 + hash(tx, ty, 304) * 0.8,
          rotY: hash(tx, ty, 305) * Math.PI * 2,
          color: "mossDark"
        });
      } else if (h < 0.18) {
        props.push({
          kind: "outer_rock", tx: tx, ty: ty, far: true,
          x: gt.x + (hash(tx, ty, 306) - 0.5) * 0.4,
          z: gt.z + (hash(tx, ty, 307) - 0.5) * 0.4,
          y: gt.height,
          model: "rock_boulder",
          meshScale: 0.4 + hash(tx, ty, 308) * 0.4,
          rotY: hash(tx, ty, 309) * Math.PI * 2,
          color: "stone"
        });
      } else if (h < 0.22) {
        var logModels = ["prop_fallen_log", "prop_cairn", "prop_ruined_pillar"];
        var lm = logModels[Math.floor(hash(tx, ty, 310) * logModels.length) % logModels.length];
        props.push({
          kind: "outer_prop", tx: tx, ty: ty, far: true,
          x: gt.x + (hash(tx, ty, 311) - 0.5) * 0.5,
          z: gt.z + (hash(tx, ty, 312) - 0.5) * 0.5,
          y: gt.height,
          model: lm,
          meshScale: 0.5 + hash(tx, ty, 313) * 0.3,
          rotY: hash(tx, ty, 314) * Math.PI * 2,
          color: "stoneDark"
        });
      } else if (h < 0.35) {
        // Tall grass / reeds
        props.push({
          kind: "outer_grass", tx: tx, ty: ty, far: true,
          x: gt.x + (hash(tx, ty, 315) - 0.5) * 0.8,
          z: gt.z + (hash(tx, ty, 316) - 0.5) * 0.8,
          y: gt.height,
          model: biomeGrass(tx, ty),
          meshScale: 0.6 + hash(tx, ty, 317) * 0.3,
          rotY: hash(tx, ty, 318) * Math.PI * 2,
          color: "mossDark"
        });
      } else if (h < 0.45) {
        // Ferns / bramble / wildflowers
        props.push({
          kind: "outer_bush", tx: tx, ty: ty, far: true,
          x: gt.x + (hash(tx, ty, 319) - 0.5) * 0.4,
          z: gt.z + (hash(tx, ty, 320) - 0.5) * 0.4,
          y: gt.height,
          model: biomeBush(tx, ty),
          meshScale: 0.3 + hash(tx, ty, 321) * 0.1,
          rotY: hash(tx, ty, 322) * Math.PI * 2,
          color: "mossDark"
        });
      } else if (h < 0.48) {
        // Prop fence (1â€‘tile fence segments dotted into the distance)
        props.push({
          kind: "outer_fence", tx: tx, ty: ty, far: true,
          x: gt.x + (hash(tx, ty, 323) - 0.5) * 0.6,
          z: gt.z + (hash(tx, ty, 324) - 0.5) * 0.6,
          y: gt.height,
          model: "prop_fence",
          meshScale: 0.9 + hash(tx, ty, 325) * 0.2,
          rotY: hash(tx, ty, 326) * Math.PI * 2,
          color: "stoneDark"
        });
      }
    }
    // North outer band
    for (wx = 0; wx < elcidCols; wx++) {
      for (var od = outerMin; od <= outerMax; od++) {
        addOuterGrassland(wx, wallInset - od, od);
      }
    }
    // South outer band
    for (wx = 0; wx < elcidCols; wx++) {
      for (var od = outerMin; od <= outerMax; od++) {
        addOuterGrassland(wx, elcidRows - 1 - wallInset + od, od);
      }
    }
    // West outer band
    for (wy = 0; wy < elcidRows; wy++) {
      for (var od = outerMin; od <= outerMax; od++) {
        addOuterGrassland(wallInset - od, wy, od);
      }
    }
    // East outer band
    for (wy = 0; wy < elcidRows; wy++) {
      for (var od = outerMin; od <= outerMax; od++) {
        addOuterGrassland(elcidCols - 1 - wallInset + od, wy, od);
      }
    }
    // Close outer band loops
    }

    // B0026 â€” outer grasslands ground skirt: ~50 tiles deep around all four map edges,
    // meadow tiles carrying tex_grass_moss so Elcid's ground blend into the horizon band.
    var skirtDepth = 50;
    function makeSkirtTile(sx, sy) {
      var t = {
        tx: sx, ty: sy,
        x: worldX(sx, elcidCols),
        z: worldZ(sy, elcidRows),
        glyph: ".",
        kind: "meadow",
        height: STEP.PLAIN,
        surface: "tex_grass_moss",
        skirt: true
      };
      var cx = sx >= 0 && sx < elcidCols ? sx : (sx < 0 ? 0 : elcidCols - 1);
      var cy = sy >= 0 && sy < elcidRows ? sy : (sy < 0 ? 0 : elcidRows - 1);
      var n = byCell[cx + "," + cy];
      t.color = n && n.color ? n.color : P.COLORS.meadow;
      return t;
    }
    for (var ty = -1; ty >= -1 - skirtDepth; ty--) {
      for (var tx = 0; tx < elcidCols; tx++) skirtTiles.push(makeSkirtTile(tx, ty));
    }
    for (var ty = elcidRows; ty < elcidRows + skirtDepth; ty++) {
      for (var tx = 0; tx < elcidCols; tx++) skirtTiles.push(makeSkirtTile(tx, ty));
    }
    for (var tx = -1; tx >= -1 - skirtDepth; tx--) {
      for (var ty = 0; ty < elcidRows; ty++) skirtTiles.push(makeSkirtTile(tx, ty));
    }
    for (var tx = elcidCols; tx < elcidCols + skirtDepth; tx++) {
      for (var ty = 0; ty < elcidRows; ty++) skirtTiles.push(makeSkirtTile(tx, ty));
    }

    // --- the hero's spawn spot (the level the rig stands on)
    var sp = o.hero || map.spawn || { tx: 0, ty: 0 };
    var htx = sp.tx | 0, hty = sp.ty | 0;
    var hero = {
      tx: htx, ty: hty, x: worldX(htx, cols), y: heightAtTile(htx, hty), z: worldZ(hty, rows)
    };

    // B0029 â€” overworld north rim: real land-backed massif (see below),
    // previously presentation-only ridge props (north_ridge / north_ridge_bg)
    // have been removed â€” the north span now uses real ground tiles and merged
    // 2Ã—2 massifs positioned identically to the west/east/south borders so
    // geometry, colours and spacing are consistent across all edges.

    var desc = {
      id: map.id || "", name: map.name || "",
      areaType: areaType, theme: theme,
      cols: cols, rows: rows, tile: TILE, tilePx: tilePx,
      baseY: BASE_Y, stepped: steps,
      bounds: {
        minX: -(cols - 1) * 0.5 - 0.5, maxX: (cols - 1) * 0.5 + 0.5,
        minZ: -(rows - 1) * 0.5 - 0.5, maxZ: (rows - 1) * 0.5 + 0.5
      },
      tiles: tiles,
      skirtTiles: skirtTiles,
      props: props,
      lights: lights,
      labels: labels,
      hero: hero
    };
    // E72 batch 2 (D264 âœ… signed off 2026-12-19): the framing transforms â€” the
    // silhouette ridge band behind the north rim, the road caps + worn shoulders
    // and the two skyline anchor props. The numbers live in worldMotion.js;
    // opt-in with `diegetic: true` (the shipped world renderer passes it), so the
    // style sheets and the clean A/B still describe the bare map.
    var WM = RPG.Render3D.WorldMotion;
    if (o.diegetic && areaType === "overworld" && WM && typeof WM.dress === "function") {
      if (!map.generated) desc.diegetic = WM.dress(desc, map);
    }
    return desc;
  }

  // the gates + rift anchors on their own (layer B's label plates / portal hit
  // rects, and the smoke test): the same numbers `build` computed
  function anchors(map, opts) {
    return build(map, opts).props.filter(function (p) { return p.kind === "gate" || p.kind === "rift"; });
  }

  SW.BASE_Y = BASE_Y;
  SW.TILE = TILE;
  SW.STEP = STEP;
  SW.PROP_SIZE = PROP_SIZE;
  SW.PROP_K = PROP_K;
  SW.kindOf = kindOf;
  SW.heightOf = heightOf;
  SW.heightAt = heightAt;
  SW.worldX = worldX;
  SW.worldZ = worldZ;
  SW.build = build;
  SW.anchors = anchors;
  SW.SEA = SEA;
  SW.GATE_MESH_TOP = GATE_MESH_TOP;
  SW.POI_LABEL_LIFT = POI_LABEL_LIFT;
  SW.GATE_TINT_VARIANT = GATE_TINT_VARIANT;
  SW.POI_APRON = POI_APRON;
  SW.INSTANCE_OAK_SCALE = INSTANCE_OAK_SCALE;
  SW.INSTANCE_OAK_SCALE_MIN = INSTANCE_OAK_SCALE_MIN;
  SW.INSTANCE_OAK_SCALE_MAX = INSTANCE_OAK_SCALE_MAX;
  SW.INSTANCE_BUILDING_SCALE = INSTANCE_BUILDING_SCALE;
  SW.APRON = APRON;
  SW.seaBands = seaBands;
  SW.skyColor = skyColor;
})((window.RPG = window.RPG || {}));
