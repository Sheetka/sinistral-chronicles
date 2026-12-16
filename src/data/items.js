(function (RPG) {
  RPG.Data = RPG.Data || {};

  // Global Bag item catalog (accessible everywhere: Overworld, Instances, and Battle).
  // Gathering resources and skill-based items will plug directly into this catalog next patch.
  RPG.Data.ITEMS = {
    healing_herb: {
      id: "healing_herb",
      name: "Healing Herb",
      category: "consumable",
      color: "#4ade80",
      healHp: 55,
      description: "Restores 55 HP to all active party members outside battle."
    },
    mana_tonic: {
      id: "mana_tonic",
      name: "Mana Tonic",
      category: "consumable",
      color: "#38bdf8",
      healMp: 20,
      description: "Restores 20 MP to all active party members outside battle."
    },
    camp_ration: {
      id: "camp_ration",
      name: "Traveler's Ration",
      category: "consumable",
      color: "#fbbf24",
      healHp: 35,
      healMp: 10,
      description: "Hearty provisions for crossing wild overworld routes."
    }
  };
})((window.RPG = window.RPG || {}));
