#!/usr/bin/env node
"use strict";

var fs = require("fs");
var path = require("path");
var vm = require("vm");
var assert = require("assert");

var rootDir = path.resolve(__dirname, "..");

function createSandbox() {
  var sandbox = {
    window: {},
    console: console,
    Math: Object.create(Math),
    Object: Object,
    Array: Array,
    String: String,
    Number: Number,
    Boolean: Boolean,
    parseInt: parseInt,
    parseFloat: parseFloat,
    isNaN: isNaN
  };
  sandbox.window = sandbox;
  sandbox.RPG = {};
  vm.createContext(sandbox);
  return sandbox;
}

function loadScript(sandbox, relPath) {
  var fullPath = path.join(rootDir, relPath);
  var code = fs.readFileSync(fullPath, "utf8");
  vm.runInContext(code, sandbox, { filename: relPath });
}

var sandbox = createSandbox();
var coreScripts = [
  "src/version.js",
  "src/data/elements.js",
  "src/data/statuses.js",
  "src/data/skills.js",
  "src/data/gear.js",
  "src/data/items.js",
  "src/data/heroes.js",
  "src/data/monsters.js",
  "src/data/enemies.js",
  "src/data/worldMaps.js",
  "src/data/lore.js",
  "src/engine/formulas.js",
  "src/engine/party.js",
  "src/engine/battleEngine.js",
  "src/engine/worldEngine.js",
  "src/engine/saveManager.js",
  "src/engine/sfx.js"
];

coreScripts.forEach(function (relPath) {
  loadScript(sandbox, relPath);
});

var RPG = sandbox.RPG;

// 1. Version metadata check
assert.ok(RPG.VERSION && typeof RPG.VERSION.tag === "string", "RPG.VERSION.tag should exist");
assert.match(RPG.VERSION.tag, /^v\d+\.\d+\.\d+-(alpha|beta)\.\d{3}$/, "Version tag must match vX.Y.Z-(alpha|beta).NNN");

// 2. Party state, starter companion Wayay in the 5th Monster slot, & Global Bag
var party = RPG.Engine.Party.createInitialPartyState();
assert.strictEqual(party.activeIds.length, 4, "Should start with 4 active heroes");
assert.ok(party.companionMonster, "5th Companion Monster slot should start filled with the starter");
assert.strictEqual(party.companionMonster.monsterId, "wayay", "Starter companion should be Wayay");
assert.strictEqual(party.monsterStable.length, 0, "Monster stable should start empty");
assert.ok(RPG.Engine.Party.getBagEntries(party).length >= 3, "Global Bag should start with starter provisions");

party.roster.kael.hp = 40;
var usedItem = RPG.Engine.Party.useBagItem(party, "healing_herb");
assert.ok(usedItem && party.roster.kael.hp > 40, "Using Healing Herb from Global Bag should heal party");

// 3. Battle engine pure combat test
var engine = new RPG.Engine.BattleEngine(party, RPG.Data.ENCOUNTERS[0]);
assert.strictEqual(engine.round, 1, "Battle should start on round 1");
assert.strictEqual(engine.canFlee().allowed, true, "Flee should currently always be allowed");
assert.strictEqual(engine.getHeroes().length, 5, "Battle should have 4 hero units + 1 companion monster");
assert.strictEqual(engine.getEnemies().length, 3, "Meadow Patrol should have 3 monsters");
for (var step = 0; step < 5; step++) {
  if (engine.phase === "victory" || engine.phase === "defeat") break;
  var active = engine.getActiveUnit();
  if (active.side === "hero") {
    engine.executeTurn({ type: "attack", targetId: engine.getAliveBySide("enemy")[0].id });
  } else {
    engine.executeTurn(null);
  }
  if (engine.phase !== "victory" && engine.phase !== "defeat") engine.advanceTurn();
}

