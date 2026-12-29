(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E39 "Lantern Warden Ledger" — the Journal modal body (rendered into #journal-modal-body).
  // battleUI.openJournalModal() only opens the modal and delegates here (the Trophies pattern,
  // D172: own top-bar button + own shortcut key J). Reuses the E36 .achv-* classes
  // (.achv-head / .achv-list / .achv-row / .achv-glyph / .achv-main / .achv-done) plus the
  // small .quest-* block at the end of styles.css. The pure chain logic lives in
  // src/engine/quests.js — this module only draws + announces.
  //   closed entry -> "✓ Closed"
  //   open entry   -> its progress bar (n / target)
  //   sealed entry -> "Sealed — close entry <prev chapter> first."
  // The header names the north Phenomenon Gate (meta.campaignComplete, D171).

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function progressHtml(entry, prev) {
    if (entry.done) return '<div class="roster-sub achv-done">✓ Closed</div>';
    if (entry.state === "locked") {
      return '<div class="roster-sub quest-sealed">Sealed — close entry ' +
        escapeHtml(prev ? prev.chapter : "—") + " first.</div>";
    }
    var pct = entry.pct;
    return '<div class="bar-row">' +
      '<span class="bar-label">' + escapeHtml(entry.label || "Progress") + "</span>" +
      '<div class="bar-track"><div class="bar-fill ip' + (pct >= 100 ? " ready" : "") + '" style="width:' + pct + '%"></div></div>' +
      '<span class="bar-val">' + entry.shownValue + "/" + entry.shownTarget + "</span>" +
    "</div>";
  }

  // T0125: species the party has caught (companion + stable) = discovered bestiary entries.
  function discoveredMonsterIds(ps) {
    var map = {};
    if (ps && ps.companionMonster) map[ps.companionMonster.monsterId] = true;
    if (ps && ps.monsterStable) ps.monsterStable.forEach(function (m) { if (m && m.monsterId) map[m.monsterId] = true; });
    return map;
  }

  function rowHtml(entry, prev) {
    var cls = "planned-card achv-row quest-row is-" + entry.state;
    return '<div class="' + cls + '">' +
      '<span class="achv-glyph">' + escapeHtml(entry.glyph || "▤") + "</span>" +
      '<div class="achv-main">' +
        "<strong>" + '<span class="quest-chapter">' + escapeHtml(entry.chapter) + ".</span> " +
          escapeHtml(entry.name) + (entry.main ? ' <span class="quest-main">★</span>' : "") + "</strong>" +
        '<div class="roster-sub">' + escapeHtml(entry.giver) + " — " + escapeHtml(entry.description) + "</div>" +
        progressHtml(entry, prev) +
      "</div>" +
    "</div>";
  }

  function render(bodyEl, ctx) {
    if (!bodyEl || !ctx || !ctx.app) return null;
    var tab = ctx.tab || "journal";
    var focus = ctx.focus || "";
    var ps = ctx.app.partyState || {};
    var app = ctx.app;
    if (tab === "bestiary") {
      return renderBestiary(bodyEl, ps, focus);
    }
    var Q = RPG.Engine.Quests;
    if (!Q) return null;
    var model = Q.snapshot(app.partyState, app.gameMeta);
    var html = '<div class="achv-head">' +
        "<strong>Lantern Warden Ledger</strong>" +
        '<span class="roster-sub">' + model.done + " of " + model.total + " entries closed</span>" +
      "</div>" +
      '<div class="quest-gate' + (model.campaignComplete ? " is-open" : "") + '">North Phenomenon Gate: <strong>' +
        (model.campaignComplete ? "open" : "sealed") + "</strong>" +
        (model.campaignComplete ? " — the descent answers beyond it." : " — close the Ledger and it answers.") + "</div>" +
      '<div class="achv-list">' +
        model.entries.map(function (e, i) { return rowHtml(e, i > 0 ? model.entries[i - 1] : null); }).join("") +
      "</div>" +
      '<div class="roster-sub achv-foot">The Wardens write the Ledger; the road closes it. Every entry reads what you have already done — it never asks you to carry anything back.</div>';
    bodyEl.innerHTML = html;
    return model;
  }

  // T0125: Bestiary tab — monster lore / weaknesses / role cards rendered into the same
  // Journal modal body when battleUI.openJournalModal({ tab: "bestiary", focus: id }) calls.
  // Discovery = species caught (companion or stabled). Filter pills are visual only here;
  // the parent modal owns tab state.
  function renderBestiary(bodyEl, ps, focusId) {
    var order = (RPG.Data && RPG.Data.MONSTER_ORDER) || Object.keys(RPG.Data.MONSTERS || {});
    var discovered = discoveredMonsterIds(ps);
    var knownCount = 0;
    order.forEach(function (id) { if (discovered[id]) knownCount++; });
    var Portraits = (RPG.Render && RPG.Render.Portraits) || null;
    var portraitHtml = function (species, view) {
      return (Portraits && typeof Portraits.monsterPortraitHtml === "function")
        ? Portraits.monsterPortraitHtml(species, view)
        : "";
    };
    var weakLabel = function (species) {
      var w = (species && species.weaknesses) || [];
      return w.length ? w.join(", ") : "none known";
    };
    var html = '<div class="bestiary-tab">' +
        '<div class="achv-head">' +
          "<strong>Bestiary</strong>" +
          '<span class="roster-sub">' + knownCount + " of " + order.length + " species discovered</span>" +
        "</div>" +
        '<div class="pill-row bestiary-pills">' +
          '<button class="pill active" data-filter="all">All</button>' +
          '<button class="pill" data-filter="known">Discovered</button>' +
          '<button class="pill" data-filter="unknown">Undiscovered</button>' +
        "</div>" +
        '<div class="bestiary-grid">';
    order.forEach(function (speciesId) {
      var species = RPG.Data.MONSTERS[speciesId];
      if (!species) return;
      var isFocused = focusId && focusId === speciesId;
      if (discovered[speciesId]) {
        html +=
          '<div class="bestiary-card is-known' + (isFocused ? " is-focused" : "") + '" data-species="' + escapeHtml(speciesId) + '">' +
            '<div class="bestiary-portrait">' + portraitHtml(species, "front") + "</div>" +
            '<div class="bestiary-name">' + escapeHtml(species.name) + "</div>" +
            '<div class="bestiary-sub">' + escapeHtml(species.title || species.role || "") + "</div>" +
            '<div class="bestiary-weak">Weak to ' + escapeHtml(weakLabel(species)) + "</div>" +
            '<div class="bestiary-lore">' + escapeHtml(species.lore || "") + "</div>" +
          "</div>";
      } else {
        var uncatchable = species.catchable === false;
        html +=
          '<div class="bestiary-card is-unknown' + (isFocused ? " is-focused" : "") + '" data-species="' + escapeHtml(speciesId) + '">' +
            '<div class="bestiary-portrait is-unknown">?</div>' +
            '<div class="bestiary-name">???</div>' +
            '<div class="bestiary-sub">' + (uncatchable ? "Not capturable" : "Undiscovered") + "</div>" +
            '<div class="bestiary-lore">' + (uncatchable ? escapeHtml(species.uncatchableReason || "") : "Encounter and catch it to fill this entry.") + "</div>" +
          "</div>";
      }
    });
    html += "</div></div>";
    bodyEl.innerHTML = html;
    return { total: order.length, discovered: knownCount };
  }

  // Shared fixed toast stack anchored below the top bar so Mark and Ledger banners never
  // overlap each other or cover navigation buttons.
  function ensureBannerStack() {
    var stack = document.getElementById("banner-stack");
    if (!stack) {
      stack = document.createElement("div");
      if (!stack || typeof stack.appendChild !== "function") return document.body;
      stack.id = "banner-stack";
      stack.className = "banner-stack";
      var host = document.querySelector("main.stage-wrap");
      if (host) {
        host.appendChild(stack);
      } else {
        document.body.appendChild(stack);
      }
    }
    if (stack.style && typeof document.getElementById === "function") {
      var bar = document.getElementById("main-bar-shell");
      if (bar && typeof bar.getBoundingClientRect === "function") {
        var bottom = Math.ceil(bar.getBoundingClientRect().bottom);
        // Battle mode: drop below the turn-order strip so it never covers it
        var turnStrip = document.getElementById("turn-strip");
        if (turnStrip && typeof turnStrip.getBoundingClientRect === "function") {
          stack.style.top = Math.max(16, Math.ceil(turnStrip.getBoundingClientRect().bottom) + 10) + "px";
        } else if (bar && typeof bar.getBoundingClientRect === "function") {
          var bottom = Math.ceil(bar.getBoundingClientRect().bottom);
          stack.style.top = Math.max(16, bottom + 10) + "px";
        }
      }
    }
    return typeof stack.appendChild === "function" ? stack : document.body;
  }

  // The banner a freshly closed entry raises (main.js._checkQuests logs the line + calls this —
  // the E36 showBanner pattern, its own node + accent).
  function showBanner(entries) {
    if (typeof document === "undefined" || !document.body || !entries || !entries.length) return null;
    var host = ensureBannerStack();
    var el = document.getElementById("quest-banner");
    if (!el) {
      el = document.createElement("div");
      el.id = "quest-banner";
      el.className = "achv-banner quest-banner hidden";
      el.setAttribute("role", "status");
      host.appendChild(el);
    } else if (el.parentNode !== host) {
      host.appendChild(el);
    }
    var first = entries[0];
    el.innerHTML =
      '<span class="achv-glyph">' + escapeHtml(first.glyph || "▤") + "</span>" +
      "<div><strong>Ledger entry closed — " + escapeHtml(first.chapter) + ". " + escapeHtml(first.name) + "</strong>" +
      (entries.length > 1 ? '<div class="roster-sub">+' + (entries.length - 1) + " more</div>" : "") +
      "</div>";
    el.classList.remove("hidden");
    if (showBanner._timer) clearTimeout(showBanner._timer);
    showBanner._timer = setTimeout(function () { el.classList.add("hidden"); }, 4500);
    return el;
  }

  RPG.UI.JournalUI = { render: render, showBanner: showBanner };
})((window.RPG = window.RPG || {}));
