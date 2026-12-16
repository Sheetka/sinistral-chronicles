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
    Math: Math,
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
  "src/engine/battleEngine.js"
];

coreScripts.forEach(function (relPath) {
  loadScript(sandbox, relPath);
});

var RPG = sandbox.RPG;

// 1. Version metadata check
assert.ok(RPG.VERSION && typeof RPG.VERSION.tag === "string", "RPG.VERSION.tag should exist");
assert.match(RPG.VERSION.tag, /^v\d+\.\d+\.\d+-(alpha|beta)\.\d{3}$/, "Version tag must match vX.Y.Z-(alpha|beta).NNN");

// 2. Party state & gear IP skills
var party = RPG.Engine.Party.createInitialPartyState();
assert.strictEqual(party.activeIds.length, 4, "Should start with 4 active heroes");
var maxim = party.roster.maxim;
var ipSkills = RPG.Engine.Party.getHeroIpSkills(maxim, party);
assert.ok(ipSkills.length >= 1, "Maxim should have gear-linked IP skills");

// 3. Battle engine round & turn execution
var engine = new RPG.Engine.BattleEngine(party, RPG.Data.ENCOUNTERS[0]);
assert.strictEqual(engine.round, 1, "Battle should start on round 1");
assert.ok(engine.getHeroes().length === 4, "Should have 4 hero units");
assert.ok(engine.getEnemies().length >= 1, "Should have enemy units");

// Execute a couple of turns safely
for (var step = 0; step < 6; step++) {
  if (engine.phase === "victory" || engine.phase === "defeat") break;
  var active = engine.getActiveUnit();
  if (active.side === "hero") {
    var aliveEnemies = engine.getAliveBySide("enemy");
    engine.executeTurn({ type: "attack", targetId: aliveEnemies[0].id });
  } else {
    engine.executeTurn(null);
  }
  if (engine.phase !== "victory" && engine.phase !== "defeat") {
    engine.advanceTurn();
  }
}

console.log("[smoke-test] PASS (" + RPG.VERSION.tag + ") — core data, party, and battle engine verified.");
