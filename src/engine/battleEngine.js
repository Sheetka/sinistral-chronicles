(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E56 (U-03) — the weapon-family label a hero card falls back to when the weapon slot is
  // empty: a created avatar's template IS its archetype record (label "Archer"), a lore hero
  // carries an `archetype` id that resolves against CHARACTER_PARTS.archetypes.
  function heroFamilyLabel(tmpl) {
    if (!tmpl) return null;
    if (typeof tmpl.label === "string" && tmpl.label) return tmpl.label;
    var archs = (RPG.Data.CHARACTER_PARTS && RPG.Data.CHARACTER_PARTS.archetypes) || [];
    for (var i = 0; i < archs.length; i++) {
      if (archs[i].id === tmpl.archetype && archs[i].label) return archs[i].label;
    }
    return null;
  }

  // Ticket 02 (D285, 2026-12-20) — the victory resource roll. One enemy template's
  // `resourceDrops` ([{ id, min, max, chance }]) roll into [{ id, qty }] through RPG.Rand
  // (chance() per entry, then an inclusive min..max int). Pure apart from the RNG call,
  // so the smoke test can seed the spine and pin the outcome.
  function rollResourceDrops(tmpl) {
    var out = [];
    if (!tmpl || !tmpl.resourceDrops || !tmpl.resourceDrops.length) return out;
    for (var i = 0; i < tmpl.resourceDrops.length; i++) {
      var d = tmpl.resourceDrops[i];
      if (!d || !d.id) continue;
      if (!RPG.Rand.chance(typeof d.chance === "number" ? d.chance : 1)) continue;
      var lo = typeof d.min === "number" ? Math.max(1, Math.floor(d.min)) : 1;
      var hi = typeof d.max === "number" ? Math.max(lo, Math.floor(d.max)) : lo;
      var qty = lo + RPG.Rand.int(hi - lo + 1);
      if (qty > 0) out.push({ id: d.id, qty: qty });
    }
    return out;
  }

  // Pure state-machine turn-based battle engine.
  // Produces structured presentation events so any renderer (Canvas, Godot, etc.) can animate them.
  // E52 (M-04): the optional third argument `opts.startIp` = { [heroId]: ip } carries hero IP
  // over from the previous fight on the same floor (main.js builds it with carryIpFrom()).
  function BattleEngine(partyState, encounter, opts) {
    this.partyState = partyState;
    this.encounter = encounter;
    this.startIp = (opts && opts.startIp && typeof opts.startIp === "object") ? opts.startIp : null;
    // E73 (D240) — Outward Pressure: the overworld wild-encounter distance bonus (levels),
    // handed in by main.js from the battle event. 0 = unscaled (instances, roaming monsters).
    this.encounterBonus = 0;
    if (opts && typeof opts.encounterBonus === "number" && isFinite(opts.encounterBonus)) {
      this.encounterBonus = Math.max(0, Math.floor(opts.encounterBonus));
    }
    this.round = 0;
    // "player_input" | "companion_turn" | "enemy_turn" | "victory" | "defeat"
    this.phase = "player_input";
    this.units = [];
    this.turnQueue = [];
    this.activeUnitId = null;
    this.log = [];
    this.totalExp = 0;
    this.rewards = null;
    this.recruitedHeroes = [];
    this.caughtMonsters = [];
    this.companionIntent = null; // E15 (D22): telegraphed auto-action, planned each round
    this.heroKos = 0;            // E52 (D151 scan): hero-side units that fell this battle

    this._initUnits();
    // E56 (S-03): Wayay's passive scan reads one weakness of every enemy species up front.
    this._wayayPassiveScan();
    this._startNextRound();
    // Ticket 02 (D285): an optional sink for the victory resource haul — main.js hands a
    // callback that folds it into the IdleSync pool ledger (gameMeta.idleSync lives there,
    // not on partyState). Absent (smoke harness, older callers) the haul still hits the bag.
    this.onResourceDrops = (opts && typeof opts.onResourceDrops === "function") ? opts.onResourceDrops : null;
  }
  BattleEngine.rollResourceDrops = rollResourceDrops;

  // E56 (S-03) — Wayay's passive scan: while Wayay is the active companion, the first
  // weakness of every enemy species in the fight is learned the moment the battle opens.
  // (One fact per species — the rest still has to be earned by hitting or Examine.)
  BattleEngine.prototype._wayayPassiveScan = function () {
    var Bestiary = RPG.Engine.Bestiary;
    if (!Bestiary) return;
    var hasWayay = false;
    for (var i = 0; i < this.units.length; i++) {
      var u = this.units[i];
      if (u.side === "hero" && u.isMonster && u.monsterId === "wayay") { hasWayay = true; break; }
    }
    if (!hasWayay) return;
    var seen = {};
    for (var j = 0; j < this.units.length; j++) {
      var e = this.units[j];
      if (e.side !== "enemy" || !e.monsterId || seen[e.monsterId]) continue;
      seen[e.monsterId] = true;
      if (Bestiary.reveal(this.partyState, e.monsterId, true) > 0) {
        var species = (RPG.Data.MONSTERS || {})[e.monsterId];
        var weak = (species && species.weaknesses && species.weaknesses[0]) || null;
        var el = weak && RPG.Data.ELEMENTS && RPG.Data.ELEMENTS[weak];
        if (el) this._addLog("Wayay's passive scan — " + (species.name || e.monsterId) + " frays around " + el.name + ".", "status");
      }
    }
  };

  BattleEngine.prototype._initUnits = function () {
    var self = this;
    this.units = [];

    this.partyState.activeIds.forEach(function (heroId, index) {
      var hero = self.partyState.roster[heroId];
      var tmpl = (RPG.Engine.Avatar && RPG.Engine.Avatar.getHeroTemplate(hero)) || RPG.Data.HEROES[heroId];
      if (!tmpl) return;
      var visual = RPG.Engine.Avatar.getHeroVisual(hero, self.partyState);
      var stats = RPG.Engine.Party.computeHeroStats(hero, self.partyState);
      // E52 (M-04): a carried-over start IP replaces the flat 25 when the run handed one in.
      var carried = (self.startIp && typeof self.startIp[heroId] === "number" && isFinite(self.startIp[heroId]))
        ? Math.max(0, Math.min(100, Math.floor(self.startIp[heroId])))
        : null;
      self.units.push({
        id: "hero_" + heroId,
        heroId: heroId,
        side: "hero",
        slotIndex: index,
        name: hero.name,
        role: hero.role,
        familyLabel: heroFamilyLabel(tmpl),
        level: hero.level,
        spriteKey: visual.spriteKey,
        palette: visual.palette,
        hp: Math.min(hero.hp, stats.maxHp),
        maxHp: stats.maxHp,
        mp: Math.min(hero.mp, stats.maxMp),
        maxMp: stats.maxMp,
        ip: carried === null ? 25 : carried, // 25 flat — or the E52 carryover inside the run
        maxIp: 100,
        stats: stats,
        weaknesses: (tmpl.weaknesses || []).slice(),
        resistances: (tmpl.resistances || []).slice(),
        immunities: (tmpl.immunities || []).slice(),
        absorbs: (tmpl.absorbs || []).slice(),
        statuses: {},
        guarding: false,
        alive: true
      });
    });

    // Companion monster: 5th hero-side unit, always drawn from its back view.
    var companion = this.partyState.companionMonster;
    if (companion && RPG.Data.MONSTERS) {
      var mSpecies = RPG.Data.MONSTERS[companion.monsterId];
      if (mSpecies) {
        var mStats = RPG.Engine.Party.computeMonsterStats(companion);
        var mSkillIds = RPG.Engine.Party.getMonsterSkills(companion).map(function (s) { return s.id; });
        self.units.push({
          id: "monster_" + companion.uid,
          monsterUid: companion.uid,
          monsterId: companion.monsterId,
          isMonster: true,
          heroId: null,
          side: "hero",
          view: "back",
          slotIndex: self.partyState.activeIds.length,
          name: companion.name,
          role: mSpecies.role,
          level: companion.level,
          spriteKey: mSpecies.spriteKey,
          palette: mSpecies.palette || null,
          elements: RPG.Data.getMonsterElementIds ? RPG.Data.getMonsterElementIds(mSpecies) : [mSpecies.element || "physical"],
          hp: Math.min(companion.hp, mStats.maxHp),
          maxHp: mStats.maxHp,
          mp: Math.min(companion.mp, mStats.maxMp),
          maxMp: mStats.maxMp,
          ip: 0,
          maxIp: 100,
          stats: mStats,
          weaknesses: (mSpecies.weaknesses || []).slice(),
          resistances: (mSpecies.resistances || []).slice(),
          immunities: (mSpecies.immunities || []).slice(),
          absorbs: (mSpecies.absorbs || []).slice(),
          skills: mSkillIds,
          skillChance: 0,
          stance: RPG.Engine.Party.getCompanionStance ? RPG.Engine.Party.getCompanionStance(companion) : "aggressive",
          abilityId: (mSpecies.ability && mSpecies.ability.id) || null,
          statuses: {},
          guarding: false,
          alive: true
        });
      }
    }

    // Resolve already-recruited wandering heroes to their fallback enemy
    var resolvedEnemies = this.encounter.enemies.map(function (enemyId) {
      var tmpl = RPG.Data.ENEMIES[enemyId];
      if (tmpl && tmpl.isRecruitable && tmpl.recruitHeroId && self.partyState.roster[tmpl.recruitHeroId]) {
        return tmpl.fallbackEnemyId || "emerald_slime";
      }
      return enemyId;
    });

    // E73 (D240) — the distance bonus: level + stat / exp scalar (0 on every unscaled fight)
    var e73Bonus = self.encounterBonus || 0;
    var e73Scale = (e73Bonus && RPG.Engine.EncounterScaling) ? RPG.Engine.EncounterScaling : null;
    var e73StatMul = e73Scale ? e73Scale.statScale(e73Bonus) : 1;
    var e73ExpMul = e73Scale ? e73Scale.expScale(e73Bonus) : 1;

    var counts = {};
    resolvedEnemies.forEach(function (enemyId, index) {
      var tmpl = RPG.Data.ENEMIES[enemyId];
      var species = (tmpl.monsterId && RPG.Data.MONSTERS) ? RPG.Data.MONSTERS[tmpl.monsterId] : null;
      var catchableInfo = {
        catchable: !!(tmpl.catchable && species && species.catchable !== false && (species.catchRate || 0) > 0),
        catchRate: species ? (species.catchRate || 0) : 0
      };
      counts[enemyId] = (counts[enemyId] || 0) + 1;
      var sameTotal = resolvedEnemies.filter(function (id) { return id === enemyId; }).length;
      var suffix = sameTotal > 1 ? " " + String.fromCharCode(64 + counts[enemyId]) : "";
      self.totalExp += Math.round(tmpl.exp * e73ExpMul);
      var e73Stats = (e73Scale && e73Bonus)
        ? e73Scale.scaleStats(tmpl.stats, e73Bonus)
        : tmpl.stats;

      self.units.push({
        id: "enemy_" + index + "_" + enemyId,
        enemyId: enemyId,
        side: "enemy",
        slotIndex: index,
        name: tmpl.name + suffix,
        level: tmpl.level + e73Bonus,
        isBoss: !!tmpl.isBoss,
        isRecruitable: !!tmpl.isRecruitable,
        recruitHeroId: tmpl.recruitHeroId || null,
        recruitBaseChance: tmpl.recruitBaseChance || 0.24,
        recruitQuote: tmpl.recruitQuote || "",
        recruitAttempts: 0,
        recruited: false,
        spriteKey: tmpl.spriteKey,
        palette: tmpl.palette || null,
        monsterId: tmpl.monsterId || null,
        catchable: catchableInfo.catchable,
        catchRate: catchableInfo.catchRate,
        hp: e73Stats.maxHp,
        maxHp: e73Stats.maxHp,
        mp: 0,
        maxMp: 0,
        ip: 0,
        maxIp: 100,
        stats: {
          maxHp: e73Stats.maxHp,
          str: e73Stats.str,
          dex: e73Stats.dex,
          int: e73Stats.int,
          armour: e73Stats.armour
        },
        weaknesses: tmpl.weaknesses.slice(),
        resistances: tmpl.resistances.slice(),
        immunities: (tmpl.immunities || []).slice(),
        absorbs: (tmpl.absorbs || []).slice(),
        skills: (tmpl.skills || []).slice(),
        skillChance: tmpl.skillChance || 0.35,
        // E53 (M-02 · D187): the AI archetype + the boss posture-cycle state (absent ai = instinctive).
        ai: tmpl.ai || "instinctive",
        bossCycle: (tmpl.bossCycle || []).slice(),
        bossCycleIndex: 0,
        staggerPush: 0,   // E53 (M-03): pending slot pushback carried into the next round's sort
        staggerRound: 0,  // the last round a weakness hit staggered this unit (once per round)
        statuses: {},
        guarding: false,
        alive: true
      });
    });
  };

  BattleEngine.prototype.getUnit = function (unitId) {
    for (var i = 0; i < this.units.length; i++) {
      if (this.units[i].id === unitId) return this.units[i];
    }
    return null;
  };

  BattleEngine.prototype.getHeroes = function () {
    return this.units.filter(function (u) { return u.side === "hero"; });
  };

  BattleEngine.prototype.getEnemies = function () {
    return this.units.filter(function (u) { return u.side === "enemy"; });
  };

  BattleEngine.prototype.getAliveBySide = function (side) {
    return this.units.filter(function (u) { return u.side === side && u.alive; });
  };

  BattleEngine.prototype.getRecruitableEnemies = function () {
    var self = this;
    return this.units.filter(function (u) {
      return u.side === "enemy" && u.alive && u.isRecruitable && u.recruitHeroId && !self.partyState.roster[u.recruitHeroId];
    });
  };

  BattleEngine.prototype.getCompanionUnit = function () {
    return this.units.filter(function (u) { return u.side === "hero" && u.isMonster; })[0] || null;
  };

  BattleEngine.prototype.getCatchableEnemies = function () {
    return this.units.filter(function (u) {
      return u.side === "enemy" && u.alive && u.catchable;
    });
  };

  BattleEngine.prototype.getActiveUnit = function () {
    return this.getUnit(this.activeUnitId);
  };

  BattleEngine.prototype.getUpcomingTurnOrder = function () {
    var self = this;
    var currentQueue = this.turnQueue
      .map(function (id) { return self.getUnit(id); })
      .filter(function (u) { return u && u.alive; });
    var active = this.getActiveUnit();
    var list = [];
    if (active && active.alive) list.push(active);
    currentQueue.forEach(function (u) { list.push(u); });

    // Append a preview of next round's order so the turn bar always looks full.
    // E53 (M-03): the preview runs the same sort as round start, so a pending Stagger
    // pushback (a staggered foe that already acted this round) shows up before it happens.
    var nextRound = this._roundOrder(this.units.filter(function (u) { return u.alive; }), false);
    nextRound.forEach(function (u) {
      if (list.length < 8) list.push(u);
    });
    return list.slice(0, 8);
  };

  // E56 (U-05) — where next round's preview starts inside getUpcomingTurnOrder()
  // (0 = the whole strip belongs to this round, so no R+1 pill is drawn).
  BattleEngine.prototype.getTurnPreviewBoundary = function () {
    var current = 0;
    var active = this.getActiveUnit();
    if (active && active.alive) current += 1;
    for (var i = 0; i < this.turnQueue.length; i++) {
      var u = this.getUnit(this.turnQueue[i]);
      if (u && u.alive) current += 1;
    }
    var total = this.getUpcomingTurnOrder().length;
    return (current > 0 && current < total) ? current : 0;
  };

  // E53 (M-03 · D188) — the round's turn order: fastest AGI first (heroes win ties, then
  // slot order), then every unit carrying a pending Stagger pushback is slid that many slots
  // later. `consume` resets the counters at round start; the turn-bar preview passes false.
  BattleEngine.prototype._roundOrder = function (list, consume) {
    var sorted = list.slice().sort(function (a, b) {
      var diff = b.stats.dex - a.stats.dex;
      if (diff !== 0) return diff;
      if (a.side !== b.side) return a.side === "hero" ? -1 : 1;
      return a.slotIndex - b.slotIndex;
    });
    sorted.forEach(function (u) {
      var push = Math.max(0, Math.min(3, Math.round(u.staggerPush || 0)));
      if (push <= 0) return;
      var idx = sorted.indexOf(u);
      var move = Math.min(sorted.length - 1, idx + push);
      if (move !== idx) {
        sorted.splice(idx, 1);
        sorted.splice(move, 0, u);
      }
      if (consume) u.staggerPush = 0;
    });
    return sorted;
  };

  BattleEngine.prototype._addLog = function (text, tone) {
    this.log.unshift({ text: text, tone: tone || "normal", round: this.round });
    if (this.log.length > 40) this.log.pop();
  };

  BattleEngine.prototype._startNextRound = function () {
    this.round += 1;
    var alive = this.units.filter(function (u) { return u.alive; });
    // E53 (M-03): the same sort the turn-bar preview uses — a pending Stagger pushback is spent here.
    var order = this._roundOrder(alive, true);
    this.turnQueue = order.map(function (u) { return u.id; });
    this._addLog("Round " + this.round + " begins.", "round");
    this._planCompanionIntent();
    this.advanceTurn();
  };

  BattleEngine.prototype.advanceTurn = function () {
    if (this._checkBattleEnd()) {
      return [];
    }

    while (this.turnQueue.length > 0) {
      var nextId = this.turnQueue.shift();
      var unit = this.getUnit(nextId);
      if (unit && unit.alive) {
        this.activeUnitId = unit.id;
        unit.guarding = false;
        // E15 (D21): the Companion is never player-commanded — it gets its own auto phase.
        this.phase = unit.side === "hero" ? (unit.isMonster ? "companion_turn" : "player_input") : "enemy_turn";
        return [];
      }
    }

    // Round finished -> start next round
    this._startNextRound();
    return [];
  };

  BattleEngine.prototype.isActiveUnitStunned = function () {
    var unit = this.getActiveUnit();
    return !!(unit && unit.statuses && unit.statuses.stun);
  };

  // Executes either a hero command or an AI enemy turn, returning presentation events.
  BattleEngine.prototype.executeTurn = function (action) {
    var unit = this.getActiveUnit();
    var events = [];
    if (!unit || !unit.alive) return events;

    // Check Stun before acting
    if (unit.statuses.stun) {
      delete unit.statuses.stun;
      var stunMsg = unit.name + " is Stunned and loses the turn.";
      this._addLog(stunMsg, "status");
      events.push({ type: "announce", unitId: unit.id, text: stunMsg });
      events.push({ type: "float_text", targetId: unit.id, text: "STUNNED", color: "#fde047" });
      this._processEndOfTurnStatuses(unit, events);
      this._checkBattleEnd(events);
      return events;
    }

    if (!action) {
      if (unit.side === "enemy") action = this._chooseEnemyAction(unit);
      // E15 (D21): the Companion plays its telegraphed plan, never a player command.
      else if (unit.isMonster) action = this.getCompanionIntent() || this._chooseCompanionAction(unit);
    }

    if (action.type === "defend") {
      unit.guarding = true;
      var ipBonus = 12;
      if (unit.side === "hero") {
        unit.ip = RPG.Engine.Formulas.clamp(unit.ip + ipBonus, 0, unit.maxIp);
      }
      var guardMsg = unit.name + " takes a defensive stance (+12 IP, -45% damage).";
      this._addLog(guardMsg, "buff");
      events.push({ type: "announce", unitId: unit.id, text: guardMsg });
      events.push({ type: "vfx", effect: "guard", targetIds: [unit.id] });
      events.push({ type: "float_text", targetId: unit.id, text: "GUARD +12 IP", color: "#60a5fa" });
    } else if (action.type === "attack") {
      var target = this._resolveSingleTarget(unit, action.targetId, unit.side === "hero" ? "enemy" : "hero");
      if (target) {
        var atkMsg = unit.name + " attacks " + target.name + ".";
        this._addLog(atkMsg, "normal");
        events.push({ type: "announce", unitId: unit.id, text: atkMsg });
        events.push({ type: "lunge", unitId: unit.id, targetId: target.id, pose: "attack", element: "physical" });
        events.push({ type: "vfx", effect: "physical", casterId: unit.id, targetIds: [target.id], isMagic: false });
        this._applyAttackHit(unit, target, { stat: "str", power: 1.0, element: "physical" }, events);
        if (unit.side === "hero") {
          unit.ip = RPG.Engine.Formulas.clamp(unit.ip + 8, 0, unit.maxIp);
        }
      }
    } else if (action.type === "skill") {
      var skill = RPG.Data.SKILLS[action.skillId];
      if (skill) {
        this._executeSkill(unit, skill, action.targetId, events);
      }
    } else if (action.type === "item") {
      // E52 (F-04): the Field-Kit — one bag consumable for the hero's turn.
      this._executeFieldKit(unit, action.itemId, action.targetId, events);
    } else if (action.type === "recruit") {
      this._executeRecruit(unit, action.targetId, events);
    } else if (action.type === "catch") {
      this._executeCatch(unit, action.targetId, events);
    }

    if (unit.alive) {
      this._processEndOfTurnStatuses(unit, events);
    }

    this._checkBattleEnd(events);
    return events;
  };

  BattleEngine.prototype._executeRecruit = function (unit, targetId, events) {
    var recruitables = this.getRecruitableEnemies();
    var target = this.getUnit(targetId);
    if (!target || !target.alive || !target.isRecruitable) {
      target = recruitables[0] || null;
    }
    if (!target) {
      this._addLog(unit.name + " found no recruitable hero on the field.", "status");
      return;
    }

    var calc = RPG.Engine.Formulas.calculateRecruitChance(unit, target);
    if (calc.usesIpResonance) {
      unit.ip = Math.max(0, unit.ip - 15);
    }

    var intro = unit.name + " reaches out to recruit " + target.name + " (" + calc.percent + "%" + (calc.usesIpResonance ? ", +IP Resonance" : "") + ")!";
    this._addLog(intro, "recruit");
    events.push({ type: "announce", unitId: unit.id, text: intro, isRecruit: true });
    events.push({ type: "lunge", unitId: unit.id, targetId: target.id, pose: "cast", element: "holy" });
    events.push({ type: "vfx", effect: "recruit", casterId: unit.id, targetIds: [target.id], isIp: calc.usesIpResonance, isMagic: true });

    if (RPG.Rand.chance(calc.chance)) {
      var joined = RPG.Engine.Party.recruitHero(this.partyState, target.recruitHeroId, target.level);
      target.alive = false;
      target.recruited = true;
      target.statuses = {};
      if (joined) {
        this.recruitedHeroes.push(joined);
        var joinMsg = joined.hero.name + " joined your roster! " + (joined.addedToActive ? "(Added to Active Party)" : "(Ready in Reserve)");
        this._addLog(joinMsg, "recruit");
        events.push({ type: "vfx", effect: "recruit_success", casterId: unit.id, targetIds: [target.id], isIp: true, isMagic: true });
        events.push({ type: "float_text", targetId: target.id, text: "RECRUITED!", subtext: joined.hero.name + " joined", color: "#fde047" });
      }
    } else {
      target.recruitAttempts = (target.recruitAttempts || 0) + 1;
      var failMsg = target.name + " resisted the appeal! Weaken HP or inflict Stun/Poison to boost odds.";
      this._addLog(failMsg, "status");
      events.push({ type: "float_text", targetId: target.id, text: "RESISTED", subtext: calc.percent + "% chance", color: "#fca5a5" });
    }
  };

  // Attempts to catch a wild monster for the stable (free battle command, no item cost).
  // Tension-first odds live in Formulas.calculateCaptureChance.
  BattleEngine.prototype._executeCatch = function (unit, targetId, events) {
    var target = this.getUnit(targetId);
    if (!target || !target.alive || target.side !== "enemy") {
      var catchables = this.getCatchableEnemies();
      target = catchables[0] || this.getAliveBySide("enemy")[0] || null;
    }
    if (!target) return;

    if (!target.catchable) {
      var speciesInfo = (target.monsterId && RPG.Data.MONSTERS) ? RPG.Data.MONSTERS[target.monsterId] : null;
      var reason = (speciesInfo && speciesInfo.uncatchableReason) || "no stable can bind it.";
      var denyMsg = unit.name + " cannot catch " + target.name + " — " + reason;
      this._addLog(denyMsg, "status");
      events.push({ type: "announce", unitId: unit.id, text: denyMsg });
      events.push({ type: "float_text", targetId: target.id, text: "UNCATCHABLE", color: "#94a3b8" });
      return;
    }

    var calc = RPG.Engine.Formulas.calculateCaptureChance(unit, target);
    var intro = unit.name + " attempts to catch " + target.name + " (" + calc.percent + "% chance)!";
    this._addLog(intro, "recruit");
    events.push({ type: "announce", unitId: unit.id, text: intro, isCatch: true });
    events.push({ type: "lunge", unitId: unit.id, targetId: target.id, pose: "cast", element: "water" });
    events.push({ type: "vfx", effect: "catch", casterId: unit.id, targetIds: [target.id], isMagic: true });

    if (RPG.Rand.chance(calc.chance)) {
      // F-12 (Ticket 02): caughtLevel is the ENEMY's level — Party.catchMonster joins it at max(1, level - 1).
      var result = RPG.Engine.Party.catchMonster(this.partyState, target.monsterId, { caughtLevel: target.level });
      if (!result.ok) {
        var blockedMsg = target.name + " stayed free — " + result.message;
        this._addLog(blockedMsg, "status");
        events.push({ type: "float_text", targetId: target.id, text: "STABLE FULL", subtext: result.message, color: "#fca5a5" });
        return;
      }
      target.alive = false;
      target.caught = true; // E36 (D151): a caught monster is a catch, never a kill
      target.statuses = {};
      target.guarding = false;
      if (RPG.Engine.Achievements) RPG.Engine.Achievements.bump(this.partyState, "catches", 1);
      this.caughtMonsters.push({
        monsterId: target.monsterId,
        monsterUid: result.monster.uid,
        name: result.monster.name,
        level: result.monster.level,
        caughtLevel: target.level,
        spriteKey: target.spriteKey,
        becameCompanion: result.becameCompanion
      });
      var caughtMsg = target.name + " was caught! " + result.monster.name + " (Lv " + result.monster.level + ") joined your stable.";
      this._addLog(caughtMsg, "recruit");
      events.push({ type: "vfx", effect: "catch_success", casterId: unit.id, targetIds: [target.id], isMagic: true });
      events.push({ type: "float_text", targetId: target.id, text: "CAUGHT!", subtext: result.monster.name + " → Stable", color: "#60a5fa" });
      events.push({ type: "ko", targetId: target.id, isCatch: true });
    } else {
      var failMsg = target.name + " broke free! Weaken it or inflict Stun/Poison to raise the odds.";
      this._addLog(failMsg, "status");
      events.push({ type: "float_text", targetId: target.id, text: "BROKE FREE", subtext: calc.percent + "% chance", color: "#fca5a5" });
    }
  };

  BattleEngine.prototype._executeSkill = function (unit, skill, targetId, events) {
    if (skill.mpCost > 0) {
      unit.mp = Math.max(0, unit.mp - skill.mpCost);
    }
    if (skill.ipCost > 0) {
      unit.ip = Math.max(0, unit.ip - skill.ipCost);
    }

    var targets = this._resolveSkillTargets(unit, skill, targetId);
    var label = skill.kind === "ip" ? "IP Skill: " + skill.name : skill.name;
    var castMsg = unit.name + " uses " + label + ".";
    this._addLog(castMsg, skill.kind === "ip" ? "ip" : "skill");
    events.push({ type: "announce", unitId: unit.id, text: castMsg, isIp: skill.kind === "ip" });

    if (targets.length === 0) return;

    var isMagicCast = skill.kind === "magic" || skill.stat === "int" || skill.category === "heal" || skill.category === "buff";
    var skillEl = skill.element || (skill.category === "heal" ? "holy" : skill.category === "buff" ? "buff" : "physical");
    if (skill.statusEffect && skill.statusEffect.id === "poison" && skillEl === "physical") {
      skillEl = "poison";
    }

    if (skill.category === "attack") {
      events.push({
        type: "lunge",
        unitId: unit.id,
        targetId: targets[0].id,
        pose: isMagicCast ? "cast" : "attack",
        element: skillEl,
        isIp: skill.kind === "ip"
      });
      events.push({
        type: "vfx",
        effect: skillEl,
        casterId: unit.id,
        targetIds: targets.map(function (t) { return t.id; }),
        isIp: skill.kind === "ip",
        isMagic: isMagicCast,
        skillName: skill.name
      });

      var hits = skill.hits || 1;
      var totalDealt = 0;
      for (var h = 0; h < hits; h++) {
        for (var i = 0; i < targets.length; i++) {
          var t = targets[i];
          if (!t.alive) continue;
          var dmg = this._applyAttackHit(
            unit,
            t,
            { stat: skill.stat || "int", power: skill.power || 1.0, element: skill.element || "physical" },
            events
          );
          totalDealt += dmg;

          if (t.alive && skill.statusEffect) {
            this._tryApplyStatus(t, skill.statusEffect, events);
          }
        }
      }

      if (skill.drainRatio && totalDealt > 0 && unit.alive) {
        var drainHeal = Math.max(8, Math.round(totalDealt * skill.drainRatio));
        drainHeal = Math.max(1, RPG.Engine.Formulas.adjustHealingReceived(unit, drainHeal));
        unit.hp = Math.min(unit.maxHp, unit.hp + drainHeal);
        events.push({ type: "float_text", targetId: unit.id, text: "+" + drainHeal, color: "#4ade80" });
      }

      if (unit.side === "hero" && skill.kind === "magic") {
        unit.ip = RPG.Engine.Formulas.clamp(unit.ip + 6, 0, unit.maxIp);
      }
    } else if (skill.category === "heal") {
      events.push({
        type: "lunge",
        unitId: unit.id,
        targetId: targets[0].id,
        pose: "cast",
        element: "holy",
        isIp: skill.kind === "ip"
      });
      events.push({
        type: "vfx",
        effect: "holy",
        casterId: unit.id,
        targetIds: targets.map(function (t) { return t.id; }),
        isIp: skill.kind === "ip",
        isMagic: true,
        skillName: skill.name
      });
      for (var j = 0; j < targets.length; j++) {
        var ally = targets[j];
        if (!ally.alive) continue;
        var amount = RPG.Engine.Formulas.calculateHeal(unit, { stat: skill.stat || "int", power: skill.power || 1.0 });
        // E53 (M-03): Rot halves the healing received — the log + float show what actually lands.
        amount = Math.max(1, RPG.Engine.Formulas.adjustHealingReceived(ally, amount));
        ally.hp = Math.min(ally.maxHp, ally.hp + amount);
        this._addLog(ally.name + " recovers " + amount + " HP.", "heal");
        events.push({ type: "float_text", targetId: ally.id, text: "+" + amount, color: "#4ade80" });

        if (skill.cleanseDebuffs) {
          var cleared = [];
          if (ally.statuses.poison) { delete ally.statuses.poison; cleared.push("Poison"); }
          if (ally.statuses.stun) { delete ally.statuses.stun; cleared.push("Stun"); }
          if (cleared.length > 0) {
            this._addLog(ally.name + " is cured of " + cleared.join(", ") + ".", "heal");
            events.push({ type: "float_text", targetId: ally.id, text: "CURED", color: "#a7f3d0" });
          }
        }

        if (skill.statusEffect) {
          this._tryApplyStatus(ally, skill.statusEffect, events);
        }
      }
    } else if (skill.category === "buff") {
      events.push({
        type: "lunge",
        unitId: unit.id,
        targetId: targets[0].id,
        pose: "cast",
        element: "buff",
        isIp: skill.kind === "ip"
      });
      events.push({
        type: "vfx",
        effect: "buff",
        casterId: unit.id,
        targetIds: targets.map(function (t) { return t.id; }),
        isIp: skill.kind === "ip",
        isMagic: true,
        skillName: skill.name
      });
      for (var k = 0; k < targets.length; k++) {
        var bTarget = targets[k];
        if (!bTarget.alive) continue;
        if (skill.statusEffect) {
          this._tryApplyStatus(bTarget, skill.statusEffect, events);
        }
      }
    }
  };

  // --- E52 (F-04 · M-01 · D182) — the Field-Kit: one bag item for the hero's turn --------
  // Five battle-only consumables (src/data/items.js, `fieldKit: true`):
  //   cures "poison" / "stun"  -> clean one ally (alive, carrying that status)
  //   revivePct: 0.25          -> Tether Pull: one fallen hero back at 25 % HP
  //   targetType enemy_single  -> fixed `damage`, ignores Phased (no phase roll, no 0.5x)
  //   targetType enemy_all     -> fixed `damageAll` to every living foe
  // The item is deducted from partyState.bag only when a legal target exists.
  BattleEngine.prototype._fieldKitCandidates = function (def) {
    if (def.targetType === "enemy_all" || def.targetType === "enemy_single") return this.getAliveBySide("enemy");
    return this.getHeroes().filter(function (u) {
      if (def.revivePct) return !u.alive;
      if (!u.alive) return false;
      return def.cures ? !!u.statuses[def.cures] : true;
    });
  };

  BattleEngine.prototype._fieldKitTargets = function (def, targetId) {
    var candidates = this._fieldKitCandidates(def);
    if (candidates.length === 0) return [];
    if (def.targetType === "enemy_all") return candidates;
    var chosen = targetId ? this.getUnit(targetId) : null;
    if (chosen && candidates.indexOf(chosen) !== -1) return [chosen];
    return [candidates[0]];
  };

  BattleEngine.prototype._executeFieldKit = function (unit, itemId, targetId, events) {
    var def = RPG.Data.ITEMS && RPG.Data.ITEMS[itemId];
    if (!def || !def.fieldKit) return;
    var bag = this.partyState.bag || {};
    if (!(bag[itemId] > 0)) {
      var emptyMsg = unit.name + " reaches for " + def.name + " — none left in the bag.";
      this._addLog(emptyMsg, "status");
      events.push({ type: "announce", unitId: unit.id, text: emptyMsg });
      return;
    }
    var targets = this._fieldKitTargets(def, targetId);
    if (targets.length === 0) {
      var noTargetMsg = unit.name + " has nothing to use " + def.name + " on.";
      this._addLog(noTargetMsg, "status");
      events.push({ type: "announce", unitId: unit.id, text: noTargetMsg });
      return;
    }

    bag[itemId] -= 1;
    if (bag[itemId] <= 0) delete bag[itemId];

    var useMsg = unit.name + " uses " + def.name + ".";
    this._addLog(useMsg, "skill");
    events.push({ type: "announce", unitId: unit.id, text: useMsg });

    if (def.cures) {
      var curedDef = (RPG.Data.STATUSES && RPG.Data.STATUSES[def.cures]) || null;
      var curedName = curedDef ? curedDef.name : def.cures;
      events.push({ type: "lunge", unitId: unit.id, targetId: targets[0].id, pose: "cast", element: "holy" });
      events.push({
        type: "vfx", effect: "holy", casterId: unit.id,
        targetIds: targets.map(function (t) { return t.id; }),
        isMagic: true, skillName: def.name
      });
      targets.forEach(function (t) {
        delete t.statuses[def.cures];
        this._addLog(t.name + " is cured of " + curedName + ".", "heal");
        events.push({ type: "float_text", targetId: t.id, text: "CURED", color: "#a7f3d0" });
      }, this);
      return;
    }

    if (def.revivePct) {
      var fallen = targets[0];
      fallen.alive = true;
      fallen.guarding = false;
      fallen.statuses = {};
      fallen.hp = Math.max(1, Math.floor(fallen.maxHp * def.revivePct));
      this._addLog(fallen.name + " is pulled back along the tether — " + fallen.hp + " HP.", "heal");
      events.push({ type: "lunge", unitId: unit.id, targetId: fallen.id, pose: "cast", element: "holy" });
      events.push({
        type: "vfx", effect: "holy", casterId: unit.id, targetIds: [fallen.id],
        isMagic: true, skillName: def.name
      });
      events.push({ type: "float_text", targetId: fallen.id, text: "REVIVED", subtext: "+" + fallen.hp + " HP", color: "#fde68a" });
      // E52 (D151 scan): the Tether Pull revive feeds the Tether Mended trophy.
      var Achv = RPG.Engine.Achievements;
      if (Achv) Achv.bump(this.partyState, "revives", 1);
      return;
    }

    var single = def.targetType === "enemy_single";
    var amount = single ? (def.damage || 0) : (def.damageAll || 0);
    var el = def.element || "physical";
    if (amount <= 0) return;
    events.push({ type: "lunge", unitId: unit.id, targetId: targets[0].id, pose: single ? "attack" : "cast", element: el });
    events.push({
      type: "vfx", effect: el, casterId: unit.id,
      targetIds: targets.map(function (t) { return t.id; }),
      isMagic: false, skillName: def.name
    });
    targets.forEach(function (t) {
      if (!t.alive) return;
      // Fixed damage: no attack roll, no element chart and no Phased roll (D182 — ordnance
      // strikes across the boundary the husks hide in).
      t.hp = Math.max(0, t.hp - amount);
      this._addLog(t.name + " takes " + amount + " damage from " + def.name + ".", "normal");
      events.push({
        type: "damage", attackerId: unit.id, targetId: t.id, amount: amount,
        affinity: "normal", isCrit: false, element: el, color: "#f8fafc"
      });
      if (t.hp <= 0) {
        t.alive = false;
        t.statuses = {};
        t.guarding = false;
        this._addLog(t.name + " is defeated.", "ko");
        events.push({ type: "ko", targetId: t.id });
      }
    }, this);
  };

  // The Field-Kit list for the command dock: every bag entry that is a field-kit item,
  // with its count and whether the board offers a legal target right now.
  BattleEngine.prototype.getFieldKitEntries = function (unit) {
    var self = this;
    var bag = (this.partyState && this.partyState.bag) || {};
    var out = [];
    Object.keys(bag).forEach(function (itemId) {
      var qty = bag[itemId];
      var def = RPG.Data.ITEMS && RPG.Data.ITEMS[itemId];
      if (!def || !def.fieldKit || !(qty > 0)) return;
      var targets = self._fieldKitTargets(def, null);
      out.push({
        id: itemId,
        item: def,
        qty: qty,
        usable: targets.length > 0,
        needsTarget: def.targetType !== "enemy_all"
      });
    });
    return out;
  };

  // E52 (M-04) — hero IP at the end of this battle, keyed by heroId (the companion never
  // carries). 50 % of it — floor 25 — seeds the next encounter on the same floor.
  BattleEngine.prototype.getEndingIp = function () {
    var out = {};
    this.getHeroes().forEach(function (u) {
      if (u.isMonster || !u.heroId) return;
      out[u.heroId] = Math.max(0, Math.min(u.maxIp, Math.round(u.ip)));
    });
    return out;
  };

  // Pure: ending IP map -> the next battle's start IP map (50 %, floor 25, cap 100).
  BattleEngine.IP_CARRY_RATIO = 0.5;
  BattleEngine.IP_CARRY_FLOOR = 25;
  BattleEngine.carryIpFrom = function (ending) {
    var out = {};
    if (!ending || typeof ending !== "object") return out;
    Object.keys(ending).forEach(function (heroId) {
      var n = Number(ending[heroId]);
      if (!isFinite(n)) return;
      var carried = Math.max(BattleEngine.IP_CARRY_FLOOR, Math.floor(Math.max(0, n) * BattleEngine.IP_CARRY_RATIO));
      out[heroId] = Math.min(100, carried);
    });
    return out;
  };

  BattleEngine.prototype._applyAttackHit = function (attacker, target, opts, events) {
    // Wayay's Phase Shift passive: while not Phased, a direct hit can slip straight through.
    if (target.isMonster && target.abilityId === "phase_shift" && !(target.statuses && target.statuses.phased) && RPG.Rand.chance(0.12)) {
      this._addLog(target.name + " phases through the attack — it finds nothing to strike!", "status");
      events.push({ type: "float_text", targetId: target.id, text: "PHASED", subtext: "the hit passed through", color: "#c084fc" });
      return 0;
    }

    // T0113 — Counterplay reads the target's secondary attributes directly (1 pt = 1 %):
    // Dodge on any attack, Parry only on physical / ballistic, Block halves a hero's hit.
    // Ungeared units sit at 0 %, so a zero chance consumes no RNG and changes nothing.
    var dodgeChance = RPG.Engine.Formulas.calculateDodgeChance(target);
    if (dodgeChance > 0 && RPG.Rand.chance(dodgeChance)) {
      this._addLog(target.name + " dodged!", "status");
      events.push({ type: "float_text", targetId: target.id, text: "DODGE", subtext: "the blow missed", color: "#94a3b8" });
      return 0;
    }
    var hitElement = (opts && opts.element) || "physical";
    var parryChance = (hitElement === "physical" || hitElement === "ballistic")
      ? RPG.Engine.Formulas.calculateParryChance(target)
      : 0;
    if (parryChance > 0 && RPG.Rand.chance(parryChance)) {
      this._addLog(target.name + " parried!", "status");
      events.push({ type: "float_text", targetId: target.id, text: "PARRY", subtext: "the blow was deflected", color: "#d4af37" });
      return 0;
    }
    var blocked = false;
    if (target.side === "hero") {
      var blockChance = (target.stats.block || 0) / 100;
      if (blockChance > 0 && RPG.Rand.chance(blockChance)) blocked = true;
    }

    var result = RPG.Engine.Formulas.calculateDamage(attacker, target, opts);
    var AchvAff = RPG.Engine.Achievements;
    var hitEl = opts.element || "physical";
    var hitElDef = RPG.Data.ELEMENTS && RPG.Data.ELEMENTS[hitEl];
    var hitElName = (hitElDef && hitElDef.name) || hitEl;

    // E56 (S-03): the hit just taught the party whatever affinity it exposed.
    if (target.side === "enemy" && target.monsterId && RPG.Engine.Bestiary) {
      var learnedAffinity = RPG.Engine.Bestiary.recordHit(this.partyState, target.monsterId, hitEl, result.affinity);
      if (learnedAffinity === "weak" && AchvAff) AchvAff.bump(this.partyState, "weakDiscovered", 1);
    }

    // E57 — the immune tier (0.0x): the element simply does nothing to this target.
    if (result.affinity === "immune") {
      this._addLog(target.name + " is immune to " + hitElName + " — no damage.", "status");
      events.push({
        type: "float_text", targetId: target.id, text: "IMMUNE",
        subtext: hitElName + " has no hold", color: "#94a3b8"
      });
      return 0;
    }

    // E57 — the absorb tier (-0.5x): the hit is swallowed and heals the target instead.
    if (result.affinity === "absorb") {
      var absorbed = result.absorbed || 0;
      target.hp = Math.min(target.maxHp, target.hp + absorbed);
      this._addLog(target.name + " absorbs the " + hitElName + " — heals " + absorbed + " HP.", "status");
      events.push({
        type: "float_text", targetId: target.id, text: "ABSORB",
        subtext: "+" + absorbed + " HP", color: "#a3e635"
      });
      // E57 (D151 scan): the first absorb witnessed unlocks The Devourer.
      if (AchvAff) AchvAff.bump(this.partyState, "absorbSeen", 1);
      return 0;
    }

    // T0113 — a successful Block halves the incoming hit.
    if (blocked) {
      result.amount = Math.max(1, Math.round(result.amount * 0.5));
      this._addLog(target.name + " blocked!", "status");
      events.push({ type: "float_text", targetId: target.id, text: "BLOCK", subtext: "the hit was halved", color: "#d4af37" });
    }

    target.hp = Math.max(0, target.hp - result.amount);
    var tag = "";
    var color = "#f8fafc";
    if (result.affinity === "weak") {
      tag = " WEAK!";
      color = "#fb923c";
    } else if (result.affinity === "resist") {
      tag = " RESIST";
      color = "#94a3b8";
    }
    if (result.isCrit) {
      tag += " CRIT!";
      color = "#facc15";
    }

    this._addLog(target.name + " takes " + result.amount + " damage" + tag + ".", result.affinity === "weak" ? "weak" : "normal");
    events.push({
      type: "damage",
      attackerId: attacker.id,
      targetId: target.id,
      amount: result.amount,
      affinity: result.affinity,
      isCrit: result.isCrit,
      element: opts.element || "physical",
      color: color
    });

    // Charge hero IP when taking damage (core Lufia II feel)
    // E53 (M-03): a Tether-Frayed hero gains +30 % IP on the hit.
    if (target.side === "hero" && target.hp > 0) {
      var ipGain = RPG.Engine.Formulas.calculateIpGainOnHit(result.amount, target.maxHp, target.guarding,
        { tetherFray: !!(target.statuses && target.statuses.tether_fray) });
      target.ip = RPG.Engine.Formulas.clamp(target.ip + ipGain, 0, target.maxIp);
      events.push({ type: "ip_gain", targetId: target.id, amount: ipGain });
    }

    // Bonus IP for attacker hitting an elemental weakness
    if (attacker.side === "hero" && result.affinity === "weak") {
      attacker.ip = RPG.Engine.Formulas.clamp(attacker.ip + 10, 0, attacker.maxIp);
      // E57 (D151 scan): the first weakness hit unlocks Weak Point.
      if (AchvAff) AchvAff.bump(this.partyState, "weakHits", 1);
      // E53 (D151 scan): a Companion weakness hit feeds Wayay's Angle.
      if (attacker.isMonster && AchvAff) AchvAff.bump(this.partyState, "companionWeakHits", 1);
      // E53 (M-03): a weakness hit on an enemy staggers it — and breaks a boss's tell.
      this._maybeStaggerEnemy(attacker, target, result, events);
    }

    if (target.hp <= 0) {
      target.alive = false;
      target.statuses = {};
      target.guarding = false;
      if (target.side === "hero") this.heroKos += 1; // E52: a hero who fell this floor
      this._addLog(target.name + " is defeated.", "ko");
      events.push({ type: "ko", targetId: target.id });
    }

    return result.amount;
  };

  // E53 (M-03 · D188) — Stagger: a weakness hit on an enemy pushes its pending turn 1 slot
  // later (2 on a crit), once per enemy per round. When the enemy already acted (or is not
  // waiting in the queue) the pushback is carried into the next round's sort + preview.
  // While a boss is winding up its telegraphed heavy (skill.telegraph), the same weak hit
  // breaks the tell: the posture cycle steps back one slot and the boss must re-wind-up.
  BattleEngine.prototype._maybeStaggerEnemy = function (attacker, target, result, events) {
    if (!target || target.side !== "enemy" || !target.alive || target.hp <= 0) return false;
    if (!attacker || attacker.side !== "hero" || !result || result.affinity !== "weak") return false;
    var evs = events || [];
    var Achv = RPG.Engine.Achievements;
    var staggered = false;

    // 1) Telegraph break — a weakness hit while the heavy is telegraphed.
    var intent = this.getEnemyIntent(target);
    if (intent && intent.telegraph) {
      target.bossCycleIndex = Math.max(0, intent.index - 1);
      var fallback = this.getEnemyIntent(target);
      this._addLog(target.name + "'s " + intent.skillName + " is broken — it falls back to " +
        (fallback ? fallback.skillName : "its opening") + ".", "status");
      evs.push({ type: "float_text", targetId: target.id, text: "TELL BROKEN", color: "#fde68a" });
      if (Achv) Achv.bump(this.partyState, "heaviesBroken", 1);
    }

    // 2) Stagger pushback — once per enemy per round.
    if (target.staggerRound !== this.round) {
      target.staggerRound = this.round;
      var slots = result.isCrit ? 2 : 1;
      var idx = this.turnQueue.indexOf(target.id);
      if (idx !== -1) {
        var move = Math.min(this.turnQueue.length - 1, idx + slots);
        if (move !== idx) {
          this.turnQueue.splice(idx, 1);
          this.turnQueue.splice(move, 0, target.id);
        }
      } else {
        target.staggerPush = Math.max(target.staggerPush || 0, slots);
      }
      staggered = true;
      this._addLog(target.name + " staggers — pushed back " + slots + " slot" + (slots > 1 ? "s" : "") + ".", "status");
      evs.push({ type: "float_text", targetId: target.id, text: "STAGGER", color: "#fbbf24" });
      if (Achv) Achv.bump(this.partyState, "staggers", 1);
    }

    return staggered;
  };

  BattleEngine.prototype._tryApplyStatus = function (target, statusEffect, events) {
    var def = RPG.Data.STATUSES[statusEffect.id];
    if (!def) return;
    if (RPG.Rand.chance(statusEffect.chance)) {
      target.statuses[def.id] = statusEffect.turns || def.defaultTurns;
      this._addLog(target.name + " gains " + def.name + ".", def.type === "buff" ? "buff" : "status");
      events.push({
        type: "float_text",
        targetId: target.id,
        text: def.short,
        color: def.color
      });
    }
  };

  BattleEngine.prototype._processEndOfTurnStatuses = function (unit, events) {
    if (!unit.alive) return;

    if (unit.statuses.poison) {
      var pDmg = RPG.Engine.Formulas.calculatePoisonDamage(unit);
      unit.hp = Math.max(0, unit.hp - pDmg);
      this._addLog(unit.name + " suffers " + pDmg + " Poison damage.", "status");
      events.push({ type: "damage", targetId: unit.id, amount: pDmg, affinity: "normal", color: "#c084fc", label: "PSN" });
      if (unit.hp <= 0) {
        unit.alive = false;
        unit.statuses = {};
        if (unit.side === "hero") this.heroKos += 1; // E52: Poison counts as a hero down too
        this._addLog(unit.name + " succumbs to Poison.", "ko");
        events.push({ type: "ko", targetId: unit.id });
        return;
      }
    }

    // Decrement durations (except stun, which expires on skipped turn)
    Object.keys(unit.statuses).forEach(function (stId) {
      if (stId === "stun") return;
      unit.statuses[stId] -= 1;
      if (unit.statuses[stId] <= 0) {
        delete unit.statuses[stId];
      }
    });
  };

  BattleEngine.prototype._resolveSingleTarget = function (actor, targetId, defaultSide) {
    var explicit = this.getUnit(targetId);
    if (explicit && explicit.alive) return explicit;
    var candidates = this.getAliveBySide(defaultSide);
    return candidates.length > 0 ? candidates[0] : null;
  };

  BattleEngine.prototype._resolveSkillTargets = function (actor, skill, targetId) {
    var enemySide = actor.side === "hero" ? "enemy" : "hero";
    var allySide = actor.side;

    if (skill.targetType === "self") return [actor];
    if (skill.targetType === "enemy_all") return this.getAliveBySide(enemySide);
    if (skill.targetType === "ally_all") return this.getAliveBySide(allySide);
    if (skill.targetType === "ally_single") {
      var ally = this._resolveSingleTarget(actor, targetId, allySide);
      return ally ? [ally] : [];
    }
    var foe = this._resolveSingleTarget(actor, targetId, enemySide);
    return foe ? [foe] : [];
  };

  // --- E53 (M-02 · D187): enemy AI archetypes -------------------------------------------
  // Every ENEMIES row carries an `ai` tag (absent -> "instinctive"). The action contract
  // stays { type, skillId?, targetId? } so executeTurn and the presentation layer never learn
  // about it:
  //   instinctive   — the pre-E53 skillChance roll (simple beasts and carrion)
  //   predatory     — hunts the lowest-HP% hero, and a Phased one above all
  //   inquisitorial — punishes 2+ buff stacks, else Rots an mp > 0 caster not yet Rot-ed
  //   boss_cycle    — walks the scripted bossCycle list, ignoring skillChance
  BattleEngine.prototype._chooseEnemyAction = function (enemy) {
    var aliveHeroes = this.getAliveBySide("hero");
    if (aliveHeroes.length === 0) return { type: "defend" };
    var ai = (enemy && enemy.ai) || "instinctive";
    if (ai === "boss_cycle") return this._chooseBossAction(enemy, aliveHeroes);
    if (ai === "predatory") return this._choosePredatoryAction(enemy, aliveHeroes);
    if (ai === "inquisitorial") return this._chooseInquisitorialAction(enemy, aliveHeroes);
    return this._chooseInstinctiveAction(enemy, aliveHeroes);
  };

  // The enemy's own skills that may fire right now (warcry is skipped while it already buffs).
  BattleEngine.prototype._usableEnemySkills = function (enemy) {
    return (enemy.skills || []).filter(function (skId) {
      if (skId === "enemy_warcry" && enemy.statuses && enemy.statuses.atk_up) return false;
      return !!RPG.Data.SKILLS[skId];
    });
  };

  // Highest raw-power attack in the enemy's kit — null when it has none (a pure buffer).
  BattleEngine.prototype._strongestEnemyAttack = function (enemy) {
    var best = null;
    var bestPower = -1;
    this._usableEnemySkills(enemy).forEach(function (skId) {
      var sk = RPG.Data.SKILLS[skId];
      if (!sk || sk.category !== "attack") return;
      var power = (sk.power || 1) * (sk.hits || 1);
      if (power > bestPower) { bestPower = power; best = sk; }
    });
    return best;
  };

  function hpFraction(unit) {
    return unit && unit.maxHp > 0 ? unit.hp / unit.maxHp : 0;
  }

  // Buff rows a unit is carrying right now (STATUSES[id].type === "buff").
  function buffStacks(unit) {
    var count = 0;
    Object.keys((unit && unit.statuses) || {}).forEach(function (id) {
      var def = RPG.Data.STATUSES[id];
      if (def && def.type === "buff") count += 1;
    });
    return count;
  }

  // E53 — instinctive: the pre-E53 policy, unchanged (simple beasts and carrion).
  BattleEngine.prototype._chooseInstinctiveAction = function (enemy, aliveHeroes) {
    // Use an enemy skill based on skillChance
    if (enemy.skills && enemy.skills.length > 0 && RPG.Rand.chance(enemy.skillChance)) {
      var usable = this._usableEnemySkills(enemy);
      if (usable.length > 0) {
        var chosenId = usable[RPG.Rand.int(usable.length)];
        var targetHero = aliveHeroes[RPG.Rand.int(aliveHeroes.length)];
        return { type: "skill", skillId: chosenId, targetId: targetHero.id };
      }
    }

    // Standard attack: slightly prefer lower-HP targets or random hero
    var chosenHero = aliveHeroes[RPG.Rand.int(aliveHeroes.length)];
    return { type: "attack", targetId: chosenHero.id };
  };

  // E53 — predatory: the lowest-HP% hero, with a Phased hero picked out of the crowd first.
  BattleEngine.prototype._choosePredatoryAction = function (enemy, aliveHeroes) {
    var phased = aliveHeroes.filter(function (h) { return !!(h.statuses && h.statuses.phased); });
    var pool = phased.length > 0 ? phased : aliveHeroes;
    var prey = pool[0];
    pool.forEach(function (h) { if (hpFraction(h) < hpFraction(prey)) prey = h; });
    if (enemy.skills && enemy.skills.length > 0 && RPG.Rand.chance(enemy.skillChance)) {
      var strike = this._strongestEnemyAttack(enemy);
      if (strike) return { type: "skill", skillId: strike.id, targetId: prey.id };
    }
    return { type: "attack", targetId: prey.id };
  };

  // E53 — inquisitorial: punish a buff stacker (2+ buffs), else Rot a caster not yet Rot-ed.
  BattleEngine.prototype._chooseInquisitorialAction = function (enemy, aliveHeroes) {
    var hasEdict = (enemy.skills || []).indexOf("enemy_rot_edict") !== -1;
    var edict = (hasEdict && RPG.Data.SKILLS.enemy_rot_edict) || null;

    // 1) Two or more buff stacks is a provocation — the strongest attack goes there.
    var stacker = null;
    var mostStacks = 1;
    aliveHeroes.forEach(function (h) {
      var n = buffStacks(h);
      if (n > mostStacks) { mostStacks = n; stacker = h; }
    });
    if (stacker) {
      var punish = this._strongestEnemyAttack(enemy) || edict;
      if (punish) return { type: "skill", skillId: punish.id, targetId: stacker.id };
    }

    // 2) Rot Edict on a caster (mp > 0) that is not carrying Rot yet — the fullest pool first.
    if (edict) {
      var caster = null;
      aliveHeroes.forEach(function (h) {
        if (!(h.mp > 0)) return;
        if (h.statuses && h.statuses.rot) return;
        if (!caster || h.mp > caster.mp) caster = h;
      });
      if (caster) return { type: "skill", skillId: edict.id, targetId: caster.id };
    }

    return this._chooseInstinctiveAction(enemy, aliveHeroes);
  };

  // E53 — boss_cycle: the scripted posture loop (Gather Tether -> False Intent Strike ->
  // Crimson Flare). skillChance is ignored; the index advances HERE, so a Stunned boss
  // (executeTurn returns before choosing) never advances the cycle.
  BattleEngine.prototype._chooseBossAction = function (enemy, aliveHeroes) {
    var cycle = enemy.bossCycle || [];
    if (cycle.length === 0) return this._chooseInstinctiveAction(enemy, aliveHeroes);
    var index = ((enemy.bossCycleIndex || 0) % cycle.length + cycle.length) % cycle.length;
    var sk = RPG.Data.SKILLS[cycle[index]];
    if (!sk) return this._chooseInstinctiveAction(enemy, aliveHeroes);

    var target = aliveHeroes[0];
    if (sk.targetType !== "enemy_all") {
      aliveHeroes.forEach(function (h) { if (hpFraction(h) < hpFraction(target)) target = h; });
    }
    enemy.bossCycleIndex = (index + 1) % cycle.length;
    // E53 — the battle-log telegraph: the next posture is readable before it lands.
    var next = this.getEnemyIntent(enemy);
    if (next) {
      this._addLog(enemy.name + " shifts posture — next: " + next.skillName + ".", "status");
    }
    return { type: "skill", skillId: sk.id, targetId: target.id };
  };

  // E53 (M-02) — the posture a boss will use on its next turn: the canvas NEXT pill and the
  // telegraph-break check read this. Non-bosses / a finished battle return null.
  BattleEngine.prototype.getEnemyIntent = function (unit) {
    if (!unit || !unit.alive || unit.side !== "enemy") return null;
    if (this.phase === "victory" || this.phase === "defeat") return null;
    if ((unit.ai || "instinctive") !== "boss_cycle") return null;
    var cycle = unit.bossCycle || [];
    if (cycle.length === 0) return null;
    var index = ((unit.bossCycleIndex || 0) % cycle.length + cycle.length) % cycle.length;
    var sk = RPG.Data.SKILLS[cycle[index]];
    if (!sk) return null;
    return { skillId: sk.id, skillName: sk.name, name: sk.name, index: index, telegraph: !!sk.telegraph };
  };

  // --- E15 (D19/D21): Companion auto-battle chooser ----------------------------
  // The Companion never asks for a command. Its action is planned at round start
  // (the "intent"), telegraphed in the UI (D22) and executed as-is unless the plan
  // became unusable (target died, MP spent). The pre-battle stance (D21) decides
  // how the plan is picked. This is MP-based on purpose: the enemy chooser is gated
  // by skillChance, and the Companion unit is created with skillChance 0.
  // Balance knobs — tune here.
  var COMPANION_GUARD_HP_PCT = 0.4;   // Guard: Defend at or below this HP fraction
  var COMPANION_SUPPORT_HP_PCT = 0.6; // Guard/Support: heal an ally at or below this HP fraction

  function companionHpPct(unit) {
    return unit && unit.maxHp > 0 ? unit.hp / unit.maxHp : 0;
  }

  function companionLowestHp(list) {
    var best = null;
    var bestPct = Infinity;
    list.forEach(function (u) {
      var pct = companionHpPct(u);
      if (pct < bestPct) { bestPct = pct; best = u; }
    });
    return best;
  }

  // MP-affordable monster moves of this unit (attack / heal / buff only).
  BattleEngine.prototype._companionMoves = function (unit) {
    var moves = [];
    (unit.skills || []).forEach(function (skillId) {
      var sk = RPG.Data.SKILLS[skillId];
      if (!sk) return;
      if ((sk.mpCost || 0) > unit.mp) return;
      if (sk.category !== "attack" && sk.category !== "heal" && sk.category !== "buff") return;
      moves.push(sk);
    });
    return moves;
  };

  // E53 (M-05 · D190) — affinity-aware attack scoring. Every attack option (the affordable
  // attack moves + the plain physical attack, power 1.0) is scored per target as
  // power * hits * affinity and the best (move, target) pair wins: a weakness is worth 1.5x,
  // normal 1.0x, a resistance 0.5x, and an immune or absorbing target is never picked (0).
  // Area moves only pay off against 2+ foes and sum their per-foe affinity score.
  var COMPANION_AFFINITY_SCORE = { weak: 1.5, normal: 1.0, resist: 0.5, immune: 0, absorb: 0 };

  function companionAffinityScore(affinity) {
    var type = affinity && affinity.type;
    if (type !== undefined && Object.prototype.hasOwnProperty.call(COMPANION_AFFINITY_SCORE, type)) {
      return COMPANION_AFFINITY_SCORE[type];
    }
    return 1.0;
  }

  BattleEngine.prototype._companionAttackAction = function (unit, moves, enemies) {
    var F = RPG.Engine.Formulas;
    var options = [];
    (moves || []).forEach(function (sk) {
      if (sk.category === "attack") options.push(sk);
    });
    // the plain attack is always an option — no MP, physical, power 1.0
    options.push({ id: null, power: 1.0, hits: 1, element: "physical", targetType: "enemy_single" });

    var best = null;
    var bestScore = 0;
    options.forEach(function (sk) {
      var isGroup = sk.targetType === "enemy_all";
      if (isGroup && enemies.length < 2) return;
      var element = sk.element || "physical";
      var base = (sk.power || 1) * (sk.hits || 1);
      if (isGroup) {
        var sum = 0;
        enemies.forEach(function (e) {
          sum += companionAffinityScore(F.getElementAffinity(e, element));
        });
        var groupScore = base * sum;
        if (groupScore > bestScore) {
          bestScore = groupScore;
          best = { type: "skill", skillId: sk.id, targetId: enemies[0].id };
        }
        return;
      }
      enemies.forEach(function (e) {
        var factor = companionAffinityScore(F.getElementAffinity(e, element));
        if (factor <= 0) return; // immune / absorb: never pick
        var score = base * factor;
        if (score > bestScore) {
          bestScore = score;
          best = sk.id
            ? { type: "skill", skillId: sk.id, targetId: e.id }
            : { type: "attack", targetId: e.id };
        }
      });
    });
    return best;
  };

  // Best heal move for `hurtCount` wounded allies (single-target heals win when only one is hurt).
  BattleEngine.prototype._companionHealAction = function (unit, moves, hurtCount, preferredAlly) {
    var singles = moves.filter(function (sk) {
      return sk.category === "heal" && (sk.targetType === "ally_single" || sk.targetType === "self");
    });
    var group = moves.filter(function (sk) { return sk.category === "heal" && sk.targetType === "ally_all"; });
    var pool = hurtCount === 1 && singles.length > 0 ? singles : group.concat(singles);
    var best = null;
    var bestPower = 0;
    pool.forEach(function (sk) {
      var power = sk.power || 1;
      if (power > bestPower) { bestPower = power; best = sk; }
    });
    if (!best) return null;
    if (best.targetType === "self" || best.targetType === "ally_all") {
      return { type: "skill", skillId: best.id, targetId: unit.id };
    }
    var target = preferredAlly || unit;
    return { type: "skill", skillId: best.id, targetId: target.id };
  };

  // First buff the target(s) do not already have, or null.
  BattleEngine.prototype._companionBuffAction = function (unit, moves, allies) {
    function lacks(target, sk) {
      return !(sk.statusEffect && target.statuses && target.statuses[sk.statusEffect.id]);
    }
    for (var i = 0; i < moves.length; i++) {
      var sk = moves[i];
      if (sk.category !== "buff") continue;
      if (sk.targetType === "self") {
        if (lacks(unit, sk)) return { type: "skill", skillId: sk.id, targetId: unit.id };
      } else if (sk.targetType === "ally_all") {
        if (allies.some(function (a) { return lacks(a, sk); })) return { type: "skill", skillId: sk.id, targetId: unit.id };
      } else if (sk.targetType === "ally_single") {
        for (var j = 0; j < allies.length; j++) {
          if (lacks(allies[j], sk)) return { type: "skill", skillId: sk.id, targetId: allies[j].id };
        }
      }
    }
    return null;
  };

  // Stance policy (pure): returns an action ({ type, skillId?, targetId? }).
  BattleEngine.prototype._chooseCompanionAction = function (unit) {
    var enemies = this.getAliveBySide("enemy");
    if (!unit || !unit.alive || enemies.length === 0) return { type: "defend" };

    var allies = this.getAliveBySide("hero").slice().sort(function (a, b) {
      return companionHpPct(a) - companionHpPct(b);
    });
    var moves = this._companionMoves(unit);
    var weakestEnemy = companionLowestHp(enemies);
    // E53 (M-05): the best affinity-weighted (move, target) pair — the plain attack is in the pool.
    var attackAction = this._companionAttackAction(unit, moves, enemies) ||
      { type: "attack", targetId: weakestEnemy.id };
    var stance = unit.stance || "aggressive";

    if (stance === "guard") {
      var ownPct = companionHpPct(unit);
      if (ownPct <= COMPANION_SUPPORT_HP_PCT) {
        var selfHeal = this._companionHealAction(unit, moves, 1, unit);
        if (selfHeal) return selfHeal;
      }
      if (ownPct <= COMPANION_GUARD_HP_PCT) return { type: "defend" };
      var selfBuff = this._companionBuffAction(unit, moves, [unit]);
      if (selfBuff) return selfBuff;
      return { type: "defend" };
    }

    if (stance === "support") {
      var hurt = allies.filter(function (u) { return companionHpPct(u) <= COMPANION_SUPPORT_HP_PCT; });
      if (hurt.length > 0) {
        var heal = this._companionHealAction(unit, moves, hurt.length, hurt[0]);
        if (heal) return heal;
      }
      var buff = this._companionBuffAction(unit, moves, allies);
      if (buff) return buff;
      return attackAction;
    }

    // "aggressive" (default): strongest affordable attack, no MP on anything else.
    return attackAction;
  };

  // Is a planned intent still executable as-is?
  BattleEngine.prototype._intentUsable = function (unit, intent) {
    if (!unit || !unit.alive || !intent) return false;
    if (intent.type === "defend") return true;
    var target = intent.targetId ? this.getUnit(intent.targetId) : null;
    if (intent.type === "attack") return !!(target && target.alive && target.side === "enemy");
    if (intent.type === "skill") {
      var sk = RPG.Data.SKILLS[intent.skillId];
      if (!sk || (sk.mpCost || 0) > unit.mp) return false;
      if (sk.targetType === "enemy_all") return this.getAliveBySide("enemy").length > 0;
      if (sk.targetType === "ally_all") return this.getAliveBySide("hero").length > 0;
      if (sk.targetType === "self") return true;
      if (!target || !target.alive) return false;
      return target.side === (sk.targetType === "ally_single" ? "hero" : "enemy");
    }
    return false;
  };

  // Plans (or re-validates) the Companion's telegraphed action for this round.
  BattleEngine.prototype._planCompanionIntent = function () {
    var unit = this.getCompanionUnit();
    this.companionIntent = unit && unit.alive ? this._chooseCompanionAction(unit) : null;
    return this.companionIntent;
  };

  // The action the Companion will take: stable for the round, re-picked only when the
  // plan became unusable (e.g. its target died, or it ran out of MP).
  BattleEngine.prototype.getCompanionIntent = function () {
    var unit = this.getCompanionUnit();
    if (!unit || !unit.alive || this.phase === "victory" || this.phase === "defeat") return null;
    if (!this._intentUsable(unit, this.companionIntent)) {
      this.companionIntent = this._chooseCompanionAction(unit);
    }
    return this.companionIntent;
  };

  BattleEngine.prototype._checkBattleEnd = function (events) {
    var aliveEnemies = this.getAliveBySide("enemy");
    var aliveHeroes = this.getAliveBySide("hero");

    if (aliveEnemies.length === 0 && this.phase !== "victory") {
      this.phase = "victory";
      this._syncBackToParty();
      var expResults = RPG.Engine.Party.grantExp(this.partyState, this.totalExp);
      var loot = null;
      if (this.encounter.lootGearId && RPG.Data.GEAR[this.encounter.lootGearId]) {
        RPG.Engine.Party.addGearToInventory(this.partyState, this.encounter.lootGearId);
        loot = RPG.Data.GEAR[this.encounter.lootGearId];
      }
      // E26 (D86): won battles pay gold — round(totalExp x battleGoldPerExp), at least 1 G.
      var goldRate = (RPG.Data.VENDOR_ECONOMY && typeof RPG.Data.VENDOR_ECONOMY.battleGoldPerExp === "number")
        ? RPG.Data.VENDOR_ECONOMY.battleGoldPerExp
        : 0.5;
      var gold = this.totalExp > 0 ? Math.max(1, Math.round(this.totalExp * goldRate)) : 0;
      if (gold > 0) RPG.Engine.Party.addGold(this.partyState, gold);
      // Ticket 02 (D285, 2026-12-20) — the victory resource roll: every enemy that was not
      // caught rolls its `resourceDrops`; the haul is merged by item id, lands in the bag
      // (Party.addBagItem) and is handed to the IdleSync pool sink when one is plugged in.
      var drops = [];
      for (var di = 0; di < this.units.length; di++) {
        var du = this.units[di];
        if (du.side !== "enemy" || du.caught) continue;
        var rolled = rollResourceDrops(RPG.Data.ENEMIES[du.enemyId]);
        for (var ri = 0; ri < rolled.length; ri++) {
          var hit = null;
          for (var dj = 0; dj < drops.length; dj++) {
            if (drops[dj].id === rolled[ri].id) { hit = drops[dj]; break; }
          }
          if (hit) hit.qty += rolled[ri].qty;
          else drops.push({ id: rolled[ri].id, qty: rolled[ri].qty });
        }
      }
      for (var dk = 0; dk < drops.length; dk++) {
        var dropDef = (RPG.Data.ITEMS && RPG.Data.ITEMS[drops[dk].id]) || null;
        drops[dk].name = dropDef ? dropDef.name : drops[dk].id;
        if (RPG.Engine.Party && RPG.Engine.Party.addBagItem) {
          RPG.Engine.Party.addBagItem(this.partyState, drops[dk].id, drops[dk].qty);
        }
      }
      if (drops.length && this.onResourceDrops) this.onResourceDrops(drops);
      // E36 (D151) — durable trophies counters: every enemy that was not caught counts as a
      // kill, and each monster species met in a won battle is remembered for the bestiary goal.
      var Achv = RPG.Engine.Achievements;
      if (Achv) {
        var slain = 0;
        for (var ei = 0; ei < this.units.length; ei++) {
          var eu = this.units[ei];
          if (eu.side !== "enemy" || eu.caught) continue;
          slain += 1;
          if (eu.monsterId) Achv.markSpecies(this.partyState, eu.monsterId);
        }
        if (slain > 0) Achv.bump(this.partyState, "kills", slain);
      }
      this.rewards = {
        totalExp: this.totalExp,
        expResults: expResults,
        loot: loot,
        gold: gold,
        resourceDrops: drops,
        recruitedHeroes: this.recruitedHeroes.slice(),
        caughtMonsters: this.caughtMonsters.slice()
      };
      var dropText = drops.length
        ? " Materials: " + drops.map(function (d) { return d.qty + " " + d.name; }).join(", ") + "."
        : "";
      this._addLog("Victory! Party earned " + this.totalExp + " EXP" + (gold > 0 ? " and " + gold + " G" : "") + "." + dropText, "victory");
      if (events) events.push({ type: "victory" });
      return true;
    }

    if (aliveHeroes.length === 0 && this.phase !== "defeat") {
      this.phase = "defeat";
      this._addLog("The party has fallen.", "ko");
      if (events) events.push({ type: "defeat" });
      return true;
    }

    return false;
  };

  // Escape check hook: always succeeds for now.
  // Future rules (e.g., preventing fleeing from higher-level monsters or bosses) plug in here.
  BattleEngine.prototype.canFlee = function () {
    return { allowed: true, reason: "" };
  };

  BattleEngine.prototype._syncBackToParty = function () {
    var self = this;
    this.getHeroes().forEach(function (unit) {
      if (unit.isMonster) {
        var monster = self.partyState.companionMonster;
        if (monster && monster.uid === unit.monsterUid) {
          monster.hp = Math.max(1, unit.hp);
          monster.mp = unit.mp;
        }
        return;
      }
      var hero = self.partyState.roster[unit.heroId];
      if (!hero) return;
      hero.hp = Math.max(1, unit.hp);
      hero.mp = unit.mp;
    });
  };

  RPG.Engine.BattleEngine = BattleEngine;
})((window.RPG = window.RPG || {}));
