(function (RPG) {
  RPG.Data = RPG.Data || {};

  // =========================================================================
  // ITEM CATALOG (E9) — one read-only view over RPG.Data.GEAR (equipment) and
  // RPG.Data.ITEMS (consumables). The authored tables stay untouched; the
  // catalog only indexes them, so it can never drift out of sync.
  // Consumers (bag UI, E10b starting kit, E11 gear layers, E13 unlocks) read
  // from here instead of poking at GEAR/ITEMS separately.
  // =========================================================================
  var SLOT_ICONS = { weapon: "⚔", armor: "🛡", accessory: "✦" };

  function normalizeGear(id, g) {
    return {
      id: id,
      name: g.name || id,
      kind: "gear",
      category: g.slot || "gear", // weapon | armor | accessory
      slot: g.slot || null,
      icon: SLOT_ICONS[g.slot] || "•",
      description: g.description || "",
      stats: g.stats || {},
      ipSkillId: g.ipSkillId || null
    };
  }

  function normalizeItem(id, it) {
    return {
      id: id,
      name: it.name || id,
      kind: "item",
      category: it.category || "item", // consumable (gathering resources will join here)
      slot: null,
      icon: it.icon || "•",
      color: it.color || null,
      description: it.description || "",
      stats: {},
      ipSkillId: null,
      healHp: it.healHp || 0,
      healMp: it.healMp || 0
    };
  }

  function buildCatalog() {
    var entries = [];
    var index = {};
    var categories = {};

    function add(entry) {
      if (!entry || !entry.id || index[entry.id]) return; // first definition wins; ids are unique
      index[entry.id] = entry;
      entries.push(entry);
      if (!categories[entry.category]) categories[entry.category] = [];
      categories[entry.category].push(entry.id);
    }

    var gear = RPG.Data.GEAR || {};
    Object.keys(gear).forEach(function (id) { add(normalizeGear(id, gear[id])); });

    var items = RPG.Data.ITEMS || {};
    Object.keys(items).forEach(function (id) { add(normalizeItem(id, items[id])); });

    return { entries: entries, index: index, categories: categories };
  }

  var built = buildCatalog();

  RPG.Data.ITEM_CATALOG = {
    entries: built.entries,
    categories: built.categories,
    has: function (id) { return !!built.index[id]; },
    get: function (id) { return built.index[id] || null; },
    getName: function (id) { var e = built.index[id]; return e ? e.name : String(id); },
    getIcon: function (id) { var e = built.index[id]; return e ? e.icon : "•"; },
    getCategory: function (id) { var e = built.index[id]; return e ? e.category : null; },
    getDescription: function (id) { var e = built.index[id]; return e ? e.description : ""; },
    byCategory: function (category) {
      return (built.categories[category] || []).map(function (id) { return built.index[id]; });
    },
    allIds: function () {
      return built.entries.map(function (e) { return e.id; });
    }
  };
})((window.RPG = window.RPG || {}));
