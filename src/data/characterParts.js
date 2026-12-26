(function (RPG) {
  RPG.Data = RPG.Data || {};

  // =========================================================================
  // CHARACTER PARTS (E10a) — appearance + archetype option tables.
  // The 6 archetypes mirror the 6 lore heroes (role/stats/growth/learnset),
  // so a freshly created avatar is combat-ready immediately. E10b's creator UI
  // renders straight from these groups; E11 layers gear onto the same parts.
  // =========================================================================
  RPG.Data.CHARACTER_PARTS = {
    bodies: [
      { id: "lean", label: "Lean", scale: 1 },
      { id: "sturdy", label: "Sturdy", scale: 1.12 },
      { id: "tall", label: "Tall", scale: 1.05 }
    ],
    // skins[0] is byte-identical to the pre-E10a hardcoded value in sprites.js
    // (resolveHeroPalette), so the 6 lore heroes keep their exact look.
    skins: [
      { id: "fair", label: "Fair", skin: "#d8b499", skinShade: "#a98268" },
      { id: "tan", label: "Tan", skin: "#c18f6a", skinShade: "#946a4c" },
      { id: "olive", label: "Olive", skin: "#b08a5f", skinShade: "#856641" },
      { id: "brown", label: "Brown", skin: "#8a5a3c", skinShade: "#63402a" },
      { id: "deep", label: "Deep", skin: "#5f3d2b", skinShade: "#42291c" },
      { id: "pale", label: "Pale", skin: "#e8cfc0", skinShade: "#bda08f" }
    ],
    hairs: [
      { id: "chestnut", label: "Chestnut", hair: "#4a2c24", hairHi: "#7c4a3a" },
      { id: "silver", label: "Silver", hair: "#cbd5e1", hairHi: "#e2e8f0" },
      { id: "umber", label: "Umber", hair: "#785a3a", hairHi: "#a37d52" },
      { id: "ink", label: "Ink Black", hair: "#1f2430", hairHi: "#3f495c" },
      { id: "soot", label: "Soot", hair: "#3d2f28", hairHi: "#614c41" },
      { id: "iron", label: "Iron", hair: "#5b6470", hairHi: "#8b95a3" },
      { id: "auburn", label: "Auburn", hair: "#8a3a24", hairHi: "#b95c3a" },
      { id: "gold", label: "Gold", hair: "#b98b3a", hairHi: "#e0b55e" },
      { id: "moss", label: "Moss", hair: "#3f4a2c", hairHi: "#5f6f42" },
      { id: "plum", label: "Plum", hair: "#4a2545", hairHi: "#6f3a68" }
    ],
    cloaks: [
      { id: "crimson", label: "Crimson", hex: "#7f1d1d" },
      { id: "plum", label: "Plum", hex: "#4c1d3d" },
      { id: "pine", label: "Pine", hex: "#2d4034" },
      { id: "teal", label: "Teal", hex: "#1e3a42" },
      { id: "navy", label: "Navy", hex: "#273549" },
      { id: "blood", label: "Blood", hex: "#5c1d24" },
      { id: "slate", label: "Slate", hex: "#37415a" },
      { id: "ochre", label: "Ochre", hex: "#6b4a1f" }
    ],
    armors: [
      { id: "steel", label: "Steel", hex: "#9aa4b2", shade: "#4b5563" },
      { id: "ash", label: "Ash", hex: "#6b7280", shade: "#374151" },
      { id: "iron", label: "Iron", hex: "#8b949e", shade: "#464f5a" },
      { id: "gunmetal", label: "Gunmetal", hex: "#5c6670", shade: "#2f3640" },
      { id: "slate", label: "Slate", hex: "#7a8694", shade: "#434c59" },
      { id: "bone", label: "Bone", hex: "#9aa3ad", shade: "#454d59" },
      { id: "bronze", label: "Bronze", hex: "#a8845a", shade: "#5e472c" },
      { id: "obsidian", label: "Obsidian", hex: "#4b5563", shade: "#22262c" }
    ],
    accents: [
      { id: "gold", label: "Gold", hex: "#c9a25e" },
      { id: "brass", label: "Brass", hex: "#d4af63" },
      { id: "copper", label: "Copper", hex: "#b88940" },
      { id: "silver", label: "Silver", hex: "#94a3b8" },
      { id: "bronze", label: "Bronze", hex: "#c2934c" },
      { id: "ember", label: "Ember", hex: "#c96a3a" }
    ],
    // Archetypes are authoritative for sprite art (sprites.js) and hero math.
    // E10b: defaultGear is the starter kit a created hero joins the party with (D-E10b-2) —
    // the mirror lore hero's kit, granted + equipped by Party.joinCreatedHero().
    // A null slot simply means that archetype starts without that piece.
    archetypes: [
      {
        id: "sword_shield",
        label: "Sword & Shield",
        role: "Vanguard",
        hood: true,
        defaultGear: { weapon: "flame_brand", armor: "knights_plate", accessory: "lion_crest" },
        baseStats: { maxHp: 128, maxMp: 32, str: 24, armour: 16, int: 16, dex: 16 },
        growth: { maxHp: 18, maxMp: 5, str: 4, armour: 3, int: 3, dex: 2 },
        weaknesses: ["phantom"],
        resistances: ["fire"],
        learnset: [
          { level: 1, skillId: "spark_bolt" },
          { level: 1, skillId: "mend" },
          { level: 3, skillId: "valor_hymn" }
        ]
      },
      {
        id: "staff_mage",
        label: "Staff Mage",
        role: "Arcanist",
        hood: false,
        defaultGear: { weapon: "storm_staff", armor: "crimson_robe", accessory: "silver_charm" },
        baseStats: { maxHp: 102, maxMp: 54, str: 14, armour: 12, int: 29, dex: 18 },
        growth: { maxHp: 13, maxMp: 9, str: 2, armour: 2, int: 5, dex: 3 },
        weaknesses: ["ballistic"],
        resistances: ["ice", "phantom"],
        learnset: [
          { level: 1, skillId: "frost_lance" },
          { level: 1, skillId: "volt_arc" },
          { level: 1, skillId: "mend" },
          { level: 2, skillId: "flame_wave" },
          { level: 4, skillId: "sanctuary" }
        ]
      },
      {
        id: "heavy_blade",
        label: "Heavy Blade",
        role: "Bruiser",
        hood: false,
        defaultGear: { weapon: "glacier_blade", armor: "glacial_mail", accessory: null },
        baseStats: { maxHp: 152, maxMp: 18, str: 30, armour: 20, int: 10, dex: 12 },
        growth: { maxHp: 24, maxMp: 3, str: 5, armour: 4, int: 1, dex: 2 },
        weaknesses: ["lightning"],
        resistances: ["physical", "earth"],
        learnset: [
          { level: 1, skillId: "valor_hymn" },
          { level: 3, skillId: "iron_chant" }
        ]
      },
      {
        id: "dual_dagger",
        label: "Dual Dagger",
        role: "Tactician",
        hood: true,
        defaultGear: { weapon: "viper_dagger", armor: "ranger_vest", accessory: "volt_ring" },
        baseStats: { maxHp: 110, maxMp: 42, str: 20, armour: 13, int: 22, dex: 24 },
        growth: { maxHp: 14, maxMp: 7, str: 3, armour: 2, int: 4, dex: 4 },
        weaknesses: ["fire"],
        resistances: ["lightning", "blight"],
        learnset: [
          { level: 1, skillId: "toxic_mist" },
          { level: 1, skillId: "mend" },
          { level: 1, skillId: "iron_chant" },
          { level: 3, skillId: "blizzard" }
        ]
      },
      {
        id: "archer",
        label: "Archer",
        role: "Sage Archer",
        hood: true,
        defaultGear: { weapon: "hunters_bow", armor: null, accessory: null },
        baseStats: { maxHp: 106, maxMp: 48, str: 21, armour: 13, int: 25, dex: 23 },
        growth: { maxHp: 14, maxMp: 8, str: 3, armour: 2, int: 4, dex: 4 },
        weaknesses: ["blight"],
        resistances: ["ice", "earth"],
        learnset: [
          { level: 1, skillId: "blizzard" },
          { level: 1, skillId: "sanctuary" },
          { level: 2, skillId: "volt_arc" }
        ]
      },
      {
        id: "spear_knight",
        label: "Spear Knight",
        role: "Sentinel",
        hood: false,
        defaultGear: { weapon: "sunlit_spear", armor: null, accessory: null },
        baseStats: { maxHp: 160, maxMp: 16, str: 31, armour: 22, int: 9, dex: 11 },
        growth: { maxHp: 25, maxMp: 2, str: 5, armour: 4, int: 1, dex: 1 },
        weaknesses: ["water"],
        resistances: ["fire", "ballistic"],
        learnset: [
          { level: 1, skillId: "valor_hymn" }
        ]
      }
    ],
    names: [
      "Wren", "Corvin", "Mira", "Halloran", "Sable", "Odell", "Tamsin", "Rook",
      "Ysolde", "Dain", "Perrin", "Alba", "Neris", "Orin", "Brina", "Sorel",
      "Vale", "Thessaly", "Marlow", "Ilse", "Garrick", "Nyx", "Elowen", "Bramwell"
    ]
  };

  // Looks up one option inside a part group. Returns null for unknown groups/ids.
  RPG.Data.getCharacterPart = function (groupId, partId) {
    var list = (RPG.Data.CHARACTER_PARTS && RPG.Data.CHARACTER_PARTS[groupId]) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === partId) return list[i];
    }
    return null;
  };
})((window.RPG = window.RPG || {}));
