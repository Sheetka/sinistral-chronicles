(function (RPG) {
  RPG.Data = RPG.Data || {};

  // Global Bag item catalog (accessible everywhere: Overworld, Instances, and Battle).
  // E8: gathering resources (category "resource") flow straight in from the Life Skill nodes.
  RPG.Data.ITEMS = {
    healing_herb: {
      id: "healing_herb",
      icon: "assets/icons/healing_herb.svg",
      name: "Healing Herb",
      price: 40,
      category: "consumable",
      color: "#4ade80",
      healHp: 55,
      description: "Restores 55 HP to all active party members outside battle.",
      icon: "assets/icons/healing_herb.svg"
    },
    mana_tonic: {
      id: "mana_tonic",
      icon: "assets/icons/mana_tonic.svg",
      name: "Mana Tonic",
      price: 45,
      category: "consumable",
      color: "#38bdf8",
      healMp: 20,
      description: "Restores 20 MP to all active party members outside battle.",
      icon: "assets/icons/mana_tonic.svg"
    },
    camp_ration: {
      id: "camp_ration",
      icon: "assets/icons/camp_ration.svg",
      name: "Traveler's Ration",
      price: 55,
      category: "consumable",
      color: "#fbbf24",
      healHp: 35,
      healMp: 10,
      description: "Hearty provisions for crossing wild overworld routes.",
      icon: "assets/icons/camp_ration.svg"
    },

    // --- E52 (F-04 · M-01 · D182–D183) — Sheol Field-Kit: battle-only consumables ---
    // The battle Field-Kit command spends one of these for the hero's turn; outside battle
    // Party.useBagItem skips them (no healHp / healMp), so they never fire from the Bag modal.
    // Sold by Maren the Provisioner (vendors.js) and dropped by Red chests (caveTables.js).
    viper_gall_antidote: {
      id: "viper_gall_antidote",
      icon: "assets/icons/viper_gall_antidote.svg",
      name: "Viper-Gall Antidote",
      price: 30,
      category: "consumable",
      color: "#a7f3d0",
      fieldKit: true,
      cures: "poison",
      description: "Field-Kit: cures Poison on one ally in battle.",
      icon: "assets/icons/viper_gall_antidote.svg"
    },
    smelling_salts: {
      id: "smelling_salts",
      icon: "assets/icons/smelling_salts.svg",
      name: "Smelling Salts",
      price: 35,
      category: "consumable",
      color: "#fde68a",
      fieldKit: true,
      cures: "stun",
      description: "Field-Kit: clears Stun on one ally in battle.",
      icon: "assets/icons/smelling_salts.svg"
    },
    brass_lamp_oil: {
      id: "brass_lamp_oil",
      icon: "assets/icons/brass_lamp_oil.svg",
      name: "Brass Lamp Oil",
      price: 120,
      category: "consumable",
      color: "#f59e0b",
      fieldKit: true,
      revivePct: 0.25,
      description: "Field-Kit: Tether Pull — revives one fallen hero at 25 % HP in battle.",
      icon: "assets/icons/brass_lamp_oil.svg"
    },
    silver_tipped_cartridge: {
      id: "silver_tipped_cartridge",
      icon: "assets/icons/silver_tipped_cartridge.svg",
      name: "Silver-Tipped Cartridge",
      price: 60,
      category: "consumable",
      color: "#e2e8f0",
      fieldKit: true,
      targetType: "enemy_single",
      element: "physical",
      damage: 60,
      ignoresPhased: true,
      description: "Field-Kit: fixed 60 damage to one foe — Phased cannot slip it.",
      icon: "assets/icons/silver_tipped_cartridge.svg"
    },
    crystal_powder_charge: {
      id: "crystal_powder_charge",
      icon: "assets/icons/crystal_powder_charge.svg",
      name: "Crystal-Powder Charge",
      price: 90,
      category: "consumable",
      color: "#fb923c",
      fieldKit: true,
      targetType: "enemy_all",
      element: "fire",
      damageAll: 45,
      description: "Field-Kit: fixed 45 damage to every foe.",
      icon: "assets/icons/crystal_powder_charge.svg"
    },

    // --- E8 Life Skills resources (category "resource"; not consumed yet) ---
    oak_log: {
      id: "oak_log",
      icon: "assets/icons/oak_log.svg",
      name: "Oak Log",
      price: 12,
      category: "resource",
      color: "#a16207",
      description: "Sturdy oak timber cut from the trees of Whispering Woods."
    },
    amber_resin: {
      id: "amber_resin",
      icon: "assets/icons/amber_resin.svg",
      name: "Amber Resin",
      price: 60,
      category: "resource",
      color: "#f59e0b",
      description: "A rare bead of golden resin — oak trees give it up only now and then."
    },
    copper_ore: {
      id: "copper_ore",
      icon: "assets/icons/copper_ore.svg",
      name: "Copper Ore",
      price: 18,
      category: "resource",
      color: "#c2703d",
      description: "Raw copper chipped from a vein inside the instances."
    },
    rough_gem: {
      id: "rough_gem",
      icon: "assets/icons/rough_gem.svg",
      name: "Rough Gem",
      price: 75,
      category: "resource",
      color: "#a78bfa",
      description: "An uncut gemstone hiding inside a copper vein."
    },
    sinistral_crystal: {
      id: "sinistral_crystal",
      icon: "assets/icons/sinistral_crystal.svg",
      name: "Sinistral Crystal",
      price: 150,
      category: "resource",
      color: "#38bdf8",
      description: "A humming pale-blue shard from the veins of Sinistral Peak."
    },
    river_trout: {
      id: "river_trout",
      icon: "assets/icons/river_trout.svg",
      name: "River Trout",
      price: 15,
      category: "resource",
      color: "#60a5fa",
      description: "A plump trout pulled from Elcid's cold river."
    },
    pale_carp: {
      id: "pale_carp",
      icon: "assets/icons/pale_carp.svg",
      name: "Pale Carp",
      price: 90,
      category: "resource",
      color: "#e2e8f0",
      description: "A rare ghost-pale carp that only bites in quiet water."
    },

    // --- E38 "Forge & Hearth" (D167–D169) — forged materials + hearth consumables ----
    // Made at the Elcid forge (src/data/recipes.js). Materials feed the +1 / +2 temper;
    // the consumables heal like the E26 ones (Party.useBagItem) — outside battle only.
    charcoal: {
      id: "charcoal",
      icon: "assets/icons/charcoal.svg",
      name: "Charcoal",
      price: 16,
      category: "material",
      color: "#334155",
      description: "Kiln-burnt oak. The forge burns hotter for it."
    },
    bronze_ingot: {
      id: "bronze_ingot",
      icon: "assets/icons/bronze_ingot.svg",
      name: "Bronze Ingot",
      price: 70,
      category: "material",
      color: "#c2703d",
      description: "Copper smelted down over charcoal. Feeds the +1 temper."
    },
    wrought_iron_bar: {
      id: "wrought_iron_bar",
      icon: "assets/icons/wrought_iron_bar.svg",
      name: "Wrought Iron Bar",
      price: 150,
      category: "material",
      color: "#94a3b8",
      description: "Bronze re-smelted around a Sinistral shard — it hums when struck."
    },
    crucible_steel_bar: {
      id: "crucible_steel_bar",
      icon: "assets/icons/crucible_steel_bar.svg",
      name: "Crucible Steel Bar",
      price: 320,
      category: "material",
      color: "#e2e8f0",
      description: "Wrought iron folded with charcoal until it rings. Feeds the +2 temper."
    },

    // --- Ticket 02 (D285, 2026-12-20) — combat-drop materials -------------------------
    // Awarded by enemy `resourceDrops` (src/data/enemies.js) at the victory roll in
    // BattleEngine._checkBattleEnd and deposited into IdleSync's resource pools.
    purified_ash: {
      id: "purified_ash",
      icon: "assets/icons/purified_ash.svg",
      name: "Purified Ash",
      price: 65,
      category: "material",
      color: "#cbd5e1",
      description: "Pale ash scrubbed clean of blight — the Wardens burn it in the road-lamps."
    },
    blight_distillation: {
      id: "blight_distillation",
      icon: "assets/icons/blight_distillation.svg",
      name: "Blight Distillation",
      price: 85,
      category: "material",
      color: "#84cc16",
      description: "A flask of thick, slow-moving blight drawn off a fallen husk."
    },
    sheol_salvage: {
      id: "sheol_salvage",
      icon: "assets/icons/sheol_salvage.svg",
      name: "Sheol Salvage",
      price: 110,
      category: "material",
      color: "#a8a29e",
      description: "Bent brass and set-bone fittings pried from something that walked out of Sheol."
    },
    smoked_trout: {
      id: "smoked_trout",
      name: "Smoked Trout",
      price: 60,
      category: "consumable",
      color: "#60a5fa",
      healHp: 30,
      healMp: 10,
      description: "Restores 30 HP and 10 MP to all active party members outside battle.",
      icon: "assets/icons/smoked_trout.svg"
    },
    salted_ration: {
      id: "salted_ration",
      icon: "assets/icons/salted_ration.svg",
      name: "Salted Ration",
      price: 110,
      category: "consumable",
      color: "#fbbf24",
      healHp: 60,
      healMp: 20,
      description: "Restores 60 HP and 20 MP to all active party members outside battle.",
      icon: "assets/icons/salted_ration.svg"
    },
    bitter_draught: {
      id: "bitter_draught",
      icon: "assets/icons/bitter_draught.svg",
      name: "Bitter Draught",
      price: 130,
      category: "consumable",
      color: "#fde68a",
      healMp: 45,
      description: "Restores 45 MP to all active party members outside battle.",
      icon: "assets/icons/bitter_draught.svg"
    },
    ether_tincture: {
      id: "ether_tincture",
      icon: "assets/icons/ether_tincture.svg",
      name: "Ether Tincture",
      price: 190,
      category: "consumable",
      color: "#38bdf8",
      healMp: 60,
      description: "Restores 60 MP to all active party members outside battle.",
      icon: "assets/icons/ether_tincture.svg"
    }
  };
})((window.RPG = window.RPG || {}));
