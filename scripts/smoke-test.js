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
  "src/data/heroes.js",
  "src/data/enemies.js",
  "src/engine/formulas.js",
  "src/engine/party.js",
  "src/engine/battleEngine.js",
  "src/engine/overworld.js"
];

coreScripts.forEach(function (relPath) {
  loadScript(sandbox, relPath);
});

var RPG = sandbox.RPG;

// 1. Version metadata check
assert.ok(RPG.VERSION && typeof RPG.VERSION.tag === "string", "RPG.VERSION.tag should exist");
assert.match(RPG.VERSION.tag, /^v\d+\.\d+\.\d+-(alpha|beta)\.\d{3}$/, "Version tag must match vX.Y.Z-(alpha|beta).NNN");

// 2. Party state & starter vs recruitable separation
var party = RPG.Engine.Party.createInitialPartyState();
assert.strictEqual(party.activeIds.length, 4, "Should start with 4 active heroes");
assert.strictEqual(Object.keys(party.roster).length, 6, "Should start with 6 starter heroes");
assert.strictEqual(party.roster.lexis, undefined, "Lexis should not be in starter roster");
var progressBefore = RPG.Engine.Party.getRecruitProgress(party);
assert.strictEqual(progressBefore.recruited, 0, "Should start with 0 recruited wandering heroes");
assert.strictEqual(progressBefore.total, 3, "Should have 3 total recruitable wandering heroes");

var maxim = party.roster.maxim;
var ipSkills = RPG.Engine.Party.getHeroIpSkills(maxim, party);
assert.ok(ipSkills.length >= 1, "Maxim should have gear-linked IP skills");

// 3. Battle engine + mid-battle recruitment test
var engine = new RPG.Engine.BattleEngine(party, RPG.Data.ENCOUNTERS[0]);
assert.strictEqual(engine.round, 1, "Battle should start on round 1");
var recruitables = engine.getRecruitableEnemies();
assert.strictEqual(recruitables.length, 1, "Meadow Patrol should contain recruitable Lexis");
var lexisFoe = recruitables[0];
assert.strictEqual(lexisFoe.recruitHeroId, "lexis");

// Verify weakening + status + IP resonance raises recruit odds
var baseOdds = RPG.Engine.Formulas.calculateRecruitChance({ side: "hero", ip: 25 }, lexisFoe);
lexisFoe.hp = Math.round(lexisFoe.maxHp * 0.2);
lexisFoe.statuses.stun = 1;
var boostedOdds = RPG.Engine.Formulas.calculateRecruitChance({ side: "hero", ip: 60 }, lexisFoe);
assert.ok(boostedOdds.percent > baseOdds.percent + 40, "Weakening + Stun + IP Resonance should strongly raise recruit odds");
assert.strictEqual(boostedOdds.usesIpResonance, true, "Should flag IP Resonance when actor IP >= 50");

// Force successful recruit roll and verify hero joins roster with signature IP skill
sandbox.Math.random = function () { return 0.01; };
while (engine.getActiveUnit().side !== "hero") {
  engine.executeTurn(null);
  engine.advanceTurn();
}
var recruitEvents = engine.executeTurn({ type: "recruit", targetId: lexisFoe.id });
assert.ok(recruitEvents.some(function (e) { return e.type === "vfx" && e.effect === "recruit_success"; }), "Should emit recruit_success VFX");
assert.ok(party.roster.lexis, "Lexis should now be in partyState.roster");
assert.strictEqual(lexisFoe.alive, false, "Recruited foe should leave the enemy side");
assert.strictEqual(RPG.Engine.Party.getRecruitProgress(party).recruited, 1, "Recruit progress should be 1/3");
assert.ok(RPG.Engine.Party.getHeroIpSkills(party.roster.lexis, party).length >= 1, "Recruited Lexis should come with signature IP gear");

// Verify duplicate prevention: starting Meadow Patrol again swaps Lexis to fallback enemy
var rematchEngine = new RPG.Engine.BattleEngine(party, RPG.Data.ENCOUNTERS[0]);
assert.strictEqual(rematchEngine.getRecruitableEnemies().length, 0, "Already-recruited Lexis should be replaced by fallback enemy");

// 4. Overworld clearing simulation test
var ow = new RPG.Engine.OverworldEngine(party);
var startX = ow.player.x;
ow.update(0.2, { right: true });
assert.ok(ow.player.x > startX, "Player should walk right with right input");
assert.strictEqual(ow.getFollowerPositions().length, 3, "Should compute 3 caterpillar follower positions");

// Campfire rest test
party.roster.maxim.hp = 10;
var restResult = ow.interact(ow.landmarks[0]);
assert.strictEqual(restResult.type, "rest", "Campfire interaction should rest party");
assert.ok(party.roster.maxim.hp > 10, "Campfire rest should restore hero HP");

// Encounter trigger test (walk directly onto first roaming pack)
ow.graceTimer = 0;
ow.player.x = ow.packs[0].x;
ow.player.y = ow.packs[0].y;
var owRes = ow.update(0.016, {});
assert.ok(owRes.triggeredPack && owRes.triggeredPack.id === "pack_meadow", "Touching a pack should trigger encounter");

console.log("[smoke-test] PASS (" + RPG.VERSION.tag + ") — data, combat, mid-battle recruitment, and overworld clearing verified.");
