(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · PROP GALLERY (F0026) — Dev-mode synthetic map builder.
  // Builds a large flat square island (2-tile water ring) surrounded by
  // water, exhibiting ALL exported models from assets/models/ in a clean,
  // category-grouped grid with name labels. Two variants:
  //   - "overworld": areaType "overworld" (overworld lighting / fog / ground)
  //   - "instance":  areaType "instance" (instance / village lighting / fog / ground)
  // The objects list (model + tx + ty + meshScale + rotY + labelTop) is turned
  // into mesh props + name labels by Render3D.SceneWorld.build (the F0026
  // gallery_prop handling). Headless-safe: no THREE, no DOM — pure data returned.
  // =========================================================================

  // Curated static manifest of every model file on disk (assets/models/*.js),
  // grouped by category in display order. ModelRegistry.names() is empty at
  // boot (models are lazy-injected <script>s), so the static manifest ensures
  // the gallery shows the full set deterministically even on a cold load.
  var MANIFEST = {
    characters: [
      "hero_cc0", "hero_cc0_female", "cat_orange",
      "char_male", "char_female",
      "npc_hooded", "npc_innkeeper", "npc_paracels", "npc_selina", "npc_smith", "npc_villager",
      "critter_butterfly", "critter_frog", "critter_rabbit", "critter_raven", "critter_squirrel"
    ],
    rigs: ["hero_rig", "body_a_rigged"],
    outfits: [
      "outfit_peasant", "outfit_ranger", "outfit_plate",
      "armor_plate_helm_balanced", "armor_plate_helm_high", "armor_plate_helm_lean",
      "armor_plate_chest_balanced", "armor_plate_chest_high", "armor_plate_chest_lean",
      "armor_plate_gauntlets_balanced", "armor_plate_gauntlets_high", "armor_plate_gauntlets_lean",
      "armor_plate_greaves_balanced", "armor_plate_greaves_high", "armor_plate_greaves_lean"
    ],
    monsters: [
      "mon_behemoth", "mon_carrion", "mon_revenant", "mon_sovereign", "mon_wayay", "mon_wraith"
    ],
    buildings: [
      "bld_apothecary", "bld_chapel", "bld_coping", "bld_foundry", "bld_gatehouse",
      "bld_inn", "bld_scalehouse", "bld_watchpost", "bld_watchtower", "bld_watermill", "bld_woods_gate",
      "town_elcid", "grove_woods", "dungeon_peak"
    ],
    props: [
      "prop_anvil", "prop_banner", "prop_bench", "prop_bollard", "prop_bone_cairn", "prop_brazier_stand",
      "prop_cairn", "prop_campfire", "prop_canal_bridge", "prop_canal_bridge_ramp", "prop_cottage", "prop_crates",
      "prop_fallen_log", "prop_fence", "prop_glasshouse", "prop_hanging_cage", "prop_hay_bale", "prop_hedge",
      "prop_herb_rack", "prop_ingot_stack", "prop_market_stall", "prop_mushroom_cluster", "prop_notice_board",
      "prop_obsidian_shard", "prop_planter", "prop_riverboat", "prop_ruined_cart", "prop_ruined_pillar",
      "prop_sign_apothecary", "prop_sign_foundry", "prop_sign_inn", "prop_sign_scales", "prop_signpost",
      "prop_skeleton_pile", "prop_skull_stake", "prop_statue", "prop_waystone", "prop_weapon_rack",
      "prop_well", "prop_wheelbarrow"
    ],
    battle: [
      "bg_arch_ruin", "bg_boulder", "bg_brazier", "bg_conifer", "bg_deadtree",
      "bg_pikes", "bg_pillar_ruin", "bg_ridge", "bg_stalagmite"
    ],
    foliage: [
      "tree_birch", "tree_dead_twisted", "tree_oak", "tree_pine_tall", "tree_willow",
      "plant_bramble", "plant_fern_cluster", "plant_reeds", "plant_tall_grass", "plant_wildflowers"
    ],
    terrain: [
      "peak_a", "peak_b", "peak_c",
      "pillar_stone", "bridge_span", "rock_boulder", "rift_gate"
    ]
  };

  // Layout constants — large flat island with a 2-tile water ring.
  var GRID_COLS = 44;
  var GRID_ROWS = 68;
  var TILE_SIZE = 1;
  var WATER_RING = 2;
  var EXHIBIT_SPACING = 4;
  var PER_ROW = 10;
  var MARGIN = 4;
  // Extra height above the tile for each category's name label.
  var LABEL_TOP_BY_CAT = {
    characters: 2.0, rigs: 1.5, outfits: 1.5, monsters: 1.5,
    buildings: 3.2, props: 1.0, battle: 1.0, foliage: 1.2, terrain: 1.5
  };

  function buildGrid() {
    var grid = [];
    for (var ty = 0; ty < GRID_ROWS; ty++) {
      var row = "";
      for (var tx = 0; tx < GRID_COLS; tx++) {
        var isWater = tx < WATER_RING || tx >= GRID_COLS - WATER_RING ||
                      ty < WATER_RING || ty >= GRID_ROWS - WATER_RING;
        row += isWater ? "~" : ".";
      }
      grid.push(row);
    }
    return grid;
  }

  // Place one model entry at an exhibit position (column wraps within category).
  function pushObject(name, cat, idx, objects) {
    var gx = MARGIN + (idx % PER_ROW) * EXHIBIT_SPACING;
    var gy = MARGIN + Math.floor(idx / PER_ROW) * EXHIBIT_SPACING;
    objects.push({
      model: name,
      tx: gx,
      ty: gy,
      meshScale: 1,
      rotY: 0,
      labelTop: LABEL_TOP_BY_CAT[cat] || 1.0
    });
  }


  function buildMap(mode) {
    var areaType = mode === "overworld" ? "overworld" : "instance";
    var galleryId = mode === "overworld" ? "gallery_overworld" : "gallery_instance";
    var galleryName = mode === "overworld" ? "Prop Gallery (Overworld)" : "Prop Gallery (Instance)";
    var typeLabel = mode === "overworld" ? "Overworld" : "Instance";

    // Static, category-grouped manifest of every model on disk.
    var grid = buildGrid();
    var objects = [];
    for (var cat in MANIFEST) {
      if (!Object.prototype.hasOwnProperty.call(MANIFEST, cat)) continue;
      var list = MANIFEST[cat];
      for (var i = 0; i < list.length; i++) {
        pushObject(list[i], cat, i, objects);
      }
    }

    // Also include any models registered at runtime (dedup).
    var MR = RPG.Render3D.ModelRegistry;
    var registered = (MR && typeof MR.names === "function") ? MR.names() : [];
    var seen = {};
    for (var k = 0; k < objects.length; k++) seen[objects[k].model] = true;
    var extraIdx = 0;
    for (var r = 0; r < registered.length; r++) {
      if (!seen[registered[r]]) {
        seen[registered[r]] = true;
        pushObject(registered[r], "terrain", extraIdx++, objects);
      }
    }

    // Spawn plaza at the south edge of the island interior (clear of exhibits).
    var spawnTx = Math.floor(GRID_COLS / 2);
    var spawnTy = GRID_ROWS - WATER_RING - 3;

    // Return a map object compatible with Render3D.SceneWorld.build().
    // returnOverworldPos (required by worldEngine.enterInstance) is the Elcid
    // gate road tile; generated:true (never counts as "visit every area").
    return {
      id: galleryId,
      name: galleryName,
      areaType: areaType,
      cols: GRID_COLS,
      rows: GRID_ROWS,
      tileSize: TILE_SIZE,
      spawn: { tx: spawnTx, ty: spawnTy },
      region: "Alefia",
      typeLabel: typeLabel,
      grid: grid,
      portals: [],
      objects: objects,
      buildings: [],
      returnOverworldPos: { tx: 27, ty: 20 },
      generated: true,
      theme: "village"
    };
  }

  // Expose the module surface.
  RPG.Render3D.PropGallery = {
    buildMap: buildMap
  };
})((typeof window !== "undefined" ? window : globalThis).RPG = (typeof window !== "undefined" ? window : globalThis).RPG || {});