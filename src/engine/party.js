(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  if (!RPG.DebugFlags) RPG.DebugFlags = {};
  RPG.DebugFlags.devStarterGear =
    RPG.DebugFlags.devStarterGear !== undefined ? RPG.DebugFlags.devStarterGear : false; // T0178 DEV mode flag (set true to roll random starter gear; Dev Tools toggle owns this)

  var gearUidCounter = 1;
  var monsterUidCounter = 1;

  function makeGearInstance(gearId, equippedBy) {
    return {
      uid: "g_" + gearUidCounter++,
      gearId: gearId,
      equippedBy: equippedBy || null,
      // E38 (D169, SAVE_SCHEMA 4): the temper level — 0 = untempered, 1 = +1, 2 = +2.
      level: 0
    };
  }

  // Single hero-template lookup: lore heroes resolve via RPG.Data.HEROES,
  // created avatars via their own hero.template (see RPG.Engine.Avatar).
  function heroTemplate(hero) {
    if (!hero) return null;
    if (RPG.Engine.Avatar && RPG.Engine.Avatar.getHeroTemplate) {
      var templ = RPG.Engine.Avatar.getHeroTemplate(hero);
      if (templ) return templ;
    }
    return (RPG.Data.HEROES && RPG.Data.HEROES[hero.id]) || hero.template || null;
  }

  // T0113 — the attribute layer. Primary: str / dex / int. Secondary: crit (%),
  // armour, res (%), block (%), dodge (%), parry (%). A legacy created-avatar
  // template in an old save still carries atk/agi/mag/def -> each read falls back
  // (str ?? atk, dex ?? agi, int ?? mag, armour ?? def) so SAVE_SCHEMA stays 4.
  function statRead(obj, key, legacyKey) {
    if (!obj) return 0;
    if (typeof obj[key] === "number") return obj[key];
    if (typeof obj[legacyKey] === "number") return obj[legacyKey];
    return 0;
  }

  function computeHeroStats(hero, partyState) {
    var tmpl = heroTemplate(hero);
    if (!tmpl) {
      return { maxHp: 1, maxMp: 0, str: 1, dex: 1, int: 1, armour: 1, crit: 8, block: 0, dodge: 0, parry: 0, res: 0 };
    }
    var lvlOffset = hero.level - 1;
    var b = tmpl.baseStats, g = tmpl.growth;
    var stats = {
      maxHp: b.maxHp + g.maxHp * lvlOffset,
      maxMp: b.maxMp + g.maxMp * lvlOffset,
      str: statRead(b, "str", "atk") + statRead(g, "str", "atk") * lvlOffset,
      dex: statRead(b, "dex", "agi") + statRead(g, "dex", "agi") * lvlOffset,
      int: statRead(b, "int", "mag") + statRead(g, "int", "mag") * lvlOffset,
      armour: statRead(b, "armour", "def") + statRead(g, "armour", "def") * lvlOffset,
      // Secondary attributes: heroes carry crit (base 8 %) + the gear-granted ones.
      crit: 8,
      block: 0,
      dodge: 0,
      parry: 0,
      res: 0
    };

    ["weapon", "armor", "accessory"].forEach(function (slot) {
      var uid = hero.equipment[slot];
      if (!uid) return;
      var inst = findGearInstance(partyState, uid);
      if (!inst) return;
      var gear = RPG.Data.GEAR[inst.gearId];
      if (!gear || !gear.stats) return;
      // E38 (D169): a tempered instance (+1 / +2) adds its UPGRADE_PCT to every base stat.
      var C = RPG.Engine.Crafting;
      var temperLevel = (C && C.levelOf) ? C.levelOf(inst) : 0;
      var gearStats = (temperLevel > 0 && C && C.gearStats) ? C.gearStats(gear, temperLevel) : gear.stats;
      Object.keys(gearStats).forEach(function (key) {
        stats[key] = (stats[key] || 0) + gearStats[key];
      });
    });

    // E13 (D149): the talent tree's Fighter / Mystic nodes scale the hero's stats (a
    // party-wide boost). No talents -> every number stays exactly as computed above.
    if (RPG.Engine.TalentTree && partyState) {
      stats = RPG.Engine.TalentTree.applyStatBoosts(stats, partyState);
    }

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
    // E13 (D149): the talent tree's ability nodes (Fighter · Mystic capstones) lend their IP
    // skill to every hero — they sit beside the gear-linked ones in the IP list.
    if (partyState && RPG.Engine.TalentTree && RPG.Engine.TalentTree.abilitySkillIds) {
      RPG.Engine.TalentTree.abilitySkillIds(partyState).forEach(function (skillId) {
        var treeSkill = RPG.Data.SKILLS[skillId];
        if (!treeSkill) return;
        list.push({ skill: treeSkill, gearId: null, gearName: "Scar", slot: "talent" });
      });
    }
    return list;
  }

  function getHeroMagicSkills(hero) {
    var tmpl = heroTemplate(hero);
    var list = [];
    if (!tmpl || !tmpl.learnset) return list;
    tmpl.learnset.forEach(function (entry) {
      if (entry.level <= hero.level) {
        var skill = RPG.Data.SKILLS[entry.skillId];
        if (skill) list.push(skill);
      }
    });
    return list;
  }

  // ---------------------------------------------------------------------------
  // COMPANION MONSTERS (5th party slot + stable)
  // ---------------------------------------------------------------------------

  function getMonsterSpecies(monster) {
    if (!monster) return null;
    return (RPG.Data.MONSTERS && RPG.Data.MONSTERS[monster.monsterId]) || null;
  }

  function getMonsterTuning() {
    return RPG.Data.MONSTER_TUNING || {};
  }

  function getStableCap() {
    return getMonsterTuning().stableCap || 12;
  }

  function computeMonsterStats(monster) {
    var species = getMonsterSpecies(monster);
    if (!species) return { maxHp: 1, maxMp: 0, str: 1, dex: 1, int: 1, armour: 1 };
    var lvlOffset = Math.max(0, monster.level - 1);
    var b = species.baseStats, g = species.growth;
    return {
      maxHp: Math.round(b.maxHp + g.maxHp * lvlOffset),
      maxMp: Math.round(b.maxMp + g.maxMp * lvlOffset),
      str: Math.round(statRead(b, "str", "atk") + statRead(g, "str", "atk") * lvlOffset),
      dex: Math.round(statRead(b, "dex", "agi") + statRead(g, "dex", "agi") * lvlOffset),
      int: Math.round(statRead(b, "int", "mag") + statRead(g, "int", "mag") * lvlOffset),
      armour: Math.round(statRead(b, "armour", "def") + statRead(g, "armour", "def") * lvlOffset)
    };
  }

  function getMonsterSkills(monster) {
    var species = getMonsterSpecies(monster);
    if (!species || !species.learnset) return [];
    var list = [];
    species.learnset.forEach(function (entry) {
      if (entry.level <= monster.level) {
        var skill = RPG.Data.SKILLS[entry.skillId];
        if (skill) list.push(skill);
      }
    });
    return list;
  }

  // E15 (D21): companion auto-battle stance. Stored on the companion instance itself, so it
  // rides along with party.serialize/rehydrate; unknown or missing values fall back to the default.
  function normalizeCompanionStance(stanceId) {
    var list = RPG.Data.COMPANION_STANCES || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === stanceId) return list[i].id;
    }
    return list.length > 0 ? list[0].id : "aggressive";
  }

  function getCompanionStance(monster) {
    return normalizeCompanionStance(monster && monster.stance);
  }

  function setCompanionStance(monster, stanceId) {
    if (!monster) return false;
    monster.stance = normalizeCompanionStance(stanceId);
    return true;
  }

  function createMonsterInstance(monsterId, level, origin) {
    var species = RPG.Data.MONSTERS && RPG.Data.MONSTERS[monsterId];
    if (!species) return null;
    var startLevel = getMonsterTuning().catchStartLevel || 1;
    var lvl = Math.max(1, level || startLevel);
    var monster = {
      uid: "m_" + monsterUidCounter++,
      monsterId: monsterId,
      name: species.name,
      level: lvl,
      exp: 0,
      hp: 0,
      mp: 0,
      origin: origin || "wild",
      caughtLevel: lvl,
      stance: normalizeCompanionStance(null)
    };
    var stats = computeMonsterStats(monster);
    monster.hp = stats.maxHp;
    monster.mp = stats.maxMp;
    return monster;
  }

  // Adds a freshly caught monster to the party.
  // Returns { ok, monster, species, becameCompanion, reason, message }.
  function catchMonster(partyState, monsterId, opts) {
    var species = RPG.Data.MONSTERS && RPG.Data.MONSTERS[monsterId];
    if (!species) return { ok: false, reason: "unknown_monster", message: "Unknown monster." };
    if (species.catchable === false) {
      return { ok: false, reason: "uncatchable", message: species.uncatchableReason || "It cannot be caught." };
    }
    partyState.monsterStable = partyState.monsterStable || [];
    if (partyState.monsterStable.length >= getStableCap()) {
      return { ok: false, reason: "stable_full", message: "The monster stable is full (" + getStableCap() + "/" + getStableCap() + ")." };
    }

    // F-12 (Ticket 02, 2026-12-20): a caught monster joins one level under the enemy it was
    // caught from — max(1, enemy.level - 1) — instead of the old flat Lv 1. `opts.caughtLevel`
    // is the enemy's level (battleEngine hands target.level in); without it (direct calls,
    // older tests) the catch still starts at MONSTER_TUNING.catchStartLevel.
    var hinted = (opts && typeof opts.caughtLevel === "number" && isFinite(opts.caughtLevel)) ? Math.floor(opts.caughtLevel) : null;
    var joinLevel = hinted !== null ? Math.max(1, hinted - 1) : (getMonsterTuning().catchStartLevel || 1);
    var monster = createMonsterInstance(monsterId, joinLevel, "caught");
    if (!monster) return { ok: false, reason: "unknown_monster", message: "Unknown monster." };
    if (hinted !== null) monster.caughtLevel = hinted;

    var becameCompanion = false;
    if (!partyState.companionMonster) {
      partyState.companionMonster = monster;
      becameCompanion = true;
    } else {
      partyState.monsterStable.push(monster);
    }
    return { ok: true, monster: monster, species: species, becameCompanion: becameCompanion };
  }

  // Swaps a stable monster into the companion slot (the old companion goes to the stable).
  function setCompanionMonster(partyState, uid) {
    if (!uid) return false;
    var current = partyState.companionMonster;
    if (current && current.uid === uid) return true;
    partyState.monsterStable = partyState.monsterStable || [];
    var idx = -1;
    for (var i = 0; i < partyState.monsterStable.length; i++) {
      if (partyState.monsterStable[i].uid === uid) { idx = i; break; }
    }
    if (idx === -1) return false;
    var next = partyState.monsterStable[idx];
    partyState.monsterStable.splice(idx, 1);
    if (current) partyState.monsterStable.push(current);
    partyState.companionMonster = next;
    return true;
  }

  // T0125: releases a stable monster back to the wild (cannot release the active companion).
  function releaseMonster(partyState, uid) {
    if (!uid) return false;
    if (partyState.companionMonster && partyState.companionMonster.uid === uid) return false;
    partyState.monsterStable = partyState.monsterStable || [];
    for (var ri = 0; ri < partyState.monsterStable.length; ri++) {
      if (partyState.monsterStable[ri] && partyState.monsterStable[ri].uid === uid) {
        partyState.monsterStable.splice(ri, 1);
        return true;
      }
    }
    return false;
  }

  // Grants EXP to a single monster and resolves level-ups (reuses the shared level curve).
  function applyMonsterExp(monster, gained) {
    if (!monster || !gained || gained <= 0) return null;
    var species = getMonsterSpecies(monster);
    var oldLevel = monster.level;
    var learnedSkills = [];
    monster.exp += gained;
    while (monster.exp >= RPG.Engine.Formulas.expForNextLevel(monster.level)) {
      monster.exp -= RPG.Engine.Formulas.expForNextLevel(monster.level);
      monster.level += 1;
      if (species && species.learnset) {
        species.learnset.forEach(function (entry) {
          if (entry.level === monster.level) {
            var sk = RPG.Data.SKILLS[entry.skillId];
            if (sk) learnedSkills.push(sk.name);
          }
        });
      }
    }
    if (monster.level > oldLevel) {
      var stats = computeMonsterStats(monster);
      monster.hp = stats.maxHp;
      monster.mp = stats.maxMp;
    }
    return {
      uid: monster.uid,
      monsterId: monster.monsterId,
      name: monster.name,
      gainedExp: gained,
      oldLevel: oldLevel,
      newLevel: monster.level,
      learnedSkills: learnedSkills
    };
  }

  // E36 (D151, SAVE_SCHEMA 3): the durable running totals for the Trophies of Alefia goals.
  // achievements.js owns the shape + defaults; this thin forwarder keeps every fresh party
  // (campaign · endgame · run) on the same list even if the engine script loads later.
  function defaultPartyStats() {
    if (RPG.Engine.Achievements && RPG.Engine.Achievements.defaultStats) {
      return RPG.Engine.Achievements.defaultStats();
    }
    return {
      kills: 0, catches: 0, steps: 0, playtime: 0, goldEarned: 0, chestsOpened: 0,
      heroesCreated: 0, revives: 0, campfires: 0, flawlessFloors: 0, weakHits: 0, absorbSeen: 0,
      staggers: 0, heaviesBroken: 0, companionWeakHits: 0, idlePayouts: 0,
      // E38 (D151 scan): the forge counters — items crafted, tempers paid, recipe ids cooked.
      crafted: 0, gearUpgrades: 0, recipesCrafted: [],
      speciesKilled: {}, areasVisited: []
    };
  }

  function createInitialPartyState() {
    gearUidCounter = 1;
    monsterUidCounter = 1;
    var state = {
      roster: {},
      activeIds: ["kael", "mirabel", "halvard", "vesper"],
      leaderId: "kael",     // D15: Character 1 = leader = activeIds[0]. The campaign is locked to Kael.
      leaderLocked: true,   // endgame parties are created unlocked (see createEndgameParty)
      companionMonster: null, // 5th party slot: 4 Heroes + 1 Companion Monster (starter Wayay is assigned below)
      monsterStable: [],      // Caught monsters waiting outside the 5th slot (see MONSTER_TUNING.stableCap)
      inventory: [],
      gold: 0,                // E26 (D41): vendor currency — a plain integer, old saves default to 0
      // E36 (D151, SAVE_SCHEMA 3): durable running totals for the Trophies of Alefia goals.
      // A new game starts empty (D154); achievements.js owns the shape + defaults.
      stats: defaultPartyStats(),
      achievements: [],       // E36 (D152): unlocked trophy ids — 1 skill-tree point each
      talents: [],            // E13 (D149): owned talent-tree node ids — party-wide
      // E56 (S-03): earned enemy-affinity facts (engine/bestiary.js owns the shape).
      bestiary: {},
      bag: {
        healing_herb: 3,
        mana_tonic: 2,
        camp_ration: 2
      },
      bagOrder: ["healing_herb", "mana_tonic", "camp_ration"]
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

    // Starter companion: Wayay always joins the party alongside the four heroes.
    state.companionMonster = createMonsterInstance("wayay", 1, "starter");

    // T0178: when the DEV flag is on, roll random matching gear (per hero).
    devStarterGearApply(state);
    restParty(state);
    return state;
  }

  // E10b — a created avatar (RPG.Engine.Avatar.createAvatar) joins the party as Character 1:
  //   · D-E10b-1: it REPLACES the current Character 1 (the old leader leaves the roster;
  //     the gear it wore stays in the inventory, unequipped) — rebuildable at any time.
  //   · D-E10b-2: the archetype's starter kit (template.defaultGear = the mirror hero's kit)
  //     is added to the inventory and equipped on the new hero.
  //   · leaderLocked is left untouched: an endgame party stays unlocked (campaign is locked,
  //     so joinCreatedHero() refuses a locked party and the campaign leader stays Kael).
  // Returns { hero, replacedHeroId, newGearNames, ipSkills } or null when refused.
  function joinCreatedHero(partyState, hero, opts) {
    if (!partyState || !hero || !hero.id) return null;
    if (isLeaderLocked(partyState)) return null;
    var roster = partyState.roster || (partyState.roster = {});
    if (roster[hero.id]) return null; // id collision — the caller picks a fresh id (Avatar.freshAvatarId)
    var tmpl = heroTemplate(hero);
    if (!tmpl) return null;

    var activeIds = Array.isArray(partyState.activeIds) ? partyState.activeIds : (partyState.activeIds = []);
    var oldLeaderId = activeIds.length > 0 ? activeIds[0] : (partyState.leaderId || null);
    var replacedHeroId = null;
    if (oldLeaderId && roster[oldLeaderId] && oldLeaderId !== hero.id) {
      replacedHeroId = oldLeaderId;
      // The outgoing hero's gear stays in the inventory — it is unequipped, never deleted.
      ["weapon", "armor", "accessory"].forEach(function (slot) {
        var uid = roster[oldLeaderId].equipment && roster[oldLeaderId].equipment[slot];
        if (!uid) return;
        var inst = findGearInstance(partyState, uid);
        if (inst && inst.equippedBy === oldLeaderId) inst.equippedBy = null;
      });
      delete roster[oldLeaderId];
    }

    partyState.inventory = Array.isArray(partyState.inventory) ? partyState.inventory : [];
    hero.equipment = hero.equipment || { weapon: null, armor: null, accessory: null };

    // D-E10b-2 — the starter kit: add the instances to the inventory and equip them.
    var newGearNames = [];
    var starter = tmpl.defaultGear || {};
    ["weapon", "armor", "accessory"].forEach(function (slot) {
      var gearId = starter[slot];
      if (!gearId || !RPG.Data.GEAR || !RPG.Data.GEAR[gearId]) return;
      var inst = makeGearInstance(gearId, hero.id);
      partyState.inventory.push(inst);
      hero.equipment[slot] = inst.uid;
      newGearNames.push(RPG.Data.GEAR[gearId].name);
    });

    partyState.activeIds = activeIds.filter(function (id) { return id !== replacedHeroId && id !== hero.id; });
    partyState.activeIds.unshift(hero.id); // Character 1 = leader = activeIds[0] (D15)
    partyState.leaderId = hero.id;
    roster[hero.id] = hero;

    var stats = computeHeroStats(hero, partyState);
    hero.hp = stats.maxHp;
    hero.mp = stats.maxMp;

    // E10b (D151 scan): the "heroes forged" tally behind the Forge a Hero trophies. The random
    // starter that createEndgameParty rolls passes { silent: true } — only a real creation counts.
    if (!(opts && opts.silent) && RPG.Engine.Achievements && RPG.Engine.Achievements.bump) {
      RPG.Engine.Achievements.bump(partyState, "heroesCreated", 1);
    }

    return {
      hero: hero,
      replacedHeroId: replacedHeroId,
      newGearNames: newGearNames,
      ipSkills: getHeroIpSkills(hero, partyState)
    };
  }

  // E10a — a fresh endgame party: one randomly created avatar as Character 1
  // (unlocked, so slot 1 is reassignable) plus the starter companion & provisions.
  // E10b: the avatar joins through joinCreatedHero() so it arrives with its starter kit.
  // NOTE: UID counters are deliberately NOT reset (the campaign party may still be
  // sitting in the drawer, and its gear/monster UIDs must never collide).
  function createEndgameParty(opts) {
    if (!RPG.Engine.Avatar || !RPG.Engine.Avatar.createAvatar) return null;
    var avatar = RPG.Engine.Avatar.createAvatar(opts && opts.avatar);
    if (!avatar) return null;

    var state = {
      roster: {},
      activeIds: [],
      leaderId: null,
      leaderLocked: false,
      companionMonster: null,
      monsterStable: [],
      inventory: [],
      gold: 0,
      stats: defaultPartyStats(),
      achievements: [],
      talents: [],
      bestiary: {},           // E56 (S-03): earned enemy-affinity facts
      bag: {
        healing_herb: 3,
        mana_tonic: 2,
        camp_ration: 2
      },
      bagOrder: []
    };
    if (!joinCreatedHero(state, avatar, { silent: true })) return null;
    devStarterGearApply(state);
    state.companionMonster = createMonsterInstance("wayay", 1, "starter");
    restParty(state);
    return state;
  }

  // E3 layer B (D16) — the run template: the four starter heroes at level 1 with every
  // equipment slot empty, an empty inventory / bag / purse and the starter Wayay
  // ("everyone starts at level 1"; the Phenomenon floors are E4/E5, which hand out the
  // few starter items). The campaign party stays in the drawer (RunState.partySnapshot).
  // NOTE: UID counters are deliberately NOT reset — the campaign party's gear and
  // monster UIDs must never collide with a run instance's.

  // T0178 — DEV-mode random starter gear helper
  function devStarterGearApply(state) {
    if (!RPG.DebugFlags || !RPG.DebugFlags.devStarterGear) return;
    if (!RPG.Data || !RPG.Data.GEAR) return;
    var tiers = ["plate_t1", "plate_t2", "plate_t3"];
    var tier = tiers[Math.floor(Math.random() * tiers.length)];
    // Craft exactly one full set: the CHEST piece of the chosen tier (e.g. plate_t1_chest).
    var chestPieces = [];
    for (var t = 0; t < tiers.length; t++) {
      var id = "plate_" + tiers[t] + "_chest";
      if (RPG.Data.GEAR[id]) chestPieces.push(id);
    }
    var chestId = chestPieces[0];
    var weaponIds = Object.keys(RPG.Data.GEAR).filter(function (id) {
      return RPG.Data.GEAR[id] && RPG.Data.GEAR[id].slot === "weapon";
    });
    Object.keys(state.roster).forEach(function (heroId) {
      var hero = state.roster[heroId];
      // Equip ONLY the chest piece as armour so the model shows the complete set.
      if (RPG.Data.GEAR[chestId]) {
        var inst = makeGearInstance(chestId, heroId);
        state.inventory.push(inst);
        hero.equipment.armor = inst.uid;
      } else {
        state.inventory.push(makeGearInstance("knights_plate", null));
      }
      // One random weapon per hero
      if (weaponIds.length) {
        var wId = weaponIds[Math.floor(Math.random() * weaponIds.length)];
        var wInst = makeGearInstance(wId, heroId);
        state.inventory.push(wInst);
        hero.equipment.weapon = wInst.uid;
      }
    });
  }

  function createRunParty() {
    var state = {
      roster: {},
      activeIds: ["kael", "mirabel", "halvard", "vesper"],
      leaderId: "kael",
      leaderLocked: true,
      companionMonster: null,
      monsterStable: [],
      inventory: [],
      gold: 0,
      stats: defaultPartyStats(),
      achievements: [],
      talents: [],
      bestiary: {},           // E56 (S-03): a run starts with nothing earned
      bag: {},
      bagOrder: []
    };

    Object.keys(RPG.Data.HEROES).forEach(function (heroId) {
      var tmpl = RPG.Data.HEROES[heroId];
      if (tmpl.starter === false) return;
      state.roster[heroId] = {
        id: heroId,
        name: tmpl.name,
        role: tmpl.role,
        level: 1,
        exp: 0,
        equipment: { weapon: null, armor: null, accessory: null },
        hp: tmpl.baseStats.maxHp,
        mp: tmpl.baseStats.maxMp
      };
    });

    state.companionMonster = createMonsterInstance("wayay", 1, "starter");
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

    // Rest also restores the companion and every monster waiting in the stable.
    var monsters = [];
    if (partyState.companionMonster) monsters.push(partyState.companionMonster);
    (partyState.monsterStable || []).forEach(function (m) { monsters.push(m); });
    monsters.forEach(function (monster) {
      var mStats = computeMonsterStats(monster);
      monster.hp = mStats.maxHp;
      monster.mp = mStats.maxMp;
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

  // --- Leader model (D15): Character 1 = leader = activeIds[0] -----------------
  // leaderLocked:true keeps the campaign leader fixed to Kael. Endgame parties are
  // created unlocked so Character 1 stays reassignable (E10b adds the UI button).
  function isLeaderLocked(partyState) {
    return !partyState || partyState.leaderLocked !== false;
  }

  function getLeaderId(partyState) {
    if (!partyState) return null;
    if (partyState.activeIds && partyState.activeIds.length > 0) return partyState.activeIds[0];
    return partyState.leaderId || null;
  }

  // Keeps the durable leaderId in sync with whoever sits in slot 1.
  function syncLeader(partyState) {
    if (!partyState) return;
    var leader = getLeaderId(partyState);
    if (leader) partyState.leaderId = leader;
  }

  // Reassigns Character 1 (moves that hero into slot 1). Refused while locked.
  function setLeader(partyState, heroId) {
    if (!partyState || isLeaderLocked(partyState)) return false;
    if (!partyState.roster || !partyState.roster[heroId]) return false;
    var idx = partyState.activeIds.indexOf(heroId);
    if (idx === -1) return false;
    if (idx > 0) {
      partyState.activeIds.splice(idx, 1);
      partyState.activeIds.unshift(heroId);
    }
    partyState.leaderId = heroId;
    return true;
  }

  function toggleActiveParty(partyState, heroId) {
    var idx = partyState.activeIds.indexOf(heroId);
    if (idx !== -1) {
      if (partyState.activeIds.length <= 1) return false;
      if (isLeaderLocked(partyState) && idx === 0) return false; // locked leader stays in slot 1
      partyState.activeIds.splice(idx, 1);
      syncLeader(partyState);
      return true;
    }
    if (partyState.activeIds.length >= 4) return false;
    partyState.activeIds.push(heroId);
    syncLeader(partyState);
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
        var tmpl = heroTemplate(hero);
        if (tmpl && tmpl.learnset) {
          tmpl.learnset.forEach(function (entry) {
            if (entry.level === hero.level) {
              var sk = RPG.Data.SKILLS[entry.skillId];
              if (sk) learnedSkills.push(sk.name);
            }
          });
        }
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

    // Companion monsters level on their own EXP stream — hero EXP shares are untouched.
    // NOTE: temporary balance (see MONSTER_TUNING.companionExp); will be revisited later.
    var monsterResults = [];
    var compTuning = getMonsterTuning().companionExp || {};
    if (partyState.companionMonster && (compTuning.activeRate || 0) > 0) {
      var companionResult = applyMonsterExp(partyState.companionMonster, Math.round(totalExp * compTuning.activeRate));
      if (companionResult) monsterResults.push(companionResult);
    }
    // F-12 (Ticket 02, 2026-12-20): benched stable monsters now train too — each takes
    // `stableRate` (0.25, monsters.js) of totalExp so a stabled catch no longer freezes.
    if ((compTuning.stableRate || 0) > 0 && partyState.monsterStable && partyState.monsterStable.length) {
      partyState.monsterStable.forEach(function (stableMonster) {
        var stableResult = applyMonsterExp(stableMonster, Math.round(totalExp * compTuning.stableRate));
        if (stableResult) monsterResults.push(stableResult);
      });
    }
    results.monsterResults = monsterResults;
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
    if (!partyState.bagOrder || !Array.isArray(partyState.bagOrder)) partyState.bagOrder = [];
    if (partyState.bagOrder.indexOf(itemId) === -1) partyState.bagOrder.push(itemId);
    return partyState.bag[itemId];
  }

  function useBagItem(partyState, itemId) {
    if (!partyState.bag || !partyState.bag[itemId] || partyState.bag[itemId] <= 0) return null;
    var item = RPG.Data.ITEMS && RPG.Data.ITEMS[itemId];
    if (!item || (!item.healHp && !item.healMp)) return null;

    partyState.bag[itemId] -= 1;
    if (partyState.bag[itemId] <= 0) {
      delete partyState.bag[itemId];
      if (partyState.bagOrder) {
        var idx = partyState.bagOrder.indexOf(itemId);
        if (idx !== -1) partyState.bagOrder.splice(idx, 1);
      }
    }

    partyState.activeIds.forEach(function (hid) {
      var hero = partyState.roster[hid];
      if (!hero) return;
      var stats = computeHeroStats(hero, partyState);
      if (item.healHp) hero.hp = Math.min(stats.maxHp, hero.hp + item.healHp);
      if (item.healMp) hero.mp = Math.min(stats.maxMp, hero.mp + item.healMp);
    });

    // Bag items also tend to the companion monster.
    if (partyState.companionMonster) {
      var companion = partyState.companionMonster;
      var compStats = computeMonsterStats(companion);
      if (item.healHp) companion.hp = Math.min(compStats.maxHp, companion.hp + item.healHp);
      if (item.healMp) companion.mp = Math.min(compStats.maxMp, companion.mp + item.healMp);
    }
    return item;
  }

  function getBagOrder(partyState) {
    var bag = partyState.bag || {};
    var order = partyState.bagOrder || [];
    var out = [];
    order.forEach(function (id) {
      if (bag && bag[id] !== undefined && bag[id] > 0) out.push(id);
    });
    Object.keys(bag).forEach(function (id) {
      if (out.indexOf(id) === -1) out.push(id);
    });
    return out;
  }

  function getBagEntries(partyState) {
    var bag = partyState.bag || {};
    var entries = [];
    getBagOrder(partyState).forEach(function (itemId) {
      var qty = bag[itemId];
      var def = RPG.Data.ITEMS && RPG.Data.ITEMS[itemId];
      if (qty > 0 && def) {
        entries.push({ item: def, qty: qty });
      }
    });
    return entries;
  }

  function swapBagEntries(partyState, idA, idB) {
    var order = getBagOrder(partyState);
    var ia = order.indexOf(idA);
    var ib = order.indexOf(idB);
    if (ia === -1 || ib === -1) return false;
    var tmp = order[ia];
    order[ia] = order[ib];
    order[ib] = tmp;
    partyState.bagOrder = order;
    return true;
  }

  function dropBagItem(partyState, itemId, qty) {
    if (!partyState.bag || !partyState.bag[itemId] || partyState.bag[itemId] <= 0) return false;
    var remove = Math.min(Math.max(1, qty || 1), partyState.bag[itemId]);
    partyState.bag[itemId] -= remove;
    if (partyState.bag[itemId] <= 0) delete partyState.bag[itemId];
    if (partyState.bagOrder) {
      var idx = partyState.bagOrder.indexOf(itemId);
      if (idx !== -1) partyState.bagOrder.splice(idx, 1);
    }
    return true;
  }

  // --- E26 Vendors: gold (D41/D43) -------------------------------------------
  // partyState.gold is a plain integer. Old saves without the key rehydrate to 0
  // (defensive default only — no SAVE_SCHEMA bump, per the v0.7.0 save policy).
  function getGold(partyState) {
    var g = partyState ? partyState.gold : 0;
    if (typeof g !== "number" || !isFinite(g) || g < 0) return 0;
    return Math.floor(g);
  }

  function addGold(partyState, amount) {
    if (!partyState) return 0;
    var add = Math.floor(Number(amount));
    if (!isFinite(add) || add <= 0) return getGold(partyState);
    partyState.gold = getGold(partyState) + add;
    // E36 (D151): lifetime "gold earned" (battle gold + vendor sales) — spending never lowers it.
    if (RPG.Engine.Achievements) RPG.Engine.Achievements.bump(partyState, "goldEarned", add);
    return partyState.gold;
  }

  function spendGold(partyState, amount) {
    var cost = Math.floor(Number(amount));
    if (!partyState || !isFinite(cost) || cost < 0) return false;
    var have = getGold(partyState);
    if (have < cost) return false;
    partyState.gold = have - cost;
    return true;
  }

  // D43 — sell-back is 50 % of the price, rounded down.
  function sellValue(price) {
    var p = Number(price);
    if (!isFinite(p) || p <= 0) return 0;
    return Math.floor(p / 2);
  }

  // --- Save/Load helpers: durable-only party snapshot -------------------------
  // Everything the player would lose on refresh; nothing transient.
  var PARTY_DURABLE_KEYS = ["activeIds", "roster", "leaderId", "leaderLocked", "companionMonster", "monsterStable", "inventory", "bag", "bagOrder", "gold", "stats", "achievements", "talents", "bestiary"];

  function serializeParty(partyState) {
    var out = {};
    PARTY_DURABLE_KEYS.forEach(function (key) {
      if (partyState && partyState[key] !== undefined) out[key] = JSON.parse(JSON.stringify(partyState[key]));
    });
    return out;
  }

  function maxUidNumber(list, prefix) {
    var max = 0;
    (list || []).forEach(function (entry) {
      if (!entry || typeof entry.uid !== "string") return;
      var n = parseInt(entry.uid.replace(prefix, ""), 10);
      if (!isNaN(n) && n > max) max = n;
    });
    return max;
  }

  // T0116: a snapshot saved before the canon-cast rename (lyra / torin / soren / bram) is
  // migrated in place to mirabel / halvard / gideon / astrid — roster keys + hero.id,
  // activeIds, leaderId and every gear instance's equippedBy. Pure, idempotent, no-op for
  // snapshots that already use canon ids (SAVE_SCHEMA stays 4).
  function migrateLegacyHeroIds(state) {
    var canon = (RPG.Data && RPG.Data.canonHeroId) ? RPG.Data.canonHeroId : function (id) { return id; };
    if (state.roster && typeof state.roster === "object" && !Array.isArray(state.roster)) {
      var moved = {};
      Object.keys(state.roster).forEach(function (oldId) {
        var hero = state.roster[oldId];
        var newId = canon(oldId);
        if (newId !== oldId) {
          if (state.roster[newId]) return; // canon entry already present — keep it, drop the stale one
          if (hero && typeof hero === "object") hero.id = newId;
        }
        moved[newId] = hero;
      });
      state.roster = moved;
    }
    if (Array.isArray(state.activeIds)) {
      var seen = {};
      state.activeIds = state.activeIds.map(canon).filter(function (id) {
        if (seen[id]) return false;
        seen[id] = true;
        return true;
      });
    }
    if (typeof state.leaderId === "string") state.leaderId = canon(state.leaderId);
    if (Array.isArray(state.inventory)) {
      state.inventory.forEach(function (g) {
        if (g && typeof g.equippedBy === "string") g.equippedBy = canon(g.equippedBy);
      });
    }
    return state;
  }

  // Rebuilds a party state from a saved snapshot, merged over fresh defaults so
  // fields added in later releases are always present instead of undefined.
  function rehydrateParty(raw) {
    if (!raw || typeof raw !== "object") return null;
    var state = createInitialPartyState();
    PARTY_DURABLE_KEYS.forEach(function (key) {
      if (raw[key] !== undefined && raw[key] !== null) state[key] = JSON.parse(JSON.stringify(raw[key]));
    });
    migrateLegacyHeroIds(state);

    // Drop data whose templates no longer exist (renamed/removed heroes, gear or monsters).
    if (!state.roster || typeof state.roster !== "object") state.roster = {};
    Object.keys(state.roster).forEach(function (heroId) {
      var hero = state.roster[heroId];
      if (!hero || typeof hero !== "object") { delete state.roster[heroId]; return; }
      // Created avatars are not in RPG.Data.HEROES — they survive only with a usable template.
      var customTemplate = hero.template && typeof hero.template === "object" && hero.template.baseStats && hero.template.growth;
      if (!RPG.Data.HEROES[heroId] && !customTemplate) { delete state.roster[heroId]; return; }
      if (!hero.equipment || typeof hero.equipment !== "object") hero.equipment = { weapon: null, armor: null, accessory: null };
      if (typeof hero.level !== "number") hero.level = 1;
      if (typeof hero.exp !== "number") hero.exp = 0;
    });
    state.activeIds = (state.activeIds || []).filter(function (heroId) { return !!state.roster[heroId]; });
    if (state.activeIds.length === 0 && Object.keys(state.roster).length > 0) {
      state.activeIds = Object.keys(state.roster).slice(0, 4);
    }
    // Leader fix-up (D15): locked by default, and activeIds order stays authoritative —
    // the leader is always whoever sits in slot 1.
    if (typeof state.leaderLocked !== "boolean") state.leaderLocked = true;
    state.leaderId = state.activeIds[0] || state.leaderId || null;
    state.inventory = (Array.isArray(state.inventory) ? state.inventory : []).filter(function (g) {
      return g && RPG.Data.GEAR[g.gearId];
    }).map(function (g) {
      // E38 (D169, SAVE_SCHEMA 4): the temper level rides on the gear instance. Junk or a
      // missing key (a snapshot made before the bump) rehydrates to 0 — never throws.
      var maxLvl = (RPG.Engine.Crafting && RPG.Engine.Crafting.maxUpgrade) ? RPG.Engine.Crafting.maxUpgrade() : 2;
      var lvl = Math.floor(Number(g.level));
      g.level = (isFinite(lvl) && lvl > 0) ? Math.min(maxLvl, lvl) : 0;
      return g;
    });
    if (!state.bag || typeof state.bag !== "object") state.bag = {};
    // E26 (D41): gold is new since v0.7.11 — an old save has no key, so it defaults to 0.
    state.gold = getGold(state);
    // E36 (D151): stats / achievements are new in schema 3 — a partial snapshot keeps the
    // fresh defaults above and is normalized (non-negative counters, known trophy ids only).
    if (RPG.Engine.Achievements) {
      state.stats = RPG.Engine.Achievements.normalizeStats(state.stats);
      state.achievements = RPG.Engine.Achievements.normalizeUnlocked(state.achievements);
    } else {
      if (!state.stats || typeof state.stats !== "object" || Array.isArray(state.stats)) state.stats = defaultPartyStats();
      if (!Array.isArray(state.achievements)) state.achievements = [];
    }
    // E13 (D149): the talent tree is new since v0.8.1 — a snapshot without the key comes
    // back empty and junk ids are dropped (defensive default only, SAVE_SCHEMA stays 3).
    if (RPG.Engine.TalentTree) state.talents = RPG.Engine.TalentTree.normalize(state.talents);
    else if (!Array.isArray(state.talents)) state.talents = [];
    // E56 (S-03): the earned bestiary is new since v0.8.16 — a snapshot without the key
    // comes back empty and junk facts are dropped (defensive default only, SAVE_SCHEMA stays 3).
    if (RPG.Engine.Bestiary) state.bestiary = RPG.Engine.Bestiary.normalize(state.bestiary);
    else if (!state.bestiary || typeof state.bestiary !== "object" || Array.isArray(state.bestiary)) state.bestiary = {};

    var monsters = [];
    if (state.companionMonster) monsters.push(state.companionMonster);
    (state.monsterStable || []).forEach(function (m) { monsters.push(m); });
    monsters.forEach(function (m) {
      if (!m || typeof m !== "object" || !m.monsterId || !(RPG.Data.MONSTERS && RPG.Data.MONSTERS[m.monsterId])) {
        if (m && typeof m === "object") m.__drop = true;
      }
    });
    if (state.companionMonster && state.companionMonster.__drop) state.companionMonster = null;
    state.monsterStable = (Array.isArray(state.monsterStable) ? state.monsterStable : []).filter(function (m) {
      return m && !m.__drop;
    });
    monsters.forEach(function (m) { if (m && m.__drop) delete m.__drop; });
    if (state.companionMonster && state.companionMonster.__drop) delete state.companionMonster.__drop;
    // Canonical 5th slot: no companion + someone waiting -> promote from the stable.
    if (!state.companionMonster && state.monsterStable.length > 0) state.companionMonster = state.monsterStable.shift();

    // UID counters must continue above the highest saved UID so new gear/monsters never collide.
    gearUidCounter = Math.max(gearUidCounter, maxUidNumber(state.inventory, /^g_/) + 1);
    monsterUidCounter = Math.max(
      monsterUidCounter,
      Math.max(maxUidNumber([state.companionMonster], /^m_/), maxUidNumber(state.monsterStable, /^m_/)) + 1
    );
    return state;
  }

  RPG.Engine.Party = {
    createInitialPartyState: createInitialPartyState,
    createEndgameParty: createEndgameParty,
    createRunParty: createRunParty,
    // E10b — the creator's commit path (replaces Character 1, grants the starter kit)
    joinCreatedHero: joinCreatedHero,
    computeHeroStats: computeHeroStats,
    findGearInstance: findGearInstance,
    getHeroIpSkills: getHeroIpSkills,
    getHeroMagicSkills: getHeroMagicSkills,
    restParty: restParty,
    equipGear: equipGear,
    unequipSlot: unequipSlot,
    toggleActiveParty: toggleActiveParty,
    // Leader model (D15)
    getLeaderId: getLeaderId,
    setLeader: setLeader,
    isLeaderLocked: isLeaderLocked,
    addGearToInventory: addGearToInventory,
    grantExp: grantExp,
    recruitHero: recruitHero,
    getRecruitProgress: getRecruitProgress,
    addBagItem: addBagItem,
    useBagItem: useBagItem,
    getBagEntries: getBagEntries,
    getBagOrder: getBagOrder,
    swapBagEntries: swapBagEntries,
    dropBagItem: dropBagItem,
    // Vendors (E26 — D41/D43)
    getGold: getGold,
    addGold: addGold,
    spendGold: spendGold,
    sellValue: sellValue,
    // Companion monsters
    getMonsterSpecies: getMonsterSpecies,
    getStableCap: getStableCap,
    computeMonsterStats: computeMonsterStats,
    getMonsterSkills: getMonsterSkills,
    createMonsterInstance: createMonsterInstance,
    catchMonster: catchMonster,
    releaseMonster: releaseMonster,
    setCompanionMonster: setCompanionMonster,
    getCompanionStance: getCompanionStance,
    setCompanionStance: setCompanionStance,
    applyMonsterExp: applyMonsterExp,
    // Save/load snapshots
    serialize: serializeParty,
    rehydrate: rehydrateParty
  };
})((window.RPG = window.RPG || {}));
