(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E26 — Vendors: the shop modal body (rendered into #shop-modal-body).
  // battleUI.openShopModal() only opens the modal and delegates here (D45).
  // - D42: prices live on the entry in its own data file (gear.js / items.js).
  // - D43: selling pays floor(price / 2).
  // - D44: stock is the vendor's fixed, unlimited list in src/data/vendors.js; nothing is persisted.
  // - D46: anything carrying a price can be stocked (gear, consumables, resources).
  // - D60: the greeting line shows on the first visit only (the transient flag lives in the world engine).
  // - D61: gold is shown here + in the Bag window — never in the top bar.
  // The pure helpers (stockFor / buy / sellBag / sellGear / sellEntries) never touch the DOM,
  // so the smoke sandbox loads this module headless.

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function vendorById(vendorId) {
    var all = RPG.Data && RPG.Data.VENDORS;
    if (!all || !vendorId) return null;
    return Object.prototype.hasOwnProperty.call(all, vendorId) ? all[vendorId] : null;
  }

  // A stock id resolves against GEAR first, then ITEMS (D42 — the price is on the entry itself).
  function defOf(id) {
    if (!id) return null;
    if (RPG.Data.GEAR && RPG.Data.GEAR[id]) return RPG.Data.GEAR[id];
    if (RPG.Data.ITEMS && RPG.Data.ITEMS[id]) return RPG.Data.ITEMS[id];
    return null;
  }

  function priceOf(id) {
    var def = defOf(id);
    return def && typeof def.price === "number" ? def.price : 0;
  }

  function sellPriceOf(id) {
    return RPG.Engine.Party.sellValue(priceOf(id));
  }

  // D44/D46 — what this vendor carries, resolved to real entries with a price.
  function stockFor(vendorId) {
    var vendor = vendorById(vendorId);
    if (!vendor) return [];
    var out = [];
    (vendor.stock || []).forEach(function (id) {
      var def = defOf(id);
      if (!def || typeof def.price !== "number") return;
      out.push({
        id: id,
        kind: def.slot ? "gear" : "item",
        def: def,
        price: def.price,
        sellPrice: RPG.Engine.Party.sellValue(def.price)
      });
    });
    return out;
  }

  function isGearEquipped(partyState, uid) {
    if (!partyState || !partyState.roster || !uid) return false;
    var ids = Object.keys(partyState.roster);
    for (var i = 0; i < ids.length; i++) {
      var hero = partyState.roster[ids[i]];
      var eq = hero && hero.equipment;
      if (!eq) continue;
      if (eq.weapon === uid || eq.armor === uid || eq.accessory === uid) return true;
    }
    return false;
  }

  // Everything the vendor will buy: bag stacks (one unit per click) + unequipped gear instances.
  // Equipped gear is never offered.
  function sellEntries(app) {
    var ps = app && app.partyState;
    var out = { bag: [], gear: [] };
    if (!ps) return out;
    RPG.Engine.Party.getBagEntries(ps).forEach(function (entry) {
      var def = entry.item;
      if (typeof def.price !== "number") return;
      out.bag.push({
        itemId: def.id,
        name: def.name,
        qty: entry.qty,
        color: def.color,
        category: def.category,
        description: def.description,
        price: def.price,
        sellPrice: RPG.Engine.Party.sellValue(def.price)
      });
    });
    (ps.inventory || []).forEach(function (inst) {
      var def = inst && RPG.Data.GEAR[inst.gearId];
      if (!def || typeof def.price !== "number") return;
      if (isGearEquipped(ps, inst.uid)) return;
      out.gear.push({
        uid: inst.uid,
        id: inst.gearId,
        name: def.name,
        slot: def.slot,
        stats: def.stats,
        description: def.description,
        price: def.price,
        sellPrice: RPG.Engine.Party.sellValue(def.price)
      });
    });
    return out;
  }

  // --- Transactions (pure: no DOM, no UI copy) ---------------------------------
  function buy(app, vendorId, id) {
    var vendor = vendorById(vendorId);
    var ps = app && app.partyState;
    if (!vendor || !ps) return { ok: false, reason: "no_vendor" };
    if ((vendor.stock || []).indexOf(id) < 0) return { ok: false, reason: "not_stocked" };
    var def = defOf(id);
    if (!def || typeof def.price !== "number") return { ok: false, reason: "unknown_item" };
    var Party = RPG.Engine.Party;
    if (!Party.spendGold(ps, def.price)) {
      return { ok: false, reason: "no_gold", id: id, name: def.name, price: def.price };
    }
    var kind = def.slot ? "gear" : "item";
    if (kind === "gear") Party.addGearToInventory(ps, id);
    else Party.addBagItem(ps, id, 1);
    return { ok: true, kind: kind, id: id, name: def.name, price: def.price, gold: Party.getGold(ps) };
  }

  function sellBag(app, itemId) {
    var ps = app && app.partyState;
    if (!ps) return { ok: false, reason: "no_party" };
    var def = RPG.Data.ITEMS && RPG.Data.ITEMS[itemId];
    ps.bag = ps.bag || {};
    var qty = ps.bag[itemId] || 0;
    if (!def || qty <= 0) return { ok: false, reason: "not_owned" };
    if (typeof def.price !== "number") return { ok: false, reason: "no_price" };
    var value = RPG.Engine.Party.sellValue(def.price);
    if (value <= 0) return { ok: false, reason: "no_price" };
    ps.bag[itemId] = qty - 1;
    if (ps.bag[itemId] <= 0) delete ps.bag[itemId];
    RPG.Engine.Party.addGold(ps, value);
    return { ok: true, kind: "item", id: itemId, name: def.name, gold: value, total: RPG.Engine.Party.getGold(ps) };
  }

  function sellGear(app, uid) {
    var ps = app && app.partyState;
    if (!ps || !Array.isArray(ps.inventory)) return { ok: false, reason: "no_party" };
    var idx = -1;
    for (var i = 0; i < ps.inventory.length; i++) {
      if (ps.inventory[i] && ps.inventory[i].uid === uid) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, reason: "not_owned" };
    var inst = ps.inventory[idx];
    var def = RPG.Data.GEAR && RPG.Data.GEAR[inst.gearId];
    if (!def) return { ok: false, reason: "unknown_item" };
    if (isGearEquipped(ps, uid)) return { ok: false, reason: "equipped", id: inst.gearId, name: def.name };
    var value = RPG.Engine.Party.sellValue(def.price || 0);
    if (value <= 0) return { ok: false, reason: "no_price" };
    ps.inventory.splice(idx, 1);
    RPG.Engine.Party.addGold(ps, value);
    return { ok: true, kind: "gear", uid: uid, id: inst.gearId, name: def.name, gold: value, total: RPG.Engine.Party.getGold(ps) };
  }

  // --- Rendering ---------------------------------------------------------------
  function statsLine(def) {
    if (!def || !def.stats) return "";
    return Object.keys(def.stats).map(function (key) {
      return key.toUpperCase() + " +" + def.stats[key];
    }).join(" · ");
  }

  function announce(app, logText, toastText) {
    var world = app && app.world;
    if (!world || !world._addLog) return;
    world._addLog(logText, "normal");
    var leader = world.getLeader ? world.getLeader() : null;
    if (leader && world.pushToast) world.pushToast(leader.tx, leader.ty, toastText, "#fbbf24");
  }

  function render(bodyEl, ctx) {
    if (!bodyEl) return null;
    var app = ctx && ctx.app;
    var vendor = vendorById(ctx && ctx.vendorId);
    if (!app || !vendor) {
      bodyEl.innerHTML = '<div class="empty-hint">No vendor here.</div>';
      return null;
    }

    var Party = RPG.Engine.Party;
    var gold = Party.getGold(app.partyState);
    var stock = stockFor(vendor.id);
    var sell = sellEntries(app);

    var html = "";
    if (ctx.greeting) {
      html += '<div class="shop-greeting">\u201C' + escapeHtml(ctx.greeting) + "\u201D</div>";
    }
    html += '<div class="shop-gold-line">Gold: <strong class="gold-amt">' + gold + " G</strong></div>";

    // --- For Sale (D44: fixed, unlimited stock) ---
    html += '<div class="section-label">For Sale — ' + escapeHtml(vendor.name) + "</div>";
    if (stock.length === 0) {
      html += '<div class="empty-hint">The shelves are bare.</div>';
    } else {
      html += '<div class="shop-grid">';
      stock.forEach(function (entry) {
        var canAfford = gold >= entry.price;
        var blurb = entry.kind === "gear" ? statsLine(entry.def) : (entry.def.description || "");
        html +=
          '<div class="shop-row">' +
            '<div class="shop-row-meta">' +
              "<div><strong>" + escapeHtml(entry.def.name) + "</strong>" +
                '<span class="shop-price">' + entry.price + " G</span></div>" +
              '<div class="shop-desc">' + escapeHtml(blurb) + "</div>" +
            "</div>" +
            '<button class="secondary-btn" data-buy="' + escapeHtml(entry.id) + '"' +
              (canAfford ? "" : ' disabled data-tip="Not enough gold"') + ">Buy</button>" +
          "</div>";
      });
      html += "</div>";
    }

    // --- Sell (D43: 50 % back, rounded down) ---
    html += '<div class="section-label">Sell — 50% back</div>';
    if (sell.bag.length === 0 && sell.gear.length === 0) {
      html += '<div class="empty-hint">Nothing to sell.</div>';
    } else {
      html += '<div class="shop-grid">';
      sell.bag.forEach(function (entry) {
        html +=
          '<div class="shop-row">' +
            '<div class="shop-row-meta">' +
              "<div><strong" + (entry.color ? ' style="color:' + entry.color + '"' : "") + ">" + escapeHtml(entry.name) +
                '</strong><span class="shop-qty">x' + entry.qty + "</span>" +
                '<span class="shop-price">+' + entry.sellPrice + " G</span></div>" +
              '<div class="shop-desc">' + escapeHtml(entry.description || "") + "</div>" +
            "</div>" +
            '<button class="secondary-btn" data-sell-item="' + escapeHtml(entry.itemId) + '">Sell 1</button>' +
          "</div>";
      });
      sell.gear.forEach(function (entry) {
        html +=
          '<div class="shop-row">' +
            '<div class="shop-row-meta">' +
              "<div><strong>" + escapeHtml(entry.name) + '</strong><span class="shop-qty">' + escapeHtml(entry.slot || "gear") + "</span>" +
                '<span class="shop-price">+' + entry.sellPrice + " G</span></div>" +
              '<div class="shop-desc">' + escapeHtml(statsLine(entry) || entry.description || "") + "</div>" +
            "</div>" +
            '<button class="secondary-btn" data-sell-gear="' + escapeHtml(entry.uid) + '">Sell</button>' +
          "</div>";
      });
      html += "</div>";
    }

    bodyEl.innerHTML = html;

    if (!bodyEl.querySelectorAll) return { vendorId: vendor.id, gold: gold, stock: stock, sell: sell };

    bodyEl.querySelectorAll("[data-buy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var res = buy(app, vendor.id, btn.getAttribute("data-buy"));
        if (!res.ok) return;
        announce(app, vendor.name + ": sold you " + res.name + " for " + res.price + " G.", "-" + res.price + " G");
        if (ctx.rerender) ctx.rerender();
      });
    });
    bodyEl.querySelectorAll("[data-sell-item]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var res = sellBag(app, btn.getAttribute("data-sell-item"));
        if (!res.ok) return;
        announce(app, "Sold " + res.name + " to " + vendor.name + " for " + res.gold + " G.", "+" + res.gold + " G");
        if (ctx.rerender) ctx.rerender();
      });
    });
    bodyEl.querySelectorAll("[data-sell-gear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var res = sellGear(app, btn.getAttribute("data-sell-gear"));
        if (!res.ok) return;
        announce(app, "Sold " + res.name + " to " + vendor.name + " for " + res.gold + " G.", "+" + res.gold + " G");
        if (ctx.rerender) ctx.rerender();
      });
    });

    return { vendorId: vendor.id, gold: gold, stock: stock, sell: sell };
  }

  RPG.UI.ShopUI = {
    vendorById: vendorById,
    defOf: defOf,
    priceOf: priceOf,
    sellPriceOf: sellPriceOf,
    stockFor: stockFor,
    isGearEquipped: isGearEquipped,
    sellEntries: sellEntries,
    buy: buy,
    sellBag: sellBag,
    sellGear: sellGear,
    render: render
  };
})((window.RPG = window.RPG || {}));
