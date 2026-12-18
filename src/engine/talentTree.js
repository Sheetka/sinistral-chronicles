(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E13 (D17 amended by D150, D149) — party-wide talent tree engine (pure: no DOM, no timers).
  // Display copy: "Scars" · branches Iron / Ether / Hand · currency Mark (E54 / D179).
  // Currency: Marks (RPG.Engine.Achievements.points — 1 per unlocked goal, E36).
  // Durable state: partyState.talents = [nodeId, ...] — normalized defensively (no schema bump).
  // The table (3 branches x 5 nodes, one linear path per branch, per-node cost, respec price) lives in
  // src/data/talentTree.js. Effects are read by:
  //   party.js      — computeHeroStats (stat % boosts) + getHeroIpSkills (ability IP skills)
  //   lifeSkills.js — rollHarvest / applyHarvest / resolveOffline (gathering boosts)
  //   worldEngine.js / main.js — the effective gather cycle time
  // The view model for src/ui/skillsUI.js is snapshot().

  function table() { return RPG.Data && RPG.Data.TALENT_TREE; }
  function branches() { var t = table(); return (t && t.BRANCHES) || []; }

  function allNodes() {
    var out = [];
    branches().forEach(function (br) {
      (br.nodes || []).forEach(function (nd) { out.push(nd); });
    });
    return out;
  }

  function nodeById(nodeId) {
    var nodes = allNodes();
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].id === nodeId) return nodes[i];
    }
    return null;
  }

  // The prerequisite of a node: the previous tier in the same branch (tier 1 -> null).
  function prereqOf(nodeId) {
    var list = branches();
    for (var b = 0; b < list.length; b++) {
      var nodes = list[b].nodes || [];
      for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].id === nodeId) return i === 0 ? null : nodes[i - 1].id;
      }
    }
    return null;
  }

  function baseCost() { var t = table(); return (t && t.NODE_COST) || 1; }
  // The price of one Scar in Marks: a node may carry its own `cost` (the three Tier 5
  // deep Scars cost 6, E54 / D180); no argument (or an unknown id) = the base NODE_COST.
  function nodeCost(nodeOrId) {
    var nd = typeof nodeOrId === "string" ? nodeById(nodeOrId) : nodeOrId;
    return (nd && nd.cost) || baseCost();
  }
  function respecCost() { var t = table(); return (t && t.RESPEC_COST) || 0; }

  // Only ids that still exist in the table survive; duplicates are dropped.
  function normalize(raw) {
    var out = [];
    (Array.isArray(raw) ? raw : []).forEach(function (id) {
      if (nodeById(id) && out.indexOf(id) === -1) out.push(id);
    });
    return out;
  }

  function ensure(partyState) {
    if (!partyState) return null;
    partyState.talents = normalize(partyState.talents);
    return partyState;
  }

  function list(partyState) {
    if (!partyState || !Array.isArray(partyState.talents)) return [];
    return normalize(partyState.talents);
  }

  function isTaken(partyState, nodeId) { return list(partyState).indexOf(nodeId) !== -1; }

  // The points the party has earned: one per unlocked trophy (D150).
  function totalPoints(partyState) {
    var A = RPG.Engine && RPG.Engine.Achievements;
    return (A && A.points) ? A.points(partyState) : 0;
  }

  function spent(partyState) {
    return list(partyState).reduce(function (sum, id) { return sum + nodeCost(id); }, 0);
  }
  function available(partyState) { return Math.max(0, totalPoints(partyState) - spent(partyState)); }

  function isUnlocked(partyState, nodeId) {
    var node = nodeById(nodeId);
    if (!node) return false;
    var pre = prereqOf(nodeId);
    return !pre || isTaken(partyState, pre);
  }

  // -> { ok, reason: null | "unknown" | "taken" | "locked" | "no_points" }
  function canBuy(partyState, nodeId) {
    var node = nodeById(nodeId);
    if (!node) return { ok: false, reason: "unknown" };
    if (isTaken(partyState, nodeId)) return { ok: false, reason: "taken" };
    if (!isUnlocked(partyState, nodeId)) return { ok: false, reason: "locked" };
    if (available(partyState) < nodeCost(node)) return { ok: false, reason: "no_points" };
    return { ok: true, reason: null };
  }

  // Spends the points on one node. -> { ok, reason, node, spent, available }
  function buy(partyState, nodeId) {
    var check = canBuy(partyState, nodeId);
    var node = nodeById(nodeId);
    if (!check.ok) {
      return { ok: false, reason: check.reason, node: node, spent: spent(partyState), available: available(partyState) };
    }
    ensure(partyState);
    partyState.talents.push(nodeId);
    return { ok: true, reason: null, node: node, spent: spent(partyState), available: available(partyState) };
  }

  // Respec — "Lethean Absolution" (D149, E54): the whole tree is cleared, every Mark comes
  // back (each node's own price), paid in gold.
  // -> { ok, reason: null | "nothing" | "no_gold", refunded, cost }
  function respec(partyState) {
    var refund = spent(partyState);
    var cost = respecCost();
    if (!refund) return { ok: false, reason: "nothing", refunded: 0, cost: cost };
    var Party = RPG.Engine && RPG.Engine.Party;
    if (!Party || !Party.spendGold || !Party.spendGold(partyState, cost)) {
      return { ok: false, reason: "no_gold", refunded: 0, cost: cost };
    }
    partyState.talents = [];
    return { ok: true, reason: null, refunded: refund, cost: cost };
  }

  // The summed effects of every owned node:
  //   { statPct: { maxHp?, maxMp?, atk?, def?, mag?, agi? }, xpPct, cyclePct, rareAdd,
  //     yieldAdd, abilities: [nodeId] }
  function boosts(partyState) {
    var out = { statPct: {}, xpPct: 0, cyclePct: 0, rareAdd: 0, yieldAdd: 0, abilities: [] };
    list(partyState).forEach(function (id) {
      var node = nodeById(id);
      if (!node) return;
      if (node.kind === "stat" && node.stat) {
        out.statPct[node.stat] = (out.statPct[node.stat] || 0) + (node.pct || 0);
      }
      if (node.xpPct) out.xpPct += node.xpPct;
      if (node.cyclePct) out.cyclePct += node.cyclePct;
      if (node.rareAdd) out.rareAdd += node.rareAdd;
      if (node.yieldAdd) out.yieldAdd += node.yieldAdd;
      if (node.kind === "ability") out.abilities.push(id);
    });
    return out;
  }

  // Fighter / Mystic stat nodes: multiply the hero's computed stats. A stat with no boost
  // keeps its exact value (no rounding) so an empty tree never changes a number.
  function applyStatBoosts(stats, partyState) {
    if (!stats || !partyState) return stats;
    var b = boosts(partyState);
    Object.keys(b.statPct).forEach(function (key) {
      var pct = b.statPct[key];
      if (!pct || typeof stats[key] !== "number") return;
      stats[key] = Math.round(stats[key] * (1 + pct));
    });
    return stats;
  }

  // Ability nodes that grant an IP skill to every hero (the Fighter / Mystic capstones).
  function abilitySkillIds(partyState) {
    var out = [];
    boosts(partyState).abilities.forEach(function (id) {
      var node = nodeById(id);
      if (node && node.skillId) out.push(node.skillId);
    });
    return out;
  }

  // Gatherer branch: the effective cycle time in seconds for a life-skill node.
  function effectiveCycle(node, partyState) {
    if (!node) return 0;
    var mult = Math.max(0.25, 1 - (boosts(partyState).cyclePct || 0));
    return node.cycle * mult;
  }

  // The view model for the Skills modal (no DOM here).
  function snapshot(partyState) {
    var Party = RPG.Engine && RPG.Engine.Party;
    var taken = list(partyState);
    return {
      points: totalPoints(partyState),
      spent: spent(partyState),
      available: available(partyState),
      nodeCost: baseCost(),
      respecCost: respecCost(),
      gold: (Party && Party.getGold) ? Party.getGold(partyState) : 0,
      boosts: boosts(partyState),
      branches: branches().map(function (br) {
        return {
          id: br.id,
          name: br.name,
          color: br.color,
          blurb: br.blurb,
          nodes: (br.nodes || []).map(function (nd) {
            var owned = taken.indexOf(nd.id) !== -1;
            return {
              id: nd.id,
              name: nd.name,
              tier: nd.tier,
              cost: nodeCost(nd),
              kind: nd.kind,
              description: nd.description,
              taken: owned,
              unlocked: owned || isUnlocked(partyState, nd.id)
            };
          })
        };
      })
    };
  }

  RPG.Engine.TalentTree = {
    nodeById: nodeById,
    allNodes: allNodes,
    prereqOf: prereqOf,
    nodeCost: nodeCost,
    respecCost: respecCost,
    normalize: normalize,
    list: list,
    isTaken: isTaken,
    isUnlocked: isUnlocked,
    totalPoints: totalPoints,
    spent: spent,
    available: available,
    canBuy: canBuy,
    buy: buy,
    respec: respec,
    boosts: boosts,
    applyStatBoosts: applyStatBoosts,
    abilitySkillIds: abilitySkillIds,
    effectiveCycle: effectiveCycle,
    snapshot: snapshot
  };
})((window.RPG = window.RPG || {}));