// 4. Strict 4-directional tile-grid Overworld + 2-tile Village portal + Wild Area test
assert.strictEqual(RPG.Data.OVERWORLD_MAP.grid.length, RPG.Data.OVERWORLD_MAP.rows, "Overworld row count mismatch");
RPG.Data.OVERWORLD_MAP.grid.forEach(function (row, idx) {
  assert.strictEqual(row.length, RPG.Data.OVERWORLD_MAP.cols, "Overworld row " + idx + " width mismatch");
});
Object.keys(RPG.Data.INSTANCES).forEach(function (id) {
  var inst = RPG.Data.INSTANCES[id];
  assert.strictEqual(inst.grid.length, inst.rows, inst.id + " row count mismatch");
  inst.grid.forEach(function (row, idx) {
    assert.strictEqual(row.length, inst.cols, inst.id + " row " + idx + " width mismatch");
  });
});

// 4b. World vocabulary: Tutorial Island is the subcontinent we play on, Alefia is the world
assert.strictEqual(RPG.Data.OVERWORLD_MAP.name, "Tutorial Island", "Overworld should be named Tutorial Island");
assert.strictEqual(RPG.Data.OVERWORLD_MAP.region, "Alefia", "Tutorial Island's parent world should be Alefia");
assert.ok(RPG.Data.LORE && RPG.Data.getLoreEntry("tutorial_island"), "Lore glossary should define tutorial_island");
assert.strictEqual(RPG.Data.getLoreEntry("tutorial_island").parent, "alefia", "Tutorial Island lore should point at Alefia");
assert.strictEqual(RPG.Data.getLoreEntry("nope"), null, "Unknown lore ids should return null");

var world = new RPG.Engine.TileWorldEngine(party);
assert.strictEqual(world.areaType, "overworld", "Should start on the Overworld");
assert.strictEqual(world.partyChain.length, 5, "Should track 4 hero followers + 1 companion follower slot");

// Test village-only party follower rendering rule
assert.strictEqual(world.shouldRenderPartyFollowers(), false, "Overworld should render single lead hero only (no party snake)");

// Test multi-step tap/click BFS pathing (e.g. 2 tiles up and 1 tile left from spawn (13,8) -> (12,6))
world.safeSteps = 10;
var okPath = world.setTileWalkTarget(12, 6);
assert.strictEqual(okPath, true, "Tap-to-walk should compute multi-step 4-directional path");
assert.strictEqual(world.autoPath.length, 3, "2 up + 1 left should be a 3-step tile path");
for (var s = 0; s < 3; s++) {
  world.update(0.01, {});
  world.update(0.2, {});
}
assert.strictEqual(world.getLeader().tx, 12, "Leader should reach target tx=12");
assert.strictEqual(world.getLeader().ty, 6, "Leader should reach target ty=6");

// Reset to spawn and walk south onto the 2-tile Elcid Village portal
world.enterOverworld(RPG.Data.OVERWORLD_MAP.spawn);
world.update(0.01, { down: true });
var enterEv = world.update(0.2, {});
assert.ok(enterEv && enterEv.type === "enter_instance" && enterEv.instanceId === "instance_elcid", "Stepping onto 2-tile village should enter Elcid Village");
assert.strictEqual(world.areaType, "instance", "Should now be inside Elcid Village instance");
assert.strictEqual(world.shouldRenderPartyFollowers(), true, "Village instance should render full party follower snake");
assert.ok(world.npcs.length >= 2, "Elcid Village should have NPCs");

// Test tapping Selina from afar -> walks adjacent and auto-opens dialogue
var selina = world.npcs[0];
assert.strictEqual(world.setTileWalkTarget(selina.tx, selina.ty), true, "Tapping NPC should path adjacent");
for (var k = 0; k < 20 && !world.activeDialog; k++) {
  world.update(0.01, {});
  world.update(0.2, {});
}
assert.ok(world.activeDialog && world.activeDialog.speaker === selina.name, "Arriving at tapped NPC should auto-interact");

// Test exiting back to Overworld by stepping south onto 'E' tile
world.enterInstance("instance_elcid");
world.update(0.01, { down: true });
var exitEv = world.update(0.2, {});
assert.ok(exitEv && exitEv.type === "exit_instance", "Stepping onto exit tile should return to Overworld");
assert.strictEqual(world.areaType, "overworld", "Should be back on Overworld");

