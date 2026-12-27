(function (RPG) {
  "use strict";
  RPG.Engine = RPG.Engine || {};

  // T0111 — First live BGM set (SFX_BIBLE §12.5). The 5 hand-picked tracks
  // (bgm_selva_oscura v1/v2, bgm_town, bgm_battle_1, bgm_battle_2) are mastered
  // as seamless-loop Ogg Vorbis in assets/audio/bgm/. TRACKS lists the 5 keys
  // with file + title; playExploration("bgm_selva_oscura") picks v1 or v2 at
  // random per entry. API (stub-compatible): init / playExploration /
  // stopExploration / playCombat / setVolume / setEnabled / getState.

  var TRACKS = {
    "bgm_selva_oscura_v1": { file: "bgm_selva_oscura_v1.ogg", title: "The Wildgrove Path" },
    "bgm_selva_oscura_v2": { file: "bgm_selva_oscura_v2.ogg", title: "Whispers in the Canopy" },
    "bgm_town": { file: "bgm_town.ogg", title: "Elcid at Dusk" },
    "bgm_battle_1": { file: "bgm_battle_1.ogg", title: "Iron Litany" },
    "bgm_battle_2": { file: "bgm_battle_2.ogg", title: "March of the Watch" }
  };
  var SELVA_VARIANTS = ["bgm_selva_oscura_v1", "bgm_selva_oscura_v2"];
  var SETTINGS_KEY = "sinistral.settings.v1";
  var CROSS_FADE_MS = 1000;

  // --- settings (sinistral.settings.v1, shared with the Sfx volume/mute) ---
  function clamp01(v) {
    if (typeof v !== "number" || !isFinite(v)) return 1;
    return Math.max(0, Math.min(1, v));
  }
  function readSettingsStore() {
    try {
      if (typeof localStorage === "undefined" || !localStorage) return {};
      var raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return {};
      var s = JSON.parse(raw);
      return (s && typeof s === "object") ? s : {};
    } catch (e) { return {}; }
  }
  function isEnabled() {
    var s = readSettingsStore();
    if (typeof s.musicEnabled !== "undefined") return !!s.musicEnabled;
    return s.enabled !== false;
  }
  function volume() {
    var s = readSettingsStore();
    if (typeof s.musicVolume === "number") return clamp01(s.musicVolume);
    if (typeof s.volume === "number") return clamp01(s.volume);
    return 1;
  }
  function saveSettings(store) {
    try {
      if (typeof localStorage === "undefined" || !localStorage) return;
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(store));
    } catch (e) { /* ignore */ }
  }

  // --- audio element pool (two <audio> elements, loop = true) --------------
  var els = [null, null];
  var curIdx = -1;
  var curKey = null;

  function makeAudioEl() {
    if (typeof document === "undefined" || !document.createElement) return null;
    try {
      var el = document.createElement("audio");
      el.loop = true;
      el.preload = "auto";
      return el;
    } catch (e) { return null; }
  }
  function ensureEls() {
    if (!els[0]) { els[0] = makeAudioEl(); if (!els[0]) return false; }
    if (!els[1]) { els[1] = makeAudioEl(); if (!els[1]) return false; }
    return true;
  }
  function setSrc(el, key) {
    var entry = TRACKS[key];
    if (!entry) return false;
    try { el.src = "assets/audio/bgm/" + entry.file; } catch (e) { return false; }
    try { if (typeof el.load === "function") el.load(); } catch (e) { /* ignore */ }
    return true;
  }
  function playEl(el) {
    if (!el || typeof el.play !== "function") return;
    try {
      var p = el.play();
      if (p && typeof p.catch === "function") p.catch(function () { /* ignore */ });
    } catch (e) { /* ignore */ }
  }
  function stopEl(el) {
    if (!el) return;
    try { if (el.pause) el.pause(); } catch (e) { /* ignore */ }
    try { el.removeAttribute("src"); } catch (e) { /* ignore */ }
  }
  function setGain(el, g) {
    if (!el || !el.gain) return;
    try { el.gain.value = g; } catch (e) { /* ignore */ }
  }
  function applyGain() {
    var g = isEnabled() ? volume() : 0;
    if (curIdx >= 0 && els[curIdx]) setGain(els[curIdx], g);
  }

  function nowMs() {
    return (typeof performance !== "undefined" && typeof performance.now === "function") ? performance.now() : Date.now();
  }
  function rampGainOut(el, durMs) {
    var start = nowMs();
    (function step() {
      var t = Math.min(1, (nowMs() - start) / durMs);
      setGain(el, Math.cos(t * Math.PI / 2));
      if (t < 1) { setTimeout(step, 50); } else { setGain(el, 0); }
    })();
  }
  function rampGainIn(el, durMs) {
    var start = nowMs();
    (function step() {
      var t = Math.min(1, (nowMs() - start) / durMs);
      setGain(el, Math.sin(t * Math.PI / 2));
      if (t < 1) { setTimeout(step, 50); } else { setGain(el, 1); }
    })();
  }

  // --- track switching ------------------------------------------------------
  function resolveKey(key) {
    if (typeof key !== "string") return null;
    if (Object.prototype.hasOwnProperty.call(TRACKS, key)) return key;
    if (key === "bgm_selva_oscura") {
      return SELVA_VARIANTS[Math.floor(Math.random() * SELVA_VARIANTS.length)];
    }
    return null;
  }
  function switchTrack(key, instant) {
    if (curKey === key) return; // silent no-op if same key
    if (!ensureEls()) return;
    if (curIdx < 0) {
      curIdx = 0;
      if (!setSrc(els[0], key)) { curIdx = -1; return; }
      curKey = key;
      playEl(els[0]);
      applyGain();
      return;
    }
    var fromEl = els[curIdx];
    var toIdx = (curIdx + 1) % 2;
    var toEl = els[toIdx];
    stopEl(fromEl);
    if (!setSrc(toEl, key)) { curKey = null; curIdx = -1; return; }
    curKey = key;
    curIdx = toIdx;
    playEl(toEl);
    if (instant) {
      applyGain();
      return;
    }
    rampGainIn(toEl, CROSS_FADE_MS);   // fade the new track in (0 -> 1)
    rampGainOut(fromEl, CROSS_FADE_MS); // fade the old track out (1 -> 0)
  }
  function stopExploration() {
    if (curKey === null) return; // already stopped
    if (curIdx >= 0 && els[curIdx]) stopEl(els[curIdx]);
    curKey = null;
    curIdx = -1;
  }

  function playExploration(key) {
    if (typeof key !== "string") return;
    if (key === "bgm_selva_oscura") {
      // The Whispering Woods pair: keep the current variant if one is playing.
      if (curKey === "bgm_selva_oscura_v1" || curKey === "bgm_selva_oscura_v2") return;
      var pick = SELVA_VARIANTS[Math.floor(Math.random() * SELVA_VARIANTS.length)];
      if (pick !== curKey) switchTrack(pick, false);
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(TRACKS, key)) return;
    if (key === curKey) return;
    switchTrack(key, false);
  }

  function combatKey(arg) {
    if (typeof arg === "string") return arg;
    if (arg && typeof arg === "object") {
      if (arg.isBoss) return "bgm_battle_2";
      var units = arg.enemies || arg.fighters || arg.units;
      if (units && units.length) {
        for (var i = 0; i < units.length; i++) if (units[i] && units[i].isBoss) return "bgm_battle_2";
      }
      return "bgm_battle_1";
    }
    return "bgm_battle_1";
  }
  function playCombat(arg) {
    var k = combatKey(arg);
    if (!Object.prototype.hasOwnProperty.call(TRACKS, k)) return;
    switchTrack(k, true); // instant combat snap-in
  }

  function setVolume(value) {
    var v = Number(value);
    if (!isFinite(v)) return volume();
    var store = readSettingsStore();
    store.musicVolume = clamp01(v);
    saveSettings(store);
    var g = isEnabled() ? volume() : 0;
    if (curIdx >= 0 && els[curIdx]) setGain(els[curIdx], g);
    return volume();
  }
  function setEnabled(flag) {
    var on = !!flag;
    var store = readSettingsStore();
    store.musicEnabled = on;
    saveSettings(store);
    if (curIdx >= 0 && els[curIdx]) setGain(els[curIdx], on ? volume() : 0);
    return on;
  }
  function getState() {
    return { enabled: isEnabled(), volume: volume() };
  }
  function init() {
    // Create the (looping) audio elements up front; playExploration also
    // creates them lazily when document is available.
    ensureEls();
  }

  RPG.Engine.Music = {
    init: init,
    playExploration: playExploration,
    stopExploration: stopExploration,
    playCombat: playCombat,
    setVolume: setVolume,
    setEnabled: setEnabled,
    getState: getState,
    TRACKS: TRACKS
  };
})(window.RPG);
