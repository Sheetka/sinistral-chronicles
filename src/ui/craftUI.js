(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E38 — the Forge: the crafting modal body (rendered into #forge-modal-body).
  // battleUI.openForgeModal() only opens the modal and delegates here (the shop's pattern).
  // Reuses the E26 .shop-* classes (+ the small .forge-* tints at the end of styles.css);
  // the pure math lives in src/engine/crafting.js — this module only draws + binds.
  //   Craft:  every recipe in src/data/recipes.js — inputs (have/need), gold fee, Forge button.
  //   Temper: every gear instance the party owns (D169) — +1 / +2, its cost and the stats
  //           now → next; a piece at +2 reads MAX.
  // A successful click calls the engine, writes the world log line + toast (the shopUI
  // announce pattern) and asks battleUI to re-render (ctx.rerender — which also runs the
  // achievement check + an autosave).

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function statsLine(stats) {
    return Object.keys(stats || {}).map(function (key) {
      return key.toUpperCase() + " " + stats[key];
    }).join(" · ");
  }

  function inputsHtml(rows, partyState) {
    var C = RPG.Engine.Crafting;
    return (rows || []).map(function (row) {
      var have = C ? C.have(partyState, row.id) : 0;
      return '<span class="' + (have < row.qty ? "forge-short" : "forge-have") + '">' +
        escapeHtml(row.name) + " " + have + "/" + row.qty + "</span>";
    }).join('<span class="forge-sep"> · </span>');
  }

  function announce(app, logText, toastText) {
    var world = app && app.world;
    if (!world || !world._addLog) return;
    world._addLog(logText, "normal");
    var leader = world.getLeader ? world.getLeader() : null;
    if (leader && world.pushToast) world.pushToast(leader.tx, leader.ty, toastText, "#f59e0b");
  }

  function recipeRowHtml(recipe, partyState) {
    var C = RPG.Engine.Crafting;
    var can = C.canCraft(partyState, recipe.id);
    var tip = can.reason === "no_gold" ? "Not enough gold" : "Missing materials";
    return '<div class="shop-row">' +
      '<div class="shop-row-meta">' +
        "<div><strong>" + escapeHtml(recipe.name) + "</strong>" +
          '<span class="shop-qty">' + escapeHtml(recipe.tierName) + "</span>" +
          '<span class="shop-price">' + recipe.gold + " G</span></div>" +
        '<div class="shop-desc">' + inputsHtml(recipe.inputs, partyState) +
          '<span class="forge-sep"> — </span>' + escapeHtml(recipe.description) + "</div>" +
      "</div>" +
      '<button class="secondary-btn" data-craft="' + escapeHtml(recipe.id) + '"' +
        (can.ok ? "" : ' disabled data-tip="' + escapeHtml(tip) + '"') + ">Forge</button>" +
    "</div>";
  }

  function temperRowHtml(entry, partyState) {
    var title = escapeHtml(entry.name) + (entry.level > 0 ? " +" + entry.level : "");
    var nowLine = statsLine(entry.statsNow);
    var nextLine = entry.statsNext ? statsLine(entry.statsNext) : "";
    var costHtml = entry.cost
      ? inputsHtml(entry.cost.inputs, partyState) + '<span class="forge-sep"> · </span><span class="shop-price">' +
          entry.cost.gold + " G</span>"
      : '<span class="forge-max">MAX — nothing harder to make of it</span>';
    var tip = entry.reason === "no_gold" ? "Not enough gold" : "Missing materials";
    var btn = entry.maxed
      ? '<button class="secondary-btn" disabled>MAX</button>'
      : '<button class="secondary-btn" data-temper="' + escapeHtml(entry.uid) + '"' +
          (entry.ok ? "" : ' disabled data-tip="' + escapeHtml(tip) + '"') +
          ">Temper +" + (entry.level + 1) + "</button>";
    return '<div class="shop-row">' +
      '<div class="shop-row-meta">' +
        "<div><strong>" + title + "</strong>" +
          '<span class="shop-qty">' + escapeHtml(entry.slot) + (entry.heldBy ? " · " + escapeHtml(entry.heldBy) : "") + "</span></div>" +
        '<div class="shop-desc">' + escapeHtml(nowLine) +
          (nextLine ? '<span class="forge-sep"> → </span>' + escapeHtml(nextLine) : "") +
          '<span class="forge-sep"> — </span>' + costHtml + "</div>" +
      "</div>" + btn +
    "</div>";
  }

  function render(bodyEl, ctx) {
    if (!bodyEl) return null;
    var app = ctx && ctx.app;
    var C = RPG.Engine && RPG.Engine.Crafting;
    if (!app || !C) {
      bodyEl.innerHTML = '<div class="empty-hint">The forge is cold.</div>';
      return null;
    }
    var ps = app.partyState;
    var gold = C.goldOf(ps);
    var npcName = (ctx && ctx.npcName) || "The Forge";
    var recipes = C.recipes();
    var gear = C.temperEntries(ps);

    var html = "";
    if (ctx && ctx.greeting) {
      html += '<div class="shop-greeting">\u201C' + escapeHtml(ctx.greeting) + "\u201D</div>";
    }
    html += '<div class="shop-gold-line">Gold: <strong class="gold-amt">' + gold + " G</strong></div>";

    html += '<div class="section-label">Craft — ' + escapeHtml(npcName) + "</div>";
    if (recipes.length === 0) {
      html += '<div class="empty-hint">The recipe book is empty.</div>';
    } else {
      html += '<div class="shop-grid">' + recipes.map(function (r) { return recipeRowHtml(r, ps); }).join("") + "</div>";
    }

    html += '<div class="section-label">Temper — +1 / +2 on your gear</div>';
    if (gear.length === 0) {
      html += '<div class="empty-hint">No gear to temper.</div>';
    } else {
      html += '<div class="shop-grid">' + gear.map(function (g) { return temperRowHtml(g, ps); }).join("") + "</div>";
    }

    bodyEl.innerHTML = html;

    if (!bodyEl.querySelectorAll) return { gold: gold, recipes: recipes, gear: gear };

    bodyEl.querySelectorAll("[data-craft]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var res = C.craft(app.partyState, btn.getAttribute("data-craft"));
        if (!res.ok) return;
        if (RPG.Engine.Sfx) RPG.Engine.Sfx.play("chest_open");
        announce(app, npcName + ": forged " + res.name + (res.qty > 1 ? " \u00D7" + res.qty : "") +
          " for " + res.gold + " G.", "+" + res.name);
        if (ctx.rerender) ctx.rerender();
      });
    });
    bodyEl.querySelectorAll("[data-temper]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var res = C.upgrade(app.partyState, btn.getAttribute("data-temper"));
        if (!res.ok) return;
        if (RPG.Engine.Sfx) RPG.Engine.Sfx.play("mechanism_unlock");
        announce(app, npcName + ": tempered " + res.name + " to +" + res.level + " for " + res.gold + " G.",
          "+" + res.level + " " + res.name);
        if (ctx.rerender) ctx.rerender();
      });
    });

    return { gold: gold, recipes: recipes, gear: gear };
  }

  RPG.UI.CraftUI = {
    statsLine: statsLine,
    render: render
  };
})((window.RPG = window.RPG || {}));
