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
      name: "Malkuth",
      kind: "world",
      // E51 (D249) — faction-specific world names (locked 2026-12-17, user): the Foundry says
      // Malkuth, the Covenant Choir says Keteris, the Lantern Wardens / Verdant Canopy say Olam
      // (D265, 2026-12-19: the fourth faction's id is `verdant`).
      // Common / map name = Malkuth (RPG.Data.getWorldName below). The id `alefia` stays.
      knownAs: { foundry: "Malkuth", choir: "Keteris", warden: "Olam", verdant: "Olam" },
      blurb: "The world. Coral coasts, dark woods and highland passes, all under the long shadow of Sinistral Peak."
    },
    tutorial_island: {
      id: "tutorial_island",
      name: "The Vestibule",
      kind: "subcontinent",
      parent: "alefia",
      blurb: "The subcontinent of Malkuth where every journey begins — a fixed, hand-built land that teaches the rules before the world stops obeying them."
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
      blurb: "The living world-soul beneath Malkuth: the soil, waters, and beasts as one breathing organism. Both the Sinistral Blight and reckless crystal extraction wound her; the Nature circle tends her recovery."
    },
    astral_ether: {
      id: "astral_ether",
      name: "The Astral Ether",
      kind: "cosmology",
      parent: "noumena",
      blurb: "The permanent spiritual plane beneath The Noumena. Bodies rot and minds forget, but the soul endures in the Ether — carrying its true scars and recollections across every descent."
    },
    the_husk: {
      id: "the_husk",
      name: "The Husk",
      kind: "cosmology",
      parent: "phenomena",
      blurb: "The temporary vessel that anchors a soul to the waking world. When a husk is severed from its soul — or bound to another's will — it walks the Blight as an uncanny, hollow thing."
    },
    soul_engineering: {
      id: "soul_engineering",
      name: "Soul-Engineering",
      kind: "canon",
      parent: "astral_ether",
      blurb: "The unspoken craft shared by priests and brokers alike: using symbols, hymns, and contracts as rituals to bend, tether, or harvest the souls of the willing and the desperate."
    },
    the_ledger_tether: {
      id: "the_ledger_tether",
      name: "The Ledger's Tether",
      kind: "canon",
      parent: "soul_engineering",
      blurb: "A modern ritual disguised as commerce. Through quotas, debt-charms, and endless shift-work, the Foundry binds the living to the Rift far more tightly than any iron chain."
    },
    the_cipher_seed: {
      id: "the_cipher_seed",
      name: "The Cipher Seed",
      kind: "cosmology",
      parent: "phenomena",
      blurb: "Every descent into The Phenomena is stamped by a Cipher etched into the north gate. The Choir calls it proof of fixed fate; the Wardens say your choices inside the seed are the only free will left."
    },
    brass_beacon: {
      id: "brass_beacon",
      name: "The Brass Lamp Beacon",
      kind: "canon",
      parent: "lantern_wardens",
      blurb: "Elcid's brass street lamps act as a tether in the Astral Ether, pulling defeated Wardens back into mended husks before they drift into Revenants. When the lantern goes out, the tether snaps."
    },
    crystal_scar: {
      id: "crystal_scar",
      name: "Gaia's Scar Tissue",
      kind: "canon",
      parent: "gaia",
      blurb: "Where the Rift tore into Gaia, raw Astral Ether bled into stone and hardened into Sinistral Crystals — ground into powder by the Foundry, carved into runes by the Choir, and mourned by the Verdant Canopy."
    },
    phased_state: {
      id: "phased_state",
      name: "The Phased State",
      kind: "cosmology",
      parent: "astral_ether",
      blurb: "When a husk slips halfway out of The Noumena into the Astral Ether. Steel passes harmlessly through an unanchored shell, though the mind risks forgetting how to return."
    },
    intrinsic_power: {
      id: "intrinsic_power",
      name: "Intrinsic Power (Anamnesis)",
      kind: "canon",
      parent: "soul_engineering",
      blurb: "The bound memory sleeping inside forged gear. Friction in battle awakens the weapon's True Form for a single strike, ignoring mortal limits."
    },
    lantern_tether_cap: {
      id: "lantern_tether_cap",
      name: "The Four-Soul Tether",
      kind: "canon",
      parent: "lantern_wardens",
      blurb: "One brass lantern can anchor at most four living souls and a single stray astral fragment beyond Elcid's walls. Anyone left behind must remain inside the Beacon's reach."
    },
    salvage_tax: {
      id: "salvage_tax",
      name: "The Salvage Tax",
      kind: "canon",
      parent: "the_ledger_tether",
      blurb: "The Ashbound Foundry's half-price buyback law: anything dragged out of The Phenomena is classed as unverified salvage until the Foundry skims fifty percent to stamp it legal."
    },

    // --- Ticket 02 (D286, 2026-12-20) — the Valley's names for its anomalies -----------
    // Three factions, three words for the same eight things (RPG.Data.ELCID_ANOMALIES).
    anomaly_errata: {
      id: "anomaly_errata",
      name: "Errata",
      kind: "canon",
      parent: "lantern_wardens",
      blurb: "What the Lantern Wardens call the anomalies of Elcid Valley: entries the ledger has to correct, struck through in red ink and walked out of the world."
    },
    anomaly_uncounted: {
      id: "anomaly_uncounted",
      name: "The Uncounted",
      kind: "canon",
      parent: "elcid_village",
      blurb: "The Ashbound Foundry's word for anomalies — things that never made it onto the tally. If it cannot be weighed, it is scrapped."
    },
    anomaly_frayed: {
      id: "anomaly_frayed",
      name: "The Frayed",
      kind: "canon",
      parent: "elcid_village",
      blurb: "The Excommunicated Choir's word for anomalies: threads pulled loose from the weave. The Choir sings them back down into the pattern."
    },

    // --- Sites of The Vestibule (E25) ---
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
      name: "Sheol (The Ninefold Pit)",
      kind: "site",
      parent: "tutorial_island",
      blurb: "A rift in the northern rock that the Wardens sealed and never mapped. The old texts call it the place where Malkuth stops agreeing with itself."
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
      name: "The False Demiurge",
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
      blurb: "The first name on Elcid's watch-roll. Kael took the Lantern Wardens' oath the year the Peak's braziers lit themselves, and has been walking toward them ever since — fire holds no fear for him.",
      unredacted: "Virgil never logged Oren as dead. In Sister Cassia's sealed chapel register, Oren's soul-weight is still marked \"drawn, unreturned\" somewhere inside Sheol.",
    },
    hero_mirabel: {
      id: "hero_mirabel",
      name: "Mirabel",
      kind: "hero",
      parent: "elcid_village",
      blurb: "An Arcanist who studied the noumena in Elcid's back room until the books stopped being enough. She reads the hum of Sinistral Crystal the way other people read weather.",
      unredacted: "The night she was barred from the vault, Mirabel tore three pages from Cassia's Blue Chest manifest. One lists a Cipher Seed and a delivery date three weeks in the future.",
    },
    hero_halvard: {
      id: "hero_halvard",
      name: "Halvard",
      kind: "hero",
      parent: "highland_pass",
      blurb: "Raised on the passes, where you learn that a heavy blade and a patient arm outlast any storm. Halvard came down from Purgatory Ridge hauling a glacier-forged greatsword and very little else.",
      unredacted: "An anonymous Choir transfer paid off Halvard's debt-charm two years ago. Master Tubal never canceled the writ because Halvard hauls more crystal than any three men.",
    },
    hero_vesper: {
      id: "hero_vesper",
      name: "Vesper",
      kind: "hero",
      parent: "whispering_woods",
      blurb: "A tactician who mapped the woods' trails before anyone called it a job. Vesper counts the seconds between a foe's footing and its fall — lightning leaves her unbothered.",
      unredacted: "Vesper deliberately misdrew two ravines on the copy she sold Tubal, steering a Foundry survey crew straight into a Thornback nest. She plays both sides and sleeps with her dagger bare.",
    },
    hero_gideon: {
      id: "hero_gideon",
      name: "Gideon",
      kind: "hero",
      parent: "whispering_woods",
      blurb: "A sage archer who learns a beast before he looses at it. His arrows carry the cold of the highlands and a blessing older than the Wardens' lanterns.",
      unredacted: "Years ago, Gideon snuffed an outlying Warden road-lamp on purpose to prove the dead would stay buried without the Beacon. They did not, and he still wears the soot-stained bow-glove from that night.",
    },
    hero_astrid: {
      id: "hero_astrid",
      name: "Astrid",
      kind: "hero",
      parent: "elcid_village",
      blurb: "Last veteran of Elcid's standing guard. Astrid holds the line where the map ends, spear planted, and has never stepped back from a fire.",
      unredacted: "Astrid keeps eleven bent copper coat-buttons sewn inside her cloak hem from the gate-ditch after the surge, counting them before every descent.",
    }
  };


  // E-?? (D-??) — canon 6-hero cast lock: the party friction pairs (from BIBLE §4.1
  // "Party Friction Hooks"). Keyed by the pair label.
  RPG.Data.PARTY_FRICTION = {
    "Astrid vs. Kael": "literal Warden oil duty vs. Kael's refusal to abandon Oren.",
    "Mirabel vs. Astrid": "twin soul-engineering cages vs. Babel's Spine hubris.",
    "Gideon vs. Vesper": "betrayed Verdant Canopy trails vs. starving logging camps.",
    "Halvard vs. everyone": "collarbone Foundry debt vs. romanticized poverty."
  };
  // Glossary lookup by id (returns null when unknown so callers can fall back).
  RPG.Data.getLoreEntry = function (id) {
    return RPG.Data.LORE[id] || null;
  };

  // E51 (D249) — faction-specific world names (locked 2026-12-17, user): to keep the player
  // unsure of where they really are, each faction names the world by its own creed — the
  // Ashbound Foundry says Malkuth, the Covenant Choir says Keteris, and the Lantern Wardens /
  // Verdant Canopy say Olam. The common / map name is Malkuth; an unknown faction falls back to it.
  // D265 (2026-12-19): the fourth faction is Verdant Canopy — id `verdant` (was `wildgrove`);
  // the legacy key still resolves so an old id never silently reads as Malkuth.
  var FACTION_WORLD_NAMES = { foundry: "Malkuth", choir: "Keteris", warden: "Olam", verdant: "Olam", wildgrove: "Olam" };
  RPG.Data.WORLD_NAMES = { common: "Malkuth", byFaction: FACTION_WORLD_NAMES };
  RPG.Data.getWorldName = function (factionId) {
    return Object.prototype.hasOwnProperty.call(FACTION_WORLD_NAMES, factionId) ? FACTION_WORLD_NAMES[factionId] : "Malkuth";
  };
})((window.RPG = window.RPG || {}));
