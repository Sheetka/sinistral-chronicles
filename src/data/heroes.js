(function (RPG) {
  RPG.Data = RPG.Data || {};

  // 6 heroes in the prototype roster (4 active in battle + 2 in Reserve).
  // Designed to expand seamlessly when overworld hero recruitment is added.
  RPG.Data.HEROES = {
    maxim: {
      id: "maxim",
      name: "Maxim",
      role: "Vanguard",
      spriteKey: "hero_maxim",
      palette: { hair: "#e11d48", cloak: "#2563eb", armor: "#e2e8f0", accent: "#facc15" },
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
    selan: {
      id: "selan",
      name: "Selan",
      role: "Arcanist",
      spriteKey: "hero_selan",
      palette: { hair: "#f472b6", cloak: "#be123c", armor: "#f8fafc", accent: "#fde047" },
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
    guy: {
      id: "guy",
      name: "Guy",
      role: "Bruiser",
      spriteKey: "hero_guy",
      palette: { hair: "#d97706", cloak: "#15803d", armor: "#94a3b8", accent: "#fbbf24" },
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
    tia: {
      id: "tia",
      name: "Tia",
      role: "Tactician",
      spriteKey: "hero_tia",
      palette: { hair: "#a855f7", cloak: "#0d9488", armor: "#f1f5f9", accent: "#38bdf8" },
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
    artea: {
      id: "artea",
      name: "Artea",
      role: "Sage Archer",
      spriteKey: "hero_artea",
      palette: { hair: "#22c55e", cloak: "#0369a1", armor: "#e0f2fe", accent: "#facc15" },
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
    dekar: {
      id: "dekar",
      name: "Dekar",
      role: "Sentinel",
      spriteKey: "hero_dekar",
      palette: { hair: "#38bdf8", cloak: "#991b1b", armor: "#cbd5e1", accent: "#f59e0b" },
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
    },
    lexis: {
      id: "lexis",
      name: "Lexis",
      role: "Alchemist",
      starter: false,
      spriteKey: "hero_lexis",
      palette: { hair: "#67e8f9", cloak: "#1e3a8a", armor: "#e2e8f0", accent: "#a855f7" },
      baseStats: { maxHp: 112, maxMp: 52, atk: 16, def: 13, mag: 27, agi: 19 },
      growth: { maxHp: 15, maxMp: 8, atk: 2, def: 2, mag: 5, agi: 3 },
      weaknesses: [],
      resistances: ["lightning", "ice"],
      learnset: [
        { level: 1, skillId: "toxic_mist" },
        { level: 1, skillId: "volt_arc" },
        { level: 1, skillId: "mend" },
        { level: 2, skillId: "iron_chant" },
        { level: 3, skillId: "sanctuary" }
      ],
      defaultGear: {
        weapon: "alchemist_flask",
        armor: "ranger_vest",
        accessory: null
      }
    },
    rhea: {
      id: "rhea",
      name: "Rhea",
      role: "Valkyrie",
      starter: false,
      spriteKey: "hero_rhea",
      palette: { hair: "#fde047", cloak: "#9a3412", armor: "#f8fafc", accent: "#38bdf8" },
      baseStats: { maxHp: 142, maxMp: 36, atk: 27, def: 18, mag: 21, agi: 17 },
      growth: { maxHp: 20, maxMp: 6, atk: 4, def: 3, mag: 4, agi: 2 },
      weaknesses: [],
      resistances: ["ice", "holy"],
      learnset: [
        { level: 1, skillId: "frost_lance" },
        { level: 1, skillId: "valor_hymn" },
        { level: 2, skillId: "blizzard" },
        { level: 3, skillId: "sanctuary" }
      ],
      defaultGear: {
        weapon: "valkyrie_halberd",
        armor: "glacial_mail",
        accessory: null
      }
    },
    kael: {
      id: "kael",
      name: "Kael",
      role: "Shadowblade",
      starter: false,
      spriteKey: "hero_kael",
      palette: { hair: "#c084fc", cloak: "#1e1b4b", armor: "#475569", accent: "#f43f5e" },
      baseStats: { maxHp: 124, maxMp: 34, atk: 31, def: 14, mag: 18, agi: 26 },
      growth: { maxHp: 17, maxMp: 5, atk: 5, def: 2, mag: 3, agi: 4 },
      weaknesses: [],
      resistances: ["fire"],
      learnset: [
        { level: 1, skillId: "spark_bolt" },
        { level: 1, skillId: "toxic_mist" },
        { level: 2, skillId: "flame_wave" }
      ],
      defaultGear: {
        weapon: "eclipse_katana",
        armor: null,
        accessory: "volt_ring"
      }
    }
  };
})((window.RPG = window.RPG || {}));
