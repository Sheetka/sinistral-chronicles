(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E3 layer B (D16) — the run state spine (pure: no DOM, no canvas, no timers).
  // A run is the "Phenomenon" descent: the campaign party is stored in a drawer
  // (run.partySnapshot) and a level-1, no-gear template party plays the run. Every
  // floor boundary snapshots the run party again (run.floorSnapshot) so a refresh
  // resumes the floor instead of a half-resolved fight (E4 owns the floor loop).
  //
  //   run = { version, seed, kind, depth, floor, score, partySnapshot, floorSnapshot, startedAt, carryIp }
  //
  //   makeSeed()                          new "phenomenon-xxxxxxxx" tag
  //   normalizeRun(raw)                   defensive shape: junk / no seed -> null
  //   getRun(meta) / isRunActive(meta)    read the live run off the save envelope's meta
  //   enter(partyState, meta, seed)       seed RPG.Rand, drawer the campaign party,
  //                                       store meta.runState, return the run party
  //   saveFloor(partyState, meta, prog)   floor-boundary snapshot (+ depth / floor / score)
  //   setCarryIp(meta, ipMap)             E52 (M-04): ending hero IP -> the next encounter
  //   clearCarryIp(meta)                  drop the carry on descent / new run
  //   resume(meta)                        rehydrate the run party + re-seed RPG.Rand
  //   exit(runParty, meta)                restore the campaign party, drop run gear,
  //                                       RPG.Rand.unseed(), meta.runState = null
  //
  // Everything persisted lives in the save envelope's meta block (never inside the
  // party — the party is the thing being swapped). SAVE_SCHEMA stays 3 (D16): every
  // field has a defensive default here + in main.js._applySave.

  var RUN_KIND = "phenomenon";
  var RUN_VERSION = 1;
  var GEN_RULES_VERSION = 1; // T0152 — per-generator rules-version constant (mapGen)
  var PHENOMENON_VERSION = 1; // E5 — meta.phenomenon shape version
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

  // E52 (M-04) — the ending-IP map carried between fights on the same floor:
  // { [heroId]: ip }. Junk / missing -> null (no carry). Cleared per floor / new run.
  function normalizeCarryIp(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    var out = {};
    var any = false;
    var canon = (RPG.Data && RPG.Data.canonHeroId) ? RPG.Data.canonHeroId : function (id) { return id; };
    Object.keys(raw).forEach(function (heroId) {
      var n = Math.floor(Number(raw[heroId]));
      if (!isFinite(n) || n < 0) return;
      out[String(canon(String(heroId)))] = Math.min(100, n); // T0116: legacy ids carry forward
      any = true;
    });
    return any ? out : null;
  }

  // Defensive shape: a missing / junk run is simply "no run" (null). Every field
  // gets a safe default so an old or hand-edited save can never throw.
  function normalizeRun(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    if (typeof raw.seed !== "string" || !raw.seed) return null;
    return {
      version: RUN_VERSION,
      seed: raw.seed,
      genRulesVersion: (typeof raw.genRulesVersion === "number" && isFinite(raw.genRulesVersion) && raw.genRulesVersion >= 0) ? raw.genRulesVersion : GEN_RULES_VERSION,
      kind: (typeof raw.kind === "string" && raw.kind) ? raw.kind : RUN_KIND,
      depth: intAtLeast(raw.depth, 1),
      floor: intAtLeast(raw.floor, 1),
      score: intAtLeast(raw.score, 0),
      partySnapshot: (raw.partySnapshot && typeof raw.partySnapshot === "object") ? raw.partySnapshot : null,
      floorSnapshot: (raw.floorSnapshot && typeof raw.floorSnapshot === "object") ? raw.floorSnapshot : null,
      startedAt: (typeof raw.startedAt === "number" && isFinite(raw.startedAt)) ? raw.startedAt : 0,
      carryIp: normalizeCarryIp(raw.carryIp)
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
      genRulesVersion: GEN_RULES_VERSION,
      kind: RUN_KIND,
      depth: 1,
      floor: 1,
      score: 0,
      partySnapshot: RPG.Engine.Party.serialize(partyState),
      floorSnapshot: null,
      startedAt: Date.now(),
      carryIp: null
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

  // E52 (M-04) — the IP heroes leave a battle with: stored on the run, read by the next
  // encounter on the same floor (main.js -> BattleEngine.carryIpFrom), cleared on descent.
  function setCarryIp(meta, ipMap) {
    var run = getRun(meta);
    if (!run) return null;
    run.carryIp = normalizeCarryIp(ipMap);
    meta.runState = run;
    return run.carryIp;
  }

  function clearCarryIp(meta) {
    var run = getRun(meta);
    if (!run) return null;
    run.carryIp = null;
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
      // E5: trophies unlocked during the run ride the run party — merge them into the
      // campaign party here (the trophy list is durable, so it survives the party swap).
      if (Array.isArray(runParty.achievements) && runParty.achievements.length) {
        if (!Array.isArray(restored.achievements)) restored.achievements = [];
        runParty.achievements.forEach(function (id) {
          if (restored.achievements.indexOf(id) === -1) restored.achievements.push(id);
        });
      }
      if (Array.isArray(runParty.inventory)) runParty.inventory.length = 0;
      runParty.bag = {};
      runParty.gold = 0;
      runParty.monsterStable = [];
    }

    if (RPG.Rand && RPG.Rand.unseed) RPG.Rand.unseed();
    meta.runState = null;
    return restored;
  }

  // --- E5: the Phenomenon records + scoring -------------------------------------------
  // meta.phenomenon lives beside meta.runState (top level of the save envelope's meta) so
  // it survives the party swap. Every field has a defensive default (SAVE_SCHEMA stays 3).
  //
  //   runs                runs started
  //   bestScore / bestSeed  the all-time banked best + the seed that scored it
  //   bestFloor           deepest floor reached
  //   totalFloorsCleared  cleared floors across every run
  //   blueFound           { "d1f2_blue": true } — Blue chests already carried home
  //   personalBests       { [seed]: banked score } — one personal best per seed (D4)

  function defaultPhenomenon() {
    return {
      version: PHENOMENON_VERSION,
      runs: 0,
      bestScore: 0,
      bestSeed: "",
      bestFloor: 0,
      totalFloorsCleared: 0,
      blueFound: {},
      personalBests: {}
    };
  }

  function normalizePhenomenon(raw) {
    var out = defaultPhenomenon();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    out.runs = intAtLeast(raw.runs, 0);
    out.bestScore = intAtLeast(raw.bestScore, 0);
    out.bestSeed = typeof raw.bestSeed === "string" ? raw.bestSeed : "";
    out.bestFloor = intAtLeast(raw.bestFloor, 0);
    out.totalFloorsCleared = intAtLeast(raw.totalFloorsCleared, 0);
    if (raw.blueFound && typeof raw.blueFound === "object" && !Array.isArray(raw.blueFound)) {
      Object.keys(raw.blueFound).forEach(function (key) {
        if (raw.blueFound[key]) out.blueFound[String(key)] = true;
      });
    }
    if (raw.personalBests && typeof raw.personalBests === "object" && !Array.isArray(raw.personalBests)) {
      Object.keys(raw.personalBests).forEach(function (seed) {
        var n = Math.floor(Number(raw.personalBests[seed]));
        if (isFinite(n) && n > 0) out.personalBests[String(seed)] = n;
      });
    }
    return out;
  }

  // Adds to the active run's score (the roadmap formula: floors cleared + chests + turns,
  // the numbers live in RPG.Data.CAVE_TABLES.score). Returns the new score, or -1 without a run.
  function addScore(meta, amount) {
    var run = getRun(meta);
    if (!run) return -1;
    var add = Math.floor(Number(amount));
    if (!isFinite(add) || add <= 0) return run.score;
    run.score = intAtLeast(run.score + add, 0);
    meta.runState = run;
    return run.score;
  }

  // Banks a finished run. result = { outcome: "escaped"|"fell"|"conquered", floorsCleared, floor }.
  // Writes meta.phenomenon (all-time best, per-seed personal best, deepest floor, floors
  // cleared) and returns the end-of-run summary the UI card renders.
  function recordResult(meta, result) {
    if (!meta || typeof meta !== "object") return null;
    var run = getRun(meta);
    if (!run) return null;
    var res = (result && typeof result === "object") ? result : {};
    var score = intAtLeast(run.score, 0);
    var floorsCleared = intAtLeast(res.floorsCleared, 0);
    var floorReached = Math.max(intAtLeast(res.floor, 1), run.floor);
    var ph = normalizePhenomenon(meta.phenomenon);
    ph.totalFloorsCleared += floorsCleared;
    if (floorReached > ph.bestFloor) ph.bestFloor = floorReached;
    var newBest = score > ph.bestScore;
    if (newBest) {
      ph.bestScore = score;
      ph.bestSeed = run.seed;
    }
    var prevSeedBest = ph.personalBests[run.seed] || 0;
    var newSeedBest = score > prevSeedBest;
    if (newSeedBest) ph.personalBests[run.seed] = score;
    meta.phenomenon = ph;
    return {
      outcome: (typeof res.outcome === "string" && res.outcome) ? res.outcome : "escaped",
      seed: run.seed,
      score: score,
      floorsCleared: floorsCleared,
      floorReached: floorReached,
      best: ph.bestScore,
      bestSeed: ph.bestSeed,
      newBest: newBest,
      seedBest: ph.personalBests[run.seed] || 0,
      newSeedBest: newSeedBest
    };
  }

  // E5 — Blue treasures: scan the run party's gear + bag for the blue loot ids (the Blue and
  // Red pools never overlap, so this is exact). Returns { gear: [gearId], items: [itemId] }.
  function extractTreasures(runParty, ids) {
    var out = { gear: [], items: [] };
    if (!runParty || !Array.isArray(ids) || !ids.length) return out;
    var wanted = {};
    ids.forEach(function (id) { wanted[id] = true; });
    (runParty.inventory || []).forEach(function (inst) {
      if (inst && inst.gearId && wanted[inst.gearId] && out.gear.indexOf(inst.gearId) === -1) out.gear.push(inst.gearId);
    });
    var bag = runParty.bag || {};
    Object.keys(bag).forEach(function (id) {
      if (wanted[id] && bag[id] > 0 && out.items.indexOf(id) === -1) out.items.push(id);
    });
    return out;
  }

  // Puts the carried-out treasures into the campaign party (after exit() restored it).
  // Returns { gear, items } = how many pieces went in.
  function grantTreasures(partyState, haul) {
    var out = { gear: 0, items: 0 };
    if (!partyState || !haul || !RPG.Engine.Party) return out;
    var Party = RPG.Engine.Party;
    (haul.gear || []).forEach(function (id) {
      if (Party.addGearToInventory(partyState, id)) out.gear += 1;
    });
    (haul.items || []).forEach(function (id) {
      if (Party.addBagItem(partyState, id, 1)) out.items += 1;
    });
    return out;
  }

  // E5/D4 — a shareable seed + score code, no backend: "SCORE-<short seed>-<score>".
  // A run seed is "phenomenon-<hex>", the short tag is everything after the prefix.
  function makeShareCode(seed, score) {
    var s = (typeof seed === "string" && seed) ? seed : "";
    var shortTag = s.indexOf(SEED_PREFIX) === 0 ? s.slice(SEED_PREFIX.length) : s;
    var n = intAtLeast(score, 0);
    return "SCORE-" + shortTag + "-" + n;
  }

  // Parses a share code back to { seed, score } — anything malformed is null, never a throw.
  function parseShareCode(code) {
    if (typeof code !== "string") return null;
    var m = /^SCORE-([A-Za-z0-9][A-Za-z0-9_-]*)-(\d{1,9})$/.exec(code.trim());
    if (!m) return null;
    var seed = m[1].indexOf(SEED_PREFIX) === 0 ? m[1] : (SEED_PREFIX + m[1]);
    return { seed: seed, score: intAtLeast(m[2], 0) };
  }

  RPG.Engine.RunState = {
    RUN_KIND: RUN_KIND,
    RUN_VERSION: RUN_VERSION,
    GEN_RULES_VERSION: GEN_RULES_VERSION,
    SEED_PREFIX: SEED_PREFIX,
    makeSeed: makeSeed,
    normalizeRun: normalizeRun,
    getRun: getRun,
    isRunActive: isRunActive,
    enter: enter,
    saveFloor: saveFloor,
    // E52 (M-04) — the cross-fight IP carryover inside a run
    normalizeCarryIp: normalizeCarryIp,
    setCarryIp: setCarryIp,
    clearCarryIp: clearCarryIp,
    resume: resume,
    exit: exit,
    // E5 — Phenomenon records, scoring, Blue treasures and the share code
    PHENOMENON_VERSION: PHENOMENON_VERSION,
    defaultPhenomenon: defaultPhenomenon,
    normalizePhenomenon: normalizePhenomenon,
    addScore: addScore,
    recordResult: recordResult,
    extractTreasures: extractTreasures,
    grantTreasures: grantTreasures,
    makeShareCode: makeShareCode,
    parseShareCode: parseShareCode
  };
})((window.RPG = window.RPG || {}));
