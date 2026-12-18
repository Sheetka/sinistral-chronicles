(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // Pure state-machine turn-based battle engine.
  // Produces structured presentation events so any renderer (Canvas, Godot, etc.) can animate them.
  // E52 (M-04): the optional third argument `opts.startIp` = { [heroId]: ip } carries hero IP
  // over from the previous fight on the same floor (main.js builds it with carryIpFrom()).
  function BattleEngine(partyState, encounter, opts) {
    this.partyState = partyState;
    this.encounter = encounter;
    this.startIp = (opts && opts.startIp && typeof opts.startIp === "object") ? opts.startIp : null;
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
    this._startNextRound();
  }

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
      self.totalExp += tmpl.exp;

      self.units.push({
        id: "enemy_" + index + "_" + enemyId,
        enemyId: enemyId,
        side: "enemy",
        slotIndex: index,
        name: tmpl.name + suffix,
        level: tmpl.level,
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
        hp: tmpl.stats.maxHp,
        maxHp: tmpl.stats.maxHp,
        mp: 0,
        maxMp: 0,
        ip: 0,
        maxIp: 100,
        stats: {
          maxHp: tmpl.stats.maxHp,
          atk: tmpl.stats.atk,
          def: tmpl.stats.def,
          mag: tmpl.stats.mag,
          agi: tmpl.stats.agi
        },
        weaknesses: tmpl.weaknesses.slice(),
        resistances: tmpl.resistances.slice(),
        immunities: (tmpl.immunities || []).slice(),
        absorbs: (tmpl.absorbs || []).slice(),
        skills: (tmpl.skills || []).slice(),
        skillChance: tmpl.skillChance || 0.35,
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
    var nextRound = this.units
      .filter(function (u) { return u.alive; })
      .slice()
      .sort(function (a, b) {
        if (b.stats.agi !== a.stats.agi) return b.stats.agi - a.stats.agi;
        return a.side === "hero" ? -1 : 1;
      });
    nextRound.forEach(function (u) {
      if (list.length < 8) list.push(u);
    });
    return list.slice(0, 8);
  };

  BattleEngine.prototype._addLog = function (text, tone) {
    this.log.unshift({ text: text, tone: tone || "normal", round: this.round });
    if (this.log.length > 40) this.log.pop();
  };

  BattleEngine.prototype._startNextRound = function () {
    this.round += 1;
    var alive = this.units.filter(function (u) { return u.alive; });
    alive.sort(function (a, b) {
      var diff = b.stats.agi - a.stats.agi;
      if (diff !== 0) return diff;
      if (a.side !== b.side) return a.side === "hero" ? -1 : 1;
      return a.slotIndex - b.slotIndex;
    });
    this.turnQueue = alive.map(function (u) { return u.id; });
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
        this._applyAttackHit(unit, target, { stat: "atk", power: 1.0, element: "physical" }, events);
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

    var isMagicCast = skill.kind === "magic" || skill.stat === "mag" || skill.category === "heal" || skill.category === "buff";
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
            { stat: skill.stat || "mag", power: skill.power || 1.0, element: skill.element || "physical" },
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
        var amount = RPG.Engine.Formulas.calculateHeal(unit, { stat: skill.stat || "mag", power: skill.power || 1.0 });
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

    var result = RPG.Engine.Formulas.calculateDamage(attacker, target, opts);
    var AchvAff = RPG.Engine.Achievements;
    var hitEl = opts.element || "physical";
    var hitElDef = RPG.Data.ELEMENTS && RPG.Data.ELEMENTS[hitEl];
    var hitElName = (hitElDef && hitElDef.name) || hitEl;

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
    if (target.side === "hero" && target.hp > 0) {
      var ipGain = RPG.Engine.Formulas.calculateIpGainOnHit(result.amount, target.maxHp, target.guarding);
      target.ip = RPG.Engine.Formulas.clamp(target.ip + ipGain, 0, target.maxIp);
      events.push({ type: "ip_gain", targetId: target.id, amount: ipGain });
    }

    // Bonus IP for attacker hitting an elemental weakness
    if (attacker.side === "hero" && result.affinity === "weak") {
      attacker.ip = RPG.Engine.Formulas.clamp(attacker.ip + 10, 0, attacker.maxIp);
      // E57 (D151 scan): the first weakness hit unlocks Weak Point.
      if (AchvAff) AchvAff.bump(this.partyState, "weakHits", 1);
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

  BattleEngine.prototype._chooseEnemyAction = function (enemy) {
    var aliveHeroes = this.getAliveBySide("hero");
    if (aliveHeroes.length === 0) return { type: "defend" };

    // Use an enemy skill based on skillChance
    if (enemy.skills && enemy.skills.length > 0 && RPG.Rand.chance(enemy.skillChance)) {
      var usable = enemy.skills.filter(function (skId) {
        if (skId === "enemy_warcry" && enemy.statuses.atk_up) return false;
        return !!RPG.Data.SKILLS[skId];
      });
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

  // Highest-value damaging move; area moves only pay off against 2+ foes.
  BattleEngine.prototype._companionAttackMove = function (moves, enemyCount) {
    var best = null;
    var bestScore = 0;
    moves.forEach(function (sk) {
      if (sk.category !== "attack") return;
      var isGroup = sk.targetType === "enemy_all";
      if (isGroup && enemyCount < 2) return;
      var score = (sk.power || 1) * (sk.hits || 1) * (isGroup ? enemyCount : 1);
      if (score > bestScore) { bestScore = score; best = sk; }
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
    var attackMove = this._companionAttackMove(moves, enemies.length);
    var attackAction = attackMove
      ? { type: "skill", skillId: attackMove.id, targetId: weakestEnemy.id }
      : { type: "attack", targetId: weakestEnemy.id };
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
        recruitedHeroes: this.recruitedHeroes.slice(),
        caughtMonsters: this.caughtMonsters.slice()
      };
      this._addLog("Victory! Party earned " + this.totalExp + " EXP" + (gold > 0 ? " and " + gold + " G" : "") + ".", "victory");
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