// Test entering Whispering Woods & Sinistral Peak Dungeon (single hero only, roaming monsters)
world.enterInstance("instance_woods");
assert.strictEqual(world.areaType, "instance");
assert.strictEqual(world.shouldRenderPartyFollowers(), false, "Overworld instance should render single hero");
assert.ok(world.monsters.length >= 2, "Whispering Woods should have visible tile-walking monsters");
var m0 = world.monsters[0];
assert.ok(["up", "down", "left", "right"].indexOf(m0.facing) !== -1, "Monster should have directional facing");

world.enterInstance("instance_tower");
assert.strictEqual(world.shouldRenderPartyFollowers(), false, "Dungeon instance should render single hero only");

// Test wild area random battle roll on Overworld tall grass
world.enterOverworld({ tx: 16, ty: 8 });
world.safeSteps = 0;
sandbox.Math.random = function () { return 0.01; };
world.update(0.01, { right: true });
var wildEv = world.update(0.2, {});
assert.ok(wildEv && wildEv.type === "battle" && wildEv.source === "wild", "Walking in wild tall grass should trigger manual random battle");

// 5. Verify 2.5D Camera projection <-> inverse ground raycast round-trip accuracy across tilt pitches
loadScript(sandbox, "src/render/worldCanvas.js");
var cam = new RPG.Render.Camera25D(960, 460);
[78, 65, 50].forEach(function (pitch) {
  cam.configure({ targetX: 448, targetY: 256, pitchDeg: pitch, fovDeg: 28, zoom: 1.05 });
  var pt = cam.project(512, 300, 0);
  var inv = cam.unprojectGround(pt.x, pt.y);
  assert.ok(Math.abs(inv.wx - 512) < 0.05 && Math.abs(inv.wy - 300) < 0.05, "Camera25D round-trip failed at pitch " + pitch);
});

// 6. Verify enriched combat spell VFX events
var spellBattle = new RPG.Engine.BattleEngine(party, RPG.Data.ENCOUNTERS[0]);
var firstHero = spellBattle.getHeroes()[0];
spellBattle.turnOrder = [firstHero.id];
spellBattle.turnIndex = 0;
spellBattle.activeUnitId = firstHero.id;
var spellEvs = spellBattle.executeTurn({ type: "skill", skillId: "spark_bolt", targetId: spellBattle.getEnemies()[0].id });
assert.ok(spellEvs.some(function (e) { return e.type === "lunge" && e.pose === "cast"; }), "Magic spell should emit cast pose lunge");
assert.ok(spellEvs.some(function (e) { return e.type === "vfx" && e.isMagic === true && e.effect === "fire"; }), "Spark should emit magic fire VFX");

// 7. Companion monster system (Wayay, catching, stable, capture odds, back views, follower)
// 7a. Species data integrity
Object.keys(RPG.Data.ENEMIES).forEach(function (enemyId) {
  var tmpl = RPG.Data.ENEMIES[enemyId];
  if (!tmpl.monsterId) return;
  assert.ok(RPG.Data.MONSTERS[tmpl.monsterId], enemyId + " should reference a valid monsterId");
});
Object.keys(RPG.Data.MONSTERS).forEach(function (speciesId) {
  var sp = RPG.Data.MONSTERS[speciesId];
  assert.ok(RPG.Data.ELEMENTS[sp.element], speciesId + " primary element must exist in ELEMENTS");
  RPG.Data.getMonsterElementIds(sp).forEach(function (elId) {
    assert.ok(RPG.Data.ELEMENTS[elId], speciesId + " element '" + elId + "' must exist in ELEMENTS");
  });
  (sp.learnset || []).forEach(function (entry) {
    var sk = RPG.Data.SKILLS[entry.skillId];
    assert.ok(sk, speciesId + " learnset references missing skill " + entry.skillId);
    assert.strictEqual(sk.kind, "magic", speciesId + " monster moves should be kind 'magic'");
  });
});
assert.strictEqual(JSON.stringify(RPG.Data.getMonsterElementIds(RPG.Data.MONSTERS.wayay)), '["water","phantom"]', "Wayay should be dual-element water + phantom");
assert.strictEqual(RPG.Data.getMonsterElementLabel(RPG.Data.MONSTERS.wayay), "Water / Phantom", "Wayay element label should read Water / Phantom");
assert.ok(RPG.Data.STATUSES.phased, "phased status should exist for Wayay's Phase Shift");
assert.strictEqual(RPG.Data.SKILLS.wayay_phase.statusEffect.id, "phased", "Phase Shift should apply the phased status");

