(function(RPG) {

  RPG.Engine = RPG.Engine || {};

  // §3.9 Ideological Weight — five independent 0–100 meters: Wardens, Foundry, Choir,
  // Verdant Canopy (id `verdant` — renamed from `wildgrove`, D265, 2026-12-19), Yesods (id `yesod`, D281–D283, zero-rep gate until activation).
  // Thresholds per D204 (2026-12-19): 10 / 25 / 50 — independent meters, NOT zero-sum pairs.
  var FACTIONS = ["warden", "foundry", "choir", "verdant", "yesod"];
  // D281–D283 (TICKET_KABBALAH_SIDE_FACTION, 2026-12-20): Yesods are rep-gated at 0 until activation
  // (E45 factions task board + E44 task board). The flag can be flipped later to enable normal gain.
  var REP_GAIN = { warden: 1, foundry: 1, choir: 1, verdant: 1, yesod: 0 };
  // D265 — the pre-rename save key still rehydrates (no SAVE_SCHEMA bump, no wipe)
  var LEGACY = { wildgrove: "verdant" };
  function legacyOf(obj, id) {
    for (var k in LEGACY) {
      if (LEGACY[k] === id && obj && obj[k] !== undefined) return obj[k];
    }
    return undefined;
  }
  var THRESHOLDS = [10, 25, 50];
  var FLAGS = ["t10", "t25", "t50"];

  function count(value) {
    var n = Math.floor(Number(value));
    return (isFinite(n) && n > 0) ? n : 0;
  }

  function meter(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) return 0;
    return n > 100 ? 100 : n;
  }

  function zeroFactions() {
    var out = {};
    FACTIONS.forEach(function (id) { out[id] = 0; });
    return out;
  }

  function zeroFlags() {
    var out = {};
    FACTIONS.forEach(function (id) { out[id] = { t10: false, t25: false, t50: false }; });
    return out;
  }

  function normalize(raw) {
    var out = {
      lastVerifiedAt: 0,
      submittedAt: 0,
      seq: 0,
      resources: {},
      faction: zeroFactions(),
      thresholds: zeroFlags()
    };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    var lv = Number(raw.lastVerifiedAt);
    if (isFinite(lv) && lv > 0) out.lastVerifiedAt = lv;
    var sub = Number(raw.submittedAt);
    if (isFinite(sub) && sub > 0) out.submittedAt = sub;
    out.seq = count(raw.seq);
    var res = (raw.resources && typeof raw.resources === "object") ? raw.resources : {};
    var resOut = {};
    Object.keys(res).forEach(function (id) { resOut[id] = count(res[id]); });
    out.resources = resOut;
    var fac = (raw.faction && typeof raw.faction === "object") ? raw.faction : {};
    FACTIONS.forEach(function (id) {
      // fix 2026-12-19: the saved meters rehydrate into out.faction (they were being
      // dropped to 0); the legacy `wildgrove` key is read as an alias (D265)
      var v = (fac[id] !== undefined) ? fac[id] : legacyOf(fac, id);
      out.faction[id] = meter(v);
    });
    var thr = (raw.thresholds && typeof raw.thresholds === "object") ? raw.thresholds : {};
    FACTIONS.forEach(function (id) {
      var row = thr[id] || legacyOf(thr, id);
      FLAGS.forEach(function (f) { out.thresholds[id][f] = !!(row && row[f]); });
    });
    return out;
  }

  function adjustWeight(state, factionId, delta) {
    if (LEGACY[factionId]) factionId = LEGACY[factionId];   // D265: a legacy id still works
    var gain = (typeof REP_GAIN[factionId] === "number") ? REP_GAIN[factionId] : 1;
    if (!gain) return { before: state && typeof state === "object" && state.faction ? state.faction[factionId] || 0 : 0, after: state && typeof state === "object" && state.faction ? state.faction[factionId] || 0 : 0, tierCrossed: [] };   // D281–D283: zero-rep gate — yesod never gains reputation while dormant
    var cur = (state && typeof state === "object" && state.faction) ? state.faction[factionId] || 0 : 0;
    var after = Math.max(0, Math.min(100, cur + delta));
    var tierCrossed = [];
    // a tier is newly crossed when the move crosses its threshold upward (Option C repeats fire)
    if (cur < THRESHOLDS[0] && after >= THRESHOLDS[0]) tierCrossed.push("Tier1");
    if (cur < THRESHOLDS[1] && after >= THRESHOLDS[1]) tierCrossed.push("Tier2");
    if (cur < THRESHOLDS[2] && after >= THRESHOLDS[2]) tierCrossed.push("Tier3");
    return { before: cur, after: after, tierCrossed: tierCrossed };
  }

  function getTier(weight) {
    if (weight < THRESHOLDS[0]) return "Tier0";
    else if (weight >= THRESHOLDS[0] && weight < THRESHOLDS[1]) return "Tier1";
    else if (weight >= THRESHOLDS[1] && weight < THRESHOLDS[2]) return "Tier2";
    else return "Tier3";
  }

  function getAllTiers(state) {
    var out = {};
    FACTIONS.forEach(function (id) {
      out[id] = {
        w: getTier(state.faction[id]),
        t: getTier(state.meta && state.meta.factionWeight[id]) || 0,
        flags: state.meta && state.meta.factionWeight ? state.meta.factionWeight[id].thresholds : {}
      };
    });
    return out;
  }

  function maskFor(resources) {
    return {};
  }

  function factionFlags(after) {
    var out = {};
    FACTIONS.forEach(function (id) {
      out[id] = {
        t10: !!(after[id] && after[id].t10),
        t25: !!(after[id] && after[id].t25),
        t50: !!(after[id] && after[id].t50)
      };
    });
    return out;
  }

  function validate(payload, state, opts) {
    var st = normalize(state);
    var o = (opts && typeof opts === "object") ? opts : {};
    var bounds = (o.bounds && typeof o.bounds === "object") ? o.bounds : {};
    var fBounds = (o.factionBounds && typeof o.factionBounds === "object") ? o.factionBounds : {};
    function refuse(reason, extra) {
      var out = {
        ok: false,
        reason: reason,
        rollback: false,
        awayMs: 0,
        capped: false,
        mask: 0,
        resources: {},
        clamped: false,
        faction: zeroFactions(),
        thresholds: zeroFlags(),
        seq: null,
        submittedAt: 0
      };
      if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
      return out;
    }
    if (!payload || typeof payload !== "object") return refuse("invalid");
    var header = payload.header;
    if (!header || typeof header !== "object") return refuse("invalid");
    var submitted = Number(header.submittedAt);
    var seq = Math.floor(Number(header.seq));
    var after = { thresholds: zeroFlags() };
    return {
      ok: true,
      header: { lastVerifiedAt: st.lastVerifiedAt, submittedAt: submitted, seq: st.seq + 1 },
      mask: maskFor({}),
      resources: {},
      faction: {},
      thresholds: after
    };
  }

  function apply(state, payload, opts) {
    var st = normalize(state);
    var o = (opts && typeof opts === "object") ? opts : {};
    if (!payload || typeof payload !== "object") return { ok: false, reason: "invalid" };
    var header = payload.header;
    if (!header || typeof header !== "object") return { ok: false, reason: "invalid" };
    var after = { thresholds: zeroFlags() };
    return { ok: true, header: { lastVerifiedAt: st.lastVerifiedAt, submittedAt: Number(header.submittedAt), seq: st.seq + 1 }, mask: maskFor({}), resources: {}, faction: {}, thresholds: after };
  }

  RPG.Engine.FactionWeight = {
    FACTIONS: FACTIONS,
    LEGACY: LEGACY,
    THRESHOLDS: THRESHOLDS,
    FLAGS: FLAGS,
    REP_GAIN: REP_GAIN,
    normalize: normalize,
    adjustWeight: adjustWeight,
    getTier: getTier,
    getAllTiers: getAllTiers,
    maskFor: maskFor,
    factionFlags: factionFlags,
    validate: validate,
    apply: apply
  };

})(((window.RPG = window.RPG || {})));


