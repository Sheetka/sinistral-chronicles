(function (RPG) {
  RPG.Data = RPG.Data || {};

  // Every piece of gear grants stats AND a Lufia II style IP skill.
  // Swapping gear between heroes immediately changes their available IP skills.
  RPG.Data.GEAR = {
    // --- WEAPONS ---
    alchemist_flask: {
      id: "alchemist_flask",
      name: "Aether Censer",
      price: 440,
      slot: "weapon",
      stats: { str: 7, int: 13, maxMp: 10, res: 3 },
      ipSkillId: "ip_aether_elixir",
      description: "Distills glowing mana mist. Grants Aether Elixir.",
      lore: "elcid_village",
      icon: "assets/icons/alchemist_flask.svg"
    },
    valkyrie_halberd: {
      id: "valkyrie_halberd",
      name: "Frost Halberd",
      price: 640,
      slot: "weapon",
      stats: { str: 14, int: 7, armour: 3, parry: 3, res: 2 },
      ipSkillId: "ip_glacial_dive",
      description: "Northern polearm etched in rime. Grants Valkyrie Dive.",
      lore: "highland_pass",
      icon: "assets/icons/valkyrie_halberd.svg"
    },
    eclipse_katana: {
      id: "eclipse_katana",
      name: "Eclipse Blade",
      price: 760,
      slot: "weapon",
      stats: { str: 15, dex: 7, crit: 4 },
      ipSkillId: "ip_phantom_flurry",
      description: "Dark-forged katana of blinding speed. Grants Phantom Flurry.",
      lore: "companion_rift",
      icon: "assets/icons/eclipse_katana.svg"
    },

    // --- ARMOR ---
    knights_plate: {
      id: "knights_plate",
      name: "Aegis Plate",
      price: 560,
      slot: "armor",
      stats: { armour: 11, maxHp: 18, block: 5, res: 2 },
      ipSkillId: "ip_aegis_wall",
      description: "Heavy steel cuirass. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/knights_plate.svg"
    },
    crimson_robe: {
      id: "crimson_robe",
      name: "Ember Vestment",
      price: 340,
      slot: "armor",
      stats: { armour: 6, int: 8, maxMp: 10, res: 4 },
      ipSkillId: "ip_ember_cloak",
      description: "Woven with fire threads. Grants Ember Nova.",
      lore: "sinistral_peak",
      icon: "assets/icons/crimson_robe.svg"
    },
    ranger_vest: {
      id: "ranger_vest",
      name: "Scout Brigandine",
      price: 300,
      slot: "armor",
      stats: { armour: 7, dex: 5, str: 3, dodge: 4 },
      ipSkillId: "ip_wind_step",
      description: "Light armored coat. Grants Battle Cadence.",
      lore: "whispering_woods",
      icon: "assets/icons/ranger_vest.svg"
    },
    glacial_mail: {
      id: "glacial_mail",
      name: "Glacial Mail",
      price: 460,
      slot: "armor",
      stats: { armour: 10, maxHp: 12, int: 4, block: 3, res: 3 },
      ipSkillId: "ip_frost_ward",
      description: "Frost-engraved chainmail. Grants Glacial Ward.",
      lore: "highland_pass",
      icon: "assets/icons/glacial_mail.svg"
    },

    // --- T0081: the Bronze Plate tier-1 per-slot set -------------------------
    // Scope re-cut 2026-12-28 (user pick): the smallest slice that proves the
    // per-slot pipeline end to end. One item per eq_* node — `armorClass` +
    // `tier` + `eqSlot`/`eqModel` let Units.armorEquipment resolve the exact
    // `eq_<slot>_plate_t1` mesh (the T0082 tier wiring). Cloth/leather and the
    // t2/t3 tiers stay queued for later tickets. The single `armor` equipment
    // slot means a hero wears one piece at a time; each piece lights exactly
    // its own node.
    plate_t1_head: {
      id: "plate_t1_head",
      name: "Bronze Helm",
      price: 140,
      slot: "armor",
      stats: { armour: 3, block: 2, res: 1 },
      ipSkillId: "ip_aegis_wall",
      description: "Open bronze casque of the Lantern Wardens. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t1.svg",
      armorClass: "plate",
      tier: 1,
      eqSlot: "head",
      eqModel: { head: "eq_head_plate_t1" }
    },
    plate_t1_chest: {
      id: "plate_t1_chest",
      name: "Bronze Cuirass",
      price: 220,
      slot: "armor",
      stats: { armour: 5, maxHp: 8, block: 1 },
      ipSkillId: "ip_aegis_wall",
      description: "Hammered bronze breastplate. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t1.svg",
      armorClass: "plate",
      tier: 1,
      eqSlot: "chest",
      eqModel: { chest: "eq_chest_plate_t1" }
    },
    plate_t1_legs: {
      id: "plate_t1_legs",
      name: "Bronze Greaves",
      price: 180,
      slot: "armor",
      stats: { armour: 4, maxHp: 5 },
      ipSkillId: "ip_aegis_wall",
      description: "Bronze leg guards that turn a low cut. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t1.svg",
      armorClass: "plate",
      tier: 1,
      eqSlot: "legs",
      eqModel: { legs: "eq_legs_plate_t1" }
    },
    plate_t1_boots: {
      id: "plate_t1_boots",
      name: "Bronze Sabatons",
      price: 120,
      slot: "armor",
      stats: { armour: 2, dodge: 1 },
      ipSkillId: "ip_aegis_wall",
      description: "Articulated bronze boots. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t1.svg",
      armorClass: "plate",
      tier: 1,
      eqSlot: "boots",
      eqModel: { boots: "eq_boots_plate_t1" }
    },
    plate_t1_hands: {
      id: "plate_t1_hands",
      name: "Bronze Gauntlets",
      price: 110,
      slot: "armor",
      stats: { armour: 2, parry: 2 },
      ipSkillId: "ip_aegis_wall",
      description: "Resin-gripped bronze gauntlets. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t1.svg",
      armorClass: "plate",
      tier: 1,
      eqSlot: "hands",
      eqModel: { hands: "eq_hands_plate_t1" }
    },
    plate_t1_cloak: {
      id: "plate_t1_cloak",
      name: "Bronze Cloak",
      price: 90,
      slot: "armor",
      stats: { armour: 1, res: 2, maxMp: 3 },
      ipSkillId: "ip_aegis_wall",
      description: "A warden's bronze-clasped mantle. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t1.svg",
      armorClass: "plate",
      tier: 1,
      eqSlot: "cloak",
      eqModel: { cloak: "eq_cloak_plate_t1" }
    },

    // --- T0081/F0005: Iron (tier 2) plate set ------------------------------------
    plate_t2_head: {
      id: "plate_t2_head",
      name: "Iron Helm",
      price: 200,
      slot: "armor",
      stats: { armour: 4, block: 2, res: 2 },
      ipSkillId: "ip_aegis_wall",
      description: "Hammered iron casque of the Lantern Wardens. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t2.svg",
      armorClass: "plate",
      tier: 2,
      eqSlot: "head",
      eqModel: { head: "eq_head_plate_t2" }
    },
    plate_t2_chest: {
      id: "plate_t2_chest",
      name: "Iron Cuirass",
      price: 320,
      slot: "armor",
      stats: { armour: 6, maxHp: 10, block: 2 },
      ipSkillId: "ip_aegis_wall",
      description: "Hammered iron breastplate. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t2.svg",
      armorClass: "plate",
      tier: 2,
      eqSlot: "chest",
      eqModel: { chest: "eq_chest_plate_t2" }
    },
    plate_t2_legs: {
      id: "plate_t2_legs",
      name: "Iron Greaves",
      price: 260,
      slot: "armor",
      stats: { armour: 5, maxHp: 7 },
      ipSkillId: "ip_aegis_wall",
      description: "Iron leg guards that turn a low cut. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t2.svg",
      armorClass: "plate",
      tier: 2,
      eqSlot: "legs",
      eqModel: { legs: "eq_legs_plate_t2" }
    },
    plate_t2_boots: {
      id: "plate_t2_boots",
      name: "Iron Sabatons",
      price: 140,
      slot: "armor",
      stats: { armour: 3, dodge: 1 },
      ipSkillId: "ip_aegis_wall",
      description: "Articulated iron boots. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t2.svg",
      armorClass: "plate",
      tier: 2,
      eqSlot: "boots",
      eqModel: { boots: "eq_boots_plate_t2" }
    },
    plate_t2_hands: {
      id: "plate_t2_hands",
      name: "Iron Gauntlets",
      price: 130,
      slot: "armor",
      stats: { armour: 3, parry: 2 },
      ipSkillId: "ip_aegis_wall",
      description: "Resin-gripped iron gauntlets. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t2.svg",
      armorClass: "plate",
      tier: 2,
      eqSlot: "hands",
      eqModel: { hands: "eq_hands_plate_t2" }
    },
    plate_t2_cloak: {
      id: "plate_t2_cloak",
      name: "Iron Cloak",
      price: 100,
      slot: "armor",
      stats: { armour: 2, res: 3, maxMp: 4 },
      ipSkillId: "ip_aegis_wall",
      description: "A warden's iron-clasped mantle. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t2.svg",
      armorClass: "plate",
      tier: 2,
      eqSlot: "cloak",
      eqModel: { cloak: "eq_cloak_plate_t2" }
    },

    // --- T0081/F0005: Steel (tier 3) plate set ------------------------------------
    plate_t3_head: {
      id: "plate_t3_head",
      name: "Steel Helm",
      price: 350,
      slot: "armor",
      stats: { armour: 5, block: 3, res: 3 },
      ipSkillId: "ip_aegis_wall",
      description: "Polished steel casque of the Lantern Wardens. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t3.svg",
      armorClass: "plate",
      tier: 3,
      eqSlot: "head",
      eqModel: { head: "eq_head_plate_t3" }
    },
    plate_t3_chest: {
      id: "plate_t3_chest",
      name: "Steel Cuirass",
      price: 520,
      slot: "armor",
      stats: { armour: 8, maxHp: 14, block: 3 },
      ipSkillId: "ip_aegis_wall",
      description: "Polished steel breastplate. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t3.svg",
      armorClass: "plate",
      tier: 3,
      eqSlot: "chest",
      eqModel: { chest: "eq_chest_plate_t3" }
    },
    plate_t3_legs: {
      id: "plate_t3_legs",
      name: "Steel Greaves",
      price: 420,
      slot: "armor",
      stats: { armour: 6, maxHp: 12 },
      ipSkillId: "ip_aegis_wall",
      description: "Steel leg guards that turn a low cut. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t3.svg",
      armorClass: "plate",
      tier: 3,
      eqSlot: "legs",
      eqModel: { legs: "eq_legs_plate_t3" }
    },
    plate_t3_boots: {
      id: "plate_t3_boots",
      name: "Steel Sabatons",
      price: 220,
      slot: "armor",
      stats: { armour: 4, dodge: 2 },
      ipSkillId: "ip_aegis_wall",
      description: "Polished steel boots. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t3.svg",
      armorClass: "plate",
      tier: 3,
      eqSlot: "boots",
      eqModel: { boots: "eq_boots_plate_t3" }
    },
    plate_t3_hands: {
      id: "plate_t3_hands",
      name: "Steel Gauntlets",
      price: 210,
      slot: "armor",
      stats: { armour: 4, parry: 3 },
      ipSkillId: "ip_aegis_wall",
      description: "Resin-gripped steel gauntlets. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t3.svg",
      armorClass: "plate",
      tier: 3,
      eqSlot: "hands",
      eqModel: { hands: "eq_hands_plate_t3" }
    },
    plate_t3_cloak: {
      id: "plate_t3_cloak",
      name: "Steel Cloak",
      price: 170,
      slot: "armor",
      stats: { armour: 3, res: 4, maxMp: 6 },
      ipSkillId: "ip_aegis_wall",
      description: "A warden's steel-clasped mantle. Grants Aegis Wall.",
      lore: "lantern_wardens",
      icon: "assets/icons/plate_t3.svg",
      armorClass: "plate",
      tier: 3,
      eqSlot: "cloak",
      eqModel: { cloak: "eq_cloak_plate_t3" }
    },

    // --- ACCESSORIES ---
    silver_charm: {
      id: "silver_charm",
      name: "Silver Harp",
      price: 220,
      slot: "accessory",
      stats: { int: 5, maxMp: 8, res: 3 },
      ipSkillId: "ip_soothing_aria",
      description: "Resonates with restorative chimes. Grants Soothing Aria.",
      lore: "elcid_village",
      icon: "assets/icons/silver_charm.svg"
    },
    volt_ring: {
      id: "volt_ring",
      name: "Volt Ring",
      price: 260,
      slot: "accessory",
      stats: { int: 6, dex: 4, crit: 2, dodge: 2 },
      ipSkillId: "ip_spark_surge",
      description: "Stores high-voltage arcs. Grants Volt Surge.",
      lore: "sinistral_blight",
      icon: "assets/icons/volt_ring.svg"
    },
    lion_crest: {
      id: "lion_crest",
      name: "Lion Crest",
      price: 360,
      slot: "accessory",
      stats: { str: 5, armour: 4, maxHp: 12, block: 3, parry: 2 },
      ipSkillId: "ip_berserk_roar",
      description: "Emblem of steadfast warriors. Grants Lion's Resolve.",
      lore: "lantern_wardens",
      icon: "assets/icons/lion_crest.svg"
    },
    sinistral_sigil: {
      id: "sinistral_sigil",
      name: "Sinistral Sigil",
      price: 900,
      slot: "accessory",
      stats: { str: 8, int: 8, dex: 5, crit: 3, dodge: 3, parry: 3 },
      ipSkillId: "ip_sinistral_breaker",
      description: "Rare boss relic. Grants Sinistral Breaker.",
      lore: "hollow_sovereign",
      icon: "assets/icons/sinistral_sigil.svg"
    },
    wick_cleaver: {
      id: "wick_cleaver",
      name: "Wick-Cleaver",
      price: 380,
      slot: "weapon",
      stats: { str: 12, int: 4, crit: 3 },
      ipSkillId: "ip_wick_glow",
      description: "1H Axe — Lantern Wardens, v2 solid-forged. Faint warm amber emissive glow from embedded wick strip.",
      lore: "lantern_wardens",
      icon: "assets/icons/weapons/wick_cleaver.png"
    },
    gate_ditch_heater_shield: {
      id: "gate_ditch_heater_shield",
      name: "Gate-Ditch Heater Shield",
      price: 420,
      slot: "weapon",
      stats: { str: 13, armour: 2, parry: 3 },
      ipSkillId: "ip_heater_shield",
      description: "Shield — Elcid Standing Guard. Brass lion-face heater shield.",
      lore: "lantern_wardens",
      icon: "assets/icons/weapons/gate_ditch_heater_shield.png"
    },
    ashbound_ledger_blade: {
      id: "ashbound_ledger_blade",
      name: "Ashbound Ledger-Blade",
      price: 290,
      slot: "weapon",
      stats: { str: 11, dex: 5, crit: 2, dodge: 2 },
      ipSkillId: "ip_ledger_blade",
      description: "2H Greatsword — Ashbound Foundry. Weathered bronze crossguard.",
      lore: "whispering_woods",
      icon: "assets/icons/weapons/ashbound_ledger_blade.png"
    },
    censer_mace: {
      id: "censer_mace",
      name: "Censer Mace",
      price: 340,
      slot: "weapon",
      stats: { str: 6, int: 8, maxMp: 10, res: 4 },
      ipSkillId: "ip_censer_mace",
      description: "1H Mace — Covenant Choir. Woven iron crossguard.",
      lore: "lantern_wardens",
      icon: "assets/icons/weapons/censer_mace.png"
    },
    veil_shearer: {
      id: "veil_shearer",
      name: "Veil-Shearer",
      price: 320,
      slot: "weapon",
      stats: { str: 9, dex: 5, crit: 2, dodge: 2 },
      ipSkillId: "ip_icy_glow",
      description: "Dagger — Sheol / The Rift. Pale-blue icy blade edge.",
      lore: "ancient_cave",
      icon: "assets/icons/weapons/veil_shearer.png"
    },
    crowned_spire_staff: {
      id: "crowned_spire_staff",
      name: "Crowned Spire Staff",
      price: 520,
      slot: "weapon",
      stats: { str: 14, maxHp: 15, parry: 4 },
      ipSkillId: "ip_crown_staff",
      description: "Staff — Covenant Choir / Sinistral Peak. Crystal shard crown.",
      lore: "sinistral_peak",
      icon: "assets/icons/weapons/crowned_spire_staff.png"
    },
    canopy_snare_spear: {
      id: "canopy_snare_spear",
      name: "Canopy Snare Spear",
      price: 480,
      slot: "weapon",
      stats: { str: 13, dex: 5, crit: 2, dodge: 2 },
      ipSkillId: "ip_canopy_snare",
      description: "Spear — Verdant Canopy. Snare polearm.",
      lore: "elcid_village",
      icon: "assets/icons/weapons/canopy_snare_spear.png"
    },
    rime_reaver_halberd: {
      id: "rime_reaver_halberd",
      name: "Rime Reaver Halberd",
      price: 640,
      slot: "weapon",
      stats: { str: 14, int: 7, armour: 3, parry: 3, res: 2 },
      ipSkillId: "ip_rime_reever",
      description: "Halberd — Highland Pass. Northern polearm etched in rime.",
      lore: "highland_pass",
      icon: "assets/icons/weapons/rime_reaver_halberd.png"
    },
    blight_yew_recurve: {
      id: "blight_yew_recurve",
      name: "Blight-Yew Recurve Bow",
      price: 300,
      slot: "weapon",
      stats: { str: 7, int: 6, dodge: 3 },
      ipSkillId: "ip_blight_recurve",
      description: "Recurve bow — Verdant Canopy. Dark gnarled yew limbs.",
      lore: "elcid_village",
      icon: "assets/icons/weapons/blight_yew_recurve.png"
    },
    oath_breakers_rapier: {
      id: "oath_breakers_rapier",
      name: "Oath Breaker's Rapier",
      price: 200,
      slot: "weapon",
      stats: { str: 5, int: 6, res: 3 },
      ipSkillId: "ip_oath_breaker",
      description: "Rapier — Oath Breakers. Basket hilt clears wrist cleanly.",
      lore: "lantern_wardens",
      icon: "assets/icons/weapons/oath_breakers_rapier.png"
    },
    wraithwing_recurve: {
      id: "wraithwing_recurve",
      name: "Wraithwing Recurve Bow",
      price: 340,
      slot: "weapon",
      stats: { str: 8, int: 6, dodge: 4 },
      ipSkillId: "ip_blight_recurve",
      description: "Recurve bow — carved pale-edged limbs swept like folded wings.",
      lore: "elcid_village",
      icon: "assets/icons/weapons/wraithwing_recurve.png"
    },
    flame_brand: {
      id: "flame_brand",
      name: "Flame Brand",
      price: 380,
      slot: "weapon",
      stats: { str: 12, int: 4, crit: 3 },
      ipSkillId: "ip_wick_glow",
      lore: "lantern_wardens",
      icon: "assets/icons/weapons/flame_brand.png"
    },
    glacier_blade: {
      id: "glacier_blade",
      name: "Glacier Blade",
      price: 540,
      slot: "weapon",
      stats: { str: 13, armour: 2, parry: 3 },
      ipSkillId: "ip_rime_reever",
      lore: "highland_pass",
      icon: "assets/icons/weapons/glacier_blade.png"
    },
    viper_dagger: {
      id: "viper_dagger",
      name: "Viper Dagger",
      price: 320,
      slot: "weapon",
      stats: { str: 9, dex: 6, dodge: 4 },
      ipSkillId: "ip_oath_breaker",
      lore: "lantern_wardens",
      icon: "assets/icons/weapons/viper_dagger.png"
    },
    storm_staff: {
      id: "storm_staff",
      name: "Storm Staff",
      price: 480,
      slot: "weapon",
      stats: { str: 5, int: 14, res: 3 },
      ipSkillId: "ip_crown_staff",
      lore: "sinistral_peak",
      icon: "assets/icons/weapons/storm_staff.png"
    },
    hunters_bow: {
      id: "hunters_bow",
      name: "Hunter's Bow",
      price: 360,
      slot: "weapon",
      stats: { str: 11, dex: 5, crit: 2, dodge: 2 },
      ipSkillId: "ip_blight_recurve",
      lore: "elcid_village",
      icon: "assets/icons/weapons/hunters_bow.png"
    },
    sunlit_spear: {
      id: "sunlit_spear",
      name: "Sunlit Spear",
      price: 420,
      slot: "weapon",
      stats: { str: 14, maxHp: 15, parry: 4 },
      ipSkillId: "ip_canopy_snare",
      lore: "ancient_cave",
      icon: "assets/icons/weapons/sunlit_spear.png"
    }
  };
})((window.RPG = window.RPG || {}));
