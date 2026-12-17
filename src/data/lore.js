(function (RPG) {
  RPG.Data = RPG.Data || {};

  // World glossary — one place for the setting's vocabulary.
  //
  // The combat layer already speaks this language: Wayay's lore ("the world as
  // it appears / the world as it is"), the spells "Noumenal Echo" and
  // "Phenomenal Tide", and the "phased" status. This table defines those words
  // once so future UI text (the Phenomenon gate, the run screen) reuses them.
  //
  //   Alefia          — the world. Everything walkable today sits off its coast.
  //   Tutorial Island — subcontinent of Alefia; the authored, fixed campaign.
  //   The Noumena     — reality as it is: the authored campaign + shared rules.
  //   The Phenomena   — reality as it appears: procedurally instantiated runs.
  //
  // E25 — canon pass (D24): the glossary is now the single source of the setting's
  // vocabulary, and the data files point back at it instead of restating it:
  //   heroes.js      hero.lore     -> a LORE id (kind "hero")
  //   gear.js        gear.lore     -> a LORE id (where the piece comes from)
  //   worldMaps.js   map.lore      -> a LORE id (the site it is)
  //   lifeSkills.js  skill.lore    -> a LORE id (where the skill is trained)
  //   monsters.js    species.loreId-> a LORE id (`lore` stays the bestiary text)
  // Every entry is { id, name, kind, blurb } plus an optional `parent` that must
  // resolve to another entry. Data only — no UI, no save key, no engine hook.
  RPG.Data.LORE = {
    alefia: {
      id: "alefia",
      name: "Alefia",
      kind: "world",
      blurb: "The world. Coral coasts, dark woods and highland passes, all under the long shadow of Sinistral Peak."
    },
    tutorial_island: {
      id: "tutorial_island",
      name: "Tutorial Island",
      kind: "subcontinent",
      parent: "alefia",
      blurb: "The subcontinent of Alefia where every journey begins — a fixed, hand-built land that teaches the rules before the world stops obeying them."
    },
    noumena: {
      id: "noumena",
      name: "The Noumena",
      kind: "cosmology",
      blurb: "Reality as it is: the authored campaign and the shared combat rules beneath it. Fixed, reliable, the same for every traveller."
    },
    phenomena: {
      id: "phenomena",
      name: "The Phenomena",
      kind: "cosmology",
      blurb: "Reality as it appears: runs instantiated from a seed. Endlessly recombined, never twice the same, and measured only by what you carry out."
    },
    gaia: {
      id: "gaia",
      name: "Gaia",
      kind: "cosmology",
      parent: "alefia",
      blurb: "The living world-soul beneath Alefia: the soil, waters, and beasts as one breathing organism. Both the Sinistral Blight and reckless crystal extraction wound her; the Nature circle tends her recovery."
    },

    // --- Sites of Tutorial Island (E25) ---
    elcid_village: {
      id: "elcid_village",
      name: "Elcid Village",
      kind: "settlement",
      parent: "tutorial_island",
      blurb: "The last walled village before the wilds. Lantern-lit, frugal and stubborn — its inn keeps a hearth burning for anyone who walks back in alive."
    },
    whispering_woods: {
      id: "whispering_woods",
      name: "Whispering Woods",
      kind: "site",
      parent: "tutorial_island",
      blurb: "Old growth split by a stone bridge and a slow river. Travellers say the canopy repeats what you say — but a half-breath late, and in a voice not quite yours."
    },
    sinistral_peak: {
      id: "sinistral_peak",
      name: "Sinistral Peak",
      kind: "site",
      parent: "tutorial_island",
      blurb: "The crooked tower at the island's high point. Its braziers burn without fuel, its floor hums with pale blue crystal, and the dead inside never stay down for long."
    },
    highland_pass: {
      id: "highland_pass",
      name: "Highland Pass",
      kind: "site",
      parent: "tutorial_island",
      blurb: "A cold rock corridor between the peaks. Frost takes the grass by noon, and storms gather over the ridges as if called."
    },
    ancient_cave: {
      id: "ancient_cave",
      name: "The Ancient Cave",
      kind: "site",
      parent: "tutorial_island",
      blurb: "A rift in the northern rock that the Wardens sealed and never mapped. The old texts call it the place where Alefia stops agreeing with itself."
    },

    // --- Factions, relics & the Peak's shadow ---
    lantern_wardens: {
      id: "lantern_wardens",
      name: "The Lantern Wardens",
      kind: "faction",
      parent: "tutorial_island",
      blurb: "The watch that keeps the lamps of Elcid lit and walks the passes with them. Their one rule: never carry an unlit lantern past the walls."
    },
    sinistral_crystal: {
      id: "sinistral_crystal",
      name: "Sinistral Crystal",
      kind: "relic",
      parent: "sinistral_peak",
      blurb: "Pale blue shards that grow in the Peak's veins. They hum when something is about to happen, and they are the only stone that does not go dark at night."
    },
    sinistral_blight: {
      id: "sinistral_blight",
      name: "The Sinistral Blight",
      kind: "blight",
      parent: "sinistral_peak",
      blurb: "A pale creeping rot that seeps out of Sinistral Peak and lifts the dead where it pools. Fire scatters it; nothing yet has cured it."
    },
    hollow_sovereign: {
      id: "hollow_sovereign",
      name: "The Hollow Sovereign",
      kind: "figure",
      parent: "sinistral_peak",
      blurb: "The crowned thing on the Peak's throne. No chronicle records it arriving — only that the tower was found already kneeling to it."
    },
    companion_rift: {
      id: "companion_rift",
      name: "The Companion Rift",
      kind: "cosmology",
      parent: "phenomena",
      blurb: "Where a caught wild thing stops being an enemy of the Phenomena and becomes a Companion of the Noumena. Whatever steps through fights beside you — as itself, and as it appears."
    },

    // --- The six heroes (E25) — backstories; heroes.js points here via hero.lore ---
    hero_kael: {
      id: "hero_kael",
      name: "Kael",
      kind: "hero",
      parent: "elcid_village",
      blurb: "The first name on Elcid's watch-roll. Kael took the Lantern Wardens' oath the year the Peak's braziers lit themselves, and has been walking toward them ever since — fire holds no fear for him."
    },
    hero_lyra: {
      id: "hero_lyra",
      name: "Lyra",
      kind: "hero",
      parent: "elcid_village",
      blurb: "An Arcanist who studied the noumena in Elcid's back room until the books stopped being enough. She reads the hum of Sinistral Crystal the way other people read weather."
    },
    hero_torin: {
      id: "hero_torin",
      name: "Torin",
      kind: "hero",
      parent: "highland_pass",
      blurb: "Raised on the passes, where you learn that a heavy blade and a patient arm outlast any storm. Torin came down from the ridges carrying a glacier-forged greatsword and very little else."
    },
    hero_vesper: {
      id: "hero_vesper",
      name: "Vesper",
      kind: "hero",
      parent: "whispering_woods",
      blurb: "A tactician who mapped the woods' trails before anyone called it a job. Vesper counts the seconds between a foe's footing and its fall — lightning leaves her unbothered."
    },
    hero_soren: {
      id: "hero_soren",
      name: "Soren",
      kind: "hero",
      parent: "whispering_woods",
      blurb: "A sage archer who learns a beast before he looses at it. His arrows carry the cold of the highlands and a blessing older than the Wardens' lanterns."
    },
    hero_bram: {
      id: "hero_bram",
      name: "Bram",
      kind: "hero",
      parent: "elcid_village",
      blurb: "The last of the village's standing guard. Bram holds the line where the map ends, spear planted, and has never once stepped back from a fire."
    }
  };

  // Glossary lookup by id (returns null when unknown so callers can fall back).
  RPG.Data.getLoreEntry = function (id) {
    return RPG.Data.LORE[id] || null;
  };
})((window.RPG = window.RPG || {}));
