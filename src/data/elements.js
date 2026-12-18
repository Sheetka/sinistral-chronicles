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
    // E57 (D178) — the 10-element chart (GENERAL_BIBLE §5.7): material (physical ·
    // ballistic), natural (fire · ice · lightning · water · earth), metaphysical
    // (blight · holy · phantom).
    ballistic: {
      id: "ballistic",
      name: "Ballistic",
      short: "BAL",
      color: "#e7c26b",
      bg: "#4a3416"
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
    // E57: the affinity chart is live — every element id below is read by
    // Formulas.getElementAffinity against a unit's weaknesses / resistances /
    // immunities / absorbs lists.
    water: {
      id: "water",
      name: "Water",
      short: "WTR",
      color: "#60a5fa",
      bg: "#1e3a8a"
    },
    earth: {
      id: "earth",
      name: "Earth",
      short: "ERT",
      color: "#b08968",
      bg: "#3e2723"
    },
    blight: {
      id: "blight",
      name: "Blight",
      short: "BLT",
      color: "#a3e635",
      bg: "#365314"
    },
    phantom: {
      id: "phantom",
      name: "Phantom",
      short: "PHN",
      color: "#c084fc",
      bg: "#4c1d95"
    }
  };

  // E57 affinity tiers (GENERAL_BIBLE §5.7): weak 1.5x · normal 1.0x · resist 0.5x ·
  // immune 0.0x (elites / bosses) · absorb -0.5x (Phase 2 bosses / cursed gimmicks — the
  // hit is swallowed and heals the target for |multiplier| x raw). `holy` stays
  // universally unresistable (formulas.js getElementAffinity).
  RPG.Data.ELEMENT_MULTIPLIERS = {
    weak: 1.5,
    normal: 1.0,
    resist: 0.5,
    immune: 0.0,
    absorb: -0.5
  };
})((window.RPG = window.RPG || {}));
