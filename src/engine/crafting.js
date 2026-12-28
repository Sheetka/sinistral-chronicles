(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E38 "Forge & Hearth" (D167–D169) — the crafting + tempering engine.
  // Pure: no DOM, no canvas, no timers. The recipe book + the temper rules live in
  // src/data/recipes.js; src/ui/craftUI.js renders what this module computes.
  //
  //   recipes()                    — every recipe row, resolved (names + tier name)
  //   recipeById(id)               — one resolved row (null when unknown)
  //   have(partyState, itemId)     — how many of a bag item the party holds
  //   missingFor(partyState, rows) — the inputs the party is short of
  //   canCraft(partyState, id)     — { ok, reason?, recipe, missing, gold }
  //   craft(partyState, id)        — spend inputs + gold, add the output, note the cook
  //   levelOf(inst)                — the temper level of a gear instance (0..MAX_UPGRADE)
  //   statAt(base, level)          — one base stat after `level` tempers
  //   gearStats(def, level)        — the gear's stats after `level` tempers
  //   upgradeCost(def, level)      — what the NEXT temper costs { nextLevel, gold, inputs }
  //   canUpgrade(partyState, uid)  — { ok, reason?, cost, missing, gold } for one instance
  //   upgrade(partyState, uid)     — reach the next temper level (D169: on the instance)
  //   temperEntries(partyState)    — the Forge window's temper rows (stats now → next)
  //
  // Durability (D169): the temper level is a plain integer on the gear instance
  // (partyState.inventory[i].level) — that is the new save shape behind the SAVE_SCHEMA
  // 3 -> 4 bump. party.js normalizes a missing / junk level to 0 on rehydrate.
  // D151 scan: craft() bumps partyState.stats.crafted + records the recipe id in
  // partyState.stats.recipesCrafted; upgrade() bumps partyState.stats.gearUpgrades.

  function rules() {
    return (RPG.Data && RPG.Data.CRAFT_RULES) || { MAX_UPGRADE: 2, UPGRADE_PCT: 0.2, UPGRADE_TIERS: [] };
  }

  function maxUpgrade() {
    var max = Math.floor(Number(rules().MAX_UPGRADE));
    return (isFinite(max) && max > 0) ? max : 2;
  }

  function upgradePct() {
    var pct = Number(rules().UPGRADE_PCT);
    return (isFinite(pct) && pct > 0) ? pct : 0.2;
  }

  function rawRecipes() {
    return (RPG.Data && RPG.Data.RECIPES) || {};
  }

  function itemDef(itemId) {
    return (RPG.Data && RPG.Data.ITEMS && RPG.Data.ITEMS[itemId]) || null;
  }

  function itemName(itemId) {
    var def = itemDef(itemId);
    return def ? def.name : String(itemId || "");
  }

  function gearDefOf(gearId) {
    return (RPG.Data && RPG.Data.GEAR && RPG.Data.GEAR[gearId]) || null;
  }

  // T0081 — a recipe output can be a GEAR piece as well as a bag item: the
  // forge's display name comes from whichever catalogue owns the id, and
  // craft() routes a gear output into the gear inventory (never the bag).
  function outputDef(itemId) {
    return itemDef(itemId) || gearDefOf(itemId);
  }
  function outputName(itemId) {
    var def = outputDef(itemId);
    return def ? def.name : String(itemId || "");
  }

  function resolveInputs(list) {
    return (list || []).map(function (row) {
      return { id: row.id, name: itemName(row.id), qty: Math.max(1, Math.floor(Number(row.qty) || 1)) };
    });
  }

  function resolveRecipe(raw) {
    if (!raw) return null;
    var out = raw.output || {};
    var tier = Math.max(1, Math.floor(Number(raw.tier) || 1));
    var tiers = (RPG.Data && RPG.Data.RECIPE_TIERS) || {};
    return {
      id: raw.id,
      name: raw.name || outputName(out.id),
      tier: tier,
      tierName: tiers[tier] || "",
      inputs: resolveInputs(raw.inputs),
      output: { id: out.id, name: outputName(out.id), qty: Math.max(1, Math.floor(Number(out.qty) || 1)) },
      gold: Math.max(0, Math.floor(Number(raw.gold) || 0)),
      description: raw.description || ""
    };
  }

  function recipeById(recipeId) {
    var all = rawRecipes();
    if (!recipeId || !Object.prototype.hasOwnProperty.call(all, recipeId)) return null;
    return resolveRecipe(all[recipeId]);
  }

  function recipes() {
    var all = rawRecipes();
    return Object.keys(all).map(function (id) { return resolveRecipe(all[id]); });
  }

  function have(partyState, itemId) {
    var bag = partyState && partyState.bag;
    var qty = (bag && itemId) ? bag[itemId] : 0;
    return (typeof qty === "number" && isFinite(qty) && qty > 0) ? Math.floor(qty) : 0;
  }

  function missingFor(partyState, inputs) {
    var missing = [];
    (inputs || []).forEach(function (row) {
      var has = have(partyState, row.id);
      if (has < row.qty) {
        missing.push({ id: row.id, name: row.name, need: row.qty, have: has, short: row.qty - has });
      }
    });
    return missing;
  }

  function goldOf(partyState) {
    var Party = RPG.Engine && RPG.Engine.Party;
    if (Party && Party.getGold) return Party.getGold(partyState);
    var g = partyState && partyState.gold;
    return (typeof g === "number" && isFinite(g) && g > 0) ? Math.floor(g) : 0;
  }

  function takeFromBag(partyState, itemId, qty) {
    partyState.bag = partyState.bag || {};
    var left = have(partyState, itemId) - Math.max(0, Math.floor(Number(qty) || 0));
    if (left > 0) partyState.bag[itemId] = left;
    else delete partyState.bag[itemId];
  }

  // --- CRAFT -------------------------------------------------------------------
  function canCraft(partyState, recipeId) {
    var recipe = recipeById(recipeId);
    if (!partyState) return { ok: false, reason: "no_party", recipe: recipe };
    if (!recipe) return { ok: false, reason: "unknown_recipe", recipe: null };
    var missing = missingFor(partyState, recipe.inputs);
    if (missing.length) {
      return { ok: false, reason: "missing_items", recipe: recipe, missing: missing, gold: recipe.gold };
    }
    if (goldOf(partyState) < recipe.gold) {
      return { ok: false, reason: "no_gold", recipe: recipe, missing: [], gold: recipe.gold };
    }
    return { ok: true, recipe: recipe, missing: [], gold: recipe.gold };
  }

  // D151 — the forge's durable book-keeping: items crafted + the recipe ids tried.
  function noteCrafted(partyState, recipeId) {
    var A = RPG.Engine.Achievements;
    if (A && A.bump) A.bump(partyState, "crafted", 1);
    if (!recipeId || !partyState) return;
    if (!partyState.stats || typeof partyState.stats !== "object") partyState.stats = {};
    if (!Array.isArray(partyState.stats.recipesCrafted)) partyState.stats.recipesCrafted = [];
    if (partyState.stats.recipesCrafted.indexOf(recipeId) === -1) partyState.stats.recipesCrafted.push(recipeId);
  }

  function craft(partyState, recipeId) {
    var res = canCraft(partyState, recipeId);
    if (!res.ok) return res;
    var Party = RPG.Engine.Party;
    var recipe = res.recipe;
    if (recipe.gold > 0 && !Party.spendGold(partyState, recipe.gold)) {
      return { ok: false, reason: "no_gold", recipe: recipe, gold: recipe.gold };
    }
    recipe.inputs.forEach(function (row) { takeFromBag(partyState, row.id, row.qty); });
    // T0081 — a GEAR output lands in the gear inventory (one instance), not the bag.
    if (gearDefOf(recipe.output.id)) {
      if (Party && typeof Party.addGearToInventory === "function") {
        Party.addGearToInventory(partyState, recipe.output.id);
      }
    } else {
      Party.addBagItem(partyState, recipe.output.id, recipe.output.qty);
    }
    noteCrafted(partyState, recipe.id);
    return {
      ok: true,
      recipe: recipe,
      id: recipe.id,
      name: recipe.output.name,
      outputId: recipe.output.id,
      qty: recipe.output.qty,
      gold: recipe.gold,
      totalGold: goldOf(partyState)
    };
  }

  // --- TEMPER (D169) -------------------------------------------------------------
  function levelOf(inst) {
    if (!inst) return 0;
    var n = Math.floor(Number(inst.level));
    if (!isFinite(n) || n <= 0) return 0;
    return Math.min(maxUpgrade(), n);
  }

  // +UPGRADE_PCT per level, rounded to nearest, never less than +1 for a stat the
  // piece actually grants (a 0 stat stays 0).
  function statAt(base, level) {
    var b = Number(base);
    if (!isFinite(b) || b <= 0) return 0;
    var lvl = Math.max(0, Math.floor(Number(level) || 0));
    if (lvl === 0) return b;
    return b + Math.max(1, Math.round(b * upgradePct() * lvl));
  }

  function gearStats(def, level) {
    var stats = (def && def.stats) || {};
    var out = {};
    Object.keys(stats).forEach(function (key) { out[key] = statAt(stats[key], level); });
    return out;
  }

  function findInstance(partyState, uid) {
    var inv = (partyState && Array.isArray(partyState.inventory)) ? partyState.inventory : [];
    for (var i = 0; i < inv.length; i++) {
      if (inv[i] && inv[i].uid === uid) return inv[i];
    }
    return null;
  }

  // What the NEXT temper of a gear piece costs — null once it sits at +MAX_UPGRADE.
  function upgradeCost(def, fromLevel) {
    if (!def) return null;
    var cur = Math.max(0, Math.floor(Number(fromLevel) || 0));
    var next = cur + 1;
    if (next > maxUpgrade()) return null;
    var tiers = rules().UPGRADE_TIERS || [];
    var spec = tiers[next] || null;
    var price = (typeof def.price === "number" && def.price > 0) ? def.price : 0;
    var pct = (spec && typeof spec.goldPct === "number") ? spec.goldPct : 0.25;
    return {
      fromLevel: cur,
      nextLevel: next,
      gold: Math.ceil(price * pct),
      inputs: resolveInputs(spec && spec.inputs)
    };
  }

  function canUpgrade(partyState, uid) {
    var inst = findInstance(partyState, uid);
    if (!inst) return { ok: false, reason: "not_owned", uid: uid };
    var def = gearDefOf(inst.gearId);
    if (!def) return { ok: false, reason: "unknown_gear", uid: uid };
    var cur = levelOf(inst);
    var cost = upgradeCost(def, cur);
    if (!cost) {
      return { ok: false, reason: "max_level", uid: uid, gearId: inst.gearId, name: def.name, level: cur };
    }
    var missing = missingFor(partyState, cost.inputs);
    var gold = goldOf(partyState);
    if (missing.length) {
      return { ok: false, reason: "missing_items", uid: uid, gearId: inst.gearId, name: def.name,
        level: cur, cost: cost, missing: missing, gold: gold };
    }
    if (gold < cost.gold) {
      return { ok: false, reason: "no_gold", uid: uid, gearId: inst.gearId, name: def.name,
        level: cur, cost: cost, missing: [], gold: gold };
    }
    return { ok: true, uid: uid, gearId: inst.gearId, name: def.name, level: cur,
      cost: cost, missing: [], gold: gold };
  }

  function upgrade(partyState, uid) {
    var res = canUpgrade(partyState, uid);
    if (!res.ok) return res;
    var Party = RPG.Engine.Party;
    var inst = findInstance(partyState, uid);
    var cost = res.cost;
    if (cost.gold > 0 && !Party.spendGold(partyState, cost.gold)) {
      return { ok: false, reason: "no_gold", uid: uid, name: res.name, level: res.level };
    }
    cost.inputs.forEach(function (row) { takeFromBag(partyState, row.id, row.qty); });
    inst.level = cost.nextLevel;
    var A = RPG.Engine.Achievements;
    if (A && A.bump) A.bump(partyState, "gearUpgrades", 1);
    return {
      ok: true,
      uid: uid,
      gearId: inst.gearId,
      name: res.name,
      fromLevel: res.level,
      level: inst.level,
      gold: cost.gold,
      totalGold: goldOf(partyState)
    };
  }

  // Who is wearing this instance (a name for the Forge window's "held by" hint).
  function equippedHeroName(partyState, uid) {
    var roster = (partyState && partyState.roster) || {};
    var ids = Object.keys(roster);
    for (var i = 0; i < ids.length; i++) {
      var hero = roster[ids[i]];
      var eq = hero && hero.equipment;
      if (!eq) continue;
      if (eq.weapon === uid || eq.armor === uid || eq.accessory === uid) return hero.name || ids[i];
    }
    return null;
  }

  // Every gear instance the party owns, resolved for the Forge window's temper list.
  function temperEntries(partyState) {
    var inv = (partyState && Array.isArray(partyState.inventory)) ? partyState.inventory : [];
    var rows = [];
    inv.forEach(function (inst) {
      if (!inst) return;
      var def = gearDefOf(inst.gearId);
      if (!def) return;
      var lvl = levelOf(inst);
      var next = upgradeCost(def, lvl);
      var check = canUpgrade(partyState, inst.uid);
      rows.push({
        uid: inst.uid,
        gearId: inst.gearId,
        name: def.name,
        slot: def.slot || "gear",
        level: lvl,
        maxed: !next,
        statsNow: gearStats(def, lvl),
        statsNext: next ? gearStats(def, lvl + 1) : null,
        cost: next,
        ok: check.ok,
        reason: check.reason || null,
        missing: check.missing || [],
        heldBy: equippedHeroName(partyState, inst.uid)
      });
    });
    return rows;
  }

  RPG.Engine.Crafting = {
    recipes: recipes,
    recipeById: recipeById,
    have: have,
    missingFor: missingFor,
    goldOf: goldOf,
    canCraft: canCraft,
    craft: craft,
    levelOf: levelOf,
    maxUpgrade: maxUpgrade,
    statAt: statAt,
    gearStats: gearStats,
    upgradeCost: upgradeCost,
    canUpgrade: canUpgrade,
    upgrade: upgrade,
    equippedHeroName: equippedHeroName,
    temperEntries: temperEntries
  };
})((window.RPG = window.RPG || {}));
