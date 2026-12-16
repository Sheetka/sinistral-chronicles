(function (RPG) {
  RPG.Data = RPG.Data || {};

  RPG.Data.ELEMENTS = {
    physical: {
      id: "physical",
      name: "Physical",
      short: "PHY",
      color: "#cbd5e1",
      bg: "#334155"
    },
    fire: {
      id: "fire",
      name: "Fire",
      short: "FIR",
      color: "#fb923c",
      bg: "#7c2d12"
    },
    ice: {
      id: "ice",
      name: "Ice",
      short: "ICE",
      color: "#38bdf8",
      bg: "#0c4a6e"
    },
    lightning: {
      id: "lightning",
      name: "Lightning",
      short: "LTN",
      color: "#facc15",
      bg: "#713f12"
    },
    holy: {
      id: "holy",
      name: "Holy",
      short: "HLY",
      color: "#fde68a",
      bg: "#422006"
    },
    // --- COMPANION MONSTER ELEMENTS ---
    // NOTE: elements are labels only right now. All affinity logic lives in
    // ELEMENT_MULTIPLIERS + Formulas.getElementAffinity so a full type chart
    // can be dropped in later without touching skill/monster data.
    water: {
      id: "water",
      name: "Water",
      short: "WTR",
      color: "#60a5fa",
      bg: "#1e3a8a"
    },
    phantom: {
      id: "phantom",
      name: "Phantom",
      short: "PHN",
      color: "#c084fc",
      bg: "#4c1d95"
    }
  };

  RPG.Data.ELEMENT_MULTIPLIERS = {
    weak: 1.5,
    normal: 1.0,
    resist: 0.5
  };
})((window.RPG = window.RPG || {}));
