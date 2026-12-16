(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E8 — Life Skills & Idle Gathering math (pure: no DOM, no canvas, no timers).
  // Owns the curves and the two state transitions:
  //   applyHarvest   — one live gather cycle (bag items + XP for every active hero)
  //   resolveOffline — idle accrual on the next boot (25 % rate, 8 h real-time cap)
  // Durable state lives in envelope.meta.lifeSkills (tables in src/data/lifeSkills.js).
  // The rare-yield roll goes through the injected rng callback (RPG.Rand.next from
  // worldEngine/main); the Math.random fallback keeps standalone calls working.

  function table() { return RPG.Data && RPG.Data.LIFE_SKILLS; }
  function defs() { var t = table(); return (t && t.SKILLS) || []; }
  function maxLevel() { var t = table(); return (t && t.MAX_LEVEL) || 10; }

  function getSkill(skillId) {
    var list = defs();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === skillId) return list[i];
    }
    return null;
  }

  function skillName(skillId) {
    var s = getSkill(skillId);
    return s ? s.name : String(skillId || "Skill");
  }

  function getNode(glyph) {
    var t = table();
    if (!t || !t.NODES) return null;
    return t.NODES[glyph] || null;
  }

  function isNodeGlyph(glyph) { return !!getNode(glyph); }

  // XP curve: 50 + level*25 (L1 -> 75, L2 -> 100 … L9 -> 275). Cap = 10.
  function xpToNext(level) {
    var lvl = Math.floor(Number(level));
    if (!(lvl >= 1)) lvl = 1;
    return 50 + lvl * 25;
  }

  // Yield per harvest: 1 + floor(level / 4)  (L1-3 -> 1, L4-7 -> 2, L8-10 -> 3).
  function yieldFor(level) {
    var lvl = Math.floor(Number(level));
    if (!(lvl >= 1)) lvl = 1;
    if (lvl > maxLevel()) lvl = maxLevel();
    return 1 + Math.floor(lvl / 4);
  }

  function ensureHero(state, heroId) {
    if (!state[heroId] || typeof state[heroId] !== "object") state[heroId] = {};
    var hero = state[heroId];
    defs().forEach(function (def) {
      if (!hero[def.id] || typeof hero[def.id] !== "object") hero[def.id] = { level: 1, xp: 0 };
    });
    return hero;
  }

  // Level of a skill for the party (the first active hero is the reference).
  function getLevel(state, heroIds, skillId) {
    if (!state || !heroIds || !heroIds.length) return 1;
    var hero = state[heroIds[0]];
    var s = hero && hero[skillId];
    return s && typeof s.level === "number" ? s.level : 1;
  }

  // Awards `amount` XP of `skillId` to every hero id given. Mutates `state`.
  // -> { amount, levelUps: [{ heroId, skillId, from, to }] }
  function gainXp(state, heroIds, skillId, amount) {
    var out = { amount: 0, levelUps: [] };
    var gain = Math.floor(Number(amount));
    if (!state || !getSkill(skillId) || !heroIds || !heroIds.length || !(gain > 0)) return out;
    out.amount = gain;
    heroIds.forEach(function (heroId) {
      if (!heroId || typeof heroId !== "string") return;
      var hero = ensureHero(state, heroId);
      var s = hero[skillId];
      if (s.level >= maxLevel()) { s.level = maxLevel(); s.xp = 0; return; }
      s.xp += gain;
      while (s.level < maxLevel() && s.xp >= xpToNext(s.level)) {
        s.xp -= xpToNext(s.level);
        s.level += 1;
        out.levelUps.push({ heroId: heroId, skillId: skillId, from: s.level - 1, to: s.level });
      }
      if (s.level >= maxLevel()) s.xp = 0;
    });
    return out;
  }

  // Dev Tools: +XP for one hero only.
  function addXpForHero(state, heroId, skillId, amount) {
    return gainXp(state, [heroId], skillId, amount);
  }

  // Dev Tools: jump straight to a level (xp resets to 0).
  function setLevel(state, heroId, skillId, level) {
    if (!state || !heroId || !getSkill(skillId)) return null;
    var hero = ensureHero(state, heroId);
    var lvl = Math.floor(Number(level));
    if (!(lvl >= 1)) lvl = 1;
    if (lvl > maxLevel()) lvl = maxLevel();
    hero[skillId] = { level: lvl, xp: 0 };
    return hero[skillId];
  }

  // One harvest roll: base yield (grows with level) + an optional rare drop.
  function rollHarvest(node, level, rng) {
    var r = typeof rng === "function" ? rng : Math.random;
    var qty = yieldFor(level);
    var rare = !!(node.rareItemId && node.rareChance > 0 && r() < node.rareChance);
    return { qty: qty, itemId: node.itemId, rareItemId: rare ? node.rareItemId : null };
  }

  function itemName(itemId) {
    var def = itemId && RPG.Data && RPG.Data.ITEMS && RPG.Data.ITEMS[itemId];
    return def ? def.name : String(itemId || "");
  }

  // One live gather cycle: bag items + XP for every active hero.
  // -> gather_yield world event (bag + state are already mutated).
  function applyHarvest(partyState, state, heroIds, node, rng) {
    var lvl = getLevel(state, heroIds, node.skillId);
    var roll = rollHarvest(node, lvl, rng);
    if (partyState && RPG.Engine.Party && RPG.Engine.Party.addBagItem) {
      RPG.Engine.Party.addBagItem(partyState, roll.itemId, roll.qty);
      if (roll.rareItemId) RPG.Engine.Party.addBagItem(partyState, roll.rareItemId, 1);
    }
    var gain = gainXp(state, heroIds, node.skillId, node.xp);
    return {
      type: "gather_yield",
      glyph: node.glyph,
      skillId: node.skillId,
      nodeName: node.name,
      itemId: roll.itemId,
      itemName: itemName(roll.itemId),
      qty: roll.qty,
      rareItemId: roll.rareItemId,
      rareName: roll.rareItemId ? itemName(roll.rareItemId) : null,
      xp: gain.amount || node.xp,
      levelUps: gain.levelUps
    };
  }

  // Offline accrual for a persisted gathering session (see main.js boot):
  //   elapsed = now - lastTickAt (capped at OFFLINE.capSeconds)
  //   cycles  = floor(elapsed * OFFLINE.rate / node.cycle)
  // -> { glyph, skillId, nodeName, cycles, seconds, capped, itemId, qty, rareItemId, rareQty, xp } | null
  function resolveOffline(gathering, now, level, rng) {
    var node = gathering && typeof gathering === "object" ? getNode(gathering.glyph) : null;
    if (!node) return null;
    var t = table() || {};
    var rules = t.OFFLINE || { rate: 0.25, capSeconds: 8 * 3600 };
    var rate = typeof rules.rate === "number" ? rules.rate : 0.25;
    var capMs = (typeof rules.capSeconds === "number" ? rules.capSeconds : 8 * 3600) * 1000;
    var nowMs = typeof now === "number" ? now : Date.now();
    var last = typeof gathering.lastTickAt === "number" ? gathering.lastTickAt : nowMs;
    var elapsedMs = Math.max(0, nowMs - last);
    var capped = elapsedMs > capMs;
    var usedMs = Math.min(elapsedMs, capMs);
    var cycles = Math.floor((usedMs * rate) / (node.cycle * 1000));
    var r = typeof rng === "function" ? rng : Math.random;
    var rareQty = 0;
    if (node.rareItemId && node.rareChance > 0) {
      for (var i = 0; i < cycles; i++) {
        if (r() < node.rareChance) rareQty += 1;
      }
    }
    return {
      glyph: node.glyph,
      skillId: node.skillId,
      nodeName: node.name,
      cycles: cycles,
      seconds: Math.round(usedMs / 1000),
      capped: capped,
      itemId: node.itemId,
      qty: cycles * yieldFor(level),
      rareItemId: node.rareItemId || null,
      rareQty: rareQty,
      xp: cycles * node.xp
    };
  }

  RPG.Engine.LifeSkills = {
    getSkill: getSkill,
    skillName: skillName,
    getNode: getNode,
    isNodeGlyph: isNodeGlyph,
    maxLevel: maxLevel,
    xpToNext: xpToNext,
    yieldFor: yieldFor,
    getLevel: getLevel,
    gainXp: gainXp,
    addXpForHero: addXpForHero,
    setLevel: setLevel,
    rollHarvest: rollHarvest,
    applyHarvest: applyHarvest,
    resolveOffline: resolveOffline
  };
})((window.RPG = window.RPG || {}));
