(function (RPG) {
  RPG.Data = RPG.Data || {};

  // Companion monsters: catchable, player-controlled species that fight as the 5th
  // hero-side unit. Enemies (src/data/enemies.js) reference a species via monsterId.
  // See docs/GENERAL_BIBLE.md §10 for the full "add a new monster" checklist.
  //
  // Species fields:
  //   id, name, role, title        — identity shown in the Monsters modal / battle UI
  //   spriteKey                    — battle sprite key (a matching *_back view is auto-derived)
  //   element / elements           — primary element + full element list (E57: the 10-element chart)
  //   baseStats / growth           — Lv 1 stats and per-level gains
  //   weaknesses / resistances     — element ids used by Formulas.getElementAffinity
  //   immunities / absorbs         — E57 optional tiers (0.0x / -0.5x), read before weak / resist
  //   learnset                     — [{ level, skillId }] of kind:"magic" moves
  //   ability                      — { id, name, description } passive hook (optional)
  //   catchRate                    — base catch chance at full HP (0 = not catchable)
  //   catchable                    — false for bosses / starter-only species
  //   uncatchableReason            — shown in the Catch UI / bestiary when catchable === false
  //   starterOnly                  — true if it can never be encountered wild
  //   lore                         — bestiary flavor text

  // Balance knobs for the whole companion-monster system (safe to tune later).
  RPG.Data.MONSTER_TUNING = {
    // F-12 (Ticket 02, 2026-12-20): a caught monster joins at max(1, enemy.level - 1) —
    // see Party.catchMonster. catchStartLevel is now only the fallback when no caughtLevel
    // hint is handed in (direct calls / old tests).
    catchStartLevel: 1,
    stableCap: 12,
    capture: {
      hpBonusMax: 0.45,                      // added at 1 HP remaining
      statusBonus: { stun: 0.15, poison: 0.1 },
      minChance: 0.05,
      maxChance: 0.95
    },
    companionExp: {
      // The companion levels on its own EXP stream; heroes' EXP share is untouched.
      // NOTE: temporary balance — will be revisited later.
      activeRate: 1.0,   // fraction of battle totalExp granted to the active companion
      stableRate: 0.25   // F-12 (Ticket 02): stable (non-companion) monsters now take a quarter share
    }
  };

  // E15 (D21): the Companion's pre-battle stance. Chosen in the Companions modal, saved on
  // the companion instance, read by BattleEngine's auto-chooser. `id` values are the
  // persisted strings; the FIRST entry is the default for saves without a stance.
  RPG.Data.COMPANION_STANCES = [
    { id: "aggressive", label: "Aggressive", desc: "Spends MP on the strongest attack it can afford. Never defends or heals." },
    { id: "guard", label: "Guard", desc: "Heals itself below 60% HP, defends below 40%, otherwise casts self-buffs. Never attacks." },
    { id: "support", label: "Support", desc: "Heals or buffs the party first; attacks only when nobody needs help." }
  ];

  RPG.Data.MONSTERS = {
    wayay: {
      id: "wayay",
      loreId: "companion_rift",
      name: "Wayay",
      role: "Phantom",
      title: "Phantom of the Threshold",
      spriteKey: "mon_wayay",
      palette: { body: "#7dd3fc", bodyHi: "#e0f2fe", bodyShade: "#2563eb", core: "#c084fc", aura: "#a78bfa", eye: "#f0abfc" },
      element: "water",
      elements: ["water", "phantom"],
      baseStats: { maxHp: 84, maxMp: 26, str: 14, armour: 11, int: 26, dex: 17 },
      growth: { maxHp: 12, maxMp: 5, str: 2, armour: 2, int: 4, dex: 3 },
      weaknesses: ["lightning"],
      resistances: ["physical", "ice"],
      learnset: [
        { level: 1, skillId: "wayay_splash" },
        { level: 1, skillId: "wayay_phase" },
        { level: 3, skillId: "wayay_echo" },
        { level: 4, skillId: "wayay_mending_rain" },
        { level: 5, skillId: "wayay_tide" }
      ],
      ability: {
        id: "phase_shift",
        name: "Phase Shift",
        description: "While not Phased, a direct hit has a 12% chance to pass straight through Wayay."
      },
      catchRate: 0,
      catchable: false,
      starterOnly: true,
      uncatchableReason: "Wayay is your starter companion.",
      lore: "A blue spirit caught between the world as it appears (phenomena) and the world as it is (noumena). Wayay drifts through both at once, and blows that should land sometimes find nothing at all."
    },

    blighted_carrion: {
      id: "blighted_carrion",
      loreId: "sinistral_blight",
      name: "Severed Husk",
      role: "Blight",
      title: "Rotting Mire-Slime",
      spriteKey: "enemy_slime",
      element: "blight",
      elements: ["blight"],
      baseStats: { maxHp: 96, maxMp: 18, str: 20, armour: 11, int: 16, dex: 12 },
      growth: { maxHp: 16, maxMp: 3, str: 3.4, armour: 2.4, int: 3, dex: 2 },
      weaknesses: ["fire", "holy"],
      resistances: ["blight", "water"],
      learnset: [
        { level: 1, skillId: "monster_acid_spit" },
        { level: 1, skillId: "monster_rot_bite" },
        { level: 4, skillId: "monster_plague_burst" }
      ],
      catchRate: 0.25,
      catchable: true,
      lore: "A sodden mass of blighted remains. Slow, patient, and endlessly hungry."
    },

    skeletal_revenant: {
      id: "skeletal_revenant",
      loreId: "sinistral_blight",
      name: "Unclaimed Frame",
      role: "Reaver",
      title: "Restless Bone-Bound",
      spriteKey: "enemy_goblin",
      element: "physical",
      elements: ["physical", "blight"],
      baseStats: { maxHp: 100, maxMp: 16, str: 22, armour: 12, int: 11, dex: 15 },
      growth: { maxHp: 17, maxMp: 2, str: 3.6, armour: 2.6, int: 2, dex: 2.8 },
      weaknesses: ["holy", "lightning"],
      resistances: ["ballistic"],
      learnset: [
        { level: 1, skillId: "monster_bone_slash" },
        { level: 1, skillId: "monster_war_howl" },
        { level: 4, skillId: "monster_grave_dash" }
      ],
      catchRate: 0.22,
      catchable: true,
      lore: "A marauder's skeleton that never learned it was dead. It still howls the old war cries."
    },

    blightwing_wraith: {
      id: "blightwing_wraith",
      loreId: "sinistral_blight",
      name: "Torn Cherub",
      role: "Wraith",
      title: "Stormsick Shade",
      spriteKey: "enemy_drake",
      element: "lightning",
      elements: ["lightning", "phantom"],
      baseStats: { maxHp: 92, maxMp: 20, str: 21, armour: 11, int: 20, dex: 19 },
      growth: { maxHp: 15, maxMp: 4, str: 3.2, armour: 2.2, int: 3.4, dex: 3.4 },
      weaknesses: ["ice", "ballistic"],
      resistances: ["lightning", "earth"],
      learnset: [
        { level: 1, skillId: "monster_static_claw" },
        { level: 1, skillId: "monster_wing_gale" },
        { level: 4, skillId: "monster_overcharge" }
      ],
      catchRate: 0.18,
      catchable: true,
      lore: "A drake that died mid-flight and forgot to fall. Lightning still crawls along its bones."
    },

    ossuary_behemoth: {
      id: "ossuary_behemoth",
      loreId: "ancient_cave",
      name: "Calcified Choir",
      role: "Colossus",
      title: "Walking Ossuary",
      spriteKey: "enemy_golem",
      element: "ice",
      elements: ["ice", "earth"],
      baseStats: { maxHp: 140, maxMp: 18, str: 24, armour: 18, int: 20, dex: 9 },
      growth: { maxHp: 22, maxMp: 3, str: 3.8, armour: 3.2, int: 3.2, dex: 1.6 },
      weaknesses: ["fire", "lightning"],
      resistances: ["physical", "ice"],
      immunities: ["blight"],
      learnset: [
        { level: 1, skillId: "monster_bone_crush" },
        { level: 1, skillId: "monster_frost_breath" }
      ],
      catchRate: 0,
      catchable: false,
      uncatchableReason: "Too colossal — no stable can bind it.",
      lore: "A crypt's worth of bones fused into one frame. It does not pursue; it simply arrives."
    },

    hollow_sovereign: {
      id: "hollow_sovereign",
      loreId: "hollow_sovereign",
      name: "The False Demiurge",
      role: "Sovereign",
      title: "Dread-Lord of the Peak",
      spriteKey: "enemy_sinistral",
      element: "blight",
      elements: ["blight", "lightning"],
      baseStats: { maxHp: 165, maxMp: 30, str: 26, armour: 17, int: 26, dex: 15 },
      growth: { maxHp: 26, maxMp: 6, str: 4, armour: 3, int: 4, dex: 2.4 },
      weaknesses: ["holy", "ice"],
      resistances: ["fire", "physical"],
      absorbs: ["blight"],
      learnset: [
        { level: 1, skillId: "monster_sinister_claw" },
        { level: 1, skillId: "monster_dread_flare" }
      ],
      isBoss: true,
      catchRate: 0,
      catchable: false,
      uncatchableReason: "No stable can hold a crown.",
      lore: "The hollow throne's occupant. It wears the Peak's silence like a mantle."
    }
  };

  // --- HELPERS ---

  // Canonical bestiary order (also drives the Monsters modal listing).
  RPG.Data.MONSTER_ORDER = [
    "wayay",
    "blighted_carrion",
    "skeletal_revenant",
    "blightwing_wraith",
    "ossuary_behemoth",
    "hollow_sovereign"
  ];

  // Element id list for a species (always an array, primary first).
  RPG.Data.getMonsterElementIds = function (species) {
    if (!species) return ["physical"];
    if (species.elements && species.elements.length > 0) return species.elements.slice();
    return [species.element || "physical"];
  };

  // Display label for dual-element species: "Water / Phantom".
  RPG.Data.getMonsterElementLabel = function (species) {
    var ids = RPG.Data.getMonsterElementIds(species);
    var names = ids.map(function (id) {
      var el = RPG.Data.ELEMENTS && RPG.Data.ELEMENTS[id];
      return el ? el.name : id;
    });
    return names.join(" / ");
  };
})((window.RPG = window.RPG || {}));