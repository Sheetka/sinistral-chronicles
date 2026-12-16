(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function randomVariance(min, max) {
    return min + Math.random() * (max - min);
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

    var affinity = getElementAffinity(target, element);
    raw *= affinity.multiplier;

    var isCrit = false;
    if (stat !== "mag" && Math.random() < 0.08) {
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

  RPG.Engine.Formulas = {
    clamp: clamp,
    getElementAffinity: getElementAffinity,
    calculateDamage: calculateDamage,
    calculateHeal: calculateHeal,
    calculateIpGainOnHit: calculateIpGainOnHit,
    calculatePoisonDamage: calculatePoisonDamage,
    expForNextLevel: expForNextLevel
  };
})((window.RPG = window.RPG || {}));
