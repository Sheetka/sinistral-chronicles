(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // Global dev/test flags (toggled from the Dev Tools modal).
  RPG.DebugFlags = RPG.DebugFlags || { easyCatch: false };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function randomVariance(min, max) {
    return min + RPG.Rand.next() * (max - min);
  }

  function getElementAffinity(target, element) {
    if (!element || element === "holy") {
      if (target.weaknesses && target.weaknesses.indexOf(element) !== -1) {
        return { type: "weak", multiplier: RPG.Data.ELEMENT_MULTIPLIERS.weak };
      }
      return { type: "normal", multiplier: 1.0 };
    }
    if (target.weaknesses && target.weaknesses.indexOf(element) !== -1) {
      return { type: "weak", multiplier: RPG.Data.ELEMENT_MULTIPLIERS.weak };
    }
    if (target.resistances && target.resistances.indexOf(element) !== -1) {
      return { type: "resist", multiplier: RPG.Data.ELEMENT_MULTIPLIERS.resist };
    }
    return { type: "normal", multiplier: 1.0 };
  }

  function calculateDamage(attacker, target, opts) {
    var stat = (opts && opts.stat) || "atk";
    var power = (opts && opts.power) || 1.0;
    var element = (opts && opts.element) || "physical";

    var offense = attacker.stats.atk;
    if (stat === "mag") {
      offense = attacker.stats.mag;
    } else if (stat === "hybrid") {
      offense = (attacker.stats.atk + attacker.stats.mag) * 0.62;
    }

    var defense = target.stats.def;
    if (stat === "mag") {
      defense = target.stats.def * 0.75;
    }

    var raw = Math.max(6, offense * 1.95 - defense * 0.78) * power;

    if (attacker.statuses && attacker.statuses.atk_up) {
      raw *= 1.35;
    }
    if (target.statuses && target.statuses.def_up) {
      raw *= 0.7;
    }
    if (target.guarding) {
      raw *= 0.55;
    }
    if (target.statuses && target.statuses.phased) {
      raw *= 0.5;
    }

    var affinity = getElementAffinity(target, element);
    raw *= affinity.multiplier;

    var isCrit = false;
    if (stat !== "mag" && RPG.Rand.chance(0.08)) {
      isCrit = true;
      raw *= 1.38;
    }

    raw *= randomVariance(0.94, 1.06);

    return {
      amount: Math.max(1, Math.round(raw)),
      affinity: affinity.type,
      isCrit: isCrit
    };
  }

  function calculateHeal(caster, opts) {
    var stat = (opts && opts.stat) || "mag";
    var power = (opts && opts.power) || 1.0;
    var baseStat = stat === "atk" ? caster.stats.atk : caster.stats.mag;
    var raw = (baseStat * 1.85 + 22) * power * randomVariance(0.96, 1.04);
    return Math.max(10, Math.round(raw));
  }

  // Classic Lufia II IP gain: taking damage charges the IP meter (0-100).
  function calculateIpGainOnHit(damage, maxHp, isGuarding) {
    if (!maxHp || damage <= 0) return 0;
    var ratio = damage / maxHp;
    var gain = Math.round(ratio * 105) + 8 + (isGuarding ? 12 : 0);
    return clamp(gain, 6, 55);
  }

  function calculatePoisonDamage(unit) {
    return Math.max(5, Math.round(unit.maxHp * 0.1));
  }

  function expForNextLevel(level) {
    return Math.round(80 + (level - 1) * 65 + Math.pow(level - 1, 2) * 20);
  }

  // Mid-battle hero recruitment odds:
  // Weakening HP and inflicting Stun/Poison strongly improve odds, and >=50 IP adds Resonance bonus.
  function calculateRecruitChance(actor, target) {
    if (!target || !target.isRecruitable || !target.alive) {
      return { chance: 0, percent: 0, usesIpResonance: false, breakdown: { base: 0, hpBonus: 0, statusBonus: 0, ipBonus: 0, pityBonus: 0 } };
    }
    var base = target.recruitBaseChance || 0.24;
    var hpRatio = clamp(target.hp / Math.max(1, target.maxHp), 0, 1);
    var hpBonus = (1 - hpRatio) * 0.52;
    var statusBonus = 0;
    if (target.statuses && target.statuses.stun) statusBonus += 0.2;
    if (target.statuses && target.statuses.poison) statusBonus += 0.12;
    var usesIpResonance = !!(actor && actor.side === "hero" && actor.ip >= 50);
    var ipBonus = usesIpResonance ? 0.15 : 0;
    var pityBonus = Math.min(0.18, (target.recruitAttempts || 0) * 0.06);

    var chance = clamp(base + hpBonus + statusBonus + ipBonus + pityBonus, 0.1, 0.95);
    return {
      chance: chance,
      percent: Math.round(chance * 100),
      usesIpResonance: usesIpResonance,
      breakdown: {
        base: Math.round(base * 100),
        hpBonus: Math.round(hpBonus * 100),
        statusBonus: Math.round(statusBonus * 100),
        ipBonus: Math.round(ipBonus * 100),
        pityBonus: Math.round(pityBonus * 100)
      }
    };
  }

  // Companion-monster capture odds (tension-first by default):
  // base species catchRate (low at full HP) + missing-HP bonus (up to +0.45)
  // + Stun/Poison bonus, hard-capped at 0.95.
  // Dev Tools "Easy Catch" (RPG.DebugFlags.easyCatch) forces a 100% catch at any HP.
  function calculateCaptureChance(actor, target) {
    var tuning = (RPG.Data.MONSTER_TUNING && RPG.Data.MONSTER_TUNING.capture) || {};
    var hpBonusMax = tuning.hpBonusMax || 0.45;
    var statusBonusMap = tuning.statusBonus || { stun: 0.15, poison: 0.1 };
    var minChance = tuning.minChance || 0.05;
    var maxChance = tuning.maxChance || 0.95;

    if (RPG.DebugFlags && RPG.DebugFlags.easyCatch) {
      return {
        chance: 1,
        percent: 100,
        guaranteed: true,
        catchable: true,
        breakdown: { base: 100, hpBonus: 0, statusBonus: 0 }
      };
    }

    var empty = {
      chance: 0,
      percent: 0,
      guaranteed: false,
      catchable: false,
      breakdown: { base: 0, hpBonus: 0, statusBonus: 0 }
    };
    if (!target || !target.alive || !target.catchable) return empty;

    var base = target.catchRate || 0;
    if (base <= 0) return empty;

    var hpRatio = clamp(target.hp / Math.max(1, target.maxHp), 0, 1);
    var hpBonus = (1 - hpRatio) * hpBonusMax;
    var statusBonus = 0;
    if (target.statuses && target.statuses.stun) statusBonus += (statusBonusMap.stun || 0);
    if (target.statuses && target.statuses.poison) statusBonus += (statusBonusMap.poison || 0);

    var chance = clamp(base + hpBonus + statusBonus, minChance, maxChance);
    return {
      chance: chance,
      percent: Math.round(chance * 100),
      guaranteed: false,
      catchable: true,
      breakdown: {
        base: Math.round(base * 100),
        hpBonus: Math.round(hpBonus * 100),
        statusBonus: Math.round(statusBonus * 100)
      }
    };
  }

  RPG.Engine.Formulas = {
    clamp: clamp,
    getElementAffinity: getElementAffinity,
    calculateDamage: calculateDamage,
    calculateHeal: calculateHeal,
    calculateIpGainOnHit: calculateIpGainOnHit,
    calculatePoisonDamage: calculatePoisonDamage,
    expForNextLevel: expForNextLevel,
    calculateRecruitChance: calculateRecruitChance,
    calculateCaptureChance: calculateCaptureChance
  };
})((window.RPG = window.RPG || {}));