// 7b. Starter Wayay stats, moves and separate companion EXP stream
var wayay = party.companionMonster;
assert.strictEqual(wayay.level, 1, "Wayay should start at Lv 1 (MONSTER_TUNING.catchStartLevel)");
assert.strictEqual(RPG.Engine.Party.computeMonsterStats(wayay).maxHp, RPG.Data.MONSTERS.wayay.baseStats.maxHp, "Lv 1 monster stats should equal baseStats");
assert.ok(RPG.Engine.Party.getMonsterSkills(wayay).some(function (sk) { return sk.id === "wayay_splash"; }), "Wayay should know Splash at Lv 1");
var meadowExp = RPG.Data.ENCOUNTERS[0].enemies.reduce(function (sum, id) { return sum + RPG.Data.ENEMIES[id].exp; }, 0);
var expRes = RPG.Engine.Party.grantExp(party, meadowExp);
assert.ok(expRes.monsterResults && expRes.monsterResults.length === 1, "Companion should gain EXP on its own stream");
assert.ok(expRes.monsterResults[0].gainedExp > 0, "Companion should receive battle EXP");

// 7c. Capture odds: tension-first at full HP, rises when weakened, Easy Catch forces 100%
var captureBattle = new RPG.Engine.BattleEngine(party, RPG.Data.ENCOUNTERS[0]);
var companionUnit = captureBattle.getCompanionUnit();
assert.ok(companionUnit && companionUnit.isMonster && companionUnit.view === "back" && companionUnit.heroId === null, "Companion should fight as a hero-side back-view unit");
assert.strictEqual(captureBattle.getHeroes().length, 5, "Battle should have 4 heroes + 1 companion monster");
assert.strictEqual(captureBattle.getCatchableEnemies().length, 3, "Meadow Patrol should expose 3 catchable monsters");
var slimeUnit = captureBattle.getCatchableEnemies()[0];
var fullHpChance = RPG.Engine.Formulas.calculateCaptureChance(companionUnit, slimeUnit);
assert.ok(fullHpChance.chance >= 0.15 && fullHpChance.chance <= 0.25, "Full HP catch chance should sit in the 15-25% tension band");
slimeUnit.hp = 1;
slimeUnit.statuses = { stun: 1, poison: 3 };
var lowHpChance = RPG.Engine.Formulas.calculateCaptureChance(companionUnit, slimeUnit);
assert.ok(lowHpChance.chance > fullHpChance.chance, "Weakened + statused monsters should be easier to catch");
assert.ok(lowHpChance.chance <= 0.95, "Catch chance must respect the 0.95 hard cap");
RPG.DebugFlags.easyCatch = true;
assert.strictEqual(RPG.Engine.Formulas.calculateCaptureChance(companionUnit, slimeUnit).percent, 100, "Easy Catch dev flag should force a 100% catch");
RPG.DebugFlags.easyCatch = false;

// 7d. Catch command fills the stable and is recorded on the engine
captureBattle.activeUnitId = companionUnit.id;
captureBattle.phase = "player_input";
var catchEvs = captureBattle.executeTurn({ type: "catch", targetId: slimeUnit.id });
assert.ok(catchEvs.some(function (e) { return e.type === "vfx" && e.effect === "catch_success"; }), "Catch should emit catch_success VFX");
assert.strictEqual(party.monsterStable.length, 1, "Caught monster should be added to the stable");
assert.strictEqual(party.monsterStable[0].monsterId, "blighted_carrion", "Caught species should match the targeted enemy");
assert.strictEqual(party.monsterStable[0].level, 1, "Caught monsters currently join at Lv 1");
assert.strictEqual(captureBattle.caughtMonsters.length, 1, "Engine should record caught monsters");

