(function (RPG) {
  RPG.Data = RPG.Data || {};

  // Every piece of gear grants stats AND a Lufia II style IP skill.
  // Swapping gear between heroes immediately changes their available IP skills.
  RPG.Data.GEAR = {
    // --- WEAPONS ---
    flame_brand: {
      id: "flame_brand",
      name: "Flame Brand",
      price: 380,
      slot: "weapon",
      stats: { atk: 12, mag: 4 },
      ipSkillId: "ip_blaze_cleave",
      description: "Forged in volcanic embers. Grants Blaze Cleave.",
      lore: "sinistral_peak",
      icon: "assets/icons/flame_brand.svg"
    },
    glacier_blade: {
      id: "glacier_blade",
      name: "Glacier Blade",
      price: 420,
      slot: "weapon",
      stats: { atk: 13, def: 2 },
      ipSkillId: "ip_frostbite_edge",
      description: "Cold-tempered greatsword. Grants Frostbite Edge.",
      lore: "highland_pass",
      icon: "assets/icons/glacier_blade.svg"
    },
    viper_dagger: {
      id: "viper_dagger",
      name: "Viper Dagger",
      price: 280,
      slot: "weapon",
      stats: { atk: 9, agi: 6 },
      ipSkillId: "ip_venom_fang",
      description: "Quick curved blade coated in toxin. Grants Venom Fang.",
      lore: "whispering_woods",
      icon: "assets/icons/viper_dagger.svg"
    },
    storm_staff: {
      id: "storm_staff",
      name: "Storm Rod",
      price: 460,
      slot: "weapon",
      stats: { atk: 5, mag: 14 },
      ipSkillId: "ip_thunder_judgment",
      description: "Crackles with static charge. Grants Thunder Judgment.",
      lore: "sinistral_blight",
      icon: "assets/icons/storm_staff.svg"
    },
    hunters_bow: {
      id: "hunters_bow",
      name: "Gale Bow",
      price: 320,
      slot: "weapon",
      stats: { atk: 11, agi: 5 },
      ipSkillId: "ip_twin_shot",
      description: "Balanced recurve bow. Grants Twin Volley.",
      lore: "whispering_woods",
      icon: "assets/icons/hunters_bow.svg"
    },
    sunlit_spear: {
      id: "sunlit_spear",
      name: "Sunlit Spear",
      price: 520,
      slot: "weapon",
      stats: { atk: 14, maxHp: 15 },
      ipSkillId: "ip_radiant_lance",
      description: "Blessed pike that restores vigor. Grants Radiant Thrust.",
      lore: "lantern_wardens",
      icon: "assets/icons/sunlit_spear.svg"
    },
    alchemist_flask: {
      id: "alchemist_flask",
      name: "Aether Censer",
      price: 440,
      slot: "weapon",
      stats: { atk: 7, mag: 13, maxMp: 10 },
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
      stats: { atk: 14, mag: 7, def: 3 },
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
      stats: { atk: 15, agi: 7 },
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
      stats: { def: 11, maxHp: 18 },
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
      stats: { def: 6, mag: 8, maxMp: 10 },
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
      stats: { def: 7, agi: 5, atk: 3 },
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
      stats: { def: 10, maxHp: 12, mag: 4 },
      ipSkillId: "ip_frost_ward",
      description: "Frost-engraved chainmail. Grants Glacial Ward.",
      lore: "highland_pass",
      icon: "assets/icons/glacial_mail.svg"
    },

    // --- ACCESSORIES ---
    silver_charm: {
      id: "silver_charm",
      name: "Silver Harp",
      price: 220,
      slot: "accessory",
      stats: { mag: 5, maxMp: 8 },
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
      stats: { mag: 6, agi: 4 },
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
      stats: { atk: 5, def: 4, maxHp: 12 },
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
      stats: { atk: 8, mag: 8, agi: 5 },
      ipSkillId: "ip_sinistral_breaker",
      description: "Rare boss relic. Grants Sinistral Breaker.",
      lore: "hollow_sovereign",
      icon: "assets/icons/sinistral_sigil.svg"
    }
  };
})((window.RPG = window.RPG || {}));
