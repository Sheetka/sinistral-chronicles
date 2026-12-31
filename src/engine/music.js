(function (RPG) {

  "use strict";

  RPG.Engine = RPG.Engine || {};

  // T0111 — First live BGM set (SFX_BIBLE §12.5). The 5 hand-picked tracks
  // (bgm_selva_oscura v1/v2, bgm_town, bgm_battle_1, bgm_battle_2) are mastered
  // as seamless-loop Ogg Vorbis in assets/audio/bgm/. TRACKS lists the 5 keys
  // with file + title; playExploration("bgm_selva_oscura") picks v1 or v2 at
  // random per entry. API (stub-compatible): init / playExploration /
  // stopExploration / playCombat / setVolume / setEnabled / getState.
  // T0126: checkLoopHandoff() now converts the remaining time to
  // milliseconds (it compared seconds against LOOP_HANDOFF_MS and
  // passed seconds to rampTo(), causing a 250 ms restart/stutter
  // glitch); seamless tracks (seamless: true, or intro tracks whose
  // main part is mastered with a built-in loop crossfade) rely on
  // el.loop = true without the handoff; TRACKS entries may declare an
  // optional one-time `intro` file that plays once (loop = false)
  // and immediately starts the main looping track (loop = true) on
  // `ended`.

  var TRACKS = {
    "bgm_selva_oscura_v1": { file: "bgm_selva_oscura_v1.ogg", title: "The Wildgrove Path" },
    "bgm_selva_oscura_v2": { file: "bgm_selva_oscura_v2.ogg", title: "Whispers in the Canopy" },
    "bgm_town": { file: "bgm_town.ogg", title: "Elcid at Dusk" },
    "bgm_battle_1": { file: "bgm_battle_1.ogg", title: "Iron Litany" },
    "bgm_battle_2": { file: "bgm_battle_2.ogg", title: "March of the Watch" },
    "bgm_through_the_hollow": { file: "bgm_through_the_hollow.ogg", title: "Through the Hollow" }
  };

  var SELVA_VARIANTS = ["bgm_selva_oscura_v1", "bgm_selva_oscura_v2"];

  // T0173 — the combat music pool: every battle track is a random pick
  // for all combat encounters (boss or standard) when no explicit key
  // is passed. The key already playing is skipped so consecutive
  // combats never repeat the same track.
  var COMBAT_POOL = ["bgm_battle_1", "bgm_battle_2", "bgm_through_the_hollow"];

  var SETTINGS_KEY = "sinistral.settings.v1";

  // Transition timings (ms)
  var FIRST_FADE_MS = 1000;
  var CROSS_FADE_MS = 1500;
  var COMBAT_FADE_IN_MS = 250;
  var COMBAT_FADE_OUT_MS = 400;
  var STOP_FADE_MS = 700;
  var LOOP_HANDOFF_MS = 1200;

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

    // B0001 — the shared `enabled` key (what the top-bar mute glyph and the
    // Dev Tools row write through Sfx.setEnabled) is the single source of
    // truth; the legacy `musicEnabled` key is only honoured when `enabled`
    // was never written, so a stray musicEnabled:true can no longer
    // override the top-bar mute.
    if (typeof s.enabled !== "undefined") return s.enabled !== false;

    if (typeof s.musicEnabled !== "undefined") return !!s.musicEnabled;

    return true;

  }

  function volume() {

    var s = readSettingsStore();

    // B0001 — the shared `volume` key (the top-bar slider / Dev Tools row
    // write it through Sfx.setVolume) wins; legacy `musicVolume` fallback.
    if (typeof s.volume === "number") return clamp01(s.volume);

    if (typeof s.musicVolume === "number") return clamp01(s.musicVolume);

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

  // --- seamless + one-time intro support (T0126) ------------------------
  // A TRACKS entry may declare `seamless: true` (mastered with a built-in
  // loop crossfade) or an optional `intro` file (e.g.
  // `intro: "bgm_battle_2_intro.ogg"`). An intro track's main part is
  // mastered with a built-in crossfade, so intro tracks count as
  // seamless for checkLoopHandoff() (el.loop = true, no handoff).

  function isSeamlessKey(key) {

    if (typeof key !== "string" || !Object.prototype.hasOwnProperty.call(TRACKS, key)) return false;

    var e = TRACKS[key];

    return !!(e && (e.seamless || e.intro));

  }

  var pendingIntro = null;

  function cancelPendingIntro() {

    if (!pendingIntro) return;

    var p = pendingIntro;

    pendingIntro = null;

    if (p.el && typeof p.el.removeEventListener === "function") {

      try { p.el.removeEventListener("ended", p.handler); } catch (e) { /* ignore */ }

    }

    stopEl(p.el);

  }

  function startMainOn(el, key) {

    var entry = TRACKS[key];

    if (!entry || !entry.file) return;

    try { el.src = "assets/audio/bgm/" + entry.file; } catch (e) { /* ignore */ }

    try { if (typeof el.load === "function") el.load(); } catch (e) { /* ignore */ }

    // the main track of an intro track is a seamless loop
    el.loop = true;

    playEl(el);

  }

  function startIntroOn(el, key) {

    var entry = TRACKS[key];

    if (!entry || !entry.intro) return false;

    try { el.src = "assets/audio/bgm/" + entry.intro; } catch (e) { return false; }

    try { if (typeof el.load === "function") el.load(); } catch (e) { /* ignore */ }

    // the intro is a one-time clip: play it once (loop = false), then
    // hand over to the main looping track (loop = true) when it ends
    el.loop = false;

    var handler = function () {

      if (pendingIntro && pendingIntro.el === el && pendingIntro.key === key) {

        pendingIntro = null;

        if (typeof el.removeEventListener === "function") {

          try { el.removeEventListener("ended", handler); } catch (e) { /* ignore */ }

        }

        startMainOn(el, key);

      }

    };

    if (typeof el.addEventListener === "function") el.addEventListener("ended", handler);

    pendingIntro = { el: el, key: key, handler: handler };

    return true;

  }

  function loadTrackSrc(el, key) {

    var entry = TRACKS[key];

    if (!entry) return false;

    if (entry.intro) return startIntroOn(el, key);

    return setSrc(el, key);

  }

  // --- gain envelope machinery ---
  // envs[i] is the fade envelope for els[i] (0..1). The element's real
  // volume is envs[i] * currentMaster(), so fades and volume/mute both work
  // through el.volume (an <audio> element has no .gain property).

  var envs = [1, 0];

  var rampGen = [0, 0];

  function currentMaster() {

    return isEnabled() ? volume() : 0;

  }

  function setGain(el, env) {

    if (!el || typeof el.volume !== "number") return;

    try { el.volume = Math.max(0, Math.min(1, env * currentMaster())); } catch (e) { /* ignore */ }

  }

  function applyGain() {

    // B0001 — re-apply on BOTH pooled elements, not just els[curIdx]: during
    // a crossfade / loop handoff the outgoing element is still audible, so a
    // live mute must silence it too.
    for (var i = 0; i < els.length; i++) {

      if (els[i]) setGain(els[i], envs[i]);

    }

  }

  function nowMs() {

    return (typeof performance !== "undefined" && typeof performance.now === "function") ? performance.now() : Date.now();

  }

  function rampTo(i, targetEnv, durMs, onDone) {

    var el = els[i];

    if (!el) { envs[i] = targetEnv; if (onDone) onDone(); return; }

    var gen = ++rampGen[i];

    var start = nowMs();

    var from = envs[i];

    var step = function () {

      if (rampGen[i] !== gen) return; // superseded by a newer ramp

      var t = Math.min(1, (nowMs() - start) / durMs);

      var next;

      if (targetEnv > from) next = from + (targetEnv - from) * Math.sin((t * Math.PI) / 2);

      else if (targetEnv < from) next = from * Math.cos((t * Math.PI) / 2);

      else next = targetEnv;

      envs[i] = Math.max(0, Math.min(1, next));

      setGain(el, envs[i]);

      if (t >= 1) {

        envs[i] = targetEnv;

        setGain(el, envs[i]);

        if (onDone) onDone();

      } else { setTimeout(step, 40); }

    };

    setTimeout(step, 40);

  }

  function resolveKey(key) {

    if (typeof key !== "string") return null;

    if (Object.prototype.hasOwnProperty.call(TRACKS, key)) return key;

    if (key === "bgm_selva_oscura") {

      return SELVA_VARIANTS[Math.floor(Math.random() * SELVA_VARIANTS.length)];

    }

    return null;

  }

  // T0173 — pick a random combat track from the pool, skipping the key
  // that is already playing so consecutive combats don't repeat.
  function pickCombatKey() {

    var keys = COMBAT_POOL.filter(function (k) {
      return Object.prototype.hasOwnProperty.call(TRACKS, k) && k !== curKey;
    });

    if (!keys.length) return COMBAT_POOL[0];

    return keys[Math.floor(Math.random() * keys.length)];

  }

  // --- track switching ------------------------------------------------------

  function switchTrack(key, fadeInMs, fadeOutMs) {

    if (curKey === key) return; // silent no-op if same key

    // switching away cancels any pending intro-to-loop handoff
    cancelPendingIntro();

    if (!ensureEls()) return;

    if (curIdx < 0) {

      curIdx = 0;

      if (!loadTrackSrc(els[0], key)) { curIdx = -1; return; }

      curKey = key;

      playEl(els[0]);

      envs[0] = 0;

      applyGain();

      rampTo(0, 1, fadeInMs || FIRST_FADE_MS, null);

      return;

    }

    var fromIdx = curIdx;

    var toIdx = (fromIdx + 1) % 2;

    var toEl = els[toIdx];

    // cancel any pending ramp on the target element
    rampGen[toIdx]++;

    stopEl(toEl);

    if (!loadTrackSrc(toEl, key)) { curKey = null; curIdx = -1; return; }

    curKey = key;

    curIdx = toIdx;

    envs[toIdx] = 0;

    playEl(toEl);

    applyGain();

    // the incoming track fades in
    rampTo(toIdx, 1, fadeInMs || CROSS_FADE_MS, null);

    // the outgoing track fades out, then is stopped
    rampTo(fromIdx, 0, fadeOutMs || CROSS_FADE_MS, function () {

      stopEl(els[fromIdx]);

    });

  }

  function stopExploration() {

    if (curKey === null) return; // already stopped

    // cancel any pending intro-to-loop handoff
    cancelPendingIntro();

    if (curIdx >= 0 && els[curIdx]) {

      var el = els[curIdx];

      var idx = curIdx;

      rampTo(idx, 0, STOP_FADE_MS, function () {

        stopEl(el);

      });

    }

    curKey = null;

    curIdx = -1;

  }

  function playExploration(key) {

    if (typeof key !== "string") return;

    if (key === "bgm_selva_oscura") {

      // The Whispering Woods pair: keep the current variant if one is playing.

      if (curKey === "bgm_selva_oscura_v1" || curKey === "bgm_selva_oscura_v2") return;

      var pick = SELVA_VARIANTS[Math.floor(Math.random() * SELVA_VARIANTS.length)];

      if (pick !== curKey) switchTrack(pick, CROSS_FADE_MS, CROSS_FADE_MS);

      return;

    }

    if (!Object.prototype.hasOwnProperty.call(TRACKS, key)) return;

    if (key === curKey) return;

    switchTrack(key, CROSS_FADE_MS, CROSS_FADE_MS);

  }

  function combatKey(arg) {

    // T0173 — an explicit string argument still forces that exact
    // track; anything else (object or nothing) falls through to the
    // randomized combat pool pick in playCombat().
    if (typeof arg === "string") return arg;

    return null;

  }

  function playCombat(arg) {

    var k = combatKey(arg);

    if (typeof k !== "string" || !Object.prototype.hasOwnProperty.call(TRACKS, k)) {
      k = pickCombatKey();
    }

    if (!Object.prototype.hasOwnProperty.call(TRACKS, k)) return;

    // quick punchy transition into battle (short fade-in, shorter fade-out)
    switchTrack(k, COMBAT_FADE_IN_MS, COMBAT_FADE_OUT_MS);

  }

  function setVolume(value) {

    var v = Number(value);

    if (!isFinite(v)) return volume();

    var store = readSettingsStore();

    // B0001 — write the shared `volume` key (the slider the whole UI drives)
    // and mirror it into the legacy `musicVolume` slot so old blobs stay sane.
    store.musicVolume = clamp01(v);

    store.volume = store.musicVolume;

    saveSettings(store);

    applyGain();

    return volume();

  }

  function setEnabled(flag) {

    var on = !!flag;

    var store = readSettingsStore();

    // B0001 — write the shared `enabled` key (the master switch the top-bar
    // glyph owns) and mirror it into legacy `musicEnabled` so the two flags
    // can never diverge again.
    store.musicEnabled = on;

    store.enabled = on;

    saveSettings(store);

    applyGain();

    return on;

  }

  function getState() {

    return { enabled: isEnabled(), volume: volume() };

  }

  // --- loop restart crossfade -------------------------------------------
  // The shipped OGGs are not seamless (tails fade out, heads start loud),
  // so every loop boundary there would be a hard cut. Before the active
  // track reaches its last LOOP_HANDOFF_MS, start the same track on the
  // other pool element and equal-power crossfade into it; stop the
  // outgoing element once its fade-out finishes.
  // Seamless tracks (seamless: true, or intro tracks whose main part is
  // mastered with a built-in crossfade) loop natively (el.loop = true)
  // and skip this handoff.

  function checkLoopHandoff() {

    if (curIdx < 0 || curKey === null) return;

    // Seamless-loop tracks rely on el.loop = true and must not
    // double-trigger the handoff.
    if (isSeamlessKey(curKey)) return;

    if (envs[curIdx] < 1) return; // still fading, don't steal the element

    var el = els[curIdx];

    if (!el || typeof el.duration !== "number" || !isFinite(el.duration)) return;

    // el.duration - el.currentTime is in SECONDS; LOOP_HANDOFF_MS is in ms.
    var remainingMs = (el.duration - el.currentTime) * 1000;

    if (!(remainingMs > 0) || remainingMs > LOOP_HANDOFF_MS) return;

    var fromIdx = curIdx;

    var toIdx = (fromIdx + 1) % 2;

    var key = curKey;

    // cancel any pending ramp on the target element
    rampGen[toIdx]++;

    stopEl(els[toIdx]);

    if (!setSrc(els[toIdx], key)) return;

    curIdx = toIdx;

    curKey = key;

    envs[toIdx] = 0;

    playEl(els[toIdx]);

    applyGain();

    var dur = Math.max(10, remainingMs);

    rampTo(toIdx, 1, dur, null);

    rampTo(fromIdx, 0, dur, function () {

      stopEl(els[fromIdx]);

    });

  }

  function init() {

    // Create the (looping) audio elements up front; playExploration also
    // creates them lazily when document is available.
    ensureEls();

    // watch for loop boundaries and crossfade into the same track
    if (typeof setInterval === "function") {

      setInterval(checkLoopHandoff, 250);

    }

  }


  RPG.Engine.Music = {

    init: init,

    playExploration: playExploration,

    stopExploration: stopExploration,

    playCombat: playCombat,

    setVolume: setVolume,

    setEnabled: setEnabled,

    getState: getState,

    // B0001 — live-sync entry: re-applies env * currentMaster() on BOTH
    // pooled elements right now (mute/unmute/slider must control the track
    // that is already playing, not just the next one).
    refresh: applyGain,

    TRACKS: TRACKS

  };

})(window.RPG);
