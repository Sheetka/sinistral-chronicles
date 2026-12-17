(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E3 layer B (D16) — the run state spine (pure: no DOM, no canvas, no timers).
  // A run is the "Phenomenon" descent: the campaign party is stored in a drawer
  // (run.partySnapshot) and a level-1, no-gear template party plays the run. Every
  // floor boundary snapshots the run party again (run.floorSnapshot) so a refresh
  // resumes the floor instead of a half-resolved fight (E4 owns the floor loop).
  //
  //   run = { version, seed, kind, depth, floor, score, partySnapshot, floorSnapshot, startedAt }
  //
  //   makeSeed()                          new "phenomenon-xxxxxxxx" tag
  //   normalizeRun(raw)                   defensive shape: junk / no seed -> null
  //   getRun(meta) / isRunActive(meta)    read the live run off the save envelope's meta
  //   enter(partyState, meta, seed)       seed RPG.Rand, drawer the campaign party,
  //                                       store meta.runState, return the run party
  //   saveFloor(partyState, meta, prog)   floor-boundary snapshot (+ depth / floor / score)
  //   resume(meta)                        rehydrate the run party + re-seed RPG.Rand
  //   exit(runParty, meta)                restore the campaign party, drop run gear,
  //                                       RPG.Rand.unseed(), meta.runState = null
  //
  // Everything persisted lives in the save envelope's meta block (never inside the
  // party — the party is the thing being swapped). SAVE_SCHEMA stays 3 (D16): every
  // field has a defensive default here + in main.js._applySave.

  var RUN_KIND = "phenomenon";
  var RUN_VERSION = 1;
  var SEED_PREFIX = "phenomenon-";

  function intAtLeast(value, min) {
    var n = Math.floor(Number(value));
    if (!isFinite(n) || n < min) return min;
    return n;
  }

  // A run seed is the opaque tag string the RNG hashes (RPG.Rand.seed accepts a tag).
  function makeSeed() {
    var n = Math.floor(Math.random() * 0xfffffffe) >>> 0;
    return SEED_PREFIX + ("0000000" + n.toString(16)).slice(-8);
  }

  // Defensive shape: a missing / junk run is simply "no run" (null). Every field
  // gets a safe default so an old or hand-edited save can never throw.
  function normalizeRun(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    if (typeof raw.seed !== "string" || !raw.seed) return null;
    return {
      version: RUN_VERSION,
      seed: raw.seed,
      kind: (typeof raw.kind === "string" && raw.kind) ? raw.kind : RUN_KIND,
      depth: intAtLeast(raw.depth, 1),
      floor: intAtLeast(raw.floor, 1),
      score: intAtLeast(raw.score, 0),
      partySnapshot: (raw.partySnapshot && typeof raw.partySnapshot === "object") ? raw.partySnapshot : null,
      floorSnapshot: (raw.floorSnapshot && typeof raw.floorSnapshot === "object") ? raw.floorSnapshot : null,
      startedAt: (typeof raw.startedAt === "number" && isFinite(raw.startedAt)) ? raw.startedAt : 0
    };
  }

  function getRun(meta) {
    return normalizeRun(meta && meta.runState);
  }

  function isRunActive(meta) {
    return !!getRun(meta);
  }

  // Enter a run: drawer the campaign party, swap in the level-1 / no-gear template,
  // seed RPG.Rand with the run seed. Returns the run party (the caller re-points
  // app.partyState + world.partyState), or null when a run is already active / bad args.
  function enter(partyState, meta, seed) {
    if (!meta || typeof meta !== "object") return null;
    if (!partyState || typeof partyState !== "object") return null;
    if (normalizeRun(meta.runState)) return null; // one run at a time — resume it instead
    if (!RPG.Engine.Party || !RPG.Engine.Party.createRunParty) return null;

    var runParty = RPG.Engine.Party.createRunParty();
    if (!runParty) return null;
    var tag = (typeof seed === "string" && seed) ? seed : makeSeed();

    if (RPG.Rand && RPG.Rand.seed) RPG.Rand.seed(tag);
    meta.runState = {
      version: RUN_VERSION,
      seed: tag,
      kind: RUN_KIND,
      depth: 1,
      floor: 1,
      score: 0,
      partySnapshot: RPG.Engine.Party.serialize(partyState),
      floorSnapshot: null,
      startedAt: Date.now()
    };
    return runParty;
  }

  // Floor-boundary snapshot: the run party as it stood when the floor began, so a
  // refresh resumes that floor and never a half-resolved one (E4). `progress` may
  // advance { depth, floor, score } in the same write.
  function saveFloor(partyState, meta, progress) {
    var run = getRun(meta);
    if (!run || !partyState) return null;
    if (progress && typeof progress === "object") {
      if (progress.depth !== undefined) run.depth = intAtLeast(progress.depth, 1);
      if (progress.floor !== undefined) run.floor = intAtLeast(progress.floor, 1);
      if (progress.score !== undefined) run.score = intAtLeast(progress.score, 0);
    }
    if (RPG.Engine.Party && RPG.Engine.Party.serialize) {
      run.floorSnapshot = RPG.Engine.Party.serialize(partyState);
    }
    meta.runState = run;
    return run;
  }

  // Resume an active run (boot / reload): re-seed RPG.Rand with the run seed and
  // rebuild the run party from the floor snapshot (or the fresh template before the
  // first floor boundary). Returns { run, party } or null.
  function resume(meta) {
    var run = getRun(meta);
    if (!run || !RPG.Engine.Party) return null;
    var party = run.floorSnapshot ? RPG.Engine.Party.rehydrate(run.floorSnapshot) : RPG.Engine.Party.createRunParty();
    if (!party) return null;
    if (RPG.Rand && RPG.Rand.seed) RPG.Rand.seed(run.seed);
    meta.runState = run;
    return { run: run, party: party };
  }

  // Leave the run: restore the campaign party from the drawer exactly, drop everything
  // the run party picked up (its gear, bag and gold are discarded), unseed RPG.Rand and
  // clear meta.runState. Returns the restored campaign party, or null when no run is active.
  function exit(runParty, meta) {
    var run = getRun(meta);
    if (!run || !meta || !RPG.Engine.Party) return null;

    var restored = run.partySnapshot
      ? RPG.Engine.Party.rehydrate(run.partySnapshot)
      : RPG.Engine.Party.createInitialPartyState();

    if (runParty && typeof runParty === "object" && runParty !== restored) {
      if (Array.isArray(runParty.inventory)) runParty.inventory.length = 0;
      runParty.bag = {};
      runParty.gold = 0;
      runParty.monsterStable = [];
    }

    if (RPG.Rand && RPG.Rand.unseed) RPG.Rand.unseed();
    meta.runState = null;
    return restored;
  }

  RPG.Engine.RunState = {
    RUN_KIND: RUN_KIND,
    RUN_VERSION: RUN_VERSION,
    SEED_PREFIX: SEED_PREFIX,
    makeSeed: makeSeed,
    normalizeRun: normalizeRun,
    getRun: getRun,
    isRunActive: isRunActive,
    enter: enter,
    saveFloor: saveFloor,
    resume: resume,
    exit: exit
  };
})((window.RPG = window.RPG || {}));
