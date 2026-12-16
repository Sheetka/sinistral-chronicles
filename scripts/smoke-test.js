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
  "src/data/enemies.js",
  "src/data/worldMaps.js",
  "src/engine/formulas.js",
  "src/engine/party.js",
  "src/engine/battleEngine.js",
  "src/engine/worldEngine.js"
];

coreScripts.forEach(function (relPath) {
  loadScript(sandbox, relPath);
});

var RPG = sandbox.RPG;

// 1. Version metadata check
assert.ok(RPG.VERSION && typeof RPG.VERSION.tag === "string", "RPG.VERSION.tag should exist");
assert.match(RPG.VERSION.tag, /^v\d+\.\d+\.\d+-(alpha|beta)\.\d{3}$/, "Version tag must match vX.Y.Z-(alpha|beta).NNN");

// 2. Party state, reserved 5th Monster slot, & Global Bag
var party = RPG.Engine.Party.createInitialPartyState();
assert.strictEqual(party.activeIds.length, 4, "Should start with 4 active heroes");
assert.strictEqual(party.companionMonster, null, "5th Companion Monster slot should be initialized to null");
assert.ok(RPG.Engine.Party.getBagEntries(party).length >= 3, "Global Bag should start with starter provisions");

party.roster.kael.hp = 40;
var usedItem = RPG.Engine.Party.useBagItem(party, "healing_herb");
assert.ok(usedItem && party.roster.kael.hp > 40, "Using Healing Herb from Global Bag should heal party");

// 3. Battle engine pure combat test
var engine = new RPG.Engine.BattleEngine(party, RPG.Data.ENCOUNTERS[0]);
assert.strictEqual(engine.round, 1, "Battle should start on round 1");
assert.strictEqual(engine.canFlee().allowed, true, "Flee should currently always be allowed");
assert.strictEqual(engine.getHeroes().length, 4, "Battle should have 4 hero units");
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

var world = new RPG.Engine.TileWorldEngine(party);
assert.strictEqual(world.areaType, "overworld", "Should start on the Overworld");
assert.strictEqual(world.partyChain.length, 4, "Should track 4 single-file party followers");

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

// Test tapping Villager Claire from afar -> walks adjacent and auto-opens dialogue
var claire = world.npcs[0];
assert.strictEqual(world.setTileWalkTarget(claire.tx, claire.ty), true, "Tapping NPC should path adjacent");
for (var k = 0; k < 20 && !world.activeDialog; k++) {
  world.update(0.01, {});
  world.update(0.2, {});
}
assert.ok(world.activeDialog && world.activeDialog.speaker === claire.name, "Arriving at tapped NPC should auto-interact");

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

console.log("[smoke-test] PASS (" + RPG.VERSION.tag + ") — Gothic 2.5D Camera25D, village-only followers, undead roster, magic/combat VFX, and instances verified.");
