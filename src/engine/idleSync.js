(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E68 (D207–D209) — "The Canonical Clock": the local half of the idle synchronizer
  // (GENERAL_BIBLE.md §12.1). Pure rules: state in, next state out; `now` is injected;
  // no localStorage, no DOM, no Date.now() inside — a future transport or server wraps
  // the same three calls unchanged (the decoupling ask of the Gemini handoff §10–§12).
  //
  //   build(state, input)             -> payload  (header + bit-masked resource deltas + faction flags)
  //   validate(payload, state, opts)  -> check    (replay / clock / clamp against the offline bound)
  //   apply(state, payload, opts)     -> { ok, reason, state, ... }  (commits, re-anchors or refuses)
  //
  // The canonical clock:  awayMs = clamp(now - lastVerifiedAt, 0, capMs)
  //   negative delta (system clock rolled back, D207) -> 0 ms + re-anchor, never a wipe
  //   forward jump                                    -> clamped at capMs
  //   an accepted payout writes lastVerifiedAt = submittedAt and bumps seq
  //   a payload whose seq does not increase is a replay -> rejected
  //
  // Durable record: envelope.meta.idleSync (SAVE_SCHEMA stays 3 — normalize() gives zeros)
  //   { lastVerifiedAt, submittedAt, seq, resources: { pool: delta }, faction: { id: delta },
  //     thresholds: { factionId: { t25, t50, t75 } } }
  //
  // D209 — every resource pool owns one bit of the 32-bit mask (bit 0 first, room to grow):
  // the doc's pools (Brass Lamp Oil · Sinistral Crystal · Gold · Purified Ash · Blight
  // Distillation · Sheol salvage) followed by the six idle-gathering yields.

  var POOLS = [
    "brass_lamp_oil", "sinistral_crystal", "gold", "purified_ash",
    "blight_distillation", "sheol_salvage",
    "oak_log", "amber_resin", "copper_ore", "rough_gem", "river_trout", "pale_carp"
  ];
  // §3.9 — the five Ideological Weight meters: Wardens, Foundry, Choir, Verdant Canopy,
  // and Yesods (id `yesod`, D281–D283 — zero-rep gate until activation).
  // The fourth faction is Verdant Canopy — id `verdant` (renamed from `wildgrove`, D265, 2026-12-19).
  // Thresholds per D204 (2026-12-19): 10 / 25 / 50 — independent meters, not zero-sum pairs.
  var FACTIONS = ["warden", "foundry", "choir", "verdant", "yesod"];
  var THRESHOLDS = [10, 25, 50];
  var FLAGS = ["t10", "t25", "t50"];
  // D265 — the pre-rename save key still rehydrates (no SAVE_SCHEMA bump, no wipe)
  var LEGACY = { wildgrove: "verdant" };
  function legacyOf(obj, id) {
    for (var k in LEGACY) {
      if (LEGACY[k] === id && obj && obj[k] !== undefined) return obj[k];
    }
    return undefined;
  }
  var DEFAULT_CAP_MS = 8 * 3600 * 1000;

  function count(value) {
    var n = Math.floor(Number(value));
    return (isFinite(n) && n > 0) ? n : 0;
  }

  function meter(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) return 0;
    return n > 100 ? 100 : n;
  }

  function zeroPools() {
    var out = {};
    POOLS.forEach(function (id) { out[id] = 0; });
    return out;
  }

  function zeroFactions() {
    var out = {};
    FACTIONS.forEach(function (id) { out[id] = 0; });
    return out;
  }

  function zeroFlags() {
    // fix 2026-12-19: built off FLAGS — the old literal still said t25 / t50 / t75, so
    // the t10 flag was never initialised and a stray t75 existed (D204 canon is 10 / 25 / 50)
    var out = {};
    FACTIONS.forEach(function (id) {
      out[id] = {};
      FLAGS.forEach(function (f) { out[id][f] = false; });
    });
    return out;
  }

  // Defensive zeros: an old or junk save rehydrates to an empty ledger (SAVE_SCHEMA stays 3).
  function normalize(raw) {
    var out = {
      lastVerifiedAt: 0, submittedAt: 0, seq: 0,
      resources: zeroPools(), faction: zeroFactions(), thresholds: zeroFlags()
    };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    var lv = Number(raw.lastVerifiedAt);
    if (isFinite(lv) && lv > 0) out.lastVerifiedAt = lv;
    var sub = Number(raw.submittedAt);
    if (isFinite(sub) && sub > 0) out.submittedAt = sub;
    out.seq = count(raw.seq);
    var res = (raw.resources && typeof raw.resources === "object") ? raw.resources : {};
    POOLS.forEach(function (id) { out.resources[id] = count(res[id]); });
    var fac = (raw.faction && typeof raw.faction === "object") ? raw.faction : {};
    FACTIONS.forEach(function (id) {
      var v = (fac[id] !== undefined) ? fac[id] : legacyOf(fac, id);   // D265 legacy alias
      out.faction[id] = count(v);
    });
    var thr = (raw.thresholds && typeof raw.thresholds === "object") ? raw.thresholds : {};
    FACTIONS.forEach(function (id) {
      var row = thr[id] || legacyOf(thr, id);
      FLAGS.forEach(function (f) { out.thresholds[id][f] = !!(row && row[f]); });
    });
    return out;
  }

  // The canonical clock (local rule): how much time may accrue between two anchors.
  // -> { awayMs, rawMs, rollback, capped, initial }
  function clockDelta(now, lastVerifiedAt, capMs) {
    var cap = Number(capMs);
    if (!isFinite(cap) || cap < 0) cap = DEFAULT_CAP_MS;
    var t = Number(now);
    var last = Number(lastVerifiedAt);
    if (!isFinite(t)) return { awayMs: 0, rawMs: 0, rollback: false, capped: false, initial: false };
    if (!isFinite(last) || last <= 0) return { awayMs: 0, rawMs: 0, rollback: false, capped: false, initial: true };
    var raw = t - last;
    if (raw < 0) return { awayMs: 0, rawMs: raw, rollback: true, capped: false, initial: false };
    var capped = raw > cap;
    return { awayMs: capped ? cap : raw, rawMs: raw, rollback: false, capped: capped, initial: false };
  }

  // Bit-masked deltas: one bit per pool, bit i = POOLS[i]; 0 = unchanged.
  function maskFor(resources) {
    var mask = 0;
    if (!resources || typeof resources !== "object") return mask;
    POOLS.forEach(function (id, i) { if (count(resources[id]) > 0) mask |= (1 << i); });
    return mask;
  }

  function poolsIn(mask) {
    var m = Math.floor(Number(mask));
    var out = [];
    if (!isFinite(m) || m <= 0) return out;
    POOLS.forEach(function (id, i) { if ((m & (1 << i)) !== 0) out.push(id); });
    return out;
  }

  // The reached 25 / 50 / 75 flags for four meters (derived data — never trusted off the wire).
  function factionFlags(meters) {
    var out = zeroFlags();
    if (!meters || typeof meters !== "object") return out;
    FACTIONS.forEach(function (id) {
      var v = meter(meters[id]);
      THRESHOLDS.forEach(function (t, i) { if (v >= t) out[id][FLAGS[i]] = true; });
    });
    return out;
  }

  // Proposes the payload for one sync: header (seq + 1), the exact delta per pool, the
  // faction deltas (zeros until E64) and the threshold flags after this payload.
  // input: { now, resources: { pool: delta }, faction: { id: delta }, factionWeight: { id: meter } }
  function build(state, input) {
    var st = normalize(state);
    var src = (input && typeof input === "object") ? input : {};
    var now = Number(src.now);
    if (!isFinite(now) || now <= 0) now = st.lastVerifiedAt;
    var proposed = (src.resources && typeof src.resources === "object") ? src.resources : {};
    var resources = zeroPools();
    POOLS.forEach(function (id) { resources[id] = count(proposed[id]); });
    var fIn = (src.faction && typeof src.faction === "object") ? src.faction : {};
    var faction = zeroFactions();
    FACTIONS.forEach(function (id) { faction[id] = count(fIn[id]); });
    var cur = (src.factionWeight && typeof src.factionWeight === "object") ? src.factionWeight : {};
    var after = {};
    FACTIONS.forEach(function (id) { after[id] = meter(cur[id]) + faction[id]; });
    return {
      header: { lastVerifiedAt: st.lastVerifiedAt, submittedAt: now, seq: st.seq + 1 },
      mask: maskFor(resources),
      resources: resources,
      faction: faction,
      thresholds: factionFlags(after)
    };
  }

  // validate(): replay -> rejected; stale header -> rejected; clock rollback -> accrue 0;
  // every resource / faction delta is clamped to the bound the rules allowed.
  // opts: { capMs, bounds: { pool: max }, factionBounds: { id: max }, factionWeight: { id: meter } }
  function validate(payload, state, opts) {
    var st = normalize(state);
    var o = (opts && typeof opts === "object") ? opts : {};
    var bounds = (o.bounds && typeof o.bounds === "object") ? o.bounds : {};
    var fBounds = (o.factionBounds && typeof o.factionBounds === "object") ? o.factionBounds : {};
    function refuse(reason, extra) {
      var out = {
        ok: false, reason: reason, rollback: false, awayMs: 0, capped: false,
        mask: 0, resources: zeroPools(), clamped: false, faction: zeroFactions(),
        thresholds: zeroFlags(), seq: null, submittedAt: 0
      };
      if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
      return out;
    }
    if (!payload || typeof payload !== "object") return refuse("invalid");
    var header = payload.header;
    if (!header || typeof header !== "object") return refuse("invalid");
    var submitted = Number(header.submittedAt);
    var seq = Math.floor(Number(header.seq));
    if (!isFinite(submitted) || submitted <= 0 || !isFinite(seq)) return refuse("invalid");
    var shell = { seq: seq, submittedAt: submitted };
    if (seq <= st.seq) return refuse("replay", shell);
    if (Number(header.lastVerifiedAt) !== st.lastVerifiedAt) return refuse("stale", shell);
    var delta = clockDelta(submitted, st.lastVerifiedAt, o.capMs);
    if (delta.rollback) return refuse("rollback", { seq: seq, submittedAt: submitted, rollback: true });
    var clamped = false;
    var resources = zeroPools();
    POOLS.forEach(function (id) {
      var want = count(payload.resources && payload.resources[id]);
      var bound = count(bounds[id]);
      if (want > bound) { want = bound; clamped = true; }
      resources[id] = want;
    });
    var faction = zeroFactions();
    FACTIONS.forEach(function (id) {
      var want = count(payload.faction && payload.faction[id]);
      var bound = count(fBounds[id]);
      if (want > bound) { want = bound; clamped = true; }
      faction[id] = want;
    });
    var cur = (o.factionWeight && typeof o.factionWeight === "object") ? o.factionWeight : {};
    var after = {};
    FACTIONS.forEach(function (id) { after[id] = meter(cur[id]) + faction[id]; });
    return {
      ok: true, reason: "ok", rollback: false,
      awayMs: delta.awayMs, capped: delta.capped, mask: maskFor(resources),
      resources: resources, clamped: clamped, faction: faction,
      thresholds: factionFlags(after), seq: seq, submittedAt: submitted
    };
  }

  // apply(): commits what validate() accepted (lastVerifiedAt = submittedAt, seq = payload seq,
  // the clamped deltas); quietly re-anchors the clock on a rollback (all deltas 0); hands the
  // state back untouched on a replay / stale / invalid payload.
  function apply(state, payload, opts) {
    var st = normalize(state);
    var check = validate(payload, st, opts);
    var next = normalize(st);
    if (check.ok) {
      next.lastVerifiedAt = check.submittedAt;
      next.submittedAt = check.submittedAt;
      next.seq = check.seq;
      next.resources = check.resources;
      next.faction = check.faction;
      next.thresholds = check.thresholds;
      return {
        ok: true, reason: "ok", rollback: false, state: next,
        resources: check.resources, mask: check.mask, clamped: check.clamped,
        faction: check.faction, thresholds: check.thresholds,
        awayMs: check.awayMs, capped: check.capped
      };
    }
    if (check.reason === "rollback") {
      next.lastVerifiedAt = check.submittedAt;
      next.submittedAt = check.submittedAt;
      next.seq = check.seq;
      next.resources = zeroPools();
      next.faction = zeroFactions();
      next.thresholds = zeroFlags();
      return {
        ok: false, reason: "rollback", rollback: true, state: next,
        resources: next.resources, mask: 0, clamped: false,
        faction: next.faction, thresholds: next.thresholds, awayMs: 0, capped: false
      };
    }
    return {
      ok: false, reason: check.reason, rollback: false, state: next,
      resources: zeroPools(), mask: 0, clamped: false, faction: zeroFactions(),
      thresholds: next.thresholds, awayMs: 0, capped: false
    };
  }

  // Ticket 02 (D285, 2026-12-20) — deposit(): the in-battle half of the ledger. Folds a
  // resource delta ({ poolId: qty }) into the canonical record the way the offline payout
  // does — state in, next state out, normalize() first so an old save grows the full pool
  // map. Unlike apply() it touches no clock / seq: a battle win is not a payout.
  // -> { state, added }  (added carries only the pools that actually moved)
  function deposit(state, resources) {
    var next = normalize(state);
    var added = {};
    POOLS.forEach(function (id) {
      var n = count(resources && resources[id]);
      if (n > 0) {
        next.resources[id] = count(next.resources[id]) + n;
        added[id] = n;
      }
    });
    return { state: next, added: added };
  }

  RPG.Engine.IdleSync = {
    POOLS: POOLS,
    FACTIONS: FACTIONS,
    THRESHOLDS: THRESHOLDS,
    normalize: normalize,
    clockDelta: clockDelta,
    maskFor: maskFor,
    poolsIn: poolsIn,
    factionFlags: factionFlags,
    build: build,
    validate: validate,
    apply: apply,
    deposit: deposit
  };
})((window.RPG = window.RPG || {}));
