(function (RPG) {
  // E20a — View tokens & game size ("Iron Margins", 2026-12-16)
  // D211 (2026-12-18) — the Compact display mode is RETIRED: the Standard view is
  // the one view, there is no toggle and #app-shell.is-compact is never applied.
  // A legacy displayMode:"compact" in the shared settings blob
  // (sinistral.settings.v1 — D67, read-modify-write beside Sfx) is normalized back
  // to "standard" and healed on the next save.
  //
  // What this module still owns: the measured --combat-tab-h / --combat-bar-h
  // tokens (D50) and the persisted game size ("normal" | "small", Dev Tools ->
  // Graphics). Everything visual lives in CSS; apply() is a silent no-op headless.

  var STORAGE_KEY = "sinistral.settings.v1";
  var MODES = ["standard"];   // D211 — Compact retired; one view only
  var SETTINGS_FIELD = "displayMode";
  var COMPACT_CLASS = "is-compact";
  var SHELL_ID = "app-shell";
  var TAB_ID = "combat-bar-handle";
  var TAB_TOKEN = "--combat-tab-h";
  var FALLBACK_TAB_H = 32;   // keeps the pre-E20a look if the tab cannot be measured
  var MODE_ATTR = "data-view-mode";

  // HUD pass (v0.7.15-alpha.005): the battle menu is always expanded on the desktop
  // frame, so the real #main-bar height (not the collapsed tab) sizes the stage —
  // published once into :root as --combat-bar-h, same pattern as --combat-tab-h (D50).
  var BAR_ID = "main-bar";
  var BAR_TOKEN = "--combat-bar-h";
  var FALLBACK_BAR_H = 46;

  // Game size (item 3): one persisted "normal" | "small" choice in the same shared
  // settings blob (read-modify-write, D67). "small" = frame x 0.85 via .is-small.
  var SIZES = ["normal", "small"];
  var SIZE_FIELD = "gameSize";
  var SMALL_CLASS = "is-small";
  var SIZE_ATTR = "data-game-size";

  var mode = "standard";
  var sizeMode = "normal";
  var tabBound = false;

  function hasDom() {
    return typeof document !== "undefined" && !!document &&
      (typeof document.getElementById === "function" || typeof document.querySelector === "function");
  }

  function byId(id) {
    if (!hasDom()) return null;
    try {
      if (typeof document.getElementById === "function") return document.getElementById(id);
      if (typeof document.querySelector === "function") return document.querySelector("#" + id);
    } catch (e) { /* ignore */ }
    return null;
  }

  function normalize(value) {
    return MODES.indexOf(value) >= 0 ? value : "standard";
  }

  function normalizeSize(value) {
    return SIZES.indexOf(value) >= 0 ? value : "normal";
  }

  function storageGet() {
    if (typeof localStorage === "undefined" || !localStorage) return null;
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function storageSet(value) {
    if (typeof localStorage === "undefined" || !localStorage) return false;
    try { localStorage.setItem(STORAGE_KEY, value); return true; } catch (e) { return false; }
  }

  // Reads the shared settings blob without touching it; junk JSON = defaults.
  function readStore() {
    var raw = storageGet();
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (e) { return null; }
  }

  function load() {
    var parsed = readStore();
    mode = normalize(parsed ? parsed[SETTINGS_FIELD] : undefined);
    sizeMode = normalizeSize(parsed ? parsed[SIZE_FIELD] : undefined);
    return mode;
  }

  // D67 — merge into whatever Sfx already stored (volume / enabled survive).
  function save() {
    var store = readStore() || {};
    store[SETTINGS_FIELD] = mode;
    store[SIZE_FIELD] = sizeMode;
    return storageSet(JSON.stringify(store));
  }

  function getMode() { return mode; }
  function isCompact() { return mode === "compact"; }
  function getGameSize() { return sizeMode; }
  function isSmall() { return sizeMode === "small"; }

  function apply() {
    if (!hasDom()) return false;
    var shell = byId(SHELL_ID);
    if (shell) {
      if (shell.classList) {
        if (mode === "compact") shell.classList.add(COMPACT_CLASS);
        else shell.classList.remove(COMPACT_CLASS);
        if (sizeMode === "small") shell.classList.add(SMALL_CLASS);
        else shell.classList.remove(SMALL_CLASS);
      }
      if (typeof shell.setAttribute === "function") {
        shell.setAttribute(MODE_ATTR, mode);
        shell.setAttribute(SIZE_ATTR, sizeMode);
      }
    }
    measureTab();
    measureBar();
    return true;
  }

  // D50 — the collapsed combat menubar tab is content-driven, so measure the real
  // element and publish one :root token; styles.css derives every offset from it.
  function measureTab() {
    if (!hasDom()) return 0;
    var tab = byId(TAB_ID);
    var h = tab && typeof tab.offsetHeight === "number" ? tab.offsetHeight : 0;
    if (!h || h <= 0) h = FALLBACK_TAB_H;
    h = Math.round(h);
    var root = document.documentElement;
    if (root && root.style && typeof root.style.setProperty === "function") {
      try { root.style.setProperty(TAB_TOKEN, h + "px"); } catch (e) { /* ignore */ }
    }
    return h;
  }

  // Real #main-bar height -> :root token (the always-expanded combat menu / world bar).
  function measureBar() {
    if (!hasDom()) return 0;
    var bar = byId(BAR_ID);
    var h = bar && typeof bar.offsetHeight === "number" ? bar.offsetHeight : 0;
    if (!h || h <= 0) h = FALLBACK_BAR_H;
    h = Math.round(h);
    var root = document.documentElement;
    if (root && root.style && typeof root.style.setProperty === "function") {
      try { root.style.setProperty(BAR_TOKEN, h + "px"); } catch (e) { /* ignore */ }
    }
    return h;
  }

  function bindTabObserver() {
    if (tabBound || !hasDom()) return false;
    tabBound = true;
    var tab = byId(TAB_ID);
    var bar = byId(BAR_ID);
    // The tab is display:none in world mode — a ResizeObserver catches the moment
    // it appears in battle (and the phone media query's taller tap target).
    if (tab && typeof ResizeObserver !== "undefined") {
      try { new ResizeObserver(function () { measureTab(); }).observe(tab); } catch (e) { /* ignore */ }
    }
    if (bar && typeof ResizeObserver !== "undefined") {
      try { new ResizeObserver(function () { measureBar(); }).observe(bar); } catch (e) { /* ignore */ }
    }
    if (typeof window !== "undefined" && window && typeof window.addEventListener === "function") {
      window.addEventListener("resize", function () { measureTab(); measureBar(); });
    }
    return true;
  }

  function init() {
    load();
    apply();
    bindTabObserver();
    return mode;
  }

  function setMode(next, opts) {
    mode = normalize(next);
    if (!opts || opts.save !== false) save();
    apply();
    return mode;
  }

  function toggle() {
    return setMode(isCompact() ? "standard" : "compact");
  }

  // Game size (item 3) — the frame x 0.85 when "small"; persisted in the shared blob.
  function setGameSize(next, opts) {
    sizeMode = normalizeSize(next);
    if (!opts || opts.save !== false) save();
    apply();
    return sizeMode;
  }

  function toggleGameSize() {
    return setGameSize(isSmall() ? "normal" : "small");
  }

  RPG.UI = RPG.UI || {};
  RPG.UI.ViewMode = {
    STORAGE_KEY: STORAGE_KEY,
    MODES: MODES,
    SETTINGS_FIELD: SETTINGS_FIELD,
    COMPACT_CLASS: COMPACT_CLASS,
    SHELL_ID: SHELL_ID,
    TAB_ID: TAB_ID,
    TAB_TOKEN: TAB_TOKEN,
    FALLBACK_TAB_H: FALLBACK_TAB_H,
    MODE_ATTR: MODE_ATTR,
    BAR_ID: BAR_ID,
    BAR_TOKEN: BAR_TOKEN,
    FALLBACK_BAR_H: FALLBACK_BAR_H,
    SIZES: SIZES,
    SIZE_FIELD: SIZE_FIELD,
    SMALL_CLASS: SMALL_CLASS,
    SIZE_ATTR: SIZE_ATTR,
    normalize: normalize,
    normalizeSize: normalizeSize,
    load: load,
    save: save,
    getMode: getMode,
    isCompact: isCompact,
    getGameSize: getGameSize,
    isSmall: isSmall,
    apply: apply,
    measureTab: measureTab,
    measureBar: measureBar,
    bindTabObserver: bindTabObserver,
    init: init,
    setMode: setMode,
    toggle: toggle,
    setGameSize: setGameSize,
    toggleGameSize: toggleGameSize
  };
})((window.RPG = window.RPG || {}));
