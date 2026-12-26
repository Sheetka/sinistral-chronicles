(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E8 — Life Skills & Idle Gathering ("Alefia's Bounty").
  // Pure tables + the durable-state helpers. No DOM, no canvas, no timers.
  //
  //   SKILLS  — the three gather skills (display order) and where to train them.
  //   NODES   — map glyph -> node definition (which skill, cycle time, XP, yield, rare roll).
  //   OFFLINE — idle accrual rules: the same cycle at 25 % rate, capped at 8 h real time.
  //   WELCOME_BACK — E32 (D99): the offline payout screen only shows past 5 min away.
  //
  // Durable state shape (envelope.meta.lifeSkills):
  //   { [heroId]: { woodcutting: { level, xp }, mining: { level, xp }, fishing: { level, xp } } }
  var MAX_LEVEL = 10;

  var SKILLS = [
    {
      id: "woodcutting",
      name: "Woodcutting",
      lore: "whispering_woods",
      where: "Oak Trees (O) — Whispering Woods & Elcid Village",
      itemId: "oak_log",
      rareItemId: "amber_resin"
    },
    {
      id: "mining",
      name: "Mining",
      lore: "sinistral_peak",
      where: "Copper Veins (C) — Whispering Woods & Sinistral Peak · Crystal Veins (X) — Sinistral Peak",
      itemId: "copper_ore",
      rareItemId: "rough_gem"
    },
    {
      id: "fishing",
      name: "Fishing",
      lore: "elcid_village",
      where: "Fishing Spots (F) — Elcid Village river & Whispering Woods bridge",
      itemId: "river_trout",
      rareItemId: "pale_carp"
    }
  ];

  // Nodes never deplete: every cycle rolls yield + an optional rare drop.
  // XP: Woodcutting 10 · Mining 14 · Sinistral Crystal 25 · Fishing 12.
  // Cycles: 3.0 s · 3.5 s · 3.5 s (crystal) · 4.0 s. Rares: 10 % / 10 % / 12 %.
  var NODES = {
    O: {
      glyph: "O",
      name: "Oak Tree",
      skillId: "woodcutting",
      action: "Chopping",
      cycle: 3.0,
      xp: 10,
      rareChance: 0.10,
      itemId: "oak_log",
      rareItemId: "amber_resin"
    },
    C: {
      glyph: "C",
      name: "Copper Vein",
      skillId: "mining",
      action: "Mining",
      cycle: 3.5,
      xp: 14,
      rareChance: 0.10,
      itemId: "copper_ore",
      rareItemId: "rough_gem"
    },
    X: {
      glyph: "X",
      name: "Sinistral Crystal Vein",
      lore: "sinistral_crystal",
      skillId: "mining",
      action: "Mining",
      cycle: 3.5,
      xp: 25,
      rareChance: 0,
      itemId: "sinistral_crystal",
      rareItemId: null
    },
    F: {
      glyph: "F",
      name: "Fishing Spot",
      skillId: "fishing",
      action: "Fishing",
      cycle: 4.0,
      xp: 12,
      rareChance: 0.12,
      itemId: "river_trout",
      rareItemId: "pale_carp"
    }
  };

  var OFFLINE = {
    rate: 0.25,           // offline yields at 25 % of the live cycle rate
    capSeconds: 8 * 3600  // ...and never accrues for more than 8 h real time
  };

  // E32 "Welcome Back" (D99): the offline payout screen only appears when the tab was
  // closed for at least 5 minutes — shorter gaps (an F5 refresh) still pay out silently.
  var WELCOME_BACK = {
    minAwayMs: 5 * 60 * 1000
  };

  function clampLevel(value) {
    var n = Math.floor(Number(value));
    if (!(n >= 1)) n = 1;
    if (n > MAX_LEVEL) n = MAX_LEVEL;
    return n;
  }

  function clampXp(value, level) {
    if (level >= MAX_LEVEL) return 0;
    var n = Math.floor(Number(value));
    return n > 0 ? n : 0;
  }

  function normalizeHeroSkill(rawSkill) {
    var raw = rawSkill && typeof rawSkill === "object" ? rawSkill : {};
    var level = clampLevel(raw.level === undefined ? 1 : raw.level);
    return { level: level, xp: clampXp(raw.xp, level) };
  }

  function normalizeHero(rawHero) {
    var src = rawHero && typeof rawHero === "object" ? rawHero : {};
    var out = {};
    SKILLS.forEach(function (def) {
      out[def.id] = normalizeHeroSkill(src[def.id]);
    });
    return out;
  }

  // Defensive rehydrate: never throws on junk, always returns a full per-hero map.
  // Every key already in `raw` is kept (so a campaign drawer's heroes survive a mode swap)
  // and every hero on the live roster is guaranteed to have an entry.
  function normalize(raw, partyState) {
    var out = {};
    var canon = RPG.Data.canonHeroId || function (id) { return id; };
    var add = function (heroId) {
      if (!heroId || typeof heroId !== "string") return;
      // T0116: a pre-rename key (lyra …) reads from its canon id first, then its legacy slot.
      var cid = canon(heroId);
      var src = null;
      if (raw && typeof raw === "object") src = raw[cid] !== undefined ? raw[cid] : raw[heroId];
      out[cid] = normalizeHero(src);
    };
    if (raw && typeof raw === "object") {
      Object.keys(raw).forEach(add);
    }
    var roster = (partyState && partyState.roster) || {};
    Object.keys(roster).forEach(add);
    return out;
  }

  function createInitial(partyState) {
    return normalize(null, partyState);
  }

  RPG.Data.LIFE_SKILLS = {
    MAX_LEVEL: MAX_LEVEL,
    SKILLS: SKILLS,
    NODES: NODES,
    OFFLINE: OFFLINE,
    WELCOME_BACK: WELCOME_BACK,
    normalize: normalize,
    createInitial: createInitial
  };
})((window.RPG = window.RPG || {}));