// 7e. Uncatchable species are excluded from catch targets and refuse catch attempts
var bossBattle = new RPG.Engine.BattleEngine(party, RPG.Data.ENCOUNTERS[1]);
assert.ok(bossBattle.getCatchableEnemies().every(function (u) { return u.monsterId !== "ossuary_behemoth"; }), "Ossuary Behemoth should not be catchable");
var golemUnit = bossBattle.getEnemies().filter(function (u) { return u.monsterId === "ossuary_behemoth"; })[0];
assert.ok(golemUnit && golemUnit.catchable === false, "Behemoth unit should be flagged uncatchable");
var bossCompanion = bossBattle.getCompanionUnit();
bossBattle.activeUnitId = bossCompanion.id;
bossBattle.phase = "player_input";
var denyEvs = bossBattle.executeTurn({ type: "catch", targetId: golemUnit.id });
assert.ok(denyEvs.some(function (e) { return e.type === "float_text" && e.text === "UNCATCHABLE"; }), "Catch on an uncatchable species should be refused");

// 7f. Companion swapping keeps Wayay available in the stable
assert.strictEqual(RPG.Engine.Party.setCompanionMonster(party, party.monsterStable[0].uid), true, "Should be able to swap a stable monster into the companion slot");
assert.strictEqual(party.companionMonster.monsterId, "blighted_carrion", "Promoted monster should become the active companion");
assert.strictEqual(party.monsterStable.length, 1, "Previous companion should move to the stable");
assert.strictEqual(party.monsterStable[0].monsterId, "wayay", "Wayay should now be waiting in the stable");
RPG.Engine.Party.setCompanionMonster(party, party.monsterStable[0].uid);
assert.strictEqual(party.companionMonster.monsterId, "wayay", "Wayay should be able to return to the companion slot");

// 7g. Cosmetic companion follower renders on Overworld + Villages only
assert.strictEqual(world.shouldRenderCompanionFollower(), true, "Companion follower should render on the Overworld");
world.enterInstance("instance_elcid");
assert.strictEqual(world.shouldRenderCompanionFollower(), true, "Companion follower should render in Elcid Village");
world.enterInstance("instance_tower");
assert.strictEqual(world.shouldRenderCompanionFollower(), false, "Companion follower should be skipped in dungeons/towers");

// (final PASS log is emitted after the async save/load tests)

// 8. Save/Load persistence (Task A) — async tail
function makeMemoryStorage() {
  var map = {};
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem: function (k, v) { map[k] = String(v); },
    removeItem: function (k) { delete map[k]; }
  };
}

var saveStorage = makeMemoryStorage();
var saves = RPG.Engine.SaveManager;
saves.setStorage(saveStorage);

var saveParty = RPG.Engine.Party.createInitialPartyState();
saveParty.roster.kael.exp = 123;
saveParty.roster.kael.hp = 17;
saveParty.bag.healing_herb = 9;
var saveWorld = new RPG.Engine.TileWorldEngine(saveParty);
saveWorld.enterInstance("instance_woods");
saveWorld.defeatedMonstersByInstance.instance_woods = { fake_wolf: true };

