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
    }
  };

  RPG.Data.ENCOUNTERS = [
    {
      id: "meadow_patrol",
      name: "1. Meadow Patrol",
      subtitle: "Starter skirmish — test Fire & Lightning weaknesses and Poison",
      theme: "meadow",
      enemies: ["emerald_slime", "goblin_raider", "emerald_slime"],
      lootGearId: "hunters_bow"
    },
    {
      id: "frost_cavern",
      name: "2. Frost Cavern",
      subtitle: "Mid-tier tactical fight — Ice AoE, Stun threats, and tanky resists",
      theme: "cavern",
      enemies: ["volt_drake", "frost_golem", "goblin_raider"],
      lootGearId: "glacial_mail"
    },
    {
      id: "sinistral_throne",
      name: "3. Sinistral Vanguard (Boss)",
      subtitle: "Boss encounter — charge IP gauges and coordinate buffs & heals",
      theme: "shrine",
      enemies: ["emerald_slime", "sinistral_warden", "volt_drake"],
      lootGearId: "sinistral_sigil"
    }
  ];
})((window.RPG = window.RPG || {}));
