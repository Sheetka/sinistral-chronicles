"use strict";

var fs = require("fs");
var path = require("path");
var vm = require("vm");
var zlib = require("zlib");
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
  "src/data/recipes.js",
  "src/data/vendors.js",
  "src/data/lifeSkills.js",
  "src/data/achievements.js",
  "src/data/quests.js",
  "src/data/talentTree.js",
  "src/data/itemCatalog.js",
  "src/data/heroes.js",
  "src/data/monsters.js",
  "src/data/enemies.js",
  "src/data/worldMaps.js",
  "src/data/worldBlocks.js",
  "src/data/caveTables.js",
  "src/data/campfire.js",
  "src/data/lore.js",
  "src/data/characterParts.js",
  "src/engine/rng.js",
  "src/engine/formulas.js",
  "src/engine/avatar.js",
  "src/engine/party.js",
  "src/engine/crafting.js",
  "src/engine/runState.js",
  "src/engine/mapGen.js",
  "src/engine/lifeSkills.js",
  "src/engine/idleSync.js",
  "src/engine/factionWeight.js",
  "src/engine/achievements.js",
  "src/engine/quests.js",
  "src/engine/talentTree.js",
  "src/engine/encounterScaling.js",
  "src/engine/bestiary.js",
  "src/engine/battleEngine.js",
  "src/engine/worldEngine.js",
  "src/engine/saveManager.js",
  "src/engine/sfx.js",
  "src/render/pixelKit.js",
  "src/render/landmarkSprites.js",
  "src/render/gearLayers.js",
  "src/render/spriteAssets.js",
  "src/render/portraits.js",
  "src/render/canvasScale.js",
  "src/ui/victoryReveal.js",
  "src/ui/viewMode.js",
  "src/ui/audioUI.js",
  "src/ui/factionUI.js",
  "src/ui/commandIcons.js",
  "src/ui/mapUI.js",
  "src/ui/achievementsUI.js",
  "src/ui/journalUI.js",
  "src/ui/shopUI.js",
  "src/ui/craftUI.js",
  "src/ui/transitionUI.js",
  "src/ui/runUI.js",
  "src/ui/tipUI.js",
  "src/ui/bagUI.js",
  // D215 / D219 (2026-12-18): the headless-safe placeholder modules
  "src/render3d/monsterPlaceholders.js",
  "src/render3d/propPlaceholders.js",
   "src/render3d/npcPlaceholders.js",
  // E72 (D236, 2026-12-19): the headless-safe world motion module (batch 1)
  "src/render3d/worldMotion.js"
];

coreScripts.forEach(function (relPath) {
  loadScript(sandbox, relPath);
});

var RPG = sandbox.RPG;

// 1. Version metadata check
assert.ok(RPG.VERSION && typeof RPG.VERSION.tag === "string", "RPG.VERSION.tag should exist");
assert.match(RPG.VERSION.tag, /^v\d+\.\d+\.\d+-(alpha|beta)\.\d{3}$/, "Version tag must match vX.Y.Z-(alpha|beta).NNN");

// 1b. Version consistency guard (assistant-owned bumps - see .clinerules):
// every ?v= cache-buster in index.html + the visible #version-tag span must
// equal RPG.VERSION.tag, so a forgotten spot fails here instead of shipping.
(function () {
  var html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
  var queryValue = RPG.VERSION.tag.replace(/^v/, "");
  var vValues = [];
  html.replace(/\?v=([^"']*)/g, function (all, value) {
    vValues.push(value);
    return all;
  });
  // Match any <script src="..."></script> pattern (handles variable leading whitespace / formatting)
  var scriptTags = html.match(/<script[^>]*src=[^>]*>/g) || [];
  var linkTags = html.match(/<link[^>]*rel="stylesheet"[^>]*>/g) || [];
  assert.strictEqual(vValues.length, scriptTags.length + linkTags.length, "every <script src> tag + stylesheet <link> must carry a ?v= cache-buster");
  vValues.forEach(function (v) {
    assert.strictEqual(v, queryValue, "every ?v= spot must equal RPG.VERSION.tag without the leading v (" + RPG.VERSION.tag + ")");
  });
  var span = /<span\s+id="version-tag"[^>]*>([^<]*)<\/span>/.exec(html);
  assert.ok(span, "index.html should render a visible #version-tag span");
  assert.strictEqual(span[1], RPG.VERSION.tag, "#version-tag span must equal RPG.VERSION.tag");
})();

// 1c. Seeded RNG spine (E3 layer A): deterministic per seed, divergent across seeds
(function () {
  var Rand = RPG.Rand;
  assert.ok(Rand && typeof Rand.seed === "function" && typeof Rand.next === "function", "RPG.Rand should be exported by src/engine/rng.js");
  assert.strictEqual(Rand.isSeeded(), false, "RPG.Rand should start unseeded (campaign default)");
  var unseededValue = Rand.next();
  assert.ok(unseededValue >= 0 && unseededValue < 1, "unseeded next() should fall back to Math.random in [0,1)");

  Rand.seed("rift-alpha");
  assert.strictEqual(Rand.isSeeded(), true, "seed(tag) should switch to seeded mode");
  var firstRun = [Rand.next(), Rand.next(), Rand.next(), Rand.int(10), Rand.chance(0.5)];
  Rand.seed("rift-alpha");
  var secondRun = [Rand.next(), Rand.next(), Rand.next(), Rand.int(10), Rand.chance(0.5)];
  assert.deepStrictEqual(secondRun, firstRun, "the same seed tag must replay the exact same sequence");

  Rand.seed("rift-beta");
  assert.notDeepStrictEqual([Rand.next(), Rand.next()], firstRun.slice(0, 2), "a different seed tag must diverge");
  Rand.seed(12345);
  var numericFirst = Rand.next();
  Rand.seed(12345);
  assert.strictEqual(Rand.next(), numericFirst, "numeric seeds must be accepted and deterministic");

  Rand.seed("bounds");
  for (var r = 0; r < 200; r++) {
    var value = Rand.next();
    assert.ok(value >= 0 && value < 1, "seeded next() must stay in [0, 1)");
    var roll = Rand.int(7);
    assert.ok(roll >= 0 && roll < 7 && Math.floor(roll) === roll, "int(7) must return an integer in [0, 7)");
  }
  assert.strictEqual(Rand.int(0), 0, "int(0) must be a safe no-op");
  assert.strictEqual(Rand.chance(0), false, "chance(0) must never fire");
  assert.strictEqual(Rand.chance(1), true, "chance(1) must always fire");

  // Engine call sites must consume RPG.Rand: a seeded replay gives identical damage.
  function fourHits() {
    var amounts = [];
    for (var i = 0; i < 4; i++) {
      amounts.push(RPG.Engine.Formulas.calculateDamage(
        { stats: { str: 40, int: 20 } },
        { stats: { armour: 12 } },
        { stat: "str", power: 1, element: "physical" }
      ).amount);
    }
    return amounts;
  }
  Rand.seed("combat");
  var seededHits = fourHits();
  Rand.seed("combat");
  assert.deepStrictEqual(fourHits(), seededHits, "damage variance/crit must follow the seeded RPG.Rand stream");

  Rand.unseed();
  assert.strictEqual(Rand.isSeeded(), false, "unseed() must return to the Math.random fallback");
})();



