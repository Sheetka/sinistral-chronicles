(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E73 "Outward Pressure" (D240 · D241) — overworld wild encounters scale with tile
  // distance from Elcid's door. Pure and headless so smoke can assert it without a
  // world: worldEngine tags the `battle` event with `levelBonus`, main.js hands the
  // bonus to BattleEngine as `opts.encounterBonus`, BattleEngine reads statScale /
  // expScale off the same helper. Instance / roaming-monster fights are never scaled.
  //
  //   distance  = Manhattan tile steps from Elcid's V portal (26, 18)   [D240]
  //   bonus     = +1 enemy level per 8 tiles, capped at +6              [D240, Ticket 42]
  //   statScale = 1 + 0.06 per bonus step (the small per-block scalar)  [D240]
  //   expScale  = 1 + 0.08 per bonus step
  //   plainsRate = 0.12 per step — the `.` wildTiles row                [D241]
  //   (Ticket 52 — the ANCHOR followed the exact 2× map: (13, 9) x2 = (26, 18).)
  var ANCHOR = { tx: 26, ty: 18 };  // OVERWORLD_MAP portals[0] — Elcid Village (V)
  var STEP_TILES = 8;
  var MAX_BONUS = 6;
  var STAT_PER_STEP = 0.06;
  var EXP_PER_STEP = 0.08;
  var PLAINS_RATE = 0.12;

  function distance(tx, ty) {
    var dx = Math.abs((Number(tx) || 0) - ANCHOR.tx);
    var dy = Math.abs((Number(ty) || 0) - ANCHOR.ty);
    return dx + dy;
  }

  function levelBonus(tx, ty) {
    var b = Math.floor(distance(tx, ty) / STEP_TILES);
    if (!(b > 0)) return 0;
    return b > MAX_BONUS ? MAX_BONUS : b;
  }

  function clampBonus(bonus) {
    var n = Math.floor(Number(bonus));
    if (!isFinite(n) || n < 0) return 0;
    return n > MAX_BONUS ? MAX_BONUS : n;
  }

  function statScale(bonus) {
    return 1 + STAT_PER_STEP * clampBonus(bonus);
  }

  function expScale(bonus) {
    return 1 + EXP_PER_STEP * clampBonus(bonus);
  }

  // Scale a stats bag ({ maxHp, maxMp, str, dex, int, armour }) — every key rounded, floor 1.
  function scaleStats(stats, bonus) {
    var s = statScale(bonus);
    var out = {};
    Object.keys(stats || {}).forEach(function (k) {
      var v = Number(stats[k]);
      if (!isFinite(v)) return;
      out[k] = Math.max(1, Math.round(v * s));
    });
    return out;
  }

  RPG.Engine.EncounterScaling = {
    ANCHOR: ANCHOR,
    STEP_TILES: STEP_TILES,
    MAX_BONUS: MAX_BONUS,
    STAT_PER_STEP: STAT_PER_STEP,
    EXP_PER_STEP: EXP_PER_STEP,
    PLAINS_RATE: PLAINS_RATE,
    distance: distance,
    levelBonus: levelBonus,
    statScale: statScale,
    expScale: expScale,
    scaleStats: scaleStats
  };
})((window.RPG = window.RPG || {}));
