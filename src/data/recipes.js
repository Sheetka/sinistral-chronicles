(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E38 "Forge & Hearth" (D167–D169) — the forge's recipe book + the temper rules.
  // Pure data: no DOM, no canvas, no timers.
  //
  //   RECIPES — one row per forge recipe (object keyed by the row's stable id):
  //     id           stable key — stored in partyState.stats.recipesCrafted
  //     name         the row's title in the Forge window
  //     tier         1 Hearth · 2 Bronze · 3 Steel (see RECIPE_TIERS — the forge's ordering)
  //     inputs       [{ id, qty }] — ITEMS ids drawn from the Global Bag
  //     output       { id, qty }   — an ITEMS id that lands back in the Global Bag
  //     gold         gold fee paid to the forge (Party.spendGold — crafting never pays out)
  //     description  one-line flavour / what the item is for
  //
  //   CRAFT_RULES — D169: the temper rules for a gear INSTANCE (+1 / +2, stored on the
  //   instance as `level`). Each level adds UPGRADE_PCT of the piece's base stats
  //   (rounded, never less than +1 per stat); UPGRADE_TIERS[n] is what reaching level n
  //   costs — a gold fee = ceil(gear price × goldPct) + the listed ingots from the bag.
  //
  // D167 (user, 2026-12-18): E38 opens with the CONSUMABLES + the metal path
  // (Bronze → Iron → Steel). The wood / cloth gear tiers stay for a later epic.
  // Every price here sells at the D43 50 % floor for LESS than its inputs are worth,
  // so crafting is a sink, never a money loop.
  var RECIPES = {
    // --- Tier 1 · Hearth: charcoal + the kitchen ------------------------------------
    charcoal: {
      id: "charcoal",
      name: "Charcoal",
      tier: 1,
      inputs: [{ id: "oak_log", qty: 2 }],
      output: { id: "charcoal", qty: 2 },
      gold: 4,
      description: "Kiln-burnt oak — the forge's fuel for the hotter smelts."
    },
    smoked_trout: {
      id: "smoked_trout",
      name: "Smoked Trout",
      tier: 1,
      inputs: [{ id: "river_trout", qty: 1 }, { id: "oak_log", qty: 1 }],
      output: { id: "smoked_trout", qty: 1 },
      gold: 8,
      description: "River trout smoked over oak. A cheap meal that mends the whole party."
    },
    bitter_draught: {
      id: "bitter_draught",
      name: "Bitter Draught",
      tier: 1,
      inputs: [{ id: "pale_carp", qty: 1 }, { id: "oak_log", qty: 1 }],
      output: { id: "bitter_draught", qty: 1 },
      gold: 15,
      description: "A pale carp boiled down to a tonic the tongue hates and the mind thanks."
    },

    // --- Tier 2 · Bronze: the first smelt + the resin kitchen ------------------------
    bronze_ingot: {
      id: "bronze_ingot",
      name: "Bronze Ingot",
      tier: 2,
      inputs: [{ id: "copper_ore", qty: 3 }, { id: "charcoal", qty: 1 }],
      output: { id: "bronze_ingot", qty: 1 },
      gold: 18,
      description: "Copper smelted down over charcoal. Feeds the +1 temper."
    },
    salted_ration: {
      id: "salted_ration",
      name: "Salted Ration",
      tier: 2,
      inputs: [{ id: "river_trout", qty: 2 }, { id: "amber_resin", qty: 1 }],
      output: { id: "salted_ration", qty: 1 },
      gold: 18,
      description: "Trout packed in amber resin-salt — it keeps, and it mends deep."
    },
    ether_tincture: {
      id: "ether_tincture",
      name: "Ether Tincture",
      tier: 2,
      inputs: [{ id: "sinistral_crystal", qty: 1 }, { id: "river_trout", qty: 1 }],
      output: { id: "ether_tincture", qty: 1 },
      gold: 20,
      description: "A Sinistral shard steeped in trout broth. Restores a deep well of MP."
    },

    // --- Tier 3 · Steel: wrought iron, then the crucible -----------------------------
    wrought_iron_bar: {
      id: "wrought_iron_bar",
      name: "Wrought Iron Bar",
      tier: 3,
      inputs: [{ id: "bronze_ingot", qty: 1 }, { id: "sinistral_crystal", qty: 1 }, { id: "charcoal", qty: 1 }],
      output: { id: "wrought_iron_bar", qty: 1 },
      gold: 35,
      description: "Bronze re-smelted around a Sinistral shard — it hums when struck."
    },
    crucible_steel_bar: {
      id: "crucible_steel_bar",
      name: "Crucible Steel Bar",
      tier: 3,
      inputs: [{ id: "wrought_iron_bar", qty: 2 }, { id: "charcoal", qty: 2 }],
      output: { id: "crucible_steel_bar", qty: 1 },
      gold: 60,
      description: "Wrought iron folded with charcoal until it rings. Feeds the +2 temper."
    },

    // --- T0081: the Bronze Plate tier-1 per-slot set (forge) -----------------
    // Gear-output recipes: crafting.js routes an output id that lives in
    // RPG.Data.GEAR through Party.addGearToInventory instead of the bag.
    plate_t1_head: {
      id: "plate_t1_head",
      name: "Bronze Helm",
      tier: 2,
      inputs: [{ id: "bronze_ingot", qty: 2 }, { id: "charcoal", qty: 1 }],
      output: { id: "plate_t1_head", qty: 1 },
      gold: 20,
      description: "Hammered bronze casque — the first plate a warden wears."
    },
    plate_t1_chest: {
      id: "plate_t1_chest",
      name: "Bronze Cuirass",
      tier: 2,
      inputs: [{ id: "bronze_ingot", qty: 3 }, { id: "charcoal", qty: 1 }],
      output: { id: "plate_t1_chest", qty: 1 },
      gold: 32,
      description: "The bronze breastplate — heavy, honest, dent-resistant."
    },
    plate_t1_legs: {
      id: "plate_t1_legs",
      name: "Bronze Greaves",
      tier: 2,
      inputs: [{ id: "bronze_ingot", qty: 2 }, { id: "charcoal", qty: 1 }],
      output: { id: "plate_t1_legs", qty: 1 },
      gold: 24,
      description: "Leg guards that turn a low cut. Knees included."
    },
    plate_t1_boots: {
      id: "plate_t1_boots",
      name: "Bronze Sabatons",
      tier: 2,
      inputs: [{ id: "bronze_ingot", qty: 2 }],
      output: { id: "plate_t1_boots", qty: 1 },
      gold: 18,
      description: "Articulated bronze boots. Heavy steps, whole shins."
    },
    plate_t1_hands: {
      id: "plate_t1_hands",
      name: "Bronze Gauntlets",
      tier: 2,
      inputs: [{ id: "bronze_ingot", qty: 1 }, { id: "amber_resin", qty: 1 }],
      output: { id: "plate_t1_hands", qty: 1 },
      gold: 16,
      description: "Bronze plates over an amber-resin grip."
    },
    plate_t1_cloak: {
      id: "plate_t1_cloak",
      name: "Bronze Cloak",
      tier: 2,
      inputs: [{ id: "bronze_ingot", qty: 1 }, { id: "amber_resin", qty: 2 }],
      output: { id: "plate_t1_cloak", qty: 1 },
      gold: 16,
      description: "A mantle with a bronze clasp — parade wear that still bites back."
    },

    // --- F0005: Iron Plate tier-2 per-slot set (forge) ------------------------
    plate_t2_head: {
      id: "plate_t2_head",
      name: "Iron Helm",
      tier: 3,
      inputs: [{ id: "wrought_iron_bar", qty: 2 }, { id: "charcoal", qty: 1 }],
      output: { id: "plate_t2_head", qty: 1 },
      gold: 35,
      description: "Hammered iron casque — the second tier a warden wears."
    },
    plate_t2_chest: {
      id: "plate_t2_chest",
      name: "Iron Cuirass",
      tier: 3,
      inputs: [{ id: "wrought_iron_bar", qty: 3 }, { id: "charcoal", qty: 1 }],
      output: { id: "plate_t2_chest", qty: 1 },
      gold: 55,
      description: "The iron breastplate — heavy, honest, dent-resistant."
    },
    plate_t2_legs: {
      id: "plate_t2_legs",
      name: "Iron Greaves",
      tier: 3,
      inputs: [{ id: "wrought_iron_bar", qty: 2 }, { id: "charcoal", qty: 1 }],
      output: { id: "plate_t2_legs", qty: 1 },
      gold: 40,
      description: "Iron leg guards that turn a low cut. Knees included."
    },
    plate_t2_boots: {
      id: "plate_t2_boots",
      name: "Iron Sabatons",
      tier: 3,
      inputs: [{ id: "wrought_iron_bar", qty: 2 }],
      output: { id: "plate_t2_boots", qty: 1 },
      gold: 30,
      description: "Articulated iron boots. Heavy steps, whole shins."
    },
    plate_t2_hands: {
      id: "plate_t2_hands",
      name: "Iron Gauntlets",
      tier: 3,
      inputs: [{ id: "wrought_iron_bar", qty: 1 }, { id: "amber_resin", qty: 1 }],
      output: { id: "plate_t2_hands", qty: 1 },
      gold: 28,
      description: "Iron plates over an amber-resin grip."
    },
    plate_t2_cloak: {
      id: "plate_t2_cloak",
      name: "Iron Cloak",
      tier: 3,
      inputs: [{ id: "wrought_iron_bar", qty: 1 }, { id: "amber_resin", qty: 2 }],
      output: { id: "plate_t2_cloak", qty: 1 },
      gold: 28,
      description: "A mantle with an iron clasp — parade wear that still bites back."
    },

    // --- F0005: Steel Plate tier-3 per-slot set (forge) -------------------------
    plate_t3_head: {
      id: "plate_t3_head",
      name: "Steel Helm",
      tier: 3,
      inputs: [{ id: "crucible_steel_bar", qty: 2 }, { id: "charcoal", qty: 1 }],
      output: { id: "plate_t3_head", qty: 1 },
      gold: 60,
      description: "Polished steel casque — the third tier a warden wears."
    },
    plate_t3_chest: {
      id: "plate_t3_chest",
      name: "Steel Cuirass",
      tier: 3,
      inputs: [{ id: "crucible_steel_bar", qty: 3 }, { id: "charcoal", qty: 1 }],
      output: { id: "plate_t3_chest", qty: 1 },
      gold: 95,
      description: "The steel breastplate — heavy, honest, dent-resistant."
    },
    plate_t3_legs: {
      id: "plate_t3_legs",
      name: "Steel Greaves",
      tier: 3,
      inputs: [{ id: "crucible_steel_bar", qty: 2 }, { id: "charcoal", qty: 1 }],
      output: { id: "plate_t3_legs", qty: 1 },
      gold: 70,
      description: "Steel leg guards that turn a low cut. Knees included."
    },
    plate_t3_boots: {
      id: "plate_t3_boots",
      name: "Steel Sabatons",
      tier: 3,
      inputs: [{ id: "crucible_steel_bar", qty: 2 }],
      output: { id: "plate_t3_boots", qty: 1 },
      gold: 55,
      description: "Polished steel boots. Heavy steps, whole shins."
    },
    plate_t3_hands: {
      id: "plate_t3_hands",
      name: "Steel Gauntlets",
      tier: 3,
      inputs: [{ id: "crucible_steel_bar", qty: 1 }, { id: "amber_resin", qty: 1 }],
      output: { id: "plate_t3_hands", qty: 1 },
      gold: 50,
      description: "Steel plates over an amber-resin grip."
    },
    plate_t3_cloak: {
      id: "plate_t3_cloak",
      name: "Steel Cloak",
      tier: 3,
      inputs: [{ id: "crucible_steel_bar", qty: 1 }, { id: "amber_resin", qty: 2 }],
      output: { id: "plate_t3_cloak", qty: 1 },
      gold: 50,
      description: "A mantle with a steel clasp — parade wear that still bites back."
    }
  };

  var RECIPE_TIERS = { 1: "Hearth", 2: "Bronze", 3: "Steel" };

  // D169 — the temper chain: +1 costs a Bronze Ingot, +2 costs a Crucible Steel Bar;
  // the gold fee is a slice of the piece's own price (25 % / 50 %, rounded up).
  var CRAFT_RULES = {
    MAX_UPGRADE: 2,
    UPGRADE_PCT: 0.2,
    UPGRADE_TIERS: [
      null,
      { goldPct: 0.25, inputs: [{ id: "bronze_ingot", qty: 1 }] },
      { goldPct: 0.5, inputs: [{ id: "crucible_steel_bar", qty: 1 }] }
    ]
  };

  RPG.Data.RECIPES = RECIPES;
  RPG.Data.RECIPE_TIERS = RECIPE_TIERS;
  RPG.Data.CRAFT_RULES = CRAFT_RULES;
})((window.RPG = window.RPG || {}));
