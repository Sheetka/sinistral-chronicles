(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // Strict 4-directional tile-by-tile Overworld + Instance engine (zero DOM/Canvas deps).
  // - Overworld: safe paths/bridges + Pokémon-style wild terrain tiles triggering random manual battles,
  //   plus enterable Village / Overworld Instance / Dungeon portals.
  // - Instances: local grid maps with NPCs, exit tiles back to Overworld, and Lufia II style
  //   visible monsters walking tile-by-tile with 4-directional facing.
  function TileWorldEngine(partyState) {
    this.partyState = partyState;
    this.time = 0;

    this.areaType = "overworld"; // "overworld" | "instance"
    this.currentInstanceId = null;
    this.currentMap = RPG.Data.OVERWORLD_MAP;
    // E4 — runtime map registry: generated Phenomenon floors (RPG.Engine.MapGen) live here
    // beside the authored RPG.Data.INSTANCES. Transient: the same seed/depth/floor rebuilds
    // the same floor (main.js re-registers it on every run enter / resume).
    this.generatedMaps = {};
    // E36 (D151): a brand-new world starts on the overworld — mark it visited right away
    // (enterOverworld() below marks it on every later return).
    if (RPG.Engine.Achievements) RPG.Engine.Achievements.markArea(this.partyState, "overworld:");

    // Last position on the Overworld so exiting an instance returns neatly outside its door
    this.overworldReturnPos = {
      tx: RPG.Data.OVERWORLD_MAP.spawn.tx,
      ty: RPG.Data.OVERWORLD_MAP.spawn.ty
    };

    this.stepDuration = 0.15;
    // T0193: Shift-held jog — 1.6x walk pace, "jog" clip (units.js CLIPS).
    this.baseStepDuration = 0.15;
    this.jogSpeedMult = 1.6;
    this.jogging = false;
    this.stepProgress = 1; // 1 = idle on tile, <1 = interpolating prev -> current tile
    this.stepCount = 0;
    this.safeSteps = 3; // Grace steps before a wild encounter can roll

    // Portal transition lock: armed by enterInstance/enterOverworld so a direction
    // key still held from the step that triggered a portal cannot instantly walk
    // back through the door (the village spawn sits one tile above the 'E' exit and
    // the overworld return sits one tile above the portal tile -> held-key ping-pong).
    this.transitionLock = 0; // seconds of leftover input blackout
    this.transitionAwaitRelease = false; // held direction keys must be released first

    // 4-slot single-file caterpillar party chain + 1 extra slot for the companion monster
    this.partyChain = [];
    this.autoPath = []; // 4-directional BFS directions for tap/click-to-walk
    this.autoPathTiles = []; // Matching { tx, ty } coordinates for visual path feedback
    this.tapIndicator = null; // { tx, ty, kind: "walk"|"blocked", timer }
    this.pendingInteract = null; // { tx, ty } auto-interact upon arrival

    // Active instance entities
    this.npcs = [];
    this.monsters = [];
    this.defeatedMonstersByInstance = {};

    // E24 — objects layer (chests + traps): live list for the current instance,
    // durable opened-chest map (kept across version bumps, D27) and a transient
    // fired-trap set (traps re-arm on re-enter, never serialized).
    this.objects = [];
    this.openedChestsByInstance = {};
    this.firedTraps = {};

    // E8 — life-skill gathering: live session (main.js persists it as meta.gathering)
    this.gathering = null; // { glyph, skillId, tx, ty, instanceId, startedAt, lastTickAt }
    this.gatherProgress = 0; // seconds accumulated toward the next yield
    this.lifeSkillsState = null; // envelope.meta.lifeSkills (re-pointed by main.js)

    // E3 layer B (D16) — the Phenomenon Gate: the engine only READS meta.campaignComplete
    // through this live reference (re-pointed by main.js, same pattern as lifeSkillsState)
    // and never writes it (the campaign questline, E39/D171, owns the flip). `_riftTileKey`
    // is transient: it remembers which gate we already answered so walking across the
    // 2-tile gate logs one line per visit, not one per tile step.
    this.campaignState = null; // envelope.meta (main.js re-points it)
    this._riftTileKey = "";

    // Dialogue & toast state
    this.activeDialog = null; // { speaker, text, timer }
    // E81 — the district the leader is standing in (null = none). Transient: reset on
    // every area change and never serialized.
    this._districtId = null;
    // E26 (D62): which vendors have already greeted the party this visit — transient,
    // reset on every instance / overworld enter and never serialized.
    this.vendorGreeted = {};
    this.toasts = [];
    this.log = [];

    this._initPartyChain(this.currentMap.spawn.tx, this.currentMap.spawn.ty, "down");
    this._addLog("Arrived on " + this.currentMap.name + (this.currentMap.region ? " — a subcontinent of " + this.currentMap.region : "") + ". Tap/click any tile or use WASD/Arrows to travel.", "round");
    this._addLog("Step onto Elcid Village, Whispering Woods, or Sinistral Peak — or walk wild terrain for random battles.", "normal");
  }

  TileWorldEngine.prototype._initPartyChain = function (tx, ty, facing) {
    this.partyChain = [];
    var dir = facing || "down";
    // 5 nodes: 4 hero slots + 1 companion-monster slot (trails the party as a floating follower).
    for (var i = 0; i < 5; i++) {
      this.partyChain.push({
        tx: tx,
        ty: ty,
        prevTx: tx,
        prevTy: ty,
        facing: dir
      });
    }
    this.stepProgress = 1;
    this.autoPath = [];
    this.autoPathTiles = [];
    this.pendingInteract = null;
    this.gathering = null;
    this.gatherProgress = 0;
    this._riftTileKey = "";
  };

  TileWorldEngine.prototype._addLog = function (text, tone) {
    this.log.unshift({ text: text, tone: tone || "normal" });
    if (this.log.length > 32) this.log.pop();
  };

  TileWorldEngine.prototype.pushToast = function (tx, ty, text, color) {
    this.toasts.push({
      tx: tx,
      ty: ty,
      text: text,
      color: color || "#fde047",
      age: 0,
      duration: 1.5
    });
  };

  TileWorldEngine.prototype.getLeader = function () {
    return this.partyChain[0];
  };

  // Party caterpillar followers only render in Village instances; Overworld & Dungeons display the single lead hero.
  TileWorldEngine.prototype.shouldRenderPartyFollowers = function () {
    return !!(this.areaType === "instance" && this.currentMap && this.currentMap.kind === "village");
  };

  // Cosmetic companion-monster follower (floating Wayay): shown in the Overworld and Villages only
  // when the Dev Tools toggle (RPG.DebugFlags.showCompanionFollower) is ON. Default OFF.
  // Dungeon / Tower interiors always skip it so tight corridors stay readable.
  TileWorldEngine.prototype.shouldRenderCompanionFollower = function () {
    if (!(RPG.DebugFlags && RPG.DebugFlags.showCompanionFollower)) return false;
    if (this.areaType === "overworld") return true;
    if (this.areaType === "instance" && this.currentMap) {
      return this.currentMap.kind === "village";
    }
    return false;
  };

  TileWorldEngine.prototype.getTileChar = function (tx, ty, map) {
    var m = map || this.currentMap;
    if (ty < 0 || ty >= m.rows || tx < 0 || tx >= m.cols) return "~";
    return m.grid[ty][tx];
  };

  // Dev Tools "Encounters" toggles (RPG.DebugFlags — session-only, never saved):
  //   noWildEncounters  the overworld wild tiles never roll a random fight
  //   noMonsterBattles  the instance roaming monsters never start a battle — a bump, a
  //                     monster stepping onto the leader or E facing one all pass through
  //                     (the monsters stay visible and keep roaming; you simply walk past)
  TileWorldEngine.prototype._wildEncountersOff = function () {
    return !!(RPG.DebugFlags && RPG.DebugFlags.noWildEncounters);
  };

  TileWorldEngine.prototype._monsterBattlesOff = function () {
    return !!(RPG.DebugFlags && RPG.DebugFlags.noMonsterBattles);
  };

  TileWorldEngine.prototype.isTileWalkable = function (tx, ty, ignoreMonsterId) {
    var m = this.currentMap;
    if (tx < 0 || tx >= m.cols || ty < 0 || ty >= m.rows) return false;
    var ch = m.grid[ty][tx];

    if (this.areaType === "overworld") {
      // Blocked on overworld: ocean (~), dense canopy (T), mountain peak (^)
      if (ch === "~" || ch === "T" || ch === "^") return false;
      // E74 — an authored overworld building (the Watchtower beside the Gate) blocks its
      // footprint tiles: the grid glyphs stay plain, the building rect is the wall.
      var owBlds = m.buildings || [];
      for (var bi = 0; bi < owBlds.length; bi++) {
        var bld = owBlds[bi];
        if (tx >= bld.tx && tx < bld.tx + (bld.w || 1) && ty >= bld.ty && ty < bld.ty + (bld.h || 1)) return false;
      }
      // B0012: stall tiles (market counter tiles are solid, cannot walk through)
      if (m.blocked && m.blocked.indexOf(tx + "," + ty) !== -1) return false;
      return true;
    }

    // Blocked in instances: river (~), wall/fence (#), building (H), pillar (P), gathering nodes (O, C, X, F)
    if (ch === "~" || ch === "#" || ch === "H" || ch === "P" || ch === "O" || ch === "C" || ch === "F" || ch === "X") {
      return false;
    }
    // B0012: stall tiles
    if (m.blocked && m.blocked.indexOf(tx + "," + ty) !== -1) return false;

    // NPCs block walking directly through them
    for (var i = 0; i < this.npcs.length; i++) {
      if (this.npcs[i].tx === tx && this.npcs[i].ty === ty) return false;
    }

    // E24 — a chest blocks its tile in both states (interact from the side, D82);
    // traps are walk-on, so nothing is blocked for them.
    for (var oi = 0; oi < this.objects.length; oi++) {
      if (this.objects[oi].kind === "chest" && this.objects[oi].tx === tx && this.objects[oi].ty === ty) return false;
    }

    // For monster AI pathing: avoid overlapping other monsters
    if (ignoreMonsterId !== undefined) {
      for (var j = 0; j < this.monsters.length; j++) {
        var mon = this.monsters[j];
        if (mon.defeated || mon.id === ignoreMonsterId) continue;
        if (mon.tx === tx && mon.ty === ty) return false;
      }
      // Monsters don't walk onto Exit tiles
      if (ch === "E") return false;
    }

    return true;
  };

  TileWorldEngine.prototype._findPortalAt = function (tx, ty) {
    var portals = (this.currentMap && this.currentMap.portals) || [];
    for (var i = 0; i < portals.length; i++) {
      var prt = portals[i];
      var pw = prt.w || 1;
      var ph = prt.h || 1;
      if (tx >= prt.tx && tx < prt.tx + pw && ty >= prt.ty && ty < prt.ty + ph) {
        return prt;
      }
    }
    return null;
  };

  // --- E3 layer B (D16): the Phenomenon Gate ----------------------------------
  // A `kind: "rift"` portal is never an instance door: enterInstance() is never called on
  // it and there is no targetInstanceId. The engine answers with a plain event — sealed
  // until meta.campaignComplete is set, "open" after — and the player stays on the tile
  // (main.js turns the event into one log line; the generated floors arrive with E4).
  TileWorldEngine.prototype._isRiftOpen = function () {
    return !!(this.campaignState && this.campaignState.campaignComplete);
  };

  TileWorldEngine.prototype._riftGateEvent = function (prt) {
    var open = this._isRiftOpen();
    return {
      type: open ? "rift_gate" : "rift_sealed",
      label: (prt && prt.label) || "Phenomenon Gate",
      open: open
    };
  };

  // Walk-over answer: one event per stay on the gate (cleared in _onStepComplete the
  // moment the leader steps off; a deliberate interact() always answers).
  TileWorldEngine.prototype._onRiftTile = function (prt) {
    var key = prt.tx + "," + prt.ty;
    if (this._riftTileKey === key) return null;
    this._riftTileKey = key;
    return this._riftGateEvent(prt);
  };

  // --- Portal transition lock (transient, never serialized) --------------------
  // After every area change: a short time blackout plus "let go of every direction
  // key first", so an echoed key press can't bounce straight back through the door.
  TileWorldEngine.prototype._armTransitionLock = function () {
    this.transitionLock = 0.30;
    this.transitionAwaitRelease = true;
  };

  TileWorldEngine.prototype._isMovementInputLocked = function (inputKeys) {
    if (this.transitionLock > 0) return true;
    if (!this.transitionAwaitRelease) return false;
    var held = !!(inputKeys && (inputKeys.up || inputKeys.down || inputKeys.left || inputKeys.right));
    if (held) return true;
    this.transitionAwaitRelease = false;
    return false;
  };

  TileWorldEngine.prototype.getCurrentTerrainInfo = function () {
    var leader = this.getLeader();
    var ch = this.getTileChar(leader.tx, leader.ty);
    if (this.areaType === "overworld") {
      var prt = this._findPortalAt(leader.tx, leader.ty);
      if (prt) return { label: prt.label, isWild: false };
      var wild = this.currentMap.wildTiles && this.currentMap.wildTiles[ch];
      if (wild) return { label: wild.zoneName, isWild: true };
      if (ch === "=") return { label: "Stone Bridge (Safe)", isWild: false };
      if (ch === "d") return { label: "Dirt Road (Safe)", isWild: false };
      return { label: "Plains (Safe)", isWild: false };
    }
    return { label: this.currentMap.typeLabel || "Instance", isWild: false };
  };

  TileWorldEngine.prototype.enterOverworld = function (spawnPos) {
    this.areaType = "overworld";
    this.currentInstanceId = null;
    this.currentMap = RPG.Data.OVERWORLD_MAP;
    this._districtId = null;
    // E36 (D151): the visited-areas counter for the Alefia Explorer trophy.
    if (RPG.Engine.Achievements) RPG.Engine.Achievements.markArea(this.partyState, "overworld:");
    this.npcs = [];
    this.monsters = [];
    this.objects = [];
    this.firedTraps = {};
    this.activeDialog = null;
    this.vendorGreeted = {};
    this.safeSteps = 3;

    var pos = spawnPos || this.overworldReturnPos || this.currentMap.spawn;
    this._initPartyChain(pos.tx, pos.ty, "down");
    this._armTransitionLock();
    this._addLog("Returned to " + this.currentMap.name + " (Overworld).", "round");
  };

  // E4 — map lookup: authored instances first, then the runtime registry of generated floors.
  TileWorldEngine.prototype._resolveMap = function (instanceId) {
    if (!instanceId) return null;
    return RPG.Data.INSTANCES[instanceId] || this.generatedMaps[instanceId] || null;
  };

  // E4 — register a generated floor (main.js does this before enterInstance(map.id)).
  TileWorldEngine.prototype.registerMap = function (map) {
    if (!map || !map.id) return false;
    this.generatedMaps[map.id] = map;
    return true;
  };

  // E81 — `arriveAt` (optional { tx, ty }) lands the party on the paired doorway's
  // inside tile; a missing / malformed arrival falls back to the map's own spawn.
  TileWorldEngine.prototype.enterInstance = function (instanceId, arriveAt) {
    var inst = this._resolveMap(instanceId);
    if (!inst) return false;

    this.areaType = "instance";
    this.currentInstanceId = instanceId;
    this.currentMap = inst;
    this._districtId = null;
    // E36 (D151): the visited-areas counter for the Alefia Explorer trophy. A generated floor
    // (E4) is not an authored area — it never counts toward "visit every area of Alefia".
    if (RPG.Engine.Achievements && !inst.generated) RPG.Engine.Achievements.markArea(this.partyState, "instance:" + instanceId);
    this.overworldReturnPos = {
      tx: inst.returnOverworldPos.tx,
      ty: inst.returnOverworldPos.ty
    };
    this.activeDialog = null;
    this.safeSteps = 2;
    this.vendorGreeted = {}; // E26 (D62): a fresh visit greets again — never saved

    this.npcs = (inst.npcs || []).map(function (n) {
      return {
        id: n.id,
        name: n.name,
        tx: n.tx,
        ty: n.ty,
        facing: n.facing || "down",
        palette: n.palette,
        kind: n.kind,
        dialogue: n.dialogue,
        vendorId: n.vendorId // E26 (D45): which RPG.Data.VENDORS entry a "vendor" NPC opens
      };
    });

    var defeatedMap = this.defeatedMonstersByInstance[instanceId] || {};
    this.monsters = (inst.monsters || []).map(function (m) {
      return {
        id: m.id,
        encounterId: m.encounterId,
        label: m.label,
        spriteKey: m.spriteKey,
        tx: m.tx,
        ty: m.ty,
        prevTx: m.tx,
        prevTy: m.ty,
        homeTx: m.tx,
        homeTy: m.ty,
        facing: m.facing || "down",
        stationary: !!m.stationary,
        stepInterval: m.stepInterval || 0.72,
        stepTimer: 0.35 + RPG.Rand.next() * 0.4,
        moveProgress: 1,
        stepFrame: 0,
        defeated: !!defeatedMap[m.id]
      };
    });

    // E24 — objects layer: chests persist their opened state across visits (D27),
    // traps always re-arm because the fired set is transient.
    var openedMap = this.openedChestsByInstance[instanceId] || {};
    this.objects = (inst.objects || []).map(function (o) {
      return {
        id: o.id,
        kind: o.kind,
        tx: o.tx,
        ty: o.ty,
        loot: (o.loot && o.loot.slice) ? o.loot.slice() : null,
        // E5 — Red / Blue chest tier (generated floors only; authored chests stay untiered).
        tier: o.tier || null,
        blueKey: o.blueKey || null,
        opened: o.kind === "chest" && !!openedMap[o.id]
      };
    });
    this.firedTraps = {};

    var arrival = (arriveAt && typeof arriveAt.tx === "number" && typeof arriveAt.ty === "number")
      ? arriveAt : inst.spawn;
    this._initPartyChain(arrival.tx, arrival.ty, "up");
    this._armTransitionLock();
    this._addLog("Entered " + inst.name + " (" + inst.typeLabel + ").", "round");
    return true;
  };

  // =========================================================================
  // E81 — THE ONE DOORWAY RULE (2026-12-20).
  // Every authored doorway is a portal record on BOTH sides of the crossing:
  //   { id, nodeId, tx, ty, w, h, targetInstanceId | targetRef.mapId,
  //     targetRef: { mapId, nodeId }, arriveAt: { tx, ty }, label, typeLabel }
  // The overworld portals keep `targetInstanceId` (E1–E74) and an instance's doors
  // name their target through `targetRef.mapId`. Stepping on the doorway loads the
  // target map and places the party on `arriveAt` — the tile one step inside the
  // paired door on the other side.
  //   - an `overworld_main` target (or no target at all) steps out to the overworld;
  //   - any other map id resolves through _resolveMap() (authored or generated).
  // The legacy `E` glyph still exits an instance that carries no portal record (the
  // tower, the generated floors: `E` = run_stairs is handled before this).
  // =========================================================================
  TileWorldEngine.prototype._usePortal = function (prt) {
    if (!prt) return null;
    var ref = prt.targetRef || {};
    var targetMap = prt.targetInstanceId || ref.mapId || null;
    var arrive = (prt.arriveAt && typeof prt.arriveAt.tx === "number" && typeof prt.arriveAt.ty === "number")
      ? prt.arriveAt : null;
    var overId = (RPG.Data.OVERWORLD_MAP && RPG.Data.OVERWORLD_MAP.id) || "overworld_main";
    if (!targetMap || targetMap === overId) {
      this.enterOverworld(arrive || this.overworldReturnPos);
      return { type: "exit_instance", portalId: prt.id || prt.nodeId || null, targetMap: overId };
    }
    if (!this._resolveMap(targetMap)) return null;
    this.enterInstance(targetMap, arrive);
    return { type: "enter_instance", instanceId: targetMap, portalId: prt.id || prt.nodeId || null };
  };

  // E81 — the district under a tile (null when the map has none there).
  TileWorldEngine.prototype._districtAt = function (tx, ty) {
    var list = (this.currentMap && this.currentMap.districts) || [];
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (tx >= d.tx && tx < d.tx + d.w && ty >= d.ty && ty < d.ty + d.h) return d;
    }
    return null;
  };

  TileWorldEngine.prototype.markMonsterDefeated = function (monsterId) {
    if (!this.currentInstanceId || !monsterId) return;
    this.defeatedMonstersByInstance[this.currentInstanceId] = this.defeatedMonstersByInstance[this.currentInstanceId] || {};
    this.defeatedMonstersByInstance[this.currentInstanceId][monsterId] = true;
    for (var i = 0; i < this.monsters.length; i++) {
      if (this.monsters[i].id === monsterId) {
        this.monsters[i].defeated = true;
        this._addLog("Defeated " + this.monsters[i].label + "!", "victory");
        break;
      }
    }
    this.autoPath = [];
  };

  TileWorldEngine.prototype.respawnInstanceMonsters = function () {
    if (this.areaType === "instance" && this.currentInstanceId) {
      this.defeatedMonstersByInstance[this.currentInstanceId] = {};
      this.openedChestsByInstance[this.currentInstanceId] = {}; // E24 — a respawn re-closes the instance's chests
      this.enterInstance(this.currentInstanceId);
      this._addLog("Monsters respawned in " + this.currentMap.name + ".", "round");
    } else {
      this.defeatedMonstersByInstance = {};
      this.openedChestsByInstance = {};
      this._addLog("All instance monsters across Malkuth have respawned.", "round");
    }
  };

  // --- E24: Objects layer — chests + traps ------------------------------------
  TileWorldEngine.prototype._findObjectAt = function (tx, ty, kind) {
    for (var i = 0; i < this.objects.length; i++) {
      var o = this.objects[i];
      if (o.tx === tx && o.ty === ty && (!kind || o.kind === kind)) return o;
    }
    return null;
  };

  // Open a chest once (D78/D79): authored `loot` wins, otherwise one roll on the
  // shared table through RPG.Rand so a seeded run replays it. The opened state is
  // durable per instance; the items land in the party bag.
  TileWorldEngine.prototype.openChest = function (chest) {
    if (!chest || chest.kind !== "chest" || chest.opened) return null;
    var tables = RPG.Data.OBJECTS || {};
    var table = tables.chestLootTable || [];
    var loot = [];
    if (chest.loot && chest.loot.length) {
      loot = chest.loot.slice();
    } else if (table.length) {
      loot = [table[RPG.Rand.int(table.length)]];
    }

    chest.opened = true;
    if (this.currentInstanceId) {
      this.openedChestsByInstance[this.currentInstanceId] = this.openedChestsByInstance[this.currentInstanceId] || {};
      this.openedChestsByInstance[this.currentInstanceId][chest.id] = true;
    }
    // E36 (D151): the chests-opened counter (a chest never re-fires — chest.opened is checked above).
    if (RPG.Engine.Achievements) RPG.Engine.Achievements.bump(this.partyState, "chestsOpened", 1);

    var Catalog = RPG.Data.ITEM_CATALOG;
    var Party = RPG.Engine.Party;
    var GearTable = RPG.Data.GEAR || {};
    var ItemTable = RPG.Data.ITEMS || {};
    var labels = [];
    for (var i = 0; i < loot.length; i++) {
      // E5 — gear loot (a Blue treasure or a run-only Red piece) goes to the inventory,
      // consumables to the bag: the one E24 chest system serves both.
      if (Party && GearTable[loot[i]] && Party.addGearToInventory) {
        Party.addGearToInventory(this.partyState, loot[i]);
      } else if (Party && ItemTable[loot[i]] && Party.addBagItem) {
        Party.addBagItem(this.partyState, loot[i], 1);
      }
      var name = (Catalog && Catalog.getName) ? Catalog.getName(loot[i]) : null;
      labels.push(name || loot[i]);
    }

    if (RPG.Engine.Sfx) RPG.Engine.Sfx.play("chest_open");
    this._addLog("Opened a chest: " + (labels.length ? labels.join(", ") : "empty") + ".", "heal");
    this.pushToast(chest.tx, chest.ty, "+" + (labels.length ? labels.join(", ") : "nothing"), chest.tier === "blue" ? "#38bdf8" : "#facc15");
    // E5 — tier + blueKey let main.js score the chest and record a Blue treasure (meta.phenomenon).
    return { type: "chest_open", chestId: chest.id, tier: chest.tier || null, blueKey: chest.blueKey || null, loot: loot };
  };

  // Walk-on trap (D82/D84): each ACTIVE hero loses 10 % of its own max HP and is
  // clamped to >= 1 HP (never lethal). Fires once per visit — the fired set is
  // transient, so re-entering the instance re-arms every trap (D27).
  TileWorldEngine.prototype._triggerTrapAt = function (tx, ty) {
    var trap = this._findObjectAt(tx, ty, "trap");
    if (!trap) return null;
    var key = trap.id || (trap.tx + "," + trap.ty);
    if (this.firedTraps[key]) return null;
    this.firedTraps[key] = true;

    var tables = RPG.Data.OBJECTS || {};
    var pct = typeof tables.trapDamagePercent === "number" ? tables.trapDamagePercent : 10;
    var minHp = typeof tables.trapMinHp === "number" ? tables.trapMinHp : 1;
    var ps = this.partyState;
    var Party = RPG.Engine.Party;
    if (ps && ps.roster && ps.activeIds && Party && Party.computeHeroStats) {
      ps.activeIds.forEach(function (hid) {
        var hero = ps.roster[hid];
        if (!hero) return;
        var stats = Party.computeHeroStats(hero, ps);
        var cur = typeof hero.hp === "number" ? hero.hp : stats.maxHp;
        if (!(cur > 0)) return; // a downed hero is not hit by the snare
        var dmg = Math.max(1, Math.floor((stats.maxHp || 0) * pct / 100));
        hero.hp = Math.max(minHp, cur - dmg);
      });
    }

    if (RPG.Engine.Sfx) RPG.Engine.Sfx.play("stone_push");
    this.pushToast(tx, ty, "TRAP! -" + pct + "% HP", "#ef4444");
    this._addLog("A hidden trap snaps shut! Every hero loses " + pct + "% of their health.", "weak");
    return { type: "trap", objectId: trap.id, damagePercent: pct };
  };

  TileWorldEngine.prototype.recoverAtVillageInn = function () {
    RPG.Engine.Party.restParty(this.partyState);
    this.enterInstance("instance_elcid");
    // E81 — the Walled Lamp Inn door stands at (58, 34); wake on the cobbles outside it. B0019: scaled 1.6x.
    this._initPartyChain(58, 35, "down");
    this._addLog("Awoke safely at Elcid Village Inn with full HP & MP.", "heal");
    this.pushToast(58, 35, "HP & MP RESTORED!", "#4ade80");
  };

  TileWorldEngine.prototype.clearDialog = function () {
    this.activeDialog = null;
  };

  // Instinctive tap/click-to-walk BFS pathfinding on the strict 4-directional tile grid
  // Return contract (D88): the interact event object when the tap resolves IMMEDIATELY
  // (already standing next to an NPC / node / chest — the caller must handle it, e.g. open
  // the shop modal), true when a walk path was queued (the loop auto-interacts on arrival),
  // false when the tap was blocked.
  TileWorldEngine.prototype.setTileWalkTarget = function (targetTx, targetTy) {
    var m = this.currentMap;
    if (targetTx < 0 || targetTx >= m.cols || targetTy < 0 || targetTy >= m.rows) return false;
    var leader = this.getLeader();
    this.pendingInteract = null;

    // Tapping the tile you're already standing on triggers interact (or closes dialog)
    if (leader.tx === targetTx && leader.ty === targetTy) {
      this.autoPath = [];
      this.autoPathTiles = [];
      return false;
    }

    var destTx = targetTx;
    var destTy = targetTy;
    var interactTarget = null;

    // 1. Check if user tapped an NPC -> walk adjacent and auto-interact on arrival
    for (var n = 0; n < this.npcs.length; n++) {
      var npc = this.npcs[n];
      if (npc.tx === targetTx && npc.ty === targetTy) {
        var npcDist = Math.abs(leader.tx - npc.tx) + Math.abs(leader.ty - npc.ty);
        if (npcDist === 1 && this.stepProgress >= 1) {
          this.autoPath = [];
          this.autoPathTiles = [];
          this._faceToward(leader, npc.tx, npc.ty);
          return this.interact() || true;
        }
        var adjNpc = this._findBestAdjacentWalkable(npc.tx, npc.ty, leader.tx, leader.ty);
        if (adjNpc) {
          destTx = adjNpc.tx;
          destTy = adjNpc.ty;
          interactTarget = { tx: npc.tx, ty: npc.ty };
        } else {
          this.tapIndicator = { tx: targetTx, ty: targetTy, kind: "blocked", timer: 0.38 };
          return false;
        }
        break;
      }
    }

    // 2. Check if user tapped a gathering node (Oak Tree 'O', Copper Vein 'C', Crystal Vein 'X', Fishing Spot 'F')
    if (!interactTarget && this.areaType === "instance") {
      var tappedCh = this.getTileChar(targetTx, targetTy);
      if (RPG.Engine.LifeSkills && RPG.Engine.LifeSkills.isNodeGlyph(tappedCh)) {
        var resDist = Math.abs(leader.tx - targetTx) + Math.abs(leader.ty - targetTy);
        if (resDist === 1 && this.stepProgress >= 1) {
          this.autoPath = [];
          this.autoPathTiles = [];
          this._faceToward(leader, targetTx, targetTy);
          return this.interact() || true;
        }
        var adjRes = this._findBestAdjacentWalkable(targetTx, targetTy, leader.tx, leader.ty);
        if (adjRes) {
          destTx = adjRes.tx;
          destTy = adjRes.ty;
          interactTarget = { tx: targetTx, ty: targetTy };
        }
      }
    }

    // 2b. Check if user tapped a chest (E24) -> walk adjacent and auto-interact on arrival
    if (!interactTarget && this.areaType === "instance") {
      var tappedChest = this._findObjectAt(targetTx, targetTy, "chest");
      if (tappedChest) {
        var chestDist = Math.abs(leader.tx - targetTx) + Math.abs(leader.ty - targetTy);
        if (chestDist === 1 && this.stepProgress >= 1) {
          this.autoPath = [];
          this.autoPathTiles = [];
          this._faceToward(leader, targetTx, targetTy);
          return this.interact() || true;
        }
        var adjChest = this._findBestAdjacentWalkable(targetTx, targetTy, leader.tx, leader.ty);
        if (adjChest) {
          destTx = adjChest.tx;
          destTy = adjChest.ty;
          interactTarget = { tx: targetTx, ty: targetTy };
        }
      }
    }

    if (!this.isTileWalkable(destTx, destTy)) {
      this.tapIndicator = { tx: targetTx, ty: targetTy, kind: "blocked", timer: 0.38 };
      return false;
    }

    // BFS shortest 4-directional grid path (e.g. 2 tiles up + 1 tile left around obstacles)
    var startKey = leader.tx + "," + leader.ty;
    var goalKey = destTx + "," + destTy;
    var queue = [{ tx: leader.tx, ty: leader.ty }];
    var cameFrom = {};
    cameFrom[startKey] = null;

    var dirs = [
      { dx: 0, dy: -1, dir: "up" },
      { dx: 0, dy: 1, dir: "down" },
      { dx: -1, dy: 0, dir: "left" },
      { dx: 1, dy: 0, dir: "right" }
    ];

    var found = false;
    while (queue.length > 0) {
      var cur = queue.shift();
      var ck = cur.tx + "," + cur.ty;
      if (ck === goalKey) {
        found = true;
        break;
      }
      for (var d = 0; d < dirs.length; d++) {
        var nx = cur.tx + dirs[d].dx;
        var ny = cur.ty + dirs[d].dy;
        var nk = nx + "," + ny;
        if (cameFrom[nk] !== undefined) continue;
        if (!this.isTileWalkable(nx, ny)) continue;
        cameFrom[nk] = { prev: ck, dir: dirs[d].dir, tx: nx, ty: ny };
        queue.push({ tx: nx, ty: ny });
      }
    }

    if (!found) {
      this.tapIndicator = { tx: targetTx, ty: targetTy, kind: "blocked", timer: 0.38 };
      return false;
    }

    var path = [];
    var tiles = [];
    var trace = goalKey;
    while (trace !== startKey && cameFrom[trace]) {
      path.unshift(cameFrom[trace].dir);
      tiles.unshift({ tx: cameFrom[trace].tx, ty: cameFrom[trace].ty });
      trace = cameFrom[trace].prev;
    }
    this.autoPath = path;
    this.autoPathTiles = tiles;
    this.pendingInteract = interactTarget;
    this.tapIndicator = { tx: targetTx, ty: targetTy, kind: "walk", timer: 0.75 };
    return true;
  };

  TileWorldEngine.prototype._findBestAdjacentWalkable = function (tx, ty, fromTx, fromTy) {
    var candidates = [
      { tx: tx, ty: ty + 1 },
      { tx: tx, ty: ty - 1 },
      { tx: tx - 1, ty: ty },
      { tx: tx + 1, ty: ty }
    ];
    var best = null;
    var bestDist = 9999;
    for (var i = 0; i < candidates.length; i++) {
      var c = candidates[i];
      if (!this.isTileWalkable(c.tx, c.ty)) continue;
      var d = Math.abs(c.tx - fromTx) + Math.abs(c.ty - fromTy);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  };

  TileWorldEngine.prototype._faceToward = function (actor, tx, ty) {
    var dx = tx - actor.tx;
    var dy = ty - actor.ty;
    if (Math.abs(dx) >= Math.abs(dy)) {
      actor.facing = dx < 0 ? "left" : "right";
    } else {
      actor.facing = dy < 0 ? "up" : "down";
    }
  };

  TileWorldEngine.prototype.interact = function () {
    if (this.activeDialog) {
      this.activeDialog = null;
      return { type: "dialog_closed" };
    }

    var leader = this.getLeader();
    var delta = this._dirToDelta(leader.facing);
    var frontTx = leader.tx + delta.dx;
    var frontTy = leader.ty + delta.dy;

    // 1. Check Overworld portal standing on or facing
    if (this.areaType === "overworld") {
      var prt = this._findPortalAt(leader.tx, leader.ty) || this._findPortalAt(frontTx, frontTy);
      if (prt) {
        // E3 layer B (D16): the rift gate is not an instance door — it answers with an event.
        if (prt.kind === "rift") return this._riftGateEvent(prt);
        this.enterInstance(prt.targetInstanceId);
        return { type: "enter_instance", instanceId: prt.targetInstanceId };
      }
      this._riftTileKey = "";
      return null;
    }

    // 2. Check NPC directly in front OR any adjacent NPC
    var targetNpc = null;
    for (var i = 0; i < this.npcs.length; i++) {
      var n = this.npcs[i];
      if (n.tx === frontTx && n.ty === frontTy) {
        targetNpc = n;
        break;
      }
    }
    if (!targetNpc) {
      for (var j = 0; j < this.npcs.length; j++) {
        var adjN = this.npcs[j];
        if (Math.abs(adjN.tx - leader.tx) + Math.abs(adjN.ty - leader.ty) === 1) {
          targetNpc = adjN;
          break;
        }
      }
    }

    if (targetNpc) {
      this.cancelGathering("interact");
      this._faceToward(targetNpc, leader.tx, leader.ty);
      // E26 — vendor (D45/D60): a greeting line on the first visit only, then straight
      // into the shop modal. The flag is transient (D62): it lives in vendorGreeted and
      // is reset on every instance / overworld enter — nothing is persisted.
      if (targetNpc.kind === "vendor") {
        var vendor = (RPG.Data.VENDORS && targetNpc.vendorId) ? RPG.Data.VENDORS[targetNpc.vendorId] : null;
        var vName = (vendor && vendor.name) || targetNpc.name;
        var greeting = null;
        if (!this.vendorGreeted[targetNpc.id]) {
          this.vendorGreeted[targetNpc.id] = true;
          greeting = (vendor && vendor.greeting) || "";
        }
        this._addLog(vName + ": " + (greeting || "What'll it be?"), "normal");
        this.activeDialog = null; // the modal is the surface; no dialog swallow next press
        return {
          type: "vendor",
          vendorId: targetNpc.vendorId,
          vendorName: vName,
          npcId: targetNpc.id,
          greeting: greeting
        };
      }
      // E38 (D168) — the forge (the Maren pattern, D88): the smith logs his line (first
      // visit only, the same transient flag as the vendor — never saved) and answers with
      // a `forge` event that main.js routes into the crafting modal.
      if (targetNpc.kind === "forge") {
        var fGreeting = null;
        if (!this.vendorGreeted[targetNpc.id]) {
          this.vendorGreeted[targetNpc.id] = true;
          fGreeting = targetNpc.dialogue || "";
        }
        this._addLog(targetNpc.name + ": " + (fGreeting || "The coals are hot. What are we making?"), "normal");
        this.activeDialog = null; // the modal is the surface; no dialog swallow next press
        return {
          type: "forge",
          npcId: targetNpc.id,
          npcName: targetNpc.name,
          greeting: fGreeting
        };
      }
      if (targetNpc.kind === "inn") {
        RPG.Engine.Party.restParty(this.partyState);
        this.pushToast(leader.tx, leader.ty, "HP & MP RESTORED!", "#4ade80");
        this._addLog(targetNpc.name + ": " + targetNpc.dialogue, "heal");
      } else {
        this._addLog(targetNpc.name + ": " + targetNpc.dialogue, "normal");
      }
      this.activeDialog = { speaker: targetNpc.name, text: targetNpc.dialogue };
      return { type: "npc", npc: targetNpc };
    }

    // 3. Facing a gathering node (E8) -> start a continuous life-skill session
    var frontCh = this.getTileChar(frontTx, frontTy);
    var node = RPG.Engine.LifeSkills ? RPG.Engine.LifeSkills.getNode(frontCh) : null;
    if (node) {
      this.startGathering(frontCh, frontTx, frontTy);
      return { type: "gather_start", glyph: frontCh, skillId: node.skillId, label: node.name };
    }

    // 3b. Facing a chest (E24) -> open it once and take the loot (D78)
    var chest = this._findObjectAt(frontTx, frontTy, "chest");
    if (chest) {
      this.cancelGathering("interact");
      if (chest.opened) {
        this._addLog("The chest is already empty.", "normal");
        return { type: "chest_empty", chestId: chest.id };
      }
      return this.openChest(chest);
    }

    // 4. Check facing a monster directly -> engage manual battle
    // (Dev Tools "Instance monsters: OFF" — RPG.DebugFlags.noMonsterBattles — skips this)
    if (!this._monsterBattlesOff()) {
      for (var m = 0; m < this.monsters.length; m++) {
        var mon = this.monsters[m];
        if (!mon.defeated && mon.tx === frontTx && mon.ty === frontTy) {
          this.cancelGathering("battle");
          return {
            type: "battle",
            encounterId: mon.encounterId,
            source: "instance_monster",
            monsterId: mon.id,
            label: mon.label
          };
        }
      }
    }

    return null;
  };

  // --- E8: Life skills & idle gathering ---------------------------------------
  // Continuous: interact once -> the node yields every `node.cycle` seconds until the
  // hero moves, interacts elsewhere, a battle/portal happens, or Stop is pressed.
  // Nodes never deplete. No partial yield on cancel.
  TileWorldEngine.prototype.startGathering = function (glyph, tx, ty) {
    var LS = RPG.Engine.LifeSkills;
    var node = LS && LS.getNode(glyph);
    if (!node || this.areaType !== "instance") return false;
    if (this.getTileChar(tx, ty) !== glyph) return false; // nodes only exist where their glyph is
    var cur = this.gathering;
    if (cur && cur.glyph === glyph && cur.tx === tx && cur.ty === ty && cur.instanceId === this.currentInstanceId) {
      return false; // already working this node — keep the running timer
    }
    var now = Date.now();
    this.gathering = {
      glyph: glyph,
      skillId: node.skillId,
      tx: tx,
      ty: ty,
      instanceId: this.currentInstanceId,
      startedAt: now,
      lastTickAt: now
    };
    this.gatherProgress = 0;
    // E13 (D149): the Gatherer branch's Swift Rhythm shortens the live cycle too.
    var startCycle = (RPG.Engine.TalentTree && RPG.Engine.TalentTree.effectiveCycle)
      ? RPG.Engine.TalentTree.effectiveCycle(node, this.partyState)
      : node.cycle;
    this._addLog(node.action + " " + node.name + " — yields every " + startCycle.toFixed(1) +
      "s. Move, battle or Stop to end.", "round");
    return true;
  };

  TileWorldEngine.prototype.cancelGathering = function (reason) {
    if (!this.gathering) return false;
    var node = RPG.Engine.LifeSkills ? RPG.Engine.LifeSkills.getNode(this.gathering.glyph) : null;
    this.gathering = null;
    this.gatherProgress = 0;
    if (reason === "stop" || reason === "pill") {
      this._addLog("Stopped gathering" + (node ? " " + node.name : "") + ".", "normal");
    }
    return true;
  };

  // True when the leader stands next to a node of the given glyph at (tx, ty) in this instance.
  TileWorldEngine.prototype.canGatherAt = function (tx, ty) {
    if (this.areaType !== "instance") return false;
    if (typeof tx !== "number" || typeof ty !== "number") return false;
    var LS = RPG.Engine.LifeSkills;
    if (!LS || !LS.getNode(this.getTileChar(tx, ty))) return false;
    var leader = this.getLeader();
    return !!leader && Math.abs(leader.tx - tx) + Math.abs(leader.ty - ty) === 1;
  };

  // Boot resume: only if the restored world still has the hero next to that same node.
  TileWorldEngine.prototype.resumeGathering = function (saved) {
    if (!saved || typeof saved !== "object") return false;
    var LS = RPG.Engine.LifeSkills;
    var node = LS && LS.getNode(saved.glyph);
    if (!node) return false;
    if (this.currentInstanceId !== saved.instanceId) return false;
    if (!this.canGatherAt(saved.tx, saved.ty)) return false;
    this.gathering = {
      glyph: saved.glyph,
      skillId: node.skillId,
      tx: saved.tx,
      ty: saved.ty,
      instanceId: this.currentInstanceId,
      startedAt: typeof saved.startedAt === "number" ? saved.startedAt : Date.now(),
      lastTickAt: Date.now()
    };
    this.gatherProgress = 0;
    this._addLog(node.action + " " + node.name + " again — idle gathering continues.", "round");
    return true;
  };

  TileWorldEngine.prototype._harvestNode = function (node) {
    var LS = RPG.Engine.LifeSkills;
    if (!LS) return null;
    if (!this.lifeSkillsState) {
      this.lifeSkillsState = RPG.Data.LIFE_SKILLS.createInitial(this.partyState);
    }
    var heroIds = (this.partyState && this.partyState.activeIds) || [];
    var ev = LS.applyHarvest(this.partyState, this.lifeSkillsState, heroIds, node, RPG.Rand.next);
    var leader = this.getLeader();
    if (leader) {
      this.pushToast(leader.tx, leader.ty,
        "+" + ev.qty + " " + ev.itemName + (ev.rareItemId ? " + " + ev.rareName : ""), "#fde047");
    }
    this._addLog("Gathered " + ev.itemName + " x" + ev.qty + (ev.rareItemId ? " + " + ev.rareName : "") +
      " — " + LS.skillName(node.skillId) + " +" + ev.xp + " XP.", "normal");
    var self = this;
    (ev.levelUps || []).forEach(function (lu) {
      self._addLog(LS.skillName(lu.skillId) + " reached level " + lu.to + "!", "victory");
    });
    // E36 — a life-skill level-up can complete a goal (skillMax); the engine raises a plain
    // flag and main.js runs its trophy check right away (no UI knowledge in here).
    if ((ev.levelUps || []).length) this.achievementDirty = true;
    return ev;
  };

  // Called from update(); `dt` is 0 while a modal is open (paused, never cancelled).
  TileWorldEngine.prototype._updateGathering = function (dt) {
    if (!this.gathering) return null;
    var LS = RPG.Engine.LifeSkills;
    if (!LS) return null;
    var node = LS.getNode(this.gathering.glyph);
    var leader = this.getLeader();
    var valid = !!node && this.areaType === "instance" &&
      this.currentInstanceId === this.gathering.instanceId && !!leader &&
      Math.abs(leader.tx - this.gathering.tx) + Math.abs(leader.ty - this.gathering.ty) === 1;
    if (!valid) {
      this.cancelGathering("moved_away");
      return null;
    }
    if (!(dt > 0)) return null;
    this.gatherProgress += dt;
    // E13 (D149): Swift Rhythm — the effective cycle time from the talent tree.
    var cycle = (RPG.Engine.TalentTree && RPG.Engine.TalentTree.effectiveCycle)
      ? RPG.Engine.TalentTree.effectiveCycle(node, this.partyState)
      : node.cycle;
    var lastEvent = null;
    var guard = 0;
    while (this.gatherProgress >= cycle && guard < 8) {
      this.gatherProgress -= cycle;
      guard += 1;
      lastEvent = this._harvestNode(node);
    }
    if (this.gatherProgress >= cycle) this.gatherProgress = 0;
    return lastEvent;
  };

  TileWorldEngine.prototype._dirToDelta = function (dir) {
    if (dir === "up") return { dx: 0, dy: -1 };
    if (dir === "down") return { dx: 0, dy: 1 };
    if (dir === "left") return { dx: -1, dy: 0 };
    return { dx: 1, dy: 0 };
  };

  TileWorldEngine.prototype._tryStartStep = function (dir, jog) {
    var leader = this.getLeader();
    leader.facing = dir;
    var delta = this._dirToDelta(dir);
    var ntx = leader.tx + delta.dx;
    var nty = leader.ty + delta.dy;

    // In instances, stepping directly into a roaming monster initiates a manual battle
    // (Dev Tools "Instance monsters: OFF" — RPG.DebugFlags.noMonsterBattles — the monsters
    // are harmless: the bump just walks on through the tile)
    if (this.areaType === "instance" && !this._monsterBattlesOff()) {
      for (var m = 0; m < this.monsters.length; m++) {
        var mon = this.monsters[m];
        if (!mon.defeated && mon.tx === ntx && mon.ty === nty) {
          this.autoPath = [];
          return {
            type: "battle",
            encounterId: mon.encounterId,
            source: "instance_monster",
            monsterId: mon.id,
            label: mon.label
          };
        }
      }
    }

    if (!this.isTileWalkable(ntx, nty)) {
      this.autoPath = [];
      return null;
    }

    // E8 — walking away ends the gathering session (no partial yield)
    this.cancelGathering("move");

    // Shift caterpillar chain cleanly tile-by-tile
    var prevPositions = this.partyChain.map(function (slot) {
      return { tx: slot.tx, ty: slot.ty };
    });

    leader.prevTx = leader.tx;
    leader.prevTy = leader.ty;
    leader.tx = ntx;
    leader.ty = nty;

    for (var i = 1; i < this.partyChain.length; i++) {
      var slot = this.partyChain[i];
      var target = prevPositions[i - 1];
      slot.prevTx = slot.tx;
      slot.prevTy = slot.ty;
      if (target.tx !== slot.tx || target.ty !== slot.ty) {
        this._faceToward(slot, target.tx, target.ty);
        slot.tx = target.tx;
        slot.ty = target.ty;
      }
    }

    // T0193: gait — Shift-held jog runs the same tile step 1.6x faster (jog clip); disabled on overworld.
    this.jogging = (this.areaType !== "overworld") && !!jog;
    this.stepDuration = this.jogging ? this.baseStepDuration / this.jogSpeedMult : this.baseStepDuration;
    this.stepProgress = 0;
    this.stepCount += 1;
    // E36 (D151): the steps-taken counter for the Wanderer / Pathfinder trophies.
    if (RPG.Engine.Achievements) RPG.Engine.Achievements.bump(this.partyState, "steps", 1);
    this.activeDialog = null;
    return null;
  };

  TileWorldEngine.prototype._onStepComplete = function () {
    var leader = this.getLeader();
    var ch = this.getTileChar(leader.tx, leader.ty);

    // E1: one fire-and-forget footstep per completed tile step (self-throttled in sfx.js;
    // a no-op in headless tests where no AudioContext exists).
    // T0193: gait-aware cadence — jog steps are 1.6x shorter and land a touch brighter.
    if (RPG.Engine.Sfx) RPG.Engine.Sfx.play("step", { pitch: this.jogging ? 1.12 : 1.0 });
    this.jogging = false;

    // E81 — THE ONE DOORWAY RULE: an authored portal record answers on any map (the
    // overworld's gates + the town's three gates + the woods' west door). The rift gate
    // still never teleports — sealed / open event only (E3 layer B, D16).
    var door = this._findPortalAt(leader.tx, leader.ty);
    if (door) {
      if (door.kind === "rift") return this._onRiftTile(door);
      var doorEvent = this._usePortal(door);
      if (doorEvent) return doorEvent;
    }

    if (this.areaType === "overworld") {
      this._riftTileKey = ""; // stepped off the gate -> the next visit answers again


      // Check Pokémon-style Wild Area random encounter roll
      // (Dev Tools "Overworld wild encounters: OFF" — RPG.DebugFlags.noWildEncounters — skips it)
      var wild = this.currentMap.wildTiles && this.currentMap.wildTiles[ch];
      if (wild && !this._wildEncountersOff()) {
        if (this.safeSteps > 0) {
          this.safeSteps -= 1;
        } else if (RPG.Rand.chance(wild.rate)) {
          this.safeSteps = 4;
          this.autoPath = [];
          this._addLog("Wild encounter in " + wild.zoneName + "!", "weak");
          // E73 (D240) — Outward Pressure: +1 enemy level per 4 tiles from Elcid, cap +6.
          // Pure helper, so a missing module simply means no bonus.
          var levelBonus = RPG.Engine.EncounterScaling
            ? RPG.Engine.EncounterScaling.levelBonus(leader.tx, leader.ty)
            : 0;
          return {
            type: "battle",
            encounterId: wild.encounterId,
            source: "wild",
            zoneName: wild.zoneName,
            levelBonus: levelBonus,
            // T0136 "Biome Plates": the wild row's biome theme rides the battle event —
            // an explicit theme here beats the area fallback in main.js.
            theme: wild.theme || null
          };
        }
      }
    } else if (this.areaType === "instance") {
      // Check Exit portal tiles ('E') back to Overworld
      if (ch === "E") {
        // E4 — on a generated floor the 'E' glyph is that floor's stairs: the run engine
        // (main.js) decides whether it descends or ends the run; the leader stays put.
        if (this.currentMap && this.currentMap.generated) {
          this.autoPath = [];
          return { type: "run_stairs", floor: this.currentMap.floor || 1 };
        }
        this.enterOverworld(this.overworldReturnPos);
        return { type: "exit_instance" };
      }

      // E24 — walk-on trap on the tile the leader just entered (D27/D84)
      var trapEvent = this._triggerTrapAt(leader.tx, leader.ty);
      if (trapEvent) {
        this.autoPath = [];
        this.autoPathTiles = [];
        return trapEvent;
      }

      // E81 — the quiet district label: answer once when the leader walks into a new one.
      // Deferred while a tap-to-interact completes on this very step (the interact must land).
      var dist = this._districtAt(leader.tx, leader.ty);
      var distId = dist ? dist.id : null;
      if (distId !== this._districtId && !(this.pendingInteract && this.autoPath.length === 0)) {
        this._districtId = distId;
        if (dist) return { type: "district_enter", districtId: dist.id, name: dist.name };
      }
    }

    return null;
  };

  TileWorldEngine.prototype._updateInstanceMonsters = function (dt) {
    if (this.areaType !== "instance") return null;
    var leader = this.getLeader();
    var dirs = [
      { dir: "up", dx: 0, dy: -1 },
      { dir: "down", dx: 0, dy: 1 },
      { dir: "left", dx: -1, dy: 0 },
      { dir: "right", dx: 1, dy: 0 }
    ];

    for (var i = 0; i < this.monsters.length; i++) {
      var mon = this.monsters[i];
      if (mon.defeated) continue;

      if (mon.moveProgress < 1) {
        mon.moveProgress = Math.min(1, mon.moveProgress + dt / 0.22);
      }

      if (mon.stationary) continue;

      mon.stepTimer -= dt;
      if (mon.stepTimer <= 0 && mon.moveProgress >= 1) {
        mon.stepTimer = mon.stepInterval * (0.85 + RPG.Rand.next() * 0.35);

        // Pick a walkable adjacent tile within 3 tiles of home (classic Lufia II tile roaming)
        var options = [];
        for (var d = 0; d < dirs.length; d++) {
          var nx = mon.tx + dirs[d].dx;
          var ny = mon.ty + dirs[d].dy;
          if (Math.abs(nx - mon.homeTx) + Math.abs(ny - mon.homeTy) > 3) continue;
          // Allow stepping onto player tile to trigger manual battle!
          if (nx === leader.tx && ny === leader.ty) {
            // Dev Tools "Instance monsters: OFF" — the monster never walks onto the leader
            // (its leader-tile option is skipped, so it picks another step or stays put)
            if (this._monsterBattlesOff()) continue;
            mon.facing = dirs[d].dir;
            return {
              type: "battle",
              encounterId: mon.encounterId,
              source: "instance_monster",
              monsterId: mon.id,
              label: mon.label
            };
          }
          if (this.isTileWalkable(nx, ny, mon.id)) {
            options.push({ dir: dirs[d].dir, tx: nx, ty: ny });
          }
        }

        if (options.length > 0) {
          var chosen = options[RPG.Rand.int(options.length)];
          mon.prevTx = mon.tx;
          mon.prevTy = mon.ty;
          mon.tx = chosen.tx;
          mon.ty = chosen.ty;
          mon.facing = chosen.dir;
          mon.moveProgress = 0;
          mon.stepFrame = mon.stepFrame ? 0 : 1;
        }
      }
    }

    return null;
  };

  TileWorldEngine.prototype.update = function (dt, inputKeys, opts) {
    this.time += dt;

    // Portal transition lock: decay the grace timer, then ask the hold guard whether
    // movement input is still suppressed (clears itself once no direction key is held).
    if (this.transitionLock > 0) {
      this.transitionLock = Math.max(0, this.transitionLock - dt);
    }
    var movementLocked = this._isMovementInputLocked(inputKeys);

    if (this.tapIndicator) {
      this.tapIndicator.timer -= dt;
      if (this.tapIndicator.timer <= 0) this.tapIndicator = null;
    }

    this.toasts = this.toasts.filter(function (t) {
      t.age += dt;
      return t.age < t.duration;
    });

    // Advance active step interpolation
    if (this.stepProgress < 1) {
      this.stepProgress = Math.min(1, this.stepProgress + dt / this.stepDuration);
      if (this.stepProgress >= 1) {
        var stepEvent = this._onStepComplete();
        if (stepEvent) return stepEvent;

        // If tap-walking to an NPC/resource finished, automatically face & interact
        if (this.autoPath.length === 0 && this.pendingInteract) {
          var pi = this.pendingInteract;
          this.pendingInteract = null;
          var ldr = this.getLeader();
          if (Math.abs(ldr.tx - pi.tx) + Math.abs(ldr.ty - pi.ty) === 1) {
            this._faceToward(ldr, pi.tx, pi.ty);
            var interEv = this.interact();
            if (interEv) return interEv;
          }
        }
      }
    }

    // If idle on a tile, read optional keyboard input or next BFS tap/click step
    // (suppressed while the portal transition lock is armed — see _armTransitionLock)
    if (this.stepProgress >= 1 && !movementLocked) {
      var wantedDir = null;
      if (inputKeys) {
        if (inputKeys.up) wantedDir = "up";
        else if (inputKeys.down) wantedDir = "down";
        else if (inputKeys.left) wantedDir = "left";
        else if (inputKeys.right) wantedDir = "right";
      }

      if (wantedDir) {
        this.autoPath = [];
        this.autoPathTiles = [];
        this.pendingInteract = null;
        var moveEvent = this._tryStartStep(wantedDir, !!(inputKeys && inputKeys.sprint));
        if (moveEvent) return moveEvent;
      } else if (this.autoPath.length > 0) {
        var nextDir = this.autoPath.shift();
        if (this.autoPathTiles.length > 0) this.autoPathTiles.shift();
        var autoEvent = this._tryStartStep(nextDir);
        if (autoEvent) return autoEvent;
      }
    }

    // E8 — continuous gathering: paused while a modal is open (dt 0), never cancelled by it
    var gatherEvent = this._updateGathering(opts && opts.modalOpen ? 0 : dt);
    if (gatherEvent) return gatherEvent;

    // Update roaming Lufia-style monsters inside Instances
    var monsterEvent = this._updateInstanceMonsters(dt);
    if (monsterEvent) return monsterEvent;

    return null;
  };

  // --- Save/Load helpers: durable-only world snapshot -------------------------
  TileWorldEngine.prototype.serialize = function () {
    var leader = this.getLeader();
    return {
      areaType: this.areaType,
      currentInstanceId: this.currentInstanceId,
      leader: {
        tx: leader ? leader.tx : this.currentMap.spawn.tx,
        ty: leader ? leader.ty : this.currentMap.spawn.ty,
        facing: (leader && leader.facing) || "down"
      },
      overworldReturnPos: { tx: this.overworldReturnPos.tx, ty: this.overworldReturnPos.ty },
      defeatedMonstersByInstance: JSON.parse(JSON.stringify(this.defeatedMonstersByInstance || {})),
      openedChestsByInstance: JSON.parse(JSON.stringify(this.openedChestsByInstance || {}))
    };
  };

  // Rebuilds the world into a saved state. Safe to call on a freshly constructed engine.
  TileWorldEngine.prototype.restore = function (data) {
    if (!data || typeof data !== "object") return false;
    this.defeatedMonstersByInstance = (data.defeatedMonstersByInstance && typeof data.defeatedMonstersByInstance === "object")
      ? JSON.parse(JSON.stringify(data.defeatedMonstersByInstance))
      : {};
    // E24 — defensive default: an older save has no openedChestsByInstance key (no schema bump).
    this.openedChestsByInstance = (data.openedChestsByInstance && typeof data.openedChestsByInstance === "object")
      ? JSON.parse(JSON.stringify(data.openedChestsByInstance))
      : {};

    var savedReturn = data.overworldReturnPos;
    var hasReturn = savedReturn && typeof savedReturn.tx === "number" && typeof savedReturn.ty === "number";

    if (data.areaType === "instance" && data.currentInstanceId && this._resolveMap(data.currentInstanceId)) {
      this.enterInstance(data.currentInstanceId);
    } else {
      if (hasReturn) this.overworldReturnPos = { tx: savedReturn.tx, ty: savedReturn.ty };
      this.enterOverworld(this.overworldReturnPos);
    }
    if (hasReturn) this.overworldReturnPos = { tx: savedReturn.tx, ty: savedReturn.ty };

    var leader = data.leader || {};
    if (typeof leader.tx === "number" && typeof leader.ty === "number" &&
        this.isTileWalkable(leader.tx, leader.ty)) {
      this._initPartyChain(leader.tx, leader.ty, leader.facing || "down");
    }

    this.autoPath = [];
    this.autoPathTiles = [];
    this.pendingInteract = null;
    this.tapIndicator = null;
    this.activeDialog = null;
    return true;
  };

  RPG.Engine.TileWorldEngine = TileWorldEngine;
})((window.RPG = window.RPG || {}));
