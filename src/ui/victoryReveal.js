(function (RPG) {
  // E27 (D49 / D51) — "Victory overlay 2.0" reveal engine.
  //
  // battleUI._renderOverlay() writes the victory card (one [data-reveal-row] per reward
  // row, each with an optional data-count-to EXP number and data-level-up="1"); this
  // module owns the timing: every row is visible the moment the card is written, each EXP
  // number counts up over ~400 ms, and Sfx.play("level_up") fires once per row that shows
  // a LEVEL UP tag (the recipe existed since E1 but had no call site).
  //
  // Follow-up 2026-12-16 (user): the staggered ~140 ms row reveal (D51) is retired — a row
  // waiting in the hidden is-pending state could stay invisible for the whole reveal. The
  // rows now render at once; only the EXP count-up is still animated (plus a watchdog).
  //
  // DOM-optional on purpose: without a container (or in the headless smoke sandbox)
  // start() is a silent no-op and planReveal() stays a pure, testable function.
  var REVEAL = {
    rowDelay: 0,                     // follow-up: no stagger — every row shows immediately
    countMs: 400,                    // D51: EXP count-up duration per row
    frameMs: 40,                     // count-up tick (10 steps over 400 ms)
    watchdogMs: 800,                 // safety net: snap EXP numbers to their final value
    reducedMotionQuery: "(prefers-reduced-motion: reduce)"
  };

  var ROW_SELECTOR = "[data-reveal-row]";
  var EXP_SELECTOR = "[data-exp-count]";
  var PENDING_CLASS = "is-pending";
  var REVEALED_CLASS = "is-revealed";

  // Pure schedule: one step per row, in DOM order.
  // rows: [{ countTo: Number|null, levelUp: Boolean }]
  function planReveal(rows) {
    var list = rows || [];
    var plan = [];
    for (var i = 0; i < list.length; i++) {
      var row = list[i] || {};
      var raw = row.countTo;
      var countTo = (typeof raw === "number" && raw === raw && raw > 0 && raw !== Infinity)
        ? Math.floor(raw)
        : 0;
      plan.push({
        index: i,
        atMs: i * REVEAL.rowDelay,
        countMs: countTo > 0 ? REVEAL.countMs : 0,
        countTo: countTo,
        levelUp: !!row.levelUp
      });
    }
    return plan;
  }

  function prefersReducedMotion() {
    try {
      return !!(typeof window !== "undefined" && window.matchMedia &&
        window.matchMedia(REVEAL.reducedMotionQuery).matches);
    } catch (e) {
      return false;
    }
  }

  function defaultLevelUpSound() {
    if (RPG.Engine && RPG.Engine.Sfx) RPG.Engine.Sfx.play("level_up");
  }

  function resolveTimers(opts) {
    var win = typeof window !== "undefined" ? window : null;
    var setT = opts.setTimeout || (win && win.setTimeout) || (typeof setTimeout === "function" ? setTimeout : null);
    var clearT = opts.clearTimeout || (win && win.clearTimeout) || (typeof clearTimeout === "function" ? clearTimeout : null);
    return setT && clearT ? { setTimeout: setT, clearTimeout: clearT } : null;
  }

  function collectNodes(container) {
    var out = [];
    if (!container || typeof container.querySelectorAll !== "function") return out;
    var list = container.querySelectorAll(ROW_SELECTOR);
    for (var i = 0; i < list.length; i++) out.push(list[i]);
    return out;
  }

  function nodeDescriptor(node) {
    var data = (node && node.dataset) || {};
    var raw = data.countTo;
    var counted = typeof raw === "string" && raw !== "" ? parseInt(raw, 10) : raw;
    return {
      countTo: typeof counted === "number" ? counted : null,
      levelUp: data.levelUp === "1" || data.levelUp === "true"
    };
  }

  function expNodeOf(node) {
    return node && typeof node.querySelector === "function" ? node.querySelector(EXP_SELECTOR) : null;
  }

  var active = null;

  function clearRunTimers(run) {
    if (!run) return;
    if (run.clear) {
      run.timers.forEach(function (id) { run.clear(id); });
    }
    run.timers = [];
  }

  function startCountUp(run, expNode, step) {
    var steps = Math.max(1, Math.round(step.countMs / REVEAL.frameMs));
    // The row already shows its real gain: the number is only overwritten once a tick
    // actually lands, so a missed timer can never leave "+0 EXP" on screen.
    var tick = 0;
    var runTick = function () {
      tick++;
      var t = Math.min(1, tick / steps);
      var eased = 1 - (1 - t) * (1 - t); // ease-out quad
      expNode.textContent = String(Math.round(step.countTo * eased));
      if (tick >= steps) {
        expNode.textContent = String(step.countTo);
        return;
      }
      run.timers.push(run.set(runTick, REVEAL.frameMs));
    };
    run.timers.push(run.set(runTick, REVEAL.frameMs));
  }

  function revealRow(run, step) {
    var node = run.nodes[step.index];
    if (!node) return;
    if (node.classList) {
      node.classList.remove(PENDING_CLASS);
      node.classList.add(REVEALED_CLASS);
    }
    var expNode = expNodeOf(node);
    if (expNode && step.countTo > 0) {
      if (step.countMs > 0 && run.set) startCountUp(run, expNode, step);
      else expNode.textContent = String(step.countTo);
    }
    if (step.index + 1 > run.revealed) run.revealed = step.index + 1;
    // The last row ends the reveal: from here on "Continue" leaves combat (D49) while the
    // remaining EXP count-ups finish on their own.
    if (run.revealed >= run.nodes.length) run.running = false;
    if (step.levelUp) {
      try { run.sound(); } catch (e) { /* a sound must never break the overlay */ }
    }
  }

  // Reveal every row at once (skip / reduced motion / no timer available).
  // opts.sound: "once" | "none"
  function revealAll(run, opts) {
    clearRunTimers(run);
    var wasRunning = run.running;
    run.plan.forEach(function (step) {
      var node = run.nodes[step.index];
      if (!node) return;
      if (node.classList) {
        node.classList.remove(PENDING_CLASS);
        node.classList.add(REVEALED_CLASS);
      }
      var expNode = expNodeOf(node);
      if (expNode && step.countTo > 0) expNode.textContent = String(step.countTo);
      if (step.index + 1 > run.revealed) run.revealed = step.index + 1;
    });
    run.running = false;
    if (wasRunning && opts && opts.sound === "once") {
      var anyLevel = run.plan.some(function (s) { return s.levelUp; });
      if (anyLevel) {
        try { run.sound(); } catch (e) { /* ignore */ }
      }
    }
  }

  function start(container, opts) {
    cancel();
    opts = opts || {};
    if (!container || typeof container.querySelectorAll !== "function") return null;
    var nodes = collectNodes(container);
    if (!nodes.length) return null;

    var timers = resolveTimers(opts);
    var run = {
      nodes: nodes,
      plan: planReveal(nodes.map(nodeDescriptor)),
      set: timers ? timers.setTimeout : null,
      clear: timers ? timers.clearTimeout : null,
      timers: [],
      revealed: 0,
      running: true,
      container: container,
      sound: opts.sound || defaultLevelUpSound
    };
    active = run;

    if (!timers || prefersReducedMotion()) {
      revealAll(run, { sound: "once" });
      return run;
    }

    // Follow-up 2026-12-16 (user): every reward row is visible from the first frame — the
    // old pending (opacity: 0) phase is gone, so the card is never blank. Only the EXP
    // count-up and the level_up sound are still tied to timers.
    nodes.forEach(function (node) {
      if (node.classList) {
        node.classList.remove(PENDING_CLASS);
        node.classList.add(REVEALED_CLASS);
      }
    });
    run.plan.forEach(function (step) {
      run.timers.push(run.set(function () { revealRow(run, step); }, step.atMs));
    });
    // Safety net: whatever happens to the tick timers, the card ends on its real numbers.
    var lastStep = run.plan[run.plan.length - 1];
    var watchdogAt = (lastStep ? lastStep.atMs : 0) + REVEAL.countMs + REVEAL.watchdogMs;
    run.timers.push(run.set(function () {
      run.plan.forEach(function (step) {
        var node = run.nodes[step.index];
        var expNode = node ? expNodeOf(node) : null;
        if (expNode && step.countTo > 0) expNode.textContent = String(step.countTo);
      });
    }, watchdogAt));
    return run;
  }

  // Skip the rest of the reveal (the "Continue" press while rows are still appearing).
  function finish() {
    if (!active || !active.running) return false;
    revealAll(active, { sound: "once" });
    return true;
  }

  // Drop the reveal without finishing it (leaving combat, closing the overlay).
  function cancel() {
    var run = active;
    active = null;
    if (!run) return;
    clearRunTimers(run);
    run.running = false;
    run.nodes.forEach(function (node) {
      if (node.classList) node.classList.remove(PENDING_CLASS);
    });
  }

  function isRunning() {
    return !!(active && active.running);
  }

  RPG.UI = RPG.UI || {};
  RPG.UI.VictoryReveal = {
    REVEAL: REVEAL,
    PLAN_ROW_SELECTOR: ROW_SELECTOR,
    EXP_SELECTOR: EXP_SELECTOR,
    PENDING_CLASS: PENDING_CLASS,
    REVEALED_CLASS: REVEALED_CLASS,
    planReveal: planReveal,
    start: start,
    finish: finish,
    cancel: cancel,
    isRunning: isRunning
  };
})((window.RPG = window.RPG || {}));
