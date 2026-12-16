(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E1 — Audio / SFX. Zero-dependency WebAudio synthesis: every sound is an oscillator
  // (or a short white-noise burst) shaped by a gain envelope, so there are no audio assets,
  // no fetch() and nothing that breaks when index.html is opened straight from file://.
  //
  // Everything here is a silent no-op when there is no window / AudioContext / localStorage
  // (the smoke test runs inside a bare vm sandbox). Nothing in this module ever throws.
  //
  // Mute + volume persist under their own key so a save-schema wipe of sinistral.save.v1
  // (SAVE_POLICY "reset-on-schema-change" since v0.7.0) never resets a player's sound preference.

  var STORAGE_KEY = "sinistral.settings.v1";

  // One-shot recipes. osc: "sine" | "square" | "sawtooth" | "triangle" | "noise".
  // f0 -> f1 is an exponential frequency sweep (Hz); gain is the peak amplitude (0..1);
  // dur is the length in seconds; throttle is the minimum ms between two repeats of the
  // same name (footsteps / multi-hit turns would otherwise stack into a buzz).
  var RECIPES = {
    ui_click:      { osc: "square",   f0: 660,  f1: 880,  gain: 0.10, dur: 0.05, throttle: 40 },
    ui_open:       { osc: "triangle", f0: 440,  f1: 660,  gain: 0.14, dur: 0.12, throttle: 60 },
    step:          { osc: "noise",    f0: 0,    f1: 0,    gain: 0.05, dur: 0.05, throttle: 150 },
    hit_physical:  { osc: "square",   f0: 220,  f1: 90,   gain: 0.20, dur: 0.12, throttle: 50 },
    hit_magic:     { osc: "triangle", f0: 520,  f1: 300,  gain: 0.18, dur: 0.18, throttle: 50 },
    crit:          { osc: "sawtooth", f0: 880,  f1: 220,  gain: 0.24, dur: 0.22, throttle: 60 },
    heal:          { osc: "sine",     f0: 520,  f1: 1040, gain: 0.16, dur: 0.26, throttle: 60 },
    guard:         { osc: "square",   f0: 180,  f1: 240,  gain: 0.16, dur: 0.14, throttle: 60 },
    status_apply:  { osc: "sawtooth", f0: 420,  f1: 300,  gain: 0.14, dur: 0.16, throttle: 60 },
    ko:            { osc: "sawtooth", f0: 300,  f1: 60,   gain: 0.22, dur: 0.34, throttle: 80 },
    catch_throw:   { osc: "triangle", f0: 780,  f1: 420,  gain: 0.16, dur: 0.16, throttle: 60 },
    catch_success: { osc: "sine",     f0: 660,  f1: 1320, gain: 0.20, dur: 0.32, throttle: 80 },
    catch_fail:    { osc: "square",   f0: 420,  f1: 200,  gain: 0.16, dur: 0.20, throttle: 80 },
    recruit:       { osc: "triangle", f0: 520,  f1: 1560, gain: 0.20, dur: 0.38, throttle: 80 },
    level_up:      { osc: "sine",     f0: 523,  f1: 1568, gain: 0.22, dur: 0.42, throttle: 100 },
    encounter:     { osc: "sawtooth", f0: 110,  f1: 440,  gain: 0.22, dur: 0.40, throttle: 200 },
    victory:       { osc: "triangle", f0: 523,  f1: 1046, gain: 0.22, dur: 0.50, throttle: 200 },
    defeat:        { osc: "sawtooth", f0: 300,  f1: 80,   gain: 0.24, dur: 0.60, throttle: 200 }
  };
  // "level_up" is a reserved recipe: the EXP/level-up flow has no dedicated event yet, so
  // it stays available for the victory sequence and is asserted by the smoke test.

  var ctx = null;
  var master = null;
  var noiseBuffer = null;
  var lastPlayed = {};
  var settings = loadSettings();

  function readStore() {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        var raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      }
    } catch (e) { /* corrupt or unavailable storage -> defaults */ }
    return null;
  }

  function writeStore() {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
          enabled: settings.enabled,
          volume: settings.volume
        }));
      }
    } catch (e) { /* storage full / disabled -> settings stay session-only */ }
  }

  function loadSettings() {
    var saved = readStore() || {};
    var vol = (typeof saved.volume === "number" && isFinite(saved.volume)) ? saved.volume : 0.7;
    return {
      enabled: saved.enabled !== false,
      volume: Math.max(0, Math.min(1, vol))
    };
  }

  // Autoplay policy: an AudioContext may only start after a real user gesture.
  // main.js calls unlock() from capture-phase pointerdown/keydown listeners, so the first
  // tap or key press anywhere (canvas or HUD) is enough.
  function unlock() {
    if (!settings.enabled) return false;
    if (!ctx) {
      if (typeof window === "undefined") return false;
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      try {
        ctx = new Ctor();
        master = ctx.createGain();
        master.gain.value = settings.volume;
        master.connect(ctx.destination);
      } catch (e) {
        ctx = null;
        master = null;
        return false;
      }
    }
    try {
      if (ctx.state === "suspended" && ctx.resume) ctx.resume();
    } catch (e2) { /* resume can reject if the gesture already expired */ }
    return true;
  }

  // Cached 0.25s white-noise buffer for percussive recipes (footsteps).
  function getNoiseBuffer() {
    if (noiseBuffer) return noiseBuffer;
    var len = Math.floor(ctx.sampleRate * 0.25);
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
  }

  function play(name) {
    var recipe = RECIPES[name];
    if (!recipe || !settings.enabled) return false;
    if (!ctx && !unlock()) return false;
    if (!ctx || !master) return false;

    var nowMs = Date.now();
    if (recipe.throttle && lastPlayed[name] && (nowMs - lastPlayed[name]) < recipe.throttle) return false;
    lastPlayed[name] = nowMs;

    try {
      var t0 = ctx.currentTime;
      var dur = recipe.dur;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(recipe.gain, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      gain.connect(master);

      var voice;
      if (recipe.osc === "noise") {
        voice = ctx.createBufferSource();
        voice.buffer = getNoiseBuffer();
      } else {
        voice = ctx.createOscillator();
        voice.type = recipe.osc;
        voice.frequency.setValueAtTime(Math.max(1, recipe.f0), t0);
        voice.frequency.exponentialRampToValueAtTime(Math.max(1, recipe.f1), t0 + dur);
      }
      voice.connect(gain);
      voice.start(t0);
      voice.stop(t0 + dur + 0.02);
      return true;
    } catch (e) {
      return false;
    }
  }

  // Maps one battleEngine event (the `events` array consumed in main.js) to a sound.
  // Shape reference: vfx {effect, isMagic}, damage {isCrit, label}, float_text {text},
  // ko {isCatch}, victory, defeat.
  function battleEvent(ev) {
    if (!ev || !ev.type) return false;

    if (ev.type === "vfx") {
      if (ev.effect === "physical") return play("hit_physical");
      if (ev.effect === "guard" || ev.effect === "buff") return play("guard");
      if (ev.effect === "catch") return play("catch_throw");
      if (ev.effect === "catch_success") return play("catch_success");
      if (ev.effect === "recruit") return play("catch_throw");
      if (ev.effect === "recruit_success") return play("recruit");
      return play(ev.isMagic === false ? "hit_physical" : "hit_magic"); // element VFX (holy, water, ...)
    }

    if (ev.type === "damage") {
      if (ev.label === "PSN") return play("status_apply");
      if (ev.isCrit) return play("crit");
      return false;
    }

    if (ev.type === "float_text") {
      var t = ev.text || "";
      if (t.charAt(0) === "+" || t === "CURED") return play("heal");
      if (t === "GUARD +12 IP") return play("guard");
      if (t === "STUNNED" || t === "PHASED") return play("status_apply");
      if (t === "BROKE FREE" || t === "RESISTED" || t === "UNCATCHABLE" || t === "STABLE FULL") return play("catch_fail");
      if (t.indexOf("LEVEL") === 0) return play("level_up");
      return false;
    }

    if (ev.type === "ko") return ev.isCatch ? false : play("ko");
    if (ev.type === "victory") return play("victory");
    if (ev.type === "defeat") return play("defeat");
    return false;
  }

  // Maps one worldEngine step event to a sound.
  function worldEvent(ev) {
    if (!ev || !ev.type) return false;
    if (ev.type === "battle") return play("encounter");
    if (ev.type === "enter_instance" || ev.type === "exit_instance") return play("ui_open");
    return false;
  }

  function isEnabled() { return settings.enabled !== false; }

  function setEnabled(enabled) {
    settings.enabled = !!enabled;
    writeStore();
    if (master) master.gain.value = settings.enabled ? settings.volume : 0;
    if (settings.enabled) unlock();
    return settings.enabled;
  }

  function getVolume() { return settings.volume; }

  function setVolume(v) {
    var vol = Number(v);
    if (!isFinite(vol)) return settings.volume;
    settings.volume = Math.max(0, Math.min(1, vol));
    writeStore();
    if (master) master.gain.value = settings.enabled ? settings.volume : 0;
    return settings.volume;
  }

  RPG.Engine.Sfx = {
    STORAGE_KEY: STORAGE_KEY,
    RECIPES: RECIPES,
    unlock: unlock,
    play: play,
    battleEvent: battleEvent,
    worldEvent: worldEvent,
    isEnabled: isEnabled,
    setEnabled: setEnabled,
    getVolume: getVolume,
    setVolume: setVolume
  };
})((window.RPG = window.RPG || {}));
