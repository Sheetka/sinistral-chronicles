(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E5 — the Phenomenon run HUD + the end-of-run summary card (world screen only).
  // Markup lives in index.html (#run-hud + #run-summary-modal); main.js calls
  // RunUI.sync(app) whenever the run changes (start, floor, chest, battle, end, resume).
  // The Escape button calls app.escapeRun() — the run's one deliberate way out.
  // Headless-safe: every DOM touch is guarded, so the module can ride the smoke sandbox.

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function hasDom() {
    return typeof document !== "undefined" && typeof document.getElementById === "function";
  }

  function ensureBound(app) {
    var hud = document.getElementById("run-hud");
    if (!hud) return null;
    if (!hud._runBound) {
      hud._runBound = true;
      var btn = document.getElementById("run-escape-btn");
      if (btn) btn.addEventListener("click", function () {
        if (app && typeof app.escapeRun === "function") app.escapeRun();
      });
    }
    return hud;
  }

  // The HUD: seed, floor N / block, the live score, the all-time best. Hidden outside a run
  // and on the battle screen (there the combat frame is the screen).
  function sync(app) {
    if (!hasDom() || !app) return null;
    var hud = ensureBound(app);
    if (!hud) return null;
    var RunState = RPG.Engine.RunState;
    var run = (RunState && app.gameMeta) ? RunState.getRun(app.gameMeta) : null;
    if (!run || app.mode !== "world") {
      hud.classList.add("hidden");
      return null;
    }
    var tables = RPG.Data.CAVE_TABLES || {};
    var block = tables.blockFloors || 10;
    var ph = RunState.normalizePhenomenon(app.gameMeta.phenomenon);
    hud.classList.remove("hidden");
    setText("run-hud-seed", run.seed);
    setText("run-hud-floor", "Floor " + run.floor + " / " + block);
    setText("run-hud-score", String(run.score));
    setText("run-hud-best", "Best " + ph.bestScore);
    return { run: run, best: ph.bestScore, block: block };
  }

  function row(label, value) {
    return '<div class="run-sum-row"><span class="run-sum-label">' + escapeHtml(label) + "</span>" +
      '<span class="run-sum-val">' + escapeHtml(value) + "</span></div>";
  }

  // The end-of-run card's HTML (pure — the smoke test renders it without a document).
  function summaryHtml(result, haul) {
    var r = result || {};
    var outcome = r.outcome || "escaped";
    var titles = {
      escaped: "Escaped the Phenomenon",
      fell: "Fallen in the Phenomenon",
      conquered: "The Phenomenon Conquered"
    };
    var blurbs = {
      escaped: "You climbed back out through the north gate — the score is banked.",
      fell: "Your party fell. Red loot is lost — every Blue treasure you carried still came home.",
      conquered: "Floor 10 cleared — the first block of the Phenomenon is beaten."
    };
    var RunState = RPG.Engine.RunState;
    var code = (RunState && RunState.makeShareCode) ? RunState.makeShareCode(r.seed, r.score) : "";
    var names = [];
    var Catalog = RPG.Data.ITEM_CATALOG;
    var h = haul || {};
    (h.gear || []).concat(h.items || []).forEach(function (id) {
      names.push((Catalog && Catalog.getName) ? Catalog.getName(id) : id);
    });
    return '<div class="run-sum-head">' +
        "<strong>" + escapeHtml(titles[outcome] || titles.escaped) + "</strong>" +
        '<span class="roster-sub">' + escapeHtml(blurbs[outcome] || blurbs.escaped) + "</span>" +
      "</div>" +
      '<div class="run-sum-grid">' +
        row("Seed", r.seed || "") +
        row("Score", String(r.score || 0) + (r.newBest ? "  ·  NEW BEST" : "")) +
        row("Floors cleared", String(r.floorsCleared || 0)) +
        row("Deepest floor", String(r.floorReached || 0)) +
        row("Personal best on this seed", String(r.seedBest || 0)) +
        row("All-time best", String(r.best || 0) + (r.bestSeed ? " (" + r.bestSeed + ")" : "")) +
        row("Blue treasures carried home", names.length ? names.join(", ") : "none") +
      "</div>" +
      '<div class="roster-sub run-sum-code">Share code: <strong>' + escapeHtml(code) + "</strong></div>";
  }

  // Opens the end-of-run card (#run-summary-modal, a standard centered modal).
  function showSummary(result, haul) {
    if (!hasDom()) return null;
    var modal = document.getElementById("run-summary-modal");
    var body = document.getElementById("run-summary-body");
    if (!modal || !body) return null;
    body.innerHTML = summaryHtml(result, haul);
    modal.classList.remove("hidden");
    return modal;
  }

  function hideSummary() {
    if (!hasDom()) return;
    var modal = document.getElementById("run-summary-modal");
    if (modal) modal.classList.add("hidden");
  }

  RPG.UI.RunUI = {
    escapeHtml: escapeHtml,
    sync: sync,
    summaryHtml: summaryHtml,
    showSummary: showSummary,
    hideSummary: hideSummary
  };
})((window.RPG = window.RPG || {}));
