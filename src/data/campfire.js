(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E52 (S-02 · D184–D185) — the campfire interludes inside the Phenomenon: after floors
  // 3, 6 and 9 the descent pauses at a one-screen rest before the stairs are taken.
  // Pure data + two pure helpers (no DOM, no canvas, no timers):
  //
  //   FLOORS            the floors that end at a campfire
  //   RATIONS           the optional meal: 1 Traveler's Ration -> +35 % max HP / MP, party + companion
  //   BANTER            one 2-line Party Friction exchange per campfire floor
  //   isCampfireFloor(floor)
  //   banterFor(floor)  -> { floor, lines: [{ speaker, text }, { speaker, text }] } or null
  //   eatRation(partyState) -> null | { itemId, name, healed: [{ heroId, name, hp, mp }] }
  //
  // The campfire is free: Continue never costs anything and nothing forces the meal.
  var FLOORS = [3, 6, 9];

  var RATIONS = {
    itemId: "camp_ration",
    hpPct: 0.35,
    mpPct: 0.35
  };

  // Party Institutional Friction — the Foundry, the Choir and the Verdant Canopy arguing through
  // four tired people around one small fire. Two lines each, no more.
  var BANTER = [
    {
      floor: 3,
      lines: [
        { speaker: "Kael", text: "Three floors down and the lamp is still half full. Either Sera waters her oil, or the Phenomenon drinks slower than we do." },
        { speaker: "Halvard", text: "Spare me the accounting. Hand me a ration and tell me the fire is real before I start believing in it." }
      ]
    },
    {
      floor: 6,
      lines: [
        { speaker: "Mirabel", text: "The Choir's ledgers never record a floor below six. Strange how the oil runs cheapest exactly where the records stop." },
        { speaker: "Vesper", text: "The Foundry prints blight alerts the way it prints coin. Sit closer to the flame — you will want the warmth when the price goes up." }
      ]
    },
    {
      floor: 9,
      lines: [
        { speaker: "Halvard", text: "Old Jonah's rations taste like the bottom of a well. I would complain, but the well is listening." },
        { speaker: "Kael", text: "Then eat quiet. Whatever waits below has been counting our footsteps since the Threshold — let it count us fed." }
      ]
    }
  ];

  function intAtLeast(value, min) {
    var n = Math.floor(Number(value));
    if (!isFinite(n) || n < min) return min;
    return n;
  }

  function isCampfireFloor(floor) {
    return FLOORS.indexOf(intAtLeast(floor, 0)) !== -1;
  }

  function banterFor(floor) {
    var f = intAtLeast(floor, 0);
    for (var i = 0; i < BANTER.length; i++) {
      if (BANTER[i].floor === f) {
        var entry = BANTER[i];
        return { floor: entry.floor, lines: entry.lines.slice() };
      }
    }
    return null;
  }

  // Eats one Traveler's Ration: +35 % of max HP and max MP to every active hero and the
  // companion, never above the maximum (and a hero never drops below 1 HP on the way).
  // Returns null when the bag holds no ration — the caller keeps the card open.
  function eatRation(partyState) {
    if (!partyState || !partyState.bag) return null;
    if (!(partyState.bag[RATIONS.itemId] > 0)) return null;
    var Party = RPG.Engine && RPG.Engine.Party;
    if (!Party || !Party.computeHeroStats) return null;

    partyState.bag[RATIONS.itemId] -= 1;
    if (partyState.bag[RATIONS.itemId] <= 0) delete partyState.bag[RATIONS.itemId];

    var healed = [];
    (partyState.activeIds || []).forEach(function (heroId) {
      var hero = partyState.roster && partyState.roster[heroId];
      if (!hero) return;
      var stats = Party.computeHeroStats(hero, partyState);
      var hp = Math.min(stats.maxHp, hero.hp + Math.ceil(stats.maxHp * RATIONS.hpPct));
      var mp = Math.min(stats.maxMp, hero.mp + Math.ceil(stats.maxMp * RATIONS.mpPct));
      healed.push({ heroId: heroId, name: hero.name, hp: hp - hero.hp, mp: mp - hero.mp });
      hero.hp = Math.max(1, hp);
      hero.mp = mp;
    });

    if (partyState.companionMonster && Party.computeMonsterStats) {
      var companion = partyState.companionMonster;
      var compStats = Party.computeMonsterStats(companion);
      var chp = Math.min(compStats.maxHp, companion.hp + Math.ceil(compStats.maxHp * RATIONS.hpPct));
      var cmp = Math.min(compStats.maxMp, companion.mp + Math.ceil(compStats.maxMp * RATIONS.mpPct));
      healed.push({ heroId: companion.uid || "companion", name: companion.name, hp: chp - companion.hp, mp: cmp - companion.mp });
      companion.hp = Math.max(1, chp);
      companion.mp = cmp;
    }

    return { itemId: RATIONS.itemId, name: (RPG.Data.ITEMS && RPG.Data.ITEMS[RATIONS.itemId] && RPG.Data.ITEMS[RATIONS.itemId].name) || "Traveler's Ration", healed: healed };
  }

  RPG.Data.CAMPFIRE = {
    FLOORS: FLOORS.slice(),
    RATIONS: RATIONS,
    BANTER: BANTER,
    subtitle: "A small fire, a little oil, and the dark waiting politely below.",
    rationNote: "One Traveler's Ration feeds the whole party (+35 % HP / MP). Resting is free — Continue never costs anything.",
    isCampfireFloor: isCampfireFloor,
    banterFor: banterFor,
    eatRation: eatRation
  };
})((window.RPG = window.RPG || {}));
