(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E36 (D151–D154) — achievements engine (pure: no DOM, no canvas, no timers).
  // Owns the durable running totals (partyState.stats / partyState.achievements) and the
  // unlock check:
  //   bump / markSpecies / markArea  — the counter writers the battle, world and vendor hooks call
  //   collect(partyState, meta)      — returns the rows that just unlocked (and appends their ids)
  //   snapshot(partyState, meta)     — the view model the Trophies window renders
  //   points(partyState)             — unlocked count = the skill-tree currency (E13, D150)
  // The 16 rows live in src/data/achievements.js; the saves live in party.js (SAVE_SCHEMA 3).
  // meta.lifeSkills is read for the gatherer goal (it lives in the save envelope, not the party).

  // E52 — revives (Tether Pull), campfires (the floor 3/6/9 pause), flawlessFloors (no hero down).
  // E57 — weakHits (a hero hit an elemental weakness), absorbSeen (a foe swallowed an element).
  // E53 — staggers (a weakness hit knocked a foe back in the turn order), heaviesBroken (a
  // telegraphed boss heavy was broken before it landed), companionWeakHits (Wayay / a caught
  // beast struck an elemental weakness).
  // E68 — idlePayouts (an idle payout the Canonical Clock contract accepted).
  // E56 — weakDiscovered (a weakness learned by hitting a foe), weakRevealed (a foe's
  // affinities read with Examine).
  // E38 — crafted (items forged), gearUpgrades (tempers paid), plus the two derived keys
  // gearMaxLevel (best temper level in the inventory) and recipesCrafted (the recipe ids
  // crafted at least once — targetKey: "recipesTotal").
  var COUNTERS = ["kills", "catches", "steps", "playtime", "goldEarned", "chestsOpened", "heroesCreated",
    "revives", "campfires", "flawlessFloors", "weakHits", "absorbSeen",
    "staggers", "heaviesBroken", "companionWeakHits", "idlePayouts",
    "weakDiscovered", "weakRevealed", "crafted", "gearUpgrades"];

  function rows() {
    var t = RPG.Data && RPG.Data.ACHIEVEMENTS;
    return (t && t.length) ? t : [];
  }

  function rowById(id) {
    var list = rows();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function nonNeg(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) return 0;
    return n;
  }

  // Fresh running totals — a brand-new game starts empty (D154).
  function defaultStats() {
    return {
      kills: 0,
      catches: 0,
      steps: 0,
      playtime: 0,
      goldEarned: 0,
      chestsOpened: 0,
      heroesCreated: 0,
      revives: 0,
      campfires: 0,
      flawlessFloors: 0,
      weakHits: 0,
      absorbSeen: 0,
      staggers: 0,
      heaviesBroken: 0,
      companionWeakHits: 0,
      idlePayouts: 0,
      weakDiscovered: 0,
      weakRevealed: 0,
      crafted: 0,
      gearUpgrades: 0,
      speciesKilled: {},
      areasVisited: [],
      recipesCrafted: []
    };
  }

  // Defensive defaults: a save without the keys (or with junk in them) rehydrates to zeros.
  function normalizeStats(raw) {
    var out = defaultStats();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    COUNTERS.forEach(function (key) { out[key] = nonNeg(raw[key]); });
    if (raw.speciesKilled && typeof raw.speciesKilled === "object") {
      Object.keys(raw.speciesKilled).forEach(function (id) {
        if (raw.speciesKilled[id]) out.speciesKilled[id] = true;
      });
    }
    if (Array.isArray(raw.areasVisited)) {
      raw.areasVisited.forEach(function (key) {
        if (typeof key === "string" && key && out.areasVisited.indexOf(key) === -1) out.areasVisited.push(key);
      });
    }
    // E38 — the forge's recipe book: only ids that exist in the table survive, no duplicates.
    if (Array.isArray(raw.recipesCrafted)) {
      var known = (RPG.Data && RPG.Data.RECIPES) || {};
      raw.recipesCrafted.forEach(function (id) {
        if (typeof id === "string" && id && Object.prototype.hasOwnProperty.call(known, id) &&
            out.recipesCrafted.indexOf(id) === -1) out.recipesCrafted.push(id);
      });
    }
    return out;
  }

  // Only ids that still exist in the table survive; duplicates are dropped.
  function normalizeUnlocked(raw) {
    var out = [];
    (Array.isArray(raw) ? raw : []).forEach(function (id) {
      if (rowById(id) && out.indexOf(id) === -1) out.push(id);
    });
    return out;
  }

  // Makes sure a party state carries a usable stats object + achievements array.
  function ensure(partyState) {
    if (!partyState) return null;
    partyState.stats = normalizeStats(partyState.stats);
    if (!Array.isArray(partyState.achievements)) partyState.achievements = [];
    partyState.achievements = normalizeUnlocked(partyState.achievements);
    return partyState;
  }

  // Adds to one running total ("kills" / "catches" / "steps" / "playtime" / "goldEarned" /
  // "chestsOpened"). A no-op on an unknown key or a non-numeric amount.
  function bump(partyState, key, amount) {
    if (!partyState) return null;
    ensure(partyState);
    if (COUNTERS.indexOf(key) === -1) return partyState.stats;
    partyState.stats[key] = nonNeg(partyState.stats[key]) + nonNeg(amount);
    return partyState.stats;
  }

  // Records a monster species faced in a won battle.
  function markSpecies(partyState, monsterId) {
    if (!partyState || !monsterId) return null;
    ensure(partyState);
    partyState.stats.speciesKilled[String(monsterId)] = true;
    return partyState.stats;
  }

  // Records a visited area ("overworld:" / "instance:instance_elcid" — the main.js _areaKey()).
  function markArea(partyState, areaKey) {
    if (!partyState || !areaKey) return null;
    ensure(partyState);
    var key = String(areaKey);
    if (partyState.stats.areasVisited.indexOf(key) === -1) partyState.stats.areasVisited.push(key);
    return partyState.stats;
  }

  function maxHeroLevel(partyState) {
    var roster = (partyState && partyState.roster) || {};
    var max = 0;
    Object.keys(roster).forEach(function (id) {
      var lvl = Number(roster[id] && roster[id].level);
      if (isFinite(lvl) && lvl > max) max = lvl;
    });
    return max;
  }

  // E38 — the highest temper level (+1 / +2) among the party's gear instances.
  function maxGearLevel(partyState) {
    var inv = (partyState && Array.isArray(partyState.inventory)) ? partyState.inventory : [];
    var max = 0;
    inv.forEach(function (inst) {
      var lvl = Number(inst && inst.level);
      if (isFinite(lvl) && lvl > max) max = Math.floor(lvl);
    });
    return max;
  }

  // Highest level across every hero for one gather skill — or for all of them when skillId is null
  // (meta.lifeSkills: heroId -> skillId -> { level, xp }).
  function maxSkillLevel(lifeSkills, skillId) {
    if (!lifeSkills || typeof lifeSkills !== "object") return 0;
    var max = 0;
    Object.keys(lifeSkills).forEach(function (heroId) {
      var hero = lifeSkills[heroId];
      if (!hero || typeof hero !== "object") return;
      var ids = skillId ? [skillId] : Object.keys(hero);
      ids.forEach(function (id) {
        var entry = hero[id];
        var lvl = Number(entry && entry.level);
        if (isFinite(lvl) && lvl > max) max = lvl;
      });
    });
    return max;
  }

  // E4/E5 — the Phenomenon totals (meta.phenomenon, normalized defensively for an old save).
  function phenomenonOf(meta) {
    var RunState = RPG.Engine && RPG.Engine.RunState;
    if (RunState && RunState.normalizePhenomenon) return RunState.normalizePhenomenon(meta && meta.phenomenon);
    return { bestScore: 0, bestFloor: 0, totalFloorsCleared: 0, blueFound: {} };
  }

  // What the row's statKey reads right now: a running total or a value derived from live state.
  function valueFor(statKey, partyState, meta) {
    var stats = normalizeStats(partyState && partyState.stats);
    switch (statKey) {
      case "kills": return stats.kills;
      case "catches": return stats.catches;
      case "steps": return stats.steps;
      case "playtime": return stats.playtime;
      case "goldEarned": return stats.goldEarned;
      case "chestsOpened": return stats.chestsOpened;
      case "heroesCreated": return stats.heroesCreated;
      case "revives": return stats.revives;
      case "campfires": return stats.campfires;
      case "flawlessFloors": return stats.flawlessFloors;
      case "weakHits": return stats.weakHits;
      case "absorbSeen": return stats.absorbSeen;
      case "staggers": return stats.staggers;
      case "heaviesBroken": return stats.heaviesBroken;
      case "companionWeakHits": return stats.companionWeakHits;
      case "idlePayouts": return stats.idlePayouts;
      case "weakDiscovered": return stats.weakDiscovered;
      case "weakRevealed": return stats.weakRevealed;
      case "crafted": return stats.crafted;
      case "gearUpgrades": return stats.gearUpgrades;
      case "species": return Object.keys(stats.speciesKilled).length;
      case "areas": return stats.areasVisited.length;
      case "gearOwned": return (partyState && Array.isArray(partyState.inventory)) ? partyState.inventory.length : 0;
      // E38 — the best temper level (+1 / +2) on any gear instance the party owns.
      case "gearMaxLevel": return maxGearLevel(partyState);
      case "recipesCrafted": return stats.recipesCrafted.length;
      // E39 — the Lantern Warden Ledger: the closed entries are derived from the durable
      // counters (src/engine/quests.js) — no new save field.
      case "questsDone": return (RPG.Engine.Quests && RPG.Engine.Quests.doneCount) ? RPG.Engine.Quests.doneCount(partyState, meta) : 0;
      case "heroLevel": return maxHeroLevel(partyState);
      case "skillMax": return maxSkillLevel(meta && meta.lifeSkills, null);
      // E4/E5 — the Phenomenon (meta.phenomenon)
      case "phenomenonFloors": return phenomenonOf(meta).totalFloorsCleared;
      case "phenomenonFloor": return phenomenonOf(meta).bestFloor;
      case "phenomenonBlue": return Object.keys(phenomenonOf(meta).blueFound).length;
      case "phenomenonBest": return phenomenonOf(meta).bestScore;
      case "factionTierMax": {
        var metaFaction = (meta && meta.factionWeight && meta.factionWeight.faction) || {};
        var maxTier = 0;
        RPG.Engine.FactionWeight.FACTIONS.forEach(function (id) {
          var tier = RPG.Engine.FactionWeight.getTier(metaFaction[id] || 0);
          var tierNum = (tier === "Tier0") ? 0 : (tier === "Tier1") ? 1 : (tier === "Tier2") ? 2 : 3;
          if (tierNum > maxTier) maxTier = tierNum;
        });
        return maxTier;
      }
      case "factionTiersEqual": {
        var metaFaction = (meta && meta.factionWeight && meta.factionWeight.faction) || {};
        var tiers = RPG.Engine.FactionWeight.FACTIONS.map(function (id) {
          return RPG.Engine.FactionWeight.getTier(metaFaction[id] || 0);
        });
        var first = tiers[0];
        var allEqual = tiers.every(function (t) { return t === first; });
        if (!allEqual) return 0;
        var tierNum = (first === "Tier0") ? 0 : (first === "Tier1") ? 1 : (first === "Tier2") ? 2 : 3;
        return (tierNum > 0) ? 1 : 0;
      }
      default: return 0;
    }
  }

  // The target that unlocks a row — areas and recipes are data-driven.
  function targetFor(row) {
    if (!row) return 0;
    if (row.targetKey === "areasTotal") {
      var instances = (RPG.Data && RPG.Data.INSTANCES) || {};
      return 1 + Object.keys(instances).length;
    }
    if (row.targetKey === "recipesTotal") {
      var recipes = (RPG.Data && RPG.Data.RECIPES) || {};
      return Object.keys(recipes).length;
    }
    // E39 — the Lantern Warden Ledger is data-driven too (every authored entry).
    if (row.targetKey === "questsTotal") {
      var quests = (RPG.Data && RPG.Data.QUESTS) || [];
      return quests.length;
    }
    return nonNeg(row.target);
  }

  function unlockedIds(partyState) {
    return normalizeUnlocked(partyState && partyState.achievements);
  }

  // Progress for one row: raw value / target drive the unlock, shown value / target the bar.
  function progressFor(row, partyState, meta, unlocked) {
    var ids = unlocked || unlockedIds(partyState);
    var done = ids.indexOf(row.id) !== -1;
    var value = valueFor(row.statKey, partyState, meta);
    var target = targetFor(row);
    var scale = nonNeg(row.scale) || 1;
    var pct = target > 0 ? Math.max(0, Math.min(100, Math.round((value / target) * 100))) : 0;
    return {
      value: value,
      target: target,
      shownValue: Math.floor(Math.min(value, target) / scale),
      shownTarget: Math.floor(target / scale),
      pct: done ? 100 : pct,
      unlocked: done,
      hidden: !!row.secret && !done
    };
  }

  // Unlocks every row whose goal is met and returns the rows that just unlocked (newest last).
  // Idempotent: an already-unlocked row is never returned twice.
  function collect(partyState, meta) {
    if (!partyState) return [];
    ensure(partyState);
    var fresh = [];
    rows().forEach(function (row) {
      if (partyState.achievements.indexOf(row.id) !== -1) return;
      var target = targetFor(row);
      if (target <= 0) return;
      if (valueFor(row.statKey, partyState, meta) >= target) {
        partyState.achievements.push(row.id);
        fresh.push(row);
      }
    });
    return fresh;
  }

  // Every trophy is worth 1 point (D151) — the skill tree's only currency (E13, D150).
  function points(partyState) {
    return unlockedIds(partyState).length;
  }

  function total() {
    return rows().length;
  }

  // The Trophies window's view model (no DOM — achievementsUI.js turns it into markup).
  function snapshot(partyState, meta) {
    var ids = unlockedIds(partyState);
    var list = rows().map(function (row) {
      var p = progressFor(row, partyState, meta, ids);
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        glyph: row.glyph,
        secret: !!row.secret,
        label: row.label || "",
        value: p.value,
        target: p.target,
        shownValue: p.shownValue,
        shownTarget: p.shownTarget,
        pct: p.pct,
        unlocked: p.unlocked,
        hidden: p.hidden
      };
    });
    return { points: ids.length, total: list.length, unlocked: ids.slice(), rows: list };
  }

  RPG.Engine.Achievements = {
    COUNTERS: COUNTERS,
    defaultStats: defaultStats,
    normalizeStats: normalizeStats,
    normalizeUnlocked: normalizeUnlocked,
    bump: bump,
    markSpecies: markSpecies,
    markArea: markArea,
    valueFor: valueFor,
    targetFor: targetFor,
    progressFor: progressFor,
    collect: collect,
    points: points,
    total: total,
    snapshot: snapshot
  };
})((window.RPG = window.RPG || {}));
