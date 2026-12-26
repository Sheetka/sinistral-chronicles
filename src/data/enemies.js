(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E53 (M-02, D187) — `ai` picks the enemy's action policy in battleEngine._chooseEnemyAction
  // (an absent `ai` is "instinctive"): instinctive = the old skillChance roll · predatory =
  // lowest-HP% / Phased hunter · inquisitorial = buff-stack + caster punisher · boss_cycle =
  // the scripted `bossCycle` posture list (ignores skillChance).
  RPG.Data.ENEMIES = {
    emerald_slime: {
      id: "emerald_slime",
      name: "Severed Husk",
      spriteKey: "enemy_slime",
      monsterId: "blighted_carrion",
      ai: "instinctive",
      catchable: true,
      level: 1,
      stats: { maxHp: 95, str: 24, armour: 10, int: 18, dex: 13 },
      weaknesses: ["fire", "holy"],
      resistances: ["blight", "water"],
      exp: 35,
      skills: ["enemy_acid_spit"],
      skillChance: 0.45,
      examine: "A wet bundle of cut-off remains from the Whispering Woods. It still walks the path its owner meant to take.",
      resourceDrops: [
        { id: "oak_log", min: 1, max: 2, chance: 0.55 },
        { id: "amber_resin", min: 1, max: 1, chance: 0.15 }
      ]
    },
    goblin_raider: {
      id: "goblin_raider",
      name: "Unclaimed Frame",
      spriteKey: "enemy_goblin",
      monsterId: "skeletal_revenant",
      ai: "inquisitorial",
      catchable: true,
      level: 2,
      stats: { maxHp: 115, str: 29, armour: 13, int: 12, dex: 17 },
      weaknesses: ["holy", "lightning"],
      resistances: ["ballistic"],
      exp: 42,
      skills: ["enemy_warcry", "enemy_rot_edict"],
      skillChance: 0.3,
      examine: "A frame of bone no ledger ever claimed, still climbing the Sinistral Peak foothills.",
      resourceDrops: [
        { id: "copper_ore", min: 1, max: 2, chance: 0.55 },
        { id: "sheol_salvage", min: 1, max: 1, chance: 0.12 }
      ]
    },
    frost_golem: {
      id: "frost_golem",
      name: "Calcified Choir",
      spriteKey: "enemy_golem",
      monsterId: "ossuary_behemoth",
      ai: "instinctive",
      catchable: false,
      level: 3,
      stats: { maxHp: 190, str: 34, armour: 18, int: 28, dex: 10 },
      weaknesses: ["fire", "lightning"],
      resistances: ["physical", "ice"],
      immunities: ["blight"],
      exp: 75,
      skills: ["enemy_frost_breath"],
      skillChance: 0.5,
      examine: "A column of ossuary bone whose hum reads as a fractured chorale. The Choir calls it calcified.",
      resourceDrops: [
        { id: "purified_ash", min: 1, max: 2, chance: 0.5 },
        { id: "sinistral_crystal", min: 1, max: 1, chance: 0.15 }
      ]
    },
    volt_drake: {
      id: "volt_drake",
      name: "Torn Cherub",
      spriteKey: "enemy_drake",
      monsterId: "blightwing_wraith",
      ai: "predatory",
      catchable: true,
      level: 3,
      stats: { maxHp: 155, str: 33, armour: 14, int: 26, dex: 21 },
      weaknesses: ["ice", "ballistic"],
      resistances: ["lightning", "earth"],
      exp: 70,
      skills: ["enemy_thunder_claw"],
      skillChance: 0.5,
      examine: "A winged thing torn out of its own halo, still crackling where the light used to be.",
      resourceDrops: [
        { id: "rough_gem", min: 1, max: 1, chance: 0.45 },
        { id: "blight_distillation", min: 1, max: 1, chance: 0.12 }
      ]
    },
    sinistral_warden: {
      id: "sinistral_warden",
      name: "The False Demiurge",
      spriteKey: "enemy_sinistral",
      monsterId: "hollow_sovereign",
      ai: "boss_cycle",
      bossCycle: ["enemy_gather_tether", "enemy_false_intent_strike", "enemy_dark_flare"],
      catchable: false,
      isBoss: true,
      level: 5,
      stats: { maxHp: 420, str: 42, armour: 20, int: 36, dex: 19 },
      weaknesses: ["holy", "ice"],
      resistances: ["fire", "physical"],
      absorbs: ["blight"],
      exp: 180,
      skills: ["enemy_dark_flare", "enemy_thunder_claw", "enemy_warcry"],
      skillChance: 0.65,
      examine: "The False Demiurge — a throne-bound shape wearing the Sinistral as a crown. It answers to no ledger.",
      resourceDrops: [
        { id: "sheol_salvage", min: 2, max: 4, chance: 1.0 },
        { id: "sinistral_crystal", min: 1, max: 2, chance: 0.8 },
        { id: "blight_distillation", min: 1, max: 1, chance: 0.5 }
      ]
    },

    // --- Ticket 02 (D286, 2026-12-20) — the Elcid Valley anomaly roster ---------------
    // Six more named anomalies round out the roster to eight (see RPG.Data.ELCID_ANOMALIES).
    // Each reuses a catchable species for its catch profile and an existing enemy sprite
    // as a placeholder art key. `resourceDrops` ids are IdleSync.POOLS keys (D285).
    sap_bloat_stalker: {
      id: "sap_bloat_stalker",
      name: "Sap-Bloat Stalker",
      spriteKey: "enemy_slime",
      monsterId: "blighted_carrion",
      ai: "predatory",
      catchable: true,
      level: 2,
      stats: { maxHp: 120, str: 27, armour: 11, int: 16, dex: 14 },
      weaknesses: ["fire", "holy"],
      resistances: ["blight", "water"],
      exp: 45,
      skills: ["enemy_acid_spit"],
      skillChance: 0.4,
      examine: "A swollen sac of tree-sap and blight that bursts when it lunges. What it swallowed, it keeps.",
      resourceDrops: [
        { id: "amber_resin", min: 1, max: 2, chance: 0.55 },
        { id: "blight_distillation", min: 1, max: 1, chance: 0.15 }
      ]
    },
    vein_crusted_crawler: {
      id: "vein_crusted_crawler",
      name: "Vein-Crusted Crawler",
      spriteKey: "enemy_goblin",
      monsterId: "skeletal_revenant",
      ai: "predatory",
      catchable: true,
      level: 2,
      stats: { maxHp: 110, str: 30, armour: 15, int: 12, dex: 16 },
      weaknesses: ["holy", "lightning"],
      resistances: ["ballistic"],
      exp: 48,
      skills: ["enemy_warcry"],
      skillChance: 0.3,
      examine: "It crawls the foothill seams where the ore runs red — the veins in its hide are the vein it fed on.",
      resourceDrops: [
        { id: "copper_ore", min: 1, max: 2, chance: 0.55 },
        { id: "rough_gem", min: 1, max: 1, chance: 0.15 }
      ]
    },
    rift_remnant: {
      id: "rift_remnant",
      name: "Rift Remnant",
      spriteKey: "enemy_sinistral",
      monsterId: "blightwing_wraith",
      ai: "inquisitorial",
      catchable: true,
      level: 3,
      stats: { maxHp: 140, str: 31, armour: 13, int: 30, dex: 18 },
      weaknesses: ["ice", "ballistic"],
      resistances: ["lightning", "earth"],
      exp: 70,
      skills: ["enemy_dark_flare"],
      skillChance: 0.45,
      examine: "What the Phenomenon Gate left behind when it closed — a seam of pale light with a grudge.",
      resourceDrops: [
        { id: "purified_ash", min: 1, max: 2, chance: 0.5 },
        { id: "sinistral_crystal", min: 1, max: 1, chance: 0.15 }
      ]
    },
    drowned_netsman: {
      id: "drowned_netsman",
      name: "Drowned Netsman",
      spriteKey: "enemy_goblin",
      monsterId: "skeletal_revenant",
      ai: "instinctive",
      catchable: true,
      level: 2,
      stats: { maxHp: 108, str: 26, armour: 12, int: 14, dex: 15 },
      weaknesses: ["holy", "lightning"],
      resistances: ["ballistic"],
      exp: 46,
      skills: ["enemy_rot_edict"],
      skillChance: 0.3,
      examine: "A pier-hand still dragging his nets along the Misty Pier. The nets fill with fish, not with him.",
      resourceDrops: [
        { id: "river_trout", min: 1, max: 2, chance: 0.45 },
        { id: "pale_carp", min: 1, max: 1, chance: 0.3 },
        { id: "brass_lamp_oil", min: 1, max: 1, chance: 0.12 }
      ]
    },
    barnacle_bound_lurker: {
      id: "barnacle_bound_lurker",
      name: "Barnacle-Bound Lurker",
      spriteKey: "enemy_slime",
      monsterId: "blighted_carrion",
      ai: "predatory",
      catchable: true,
      level: 3,
      stats: { maxHp: 165, str: 32, armour: 17, int: 18, dex: 11 },
      weaknesses: ["fire", "holy"],
      resistances: ["blight", "water"],
      exp: 68,
      skills: ["enemy_acid_spit"],
      skillChance: 0.45,
      examine: "A tide-rock that learned to breathe. The barnacles on its back are older than the pier.",
      resourceDrops: [
        { id: "pale_carp", min: 1, max: 2, chance: 0.5 },
        { id: "rough_gem", min: 1, max: 1, chance: 0.15 }
      ]
    },
    burnt_lantern_thrall: {
      id: "burnt_lantern_thrall",
      name: "Burnt Lantern-Thrall",
      spriteKey: "enemy_sinistral",
      monsterId: "blightwing_wraith",
      ai: "inquisitorial",
      catchable: true,
      level: 3,
      stats: { maxHp: 150, str: 33, armour: 14, int: 27, dex: 17 },
      weaknesses: ["ice", "ballistic"],
      resistances: ["lightning", "earth"],
      exp: 72,
      skills: ["enemy_dark_flare", "enemy_warcry"],
      skillChance: 0.5,
      examine: "A road-warden's lamp-bearer, burnt down to the wick. It still walks the Northern Road looking for a flame that will take.",
      resourceDrops: [
        { id: "brass_lamp_oil", min: 1, max: 2, chance: 0.5 },
        { id: "purified_ash", min: 1, max: 1, chance: 0.2 },
        { id: "sinistral_crystal", min: 1, max: 1, chance: 0.1 }
      ]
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
      name: "3. The False Demiurge (Boss)",
      subtitle: "Sinistral dread-lord — coordinate IP strikes, wards & healing",
      theme: "shrine",
      enemies: ["emerald_slime", "sinistral_warden", "volt_drake"],
      lootGearId: "sinistral_sigil"
    }
  ];

  // --- Ticket 02 (D286, 2026-12-20) — the eight Elcid Valley anomalies -----------------
  // One record per anomaly: the zone it haunts, the ENEMIES id it fights as, the resource
  // pools it can drop (D285 — common / rare mirror its resourceDrops) and its Examine
  // line (the ENEMIES entry carries the same `examine` the monster info window reads).
  RPG.Data.ELCID_ANOMALIES = [
    { id: "severed_husk", name: "Severed Husk", zone: "Whispering Woods", enemyId: "emerald_slime", common: "oak_log", rare: "amber_resin" },
    { id: "sap_bloat_stalker", name: "Sap-Bloat Stalker", zone: "Whispering Woods", enemyId: "sap_bloat_stalker", common: "amber_resin", rare: "blight_distillation" },
    { id: "unclaimed_frame", name: "Unclaimed Frame", zone: "Sinistral Peak Foothills", enemyId: "goblin_raider", common: "copper_ore", rare: "sheol_salvage" },
    { id: "vein_crusted_crawler", name: "Vein-Crusted Crawler", zone: "Sinistral Peak Foothills", enemyId: "vein_crusted_crawler", common: "copper_ore", rare: "rough_gem" },
    { id: "rift_remnant", name: "Rift Remnant", zone: "Sinistral Peak Foothills", enemyId: "rift_remnant", common: "purified_ash", rare: "sinistral_crystal" },
    { id: "drowned_netsman", name: "Drowned Netsman", zone: "Misty Pier", enemyId: "drowned_netsman", common: "river_trout", rare: "brass_lamp_oil" },
    { id: "barnacle_bound_lurker", name: "Barnacle-Bound Lurker", zone: "Misty Pier", enemyId: "barnacle_bound_lurker", common: "pale_carp", rare: "rough_gem" },
    { id: "burnt_lantern_thrall", name: "Burnt Lantern-Thrall", zone: "Northern Road", enemyId: "burnt_lantern_thrall", common: "brass_lamp_oil", rare: "purified_ash" }
  ];

  // The naming gloss: what each Valley faction calls the anomalies (Ticket 02, D286).
  // The Wardens file them under Errata, the Foundry tallies them as Uncounted, the Choir
  // calls them Frayed; plain folk just say "anomalies".
  RPG.Data.ANOMALY_NAMES = {
    warden: { label: "Lantern Wardens", term: "Errata", note: "Entries the ledger has to correct — one strike each, in red ink." },
    foundry: { label: "Ashbound Foundry", term: "Uncounted", note: "Things off the tally. If it cannot be weighed, it is scrapped." },
    choir: { label: "Excommunicated Choir", term: "Frayed", note: "Threads pulled loose from the weave. The Choir sings them back down." },
    folk: { label: "Valley folk", term: "Anomalies", note: "Whatever the ledger-men call them, everybody else just stays indoors." }
  };
})((window.RPG = window.RPG || {}));