saves.save({ party: RPG.Engine.Party.serialize(saveParty), world: saveWorld.serialize() })
  .then(function (res) {
    // 8a. Save + peek + load round-trip
    assert.strictEqual(res.ok, true, "Save should succeed");
    assert.strictEqual(res.revision, 1, "First save should be revision 1");
    return saves.peek();
  })
  .then(function (info) {
    assert.strictEqual(info.exists, true, "peek should report an existing save");
    assert.strictEqual(info.compatible, true, "A same-version save must be compatible");
    return saves.load();
  })
  .then(function (res) {
    assert.strictEqual(res.ok, true, "Load should succeed for a compatible save");
    var partyBack = RPG.Engine.Party.rehydrate(res.envelope.party);
    assert.ok(partyBack, "Rehydrate should return a party state");
    assert.strictEqual(partyBack.roster.kael.exp, 123, "Hero EXP should round-trip");
    assert.strictEqual(partyBack.roster.kael.hp, 17, "Hero HP should round-trip");
    assert.strictEqual(partyBack.bag.healing_herb, 9, "Bag quantities should round-trip");
    assert.strictEqual(partyBack.companionMonster.monsterId, "wayay", "Companion monster should round-trip");
    assert.strictEqual(partyBack.activeIds.length, 4, "Active party should round-trip");

    // UID counters must rehydrate above the saved UIDs (no collisions for new gear/monsters)
    var uidNum = function (m) { return parseInt(String(m.uid).replace(/^m_/, ""), 10) || 0; };
    var maxSavedUid = Math.max.apply(null, [partyBack.companionMonster].concat(partyBack.monsterStable).map(uidNum));
    var newMonster = RPG.Engine.Party.createMonsterInstance("wayay", 1, "wild");
    assert.ok(uidNum(newMonster) > maxSavedUid, "Monster UID counter must continue above the saved UIDs");

    // World round-trip
    var worldBack = new RPG.Engine.TileWorldEngine(partyBack);
    assert.strictEqual(worldBack.restore(res.envelope.world), true, "World restore should succeed");
    assert.strictEqual(worldBack.areaType, "instance", "Restored world should be inside the saved instance");
    assert.strictEqual(worldBack.currentInstanceId, "instance_woods", "Restored instance id should match");
    assert.strictEqual(worldBack.defeatedMonstersByInstance.instance_woods.fake_wolf, true, "Defeated monsters should round-trip");

    // 8b. Stale version (reset-on-any-version)
    var stale = JSON.parse(saveStorage.getItem(saves.KEY));
    stale.gameVersion = "v0.0.1-alpha.001";
    saveStorage.setItem(saves.KEY, JSON.stringify(stale));
    return saves.peek();
  })
  .then(function (info) {
    assert.strictEqual(info.exists, true, "Stale save should still exist");
    assert.strictEqual(info.compatible, false, "An older-version save must be incompatible");
    return saves.load();
  })
  .then(function (res) {
    assert.strictEqual(res.ok, false, "load() must refuse a stale-version save");
    assert.strictEqual(res.reason, "stale_version", "Refusal reason should be stale_version");
    return saves.clear();
  })

  .then(function () {
    // 8c. Backup fallback when the primary save is corrupt
    assert.strictEqual(saveStorage.getItem(saves.KEY), null, "clear() should remove the primary save");
    assert.strictEqual(saveStorage.getItem(saves.BACKUP_KEY), null, "clear() should remove the backup save");

    var p1 = RPG.Engine.Party.createInitialPartyState();
    var w1 = new RPG.Engine.TileWorldEngine(p1);
    return saves.save({ party: RPG.Engine.Party.serialize(p1), world: w1.serialize() })
      .then(function () {
        p1.roster.kael.exp = 777;
        return saves.save({ party: RPG.Engine.Party.serialize(p1), world: w1.serialize() });
      })
      .then(function () {
        saveStorage.setItem(saves.KEY, "{not valid json");
        return saves.peek();
      })
      .then(function (info) {
        assert.strictEqual(info.exists, true, "Backup should keep the save alive when the primary is corrupt");
        assert.strictEqual(info.source, "backup", "Corrupt primary should fall back to the backup slot");
        return saves.load();
      })
      .then(function (res) {
        assert.strictEqual(res.ok, true, "Load should fall back to the backup");
        assert.strictEqual(res.source, "backup", "Load source should be backup");
        assert.strictEqual(res.envelope.party.roster.kael.exp, 0, "Backup should hold the previous save");
      });
  })
  .then(function () {
    // 8d. Save Code export -> clear -> import round-trip (and garbage rejection)
    return saves.exportCode().then(function (code) {
      assert.ok(code && code.indexOf("SC1:") === 0, "Export code should be SC1-prefixed");
      return saves.clear()
        .then(function () { return saves.importCode("garbage"); })
        .then(function (bad) {
          assert.strictEqual(bad.ok, false, "Garbage Save Code must be rejected");
          return saves.importCode(code);
        })
        .then(function (res) {
          assert.strictEqual(res.ok, true, "Valid Save Code should import");
          return saves.load();
        })
        .then(function (res) {
          assert.strictEqual(res.ok, true, "Imported Save Code should load");
          assert.strictEqual(res.envelope.party.roster.kael.exp, 0, "Imported payload should match the exported save");
        });
    });
  })
  .then(function () {
    // 9. Audio / SFX (E1) — recipe table, headless no-throws, settings round-trip
    var sfx = RPG.Engine.Sfx;
    assert.ok(sfx && typeof sfx.play === "function" && typeof sfx.battleEvent === "function", "RPG.Engine.Sfx should be registered");
    assert.ok(Object.keys(sfx.RECIPES).length >= 18, "SFX recipe table should define 18 sounds");
    ["ui_click", "ui_open", "step", "hit_physical", "hit_magic", "crit", "heal", "guard", "status_apply", "ko",
      "catch_throw", "catch_success", "catch_fail", "recruit", "level_up", "encounter", "victory", "defeat"
    ].forEach(function (name) {
      assert.ok(sfx.RECIPES[name], "Missing SFX recipe: " + name);
    });

    // Headless sandbox has no AudioContext -> every entry point must be a silent no-op.
    assert.strictEqual(sfx.unlock(), false, "unlock() must report false without an AudioContext");
    assert.strictEqual(sfx.play("hit_physical"), false, "play() must no-op without an AudioContext");
    assert.strictEqual(sfx.battleEvent({ type: "vfx", effect: "catch_success", isMagic: true }), false, "battleEvent() must no-op without an AudioContext");
    assert.strictEqual(sfx.worldEvent({ type: "battle" }), false, "worldEvent() must no-op without an AudioContext");
    assert.doesNotThrow(function () { sfx.battleEvent(null); sfx.worldEvent(undefined); sfx.play("nope"); }, "SFX must tolerate junk input");

    // Settings live in their own key (survives the save wipe on any version bump).
    assert.strictEqual(sfx.setVolume(5), 1, "setVolume should clamp to 1");
    assert.strictEqual(sfx.setVolume(-3), 0, "setVolume should clamp to 0");
    var fakeStore = {};
    sandbox.localStorage = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(fakeStore, k) ? fakeStore[k] : null; },
      setItem: function (k, v) { fakeStore[k] = String(v); },
      removeItem: function (k) { delete fakeStore[k]; }
    };
    sfx.setVolume(0.35);
    sfx.setEnabled(false);
    assert.ok(fakeStore["sinistral.settings.v1"], "SFX settings must persist under sinistral.settings.v1");
    var storedSettings = JSON.parse(fakeStore["sinistral.settings.v1"]);
    assert.strictEqual(storedSettings.volume, 0.35, "Volume should persist");
    assert.strictEqual(storedSettings.enabled, false, "Mute should persist");
    assert.strictEqual(sfx.isEnabled(), false, "isEnabled should be false after muting");
    sfx.setEnabled(true);
    assert.strictEqual(sfx.isEnabled(), true, "isEnabled should be true after unmuting");
    delete sandbox.localStorage;
  })
  .then(function () {
    console.log("[smoke-test] PASS (" + RPG.VERSION.tag + ") -- Gothic 2.5D, followers, undead roster, VFX, companion monsters, instances, save/load and WebAudio SFX verified.");
  })
  .catch(function (err) {
    console.error("[smoke-test] FAIL (save/load): " + (err && err.message ? err.message : err));
    process.exit(1);
  });

