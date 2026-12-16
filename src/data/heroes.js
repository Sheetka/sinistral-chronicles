(function (RPG) {
  RPG.Data = RPG.Data || {};

  // 6 original recruitable heroes (4 active in battle + 2 in Reserve).
  RPG.Data.HEROES = {
    kael: {
      id: "kael",
      name: "Kael",
      role: "Vanguard",
      spriteKey: "hero_kael",
      archetype: "sword_shield",
      palette: { hair: "#dc2626", hairHi: "#f87171", cloak: "#1d4ed8", armor: "#e2e8f0", armorShade: "#94a3b8", accent: "#facc15" },
      baseStats: { maxHp: 128, maxMp: 32, atk: 24, def: 16, mag: 16, agi: 16 },
      growth: { maxHp: 18, maxMp: 5, atk: 4, def: 3, mag: 3, agi: 2 },
      weaknesses: [],
      resistances: ["fire"],
      learnset: [
        { level: 1, skillId: "spark_bolt" },
        { level: 1, skillId: "mend" },
        { level: 3, skillId: "valor_hymn" }
      ],
      defaultGear: {
        weapon: "flame_brand",
        armor: "knights_plate",
        accessory: "lion_crest"
      }
    },
    lyra: {
      id: "lyra",
      name: "Lyra",
      role: "Arcanist",
      spriteKey: "hero_lyra",
      archetype: "staff_mage",
      palette: { hair: "#16a34a", hairHi: "#4ade80", cloak: "#be123c", armor: "#f8fafc", armorShade: "#cbd5e1", accent: "#fde047" },
      baseStats: { maxHp: 102, maxMp: 54, atk: 14, def: 12, mag: 29, agi: 18 },
      growth: { maxHp: 13, maxMp: 9, atk: 2, def: 2, mag: 5, agi: 3 },
      weaknesses: [],
      resistances: ["ice"],
      learnset: [
        { level: 1, skillId: "frost_lance" },
        { level: 1, skillId: "volt_arc" },
        { level: 1, skillId: "mend" },
        { level: 2, skillId: "flame_wave" },
        { level: 4, skillId: "sanctuary" }
      ],
      defaultGear: {
        weapon: "storm_staff",
        armor: "crimson_robe",
        accessory: "silver_charm"
      }
    },
    torin: {
      id: "torin",
      name: "Torin",
      role: "Bruiser",
      spriteKey: "hero_torin",
      archetype: "heavy_blade",
      palette: { hair: "#eab308", hairHi: "#fef08a", cloak: "#15803d", armor: "#cbd5e1", armorShade: "#64748b", accent: "#f59e0b" },
      baseStats: { maxHp: 152, maxMp: 18, atk: 30, def: 20, mag: 10, agi: 12 },
      growth: { maxHp: 24, maxMp: 3, atk: 5, def: 4, mag: 1, agi: 2 },
      weaknesses: [],
      resistances: ["physical"],
      learnset: [
        { level: 1, skillId: "valor_hymn" },
        { level: 3, skillId: "iron_chant" }
      ],
      defaultGear: {
        weapon: "glacier_blade",
        armor: "glacial_mail",
        accessory: null
      }
    },
    vesper: {
      id: "vesper",
      name: "Vesper",
      role: "Tactician",
      spriteKey: "hero_vesper",
      archetype: "dual_dagger",
      palette: { hair: "#7c3aed", hairHi: "#c084fc", cloak: "#0f766e", armor: "#e2e8f0", armorShade: "#64748b", accent: "#38bdf8" },
      baseStats: { maxHp: 110, maxMp: 42, atk: 20, def: 13, mag: 22, agi: 24 },
      growth: { maxHp: 14, maxMp: 7, atk: 3, def: 2, mag: 4, agi: 4 },
      weaknesses: [],
      resistances: ["lightning"],
      learnset: [
        { level: 1, skillId: "toxic_mist" },
        { level: 1, skillId: "mend" },
        { level: 1, skillId: "iron_chant" },
        { level: 3, skillId: "blizzard" }
      ],
      defaultGear: {
        weapon: "viper_dagger",
        armor: "ranger_vest",
        accessory: "volt_ring"
      }
    },
    soren: {
      id: "soren",
      name: "Soren",
      role: "Sage Archer",
      spriteKey: "hero_soren",
      archetype: "archer",
      palette: { hair: "#2563eb", hairHi: "#93c5fd", cloak: "#0e7490", armor: "#e0f2fe", armorShade: "#7dd3fc", accent: "#facc15" },
      baseStats: { maxHp: 106, maxMp: 48, atk: 21, def: 13, mag: 25, agi: 23 },
      growth: { maxHp: 14, maxMp: 8, atk: 3, def: 2, mag: 4, agi: 4 },
      weaknesses: [],
      resistances: ["ice", "holy"],
      learnset: [
        { level: 1, skillId: "blizzard" },
        { level: 1, skillId: "sanctuary" },
        { level: 2, skillId: "volt_arc" }
      ],
      defaultGear: {
        weapon: "hunters_bow",
        armor: null,
        accessory: null
      }
    },
    bram: {
      id: "bram",
      name: "Bram",
      role: "Sentinel",
      spriteKey: "hero_bram",
      archetype: "spear_knight",
      palette: { hair: "#0284c7", hairHi: "#7dd3fc", cloak: "#991b1b", armor: "#cbd5e1", armorShade: "#475569", accent: "#f59e0b" },
      baseStats: { maxHp: 160, maxMp: 16, atk: 31, def: 22, mag: 9, agi: 11 },
      growth: { maxHp: 25, maxMp: 2, atk: 5, def: 4, mag: 1, agi: 1 },
      weaknesses: [],
      resistances: ["fire"],
      learnset: [
        { level: 1, skillId: "valor_hymn" }
      ],
      defaultGear: {
        weapon: "sunlit_spear",
        armor: null,
        accessory: null
      }
    }
  };
})((window.RPG = window.RPG || {}));
