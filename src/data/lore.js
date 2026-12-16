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
    }
  };

  // Glossary lookup by id (returns null when unknown so callers can fall back).
  RPG.Data.getLoreEntry = function (id) {
    return RPG.Data.LORE[id] || null;
  };
})((window.RPG = window.RPG || {}));
