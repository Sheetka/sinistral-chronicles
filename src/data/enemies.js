(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E53 (M-02, D187) — `ai` picks the enemy's action policy in battleEngine._chooseEnemyAction
  // (an absent `ai` is "instinctive"): instinctive = the old skillChance roll · predatory =
  // lowest-HP% / Phased hunter · inquisitorial = buff-stack + caster punisher · boss_cycle =
  // the scripted `bossCycle` posture list (ignores skillChance).
  RPG.Data.ENEMIES = {
    emerald_slime: {
      id: "emerald_slime",
      name: "Blighted Carrion",
      spriteKey: "enemy_slime",
      monsterId: "blighted_carrion",
      ai: "instinctive",
      catchable: true,
      level: 1,
      stats: { maxHp: 95, atk: 24, def: 10, mag: 18, agi: 13 },
      weaknesses: ["fire", "holy"],
      resistances: ["blight", "water"],
      exp: 35,
      skills: ["enemy_acid_spit"],
      skillChance: 0.45
    },
    goblin_raider: {
      id: "goblin_raider",
      name: "Skeletal Revenant",
      spriteKey: "enemy_goblin",
      monsterId: "skeletal_revenant",
      ai: "inquisitorial",
      catchable: true,
      level: 2,
      stats: { maxHp: 115, atk: 29, def: 13, mag: 12, agi: 17 },
      weaknesses: ["holy", "lightning"],
      resistances: ["ballistic"],
      exp: 42,
      skills: ["enemy_warcry", "enemy_rot_edict"],
      skillChance: 0.3
    },
    frost_golem: {
      id: "frost_golem",
      name: "Ossuary Behemoth",
      spriteKey: "enemy_golem",
      monsterId: "ossuary_behemoth",
      ai: "instinctive",
      catchable: false,
      level: 3,
      stats: { maxHp: 190, atk: 34, def: 18, mag: 28, agi: 10 },
      weaknesses: ["fire", "lightning"],
      resistances: ["physical", "ice"],
      immunities: ["blight"],
      exp: 75,
      skills: ["enemy_frost_breath"],
      skillChance: 0.5
    },
    volt_drake: {
      id: "volt_drake",
      name: "Blightwing Wraith",
      spriteKey: "enemy_drake",
      monsterId: "blightwing_wraith",
      ai: "predatory",
      catchable: true,
      level: 3,
      stats: { maxHp: 155, atk: 33, def: 14, mag: 26, agi: 21 },
      weaknesses: ["ice", "ballistic"],
      resistances: ["lightning", "earth"],
      exp: 70,
      skills: ["enemy_thunder_claw"],
      skillChance: 0.5
    },
    sinistral_warden: {
      id: "sinistral_warden",
      name: "Hollow Sovereign",
      spriteKey: "enemy_sinistral",
      monsterId: "hollow_sovereign",
      ai: "boss_cycle",
      bossCycle: ["enemy_gather_tether", "enemy_false_intent_strike", "enemy_dark_flare"],
      catchable: false,
      isBoss: true,
      level: 5,
      stats: { maxHp: 420, atk: 42, def: 20, mag: 36, agi: 19 },
      weaknesses: ["holy", "ice"],
      resistances: ["fire", "physical"],
      absorbs: ["blight"],
      exp: 180,
      skills: ["enemy_dark_flare", "enemy_thunder_claw", "enemy_warcry"],
      skillChance: 0.65
    }
  };

  RPG.Data.ENCOUNTERS = [
    {
      id: "meadow_patrol",
      name: "1. Moorland Dead",
      subtitle: "Undead vanguard — test Fire & Lightning weaknesses and Blight",
      theme: "meadow",
      enemies: ["emerald_slime", "goblin_raider", "emerald_slime"],
      lootGearId: "hunters_bow"
    },
    {
      id: "frost_cavern",
      name: "2. Frozen Ossuary",
      subtitle: "Crypt horrors — Frost AoE, Stun threats, and armored bone",
      theme: "cavern",
      enemies: ["volt_drake", "frost_golem", "goblin_raider"],
      lootGearId: "glacial_mail"
    },
    {
      id: "sinistral_throne",
      name: "3. Hollow Sovereign (Boss)",
      subtitle: "Sinistral dread-lord — coordinate IP strikes, wards & healing",
      theme: "shrine",
      enemies: ["emerald_slime", "sinistral_warden", "volt_drake"],
      lootGearId: "sinistral_sigil"
    }
  ];
})((window.RPG = window.RPG || {}));
