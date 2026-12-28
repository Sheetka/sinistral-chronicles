(function (RPG) {
  RPG.UI = RPG.UI || {};

  // Audio — the volume control (user request 2026-12-19: "add a volume slider").
  //
  // A tarnished-brass mute glyph (#btn-sfx-mute) + a range slider (#sfx-volume) sit at
  // the right end of the world status strip (index.html #world-status-bar; the top bar is
  // already at its width limit, so the slider lives beside the terrain strip instead). Both
  // write through RPG.Engine.Sfx — the SAME volume / enabled the Dev Tools -> Audio section
  // edits and the SAME sinistral.settings.v1 blob Sfx persists (D67: no new save field,
  // SAVE_SCHEMA stays 4). While the Dev Tools modal is open the two stay in step (sync()
  // rewrites the dev slider row / its Sound: ON | MUTED label; battleUI calls sync() back
  // on a dev edit). No new key. Everything DOM-side is guarded so the module loads headless.
  //
  //   SLIDER_ID · MUTE_ID · CLUSTER_ID · DEV_SLIDER_ID · DEV_TOGGLE_ID · MUTED_CLASS
  //   volumePct()         -> 0..100 (rounded) — Sfx.getVolume()
  //   isMuted()           -> true when Sfx.isEnabled() is false
  //   setVolumePct(pct)   -> 0..100 through Sfx.setVolume(pct / 100), then Music.refresh(), then sync()
  //   toggleMute()        -> flips Sfx.setEnabled, then Music.refresh(), then sync(); returns the new enabled flag
  //   sync()              -> push the Sfx state into the DOM (silent no-op headless)
  //   init()              -> bind the two listeners once + sync() at boot
  // B0001 — every mute / unmute / slider change pings Music.refresh() so the
  // LIVE BGM element re-applies env * master immediately (the old bug: only
  // the NEXT track honoured the mute/volume because music.js re-applied gain
  // on its own track events alone).

  var SLIDER_ID = "sfx-volume";
  var MUTE_ID = "btn-sfx-mute";
  var CLUSTER_ID = "sfx-cluster";
  var DEV_SLIDER_ID = "dev-sfx-volume";
  var DEV_TOGGLE_ID = "dev-toggle-sfx";
  var MUTED_CLASS = "is-muted";

  var bound = false;

  function sfx() {
    return (RPG.Engine && RPG.Engine.Sfx) || null;
  }

  // B0001 — the live BGM follows the control instantly (guarded: silent
  // no-op when music.js is not loaded / headless).
  function notifyMusic() {
    var m = (RPG.Engine && RPG.Engine.Music) || null;
    if (m && typeof m.refresh === "function") {
      try { m.refresh(); } catch (e) { /* never block a volume change */ }
    }
  }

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

  function clampPct(value) {
    var n = Number(value);
    if (!isFinite(n)) return null;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  function volumePct() {
    var s = sfx();
    if (!s || typeof s.getVolume !== "function") return 0;
    var pct = clampPct(Number(s.getVolume()) * 100);
    return pct === null ? 0 : pct;
  }

  function isMuted() {
    var s = sfx();
    return !!(s && typeof s.isEnabled === "function" && !s.isEnabled());
  }

  // The Sfx state -> DOM (top-bar slider · mute glyph · the Dev Tools row when it is open).
  function sync() {
    if (!hasDom()) return false;
    var s = sfx();
    var pct = volumePct();
    var muted = isMuted();

    var slider = byId(SLIDER_ID);
    if (slider && typeof slider.value !== "undefined") {
      if (parseInt(slider.value, 10) !== pct) slider.value = String(pct);
      if (typeof slider.setAttribute === "function") slider.setAttribute("aria-valuetext", pct + "%");
    }

    var btn = byId(MUTE_ID);
    if (btn) {
      if (btn.classList) {
        if (muted) btn.classList.add(MUTED_CLASS);
        else btn.classList.remove(MUTED_CLASS);
      }
      if (typeof btn.setAttribute === "function") btn.setAttribute("aria-pressed", muted ? "true" : "false");
    }

    var devSlider = byId(DEV_SLIDER_ID);
    if (devSlider && typeof devSlider.value !== "undefined") devSlider.value = String(pct);
    var devToggle = byId(DEV_TOGGLE_ID);
    if (devToggle) {
      var on = !!(s && typeof s.isEnabled === "function" && s.isEnabled());
      devToggle.textContent = "Sound: " + (on ? "ON" : "MUTED");
    }
    return true;
  }

  function setVolumePct(pct) {
    var s = sfx();
    var clean = clampPct(pct);
    if (!s || typeof s.setVolume !== "function" || clean === null) {
      return (s && typeof s.getVolume === "function") ? s.getVolume() : 0;
    }
    var vol = s.setVolume(clean / 100);
    notifyMusic(); // B0001 — the live track follows the slider immediately
    sync();
    return vol;
  }

  function toggleMute() {
    var s = sfx();
    if (!s || typeof s.setEnabled !== "function") return false;
    var on = s.setEnabled(typeof s.isEnabled === "function" ? !s.isEnabled() : true);
    notifyMusic(); // B0001 — mute silences / unmute restores the LIVE track in place
    sync();
    return on;
  }

  function bindEl(el, ev, fn) {
    if (el && typeof el.addEventListener === "function") el.addEventListener(ev, fn);
  }

  function init() {
    if (bound) { sync(); return false; }
    if (!sfx()) return false;
    bound = true;
    var slider = byId(SLIDER_ID);
    bindEl(slider, "input", function () { setVolumePct(slider.value); });
    bindEl(slider, "change", function () { setVolumePct(slider.value); });
    var btn = byId(MUTE_ID);
    bindEl(btn, "click", function () { toggleMute(); });
    sync();
    return true;
  }

  RPG.UI.AudioUI = {
    SLIDER_ID: SLIDER_ID,
    MUTE_ID: MUTE_ID,
    CLUSTER_ID: CLUSTER_ID,
    DEV_SLIDER_ID: DEV_SLIDER_ID,
    DEV_TOGGLE_ID: DEV_TOGGLE_ID,
    MUTED_CLASS: MUTED_CLASS,
    volumePct: volumePct,
    isMuted: isMuted,
    setVolumePct: setVolumePct,
    toggleMute: toggleMute,
    sync: sync,
    init: init
  };
})(window.RPG);
