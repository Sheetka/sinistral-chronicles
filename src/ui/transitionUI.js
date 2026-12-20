(function (RPG) {
  // E28 (D52, revised 2026-12-17) — "The Veil Between": the transition layer.
  //
  // Two visuals, one spec:
  //   • area changes — fade to black 250 ms over the OLD area -> 200 ms fade in over the NEW
  //                    area -> the location title fades in at the top of the game view, holds
  //                    ~2.5 s and fades away. The world is live again the moment the picture
  //                    is back: the title never freezes the player.
  //   • modal opens  — fade + scale 140 ms (CSS-only: see the E28 block in styles.css;
  //                    removing .hidden re-fires the keyframes)
  // prefers-reduced-motion: reduce = instant (begin() returns false, no overlay at all).
  //
  // The engine swaps currentMap synchronously inside world.update(), so the fade-OUT is
  // honest only because main.js HOLDS THE LAST FRAME while isBlocking() is true (fade_out /
  // fade_in): it skips world.update() / worldRenderer.render() so the canvas keeps the old
  // area's pixels, and paints the engine's new area under the lifting black once fade_in
  // starts. From the title phase on the loop runs normally — the title is a DOM overlay in
  // .stage-wrap and owns no input. This module owns just the timing and the DOM; it is
  // DOM-optional so the headless smoke sandbox can drive the state machine.
  var TRANSITION = {
    fadeOutMs: 250,                  // D52: fade to black (held old frame)
    fadeInMs: 200,                   // D52: reveal the new area
    titleMs: 2500,                   // D52 (revised): top-of-view title — fade in + hold + fade out
    modalMs: 140,                    // D52: modal fade + scale (CSS only)
    reducedMotionQuery: "(prefers-reduced-motion: reduce)"
  };

  var OVERLAY_ID = "area-transition";   // the black curtain (viewport-fixed)
  var TITLE_ID = "area-title";          // the location title (top of the game view)
  // E81 — the DISTRICT label: the same fade as the area title, but smaller and quieter,
  // shown when the leader walks into a new quarter of the town (D266).
  var DISTRICT_ID = "district-title";
  var DISTRICT_MS = 2100;
  var districtTimer = null;
  var CLASS_HIDDEN = "hidden";
  var CLASS_FADE_OUT = "is-fading-out";
  var CLASS_FADE_IN = "is-fading-in";
  var CLASS_SHOWING = "is-showing";

  var running = false;
  var elapsedMs = 0;
  var phase = "idle";
  var label = { name: "", region: "" };

  function totalMs() {
    return TRANSITION.fadeOutMs + TRANSITION.fadeInMs + TRANSITION.titleMs;
  }

  function prefersReducedMotion() {
    try {
      return !!(typeof window !== "undefined" && window.matchMedia &&
        window.matchMedia(TRANSITION.reducedMotionQuery).matches);
    } catch (e) {
      return false;
    }
  }

  function byId(id) {
    try {
      return (typeof document !== "undefined" && document.getElementById)
        ? document.getElementById(id)
        : null;
    } catch (e) {
      return null;
    }
  }

  function overlayEl() { return byId(OVERLAY_ID); }
  function titleEl() { return byId(TITLE_ID); }

  function setClass(el, name, on) {
    if (el && el.classList) el.classList[on ? "add" : "remove"](name);
  }

  function textOf(el, selector, value) {
    if (!el || typeof el.querySelector !== "function") return;
    var node = el.querySelector(selector);
    if (node) node.textContent = value;
  }

  function writeTitle(el) {
    textOf(el, ".area-title-name", label.name);
    textOf(el, ".area-title-region", label.region);
  }

  function clearTitle(el) {
    textOf(el, ".area-title-name", "");
    textOf(el, ".area-title-region", "");
  }

  // Pure: which phase an elapsed time (ms) belongs to.
  function phaseAt(ms) {
    var t = typeof ms === "number" && ms === ms && ms > 0 ? ms : 0;
    if (t < TRANSITION.fadeOutMs) return "fade_out";
    if (t < TRANSITION.fadeOutMs + TRANSITION.fadeInMs) return "fade_in";
    if (t < totalMs()) return "title";
    return "done";
  }

  // Pure: only the curtain phases freeze the world; the title lingers while you walk.
  function blocksAt(phaseName) {
    return phaseName === "fade_out" || phaseName === "fade_in";
  }

  function enterPhase(next) {
    phase = next;
    var el = overlayEl();
    var tEl = titleEl();
    if (next === "fade_in") {
      setClass(el, CLASS_FADE_OUT, false);
      setClass(el, CLASS_FADE_IN, true);
    } else if (next === "title") {
      // The picture is back: lift the curtain and let the title play over the live world.
      setClass(el, CLASS_FADE_OUT, false);
      setClass(el, CLASS_FADE_IN, false);
      setClass(el, CLASS_HIDDEN, true);
      setClass(tEl, CLASS_SHOWING, false);
      setClass(tEl, CLASS_HIDDEN, false);
      // Style recalc so the CSS keyframes restart from opacity 0 on a re-begin.
      if (tEl && typeof tEl.offsetWidth === "number") { void tEl.offsetWidth; }
      setClass(tEl, CLASS_SHOWING, true);
    } else if (next === "done") {
      running = false;
      elapsedMs = 0;
      phase = "idle";
      setClass(el, CLASS_FADE_OUT, false);
      setClass(el, CLASS_FADE_IN, false);
      setClass(el, CLASS_HIDDEN, true);
      setClass(tEl, CLASS_SHOWING, false);
      setClass(tEl, CLASS_HIDDEN, true);
      clearTitle(tEl);
    }
  }

  // Starts the area transition for the given map. Returns false when instant
  // (reduced motion) — the caller then just renders as usual.
  function begin(opts) {
    var o = opts || {};
    label.name = typeof o.name === "string" ? o.name : "";
    label.region = (typeof o.region === "string" && o.region) ? o.region : "Malkuth";
    if (prefersReducedMotion()) {
      cancel();
      return false;
    }
    running = true;
    elapsedMs = 0;
    phase = "fade_out";
    var el = overlayEl();
    var tEl = titleEl();
    if (tEl) {
      // Park the title (text ready, hidden) — it only appears once the fade-in is done.
      setClass(tEl, CLASS_SHOWING, false);
      setClass(tEl, CLASS_HIDDEN, true);
      writeTitle(tEl);
    }
    if (el) {
      setClass(el, CLASS_FADE_OUT, false);
      setClass(el, CLASS_FADE_IN, false);
      setClass(el, CLASS_HIDDEN, false);
      // Style recalc so the fade-out keyframes always start at opacity 0, even on a re-begin.
      if (typeof el.offsetWidth === "number") { void el.offsetWidth; }
      setClass(el, CLASS_FADE_OUT, true);
    }
    return true;
  }

  // Advances the machine by dt seconds; returns the phase now showing.
  function tick(dt) {
    if (!running) return "idle";
    var step = (typeof dt === "number" && dt === dt && dt > 0) ? dt : 0;
    elapsedMs += step * 1000;
    var next = phaseAt(elapsedMs);
    if (next !== phase) enterPhase(next);
    return phase;
  }

  function cancel() {
    running = false;
    elapsedMs = 0;
    phase = "idle";
    var el = overlayEl();
    var tEl = titleEl();
    setClass(el, CLASS_FADE_OUT, false);
    setClass(el, CLASS_FADE_IN, false);
    setClass(el, CLASS_HIDDEN, true);
    setClass(tEl, CLASS_SHOWING, false);
    setClass(tEl, CLASS_HIDDEN, true);
  }

  // E81 — the quiet district caption. DOM-optional (headless returns false).
  function showDistrict(name) {
    var el = byId(DISTRICT_ID);
    if (!el || !name || typeof name !== "string") return false;
    if (prefersReducedMotion()) return false;
    el.textContent = name;
    setClass(el, CLASS_SHOWING, false);
    setClass(el, CLASS_HIDDEN, false);
    if (typeof el.offsetWidth === "number") { void el.offsetWidth; }   // restart the keyframes
    setClass(el, CLASS_SHOWING, true);
    if (districtTimer) { clearTimeout(districtTimer); districtTimer = null; }
    districtTimer = setTimeout(function () {
      districtTimer = null;
      setClass(el, CLASS_SHOWING, false);
      setClass(el, CLASS_HIDDEN, true);
    }, DISTRICT_MS);
    return true;
  }

  function isRunning() { return running; }
  // True only while the black curtain is up (the world loop holds its frame then).
  function isBlocking() { return running && blocksAt(phase); }
  function getPhase() { return phase; }
  function getLabel() { return { name: label.name, region: label.region }; }

  RPG.UI = RPG.UI || {};
  RPG.UI.TransitionUI = {
    TIMING: TRANSITION,
    OVERLAY_ID: OVERLAY_ID,
    TITLE_ID: TITLE_ID,
    DISTRICT_ID: DISTRICT_ID,
    DISTRICT_MS: DISTRICT_MS,
    showDistrict: showDistrict,
    totalMs: totalMs,
    phaseAt: phaseAt,
    blocksAt: blocksAt,
    prefersReducedMotion: prefersReducedMotion,
    begin: begin,
    tick: tick,
    cancel: cancel,
    isRunning: isRunning,
    isBlocking: isBlocking,
    getPhase: getPhase,
    getLabel: getLabel
  };
})((window.RPG = window.RPG || {}));
