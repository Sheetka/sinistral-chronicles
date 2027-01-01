(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // Global dev/test flags (toggled from the Dev Tools modal — session-only, never saved).
  //   easyCatch          every Catch succeeds (Formulas.calculateCaptureChance)
  //   noWildEncounters   the overworld wild tiles never roll a random fight (worldEngine)
  //   noMonsterBattles   the instance roaming monsters never start a battle (worldEngine:
  //                      bump, contact or E — they stay harmless and you walk past them)
  //   showFactionBars    the E64 Ideological Weight bars panel is showing (factionUI.js —
  //                      user decision 2026-12-19: wired behind this Dev Tools toggle, off
  //                      by default, session-only, never saved)
  RPG.DebugFlags = RPG.DebugFlags || { easyCatch: false };
  if (RPG.DebugFlags.noWildEncounters === undefined) RPG.DebugFlags.noWildEncounters = false;
  if (RPG.DebugFlags.noMonsterBattles === undefined) RPG.DebugFlags.noMonsterBattles = false;
  if (RPG.DebugFlags.showFactionBars === undefined) RPG.DebugFlags.showFactionBars = false;

if (RPG.DebugFlags.showCompanionFollower === undefined) RPG.DebugFlags.showCompanionFollower = false;

  // E53 (M-03 · D188) — the battle consumers of the three E57 statuses (data in statuses.js).
  // One tuning table, read by calculateDamage / calculateIpGainOnHit / adjustHealingReceived.
  var STATUS_TUNING = {
    tetherFrayDamageBonus: 0.25, // +25 % damage taken from phantom + holy
    tetherFrayIpBonus: 0.30,     // +30 % IP gained when hit
    auditedDamageBonus: 0.25,    // +25 % damage taken from ballistic + physical
    rotHealMult: 0.5             // -50 % healing received
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function randomVariance(min, max) {
    return min + RPG.Rand.next() * (max - min);
  }

  // E57 — the 10-element affinity chart (GENERAL_BIBLE §5.7). Reads the target's lists
  // in tier order: immunities (0.0) → absorbs (-0.5) → weaknesses (1.5) → resistances (0.5)
  // → normal (1.0). `holy` stays universally unresistable: it only ever checks the
  // weakness list, so immunities / absorbs / resistances never touch it.
  function getElementAffinity(target, element) {
    var mult = RPG.Data.ELEMENT_MULTIPLIERS || {};
    if (!element || element === "holy") {
      if (target.weaknesses && target.weaknesses.indexOf(element) !== -1) {
        return { type: "weak", multiplier: mult.weak || 1.5 };
      }
      return { type: "normal", multiplier: mult.normal || 1.0 };
    }
    if (target.immunities && target.immunities.indexOf(element) !== -1) {
      return { type: "immune", multiplier: mult.immune || 0.0 };
    }
    if (target.absorbs && target.absorbs.indexOf(element) !== -1) {
      return { type: "absorb", multiplier: mult.absorb || -0.5 };
    }
    if (target.weaknesses && target.weaknesses.indexOf(element) !== -1) {
      return { type: "weak", multiplier: mult.weak || 1.5 };
    }
    if (target.resistances && target.resistances.indexOf(element) !== -1) {
      return { type: "resist", multiplier: mult.resist || 0.5 };
    }
    return { type: "normal", multiplier: mult.normal || 1.0 };
  }

  function calculateDamage(attacker, target, opts) {
    // T0113 — Primary stats: str (default) / int / hybrid ((str + int) * 0.62),
    // read against the target's single Armour value (INT skills pierce 25 %).
    var stat = (opts && opts.stat) || "str";
    var power = (opts && opts.power) || 1.0;
    var element = (opts && opts.element) || "physical";

    var offense = attacker.stats.str;
    if (stat === "int") {
      offense = attacker.stats.int;
    } else if (stat === "hybrid") {
      offense = (attacker.stats.str + attacker.stats.int) * 0.62;
    }

    var defense = target.stats.armour;
    if (stat === "int") {
      defense = target.stats.armour * 0.75;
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
    // E57: the two new tiers resolve before the damage roll — an immune hit deals
    // nothing (amount 0) and an absorb hit heals the target for |multiplier| x raw
    // (amount 0, `absorbed` carries the heal the battle engine applies).
    if (affinity.type === "immune") {
      return { amount: 0, affinity: "immune", isCrit: false, absorbed: 0 };
    }
    if (affinity.type === "absorb") {
      var absorbed = Math.max(1, Math.round(raw * Math.abs(affinity.multiplier)));
      return { amount: 0, affinity: "absorb", isCrit: false, absorbed: absorbed };
    }
    raw *= affinity.multiplier;

    // E53 (M-03): the debuff consumers resolve before the crit roll — Tether Fray opens a
    // target to phantom + holy, Audited marks it for ballistic + physical.
    if (target.statuses && target.statuses.tether_fray && (element === "phantom" || element === "holy")) {
      raw *= 1 + STATUS_TUNING.tetherFrayDamageBonus;
    }
    if (target.statuses && target.statuses.audited && (element === "ballistic" || element === "physical")) {
      raw *= 1 + STATUS_TUNING.auditedDamageBonus;
    }

    // T0113 — flat Resistance: one % value subtracted from every element after
    // the affinity chart and the status consumers (100 % -> 0 damage).
    var resist = clamp((target.stats && target.stats.res) || 0, 0, 100);
    if (resist > 0) {
      raw *= 1 - resist / 100;
      if (raw <= 0) {
        return { amount: 0, affinity: affinity.type, isCrit: false };
      }
    }

    // T0113 — Critical Strike reads the attacker's crit % (heroes: base 8 + gear;
    // enemies have no crit stat -> the legacy 8 % keeps their behaviour). Not on INT.
    var isCrit = false;
    var critPct = (attacker.stats && typeof attacker.stats.crit === "number") ? attacker.stats.crit : 8;
    if (stat !== "int" && RPG.Rand.chance(critPct / 100)) {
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
    // T0113 — heals scale off STR (old atk) or INT (old mag, the default).
    var stat = (opts && opts.stat) || "int";
    var power = (opts && opts.power) || 1.0;
    var baseStat = stat === "str" ? caster.stats.str : caster.stats.int;
    var raw = (baseStat * 1.85 + 22) * power * randomVariance(0.96, 1.04);
    return Math.max(10, Math.round(raw));
  }

  // Classic Lufia II IP gain: taking damage charges the IP meter (0-100).
  // E53 (M-03): a Tether-Frayed holder gains +30 % IP on the hit (opts.tetherFray).
  function calculateIpGainOnHit(damage, maxHp, isGuarding, opts) {
    if (!maxHp || damage <= 0) return 0;
    var ratio = damage / maxHp;
    var gain = Math.round(ratio * 105) + 8 + (isGuarding ? 12 : 0);
    if (opts && opts.tetherFray) gain *= 1 + STATUS_TUNING.tetherFrayIpBonus;
    return clamp(Math.round(gain), 6, 55);
  }

  // E53 (M-03): healing received — a Rot-ed target recovers only half (floor 1).
  function adjustHealingReceived(target, amount) {
    var n = Math.max(0, Math.round(Number(amount) || 0));
    if (target && target.statuses && target.statuses.rot) {
      return Math.max(1, Math.round(n * STATUS_TUNING.rotHealMult));
    }
    return n;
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

  // E70 Counterplay + T0113 — Dodge / Parry read the hero's secondary attributes
  // directly (1 point = 1 %); ungeared heroes sit at 0 %.
  function calculateDodgeChance(unit) {
    if (!unit || !unit.stats) return 0;
    return clamp((unit.stats.dodge || 0) / 100, 0, 0.80);
  }
  function calculateParryChance(unit) {
    if (!unit || !unit.stats) return 0;
    return clamp((unit.stats.parry || 0) / 100, 0, 0.50);
  }
  RPG.Engine.Formulas = {
    STATUS_TUNING: STATUS_TUNING,
    clamp: clamp,
    getElementAffinity: getElementAffinity,
    calculateDamage: calculateDamage,
    calculateHeal: calculateHeal,
    calculateIpGainOnHit: calculateIpGainOnHit,
    adjustHealingReceived: adjustHealingReceived,
    calculatePoisonDamage: calculatePoisonDamage,
    expForNextLevel: expForNextLevel,
    calculateRecruitChance: calculateRecruitChance,
    calculateCaptureChance: calculateCaptureChance,
    calculateDodgeChance: calculateDodgeChance,
    calculateParryChance: calculateParryChance
  };
})((window.RPG = window.RPG || {}));
