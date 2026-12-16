(function (RPG) {
  RPG.Data = RPG.Data || {};

  RPG.Data.ENEMIES = {
    emerald_slime: {
      id: "emerald_slime",
      name: "Venom Slime",
      spriteKey: "enemy_slime",
      level: 1,
      stats: { maxHp: 95, atk: 24, def: 10, mag: 18, agi: 13 },
      weaknesses: ["fire"],
      resistances: ["ice"],
      exp: 35,
      skills: ["enemy_acid_spit"],
      skillChance: 0.45
    },
    goblin_raider: {
      id: "goblin_raider",
      name: "Goblin Raider",
      spriteKey: "enemy_goblin",
      level: 2,
      stats: { maxHp: 115, atk: 29, def: 13, mag: 12, agi: 17 },
      weaknesses: ["lightning"],
      resistances: [],
      exp: 42,
      skills: ["enemy_warcry"],
      skillChance: 0.3
    },
    frost_golem: {
      id: "frost_golem",
      name: "Frost Golem",
      spriteKey: "enemy_golem",
      level: 3,
      stats: { maxHp: 190, atk: 34, def: 18, mag: 28, agi: 10 },
      weaknesses: ["fire", "lightning"],
      resistances: ["ice", "physical"],
      exp: 75,
      skills: ["enemy_frost_breath"],
      skillChance: 0.5
    },
    volt_drake: {
      id: "volt_drake",
      name: "Storm Drake",
      spriteKey: "enemy_drake",
      level: 3,
      stats: { maxHp: 155, atk: 33, def: 14, mag: 26, agi: 21 },
      weaknesses: ["ice"],
      resistances: ["lightning"],
      exp: 70,
      skills: ["enemy_thunder_claw"],
      skillChance: 0.5
    },
    sinistral_warden: {
      id: "sinistral_warden",
      name: "Gades Shade",
      spriteKey: "enemy_sinistral",
      isBoss: true,
      level: 5,
      stats: { maxHp: 420, atk: 42, def: 20, mag: 36, agi: 19 },
      weaknesses: ["ice", "holy"],
      resistances: ["fire"],
      exp: 180,
      skills: ["enemy_dark_flare", "enemy_thunder_claw", "enemy_warcry"],
      skillChance: 0.65
    },
    wandering_lexis: {
      id: "wandering_lexis",
      name: "Lexis (Wanderer)",
      spriteKey: "rival_lexis",
      palette: { hair: "#67e8f9", cloak: "#1e3a8a", armor: "#e2e8f0", accent: "#a855f7" },
      level: 2,
      isRecruitable: true,
      recruitHeroId: "lexis",
      fallbackEnemyId: "emerald_slime",
      recruitBaseChance: 0.3,
      recruitQuote: "Prove your tactics, and my alchemy is yours!",
      stats: { maxHp: 125, atk: 24, def: 12, mag: 24, agi: 18 },
      weaknesses: ["fire"],
      resistances: ["lightning"],
      exp: 55,
      skills: ["enemy_acid_spit", "enemy_thunder_claw"],
      skillChance: 0.45
    },
    wandering_rhea: {
      id: "wandering_rhea",
      name: "Rhea (Valkyrie)",
      spriteKey: "rival_rhea",
      palette: { hair: "#fde047", cloak: "#9a3412", armor: "#f8fafc", accent: "#38bdf8" },
      level: 3,
      isRecruitable: true,
      recruitHeroId: "rhea",
      fallbackEnemyId: "goblin_raider",
      recruitBaseChance: 0.25,
      recruitQuote: "Show me valor worthy of the northern shrine!",
      stats: { maxHp: 170, atk: 32, def: 15, mag: 24, agi: 17 },
      weaknesses: ["fire", "lightning"],
      resistances: ["ice"],
      exp: 85,
      skills: ["enemy_frost_breath", "enemy_warcry"],
      skillChance: 0.45
    },
    wandering_kael: {
      id: "wandering_kael",
      name: "Kael (Shadowblade)",
      spriteKey: "rival_kael",
      palette: { hair: "#c084fc", cloak: "#1e1b4b", armor: "#475569", accent: "#f43f5e" },
      level: 4,
      isRecruitable: true,
      recruitHeroId: "kael",
      fallbackEnemyId: "emerald_slime",
      recruitBaseChance: 0.22,
      recruitQuote: "Break the Sinistral's spell and I'll join your banner.",
      stats: { maxHp: 210, atk: 36, def: 15, mag: 22, agi: 23 },
      weaknesses: ["ice", "holy"],
      resistances: ["fire"],
      exp: 110,
      skills: ["enemy_thunder_claw", "enemy_warcry"],
      skillChance: 0.5
    }
  };

  RPG.Data.ENCOUNTERS = [
    {
      id: "meadow_patrol",
      name: "1. Meadow Patrol",
      subtitle: "Starter skirmish — weaken Lexis to Recruit, test Fire & Lightning",
      theme: "meadow",
      enemies: ["emerald_slime", "goblin_raider", "wandering_lexis"],
      lootGearId: "hunters_bow"
    },
    {
      id: "frost_cavern",
      name: "2. Frost Cavern",
      subtitle: "Mid-tier tactical fight — Ice AoE, Stun threats, and recruitable Rhea",
      theme: "cavern",
      enemies: ["volt_drake", "frost_golem", "wandering_rhea"],
      lootGearId: "glacial_mail"
    },
    {
      id: "sinistral_throne",
      name: "3. Sinistral Vanguard (Boss)",
      subtitle: "Boss encounter — charge IP gauges, recruit Kael, and topple Gades Shade",
      theme: "shrine",
      enemies: ["wandering_kael", "sinistral_warden", "volt_drake"],
      lootGearId: "sinistral_sigil"
    }
  ];
})((window.RPG = window.RPG || {}));
