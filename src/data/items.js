(function (RPG) {
  RPG.Data = RPG.Data || {};

  // Global Bag item catalog (accessible everywhere: Overworld, Instances, and Battle).
  // E8: gathering resources (category "resource") flow straight in from the Life Skill nodes.
  RPG.Data.ITEMS = {
    healing_herb: {
      id: "healing_herb",
      name: "Healing Herb",
      price: 40,
      category: "consumable",
      color: "#4ade80",
      healHp: 55,
      description: "Restores 55 HP to all active party members outside battle."
    },
    mana_tonic: {
      id: "mana_tonic",
      name: "Mana Tonic",
      price: 45,
      category: "consumable",
      color: "#38bdf8",
      healMp: 20,
      description: "Restores 20 MP to all active party members outside battle."
    },
    camp_ration: {
      id: "camp_ration",
      name: "Traveler's Ration",
      price: 55,
      category: "consumable",
      color: "#fbbf24",
      healHp: 35,
      healMp: 10,
      description: "Hearty provisions for crossing wild overworld routes."
    },

    // --- E8 Life Skills resources (category "resource"; not consumed yet) ---
    oak_log: {
      id: "oak_log",
      name: "Oak Log",
      price: 12,
      category: "resource",
      color: "#a16207",
      description: "Sturdy oak timber cut from the trees of Whispering Woods."
    },
    amber_resin: {
      id: "amber_resin",
      name: "Amber Resin",
      price: 60,
      category: "resource",
      color: "#f59e0b",
      description: "A rare bead of golden resin — oak trees give it up only now and then."
    },
    copper_ore: {
      id: "copper_ore",
      name: "Copper Ore",
      price: 18,
      category: "resource",
      color: "#c2703d",
      description: "Raw copper chipped from a vein inside the instances."
    },
    rough_gem: {
      id: "rough_gem",
      name: "Rough Gem",
      price: 75,
      category: "resource",
      color: "#a78bfa",
      description: "An uncut gemstone hiding inside a copper vein."
    },
    sinistral_crystal: {
      id: "sinistral_crystal",
      name: "Sinistral Crystal",
      price: 150,
      category: "resource",
      color: "#38bdf8",
      description: "A humming pale-blue shard from the veins of Sinistral Peak."
    },
    river_trout: {
      id: "river_trout",
      name: "River Trout",
      price: 15,
      category: "resource",
      color: "#60a5fa",
      description: "A plump trout pulled from Elcid's cold river."
    },
    pale_carp: {
      id: "pale_carp",
      name: "Pale Carp",
      price: 90,
      category: "resource",
      color: "#e2e8f0",
      description: "A rare ghost-pale carp that only bites in quiet water."
    }
  };
})((window.RPG = window.RPG || {}));
