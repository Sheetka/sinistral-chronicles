(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E56 (S-03) — the progressive bestiary: which enemy affinity facts the party has EARNED.
  // Pure (no DOM, no timers). Durable on partyState.bestiary (SAVE_SCHEMA stays 3; a save
  // without the key simply knows nothing):
  //   { [monsterId]: { scanned: true, weak: { fire: true }, resist: { ice: true } } }
  // Sources of knowledge (GENERAL_BIBLE §5.2):
  //   · a hit that lands a weak / resist tier         -> recordHit()
  //   · Examine (the Monster Info window on a foe)     -> reveal(..., false) — every affinity
  //   · Wayay's passive scan at battle start           -> reveal(..., true)  — the first weakness

  function blankEntry() {
    return { scanned: false, weak: {}, resist: {} };
  }

  function hasFacts(entry) {
    return !!(entry && (entry.scanned || Object.keys(entry.weak).length || Object.keys(entry.resist).length));
  }

  // Defensive shape: junk / missing -> {}. Only real booleans survive.
  function normalize(raw) {
    var out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    Object.keys(raw).forEach(function (speciesId) {
      var src = raw[speciesId];
      if (!src || typeof src !== "object" || Array.isArray(src)) return;
      var entry = blankEntry();
      entry.scanned = !!src.scanned;
      ["weak", "resist"].forEach(function (kind) {
        var map = src[kind];
        if (!map || typeof map !== "object" || Array.isArray(map)) return;
        Object.keys(map).forEach(function (el) { if (map[el]) entry[kind][String(el)] = true; });
      });
      if (hasFacts(entry)) out[String(speciesId)] = entry;
    });
    return out;
  }

  // Makes sure the party state carries a usable book; returns it.
  function ensure(partyState) {
    if (!partyState) return null;
    partyState.bestiary = normalize(partyState.bestiary);
    return partyState.bestiary;
  }

  function speciesOf(monsterId) {
    return (RPG.Data.MONSTERS && RPG.Data.MONSTERS[monsterId]) || null;
  }

  function bookEntry(partyState, monsterId, create) {
    var book = ensure(partyState);
    if (!book) return null;
    if (!book[monsterId] && create) book[monsterId] = blankEntry();
    return book[monsterId] || null;
  }

  // A hit landed on an enemy: learn the affinity the game just showed ("weak" or "resist").
  // Returns the kind the FIRST time that element is learned for the species, else null.
  function recordHit(partyState, monsterId, element, affinity) {
    if (!partyState || !monsterId || !element) return null;
    if (affinity !== "weak" && affinity !== "resist") return null;
    // Only a fact the species actually carries can be taught (a bogus call records nothing).
    if (factsOf(String(monsterId), affinity).indexOf(element) === -1) return null;
    var entry = bookEntry(partyState, String(monsterId), true);
    if (!entry) return null;
    if (entry[affinity][element]) return null;
    entry[affinity][element] = true;
    return affinity;
  }

  // Examine / Wayay: reveal facts for a species. onlyFirst = Wayay's scan (the species'
  // first weakness only); otherwise the whole weakness + resistance list and `scanned`.
  // Returns how many NEW facts were learned (0 = nothing new).
  function reveal(partyState, monsterId, onlyFirst) {
    if (!partyState || !monsterId) return 0;
    var species = speciesOf(String(monsterId));
    if (!species) return 0;
    var entry = bookEntry(partyState, String(monsterId), true);
    if (!entry) return 0;
    var weak = species.weaknesses || [];
    var resist = species.resistances || [];
    var learned = 0;
    if (onlyFirst) {
      var first = weak[0];
      if (first && !entry.weak[first]) { entry.weak[first] = true; learned += 1; }
      return learned;
    }
    entry.scanned = true;
    weak.forEach(function (el) { if (!entry.weak[el]) { entry.weak[el] = true; learned += 1; } });
    resist.forEach(function (el) { if (!entry.resist[el]) { entry.resist[el] = true; learned += 1; } });
    return learned;
  }

  function factsOf(monsterId, kind) {
    var species = speciesOf(String(monsterId));
    if (!species) return [];
    return (kind === "weak" ? species.weaknesses : species.resistances) || [];
  }

  function isKnown(partyState, monsterId, kind, element) {
    var book = partyState && partyState.bestiary;
    var entry = book && book[String(monsterId)];
    return !!(entry && entry[kind] && entry[kind][element]);
  }

  function isScanned(partyState, monsterId) {
    var book = partyState && partyState.bestiary;
    var entry = book && book[String(monsterId)];
    return !!(entry && entry.scanned);
  }

  // Known element ids for a species, in the species table's order.
  function knownOf(partyState, monsterId, kind) {
    return factsOf(monsterId, kind).filter(function (el) {
      return isKnown(partyState, monsterId, kind, el);
    });
  }

  function elementShort(el) {
    var def = (RPG.Data.ELEMENTS || {})[el];
    return def ? def.short : String(el);
  }

  // "FIR · ???" — earned elements by short label, the rest as ???, "—" when the species
  // has none. `allKnown` shows the full list (heroes, companions, fully scanned species).
  function listLabel(partyState, monsterId, kind, allKnown) {
    var list = factsOf(monsterId, kind);
    if (!list.length) return "—";
    return list.map(function (el) {
      if (!allKnown && !isKnown(partyState, monsterId, kind, el)) return "???";
      return elementShort(el);
    }).join(" · ");
  }

  // U-02 — the micro-dots an enemy plate may draw: only what has been earned.
  function plateMarks(partyState, monsterId) {
    return {
      weak: knownOf(partyState, monsterId, "weak"),
      resist: knownOf(partyState, monsterId, "resist")
    };
  }

  RPG.Engine.Bestiary = {
    normalize: normalize,
    ensure: ensure,
    recordHit: recordHit,
    reveal: reveal,
    isKnown: isKnown,
    isScanned: isScanned,
    knownOf: knownOf,
    listLabel: listLabel,
    plateMarks: plateMarks
  };
})((window.RPG = window.RPG || {}));
