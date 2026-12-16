(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E3 — Seeded RNG spine (layer A).
  // Every gameplay roll goes through RPG.Rand so a run seed can replay it later
  // (mulberry32: 32-bit state, one multiply-xor step per next()). Unseeded —
  // the campaign default — delegates straight to Math.random(). State lives in
  // this closure only: it is transient and never persisted (a run re-seeds on
  // entry, see E3 layer B).
  //
  //   RPG.Rand.seed("rift-001")  hash a tag (FNV-1a) to a uint32 state, seeded = true
  //   RPG.Rand.seed(12345)       a finite number is used as the state directly
  //   RPG.Rand.next()            float in [0, 1)
  //   RPG.Rand.int(n)            integer in [0, n)  (0 for a non-positive bound)
  //   RPG.Rand.chance(p)         true with probability p  (chance(0) = false, chance(1) = true)
  //   RPG.Rand.isSeeded()        boolean
  //   RPG.Rand.unseed()          back to the Math.random() fallback
  // Note: next() reads only closure state, so it is safe to pass detached:
  // LS.applyHarvest(..., RPG.Rand.next) / LS.resolveOffline(..., RPG.Rand.next).

  var seeded = false;
  var state = 0;

  function hashTag(tag) {
    var str = tag === null || tag === undefined ? "" : String(tag);
    var h = 2166136261; // FNV-1a 32-bit
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seed(tag) {
    if (typeof tag === "number" && isFinite(tag)) {
      state = tag >>> 0;
    } else {
      state = hashTag(tag);
    }
    if (state === 0) state = 0x9e3779b9; // avoid a degenerate all-zero state
    seeded = true;
    return state;
  }

  function next() {
    if (!seeded) return Math.random();
    state = (state + 0x6d2b79f5) >>> 0;
    var t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function int(n) {
    var bound = Math.floor(Number(n));
    if (!(bound > 0)) return 0;
    return Math.floor(next() * bound);
  }

  function chance(p) {
    return next() < p;
  }

  function isSeeded() {
    return seeded;
  }

  function unseed() {
    seeded = false;
    state = 0;
  }

  RPG.Rand = {
    seed: seed,
    next: next,
    int: int,
    chance: chance,
    isSeeded: isSeeded,
    unseed: unseed
  };
})((window.RPG = window.RPG || {}));
