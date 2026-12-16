(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // Pure state-machine turn-based battle engine.
  // Produces structured presentation events so any renderer (Canvas, Godot, etc.) can animate them.
  function BattleEngine(partyState, encounter) {
    this.partyState = partyState;
    this.encounter = encounter;
    this.round = 0;
    this.phase = "player_input"; // "player_input" | "resolving" | "victory" | "defeat"
    this.units = [];
    this.turnQueue = [];
    this.activeUnitId = null;
    this.log = [];
    this.totalExp = 0;
    this.rewards = null;
    this.recruitedHeroes = [];

    this._initUnits();
    this._startNextRound();
  }

  BattleEngine.prototype._initUnits = function () {
    var self = this;
    this.units = [];

    this.partyState.activeIds.forEach(function (heroId, index) {
      var hero = self.partyState.roster[heroId];
      var tmpl = RPG.Data.HEROES[heroId];
      var stats = RPG.Engine.Party.computeHeroStats(hero, self.partyState);
      self.units.push({
        id: "hero_" + heroId,
        heroId: heroId,
        side: "hero",
        slotIndex: index,
        name: hero.name,
        role: hero.role,
        level: hero.level,
        spriteKey: tmpl.spriteKey,
        palette: tmpl.palette,
        hp: Math.min(hero.hp, stats.maxHp),
        maxHp: stats.maxHp,
        mp: Math.min(hero.mp, stats.maxMp),
        maxMp: stats.maxMp,
        ip: 25, // Start with 25 IP so IP skills charge cleanly within 1-2 rounds
        maxIp: 100,
        stats: stats,
        weaknesses: tmpl.weaknesses.slice(),
        resistances: tmpl.resistances.slice(),
        statuses: {},
        guarding: false,
        alive: true
      });
    });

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
        this.phase = unit.side === "hero" ? "player_input" : "enemy_turn";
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

    if (unit.side === "enemy" && !action) {
      action = this._chooseEnemyAction(unit);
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
    } else if (action.type === "recruit") {
      this._executeRecruit(unit, action.targetId, events);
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

    if (Math.random() < calc.chance) {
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

  BattleEngine.prototype._applyAttackHit = function (attacker, target, opts, events) {
    var result = RPG.Engine.Formulas.calculateDamage(attacker, target, opts);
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
    }

    if (target.hp <= 0) {
      target.alive = false;
      target.statuses = {};
      target.guarding = false;
      this._addLog(target.name + " is defeated.", "ko");
      events.push({ type: "ko", targetId: target.id });
    }

    return result.amount;
  };

  BattleEngine.prototype._tryApplyStatus = function (target, statusEffect, events) {
    var def = RPG.Data.STATUSES[statusEffect.id];
    if (!def) return;
    if (Math.random() <= statusEffect.chance) {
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
    if (enemy.skills && enemy.skills.length > 0 && Math.random() < enemy.skillChance) {
      var usable = enemy.skills.filter(function (skId) {
        if (skId === "enemy_warcry" && enemy.statuses.atk_up) return false;
        return !!RPG.Data.SKILLS[skId];
      });
      if (usable.length > 0) {
        var chosenId = usable[Math.floor(Math.random() * usable.length)];
        var targetHero = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
        return { type: "skill", skillId: chosenId, targetId: targetHero.id };
      }
    }

    // Standard attack: slightly prefer lower-HP targets or random hero
    var chosenHero = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
    return { type: "attack", targetId: chosenHero.id };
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
      this.rewards = {
        totalExp: this.totalExp,
        expResults: expResults,
        loot: loot,
        recruitedHeroes: this.recruitedHeroes.slice()
      };
      this._addLog("Victory! Party earned " + this.totalExp + " EXP.", "victory");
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
      var hero = self.partyState.roster[unit.heroId];
      if (!hero) return;
      hero.hp = Math.max(1, unit.hp);
      hero.mp = unit.mp;
    });
  };

  RPG.Engine.BattleEngine = BattleEngine;
})((window.RPG = window.RPG || {}));
