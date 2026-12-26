(function (RPG) {
  RPG.Data = RPG.Data || {};

  // 6 original recruitable heroes (4 active in battle + 2 in Reserve).
  // D113: every hero rides one of TWO shared base bodies — baseBody "a" (male:
  // kael · halvard · gideon · astrid) or "b" (female: mirabel · vesper); the six painted
  // per-hero bodies are retired. baseBody rides on the visual palette
  // (Avatar.getHeroVisual) and keys the sprite cache (sprites.js paletteHash).
  // T0116: canon ids — mirabel (was lyra) · halvard (was torin) · gideon (was soren) ·
  // astrid (was bram). RPG.Data.LEGACY_HERO_IDS maps the old ids for old saves.
  RPG.Data.HEROES = {
    kael: {
      id: "kael",
      name: "Kael",
      role: "Vanguard",
      lore: "hero_kael",
      spriteKey: "hero_kael",
      archetype: "sword_shield",
      baseBody: "a",
      palette: { hair: "#4a2c24", hairHi: "#7c4a3a", cloak: "#7f1d1d", armor: "#9aa4b2", armorShade: "#4b5563", accent: "#c9a25e", hood: true },
      baseStats: { maxHp: 128, maxMp: 32, atk: 24, def: 16, mag: 16, agi: 16 },
      growth: { maxHp: 18, maxMp: 5, atk: 4, def: 3, mag: 3, agi: 2 },
      faction: "Lantern Wardens",
      factionNote: "Warden oil duty vs. Kael's refusal to abandon Oren.",
      worldName: "Olam",
      weaknesses: ["phantom"],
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
    mirabel: {
      id: "mirabel",
      name: "Mirabel",
      role: "Arcanist",
      lore: "hero_mirabel",
      spriteKey: "hero_mirabel",
      archetype: "staff_mage",
      baseBody: "b",
      palette: { hair: "#cbd5e1", hairHi: "#e2e8f0", cloak: "#4c1d3d", armor: "#6b7280", armorShade: "#374151", accent: "#d4af63", hood: false },
      baseStats: { maxHp: 102, maxMp: 54, atk: 14, def: 12, mag: 29, agi: 18 },
      growth: { maxHp: 13, maxMp: 9, atk: 2, def: 2, mag: 5, agi: 3 },
      faction: "Excommunicated Choir",
      factionNote: "Twin soul-engineering cages vs. Babel's Spine hubris.",
      worldName: "Keteris",
      weaknesses: ["ballistic"],
      resistances: ["ice", "phantom"],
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
    halvard: {
      id: "halvard",
      name: "Halvard",
      role: "Bruiser",
      lore: "hero_halvard",
      spriteKey: "hero_halvard",
      archetype: "heavy_blade",
      baseBody: "a",
      palette: { hair: "#785a3a", hairHi: "#a37d52", cloak: "#2d4034", armor: "#8b949e", armorShade: "#464f5a", accent: "#b88940", hood: false },
      baseStats: { maxHp: 152, maxMp: 18, atk: 30, def: 20, mag: 10, agi: 12 },
      growth: { maxHp: 24, maxMp: 3, atk: 5, def: 4, mag: 1, agi: 2 },
      faction: "Ashbound Foundry",
      factionNote: "Collarbone Foundry debt vs. romanticized poverty.",
      worldName: "Malkuth",
      weaknesses: ["lightning"],
      resistances: ["physical", "earth"],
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
      lore: "hero_vesper",
      spriteKey: "hero_vesper",
      archetype: "dual_dagger",
      baseBody: "b",
      palette: { hair: "#1f2430", hairHi: "#3f495c", cloak: "#1e3a42", armor: "#5c6670", armorShade: "#2f3640", accent: "#94a3b8", hood: true },
      baseStats: { maxHp: 110, maxMp: 42, atk: 20, def: 13, mag: 22, agi: 24 },
      growth: { maxHp: 14, maxMp: 7, atk: 3, def: 2, mag: 4, agi: 4 },
      faction: "Fallen Verdant Canopy / Smuggler",
      factionNote: "Steals maps and smuggles contraband at Old Jonah's pier.",
      worldName: "Olam",
      weaknesses: ["fire"],
      resistances: ["lightning", "blight"],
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
    gideon: {
      id: "gideon",
      name: "Gideon",
      role: "Sage Archer",
      lore: "hero_gideon",
      spriteKey: "hero_gideon",
      archetype: "archer",
      baseBody: "a",
      palette: { hair: "#3d2f28", hairHi: "#614c41", cloak: "#273549", armor: "#7a8694", armorShade: "#434c59", accent: "#c9a25e", hood: true },
      baseStats: { maxHp: 106, maxMp: 48, atk: 21, def: 13, mag: 25, agi: 23 },
      growth: { maxHp: 14, maxMp: 8, atk: 3, def: 2, mag: 4, agi: 4 },
      faction: "Verdant Canopy Keepers",
      factionNote: "Views Elcid's Beacon as a collar; trusts Wayay over humans.",
      worldName: "Olam",
      weaknesses: ["blight"],
      resistances: ["ice", "earth"],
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
    astrid: {
      id: "astrid",
      name: "Astrid",
      role: "Sentinel",
      lore: "hero_astrid",
      spriteKey: "hero_astrid",
      archetype: "spear_knight",
      baseBody: "b",
      palette: { hair: "#5b6470", hairHi: "#8b95a3", cloak: "#5c1d24", armor: "#9aa3ad", armorShade: "#454d59", accent: "#c2934c", hood: false },
      baseStats: { maxHp: 160, maxMp: 16, atk: 31, def: 22, mag: 9, agi: 11 },
      growth: { maxHp: 25, maxMp: 2, atk: 5, def: 4, mag: 1, agi: 1 },
      faction: "Old-Guard Lantern Warden",
      factionNote: "Barred Elcid's south gate against refugees due to oil limits.",
      worldName: "Olam",
      weaknesses: ["water"],
      resistances: ["fire", "ballistic"],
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

  // T0116: the pre-rename hero ids -> canon ids. Used by Party.rehydrate to migrate an old
  // snapshot (roster keys, activeIds, leaderId, gear holders) so no save loses its heroes.
  RPG.Data.LEGACY_HERO_IDS = {
    lyra: "mirabel",
    torin: "halvard",
    soren: "gideon",
    bram: "astrid"
  };

  // Canon id for any hero id (legacy ids map forward; everything else — including created
  // avatars such as "custom_3" — passes through untouched).
  RPG.Data.canonHeroId = function (id) {
    return (typeof id === "string" && Object.prototype.hasOwnProperty.call(RPG.Data.LEGACY_HERO_IDS, id))
      ? RPG.Data.LEGACY_HERO_IDS[id]
      : id;
  };
})((window.RPG = window.RPG || {}));
