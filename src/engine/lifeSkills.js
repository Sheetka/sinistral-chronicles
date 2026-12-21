(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E8 — Life Skills & Idle Gathering math (pure: no DOM, no canvas, no timers).
  // Owns the curves and the two state transitions:
  //   applyHarvest   — one live gather cycle (bag items + XP for every active hero)
  //   resolveOffline — idle accrual on the next boot (25 % rate, 8 h real-time cap)
  // E32 adds the boot payout path + the "Welcome Back" summary (welcomeBackEligible /
  // buildWelcomeBack / applyOfflineAtBoot) — same numbers, now shown as a screen.
  // E68 routes that payout through the idle-synchronizer contract (RPG.Engine.IdleSync,
  // src/engine/idleSync.js): the canonical clock gates the window, a rollback accrues 0.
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

  // Level of a skill for the party (F-06 fix, Ticket 02 2026-12-20): the highest level
  // across every active hero, so re-ordering the party never drops gathering yield.
  function getLevel(state, heroIds, skillId) {
    if (!state || !heroIds || !heroIds.length) return 1;
    var best = 1;
    for (var i = 0; i < heroIds.length; i++) {
      var hero = state[heroIds[i]];
      var s = hero && hero[skillId];
      if (s && typeof s.level === "number" && s.level > best) best = s.level;
    }
    return best;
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
  // E13 (D149): `boosts` (TalentTree.boosts(partyState)) adds the Gatherer branch — a flat
  // yield bonus (Harvest Feast) and a rare-chance bonus (Lucky Find). No boosts = unchanged.
  function rollHarvest(node, level, rng, boosts) {
    var r = typeof rng === "function" ? rng : Math.random;
    var b = boosts && typeof boosts === "object" ? boosts : null;
    var qty = yieldFor(level) + (b && b.yieldAdd ? b.yieldAdd : 0);
    var rareChance = node.rareChance + (b && b.rareAdd ? b.rareAdd : 0);
    if (rareChance > 1) rareChance = 1;
    var rare = !!(node.rareItemId && rareChance > 0 && r() < rareChance);
    return { qty: qty, itemId: node.itemId, rareItemId: rare ? node.rareItemId : null };
  }

  // E13: the talent boosts for a party state (null when there is no tree / no boosts).
  function treeBoosts(partyState) {
    var TT = RPG.Engine && RPG.Engine.TalentTree;
    return (TT && TT.boosts) ? TT.boosts(partyState) : null;
  }

  // E13: gathering XP after the Gatherer branch's +XP% node.
  function xpFor(node, boosts) {
    var mult = 1 + ((boosts && boosts.xpPct) || 0);
    return Math.round(node.xp * mult);
  }

  function itemName(itemId) {
    var def = itemId && RPG.Data && RPG.Data.ITEMS && RPG.Data.ITEMS[itemId];
    return def ? def.name : String(itemId || "");
  }

  // One live gather cycle: bag items + XP for every active hero.
  // -> gather_yield world event (bag + state are already mutated).
  function applyHarvest(partyState, state, heroIds, node, rng) {
    var lvl = getLevel(state, heroIds, node.skillId);
    var boosts = treeBoosts(partyState);
    var roll = rollHarvest(node, lvl, rng, boosts);
    if (partyState && RPG.Engine.Party && RPG.Engine.Party.addBagItem) {
      RPG.Engine.Party.addBagItem(partyState, roll.itemId, roll.qty);
      if (roll.rareItemId) RPG.Engine.Party.addBagItem(partyState, roll.rareItemId, 1);
    }
    var xpAmount = xpFor(node, boosts);
    var gain = gainXp(state, heroIds, node.skillId, xpAmount);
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
      xp: gain.amount || xpAmount,
      levelUps: gain.levelUps
    };
  }

  function offlineRules() {
    var t = table() || {};
    var rules = t.OFFLINE || {};
    return {
      rate: typeof rules.rate === "number" ? rules.rate : 0.25,
      capSeconds: typeof rules.capSeconds === "number" ? rules.capSeconds : 8 * 3600
    };
  }

  // Offline accrual for a persisted gathering session (see main.js boot):
  //   elapsed = now - lastTickAt (capped at OFFLINE.capSeconds)
  //   cycles  = floor(elapsed * OFFLINE.rate / node.cycle)
  // -> { glyph, skillId, nodeName, cycles, seconds, capped, itemId, qty, rareItemId, rareQty, xp } | null
  // E13 (D149): `boosts` (TalentTree.boosts(partyState), optional) applies the Gatherer
  // branch to the offline payout too: faster cycle (Swift Rhythm), +yield (Harvest Feast),
  // +rare chance (Lucky Find) and +XP % (Steady Hands). No boosts = the E8 numbers exactly.
  function resolveOffline(gathering, now, level, rng, boosts) {
    var node = gathering && typeof gathering === "object" ? getNode(gathering.glyph) : null;
    if (!node) return null;
    var b = boosts && typeof boosts === "object" ? boosts : null;
    var rules = offlineRules();
    var rate = rules.rate;
    var capMs = rules.capSeconds * 1000;
    var nowMs = typeof now === "number" ? now : Date.now();
    var last = typeof gathering.lastTickAt === "number" ? gathering.lastTickAt : nowMs;
    var elapsedMs = Math.max(0, nowMs - last);
    var capped = elapsedMs > capMs;
    var usedMs = Math.min(elapsedMs, capMs);
    var cycleMult = Math.max(0.25, 1 - ((b && b.cyclePct) || 0));
    var cycle = node.cycle * cycleMult;
    var cycles = Math.floor((usedMs * rate) / (cycle * 1000));
    var r = typeof rng === "function" ? rng : Math.random;
    var rareChance = node.rareChance + ((b && b.rareAdd) || 0);
    if (rareChance > 1) rareChance = 1;
    var rareQty = 0;
    if (node.rareItemId && rareChance > 0) {
      for (var i = 0; i < cycles; i++) {
        if (r() < rareChance) rareQty += 1;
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
      qty: cycles * (yieldFor(level) + ((b && b.yieldAdd) || 0)),
      rareItemId: node.rareItemId || null,
      rareQty: rareQty,
      xp: cycles * xpFor(node, b)
    };
  }

  // --- E32 "Welcome Back" (D99–D101): the offline payout as a screen ----------
  // The payout itself is unchanged (E8). This block only decides whether the boot
  // summary is shown and what it says. Everything is pure so the smoke test can
  // trace the real boot path instead of re-implementing it (D88).

  // D99: the screen appears only past WELCOME_BACK.minAwayMs (5 min) away.
  function welcomeBackMinMs() {
    var t = table();
    var wb = t && t.WELCOME_BACK;
    return wb && typeof wb.minAwayMs === "number" ? wb.minAwayMs : 5 * 60 * 1000;
  }

  function welcomeBackEligible(awayMs) {
    var ms = Number(awayMs);
    return isFinite(ms) && ms >= welcomeBackMinMs();
  }

  function heroDisplayName(heroId, partyState) {
    var roster = partyState && partyState.roster;
    var hero = roster && roster[heroId];
    if (hero && hero.name) return hero.name;
    var tmpl = RPG.Data && RPG.Data.HEROES && RPG.Data.HEROES[heroId];
    return (tmpl && tmpl.name) || String(heroId);
  }

  // [{ id, name, level, xp }] for one skill, per active hero — the before/after
  // snapshot the summary compares.
  function snapshotHeroes(state, partyState, heroIds, skillId) {
    var out = [];
    (heroIds || []).forEach(function (heroId) {
      if (!heroId || typeof heroId !== "string") return;
      var s = state && state[heroId] && state[heroId][skillId];
      out.push({
        id: heroId,
        name: heroDisplayName(heroId, partyState),
        level: s && typeof s.level === "number" ? s.level : 1,
        xp: s && typeof s.xp === "number" ? s.xp : 0
      });
    });
    return out;
  }

  // D100 — the rich summary the overlay renders:
  // { minutes, awayMs, capped, capHours, rate, glyph, nodeName, skillId, skillName, cycles,
  //   items[{ itemId, name, qty, rare }], xp, levelUps[{ heroId, name, skillId, skillName, from, to }],
  //   resumed, heroes[{ id, name, level, xp, need, pct, maxed, leveled, from }] }
  // -> null when the gate (D99) is not met or there is nothing to pay out.
  function buildWelcomeBack(input) {
    var src = input && typeof input === "object" ? input : {};
    var res = src.result;
    if (!res || typeof res !== "object" || !(res.cycles > 0)) return null;
    var awayMs = Number(src.awayMs);
    if (!welcomeBackEligible(awayMs)) return null;
    var rules = offlineRules();
    var node = getNode(res.glyph);
    var skillId = res.skillId || (node && node.skillId) || "";

    var items = [{
      itemId: res.itemId,
      name: itemName(res.itemId),
      qty: res.qty || 0,
      rare: false
    }];
    if (res.rareItemId && res.rareQty > 0) {
      items.push({ itemId: res.rareItemId, name: itemName(res.rareItemId), qty: res.rareQty, rare: true });
    }

    var beforeById = {};
    var nameById = {};
    (src.heroesBefore || []).forEach(function (h) {
      if (h && h.id) { beforeById[h.id] = h; nameById[h.id] = h.name; }
    });
    (src.heroesAfter || []).forEach(function (h) {
      if (h && h.id && h.name) nameById[h.id] = h.name;
    });

    var heroes = (src.heroesAfter || []).map(function (h) {
      var b = beforeById[h.id] || h;
      var maxed = h.level >= maxLevel();
      var need = maxed ? 0 : xpToNext(h.level);
      return {
        id: h.id,
        name: h.name || String(h.id),
        level: h.level,
        xp: h.xp,
        need: need,
        pct: maxed ? 100 : Math.max(0, Math.min(100, Math.round((h.xp / need) * 100))),
        maxed: maxed,
        leveled: h.level > b.level,
        from: b.level
      };
    });

    var levelUps = (src.levelUps || []).map(function (lu) {
      return {
        heroId: lu.heroId,
        name: nameById[lu.heroId] || String(lu.heroId),
        skillId: lu.skillId,
        skillName: skillName(lu.skillId),
        from: lu.from,
        to: lu.to
      };
    });

    return {
      minutes: Math.max(1, Math.round(awayMs / 60000)),
      awayMs: awayMs,
      capped: !!res.capped,
      capHours: Math.round(rules.capSeconds / 3600),
      rate: rules.rate,
      glyph: res.glyph,
      nodeName: res.nodeName || (node && node.name) || "",
      skillId: skillId,
      skillName: skillName(skillId),
      cycles: res.cycles,
      items: items,
      xp: typeof src.xp === "number" ? src.xp : (res.xp || 0),
      levelUps: levelUps,
      resumed: !!src.resumed,
      heroes: heroes
    };
  }

  // The whole boot payout in one call — main.js `_applyOfflineGathering()` only wires it:
  //   resolve -> bag items -> XP per active hero (before/after snapshot) -> resume -> summary
  // E68 (D207–D209): the payout now runs through the idle-synchronizer contract
  // (RPG.Engine.IdleSync, src/engine/idleSync.js). The canonical clock gates the window
  // (awayMs = clamp(now - lastVerifiedAt, 0, cap)); the resolve result is proposed as a
  // payload and the contract validates + clamps it before anything enters the bag. A clock
  // rollback accrues 0 and quietly re-anchors — never a wipe.
  // input: { partyState, state, heroIds, gathering, now, rng, resume(saved) -> boolean, idleSync }
  // -> { result, summary, resumed, xp, idleSync, idle }
  function applyOfflineAtBoot(input) {
    var src = input && typeof input === "object" ? input : {};
    var out = { result: null, summary: null, resumed: false, xp: 0, idleSync: null, idle: null };
    var gathering = src.gathering;
    if (!gathering || typeof gathering !== "object") return out;
    var node = getNode(gathering.glyph);
    if (!node) return out;

    var partyState = src.partyState;
    var state = src.state;
    var heroIds = (src.heroIds || (partyState && partyState.activeIds) || []).filter(function (id) {
      return typeof id === "string" && id;
    });
    var now = typeof src.now === "number" ? src.now : Date.now();
    var last = typeof gathering.lastTickAt === "number" ? gathering.lastTickAt : now;
    var realAway = Math.max(0, now - last);
    var rules = offlineRules();
    var capMs = rules.capSeconds * 1000;
    var IS = RPG.Engine && RPG.Engine.IdleSync;

    // The canonical clock. A fresh / legacy record (no anchor yet) adopts the session's last
    // tick as its first anchor — an upgrade keeps its first payout and never back-pays.
    var sync = IS ? IS.normalize(src.idleSync) : null;
    if (sync && !(sync.lastVerifiedAt > 0)) sync.lastVerifiedAt = last;
    var clock = IS ? IS.clockDelta(now, sync.lastVerifiedAt, capMs)
                   : { awayMs: realAway, rollback: false, capped: realAway > capMs };
    function resumeNow() {
      var resumed = typeof src.resume === "function" ? !!src.resume(gathering) : false;
      out.resumed = resumed;
      if (out.summary) out.summary.resumed = resumed;
      return resumed;
    }

    if (IS && clock.rollback) {
      // D207: the system clock rolled back -> accrue 0 and re-anchor to now. Never a wipe.
      var reanchored = IS.apply(sync, IS.build(sync, { now: now, capMs: capMs }), { capMs: capMs, bounds: {} });
      out.idleSync = reanchored.state;
      out.idle = { ok: false, reason: "rollback", rollback: true, clamped: false, mask: 0,
        resources: reanchored.resources, awayMs: 0, capped: false };
      resumeNow();
      return out;
    }

    // The canonical window: never pay more away-time than the clock has verified.
    var windowStart = IS ? Math.max(last, now - clock.awayMs) : last;
    var level = getLevel(state, heroIds, node.skillId);
    var res = resolveOffline({ glyph: gathering.glyph, lastTickAt: windowStart }, now, level, src.rng, treeBoosts(partyState));
    if (!res) return out;
    res.capped = realAway > capMs;
    out.result = res;

    if (IS) {
      // Propose the resolve result as the payload; the offline resolve is the bound the
      // rules allow, so validate() clamps a tampered / oversized delta to it.
      var proposed = {};
      if (res.qty > 0) proposed[res.itemId] = res.qty;
      if (res.rareItemId && res.rareQty > 0) proposed[res.rareItemId] = res.rareQty;
      var bounds = {};
      Object.keys(proposed).forEach(function (k) { bounds[k] = proposed[k]; });
      var payload = IS.build(sync, { now: now, capMs: capMs, resources: proposed });
      var applied = IS.apply(sync, payload, { capMs: capMs, bounds: bounds });
      out.idleSync = applied.state;
      out.idle = { ok: applied.ok, reason: applied.reason, rollback: !!applied.rollback,
        clamped: !!applied.clamped, mask: applied.mask || 0, resources: applied.resources || {},
        awayMs: clock.awayMs, capped: clock.capped };
      if (!applied.ok) {
        out.result = null; // refused by the contract -> nothing is paid out
        resumeNow();
        return out;
      }
      // The payout is exactly what the contract granted (clamped to the offline bound).
      var share = res.qty > 0 ? (applied.resources[res.itemId] || 0) / res.qty : 0;
      res.xp = Math.round(res.xp * share);
      res.qty = applied.resources[res.itemId] || 0;
      res.rareQty = res.rareItemId ? (applied.resources[res.rareItemId] || 0) : 0;
      if (res.qty <= 0) res.cycles = 0;
    }

    if (res.cycles > 0) {
      if (partyState && RPG.Engine.Party && RPG.Engine.Party.addBagItem) {
        RPG.Engine.Party.addBagItem(partyState, res.itemId, res.qty);
        if (res.rareItemId && res.rareQty > 0) RPG.Engine.Party.addBagItem(partyState, res.rareItemId, res.rareQty);
      }
      var before = snapshotHeroes(state, partyState, heroIds, node.skillId);
      var gain = gainXp(state, heroIds, node.skillId, res.xp);
      out.xp = gain.amount || res.xp;
      // E68 (D151 scan): the first payout the contract accepted (header verified, every
      // delta inside its bound) is the steady_hand goal.
      if (RPG.Engine.Achievements && RPG.Engine.Achievements.bump) {
        RPG.Engine.Achievements.bump(partyState, "idlePayouts", 1);
      }
      out.summary = buildWelcomeBack({
        result: res,
        awayMs: realAway,
        xp: out.xp,
        levelUps: gain.levelUps,
        heroesBefore: before,
        heroesAfter: snapshotHeroes(state, partyState, heroIds, node.skillId),
        resumed: false
      });
    }

    resumeNow();
    return out;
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
    resolveOffline: resolveOffline,
    welcomeBackMinMs: welcomeBackMinMs,
    welcomeBackEligible: welcomeBackEligible,
    buildWelcomeBack: buildWelcomeBack,
    applyOfflineAtBoot: applyOfflineAtBoot
  };
})((window.RPG = window.RPG || {}));
