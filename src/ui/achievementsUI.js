(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E36 (D152) — "Marks of Malkuth" modal body (rendered into #achievements-modal-body; the
  // E54 / D179 rename and the E51 / D249 world rename are display copy only — ids, save keys
  // and the read-only "Trophies of Alefia" left in engine code are unchanged) + the unlock banner. battleUI.openAchievementsModal() only opens the modal and delegates
  // here; main.js._checkAchievements() calls showBanner() and writes the activity-log line.
  // Reuses the existing classes (.planned-card / .bar-row / .bar-label / .bar-track /
  // .bar-fill / .roster-sub) plus the small .achv-* block at the end of styles.css.

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Locked rows show a progress bar + "3/10"; unlocked rows show the ✓ line (D152).
  function progressHtml(state) {
    if (state.unlocked) return '<div class="roster-sub achv-done">✓ Unlocked</div>';
    if (state.hidden) return '<div class="bar-row achv-hidden">' + "Progress hidden" + "</div>";
    var pct = state.pct;
    return '<div class="bar-row">' +
      '<span class="bar-label">' + escapeHtml(state.label || "Progress") + "</span>" +
      '<div class="bar-track"><div class="bar-fill ip' + (pct >= 100 ? " ready" : "") + '" style="width:' + pct + '%"></div></div>' +
      '<span class="bar-val">' + state.shownValue + "/" + state.shownTarget + "</span>" +
    "</div>";
  }

  function rowHtml(state) {
    var cls = "planned-card achv-row " + (state.unlocked ? "is-unlocked" : "is-locked");
    var name = state.hidden ? "???" : state.name;
    var desc = state.hidden ? "A secret Mark — keep playing to reveal it." : state.description;
    return '<div class="' + cls + '">' +
      '<span class="achv-glyph">' + (state.hidden ? "?" : escapeHtml(state.glyph)) + "</span>" +
      '<div class="achv-main">' +
        "<strong>" + escapeHtml(name) + "</strong>" +
        '<div class="roster-sub">' + escapeHtml(desc) + "</div>" +
        progressHtml(state) +
      "</div>" +
    "</div>";
  }

  function render(bodyEl, ctx) {
    if (!bodyEl || !ctx || !ctx.app) return null;
    var A = RPG.Engine.Achievements;
    if (!A) return null;
    var app = ctx.app;
    var model = A.snapshot(app.partyState, app.gameMeta);
    var html = '<div class="achv-head">' +
        "<strong>Marks of Malkuth</strong>" +
        '<span class="roster-sub">' + model.points + " of " + model.total + " earned · " +
          model.points + " Mark" + (model.points === 1 ? "" : "s") + "</span>" +
      "</div>" +
      '<div class="achv-list">' + model.rows.map(rowHtml).join("") + "</div>" +
      '<div class="roster-sub achv-foot">Every Mark etches one Scar. A new game starts with an empty list.</div>';
    bodyEl.innerHTML = html;
    return model;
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
      var turnStrip = document.getElementById("turn-strip");
      if (turnStrip && typeof turnStrip.getBoundingClientRect === "function") {
        // Battle mode: drop below the turn-order strip so it never covers it
        stack.style.top = Math.max(16, Math.ceil(turnStrip.getBoundingClientRect().bottom) + 10) + "px";
      } else if (bar && typeof bar.getBoundingClientRect === "function") {
        var bottom = Math.ceil(bar.getBoundingClientRect().bottom);
        stack.style.top = Math.max(16, bottom + 10) + "px";
      }
    }
    return typeof stack.appendChild === "function" ? stack : document.body;
  }

  // D152 — the unlock announcement: a banner for the newest Mark (+ a counter when several
  // land at once). Caller plays the jingle and writes the activity-log line.
  function showBanner(rows) {
    if (typeof document === "undefined" || !document.body || !rows || !rows.length) return null;
    var host = ensureBannerStack();
    var el = document.getElementById("achv-banner");
    if (!el) {
      el = document.createElement("div");
      el.id = "achv-banner";
      el.className = "achv-banner hidden";
      el.setAttribute("role", "status");
      host.appendChild(el);
    } else if (el.parentNode !== host) {
      host.appendChild(el);
    }
    var first = rows[0];
    el.innerHTML =
      '<span class="achv-glyph">' + escapeHtml(first.glyph || "★") + "</span>" +
      "<div><strong>Mark earned — " + escapeHtml(first.name) + "</strong>" +
      (rows.length > 1 ? '<div class="roster-sub">+' + (rows.length - 1) + " more</div>" : "") +
      "</div>";
    el.classList.remove("hidden");
    if (showBanner._timer) clearTimeout(showBanner._timer);
    showBanner._timer = setTimeout(function () { el.classList.add("hidden"); }, 4500);
    return el;
  }

  RPG.UI.AchievementsUI = { render: render, showBanner: showBanner };
})((window.RPG = window.RPG || {}));
