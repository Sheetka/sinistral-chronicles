(function (RPG) {
  RPG.Data = RPG.Data || {};

  RPG.Data.STATUSES = {
    poison: {
      id: "poison",
      name: "Poison",
      short: "PSN",
      type: "debuff",
      defaultTurns: 3,
      color: "#c084fc",
      bg: "#3b0764",
      description: "Takes 10% max HP damage at the end of each turn."
    },
    stun: {
      id: "stun",
      name: "Stun",
      short: "STN",
      type: "debuff",
      defaultTurns: 1,
      color: "#fde047",
      bg: "#713f12",
      description: "Unable to act on the next turn."
    },
    atk_up: {
      id: "atk_up",
      name: "ATK Up",
      short: "ATK+",
      type: "buff",
      defaultTurns: 3,
      color: "#f87171",
      bg: "#7f1d1d",
      description: "Attack and Magic damage increased by 35%."
    },
    def_up: {
      id: "def_up",
      name: "DEF Up",
      short: "DEF+",
      type: "buff",
      defaultTurns: 3,
      color: "#60a5fa",
      bg: "#1e3a8a",
      description: "Incoming damage reduced by 30%."
    },
    phased: {
      id: "phased",
      name: "Phased",
      short: "PHZ",
      type: "buff",
      defaultTurns: 2,
      color: "#c084fc",
      bg: "#4c1d95",
      description: "Half-shifted into the noumenal: direct damage taken is reduced by 50%."
    },
    // E57 (F-13) — the three lore statuses join the pool with the 10-element chart
    // (GENERAL_BIBLE §5.7). Data only: the battle-engine consumers of tether_fray /
    // rot / audited land with E53 / E40.
    tether_fray: {
      id: "tether_fray",
      name: "Tether Fray",
      short: "FRY",
      type: "debuff",
      defaultTurns: 3,
      color: "#c084fc",
      bg: "#4c1d95",
      description: "Unanchored: takes 25% more phantom and holy damage and gains 30% more IP."
    },
    rot: {
      id: "rot",
      name: "Rot",
      short: "ROT",
      type: "debuff",
      defaultTurns: 3,
      color: "#a3e635",
      bg: "#365314",
      description: "Blighted: healing received is reduced by 50%."
    },
    audited: {
      id: "audited",
      name: "Audited",
      short: "AUD",
      type: "debuff",
      defaultTurns: 3,
      color: "#e7c26b",
      bg: "#4a3416",
      description: "Foundry target-lock: takes 25% more ballistic and physical damage."
    }
  };
})((window.RPG = window.RPG || {}));
