(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  var gearUidCounter = 1;

  function makeGearInstance(gearId, equippedBy) {
    return {
      uid: "g_" + gearUidCounter++,
      gearId: gearId,
      equippedBy: equippedBy || null
    };
  }

  function computeHeroStats(hero, partyState) {
    var tmpl = RPG.Data.HEROES[hero.id];
    var lvlOffset = hero.level - 1;
    var stats = {
      maxHp: tmpl.baseStats.maxHp + tmpl.growth.maxHp * lvlOffset,
      maxMp: tmpl.baseStats.maxMp + tmpl.growth.maxMp * lvlOffset,
      atk: tmpl.baseStats.atk + tmpl.growth.atk * lvlOffset,
      def: tmpl.baseStats.def + tmpl.growth.def * lvlOffset,
      mag: tmpl.baseStats.mag + tmpl.growth.mag * lvlOffset,
      agi: tmpl.baseStats.agi + tmpl.growth.agi * lvlOffset
    };

    ["weapon", "armor", "accessory"].forEach(function (slot) {
      var uid = hero.equipment[slot];
      if (!uid) return;
      var inst = findGearInstance(partyState, uid);
      if (!inst) return;
      var gear = RPG.Data.GEAR[inst.gearId];
      if (!gear || !gear.stats) return;
      Object.keys(gear.stats).forEach(function (key) {
        stats[key] = (stats[key] || 0) + gear.stats[key];
      });
    });

    return stats;
  }

  function findGearInstance(partyState, uid) {
    for (var i = 0; i < partyState.inventory.length; i++) {
      if (partyState.inventory[i].uid === uid) return partyState.inventory[i];
    }
    return null;
  }

  function getHeroIpSkills(hero, partyState) {
    var list = [];
    ["weapon", "armor", "accessory"].forEach(function (slot) {
      var uid = hero.equipment[slot];
      if (!uid) return;
      var inst = findGearInstance(partyState, uid);
      if (!inst) return;
      var gear = RPG.Data.GEAR[inst.gearId];
      if (!gear || !gear.ipSkillId) return;
      var skill = RPG.Data.SKILLS[gear.ipSkillId];
      if (!skill) return;
      list.push({
        skill: skill,
        gearId: gear.id,
        gearName: gear.name,
        slot: slot
      });
    });
    return list;
  }

  function getHeroMagicSkills(hero) {
    var tmpl = RPG.Data.HEROES[hero.id];
    var list = [];
    tmpl.learnset.forEach(function (entry) {
      if (entry.level <= hero.level) {
        var skill = RPG.Data.SKILLS[entry.skillId];
        if (skill) list.push(skill);
      }
    });
    return list;
  }

  function createInitialPartyState() {
    gearUidCounter = 1;
    var state = {
      roster: {},
      activeIds: ["kael", "lyra", "torin", "vesper"],
      companionMonster: null, // Reserved 5th party slot (4 Heroes + 1 Catchable Monster, unlocked via Catching skill)
      monsterStable: [],
      inventory: [],
      bag: {
        healing_herb: 3,
        mana_tonic: 2,
        camp_ration: 2
      }
    };

    Object.keys(RPG.Data.HEROES).forEach(function (heroId) {
      var tmpl = RPG.Data.HEROES[heroId];
      if (tmpl.starter === false) return;
      var hero = {
        id: heroId,
        name: tmpl.name,
        role: tmpl.role,
        level: 1,
        exp: 0,
        equipment: { weapon: null, armor: null, accessory: null },
        hp: tmpl.baseStats.maxHp,
        mp: tmpl.baseStats.maxMp
      };

      ["weapon", "armor", "accessory"].forEach(function (slot) {
        var gearId = tmpl.defaultGear[slot];
        if (gearId && RPG.Data.GEAR[gearId]) {
          var inst = makeGearInstance(gearId, heroId);
          state.inventory.push(inst);
          hero.equipment[slot] = inst.uid;
        }
      });

      state.roster[heroId] = hero;
    });

    // Add a few spare gear pieces so players can experiment with gear-linked IP skills right away.
    state.inventory.push(makeGearInstance("knights_plate", null));
    state.inventory.push(makeGearInstance("crimson_robe", null));
    state.inventory.push(makeGearInstance("silver_charm", null));
    state.inventory.push(makeGearInstance("lion_crest", null));

    restParty(state);
    return state;
  }

  function restParty(partyState) {
    Object.keys(partyState.roster).forEach(function (heroId) {
      var hero = partyState.roster[heroId];
      var stats = computeHeroStats(hero, partyState);
      hero.hp = stats.maxHp;
      hero.mp = stats.maxMp;
    });
  }

  function equipGear(partyState, heroId, gearUid) {
    var hero = partyState.roster[heroId];
    var inst = findGearInstance(partyState, gearUid);
    if (!hero || !inst) return false;
    var gear = RPG.Data.GEAR[inst.gearId];
    if (!gear) return false;

    // Unequip from previous holder if any.
    if (inst.equippedBy && partyState.roster[inst.equippedBy]) {
      var prevHero = partyState.roster[inst.equippedBy];
      if (prevHero.equipment[gear.slot] === gearUid) {
        prevHero.equipment[gear.slot] = null;
      }
    }

    // Unequip whatever the target hero currently holds in that slot.
    var currentUid = hero.equipment[gear.slot];
    if (currentUid) {
      var currentInst = findGearInstance(partyState, currentUid);
      if (currentInst) currentInst.equippedBy = null;
    }

    hero.equipment[gear.slot] = gearUid;
    inst.equippedBy = heroId;

    var stats = computeHeroStats(hero, partyState);
    hero.hp = Math.min(hero.hp, stats.maxHp);
    hero.mp = Math.min(hero.mp, stats.maxMp);
    return true;
  }

  function unequipSlot(partyState, heroId, slot) {
    var hero = partyState.roster[heroId];
    if (!hero || !hero.equipment[slot]) return false;
    var inst = findGearInstance(partyState, hero.equipment[slot]);
    if (inst) inst.equippedBy = null;
    hero.equipment[slot] = null;
    var stats = computeHeroStats(hero, partyState);
    hero.hp = Math.min(hero.hp, stats.maxHp);
    hero.mp = Math.min(hero.mp, stats.maxMp);
    return true;
  }

  function toggleActiveParty(partyState, heroId) {
    var idx = partyState.activeIds.indexOf(heroId);
    if (idx !== -1) {
      if (partyState.activeIds.length <= 1) return false;
      partyState.activeIds.splice(idx, 1);
      return true;
    }
    if (partyState.activeIds.length >= 4) return false;
    partyState.activeIds.push(heroId);
    return true;
  }

  function addGearToInventory(partyState, gearId) {
    if (!RPG.Data.GEAR[gearId]) return null;
    var inst = makeGearInstance(gearId, null);
    partyState.inventory.push(inst);
    return inst;
  }

  function grantExp(partyState, totalExp) {
    var results = [];
    Object.keys(partyState.roster).forEach(function (heroId) {
      var hero = partyState.roster[heroId];
      var isActive = partyState.activeIds.indexOf(heroId) !== -1;
      var gained = isActive ? totalExp : Math.round(totalExp * 0.5);
      var oldLevel = hero.level;
      var learnedSkills = [];

      hero.exp += gained;
      while (hero.exp >= RPG.Engine.Formulas.expForNextLevel(hero.level)) {
        hero.exp -= RPG.Engine.Formulas.expForNextLevel(hero.level);
        hero.level += 1;
        var tmpl = RPG.Data.HEROES[hero.id];
        tmpl.learnset.forEach(function (entry) {
          if (entry.level === hero.level) {
            var sk = RPG.Data.SKILLS[entry.skillId];
            if (sk) learnedSkills.push(sk.name);
          }
        });
      }

      if (hero.level > oldLevel) {
        var stats = computeHeroStats(hero, partyState);
        hero.hp = stats.maxHp;
        hero.mp = stats.maxMp;
      }

      results.push({
        heroId: heroId,
        name: hero.name,
        isActive: isActive,
        gainedExp: gained,
        oldLevel: oldLevel,
        newLevel: hero.level,
        learnedSkills: learnedSkills
      });
    });
    return results;
  }

  function recruitHero(partyState, heroId, level) {
    var tmpl = RPG.Data.HEROES[heroId];
    if (!tmpl || partyState.roster[heroId]) return null;

    var hero = {
      id: heroId,
      name: tmpl.name,
      role: tmpl.role,
      level: Math.max(1, level || 1),
      exp: 0,
      equipment: { weapon: null, armor: null, accessory: null },
      hp: tmpl.baseStats.maxHp,
      mp: tmpl.baseStats.maxMp
    };

    var newGearNames = [];
    ["weapon", "armor", "accessory"].forEach(function (slot) {
      var gearId = tmpl.defaultGear[slot];
      if (gearId && RPG.Data.GEAR[gearId]) {
        var inst = makeGearInstance(gearId, heroId);
        partyState.inventory.push(inst);
        hero.equipment[slot] = inst.uid;
        newGearNames.push(RPG.Data.GEAR[gearId].name);
      }
    });

    partyState.roster[heroId] = hero;
    var stats = computeHeroStats(hero, partyState);
    hero.hp = stats.maxHp;
    hero.mp = stats.maxMp;

    var addedToActive = false;
    if (partyState.activeIds.length < 4) {
      partyState.activeIds.push(heroId);
      addedToActive = true;
    }

    return {
      hero: hero,
      addedToActive: addedToActive,
      newGearNames: newGearNames,
      ipSkills: getHeroIpSkills(hero, partyState)
    };
  }

  function getRecruitProgress(partyState) {
    var total = 0;
    var recruited = 0;
    Object.keys(RPG.Data.HEROES).forEach(function (hid) {
      var tmpl = RPG.Data.HEROES[hid];
      if (tmpl.starter === false) {
        total += 1;
        if (partyState.roster[hid]) recruited += 1;
      }
    });
    return { recruited: recruited, total: total };
  }

  function addBagItem(partyState, itemId, qty) {
    if (!RPG.Data.ITEMS || !RPG.Data.ITEMS[itemId]) return 0;
    var amount = Math.max(1, qty || 1);
    partyState.bag = partyState.bag || {};
    partyState.bag[itemId] = (partyState.bag[itemId] || 0) + amount;
    return partyState.bag[itemId];
  }

  function useBagItem(partyState, itemId) {
    if (!partyState.bag || !partyState.bag[itemId] || partyState.bag[itemId] <= 0) return null;
    var item = RPG.Data.ITEMS && RPG.Data.ITEMS[itemId];
    if (!item || (!item.healHp && !item.healMp)) return null;

    partyState.bag[itemId] -= 1;
    if (partyState.bag[itemId] <= 0) delete partyState.bag[itemId];

    partyState.activeIds.forEach(function (hid) {
      var hero = partyState.roster[hid];
      if (!hero) return;
      var stats = computeHeroStats(hero, partyState);
      if (item.healHp) hero.hp = Math.min(stats.maxHp, hero.hp + item.healHp);
      if (item.healMp) hero.mp = Math.min(stats.maxMp, hero.mp + item.healMp);
    });
    return item;
  }

  function getBagEntries(partyState) {
    var bag = partyState.bag || {};
    var entries = [];
    Object.keys(bag).forEach(function (itemId) {
      var qty = bag[itemId];
      var def = RPG.Data.ITEMS && RPG.Data.ITEMS[itemId];
      if (qty > 0 && def) {
        entries.push({ item: def, qty: qty });
      }
    });
    return entries;
  }

  RPG.Engine.Party = {
    createInitialPartyState: createInitialPartyState,
    computeHeroStats: computeHeroStats,
    findGearInstance: findGearInstance,
    getHeroIpSkills: getHeroIpSkills,
    getHeroMagicSkills: getHeroMagicSkills,
    restParty: restParty,
    equipGear: equipGear,
    unequipSlot: unequipSlot,
    toggleActiveParty: toggleActiveParty,
    addGearToInventory: addGearToInventory,
    grantExp: grantExp,
    recruitHero: recruitHero,
    getRecruitProgress: getRecruitProgress,
    addBagItem: addBagItem,
    useBagItem: useBagItem,
    getBagEntries: getBagEntries
  };
})((window.RPG = window.RPG || {}));
