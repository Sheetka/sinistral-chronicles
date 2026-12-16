(function (RPG) {
  // E28 (D52) — "The Veil Between": the transition layer.
  //
  // Two visuals, one locked spec:
  //   • area changes — fade to black 250 ms -> location name card -> 200 ms fade in
  //   • modal opens  — fade + scale 140 ms (CSS-only: see the E28 block in styles.css;
  //                    removing .hidden re-fires the keyframes, so battleUI is untouched)
  // prefers-reduced-motion: reduce = instant (begin() returns false, no overlay at all).
  //
  // The engine swaps currentMap synchronously inside world.update(), so the fade-OUT is
  // honest only because main.js HOLDS THE LAST FRAME: while this machine runs it skips
  // world.update() / worldRenderer.render() (the canvas keeps the old area's pixels) and
  // paints the engine's new area only once the card phase starts. This module owns just
  // the timing and the overlay DOM; it is DOM-optional so the headless smoke sandbox can
  // drive the state machine.
  var TRANSITION = {
    fadeOutMs: 250,                  // D52: fade to black (held old frame)
    cardMs: 900,                     // name card hold on black
    fadeInMs: 200,                   // D52: reveal the new area
    modalMs: 140,                    // D52: modal fade + scale (CSS only)
    reducedMotionQuery: "(prefers-reduced-motion: reduce)"
  };

  var OVERLAY_ID = "area-transition";
  var CLASS_HIDDEN = "hidden";
  var CLASS_FADE_OUT = "is-fading-out";
  var CLASS_CARD = "is-card";
  var CLASS_FADE_IN = "is-fading-in";

  var running = false;
  var elapsedMs = 0;
  var phase = "idle";
  var label = { name: "", region: "" };

  function totalMs() {
    return TRANSITION.fadeOutMs + TRANSITION.cardMs + TRANSITION.fadeInMs;
  }

  function prefersReducedMotion() {
    try {
      return !!(typeof window !== "undefined" && window.matchMedia &&
        window.matchMedia(TRANSITION.reducedMotionQuery).matches);
    } catch (e) {
      return false;
    }
  }

  function overlayEl() {
    try {
      return (typeof document !== "undefined" && document.getElementById)
        ? document.getElementById(OVERLAY_ID)
        : null;
    } catch (e) {
      return null;
    }
  }

  function setClass(el, name, on) {
    if (el && el.classList) el.classList[on ? "add" : "remove"](name);
  }

  function textOf(el, selector, value) {
    if (!el || typeof el.querySelector !== "function") return;
    var node = el.querySelector(selector);
    if (node) node.textContent = value;
  }

  function writeCard(el) {
    textOf(el, ".area-card-name", label.name);
    textOf(el, ".area-card-region", label.region);
  }

  // Pure: which phase an elapsed time (ms) belongs to.
  function phaseAt(ms) {
    var t = typeof ms === "number" && ms === ms && ms > 0 ? ms : 0;
    if (t < TRANSITION.fadeOutMs) return "fade_out";
    if (t < TRANSITION.fadeOutMs + TRANSITION.cardMs) return "card";
    if (t < totalMs()) return "fade_in";
    return "done";
  }

  function enterPhase(next) {
    phase = next;
    var el = overlayEl();
    if (next === "card") {
      setClass(el, CLASS_FADE_OUT, false);
      setClass(el, CLASS_CARD, true);
    } else if (next === "fade_in") {
      setClass(el, CLASS_FADE_IN, true);
    } else if (next === "done") {
      running = false;
      elapsedMs = 0;
      phase = "idle";
      setClass(el, CLASS_FADE_OUT, false);
      setClass(el, CLASS_CARD, false);
      setClass(el, CLASS_FADE_IN, false);
      setClass(el, CLASS_HIDDEN, true);
      textOf(el, ".area-card-name", "");
      textOf(el, ".area-card-region", "");
    }
  }

  // Starts the area transition for the given map. Returns false when instant
  // (reduced motion) — the caller then just renders as usual.
  function begin(opts) {
    var o = opts || {};
    label.name = typeof o.name === "string" ? o.name : "";
    label.region = (typeof o.region === "string" && o.region) ? o.region : "Alefia";
    if (prefersReducedMotion()) {
      cancel();
      return false;
    }
    running = true;
    elapsedMs = 0;
    phase = "fade_out";
    var el = overlayEl();
    if (el) {
      writeCard(el);
      setClass(el, CLASS_FADE_OUT, false);
      setClass(el, CLASS_CARD, false);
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
    setClass(el, CLASS_FADE_OUT, false);
    setClass(el, CLASS_CARD, false);
    setClass(el, CLASS_FADE_IN, false);
    setClass(el, CLASS_HIDDEN, true);
  }

  function isRunning() { return running; }
  function getPhase() { return phase; }
  function getLabel() { return { name: label.name, region: label.region }; }

  RPG.UI = RPG.UI || {};
  RPG.UI.TransitionUI = {
    TIMING: TRANSITION,
    OVERLAY_ID: OVERLAY_ID,
    totalMs: totalMs,
    phaseAt: phaseAt,
    prefersReducedMotion: prefersReducedMotion,
    begin: begin,
    tick: tick,
    cancel: cancel,
    isRunning: isRunning,
    getPhase: getPhase,
    getLabel: getLabel
  };
})((window.RPG = window.RPG || {}));
