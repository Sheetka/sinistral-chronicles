(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E4 / E5 — the Phenomenon floor tables (pure data: no DOM, no canvas, no timers).
  // Lufia II's Ancient Cave, adapted: rooms + corridors generated on the existing map
  // shape (E4, src/engine/mapGen.js), 10 floors per block, a level-1 party with empty
  // slots (E3 layer B), Red vs. Blue chests, a run score and a personal best per seed
  // (E5 — the first slice; `depth` is a constant 1 until the 99-floor block arrives).
  //
  // Glyphs a generated floor emits — every one is drawn by worldCanvas.js theme "dungeon":
  //   '#' wall (blocked) · '_' floor (walkable) · 'E' stairs down / run exit (walkable)
  // Everything else rides the existing map arrays: `monsters[]` (roaming Lufia monsters)
  // and `objects[]` (E24 chests, D78–D84 — never a second chest system).
  var CAVE_TABLES = {
    depthName: "The Phenomenon",
    blockFloors: 10,          // floors per block (= one run). 99 later.
    cols: 24,
    rows: 14,
    tileSize: 40,
    roomCount: { min: 6, max: 8 },
    roomSize: { minW: 4, maxW: 7, minH: 3, maxH: 5 },
    corridorDoors: 2,         // extra loop corridors on top of the spanning chain
    spawnSafeTiles: 3,        // no monster / chest within this Manhattan distance of the spawn
    maxAttempts: 8,           // deterministic retries (sub-seed + attempt) if a layout fails validate()
    returnOverworldPos: { tx: 13, ty: 1 }, // first highland tile below the north Phenomenon Gate

    floorNames: [
      "The Threshold",
      "Fractured Gallery",
      "Whispering Dark",
      "Cistern of Echoes",
      "The Broken Stair",
      "Hall of Mirrors",
      "Ember Vault",
      "Hollow Choir",
      "The Long Descent",
      "Heart of the Phenomenon"
    ],

    // Which existing encounter walks each floor (RPG.Data.ENCOUNTERS ids) + how many visible
    // monsters roam it. Floor 10 ends on a stationary Hollow Sovereign (spec.boss).
    encounters: {
      1: { encounterId: "meadow_patrol", monsters: 2 },
      2: { encounterId: "meadow_patrol", monsters: 2 },
      3: { encounterId: "meadow_patrol", monsters: 3 },
      4: { encounterId: "frost_cavern", monsters: 3 },
      5: { encounterId: "frost_cavern", monsters: 3 },
      6: { encounterId: "frost_cavern", monsters: 3 },
      7: { encounterId: "frost_cavern", monsters: 4 },
      8: { encounterId: "frost_cavern", monsters: 4 },
      9: { encounterId: "frost_cavern", monsters: 4 },
      10: { encounterId: "sinistral_throne", monsters: 2, boss: "sinistral_warden" }
    },
    defaultEncounter: { encounterId: "meadow_patrol", monsters: 2 },

    // E5 — Red vs. Blue chests (locked 2026-12-17, user):
    //   Red chests  hold run-only gear + consumables — wiped when the run ends (escape or wipe).
    //   Blue chests hold ONE rare permanent treasure that goes to the campaign inventory and is
    //   kept forever, even if the run ends by escape or a wipe.
    redChests: 2,                 // per floor
    blueChestFloors: [2, 5, 8],   // a Blue chest also appears on these floors
    // Run-only pool (ITEMS + the GEAR pieces that are NOT blue treasures) — never overlaps blueLoot.
    // E52 — the five Field-Kit consumables are appended (never inserted: block 25 pins index 3).
    redLootPool: [
      "healing_herb", "mana_tonic", "camp_ration",
      "viper_dagger", "ranger_vest", "silver_charm", "crimson_robe", "hunters_bow", "flame_brand",
      "viper_gall_antidote", "smelling_salts", "brass_lamp_oil", "silver_tipped_cartridge", "crystal_powder_charge",
      "oak_log", "amber_resin", "copper_ore", "rough_gem",
      "sinistral_crystal", "purified_ash", "blight_distillation", "sheol_salvage",
      "river_trout", "pale_carp"
    ],
    // One blue treasure per floor (index = floor - 1, clamped) — permanent campaign loot.
    blueLoot: [
      "knights_plate",
      "glacier_blade",
      "glacial_mail",
      "storm_staff",
      "volt_ring",
      "lion_crest",
      "sunlit_spear",
      "alchemist_flask",
      "valkyrie_halberd",
      "sinistral_sigil"
    ],

    // E5 — the run score (roadmap formula: floors cleared + chests + turns).
    // "turns" = battles won: every won battle is one turn of the descent.
    score: {
      floor: 100,   // per floor cleared (the floor's 'E' stairs reached)
      chest: 25,    // per chest opened (Red or Blue)
      battle: 10    // per battle won
    }
  };

  RPG.Data.CAVE_TABLES = CAVE_TABLES;
})((window.RPG = window.RPG || {}));
