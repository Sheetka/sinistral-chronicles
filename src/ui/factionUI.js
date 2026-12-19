(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E64 (D204 canon 2026-12-19 · D248) — Ideological Weight numeric bars
  // Displays four independent 0–100 meters (Wardens / Foundry / Choir / Verdant Canopy)
  // with Tier thresholds at 10 / 25 / 50. Hidden by default; the Dev Tools toggle
  // (RPG.DebugFlags.showFactionBars, session-only) shows / hides it.

  var FACTIONS = [
    { id: "warden", name: "Wardens", color: "#5ba4d9" },
    { id: "foundry", name: "Foundry", color: "#e87c2a" },
    { id: "choir", name: "Choir", color: "#d4a5e8" },
    { id: "verdant", name: "Verdant Canopy", color: "#6ec47e" }
  ];

  var THRESHOLDS = [10, 25, 50];

  function createBarEl(faction) {
    var wrap = document.createElement("div");
    wrap.className = "faction-bar-wrap";
    wrap.dataset.faction = faction.id;

    var label = document.createElement("span");
    label.className = "faction-bar-label";
    label.textContent = faction.name;
    wrap.appendChild(label);

    var barTrack = document.createElement("div");
    barTrack.className = "faction-bar-track";

    var barFill = document.createElement("div");
    barFill.className = "faction-bar-fill";
    barFill.style.background = faction.color;
    barFill.style.width = "0%";
    barTrack.appendChild(barFill);

    var tierMarks = document.createElement("div");
    tierMarks.className = "faction-bar-tiers";
    for (var i = 0; i < THRESHOLDS.length; i++) {
      var mark = document.createElement("span");
      mark.className = "faction-bar-tier";
      mark.style.left = THRESHOLDS[i] + "%";
      mark.title = "Tier " + (i + 1) + " (" + THRESHOLDS[i] + ")";
      tierMarks.appendChild(mark);
    }
    barTrack.appendChild(tierMarks);

    wrap.appendChild(barTrack);

    var value = document.createElement("span");
    value.className = "faction-bar-value";
    value.textContent = "0";
    wrap.appendChild(value);

    return wrap;
  }

  function FactionUI() {
    this.container = null;
    this.bars = {};
    this.visible = false;
    this.devToolsToggle = null;
  }

  FactionUI.prototype.init = function (rootEl) {
    this.container = document.createElement("div");
    this.container.id = "faction-bars";
    this.container.className = "faction-bars hidden";

    FACTIONS.forEach(function (f) {
      var el = createBarEl(f);
      this.container.appendChild(el);
      this.bars[f.id] = el;
    }, this);

    if (rootEl) rootEl.appendChild(this.container);
  };

  FactionUI.prototype.update = function (weights) {
    if (!weights || !this.bars) return;
    FACTIONS.forEach(function (f) {
      var w = Math.max(0, Math.min(100, Math.floor(weights[f.id] || 0)));
      var el = this.bars[f.id];
      if (!el) return;
      el.querySelector(".faction-bar-fill").style.width = w + "%";
      el.querySelector(".faction-bar-value").textContent = w;
      var tier = 0;
      for (var i = 0; i < THRESHOLDS.length; i++) {
        if (w >= THRESHOLDS[i]) tier = i + 1;
      }
      el.querySelectorAll(".faction-bar-tier").forEach(function (m, i) {
        m.classList.toggle("reached", i < tier);
      });
      el.classList.toggle("tier0", tier === 0);
      el.classList.toggle("tier1", tier === 1);
      el.classList.toggle("tier2", tier === 2);
      el.classList.toggle("tier3", tier === 3);
    }, this);
  };

  FactionUI.prototype.show = function () {
    this.visible = true;
    if (this.container) this.container.classList.remove("hidden");
  };

  FactionUI.prototype.hide = function () {
    this.visible = false;
    if (this.container) this.container.classList.add("hidden");
  };

  FactionUI.prototype.toggle = function () {
    if (this.visible) this.hide(); else this.show();
  };

  RPG.UI.FactionUI = FactionUI;
})((window.RPG = window.RPG || {}));