#!/usr/bin/env node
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


// 2. Party state, starter companion Wayay in the 5th Monster slot, & Global Bag
var party = RPG.Engine.Party.createInitialPartyState();
assert.strictEqual(party.activeIds.length, 4, "Should start with 4 active heroes");
assert.ok(party.companionMonster, "5th Companion Monster slot should start filled with the starter");
assert.strictEqual(party.companionMonster.monsterId, "wayay", "Starter companion should be Wayay");
assert.strictEqual(party.monsterStable.length, 0, "Monster stable should start empty");
assert.ok(RPG.Engine.Party.getBagEntries(party).length >= 3, "Global Bag should start with starter provisions");

// T0105: bagOrder / swapBagEntries / dropBagItem + legacy fallback
var order0 = RPG.Engine.Party.getBagOrder(party);
assert.ok(Array.isArray(order0) && order0.length >= 3, "getBagOrder returns the seeded bag order");
assert.ok(order0.indexOf("healing_herb") !== -1, "getBagOrder contains seeded ids");
assert.strictEqual(RPG.Engine.Party.swapBagEntries(party, "healing_herb", "mana_tonic"), true, "swapBagEntries swaps two ids");
var order1 = RPG.Engine.Party.getBagOrder(party);
assert.strictEqual(order1[0], "mana_tonic", "first entry should now be mana_tonic");
assert.strictEqual(order1[1], "healing_herb", "second entry should now be healing_herb");
assert.strictEqual(RPG.Engine.Party.dropBagItem(party, "mana_tonic", 1), true, "dropBagItem removes 1 unit");
var legacyState = { bag: { healing_herb: 1 } };
var legacyEntries = RPG.Engine.Party.getBagEntries(legacyState);
assert.strictEqual(legacyEntries.length, 1, "legacy save without bagOrder still lists bag");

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
// 4a. Ticket 52 (2026-12-22) — the EXACT 2× scale-up of the original 36 × 28
// island (git show 5add334:src/data/worldMaps.js): every original tile becomes an
// exact 2 × 2 block of the same glyph, so the 72 × 56 grid replays the 5add334
// island tile-for-tile (0 / 4,032 drift) and every walkable tile is reachable
// from the spawn (a headless trace, D88).
(function () {
  var m = RPG.Data.OVERWORLD_MAP;
  assert.strictEqual(m.cols, 72, "Ticket 52: 72 tiles wide (exact 2x)");
  assert.strictEqual(m.rows, 56, "Ticket 52: 56 tiles tall (exact 2x)");
  assert.strictEqual(m.spawn.tx, 27, "T0109: the spawn tile is on the 1-tile road column tx=27");
  assert.strictEqual(m.spawn.ty, 20, "Ticket 62/T0109: the new-game spawn is at (27, 20) in front of Elcid South Gate");
  // T0109: the overworld has NO `=` bridge tiles at all — the south crossing (rows 28-31) and
  // the east causeway (rows 20-21, cols 48-55) became natural meadow isthmuses (T0103 had
  // already deleted the north stub, rows 8-9). Each former crossing is solid land now.
  m.grid.forEach(function (row, ry) {
    assert.ok(row.indexOf("=") === -1, "T0109: no `=` bridge tile on row " + ry + " (every crossing is natural land)");
  });
  [[27, 28], [27, 29], [27, 30], [27, 31], [26, 28], [26, 29], [26, 30], [26, 31],
    [48, 20], [51, 20], [55, 20], [48, 21], [51, 21], [55, 21]].forEach(function (c) {
    assert.ok(m.grid[c[1]].charAt(c[0]) !== "~" && m.grid[c[1]].charAt(c[0]) !== "=",
      "T0109: the former crossing tile (" + c[0] + "," + c[1] + ") is natural land");
  });
  // T0109: every road is ONE tile wide — the cols 26 / 28 / 29 beside the south + north road,
  // the second row beside the east-west road (row 41) and the second column beside the east road
  [[26, 14], [28, 14], [26, 24], [28, 24], [28, 36], [30, 36], [40, 41], [59, 30]].forEach(function (c) {
    assert.ok(m.grid[c[1]].charAt(c[0]) !== "d", "T0109: (" + c[0] + "," + c[1] + ") is not road (1-tile roads)");
  });
  for (var rr = 12; rr <= 17; rr++) assert.strictEqual(m.grid[rr].charAt(27), "d", "T0109: north road (27," + rr + ") is `d`");
  for (var rs = 20; rs <= 39; rs++) {
    if (rs >= 28 && rs <= 31) continue;
    assert.strictEqual(m.grid[rs].charAt(27), "d", "T0109: south road (27," + rs + ") is `d`");
  }
  // the isthmus road tiles on col 27 rows 28-31 are `d` too (flared natural land around them)
  for (var rb = 28; rb <= 31; rb++) assert.strictEqual(m.grid[rb].charAt(27), "d", "T0109: the south isthmus carries the road (27," + rb + ")");
  for (var cx = 27; cx <= 58; cx++) assert.strictEqual(m.grid[40].charAt(cx), "d", "T0109: the east-west road (" + cx + ",40) is `d` (closes the old (29,40) gap)");
  for (var ce = 48; ce <= 58; ce++) assert.strictEqual(m.grid[20].charAt(ce), "d", "T0109: the east causeway road (" + ce + ",20) is `d`");
  for (var cr = 20; cr <= 39; cr++) assert.strictEqual(m.grid[cr].charAt(58), "d", "T0109: the east road (58," + cr + ") is `d`");
  // T0109: the Elcid V block is 3 x 2 (cols 26-28 x rows 18-19) and nothing else
  assert.strictEqual(m.grid[18].substr(25, 5), ".VVV.", "T0109: row 18 carries a 3-wide V block (cols 26-28)");
  assert.strictEqual(m.grid[19].substr(25, 5), ".VVV.", "T0109: row 19 carries a 3-wide V block (cols 26-28)");
  assert.strictEqual(m.grid.join("").split("V").length - 1, 6, "T0109: exactly 6 V tiles (3 x 2)");
  assert.strictEqual(m.grid[35].charAt(40), ".", "Ticket 52: the southern landmass carries land (40, 35)");
  // T0103 — the north bridge stub is gone: no `=` anywhere in rows 0-11, rows 8-9 are meadow
  for (var nb = 0; nb <= 11; nb++) {
    assert.ok(m.grid[nb].indexOf("=") === -1, "T0103: no `=` bridge tile on row " + nb + " (the north stub is deleted)");
  }
  assert.strictEqual(m.grid[8].substr(24, 8), "........", "T0103: row 8 north of Elcid is plain meadow (stub deleted)");
  assert.strictEqual(m.grid[9].substr(24, 8), "........", "T0103: row 9 north of Elcid is plain meadow (stub deleted)");
  // East tall grass zone near the GG portal (2x of the original grass band rows 5-9, cols 17-21)
  assert.strictEqual(m.grid[16].charAt(37), "g", "Ticket 52: the east tall grass zone near GG portal (37, 16)");
  var walk = function (tx, ty) {
    if (tx < 0 || tx >= m.cols || ty < 0 || ty >= m.rows) return false;
    var ch = m.grid[ty].charAt(tx);
    return ch !== "~" && ch !== "T" && ch !== "^";   // the overworld walkable rule (worldEngine.isTileWalkable)
  };
  var seen = {}, q = [[m.spawn.tx, m.spawn.ty]], total = 0, reached = 0;
  for (var y = 0; y < m.rows; y++) for (var x = 0; x < m.cols; x++) if (walk(x, y)) total++;
  seen[m.spawn.tx + "," + m.spawn.ty] = true;
  while (q.length) {
    var cur = q.shift(); reached++;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      var nx = cur[0] + d[0], ny = cur[1] + d[1], k = nx + "," + ny;
      if (seen[k] || !walk(nx, ny)) return;
      seen[k] = true; q.push([nx, ny]);
    });
  }
  assert.strictEqual(total, 2045, "T0109: 2045 walkable tiles (the two former crossings are natural land now), got " + total);
  assert.strictEqual(reached, 2045, "T0109: all 2045 walkable tiles reachable from spawn (the isthmuses keep the island connected), got " + reached);
})();

// 4a-T62. Ticket 62 (2026-12-23): Elcid east exit → overworld (30,19);
// woods west door → overworld (45,12); new-game spawn (26,20) north.
(function () {
  var m = RPG.Data.OVERWORLD_MAP;
  assert.strictEqual(m.spawn.tx, 27, "T62/T0109: spawn tx=27 (the 1-tile road column)");
  assert.strictEqual(m.spawn.ty, 20, "T62: spawn ty=20 (in front of Elcid South Gate)");

  // Elcid east exit (elcid_woods_gate) now points to overworld at (30,19)
  var instanceElcid = RPG.Data.INSTANCES.instance_elcid;
  var eastGate = instanceElcid.portals.find(function (p) { return p.id === "elcid_woods_gate"; });
  assert.ok(eastGate, "T62: elcid_woods_gate portal exists on instance_elcid");
  assert.strictEqual(eastGate.targetRef.mapId, "overworld_main", "T62: east gate targets overworld_main");
  assert.ok(eastGate.targetRef.nodeId === "vestibule_elcid_east_exit", "T62: east gate nodeId");
  assert.strictEqual(eastGate.arriveAt.tx, 30, "T62: east gate arriveAt tx=30");
  assert.strictEqual(eastGate.arriveAt.ty, 19, "T62: east gate arriveAt ty=19");

  // Woods west gate in instance_woods now points to overworld at (45,12)
  var woods = RPG.Data.INSTANCES.instance_woods;
  var westGate = woods.portals.find(function (p) { return p.id === "woods_west_gate"; });
  assert.ok(westGate, "T62: woods_west_gate portal exists in instance_woods");
  assert.strictEqual(westGate.targetRef.mapId, "overworld_main", "T62: woods west gate targets overworld_main");
  assert.ok(westGate.targetRef.nodeId === "vestibule_elcid_east_exit", "T62: woods west gate nodeId");
  assert.strictEqual(westGate.arriveAt.tx, 45, "T62: woods west gate arriveAt tx=45");
  assert.strictEqual(westGate.arriveAt.ty, 12, "T62: woods west gate arriveAt ty=12");
})();

Object.keys(RPG.Data.INSTANCES).forEach(function (id) {
  var inst = RPG.Data.INSTANCES[id];
  assert.strictEqual(inst.grid.length, inst.rows, inst.id + " row count mismatch");
  inst.grid.forEach(function (row, idx) {
    assert.strictEqual(row.length, inst.cols, inst.id + " row " + idx + " width mismatch");
  });
});

// 4b. World vocabulary: The Vestibule (id tutorial_island) is the subcontinent we play on, Malkuth (id alefia) is the world (E51/D249 display renames)
assert.strictEqual(RPG.Data.OVERWORLD_MAP.name, "The Vestibule", "E51: the overworld is named The Vestibule");
assert.strictEqual(RPG.Data.OVERWORLD_MAP.region, "Malkuth", "E51: The Vestibule's parent world is Malkuth");
assert.ok(RPG.Data.LORE && RPG.Data.getLoreEntry("tutorial_island"), "Lore glossary should define tutorial_island");
assert.strictEqual(RPG.Data.getLoreEntry("tutorial_island").parent, "alefia", "Tutorial Island lore should point at Alefia");
assert.strictEqual(RPG.Data.getLoreEntry("nope"), null, "Unknown lore ids should return null");

var world = new RPG.Engine.TileWorldEngine(party);
assert.strictEqual(world.areaType, "overworld", "Should start on the Overworld");
assert.strictEqual(world.partyChain.length, 5, "Should track 4 hero followers + 1 companion follower slot");

// Test village-only party follower rendering rule
assert.strictEqual(world.shouldRenderPartyFollowers(), false, "Overworld should render single lead hero only (no party snake)");

// Test tap/click BFS pathing — 1 step left from spawn (27,20) -> (26,20)  (T0109: spawn on the 1-tile road col 27)
world.safeSteps = 10;
var okPath = world.setTileWalkTarget(26, 20);
assert.strictEqual(okPath, true, "Tap-to-walk should compute a 4-directional tile path");
assert.strictEqual(world.autoPath.length, 1, "1 step left should be a 1-step tile path");
for (var s = 0; s < 1; s++) {
  world.update(0.01, {});
  world.update(0.2, {});
}
assert.strictEqual(world.getLeader().tx, 26, "Leader should reach target tx=26");
assert.strictEqual(world.getLeader().ty, 20, "Leader should reach target ty=20");

// Reset to spawn and walk north onto the 3-tile Elcid Village portal (cols 26-28, rows 18-19)
world.enterOverworld(RPG.Data.OVERWORLD_MAP.spawn);
world.update(0.5, {}); // drain the portal transition lock (no direction key held)
world.setTileWalkTarget(27, 18); // move leader adjacent to the V portal tile
var enterEv = world.update(0.2, {});
assert.strictEqual(world.getLeader().tx, 27, "Leader tx=27");
assert.strictEqual(world.getLeader().ty, 19, "Leader ty=19 (adjacent to portal)");
world.update(0.01, { up: true }); // step onto portal tile (row 18)
var enterEv = world.update(0.2, {});
assert.ok(enterEv && enterEv.type === "enter_instance" && enterEv.instanceId === "instance_elcid", "Stepping onto the village portal should enter Elcid Village");
assert.strictEqual(world.areaType, "instance", "Should now be inside Elcid Village instance");
assert.strictEqual(world.shouldRenderPartyFollowers(), true, "Village instance should render full party follower snake");
assert.ok(world.npcs.length >= 2, "Elcid Village should have NPCs");

// Test tapping Selina from afar -> walks adjacent and auto-opens dialogue
var selina = world.npcs[0];
assert.strictEqual(world.setTileWalkTarget(selina.tx, selina.ty), true, "Tapping NPC should path adjacent");
for (var k = 0; k < 90 && !world.activeDialog; k++) {   // E81: the 64 x 60 town is a longer walk
  world.update(0.01, {});
  world.update(0.2, {});
}
assert.ok(world.activeDialog && world.activeDialog.speaker === selina.name, "Arriving at tapped NPC should auto-interact");

// Test exiting back to Overworld by stepping south onto 'E' tile
world.enterInstance("instance_elcid");
world.update(0.5, {}); // drain the portal transition lock (no direction key held)
world.update(0.01, { down: true });
var exitEv = world.update(0.2, {});
assert.ok(exitEv && exitEv.type === "exit_instance", "Stepping onto exit tile should return to Overworld");
assert.strictEqual(world.areaType, "overworld", "Should be back on Overworld");

// 4c. Portal transition lock: a direction key still held from the step that triggered
// a portal must not ping-pong between the overworld village portal (tx 17, ty 11)
// and the village 'E' exit tiles (village spawn sits at the South Gate).
(function () {
  var locked = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
  locked.safeSteps = 99;

  // Stand on the Elcid Village south portal tile and let that step complete -> enter the village.
  locked.getLeader().tx = 27;
  locked.getLeader().ty = 18;
  locked.stepProgress = 1;
  var enterEvent = locked._onStepComplete();
  assert.ok(enterEvent && enterEvent.type === "enter_instance" && enterEvent.instanceId === "instance_elcid",
    "stepping onto the overworld portal tile must enter Elcid Village");
  assert.ok(locked.transitionLock > 0, "enterInstance must arm the transition lock");
  assert.strictEqual(locked.transitionAwaitRelease, true, "enterInstance must wait for a key release");

  // Keep 'down' held for half a second: without the lock the next step would land on the
  // 'E' exit tile and bounce straight back out to the overworld portal.
  var spawn = RPG.Data.INSTANCES.instance_elcid.spawn;
  for (var f = 0; f < 30; f++) {
    var heldEvent = locked.update(1 / 60, { down: true });
    assert.ok(!heldEvent, "a held key must not produce an area transition while the lock is armed");
  }
  assert.strictEqual(locked.areaType, "instance", "holding the key that entered must not walk back out");
  assert.strictEqual(locked.getLeader().tx, spawn.tx, "leader must stay on the village spawn (tx)");
  assert.strictEqual(locked.getLeader().ty, spawn.ty, "leader must stay on the village spawn (ty)");
  assert.strictEqual(locked.stepProgress, 1, "no step may start while the entering key is still held");

  // Releasing every direction key clears the hold guard, so a fresh press walks normally.
  locked.update(1 / 60, {});
  assert.strictEqual(locked.transitionAwaitRelease, false, "releasing all direction keys clears the hold guard");
  locked.update(1 / 60, { down: true });
  var exitEvent = null;
  for (var g = 0; g < 12 && !exitEvent; g++) {
    exitEvent = locked.update(1 / 60, {});
  }
  assert.ok(exitEvent && exitEvent.type === "exit_instance", "after releasing, a fresh press steps onto the exit and returns to the overworld");
  assert.strictEqual(locked.areaType, "overworld", "the exit tile still returns to the overworld");
  assert.strictEqual(locked.getLeader().tx, 27, "exit returns to the South Gate's paired overworld door (tx)");
  assert.strictEqual(locked.getLeader().ty, 20, "E81/T52/T0109: the South Gate lands just south of the V door on the road column (27, 20) — its arriveAt");
  assert.ok(locked.transitionLock > 0, "enterOverworld must re-arm the lock for the next transition");
})();

// Test entering Whispering Woods & Sinistral Peak Dungeon (single hero only, roaming monsters)
world.enterInstance("instance_woods");
assert.strictEqual(world.areaType, "instance");
assert.strictEqual(world.shouldRenderPartyFollowers(), false, "Overworld instance should render single hero");
assert.ok(world.monsters.length >= 2, "Whispering Woods should have visible tile-walking monsters");
var m0 = world.monsters[0];
assert.ok(["up", "down", "left", "right"].indexOf(m0.facing) !== -1, "Monster should have directional facing");

world.enterInstance("instance_tower");
assert.strictEqual(world.shouldRenderPartyFollowers(), false, "Dungeon instance should render single hero only");

// Test wild area random battle roll on Overworld tall grass (a 'g' tall-grass tile on the exact 2x map)
world.enterOverworld({ tx: 36, ty: 12 });
world.update(0.5, {}); // drain the portal transition lock (no direction key held)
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

// 5b. World label post-pass (E21 / D54): landmarks only register; the overworld registers 3 name plates
var LabelCtor = RPG.Render.TileWorldCanvasRenderer;
assert.strictEqual(LabelCtor.LABEL_GAP, 5, "D54: world label gap must be 5 sc units above the art");
assert.strictEqual(LabelCtor.LABEL_TOPS.V, 43, "D54: Elcid Village (V) art top must be 43 sc units");
assert.strictEqual(LabelCtor.LABEL_TOPS.G, 39, "D54: Whispering Woods (G) art top must be 39 sc units");
assert.strictEqual(LabelCtor.LABEL_TOPS.D, 34, "D54: Sinistral Peak (D) art top must be 34 sc units");
var owLabels = LabelCtor.prototype._collectWorldLabels(RPG.Data.OVERWORLD_MAP, RPG.Data.OVERWORLD_MAP.tileSize);
assert.strictEqual(owLabels.length, 3, "Overworld must register 3 landmark labels (one per labelled portal)");
assert.strictEqual(owLabels[0].label, "Elcid Village", "Overworld label 0 must be Elcid Village");
assert.strictEqual(owLabels[1].label, "Whispering Woods", "POI revert: overworld label 1 is Whispering Woods");
assert.strictEqual(owLabels[2].label, "Sinistral Peak", "POI revert: overworld label 2 is Sinistral Peak");
assert.strictEqual(owLabels[0].topSc, 43, "Elcid Village label must anchor above the village art (43 sc)");
assert.strictEqual(owLabels[0].wx, (26 + 1.5) * 32, "Label anchor wx must match the landmark's own projection point (T0109: the 3-wide V portal, cols 26-28)");
assert.strictEqual(owLabels[0].wy, (18 + 1.3) * 32, "Label anchor wy must match the landmark's own projection point (T52: the 2-tall V portal)");
assert.strictEqual(LabelCtor.prototype._collectWorldLabels(RPG.Data.INSTANCES.instance_elcid, 32).length, 0, "Maps without V/G/D landmark portals must register no labels");
assert.strictEqual(typeof LabelCtor.prototype._drawNamePlate, "function", "The _drawNamePlate post-pass must exist");

// 5c. E29-L1 landmark wiring (D90): the gates blit as cached pixel sprites, the
// E tile asks exitTile(surface), and WORLD_LABEL_TOPS is derived from the art module.
(function () {
  var LS = RPG.Render.LandmarkSprites;
  assert.ok(RPG.Render.PixelKit && LS, "pixelKit.js + landmarkSprites.js must be loaded (E29-L1)");
  assert.strictEqual(LS.K, 1.5, "D90: sprite px = old sc units x 1.5");
  assert.strictEqual(LS.EXIT, 60, "D90: the exit tile is a 60 px sprite (40-unit tile at the 1.5x atlas)");
  ["V", "G", "D"].forEach(function (g) {
    assert.strictEqual(LabelCtor.LABEL_TOPS[g], Math.round(LS.LABEL_TOPS[g]),
      "WORLD_LABEL_TOPS." + g + " must be derived from LandmarkSprites.LABEL_TOPS (rounded)");
  });

  // index.html script order: the kit + the art module load BEFORE worldCanvas.js.
  var html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
  var iKit = html.indexOf("src/render/pixelKit.js");
  var iLm = html.indexOf("src/render/landmarkSprites.js");
  var iWc = html.indexOf("src/render/worldCanvas.js");
  assert.ok(iKit > 0 && iLm > iKit && iWc > iLm,
    "index.html must load pixelKit.js, then landmarkSprites.js, before worldCanvas.js");

  // Effect trace 1 — an E tile asks exitTile(theme) for its instance surface; a
  // plain "," path tile does not; the sprite lands on the atlas tile rect.
  var exitCalls = [];
  var realExit = LS.exitTile;
  LS.exitTile = function (surface, frame) {
    exitCalls.push(surface + ":" + (frame ? 1 : 0));
    return { exit: surface };
  };
  var blits = [];
  var g2d = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    imageSmoothingEnabled: true,
    fillRect: function () {},
    strokeRect: function () {},
    beginPath: function () {},
    moveTo: function () {},
    lineTo: function () {},
    stroke: function () {},
    drawImage: function (img, x, y, w, h) { blits.push({ exit: img && img.exit, x: x, y: y, w: w, h: h }); }
  };
  var paintTile = LabelCtor.prototype._paintInstanceGroundTile;
  var flatGrid = function () { return "."; };
  ["village", "woods", "dungeon"].forEach(function (theme) {
    paintTile.call({}, g2d, { theme: theme }, 0, 0, "E", 120, 80, 60, flatGrid);
  });
  paintTile.call({}, g2d, { theme: "village" }, 0, 0, ",", 0, 0, 60, flatGrid);
  assert.deepStrictEqual(exitCalls, ["village:0", "woods:0", "dungeon:0"],
    "the E tile must call exitTile(theme) once per instance surface (never for a plain ',')");
  assert.deepStrictEqual(blits, [
    { exit: "village", x: 120, y: 80, w: 60, h: 60 },
    { exit: "woods", x: 120, y: 80, w: 60, h: 60 },
    { exit: "dungeon", x: 120, y: 80, w: 60, h: 60 }
  ], "the exit sprite must be blitted on the atlas tile rect at the atlas tile size");

  // Effect trace 2 — the gate blit: gate(glyph, frame) is asked, the sprite
  // anchor (ax, ay) is pinned to the portal anchor and the footprint is the old
  // sc box (sprite px / K); the live overlays (EMITTERS) are still drawn.
  var gateCalls = 0;
  var realGate = LS.gate;
  LS.gate = function (glyph, frame) {
    gateCalls++;
    return { gate: glyph };
  };
  var drawLandmark = LabelCtor.prototype._drawOverworldLandmark;
  var arcs = 0;
  var sctx = {
    imageSmoothingEnabled: true,
    fillStyle: "",
    save: function () {}, restore: function () {},
    beginPath: function () {}, fill: function () {},
    arc: function () { arcs++; },
    drawImage: function (img, x, y, w, h) { blits.push({ gate: img && img.gate, x: x, y: y, w: w, h: h }); }
  };
  var shot = { time: 0, camera: { project: function () { return { x: 400, y: 300, scale: 1.5 }; } } };
  ["V", "G", "D"].forEach(function (glyph) {
    blits.length = 0;
    arcs = 0;
    drawLandmark.call(shot, sctx, { tileChar: glyph }, 0, 0, 40);
    var S = LS.SIZES[glyph];
    // sc = 1.5 -> k = sc / K = 1: the blit is the sprite at 1:1, anchor pinned.
    assert.deepStrictEqual(blits[blits.length - 1],
      { gate: glyph, x: 400 - S.ax, y: 300 - S.ay, w: S.w, h: S.h },
      glyph + " gate must blit its sprite anchored on the portal anchor (footprint = sprite / K)");
    var wantArcs = glyph === "V" ? 1 : glyph === "G" ? 2 : 4;
    assert.strictEqual(arcs, wantArcs, glyph + " gate must keep its live overlay (" + wantArcs + " arcs)");
  });
  assert.strictEqual(gateCalls, 3, "gate() must be asked once per landmark draw");
  LS.exitTile = realExit;
  LS.gate = realGate;
})();

// 5d. Pixel Edition PNG assets (asset pass): the 109 delivered PNGs under
// assets/sprites/ are registered once and every registered path EXISTS on disk
// (a typo would otherwise silently fall back to the procedural art forever).
(function () {
  var SA = RPG.Render.SpriteAssets;
  assert.ok(SA, "spriteAssets.js must be loaded (asset pass)");
  var O = RPG.Render.SPRITE_OVERRIDES;
  assert.ok(O && typeof O === "object", "spriteAssets.js registers into RPG.Render.SPRITE_OVERRIDES");

  function disk(rel) { return fs.existsSync(path.join(rootDir, rel)); }
  var keys = Object.keys(O);
  assert.strictEqual(keys.length, 136, "72 hero + 12 monster battle + 48 roam aliases + 4 back views must be registered");
  keys.forEach(function (key) {
    assert.ok(disk(O[key]), "SPRITE_OVERRIDES[" + key + "] -> " + O[key] + " must exist on disk");
    assert.strictEqual(O[key].indexOf("assets/sprites/"), 0, "override paths stay relative (file:// safe)");
  });

  // Hero keys: the filename without .png is the key getOverrideImage() looks up
  assert.strictEqual(O["dir_hero_kael_down_0"], "assets/sprites/kael/dir_hero_kael_down_0.png", "hero world frame key");
  assert.strictEqual(O["dir_hero_kael_left_1"], "assets/sprites/kael/dir_hero_kael_left_1.png", "mirrored frame key");
  assert.strictEqual(O["hero_kael"], "assets/sprites/kael/hero_kael.png", "hero battle idle key");
  assert.strictEqual(O["hero_astrid_hit"], "assets/sprites/astrid/hero_astrid_hit.png", "hero battle pose key");
  // Monster keys (+ the four delivered back views; golem / sinistral keep procedural back art)
  assert.strictEqual(O["mon_wayay"], "assets/sprites/monsters/mon_wayay.png", "monster battle idle key");
  assert.strictEqual(O["enemy_sinistral_attack"], "assets/sprites/monsters/enemy_sinistral_attack.png", "boss attack key");
  assert.strictEqual(O["dir_enemy_slime_down_0"], "assets/sprites/monsters/dir_enemy_slime_down_0.png", "roam key");
  assert.strictEqual(O["dir_enemy_slime_left_1"], "assets/sprites/monsters/dir_enemy_slime_down_0.png", "the single roam frame is aliased to every dir/frame");
  assert.strictEqual(O["dir_mon_wayay_up_0"], "assets/sprites/monsters/dir_mon_wayay_down_0.png", "companion follower roam aliases too");
  assert.strictEqual(O["enemy_drake_back"], "assets/sprites/monsters/enemy_drake_back.png", "back view key");
  assert.strictEqual(O["enemy_golem_back"], undefined, "golem has no back-view PNG (procedural back art stays)");

  // Busts + monster portrait URLs (no SPRITE_OVERRIDES key: used as <img src>)
  assert.strictEqual(SA.heroBustUrl("hero_kael"), "assets/sprites/kael/hero_kael_bust.png", "lore hero bust URL");
  assert.strictEqual(SA.heroBustUrl("hero_avatar"), null, "created avatars have no bust PNG");
  assert.strictEqual(SA.heroBustUrl("npc_villager"), null, "non-hero sprite keys have no bust PNG");
  assert.strictEqual(SA.monsterUrl("enemy_slime", "back"), "assets/sprites/monsters/enemy_slime_back.png", "monster back portrait URL");
  assert.strictEqual(SA.monsterUrl("enemy_golem", "back"), null, "golem back view falls back to the canvas crop");
  assert.strictEqual(SA.monsterUrl("enemy_golem", "front"), "assets/sprites/monsters/enemy_golem.png", "monster front portrait URL");
  ["kael", "mirabel", "halvard", "vesper", "gideon", "astrid"].forEach(function (id) {
    assert.ok(disk(SA.heroBustUrl("hero_" + id)), id + " bust PNG must exist on disk");
  });

  // T0116 — canon hero ids (lyra -> mirabel, torin -> halvard, soren -> gideon,
  // bram -> astrid; kael / vesper unchanged) + the legacy-save alias map.
  var H116 = RPG.Data.HEROES;
  assert.strictEqual(
    Object.keys(H116).sort().join(","),
    "astrid,gideon,halvard,kael,mirabel,vesper",
    "T0116: HEROES keys are the six canon ids"
  );
  [["lyra", "mirabel"], ["torin", "halvard"], ["soren", "gideon"], ["bram", "astrid"]].forEach(function (pair) {
    assert.strictEqual(RPG.Data.LEGACY_HERO_IDS[pair[0]], pair[1], "T0116: legacy id " + pair[0] + " -> " + pair[1]);
    assert.strictEqual(RPG.Data.canonHeroId(pair[0]), pair[1], "T0116: canonHeroId(" + pair[0] + ")");
  });
  assert.strictEqual(RPG.Data.canonHeroId("kael"), "kael", "T0116: canon ids pass through unchanged");
  assert.strictEqual(RPG.Data.canonHeroId("custom_3"), "custom_3", "T0116: created avatars pass through");
  ["kael", "mirabel", "halvard", "vesper", "gideon", "astrid"].forEach(function (id) {
    assert.strictEqual(H116[id].id, id, "T0116: " + id + " id field matches its key");
    assert.strictEqual(H116[id].spriteKey, "hero_" + id, "T0116: " + id + " spriteKey uses the canon id");
  });

  // Gates + exit tiles: every PNG exists and the paths follow the handoff map
  ["V", "G", "D"].forEach(function (glyph) {
    ["0", "1"].forEach(function (frame) {
      assert.ok(disk(SA.gateUrl(glyph, frame)), "gate PNG missing: " + SA.gateUrl(glyph, frame));
    });
  });
  assert.strictEqual(SA.gateUrl("V", 1), "assets/sprites/entrances/gate_village_1.png", "V flicker frame path");
  assert.strictEqual(SA.gateUrl("G", 0), "assets/sprites/entrances/gate_woods_0.png", "G frame 0 path");
  assert.strictEqual(SA.gateUrl("D", 0), "assets/sprites/entrances/gate_peak_0.png", "D frame 0 path");
  assert.strictEqual(SA.gateUrl("Z", 0), null, "unknown gate glyph has no PNG");
  ["village", "woods", "dungeon"].forEach(function (surface) {
    assert.ok(disk(SA.exitUrl(surface)), "exit tile PNG missing: " + SA.exitUrl(surface));
  });
  assert.strictEqual(SA.exitUrl("dungeon"), "assets/sprites/entrances/exit_dungeon_0.png", "dungeon exit tile path");
  assert.strictEqual(SA.exitUrl("nope"), null, "unknown surface has no exit tile PNG");
})();

// 5e. PNG-first gate/exit hand-off (effect trace) + 1.5x density contract
(function () {
  var SA = RPG.Render.SpriteAssets;
  var LS = RPG.Render.LandmarkSprites;
  var fakePng = { complete: true, naturalWidth: 100, naturalHeight: 96, png: "gate" };
  var realGateImage = SA.gateImage;
  var realExitImage = SA.exitImage;
  SA.gateImage = function (glyph, frame) { return glyph === "V" && frame === 1 ? fakePng : null; };
  SA.exitImage = function (surface) { return surface === "woods" ? fakePng : null; };
  // the loaded PNG is returned as-is: no second shadow ellipse / ink-outline pass
  assert.strictEqual(LS.gate("V", 1), fakePng, "a loaded gate PNG is blitted as-is");
  assert.strictEqual(LS.exitTile("woods", 0), fakePng, "a loaded exit PNG is blitted as-is");
  // ...and without a ready PNG the call falls through to the procedural art:
  // a document that refuses to make canvases proves the branch was reached.
  sandbox.document = { createElement: function () { throw new Error("procedural art built"); } };
  assert.throws(function () { LS.gate("V", 0); }, /procedural art built/, "without a gate PNG the procedural gate art is built");
  assert.throws(function () { LS.exitTile("village", 0); }, /procedural art built/, "without an exit PNG the procedural exit tile is built");
  delete sandbox.document;
  SA.gateImage = realGateImage;
  SA.exitImage = realExitImage;
  assert.strictEqual(SA.gateImage("V", 0), null, "headless: no Image -> no loaded PNG (procedural fallback)");
  assert.strictEqual(SA.image("assets/sprites/kael/hero_kael.png"), null, "headless image() degrades to null");

  // script order + the 1.5x density helper sprites.js exposes for renderers
  var html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
  var iSp = html.indexOf("src/render/sprites.js");
  var iSa = html.indexOf("src/render/spriteAssets.js");
  var iPo = html.indexOf("src/render/portraits.js");
  var iBc = html.indexOf("src/render/battleCanvas.js");
  assert.ok(iSp > 0 && iSa > iSp && iPo > iSa && iBc > iSa,
    "index.html must load sprites.js, then spriteAssets.js, before portraits.js / battleCanvas.js");
  var spritesSrc = fs.readFileSync(path.join(rootDir, "src/render/sprites.js"), "utf8");
  assert.ok(spritesSrc.indexOf("OVERRIDE_DENSITY = 1.5") !== -1 && spritesSrc.indexOf("function pixelDensity") !== -1,
    "sprites.js must report the 1.5x PNG density (pixelDensity)");
  var battleSrc = fs.readFileSync(path.join(rootDir, "src/render/battleCanvas.js"), "utf8");
  var densUses = battleSrc.split("/ dens) * scale").length - 1;
  assert.strictEqual(densUses, 4, "battleCanvas must divide both battle sprite dest rects (w + h, heroes + monsters) by the PNG density");
})();
// 5f. Asset pass 2 (Rounds 5-7): icons, battle backdrops, world props — the
// asset map (URLs) + every new PNG exists on disk + the props are PNG-first
// with the vector art kept as the fallback (effect trace on a stub ctx).
(function () {
  var SA = RPG.Render.SpriteAssets;
  function disk(rel) { return fs.existsSync(path.join(rootDir, rel)); }

  // --- the map: 6 props, 27 icons, 3 backdrops -------------------------------
  assert.strictEqual(SA.PROP_FILES.length, 6, "6 prop PNGs in the map");
  assert.strictEqual(SA.PROP_K, 1.5, "props share the round-4 (D90) 1.5x density");
  assert.ok(SA.PROP_ANCHOR.x === 32 && SA.PROP_ANCHOR.y === 58, "prop ground anchor art px (32, 58)");
  assert.ok(SA.PROP_SIZE.w === 64 && SA.PROP_SIZE.h === 72, "prop canvas 64x72");
  SA.PROP_FILES.forEach(function (name) {
    assert.ok(disk(SA.propUrl(name)), "prop PNG missing: " + SA.propUrl(name));
  });
  assert.strictEqual(SA.nodePropUrl("O"), "assets/sprites/props/node_oak.png", "glyph O -> oak");
  assert.strictEqual(SA.nodePropUrl("C"), "assets/sprites/props/node_copper.png", "glyph C -> copper");
  assert.strictEqual(SA.nodePropUrl("X"), "assets/sprites/props/node_crystal.png", "glyph X -> crystal");
  assert.strictEqual(SA.nodePropUrl("F"), "assets/sprites/props/node_fishing.png", "glyph F -> fishing spot");
  assert.strictEqual(SA.nodePropUrl("Z"), null, "unknown glyph has no prop PNG");
  assert.strictEqual(SA.chestPropUrl(false), "assets/sprites/props/chest_closed.png", "closed chest path");
  assert.strictEqual(SA.chestPropUrl(true), "assets/sprites/props/chest_open.png", "opened chest path");
  assert.strictEqual(SA.propUrl("nope"), null, "unknown prop name has no PNG");

  assert.strictEqual(SA.GEAR_ICONS.length, 17, "17 gear icons (every src/data/gear.js id)");
  assert.strictEqual(SA.ITEM_ICONS.length, 10, "10 item icons (every src/data/items.js id)");
  SA.GEAR_ICONS.forEach(function (id) {
    assert.ok(disk(SA.iconUrl("gear", id)), "gear icon PNG missing: " + SA.iconUrl("gear", id));
    if (RPG.Data && RPG.Data.GEAR) assert.ok(RPG.Data.GEAR[id], "gear icon " + id + " must exist in RPG.Data.GEAR");
  });
  SA.ITEM_ICONS.forEach(function (id) {
    assert.ok(disk(SA.iconUrl("item", id)), "item icon PNG missing: " + SA.iconUrl("item", id));
    if (RPG.Data && RPG.Data.ITEMS) assert.ok(RPG.Data.ITEMS[id], "item icon " + id + " must exist in RPG.Data.ITEMS");
  });
  assert.strictEqual(SA.iconUrl("gear", "healing_herb"), null, "an item id is not a gear icon");
  assert.strictEqual(SA.iconUrl("item", "flame_brand"), null, "a gear id is not an item icon");
  assert.strictEqual(SA.iconUrl("skill", "flame_brand"), null, "unknown icon kind has no PNG");

  ["meadow", "cavern", "shrine"].forEach(function (theme) {
    assert.ok(disk(SA.backdropUrl(theme)), "backdrop PNG missing: " + SA.backdropUrl(theme));
  });
  assert.strictEqual(SA.backdropUrl("meadow"), "assets/sprites/backdrops/battle_meadow.png", "meadow backdrop path");
  assert.strictEqual(SA.backdropUrl("nope"), null, "unknown theme has no backdrop PNG");

  // headless: no Image -> the image helpers degrade to null (vector fallback)
  assert.strictEqual(SA.nodePropImage("O"), null, "headless nodePropImage -> null");
  assert.strictEqual(SA.chestPropImage(true), null, "headless chestPropImage -> null");
  assert.strictEqual(SA.iconImage("gear", "flame_brand"), null, "headless iconImage -> null");
  assert.strictEqual(SA.backdropImage("cavern"), null, "headless backdropImage -> null");

  // --- effect trace: PNG-first blit, vector fallback -------------------------
  var W = RPG.Render.TileWorldCanvasRenderer.prototype;
  var noop = function () {};
  function traceCtx() {
    var ops = { images: [], fills: 0, strokes: 0, ellipse: 0, arcs: 0 };
    var ctx = {
      save: noop, restore: noop, beginPath: noop, closePath: noop,
      moveTo: noop, lineTo: noop, quadraticCurveTo: noop, strokeRect: noop,
      drawImage: function (img, x, y, w, h) { ops.images.push({ img: img, x: x, y: y, w: w, h: h }); },
      fill: function () { ops.fills++; },
      stroke: function () { ops.strokes++; },
      fillRect: function () { ops.fills++; },
      arc: function () { ops.arcs++; },
      ellipse: function () { ops.ellipse++; }
    };
    ctx._ops = ops;
    return ctx;
  }
  var fakeThis = { time: 0, camera: { project: function () { return { x: 100, y: 120, scale: 1.5 }; } } };
  var fakeProp = { complete: true, naturalWidth: 64, naturalHeight: 72 };
  var fakeOpen = { complete: true, naturalWidth: 64, naturalHeight: 72, open: true };
  var realNode = SA.nodePropImage, realChest = SA.chestPropImage;

  SA.nodePropImage = function (glyph) { return glyph === "O" || glyph === "F" ? fakeProp : null; };
  var pc = traceCtx();
  W._drawResourceProp.call(fakeThis, pc, "O", 10, 10, 32);
  assert.strictEqual(pc._ops.images.length, 1, "a loaded oak PNG is blitted");
  assert.strictEqual(pc._ops.images[0].img, fakeProp, "the PNG from SpriteAssets is the art drawn");
  assert.strictEqual(pc._ops.images[0].w, 64, "dest width = 64 art px at sc / 1.5 (scale 1.5 -> k 1)");
  assert.strictEqual(pc._ops.images[0].h, 72, "dest height = 72 art px");
  assert.strictEqual(pc._ops.images[0].x, 100 - 32, "art px 32 lands on the tile ground point (x)");
  assert.strictEqual(pc._ops.images[0].y, 120 - 58, "art px 58 lands on the tile ground point (y)");
  assert.strictEqual(pc._ops.fills, 0, "PNG oak: no vector shadow / vector art drawn under it");

  var fc = traceCtx();
  W._drawResourceProp.call(fakeThis, fc, "F", 10, 10, 32);
  assert.strictEqual(fc._ops.images.length, 1, "fishing PNG is blitted");
  assert.ok(fc._ops.strokes >= 2 && fc._ops.arcs >= 2, "fishing keeps its live ripple rings + bobbing float over the PNG");

  var vc = traceCtx();
  W._drawResourceProp.call(fakeThis, vc, "C", 10, 10, 32);
  assert.strictEqual(vc._ops.images.length, 0, "no PNG -> no blit");
  assert.ok(vc._ops.ellipse >= 1 && vc._ops.fills >= 2, "no PNG -> the vector copper boulder + its shadow still draw");

  SA.chestPropImage = function (opened) { return opened ? fakeOpen : fakeProp; };
  var cc = traceCtx();
  W._drawObjectProp.call(fakeThis, cc, "chest", 10, 10, 32, { opened: false });
  assert.strictEqual(cc._ops.images.length, 1, "a loaded chest PNG is blitted");
  assert.strictEqual(cc._ops.images[0].img, fakeProp, "closed chest draws chest_closed art");
  assert.strictEqual(cc._ops.fills, 0, "PNG chest: no vector chest drawn under it");
  var oc = traceCtx();
  W._drawObjectProp.call(fakeThis, oc, "chest", 10, 10, 32, { opened: true });
  assert.strictEqual(oc._ops.images[0].img, fakeOpen, "opened chest draws chest_open art");

  SA.chestPropImage = function () { return null; };
  var cv = traceCtx();
  W._drawObjectProp.call(fakeThis, cv, "chest", 10, 10, 32, { opened: false });
  assert.strictEqual(cv._ops.images.length, 0, "no chest PNG -> no blit");
  assert.ok(cv._ops.fills >= 3, "no chest PNG -> the vector chest still draws");

  SA.nodePropImage = realNode;
  SA.chestPropImage = realChest;
})();

// 6. Verify enriched combat spell VFX events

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

// 7h. Leader model (D15) + avatar model (E10a)
var leaderParty = RPG.Engine.Party.createInitialPartyState();
assert.strictEqual(leaderParty.leaderId, "kael", "Campaign leader should default to Kael");
assert.strictEqual(leaderParty.leaderLocked, true, "Campaign leader should start locked");
assert.strictEqual(RPG.Engine.Party.getLeaderId(leaderParty), "kael", "getLeaderId should report Character 1");
assert.strictEqual(RPG.Engine.Party.isLeaderLocked(leaderParty), true, "isLeaderLocked should report the campaign lock");
assert.strictEqual(RPG.Engine.Party.setLeader(leaderParty, "mirabel"), false, "Locked campaign leader must not be reassignable");
assert.strictEqual(RPG.Engine.Party.toggleActiveParty(leaderParty, "kael"), false, "A locked leader cannot leave the active party");
assert.strictEqual(leaderParty.activeIds[0], "kael", "Character 1 stays in slot 1");

// Unlocking (endgame) allows re-pointing Character 1 — never a new hero id
leaderParty.leaderLocked = false;
assert.strictEqual(RPG.Engine.Party.setLeader(leaderParty, "halvard"), true, "Unlocked leader should be reassignable");
assert.strictEqual(leaderParty.activeIds[0], "halvard", "setLeader should move that hero into slot 1");
assert.strictEqual(leaderParty.leaderId, "halvard", "setLeader should record leaderId");
assert.strictEqual(Object.keys(RPG.Data.HEROES).length, 6, "HEROES roster must stay at 6 entries");
assert.strictEqual(RPG.Engine.Party.toggleActiveParty(leaderParty, "halvard"), true, "An unlocked leader can leave the active party");
assert.strictEqual(RPG.Engine.Party.getLeaderId(leaderParty), leaderParty.activeIds[0], "leaderId should re-point to the new Character 1");

// CHARACTER_PARTS integrity: every group populated, unique ids, heroes' archetypes exist
var partGroups = RPG.Data.CHARACTER_PARTS;
["bodies", "skins", "hairs", "cloaks", "armors", "accents", "archetypes", "names"].forEach(function (groupId) {
  assert.ok(partGroups[groupId] && partGroups[groupId].length > 0, "CHARACTER_PARTS." + groupId + " should be populated");
});
["bodies", "skins", "hairs", "cloaks", "armors", "accents", "archetypes"].forEach(function (groupId) {
  var seenIds = {};
  partGroups[groupId].forEach(function (part) {
    assert.ok(part.id && !seenIds[part.id], "Duplicate/missing id in CHARACTER_PARTS." + groupId + ": " + part.id);
    seenIds[part.id] = true;
  });
});
assert.strictEqual(RPG.Data.getCharacterPart("skins", "fair").skin, "#d8b499", "Fair skin must stay the pre-E10a default");
assert.strictEqual(RPG.Data.getCharacterPart("skins", "fair").skinShade, "#a98268", "Fair skin shade must stay the pre-E10a default");
assert.strictEqual(RPG.Data.getCharacterPart("nope", "nope"), null, "Unknown part groups should return null");
Object.keys(RPG.Data.HEROES).forEach(function (hid) {
  var heroTmpl = RPG.Data.HEROES[hid];
  assert.ok(RPG.Data.getCharacterPart("archetypes", heroTmpl.archetype), hid + " archetype '" + heroTmpl.archetype + "' must exist in CHARACTER_PARTS.archetypes");
  var vis = RPG.Engine.Avatar.getHeroVisual(heroTmpl);
  assert.strictEqual(vis.palette.archetype, heroTmpl.archetype, "getHeroVisual should expose the authoritative archetype");
  assert.strictEqual(vis.spriteKey, heroTmpl.spriteKey, "getHeroVisual should keep the hero sprite key");
});
assert.strictEqual(RPG.Engine.Avatar.getHeroTemplate({ id: "kael" }).id, "kael", "getHeroTemplate should resolve data heroes by id");
assert.strictEqual(RPG.Engine.Avatar.getHeroTemplate(null), null, "getHeroTemplate should tolerate junk input");

// Endgame party: one randomly created avatar as an unlocked Character 1
var endgameParty = RPG.Engine.Party.createEndgameParty();
assert.ok(endgameParty, "createEndgameParty should return a party state");
assert.strictEqual(endgameParty.activeIds.length, 1, "Endgame party should start with exactly one character");
assert.strictEqual(endgameParty.leaderLocked, false, "Endgame leader must be reassignable");
assert.strictEqual(endgameParty.leaderId, endgameParty.activeIds[0], "Endgame leader should be Character 1");
var avatarHero = endgameParty.roster[endgameParty.leaderId];
assert.ok(avatarHero && avatarHero.template && avatarHero.template.baseStats, "Created avatar should carry its own hero template");
assert.ok(RPG.Data.getCharacterPart("archetypes", avatarHero.template.archetype), "Created avatar should pick a valid archetype");
assert.ok(avatarHero.template.palette.skin && avatarHero.template.palette.skinShade, "Created avatar should carry its own skin colors");
assert.strictEqual(avatarHero.template.spriteKey, "hero_avatar", "Created avatars share the generated sprite key");
assert.strictEqual(endgameParty.companionMonster.monsterId, "wayay", "Endgame party still starts with starter Wayay");
assert.ok(RPG.Engine.Party.computeHeroStats(avatarHero, endgameParty).maxHp > 0, "computeHeroStats must work on a created avatar");
assert.ok(RPG.Engine.Party.getHeroMagicSkills(avatarHero).length >= 0, "getHeroMagicSkills must not throw on a created avatar");
assert.strictEqual(RPG.Engine.Avatar.getHeroTemplate(avatarHero), avatarHero.template, "getHeroTemplate should fall back to hero.template");
var avatarVisual = RPG.Engine.Avatar.getHeroVisual(avatarHero);
assert.strictEqual(avatarVisual.palette.skin, avatarHero.template.palette.skin, "getHeroVisual should pass the avatar skin through");
var endgameBattle = new RPG.Engine.BattleEngine(endgameParty, RPG.Data.ENCOUNTERS[0]);
assert.strictEqual(endgameBattle.getHeroes().length, 2, "Endgame battle should field 1 avatar + 1 companion monster");
assert.strictEqual(endgameBattle.getHeroes()[0].spriteKey, "hero_avatar", "Battle unit should use the avatar visual");

// Created avatars + leader fields must survive a save round-trip
var avatarBack = RPG.Engine.Party.rehydrate(RPG.Engine.Party.serialize(endgameParty));
assert.ok(avatarBack.roster[endgameParty.leaderId], "rehydrate must keep created (non-HEROES) avatars");
assert.strictEqual(avatarBack.leaderId, endgameParty.leaderId, "leaderId should round-trip");
assert.strictEqual(avatarBack.leaderLocked, false, "leaderLocked should round-trip");

// Older / partial snapshots fall back to the campaign defaults (Character 1 = activeIds[0], locked)
var legacyBack = RPG.Engine.Party.rehydrate({
  activeIds: ["mirabel", "halvard"],
  roster: {
    mirabel: { id: "mirabel", name: "Mirabel", role: "Arcanist", level: 2, exp: 0, equipment: {}, hp: 1, mp: 1 },
    halvard: { id: "halvard", name: "Halvard", role: "Bruiser", level: 2, exp: 0, equipment: {}, hp: 1, mp: 1 }
  }
});
assert.strictEqual(legacyBack.leaderId, "mirabel", "A snapshot without a leaderId should default to activeIds[0]");
assert.strictEqual(legacyBack.leaderLocked, true, "A snapshot without leaderLocked should default to locked");
assert.strictEqual(RPG.Engine.Party.getLeaderId(legacyBack), "mirabel", "getLeaderId should follow activeIds[0]");

// 7i. Item catalog (E9) — a pure view over GEAR + ITEMS
var catalog = RPG.Data.ITEM_CATALOG;
assert.ok(catalog && catalog.entries.length > 0, "ITEM_CATALOG should be populated");
assert.strictEqual(
  catalog.entries.length,
  Object.keys(RPG.Data.GEAR).length + Object.keys(RPG.Data.ITEMS).length,
  "Catalog must hold every gear + item exactly once (no id collisions between GEAR and ITEMS)"
);
Object.keys(RPG.Data.GEAR).forEach(function (gid) {
  var gearDef = RPG.Data.GEAR[gid];
  var entry = catalog.get(gid);
  assert.ok(entry, "GEAR '" + gid + "' must be in the item catalog");
  assert.strictEqual(entry.kind, "gear", gid + " should be catalogued as gear");
  assert.strictEqual(entry.slot, gearDef.slot, gid + " catalog slot should match its gear slot");
  assert.strictEqual(catalog.getCategory(gid), gearDef.slot, gid + " catalog category should be its slot");
  if (gearDef.ipSkillId) {
    assert.ok(RPG.Data.SKILLS[gearDef.ipSkillId], gid + " ipSkillId '" + gearDef.ipSkillId + "' must resolve in RPG.Data.SKILLS");
    assert.strictEqual(entry.ipSkillId, gearDef.ipSkillId, gid + " catalog ipSkillId should mirror the gear table");
  }
});
Object.keys(RPG.Data.ITEMS).forEach(function (iid) {
  var itemDef = RPG.Data.ITEMS[iid];
  var entry = catalog.get(iid);
  assert.ok(entry, "ITEMS '" + iid + "' must be in the item catalog");
  assert.strictEqual(entry.kind, "item", iid + " should be catalogued as an item");
  assert.strictEqual(entry.description, itemDef.description, iid + " description should mirror the item table");
});
// Every hero defaultGear entry must resolve to a catalogued gear piece of the matching slot
Object.keys(RPG.Data.HEROES).forEach(function (hid) {
  var defaultGear = RPG.Data.HEROES[hid].defaultGear || {};
  ["weapon", "armor", "accessory"].forEach(function (slot) {
    if (!defaultGear[slot]) return;
    var entry = catalog.get(defaultGear[slot]);
    assert.ok(entry && entry.kind === "gear", hid + " defaultGear." + slot + " '" + defaultGear[slot] + "' must exist in the catalog");
    assert.strictEqual(entry.slot, slot, hid + " defaultGear." + slot + " must be a " + slot);
  });
});
assert.ok(catalog.byCategory("weapon").length > 0, "Catalog should list weapons by category");
assert.ok(catalog.byCategory("consumable").length >= 3, "Catalog should list the starter consumables by category");
assert.strictEqual(catalog.getName("flame_brand"), "Flame Brand", "getName should look up gear names");
assert.strictEqual(catalog.get("nope"), null, "Unknown catalog ids should return null");
assert.strictEqual(catalog.getName("nope"), "nope", "getName should fall back to the raw id");

// 7k. Icon paths (T0079) — every starter consumable + gear entry carries an SVG icon path
[
  "healing_herb", "mana_tonic", "camp_ration", "viper_gall_antidote", "smelling_salts",
  "brass_lamp_oil", "silver_tipped_cartridge", "crystal_powder_charge",
  "smoked_trout", "salted_ration", "bitter_draught", "ether_tincture"
].forEach(function (iid) {
  var itemDef = RPG.Data.ITEMS[iid];
  assert.ok(itemDef, iid + " starter consumable missing from RPG.Data.ITEMS");
  assert.ok(itemDef.icon, iid + " item missing icon");
});
Object.keys(RPG.Data.GEAR).forEach(function (gid) {
  var gearDef = RPG.Data.GEAR[gid];
  assert.ok(gearDef.icon, gid + " gear missing icon");
});

// 7k-b. Dev Tools Fill Test Bag (T0079) — button markup + click wiring in battleUI.js
(function () {
  var battleSrc = fs.readFileSync(path.join(rootDir, "src/ui/battleUI.js"), "utf8");
  assert.ok(battleSrc.indexOf("fillTestBag = function") !== -1,
    "battleUI.js must define fillTestBag()");
  assert.ok(battleSrc.indexOf('id="dev-fill-test-bag"') !== -1,
    "Dev Tools must render the Fill Test Bag button");
  assert.ok(battleSrc.indexOf('getElementById("dev-fill-test-bag")') !== -1 &&
    battleSrc.indexOf("self.fillTestBag()") !== -1,
    "the Fill Test Bag button click must call self.fillTestBag()");
  assert.ok(battleSrc.indexOf("party.addBagItem(state, id, 1);") !== -1 &&
    battleSrc.indexOf("party.addGearToInventory(state, id);") !== -1,
    "fillTestBag() must stock bag items + gear via the party APIs");
})();

// 7j. Gear layers (E11) — equipped gear rides on the palette + draws per slot
var GL = RPG.Render.GearLayers;
assert.ok(GL && typeof GL.drawBattle === "function" && typeof GL.drawWorld === "function", "GearLayers module should expose drawBattle/drawWorld");
var gearIds = Object.keys(RPG.Data.GEAR);
assert.strictEqual(Object.keys(GL.DESCRIPTORS).length, gearIds.length, "GearLayers must hold exactly one descriptor per GEAR entry");
gearIds.forEach(function (gid) {
  var gearDef = RPG.Data.GEAR[gid];
  assert.ok(GL.hasDescriptor(gid), "GEAR '" + gid + "' must have a gear-layer descriptor");
  var desk = GL.getDescriptor(gid, gearDef.slot);
  assert.strictEqual(desk.slot, gearDef.slot, gid + " descriptor slot must match the gear table");
});
assert.strictEqual(GL.getDescriptor("nope_gear", "weapon").slot, "weapon", "Unknown weapons should fall back to the neutral weapon descriptor");
assert.strictEqual(GL.hasDescriptor("nope_gear"), false, "hasDescriptor should reject unknown ids");

// Hero equipment stores instance uids ("g_N") — getHeroVisual must resolve the real gear id
var gearParty = RPG.Engine.Party.createInitialPartyState();
var kaelHero = gearParty.roster.kael;
assert.match(kaelHero.equipment.weapon, /^g_\d+$/, "hero.equipment should hold a gear instance uid");
var kaelWeaponInst = gearParty.inventory.filter(function (inst) { return inst.uid === kaelHero.equipment.weapon; })[0];
assert.ok(kaelWeaponInst, "equipped uid must exist in the party inventory");
var kaelVis = RPG.Engine.Avatar.getHeroVisual(kaelHero, gearParty);
assert.strictEqual(kaelVis.palette.gearWeapon, kaelWeaponInst.gearId, "getHeroVisual(hero, party) should carry the equipped weapon id");
assert.strictEqual(kaelVis.palette.gearArmor, RPG.Data.HEROES.kael.defaultGear.armor, "getHeroVisual should carry the equipped armor id");
assert.strictEqual(kaelVis.palette.gearAccessory, RPG.Data.HEROES.kael.defaultGear.accessory, "getHeroVisual should carry the equipped accessory id");
assert.ok(GL.hasDescriptor(kaelVis.palette.gearWeapon), "Resolved weapon id must have a gear-layer descriptor");
gearParty.activeIds.forEach(function (hid) {
  var vis = RPG.Engine.Avatar.getHeroVisual(gearParty.roster[hid], gearParty);
  ["weapon", "armor", "accessory"].forEach(function (slot) {
    var key = "gear" + slot.charAt(0).toUpperCase() + slot.slice(1);
    var inst = gearParty.inventory.filter(function (i) { return i.uid === gearParty.roster[hid].equipment[slot]; })[0];
    assert.strictEqual(vis.palette[key], inst ? inst.gearId : undefined, hid + " palette." + key + " must mirror its equipped gear");
  });
});

// No gear -> no palette keys; the one-arg call stays valid (and carries no gear)
var bareHero = { id: "kael", name: "Kael", role: "Vanguard", level: 1, equipment: { weapon: null, armor: null, accessory: null } };
var bareVis = RPG.Engine.Avatar.getHeroVisual(bareHero, gearParty);
assert.strictEqual(bareVis.palette.gearWeapon, undefined, "An empty weapon slot must not add gearWeapon");
assert.strictEqual(bareVis.palette.gearArmor, undefined, "An empty armor slot must not add gearArmor");
assert.strictEqual(bareVis.palette.gearAccessory, undefined, "An empty accessory slot must not add gearAccessory");
var legacyVis = RPG.Engine.Avatar.getHeroVisual(kaelHero);
assert.strictEqual(legacyVis.palette.gearWeapon, undefined, "getHeroVisual(hero) without a party must not invent gear");
assert.strictEqual(legacyVis.palette.archetype, kaelVis.palette.archetype, "The one-arg call must still resolve the archetype");

// Equip / unequip flips the palette keys
var swapHero = { id: "kael", name: "Kael", role: "Vanguard", level: 1, equipment: { weapon: null, armor: null, accessory: null } };
gearParty.inventory.push({ uid: "g_swap_test", gearId: "storm_staff", equippedBy: "kael" });
swapHero.equipment.weapon = "g_swap_test";
assert.strictEqual(RPG.Engine.Avatar.getHeroVisual(swapHero, gearParty).palette.gearWeapon, "storm_staff", "Equipping a new instance should change gearWeapon");
swapHero.equipment.weapon = "g_missing";
assert.strictEqual(RPG.Engine.Avatar.getHeroVisual(swapHero, gearParty).palette.gearWeapon, undefined, "A dangling uid must not leak a gear id");
swapHero.equipment.weapon = null;
assert.strictEqual(RPG.Engine.Avatar.getHeroVisual(swapHero, gearParty).palette.gearWeapon, undefined, "Unequipping should drop gearWeapon");

// Draw every descriptor against a stub 2D context (both renderers, all facings, all poses)
function makeStubCtx() {
  var ops = { rects: 0, fills: 0, strokes: 0 };
  return {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    imageSmoothingEnabled: true,
    _ops: ops,
    fillRect: function () { ops.rects++; },
    beginPath: function () {},
    moveTo: function () {},
    lineTo: function () {},
    closePath: function () {},
    fill: function () { ops.fills++; },
    stroke: function () { ops.strokes++; },
    arc: function () {},
    save: function () {},
    restore: function () {},
    translate: function () {},
    scale: function () {}
  };
}
gearIds.forEach(function (gid) {
  var slot = RPG.Data.GEAR[gid].slot;
  var key = "gear" + slot.charAt(0).toUpperCase() + slot.slice(1);
  var pal = {};
  pal[key] = gid;
  var bctx = makeStubCtx();
  ["idle", "attack", "cast"].forEach(function (pose) {
    GL.drawBattle(bctx, pal, { cx: 21, leanY: 0, pose: pose });
  });
  assert.ok(bctx._ops.rects + bctx._ops.fills + bctx._ops.strokes > 0, gid + " should paint pixels on the battle sprite");
  ["down", "up", "left", "right"].forEach(function (dir) {
    var wctx = makeStubCtx();
    GL.drawWorld(wctx, pal, { cx: 16, dir: dir, bob: 0 });
    assert.ok(wctx._ops.rects + wctx._ops.fills + wctx._ops.strokes > 0, gid + " should paint pixels on the world sprite (" + dir + ")");
  });
});
var emptyCtx = makeStubCtx();
GL.drawBattle(emptyCtx, {}, { cx: 21, leanY: 0, pose: "idle" });
GL.drawWorld(emptyCtx, { archetype: "sword_shield" }, { cx: 16, dir: "down", bob: 0 });
assert.strictEqual(emptyCtx._ops.rects + emptyCtx._ops.fills + emptyCtx._ops.strokes, 0, "A gearless palette must draw nothing");
GL.drawBattle(null, { gearWeapon: "flame_brand" });
GL.drawWorld(null, { gearWeapon: "flame_brand" });
var fallbackCtx = makeStubCtx();
GL.drawBattle(fallbackCtx, { gearWeapon: "nope_gear", gearArmor: "nope_gear", gearAccessory: "nope_gear" }, { cx: 21, leanY: 0, pose: "idle" });
assert.ok(fallbackCtx._ops.rects + fallbackCtx._ops.fills + fallbackCtx._ops.strokes > 0, "Unknown gear ids should fall back to the generic silhouette");

// 7k. Companion auto-battle (E15, D19/D21/D22) — stances, telegraphed intent, round-stable plan
var stanceList = RPG.Data.COMPANION_STANCES;
assert.ok(Array.isArray(stanceList) && stanceList.length === 3, "COMPANION_STANCES should define the 3 stances");
assert.strictEqual(stanceList[0].id, "aggressive", "Aggressive must be the default (first) stance");
assert.ok(stanceList.every(function (st) { return st.label && st.desc; }), "Every stance needs a label + description for the UI");

var stanceParty = RPG.Engine.Party.createInitialPartyState();
var stanceCompanion = stanceParty.companionMonster;
assert.strictEqual(stanceCompanion.stance, "aggressive", "A fresh companion should default to the Aggressive stance");
assert.strictEqual(RPG.Engine.Party.getCompanionStance({}), "aggressive", "A companion without a stance (old save) must fall back to Aggressive");
assert.strictEqual(RPG.Engine.Party.setCompanionStance(stanceCompanion, "nope"), true, "setCompanionStance should accept any input");
assert.strictEqual(stanceCompanion.stance, "aggressive", "An unknown stance must normalize to the default, never persist junk");
assert.strictEqual(RPG.Engine.Party.setCompanionStance(stanceCompanion, "support"), true, "setCompanionStance should accept a known stance");
assert.strictEqual(stanceCompanion.stance, "support", "The stance lives on the companion instance");
assert.strictEqual(RPG.Engine.Party.setCompanionStance(null, "guard"), false, "setCompanionStance should refuse a missing companion");

// The stance rides on companionMonster, so it survives serialize/rehydrate without a schema change
var stanceSnap = RPG.Engine.Party.serialize(stanceParty);
assert.strictEqual(stanceSnap.companionMonster.stance, "support", "Serialized party should carry the companion stance");
assert.strictEqual(RPG.Engine.Party.rehydrate(stanceSnap).companionMonster.stance, "support", "Rehydrated companion should keep its stance");

// Aggressive (default): the strongest affordable attack, aimed at the weakest enemy
var aggroParty = RPG.Engine.Party.createInitialPartyState();
var aggroBattle = new RPG.Engine.BattleEngine(aggroParty, RPG.Data.ENCOUNTERS[0]);
var aggroCompanion = aggroBattle.getCompanionUnit();
assert.strictEqual(aggroCompanion.stance, "aggressive", "The battle unit should carry the companion stance");
var aggroIntent = aggroBattle.getCompanionIntent();
assert.strictEqual(aggroIntent.type, "skill", "Aggressive should spend MP on its best attack");
assert.strictEqual(aggroIntent.skillId, "wayay_splash", "Lv 1 Wayay's strongest affordable attack is Splash");
assert.strictEqual(aggroBattle.getUnit(aggroIntent.targetId).side, "enemy", "The intent should target an enemy");

// D19: the intent is committed at round start and stays stable for the round
var aggroIntentAgain = aggroBattle.getCompanionIntent();
assert.strictEqual(aggroIntentAgain.type, aggroIntent.type, "The intent type must not drift mid-round");
assert.strictEqual(aggroIntentAgain.skillId, aggroIntent.skillId, "The intent skill must not drift mid-round");
assert.strictEqual(aggroIntentAgain.targetId, aggroIntent.targetId, "The intent target must not drift mid-round");

// A dead target forces a re-plan, never an action aimed at a corpse
var deadTarget = aggroBattle.getUnit(aggroIntent.targetId);
deadTarget.hp = 0;
deadTarget.alive = false;
var replanned = aggroBattle.getCompanionIntent();
assert.ok(replanned && replanned.targetId !== deadTarget.id, "Killing the planned target must re-plan the intent");
assert.ok(aggroBattle.getUnit(replanned.targetId).alive, "The re-planned target must be alive");
// E53 (M-05): only Blighted Carrion are left, and they resist water — the affinity-aware
// scorer now prefers the plain physical attack (1.0x) over Splash (1.25 x 0.5 = 0.625).
assert.strictEqual(replanned.type, "attack", "E53/M-05: with only water-resistant foes left the re-plan drops Splash for the plain attack");

// Aggressive: area moves only when 2+ foes are alive; no MP falls back to a plain attack
var soloParty = RPG.Engine.Party.createInitialPartyState();
soloParty.companionMonster.level = 5;
var soloBattle = new RPG.Engine.BattleEngine(soloParty, { enemies: [RPG.Data.ENCOUNTERS[0].enemies[0]] });
var soloCompanion = soloBattle.getCompanionUnit();
assert.ok(soloCompanion.skills.indexOf("wayay_tide") !== -1, "Lv 5 Wayay should know Phenomenal Tide");
assert.ok(soloCompanion.mp >= RPG.Data.SKILLS.wayay_tide.mpCost, "Lv 5 Wayay should be able to afford Phenomenal Tide");
assert.strictEqual(soloBattle.getCompanionIntent().skillId, "wayay_echo", "Vs a lone foe Aggressive should not waste MP on an area move");
var crowdBattle = new RPG.Engine.BattleEngine(RPG.Engine.Party.rehydrate(RPG.Engine.Party.serialize(soloParty)), RPG.Data.ENCOUNTERS[0]);
assert.strictEqual(crowdBattle.getCompanionIntent().skillId, "wayay_tide", "Vs 3 foes the area move out-values a single-target hit");
var brokeParty = RPG.Engine.Party.createInitialPartyState();
var brokeBattle = new RPG.Engine.BattleEngine(brokeParty, RPG.Data.ENCOUNTERS[0]);
var brokeCompanion = brokeBattle.getCompanionUnit();
brokeCompanion.mp = 0;
brokeBattle._planCompanionIntent();
assert.strictEqual(brokeBattle.getCompanionIntent().type, "attack", "With no MP the companion falls back to a plain attack");

// Guard (D21): self-buff when healthy, Defend at <=40% HP, Defend again once the buff is up
var guardParty = RPG.Engine.Party.createInitialPartyState();
RPG.Engine.Party.setCompanionStance(guardParty.companionMonster, "guard");
var guardBattle = new RPG.Engine.BattleEngine(guardParty, RPG.Data.ENCOUNTERS[0]);
var guardCompanion = guardBattle.getCompanionUnit();
var guardBuff = guardBattle.getCompanionIntent();
assert.strictEqual(guardBuff.skillId, "wayay_phase", "A healthy Guard companion should cast its self-buff");
assert.strictEqual(guardBuff.targetId, guardCompanion.id, "The self-buff targets the companion itself");
guardCompanion.hp = Math.max(1, Math.floor(guardCompanion.maxHp * 0.3));
guardBattle._planCompanionIntent();
assert.strictEqual(guardBattle.getCompanionIntent().type, "defend", "Guard must Defend at or below 40% HP");
guardCompanion.hp = guardCompanion.maxHp;
guardCompanion.statuses.phased = 2;
guardBattle._planCompanionIntent();
assert.strictEqual(guardBattle.getCompanionIntent().type, "defend", "With its self-buff already up, Guard braces with Defend");

// The companion plays its plan by itself: companion_turn is never player_input
guardBattle.turnQueue = [guardCompanion.id];
guardBattle.advanceTurn();
assert.strictEqual(guardBattle.activeUnitId, guardCompanion.id, "The companion should become the active unit");
assert.strictEqual(guardBattle.phase, "companion_turn", "The companion's turn must be its own auto phase, never player_input");
var autoEvs = guardBattle.executeTurn(null);
assert.ok(autoEvs.some(function (e) { return e.type === "vfx" && e.effect === "guard"; }), "The Guard companion should auto-Defend with no player command");
assert.strictEqual(guardCompanion.guarding, true, "Auto-Defend should set the guarding flag");

// Support (D21): heals the most wounded ally, then buffs, then attacks
var supportParty = RPG.Engine.Party.createInitialPartyState();
supportParty.companionMonster.level = 4;
RPG.Engine.Party.setCompanionStance(supportParty.companionMonster, "support");
var supportBattle = new RPG.Engine.BattleEngine(supportParty, RPG.Data.ENCOUNTERS[0]);
var supportCompanion = supportBattle.getCompanionUnit();
assert.ok(supportCompanion.skills.indexOf("wayay_mending_rain") !== -1, "Lv 4 Wayay should know Mending Rain");
assert.strictEqual(supportBattle.getCompanionIntent().skillId, "wayay_phase", "With nobody hurt, Support falls back to its buff");
var hurtAlly = supportBattle.getAliveBySide("hero").filter(function (u) { return !u.isMonster; })[0];
hurtAlly.hp = Math.max(1, Math.floor(hurtAlly.maxHp * 0.25));
supportBattle._planCompanionIntent();
var supportIntent = supportBattle.getCompanionIntent();
assert.strictEqual(supportIntent.skillId, "wayay_mending_rain", "Support should heal a wounded ally first");
assert.strictEqual(RPG.Data.SKILLS[supportIntent.skillId].category, "heal", "The Support pick should be a heal move");

// (final PASS log is emitted after the async save/load tests)

// 7l. Hero portraits (E14, D55/D56/D58) — one shared module, bust-crop contract, cache
var Portraits = RPG.Render && RPG.Render.Portraits;
assert.ok(Portraits && typeof Portraits.heroPortraitHtml === "function" && typeof Portraits.monsterPortraitHtml === "function", "RPG.Render.Portraits must expose heroPortraitHtml + monsterPortraitHtml");
assert.strictEqual(typeof Portraits.heroPortraitUrl, "function", "heroPortraitUrl should be exported for non-HTML callers");
assert.strictEqual(typeof Portraits.monsterPortraitUrl, "function", "monsterPortraitUrl should be exported for non-HTML callers");
// D55 contract (field-by-field: the object comes from the vm realm).
// D91 (asset pass): the box is 90x90 — the fallback crop is 18x18, x5 -> 90.
assert.strictEqual(Portraits.BUST.srcW, 32, "D55: the world hero sprite is 32 wide");
assert.strictEqual(Portraits.BUST.srcH, 40, "D55: the world hero sprite is 40 tall");
assert.strictEqual(Portraits.BUST.crop, 18, "D91: the fallback bust is an 18x18 block");
assert.strictEqual(Portraits.BUST.offsetX, 7, "D91: top-CENTRE -> (32 - 18) / 2 = 7");
assert.strictEqual(Portraits.BUST.offsetY, 0, "D55: the bust starts on row 0");
assert.strictEqual(Portraits.BUST.scale, 5, "D91: nearest-neighbour x5");
assert.strictEqual(Portraits.BUST.out, 90, "D91: 90x90 CSS px");
assert.strictEqual(Portraits.BUST.crop * Portraits.BUST.scale, Portraits.BUST.out, "crop x scale must equal the output size");

// Headless (no canvas/DOM in this sandbox). Asset pass: lore heroes and the six
// monster species resolve to a delivered PNG URL — <img src> needs no canvas, so
// the portrait works over file:// (where a PNG-backed sprite canvas is tainted).
var portraitParty = RPG.Engine.Party.createInitialPartyState();
var kaelBustHtml = Portraits.heroPortraitHtml(portraitParty.roster.kael, portraitParty);
assert.strictEqual(kaelBustHtml,
  '<img class="hero-portrait is-painterly" src="assets/sprites/kael/hero_kael_bust.png" alt="Kael" />',
  "Kael's portrait is the delivered 512x512 painterly bust PNG (no canvas, file:// safe)");
assert.strictEqual(Portraits.monsterPortraitHtml({ spriteKey: "mon_wayay", name: "Wayay" }, "front"),
  '<img class="monster-portrait" src="assets/sprites/monsters/mon_wayay.png" alt="Wayay" />',
  "a delivered monster PNG is the portrait URL (no canvas)");

// T0112 — painterly hero busts (512x512 RGBA PNGs) + the paper-doll gear board /
// compact gear picker that replaced the <select class="gear-select"> dropdowns.
["kael", "mirabel", "halvard", "vesper", "gideon", "astrid"].forEach(function (id) {
  var rel = "assets/sprites/" + id + "/hero_" + id + "_bust.png";
  var b = fs.readFileSync(path.join(rootDir, rel));
  assert.strictEqual(b.readUInt32BE(16), 512, "T0112: " + rel + " must be 512 px wide");
  assert.strictEqual(b.readUInt32BE(20), 512, "T0112: " + rel + " must be 512 px tall");
  assert.strictEqual(b[25], 6, "T0112: " + rel + " must be RGBA (PNG colour type 6)");
});
assert.ok(kaelBustHtml.indexOf('class="hero-portrait is-painterly"') !== -1,
  "T0112: the PNG bust carries the is-painterly modifier class");
var battleUiSrc12 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
assert.strictEqual(battleUiSrc12.indexOf("gear-select"), -1, "T0112: no gear-select remains in battleUI.js");
assert.ok(battleUiSrc12.indexOf("doll-slot") !== -1, "T0112: the paper-doll board renders doll-slot tiles");
assert.ok(battleUiSrc12.indexOf("gear-picker") !== -1, "T0112: the compact gear picker is wired");
assert.ok(battleUiSrc12.indexOf("data-slot-locked") !== -1, "T0112: the 8 reserved tiles are locked placeholders");
assert.ok(battleUiSrc12.indexOf("_partyPickerSlot") !== -1, "T0112: picker open/close state is tracked");
var cssSrc12 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
assert.ok(cssSrc12.indexOf(".party-sheet") !== -1 && cssSrc12.indexOf(".doll-board") !== -1,
  "T0112: the two-column hero sheet + paper-doll board CSS is present");
assert.ok(cssSrc12.indexOf(".hero-portrait.is-painterly") !== -1,
  "T0112: the painterly bust drops the pixelated rendering rule");
assert.strictEqual(Portraits.monsterPortraitHtml({ spriteKey: "mon_wayay", name: "Wayay" }, "back"),
  '<img class="monster-portrait" src="assets/sprites/monsters/mon_wayay_back.png" alt="Wayay" />',
  "the back view uses the delivered _back PNG");
// Headless canvas fallback (no document): created avatars + golem back view -> ""
var customAvatar = {
  id: "custom_1", name: "Wren", role: "Vanguard", level: 1, spriteKey: "hero_avatar",
  equipment: { weapon: null, armor: null, accessory: null },
  palette: { hair: "#6b4a2f", cloak: "#3b2a4a", armor: "#4b5563", accent: "#c9a25e", archetype: "vanguard", body: "body_a", skin: "#d9b08c" }
};
assert.strictEqual(Portraits.heroPortraitHtml(customAvatar, portraitParty), "", "without a document/canvas a created avatar's crop degrades to an empty string");
assert.strictEqual(Portraits.monsterPortraitHtml({ spriteKey: "enemy_golem", name: "Ossuary Behemoth" }, "back"), "", "a species without a back PNG degrades to an empty string headless");
assert.strictEqual(Portraits.heroPortraitHtml(null, portraitParty), "", "a missing hero must not throw");
assert.strictEqual(Portraits.monsterPortraitHtml(null, "front"), "", "a missing species must not throw");

// Stub canvas + sprite layer: fallback crop geometry, nearest-neighbour, cache
(function () {
  var draws = [];
  var spriteCalls = [];
  var made = 0;
  sandbox.document = {
    createElement: function (tag) {
      assert.strictEqual(tag, "canvas", "portraits must only create canvases");
      made++;
      var canvas = {
        width: 0,
        height: 0,
        _ctx: null,
        getContext: function (type) {
          assert.strictEqual(type, "2d", "portrait canvases need a 2d context");
          if (!canvas._ctx) {
            canvas._ctx = {
              imageSmoothingEnabled: true,
              drawImage: function () {
                draws.push({
                  smoothing: canvas._ctx.imageSmoothingEnabled,
                  args: Array.prototype.slice.call(arguments, 1)
                });
              }
            };
          }
          return canvas._ctx;
        },
        toDataURL: function () { return "data:image/png;base64,PORTRAIT" + made; }
      };
      return canvas;
    }
  };
  var realSprites = RPG.Render.Sprites;
  RPG.Render.Sprites = {
    getDirectionalSprite: function (spriteKey, dir, frame, palette) {
      spriteCalls.push({ spriteKey: spriteKey, dir: dir, frame: frame, palette: palette });
      return { width: 32, height: 40 };
    },
    getSprite: function (spriteKey, palette, pose, view) {
      spriteCalls.push({ spriteKey: spriteKey, view: view });
      return { width: 56, height: 60, toDataURL: function () { return "data:image/png;base64,MON" + view; } };
    }
  };
  Portraits.clearCache();
  // Created avatars (no bust PNG): the D55/D91 crop of the down-facing sprite
  var html = Portraits.heroPortraitHtml(customAvatar, portraitParty);
  assert.ok(html.indexOf('<img class="hero-portrait"') === 0, "heroPortraitHtml renders an <img class=\"hero-portrait\"> (the frame is CSS)");
  assert.ok(html.indexOf("data:image/png;base64,PORTRAIT") !== -1, "the <img> src is the cropped data URL");
  assert.ok(html.indexOf("alt=\"") !== -1, "the portrait <img> carries an alt");
  assert.strictEqual(spriteCalls.length, 1, "the down-facing world sprite is the only sprite lookup");
  assert.strictEqual(spriteCalls[0].spriteKey, "hero_avatar", "a created avatar keeps its own procedural sprite key");
  assert.strictEqual(spriteCalls[0].dir, "down", "D55: the bust is cropped from the DOWN-facing sprite");
  assert.strictEqual(spriteCalls[0].frame, 0, "the idle frame is the bust source");
  assert.strictEqual(draws.length, 1, "one drawImage per portrait");
  assert.strictEqual(draws[0].smoothing, false, "nearest-neighbour: imageSmoothingEnabled must be false");
  assert.deepStrictEqual(draws[0].args.slice(0, 4), [7, 0, 18, 18], "D91 fallback source rect = top-centre 18x18 block (x=7, y=0, w=18, h=18)");
  assert.deepStrictEqual(draws[0].args.slice(4, 8), [0, 0, 90, 90], "D91 destination = 90x90 at the origin");
  assert.strictEqual(made, 1, "exactly one 90x90 portrait canvas is created");

  // Cached as a data-URL STRING: a repeat render makes no canvas / sprite / draw call
  draws = [];
  var htmlAgain = Portraits.heroPortraitHtml(customAvatar, portraitParty);
  assert.strictEqual(htmlAgain, html, "a repeated hero portrait reuses the cached data URL");
  assert.strictEqual(draws.length, 0, "a cache hit must not redraw");
  assert.strictEqual(made, 1, "a cache hit must not create another canvas");

  // A different look is a different cache key -> its own bust
  var bareAvatar = JSON.parse(JSON.stringify(customAvatar));
  bareAvatar.palette.hair = "#c9a25e";
  var bareHtml = Portraits.heroPortraitHtml(bareAvatar, portraitParty);
  assert.ok(bareHtml && bareHtml !== html, "a different look must produce its own portrait, not the cached one");
  assert.strictEqual(spriteCalls.length, 2, "the different look triggers one more sprite build");

  // Lore heroes never touch the canvas: their portrait is the bust PNG URL,
  // with or without cache (a PNG bust cannot follow gear / palette changes).
  var madeBefore = made;
  var realKaelHtml = Portraits.heroPortraitHtml(portraitParty.roster.kael, portraitParty);
  assert.strictEqual(realKaelHtml, kaelBustHtml, "Kael's portrait stays the bust PNG with a canvas available");
  assert.strictEqual(spriteCalls.length, 2, "a bust PNG portrait makes no sprite lookup");
  assert.strictEqual(made, madeBefore, "a bust PNG portrait creates no canvas");

  // Monster portraits (D58): delivered PNGs by URL, canvas crop for the rest
  var species = { spriteKey: "mon_wayay", name: "Wayay" };
  var monHtml = Portraits.monsterPortraitHtml(species, "front");
  assert.strictEqual(monHtml, '<img class="monster-portrait" src="assets/sprites/monsters/mon_wayay.png" alt="Wayay" />', "the front monster portrait is the delivered PNG URL");
  assert.strictEqual(spriteCalls.length, 2, "a PNG monster portrait makes no sprite lookup");
  var monBack = Portraits.monsterPortraitHtml(species, "back");
  assert.ok(monBack.indexOf("mon_wayay_back.png") !== -1 && monBack !== monHtml, "front and back views use their own PNG");
  // A species with no back PNG (golem) still goes through the canvas crop
  var golem = { spriteKey: "enemy_golem", name: "Ossuary Behemoth" };
  var golemBack = Portraits.monsterPortraitHtml(golem, "back");
  assert.ok(golemBack.indexOf('<img class="monster-portrait"') === 0 && golemBack.indexOf("MONback") !== -1, "a species without a back PNG uses the canvas crop");
  assert.strictEqual(spriteCalls[spriteCalls.length - 1].view, "back", "the requested view reaches Sprites.getSprite");
  assert.strictEqual(spriteCalls.length, 3, "the golem back view triggers one sprite lookup");
  assert.strictEqual(Portraits.monsterPortraitHtml(golem, "back"), golemBack, "canvas monster portraits stay cached per sprite + view");
  assert.strictEqual(spriteCalls.length, 3, "a cached monster portrait makes no new sprite lookup");

  // Tainted canvas: toDataURL throws -> "" (never a crash, nothing cached)
  var realCreate = sandbox.document.createElement;
  sandbox.document.createElement = function (tag) {
    var c = realCreate(tag);
    c.toDataURL = function () { throw new Error("tainted canvas"); };
    return c;
  };
  Portraits.clearCache();
  assert.strictEqual(Portraits.heroPortraitHtml(customAvatar, portraitParty), "", "a tainted canvas degrades to an empty hero portrait");
  RPG.Render.Sprites.getSprite = function () {
    return { width: 56, height: 60, toDataURL: function () { throw new Error("tainted sprite canvas"); } };
  };
  assert.strictEqual(Portraits.monsterPortraitHtml(golem, "back"), "", "a tainted canvas degrades to an empty monster portrait");
  // ...while the PNG portraits keep working: they never touch a canvas
  assert.strictEqual(Portraits.heroPortraitHtml(portraitParty.roster.kael, portraitParty), kaelBustHtml, "the bust PNG is immune to canvas taint (file:// safe)");
  assert.strictEqual(Portraits.monsterPortraitHtml(species, "front"), monHtml, "the monster PNG portrait is immune to canvas taint");

  // Restore the sandbox for the remaining blocks
  Portraits.clearCache();
  sandbox.document.createElement = realCreate;
  delete sandbox.document;
  RPG.Render.Sprites = realSprites;
})();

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

    // 8b. Schema-change policy (D6, v0.7.0): a different game version still loads,
    //     a different schema is what makes a save stale.
    var stale = JSON.parse(saveStorage.getItem(saves.KEY));
    stale.gameVersion = "v0.0.1-alpha.001";
    saveStorage.setItem(saves.KEY, JSON.stringify(stale));
    return saves.peek();
  })
  .then(function (info) {
    assert.strictEqual(info.exists, true, "Older-version save should still exist");
    assert.strictEqual(info.compatible, true, "reset-on-schema-change: an older gameVersion stays compatible");
    return saves.load();
  })
  .then(function (res) {
    assert.strictEqual(res.ok, true, "load() must accept an older-version save under reset-on-schema-change");
    var oldSchema = JSON.parse(saveStorage.getItem(saves.KEY));
    oldSchema.schema = 1;
    saveStorage.setItem(saves.KEY, JSON.stringify(oldSchema));
    return saves.load();
  })
  .then(function (res) {
    assert.strictEqual(res.ok, false, "load() must refuse a save from an older schema");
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

    // E19 S1 layered synth: every recipe is layered, buses exist, weapon families resolve.
    ["swing_bladed", "hit_flesh_bladed", "hit_armor_bladed", "swing_blunt", "hit_flesh_blunt", "hit_armor_blunt",
      "bow_release", "projectile_thud", "crit_gore", "enemy_death", "ui_cursor", "ui_confirm", "ui_cancel", "ui_error",
      "stone_push", "mechanism_unlock", "chest_open"
    ].forEach(function (name) {
      var recipe = sfx.RECIPES[name];
      assert.ok(recipe && recipe.layers && recipe.layers.length >= 2, "Missing E19 layered recipe: " + name);
    });
    Object.keys(sfx.RECIPES).forEach(function (name) {
      var recipe = sfx.RECIPES[name];
      assert.ok(recipe.bus && sfx.BUS_NAMES.indexOf(recipe.bus) >= 0, "Recipe on an unknown bus: " + name);
      assert.ok(recipe.layers && recipe.layers.length > 0, "Recipe without layers: " + name);
      recipe.layers.forEach(function (layer) {
        assert.ok(["whoosh", "metal", "thump", "burst", "tone"].indexOf(layer.k) >= 0, "Unknown SFX layer kind in " + name + ": " + layer.k);
      });
    });
    ["ui", "combat", "jingle", "bgm"].forEach(function (bus) {
      assert.ok(sfx.BUS_NAMES.indexOf(bus) >= 0, "SFX bus graph is missing: " + bus);
    });
    // Weapon families: every weapon-slot gear id has a family + profile (load-order safe local map).
    Object.keys(sfx.GEAR_FAMILY).forEach(function (gearId) {
      assert.ok(sfx.FAMILY_PROFILE[sfx.GEAR_FAMILY[gearId]], "Weapon family without a profile: " + gearId);
    });
    Object.keys(RPG.Data.GEAR).forEach(function (gearId) {
      if (RPG.Data.GEAR[gearId].slot !== "weapon") return;
      assert.ok(sfx.GEAR_FAMILY[gearId], "Weapon gear '" + gearId + "' has no SFX family");
    });
    assert.ok(sfx.FAMILY_PROFILE["default"], "SFX needs a default weapon profile for unarmed units");
    // Family-aware events with an engine stub: still headless no-ops, never throws.
    var sfxEngineStub = {
      getUnit: function (id) {
        return id === "e1" ? { id: id, side: "enemy", guarding: true } : { id: id, side: "hero", palette: { gearWeapon: "hunters_bow" } };
      }
    };
    assert.doesNotThrow(function () {
      assert.strictEqual(sfx.battleEvent({ type: "vfx", effect: "physical", casterId: "h1" }, sfxEngineStub), false, "weapon swing must no-op headless");
      assert.strictEqual(sfx.battleEvent({ type: "damage", attackerId: "h1", targetId: "e1", element: "physical" }, sfxEngineStub), false, "weapon hit must no-op headless");
      assert.strictEqual(sfx.battleEvent({ type: "damage", attackerId: "h1", targetId: "e1", element: "fire" }, sfxEngineStub), false, "elemental damage must be voiced by its vfx event");
      assert.strictEqual(sfx.battleEvent({ type: "damage", attackerId: "h1", targetId: "e1", element: "physical", isCrit: true }, sfxEngineStub), false, "crit must no-op headless");
      assert.strictEqual(sfx.battleEvent({ type: "ko", targetId: "e1" }, sfxEngineStub), false, "enemy ko must no-op headless");
      assert.strictEqual(sfx.battleEvent({ type: "vfx", effect: "physical", casterId: "h1" }, null), false, "missing engine must fall back to the default profile");
      assert.strictEqual(sfx.duckBgm(0.5, 600), false, "duckBgm() must no-op without an AudioContext");
      sfx.duckBgm("junk", "junk");
    }, "Family-aware battle events must tolerate an engine stub / junk args");
    assert.ok(Array.isArray(sfx.DEMO_SEQUENCE) && sfx.DEMO_SEQUENCE.length >= 9, "Dev Tools Test Sound needs a demo sequence");
    sfx.DEMO_SEQUENCE.forEach(function (entry) {
      assert.ok(sfx.RECIPES[entry.name], "DEMO_SEQUENCE points at a missing recipe: " + entry.name);
    });

    // Sampled library (SFX_BIBLE §0.8): the artist's 69 Ogg files under assets/sfx/ back every
    // live key; Sfx.SAMPLES is the table the runtime plays from (src/engine/sfx.js).
    var samples = sfx.SAMPLES;
    assert.ok(samples && samples.dir === "assets/sfx/", "Sfx.SAMPLES must point at assets/sfx/");
    var sampleAliases = ["hit_physical", "crit"];
    var sampleKeys = Object.keys(sfx.RECIPES).filter(function (k) { return sampleAliases.indexOf(k) === -1; });
    var sampleFileTotal = 0;
    sampleKeys.forEach(function (k) {
      assert.ok(samples.variants[k], "sampled library has no entry for the live key: " + k);
      sampleFileTotal += samples.variants[k];
    });
    assert.strictEqual(Object.keys(samples.variants).length, 33, "Sfx.SAMPLES.variants must cover the 33 live keys");
    assert.strictEqual(sampleFileTotal, 69, "Sfx.SAMPLES must total the 69 delivered files, got " + sampleFileTotal);
    sampleKeys.forEach(function (k) {
      var urls = samples.urls(k);
      assert.strictEqual(urls.length, samples.variants[k], "clipUrls(" + k + ") must list one url per variation");
      urls.forEach(function (u) {
        assert.ok(fs.existsSync(path.join(rootDir, u)), "missing delivered SFX file: " + u);
      });
    });
    assert.strictEqual(samples.urls("hit_physical").join(","), samples.urls("hit_flesh_blunt").join(","),
      "the hit_physical alias must share hit_flesh_blunt's files");
    assert.strictEqual(samples.urls("crit").join(","), samples.urls("crit_gore").join(","),
      "the crit alias must share crit_gore's files");
    // every .ogg in the folder is claimed by the manifest (no orphan takes left behind)
    var sfxOnDisk = fs.readdirSync(path.join(rootDir, "assets", "sfx")).filter(function (f) { return /.ogg$/i.test(f); });
    var sfxClaimed = {};
    sampleKeys.forEach(function (k) { samples.urls(k).forEach(function (u) { sfxClaimed[u.split("/").pop()] = true; }); });
    sfxOnDisk.forEach(function (f) {
      assert.ok(sfxClaimed[f], "assets/sfx/" + f + " is not claimed by any live SFX key");
    });
    assert.strictEqual(sfxOnDisk.length, 69, "assets/sfx/ must hold the 69 delivered files, got " + sfxOnDisk.length);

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
    // 10. Game-level meta block (E10a) — lives in the save envelope, beside the party
    return saves.clear()
      .then(function () {
        return saves.save({
          party: RPG.Engine.Party.serialize(saveParty),
          world: saveWorld.serialize(),
          meta: { mode: "endgame", campaignParty: RPG.Engine.Party.serialize(saveParty) }
        });
      })
      .then(function (res) {
        assert.strictEqual(res.ok, true, "A save carrying meta should succeed");
        return saves.load();
      })
      .then(function (res) {
        assert.strictEqual(res.ok, true, "A save carrying meta should load");
        assert.strictEqual(res.envelope.meta.mode, "endgame", "meta.mode should round-trip in the envelope");
        assert.ok(res.envelope.meta.campaignParty && res.envelope.meta.campaignParty.activeIds, "meta.campaignParty (the campaign drawer) should round-trip");
        assert.strictEqual(res.envelope.party.roster.kael.exp, 123, "The meta block must not touch the party payload");
        return saves.clear();
      })
      .then(function () {
        return saves.save({ party: RPG.Engine.Party.serialize(saveParty), world: saveWorld.serialize() });
      })
      .then(function () { return saves.load(); })
      .then(function (res) {
        assert.strictEqual(res.ok, true, "A save without meta should still load");
        assert.strictEqual(res.envelope.meta.mode, "campaign", "A save without meta should default to campaign mode");
        assert.strictEqual(res.envelope.meta.campaignParty, null, "Default meta should carry no campaign drawer");
      });
  })
  .then(function () {
    // 11a. Life Skills & Idle Gathering (E8) — tables, curves, normalize, xp gain
    var LS = RPG.Engine.LifeSkills;
    var LSData = RPG.Data.LIFE_SKILLS;
    assert.ok(LS && LSData, "E8: LifeSkills engine + data tables must exist");
    assert.strictEqual(LSData.SKILLS.length, 3, "E8: three life skills (woodcutting, mining, fishing)");
    ["O", "C", "X", "F"].forEach(function (glyph) {
      var node = LS.getNode(glyph);
      assert.ok(node, "E8: node glyph " + glyph + " must resolve");
      assert.ok(RPG.Data.ITEMS[node.itemId], "E8: node " + glyph + " item '" + node.itemId + "' must exist in ITEMS");
      if (node.rareItemId) assert.ok(RPG.Data.ITEMS[node.rareItemId], "E8: rare '" + node.rareItemId + "' must exist in ITEMS");
    });
    ["oak_log", "amber_resin", "copper_ore", "rough_gem", "sinistral_crystal", "river_trout", "pale_carp"].forEach(function (iid) {
      assert.ok(RPG.Data.ITEMS[iid] && RPG.Data.ITEMS[iid].category === "resource", "E8: resource item " + iid + " must exist");
    });
    assert.strictEqual(LS.maxLevel(), 10, "E8: skill cap is 10");
    assert.strictEqual(LS.xpToNext(1), 75, "E8: xpToNext(1) = 50 + 25");
    assert.strictEqual(LS.xpToNext(9), 275, "E8: xpToNext(9) = 50 + 9*25");
    assert.strictEqual(LS.yieldFor(1), 1, "E8: yield L1 = 1");
    assert.strictEqual(LS.yieldFor(4), 2, "E8: yield L4 = 2");
    assert.strictEqual(LS.yieldFor(8), 3, "E8: yield L8 = 3");
    assert.strictEqual(LS.yieldFor(10), 3, "E8: yield L10 = 3");

    // Defensive normalize: junk never throws, roster heroes always get entries, values clamp.
    var pE8 = RPG.Engine.Party.createInitialPartyState();
    assert.doesNotThrow(function () { LSData.normalize("junk", pE8); LSData.normalize({ kael: { woodcutting: "x" } }, null); });
    var st = LSData.createInitial(pE8);
    pE8.activeIds.forEach(function (hid) {
      assert.strictEqual(st[hid].woodcutting.level, 1, "E8: fresh hero starts at level 1");
      assert.strictEqual(st[hid].woodcutting.xp, 0, "E8: fresh hero starts at 0 xp");
    });
    var capped = LSData.normalize({ kael: { woodcutting: { level: 99, xp: 500 }, mining: { level: 0, xp: -5 } } }, pE8);
    assert.strictEqual(capped.kael.woodcutting.level, 10, "E8: normalize clamps level to the cap");
    assert.strictEqual(capped.kael.woodcutting.xp, 0, "E8: a capped skill holds 0 xp");
    assert.strictEqual(capped.kael.mining.level, 1, "E8: normalize floors level at 1");
    assert.strictEqual(capped.kael.mining.xp, 0, "E8: normalize floors xp at 0");

    // gainXp: every active hero earns the same xp and levels up together (L2 needs 75).
    var st2 = LSData.createInitial(pE8);
    var gain = LS.gainXp(st2, pE8.activeIds, "woodcutting", 80);
    assert.strictEqual(gain.levelUps.length, 4, "E8: all 4 active heroes level up together");
    pE8.activeIds.forEach(function (hid) {
      assert.strictEqual(st2[hid].woodcutting.level, 2, "E8: hero is level 2 after 80 xp");
      assert.strictEqual(st2[hid].woodcutting.xp, 5, "E8: leftover xp carries over");
    });
    LS.gainXp(st2, pE8.activeIds, "woodcutting", 100000);
    assert.strictEqual(st2.kael.woodcutting.level, 10, "E8: gainXp stops at the cap");
    assert.strictEqual(st2.kael.woodcutting.xp, 0, "E8: capped skill burns further xp");
  })
  .then(function () {
    // 11b. Roll + harvest + offline accrual (deterministic rng)
    var LS = RPG.Engine.LifeSkills;
    var LSData = RPG.Data.LIFE_SKILLS;
    var pE8 = RPG.Engine.Party.createInitialPartyState();
    var oak = LS.getNode("O");
    assert.strictEqual(LS.rollHarvest(oak, 1, function () { return 0.01; }).rareItemId, "amber_resin", "E8: rng < 10 % drops the rare");
    assert.strictEqual(LS.rollHarvest(oak, 1, function () { return 0.5; }).rareItemId, null, "E8: rng >= 10 % is a plain yield");
    var st3 = LSData.createInitial(pE8);
    var ev = LS.applyHarvest(pE8, st3, pE8.activeIds, oak, function () { return 0.5; });
    assert.strictEqual(ev.type, "gather_yield", "E8: applyHarvest emits a gather_yield event");
    assert.strictEqual(ev.itemId, "oak_log", "E8: oak tree yields an oak log");
    assert.strictEqual(ev.qty, 1, "E8: level 1 yields 1 per harvest");
    assert.strictEqual(pE8.bag.oak_log, 1, "E8: the log lands in the shared party bag");
    assert.strictEqual(st3[pE8.activeIds[0]].woodcutting.xp, 10, "E8: woodcutting awards 10 xp");

    var nowMs = Date.now();
    var off = LS.resolveOffline({ glyph: "O", lastTickAt: nowMs - 3600 * 1000 }, nowMs, 1, function () { return 0.5; });
    assert.strictEqual(off.cycles, 300, "E8: 1 h away at 25 % = 300 three-second cycles");
    assert.strictEqual(off.qty, 300, "E8: offline yield is cycles * yieldFor(level)");
    assert.strictEqual(off.xp, 3000, "E8: offline xp matches the live rate");
    assert.strictEqual(off.capped, false, "E8: 1 h is not capped");
    var longOff = LS.resolveOffline({ glyph: "O", lastTickAt: nowMs - 100 * 3600 * 1000 }, nowMs, 1, function () { return 0.5; });
    assert.strictEqual(longOff.capped, true, "E8: more than 8 h is capped");
    assert.strictEqual(longOff.seconds, 28800, "E8: the cap is 8 h real time");
    assert.strictEqual(longOff.cycles, 2400, "E8: capped offline cycles = 8 h * 25 % / 3 s");
    assert.strictEqual(LS.resolveOffline({ glyph: "O", lastTickAt: nowMs - 500 }, nowMs, 1, function () { return 0.5; }).cycles, 0, "E8: half a second away yields nothing");
    assert.strictEqual(LS.resolveOffline({ glyph: "Z" }, nowMs, 1), null, "E8: unknown glyph resolves to null");

    // Shared fixtures for 11c (world session + save round-trip).
    var pW = RPG.Engine.Party.createInitialPartyState();
    var w = new RPG.Engine.TileWorldEngine(pW);
    var stW = LSData.createInitial(pW);
    w.lifeSkillsState = stW;
    w.enterInstance("instance_elcid");
    w._initPartyChain(9, 41, "right"); // E81: on the grass shore beside the west-canal Fishing Spot at (10,41)
    global.__smokeE8 = { w: w, pW: pW, stW: stW, nowMs: nowMs };
    assert.ok(global.__smokeE8, "E8: world fixtures ready");
  })
  .then(function () {
    // 11c. World session: interact starts a continuous cycle, the tick pays out, a modal pauses,
    //      and walking away cancels without a partial yield.
    var LSData = RPG.Data.LIFE_SKILLS;
    var fix = global.__smokeE8;
    var w = fix.w;
    var pW = fix.pW;
    var stW = fix.stW;
    var nowMs = fix.nowMs;
    assert.strictEqual(w.getTileChar(10, 41), "F", "E8/E81: Elcid Village has the fishing spot at (10,41) in the west canal");
    assert.strictEqual(w.getTileChar(9, 41), ".", "E8: the shore tile beside the fishing spot (9,41) is walkable ground");
    assert.strictEqual(w.isTileWalkable(10, 41), false, "E8: nodes are blocked tiles");
    var startEv = w.interact();
    assert.ok(startEv && startEv.type === "gather_start", "E8: interacting with a node starts a gathering session");
    assert.strictEqual(w.gathering.skillId, "fishing", "E8: the F node trains fishing");
    assert.strictEqual(w.update(2.0), null, "E8: no yield before the 4.0 s fishing cycle completes");
    assert.ok(w.gatherProgress > 1.9, "E8: the timer ticks while the world updates");
    var yieldEv = w.update(2.0);
    assert.ok(yieldEv && yieldEv.type === "gather_yield", "E8: the cycle completes and yields");
    assert.strictEqual(yieldEv.itemId, "river_trout", "E8: the fishing spot yields a river trout");
    assert.strictEqual(pW.bag.river_trout, 1, "E8: the trout lands in the party bag");
    assert.strictEqual(stW[pW.activeIds[0]].fishing.xp, 12, "E8: fishing awards 12 xp to the active heroes");
    var beforePause = w.gatherProgress;
    assert.strictEqual(w.update(9.0, null, { modalOpen: true }), null, "E8: a modal pauses the timer");
    assert.strictEqual(w.gatherProgress, beforePause, "E8: the paused timer does not advance");
    assert.ok(w.gathering, "E8: a modal never cancels the session");
    assert.strictEqual(w._tryStartStep("left"), null, "E8: walking away (back off the shore) is allowed");
    assert.strictEqual(w.gathering, null, "E8: moving cancels the session");
    assert.strictEqual(pW.bag.river_trout, 1, "E8: cancelling awards no partial yield");
    assert.strictEqual(w.canGatherAt(10, 41), false, "E8: no longer adjacent to the node");
    assert.strictEqual(w.startGathering("O", 10, 41), false, "E8: nodes only exist where their glyph is");

    // Node placement + rectangular grids.
    function countGlyph(iid, ch) {
      return RPG.Data.INSTANCES[iid].grid.join("").split(ch).length - 1;
    }
    assert.strictEqual(countGlyph("instance_woods", "O"), 3, "E8: Whispering Woods keeps 3 oak trees");
    assert.strictEqual(countGlyph("instance_woods", "C"), 2, "E8: Whispering Woods keeps 2 copper veins");
    assert.strictEqual(countGlyph("instance_woods", "F"), 2, "E8: Whispering Woods gets 2 fishing spots");
    assert.strictEqual(countGlyph("instance_elcid", "F"), 4, "E8/E81: Elcid Village gets 4 fishing spots (river dock · west canal · mill race · canal outlet)");
    assert.strictEqual(countGlyph("instance_tower", "X"), 3, "E8: Sinistral Peak gets 3 crystal veins");
    assert.strictEqual(countGlyph("instance_tower", "C"), 2, "E8: Sinistral Peak keeps 2 copper veins");
    ["instance_elcid", "instance_woods", "instance_tower"].forEach(function (iid) {
      var m = RPG.Data.INSTANCES[iid];
      m.grid.forEach(function (row) {
        assert.strictEqual(row.length, m.cols, "E8: " + iid + " rows stay rectangular");
      });
    });

    // Save policy (D6) + meta.lifeSkills / meta.gathering round-trip.
    assert.strictEqual(saves.SCHEMA, 4, "E8 (D6) + E36 (D151): SAVE_SCHEMA is 4 (E38/D169: temper level; stats + achievements joined at E36)");
    assert.strictEqual(saves.SAVE_POLICY, "reset-on-schema-change", "E8 (D6): the save policy is schema-based");
    return saves.clear()
      .then(function () {
        return saves.save({
          party: RPG.Engine.Party.serialize(pW),
          world: w.serialize(),
          meta: {
            mode: "campaign",
            campaignParty: null,
            lifeSkills: stW,
            gathering: { glyph: "F", skillId: "fishing", tx: 10, ty: 41, instanceId: "instance_elcid", startedAt: nowMs, lastTickAt: nowMs }
          }
        });
      })
      .then(function (res) {
        assert.strictEqual(res.ok, true, "E8: a save with lifeSkills + gathering succeeds");
        return saves.load();
      })
      .then(function (res) {
        assert.strictEqual(res.ok, true, "E8: the E8 save loads");
        var meta = res.envelope.meta;
        assert.ok(meta.lifeSkills[pW.activeIds[0]].fishing, "E8: meta.lifeSkills round-trips");
        assert.strictEqual(meta.lifeSkills[pW.activeIds[0]].fishing.xp, 12, "E8: skill xp round-trips");
        assert.strictEqual(meta.gathering.glyph, "F", "E8: meta.gathering round-trips");
        var rehydrated = LSData.normalize(undefined, RPG.Engine.Party.createInitialPartyState());
        assert.strictEqual(rehydrated.kael.woodcutting.level, 1, "E8: a save without lifeSkills normalizes to defaults");
        return saves.clear();
      });
  })
  .then(function () {
    // 11. Victory overlay reveal engine (E27 / D49; follow-up 2026-12-16) — pure schedule,
    //     every reward row visible at once, EXP count-up, the level_up sound call site,
    //     finish/cancel, and the EXP watchdog.
    var VR = RPG.UI && RPG.UI.VictoryReveal;
    assert.ok(VR && typeof VR.start === "function", "E27: RPG.UI.VictoryReveal should be registered");
    assert.strictEqual(VR.REVEAL.rowDelay, 0, "follow-up 2026-12-16: reward rows no longer hide behind a stagger");
    assert.strictEqual(VR.REVEAL.countMs, 400, "E27 (D51): each EXP count-up runs ~400 ms");

    // Pure schedule: one step per row, DOM order, every step on the same tick, non-EXP rows
    // appear without a count-up.
    var plan = VR.planReveal([
      { countTo: 50, levelUp: false },
      { countTo: 120, levelUp: true },
      { countTo: null, levelUp: false },
      { countTo: 0, levelUp: false }
    ]);
    assert.strictEqual(plan.length, 4, "E27: planReveal keeps one step per reward row");
    assert.strictEqual(plan.map(function (s) { return s.atMs; }).join(","), "0,0,0,0", "follow-up: every row is scheduled on the same tick");
    assert.strictEqual(plan.map(function (s) { return s.countMs; }).join(","), "400,400,0,0", "E27: only EXP rows get a count-up");
    assert.strictEqual(plan.map(function (s) { return s.levelUp; }).join(","), "false,true,false,false", "E27: levelUp flags survive planning");

    // Headless / no-container guards.
    assert.strictEqual(VR.start(null), null, "E27: start() without a container is a no-op");
    assert.strictEqual(VR.finish(), false, "E27: finish() without a running reveal reports false");
    assert.strictEqual(VR.isRunning(), false, "E27: isRunning() is false after the no-op");

    // Fake DOM rows + fake timers -> deterministic reveal order.
    function makeRow(countTo, levelUp) {
      var classes = [];
      // The real card already shows the gain in the markup — mirror that here.
      var exp = { textContent: countTo === null ? "" : String(countTo) };
      return {
        dataset: { countTo: countTo === null ? "" : String(countTo), levelUp: levelUp ? "1" : "" },
        classList: {
          add: function (c) { if (classes.indexOf(c) < 0) classes.push(c); },
          remove: function (c) { var i = classes.indexOf(c); if (i >= 0) classes.splice(i, 1); },
          contains: function (c) { return classes.indexOf(c) >= 0; }
        },
        querySelector: function (sel) { return sel === VR.EXP_SELECTOR ? exp : null; },
        classes: classes,
        exp: exp
      };
    }
    function makeContainer(rows) {
      return { querySelectorAll: function (sel) { return sel === VR.PLAN_ROW_SELECTOR ? rows : []; } };
    }
    function makeTimers() {
      var seq = 0;
      var queue = [];
      var clock = { now: 0 };
      clock.setTimeout = function (fn, ms) {
        var id = ++seq;
        queue.push({ id: id, at: clock.now + (ms || 0), fn: fn, dead: false });
        return id;
      };
      clock.clearTimeout = function (id) {
        queue.forEach(function (t) { if (t.id === id) t.dead = true; });
      };
      // advance(ms): run every due timer in time order, like a real event loop.
      clock.advance = function (ms) {
        var target = clock.now + ms;
        for (;;) {
          var next = null;
          queue.forEach(function (t) {
            if (t.dead || t.at > target) return;
            if (!next || t.at < next.at || (t.at === next.at && t.id < next.id)) next = t;
          });
          if (!next) break;
          next.dead = true;
          clock.now = next.at;
          next.fn();
        }
        clock.now = target;
      };
      return clock;
    }
    // Follow-up 2026-12-16: every row is visible the moment the card is written — only the
    // EXP count-up and the level_up sound are driven by timers.
    var rows = [makeRow(50, false), makeRow(120, true), makeRow(null, false)];
    var sounds = 0;
    var clock = makeTimers();
    VR.start(makeContainer(rows), {
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      sound: function () { sounds++; }
    });
    assert.ok(rows.every(function (r) { return r.classes.indexOf(VR.REVEALED_CLASS) >= 0; }), "follow-up: every reward row is visible on the first frame");
    assert.ok(rows.every(function (r) { return r.classes.indexOf(VR.PENDING_CLASS) < 0; }), "follow-up: no reward row is ever left hidden (is-pending)");
    assert.strictEqual(rows[1].exp.textContent, "120", "follow-up: an EXP number keeps its real gain until the first tick");
    assert.strictEqual(sounds, 0, "E27: no level_up sound before the tick runs");
    assert.strictEqual(VR.isRunning(), true, "E27: the reveal starts in the running state");

    clock.advance(0);
    assert.strictEqual(sounds, 1, "E27: the LEVEL UP row fires level_up once, on its tick");
    assert.strictEqual(VR.isRunning(), false, "follow-up: the reveal ends once every row is processed");

    clock.advance(400);
    assert.strictEqual(rows[0].exp.textContent, "50", "E27: row 1 counted up to its own gain");
    assert.strictEqual(rows[1].exp.textContent, "120", "E27: the EXP count-up ends on the exact gain");
    assert.strictEqual(sounds, 1, "E27: level_up fires once per LEVEL UP row, never twice");

    // Watchdog: a count-up whose further ticks are lost still ends on the real gain.
    var rowsW = [makeRow(70, false)];
    var clockW = makeTimers();
    var ticks = 0;
    VR.start(makeContainer(rowsW), {
      setTimeout: function (fn, ms) {
        if (ms === VR.REVEAL.frameMs) { ticks++; if (ticks > 1) return -1; } // drop ticks after the first
        return clockW.setTimeout(fn, ms);
      },
      clearTimeout: clockW.clearTimeout,
      sound: function () {}
    });
    clockW.advance(0);                          // step timer -> count-up scheduled
    clockW.advance(VR.REVEAL.frameMs);          // one tick lands, the rest are lost
    assert.notStrictEqual(rowsW[0].exp.textContent, "70", "follow-up: the count-up is mid-flight after one tick");
    clockW.advance(VR.REVEAL.countMs + VR.REVEAL.watchdogMs);
    assert.strictEqual(rowsW[0].exp.textContent, "70", "follow-up: the watchdog lands the final EXP number");

    // Finish: ends a running reveal, lands every number, still voices level_up once.
    var rows2 = [makeRow(10, false), makeRow(80, true), makeRow(null, false)];
    var sounds2 = 0;
    var clock2 = makeTimers();
    VR.start(makeContainer(rows2), {
      setTimeout: clock2.setTimeout,
      clearTimeout: clock2.clearTimeout,
      sound: function () { sounds2++; }
    });
    assert.strictEqual(VR.finish(), true, "E27: finish() ends a running reveal");
    assert.ok(rows2.every(function (r) {
      return r.classes.indexOf(VR.REVEALED_CLASS) >= 0 && r.classes.indexOf(VR.PENDING_CLASS) < 0;
    }), "E27: finish() leaves every row revealed");
    assert.strictEqual(rows2[1].exp.textContent, "80", "E27: finish() lands every EXP number on its final value");
    assert.strictEqual(sounds2, 1, "E27: finish() still fires level_up once for the LEVEL UP row");
    assert.strictEqual(VR.finish(), false, "E27: a second finish() is a no-op");
    clock2.advance(500);
    assert.strictEqual(sounds2, 1, "E27: cleared timers never fire after finish()");

    // Cancel: leaving combat drops the reveal; the rows keep their real numbers.
    var rows3 = [makeRow(10, true), makeRow(20, false)];
    var clock3 = makeTimers();
    VR.start(makeContainer(rows3), {
      setTimeout: clock3.setTimeout,
      clearTimeout: clock3.clearTimeout,
      sound: function () {}
    });
    clock3.advance(0);
    VR.cancel();
    assert.strictEqual(VR.isRunning(), false, "E27: cancel() stops the reveal");
    assert.ok(rows3.every(function (r) { return r.classes.indexOf(VR.PENDING_CLASS) < 0; }), "E27: cancel() never leaves a row stuck hidden");
    clock3.advance(500);
    assert.strictEqual(rows3[0].exp.textContent, "10", "E27: a cancelled count-up leaves the real gain on screen");

    // The real call site: with no timer available the card reveals at once and the default
    // sound path calls Sfx.play("level_up") exactly once.
    var played = [];
    var sfxApi = RPG.Engine.Sfx;
    var origPlay = sfxApi.play;
    sfxApi.play = function (name) { played.push(name); return true; };
    try {
      var rows4 = [makeRow(30, false), makeRow(60, true)];
      VR.start(makeContainer(rows4));
      assert.ok(rows4.every(function (r) { return r.classes.indexOf(VR.REVEALED_CLASS) >= 0; }), "E27: with no timer available the card reveals instantly");
      assert.strictEqual(played.join(","), "level_up", "E27: the default sound path calls Sfx.play(\"level_up\") exactly once");
    } finally {
      sfxApi.play = origPlay;
      VR.cancel();
    }
  })
  .then(function () {
    // 12. One view only (D211 — E20a's Compact display mode is retired) — RPG.UI.ViewMode
    var VM = RPG.UI && RPG.UI.ViewMode;
    assert.ok(VM, "RPG.UI.ViewMode should be exported by src/ui/viewMode.js");
    assert.strictEqual(VM.MODES.join(","), "standard", "D211: Standard is the one display mode (Compact retired)");
    assert.strictEqual(VM.STORAGE_KEY, "sinistral.settings.v1", "E20a: the view settings live in the shared D67 settings key");
    assert.strictEqual(VM.TAB_TOKEN, "--combat-tab-h", "E20a: the measured menubar tab token is --combat-tab-h (D50)");
    assert.strictEqual(VM.COMPACT_CLASS, "is-compact", "E20a: the retired compact class token is still exported");

    // Headless (no document, no localStorage): nothing throws, the view stays Standard.
    assert.strictEqual(VM.load(), "standard", "D211: headless load() is standard");
    assert.strictEqual(VM.apply(), false, "E20a: apply() without a document is a safe no-op");
    assert.strictEqual(VM.measureTab(), 0, "E20a: measureTab() without a document returns 0");
    assert.strictEqual(VM.normalize("compact"), "standard", "D211: a stored compact mode normalizes to standard");
    assert.strictEqual(VM.normalize("nonsense"), "standard", "E20a: an unknown mode falls back to standard");
    assert.strictEqual(VM.setMode("compact"), "standard", "D211: setMode('compact') cannot switch away from Standard");
    assert.strictEqual(VM.toggle(), "standard", "D211: toggle() can no longer switch away from Standard");
    assert.strictEqual(VM.isCompact(), false, "D211: isCompact() is always false");
    assert.strictEqual(VM.getMode(), "standard", "E20a: getMode() reports the current mode");

    // Persistence (D67): one shared settings blob — neither module may erase the other's keys.
    var vmStore = {};
    sandbox.localStorage = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(vmStore, k) ? vmStore[k] : null; },
      setItem: function (k, v) { vmStore[k] = String(v); },
      removeItem: function (k) { delete vmStore[k]; }
    };
    var sfxApi2 = RPG.Engine.Sfx;
    sfxApi2.setVolume(0.6);
    sfxApi2.setEnabled(false);
    VM.setMode("compact");
    var blob = JSON.parse(vmStore["sinistral.settings.v1"]);
    assert.strictEqual(blob.displayMode, "standard", "D211: a view save always writes displayMode = standard");
    assert.strictEqual(blob.volume, 0.6, "D67: saving the view must not wipe the SFX volume");
    assert.strictEqual(blob.enabled, false, "D67: saving the view must not wipe the mute flag");

    // ... and the other way round: the SFX save path must keep displayMode.
    sfxApi2.setVolume(0.25);
    blob = JSON.parse(vmStore["sinistral.settings.v1"]);
    assert.strictEqual(blob.displayMode, "standard", "D67: a volume change must not wipe the stored view");
    assert.strictEqual(blob.volume, 0.25, "D67: the volume change itself still lands");
    assert.strictEqual(VM.load(), "standard", "E20a: load() reads the stored mode back");
    sfxApi2.setEnabled(true);

    // Corrupt blob -> defaults, never a throw.
    vmStore["sinistral.settings.v1"] = "{not json";
    assert.strictEqual(VM.load(), "standard", "E20a: a corrupt settings blob falls back to standard");

    // D211: a pre-retirement blob that still says compact boots the one Standard view.
    vmStore["sinistral.settings.v1"] = JSON.stringify({ displayMode: "compact", volume: 0.5 });
    assert.strictEqual(VM.load(), "standard", "D211: a legacy displayMode:'compact' boots Standard");

    // DOM contract: the class flip on #app-shell + the measured --combat-tab-h token.
    function makeVmEl(id, h) {
      var cls = [];
      return {
        id: id,
        offsetHeight: h,
        attrs: {},
        classList: {
          add: function (c) { if (cls.indexOf(c) < 0) cls.push(c); },
          remove: function (c) { var i = cls.indexOf(c); if (i >= 0) cls.splice(i, 1); },
          contains: function (c) { return cls.indexOf(c) >= 0; }
        },
        setAttribute: function (k, v) { this.attrs[k] = v; }
      };
    }
    var shellEl = makeVmEl("app-shell", 0);
    var tabEl = makeVmEl("combat-bar-handle", 41);
    var tokens = {};
    VM.setMode("compact");
    sandbox.document = {
      getElementById: function (id) {
        if (id === "app-shell") return shellEl;
        if (id === "combat-bar-handle") return tabEl;
        return null;
      },
      documentElement: { style: { setProperty: function (k, v) { tokens[k] = v; } } }
    };
    assert.strictEqual(VM.init(), "standard", "D211: init() applies the one Standard view");
    assert.strictEqual(shellEl.classList.contains(VM.COMPACT_CLASS), false, "D211: is-compact never lands on #app-shell");
    assert.strictEqual(shellEl.attrs["data-view-mode"], "standard", "E20a: the shell carries data-view-mode = standard");
    assert.strictEqual(tokens["--combat-tab-h"], "41px", "D50: measureTab() publishes the real tab height as --combat-tab-h");
    assert.strictEqual(VM.toggle(), "standard", "D211: toggle() leaves Standard in place");
    assert.strictEqual(shellEl.classList.contains(VM.COMPACT_CLASS), false, "D211: #app-shell stays free of is-compact");
    tabEl.offsetHeight = 0;
    assert.strictEqual(VM.measureTab(), VM.FALLBACK_TAB_H, "E20a: an unmeasurable (hidden) tab falls back to 32px");
    assert.strictEqual(tokens["--combat-tab-h"], VM.FALLBACK_TAB_H + "px", "D50: the fallback is published too, never left unset");
    delete sandbox.document;
    delete sandbox.localStorage;
    VM.setMode("standard", { save: false });

    // D211 wiring: the top-bar View toggle is gone from the markup, its click wiring
    // from main.js and the compact chrome from styles.css.
    var html12 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    var main12 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    var css12 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.strictEqual(html12.indexOf("btn-view-mode"), -1, "D211: the View: Standard toggle button is gone from index.html");
    assert.strictEqual(html12.indexOf("view-mode-btn"), -1, "D211: no view-mode button hook left in index.html");
    assert.strictEqual(main12.indexOf("_syncViewModeBtn"), -1, "D211: main.js no longer wires or syncs a view-mode toggle");
    assert.strictEqual(css12.indexOf(".is-compact"), -1, "D211: the compact chrome rules are gone from styles.css");
    assert.strictEqual(css12.indexOf(".view-mode-btn"), -1, "D211: the toggle button CSS is gone from styles.css");
  })
  .then(function () {
    // 13. HiDPI canvas backing store (E20b / D48 / D69 / D70) — RPG.Render.CanvasScale
    var CS = RPG.Render && RPG.Render.CanvasScale;
    assert.ok(CS, "RPG.Render.CanvasScale should be exported by src/render/canvasScale.js");

    // D48: integer scale only — floor(devicePixelRatio), clamped to 1..3.
    assert.strictEqual(CS.getScale(1.25), 1, "E20b: a 125 % display stays at 1x (D48, integer only)");
    assert.strictEqual(CS.getScale(1.5), 1, "E20b: a 150 % display stays at 1x (D48)");
    assert.strictEqual(CS.getScale(2), 2, "E20b: a 2x display gets a 2x backing store (D48)");
    assert.strictEqual(CS.getScale(3), 3, "E20b: a 3x display gets a 3x backing store (D48)");
    assert.strictEqual(CS.getScale(4), 3, "E20b: the scale is capped at 3x");
    assert.strictEqual(CS.getScale(0), 1, "E20b: a DPR below 1 falls back to 1x");
    assert.strictEqual(CS.getScale(undefined), 1, "E20b: headless (no devicePixelRatio) reports 1x");
    assert.strictEqual(CS.getScale(NaN), 1, "E20b: a NaN DPR falls back to 1x");

    // backing(): the logical 960 x 460 stage multiplied by the floored scale.
    var b2 = CS.backing(960, 460, 2);
    assert.strictEqual(b2.scale, 2, "E20b: backing() reports the scale it used");
    assert.strictEqual(b2.width, 1920, "E20b: a 2x backing store is 1920 px wide");
    assert.strictEqual(b2.height, 920, "E20b: a 2x backing store is 920 px tall");
    assert.strictEqual(CS.backing(960, 460, 1.5).width, 960, "E20b: backing() follows the floored scale, not the raw DPR");

    // apply(): sizes the backing store, keeps the logical stage on the element, and a
    // repeat call on the same scale must not reassign width/height (that would wipe the frame).
    var writes = { w: 0, h: 0 };
    var stubCanvas = { _w: 300, _h: 150 };
    Object.defineProperty(stubCanvas, "width", { get: function () { return this._w; }, set: function (v) { writes.w++; this._w = v; } });
    Object.defineProperty(stubCanvas, "height", { get: function () { return this._h; }, set: function (v) { writes.h++; this._h = v; } });
    assert.strictEqual(CS.apply(stubCanvas, 960, 460, 2), 2, "D69: apply() returns the scale it used");
    assert.strictEqual(stubCanvas.width, 1920, "D69: apply() sizes the backing store to 2x");
    assert.strictEqual(stubCanvas.height, 920, "D69: apply() sizes the backing store height to 2x");
    assert.strictEqual(stubCanvas._logicalWidth, 960, "D69: apply() remembers the logical stage width");
    assert.strictEqual(stubCanvas._logicalHeight, 460, "D69: apply() remembers the logical stage height");
    CS.apply(stubCanvas, 960, 460, 2);
    assert.strictEqual(writes.w, 1, "E20b: a repeat apply() on the same scale leaves canvas.width alone (no frame wipe)");
    assert.strictEqual(writes.h, 1, "E20b: a repeat apply() on the same scale leaves canvas.height alone (no frame wipe)");
    assert.strictEqual(CS.apply(null, 960, 460, 2), 1, "E20b: apply() without a canvas is a safe no-op");

    // applyTransform(): pre-scales the 2D context so every frame draws in logical units.
    var xf = null;
    var stubCtx = { setTransform: function (a, b, c, d, e, f) { xf = [a, b, c, d, e, f]; } };
    assert.strictEqual(CS.applyTransform(stubCtx, 2), 2, "E20b: applyTransform() returns the scale");
    assert.deepStrictEqual(xf, [2, 0, 0, 2, 0, 0], "D69: applyTransform() sets a pure uniform scale transform");
    CS.applyTransform(stubCtx, 1.5);
    assert.deepStrictEqual(xf, [1, 0, 0, 1, 0, 0], "E20b: a 1.5x DPR still transforms by the integer 1x scale");
    assert.strictEqual(CS.applyTransform(null, 2), 2, "E20b: applyTransform() without a ctx is a safe no-op");

    // toLogicalPoint(): CSS pixels -> logical canvas units, independent of the backing-store scale.
    var rect = { left: 100, top: 50, width: 480, height: 230 };
    var pt = CS.toLogicalPoint(340, 165, rect, stubCanvas);
    assert.strictEqual(pt.x, 480, "D69: toLogicalPoint() maps CSS pixels to logical units, not backing pixels");
    assert.strictEqual(pt.y, 230, "D69: toLogicalPoint() maps the vertical axis to logical units too");
    var back = CS.toLogicalPoint(
      rect.left + pt.x * (rect.width / 960),
      rect.top + pt.y * (rect.height / 460),
      rect, stubCanvas
    );
    assert.ok(Math.abs(back.x - pt.x) < 1e-9 && Math.abs(back.y - pt.y) < 1e-9, "E20b: logical -> CSS -> logical round-trips exactly");
    var origin = CS.toLogicalPoint(10, 10, { left: 0, top: 0, width: 0, height: 0 }, stubCanvas);
    assert.ok(origin.x === 0 && origin.y === 0, "E20b: an unlaid-out canvas (0 rect) maps to the origin instead of NaN");

    // watchDpr(): headless there is no window.addEventListener -> an inert unsubscribe function.
    var unwatch = CS.watchDpr(function () {});
    assert.strictEqual(typeof unwatch, "function", "E20b: watchDpr() returns an unsubscribe function (headless no-op)");
    unwatch();
    assert.strictEqual(typeof CS.watchDpr(null), "function", "E20b: watchDpr() without a callback is still safe");

    // D70: only the world ground atlas follows the DPR, capped at 2x DPR (1.5 -> 3).
    assert.strictEqual(CS.atlasScale(1), 1.5, "D70: the ground atlas is 1.5x at 1x");
    assert.strictEqual(CS.atlasScale(1.5), 1.5, "D70: a 150 % display keeps the 1.5x atlas (D48 floor)");
    assert.strictEqual(CS.atlasScale(2), 3, "D70: the ground atlas doubles its detail at 2x DPR");
    assert.strictEqual(CS.atlasScale(3), 3, "D70: the ground atlas is capped at 2x DPR, never 4.5x");

    // D145 ("A Wider Field"): stageScale() — the backing store also follows the
    // on-screen width, so a battle frame wider than 960 CSS px is never upscaled.
    assert.strictEqual(CS.stageScale(0, 960, 2), 2, "D145: no on-screen width -> the shipped DPR scale");
    assert.strictEqual(CS.stageScale(undefined, 960, 1), 1, "D145: an unmeasured canvas stays at the DPR scale");
    assert.strictEqual(CS.stageScale(960, 960, 1), 1, "D145: a 960 px stage at 1x needs no boost");
    assert.strictEqual(CS.stageScale(961, 960, 1), 2, "D145: one CSS px over 960 rounds the stage scale up");
    assert.strictEqual(CS.stageScale(1400, 960, 1), 2, "D145: a 1400 px battle frame at 1x renders 2x (1920 px)");
    assert.strictEqual(CS.stageScale(900, 960, 2), 2, "D145: a 900 px stage at 2x needs no boost (1800 device px < 1920)");
    assert.strictEqual(CS.stageScale(1200, 960, 2), 3, "D145: a 1200 px frame at 2x is 2400 device px -> 3x (2880 px), never an upscaled 2x");
    assert.strictEqual(CS.stageScale(1200, 960, 1), 2, "D145: the same 1200 px frame at 1x only needs 2x");
    assert.strictEqual(CS.stageScale(5000, 960, 1), 3, "D145: the stage scale is capped at MAX_SCALE (3)");
    var bigCanvas = { width: 0, height: 0 };
    assert.strictEqual(CS.stageScale(1200, 960, undefined), 2, "D145: headless (DPR 1) follows the css width only");
    assert.strictEqual(CS.apply(bigCanvas, 960, 460, 1, 1400), 2, "D145: apply() honours the canvas's on-screen width");
    assert.strictEqual(bigCanvas.width, 1920, "D145: apply() sizes the backing store to the measured width");
    assert.strictEqual(bigCanvas.height, 920, "D145: the backing store keeps the 960 : 460 ratio");
    assert.strictEqual(bigCanvas._stageScale, 2, "D145: apply() remembers the stage scale on the canvas");
    var xfWide = null;
    var stubCtxWide = { canvas: bigCanvas, setTransform: function (a, b, c, d, e, f) { xfWide = [a, b, c, d, e, f]; } };
    assert.strictEqual(CS.applyTransform(stubCtxWide, 1), 2, "D145: applyTransform() follows the stage scale, not just the DPR");
    assert.deepStrictEqual(xfWide, [2, 0, 0, 2, 0, 0], "D145: the 2D pass is pre-scaled onto the wider backing store");
    CS.apply(bigCanvas, 960, 460, 1);
    assert.strictEqual(bigCanvas._stageScale, 1, "D145: a plain apply() (world screen) drops back to the DPR scale");
    assert.strictEqual(CS.applyTransform(stubCtxWide, 1), 1, "D145: and the 2D pass follows it back down");
  })
  .then(function () {
    // 14. Battle command icons (E22 / D53 / D73) — RPG.UI.CommandIcons
    var CI = RPG.UI && RPG.UI.CommandIcons;
    assert.ok(CI, "RPG.UI.CommandIcons should be exported by src/ui/commandIcons.js");
    assert.strictEqual(CI.SIZE, 20, "E22: the command icon is 20 x 20 (D53)");
    // (join, not deepStrictEqual: the sandbox realm has its own Array prototype)
    assert.strictEqual(CI.IDS.join(","), "attack,magic,ip,defend,catch,flee", "E22: one icon per root battle command");

    var seenIcons = {};
    CI.IDS.forEach(function (id) {
      assert.strictEqual(CI.has(id), true, "E22: has('" + id + "') is true");
      var svg = CI.get(id);
      assert.strictEqual(typeof svg, "string", "E22: get('" + id + "') returns markup");
      assert.ok(svg.indexOf("<svg ") === 0, "E22: '" + id + "' starts with an <svg> tag");
      assert.ok(svg.slice(-6) === "</svg>", "E22: '" + id + "' closes its <svg> tag");
      assert.ok(svg.indexOf('viewBox="0 0 20 20"') > 0, "E22: '" + id + "' draws on a 20 x 20 viewBox (D53)");
      assert.ok(svg.indexOf('width="20"') > 0 && svg.indexOf('height="20"') > 0, "E22: '" + id + "' is a 20 x 20 px icon");
      assert.ok(svg.indexOf('class="cmd-icon"') > 0, "E22: '" + id + "' carries the .cmd-icon hook");
      assert.ok(svg.indexOf('aria-hidden="true"') > 0, "E22: '" + id + "' is hidden from assistive tech");
      assert.ok(svg.indexOf('stroke="currentColor"') > 0, "E22: '" + id + "' inherits its colour from CSS (D73)");
      assert.ok(!/#[0-9a-fA-F]{3,8}/.test(svg), "E22: '" + id + "' carries no raw hex colour (D73)");
      seenIcons[svg] = true;
    });
    assert.strictEqual(Object.keys(seenIcons).length, 6, "E22: all six command icons are distinct drawings");
    assert.strictEqual(CI.get("ATTACK"), CI.get("attack"), "E22: icon ids are case-insensitive");

    // Unknown / missing ids degrade to a neutral ring — never an exception.
    assert.strictEqual(CI.has("nope"), false, "E22: has() rejects an unknown id");
    var fallback = CI.get("nope");
    assert.ok(fallback.indexOf("<svg ") === 0 && fallback !== CI.get("attack"), "E22: an unknown id falls back to the neutral icon");
    assert.strictEqual(CI.get(null), fallback, "E22: get(null) is a safe fallback");
    assert.strictEqual(CI.get(undefined), fallback, "E22: get(undefined) is a safe fallback");
    assert.strictEqual(CI.get(42), fallback, "E22: get(number) is a safe fallback");
  })
  .then(function () {
    // 15. World Map modal (E23 / D75-D77) — RPG.UI.MapUI
    var MapUI = RPG.UI && RPG.UI.MapUI;
    assert.ok(MapUI, "RPG.UI.MapUI should be exported by src/ui/mapUI.js");
    assert.strictEqual(MapUI.MAP_TILE, 12, "E23: the map canvas draws at 12 px per tile");

    var OW = RPG.Data.OVERWORLD_MAP;
    var INSTANCES = RPG.Data.INSTANCES || {};

    // D77: every glyph in every authored grid resolves to a real palette colour
    // (a new tile glyph can never render as an invisible cell).
    var glyphsSeen = {};
    function scanGlyphs(m) {
      (m.grid || []).forEach(function (row) {
        for (var i = 0; i < row.length; i++) {
          var ch = row.charAt(i);
          glyphsSeen[ch] = true;
          var col = MapUI.paletteFor(ch);
          assert.ok(typeof col === "string" && /^#[0-9a-fA-F]{6}$/.test(col), "E23: glyph '" + ch + "' has a map colour");
          assert.notStrictEqual(col, MapUI.FALLBACK, "E23: glyph '" + ch + "' is not the fallback colour");
        }
      });
    }
    scanGlyphs(OW);
    Object.keys(INSTANCES).forEach(function (k) { scanGlyphs(INSTANCES[k]); });
    assert.ok(Object.keys(glyphsSeen).length >= 20, "E23: the authored maps exercise the palette");
    assert.strictEqual(MapUI.paletteFor("?"), MapUI.FALLBACK, "E23: an unknown glyph falls back to neutral slate");

    // Overworld model: 1 player marker + one exit per authored portal, no NPCs/buildings.
    var owModel = MapUI.buildModel(OW, OW.spawn, { overworldName: OW.name });
    assert.strictEqual(owModel.cols, 72, "E23: the overworld map is 72 tiles wide (Ticket 42 organic)");
    assert.strictEqual(owModel.rows, 56, "E23: the overworld map is 56 tiles tall (Ticket 42 organic)");
    assert.strictEqual(owModel.counts.player, 1, "E23: exactly one you-are-here marker");
    assert.strictEqual(owModel.counts.exit, OW.portals.length, "E23: one exit marker per authored portal");
    // E3 layer B (D16): the north Phenomenon Gate joins the portal list; E81 adds the
    // village's silent north door (the road tile below the gate road) -> five exits.
    assert.strictEqual(owModel.exits.length, 5, "E23/E81: the overworld lists its five exits (Elcid's two doors + two instances + the Phenomenon Gate)");
    assert.strictEqual(owModel.exits.map(function (e) { return e.label; }).join(", "), "Elcid Village, Elcid North Gate, Whispering Woods, Sinistral Peak, Phenomenon Gate", "E23/E81: exit labels come straight from the portal data (D75)");
    assert.strictEqual(owModel.counts.npc, 0, "E23: the overworld has no NPC markers");
    // E74: the overworld's one authored building is the Watchtower (tx 20-21, ty 8)
    assert.strictEqual(owModel.counts.building, 1, "E23/E74: the overworld shows its one building marker (the Watchtower)");
    var owBldMarker = owModel.markers.filter(function (mk) { return mk.kind === "building"; })[0];
    assert.ok(owBldMarker && owBldMarker.tx === 30 && owBldMarker.ty === 12 && owBldMarker.label === "Watchtower",
      "Ticket 52: the overworld building marker is the Watchtower at (30, 12), labelled from its sign");
    assert.strictEqual(owModel.area.sub.indexOf("Malkuth") === 0, true, "E23/E51: the overworld names its region (D7)");
    assert.strictEqual(owModel.legend[0].kind, "player", "E23: the legend leads with you-are-here");

    // Village model: NPCs, the shop sign, gathering nodes and the `E` exit tiles.
    var village = INSTANCES.instance_elcid;
    var vModel = MapUI.buildModel(village, { tx: 31, ty: 53 }, { overworldName: OW.name });
    assert.strictEqual(vModel.cols, 64, "E81: the town map is 64 tiles wide");
    assert.strictEqual(vModel.rows, 60, "E81: the town map is 60 tiles tall");
    assert.strictEqual(vModel.counts.player, 1, "E23: the village shows the player marker");
    assert.strictEqual(vModel.counts.npc, village.npcs.length, "E23: one marker per village NPC (eight in E81)");
    assert.strictEqual(vModel.counts.building, village.buildings.length, "E23: one marker per building sign (ten in E81)");
    assert.ok(vModel.counts.node >= 1, "E23: the village shows its gathering node(s)");
    // E81 — the town's three gates are doorway records: the map modal lists them by name.
    assert.strictEqual(vModel.exits.length, 3, "E81: the town lists its three gates as exits (South · North · Whispering Woods)");
    assert.strictEqual(vModel.exits.map(function (e) { return e.label; }).join(", "),
      "South Gate, North Gate, East Gate", "E81: the gate labels come from the doorway records");
    var vExits = MapUI.exitRows(vModel);
    assert.strictEqual(vExits.length, 3, "E81: the three distinct gate labels give three rows");
    // An area with no exits / NPCs / buildings still builds (no throw, no crash).
    var bare = MapUI.buildModel({ id: "bare", name: "Bare Room", kind: "dungeon", typeLabel: "Dungeon Instance", cols: 3, rows: 2, grid: ["___", "___"] }, null, {});
    assert.strictEqual(bare.counts.player, 0, "E23: no leader and no spawn = no player marker");
    assert.strictEqual(bare.exits.length, 0, "E23: an area without exits lists none");
    assert.strictEqual(bare.legend.length, 0, "E23: an empty area gets an empty legend");
    assert.strictEqual(MapUI.buildModel(null, null, {}), null, "E23: buildModel(null) is null, not a throw");

    // Headless render: no DOM -> silent no-op; the HTML path builds cleanly.
    assert.strictEqual(MapUI.render(null, { app: { world: {} } }), undefined, "E23: render(null) is a silent no-op");
    var fakeBody = {};
    var fakeApp = {
      world: {
        areaType: "overworld",
        currentMap: OW,
        getLeader: function () { return { tx: 17, ty: 12 }; },
        getCurrentTerrainInfo: function () { return { label: "Plains (Safe)", isWild: false }; }
      }
    };
    var rendered = MapUI.render(fakeBody, { app: fakeApp });
    assert.ok(rendered, "E23: render returns the model it drew");
    var bodyHtml = String(fakeBody.innerHTML || "");
    assert.ok(bodyHtml.indexOf("map-canvas") > 0, "E23: the modal body gets a map canvas");
    assert.ok(bodyHtml.indexOf('width="864"') > 0 && bodyHtml.indexOf('height="672"') > 0, "E23: the canvas is cols x rows x 12 px (72 x 56 grid)");
    assert.ok(bodyHtml.indexOf("The Vestibule") > 0, "E23/E51: the modal names the area");
    assert.ok(bodyHtml.indexOf("Elcid Village") > 0, "E23: the modal lists the exits (D75)");
    assert.ok(bodyHtml.indexOf("fast-travel") === -1, "E23: the old placeholder text is gone (D76)");
    assert.ok(bodyHtml.indexOf("<button") === -1 && bodyHtml.indexOf("data-") === -1, "E23: the map body is display-only (D76)");

    // The Map nav button is no longer a planned placeholder.
    var pageHtml = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
    assert.ok(!/id="btn-map"[^>]*is-planned/.test(pageHtml), "E23: the Map button lost its is-planned class");
    assert.ok(/src\/ui\/mapUI\.js/.test(pageHtml), "E23: index.html loads src/ui/mapUI.js");
  })
  .then(function () {
    // 16. Objects layer: chests + traps (E24 / D78-D84) — RPG.Data.OBJECTS
    var Objects = RPG.Data.OBJECTS;
    var Catalog = RPG.Data.ITEM_CATALOG;
    assert.ok(Objects && Array.isArray(Objects.chestLootTable), "E24: RPG.Data.OBJECTS ships the shared chest loot table");
    assert.ok(Objects.chestLootTable.length >= 4, "E24: the shared table has a handful of entries");
    Objects.chestLootTable.forEach(function (id) {
      assert.ok(Catalog.has(id), "E24: shared table id '" + id + "' resolves in ITEM_CATALOG");
    });
    assert.strictEqual(Objects.trapDamagePercent, 10, "E24/D84: traps take 10 % of each hero's max HP");
    assert.strictEqual(Objects.trapMinHp, 1, "E24/D84: traps are never lethal (floor 1 HP)");
    assert.strictEqual(Objects.trapRevealTiles, 2, "E24/D83: traps are drawn only when the leader is within 2 tiles");

    // Data integrity: authored placements live ONLY in the woods + tower (D80),
    // every object sits on real terrain and has at least one walkable neighbour.
    var INST = RPG.Data.INSTANCES;
    var OW = RPG.Data.OVERWORLD_MAP;
    function objectsOf(map) { return (map && map.objects) || []; }
    assert.strictEqual(objectsOf(OW).length, 0, "E24: the overworld carries no objects");
    assert.strictEqual(objectsOf(INST.instance_elcid).length, 0, "E24: the village carries no objects");
    var woodsObjs = objectsOf(INST.instance_woods);
    var towerObjs = objectsOf(INST.instance_tower);
    assert.strictEqual(woodsObjs.filter(function (o) { return o.kind === "chest"; }).length, 2, "E24: Whispering Woods has 2 chests");
    assert.strictEqual(woodsObjs.filter(function (o) { return o.kind === "trap"; }).length, 2, "E24: Whispering Woods has 2 traps");
    assert.strictEqual(towerObjs.filter(function (o) { return o.kind === "chest"; }).length, 1, "E24: Sinistral Peak has 1 chest");
    assert.strictEqual(towerObjs.filter(function (o) { return o.kind === "trap"; }).length, 2, "E24: Sinistral Peak has 2 traps");
    assert.strictEqual(woodsObjs.filter(function (o) { return o.kind === "chest" && o.loot && o.loot.length; }).length, 1,
      "E24: one authored-loot chest exercises D78, the other rolls the shared table");

    var seenObjectIds = {};
    var BLOCKED_GLYPHS = "~#HPOCFX";
    [INST.instance_elcid, INST.instance_woods, INST.instance_tower].forEach(function (map) {
      var probe = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
      probe.enterInstance(map.id);
      objectsOf(map).forEach(function (o) {
        assert.ok(o.id && !seenObjectIds[o.id], "E24: object id '" + o.id + "' is unique");
        seenObjectIds[o.id] = true;
        assert.ok(o.kind === "chest" || o.kind === "trap", "E24: '" + o.id + "' is a chest or a trap");
        assert.ok(typeof o.tx === "number" && typeof o.ty === "number" && o.tx >= 0 && o.tx < map.cols && o.ty >= 0 && o.ty < map.rows,
          "E24: '" + o.id + "' is inside the grid");
        var glyph = map.grid[o.ty].charAt(o.tx);
        assert.strictEqual(BLOCKED_GLYPHS.indexOf(glyph), -1, "E24: '" + o.id + "' sits on walkable terrain (got '" + glyph + "')");
        if (o.kind === "chest" && o.loot) {
          o.loot.forEach(function (id) { assert.ok(Catalog.has(id), "E24: authored loot '" + id + "' resolves in ITEM_CATALOG"); });
        }
        var neighbourOk = [[0, 1], [0, -1], [-1, 0], [1, 0]].some(function (d) {
          return probe.isTileWalkable(o.tx + d[0], o.ty + d[1]);
        });
        assert.ok(neighbourOk, "E24: '" + o.id + "' has at least one walkable neighbour");
      });
    });
  })
  .then(function () {
    // 16a. Objects layer behaviour in Whispering Woods: chests (E24 / D78-D82)
    var Tables = RPG.Data.OBJECTS;
    var p24 = RPG.Engine.Party.createInitialPartyState();
    var w24 = new RPG.Engine.TileWorldEngine(p24);
    w24.safeSteps = 99;
    w24.enterInstance("instance_woods");

    // D82: a closed chest blocks its tile, a trap is walk-on.
    assert.strictEqual(w24.isTileWalkable(2, 2), false, "E24: a closed chest blocks its tile (D82)");
    assert.strictEqual(w24.isTileWalkable(9, 5), true, "E24: a trap tile stays walkable (D82)");

    // Tapping a chest walks adjacent and queues the auto-interact, like a node.
    assert.strictEqual(w24.setTileWalkTarget(2, 2), true, "E24: tapping a chest finds a path to its neighbour");
    assert.strictEqual(w24.pendingInteract && (w24.pendingInteract.tx + "," + w24.pendingInteract.ty), "2,2",
      "E24: a tapped chest queues an auto-interact");
    w24.autoPath = [];
    w24.autoPathTiles = [];
    w24.pendingInteract = null;

    // D78: authored loot wins and lands in the party bag.
    var herbsBefore = p24.bag.healing_herb || 0;
    var logsBefore = p24.bag.oak_log || 0;
    var l24 = w24.getLeader();
    l24.tx = 3;
    l24.ty = 2;
    l24.facing = "left";
    var openEv = w24.interact();
    assert.ok(openEv && openEv.type === "chest_open", "E24: interacting with a chest opens it");
    assert.strictEqual(openEv.chestId, "chest_woods_west", "E24: the opened chest is the one we faced");
    assert.strictEqual((openEv.loot || []).join(","), "healing_herb,oak_log", "E24: authored loot beats the shared-table roll (D78)");
    assert.strictEqual(p24.bag.healing_herb, herbsBefore + 1, "E24: chest loot lands in the party bag");
    assert.strictEqual(p24.bag.oak_log, logsBefore + 1, "E24: every authored item lands in the party bag");
    assert.strictEqual(w24._findObjectAt(2, 2, "chest").opened, true, "E24: the chest marks itself opened");
    assert.strictEqual(w24.openedChestsByInstance.instance_woods.chest_woods_west, true, "E24: opened state is tracked per instance");

    // A chest opens exactly once.
    var herbsAfterOpen = p24.bag.healing_herb;
    var againEv = w24.interact();
    assert.ok(againEv && againEv.type === "chest_empty", "E24: an opened chest returns chest_empty");
    assert.strictEqual(p24.bag.healing_herb, herbsAfterOpen, "E24: an opened chest never grants loot twice");
    assert.strictEqual(w24.isTileWalkable(2, 2), false, "E24: an opened chest still blocks its tile (D82)");

    // D78 fallback: a chest without authored loot rolls exactly one shared-table item.
    l24.tx = 16;
    l24.ty = 4;
    l24.facing = "right";
    var rollEv = w24.interact();
    assert.ok(rollEv && rollEv.type === "chest_open" && rollEv.chestId === "chest_woods_east", "E24: the second woods chest opens");
    assert.strictEqual(rollEv.loot.length, 1, "E24: one shared-table roll yields exactly one item");
    assert.ok(Tables.chestLootTable.indexOf(rollEv.loot[0]) >= 0, "E24: the rolled item comes from the shared table");

    // Traps (D27/D84): 10 % of each active hero's own max HP, Companion untouched.
    RPG.Engine.Party.restParty(p24);
    var companionBefore = JSON.stringify(p24.companionMonster);
    var expectedHp = {};
    p24.activeIds.forEach(function (hid) {
      var st = RPG.Engine.Party.computeHeroStats(p24.roster[hid], p24);
      expectedHp[hid] = st.maxHp - Math.max(1, Math.floor(st.maxHp * Tables.trapDamagePercent / 100));
    });
    l24.tx = 9;
    l24.ty = 5;
    l24.facing = "up";
    var trapEv = w24._onStepComplete();
    assert.ok(trapEv && trapEv.type === "trap", "E24: stepping onto a trap tile fires the trap");
    assert.strictEqual(trapEv.objectId, "trap_woods_bridge", "E24: the fired trap is the one under the leader");
    p24.activeIds.forEach(function (hid) {
      assert.strictEqual(p24.roster[hid].hp, expectedHp[hid], "E24: " + hid + " lost 10 % of its own max HP");
    });
    assert.strictEqual(JSON.stringify(p24.companionMonster), companionBefore, "E24: the Companion slot is untouched by traps");

    // Fires once per visit.
    var hpAfterTrap = JSON.stringify(p24.activeIds.map(function (hid) { return p24.roster[hid].hp; }));
    assert.strictEqual(w24._onStepComplete(), null, "E24: a fired trap does not fire again in the same visit");
    assert.strictEqual(JSON.stringify(p24.activeIds.map(function (hid) { return p24.roster[hid].hp; })), hpAfterTrap,
      "E24: re-entering the tile of a spent trap costs no HP");
  })
  .then(function () {
    // 16b. Objects persistence + determinism (E24 / D27)
    var pB = RPG.Engine.Party.createInitialPartyState();
    var wB = new RPG.Engine.TileWorldEngine(pB);
    wB.safeSteps = 99;
    wB.enterInstance("instance_woods");
    var openedB = wB.openChest(wB._findObjectAt(2, 2, "chest"));
    assert.ok(openedB && openedB.type === "chest_open", "E24: openChest opens a chest directly");

    var objPayload = wB.serialize();
    assert.ok(objPayload.openedChestsByInstance && objPayload.openedChestsByInstance.instance_woods.chest_woods_west,
      "E24: serialize carries openedChestsByInstance");
    assert.strictEqual(objPayload.firedTraps, undefined, "E24: fired traps are transient and never serialized");

    var wBack = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
    assert.strictEqual(wBack.restore(objPayload), true, "E24: restore accepts the payload");
    assert.strictEqual(wBack._findObjectAt(2, 2, "chest").opened, true, "E24: an opened chest stays opened after restore");
    assert.strictEqual(wBack.isTileWalkable(2, 2), false, "E24: the restored opened chest still blocks its tile");

    // An older save without the key gets a defensive default (no schema bump).
    var oldObjPayload = JSON.parse(JSON.stringify(objPayload));
    delete oldObjPayload.openedChestsByInstance;
    var wOld = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
    assert.doesNotThrow(function () { wOld.restore(oldObjPayload); }, "E24: a save without openedChestsByInstance restores cleanly");
    assert.strictEqual(Object.keys(wOld.openedChestsByInstance).length, 0, "E24: a missing map defaults to {}");
    assert.strictEqual(wOld._findObjectAt(2, 2, "chest").opened, false, "E24: chests from an old save load closed");

    // Re-entering re-arms the traps (D27) while opened chests persist.
    wB.enterInstance("instance_woods");
    assert.strictEqual(wB._findObjectAt(2, 2, "chest").opened, true, "E24: re-entering keeps opened chests opened");
    pB.activeIds.forEach(function (hid) { pB.roster[hid].hp = 1; });
    var lB = wB.getLeader();
    lB.tx = 9;
    lB.ty = 5;
    var rearmEv = wB._onStepComplete();
    assert.ok(rearmEv && rearmEv.type === "trap" && rearmEv.objectId === "trap_woods_bridge",
      "E24: traps re-arm when the instance is re-entered (D27)");
    pB.activeIds.forEach(function (hid) {
      assert.strictEqual(pB.roster[hid].hp, 1, "E24: a trap never drops a hero below 1 HP (D84)");
    });

    // A monster respawn also re-closes that instance's chests.
    wB.respawnInstanceMonsters();
    assert.strictEqual(wB._findObjectAt(2, 2, "chest").opened, false, "E24: respawnInstanceMonsters re-closes the instance's chests");
    assert.strictEqual(wB.isTileWalkable(2, 2), false, "E24: a re-closed chest blocks its tile again");

    // Seeded rolls are reproducible through RPG.Rand (never Math.random).
    function rollWithSeed(tag) {
      RPG.Rand.seed(tag);
      var p = RPG.Engine.Party.createInitialPartyState();
      var w = new RPG.Engine.TileWorldEngine(p);
      w.enterInstance("instance_woods");
      return w.openChest(w._findObjectAt(17, 4, "chest")).loot[0];
    }
    var seedRollA = rollWithSeed("e24-chest-roll");
    var seedRollB = rollWithSeed("e24-chest-roll");
    RPG.Rand.unseed();
    assert.strictEqual(seedRollA, seedRollB, "E24: the same seed replays the same chest roll");
    assert.ok(RPG.Data.OBJECTS.chestLootTable.indexOf(seedRollA) >= 0, "E24: the seeded roll still comes from the shared table");
  })
  .then(function () {
    // 17. Lore pass: glossary, canon + tie-ins (E25 / D24) — RPG.Data.LORE
    var LORE = RPG.Data.LORE;
    var getLore = RPG.Data.getLoreEntry;
    var loreIds = Object.keys(LORE);
    assert.ok(loreIds.length >= 15, "E25: the glossary carries at least 15 entries (got " + loreIds.length + ")");
    loreIds.forEach(function (id) {
      var e = LORE[id];
      assert.strictEqual(e.id, id, "E25: LORE['" + id + "'] is keyed by its own id");
      assert.ok(typeof e.name === "string" && e.name.length > 0, "E25: '" + id + "' has a name");
      assert.ok(typeof e.kind === "string" && e.kind.length > 0, "E25: '" + id + "' has a kind");
      assert.ok(typeof e.blurb === "string" && e.blurb.length >= 20, "E25: '" + id + "' has a blurb");
      assert.strictEqual(getLore(id), e, "E25: getLoreEntry('" + id + "') returns the entry");
      if (e.parent !== undefined) {
        assert.ok(LORE[e.parent], "E25: '" + id + "' parent '" + e.parent + "' resolves to a LORE entry");
        assert.notStrictEqual(e.parent, id, "E25: '" + id + "' is not its own parent");
      }
      // The parent chain must terminate (no cycles anywhere in the glossary).
      var seenParents = {};
      var cur = e;
      var hops = 0;
      while (cur && typeof cur.parent === "string" && hops < 20) {
        assert.ok(!seenParents[cur.parent], "E25: the parent chain of '" + id + "' is acyclic");
        seenParents[cur.parent] = true;
        cur = LORE[cur.parent];
        hops++;
      }
    });
    ["world", "subcontinent", "cosmology", "site", "settlement", "relic", "faction", "blight", "figure", "hero"].forEach(function (kind) {
      assert.ok(loreIds.some(function (id) { return LORE[id].kind === kind; }), "E25: the glossary covers kind '" + kind + "'");
    });

    // Heroes point at their own backstory entry.
    var HEROES25 = RPG.Data.HEROES;
    Object.keys(HEROES25).forEach(function (hid) {
      var hero = HEROES25[hid];
      assert.ok(typeof hero.lore === "string" && LORE[hero.lore], "E25: hero '" + hid + "' has a resolving lore key");
      assert.strictEqual(LORE[hero.lore].kind, "hero", "E25: hero '" + hid + "' points at a hero lore entry");
    });
    var heroLoreKeys = Object.keys(HEROES25).map(function (hid) { return HEROES25[hid].lore; });
    assert.strictEqual(new Set(heroLoreKeys).size, heroLoreKeys.length, "E25: each hero has its own lore entry");

    // Gear points at the place / people it comes from.
    var GEAR25 = RPG.Data.GEAR;
    Object.keys(GEAR25).forEach(function (gid) {
      assert.ok(typeof GEAR25[gid].lore === "string" && LORE[GEAR25[gid].lore], "E25: gear '" + gid + "' has a resolving lore key");
    });

    // Map sites point at their own entry.
    assert.strictEqual(RPG.Data.OVERWORLD_MAP.lore, "tutorial_island", "E25: the overworld names its subcontinent lore entry");
    Object.keys(RPG.Data.INSTANCES).forEach(function (iid) {
      var site = RPG.Data.INSTANCES[iid];
      assert.ok(typeof site.lore === "string" && LORE[site.lore], "E25: instance '" + iid + "' has a resolving lore key");
      assert.strictEqual(LORE[site.lore].name, site.name.replace(/ \(1F\)$/, ""),
        "E25: instance '" + iid + "' points at its own site entry");
    });

    // Skills-modal copy source (life skills) + the Sinistral Crystal node tie in too.
    var LS25 = RPG.Data.LIFE_SKILLS;
    LS25.SKILLS.forEach(function (sk) {
      assert.ok(typeof sk.lore === "string" && LORE[sk.lore], "E25: life skill '" + sk.id + "' has a resolving lore key");
    });
    assert.strictEqual(LS25.NODES.X.lore, "sinistral_crystal", "E25: the crystal vein node names the Sinistral Crystal entry");

    // Companion species keep their bestiary text and gain a glossary pointer.
    var MON25 = RPG.Data.MONSTERS;
    Object.keys(MON25).forEach(function (sid) {
      assert.ok(typeof MON25[sid].loreId === "string" && LORE[MON25[sid].loreId], "E25: species '" + sid + "' has a resolving loreId");
      assert.ok(typeof MON25[sid].lore === "string" && MON25[sid].lore.length > 0, "E25: species '" + sid + "' keeps its bestiary text");
    });
    assert.ok(/phenomena/i.test(MON25.wayay.lore) && /noumena/i.test(MON25.wayay.lore),
      "E25: Wayay's bestiary text keeps quoting the cosmology vocabulary");
  })
  .then(function () {
    // 18. Vendors (E26 / D41-D47, D60-D62, D86) — RPG.Data.VENDORS + RPG.UI.ShopUI
    var VENDORS18 = RPG.Data.VENDORS;
    var ECO18 = RPG.Data.VENDOR_ECONOMY;
    var Shop18 = RPG.UI.ShopUI;
    var Party18 = RPG.Engine.Party;
    var Catalog18 = RPG.Data.ITEM_CATALOG;
    assert.ok(VENDORS18 && ECO18 && Shop18, "E26: vendors.js + shopUI.js load in the sandbox");
    assert.strictEqual(ECO18.battleGoldPerExp, 0.5, "E26/D86: won battles pay round(totalExp x 0.5)");

    // D42 — price lives on every gear + item entry in its own data file.
    [["gear", RPG.Data.GEAR], ["item", RPG.Data.ITEMS]].forEach(function (pair) {
      var table = pair[1];
      var ids = Object.keys(table);
      assert.ok(ids.length >= 10, "E26: the " + pair[0] + " table is populated");
      ids.forEach(function (id) {
        assert.ok(typeof table[id].price === "number" && table[id].price > 0,
          "E26/D42: " + pair[0] + " '" + id + "' carries a positive numeric price");
      });
    });

    // D47 — exactly one vendor, in Elcid Village, pointed at by a real NPC there.
    var vendorIds18 = Object.keys(VENDORS18);
    assert.strictEqual(vendorIds18.length, 1, "E26/D47: exactly one vendor exists");
    var VID18 = vendorIds18[0];
    var vendor18 = VENDORS18[VID18];
    assert.strictEqual(vendor18.areaId, "instance_elcid", "E26/D47: the vendor lives in Elcid Village");
    var vendorNpcs18 = [];
    Object.keys(RPG.Data.INSTANCES).forEach(function (iid) {
      (RPG.Data.INSTANCES[iid].npcs || []).forEach(function (n) {
        if (n.kind === "vendor") vendorNpcs18.push({ instanceId: iid, npc: n });
      });
    });
    assert.strictEqual(vendorNpcs18.length, 1, "E26/D47: one vendor NPC in the whole world");
    assert.strictEqual(vendorNpcs18[0].instanceId, "instance_elcid", "E26/D47: the vendor NPC stands in Elcid Village");
    assert.strictEqual(vendorNpcs18[0].npc.vendorId, VID18, "E26/D45: the NPC points at its vendor entry");
    assert.strictEqual(vendor18.npcId, vendorNpcs18[0].npc.id, "E26: the vendor entry and its NPC agree on the id");
    assert.ok(typeof vendor18.greeting === "string" && vendor18.greeting.length > 10, "E26/D60: the vendor has a greeting line");

    // D44/D46 — the fixed stock list resolves in the shared catalog and mixes categories.
    assert.ok(Array.isArray(vendor18.stock) && vendor18.stock.length >= 5, "E26/D44: the vendor carries a fixed stock list");
    vendor18.stock.forEach(function (id) {
      assert.ok(Catalog18.has(id), "E26/D46: stock id '" + id + "' resolves in ITEM_CATALOG");
      assert.ok(Shop18.priceOf(id) > 0, "E26/D42: stock id '" + id + "' has a price");
    });
    var stocked18 = Shop18.stockFor(VID18);
    assert.strictEqual(stocked18.length, vendor18.stock.length, "E26: every stock id resolves to a buyable entry");
    assert.ok(stocked18.some(function (s) { return s.kind === "gear"; }), "E26/D46: the vendor sells gear");
    assert.ok(stocked18.some(function (s) { return s.kind === "item"; }), "E26/D46: the vendor sells consumables");
    assert.strictEqual(Shop18.stockFor("nope").length, 0, "E26: an unknown vendor id stocks nothing");

    // D43 — sell-back is 50 % of the entry's own price, rounded down.
    assert.strictEqual(Party18.sellValue(380), 190, "E26/D43: an even price halves cleanly");
    assert.strictEqual(Party18.sellValue(45), 22, "E26/D43: an odd price rounds down (45 -> 22)");
    assert.strictEqual(Party18.sellValue(15), 7, "E26/D43: an odd low price rounds down (15 -> 7)");
    assert.strictEqual(Party18.sellValue(0), 0, "E26/D43: a missing price sells for nothing");
    assert.strictEqual(Party18.sellValue(-5), 0, "E26/D43: a negative price never pays gold");
    assert.strictEqual(Shop18.sellPriceOf("viper_dagger"), Math.floor(RPG.Data.GEAR.viper_dagger.price / 2),
      "E26/D43: the sell price comes off the entry's own price");
    stocked18.forEach(function (s) {
      assert.strictEqual(s.sellPrice, Math.floor(s.price / 2), "E26/D43: every stocked entry sells at floor(price / 2)");
    });
    // D41 — gold starts at 0, lives in the durable party snapshot, old saves load at 0.
    var p18 = Party18.createInitialPartyState();
    assert.strictEqual(p18.gold, 0, "E26/D41: a fresh party starts with 0 gold");
    assert.strictEqual(Party18.getGold(p18), 0, "E26/D41: getGold reads the starting purse");
    assert.strictEqual(Party18.getGold({}), 0, "E26/D41: getGold tolerates a missing field");
    assert.strictEqual(Party18.addGold(p18, 143), 143, "E26/D41: addGold returns the new total");
    assert.strictEqual(Party18.spendGold(p18, 900), false, "E26/D41: spending more than you carry fails");
    assert.strictEqual(p18.gold, 143, "E26/D41: a refused spend never deducts gold");
    assert.strictEqual(Party18.spendGold(p18, 43), true, "E26/D41: spending within the purse succeeds");
    assert.strictEqual(p18.gold, 100, "E26/D41: spending deducts exactly the price");
    var goldSave = Party18.serialize(p18);
    assert.strictEqual(goldSave.gold, 100, "E26/D41: the snapshot carries gold");
    assert.strictEqual(Party18.rehydrate(goldSave).gold, 100, "E26/D41: gold survives the save round-trip");
    var oldSave18 = Party18.serialize(p18);
    delete oldSave18.gold;
    assert.strictEqual(Party18.rehydrate(oldSave18).gold, 0, "E26/D41: an old save without gold rehydrates at 0");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E26: gold was additive (no bump then); E36 (D151) set the schema to 3; E38/D169 raised it to 4");
    // D45/D60/D62 — the vendor NPC answers with a shop event; greeting on the first visit only.
    var vWorld18 = new RPG.Engine.TileWorldEngine(p18);
    vWorld18.enterInstance("instance_elcid");
    var liveVendor18 = vWorld18.npcs.filter(function (n) { return n.kind === "vendor"; })[0];
    assert.ok(liveVendor18, "E26/D47: Elcid Village spawns a vendor NPC");
    assert.strictEqual(liveVendor18.vendorId, VID18, "E26/D45: enterInstance copies the NPC's vendorId onto the live NPC");
    function standAtVendor18() {
      var lead = vWorld18.getLeader();
      lead.tx = liveVendor18.tx;
      lead.ty = liveVendor18.ty + 1;
      lead.facing = "up";
    }
    standAtVendor18();
    var firstVisit18 = vWorld18.interact();
    assert.ok(firstVisit18 && firstVisit18.type === "vendor", "E26/D45: interacting with the vendor returns a vendor event");
    assert.strictEqual(firstVisit18.vendorId, VID18, "E26/D45: the event names the vendor to open");
    assert.strictEqual(firstVisit18.npcId, liveVendor18.id, "E26/D45: the event carries the NPC id");
    assert.strictEqual(firstVisit18.greeting, vendor18.greeting, "E26/D60: the first visit carries the greeting line");
    assert.strictEqual(vWorld18.activeDialog, null, "E26/D45: a vendor interaction leaves no dialog to swallow the next press");
    assert.strictEqual(vWorld18.vendorGreeted[liveVendor18.id], true, "E26/D62: the greeting flag lives on the transient map");
    standAtVendor18();
    var secondVisit18 = vWorld18.interact();
    assert.ok(secondVisit18 && secondVisit18.type === "vendor", "E26: the vendor answers every time");
    assert.strictEqual(secondVisit18.greeting, null, "E26/D60: the greeting shows on the first visit only");
    // D62 — leaving the instance clears the flag and nothing in the snapshot carries it.
    vWorld18.enterInstance("instance_woods");
    assert.strictEqual(Object.keys(vWorld18.vendorGreeted).length, 0, "E26/D62: entering another instance clears the greeting flags");
    assert.strictEqual(JSON.stringify(vWorld18.serialize()).indexOf("vendorGreeted"), -1, "E26/D62: the world snapshot never carries vendor greeting state");
    vWorld18.enterInstance("instance_elcid");
    liveVendor18 = vWorld18.npcs.filter(function (n) { return n.kind === "vendor"; })[0];
    standAtVendor18();
    var reenterVisit18 = vWorld18.interact();
    assert.strictEqual(reenterVisit18.greeting, vendor18.greeting, "E26/D62: a fresh visit greets again");
    // D88 — the tap path (E28 follow-up): tapping the vendor while already standing next to her
    // is an interaction, not a walk. setTileWalkTarget() returns the vendor event so the caller
    // (main.js handleWorldEvent) opens the shop; from afar it still queues a walk + auto-interact.
    standAtVendor18();
    vWorld18.stepProgress = 1;
    var tapNext18 = vWorld18.setTileWalkTarget(liveVendor18.tx, liveVendor18.ty);
    assert.ok(tapNext18 && tapNext18.type === "vendor" && tapNext18.vendorId === VID18,
      "D88: tapping the vendor from the adjacent tile returns the vendor event");
    assert.strictEqual(tapNext18.npcId, liveVendor18.id, "D88: the returned event names the tapped NPC");
    assert.strictEqual(vWorld18.autoPath.length, 0, "D88: an adjacent tap queues no walk path");
    // From afar the tap still just queues a path; world.update() returns the event on arrival.
    vWorld18.enterInstance("instance_elcid");
    liveVendor18 = vWorld18.npcs.filter(function (n) { return n.kind === "vendor"; })[0];
    var farLead18 = vWorld18.getLeader();
    assert.ok(Math.abs(farLead18.tx - liveVendor18.tx) + Math.abs(farLead18.ty - liveVendor18.ty) > 1,
      "D88: the village spawn is not adjacent to the vendor");
    assert.strictEqual(vWorld18.stepProgress, 1, "D88: a fresh instance starts between steps");
    var farTap18 = vWorld18.setTileWalkTarget(liveVendor18.tx, liveVendor18.ty);
    assert.strictEqual(farTap18, true, "D88: a tap from afar still queues a walk (returns true)");
    assert.ok(vWorld18.autoPath.length > 0, "D88: the far tap built a path");
    var arrivedEv18 = null;
    for (var vk18 = 0; vk18 < 90 && !arrivedEv18; vk18++) {   // E81: the 64 x 60 town is a longer walk
      var step18 = vWorld18.update(0.01, {}) || vWorld18.update(0.2, {});
      if (step18 && step18.type !== "district_enter") arrivedEv18 = step18;   // E81: the quiet district captions are not the arrival
    }
    assert.ok(arrivedEv18 && arrivedEv18.type === "vendor" && arrivedEv18.vendorId === VID18,
      "D88: arriving at the tapped vendor returns the vendor event from world.update()");
    // D88/E24 — the chest + node "already adjacent" taps keep the same contract (event, not true).
    assert.ok(tapNext18.type === "vendor", "D88: the immediate-tap return is an interact event object");
    // D41/D44/D46 — buying: refused when broke, sells only its own stock list, gear + item paths.
    var app18 = { partyState: Party18.createInitialPartyState() };
    var broke18 = Shop18.buy(app18, VID18, "healing_herb");
    assert.strictEqual(broke18.ok, false, "E26/D41: buying without gold is refused");
    assert.strictEqual(broke18.reason, "no_gold", "E26/D41: the refusal names the missing gold");
    assert.strictEqual(app18.partyState.bag.healing_herb, 3, "E26: a refused purchase leaves the bag untouched");
    assert.strictEqual(app18.partyState.gold, 0, "E26: a refused purchase leaves the purse untouched");
    assert.strictEqual(Shop18.buy(app18, "nope", "healing_herb").reason, "no_vendor", "E26: an unknown vendor cannot sell");
    assert.strictEqual(Shop18.buy(app18, VID18, "oak_log").reason, "not_stocked", "E26/D44: the vendor only sells its own stock list");

    Party18.addGold(app18.partyState, 1000);
    var invBefore18 = app18.partyState.inventory.length;
    var boughtGear18 = Shop18.buy(app18, VID18, "viper_dagger");
    assert.ok(boughtGear18.ok && boughtGear18.kind === "gear", "E26/D46: stocked gear is bought as a gear instance");
    assert.strictEqual(app18.partyState.inventory.length, invBefore18 + 1, "E26: bought gear lands in the inventory");
    assert.strictEqual(app18.partyState.gold, 1000 - RPG.Data.GEAR.viper_dagger.price, "E26/D41: the price is deducted from gold");
    assert.strictEqual(boughtGear18.gold, app18.partyState.gold, "E26: the transaction reports the new purse");
    var boughtItem18 = Shop18.buy(app18, VID18, "healing_herb");
    assert.ok(boughtItem18.ok && boughtItem18.kind === "item", "E26/D46: a consumable is bought as a bag stack");
    assert.strictEqual(app18.partyState.bag.healing_herb, 4, "E26: a bought consumable lands in the bag");
    assert.strictEqual(Shop18.buy(app18, VID18, "healing_herb").price, 40, "E26/D44: stock is unlimited (buying the same item again works)");

    // D43/D86 — selling: bag stacks one unit per sale, unequipped gear only, equipped refused.
    var bagQty18 = app18.partyState.bag.healing_herb;
    var purse18 = app18.partyState.gold;
    var soldBag18 = Shop18.sellBag(app18, "healing_herb");
    assert.ok(soldBag18.ok, "E26/D43: a bag stack can be sold");
    assert.strictEqual(soldBag18.gold, 20, "E26/D43: selling pays floor(price / 2) (40 -> 20)");
    assert.strictEqual(app18.partyState.bag.healing_herb, bagQty18 - 1, "E26: one unit leaves the bag per sale");
    assert.strictEqual(app18.partyState.gold, purse18 + 20, "E26/D86: selling is a gold source");
    assert.strictEqual(Shop18.sellBag(app18, "river_trout").reason, "not_owned", "E26: an unowned item cannot be sold");

    // An empty the stack: selling the last unit deletes the key instead of leaving a 0.
    app18.partyState.bag.mana_tonic = 1;
    assert.ok(Shop18.sellBag(app18, "mana_tonic").ok, "E26/D43: the last unit of a stack can be sold");
    assert.strictEqual(app18.partyState.bag.mana_tonic, undefined, "E26: an emptied stack is deleted from the bag");

    var soldEntries18 = Shop18.sellEntries(app18);
    assert.ok(soldEntries18.gear.length >= 1, "E26: unequipped starter gear shows up as sellable");
    var equippedUid18 = app18.partyState.roster[app18.partyState.activeIds[0]].equipment.weapon;
    assert.ok(equippedUid18, "E26: the active leader has a weapon equipped");
    assert.strictEqual(Shop18.isGearEquipped(app18.partyState, equippedUid18), true, "E26: equipped gear is detected");
    assert.strictEqual(soldEntries18.gear.filter(function (g) { return g.uid === equippedUid18; }).length, 0,
      "E26/D43: equipped gear is never offered for sale");
    var equippedSale18 = Shop18.sellGear(app18, equippedUid18);
    assert.strictEqual(equippedSale18.ok, false, "E26: equipped gear can never be sold");
    assert.strictEqual(equippedSale18.reason, "equipped", "E26: the refusal names the equipped slot");

    var spare18 = soldEntries18.gear[0];
    var purseBeforeGear18 = app18.partyState.gold;
    var soldGear18 = Shop18.sellGear(app18, spare18.uid);
    assert.ok(soldGear18.ok && soldGear18.kind === "gear", "E26/D43: unequipped gear can be sold");
    assert.strictEqual(soldGear18.gold, Math.floor(RPG.Data.GEAR[spare18.id].price / 2), "E26/D43: gear sells at floor(price / 2)");
    assert.strictEqual(app18.partyState.gold, purseBeforeGear18 + soldGear18.gold, "E26/D86: gear sales pay gold");
    assert.strictEqual(app18.partyState.inventory.filter(function (g) { return g.uid === spare18.uid; }).length, 0,
      "E26: sold gear leaves the inventory");
    assert.strictEqual(Shop18.sellGear(app18, spare18.uid).reason, "not_owned", "E26: a sold gear uid cannot be sold twice");
    // D60/D61 — headless render: no DOM bindings needed, gold + stock + sell rows in the markup.
    var shopBody18 = {};
    var shopModel18 = Shop18.render(shopBody18, { app: app18, vendorId: VID18, greeting: vendor18.greeting });
    assert.ok(shopModel18 && shopModel18.vendorId === VID18, "E26: render() returns the shop model without a DOM");
    assert.strictEqual(shopModel18.gold, app18.partyState.gold, "E26/D61: the model reports the party's gold");
    assert.strictEqual(shopModel18.stock.length, vendor18.stock.length, "E26/D44: the rendered shop lists the whole stock");
    assert.ok(typeof shopBody18.innerHTML === "string", "E26: render() writes markup into the modal body");
    assert.ok(shopBody18.innerHTML.indexOf(vendor18.greeting) !== -1, "E26/D60: the first visit renders the greeting line");
    assert.ok(shopBody18.innerHTML.indexOf("shop-gold-line") !== -1 &&
      shopBody18.innerHTML.indexOf("gold-amt\">" + app18.partyState.gold + " G") !== -1,
      "E26/D61: the shop shows the party's gold");
    assert.ok(shopBody18.innerHTML.indexOf('data-buy="viper_dagger"') !== -1, "E26/D44: stocked gear renders a Buy button");
    assert.ok(shopBody18.innerHTML.indexOf('data-sell-item="healing_herb"') !== -1, "E26/D43: owned bag stacks render a Sell button");
    assert.ok(shopBody18.innerHTML.indexOf('data-sell-gear="' + spare18.uid + '"') === -1, "E26/D43: sold gear no longer renders a Sell button");
    var noGreet18 = Shop18.render(shopBody18, { app: app18, vendorId: VID18 });
    assert.ok(noGreet18, "E26: a re-render without a greeting still works");
    assert.strictEqual(shopBody18.innerHTML.indexOf(vendor18.greeting), -1, "E26/D60: the greeting is dropped on later renders");
    assert.ok(shopBody18.innerHTML.indexOf("shop-greeting") === -1, "E26/D60: no empty greeting block is left behind");
    assert.strictEqual(Shop18.render(shopBody18, { app: app18, vendorId: "nope" }), null, "E26: an unknown vendor renders the empty hint");
    assert.strictEqual(Shop18.render(null, { app: app18, vendorId: VID18 }), null, "E26: render() tolerates a missing modal body");

    // D86 — a won battle pays round(totalExp x 0.5) gold into the party purse and the rewards panel.
    var gParty18 = Party18.createInitialPartyState();
    var gEngine18 = new RPG.Engine.BattleEngine(gParty18, RPG.Data.ENCOUNTERS[0]);
    gEngine18.getEnemies().forEach(function (u) { u.hp = 1; });
    for (var gTurn18 = 0; gTurn18 < 60 && gEngine18.phase !== "victory" && gEngine18.phase !== "defeat"; gTurn18++) {
      var gUnit18 = gEngine18.getActiveUnit();
      if (!gUnit18) break;
      if (gUnit18.side === "hero") {
        var gTarget18 = gEngine18.getAliveBySide("enemy")[0];
        if (!gTarget18) break;
        gEngine18.executeTurn({ type: "attack", targetId: gTarget18.id });
      } else {
        gEngine18.executeTurn(null);
      }
      if (gEngine18.phase !== "victory" && gEngine18.phase !== "defeat") gEngine18.advanceTurn();
    }
    assert.strictEqual(gEngine18.phase, "victory", "E26/D86: the weakened encounter ends in victory");
    var expectGold18 = Math.max(1, Math.round(gEngine18.totalExp * 0.5));
    assert.ok(gEngine18.totalExp > 0, "E26/D86: the victory reports experience");
    assert.strictEqual(gEngine18.rewards.gold, expectGold18, "E26/D86: rewards carry the gold payout");
    assert.strictEqual(gEngine18.rewards.gold, Math.max(1, Math.round(gEngine18.totalExp * ECO18.battleGoldPerExp)),
      "E26/D86: gold is round(totalExp x battleGoldPerExp)");
    assert.strictEqual(gParty18.gold, expectGold18, "E26/D86: the gold lands in partyState.gold");
    assert.ok(JSON.stringify(gEngine18.rewards).indexOf("gold") !== -1, "E26/D86: the rewards payload exposes gold to the victory panel");
    // index.html wiring: the shop modal host + both E26 script tags (D45).
    var html18 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html18.indexOf('id="shop-modal"') !== -1 && html18.indexOf('id="shop-modal-body"') !== -1,
      "E26: index.html hosts the shop modal and its body");
    assert.ok(html18.indexOf('src="src/data/vendors.js?v=') !== -1, "E26: index.html loads src/data/vendors.js");
    assert.ok(html18.indexOf('src="src/ui/shopUI.js?v=') !== -1, "E26: index.html loads src/ui/shopUI.js");
    assert.ok(/data-vendor|vendorId/.test(fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8")),
      "E26: main.js routes the vendor world event into the shop modal");
    var battleUiSrc18 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(battleUiSrc18.indexOf("openShopModal") !== -1, "E26: battleUI owns openShopModal (D45)");
    assert.ok(battleUiSrc18.indexOf("gold-row") !== -1, "E26/D86: the victory panel renders a gold reward row");
    assert.ok(battleUiSrc18.indexOf("getGold(this.app.partyState)") !== -1, "E26/D61: the Bag window shows the party's gold");
    // D61: gold is never painted into the top bar (only the shop modal + the Bag window).
    assert.strictEqual(battleUiSrc18.indexOf("shopGold"), -1, "E26/D61: no gold indicator is added to the top bar");
  })
  .then(function () {
    // 19. Transition layer (E28 / D52, revised 2026-12-17) — RPG.UI.TransitionUI
    var T19 = RPG.UI.TransitionUI;
    assert.ok(T19 && T19.TIMING, "E28: transitionUI.js loads in the sandbox");
    assert.strictEqual(T19.TIMING.fadeOutMs, 250, "E28/D52: the area fade-out is 250 ms");
    assert.strictEqual(T19.TIMING.fadeInMs, 200, "E28/D52: the area fade-in is 200 ms");
    assert.strictEqual(T19.TIMING.titleMs, 2500, "E28/D52 revised: the area title lingers 2500 ms");
    assert.strictEqual(T19.TIMING.modalMs, 140, "E28/D52: the modal fade + scale is 140 ms");
    assert.strictEqual(T19.TIMING.cardMs, undefined, "E28/D52 revised: the black name-card hold is gone");
    assert.strictEqual(T19.totalMs(), T19.TIMING.fadeOutMs + T19.TIMING.fadeInMs + T19.TIMING.titleMs,
      "E28: total = fade-out + fade-in + title");
    assert.strictEqual(T19.totalMs(), 2950, "E28/D52 revised: 250 + 200 + 2500 = 2950 ms end to end");
    assert.strictEqual(T19.TITLE_ID, "area-title", "E28/D52 revised: the title element id");
    assert.strictEqual(T19.OVERLAY_ID, "area-transition", "E28: the curtain element id");

    // phaseAt() is pure and includes every boundary.
    assert.strictEqual(T19.phaseAt(0), "fade_out", "E28: 0 ms is the start of the fade to black");
    assert.strictEqual(T19.phaseAt(249), "fade_out", "E28: 249 ms is still the fade-out");
    assert.strictEqual(T19.phaseAt(250), "fade_in", "E28/D52 revised: at 250 ms the new area is revealed");
    assert.strictEqual(T19.phaseAt(449), "fade_in", "E28: 449 ms is still the fade-in");
    assert.strictEqual(T19.phaseAt(450), "title", "E28/D52 revised: at 450 ms the title comes up");
    assert.strictEqual(T19.phaseAt(T19.totalMs() - 1), "title", "E28: the title holds until totalMs()");
    assert.strictEqual(T19.phaseAt(T19.totalMs()), "done", "E28: totalMs() ends the transition");
    assert.strictEqual(T19.phaseAt("nope"), "fade_out", "E28: phaseAt() tolerates junk");
    assert.strictEqual(T19.phaseAt(NaN), "fade_out", "E28: phaseAt() tolerates NaN");
    // Only the curtain freezes the world — the title never blocks walking (D52 revised).
    assert.strictEqual(T19.blocksAt("fade_out"), true, "E28: the fade-out holds the frame");
    assert.strictEqual(T19.blocksAt("fade_in"), true, "E28: the fade-in holds the frame");
    assert.strictEqual(T19.blocksAt("title"), false, "E28/D52 revised: the title does not block the world");
    assert.strictEqual(T19.blocksAt("done"), false, "E28: done blocks nothing");

    // Headless: the state machine runs without a DOM (no-ops on the overlay / title).
    assert.strictEqual(T19.isRunning(), false, "E28: idle before begin()");
    assert.strictEqual(T19.isBlocking(), false, "E28: idle blocks nothing");
    assert.strictEqual(T19.tick(0.1), "idle", "E28: tick() is idle while nothing runs");
    assert.strictEqual(T19.begin({ name: "Elcid Village" }), true, "E28: begin() starts the fade without a DOM");
    assert.strictEqual(T19.isRunning(), true, "E28: begin() arms the transition");
    assert.strictEqual(T19.isBlocking(), true, "E28: the curtain is up during the fade-out");
    assert.strictEqual(T19.getPhase(), "fade_out", "E28: a transition begins on the fade-out");
    assert.strictEqual(T19.getLabel().name, "Elcid Village", "E28: the title carries the map name");
    assert.strictEqual(T19.getLabel().region, "Malkuth", "E28/E51: a map without a region falls back to Malkuth");
    assert.strictEqual(T19.tick(0.1), "fade_out", "E28: 100 ms in, still fading to black");
    assert.strictEqual(T19.tick(0.15), "fade_in", "E28/D52 revised: at 250 ms the picture comes back");
    assert.strictEqual(T19.isBlocking(), true, "E28: still blocking through the fade-in");
    assert.strictEqual(T19.tick(0.2), "title", "E28/D52 revised: at 450 ms the title is up");
    assert.strictEqual(T19.isRunning(), true, "E28: the machine keeps running through the title (it owns the fade-out)");
    assert.strictEqual(T19.isBlocking(), false, "E28/D52 revised: the world is walkable during the title");
    assert.strictEqual(T19.tick(2.49), "title", "E28: the title lingers for titleMs");
    assert.strictEqual(T19.isRunning(), true, "E28: still showing just before totalMs()");
    assert.strictEqual(T19.tick(0.01), "idle", "E28: after titleMs the transition is done");
    assert.strictEqual(T19.isRunning(), false, "E28: done disarms the transition");
    assert.strictEqual(T19.isBlocking(), false, "E28: a finished transition never blocks");
    // An explicit region is kept; begin() mid-flight restarts cleanly; cancel() drops it.
    assert.strictEqual(T19.begin({ name: "The Vestibule", region: "Malkuth" }), true, "E28/E51: the overworld title starts");
    T19.tick(0.05);
    assert.strictEqual(T19.begin({ name: "Whispering Woods" }), true, "E28/E51: a second begin() restarts the transition");
    assert.strictEqual(T19.getPhase(), "fade_out", "E28: a restart rewinds to the fade-out");
    assert.strictEqual(T19.isBlocking(), true, "E28: a restart blocks again");
    assert.strictEqual(T19.getLabel().name, "Whispering Woods", "E28/E51: a restart swaps the title text");
    T19.cancel();
    assert.strictEqual(T19.isRunning(), false, "E28: cancel() drops a running transition");
    assert.strictEqual(T19.isBlocking(), false, "E28: cancel() lifts the curtain");
    assert.doesNotThrow(function () { T19.tick(0.016); T19.cancel(); T19.begin(null); T19.cancel(); },
      "E28: the module tolerates junk input");

    // D52 — prefers-reduced-motion: reduce = instant (begin() returns false, nothing runs).
    assert.strictEqual(T19.prefersReducedMotion(), false, "E28: headless reports no reduced-motion preference");
    var realMatchMedia = sandbox.matchMedia;
    sandbox.matchMedia = function (q) { return { matches: q === T19.TIMING.reducedMotionQuery }; };
    assert.strictEqual(T19.prefersReducedMotion(), true, "E28: the reduced-motion query is honoured");
    assert.strictEqual(T19.begin({ name: "Elcid Village" }), false, "E28/D52: reduced motion makes the transition instant");
    assert.strictEqual(T19.isRunning(), false, "E28/D52: nothing runs under reduced motion");
    if (realMatchMedia === undefined) delete sandbox.matchMedia; else sandbox.matchMedia = realMatchMedia;

    // D87 — one display-font token for headings. D230 (2026-12-18): the token IS the bundled gothic face.
    var css19 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(/:root\s*\{[^}]*--font-display:\s*var\(--font-gothic\);/.test(css19),
      "D230: styles.css sets --font-display: var(--font-gothic) in :root (the bundled Cinzel face)");
    assert.ok(/:root\s*\{[^}]*--font-gothic:\s*"Cinzel",\s*"Palatino Linotype",/.test(css19),
      "D230: --font-gothic still leads with Cinzel and keeps the Palatino fallback");
    assert.strictEqual((css19.match(/--font-display:\s*Georgia/g) || []).length, 0,
      "D230: the old Georgia --font-display value is gone");
    assert.strictEqual((css19.match(/font-family:\s*Georgia/g) || []).length, 0,
      "D87: no literal serif stack is left outside the token (the brand stack has Cinzel first)");
    assert.ok(css19.indexOf("var(--font-display)") !== -1, "D87: the display font token is in use");
    assert.ok(/\.overlay-card h2\s*\{[^}]*var\(--font-display\)/.test(css19),
      "D87: the victory / defeat card heading uses the display font");
    assert.ok(/\.area-title-name\s*\{[^}]*var\(--font-display\)/.test(css19),
      "D87: the area title uses the display font");

    // Wiring: curtain + title in index.html, the hook in main.js, keyframes in styles.css.
    var html19 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html19.indexOf('id="area-transition"') !== -1, "E28: index.html hosts the black curtain");
    assert.ok(html19.indexOf('id="area-title"') !== -1, "E28/D52 revised: index.html hosts the area title");
    assert.ok(html19.indexOf('class="area-title-name"') !== -1 && html19.indexOf('class="area-title-region"') !== -1,
      "E28: the title hosts the name + region subtitle");
    assert.strictEqual(html19.indexOf("area-card"), -1, "E28/D52 revised: the old black name card is gone");
    // The title is anchored inside the game view (the stage), not the viewport.
    var stageIdx19 = html19.indexOf('class="stage-wrap"');
    var titleIdx19 = html19.indexOf('id="area-title"');
    var overlayIdx19 = html19.indexOf('id="area-transition"');
    assert.ok(stageIdx19 !== -1 && titleIdx19 > stageIdx19 && titleIdx19 < overlayIdx19,
      "E28/D52 revised: #area-title lives inside .stage-wrap (the game view)");
    assert.ok(html19.indexOf('src="src/ui/transitionUI.js?v=') !== -1, "E28: index.html loads src/ui/transitionUI.js");
    ["area-fade-out", "area-fade-in", "area-title", "modal-backdrop-in", "modal-window-in"].forEach(function (kf) {
      assert.ok(css19.indexOf("@keyframes " + kf) !== -1, "E28: styles.css defines @keyframes " + kf);
    });
    assert.ok(/\.area-title\s*\{[^}]*position:\s*absolute[^}]*top:/.test(css19),
      "E28/D52 revised: the title is anchored to the top of the stage");
    assert.ok(/\.area-title\s*\{[^}]*pointer-events:\s*none/.test(css19),
      "E28/D52 revised: the title never eats a tap");
    assert.ok(/\.area-title-name\s*\{[^}]*font-size:\s*clamp\(10px,\s*2vw,\s*17px\)/.test(css19),
      "E28/D52: the title stays a caption, not a headline (half of 34px)");
    assert.ok(/\.area-title\.is-showing\s*\{[^}]*animation:\s*area-title 2500ms/.test(css19),
      "E28: the title keyframe runs for titleMs");
    assert.ok(css19.indexOf("prefers-reduced-motion: reduce") !== -1, "E28: a reduced-motion block exists in styles.css");
    var main19 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(main19.indexOf("transitionUI") !== -1, "E28: main.js drives the transition layer");
    assert.ok(main19.indexOf("isBlocking()") !== -1,
      "E28/D52 revised: the loop holds its frame only while the curtain blocks");
    assert.ok(main19.indexOf('"enter_instance"') !== -1 && main19.indexOf('"exit_instance"') !== -1,
      "E28: both area-change events are named in main.js");
    assert.ok(main19.indexOf("handleWorldEvent") !== -1, "D88: main.js routes world events through one sink");
    assert.ok(/var tapEvent = self\.world\.setTileWalkTarget\(/.test(main19),
      "D88: the canvas tap keeps the event setTileWalkTarget() returns");
    assert.ok(main19.indexOf("self.handleWorldEvent(tapEvent)") !== -1,
      "D88: the tap event goes through the same sink as the loop");
    var battleUi19 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.strictEqual(battleUi19.indexOf("transitionUI"), -1,
      "E28: the modal animation is CSS-only — battleUI.js never names transitionUI");
    assert.ok(battleUi19.indexOf("handleWorldEvent") !== -1,
      "D88: the E / Space / Enter key uses the same world-event sink");
  })
  .then(function () {
    // 20. "Welcome Back" (E32 / D99–D101) — the E8 offline payout becomes a boot screen
    var LS20 = RPG.Engine.LifeSkills;
    var LSData20 = RPG.Data.LIFE_SKILLS;
    assert.ok(LS20 && typeof LS20.applyOfflineAtBoot === "function",
      "E32: the engine exposes the boot payout path");
    assert.strictEqual(LSData20.WELCOME_BACK.minAwayMs, 5 * 60 * 1000,
      "E32/D99: WELCOME_BACK.minAwayMs is 5 minutes");
    assert.strictEqual(LS20.welcomeBackMinMs(), 300000, "E32/D99: the gate reads the data table");

    // D99 boundary: 1 ms under the gate stays silent, exactly at the gate the screen opens.
    assert.strictEqual(LS20.welcomeBackEligible(299999), false, "E32/D99: 299 999 ms away -> no screen");
    assert.strictEqual(LS20.welcomeBackEligible(300000), true, "E32/D99: 300 000 ms away -> screen");
    assert.strictEqual(LS20.welcomeBackEligible(0), false, "E32/D99: a fresh start has no screen");
    assert.strictEqual(LS20.welcomeBackEligible("nope"), false, "E32: the gate tolerates junk");
    assert.strictEqual(LS20.welcomeBackEligible(NaN), false, "E32: the gate tolerates NaN");

    // D100 summary mapping — buildWelcomeBack() over a 1 h oak resolve at level 1.
    var now20 = Date.now();
    var half20 = function () { return 0.5; };
    var res20 = LS20.resolveOffline({ glyph: "O", lastTickAt: now20 - 3600 * 1000 }, now20, 1, half20);
    var sum20 = LS20.buildWelcomeBack({
      result: res20,
      awayMs: 3600 * 1000,
      xp: res20.xp,
      levelUps: [{ heroId: "kael", skillId: "woodcutting", from: 1, to: 2 }],
      heroesBefore: [{ id: "kael", name: "Kael", level: 1, xp: 0 }],
      heroesAfter: [{ id: "kael", name: "Kael", level: 2, xp: 5 }],
      resumed: true
    });
    assert.strictEqual(sum20.minutes, 60, "E32/D100: away time is reported in minutes");
    assert.strictEqual(sum20.capped, false, "E32: 1 h away is not capped");
    assert.strictEqual(sum20.capHours, 8, "E32/D100: the cap note reads 8 h");
    assert.strictEqual(sum20.rate, 0.25, "E32: the summary carries the offline rate (25 %)");
    assert.strictEqual(sum20.nodeName, "Oak Tree", "E32: the node name comes from the resolve result");
    assert.strictEqual(sum20.skillName, "Woodcutting", "E32: the skill name comes from the data table");
    assert.strictEqual(sum20.cycles, 300, "E32: the cycle count is the resolve result");
    assert.strictEqual(sum20.items.length, 1, "E32: no rare drop = one item row");
    assert.strictEqual(sum20.items[0].name, "Oak Log", "E32: item names resolve through ITEMS");
    assert.strictEqual(sum20.items[0].qty, 300, "E32: the item row carries the offline quantity");
    assert.strictEqual(sum20.xp, 3000, "E32: the xp line matches the payout");
    assert.strictEqual(sum20.levelUps.length, 1, "E32: level-ups are mapped");
    assert.strictEqual(sum20.levelUps[0].name, "Kael", "E32: a level-up carries the hero name");
    assert.strictEqual(sum20.levelUps[0].skillName, "Woodcutting", "E32: a level-up carries the skill name");
    assert.strictEqual(sum20.levelUps[0].to, 2, "E32: a level-up carries the new level");
    assert.strictEqual(sum20.resumed, true, "E32/D100: the summary says the session resumed");
    assert.strictEqual(sum20.heroes.length, 1, "E32/D100: one hero row per active hero");
    assert.strictEqual(sum20.heroes[0].level, 2, "E32/D100: the hero row shows the level after the payout");
    assert.strictEqual(sum20.heroes[0].need, 100, "E32/D100: need = xpToNext(level)");
    assert.strictEqual(sum20.heroes[0].pct, 5, "E32/D100: the bar is xp / need as a percentage");
    assert.strictEqual(sum20.heroes[0].leveled, true, "E32/D100: the row flags a level-up");
    assert.strictEqual(sum20.heroes[0].from, 1, "E32: the row knows the level it came from");

    // Capped + rare + gate in the builder itself.
    var long20 = LS20.resolveOffline({ glyph: "O", lastTickAt: now20 - 100 * 3600 * 1000 }, now20, 1, half20);
    var sumCap = LS20.buildWelcomeBack({
      result: long20, awayMs: 100 * 3600 * 1000, heroesBefore: [], heroesAfter: [], levelUps: [], resumed: false
    });
    assert.strictEqual(sumCap.minutes, 6000, "E32/D100: the away time stays the real time away (100 h)");
    assert.strictEqual(sumCap.capped, true, "E32/D100: a 100 h gap is flagged as capped at 8 h");
    assert.strictEqual(sumCap.cycles, 2400, "E32: the capped payout is the 8 h resolve");
    assert.strictEqual(sumCap.resumed, false, "E32/D100: the summary can say gathering ended");
    var rareRes20 = LS20.resolveOffline({ glyph: "O", lastTickAt: now20 - 3600 * 1000 }, now20, 1, function () { return 0.01; });
    var sumRare20 = LS20.buildWelcomeBack({ result: rareRes20, awayMs: 3600 * 1000 });
    assert.strictEqual(sumRare20.items.length, 2, "E32/D100: a rare drop adds a second row");
    assert.strictEqual(sumRare20.items[1].rare, true, "E32/D100: the rare row is flagged");
    assert.strictEqual(sumRare20.items[1].qty, 300, "E32/D100: every cycle rolled the rare (rng always 0.01)");
    assert.strictEqual(LS20.buildWelcomeBack({ result: res20, awayMs: 299999 }), null,
      "E32/D99: the builder refuses a 299 999 ms gap");
    assert.strictEqual(LS20.buildWelcomeBack({
      result: LS20.resolveOffline({ glyph: "O", lastTickAt: now20 - 500 }, now20, 1, half20),
      awayMs: 10 * 60 * 1000
    }), null, "E32: a payout with 0 cycles shows nothing");
    assert.strictEqual(LS20.buildWelcomeBack(null), null, "E32: the builder tolerates junk");

    // Boot trace (D88): the real payout path, 10 min away at the Elcid fishing spot (4,2).
    function bootFixture32() {
      var party = RPG.Engine.Party.createInitialPartyState();
      var world = new RPG.Engine.TileWorldEngine(party);
      var state = LSData20.createInitial(party);
      world.lifeSkillsState = state;
      world.enterInstance("instance_elcid");
      world._initPartyChain(9, 41, "right"); // E81: on the grass shore beside the west-canal Fishing Spot at (10,41)
      return { party: party, world: world, state: state };
    }
    function savedGather32(msAgo) {
      return {
        glyph: "F", skillId: "fishing", tx: 10, ty: 41, instanceId: "instance_elcid",
        startedAt: now20 - msAgo, lastTickAt: now20 - msAgo
      };
    }
    var f10 = bootFixture32();
    var hero32 = f10.party.activeIds[0];
    var out10 = LS20.applyOfflineAtBoot({
      partyState: f10.party, state: f10.state, heroIds: f10.party.activeIds,
      gathering: savedGather32(10 * 60 * 1000), now: now20, rng: half20,
      resume: function (saved) { return f10.world.resumeGathering(saved); }
    });
    // 10 min at 25 % on a 4.0 s fishing cycle = floor(150 / 4) = 37 cycles.
    assert.strictEqual(out10.result.cycles, 37, "E32: 10 min fishing at 25 % = 37 four-second cycles");
    assert.strictEqual(f10.party.bag.river_trout, 37, "E32: the offline trout land in the party bag");
    assert.strictEqual(f10.state[hero32].fishing.xp, 144, "E32: hero XP after 37 * 12 = 444 -> L4 with 144 left");
    assert.strictEqual(f10.state[hero32].fishing.level, 4, "E32: 444 fishing XP reaches level 4");
    assert.ok(out10.summary, "E32/D99: 10 min away sets the welcome-back summary");
    assert.strictEqual(out10.summary.minutes, 10, "E32: the summary reports 10 minutes away");
    assert.strictEqual(out10.summary.nodeName, "Fishing Spot", "E32: the summary names the node");
    assert.strictEqual(out10.summary.skillName, "Fishing", "E32: the summary names the skill");
    assert.strictEqual(out10.summary.items[0].name, "River Trout", "E32: the summary lists the trout");
    assert.strictEqual(out10.summary.items[0].qty, 37, "E32: the summary quantity matches the bag");
    assert.strictEqual(out10.summary.xp, 444, "E32: the summary xp matches the payout");
    assert.strictEqual(out10.summary.levelUps.length, 12, "E32/D100: 3 level-ups x 4 active heroes");
    assert.strictEqual(out10.summary.heroes.length, f10.party.activeIds.length, "E32/D100: one bar per active hero");
    assert.strictEqual(out10.summary.heroes[0].name, f10.party.roster[hero32].name, "E32: hero rows carry the roster name");
    assert.strictEqual(out10.summary.heroes[0].level, 4, "E32/D100: the hero bar shows the new level");
    assert.strictEqual(out10.summary.heroes[0].leveled, true, "E32/D100: the hero bar flags the level-up");
    assert.strictEqual(out10.resumed, true, "E32: the session resumes when the party still stands at the node");
    assert.strictEqual(out10.summary.resumed, true, "E32/D100: the summary says gathering resumed");
    assert.ok(f10.world.gathering && f10.world.gathering.glyph === "F", "E32: the world gathering session is live again");

    // 3 min away: the payout still lands silently, but no screen (D99).
    var f3 = bootFixture32();
    var out3 = LS20.applyOfflineAtBoot({
      partyState: f3.party, state: f3.state, heroIds: f3.party.activeIds,
      gathering: savedGather32(3 * 60 * 1000), now: now20, rng: half20,
      resume: function (saved) { return f3.world.resumeGathering(saved); }
    });
    assert.strictEqual(out3.result.cycles, 11, "E32: 3 min fishing = 11 offline cycles");
    assert.strictEqual(f3.party.bag.river_trout, 11, "E32/D99: a 3 min gap still pays out");
    assert.strictEqual(out3.summary, null, "E32/D99: a 3 min gap shows no welcome-back screen");

    // No persisted session -> nothing at all.
    var f0 = bootFixture32();
    var out0 = LS20.applyOfflineAtBoot({
      partyState: f0.party, state: f0.state, heroIds: f0.party.activeIds,
      gathering: null, now: now20, rng: half20
    });
    assert.strictEqual(out0.result, null, "E32: no persisted session = no payout");
    assert.strictEqual(out0.summary, null, "E32: no persisted session = no screen");
    assert.strictEqual(out0.resumed, false, "E32: nothing to resume");

    // Walked away: the payout lands, the session does not resume, the screen says so.
    var fAway = bootFixture32();
    fAway.world.enterInstance("instance_woods");
    var outAway = LS20.applyOfflineAtBoot({
      partyState: fAway.party, state: fAway.state, heroIds: fAway.party.activeIds,
      gathering: savedGather32(10 * 60 * 1000), now: now20, rng: half20,
      resume: function (saved) { return fAway.world.resumeGathering(saved); }
    });
    assert.strictEqual(outAway.resumed, false, "E32: a session saved in another instance does not resume");
    assert.strictEqual(outAway.summary.resumed, false, "E32/D100: the screen reports that gathering ended");
    assert.strictEqual(outAway.summary.minutes, 10, "E32: the payout card still shows (10 min away)");

    // Wiring (D101): the boot dialog hosts it, main.js opens it only after a Continue boot.
    var main20 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    var battleUi20 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(battleUi20.indexOf("BattleUI.prototype.showWelcomeBack") !== -1,
      "E32/D101: BattleUI owns showWelcomeBack");
    assert.ok(battleUi20.indexOf("this._showBootOverlay(\"While you were gone…\"") !== -1,
      "E32/D101: the card reuses the boot dialog with the 'While you were gone…' title");
    assert.ok(battleUi20.indexOf("Gathering resumed at the") !== -1 &&
      battleUi20.indexOf("Gathering ended —") !== -1, "E32/D100: both resumed and ended states are rendered");
    assert.ok(battleUi20.indexOf("bar-fill ip") !== -1,
      "E32/D100: the hero breakdown draws XP bars with existing classes");
    assert.ok(main20.indexOf("LS.applyOfflineAtBoot(") !== -1,
      "E32/D88: main.js runs the engine boot payout path (no second implementation)");
    assert.ok(main20.indexOf("self.ui.showWelcomeBack(welcome)") !== -1,
      "E32/D101: main.js opens the card right after the boot prompt closes");
    assert.ok(main20.indexOf("this._welcomeBack") !== -1, "E32: the summary is session-only on GameApp");
    assert.ok(!/_welcomeBack\s*:/.test(main20),
      "E32/D101: the summary is never written into gameMeta / the save snapshot");
    assert.strictEqual(saves.SCHEMA, 4, "E32: no new persisted field (E36/D151 set it to 3, then E38/D169 raised it to 4)");
  })
  .then(function () {
    // 21. Battle hit-test under the action camera (v0.7.13-alpha.004 hotfix, D88 trace)
    // The frame is drawn through a camera (action zoom + focus pan + shake) while the hit
    // rects live in un-transformed logical space -> clicking the visible monster missed
    // (you had to aim right of it). Fix: remember the frame transform, invert it on the
    // click, ease the focus home, and let the rect ride the lunge / knockback.
    function stubCtx21() {
      var noop = function () {};
      var grad = { addColorStop: noop };
      var base = {
        measureText: function () { return { width: 10 }; },
        createRadialGradient: function () { return grad; },
        createLinearGradient: function () { return grad; }
      };
      return new Proxy(base, {
        get: function (t, k) { if (k in t) return t[k]; t[k] = noop; return noop; },
        set: function (t, k, v) { t[k] = v; return true; }
      });
    }
    var ctx21 = stubCtx21();
    var canvas21 = { width: 0, height: 0, getContext: function () { return ctx21; } };
    var realSprites21 = RPG.Render.Sprites;
    RPG.Render.Sprites = {
      getSprite: function () { return { width: 84, height: 78 }; },
      pixelDensity: function () { return 1.5; }
    };
    loadScript(sandbox, "src/render/battleCanvas.js");
    var BC21 = RPG.Render.BattleCanvasRenderer;
    assert.ok(BC21 && typeof BC21.prototype.toLogicalPoint === "function",
      "v0.7.13-alpha.004: battleCanvas.js exposes toLogicalPoint (camera inverse)");

    var renderer21 = new BC21(canvas21);
    // Pre-seed the diorama layer caches so render() never needs document.createElement.
    renderer21._bgCache.meadow = { width: 1056, height: 176 };
    renderer21._midCache.meadow = { width: 1088, height: 170 };
    renderer21._fgCache.meadow = { width: 1120, height: 520 };

    var enemies21 = [
      { id: "e1", name: "Skeleton", side: "enemy", slotIndex: 0, alive: true, hp: 30, maxHp: 30, spriteKey: "enemy_skeleton", palette: {}, statuses: {}, isBoss: false, isRecruitable: false, catchable: false },
      { id: "e2", name: "Revenant", side: "enemy", slotIndex: 1, alive: true, hp: 22, maxHp: 22, spriteKey: "enemy_revenant", palette: {}, statuses: {}, isBoss: false, isRecruitable: false, catchable: false }
    ];
    var heroes21 = [
      { id: "kael", name: "Kael", side: "hero", slotIndex: 0, alive: true, hp: 60, maxHp: 60, ip: 0, maxIp: 100, guarding: false, isMonster: false, spriteKey: "hero_kael", palette: {}, statuses: {} }
    ];
    var unitIndex21 = { e1: enemies21[0], e2: enemies21[1], kael: heroes21[0] };
    var engine21 = {
      encounter: { theme: "meadow" },
      activeUnitId: "kael",
      phase: "player_input",
      round: 1,
      getEnemies: function () { return enemies21; },
      getHeroes: function () { return heroes21; },
      getUnit: function (id) { return unitIndex21[id]; },
      getActiveUnit: function () { return unitIndex21[this.activeUnitId]; },
      getAliveBySide: function (side) {
        return (side === "hero" ? heroes21 : enemies21).filter(function (u) { return u.alive; });
      }
    };
    function forward21(r, lx, ly) {
      var t = r._viewT;
      return { x: lx * t.z + t.dx, y: ly * t.z + t.dy };
    }

    // 21a. At rest the frame camera is identity and the rect centre resolves to its unit.
    renderer21.render(engine21);
    assert.strictEqual(renderer21._viewT.z, 1, "hotfix: at rest the frame camera is identity (z)");
    assert.ok(Math.abs(renderer21._viewT.dx) < 1e-9 && Math.abs(renderer21._viewT.dy) < 1e-9,
      "hotfix: at rest the frame camera is identity (dx / dy)");
    assert.ok(renderer21._lastUnitRects.e1 && renderer21._lastUnitRects.e2 && renderer21._lastUnitRects.kael,
      "hotfix: every drawn unit registers a hit rect");
    var c2 = renderer21._lastUnitRects.e2;
    assert.strictEqual(
      renderer21.getUnitAtPoint(c2.x + c2.w / 2, c2.y + c2.h / 2), "e2",
      "hotfix: at rest the click centre of a rect resolves to that unit");

    // 21b. The reported bug: a focus pan parks the drawn art 164.25 px left of its rect.
    renderer21.actionFocusX = 845;
    renderer21.actionFocusY = 230;
    renderer21.render(engine21);
    var tp = renderer21._viewT;
    assert.ok(Math.abs(tp.dx + 164.25) < 1e-6 && Math.abs(tp.dy) < 1e-6,
      "hotfix: a focus pan on the enemy column becomes _viewT.dx = -164.25 (0.45 * (845 - 480))");
    var drawn2 = forward21(renderer21, c2.x + c2.w / 2, c2.y + c2.h / 2);
    assert.strictEqual(renderer21.getUnitAtPoint(drawn2.x, drawn2.y), "e2",
      "hotfix: clicking where the monster is DRAWN resolves to that monster");
    var inv2 = renderer21.toLogicalPoint(drawn2.x, drawn2.y);
    assert.ok(Math.abs(inv2.x - (c2.x + c2.w / 2)) < 1e-6 && Math.abs(inv2.y - (c2.y + c2.h / 2)) < 1e-6,
      "hotfix: toLogicalPoint inverts the camera exactly");
    // Proof this was the bug: without the inverse the same click landed inside e1's rect.
    renderer21._viewT = { z: 1, dx: 0, dy: 0 };
    assert.strictEqual(renderer21.getUnitAtPoint(drawn2.x, drawn2.y), "e1",
      "hotfix proof: with the camera ignored the drawn e2 point fell inside e1's rect");

    // 21c. During a lunge (zoom + pan) the drawn monster still receives its own click.
    renderer21.actionFocusX = 480;
    renderer21.actionFocusY = 230;
    renderer21.triggerEvent({ type: "lunge", unitId: "kael", targetId: "e2" }, engine21);
    renderer21.update(0.05);
    renderer21.render(engine21);
    var tz = renderer21._viewT;
    assert.ok(tz.z > 1.01, "hotfix: a lunge zooms the camera (z > 1)");
    assert.ok(Math.abs(tz.dx) > 1, "hotfix: a lunge also pans the camera (dx != 0)");
    var c2z = renderer21._lastUnitRects.e2;
    var drawn2z = forward21(renderer21, c2z.x + c2z.w / 2, c2z.y + c2z.h / 2);
    assert.strictEqual(renderer21.getUnitAtPoint(drawn2z.x, drawn2z.y), "e2",
      "hotfix: during the zoomed lunge the drawn monster still receives its own click");

    // 21d. The action ends: the focus eases home (was: stayed parked forever).
    for (var k21 = 0; k21 < 200; k21++) renderer21.update(0.05);
    assert.strictEqual(renderer21.actionFocusX, 480, "hotfix: after the action the focus snaps back to centre X");
    assert.strictEqual(renderer21.actionFocusY, 230, "hotfix: after the action the focus snaps back to centre Y");
    assert.ok(Math.abs(renderer21.actionZoom - 1) < 0.001, "hotfix: the zoom eases back to 1.0");
    renderer21.render(engine21);
    var tr = renderer21._viewT;
    assert.ok(Math.abs(tr.z - 1) < 0.001 && Math.abs(tr.dx) < 0.5 && Math.abs(tr.dy) < 0.5,
      "hotfix: once the action is over the frame camera is identity again (no leftover pan)");

    // 21e. The hit rect rides the animated x / y (knockback / lunge / hover bob).
    renderer21.render(engine21);
    var restX21 = renderer21._lastUnitRects.e2.x;
    var rideAnim = renderer21._ensureAnim("e2");
    rideAnim.offsetX = 52;
    renderer21.render(engine21);
    assert.ok(Math.abs((renderer21._lastUnitRects.e2.x - restX21) - 52) < 1e-6,
      "hotfix: the enemy hit rect rides the animated offset (+52 -> rect +52)");
    var c2r = renderer21._lastUnitRects.e2;
    var drawn2r = forward21(renderer21, c2r.x + c2r.w / 2, c2r.y + c2r.h / 2);
    assert.strictEqual(renderer21.getUnitAtPoint(drawn2r.x, drawn2r.y), "e2",
      "hotfix: the displaced monster still receives its own click");
    rideAnim.offsetX = 0;
    renderer21.render(engine21);
    var kaelRestY = renderer21._lastUnitRects.kael.y;
    renderer21._ensureAnim("kael").offsetY = -18;
    renderer21.render(engine21);
    assert.ok(Math.abs((renderer21._lastUnitRects.kael.y - kaelRestY) + 18) < 1e-6,
      "hotfix: the hero hit rect rides the animated offset too (-18 -> rect -18)");
    renderer21._ensureAnim("kael").offsetY = 0;

    // 21f. Overlapping rects: the unit whose centre is nearest the pointer wins.
    var savedRects21 = renderer21._lastUnitRects;
    var savedT21 = renderer21._viewT;
    renderer21._viewT = { z: 1, dx: 0, dy: 0 };
    renderer21._lastUnitRects = {
      a: { x: 0, y: 0, w: 100, h: 100 },
      b: { x: 60, y: 0, w: 100, h: 100 }
    };
    assert.strictEqual(renderer21.getUnitAtPoint(70, 50), "a",
      "hotfix: overlapping rects -> the nearer centre wins (a, centre 50 vs 110)");
    assert.strictEqual(renderer21.getUnitAtPoint(120, 50), "b",
      "hotfix: overlapping rects -> the nearer centre wins (b)");
    assert.strictEqual(renderer21.getUnitAtPoint(-5, 50), null,
      "hotfix: a point outside every rect resolves to null");
    renderer21._lastUnitRects = savedRects21;
    renderer21._viewT = savedT21;

    // 21g. Debug View + resetEffects clear the focus pan; Debug View reports an identity camera.
    renderer21.actionFocusX = 900;
    renderer21.setRenderMode("debug");
    assert.strictEqual(renderer21.actionFocusX, 480, "hotfix: switching to Debug View clears the focus pan");
    renderer21.render(engine21);
    assert.ok(renderer21._viewT.z === 1 && renderer21._viewT.dx === 0 && renderer21._viewT.dy === 0,
      "hotfix: Debug View draws with an identity camera and reports it");
    renderer21.setRenderMode("diorama");
    renderer21.actionFocusX = 900;
    renderer21.actionFocusY = 400;
    renderer21.resetEffects();
    assert.ok(renderer21.actionFocusX === 480 && renderer21.actionFocusY === 230,
      "hotfix: resetEffects clears the focus pan between battles");

    // 21h. Wiring: the touch tap-assist probe uses the same camera inverse; no save change.
    var bcSrc21 = fs.readFileSync(path.join(rootDir, "src", "render", "battleCanvas.js"), "utf8");
    var mainSrc21 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(bcSrc21.indexOf("BattleCanvasRenderer.prototype.toLogicalPoint") !== -1 &&
      bcSrc21.indexOf("var pt = this.toLogicalPoint(canvasX, canvasY);") !== -1,
      "hotfix: getUnitAtPoint hit-tests through toLogicalPoint");
    assert.ok(mainSrc21.indexOf("this.battleRenderer.toLogicalPoint(cx, cy)") !== -1,
      "hotfix: the touch tap-assist probe uses the same camera inverse");
    assert.ok(/var rect = \{\s*x: x - drawW \/ 2 - 12,/.test(bcSrc21),
      "hotfix: unit hit rects are built from the animated x (both draw paths)");
    assert.strictEqual(saves.SCHEMA, 4, "hotfix: no persisted field changes then (E36/D151 set it to 3, then E38/D169 raised it to 4)");

    RPG.Render.Sprites = realSprites21;
  })
  .then(function () {
    // 22. Base-body tooling (D113 / D114 S2) — hero.baseBody + paletteHash, the converter's
    // body targets + layer mode, and the two mannequin folders on disk. Nothing visual ships
    // yet (S3/S4 wires the PNGs), so no save field changes.
    // --- hero.baseBody (D113) ---
    var H22 = RPG.Data.HEROES;
    ["kael", "halvard", "gideon"].forEach(function (id) {
      assert.strictEqual(H22[id].baseBody, "a", id + " rides base body A (male)");
    });
    ["mirabel", "vesper", "astrid"].forEach(function (id) {
      assert.strictEqual(H22[id].baseBody, "b", id + " rides base body B (female)");
    });
    // Avatar.getHeroVisual hands it to the palette (the same object the renderers read).
    assert.strictEqual(RPG.Engine.Avatar.getHeroVisual({ id: "kael" }).palette.baseBody, "a",
      "getHeroVisual carries baseBody on the palette (kael)");
    assert.strictEqual(RPG.Engine.Avatar.getHeroVisual({ id: "mirabel" }).palette.baseBody, "b",
      "getHeroVisual carries baseBody on the palette (mirabel)");
    var av22 = RPG.Engine.Avatar.createAvatar({ archetype: "sword_shield" });
    assert.ok(av22, "createAvatar still builds an avatar");
    assert.strictEqual(RPG.Engine.Avatar.getHeroVisual(av22).palette.baseBody, "a",
      "a created avatar defaults to base body A");

    // --- paletteHash (sprites.js) + the mirrored portrait signature (portraits.js) ---
    var srcSprites22 = fs.readFileSync(path.join(rootDir, "src", "render", "sprites.js"), "utf8");
    var hashFn22 = /function paletteHash\(palette\) \{[\s\S]*?\n  \}/.exec(srcSprites22);
    assert.ok(hashFn22 && hashFn22[0].indexOf("palette.baseBody") !== -1,
      "sprites.js paletteHash keys on baseBody (a / b is part of the look)");
    var srcPortraits22 = fs.readFileSync(path.join(rootDir, "src", "render", "portraits.js"), "utf8");
    var sigFn22 = /function lookSignature\(palette\) \{[\s\S]*?\n  \}/.exec(srcPortraits22);
    assert.ok(sigFn22 && sigFn22[0].indexOf("palette.baseBody") !== -1,
      "portraits.js lookSignature mirrors the baseBody key");
    assert.ok(/baseBody: p\.baseBody \|\| "a"/.test(srcSprites22), "resolveHeroPalette defaults baseBody to a");

    // --- the converter (scripts/convert-comfy-sprite.ps1): body targets + layer mode ---
    var conv22 = fs.readFileSync(path.join(rootDir, "scripts", "convert-comfy-sprite.ps1"), "utf8");
    var targetSet22 = /\[ValidateSet\(([^)]*)\)\]\s*\r?\n\s*\[string\]\$Target/.exec(conv22);
    assert.ok(targetSet22, "the converter declares a -Target ValidateSet (gap 8)");
    assert.ok(/"body_a"/.test(targetSet22[1]) && /"body_b"/.test(targetSet22[1]),
      "the -Target ValidateSet lists body_a + body_b");
    ["outfit_a", "outfit_b", "hood_a", "hood_b", "hair_short_a", "hair_short_b", "hair_long_b"].forEach(function (id) {
      assert.ok(targetSet22[1].indexOf('"' + id + '"') !== -1, "the -Target ValidateSet lists the wardrobe layer " + id);
    });
    ["kael", "mirabel", "halvard", "vesper", "gideon", "astrid"].forEach(function (id) {
      assert.strictEqual(targetSet22[1].indexOf('"' + id + '"'), -1,
        "the retired per-hero target " + id + " is gone from the ValidateSet (D113)");
    });
    assert.ok(/\[ValidateSet\([^)]*"layer"[^)]*\)\]\s*\r?\n\s*\[string\]\$Pose/.test(conv22),
      "-Pose accepts layer (gap 9)");
    assert.ok(/\[string\]\$Base = ""/.test(conv22), "the converter takes -Base body_<b>_<pose>");
    assert.ok(/\[ValidateSet\("neutral","kael"/.test(conv22), "the converter takes -Tint (a hero id or neutral)");
    ["#f2dcc4", "#d8b499", "#a98268", "#7d5f4a"].forEach(function (hex) {
      assert.ok(conv22.indexOf(hex) !== -1, "the shared skin ramp " + hex + " is in the converter palette (§3.1)");
    });
    assert.ok(conv22.indexOf('case "body_a":') !== -1 && conv22.indexOf('case "body_b":') !== -1,
      "one palette block serves both bodies");
    assert.ok(conv22.indexOf('"bases", target') !== -1, "body targets write into assets/sprites/bases/<body>/");
    assert.ok(conv22.indexOf('"overlays"') !== -1 && conv22.indexOf('layer + "_" + tail + ".png"') !== -1,
      "layer mode writes assets/sprites/overlays/<layer>_<view>_<stance>_<n>.png");
    assert.ok(conv22.indexOf('"dir_body_" + b + "_"') !== -1 && conv22.indexOf('"body_" + b + "_bust.png"') !== -1,
      "the body file names follow bible §11.1 (dir_body_<b>_* / body_<b>_* / body_<b>_bust.png)");
    assert.strictEqual(conv22.indexOf("dir_hero_"), -1, "no legacy dir_hero_ names left in the converter");

    // --- the two mannequin folders on disk (13 files each, bible §11.1) ---
    var BODY_NAMES22 = [
      "dir_body_<b>_down_0.png", "dir_body_<b>_down_1.png",
      "dir_body_<b>_up_0.png", "dir_body_<b>_up_1.png",
      "dir_body_<b>_right_0.png", "dir_body_<b>_right_1.png",
      "dir_body_<b>_left_0.png", "dir_body_<b>_left_1.png",
      "body_<b>.png", "body_<b>_attack.png", "body_<b>_cast.png", "body_<b>_hit.png", "body_<b>_bust.png"
    ];
    ["a", "b"].forEach(function (b) {
      BODY_NAMES22.forEach(function (n) {
        var rel = "assets/sprites/bases/body_" + b + "/" + n.replace("<b>", b);
        var full = path.join(rootDir, rel);
        assert.ok(fs.existsSync(full), "base body PNG missing: " + rel);
        var buf = fs.readFileSync(full);
        var w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
        var want = /bust/.test(n) ? [90, 90] : /^body_<b>/.test(n) ? [66, 78] : [48, 60];
        assert.ok(w === want[0] && h === want[1],
          rel + " is " + w + "x" + h + " (expected " + want[0] + "x" + want[1] + ")");
      });
    });
    assert.strictEqual(saves.SCHEMA, 4, "S2 tooling: no persisted field changes then (E36/D151 set it to 3, then E38/D169 raised it to 4)");
  })
  .then(function () {
    // G1. E35-L2 renderer core on disk (D123 / D125 / D131 / D140) — the two
    // vendored r147 classic scripts wired into index.html, the Blender mesh
    // script, its exported hero_rig.glb and the embedded assets/models/*.js.
    var htmlG = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    var scriptTagsG = (htmlG.match(/<script[^>]*src=[^>]*>/g) || []).length;
    var linkTagsG = (htmlG.match(/<link[^>]*rel="stylesheet"[^>]*>/g) || []).length;
    var qvG = RPG.VERSION.tag.replace(/^v/, "");
    assert.ok(htmlG.indexOf('<script src="vendor/three.min.js?v=' + qvG + '"></script>') >= 0,
      "index.html must load vendor/three.min.js as a classic script with ?v= (D123 / D131)");
    assert.ok(htmlG.indexOf('<script src="vendor/GLTFLoader.js?v=' + qvG + '"></script>') >= 0,
      "index.html must load vendor/GLTFLoader.js as a classic script with ?v= (D131)");
    assert.ok(htmlG.indexOf("vendor/three.min.js") > htmlG.indexOf("src/version.js") &&
      htmlG.indexOf("vendor/three.min.js") < htmlG.indexOf("vendor/GLTFLoader.js") &&
      htmlG.indexOf("vendor/GLTFLoader.js") < htmlG.indexOf("src/engine/"),
      "three.min.js must come before GLTFLoader.js, both after version.js and before the engine");
    assert.ok(!/<script[^>]+type="module"/.test(htmlG), "index.html must load no ES module — file:// cannot (D123)");
    assert.strictEqual((htmlG.match(/<script\s+src="/g) || []).length, 88,
      "E69 + E35-L4 layer B + E35-L3 + E36 + E3-B + E4 + E5 + E13 + E10b + E52 + E68 + E73 + D215/D219 + E56 + E38 + E39 + E72 + E74 + the top-bar volume control + the E64 faction bars (factionUI.js): index.html carries 88 <script src> tags (73 game scripts incl. the 15 render3d modules — sceneWorld.js + waterMesh.js + world3d.js + world3dRenderer.js joined at L4 layer B / E69, monsterPlaceholders.js + propPlaceholders.js at D215/D219, worldMotion.js at E72 —, the 3 E36 achievements scripts + the 3 E39 quests scripts, the 2 E13 talentTree scripts, runState.js + mapGen.js + caveTables.js + campfire.js + runUI.js + creatorUI.js + idleSync.js + tipUI.js + encounterScaling.js at E73 + the E56 bestiary.js, the E38 recipes.js + crafting.js + craftUI.js, the E74 worldBlocks.js, the audioUI.js volume control, the E64 factionUI.js bars and the 2 vendored r147 files)");
    assert.strictEqual((htmlG.match(/\?v=/g) || []).length, scriptTagsG + linkTagsG, "E69 + E35-L4 layer B + E35-L3 + E36 + E3-B + E4 + E5 + E13 + E10b + E52 + E68 + E73 + D215/D219 + E56 + E38 + E39 + E72 + E74 + the top-bar volume control + the E64 faction bars: index.html carries 88 <script src> tags + styles.css = 89 ?v= spots (D131 / D156)");
    assert.ok(!/<script\s+src="assets\/models\//.test(htmlG),
      "model embeds are lazily injected on first need, never <script> tags in index.html (D125)");
    var pyG = path.join(rootDir, "scripts", "blender", "hero_rig.py");
    assert.ok(fs.existsSync(pyG), "scripts/blender/hero_rig.py must exist (D140 — the mesh is scripted, never hand-sculpted)");
    var pySrc = fs.readFileSync(pyG, "utf8");
    ["HeroRig", "HeroBody", "hand_r", "hand_l", "spine", "head", "hip", "weapon_sword", "shield_round"].forEach(function (tok) {
      assert.ok(pySrc.indexOf(tok) >= 0, "hero_rig.py must declare " + tok + " (D126–D128)");
    });
    var glbG = path.join(rootDir, "assets", "models", "hero_rig.glb");
    assert.ok(fs.existsSync(glbG), "assets/models/hero_rig.glb must exist (run scripts/blender/hero_rig.py headless)");
    var glbBufG = fs.readFileSync(glbG);
    assert.strictEqual(glbBufG.toString("latin1", 0, 4), "glTF", "hero_rig.glb must be a binary glTF (magic glTF)");
    assert.strictEqual(glbBufG.readUInt32LE(4), 2, "hero_rig.glb must be glTF container version 2");
    // D125: the converter reproduces the embedded script byte-for-byte
    var convG = require(path.join(rootDir, "scripts", "convert-3d-model.js"));
    var chkG = convG.convert("assets/models/hero_rig.glb", { check: true });
    assert.ok(chkG.upToDate, "assets/models/hero_rig.js is STALE — rerun node scripts/convert-3d-model.js assets/models/hero_rig.glb");
    assert.strictEqual(chkG.stats.joints, 17, "hero_rig.glb must carry the 17-bone HeroRig armature (D128), got " + chkG.stats.joints);
    assert.strictEqual(chkG.stats.clips.map(function (c) { return c.name; }).join(","), "attack,battle_idle,cast,chop,dodge,downed,fish,hit,idle,mine,parry,walk",
      "hero_rig.glb must carry the 12 clips idle · walk · attack · cast · chop · mine · fish · hit · downed · dodge · parry · battle_idle (bible 14.5)");
    assert.ok(chkG.stats.clips.every(function (c) { return c.interpolation === "STEP" || c.interpolation === "CUBICSPLINE" || c.interpolation === "LINEAR"; }),
      "hero_rig.glb clips must be STEP-, CUBICSPLINE-, or LINEAR-interpolated (bible 14.5)");
    var durG = {};
    chkG.stats.clips.forEach(function (c) { durG[c.name] = c.duration; });
    assert.ok(Math.abs(durG.idle - 1.0) < 0.011 && Math.abs(durG.walk - 0.6) < 0.011 && Math.abs(durG.attack - 0.48) < 0.011 &&
      Math.abs(durG.cast - 0.56) < 0.011 && Math.abs(durG.hit - 0.3) < 0.011 && Math.abs(durG.battle_idle - 1.0) < 0.011,
      "hero_rig.glb clip durations must be idle 1.00 · walk 0.60 · attack 0.48 · cast 0.56 · hit 0.30 · battle_idle 1.00 s, got " + JSON.stringify(durG));
    assert.ok(chkG.stats.tris > 0 && chkG.stats.tris <= 3500,
      "hero_rig.glb tri budget: body 1.5k + the bone-parented gear (bible 14.7), got " + chkG.stats.tris);
    ["HeroBody", "weapon_sword", "shield_round"].forEach(function (m) {
      assert.ok(chkG.stats.meshes.indexOf(m) >= 0, "hero_rig.glb must ship the " + m + " mesh");
    });
    assert.ok(chkG.stats.meshes.filter(function (m) { return /^id_/.test(m); }).length >= 4,
      "hero_rig.glb must ship the bone-parented identity pieces (id_*), got " + chkG.stats.meshes.join(","));
    // scratch models never ship: no _*.glb next to the real ones
    var strayG = fs.readdirSync(path.join(rootDir, "assets", "models")).filter(function (f) { return f.charAt(0) === "_"; });
    assert.strictEqual(strayG.length, 0, "scratch models left in assets/models: " + strayG.join(", "));
  })
  .then(function () {
    // G2. E35-L2 model registry (D125) — headless: the generated embed queues
    // its registration, the registry drains it, decode() hands back the exact
    // .glb bytes, and load() without window.THREE rejects with a clear message.
    loadScript(sandbox, "assets/models/hero_rig.js");
    assert.ok(sandbox.RPG.Render3D && sandbox.RPG.Render3D.ModelRegistry &&
      Array.isArray(sandbox.RPG.Render3D.ModelRegistry.__pending) &&
      sandbox.RPG.Render3D.ModelRegistry.__pending.length === 1,
      "assets/models/hero_rig.js must queue its registration when the registry is not loaded yet");
    loadScript(sandbox, "src/render3d/modelRegistry.js");
    var MR = RPG.Render3D.ModelRegistry;
    assert.ok(MR && typeof MR.load === "function" && typeof MR.register === "function" &&
      typeof MR.decode === "function" && typeof MR.info === "function" && typeof MR.url === "function",
      "src/render3d/modelRegistry.js must export RPG.Render3D.ModelRegistry (D125)");
    assert.strictEqual(MR.has("hero_rig"), true, "the registry must drain the queued hero_rig registration at load");
    var glbPathG = path.join(rootDir, "assets", "models", "hero_rig.glb");
    var glbSizeG = fs.statSync(glbPathG).size;
    var mi = MR.info("hero_rig");
    assert.ok(mi, "info('hero_rig') must return the registration stats");
    assert.strictEqual(mi.bytes, glbSizeG, "the registration must carry the exact .glb byte length");
    assert.strictEqual(mi.joints, 17, "the registration must carry the 17-bone rig (D128)");
    assert.strictEqual(mi.clips.map(function (c) { return c.name; }).join(","), "attack,battle_idle,cast,chop,dodge,downed,fish,hit,idle,mine,parry,walk",
      "the registration must carry the 12 clips (bible 14.5)");
    assert.ok(mi.clips.every(function (c) { return c.interpolation === "STEP" || c.interpolation === "CUBICSPLINE" || c.interpolation === "LINEAR"; }), "the registration clips must be STEP, CUBICSPLINE, or LINEAR");
    var decG = MR.decode(mi.data);
    var glbBufG2 = fs.readFileSync(glbPathG);
    assert.strictEqual(decG.length, glbSizeG, "decode() must return one byte per .glb byte, got " + decG.length);
    assert.strictEqual(String.fromCharCode(decG[0], decG[1], decG[2], decG[3]), "glTF", "decode() must hand back the glTF magic");
    assert.strictEqual(decG[glbSizeG - 1], glbBufG2[glbSizeG - 1], "decode() must reproduce the last .glb byte too");
    assert.strictEqual(MR.url("hero_rig"), "assets/models/hero_rig.js?v=" + RPG.VERSION.tag.replace(/^v/, ""),
      "url() must cache-bust with RPG.VERSION.tag");
    assert.strictEqual(MR.has("goblin"), false, "has() must be false for a model with no mesh yet (D129 → PNG cutout at L3)");
    assert.strictEqual(MR.loaded("hero_rig"), null, "nothing is parsed before load()");
    // no window.THREE in this sandbox → a clear rejection (the materials.js / billboards.js pattern)
    return assert.rejects(MR.load("hero_rig"), /needs window\.THREE \+ THREE\.GLTFLoader/,
      "load() must reject with a clear message when the vendored three.js is not loaded");
  })
  .then(function () {
    // G2b. the full lazy classic-script path, traced (D88): index.html has no
    // model <script> tag, so the first load() must inject one, run it, and hand
    // GLTFLoader.parse() the decoded .glb ArrayBuffer (magic "glTF", exact size).
    var MR2 = RPG.Render3D.ModelRegistry;
    MR2.reset();
    assert.strictEqual(MR2.has("hero_rig"), false, "reset() must forget every registration");
    var seenG = { injected: [], parsed: null };
    sandbox.document = {
      createElement: function (tag) { return { tagName: tag, src: "", async: false }; },
      head: {
        appendChild: function (el) {
          seenG.injected.push(el.src);
          loadScript(sandbox, el.src.split("?")[0]); // what the browser does: load + run the classic script
          el.onload();
        }
      }
    };
    sandbox.THREE = {
      GLTFLoader: function () {
        this.parse = function (data, basePath, onLoad) {
          var view = new Uint8Array(data);
          seenG.parsed = { size: data.byteLength, magic: String.fromCharCode(view[0], view[1], view[2], view[3]), path: basePath };
          onLoad({ scene: { isScene: true }, animations: [{ name: "idle" }] });
        };
      }
    };
    return MR2.load("hero_rig").then(function (mesh) {
      assert.strictEqual(seenG.injected.length, 1, "the first load() must inject exactly one classic <script> (D125)");
      assert.strictEqual(seenG.injected[0], "assets/models/hero_rig.js?v=" + RPG.VERSION.tag.replace(/^v/, ""),
        "the injected tag must point at the embedded model with the same ?v= cache-buster");
      assert.ok(seenG.parsed && seenG.parsed.magic === "glTF" &&
        seenG.parsed.size === fs.statSync(path.join(rootDir, "assets", "models", "hero_rig.glb")).size,
        "GLTFLoader.parse() must receive the decoded .glb ArrayBuffer, got " + JSON.stringify(seenG.parsed));
      assert.ok(mesh && mesh.name === "hero_rig" && mesh.animations.length === 1 && MR2.loaded("hero_rig") === mesh,
        "load() must resolve with the parsed { name, root, animations } and cache it");
      return MR2.load("hero_rig").then(function (again) {
        assert.strictEqual(again, mesh, "a second load() must be served from the cache");
        assert.strictEqual(seenG.injected.length, 1, "the model script must be injected once, then cached");
        delete sandbox.THREE;
        delete sandbox.document;
      });
    });
  })
  .then(function () {
    // G3. E35-L3 battle3d.js (D121-D144) — headless: no window.THREE and no document in this
    // sandbox (G2b deleted both), so this proves the 3D battle renderer loads, exposes the
    // pure layout, keeps the whole Base renderer contract and degrades to the 2D battle canvas.
    ["src/render3d/palette.js", "src/render3d/projection.js", "src/render3d/materials.js",
      "src/render3d/billboards.js", "src/render3d/units.js", "src/render3d/battle3d.js"].forEach(function (f) {
      loadScript(sandbox, f);
    });
    var B3 = RPG.Render3D.Battle3D;
    var BC3 = RPG.Render.BattleCanvasRenderer;
    function sameAx(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
    assert.ok(B3 && typeof B3.create === "function" && typeof B3.Renderer === "function" && B3.layout,
      "src/render3d/battle3d.js must export RPG.Render3D.Battle3D = { Renderer, create, layout }");
    assert.strictEqual(Object.getPrototypeOf(B3.Renderer.prototype), BC3.prototype,
      "the 3D battle renderer must inherit RPG.Render.BattleCanvasRenderer (drop-in, D121)");

    // index.html order: the render3d modules load after battleCanvas.js, battle3d.js last, and
    // no assets/models/*.js is a <script> tag (D125: ModelRegistry injects it on first need).
    var html3 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    var iBc3 = html3.indexOf("src/render/battleCanvas.js");
    var iPal3 = html3.indexOf("src/render3d/palette.js");
    var iUnit3 = html3.indexOf("src/render3d/units.js");
    var iB3 = html3.indexOf("src/render3d/battle3d.js");
    var iMain3 = html3.indexOf("src/main.js");
    assert.ok(iBc3 > 0 && iPal3 > iBc3 && iUnit3 > iPal3 && iB3 > iUnit3 && iMain3 > iB3,
      "index.html must load battleCanvas.js, then the render3d modules (palette < units < battle3d.js), then main.js");
    assert.strictEqual(html3.indexOf('<script src="assets/models/'), -1, "no assets/models/*.js <script> tag may sit in index.html (D125)");
    var mainSrc3 = fs.readFileSync(path.join(rootDir, "src/main.js"), "utf8");
    assert.ok(mainSrc3.indexOf("RPG.Render3D.Battle3D.create(canvas)") !== -1 &&
      mainSrc3.indexOf("new RPG.Render.BattleCanvasRenderer(canvas)") !== -1,
      "main.js must prefer RPG.Render3D.Battle3D.create(canvas) and keep the 2D renderer as the fallback (D130)");

    // the drop-in contract: nothing Base defines may disappear, and the 3D overrides are own props
    var P3 = B3.Renderer.prototype;
    Object.getOwnPropertyNames(BC3.prototype).forEach(function (fn) {
      if (typeof BC3.prototype[fn] === "function") {
        assert.strictEqual(typeof P3[fn], "function", "Battle3D must keep the Base renderer method " + fn);
      }
    });
    ["render", "getUnitPosition", "_drawEnemy", "_drawHero", "_drawDioramaBackdrop", "_drawFlatDebugBackdrop",
      "_drawLightRays", "_drawDioramaForeground", "_syncUnits", "_syncUnit", "_ensurePlate", "_animDelta", "_spotTint"].forEach(function (fn) {
      assert.ok(Object.prototype.hasOwnProperty.call(P3, fn), "battle3d.js must override " + fn);
    });
    var L = B3.layout;
    assert.strictEqual(L.SLAB.cols, 40, "Wide Floor: the battle slab is 40 tiles wide so its far edge runs past BOTH stage edges (D145's 24 only spanned x 119..841; 1 tile = 1 unit, bible 14.1)");
    assert.strictEqual(L.SLAB.rows, 20, "D148: the battle slab is 20 tiles deep (the D145 16 + 4 forward, so the ground runs past the bottom of the frame)");
    assert.strictEqual(L.SLAB.centerZ, 2, "D148: the slab centre sits at z +2 (world z -8..12 — the far edge stays put)");
    assert.strictEqual(L.HERO_SLOTS.length, 5, "5 hero slots (4 party members + the companion monster)");
    assert.strictEqual(L.ENEMY_SLOTS.length, 5, "5 enemy slots");
    assert.strictEqual(L.BOSS_SLOT.length, 2, "the boss takes its own slot");
    assert.strictEqual(L.BODY.hero, 1.55, "D136: the hero rig is 1.55 u tall");
    assert.strictEqual(L.BODY.boss, 1.9, "the boss stands 1.9 u");
    assert.ok(L.BODY.boss > L.BODY.recruitable && L.BODY.recruitable > L.BODY.hero,
      "the scale table reads boss > recruitable > hero");
    assert.ok(sameAx(L.POSE_CLIP, { attack: "attack", cast: "cast", hit: "hit" }),
      "the 2D combat poses map onto the rig clips (bible 14.5); everything else is idle");

    // slotFor — side-aware, clamped to slot 4, boss -> BOSS_SLOT, a missing unit never throws
    assert.ok(sameAx(L.slotFor({ side: "hero", slotIndex: 0 }), L.HERO_SLOTS[0]), "hero slot 0");
    assert.ok(sameAx(L.slotFor({ side: "hero", slotIndex: 99 }), L.HERO_SLOTS[4]), "slotIndex clamps to slot 4");
    assert.ok(sameAx(L.slotFor({ side: "enemy", slotIndex: 2 }), L.ENEMY_SLOTS[2]), "enemy slot 2");
    assert.ok(sameAx(L.slotFor({ side: "enemy", slotIndex: 3, isBoss: true }), L.BOSS_SLOT), "a boss stands at BOSS_SLOT");
    assert.ok(sameAx(L.slotFor(undefined), L.HERO_SLOTS[0]), "slotFor tolerates a missing unit");

    // bodyHeight — the 2D scale table in world units
    assert.strictEqual(L.bodyHeight({ side: "hero" }), 1.55, "hero 1.55 u");
    assert.strictEqual(L.bodyHeight({ side: "hero", isMonster: true }), 1.5, "companion monster 1.5 u");
    assert.strictEqual(L.bodyHeight({ side: "enemy" }), 1.55, "enemy 1.55 u");
    assert.strictEqual(L.bodyHeight({ side: "enemy", isRecruitable: true }), 1.66, "recruitable champion 1.66 u");
    assert.strictEqual(L.bodyHeight({ side: "enemy", isBoss: true }), 1.9, "boss 1.9 u");

    // facingFor — D145 / D146 / D212 / D263 (re-cut v0.8.20-alpha.002): the
    // front-on lens stands behind the party row; the party row sits a step LEFT
    // of centre and the foe rank a step RIGHT, so the two ranks face each other
    // DIAGONALLY — every hero turns toward FOE_FOCUS [1.8, -5.2] (the foe rank's
    // centre, right of stage centre) and every foe mesh turns toward HERO_FOCUS
    // [-0.9, 4.72] (the party's centre, left of stage centre). Backs stay to the
    // lens: the hero fan leans further right the further left the slot sits.
    var Pj3 = RPG.Render3D.Projection, cam3 = Pj3.CAMERAS.battleDiorama;
    var bs3 = Pj3.basis(cam3);
    var facing0 = L.facingFor({ side: "hero", slotIndex: 0 });
    assert.ok(Math.abs(facing0 - Math.atan2(L.FOE_FOCUS[0] - L.HERO_SLOTS[0][0], L.FOE_FOCUS[1] - L.HERO_SLOTS[0][1])) < 1e-9,
      "D145: hero slot 0 turns toward the foe focus, got " + facing0.toFixed(3));
    function offAway3(f3) { return Math.PI - Math.abs(f3); }   // radians off straight-away (-z)
    var off0 = offAway3(facing0), off1 = offAway3(L.facingFor({ side: "hero", slotIndex: 1 })),
      off2 = offAway3(L.facingFor({ side: "hero", slotIndex: 2 })),
      off3 = offAway3(L.facingFor({ side: "hero", slotIndex: 3 })),
      off4 = offAway3(L.facingFor({ side: "hero", slotIndex: 4 }));
    assert.ok(off0 > off1 && off1 > off2 && off2 > off3 && off3 > off4,
      "D263: the hero fan leans right in a monotone staircase (leftmost hero leans most), got " +
      [off0, off1, off2, off3, off4].map(function (v) { return v.toFixed(3); }).join(" > "));
    assert.ok(off0 > 0.45 && off0 < 0.56,
      "D263: the left-most hero leans ~29 deg at the right-hand foe line, got " + off0.toFixed(3) + " rad");
    assert.ok(off4 < 0.05,
      "D263: the right-most hero is nearly square to the lens (only a few deg off straight-away), got " + off4.toFixed(3));
    assert.ok(off2 > 0.2,
      "D263: even the middle hero leans ~15 deg right — the whole rank faces the foes diagonally, got " + off2.toFixed(3));
    // the foe side: every foe mesh turns toward the party's centre (HERO_FOCUS)
    assert.ok(sameAx(L.HERO_FOCUS, [-0.9, 4.72]),
      "D263: HERO_FOCUS is the mean of HERO_SLOTS [-0.9, 4.72], got " + JSON.stringify(L.HERO_FOCUS));
    var ef0 = L.facingFor({ side: "enemy", slotIndex: 0 });
    var ef1 = L.facingFor({ side: "enemy", slotIndex: 1 });
    var ef2 = L.facingFor({ side: "enemy", slotIndex: 2 });
    assert.ok(Math.abs(ef0 - Math.atan2(L.HERO_FOCUS[0] - L.ENEMY_SLOTS[0][0], L.HERO_FOCUS[1] - L.ENEMY_SLOTS[0][1])) < 1e-9,
      "D263: enemy slot 0 turns toward the party focus, got " + ef0.toFixed(3));
    assert.ok(ef0 > ef1 && ef1 > ef2,
      "D263: the foe rank turns left in a staircase toward the party (left foe nearly straight, right foe ~32 deg), got " +
      ef0.toFixed(3) + " > " + ef1.toFixed(3) + " > " + ef2.toFixed(3));
    assert.ok(ef2 < -0.4,
      "D263: the right-hand foe leans ~32 deg to its left at the party, got " + ef2.toFixed(3) + " rad");
    assert.ok(typeof L.facingFor({ side: "enemy", slotIndex: 3, isBoss: true }) === "number",
      "D263: the boss also turns toward the party focus");
    [0, 1, 2, 3, 4].forEach(function (si3) {
      var f3 = L.facingFor({ side: "hero", slotIndex: si3 });
      var faceDot = Math.sin(f3) * bs3.forward[0] + Math.cos(f3) * bs3.forward[2];
      assert.ok(faceDot > 0.25, "D145: hero slot " + si3 + " must face AWAY from the camera (view-forward dot " + faceDot.toFixed(2) + ")");
    });
    assert.strictEqual(L.facingFor({ side: "hero", slotIndex: 2, isMonster: true }), 0, "a companion cutout faces the lens squarely");
    assert.ok(Math.abs(L.facingFor({ side: "enemy", slotIndex: 1 })) > 0.1,
      "D263: a foe no longer stares straight at the lens — it turns toward the party");
    [0, 1, 2].forEach(function (ei3) {
      var fe = L.facingFor({ side: "enemy", slotIndex: ei3 });
      assert.ok(Math.cos(fe) > 0.8, "D263: foe slot " + ei3 + " still fronts the camera side (cos " + Math.cos(fe).toFixed(2) + ")");
    });

    // D212 "Straight Horizon" + D263 "Front Rank": the battle diorama stands
    // FRONT-ON (yaw 0) so the slab's far edge is one dead-straight horizontal
    // line, and D263 sits the lens lower / closer to the party row — pitch 23 ->
    // 20, fov 36 -> 40, distance 16 -> 12.5, target [0, 0.45, 0] -> [0, 0.5, 1.5]
    // (the user's straight-on rear-facing JRPG view, Lufia II style).
    assert.strictEqual(cam3.yawDeg, 0, "D263/D212: the battle diorama stands straight on (yaw 0) — the far edge is a straight horizontal line");
    assert.strictEqual(cam3.pitchDeg, 20, "D263: a 20 deg down-tilt (D212 was 23; inside the 18-25 deg pick)");
    assert.strictEqual(cam3.fovDeg, 40, "D263: fov 40 (D212 was 36; inside the 38-45 deg pick)");
    assert.strictEqual(cam3.distance, 12.5, "D263: the lens stands 12.5 u off the target (D212 was 16 — closer to the party row)");
    assert.ok(sameAx(cam3.target, [0, 0.5, 1.5]),
      "D263: target [0, 0.5, 1.5] aims the lens at the party row, got " + JSON.stringify(cam3.target));
    var camPos3 = Pj3.cameraPosition(cam3);
    assert.ok(camPos3[1] < 5.2 && camPos3[1] > 4.4,
      "D263: the camera sits lower than D212's y 6.70 (now ~4.78), got y " + camPos3[1].toFixed(2));
    var farL3 = Pj3.project([-L.SLAB.cols * 0.5, 0, -8], cam3), farR3 = Pj3.project([L.SLAB.cols * 0.5, 0, -8], cam3);
    assert.ok(Math.abs(farL3.y - farR3.y) < 0.01,
      "D212: the slab's far edge (z -8) must be dead level — both corners at the same screen y, got " +
      farL3.y.toFixed(2) + " vs " + farR3.y.toFixed(2));
    assert.ok(Math.abs(farL3.y - 148.68) < 0.05,
      "D263: the far edge still sits in the upper third at y 148.68, got y " + farL3.y.toFixed(2));
    // Wide Floor (v0.8.15-alpha.009): the slab is 40 tiles wide (half-width 20), so
    // the far edge runs off BOTH sides of the 960 stage — one straight horizon line
    // edge to edge, no slab-side edge or apron step corner in frame.
    assert.ok(farL3.x < 0 && farR3.x > 960,
      "Wide Floor: the far edge runs past BOTH stage edges (x " + farL3.x.toFixed(1) + "…" + farR3.x.toFixed(1) +
      "), got y " + farL3.y.toFixed(2));
    assert.strictEqual(Pj3.CAMERAS.worldDiorama.yawDeg, 0, "D158 amended: the world diorama lens stands straight on (yaw 0)");
    var farDepth3 = -Infinity;
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (cn3) {
      var p3 = [
        cn3[0] * L.SLAB.cols * 0.5 - cam3.target[0],
        -cam3.target[1],
        (L.SLAB.centerZ || 0) + cn3[1] * L.SLAB.rows * 0.5 - cam3.target[2]
      ];
      var fd3 = p3[0] * bs3.forward[0] + p3[1] * bs3.forward[1] + p3[2] * bs3.forward[2];
      if (fd3 > farDepth3) farDepth3 = fd3;
    });
    assert.ok(L.PLATE_BACK > 9 && farDepth3 < L.PLATE_BACK,
      "D145: the backdrop plate (back " + L.PLATE_BACK + ") must sit behind the far slab corner (" + farDepth3.toFixed(2) + ")");

    // D213 amended (v0.8.15-alpha.009 "Wide Floor"): the stepped haze apron is
    // PARKED (`HORIZON.bands` 0) and the far wall — carrying the arena backdrop
    // picture — comes down BELOW the floor's far edge, so the horizon reads as ONE
    // straight line across the stage. Nothing may show black above that line: the
    // wall rises past the frame's top row and the clear tone is the moss -> slate
    // haze mix, never the flat slate.
    var Pal3 = RPG.Render3D.Palette, hz3 = L.HORIZON;
    function lum3(h3) {
      var n3 = parseInt(String(h3).replace("#", ""), 16);
      return ((n3 >> 16) & 255) + ((n3 >> 8) & 255) + (n3 & 255);
    }
    assert.ok(hz3 && hz3.bands === 0 && hz3.steps.length === 4,
      "Wide Floor: no stepped apron bands (HORIZON.bands 0) — the picture meets the floor edge in ONE line");
    var bands3 = L.horizonBands();
    assert.strictEqual(bands3.length, 0, "Wide Floor: horizonBands() returns no apron bands");
    function swayBeam3(sx3, sy3) {
      return {
        yawDeg: cam3.yawDeg, pitchDeg: cam3.pitchDeg, fovDeg: cam3.fovDeg, distance: cam3.distance,
        target: [
          cam3.target[0] + bs3.right[0] * sx3 + bs3.up[0] * sy3,
          cam3.target[1] + bs3.right[1] * sx3 + bs3.up[1] * sy3,
          cam3.target[2] + bs3.right[2] * sx3 + bs3.up[2] * sy3
        ]
      };
    }
    var w3 = L.horizonWall(cam3), fr3 = L.frameAtZ(cam3, w3.z);
    assert.ok(w3.z < -13.8 && w3.z > -15.0,
      "D213/D263: the far wall stands ~14.3 u out (PLATE_BACK 15 along the view ray at ground level from the D263 target), got z " + w3.z.toFixed(2));
    assert.ok(Math.abs(w3.x - (fr3.x0 + fr3.x1) * 0.5) < 1e-6, "D213: the wall is centred on the frame at its own depth");
    assert.ok(w3.width > (fr3.x1 - fr3.x0) && Math.abs(w3.width - (fr3.x1 - fr3.x0) * hz3.wallMargin) < 1e-6,
      "D213: the wall is wallMargin wider than the frame at its plane, got " + w3.width.toFixed(2) +
      " vs frame " + (fr3.x1 - fr3.x0).toFixed(2));
    assert.ok(w3.topY > fr3.topY + 0.1,
      "D213: the wall rises past the frame's top row — no sky gap, nothing black above the line — got wall top " +
      w3.topY.toFixed(2) + " vs frame top " + fr3.topY.toFixed(2));
    assert.ok(w3.bottomY < 0 && w3.height === w3.topY - w3.bottomY,
      "D213: the wall's foot sinks below the ground plane so the picture meets the floor with no gap");
    // Wide Floor: the wall's bottom edge projects BELOW the floor's far edge (screen
    // y) at rest AND at the widest camera sway, so the picture runs right down to
    // the horizon line — no sky band, no apron step, ONE line.
    [[0, 0], [0.47, 0.17], [-0.47, 0.17], [0.47, -0.17], [-0.47, -0.17]].forEach(function (sw3b) {
      var c3b = swayBeam3(sw3b[0], sw3b[1]);
      var edgeB3 = Pj3.project([0, L.SLAB.top, -8], c3b, Pj3.STAGE).y;
      var footB3 = Pj3.project([w3.x, w3.bottomY, w3.z], c3b, Pj3.STAGE).y;
      assert.ok(footB3 > edgeB3 + 1,
        "Wide Floor: at sway " + sw3b[0] + "," + sw3b[1] + " the wall's foot projects BELOW the floor's far edge (foot " +
        footB3.toFixed(1) + " vs edge " + edgeB3.toFixed(1) + ") — one line, no gap");
    });
    assert.ok(Math.abs(w3.repeatY - w3.height / (w3.width / hz3.picAspect)) < 1e-9 && w3.repeatY > 0.3 && w3.repeatY < 0.4,
      "Wide Floor: the wall shows the picture's top slice (repeat.y ~0.34 of the 576 x 294 backdrop, was 0.24 — the deeper foot shows a little more of it), got " + w3.repeatY.toFixed(3));
    var sky3 = L.horizonSky();
    assert.strictEqual(sky3, Pal3.mix(Pal3.COLORS[hz3.base], Pal3.COLORS[hz3.haze], hz3.sky),
      "D213: the clear tone is the moss -> slate haze mix at HORIZON.sky, got " + sky3);
    assert.ok(lum3(sky3) > 60 && sky3 !== Pal3.COLORS.slate,
      "D213: the sky tone is never black and is not the old flat slate, got " + sky3);
    // the builder itself: unlit bands + wall, all flagged noInk; the wall WRITES
    // depth (amended D213) so the far apron bands (to z -20) cannot paint over the
    // picture — they have nothing to test against otherwise
    var b3Src3 = fs.readFileSync(path.join(rootDir, "src", "render3d", "battle3d.js"), "utf8");
    var hzSrc3 = b3Src3.slice(b3Src3.indexOf("prototype._buildHorizon = function"), b3Src3.indexOf("prototype._cam = function"));
    assert.ok(hzSrc3.indexOf("noInk") !== -1 && hzSrc3.indexOf("horizonWall") !== -1 &&
      hzSrc3.indexOf("MeshBasicMaterial") !== -1 && hzSrc3.indexOf("depthWrite: false") === -1,
      "D213: _buildHorizon builds the unlit noInk bands + wall and the wall writes depth");
    assert.ok(b3Src3.indexOf("scene.background = new T.Color(horizonSky())") !== -1,
      "D213: the scene clears to the horizon tone, never the flat slate");
    assert.strictEqual(L.GL_SCALE, 2, "D145: the WebGL pass renders at 2x the 960 x 460 stage (1920 x 920)");
    assert.strictEqual(L.LIGHT_BASE_YAW, 30, "D145: the light rig is turned from its +30 authoring yaw");
    var bo3 = L.blobOffsetFor();
    var rightDot = bo3.offsetX * bs3.right[0] + bo3.offsetZ * bs3.right[2];
    var guX = bs3.up[0], guZ = bs3.up[2], guLen = Math.sqrt(guX * guX + guZ * guZ) || 1;
    guX /= guLen; guZ /= guLen;
    var downDot = -(bo3.offsetX * guX + bo3.offsetZ * guZ);
    assert.ok(rightDot > 0.14 && rightDot < 0.18, "D212: the blob shadow stays 0.16 u to screen-RIGHT under the front-on lens, got " + rightDot.toFixed(3));
    assert.ok(downDot > 0.09 && downDot < 0.13, "D212: and 0.11 u screen-DOWN, got " + downDot.toFixed(3));

    // D263 "Front Rank" (user request 2026-12-19; re-cut v0.8.20-alpha.002 — the
    // party a step LEFT, the foes a step RIGHT, the two ranks facing each other
    // diagonally) — the straight-on rear-facing JRPG view (Lufia II style): the
    // party stands in ONE HORIZONTAL ROW across the lower foreground (backs to
    // the lens, a front / back Z stagger) and the foe rank stands a step right of
    // centre in the mid-upper arena, pulled forward off the far horizon seam.
    assert.ok(sameAx(L.FOE_FOCUS, [1.8, -5.2]), "D263: the foe focus is the centre of the foe rank (shifted right), got " + JSON.stringify(L.FOE_FOCUS));
    assert.ok(sameAx(L.BOSS_SLOT, [1.8, -6.6]), "D263: the boss stands centre-back on the foe rank's centre line, got " + JSON.stringify(L.BOSS_SLOT));
    var gh0 = L.stageGeo({ side: "hero", slotIndex: 0 });
    var gh2 = L.stageGeo({ side: "hero", slotIndex: 2 });
    var gh4 = L.stageGeo({ side: "hero", slotIndex: 4 });
    var ge0 = L.stageGeo({ side: "enemy", slotIndex: 0 });
    var ge1 = L.stageGeo({ side: "enemy", slotIndex: 1 });
    var ge2 = L.stageGeo({ side: "enemy", slotIndex: 2 });
    var ge4 = L.stageGeo({ side: "enemy", slotIndex: 4 });
    assert.ok(gh0.x > 240 && gh0.x < 280 && gh4.x > 560 && gh4.x < 620,
      "D263: the party row sits a step LEFT of centre (x 256..589), got " + gh0.x.toFixed(0) + ".." + gh4.x.toFixed(0));
    assert.ok(Math.abs((gh0.x + gh4.x) / 2 - 422.5) < 1.5 && Math.abs(gh2.x - 422) < 2,
      "D263: the party row mid sits ~57 px left of stage centre (422.5), got " + ((gh0.x + gh4.x) / 2).toFixed(1) + " / mid " + gh2.x.toFixed(1));
    assert.ok(gh0.y > 300 && gh4.y < 400,
      "D263: hero feet sit in the lower foreground (y 326..344), got " + gh0.y.toFixed(0) + ".." + gh4.y.toFixed(0));
    assert.ok(gh0.h > 85 && gh0.h < 110, "D263: the heroes read large in the foreground (~93-98 px), got " + gh0.h.toFixed(0));
    var heroZ3 = L.HERO_SLOTS.map(function (s) { return s[1]; });
    assert.ok(heroZ3[0] < heroZ3[1] && heroZ3[1] > heroZ3[2] && heroZ3[2] < heroZ3[3] && heroZ3[3] > heroZ3[4],
      "D263: the party row carries a front / back Z stagger (even slots near, odd slots a step back), got " + JSON.stringify(heroZ3));
    assert.ok(ge1.x > 525 && ge1.x < 550,
      "D263: the centre foe slot (index 1) sits a step RIGHT of stage centre (x 539), got x " + ge1.x.toFixed(0));
    assert.ok(Math.abs((ge0.x + ge2.x) / 2 - ge1.x) < 5,
      "D263: a three-foe row reads symmetric about its own centre, got x " + ge0.x.toFixed(0) + " / " + ge1.x.toFixed(0) + " / " + ge2.x.toFixed(0));
    assert.ok(ge2.x - ge1.x > 100 && ge1.x - ge0.x > 100,
      "D263: foe slots sit > 100 px apart so the 96 px nameplates never overlap, got " + (ge1.x - ge0.x).toFixed(0) + " / " + (ge2.x - ge1.x).toFixed(0));
    assert.ok(ge0.y > 148.68 + 10 && ge4.y > 148.68 + 10,
      "D263: the foe rank is pulled forward of the far horizon seam (feet y 166..174), got " + ge0.y.toFixed(0) + " / " + ge4.y.toFixed(0));
    assert.ok(Math.max(ge0.y, ge1.y, ge2.y, ge4.y) < Math.min(gh0.y, gh4.y) - 100,
      "D263: the whole foe rank sits clear above the party row, got foe y " + ge0.y.toFixed(0) + ".." + ge4.y.toFixed(0) +
      " vs hero y " + gh0.y.toFixed(0) + ".." + gh4.y.toFixed(0));
    assert.ok(gh0.h > 1.5 * ge0.h, "D263: the foreground heroes read bigger than the mid-ground foes, got " + gh0.h.toFixed(0) + " vs " + ge0.h.toFixed(0));
    var bossGe3 = L.stageGeo({ side: "enemy", slotIndex: 1, isBoss: true });
    assert.ok(Math.abs(bossGe3.x - 536) < 4 && bossGe3.y - bossGe3.h > 80 && bossGe3.y - bossGe3.h < 115,
      "D263: the boss stands centre-back on the foe line, its head clear of the top strip (head y " + (bossGe3.y - bossGe3.h).toFixed(0) + ", x " + bossGe3.x.toFixed(0) + ")");
    // the diagonal: the party row mid (left) and the foe row mid (right) are
    // both offset from stage centre, on opposite sides — no longer a symmetric
    // centre line
    assert.ok((gh0.x + gh4.x) / 2 < 480 - 40 && ge1.x > 480 + 40,
      "D263: the two ranks are offset on opposite sides of stage centre (party " + ((gh0.x + gh4.x) / 2).toFixed(0) + " left, foes " + ge1.x.toFixed(0) + " right)");

    // D148 — the ground is ATTACHED to the bottom of the frame: at the shoulder
    // lens the old z +8 front edge crossed the stage bottom-right (x 242 ->
    // y 330 at screen x 959) and left a dark void under the table. The slab now
    // runs to z +12 — assert the bottom row unprojects ONTO the slab, the widest
    // camera sway included, and the near edge itself projects below the stage.
    var slabFront3 = (L.SLAB.centerZ || 0) + L.SLAB.rows * 0.5;
    var slabBack3 = (L.SLAB.centerZ || 0) - L.SLAB.rows * 0.5;
    var slabHalfW3 = L.SLAB.cols * 0.5;
    assert.ok(slabBack3 === -8, "D148: the far edge stays at z -8 (the backdrop plate clearance is unchanged), got " + slabBack3);
    function bottomRowCovered(camB3, label3) {
      var worstZ3 = -Infinity, worstX3 = 0;
      for (var px3 = 0; px3 <= 951; px3 += 10) {
        var g3 = Pj3.unprojectGround(px3, 460, camB3, Pj3.STAGE, 0);
        assert.ok(g3, "D148 " + label3 + ": bottom-row pixel x " + px3 + " must land on the ground plane");
        worstZ3 = Math.max(worstZ3, g3[2]);
        worstX3 = Math.max(worstX3, Math.abs(g3[0]));
      }
      assert.ok(worstZ3 < slabFront3,
        "D148 " + label3 + ": the bottom row is on the slab (max z " + worstZ3.toFixed(2) + " < front edge z " + slabFront3 + ")");
      assert.ok(worstX3 < slabHalfW3,
        "D148 " + label3 + ": the bottom row stays inside the slab width (max |x| " + worstX3.toFixed(2) + " < " + slabHalfW3 + ")");
    }
    function frontEdgeYAtScreenX(camB3, sx3) {
      var a3 = Pj3.project([-slabHalfW3, 0, slabFront3], camB3);
      var b3 = Pj3.project([slabHalfW3, 0, slabFront3], camB3);
      return a3.y + (b3.y - a3.y) * (sx3 - a3.x) / (b3.x - a3.x);
    }
    bottomRowCovered(cam3, "unswayed");
    assert.ok(frontEdgeYAtScreenX(cam3, 959) > 500,
      "D148: the slab's front edge projects below the stage at the right-hand screen edge (y " +
      frontEdgeYAtScreenX(cam3, 959).toFixed(0) + " > 500) — no near edge is visible at the bottom");
    // the widest camera sway (D145 _syncCamera: +-0.47 u right, +-0.17 u up on the target)
    [[0.47, 0.17], [0.47, -0.17], [-0.47, 0.17], [-0.47, -0.17]].forEach(function (sw3) {
      var swayCam3 = {
        yawDeg: cam3.yawDeg, pitchDeg: cam3.pitchDeg, fovDeg: cam3.fovDeg, distance: cam3.distance,
        target: [
          cam3.target[0] + bs3.right[0] * sw3[0] + bs3.up[0] * sw3[1],
          cam3.target[1] + bs3.right[1] * sw3[0] + bs3.up[1] * sw3[1],
          cam3.target[2] + bs3.right[2] * sw3[0] + bs3.up[2] * sw3[1]
        ]
      };
      bottomRowCovered(swayCam3, "sway " + sw3[0] + "," + sw3[1]);
      assert.ok(frontEdgeYAtScreenX(swayCam3, 959) > 500,
        "D148: even at sway " + sw3[0] + "," + sw3[1] + " the front edge stays off the bottom of the stage (y " +
        frontEdgeYAtScreenX(swayCam3, 959).toFixed(0) + " > 500)");
      // Wide Floor: the 40-wide slab's far edge stays off BOTH stage edges at the
      // widest sway too — the horizon is one straight line edge to edge.
      var swL3 = Pj3.project([-slabHalfW3, 0, slabBack3], swayCam3), swR3 = Pj3.project([slabHalfW3, 0, slabBack3], swayCam3);
      assert.ok(swL3.x < 0 && swR3.x > 960,
        "Wide Floor: the far edge stays past BOTH stage edges at sway " + sw3[0] + "," + sw3[1] + " (x " +
        swL3.x.toFixed(1) + "…" + swR3.x.toFixed(1) + ")");
    });
    // the checker is world-anchored: the old 16-row tiles keep their colour, i.e.
    // the row index at the old z -8..8 span is unchanged by the centreZ shift
    assert.ok(Math.abs(Math.floor(-8 - L.SLAB.centerZ + L.SLAB.rows * 0.5) - 0) < 1e-9,
      "D148: the tile row index at z -8 is still 0 (world-anchored checker, existing tiles keep their colour)");

    // cutoutKeys (D129) — the shipped PNG via SPRITE_OVERRIDES; view "back" tries _back first
    assert.ok(sameAx(L.cutoutKeys({ spriteKey: "goblin" }), ["goblin"]), "a foe cutout keys on its spriteKey");
    assert.ok(sameAx(L.cutoutKeys({ spriteKey: "goblin", view: "back" }), ["goblin_back", "goblin"]), "the back view tries _back first");
    assert.ok(sameAx(L.cutoutKeys({}), []), "no spriteKey -> no cutout, no throw");

    // heroIdentity / heroGear read heroes.js (D127/D128) so the scene can never drift from data
    assert.strictEqual(L.heroIdentity("kael"), "id_hood", "kael wears the hood (palette.hood)");
    assert.strictEqual(L.heroIdentity("mirabel"), "id_hair_long", "mirabel is the staff mage -> long hair");
    assert.strictEqual(L.heroIdentity("halvard"), "id_helm", "halvard is the heavy blade -> helm");
    assert.strictEqual(L.heroIdentity("astrid"), "id_horned", "astrid is the spear knight -> horned helm");
    assert.strictEqual(L.heroIdentity("gideon"), "id_hood", "gideon's palette.hood wins over the archer rule");
    var gK3 = L.heroGear("kael"), gL3 = L.heroGear("mirabel"), gT3 = L.heroGear("halvard"), gB3 = L.heroGear("astrid");
    assert.strictEqual(gK3.weapon, "weapon_sword", "kael (sword_shield) gets weapon_sword");
    assert.strictEqual(gK3.shield, "shield_round", "kael (sword_shield) gets shield_round");
    assert.strictEqual(gL3.weapon, "wp_staff", "mirabel (staff_mage) gets wp_staff");
    assert.ok(!gL3.shield, "mirabel (staff_mage) carries no shield");
    assert.strictEqual(gT3.weapon, "wp_greatsword", "halvard (heavy_blade) gets wp_greatsword");
    assert.ok(!gT3.shield, "halvard (heavy_blade) carries no shield");
    assert.strictEqual(gB3.weapon, "wp_spear", "astrid (spear_knight) gets wp_spear");
    assert.strictEqual(gB3.shield, "shield_round", "astrid (spear_knight) gets shield_round");

    // stageGeo — every slot lands ON the 960 x 460 stage and the hero line stands in front
    for (var si3 = 0; si3 < 5; si3++) {
      var gh3 = L.stageGeo({ side: "hero", slotIndex: si3 });
      var ge3 = L.stageGeo({ side: "enemy", slotIndex: si3 });
      [gh3, ge3].forEach(function (g) {
        assert.ok(g.x > 0 && g.x < 960 && g.y > 0 && g.y < 460, "slot off-stage: " + JSON.stringify(g));
        assert.ok(g.h >= 20 && g.w > 0, "stageGeo must clamp the on-screen height (>= 20 px) and keep an aspect");
      });
      assert.ok(gh3.y > ge3.y, "hero slot " + si3 + " must stand below enemy slot " + si3 + " on the stage, got " + gh3.y + " vs " + ge3.y);
    }
    assert.ok(L.stageGeo({ side: "enemy", slotIndex: 0, isBoss: true }).h > L.stageGeo({ side: "enemy", slotIndex: 0 }).h,
      "the 1.9 u boss reads taller on the stage than a 1.55 u foe");

    // D145 ("A Wider Field") — the battle frame: left party column, right command
    // dock, desktop-only media query (phones + the short landscape rule untouched)
    // and main.js sizing the stage backing store to the measured frame width.
    var cssSrc3 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(cssSrc3.indexOf("D145 — \"A WIDER FIELD\"") !== -1 &&
      cssSrc3.indexOf("@media (min-width: 821px) and (min-height: 620px)") !== -1 &&
      cssSrc3.indexOf("#app-shell.mode-battle .party-strip") !== -1 &&
      cssSrc3.indexOf("#app-shell.mode-battle .bottom-dock") !== -1 &&
      cssSrc3.indexOf("#app-shell.mode-battle .turn-bar") !== -1,
      "D145: styles.css must carry the desktop-only battle-frame block (left cards, right dock, top-right turn bar)");
    assert.ok(mainSrc3.indexOf("GameApp.prototype._syncStageScale") !== -1 &&
      mainSrc3.indexOf("_syncStageScale()") !== -1 &&
      mainSrc3.indexOf("getBoundingClientRect") !== -1,
      "D145: main.js must measure the battle frame and sync the stage backing-store scale to it");

    // T087 — the battle turn-order strip moves to the TOP-RIGHT of .stage-wrap
    // (top: 12px; right: 12px; left: auto;) so it clears the left party cards and
    // the top-left achievement toasts (.banner-stack keeps top: 12px; left: 12px;).
    var tb87 = cssSrc3.slice(cssSrc3.indexOf("#app-shell.mode-battle .turn-bar"));
    assert.ok(/top:\s*12px;\s*right:\s*12px;\s*left:\s*auto;/.test(tb87),
      "T087: #app-shell.mode-battle .turn-bar is anchored top-right (top 12 / right 12 / left auto)");
    var bs87 = cssSrc3.slice(cssSrc3.indexOf(".banner-stack"));
    assert.ok(/\.banner-stack\s*\{\s*position:\s*absolute;\s*top:\s*12px;\s*left:\s*12px;/.test(bs87),
      "T087: .banner-stack stays top-left inside .stage-wrap (top 12 / left 12)");

    // D146 — the bottom-centre command bar (CSS only, no DOM change): the dock
    // becomes a pass-through layer, the 1st panel (Command) centres bottom in a
    // 3 x 2 grid, the 2nd panel (Combat Log) keeps the right edge.
    assert.ok(cssSrc3.indexOf("D146 — \"OVER THE SHOULDER\"") !== -1 &&
      cssSrc3.indexOf("#app-shell.mode-battle .bottom-dock > .panel:first-child") !== -1 &&
      cssSrc3.indexOf("#app-shell.mode-battle .bottom-dock .cmd-grid") !== -1 &&
      cssSrc3.indexOf("grid-template-columns: repeat(3, minmax(0, 1fr))") !== -1 &&
      cssSrc3.indexOf("#app-shell.mode-battle .bottom-dock > .panel:last-child") !== -1,
      "D146: styles.css must carry the bottom-centre command bar (3 x 2 grid) with the log on the right");
    var dockCss = cssSrc3.slice(cssSrc3.indexOf("D146 — \"OVER THE SHOULDER\""));
    assert.ok(/bottom-dock\s*\{[^}]*inset:\s*0;[^}]*pointer-events:\s*none;/.test(dockCss),
      "D146: #bottom-dock must be a pass-through layer over the frame (inset 0 + pointer-events: none)");
    assert.ok(dockCss.indexOf("transform: translateX(-50%)") !== -1,
      "D146: the command panel is centred with translateX(-50%)");
    assert.ok(dockCss.indexOf("grid-column: auto") !== -1,
      "D146: CATCH / RECRUIT drop their span 2 so every command is one cell of the 3 x 2 grid");
    // CSS only: the dock still holds exactly two panels in index.html (Command, then Log)
    var dockHtml = html3.slice(html3.indexOf("id=\"bottom-dock\""), html3.indexOf("id=\"combat-footer\""));
    assert.strictEqual((dockHtml.match(/class="panel"/g) || []).length, 2,
      "D146: #bottom-dock must still hold exactly two .panel children (no DOM change)");

    // D147 — the action banner shrunk: 12 px type in a >= 320 px, 30 px tall box
    // (was 17 px / 560 / 42 — ~26 px text on a 1440 px frame since D145)
    var bcSrc3 = fs.readFileSync(path.join(rootDir, "src", "render", "battleCanvas.js"), "utf8");
    var ban3 = bcSrc3.slice(bcSrc3.indexOf("prototype._drawBanner = function"));
    // Ticket 17 (2026-12-22): the banner keeps the D147 12 px scale, now in the bundled Cinzel face.
    assert.ok(ban3.indexOf("ctx.font = BANNER_FONT") !== -1, "Ticket 17: the action banner sets in the bundled Cinzel face (BANNER_FONT)");
    assert.ok(bcSrc3.indexOf('var BANNER_FONT = "600 12px Cinzel, "') !== -1, "Ticket 17: BANNER_FONT is the 12 px Cinzel gothic face (was 700 12px Georgia)");
    assert.ok(ban3.indexOf("letterSpacing") !== -1, "Ticket 17: the banner carries 0.04em tracking where the canvas supports letterSpacing");
    assert.ok(/var h = 30;/.test(ban3), "D147: the action banner box is 30 px tall (was 42)");
    assert.ok(ban3.indexOf("Math.max(320,") !== -1, "D147: the action banner min width is 320 (was 560)");
    assert.ok(ban3.indexOf("Math.ceil(textW) + 36") !== -1, "D147: and its text padding is 36 (was 48)");
  })
  .then(function () {
    // G3b. E35-L3 fallback trace (D88/D129): a headless boot (no window.THREE, no WebGL) must
    // keep the shipped 2D battle canvas drawing — the renderer constructs, warns once, and
    // every override really delegates to Base while ready === false.
    var B3b = RPG.Render3D.Battle3D;
    var BC3b = RPG.Render.BattleCanvasRenderer;
    var warns3 = [];
    var realWarn3 = sandbox.console.warn;
    sandbox.console.warn = function () { warns3.push(Array.prototype.join.call(arguments, " ")); };
    var r3b;
    try {
      r3b = B3b.create({
        style: {}, width: 0, height: 0,
        getContext: function () { return { save: function () {}, restore: function () {} }; }
      });
    } finally {
      sandbox.console.warn = realWarn3;
    }
    assert.strictEqual(r3b.ready, false, "without window.THREE the 3D renderer must mark itself not ready");
    assert.ok(r3b instanceof BC3b, "the 3D renderer is still a BattleCanvasRenderer (drop-in, D121)");
    assert.ok(warns3.some(function (w) { return w.indexOf("staying on the 2D battle canvas") !== -1; }),
      "a headless boot must warn once that it stays on the 2D battle canvas, got " + JSON.stringify(warns3));

    // every gated override hands the call to the 2D Base while not ready
    ["_drawDioramaBackdrop", "_drawFlatDebugBackdrop", "_drawLightRays", "_drawDioramaForeground",
      "_drawEnemy", "_drawHero"].forEach(function (fn) {
      var baseFn = BC3b.prototype[fn];
      var hit = 0;
      BC3b.prototype[fn] = function () { hit++; return "base:" + fn; };
      var out;
      try { out = r3b[fn]({}, {}, {}, false); } finally { BC3b.prototype[fn] = baseFn; }
      assert.strictEqual(hit, 1, "ready=false: " + fn + " must delegate to the 2D Base (D129 spirit)");
      assert.strictEqual(out, "base:" + fn, "ready=false: " + fn + " must return the Base result");
    });
    var gpBase3 = BC3b.prototype.getUnitPosition;
    BC3b.prototype.getUnitPosition = function () { return "base:pos"; };
    try {
      assert.strictEqual(r3b.getUnitPosition({}, "x"), "base:pos", "ready=false: getUnitPosition falls back to the 2D anchor");
    } finally {
      BC3b.prototype.getUnitPosition = gpBase3;
    }
  })
  .then(function () {
    // G3c. E35-L3 anchor trace (D88): with the scene "ready" (forced: the pure projection needs
    // no WebGL) the 2D HUD anchors come from the SAME projection the meshes use — the hit-test
    // rect rides the projected anchor and _drawEnemy / _drawHero no longer blit a sprite.
    var B3c = RPG.Render3D.Battle3D;
    var L3 = B3c.layout;
    var quiet3c = sandbox.console.warn; sandbox.console.warn = function () {};   // the forced-ready boot stays quiet
    var r3c = B3c.create({
      style: {}, width: 0, height: 0,
      getContext: function () { return { save: function () {}, restore: function () {} }; }
    });
    sandbox.console.warn = quiet3c;
    r3c.ready = true;
    r3c.renderMode = "diorama";
    r3c.time = 1.25;
    var foe3 = { id: "e_smoke", side: "enemy", slotIndex: 1, name: "Goblin", alive: true, hp: 12, maxHp: 30,
      weaknesses: ["fire"], statuses: { poison: 1 } };
    var eng3 = { getUnit: function (id) { return id === "e_smoke" ? foe3 : null; },
      getActiveUnit: function () { return null; }, activeUnitId: null, phase: "idle" };
    var g3 = L3.stageGeo(foe3);
    var pos3 = r3c.getUnitPosition(eng3, "e_smoke");
    assert.ok(pos3 && Math.abs(pos3.x - g3.x) < 1e-6 && Math.abs(pos3.y - (g3.y - g3.h * 0.5)) < 1e-6,
      "getUnitPosition must return the projected body centre of the 3D slot, got " + JSON.stringify(pos3));
    assert.strictEqual(r3c.getUnitPosition(eng3, "nobody"), null, "an unknown unit id returns null");

    var drew3 = [];
    var ctx3 = new Proxy({}, {
      get: function (t, p) {
        if (p === "measureText") return function (s) { return { width: String(s).length * 9 }; };
        return function () { drew3.push(String(p)); };
      },
      set: function () { return true; }
    });
    r3c._drawEnemy(ctx3, eng3, foe3, false);
    var rect3 = r3c._lastUnitRects.e_smoke;
    assert.ok(rect3, "_drawEnemy must register the enemy hit-test rect");
    var bob3 = Math.sin(1.25 * 2.8 + 1) * 2.4;   // the 2D enemy bob (Base _animDelta number)
    assert.ok(Math.abs((rect3.x + rect3.w / 2) - g3.x) < 1e-6,
      "the enemy hitbox must be centred on the projected anchor x, got " + (rect3.x + rect3.w / 2) + " vs " + g3.x);
    assert.ok(Math.abs(rect3.y - (g3.y - g3.h * 0.5 + bob3 - g3.h / 2 - 18)) < 1e-6 &&
      Math.abs(rect3.h - (g3.h + 48)) < 1e-6,
      "the enemy hitbox must ride the 2D bob delta on the projected anchor y, got top " + rect3.y);
    assert.strictEqual(drew3.indexOf("drawImage"), -1,
      "the 3D frame owns the sprites: _drawEnemy must not blit a sprite any more (D121)");
    assert.ok(drew3.indexOf("fillText") !== -1 && drew3.indexOf("strokeRect") !== -1 && drew3.indexOf("fillRect") !== -1,
      "the 2D HUD stays on top: nameplate text + HP bar + status pills");
    assert.strictEqual(r3c.getUnitAtPoint(rect3.x + rect3.w / 2, rect3.y + rect3.h / 2), "e_smoke",
      "a tap on the projected anchor must pick the foe through the inherited hit-test");

    var hro3 = { id: "h_smoke", side: "hero", slotIndex: 0, name: "Kael", alive: true, hp: 40, maxHp: 40,
      guarding: true, statuses: {} };
    var eng4 = { getUnit: function (id) { return id === "h_smoke" ? hro3 : null; }, activeUnitId: null, phase: "idle" };
    drew3.length = 0;
    r3c._drawHero(ctx3, eng4, hro3, false);
    var g4 = L3.stageGeo(hro3);
    var rect4 = r3c._lastUnitRects.h_smoke;
    assert.ok(rect4 && Math.abs((rect4.x + rect4.w / 2) - g4.x) < 1e-6 &&
      Math.abs((rect4.y + rect4.h / 2) - (g4.y - g4.h * 0.5)) < 1e-6,
      "the hero hitbox must be centred on the projected hero anchor");
    assert.ok(drew3.indexOf("drawImage") === -1 && drew3.indexOf("arc") !== -1,
      "_drawHero keeps the guard bubble (arc) and draws no sprite — the mesh is the hero now");
  })

  .then(function () {
    // G4a/b. HUD pass (v0.7.15-alpha.005) + the SFX bible (docs-only) — D112 / D88.
    // docs/SFX_BIBLE.md — manifest rows == the live RECIPES keys (§1)
    var sfxBible = fs.readFileSync(path.join(rootDir, "docs", "SFX_BIBLE.md"), "utf8");
    var listedKeys = [];
    var rowRe = /^\|\s*`([a-z_]+)`\s*\|\s*R[1-8]\s*\|/gm;
    var m4;
    while ((m4 = rowRe.exec(sfxBible)) !== null) listedKeys.push(m4[1]);
    var sfxRecipes = RPG.Engine.Sfx.RECIPES;
    var aliases4 = ["hit_physical", "crit"];
    var liveKeys = Object.keys(sfxRecipes).filter(function (k) { return aliases4.indexOf(k) === -1; });
    assert.strictEqual(listedKeys.length, 33, "SFX_BIBLE §1 must list 33 live keys, got " + listedKeys.length);
    listedKeys.forEach(function (k) {
      assert.ok(sfxRecipes[k], "SFX_BIBLE lists '" + k + "' but src/engine/sfx.js has no such recipe");
    });
    liveKeys.forEach(function (k) {
      assert.ok(listedKeys.indexOf(k) !== -1, "live sfx.js key '" + k + "' is missing from SFX_BIBLE §1");
    });
    assert.ok(sfxBible.indexOf("69 files") !== -1, "SFX_BIBLE §10 must carry the 69-file total");
    // the slashing rule — every slashing weapon sound is a 3-variation set (§0.3 · R1 · §10)
    assert.ok(sfxBible.indexOf("Slashing rule") !== -1 && sfxBible.indexOf("3-variation") !== -1,
      "SFX_BIBLE §0.3 must state the slashing-weapon 3-variation rule");
    ["swing_bladed_v1.ogg", "hit_flesh_bladed_v1.ogg", "hit_armor_bladed_v1.ogg"].forEach(function (f) {
      assert.ok(sfxBible.indexOf(f) !== -1, "SFX_BIBLE R1 sheet must list the 3-variation set for " + f);
    });
    ["swing_bladed", "hit_flesh_bladed", "hit_armor_bladed", "crit_gore"].forEach(function (k) {
      assert.ok(new RegExp("`" + k + "`[^\\n]*_v3\\.ogg").test(sfxBible),
        "SFX_BIBLE must show a _v3.ogg variation for the slashing key " + k);
    });
    // §12 BGM track sheet — the 10 planned music loops (planned keys, E19 S2 music.js)
    ["bgm_overworld", "bgm_town", "bgm_tavern", "bgm_dungeon", "bgm_cathedral",
      "bgm_battle_1", "bgm_battle_2", "bgm_battle_3", "bgm_battle_4", "bgm_victory_bed"].forEach(function (k) {
      assert.ok(new RegExp("\\|\\s*`" + k + "`\\s*\\|\\s*`" + k + "\\.ogg`").test(sfxBible),
        "SFX_BIBLE §12 must list the BGM track " + k + " with its " + k + ".ogg file");
    });
    ["### 12.2 ROUND M1", "### 12.3 ROUND M2", "### 12.4 ROUND M3", "### 12.5 BGM"].forEach(function (h) {
      assert.ok(sfxBible.indexOf(h) !== -1, "SFX_BIBLE must have the music chapter heading: " + h);
    });
    assert.ok(sfxBible.indexOf("assets/audio/bgm/") !== -1, "SFX_BIBLE §12 must name the BGM folder");
    assert.ok(sfxBible.indexOf("**10 tracks**") !== -1, "SFX_BIBLE §12.5 must carry the 10-track BGM total");
    assert.ok(/seamless loop/i.test(sfxBible), "SFX_BIBLE §12 must state the BGM seamless-loop rule");
    ["ROUND R1", "ROUND R2", "ROUND R3", "ROUND R4", "ROUND R5", "ROUND R6", "ROUND R7", "ROUND R8"].forEach(function (r) {
      assert.ok(sfxBible.indexOf(r) !== -1, "SFX_BIBLE must have a chapter for " + r);
    });
    assert.ok(fs.readFileSync(path.join(rootDir, "docs", "ASSET_BIBLE.md"), "utf8").indexOf("docs/SFX_BIBLE.md") !== -1,
      "ASSET_BIBLE §0 must point at docs/SFX_BIBLE.md");
    assert.ok(fs.readFileSync(path.join(rootDir, "README.md"), "utf8").indexOf("docs/SFX_BIBLE.md") !== -1,
      "README docs list must name docs/SFX_BIBLE.md");

    // item 6 — pure enemyPlateLayout(): non-overlapping plates, inside the stage
    var BCR4 = RPG.Render.BattleCanvasRenderer;
    assert.strictEqual(typeof BCR4.enemyPlateLayout, "function", "enemyPlateLayout must be exported (static)");
    var band4 = BCR4.enemyPlateLayout([
      { id: "a", x: 600, y: 100, nameW: 90, barW: 96 },
      { id: "b", x: 606, y: 102, nameW: 90, barW: 96 },
      { id: "c", x: 950, y: 101, nameW: 90, barW: 96 }
    ], { width: 960 });
    assert.strictEqual(band4.length, 3, "one layout entry per foe");
    assert.strictEqual(band4.map(function (e) { return e.id; }).join(","), "a,b,c", "layout keeps the input order");
    var sorted4 = band4.slice().sort(function (p, q) { return p.nameX - q.nameX; });
    for (var bi4 = 1; bi4 < sorted4.length; bi4++) {
      var left4 = sorted4[bi4 - 1], right4 = sorted4[bi4];
      var gap4 = (right4.nameX - right4.w / 2) - (left4.nameX + left4.w / 2);
      assert.ok(gap4 >= 6 - 1e-9, "same-band plates must keep a >= 6 px gap, got " + gap4.toFixed(2));
    }
    band4.forEach(function (e) {
      assert.ok(e.nameX - e.w / 2 >= 8 - 1e-9 && e.nameX + e.w / 2 <= 960 - 8 + 1e-9,
        "plate '" + e.id + "' must stay inside the stage, got x " + e.nameX.toFixed(1));
      assert.strictEqual(e.barX, Math.round(e.nameX - e.barW / 2), "the HP bar is centred under the name");
    });
    // different rows (y far apart) may share an x — no forced spread
    var rows4 = BCR4.enemyPlateLayout([
      { id: "top", x: 400, y: 60, nameW: 80, barW: 96 },
      { id: "bottom", x: 400, y: 300, nameW: 80, barW: 96 }
    ], { width: 960 });
    assert.ok(Math.abs(rows4[0].nameX - rows4[1].nameX) < 1e-9, "plates on different rows are not pushed apart");
    assert.strictEqual(BCR4.enemyPlateWidth({ isBoss: false }), 96, "item 7: normal foe bar is 96 px (was 114)");
    assert.strictEqual(BCR4.enemyPlateWidth({ isBoss: true }), 112, "item 7: boss bar is 112 px (was 140)");

    // items 5 / 7 / 10 — both _drawEnemy copies: no odds badges, no WK line, 11 px sans name
    var bcSrc4 = fs.readFileSync(path.join(rootDir, "src", "render", "battleCanvas.js"), "utf8");
    var b3Src4 = fs.readFileSync(path.join(rootDir, "src", "render3d", "battle3d.js"), "utf8");
    [bcSrc4, b3Src4].forEach(function (src, idx) {
      var tag = idx === 0 ? "battleCanvas.js" : "battle3d.js";
      assert.ok(src.indexOf("★ CATCH ") === -1 && src.indexOf("★ RECRUIT ") === -1,
        tag + ": item 5 — the on-field ★ CATCH % / ★ RECRUIT % badges must be gone");
      assert.ok(src.indexOf('"WK: "') === -1, tag + ": item 10 — the WK: line must be gone");
      assert.ok(src.indexOf("17px Georgia, 'Times New Roman'") === -1,
        tag + ": item 7 — the 17 px serif enemy name is gone");
    });
    assert.ok(bcSrc4.indexOf("700 11px 'Segoe UI', system-ui, sans-serif") !== -1,
      "item 7 — the enemy name is 11 px bold sans");
    assert.ok(bcSrc4.indexOf("_enemyPlateMap") !== -1 && b3Src4.indexOf("_enemyPlateMap") !== -1,
      "item 6 — both _drawEnemy copies read the shared enemyPlateLayout map");
  })

  .then(function () {
    // G4c/d/e. HUD pass — game size, monster info window, CSS block.
    // G4c. item 3 — ViewMode gameSize round-trip + the --combat-bar-h token (headless ok)
    var VM4 = RPG.UI.ViewMode;
    assert.strictEqual(VM4.BAR_TOKEN, "--combat-bar-h", "ViewMode publishes the measured bar as --combat-bar-h");
    assert.strictEqual(typeof VM4.measureBar, "function", "ViewMode.measureBar exists (real #main-bar height)");
    assert.strictEqual(VM4.normalizeSize("junk"), "normal", "a junk gameSize falls back to normal");
    assert.strictEqual(VM4.setGameSize("small"), "small", "setGameSize('small') sticks");
    assert.strictEqual(VM4.getGameSize(), "small", "getGameSize reads the choice back");
    assert.strictEqual(VM4.isSmall(), true, "isSmall() follows gameSize");
    assert.strictEqual(VM4.toggleGameSize(), "normal", "toggleGameSize flips small -> normal");
    assert.strictEqual(VM4.isSmall(), false, "isSmall() false after flipping back");

    // G4d. item 11 — monster info window: card content + registration + triggers
    // battleUI.js is not in coreScripts (its constructor needs the DOM); the module itself
    // is DOM-free at load time, so it loads here for the prototype-only card test.
    if (!RPG.UI.BattleUI) loadScript(sandbox, "src/ui/battleUI.js");
    var ui4 = Object.create(RPG.UI.BattleUI.prototype);
    var card4 = ui4._unitInfoHtml({
      name: "Blighted Carrion", level: 3, hp: 40, maxHp: 95,
      weaknesses: ["fire"], resistances: ["ice"], skills: ["enemy_acid_spit"], monsterId: "blighted_carrion"
    });
    assert.ok(card4.indexOf("Blighted Carrion") !== -1 && card4.indexOf("Lv 3") !== -1,
      "the info card shows the unit name + level");
    assert.ok(card4.indexOf("Weak to") !== -1 && card4.indexOf("Strong vs") !== -1,
      "the info card lists weaknesses and strengths");
    assert.ok(card4.indexOf("40/95") !== -1, "the info card shows the HP bar value");
    var skillName4 = RPG.Data.SKILLS.enemy_acid_spit ? RPG.Data.SKILLS.enemy_acid_spit.name : "acid";
    assert.ok(card4.indexOf(skillName4) !== -1, "the info card lists the unit's abilities (" + skillName4 + ")");
    var buiSrc4 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(buiSrc4.indexOf("this.isUnitInfoOpen() ||") !== -1,
      "the monster info window is registered in isAnyModalOpen() (the fight pauses)");
    assert.ok(buiSrc4.indexOf("BattleUI.prototype.openUnitInfo") !== -1, "BattleUI.openUnitInfo exists");
    assert.ok(buiSrc4.indexOf('id="btn-unit-info-x"') !== -1 && buiSrc4.indexOf('id="btn-unit-info-close"') !== -1,
      "the info window has an X (top-right) and a Close button");
    assert.ok(buiSrc4.indexOf('id="dev-toggle-game-size"') !== -1,
      "item 3: Dev Tools carries the Graphics section (game size)");
    var mainSrc4 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(mainSrc4.indexOf("openUnitInfo(uid)") !== -1 && mainSrc4.indexOf("LONG_PRESS_MS") !== -1,
      "right-click + touch long-press open the monster info window (main.js)");

    // G4e. CSS — the append-only HUD pass block (items 1, 2, 3, 4, 8, 9, 11)
    var css4 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    var hud4 = css4.slice(css4.indexOf("HUD PASS (v0.7.15-alpha.005)"));
    assert.ok(hud4.length > 500, "styles.css must carry the HUD pass block");
    assert.ok(hud4.indexOf("max-height: none;") !== -1 && hud4.indexOf("#app-shell.mode-battle .combat-bar-handle") !== -1,
      "item 1: the combat menu is always expanded, the ▾ Menu tab is hidden");
    assert.ok(hud4.indexOf("--combat-bar-h") !== -1, "item 1: the frame sizes from the measured --combat-bar-h");
    assert.ok(hud4.indexOf("#app-shell.mode-world {") !== -1 && hud4.indexOf("#app-shell.mode-world #battle-canvas") !== -1,
      "item 2: the overworld shares the battle frame width");
    assert.ok(/#app-shell\.is-small \{\s*--b-frame-scale: 0\.85;/.test(css4),
      "item 3: .is-small scales the frame to 85%");
    assert.ok(hud4.indexOf(".turn-strip .turn-pill.is-hero") !== -1 && hud4.indexOf(".turn-strip .turn-pill.is-active") !== -1,
      "item 4: the turn-order pills are restyled (steel-blue / crimson / brass active)");
    assert.ok(hud4.indexOf("grid-template-areas:") !== -1 && hud4.indexOf('"attack magic catch"') !== -1 &&
      hud4.indexOf('"defend ip    flee"') !== -1 && hud4.indexOf('{ grid-area: flee; }') !== -1,
      "item 9: the command grid is 2 x 2 + a Catch / Flee side column by grid areas (DOM unchanged)");
    assert.ok(/\.cmd-btn\.is-catch-btn \{\s*background: var\(--surface-2\);/.test(hud4),
      "item 8: the Catch button is a neutral command now");
    assert.ok(hud4.indexOf(".unit-info-x") !== -1, "item 11: the info window's X is styled");
  })
  .then(function () {
    // G5. E35-L3 bug 2 + bug 3 (D156) — the packed battle textures + the ★ CATCH fix.
    // Over file:// a plain <img> taints the WebGL texture, so the monster / Wayay
    // cutouts and the 3 arena backdrops ship as embedded base64 data files
    // (assets/textures/<name>.js, one classic <script> per picture, the D125 route).
    // Trace (D88): the generated files carry the exact PNG bytes, TextureStore
    // injects the classic script on first need, non-packed urls resolve null (the
    // plain-Image fallback), and the CSS fix widens the Catch / Flee side column.
    var emb5 = require(path.join(rootDir, "scripts", "embed-textures.js"));
    var chk5 = emb5.check();
    assert.ok(chk5.upToDate, "assets/textures/*.js STALE (" + chk5.stale.join(", ") + ") — run node scripts/embed-textures.js");
    assert.ok(chk5.count >= 13, "the pack set covers every monster cutout + its back view + the 3 arena backdrops, got " + chk5.count);
    var packed5 = emb5.manifest().map(function (e) { return e.name + ".js"; }).sort();
    var onDisk5 = fs.readdirSync(path.join(rootDir, "assets", "textures")).sort();
    assert.strictEqual(onDisk5.join(","), packed5.join(","),
      "assets/textures must hold exactly the packed pictures: " + packed5.join(", "));
    ["enemy_slime", "mon_wayay", "battle_meadow", "battle_cavern", "battle_shrine"].forEach(function (n) {
      assert.ok(packed5.indexOf(n + ".js") >= 0, "the pack set must include " + n + " (D156)");
    });

    var sb5 = createSandbox();
    loadScript(sb5, "src/version.js");
    loadScript(sb5, "src/render/spriteAssets.js");
    // a picture loaded BEFORE the store queues itself (the modelRegistry shape, D125)
    loadScript(sb5, "assets/textures/enemy_slime.js");
    assert.ok(sb5.RPG.Render3D && Array.isArray(sb5.RPG.Render3D.TextureStore.__pending) &&
      sb5.RPG.Render3D.TextureStore.__pending.length === 1,
      "assets/textures/enemy_slime.js must queue its registration when TextureStore is not loaded yet");
    loadScript(sb5, "src/render3d/textures.js");
    var TS = sb5.RPG.Render3D.TextureStore;
    ["register", "has", "names", "info", "keyOf", "packedNames", "isPacked", "dataUrl", "url", "load", "reset"].forEach(function (fn) {
      assert.strictEqual(typeof TS[fn], "function", "TextureStore." + fn + " must exist (D156)");
    });
    assert.strictEqual(TS.has("enemy_slime"), true, "the store must drain the queued registration at load");
    var png5 = fs.readFileSync(path.join(rootDir, "assets", "sprites", "monsters", "enemy_slime.png"));
    var inf5 = TS.info("enemy_slime");
    assert.strictEqual(inf5.bytes, png5.length, "the embedded byte count must equal the PNG on disk");
    assert.strictEqual(Buffer.from(inf5.data, "base64").equals(png5), true,
      "the embedded base64 must decode to the exact PNG bytes (no re-encode)");
    assert.strictEqual(inf5.width, png5.readUInt32BE(16), "the embedded width must equal the PNG IHDR width");
    assert.strictEqual(TS.dataUrl("enemy_slime").indexOf("data:image/png;base64,iVBORw0KGgo"), 0,
      "dataUrl must be a PNG data: URL (the file://-safe texture source)");
    assert.strictEqual(TS.keyOf("assets/sprites/monsters/enemy_slime.png"), "enemy_slime",
      "keyOf maps a SPRITE_OVERRIDES url to its packed name");
    assert.strictEqual(TS.keyOf("assets/sprites/backdrops/battle_meadow.png"), "battle_meadow",
      "keyOf maps a backdrop url to its packed name");
    assert.strictEqual(TS.isPacked("battle_shrine"), true, "the arena plates are packed");
    assert.strictEqual(TS.isPacked("enemy_slime_back"), true, "the companion back-view cutouts are packed");
    assert.strictEqual(TS.isPacked("hero_kael"), false, "a hero picture is never packed — the plain Image path loads it");
    assert.strictEqual(Object.keys(TS.packedNames()).length, chk5.count,
      "the runtime pack set (SpriteAssets) must equal the embedded files on disk");
    assert.strictEqual(TS.isPacked("tex_grass_moss"), true, "grass_moss surface texture packed");
    assert.strictEqual(TS.isPacked("tex_forest_leaflet"), true, "forest_leaflet surface texture packed");
    assert.strictEqual(TS.isPacked("tex_plaza_slab"), true, "plaza_slab surface texture packed");
    assert.strictEqual(TS.isPacked("tex_quay_wetstone"), true, "quay_wetstone surface texture packed");

    // T63 (v0.8.44-alpha.001): merged ground groups tiles by surface kind (not
    // colour hex) so every mesh gets the right tileable map, repeats the map by
    // the group span, keeps the tile colour hex, and the async data-URL image
    // re-marks the THREE texture once it loads (needsUpdate on onload)
    var w3dSrc5 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3d.js"), "utf8");
    assert.ok(w3dSrc5.indexOf("var bySurface = {};") !== -1 &&
      w3dSrc5.indexOf("(bySurface[surfKey] = bySurface[surfKey] || []).push(t);") !== -1,
      "T63: world3d merged ground groups tiles by surface kind");
    assert.ok(w3dSrc5.indexOf("repeatU: 1, repeatV: 1") !== -1,
      "T63/T69: the merged ground material maps the surface texture once per tile (groundMesh.js per-tile 0..1 UVs)");
    assert.ok(w3dSrc5.indexOf("group[0] && group[0].color != null ? group[0].color : Pal.COLORS.meadow") !== -1,
      "T63: the merged ground keeps a real tile colour hex (never the clay fallback)");
    assert.ok(w3dSrc5.indexOf("colorMode: \"multiply\"") !== -1,
      "T74: merged ground uses colorMode \"multiply\" so tile colour is not squared with the surface map (no black ground)");
    var matSrc5 = fs.readFileSync(path.join(rootDir, "src", "render3d", "materials.js"), "utf8");
    assert.ok(matSrc5.indexOf("img.onload = function () { tex.needsUpdate = true; };") !== -1,
      "T63: surfaceTexture re-marks the texture once the data-URL image decodes (async needsUpdate)");
    assert.strictEqual(TS.url("battle_meadow"), "assets/textures/battle_meadow.js?v=" + RPG.VERSION.tag.replace(/^v/, ""),
      "the injected script carries the same ?v= cache-buster as index.html");

    // T100 (v0.8.64): surface texture filtering switched from NearestFilter to
    // linear so the painted 512x512 terrain reads smooth, while the toon
    // gradient DataTextures (the 6-step cel band ramp) stay on NearestFilter.
    assert.ok(matSrc5.indexOf("mat.map.magFilter = T.LinearFilter;") !== -1,
      "T100: makeToonMaterial sets LinearFilter on the surface map (magFilter)");
    assert.ok(matSrc5.indexOf("mat.map.minFilter = T.LinearMipmapLinearFilter;") !== -1,
      "T100: makeToonMaterial sets LinearMipmapLinearFilter on the surface map (minFilter)");
    assert.ok(matSrc5.indexOf("mat.map.generateMipmaps = true;") !== -1,
      "T100: makeToonMaterial enables mipmaps on the surface map");
    assert.ok(matSrc5.indexOf("tex.magFilter = T.LinearFilter;") !== -1 &&
      matSrc5.indexOf("tex.minFilter = T.LinearMipmapLinearFilter;") !== -1 &&
      matSrc5.indexOf("tex.generateMipmaps = true;") !== -1,
      "T100: surfaceTexture builds its THREE.Texture with LinearFilter + LinearMipmapLinearFilter + mipmaps");
    // the cel-shading DataTexture ramp must NOT follow the linear migration
    assert.ok(matSrc5.indexOf("tex.magFilter = T.NearestFilter;") !== -1 &&
      matSrc5.indexOf("tex.minFilter = T.NearestFilter;") !== -1 &&
      matSrc5.indexOf("tex.generateMipmaps = false;") !== -1,
      "T100: the toonGradient DataTextures stay on NearestFilter with no mipmaps (crisp cel bands)");

    // T55-B (v0.8.53): the black-ground chain fixed at every link —
    // (1) colorMode "multiply" reaches groundMesh as the OPTIONS object (arg 2),
    // (2) groundMesh reads opts.colorMode with a desc fallback,
    // (3) makeToonMaterial uses a WHITE base when a surface map is present,
    // (4) the generator PRNG normalises to 0..1 (not 0..65535 — the flat-texture
    //     regression), and the four surface PNGs actually carry value noise.
    assert.ok(w3dSrc5.indexOf("}, { colorMode: \"multiply\" })") !== -1,
      "T55-B: world3d passes colorMode \"multiply\" in the groundMesh OPTIONS object (2nd arg)");
    var gmSrc5 = fs.readFileSync(path.join(rootDir, "src", "render3d", "groundMesh.js"), "utf8");
    assert.ok(gmSrc5.indexOf("(o.colorMode || desc.colorMode) === \"multiply\"") !== -1,
      "T55-B: groundMesh reads colorMode from opts with a desc fallback");
    assert.ok(matSrc5.indexOf("o.map ? (o.mapColor || \"#ffffff\")") !== -1,
      "T55-B: makeToonMaterial uses a white base colour when a surface map is present (map carries the albedo)");
    var genSrc5 = fs.readFileSync(path.join(rootDir, "scripts", "gen-surface-textures.js"), "utf8");
    assert.ok(genSrc5.indexOf("return (s >>> 8) / 16777216;") !== -1,
      "T55-B: the generator LCG PRNG normalises to 0..1 — (s >>> 8) / 16777216, never / 256");
    // decode each surface PNG master: valid zlib IDAT (inflate throws on a
    // corrupt stream) + a real luminance range (>30) — a flat single-colour
    // image reproduces as a featureless (and near-black) ground
    function surfaceLumaRange(rel) {
      var buf = fs.readFileSync(path.join(rootDir, rel));
      assert.strictEqual(buf.readUInt32BE(16), 512, rel + " must be 512 px wide");
      assert.strictEqual(buf.readUInt32BE(20), 512, rel + " must be 512 px tall");
      var idat = [], i = 8;
      while (i + 8 <= buf.length) {
        var len = buf.readUInt32BE(i), type = buf.toString("ascii", i + 4, i + 8);
        if (type === "IDAT") idat.push(buf.slice(i + 8, i + 8 + len));
        i += 12 + len;
        if (type === "IEND") break;
      }
      var raw = zlib.inflateSync(Buffer.concat(idat));   // throws on bad zlib/CRC
      assert.strictEqual(raw.length, 512 * (1 + 512 * 4),
        rel + " inflated scanline length must match 512 RGBA rows with filter bytes");
      var lumMin = 255, lumMax = 0, firstR = raw[1], flat = true;
      for (var y = 0; y < 512; y++) {
        var off = y * (1 + 512 * 4) + 1;
        for (var x = 0; x < 512; x++, off += 4) {
          var lum = 0.2126 * raw[off] + 0.7152 * raw[off + 1] + 0.0722 * raw[off + 2];
          if (lum < lumMin) lumMin = lum;
          if (lum > lumMax) lumMax = lum;
          if (raw[off] !== firstR) flat = false;
        }
      }
      assert.strictEqual(flat, false, rel + " pixels must not all be identical (the flat-texture bug)");
      assert.ok(lumMax - lumMin > 30,
        rel + " must carry real value-noise luminance variation (range " + Math.round(lumMin) + ".." + Math.round(lumMax) + ")");
    }
    ["tex_grass_moss", "tex_forest_leaflet", "tex_plaza_slab", "tex_quay_wetstone"].forEach(function (n) {
      surfaceLumaRange("assets/surfaces/" + n + ".png");
    });

    // the lazy classic-script trace (D88): a fake document that really runs the
    // injected file, so the effect is proven — one <script> per picture, cached.
    var injected5 = [];
    sb5.document = {
      createElement: function (tag) { return { tagName: tag, src: "", async: false }; },
      head: {
        appendChild: function (el) {
          injected5.push(el.src);
          try {
            loadScript(sb5, el.src.split("?")[0]);
            if (el.onload) el.onload();
          } catch (e) {
            if (el.onerror) el.onerror(e); else throw e;
          }
        }
      }
    };
    return Promise.resolve()
      .then(function () { return TS.load("assets/sprites/monsters/hero_kael.png"); })
      .then(function (u) {
        assert.strictEqual(u, null, "a url that is not a packed picture resolves null — the plain Image loads the PNG");
        assert.strictEqual(injected5.length, 0, "nothing is injected for a non-packed picture");
        return TS.load("assets/sprites/backdrops/battle_meadow.png");
      })
      .then(function (u) {
        assert.strictEqual(injected5.length, 1, "the first load of a packed picture injects exactly one classic <script> (D125 / D156)");
        assert.strictEqual(injected5[0], "assets/textures/battle_meadow.js?v=" + RPG.VERSION.tag.replace(/^v/, ""),
          "the injected script must be the embedded texture file with the ?v= cache-buster");
        assert.ok(u && u.indexOf("data:image/png;base64,iVBORw0KGgo") === 0, "load() must resolve the packed data: URL");
        assert.strictEqual(u, TS.dataUrl("battle_meadow"), "the resolved URL is the registered data URL");
        assert.strictEqual(TS.has("battle_meadow"), true, "the injected file must have registered the backdrop plate");
        return TS.load("assets/sprites/backdrops/battle_meadow.png");
      })
      .then(function (u2) {
        assert.strictEqual(injected5.length, 1, "a second load of the same picture is cached — no second <script>");
        assert.strictEqual(u2, TS.dataUrl("battle_meadow"), "the cached load resolves the same data URL");
        return TS.load("assets/sprites/monsters/enemy_slime.png");
      })
      .then(function (u3) {
        assert.strictEqual(u3, TS.dataUrl("enemy_slime"), "a picture registered at boot resolves without any injection");
        assert.strictEqual(injected5.length, 1, "an already-registered picture injects nothing");
        delete sb5.document;      // no DOM: the store must never reject, it resolves null
        TS.reset();
        assert.strictEqual(TS.has("enemy_slime"), false, "reset() forgets the registry");
        return TS.load("assets/sprites/monsters/enemy_slime.png");
      })
      .then(function (u4) {
        assert.strictEqual(u4, null, "without a DOM load() resolves null (never rejects) — the caller keeps the plain PNG");
        assert.strictEqual(TS.load(null) instanceof Promise || typeof TS.load(null).then === "function", true, "load() always returns a promise");

        // source tie-in: the 3D pass asks the store first, the PNG is the fallback (D156)
        var bbSrc5 = fs.readFileSync(path.join(rootDir, "src", "render3d", "billboards.js"), "utf8");
        assert.ok(bbSrc5.indexOf("RPG.Render3D.TextureStore") !== -1 && bbSrc5.indexOf("TS.load(url)") !== -1,
          "billboards.loadTexture must consult RPG.Render3D.TextureStore before the plain Image (D156)");
        assert.ok(bbSrc5.indexOf("dataUrl || url") !== -1, "a packed data URL wins; the PNG url is the fallback");
        assert.strictEqual(bbSrc5.indexOf("TextureLoader"), -1, "billboards must keep using no THREE.TextureLoader (file:// safe)");
        var b3Src5 = fs.readFileSync(path.join(rootDir, "src", "render3d", "battle3d.js"), "utf8");
        assert.strictEqual((b3Src5.match(/BB\.loadTexture\(url\)/g) || []).length, 2,
          "battle3d must load the backdrop plate AND the unit cutouts through BB.loadTexture (the D156 path)");
        var html5 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
        var qv5 = RPG.VERSION.tag.replace(/^v/, "");
        assert.ok(html5.indexOf('<script src="src/render3d/textures.js?v=' + qv5 + '"></script>') !== -1,
          "index.html must load src/render3d/textures.js with ?v= (D156)");
        assert.ok(html5.indexOf("src/render3d/textures.js") < html5.indexOf("src/render3d/billboards.js"),
          "textures.js must load before billboards.js");
        assert.strictEqual(html5.indexOf('<script src="assets/textures/'), -1,
          "the packed pictures are lazily injected, never <script> tags in index.html (D125 route)");
        var bld5 = fs.readFileSync(path.join(rootDir, "scripts", "build-standalone.js"), "utf8");
        assert.ok(bld5.indexOf('path.join(root, "assets", "textures")') !== -1 &&
          bld5.indexOf("data-texture=") !== -1 && bld5.indexOf("textures inlined") !== -1,
          "build-standalone.js must inline every assets/textures/*.js (data-texture) — a single dist/ file cannot inject them");

        // bug 3 — the ★ CATCH label no longer clips under the [C] badge (CSS only)
        var css5 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
        var fix5 = css5.slice(css5.indexOf("BATTLE SCREEN FIXES (D156, E35-L3)"));
        assert.ok(fix5.length > 300, "styles.css must carry the D156 battle-screen fixes block");
        assert.ok(fix5.indexOf("grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 118px;") !== -1,
          "bug 3: the Catch / Flee side column is wide enough for the label + the 18 px badge");
        assert.ok(fix5.indexOf('cmd-btn[data-cmd="catch"]') !== -1 && fix5.indexOf("padding: 5px 26px 5px 24px;") !== -1,
          "bug 3: the Catch / Flee buttons keep a 26 px right inset so the label stops before the badge");
        assert.ok(fix5.indexOf("@media (min-width: 821px) and (min-height: 620px)") !== -1,
          "bug 3: the fix rides the same desktop-frame gate as D145 / D146");
      });
  })

  // 22. E36 — "Trophies of Alefia" (D151–D154): the 16-goal table, the durable running totals
  //     (SAVE_SCHEMA 3), the unlock trace, the skill-tree point total and the Trophies window.
  .then(function () {
    var Achv22 = RPG.Engine.Achievements;
    var Data22 = RPG.Data.ACHIEVEMENTS;
    var Party22 = RPG.Engine.Party;
    // E4/E5 (D151 scan): the table grew from 16 to 20 with the four Phenomenon goals
    // (rift_walker, deep_descent, azure_hoard, phenomenon_champion); E10b added two more
    // (field_notes, sharp_eye) on the new counters; E38 added four more (first_spark, tempered,
    // whetted_twice, hearthkeeper); E39 added two more (ledger_opened, ledger_closed).
    assert.ok(Array.isArray(Data22) && Data22.length === 41, "E36/D151 + E4/E5 + E10b + E52 + E57 + E53 + E68 + E64 + E56 + E38 + E39: the list is 41 goals (16 + 4 Phenomenon + 2 Creator + 3 Field-Kit/campfire + 2 affinity + 3 Read the Tell + 1 Canonical Clock + 2 conviction ladders + 2 Earned Clarity + 4 Forge & Hearth + 2 Lantern Warden Ledger), got " + (Data22 && Data22.length));
    var ids22 = Data22.map(function (r) { return r.id; });
    assert.strictEqual(ids22.filter(function (id, i) { return ids22.indexOf(id) === i; }).length, 41, "E36: every achievement id is unique");
    var knownStats22 = ["kills", "catches", "steps", "playtime", "goldEarned", "chestsOpened", "species", "areas", "gearOwned", "heroLevel", "skillMax",
      "phenomenonFloors", "phenomenonFloor", "phenomenonBlue", "phenomenonBest", "heroesCreated",
      "revives", "campfires", "flawlessFloors", "weakHits", "absorbSeen",
      "staggers", "heaviesBroken", "companionWeakHits", "idlePayouts", "factionTierMax", "factionTiersEqual",
      "weakDiscovered", "weakRevealed", "crafted", "gearUpgrades", "gearMaxLevel", "recipesCrafted", "questsDone"];
    Data22.forEach(function (r) {
      assert.ok(r.id && r.name && r.description && r.glyph, "E36: row " + r.id + " has an id, name, description and text glyph");
      assert.ok(knownStats22.indexOf(r.statKey) !== -1, "E36: row " + r.id + " reads a known stat key (" + r.statKey + ")");
      assert.ok(Achv22.targetFor(r) > 0, "E36: row " + r.id + " has a positive target");
    });
    assert.strictEqual(Data22.filter(function (r) { return r.secret; }).length, 7, "E36/D152 + E4/E5 + E52 + E57 + E53: 7 secret goals (2 original + azure_hoard + phenomenon_champion + campfire_embers + the_devourer + broke_the_tell)");
    assert.strictEqual(Achv22.total(), 41, "E36 + E4/E5 + E10b + E52 + E57 + E53 + E68 + E64 + E56 + E38 + E39: total() reports 41 rows");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E36/D151: SAVE_SCHEMA is 4 (E38/D169: temper level; stats + achievements joined the envelope)");
    var explorerRow22 = Data22.filter(function (r) { return r.id === "alefia_explorer"; })[0];
    assert.strictEqual(Achv22.targetFor(explorerRow22), 1 + Object.keys(RPG.Data.INSTANCES).length,
      "E36: Alefia Explorer is data-driven — overworld + every shipped instance");

    // defaults + defensive normalize: a new game starts empty (D154); junk rehydrates to zeros.
    var fresh22 = Party22.createInitialPartyState();
    assert.ok(fresh22.stats && fresh22.achievements && fresh22.achievements.length === 0, "E36/D154: a new party starts with empty stats + an empty list");
    assert.strictEqual(fresh22.stats.kills, 0, "E36: kills start at 0");
    assert.strictEqual(Achv22.points(fresh22), 0, "E36: a new game holds 0 skill-tree points");
    assert.strictEqual(Achv22.collect(fresh22, null).length, 0,
      "E36: a brand-new party unlocks no trophy for free (the starting 17-piece loadout stays below the gear goal)");
    // well_equipped is reachable: the vendor stock is unlimited and a repeat buy appends a new
    // instance, so the inventory grows past the 21 gear types up to the 25-piece target.
    var gearLen22 = fresh22.inventory.length;
    Party22.addGearToInventory(fresh22, "viper_dagger");
    Party22.addGearToInventory(fresh22, "viper_dagger");
    assert.strictEqual(fresh22.inventory.length, gearLen22 + 2,
      "E36: a repeat gear buy appends a second instance (the 25-piece goal is reachable)");
    assert.strictEqual(Achv22.valueFor("gearOwned", fresh22), gearLen22 + 2,
      "E36: gearOwned follows the grown inventory");
    var junk22 = Achv22.normalizeStats({ kills: -5, catches: "x", steps: 12, speciesKilled: { a: true, b: false }, areasVisited: ["overworld:", "overworld:", 7] });
    assert.strictEqual(junk22.kills, 0, "E36: a negative counter clamps to 0");
    assert.strictEqual(junk22.catches, 0, "E36: a non-numeric counter defaults to 0");
    assert.strictEqual(junk22.steps, 12, "E36: a good counter survives normalize");
    assert.strictEqual(JSON.stringify(Object.keys(junk22.speciesKilled)), JSON.stringify(["a"]), "E36: only truthy species map to true");
    assert.strictEqual(JSON.stringify(junk22.areasVisited), JSON.stringify(["overworld:"]), "E36: areas are de-duplicated and strings only");
    assert.strictEqual(Achv22.normalizeStats(null).playtime, 0, "E36: a missing stats object defaults to zeros");
    assert.strictEqual(JSON.stringify(Achv22.normalizeUnlocked(["first_blood", "nope", "first_blood"])), JSON.stringify(["first_blood"]), "E36: unknown / duplicate trophy ids are dropped");
    assert.strictEqual(Achv22.valueFor("goldEarned", null), 0, "E36: valueFor tolerates a null party");

    // bump: adds to one counter, ignores junk amounts and unknown keys.
    Achv22.bump(fresh22, "playtime", 30);
    Achv22.bump(fresh22, "playtime", -10);
    Achv22.bump(fresh22, "playtime", "abc");
    Achv22.bump(fresh22, "bogus", 5);
    assert.strictEqual(fresh22.stats.playtime, 30, "E36: bump adds non-negative amounts only and ignores unknown keys");

    // gold: addGold feeds the lifetime counter, spending never lowers it, 1 trophy = 1 point (D150).
    var goldParty22 = Party22.createInitialPartyState();
    Party22.addGold(goldParty22, 1000);
    assert.strictEqual(goldParty22.stats.goldEarned, 1000, "E36/D151: addGold feeds the lifetime gold-earned counter");
    Party22.spendGold(goldParty22, 500);
    assert.strictEqual(goldParty22.stats.goldEarned, 1000, "E36: spending gold never lowers the earned counter");
    var freshUnlocks22 = Achv22.collect(goldParty22, null).map(function (r) { return r.id; });
    assert.strictEqual(freshUnlocks22.join(","), "coin_purse", "E36: 1,000 gold earned unlocks Coin Purse (and not the 10,000 goal)");
    assert.strictEqual(Achv22.collect(goldParty22, null).length, 0, "E36: collect() is idempotent — an unlocked trophy is never returned twice");
    assert.strictEqual(Achv22.points(goldParty22), 1, "E36/D150/D151: 1 unlocked trophy = 1 skill-tree point");
    assert.strictEqual(Achv22.points(null), 0, "E36: points(null) is 0, never a throw");

    // derived values: hero level, gear count, highest life-skill level (meta.lifeSkills).
    goldParty22.roster.kael.level = 10;
    assert.strictEqual(Achv22.valueFor("heroLevel", goldParty22), 10, "E36: heroLevel reads the highest roster level");
    assert.strictEqual(Achv22.valueFor("gearOwned", goldParty22), goldParty22.inventory.length, "E36: gearOwned counts the inventory");
    var meta22 = { lifeSkills: RPG.Data.LIFE_SKILLS.createInitial(goldParty22) };
    var heroKey22 = Object.keys(meta22.lifeSkills)[0];
    var skillKey22 = Object.keys(meta22.lifeSkills[heroKey22])[0];
    RPG.Engine.LifeSkills.setLevel(meta22.lifeSkills, heroKey22, skillKey22, 5);
    assert.strictEqual(Achv22.valueFor("skillMax", goldParty22, meta22), 5, "E36: skillMax reads the highest life-skill level from meta.lifeSkills");
    var fresh2_22 = Achv22.collect(goldParty22, meta22).map(function (r) { return r.id; });
    assert.ok(fresh2_22.indexOf("seasoned") !== -1 && fresh2_22.indexOf("master_gatherer") !== -1,
      "E36: a level-10 hero + a level-5 life skill unlock Seasoned and Master Gatherer");

    // snapshot + secret masking: the Trophies window's view model (D152).
    goldParty22.stats.playtime = 125;
    var snap22 = Achv22.snapshot(goldParty22, meta22);
    assert.strictEqual(snap22.rows.length, 41, "E36 + E4/E5 + E10b + E52 + E57 + E53 + E68 + E64 + E56 + E38 + E39: snapshot lists every row (41)");
    assert.strictEqual(snap22.points, Achv22.points(goldParty22), "E36: snapshot points = unlocked count");
    var coinRow22 = snap22.rows.filter(function (r) { return r.id === "coin_purse"; })[0];
    assert.strictEqual(coinRow22.unlocked, true, "E36: an unlocked row is flagged");
    assert.strictEqual(coinRow22.pct, 100, "E36: an unlocked row shows a full bar");
    assert.strictEqual(coinRow22.hidden, false, "E36: an unlocked row is never hidden");
    var playRow22 = snap22.rows.filter(function (r) { return r.id === "dedicated"; })[0];
    assert.strictEqual(playRow22.hidden, true, "E36/D152: a locked secret row stays hidden");
    assert.strictEqual(playRow22.shownValue, 2, "E36: playtime is shown in whole minutes (125 s -> 2)");
    assert.strictEqual(playRow22.shownTarget, 60, "E36: the playtime bar target is 60 minutes (3,600 s)");
    assert.strictEqual(playRow22.pct, 3, "E36: the playtime bar takes the raw 125 / 3,600 percentage");

    // battle victory trace: the engine itself bumps kills + species on a won fight.
    var pB22 = Party22.createInitialPartyState();
    var eB22 = new RPG.Engine.BattleEngine(pB22, RPG.Data.ENCOUNTERS[0]);
    eB22.getEnemies().forEach(function (u) { u.hp = 1; });
    for (var t22 = 0; t22 < 80 && eB22.phase !== "victory" && eB22.phase !== "defeat"; t22++) {
      var u22 = eB22.getActiveUnit();
      if (!u22) break;
      if (u22.side === "hero") {
        var tg22 = eB22.getAliveBySide("enemy")[0];
        if (!tg22) break;
        eB22.executeTurn({ type: "attack", targetId: tg22.id });
      } else {
        eB22.executeTurn(null);
      }
      if (eB22.phase !== "victory" && eB22.phase !== "defeat") eB22.advanceTurn();
    }
    assert.strictEqual(eB22.phase, "victory", "E36: the weakened Meadow Patrol ends in victory");
    assert.strictEqual(pB22.stats.kills, 3, "E36/D151: a won battle counts every fallen enemy as a kill");
    assert.strictEqual(Object.keys(pB22.stats.speciesKilled).join(","), "blighted_carrion,skeletal_revenant",
      "E36/D151: the distinct species of the beaten enemies are recorded");
    var bFresh22 = Achv22.collect(pB22, null).map(function (r) { return r.id; });
    assert.ok(bFresh22.indexOf("first_blood") !== -1, "E36: the first won battle unlocks First Blood");
    assert.ok(bFresh22.indexOf("bestiary_keeper") === -1, "E36/D152: 2 species is not yet the 5-species secret goal");

    // catch trace: a caught enemy is flagged caught and never counted as a kill (D151).
    var pC22 = Party22.createInitialPartyState();
    var eC22 = new RPG.Engine.BattleEngine(pC22, RPG.Data.ENCOUNTERS[0]);
    RPG.DebugFlags.easyCatch = true;
    var cComp22 = eC22.getCompanionUnit();
    var cTarget22 = eC22.getCatchableEnemies()[0];
    eC22.activeUnitId = cComp22.id;
    eC22.phase = "player_input";
    eC22.executeTurn({ type: "catch", targetId: cTarget22.id });
    RPG.DebugFlags.easyCatch = false;
    assert.strictEqual(cTarget22.caught, true, "E36/D151: a caught enemy is flagged caught on the unit");
    assert.strictEqual(pC22.stats.catches, 1, "E36/D151: catching a monster bumps the catches counter");
    assert.strictEqual(pC22.stats.kills, 0, "E36: a catch is never counted as a kill");
    assert.strictEqual(Object.keys(pC22.stats.speciesKilled).length, 0, "E36: a caught species is not recorded as beaten");
    eC22.getEnemies().forEach(function (u) { u.hp = 1; });
    for (var t22c = 0; t22c < 80 && eC22.phase !== "victory" && eC22.phase !== "defeat"; t22c++) {
      var u22c = eC22.getActiveUnit();
      if (!u22c) break;
      if (u22c.side === "hero") {
        var tg22c = eC22.getAliveBySide("enemy")[0];
        if (!tg22c) break;
        eC22.executeTurn({ type: "attack", targetId: tg22c.id });
      } else {
        eC22.executeTurn(null);
      }
      if (eC22.phase !== "victory" && eC22.phase !== "defeat") eC22.advanceTurn();
    }
    assert.strictEqual(eC22.phase, "victory", "E36: the fight after the catch still ends in victory");
    assert.strictEqual(pC22.stats.kills, 2, "E36/D151: 3 foes, 1 caught -> exactly 2 kills");
    assert.strictEqual(pC22.stats.catches, 1, "E36: the catch counter is unchanged by the victory");

    // world trace: areas visited, chests opened, steps taken.
    var pW22 = Party22.createInitialPartyState();
    var w22 = new RPG.Engine.TileWorldEngine(pW22);
    assert.ok(pW22.stats.areasVisited.indexOf("overworld:") !== -1, "E36/D151: the overworld is marked visited on boot");
    var moved22 = false;
    ["down", "up", "left", "right"].forEach(function (d) {
      if (moved22) return;
      var before22 = pW22.stats.steps;
      w22._tryStartStep(d);
      if (pW22.stats.steps > before22) moved22 = true;
    });
    assert.strictEqual(pW22.stats.steps, 1, "E36/D151: one completed step bumps the steps counter");
    w22.safeSteps = 99;
    w22.enterInstance("instance_woods");
    assert.ok(pW22.stats.areasVisited.indexOf("instance:instance_woods") !== -1, "E36/D151: entering an instance marks the area visited");
    var l22 = w22.getLeader();
    l22.tx = 3;
    l22.ty = 2;
    l22.facing = "left";
    var chestEv22 = w22.interact();
    assert.ok(chestEv22 && chestEv22.type === "chest_open", "E36: the woods chest still opens");
    assert.strictEqual(pW22.stats.chestsOpened, 1, "E36/D151: opening a chest bumps chestsOpened");
    w22.interact();
    assert.strictEqual(pW22.stats.chestsOpened, 1, "E36: an opened chest never counts twice");
    w22.enterInstance("instance_elcid");
    w22.enterInstance("instance_tower");
    assert.strictEqual(pW22.stats.areasVisited.length, 4, "E36: overworld + 3 instances = 4 visited areas");
    var wFresh22 = Achv22.collect(pW22, null).map(function (r) { return r.id; });
    assert.ok(wFresh22.indexOf("alefia_explorer") !== -1, "E36/D151: visiting every area unlocks Alefia Explorer");
    assert.ok(wFresh22.indexOf("curious_fingers") !== -1, "E36: opening a chest unlocks Curious Fingers");
    assert.ok(wFresh22.indexOf("wanderer") === -1, "E36: 1 step is not yet the 1,000-step goal");

    // save round-trip (SAVE_SCHEMA 3) + a pre-E36 save rehydrates empty (D154).
    var save22 = Party22.serialize(pB22);
    assert.strictEqual(save22.achievements.join(","), bFresh22.join(","), "E36/D151: unlocked trophies ride the party snapshot");
    assert.ok(save22.stats && save22.stats.kills === 3, "E36/D151: the running totals ride the party snapshot");
    var back22 = Party22.rehydrate(JSON.parse(JSON.stringify(save22)));
    assert.strictEqual(JSON.stringify(back22.achievements), JSON.stringify(save22.achievements), "E36: unlocked trophies survive a save round-trip");
    assert.strictEqual(back22.stats.kills, 3, "E36: the kill count survives a save round-trip");
    assert.strictEqual(Achv22.points(back22), Achv22.points(pB22), "E36: the skill-tree point total survives a save round-trip");
    var oldSave22 = JSON.parse(JSON.stringify(save22));
    delete oldSave22.stats;
    delete oldSave22.achievements;
    var oldBack22 = Party22.rehydrate(oldSave22);
    assert.strictEqual(oldBack22.stats.kills, 0, "E36/D154: a pre-E36 save rehydrates with zeroed stats");
    assert.strictEqual(JSON.stringify(oldBack22.achievements), "[]", "E36/D154: a pre-E36 save starts with an empty trophy list");
    var junkSave22 = JSON.parse(JSON.stringify(save22));
    junkSave22.stats = "junk";
    junkSave22.achievements = { a: 1 };
    var junkBack22 = Party22.rehydrate(junkSave22);
    assert.strictEqual(junkBack22.stats.kills, 0, "E36: junk stats rehydrate to zeros, never a throw");
    assert.strictEqual(JSON.stringify(junkBack22.achievements), "[]", "E36: a junk achievements value rehydrates to an empty list");

    // UI wiring (D153): top-bar button + window + shortcut, the rendered view model, source ties.
    var html22 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html22.indexOf('id="btn-achievements"') !== -1, "E36/D153: the top bar carries the Trophies button");
    assert.ok(html22.indexOf('id="achievements-modal"') !== -1 && html22.indexOf('id="achievements-modal-body"') !== -1,
      "E36: index.html hosts the Trophies window and its body");
    ["src/data/achievements.js", "src/engine/achievements.js", "src/ui/achievementsUI.js"].forEach(function (f) {
      assert.ok(html22.indexOf('src="' + f + '?v=') !== -1, "E36: index.html loads " + f);
    });
    var uiSrc22 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(uiSrc22.indexOf("openAchievementsModal") !== -1 && uiSrc22.indexOf("AchievementsUI.render") !== -1,
      "E36/D153: the Trophies window opens through battleUI -> AchievementsUI.render");
    var mainSrc22 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(mainSrc22.indexOf("_checkAchievements") !== -1 && mainSrc22.indexOf('bump(self.partyState, "playtime"') !== -1,
      "E36/D151: main.js accumulates playtime and polls the unlock check");
    assert.ok(mainSrc22.indexOf("achievementDirty") !== -1 &&
      /this\._checkAchievements\(\);\s*\n\s*this\.ui\.renderAll\(\);/.test(mainSrc22),
      "E36/D151: a world event (chest, area change, vendor) runs the trophy check on the spot");
    var worldSrc22 = fs.readFileSync(path.join(rootDir, "src", "engine", "worldEngine.js"), "utf8");
    assert.ok(worldSrc22.indexOf('this.achievementDirty = true') !== -1,
      "E36/D151: a life-skill level-up raises the plain engine flag main.js checks");
    var css22 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(css22.indexOf(".achv-banner") !== -1 && css22.indexOf(".achv-row") !== -1,
      "E36: styles.css carries the Trophies + banner styles");

    var body22 = { innerHTML: "" };
    var model22 = RPG.UI.AchievementsUI.render(body22, { app: { partyState: pB22, gameMeta: null } });
    assert.strictEqual(model22.total, 41, "E36 + E4/E5 + E10b + E52 + E57 + E53 + E68 + E64 + E56 + E38 + E39: the Trophies window renders a 41 row view model");
    assert.ok(body22.innerHTML.indexOf("Marks of Malkuth") !== -1, "E36/E54/E51: the body carries the window title (renamed Marks of Malkuth, D179 + D249)");
    assert.ok(body22.innerHTML.indexOf(" of 41 earned") !== -1, "E36 + E4/E5 + E10b + E52 + E57 + E53 + E68 + E64 + E56 + E38 + E39: the header shows the earned count (of 41)");
    assert.ok(body22.innerHTML.indexOf("Progress hidden") !== -1, "E36/D152: a locked secret row shows a hidden progress line");
    assert.ok(body22.innerHTML.indexOf("Dedicated") === -1, "E36/D152: a locked secret row never leaks its name");
    assert.ok(body22.innerHTML.indexOf("First Blood") !== -1, "E36: an unlocked row shows its name");
    assert.strictEqual(RPG.UI.AchievementsUI.showBanner([]), null, "E36: the banner ignores an empty unlock list");
  })

  .then(function () {
    // 23. E3 layer B — the run state spine + the sealed north Phenomenon Gate (D16).
    var RunState = RPG.Engine.RunState;
    var Party23 = RPG.Engine.Party;
    var Rand23 = RPG.Rand;

    assert.ok(RunState && typeof RunState.enter === "function", "E3-B: RPG.Engine.RunState should be exported by src/engine/runState.js");
    assert.strictEqual(RunState.RUN_KIND, "phenomenon", "E3-B: the run kind is the Phenomenon (D16)");
    assert.strictEqual(typeof Party23.createRunParty, "function", "E3-B: Party.createRunParty ships beside createEndgameParty");

    // normalizeRun: junk / missing is simply "no run" (null), every field defaulted.
    assert.strictEqual(RunState.normalizeRun(null), null, "E3-B: a missing run is null");
    assert.strictEqual(RunState.normalizeRun("junk"), null, "E3-B: a junk run is null, never a throw");
    assert.strictEqual(RunState.normalizeRun({ seed: 42 }), null, "E3-B: a run without a string seed is null");
    var norm23 = RunState.normalizeRun({ seed: "phenomenon-x", depth: "junk", floor: -4, score: -9 });
    assert.strictEqual(norm23.seed, "phenomenon-x", "E3-B: a valid seed survives normalizeRun");
    assert.strictEqual(norm23.kind, "phenomenon", "E3-B: a missing kind defaults to phenomenon");
    assert.strictEqual(norm23.depth, 1, "E3-B: a junk depth defaults to 1");
    assert.strictEqual(norm23.floor, 1, "E3-B: a negative floor defaults to 1");
    assert.strictEqual(norm23.score, 0, "E3-B: a negative score defaults to 0");
    assert.strictEqual(norm23.partySnapshot, null, "E3-B: a missing party snapshot is null");
    assert.strictEqual(norm23.floorSnapshot, null, "E3-B: a missing floor snapshot is null");
    assert.strictEqual(norm23.startedAt, 0, "E3-B: a missing startedAt defaults to 0");
    assert.strictEqual(RunState.isRunActive({ runState: null }), false, "E3-B: no meta.runState = no run active");
    assert.ok(/^phenomenon-[0-9a-f]{8}$/.test(RunState.makeSeed()), "E3-B: makeSeed() returns a phenomenon-<hex> tag");

    // The run template: four starter heroes at level 1, every equipment slot empty,
    // an empty bag / purse, starter Wayay.
    var runTemplate23 = Party23.createRunParty();
    assert.strictEqual(runTemplate23.activeIds.join(","), "kael,mirabel,halvard,vesper", "E3-B: the run party is the four starter heroes");
    Object.keys(runTemplate23.roster).forEach(function (heroId) {
      var h = runTemplate23.roster[heroId];
      assert.strictEqual(h.level, 1, "E3-B: " + heroId + " starts a run at level 1");
      assert.strictEqual(h.exp, 0, "E3-B: " + heroId + " starts a run with 0 exp");
      assert.strictEqual(h.equipment.weapon, null, "E3-B: " + heroId + " carries no weapon into a run");
      assert.strictEqual(h.equipment.armor, null, "E3-B: " + heroId + " carries no armor into a run");
      assert.strictEqual(h.equipment.accessory, null, "E3-B: " + heroId + " carries no accessory into a run");
    });
    assert.strictEqual(runTemplate23.inventory.length, 0, "E3-B: a run starts with an empty gear inventory");
    assert.strictEqual(JSON.stringify(runTemplate23.bag), "{}", "E3-B: a run starts with an empty bag");
    assert.strictEqual(runTemplate23.gold, 0, "E3-B: a run starts with 0 gold");
    assert.ok(runTemplate23.companionMonster && runTemplate23.companionMonster.monsterId === "wayay", "E3-B: the starter Wayay joins a run");
    assert.strictEqual(runTemplate23.leaderId, "kael", "E3-B: the run party is locked to Kael as Character 1");

    // enter(): seeds RPG.Rand deterministically, drawers the campaign party, returns the
    // level-1 / no-gear run party; the campaign party is left untouched in the snapshot.
    var campaign23 = Party23.createInitialPartyState();
    campaign23.roster.kael.level = 9;
    campaign23.gold = 123;
    campaign23.bag.healing_herb = 8;
    var campaignGear23 = campaign23.inventory.length;
    var meta23 = { mode: "campaign", campaignParty: null, lifeSkills: null, gathering: null, runState: null, campaignComplete: false };
    var runParty23 = RunState.enter(campaign23, meta23, "e3b-test-seed");
    assert.ok(runParty23 && runParty23 !== campaign23, "E3-B: enter() returns a fresh run party");
    assert.strictEqual(RunState.isRunActive(meta23), true, "E3-B: enter() marks meta.runState active");
    assert.strictEqual(meta23.runState.seed, "e3b-test-seed", "E3-B: the run keeps the seed it was entered with");
    assert.strictEqual(meta23.runState.kind, "phenomenon", "E3-B: the stored run kind is phenomenon");
    assert.strictEqual(meta23.runState.depth, 1, "E3-B: a run starts at depth 1");
    assert.strictEqual(meta23.runState.floor, 1, "E3-B: a run starts at floor 1");
    assert.strictEqual(meta23.runState.score, 0, "E3-B: a run starts at score 0");
    assert.ok(meta23.runState.startedAt > 0, "E3-B: the run records its startedAt");
    assert.strictEqual(Rand23.isSeeded(), true, "E3-B: enter() seeds RPG.Rand");
    assert.strictEqual(runParty23.roster.kael.level, 1, "E3-B: the run party is the level-1 template, not the campaign party");
    assert.strictEqual(campaign23.roster.kael.level, 9, "E3-B: the campaign party is not mutated by entering a run");
    assert.strictEqual(meta23.runState.partySnapshot.roster.kael.level, 9, "E3-B: the campaign drawer keeps its levels");
    assert.strictEqual(meta23.runState.partySnapshot.gold, 123, "E3-B: the campaign drawer keeps its gold");
    assert.strictEqual(meta23.runState.partySnapshot.inventory.length, campaignGear23, "E3-B: the campaign drawer keeps its gear");

    // The seeded RNG replays: the same seed = the same first roll; a second enter() while a
    // run is active is refused (resume instead) and never overwrites the active run.
    var rollA23 = Rand23.next();
    Rand23.seed("e3b-test-seed");
    assert.strictEqual(Rand23.next(), rollA23, "E3-B: a run seed replays the same first roll");
    assert.strictEqual(RunState.enter(campaign23, meta23, "second-seed"), null, "E3-B: enter() refuses a second run while one is active");
    assert.strictEqual(RunState.getRun(meta23).seed, "e3b-test-seed", "E3-B: the refused enter() did not overwrite the active run");
    assert.strictEqual(RunState.enter(null, { runState: null }), null, "E3-B: enter() without a party is a null no-op");

    // saveFloor(): the floor-boundary snapshot holds the RUN party (not the campaign
    // drawer) and may advance depth / floor / score in the same write.
    runParty23.roster.kael.level = 3;
    runParty23.gold = 45;
    var floorRun23 = RunState.saveFloor(runParty23, meta23, { depth: 1, floor: 2, score: 250 });
    assert.ok(floorRun23, "E3-B: saveFloor() returns the saved run");
    assert.strictEqual(floorRun23.floor, 2, "E3-B: saveFloor() advances the floor");
    assert.strictEqual(floorRun23.depth, 1, "E3-B: saveFloor() records the depth");
    assert.strictEqual(floorRun23.score, 250, "E3-B: saveFloor() records the score");
    assert.strictEqual(floorRun23.floorSnapshot.roster.kael.level, 3, "E3-B: the floor snapshot holds the run party");
    assert.strictEqual(floorRun23.floorSnapshot.gold, 45, "E3-B: the floor snapshot keeps the run gold");
    assert.strictEqual(floorRun23.partySnapshot.roster.kael.level, 9, "E3-B: the campaign drawer is untouched by the floor snapshot");
    assert.strictEqual(meta23.runState.floor, 2, "E3-B: the saveFloor() result is written back to meta.runState");
    assert.strictEqual(RunState.saveFloor(runParty23, { runState: null }, { floor: 3 }), null, "E3-B: saveFloor() without an active run is a null no-op");
    assert.strictEqual(RunState.getRun(meta23).floor, 2, "E3-B: a refused saveFloor() changes nothing");

    // resume() (a refresh mid-run): rebuild the run party from the floor snapshot and
    // re-seed RPG.Rand with the run seed.
    Rand23.unseed();
    var resumed23 = RunState.resume(meta23);
    assert.ok(resumed23 && resumed23.party, "E3-B: resume() returns the run + the run party");
    assert.strictEqual(resumed23.party.roster.kael.level, 3, "E3-B: resume() rebuilds the run party from the floor snapshot");
    assert.strictEqual(resumed23.party.gold, 45, "E3-B: resume() keeps the run gold");
    assert.strictEqual(resumed23.run.floor, 2, "E3-B: resume() keeps the run floor handle");
    assert.strictEqual(resumed23.run.score, 250, "E3-B: resume() keeps the run score");
    assert.strictEqual(Rand23.isSeeded(), true, "E3-B: resume() re-seeds RPG.Rand with the run seed");
    // resume() before any floor boundary = the fresh level-1 run template.
    var meta23b = { runState: null };
    RunState.enter(Party23.createInitialPartyState(), meta23b, "fresh-seed");
    var freshResume23 = RunState.resume(meta23b);
    assert.ok(freshResume23 && freshResume23.party.roster.kael.level === 1, "E3-B: resuming before floor 1 gives the level-1 template");
    assert.strictEqual(RunState.resume({ runState: null }), null, "E3-B: resume() without an active run is a null no-op");
    RunState.exit(freshResume23.party, meta23b); // clean up: unseed + clear meta23b

    // exit(): restore the campaign party exactly, drop everything the run picked up,
    // unseed RPG.Rand (campaign randomness is Math.random again) and clear meta.runState.
    resumed23.party.roster.kael.level = 7;
    resumed23.party.gold = 999;
    resumed23.party.inventory.push({ uid: "g_999", gearId: "knights_plate", equippedBy: null });
    var backCampaign23 = RunState.exit(resumed23.party, meta23);
    assert.ok(backCampaign23, "E3-B: exit() returns the restored campaign party");
    assert.strictEqual(backCampaign23.roster.kael.level, 9, "E3-B: exit() restores the campaign hero levels");
    assert.strictEqual(backCampaign23.roster.kael.id, "kael", "E3-B: exit() restores the real campaign hero");
    assert.strictEqual(backCampaign23.gold, 123, "E3-B: exit() restores the campaign gold");
    assert.strictEqual(backCampaign23.bag.healing_herb, 8, "E3-B: exit() restores the campaign bag");
    assert.strictEqual(backCampaign23.inventory.length, campaignGear23, "E3-B: exit() restores the campaign gear");
    assert.strictEqual(resumed23.party.inventory.length, 0, "E3-B: exit() drops the gear the run picked up");
    assert.strictEqual(resumed23.party.gold, 0, "E3-B: exit() drops the run gold");
    assert.strictEqual(JSON.stringify(resumed23.party.bag), "{}", "E3-B: exit() drops the run bag");
    assert.strictEqual(Rand23.isSeeded(), false, "E3-B: exit() unseeds RPG.Rand");
    assert.strictEqual(meta23.runState, null, "E3-B: exit() clears meta.runState");
    assert.strictEqual(RunState.exit(resumed23.party, meta23), null, "E3-B: exit() with no active run is a null no-op");
    assert.strictEqual(RunState.getRun(meta23), null, "E3-B: no run is active after exit()");

    // The Phenomenon Gate portal (D16): a 2-tile `kind: "rift"` portal. E74 (D242, gate tile
    // B of the D89 sheet) moved it from the north-edge `ss` pair (13, 0) down against
    // Elcid's northern edge — the road pair (13-14, 6); no targetInstanceId, the road glyphs
    // stay under it; the 3 instance portals still carry their targetInstanceId.
    var OW23 = RPG.Data.OVERWORLD_MAP;
    var gate23 = null;
    OW23.portals.forEach(function (p) { if (p.kind === "rift") gate23 = p; });
    assert.ok(gate23, "E3-B: the overworld carries a kind: \"rift\" portal");
    assert.deepStrictEqual([gate23.tx, gate23.ty], [26, 2], "E3-B/T93: the gate starts at tile (26, 2) on the top highland plateau");
    assert.strictEqual(gate23.w, 4, "E3-B/T52: the gate is four tiles wide (x2)");
    assert.strictEqual(gate23.h, 2, "E3-B/T52: the gate is two tiles tall (x2)");
    assert.strictEqual(gate23.targetInstanceId, undefined, "E3-B: the gate is not an instance door (no targetInstanceId)");
    assert.strictEqual(gate23.label, "Phenomenon Gate", "E3-B: the gate carries its label");
    assert.strictEqual(gate23.tileChar, undefined, "E3-B: the gate has no tileChar (its art is the D217 rift_gate mesh)");
    // T0109: the north road is ONE tile wide (col 27); cols 26 + 28 + 29 are meadow
    assert.strictEqual(OW23.grid[12].charAt(27), "d", "E3-B/T0109: the north road stays road terrain at tx 27");
    assert.strictEqual(OW23.grid[13].charAt(27), "d", "E3-B/T0109: the north road stays road terrain at tx 27 (row 13)");
    assert.strictEqual(OW23.grid[12].charAt(26), ".", "E3-B/T0109: tx 26 beside the north road is meadow (1-tile road)");
    assert.strictEqual(OW23.grid[13].charAt(28), ".", "E3-B/T0109: tx 28 beside the north road is meadow (1-tile road)");
    assert.strictEqual(OW23.grid[13].charAt(29), ".", "E3-B/T0109: tx 29 beside the north road is meadow (1-tile road)");
    assert.strictEqual(OW23.grid[0].charAt(26), "s", "E3-B/E74: the north-edge pair stays `s` highland (the ridge socket anchor)");
    assert.strictEqual(OW23.grid[0].charAt(27), "s", "E3-B/E74: the north-edge pair stays `s` highland (the ridge socket anchor)");
    OW23.portals.forEach(function (p) {
      if (p.kind === "rift") return;
      assert.ok(typeof p.targetInstanceId === "string" && RPG.Data.INSTANCES[p.targetInstanceId],
        "E3-B: every non-rift portal still opens its instance (" + p.label + ")");
    });
    assert.strictEqual(LabelCtor.prototype._collectWorldLabels(OW23, OW23.tileSize).length, 3,
      "E3-B: the gate adds no name plate (the 3 landmark labels stay 3)");

    // Sealed gate on foot: rift_sealed, no teleport, no wild roll, the party stays on the
    // tile. One answer per stay on the 4x2 gate; stepping off re-arms it.
    var wGate23 = new RPG.Engine.TileWorldEngine(Party23.createInitialPartyState());
    var metaGate23 = { campaignComplete: false };
    wGate23.campaignState = metaGate23;
    wGate23.safeSteps = 0;
    wGate23._initPartyChain(26, 3, "up"); // one tile south of the gate (rect row 3)
    assert.strictEqual(wGate23._tryStartStep("up"), null, "E3-B/E74: stepping onto the gate starts a normal step");
    assert.strictEqual(wGate23.getLeader().ty, 2, "E3-B/T93: the leader is on the gate row (2)");
    var sealedEv23 = wGate23._onStepComplete();
    assert.ok(sealedEv23 && sealedEv23.type === "rift_sealed", "E3-B/T93: a sealed gate answers rift_sealed on foot");
    assert.strictEqual(sealedEv23.open, false, "E3-B: the sealed event carries open: false");
    assert.strictEqual(sealedEv23.label, "Phenomenon Gate", "E3-B: the sealed event names the gate");
    assert.strictEqual(wGate23.areaType, "overworld", "E3-B: a sealed gate never teleports into an instance");
    assert.strictEqual(wGate23.currentInstanceId, null, "E3-B: the world stays on the overworld");
    assert.strictEqual(wGate23.getLeader().tx, 26, "E3-B: the party stays on the gate tile (tx)");
    wGate23._tryStartStep("right"); // (27,2) — the second column of the same gate
    assert.strictEqual(wGate23._onStepComplete(), null, "E3-B: moving across the gate does not repeat the answer");
    wGate23.safeSteps = 999; // leave the gate onto plain highland without triggering wild
    wGate23._tryStartStep("up"); // off the gate row 2 to row 1
    assert.strictEqual(wGate23._onStepComplete(), null, "E3-B: stepping off the gate answers nothing");
    wGate23._tryStartStep("down"); // back onto (27,2) gate tile
    var sealedAgain23 = wGate23._onStepComplete();
    assert.ok(sealedAgain23 && sealedAgain23.type === "rift_sealed", "E3-B: stepping off and back on answers the gate again");

    // The gate is only the portal: a plain `s` highland tile elsewhere still rolls wild.
    wGate23._initPartyChain(25, 1, "right");
    wGate23.safeSteps = 0;
    wGate23._tryStartStep("right"); // (26,1) — `s`, not a gate tile
    assert.strictEqual(wGate23.getLeader().tx, 26, "E3-B: the leader stands on a plain highland tile");
    var wildEv23 = null;
    for (var wi23 = 0; wi23 < 60 && !wildEv23; wi23++) wildEv23 = wGate23._onStepComplete();
    assert.ok(wildEv23 && wildEv23.type === "battle" && wildEv23.source === "wild",
      "E3-B: a plain `s` highland tile elsewhere still rolls its wild encounter");
    assert.strictEqual(wGate23.areaType, "overworld", "E3-B: a wild highland battle leaves the terrain alone");

    // A deliberate interact (E) answers the gate too — facing it, and standing on it.
    wGate23._initPartyChain(25, 2, "right"); // facing (26,2) = the gate
    var sealedInteract23 = wGate23.interact();
    assert.ok(sealedInteract23 && sealedInteract23.type === "rift_sealed", "E3-B: interacting with the sealed gate facing it answers rift_sealed");
    wGate23._initPartyChain(26, 2, "up"); // standing on the gate
    var sealedInteractB23 = wGate23.interact();
    assert.ok(sealedInteractB23 && sealedInteractB23.type === "rift_sealed", "E3-B: interacting while standing on the gate answers rift_sealed");

    // Open gate (meta.campaignComplete === true): rift_gate, still no teleport — the
    // generated floors arrive with E4, so the party stays on the tile here too.
    metaGate23.campaignComplete = true;
    wGate23._initPartyChain(26, 4, "up");
    wGate23.safeSteps = 0;
    wGate23._tryStartStep("up");
    var openEv23 = wGate23._onStepComplete();
    assert.ok(openEv23 && openEv23.type === "rift_gate", "E3-B: an open gate answers rift_gate on foot");
    assert.strictEqual(openEv23.open, true, "E3-B: the open event carries open: true");
    assert.strictEqual(wGate23.areaType, "overworld", "E3-B: even an open gate never teleports (the floors are E4)");
    assert.strictEqual(wGate23.currentInstanceId, null, "E3-B: the open gate leaves the party on the overworld");
    assert.strictEqual(wGate23.getLeader().ty, 3, "E3-B/T93: the leader stays on the gate row (3)");
    wGate23._initPartyChain(25, 3, "right");
    var openInteract23 = wGate23.interact();
    assert.ok(openInteract23 && openInteract23.type === "rift_gate", "E3-B: interacting with the open gate facing it answers rift_gate");
    // No campaignState reference at all = sealed (a fresh engine never crashes on the gate).
    var wNoMeta23 = new RPG.Engine.TileWorldEngine(Party23.createInitialPartyState());
    wNoMeta23._initPartyChain(26, 3, "left");
    var noMetaEv23 = wNoMeta23._onStepComplete();
    assert.ok(noMetaEv23 && noMetaEv23.type === "rift_sealed", "E3-B: without a campaignState the gate defaults to sealed");

    // The three normal portals still teleport exactly as before (V at 26-29, 18-19).
    var wPort23 = new RPG.Engine.TileWorldEngine(Party23.createInitialPartyState());
    wPort23._initPartyChain(26, 17, "down");
    wPort23.safeSteps = 99;
    assert.strictEqual(wPort23._tryStartStep("down"), null, "E3-B: stepping onto the village portal starts a normal step");
    var portEv23 = wPort23._onStepComplete();
    assert.ok(portEv23 && portEv23.type === "enter_instance" && portEv23.instanceId === "instance_elcid",
      "E3-B: the village portal still enters its instance");
    assert.strictEqual(wPort23.areaType, "instance", "E3-B: a normal portal still changes the area");

    // Wiring (D88): main.js routes both rift events through the one handleWorldEvent
    // sink, carries runState + campaignComplete with defensive defaults, and re-points
    // world.campaignState at the live meta. SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (D16: additive fields).
    var mainSrc23 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(mainSrc23.indexOf('worldEvent.type === "rift_sealed"') !== -1 && mainSrc23.indexOf('worldEvent.type === "rift_gate"') !== -1,
      "E3-B: main.js handles both rift events in the one handleWorldEvent sink");
    assert.ok(mainSrc23.indexOf("getRiftOpen") !== -1 && mainSrc23.indexOf("setRiftOpen") !== -1,
      "E3-B: main.js exposes getRiftOpen / setRiftOpen for the north gate flag");
    assert.ok(mainSrc23.indexOf("this.world.campaignState = this.gameMeta") !== -1,
      "E3-B: main.js re-points world.campaignState at the live meta");
    assert.ok(mainSrc23.indexOf("runState: null, campaignComplete: false") !== -1,
      "E3-B: gameMeta starts with runState null + campaignComplete false");
    assert.match(mainSrc23, /runState: \(RPG\.Engine\.RunState && RPG\.Engine\.RunState\.normalizeRun\)/,
      "E3-B: _applySave normalizes meta.runState (defensive default)");
    assert.match(mainSrc23, /campaignComplete: !!\(meta && meta\.campaignComplete === true\)/,
      "E3-B: _applySave defaults campaignComplete to false");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E3-B: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) — runState / campaignComplete are additive (D16)");

    var uiSrc23 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(uiSrc23.indexOf('id="dev-toggle-rift"') !== -1, "E3-B: the Dev Tools modal carries the rift toggle row");
    assert.ok(uiSrc23.indexOf("setRiftOpen") !== -1, "E3-B: the Dev Tools row flips the flag through app.setRiftOpen");
    assert.ok(uiSrc23.indexOf("Rift: ") !== -1 && uiSrc23.indexOf("Sealed (Open the Rift)") !== -1,
      "E3-B: the Dev Tools row reads Rift: Sealed / Rift: Open");

    var html23 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html23.indexOf('src="src/engine/runState.js?v=') !== -1, "E3-B: index.html loads src/engine/runState.js");
    assert.ok(html23.indexOf('src="src/engine/runState.js?v=') > html23.indexOf('src="src/engine/party.js?v='),
      "E3-B: runState.js loads after party.js (it calls Party.createRunParty)");

    var worldSrc23 = fs.readFileSync(path.join(rootDir, "src", "engine", "worldEngine.js"), "utf8");
    assert.ok(worldSrc23.indexOf('prt.kind === "rift"') !== -1, "E3-B: worldEngine recognises kind: \"rift\" portals");
    assert.ok(worldSrc23.indexOf('type: open ? "rift_gate" : "rift_sealed"') !== -1, "E3-B: the rift event type flips on campaignComplete");
  })

  .then(function () {
    // 24. E4 — the Phenomenon floor generator (src/data/caveTables.js + src/engine/mapGen.js)
    // + the runtime map lookup in worldEngine (E4 ships no visible change: no version bump).
    var CAVE24 = RPG.Data.CAVE_TABLES;
    var MG24 = RPG.Engine.MapGen;
    assert.ok(CAVE24 && typeof CAVE24 === "object", "E4: RPG.Data.CAVE_TABLES ships in src/data/caveTables.js");
    assert.ok(MG24 && typeof MG24.buildMap === "function" && typeof MG24.validate === "function",
      "E4: RPG.Engine.MapGen is exported by src/engine/mapGen.js");
    assert.strictEqual(CAVE24.blockFloors, 10, "E4/E5: one block is 10 floors (the first slice)");
    assert.strictEqual(CAVE24.floorNames.length, 10, "E4: every floor of the block has a name");
    assert.ok(CAVE24.cols === 24 && CAVE24.rows === 14, "E4: the floor size comes from the table (24 x 14)");

    // Tables that must stay consistent: every loot id exists, red and blue never overlap
    // (main.js tells a Blue treasure from run loot by its id list alone).
    var red24 = CAVE24.redLootPool, blue24 = CAVE24.blueLoot;
    red24.forEach(function (id) {
      assert.ok((RPG.Data.GEAR && RPG.Data.GEAR[id]) || (RPG.Data.ITEMS && RPG.Data.ITEMS[id]),
        "E4/E5: redLootPool id '" + id + "' exists in GEAR or ITEMS");
    });
    blue24.forEach(function (id) {
      assert.ok(RPG.Data.GEAR && RPG.Data.GEAR[id], "E4/E5: blueLoot id '" + id + "' is a real GEAR piece");
      assert.strictEqual(red24.indexOf(id), -1, "E4/E5: '" + id + "' is never in the run-only red pool");
    });
    assert.strictEqual(blue24.length, 10, "E5: one blue treasure per floor");
    ["floor", "chest", "battle"].forEach(function (k) {
      assert.ok(typeof CAVE24.score[k] === "number" && CAVE24.score[k] > 0, "E5: score." + k + " is a positive number");
    });

    // Every floor of every sampled seed: the existing map shape, the dungeon glyph legend,
    // the spawn walkable, the exit reachable, chests usable, monsters on floor tiles.
    var dungeonLegend24 = RPG.Data.INSTANCES.instance_tower.grid.join("");
    ["#", "_", "E"].forEach(function (g) {
      assert.ok(dungeonLegend24.indexOf(g) !== -1, "E4: glyph '" + g + "' is already drawn by the dungeon theme (instance_tower)");
    });
    var seeds24 = ["phenomenon-abc12345", "phenomenon-00000001", "phenomenon-deadbeef"];
    var floorsChecked24 = 0;
    seeds24.forEach(function (seed) {
      for (var f = 1; f <= 10; f++) {
        var map24 = MG24.buildMap({ seed: seed, depth: 1, floor: f });
        floorsChecked24 += 1;
        assert.ok(map24, "E4: buildMap returns a map (" + seed + " floor " + f + ")");
        assert.strictEqual(map24.id, "phenomenon_d1_f" + f, "E4: the map id names depth + floor");
        assert.strictEqual(map24.kind, "dungeon", "E4: generated floors are kind dungeon");
        assert.strictEqual(map24.theme, "dungeon", "E4: generated floors use the dungeon theme");
        assert.strictEqual(map24.generated, true, "E4: generated maps are flagged generated");
        assert.strictEqual(map24.tileSize, 40, "E4: generated floors carry tileSize 40");
        assert.strictEqual(map24.grid.length, map24.rows, "E4: grid rows === rows (" + seed + " " + f + ")");
        map24.grid.forEach(function (row, idx) {
          assert.strictEqual(row.length, map24.cols, "E4: grid row " + idx + " length === cols (" + seed + " " + f + ")");
        });
        assert.strictEqual(map24.grid[map24.spawn.ty].charAt(map24.spawn.tx), "_", "E4: the spawn is a floor tile");
        assert.strictEqual(map24.grid[map24.exit.ty].charAt(map24.exit.tx), "E", "E4: the exit coordinate holds the 'E' stairs");
        var v24 = MG24.validate(map24);
        assert.strictEqual(v24.ok, true, "E4: validate() passes (" + seed + " floor " + f + "): " + v24.errors.join("; "));
        assert.ok(MG24.reachableTiles(map24).seen[map24.exit.tx + "," + map24.exit.ty], "E4: the exit is reachable from the spawn");
        assert.ok(map24.monsters.length === CAVE24.encounters[f].monsters, "E4: the floor's monster count comes from the table");
        assert.ok(map24.objects.length >= CAVE24.redChests, "E4: every floor carries its red chests");
        assert.strictEqual(map24.returnOverworldPos.tx, 13, "E4: exiting the run returns beside the north gate (tx)");
        assert.strictEqual(map24.returnOverworldPos.ty, 1, "E4: exiting the run returns beside the north gate (ty)");
      }
    });
    assert.strictEqual(floorsChecked24, 30, "E4: 3 seeds x 10 floors generated");
    // Blue chests only on the blueChestFloors, exactly one treasure each, and a claimed
    // treasure (meta.phenomenon.blueFound) is never offered again on the same seed.
    for (var bf24 = 1; bf24 <= 10; bf24++) {
      var bMap24 = MG24.buildMap({ seed: "phenomenon-abc12345", depth: 1, floor: bf24 });
      var blues24 = bMap24.objects.filter(function (o) { return o.tier === "blue"; });
      var wantBlue24 = CAVE24.blueChestFloors.indexOf(bf24) !== -1 ? 1 : 0;
      assert.strictEqual(blues24.length, wantBlue24, "E5: blue chest count on floor " + bf24);
      if (blues24.length) {
        assert.strictEqual(blues24[0].loot[0], blue24[bf24 - 1], "E5: floor " + bf24 + " holds its own blue treasure");
        assert.ok(blues24[0].blueKey && blues24[0].id.indexOf("_blue") !== -1, "E5: the blue chest carries its claim key");
        var claimedArg24 = {};
        claimedArg24[blues24[0].blueKey] = true;
        var bMap24b = MG24.buildMap({ seed: "phenomenon-abc12345", depth: 1, floor: bf24, claimedBlue: claimedArg24 });
        assert.strictEqual(bMap24b.objects.filter(function (o) { return o.tier === "blue"; }).length, 0,
          "E5: an already-claimed blue treasure is not offered again");
      }
    }
    // Floor 10 ends on ONE stationary Hollow Sovereign beside the stairs.
    var bossMap24 = MG24.buildMap({ seed: "phenomenon-abc12345", depth: 1, floor: 10 });
    var bosses24 = bossMap24.monsters.filter(function (m) { return m.stationary; });
    assert.strictEqual(bosses24.length, 1, "E5: floor 10 carries exactly one stationary boss");
    assert.strictEqual(bosses24[0].label, "The False Demiurge", "E5/E51: the floor-10 boss is The False Demiurge");
    assert.strictEqual(bosses24[0].encounterId, "sinistral_throne", "E5: the boss fights in the sinistral_throne encounter");

    // Seed determinism: same seed -> identical map; a different seed -> a different map.
    var sameA24 = MG24.buildMap({ seed: "phenomenon-abc12345", depth: 1, floor: 4 });
    var sameB24 = MG24.buildMap({ seed: "phenomenon-abc12345", depth: 1, floor: 4 });
    assert.strictEqual(JSON.stringify(sameA24), JSON.stringify(sameB24), "E4: the same seed rebuilds an identical floor");
    var diffCount24 = 0;
    for (var ds24 = 0; ds24 < 12; ds24++) {
      var gA24 = MG24.buildMap({ seed: "phenomenon-seed" + ds24, depth: 1, floor: 1 });
      var gB24 = MG24.buildMap({ seed: "phenomenon-other" + ds24, depth: 1, floor: 1 });
      if (JSON.stringify(gA24.grid) !== JSON.stringify(gB24.grid)) diffCount24 += 1;
    }
    assert.ok(diffCount24 >= 10, "E4: different seeds give different floors (" + diffCount24 + "/12 differed)");

    // The generator never touches the global RPG.Rand stream (its own private mulberry32),
    // so a campaign roll sequence is the same with or without a floor generated in between.
    var Rand24 = RPG.Rand;
    Rand24.seed("e4-stream-check");
    var stream1 = Rand24.next(), stream2 = Rand24.next(), stream3 = Rand24.next();
    Rand24.seed("e4-stream-check");
    var s1 = Rand24.next();
    MG24.buildMap({ seed: "phenomenon-abc12345", depth: 1, floor: 5 });
    MG24.rngFor("phenomenon-abc12345", 1, 5, 0)();
    var s2 = Rand24.next(), s3 = Rand24.next();
    assert.strictEqual(s1, stream1, "E4: generating a floor does not shift the global RNG (first roll)");
    assert.strictEqual(s2, stream2, "E4: generating a floor does not shift the global RNG (second roll)");
    assert.strictEqual(s3, stream3, "E4: generating a floor does not shift the global RNG (third roll)");
    Rand24.unseed();

    // validate() actually catches a broken map (our own guard is a real guard).
    var bad24 = JSON.parse(JSON.stringify(sameA24));
    bad24.grid[0] = bad24.grid[0].slice(1);
    assert.strictEqual(MG24.validate(bad24).ok, false, "E4: validate() rejects a row whose length !== cols");
    var noExit24 = JSON.parse(JSON.stringify(sameA24));
    noExit24.grid = noExit24.grid.map(function (row) { return row.split("E").join("_"); });
    noExit24.exit = null;
    assert.strictEqual(MG24.validate(noExit24).ok, false, "E4: validate() rejects a floor without an exit");

    // index.html wiring: caveTables.js after worldMaps.js, mapGen.js after runState.js.
    var html24 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html24.indexOf('src="src/data/caveTables.js?v=') !== -1, "E4: index.html loads src/data/caveTables.js");
    assert.ok(html24.indexOf('src="src/engine/mapGen.js?v=') !== -1, "E4: index.html loads src/engine/mapGen.js");
    assert.ok(html24.indexOf('src="src/data/caveTables.js?v=') > html24.indexOf('src="src/data/worldMaps.js?v='),
      "E4: caveTables.js loads after worldMaps.js");
    assert.ok(html24.indexOf('src="src/engine/mapGen.js?v=') > html24.indexOf('src="src/engine/runState.js?v='),
      "E4: mapGen.js loads after runState.js (and before worldEngine.js)");
    assert.ok(html24.indexOf('src="src/engine/mapGen.js?v=') < html24.indexOf('src="src/engine/worldEngine.js?v='),
      "E4: mapGen.js loads before worldEngine.js");
    // worldEngine runtime map lookup: a registered generated floor plays through the same
    // enterInstance() path as an authored instance (monsters, objects, spawn, stairs).
    var Party24 = RPG.Engine.Party;
    var wE4 = new RPG.Engine.TileWorldEngine(Party24.createRunParty());
    var gen24 = MG24.buildMap({ seed: "phenomenon-abc12345", depth: 1, floor: 2 });
    assert.strictEqual(wE4.registerMap(gen24), true, "E4: registerMap() stores a generated floor");
    assert.strictEqual(wE4.registerMap(null), false, "E4: registerMap() ignores junk");
    assert.strictEqual(wE4._resolveMap("instance_tower"), RPG.Data.INSTANCES.instance_tower, "E4: authored instances still resolve first");
    assert.strictEqual(wE4._resolveMap("nope"), null, "E4: an unknown map id resolves to null");
    assert.strictEqual(wE4.enterInstance(gen24.id), true, "E4: enterInstance() resolves a registered generated floor");
    assert.strictEqual(wE4.areaType, "instance", "E4: a generated floor is an instance area");
    assert.strictEqual(wE4.currentInstanceId, gen24.id, "E4: the generated floor becomes the current instance");
    assert.strictEqual(wE4.currentMap, gen24, "E4: the generated map object is the current map");
    assert.strictEqual(wE4.getLeader().tx, gen24.spawn.tx, "E4: the party spawns on the floor's spawn tile (tx)");
    assert.strictEqual(wE4.getLeader().ty, gen24.spawn.ty, "E4: the party spawns on the floor's spawn tile (ty)");
    assert.strictEqual(wE4.monsters.length, gen24.monsters.length, "E4: the floor's roaming monsters are live");
    assert.ok(wE4.monsters.every(function (m) { return m.defeated === false; }), "E4: every monster starts undefeated");
    assert.strictEqual(wE4.objects.length, gen24.objects.length, "E4: the floor's chests are live objects");
    assert.strictEqual(wE4.objects.filter(function (o) { return o.tier === "blue"; }).length, 1, "E5: the blue chest keeps its tier through enterInstance");
    assert.strictEqual(wE4.isTileWalkable(gen24.exit.tx, gen24.exit.ty), true, "E4: the stairs tile ('E') is walkable");
    assert.strictEqual((wE4.partyState.stats.areasVisited || []).indexOf("instance:" + gen24.id), -1,
      "E4/E36: a generated floor never counts as an authored area (Alefia Explorer stays 4 areas)");

    // Chest through the shared E24 interact: gear -> inventory, consumable -> bag, tier on the event.
    var chest24 = wE4.objects.filter(function (o) { return o.kind === "chest" && o.tier === "red"; })[0];
    assert.ok(chest24, "E4: the floor carries a red chest to open");
    var reach24 = MG24.reachableTiles(gen24);
    var stand24 = null;
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d) {
      if (stand24) return;
      if (!reach24.seen[(chest24.tx + d[0]) + "," + (chest24.ty + d[1])]) return;
      var facing = d[0] > 0 ? "left" : d[0] < 0 ? "right" : d[1] > 0 ? "up" : "down";
      stand24 = { tx: chest24.tx + d[0], ty: chest24.ty + d[1], facing: facing };
    });
    assert.ok(stand24, "E4: the chest has a reachable side tile (D82)");
    wE4._initPartyChain(stand24.tx, stand24.ty, stand24.facing);
    var invBefore24 = wE4.partyState.inventory.length;
    var lootId24 = chest24.loot[0];
    var evChest24 = wE4.interact();
    assert.ok(evChest24 && evChest24.type === "chest_open", "E4/E5: the generated chest opens through the shared E24 interact");
    assert.strictEqual(evChest24.tier, "red", "E5: chest_open carries the red tier");
    assert.strictEqual(evChest24.blueKey, null, "E5: a red chest has no blue claim key");
    if (RPG.Data.GEAR[lootId24]) {
      assert.strictEqual(wE4.partyState.inventory.length, invBefore24 + 1, "E5: gear loot lands in the party inventory");
    } else {
      assert.strictEqual(wE4.partyState.bag[lootId24], 1, "E5: consumable loot lands in the party bag");
    }
    var againChest24 = wE4.interact();
    assert.ok(againChest24 && againChest24.type === "chest_empty", "E4: an opened generated chest is empty the second time");

    // The 'E' stairs on a generated floor: run_stairs, never the overworld bounce.
    var ldr24 = wE4.getLeader();
    ldr24.tx = gen24.exit.tx;
    ldr24.ty = gen24.exit.ty;
    ldr24.prevTx = ldr24.tx;
    ldr24.prevTy = ldr24.ty;
    var stairEv24 = wE4._onStepComplete();
    assert.ok(stairEv24 && stairEv24.type === "run_stairs", "E4: stepping onto a generated 'E' answers run_stairs");
    assert.strictEqual(stairEv24.floor, 2, "E4: run_stairs names the floor the party is leaving");
    assert.strictEqual(wE4.areaType, "instance", "E4: run_stairs never bounces to the overworld");
    assert.strictEqual(wE4.currentInstanceId, gen24.id, "E4: run_stairs keeps the floor current (main.js decides the next move)");
    // The authored dungeon is untouched: its 'E' still leaves to the overworld.
    assert.strictEqual(wE4.enterInstance("instance_tower"), true, "E4: authored instances still enter normally");
    var tldr24 = wE4.getLeader();
    tldr24.tx = 10;
    tldr24.ty = 11;
    assert.strictEqual(wE4.getTileChar(10, 11), "E", "E4: the authored tower exit tile is the same glyph");
    var towerExit24 = wE4._onStepComplete();
    assert.ok(towerExit24 && towerExit24.type === "exit_instance" && wE4.areaType === "overworld",
      "E4: an authored instance's 'E' still exits to the overworld (no run_stairs there)");

    // restore(): a saved generated floor resolves once its map is registered, and falls
    // back to the overworld (never a throw) when it is not.
    var gen24r = MG24.buildMap({ seed: "phenomenon-abc12345", depth: 1, floor: 3 });
    var snap24 = {
      areaType: "instance",
      currentInstanceId: gen24r.id,
      leader: { tx: gen24r.spawn.tx, ty: gen24r.spawn.ty, facing: "down" },
      overworldReturnPos: { tx: 13, ty: 1 },
      defeatedMonstersByInstance: {},
      openedChestsByInstance: {}
    };
    var wE4b = new RPG.Engine.TileWorldEngine(Party24.createRunParty());
    wE4b.registerMap(gen24r);
    assert.strictEqual(wE4b.restore(snap24), true, "E4: restore() accepts a generated-floor snapshot");
    assert.strictEqual(wE4b.currentInstanceId, gen24r.id, "E4: restore() re-enters a registered generated floor");
    assert.strictEqual(wE4b.currentMap.generated, true, "E4: the restored map is the generated floor");
    var wE4c = new RPG.Engine.TileWorldEngine(Party24.createRunParty());
    assert.strictEqual(wE4c.restore(snap24), true, "E4: restore() never throws on an unregistered generated floor");
    assert.strictEqual(wE4c.areaType, "overworld", "E4: an unregistered generated floor falls back to the overworld safely");

    // The renderer draws the Red / Blue chest tier ring (worldCanvas objects pass-through).
    var wcSrc24 = fs.readFileSync(path.join(rootDir, "src", "render", "worldCanvas.js"), "utf8");
    assert.ok(wcSrc24.indexOf("tier: obj.tier") !== -1, "E5: worldCanvas passes each chest's tier to _drawObjectProp");
    assert.ok(wcSrc24.indexOf('tier === "blue"') !== -1, "E5: worldCanvas draws the blue-chest ring");
    var weSrc24 = fs.readFileSync(path.join(rootDir, "src", "engine", "worldEngine.js"), "utf8");
    assert.ok(weSrc24.indexOf("this.generatedMaps = {}") !== -1, "E4: worldEngine carries the runtime generated-map registry");
    assert.ok(weSrc24.indexOf("TileWorldEngine.prototype.registerMap") !== -1 && weSrc24.indexOf("TileWorldEngine.prototype._resolveMap") !== -1,
      "E4: worldEngine exposes registerMap / _resolveMap");
    assert.ok(weSrc24.indexOf('type: "run_stairs"') !== -1, "E4: worldEngine answers the generated 'E' with run_stairs");
  })

  .then(function () {
    // 25. E4/E5 — the first playable Phenomenon: run-loop rules, Red vs Blue chests, the
    // score + per-seed personal bests, the share code, the run UI, the 4 new trophies and
    // the defensive save defaults (SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)).
    var RS25 = RPG.Engine.RunState;
    var MG25 = RPG.Engine.MapGen;
    var CAVE25 = RPG.Data.CAVE_TABLES;
    var P25 = RPG.Engine.Party;
    assert.ok(typeof RS25.defaultPhenomenon === "function" && typeof RS25.recordResult === "function",
      "E5: RunState exports the Phenomenon record helpers");

    // defaultPhenomenon / normalizePhenomenon — every field defaulted, junk comes back empty.
    var phDef25 = RS25.defaultPhenomenon();
    assert.strictEqual(phDef25.runs, 0, "E5: a fresh phenomenon record starts with 0 runs");
    assert.strictEqual(phDef25.bestScore, 0, "E5: a fresh phenomenon record starts with best score 0");
    assert.strictEqual(phDef25.bestFloor, 0, "E5: a fresh phenomenon record starts with best floor 0");
    assert.strictEqual(JSON.stringify(phDef25.blueFound), "{}", "E5: no Blue chests claimed yet");
    assert.strictEqual(JSON.stringify(phDef25.personalBests), "{}", "E5: no personal bests yet");
    assert.strictEqual(RS25.normalizePhenomenon("junk").bestScore, 0, "E5: junk meta.phenomenon normalizes to the empty defaults");
    assert.strictEqual(RS25.normalizePhenomenon(null).bestFloor, 0, "E5: a missing meta.phenomenon normalizes to the empty defaults");
    var phMix25 = RS25.normalizePhenomenon({
      runs: -3, bestScore: "x", bestSeed: 7, bestFloor: 12, totalFloorsCleared: 4,
      blueFound: { d1f2_blue: true, junk: false },
      personalBests: { "phenomenon-aa": 300, "phenomenon-bb": -5, "phenomenon-cc": "junk" }
    });
    assert.strictEqual(phMix25.runs, 0, "E5: a negative run count defaults to 0");
    assert.strictEqual(phMix25.bestScore, 0, "E5: a junk best score defaults to 0");
    assert.strictEqual(phMix25.bestSeed, "", "E5: a junk best seed defaults to an empty string");
    assert.strictEqual(phMix25.bestFloor, 12, "E5: a real best floor survives normalizePhenomenon");
    assert.strictEqual(phMix25.totalFloorsCleared, 4, "E5: totalFloorsCleared survives normalizePhenomenon");
    assert.strictEqual(Object.keys(phMix25.blueFound).join(","), "d1f2_blue", "E5: only truthy blue claims survive");
    assert.strictEqual(phMix25.personalBests["phenomenon-aa"], 300, "E5: a real personal best survives");
    assert.strictEqual(phMix25.personalBests["phenomenon-bb"], undefined, "E5: a negative personal best is dropped");
    assert.strictEqual(phMix25.personalBests["phenomenon-cc"], undefined, "E5: a junk personal best is dropped");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E5: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) — meta.phenomenon is additive with defensive defaults");

    // A full simulated run driven the way main.js drives it: enter -> floor 1 -> chest ->
    // stairs -> floor 2 -> Blue chest -> escape. Score, personal bests, Blue kept, Red wiped,
    // campaign party restored with the trophy list merged.
    var camp25 = P25.createInitialPartyState();
    var campGear25 = camp25.inventory.length;
    var campBag25 = camp25.bag.healing_herb || 0;
    var meta25 = { runState: null, phenomenon: RS25.defaultPhenomenon(), campaignComplete: true };
    var runP25 = RS25.enter(camp25, meta25, "phenomenon-e5test01");
    assert.ok(runP25, "E5: RunState.enter starts a run with an explicit seed");
    assert.strictEqual(RS25.addScore(meta25, CAVE25.score.chest), CAVE25.score.chest, "E5: opening a chest adds score.chest");
    assert.strictEqual(RS25.addScore(meta25, 0), CAVE25.score.chest, "E5: a zero score add changes nothing");
    assert.strictEqual(RS25.addScore(meta25, -40), CAVE25.score.chest, "E5: a negative score add changes nothing");
    assert.strictEqual(RS25.addScore({ runState: null }, 10), -1, "E5: addScore without a run is -1");
    var w25 = new RPG.Engine.TileWorldEngine(runP25);
    var f1map25 = MG25.buildMap({ seed: "phenomenon-e5test01", depth: 1, floor: 1, claimedBlue: meta25.phenomenon.blueFound });
    w25.registerMap(f1map25);
    assert.strictEqual(w25.enterInstance(f1map25.id), true, "E5: floor 1 enters through the generated-map lookup");
    assert.strictEqual(w25.currentMap.floor, 1, "E5: floor 1 is live on the world engine");
    // The floor's stairs (main._onRunStairs): score the floor, saveFloor, go to floor 2.
    RS25.addScore(meta25, CAVE25.score.floor);
    RS25.saveFloor(runP25, meta25, { depth: 1, floor: 2, score: RS25.getRun(meta25).score });
    assert.strictEqual(RS25.getRun(meta25).floor, 2, "E5: saveFloor advances the run to floor 2");
    assert.strictEqual(RS25.getRun(meta25).score, CAVE25.score.chest + CAVE25.score.floor, "E5: the score carries across the stairs");
    assert.strictEqual(RS25.getRun(meta25).floorSnapshot.roster.kael.level, 1, "E5: the floor-2 snapshot holds the level-1 run party");
    // Floor 2 carries the first Blue chest; loot it the way the engine does (gear -> run
    // inventory), mix in some Red loot, claim the Blue key the way main.js does.
    var f2map25 = MG25.buildMap({ seed: "phenomenon-e5test01", depth: 1, floor: 2, claimedBlue: meta25.phenomenon.blueFound });
    var blue25 = f2map25.objects.filter(function (o) { return o.tier === "blue"; })[0];
    assert.ok(blue25, "E5: floor 2 carries the first Blue chest");
    assert.strictEqual(blue25.loot[0], CAVE25.blueLoot[1], "E5: floor 2's Blue chest holds blueLoot[1]");
    w25.registerMap(f2map25);
    assert.strictEqual(w25.enterInstance(f2map25.id), true, "E5: floor 2 enters after the stairs");
    var blueObj25 = w25.objects.filter(function (o) { return o.tier === "blue"; })[0];
    assert.ok(blueObj25, "E5: the Blue chest is a live object on floor 2");
    P25.addGearToInventory(runP25, blue25.loot[0]); // as openChest does for gear loot
    P25.addBagItem(runP25, "healing_herb", 2);     // Red consumable -> run bag
    var redGear25 = CAVE25.redLootPool[3];
    P25.addGearToInventory(runP25, redGear25);     // Red gear -> run inventory
    meta25.phenomenon.blueFound[blue25.blueKey] = true;
    RS25.addScore(meta25, CAVE25.score.chest);
    var f2again25 = MG25.buildMap({ seed: "phenomenon-e5test01", depth: 1, floor: 2, claimedBlue: meta25.phenomenon.blueFound });
    assert.strictEqual(f2again25.objects.filter(function (o) { return o.tier === "blue"; }).length, 0,
      "E5: a claimed Blue treasure is never offered again on that seed");

    // Escape at floor 2: the Blue haul, the banked score, exit() wiping Red loot, and the
    // campaign party getting only the Blue treasure back.
    var haul25 = RS25.extractTreasures(runP25, CAVE25.blueLoot);
    assert.strictEqual(haul25.gear.join(","), blue25.loot[0], "E5: the haul holds exactly the Blue treasure (never Red gear, never consumables)");
    assert.strictEqual(haul25.items.length, 0, "E5: run consumables are never in the Blue haul");
    var res25 = RS25.recordResult(meta25, { outcome: "escaped", floorsCleared: 1, floor: 2 });
    assert.ok(res25, "E5: recordResult banks the run");
    var score25 = CAVE25.score.chest * 2 + CAVE25.score.floor;
    assert.strictEqual(res25.outcome, "escaped", "E5: the result keeps the outcome");
    assert.strictEqual(res25.score, score25, "E5: the banked score is the run's score");
    assert.strictEqual(res25.floorsCleared, 1, "E5: floors cleared is reported");
    assert.strictEqual(res25.floorReached, 2, "E5: the deepest floor reached is reported");
    assert.strictEqual(res25.newBest, true, "E5: the first banked score is a new best");
    assert.strictEqual(res25.best, score25, "E5: the all-time best equals the score");
    assert.strictEqual(res25.seedBest, score25, "E5: the per-seed personal best equals the score");
    assert.strictEqual(meta25.phenomenon.bestSeed, "phenomenon-e5test01", "E5: the best seed is recorded");
    assert.strictEqual(meta25.phenomenon.personalBests["phenomenon-e5test01"], score25, "E5: the personal best is keyed by seed (D4)");
    assert.strictEqual(meta25.phenomenon.totalFloorsCleared, 1, "E5: the cleared-floor total is banked");
    assert.strictEqual(meta25.phenomenon.bestFloor, 2, "E5: the deepest-floor record is banked");
    runP25.achievements.push("rift_walker"); // a trophy unlocked mid-run rides the run party
    var backCamp25 = RS25.exit(runP25, meta25);
    assert.ok(backCamp25, "E5: exit() restores the campaign party");
    assert.strictEqual(backCamp25.inventory.length, campGear25, "E5: the campaign gear comes back exactly (no Red loot in it)");
    assert.strictEqual((backCamp25.bag.healing_herb || 0), campBag25, "E5: the campaign bag comes back exactly (no run consumables in it)");
    assert.ok(backCamp25.achievements.indexOf("rift_walker") !== -1, "E5: a trophy unlocked during the run survives exit()");
    assert.strictEqual(runP25.inventory.length, 0, "E5: Red gear is wiped with the run party");
    assert.strictEqual(JSON.stringify(runP25.bag), "{}", "E5: run consumables are wiped with the run party");
    var granted25 = RS25.grantTreasures(backCamp25, haul25);
    assert.strictEqual(granted25.gear, 1, "E5: the Blue treasure lands in the campaign inventory");
    assert.ok(backCamp25.inventory.some(function (g) { return g.gearId === blue25.loot[0]; }), "E5: the campaign now owns the Blue treasure");
    assert.strictEqual(backCamp25.inventory.length, campGear25 + 1, "E5: exactly one gear piece joined the campaign inventory");
    assert.strictEqual(RS25.grantTreasures(backCamp25, { gear: ["not_a_gear"], items: ["not_an_item"] }).gear, 0, "E5: grantTreasures ignores junk ids");
    // recordResult, second run: a lower score never beats the all-time best; every seed
    // keeps its own personal best; the counters accumulate across runs.
    var meta25b = { runState: null, phenomenon: RS25.normalizePhenomenon(meta25.phenomenon) };
    RS25.enter(P25.createInitialPartyState(), meta25b, "phenomenon-e5test02");
    RS25.addScore(meta25b, 50);
    var res25b = RS25.recordResult(meta25b, { outcome: "fell", floorsCleared: 0, floor: 1 });
    assert.strictEqual(res25b.newBest, false, "E5: a lower score is not a new all-time best");
    assert.strictEqual(res25b.best, score25, "E5: the all-time best stays the higher score");
    assert.strictEqual(res25b.score, 50, "E5: the run's own score is still reported");
    assert.strictEqual(res25b.seedBest, 50, "E5: a brand-new seed gets its own personal best");
    assert.strictEqual(meta25b.phenomenon.personalBests["phenomenon-e5test01"], score25, "E5: the other seed's personal best is untouched");
    assert.ok(RS25.exit(null, meta25b), "E5: exit() clears the run even without the run-party handle");
    var runP25b = RS25.enter(P25.createInitialPartyState(), meta25b, "phenomenon-e5test01");
    RS25.addScore(meta25b, 10);
    var res25c = RS25.recordResult(meta25b, { outcome: "conquered", floorsCleared: 10, floor: 10 });
    assert.strictEqual(res25c.newBest, false, "E5: replaying a seed below its record is not a new all-time best");
    assert.strictEqual(res25c.newSeedBest, false, "E5: a lower replay on the same seed does not beat its personal best");
    assert.strictEqual(res25c.seedBest, score25, "E5: the per-seed personal best stays the higher score");
    assert.strictEqual(res25c.outcome, "conquered", "E5: the result reports the floor-10 outcome");
    assert.strictEqual(meta25b.phenomenon.totalFloorsCleared, 11, "E5: cleared floors accumulate across runs (10 here + the earlier 1)");
    assert.strictEqual(meta25b.phenomenon.bestFloor, 10, "E5: the deepest-floor record rises to 10");
    RS25.exit(runP25b, meta25b);
    assert.strictEqual(RS25.recordResult({ runState: null }, { outcome: "escaped" }), null, "E5: recordResult without an active run is null");

    // Share code (E5 / D4): seed + score, round-trips, junk is null, no backend.
    var code25 = RS25.makeShareCode("phenomenon-e5test01", 350);
    assert.strictEqual(code25, "SCORE-e5test01-350", "E5: the share code carries the short seed + the score");
    var parsed25 = RS25.parseShareCode(code25);
    assert.strictEqual(parsed25.seed, "phenomenon-e5test01", "E5: the share code round-trips the seed");
    assert.strictEqual(parsed25.score, 350, "E5: the share code round-trips the score");
    assert.strictEqual(RS25.parseShareCode("junk"), null, "E5: a junk share code is null");
    assert.strictEqual(RS25.parseShareCode(null), null, "E5: a missing share code is null");
    assert.strictEqual(RS25.makeShareCode("phenomenon-e5test01", -5), "SCORE-e5test01-0", "E5: a negative score never leaks into the share code");

    // Save round-trip: the Phenomenon records survive the JSON envelope as they are.
    var round25 = JSON.parse(JSON.stringify({ meta: meta25 }));
    var phRound25 = RS25.normalizePhenomenon(round25.meta.phenomenon);
    assert.strictEqual(phRound25.bestScore, score25, "E5: the Phenomenon records survive the save JSON round-trip");
    assert.strictEqual(phRound25.personalBests["phenomenon-e5test01"], score25, "E5: the per-seed personal bests survive the save JSON round-trip");
    assert.strictEqual(phRound25.blueFound[blue25.blueKey], true, "E5: the Blue chest claims survive the save JSON round-trip");

    // The 4 new trophies (E4/E5 D151 scan): they read meta.phenomenon, unlock on the
    // banked records, and stay locked on a fresh party + empty records.
    var Achv25 = RPG.Engine.Achievements;
    ["rift_walker", "deep_descent", "azure_hoard", "phenomenon_champion"].forEach(function (id) {
      assert.ok(RPG.Data.getAchievement(id), "E4/E5: the trophy " + id + " ships in the achievement table");
    });
    assert.strictEqual(Achv25.valueFor("phenomenonFloors", backCamp25, meta25), 1, "E5: phenomenonFloors reads meta.phenomenon.totalFloorsCleared");
    assert.strictEqual(Achv25.valueFor("phenomenonFloor", backCamp25, meta25), 2, "E5: phenomenonFloor reads meta.phenomenon.bestFloor");
    assert.strictEqual(Achv25.valueFor("phenomenonBlue", backCamp25, meta25), 1, "E5: phenomenonBlue counts the claimed Blue chests");
    assert.strictEqual(Achv25.valueFor("phenomenonBest", backCamp25, meta25), score25, "E5: phenomenonBest reads meta.phenomenon.bestScore");
    assert.strictEqual(Achv25.valueFor("phenomenonFloors", backCamp25, null), 0, "E5: without meta the Phenomenon trophies read 0 (no throw)");
    assert.strictEqual(Achv25.collect(P25.createInitialPartyState(), RS25.defaultPhenomenon() ? { phenomenon: null } : null).length, 0,
      "E5: empty records unlock no Phenomenon trophy");
    var unlocked25 = Achv25.collect(backCamp25, meta25).map(function (r) { return r.id; });
    assert.ok(unlocked25.indexOf("rift_walker") === -1, "E5: rift_walker was already merged in by exit() (never returned twice)");
    assert.ok(unlocked25.indexOf("azure_hoard") !== -1, "E5: azure_hoard unlocks once a Blue treasure was carried home");
    assert.ok(unlocked25.indexOf("deep_descent") === -1, "E5: deep_descent stays locked at floor 2 (needs floor 10)");
    assert.ok(unlocked25.indexOf("phenomenon_champion") === -1, "E5: phenomenon_champion stays locked below a 1,000 score");
    assert.strictEqual(Achv25.collect(backCamp25, meta25).length, 0, "E5: collect() is idempotent for the new goals");
    // The run UI (src/ui/runUI.js): headless-safe, the summary card renders without a DOM.
    var RunUI25 = RPG.UI.RunUI;
    assert.ok(RunUI25 && typeof RunUI25.sync === "function" && typeof RunUI25.showSummary === "function",
      "E5: RPG.UI.RunUI is exported by src/ui/runUI.js");
    assert.strictEqual(RunUI25.sync(null), null, "E5: RunUI.sync tolerates a missing app");
    var sumHtml25 = RunUI25.summaryHtml({
      outcome: "escaped", seed: "phenomenon-e5test01", score: 350, floorsCleared: 1, floorReached: 2,
      seedBest: 350, best: 350, bestSeed: "phenomenon-e5test01", newBest: true
    }, { gear: ["knights_plate"], items: [] });
    assert.ok(sumHtml25.indexOf("Escaped the Phenomenon") !== -1, "E5: the summary card names the outcome");
    assert.ok(sumHtml25.indexOf("NEW BEST") !== -1, "E5: the summary card flags a new best");
    assert.ok(sumHtml25.indexOf("SCORE-e5test01-350") !== -1, "E5: the summary card shows the share code");
    assert.ok(sumHtml25.indexOf("Aegis Plate") !== -1, "E5: the summary card names the Blue treasure carried home");
    var sumHtml25b = RunUI25.summaryHtml({ outcome: "fell", seed: "<b>", score: 0 }, null);
    assert.ok(sumHtml25b.indexOf("Fallen in the Phenomenon") !== -1, "E5: the summary card names a party wipe");
    assert.ok(sumHtml25b.indexOf("<b>") === -1 && sumHtml25b.indexOf("&lt;b&gt;") !== -1, "E5: the summary card escapes a hostile seed");
    assert.ok(sumHtml25b.indexOf("none") !== -1, "E5: a run with no Blue treasure says none");

    // Wiring (D88): main.js drives the whole loop through the one handleWorldEvent sink.
    var mainSrc25 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    ["GameApp.prototype.startRun", "GameApp.prototype._enterRunFloor", "GameApp.prototype._onRunStairs",
      "GameApp.prototype._endRun", "GameApp.prototype._resumeRun", "GameApp.prototype.escapeRun", "GameApp.prototype._syncRunHud"
    ].forEach(function (sig) {
      assert.ok(mainSrc25.indexOf(sig) !== -1, "E5: main.js defines " + sig);
    });
    assert.ok(mainSrc25.indexOf('worldEvent.type === "run_stairs"') !== -1, "E5: handleWorldEvent answers run_stairs");
    assert.ok(mainSrc25.indexOf('worldEvent.type === "chest_open" && RPG.Engine.RunState') !== -1, "E5: a chest opened in a run scores in handleWorldEvent");
    assert.ok(mainSrc25.indexOf("this.gameMeta.phenomenon.blueFound[worldEvent.blueKey] = true") !== -1, "E5: a Blue chest is claimed in meta.phenomenon.blueFound");
    assert.ok(mainSrc25.indexOf('this._endRun("fell", null)') !== -1, "E5: a party wipe ends the run through the one _endRun path");
    assert.ok(mainSrc25.indexOf('this._endRun("conquered", run.floor)') !== -1, "E5: clearing floor 10 ends the run as conquered");
    assert.ok(mainSrc25.indexOf("this.startRun()") !== -1, "E5: the open north gate starts the run");
    assert.ok(/phenomenon: \(RPG\.Engine\.RunState && RPG\.Engine\.RunState\.normalizePhenomenon\)/.test(mainSrc25), "E5: _applySave normalizes meta.phenomenon (defensive default)");
    assert.ok(mainSrc25.indexOf("isRunActive(this.gameMeta)) this._resumeRun()") !== -1, "E5: _applySave resumes an active run on boot");
    assert.ok(mainSrc25.indexOf("RPG.UI.RunUI.sync(this)") !== -1, "E5: the run HUD syncs through RunUI.sync");
    assert.ok(mainSrc25.indexOf("RPG.UI.RunUI.showSummary(result, haul)") !== -1, "E5: the end-of-run card opens through RunUI.showSummary");
    assert.ok(mainSrc25.indexOf("RunState.grantTreasures(restored, haul)") !== -1, "E5: _endRun grants the Blue treasures to the campaign party");

    var html25 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html25.indexOf('id="run-hud"') !== -1 && html25.indexOf('class="run-hud world-only hidden"') !== -1, "E5: index.html carries the run HUD (world-only)");
    assert.ok(html25.indexOf('id="run-escape-btn"') !== -1, "E5: the HUD carries the Escape button");
    assert.ok(html25.indexOf('id="run-hud-floor"') !== -1 && html25.indexOf('id="run-hud-score"') !== -1 &&
      html25.indexOf('id="run-hud-seed"') !== -1 && html25.indexOf('id="run-hud-best"') !== -1,
      "E5: the HUD carries the floor / seed / score / best slots");
    assert.ok(html25.indexOf('id="run-summary-modal"') !== -1 && html25.indexOf('id="run-summary-body"') !== -1,
      "E5: index.html carries the end-of-run summary modal");
    assert.ok(html25.indexOf('src="src/ui/runUI.js?v=') !== -1, "E5: index.html loads src/ui/runUI.js");
    assert.ok(html25.indexOf('src="src/ui/runUI.js?v=') > html25.indexOf('src="src/ui/transitionUI.js?v=') &&
      html25.indexOf('src="src/ui/runUI.js?v=') < html25.indexOf('src="src/main.js?v='),
      "E5: runUI.js loads after transitionUI.js and before main.js");
    var uiSrc25 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(uiSrc25.indexOf("runSummaryModal") !== -1 && uiSrc25.indexOf('getElementById("run-summary-modal")') !== -1,
      "E5: battleUI tracks the run summary modal (isAnyModalOpen / closeAllModals)");
    var css25 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(css25.indexOf(".run-hud {") !== -1 && css25.indexOf(".run-sum-code {") !== -1, "E5: the append-only .run-hud / .run-sum-* CSS block ships");
    assert.ok(css25.indexOf(".run-hud {\r\n  position: absolute;") !== -1 || css25.indexOf(".run-hud {\n  position: absolute;") !== -1,
      "E5: the run HUD floats over the game view");
  })

  .then(function () {
    // 26. E13 (D149 / D150) — the party-wide talent tree: the 3 x 4 table, purchase rules
    // ("achievement points only"), respec for gold, the stat / gathering boosts and the two
    // IP ability skills, the save round-trip (SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)) and the UI wiring.
    var TT26 = RPG.Engine.TalentTree;
    var TTD26 = RPG.Data.TALENT_TREE;
    var P26 = RPG.Engine.Party;
    assert.ok(TT26 && TTD26, "E13: the talent tree data table + engine must exist");
    assert.strictEqual(TTD26.NODE_COST, 1, "E13/D150: every node costs 1 achievement point");
    assert.strictEqual(TTD26.RESPEC_COST, 250, "E13/D149: respec costs 250 gold");
    assert.strictEqual(TTD26.BRANCHES.length, 3, "E13/D149: three branches");
    assert.strictEqual(TTD26.BRANCHES.map(function (b) { return b.id; }).join(","), "fighter,mystic,gatherer",
      "E13/D149: Fighter · Mystic · Gatherer");
    assert.strictEqual(TTD26.BRANCHES.map(function (b) { return b.name; }).join(","), "Iron,Ether,Hand",
      "E54/D179: the branch display names read Iron · Ether · Hand");
    var nodeIds26 = [];
    var abilityCount26 = 0;
    TTD26.BRANCHES.forEach(function (br) {
      assert.strictEqual(br.nodes.length, 5, "E54/D180: " + br.id + " has 5 nodes (4 from E13 + the Tier 5 deep Scar)");
      assert.ok(br.name && br.blurb, "E13: branch " + br.id + " carries a name + blurb for the UI");
      br.nodes.forEach(function (nd, idx) {
        nodeIds26.push(nd.id);
        assert.ok(nd.name && nd.description, "E13: node " + nd.id + " carries a name + description");
        assert.strictEqual(nd.tier, idx + 1, "E13: node tiers run 1..5 down the branch");
        if (nd.kind === "ability") {
          abilityCount26 += 1;
          if (nd.skillId) {
            var sk26 = RPG.Data.SKILLS[nd.skillId];
            assert.ok(sk26 && sk26.kind === "ip" && sk26.ipCost > 0, "E13: ability node " + nd.id + " grants a real IP skill");
          } else {
            assert.strictEqual(nd.id, "g_harvest_feast", "E13: a skill-less ability node is the Gatherer's Harvest Feast");
            assert.strictEqual(nd.yieldAdd, 1, "E13: Harvest Feast adds +1 yield per harvest");
          }
        }
      });
    });
    assert.strictEqual(nodeIds26.length, 15, "E54/D180: 15 nodes in total (3 branches x 5 tiers)");
    assert.strictEqual(abilityCount26, 3, "E13/D149: 3 ability nodes (one per branch)");
    assert.strictEqual(TT26.allNodes().length, 15, "E13: allNodes() flattens the table");
    assert.strictEqual(TT26.prereqOf("f_iron_skin"), null, "E13: tier 1 has no prerequisite");
    assert.strictEqual(TT26.prereqOf("f_sunder"), "f_bulwark", "E13: each node follows the one above it in its branch");
    // E54 (D180) — the three Tier-5 deep Scars: 6 Marks each, linear prereq, 30-Mark total.
    assert.strictEqual(TT26.prereqOf("f_iron_blood"), "f_sunder", "E54: Iron Blood sits under Sunder");
    assert.strictEqual(TT26.prereqOf("m_still_well"), "m_aether_font", "E54: Still Well sits under Aether Font");
    assert.strictEqual(TT26.prereqOf("g_old_roots"), "g_harvest_feast", "E54: Old Roots sits under Harvest Feast");
    assert.strictEqual(TT26.nodeCost("f_iron_blood"), 6, "E54/D180: Iron Blood costs 6 Marks");
    assert.strictEqual(TT26.nodeCost("m_still_well"), 6, "E54/D180: Still Well costs 6 Marks");
    assert.strictEqual(TT26.nodeCost("g_old_roots"), 6, "E54/D180: Old Roots costs 6 Marks");
    assert.strictEqual(TT26.nodeCost("f_iron_skin"), 1, "E54: the E13 nodes keep their 1-Mark price");
    assert.strictEqual(TT26.nodeCost(), 1, "E54: no argument = the base NODE_COST");
    var totalCost26 = TT26.allNodes().reduce(function (sum, nd) { return sum + TT26.nodeCost(nd); }, 0);
    assert.strictEqual(totalCost26, 30, "E54/D180: the whole tree costs 30 Marks (12 x 1 + 3 x 6)");
    assert.strictEqual(RPG.Data.ACHIEVEMENTS.length, 41, "E54/D180 + E68 + E64 + E56 + E38 + E39: 41 Marks exist = the tree can still be fully paid");

    // Purchase rules: achievement points only (D150), linear prerequisites, 1 point each.
    var p26 = P26.createInitialPartyState();
    assert.ok(Array.isArray(p26.talents) && p26.talents.length === 0, "E13: a fresh party starts with an empty tree");
    assert.strictEqual(JSON.stringify(TT26.normalize("junk")), "[]", "E13: normalize junk -> empty tree");
    assert.strictEqual(JSON.stringify(TT26.normalize(["nope", "f_iron_skin", "f_iron_skin"])), "[\"f_iron_skin\"]",
      "E13: normalize drops unknown + duplicate ids");
    assert.strictEqual(TT26.available(p26), 0, "E13/D150: no trophies = no talent points");
    assert.strictEqual(TT26.canBuy(p26, "f_iron_skin").reason, "no_points", "E13: a node cannot be bought without a point");
    assert.strictEqual(TT26.canBuy(p26, "nope").reason, "unknown", "E13: unknown nodes are refused");
    // E68 adds a 31st goal (steady_hand); the tree still costs exactly 30 Marks, so the
    // exact-30 check below pays the whole tree with the first 30 trophies and nothing over.
    var achv26 = RPG.Data.ACHIEVEMENTS.map(function (r) { return r.id; }).slice(0, 30);
    p26.achievements = [achv26[0], achv26[1], achv26[2]];
    assert.strictEqual(TT26.totalPoints(p26), 3, "E13/D150: 1 point per unlocked trophy");
    assert.strictEqual(TT26.available(p26), 3, "E13: all 3 points are free");
    assert.strictEqual(TT26.buy(p26, "f_iron_skin").ok, true, "E13: tier 1 can be bought with a point");
    assert.strictEqual(TT26.spent(p26), 1, "E13: spent points = owned nodes");
    assert.strictEqual(TT26.available(p26), 2, "E13: a purchase spends exactly 1 point");
    assert.strictEqual(TT26.buy(p26, "f_iron_skin").reason, "taken", "E13: a node is bought once");
    assert.strictEqual(TT26.buy(p26, "f_bulwark").reason, "locked", "E13: tier 3 is locked until tier 2 is owned");
    assert.strictEqual(TT26.buy(p26, "f_keen_edge").ok, true, "E13: tier 2 opens once tier 1 is owned");
    assert.strictEqual(TT26.buy(p26, "f_bulwark").ok, true, "E13: tier 3 opens once tier 2 is owned");
    assert.strictEqual(TT26.available(p26), 0, "E13: 3 nodes = 3 points spent");
    assert.strictEqual(TT26.buy(p26, "f_sunder").reason, "no_points", "E13: the ability node still needs a point");
    // Fighter / Mystic boosts: computed hero stats scale by the summed node %.
    var plain26 = P26.createInitialPartyState();
    var plainStats26 = P26.computeHeroStats(plain26.roster.kael, plain26);
    var boostedStats26 = P26.computeHeroStats(p26.roster.kael, p26);
    assert.strictEqual(boostedStats26.maxHp, Math.round(plainStats26.maxHp * 1.10), "E13: Iron Skin = +10 % max HP");
    assert.strictEqual(boostedStats26.str, Math.round(plainStats26.str * 1.08), "E13: Keen Edge = +8 % STR");
    assert.strictEqual(boostedStats26.armour, Math.round(plainStats26.armour * 1.12), "E13: Bulwark = +12 % Armour");
    assert.strictEqual(boostedStats26.int, plainStats26.int, "E13: an unbought stat stays exactly as computed");
    assert.strictEqual(boostedStats26.maxMp, plainStats26.maxMp, "E13: Mystic nodes do not touch a Fighter build");
    var pMy26 = P26.createInitialPartyState();
    pMy26.talents = ["m_deep_well", "m_arcane_focus", "m_swift_mind"];
    var baseLyra26 = P26.computeHeroStats(plain26.roster.mirabel, plain26);
    var myStats26 = P26.computeHeroStats(pMy26.roster.mirabel, pMy26);
    assert.strictEqual(myStats26.maxMp, Math.round(baseLyra26.maxMp * 1.15), "E13: Deep Well = +15 % max MP");
    assert.strictEqual(myStats26.int, Math.round(baseLyra26.int * 1.08), "E13: Arcane Focus = +8 % INT");
    assert.strictEqual(myStats26.dex, Math.round(baseLyra26.dex * 1.08), "E13: Swift Mind = +8 % DEX");

    // The two battle abilities: granted as IP skills to every hero and executed for real.
    var pAb26 = P26.createInitialPartyState();
    pAb26.talents = ["f_iron_skin", "f_keen_edge", "f_bulwark", "f_sunder",
      "m_deep_well", "m_arcane_focus", "m_swift_mind", "m_aether_font"];
    assert.strictEqual(TT26.abilitySkillIds(pAb26).join(","), "tree_sunder,tree_aether_font",
      "E13: the two battle abilities are granted by the Fighter / Mystic capstones");
    var ipPlain26 = P26.getHeroIpSkills(plain26.roster.kael, plain26);
    assert.strictEqual(ipPlain26.filter(function (e) { return e.skill.id === "tree_sunder"; }).length, 0,
      "E13: no talent ability without the node");
    var ipTal26 = P26.getHeroIpSkills(pAb26.roster.kael, pAb26);
    var sunderEntry26 = ipTal26.filter(function (e) { return e.skill.id === "tree_sunder"; })[0];
    assert.ok(sunderEntry26 && sunderEntry26.gearName === "Scar", "E13/E54: Sunder joins the hero's IP skill list under the \"Scar\" label");
    var battle26 = new RPG.Engine.BattleEngine(pAb26, RPG.Data.ENCOUNTERS[0]);
    var foes26 = battle26.getEnemies();
    foes26.forEach(function (u) { u.hp = 500; u.maxHp = 500; });
    var caster26 = battle26.getHeroes()[0];
    var ehp26 = foes26.map(function (u) { return u.hp; });
    caster26.ip = 100;
    battle26.activeUnitId = caster26.id;
    battle26.phase = "player_input";
    var sunEvs26 = battle26.executeTurn({ type: "skill", skillId: "tree_sunder" });
    assert.strictEqual(caster26.ip, 65, "E13: Sunder spends 35 IP");
    var damaged26 = foes26.filter(function (u, i) { return u.hp < ehp26[i] || !u.alive; }).length;
    assert.strictEqual(damaged26, foes26.length, "E13: Sunder hits every enemy");
    assert.ok(sunEvs26.filter(function (ev) { return ev.type === "damage"; }).length >= foes26.length,
      "E13: Sunder emits damage events through the real turn path");
    var healer26 = battle26.getHeroes()[1];
    healer26.hp = 5;
    healer26.statuses.poison = { turns: 2 };
    healer26.ip = 100;
    battle26.activeUnitId = healer26.id;
    battle26.executeTurn({ type: "skill", skillId: "tree_aether_font" });
    assert.ok(healer26.hp > 5, "E13: Aether Font heals the party (including the caster)");
    assert.ok(!healer26.statuses.poison, "E13: Aether Font cleanses Poison");
    assert.strictEqual(healer26.ip, 65, "E13: Aether Font spends 35 IP");
    // Gatherer boosts: live harvest, the effective cycle and the offline payout.
    var LS26 = RPG.Engine.LifeSkills;
    var LSData26 = RPG.Data.LIFE_SKILLS;
    var oak26 = LS26.getNode("O");
    assert.strictEqual(LS26.rollHarvest(oak26, 1, function () { return 0.14; }, null).rareItemId, null,
      "E13: baseline — rng 0.14 misses the 10 % rare roll");
    var pG26 = P26.createInitialPartyState();
    pG26.talents = ["g_steady_hands", "g_swift_rhythm", "g_lucky_find", "g_harvest_feast"];
    var bG26 = TT26.boosts(pG26);
    assert.strictEqual(bG26.xpPct, 0.20, "E13: Steady Hands = +20 % gather XP");
    assert.strictEqual(bG26.cyclePct, 0.15, "E13: Swift Rhythm = 15 % faster cycles");
    assert.strictEqual(bG26.rareAdd, 0.05, "E13: Lucky Find = +5 % rare chance");
    assert.strictEqual(bG26.yieldAdd, 1, "E13: Harvest Feast = +1 yield");
    var rollG26 = LS26.rollHarvest(oak26, 1, function () { return 0.14; }, bG26);
    assert.strictEqual(rollG26.qty, 2, "E13: Harvest Feast lifts a level-1 harvest from 1 to 2");
    assert.strictEqual(rollG26.rareItemId, "amber_resin", "E13: Lucky Find turns the 0.14 roll into a rare drop");
    assert.ok(Math.abs(TT26.effectiveCycle(oak26, pG26) - 2.55) < 1e-9, "E13: Swift Rhythm shortens the 3.0 s oak cycle to 2.55 s");
    var stG26 = LSData26.createInitial(pG26);
    var evG26 = LS26.applyHarvest(pG26, stG26, pG26.activeIds, oak26, function () { return 0.5; });
    assert.strictEqual(evG26.qty, 2, "E13: applyHarvest pays out the boosted yield");
    assert.strictEqual(evG26.xp, 12, "E13: applyHarvest pays out the boosted XP (10 -> 12)");
    assert.strictEqual(pG26.bag.oak_log, 2, "E13: the boosted yield lands in the bag");

    var now26 = Date.now();
    var offPlain26 = LS26.resolveOffline({ glyph: "O", lastTickAt: now26 - 3600 * 1000 }, now26, 1, function () { return 0.5; });
    var offBoost26 = LS26.resolveOffline({ glyph: "O", lastTickAt: now26 - 3600 * 1000 }, now26, 1, function () { return 0.5; }, bG26);
    assert.strictEqual(offPlain26.cycles, 300, "E13: the offline baseline is unchanged (300 cycles/h)");
    assert.strictEqual(offBoost26.cycles, 352, "E13: Swift Rhythm = 352 offline cycles/h at 2.55 s");
    assert.strictEqual(offBoost26.qty, 704, "E13: offline yield = cycles x (1 + Harvest Feast)");
    assert.strictEqual(offBoost26.xp, 4224, "E13: offline XP = cycles x 12");

    var pW26 = P26.createInitialPartyState();
    pW26.talents = ["g_steady_hands", "g_swift_rhythm"];
    var w26 = new RPG.Engine.TileWorldEngine(pW26);
    w26.lifeSkillsState = LSData26.createInitial(pW26);
    w26.enterInstance("instance_elcid");
    w26._initPartyChain(9, 41, "right"); // E81: next to the F node at (10,41)
    var startEv26 = w26.interact();
    assert.ok(startEv26 && startEv26.type === "gather_start" && w26.gathering, "E13: the fishing spot starts gathering");
    assert.strictEqual(w26.update(3.0), null, "E13: 3.0 s is still short of the 3.4 s Swift Rhythm cycle");
    var fast26 = w26.update(0.5);
    assert.ok(fast26 && fast26.type === "gather_yield", "E13: Swift Rhythm yields at 3.4 s instead of 4.0 s");
    // Respec for gold (D149) + the save round-trip (defensive default, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)).
    var pR26 = P26.createInitialPartyState();
    pR26.achievements = [achv26[0], achv26[1], achv26[2]];
    pR26.talents = ["f_iron_skin", "f_keen_edge"];
    assert.strictEqual(TT26.respec(pR26).reason, "no_gold", "E13/D149: respec needs the gold");
    assert.strictEqual(pR26.talents.length, 2, "E13: a failed respec keeps the tree");
    P26.addGold(pR26, 250);
    var rRes26 = TT26.respec(pR26);
    assert.strictEqual(rRes26.ok, true, "E13: 250 gold buys a respec");
    assert.strictEqual(rRes26.refunded, 2, "E13: the respec refunds every spent point");
    assert.strictEqual(pR26.talents.length, 0, "E13: the tree is cleared");
    assert.strictEqual(P26.getGold(pR26), 0, "E13: the gold is spent");
    assert.strictEqual(TT26.available(pR26), 3, "E13: the refunded points are free again");
    assert.strictEqual(TT26.respec(pR26).reason, "nothing", "E13: an empty tree has nothing to respec");
    assert.strictEqual(TT26.buy(pR26, "f_iron_skin").ok, true, "E13: the refunded point can be spent again");
    var snap26 = P26.serialize(pR26);
    assert.strictEqual(JSON.stringify(snap26.talents), "[\"f_iron_skin\"]", "E13: serialize keeps the tree");
    assert.strictEqual(JSON.stringify(P26.rehydrate(snap26).talents), "[\"f_iron_skin\"]", "E13: rehydrate restores the tree");
    var junkSnap26 = JSON.parse(JSON.stringify(snap26));
    junkSnap26.talents = ["nope", "f_iron_skin", "f_iron_skin", 42];
    assert.strictEqual(JSON.stringify(P26.rehydrate(junkSnap26).talents), "[\"f_iron_skin\"]", "E13: rehydrate drops junk talent ids");
    var oldSnap26 = JSON.parse(JSON.stringify(snap26));
    delete oldSnap26.talents;
    assert.strictEqual(JSON.stringify(P26.rehydrate(oldSnap26).talents), "[]", "E13: an old save without the key comes back with an empty tree");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E13: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (defensive default only)");

    // E54 (D180) — the 6-Mark Tier 5 Scar: refused with 1 Mark free, bought once 6 are free,
    // its boost stacks with the tier below, the whole 30-Mark tree can be paid and refunded.
    var pT526 = P26.createInitialPartyState();
    pT526.achievements = achv26.slice(0, 5);
    pT526.talents = ["f_iron_skin", "f_keen_edge", "f_bulwark", "f_sunder"];
    assert.strictEqual(TT26.available(pT526), 1, "E54: 5 Marks earned, 4 spent = 1 free");
    assert.strictEqual(TT26.canBuy(pT526, "f_iron_blood").reason, "no_points",
      "E54/D180: a Tier 5 Scar cannot be bought with 1 Mark");
    pT526.achievements = achv26.slice(0, 12);
    assert.strictEqual(TT26.available(pT526), 8, "E54: 12 Marks earned, 4 spent = 8 free");
    var buyT526 = TT26.buy(pT526, "f_iron_blood");
    assert.strictEqual(buyT526.ok, true, "E54/D180: 8 free Marks buy Iron Blood");
    assert.strictEqual(TT26.spent(pT526), 10, "E54: 4 x 1 + Iron Blood 6 = 10 Marks spent");
    assert.strictEqual(TT26.available(pT526), 2, "E54: 12 - 10 = 2 Marks still free");
    var t5Stats26 = P26.computeHeroStats(pT526.roster.kael, pT526);
    assert.strictEqual(t5Stats26.maxHp, Math.round(plainStats26.maxHp * 1.30),
      "E54: Iron Blood stacks with Iron Skin (+10 % + 20 %)");
    var pT5M26 = P26.createInitialPartyState();
    pT5M26.talents = ["m_deep_well", "m_arcane_focus", "m_swift_mind", "m_aether_font", "m_still_well"];
    assert.strictEqual(P26.computeHeroStats(pT5M26.roster.mirabel, pT5M26).maxMp, Math.round(baseLyra26.maxMp * 1.35),
      "E54: Still Well stacks with Deep Well (+15 % + 20 %)");
    var pT5G26 = P26.createInitialPartyState();
    pT5G26.talents = ["g_steady_hands", "g_swift_rhythm", "g_lucky_find", "g_harvest_feast", "g_old_roots"];
    assert.strictEqual(TT26.boosts(pT5G26).cyclePct, 0.30, "E54: Old Roots stacks with Swift Rhythm (15 % + 15 %)");
    assert.ok(Math.abs(TT26.effectiveCycle(oak26, pT5G26) - 2.1) < 1e-9, "E54: the oak cycle drops from 3.0 s to 2.1 s");
    assert.strictEqual(TT26.snapshot(pT5G26).nodeCost, 1, "E54: the snapshot keeps nodeCost = the base price");
    var snapCosts26 = TT26.snapshot(pT5G26).branches[2].nodes.map(function (nd) { return nd.cost; });
    assert.strictEqual(snapCosts26.join(","), "1,1,1,1,6", "E54: the snapshot prices each node (Tier 5 = 6)");
    var pFull26 = P26.createInitialPartyState();
    pFull26.achievements = achv26.slice();
    assert.strictEqual(TT26.totalPoints(pFull26), 30, "E54/D180: 30 Marks earned");
    TT26.allNodes().forEach(function (nd26) {
      assert.strictEqual(TT26.buy(pFull26, nd26.id).ok, true, "E54/D180: " + nd26.id + " can be bought with the full 30 Marks");
    });
    assert.strictEqual(TT26.spent(pFull26), 30, "E54/D180: the whole tree spends exactly 30 Marks");
    assert.strictEqual(TT26.available(pFull26), 0, "E54/D180: nothing is left over");
    P26.addGold(pFull26, 250);
    var resFull26 = TT26.respec(pFull26);
    assert.strictEqual(resFull26.ok, true, "E54: Lethean Absolution clears the full tree");
    assert.strictEqual(resFull26.refunded, 30, "E54: the respec returns all 30 Marks (6-Mark Scars included)");
    assert.strictEqual(TT26.available(pFull26), 30, "E54: all 30 Marks are free again");

    // Wiring (D88): the Skills modal renders + drives the tree; the runtime hooks are real.
    var ui26 = fs.readFileSync(path.join(rootDir, "src", "ui", "skillsUI.js"), "utf8");
    assert.ok(ui26.indexOf("data-talent-buy") !== -1 && ui26.indexOf("data-talent-respec") !== -1,
      "E13: the Skills modal renders buy + respec buttons");
    assert.ok(ui26.indexOf("TT.snapshot(app.partyState)") !== -1, "E13: the modal body comes from TalentTree.snapshot");
    assert.ok(ui26.indexOf("Talent tree that spends life-skill levels") === -1, "E13: the E8 \"Coming later\" card is gone (it became the tree)");
    assert.ok(ui26.indexOf("data-dev-trophy") !== -1, "E13: a Dev Tools row can grant a test trophy");
    var main26 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(main26.indexOf("runParty.talents = inheritedTalents.slice()") !== -1, "E13/D150: the run party inherits the party-wide tree");
    assert.ok(main26.indexOf("RPG.Engine.TalentTree.effectiveCycle") !== -1, "E13: the gather pill countdown follows the effective cycle");
    var we26 = fs.readFileSync(path.join(rootDir, "src", "engine", "worldEngine.js"), "utf8");
    assert.ok(we26.indexOf("RPG.Engine.TalentTree.effectiveCycle") !== -1, "E13: the live gather tick follows the effective cycle");
    var ls26 = fs.readFileSync(path.join(rootDir, "src", "engine", "lifeSkills.js"), "utf8");
    assert.ok(ls26.indexOf("treeBoosts(partyState)") !== -1, "E13: the gathering engine reads the tree boosts");
    var html26 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html26.indexOf('src="src/data/talentTree.js?v=') !== -1 && html26.indexOf('src="src/engine/talentTree.js?v=') !== -1,
      "E13: index.html loads the talent tree data + engine scripts");
    assert.ok(html26.indexOf('src="src/data/talentTree.js?v=') > html26.indexOf('src="src/data/achievements.js?v=') &&
      html26.indexOf('src="src/data/talentTree.js?v=') < html26.indexOf('src="src/data/heroes.js?v='),
      "E13: data/talentTree.js loads right after data/achievements.js");
    assert.ok(html26.indexOf('src="src/engine/talentTree.js?v=') > html26.indexOf('src="src/engine/party.js?v=') &&
      html26.indexOf('src="src/engine/talentTree.js?v=') < html26.indexOf('src="src/engine/battleEngine.js?v='),
      "E13: engine/talentTree.js loads after party.js and before battleEngine.js");
    var css26 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(css26.indexOf(".talent-branches {") !== -1 && css26.indexOf(".talent-node {") !== -1,
      "E13: the append-only .talent-* CSS block ships");
  })

  // 27. E10b — "Create Your Hero": the endgame Character Creator (D-E10b-1 · D-E10b-2).
  //     Archetype starter kits, collision-safe avatar ids, joinCreatedHero() replacing
  //     Character 1, the heroesCreated counter + the two Forge trophies, the creator modal.
  .then(function () {
    var CP27 = RPG.Data.CHARACTER_PARTS;
    var Av27 = RPG.Engine.Avatar;
    var P27 = RPG.Engine.Party;
    var Achv27 = RPG.Engine.Achievements;
    var Data27 = RPG.Data.ACHIEVEMENTS;
    var Gear27 = RPG.Data.GEAR;

    // (a) D-E10b-2 — every archetype carries its mirror hero's starter kit.
    var kits27 = {
      sword_shield: ["flame_brand", "knights_plate", "lion_crest"],
      staff_mage: ["storm_staff", "crimson_robe", "silver_charm"],
      heavy_blade: ["glacier_blade", "glacial_mail", null],
      dual_dagger: ["viper_dagger", "ranger_vest", "volt_ring"],
      archer: ["hunters_bow", null, null],
      spear_knight: ["sunlit_spear", null, null]
    };
    Object.keys(kits27).forEach(function (archId) {
      var arch27 = RPG.Data.getCharacterPart("archetypes", archId);
      assert.ok(arch27, "E10b: archetype " + archId + " exists");
      assert.ok(arch27.defaultGear && typeof arch27.defaultGear === "object",
        "E10b/D-E10b-2: archetype " + archId + " carries defaultGear");
      var got27 = [arch27.defaultGear.weapon || null, arch27.defaultGear.armor || null, arch27.defaultGear.accessory || null];
      assert.deepStrictEqual(got27, kits27[archId],
        "E10b/D-E10b-2: " + archId + " starter kit = " + kits27[archId].join(" / "));
      got27.forEach(function (g27) {
        if (g27) assert.ok(Gear27[g27], "E10b: starter kit gear " + g27 + " exists in RPG.Data.GEAR");
      });
    });

    // (b) the avatar template copies the kit (a created hero can be re-kitted after a reload).
    var av27a = Av27.createAvatar({ id: "custom_t_kit", archetype: "sword_shield", name: "Wren" });
    assert.ok(av27a, "E10b: createAvatar returns a hero");
    // (join, not deepStrictEqual: the sandbox realm has its own object prototype)
    assert.strictEqual(
      [av27a.template.defaultGear.weapon, av27a.template.defaultGear.armor, av27a.template.defaultGear.accessory].join("|"),
      "flame_brand|knights_plate|lion_crest",
      "E10b: the created template carries the archetype starter kit");
    av27a.template.defaultGear.weapon = null;
    assert.strictEqual(RPG.Data.getCharacterPart("archetypes", "sword_shield").defaultGear.weapon, "flame_brand",
      "E10b: the template kit is a copy — the archetype table is never mutated");

    // (c) collision-safe ids: Avatar's counter resets on reload, a saved custom_1 must never repeat.
    var fresh27 = Av27.freshAvatarId(["custom_1", "custom_2"]);
    assert.match(fresh27, /^custom_\d+$/, "E10b: freshAvatarId returns a custom_<n> id");
    assert.ok(["custom_1", "custom_2"].indexOf(fresh27) === -1,
      "E10b: freshAvatarId skips every taken id (" + fresh27 + ")");
    assert.notStrictEqual(Av27.freshAvatarId([fresh27]), fresh27, "E10b: freshAvatarId never hands out the same id twice");
    // (d) createEndgameParty(): one created avatar as Character 1 with its starter kit equipped,
    //     unlocked, and the rolled starter is silent — it does NOT count as a forged hero.
    var eg27 = P27.createEndgameParty({ avatar: { id: "custom_t_archer", archetype: "archer", name: "Wren" } });
    assert.ok(eg27, "E10b: createEndgameParty builds a party");
    assert.strictEqual(eg27.leaderLocked, false, "E10b: an endgame party starts unlocked (D-E10b-1)");
    assert.strictEqual(P27.getLeaderId(eg27), "custom_t_archer", "E10b: the created avatar is Character 1");
    assert.strictEqual(eg27.activeIds[0], "custom_t_archer", "E10b: Character 1 = activeIds[0] (D15)");
    var archer27 = eg27.roster.custom_t_archer;
    assert.ok(archer27 && archer27.equipment.weapon, "E10b/D-E10b-2: the created hero arrives with its starter weapon equipped");
    assert.strictEqual(archer27.equipment.armor, null, "E10b: an empty kit slot stays unequipped (Archer)");
    assert.strictEqual(eg27.inventory.length, 1, "E10b: the Archer starter kit is one piece (Gale Bow)");
    assert.strictEqual(eg27.stats.heroesCreated, 0, "E10b: the rolled endgame starter is silent — heroesCreated stays 0");
    assert.ok(Array.isArray(eg27.achievements) && Array.isArray(eg27.talents),
      "E10b: createEndgameParty carries the E36 trophies + E13 talents shape");
    assert.ok(!!eg27.companionMonster, "E10b: the starter Wayay still joins");

    // (e) joinCreatedHero(): replaces Character 1 (D-E10b-1) and grants the starter kit (D-E10b-2).
    var egMage27 = Av27.createAvatar({ id: "custom_t_mage", archetype: "staff_mage", name: "Mira" });
    var joined27 = P27.joinCreatedHero(eg27, egMage27);
    assert.ok(joined27, "E10b: joinCreatedHero accepts an unlocked party");
    assert.strictEqual(joined27.replacedHeroId, "custom_t_archer", "E10b/D-E10b-1: the old Character 1 is replaced");
    assert.strictEqual(eg27.roster.custom_t_archer, undefined, "E10b: the replaced hero leaves the roster");
    assert.strictEqual(P27.getLeaderId(eg27), "custom_t_mage", "E10b: the new hero is Character 1");
    assert.strictEqual(eg27.activeIds[0], "custom_t_mage", "E10b: the new hero takes activeIds[0]");
    assert.strictEqual(eg27.activeIds.indexOf("custom_t_archer"), -1, "E10b: the replaced hero leaves the active party");
    var bow27 = eg27.inventory.filter(function (g27) { return g27.gearId === "hunters_bow"; })[0];
    assert.ok(bow27, "E10b/D-E10b-1: the replaced hero's gear stays in the inventory");
    assert.strictEqual(bow27.equippedBy, null, "E10b/D-E10b-1: the replaced hero's gear is unequipped, never deleted");
    assert.strictEqual(joined27.newGearNames.join("|"),
      [Gear27.storm_staff.name, Gear27.crimson_robe.name, Gear27.silver_charm.name].join("|"),
      "E10b/D-E10b-2: the starter kit is granted (weapon + armor + accessory)");
    ["weapon", "armor", "accessory"].forEach(function (slot27) {
      var uid27 = egMage27.equipment[slot27];
      assert.ok(uid27, "E10b/D-E10b-2: " + slot27 + " is equipped on the new hero");
      var inst27 = eg27.inventory.filter(function (g27) { return g27.uid === uid27; })[0];
      assert.ok(inst27 && inst27.equippedBy === "custom_t_mage", "E10b: the " + slot27 + " instance is bound to the new hero");
    });
    assert.strictEqual(eg27.stats.heroesCreated, 1, "E10b/D151 scan: a real creation bumps heroesCreated");
    assert.strictEqual(joined27.ipSkills.length, 3, "E10b: the 3-piece starter kit grants 3 IP skills immediately");
    assert.strictEqual(P27.joinCreatedHero(eg27, Av27.createAvatar({ id: "custom_t_mage", archetype: "archer" })), null,
      "E10b: a roster id collision is refused");
    // (f) refusals: the campaign party is leader-locked → Kael always stays Character 1.
    var camp27 = P27.createInitialPartyState();
    assert.strictEqual(P27.joinCreatedHero(camp27, Av27.createAvatar({ id: "custom_t_camp", archetype: "archer" })), null,
      "E10b/D-E10b-1: a leader-locked campaign party refuses a created hero");
    assert.ok(camp27.roster.kael && P27.getLeaderId(camp27) === "kael",
      "E10b: the campaign's Character 1 is still Kael");
    assert.strictEqual(camp27.stats.heroesCreated, 0, "E10b: a refused join never bumps the counter");
    // (f2) the ★ Make Leader engine half: an endgame party stays reassignable, the campaign never.
    var lead27 = P27.createEndgameParty();
    var second27 = Av27.createAvatar({ id: "custom_t_second", archetype: "archer" });
    lead27.roster[second27.id] = second27;
    lead27.activeIds.push(second27.id);
    assert.strictEqual(P27.isLeaderLocked(lead27), false, "E10b: an endgame party is unlocked");
    assert.ok(P27.setLeader(lead27, second27.id), "E10b: setLeader moves an active hero into slot 1");
    assert.strictEqual(lead27.activeIds[0], second27.id, "E10b: the new leader now sits in slot 1");
    assert.strictEqual(P27.getLeaderId(lead27), second27.id, "E10b: leaderId follows the reassignment");
    assert.strictEqual(P27.setLeader(lead27, "nobody"), false, "E10b: setLeader refuses an unknown hero");
    assert.strictEqual(P27.setLeader(camp27, second27.id), false,
      "E10b: setLeader refuses a leader-locked campaign party");

    // (g) the trophies (D151 scan): heroesCreated counter + Forge a Hero / Hero Maker.
    assert.strictEqual(Achv27.defaultStats().heroesCreated, 0, "E10b: heroesCreated defaults to 0");
    assert.strictEqual(Achv27.valueFor("heroesCreated", eg27, {}), 1,
      "E10b: the counter reads back through Achievements.valueFor");
    var forged27 = Data27.filter(function (r27) { return r27.id === "forged_hero"; })[0];
    var maker27 = Data27.filter(function (r27) { return r27.id === "hero_maker"; })[0];
    assert.ok(forged27 && maker27, "E10b/D151 scan: forged_hero + hero_maker ship in the goal table");
    assert.strictEqual(forged27.statKey, "heroesCreated", "E10b: Forge a Hero reads heroesCreated");
    assert.strictEqual(Achv27.targetFor(forged27), 1, "E10b: Forge a Hero unlocks at 1 created hero");
    assert.strictEqual(maker27.statKey, "heroesCreated", "E10b: Hero Maker reads heroesCreated");
    assert.strictEqual(Achv27.targetFor(maker27), 6, "E10b: Hero Maker unlocks at 6 created heroes");
    var unlocked27 = Achv27.collect(eg27, {}).map(function (r27) { return r27.id; });
    assert.ok(unlocked27.indexOf("forged_hero") !== -1, "E10b/D151 scan: one real creation unlocks Forge a Hero");
    assert.ok(unlocked27.indexOf("hero_maker") === -1, "E10b: Hero Maker is still locked at 1 created hero");
    for (var n27 = 0; n27 < 5; n27++) {
      var extra27 = Av27.createAvatar({ id: "custom_t_more" + n27, archetype: "spear_knight", name: "Rook" });
      assert.ok(P27.joinCreatedHero(eg27, extra27), "E10b: creation " + (n27 + 2) + " joins the endgame party");
    }
    assert.strictEqual(eg27.stats.heroesCreated, 6, "E10b: six real creations counted");
    var unlocked27b = Achv27.collect(eg27, {}).map(function (r27) { return r27.id; });
    assert.ok(unlocked27b.indexOf("hero_maker") !== -1, "E10b: six creations unlock Hero Maker");
    // (h) the modal model (D88): every option comes from RPG.Data.CHARACTER_PARTS.
    if (!RPG.UI.CreatorUI) loadScript(sandbox, "src/ui/creatorUI.js");
    var CU27 = RPG.UI.CreatorUI;
    assert.ok(CU27 && typeof CU27.render === "function", "E10b: RPG.UI.CreatorUI ships");
    CU27.resetSelection();
    var zero27 = function () { return 0; };
    var sel27 = CU27.newSelection(zero27);
    assert.strictEqual(sel27.name, CP27.names[0], "E10b: newSelection(rng) picks the first name for rng() = 0");
    assert.strictEqual(sel27.archetype, CP27.archetypes[0].id, "E10b: newSelection(rng) picks the first archetype for rng() = 0");
    assert.strictEqual(sel27.hood, !!CP27.archetypes[0].hood, "E10b: the archetype brings its own hood silhouette");
    var partLists27 = { body: "bodies", skin: "skins", hair: "hairs", cloak: "cloaks", armor: "armors", accent: "accents" };
    Object.keys(partLists27).forEach(function (key27) {
      assert.strictEqual(sel27[key27], CP27[partLists27[key27]][0].id,
        "E10b: newSelection(rng) picks the first " + key27 + " option for rng() = 0");
    });
    assert.notStrictEqual(CU27.newSelection(function () { return 0.99; }).name, sel27.name,
      "E10b: a different roll gives a different look");
    assert.strictEqual(CU27.starterKitNames(RPG.Data.getCharacterPart("archetypes", "sword_shield")).join("|"),
      [Gear27.flame_brand.name, Gear27.knights_plate.name, Gear27.lion_crest.name].join("|"),
      "E10b: starterKitNames lists the archetype's 3-piece kit");
    assert.strictEqual(CU27.starterKitNames(RPG.Data.getCharacterPart("archetypes", "archer")).join("|"),
      [Gear27.hunters_bow.name].join("|"), "E10b: starterKitNames skips the empty kit slots");
    assert.strictEqual(typeof CU27.previewUrl(sel27), "string",
      "E10b: previewUrl degrades to an empty string without a canvas");

    var fakeBody27 = { innerHTML: "" };
    var view27 = CU27.render(fakeBody27, { app: {} });
    assert.ok(view27 && view27.selection, "E10b: CreatorUI.render returns the live selection");
    var html27c = fakeBody27.innerHTML;
    assert.strictEqual(CU27.selection(), view27.selection, "E10b: the selection survives reopening the modal");
    assert.ok(html27c.indexOf('id="creator-name"') !== -1, "E10b: the creator renders the name input");
    assert.ok(html27c.indexOf('data-creator-archetype="' + sel27.archetype + '"') !== -1,
      "E10b: the creator renders the archetype cards");
    assert.ok(html27c.indexOf('data-creator-part="skin"') !== -1, "E10b: the creator renders the part swatch rows");
    assert.ok(html27c.indexOf("data-creator-random") !== -1 && html27c.indexOf("data-creator-forge") !== -1,
      "E10b: the creator renders Randomize + Forge Hero");
    assert.ok(html27c.indexOf("data-creator-hood") !== -1, "E10b: the creator renders the hood toggle");
    assert.ok(html27c.indexOf("Starter kit:") !== -1 && html27c.indexOf(CU27.starterKitNames(view27.components.arch)[0]) !== -1,
      "E10b: the preview names the archetype's starter kit");
    assert.ok(html27c.indexOf("takes the place of Character 1") !== -1,
      "E10b: the preview tells the player Character 1 is replaced");
    assert.strictEqual(CU27.render({ innerHTML: "" }, null), null, "E10b: render() without a ctx is a safe no-op");
    CU27.resetSelection();
    // (i) the wiring: modal markup, script order, battleUI tracking, the app entry point, the CSS.
    var ui27 = fs.readFileSync(path.join(rootDir, "src", "ui", "creatorUI.js"), "utf8");
    assert.ok(ui27.indexOf("RPG.UI.CreatorUI = {") !== -1, "E10b: creatorUI.js exports RPG.UI.CreatorUI");
    assert.ok(ui27.indexOf("var joined = ctx.commit(state);") !== -1,
      "E10b/D88: Forge Hero commits through ctx.commit -> GameApp.createEndgameHero");
    var bu27 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(bu27.indexOf('creatorModal: document.getElementById("creator-modal")') !== -1,
      "E10b: battleUI caches #creator-modal");
    assert.ok(bu27.indexOf("BattleUI.prototype.openCreatorModal = function") !== -1,
      "E10b: battleUI.openCreatorModal opens the creator");
    assert.ok(bu27.indexOf('!!(this.els.creatorModal && !this.els.creatorModal.classList.contains("hidden"))') !== -1,
      "E10b: the creator modal pauses the world (isAnyModalOpen)");
    assert.ok(bu27.indexOf('if (this.els.creatorModal) this.els.creatorModal.classList.add("hidden");') !== -1,
      "E10b: closeAllModals closes the creator modal");
    assert.ok(bu27.indexOf("this.els.achievementsModal, this.els.journalModal, this.els.creatorModal") !== -1,
      "E10b + E39: the creator joins the Esc / backdrop-close list (beside the journal modal)");
    assert.ok(bu27.indexOf("data-open-creator") !== -1, "E10b: the Party modal carries the Create Hero button");
    assert.ok(bu27.indexOf("self.app.createEndgameHero(selection)") !== -1,
      "E10b: the modal body commits through the ONE app entry point");
    assert.ok(bu27.indexOf('if (next === "endgame") self.openCreatorModal();') !== -1,
      "E10b: switching to the endgame opens the creator");
    assert.ok(bu27.indexOf('data-set-leader="') !== -1,
      "E10b: the Party modal roster renders the ★ Make Leader button");
    assert.ok(bu27.indexOf("RPG.Engine.Party.setLeader(ps, heroId)") !== -1,
      "E10b: ★ Make Leader reassigns Character 1 through Party.setLeader");
    assert.ok(bu27.indexOf('querySelectorAll("[data-set-leader]")') !== -1,
      "E10b/D88: the ★ Make Leader button has a real click handler");
    var main27 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(main27.indexOf("GameApp.prototype.createEndgameHero = function") !== -1,
      "E10b: GameApp.createEndgameHero is the creator commit");
    assert.ok(main27.indexOf("RPG.Engine.Party.joinCreatedHero(this.partyState, hero)") !== -1,
      "E10b: the app entry point delegates to Party.joinCreatedHero");
    assert.ok(main27.indexOf("RPG.Engine.Avatar.freshAvatarId(this._takenHeroIds())") !== -1,
      "E10b: the app picks a collision-safe avatar id (roster + campaign drawer)");
    assert.ok(main27.indexOf('this._autosave("creator")') !== -1, "E10b: a created hero is autosaved");
    var html27 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html27.indexOf('id="creator-modal"') !== -1 && html27.indexOf('id="creator-modal-body"') !== -1,
      "E10b: index.html carries the #creator-modal markup");
    assert.ok(html27.indexOf('data-close-modal="creator-modal"') !== -1, "E10b: the creator modal has a Close button");
    var iCreator27 = html27.indexOf('src="src/ui/creatorUI.js?v=');
    assert.ok(iCreator27 !== -1, "E10b: index.html loads src/ui/creatorUI.js");
    assert.ok(iCreator27 > html27.indexOf('src="src/render/portraits.js?v=') && iCreator27 < html27.indexOf("src/main.js"),
      "E10b: creatorUI.js loads after portraits.js and before main.js");
    var css27 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(css27.indexOf(".creator-wrap {") !== -1 && css27.indexOf(".creator-swatch.is-on {") !== -1 &&
      css27.indexOf(".creator-arch.is-on {") !== -1, "E10b: the append-only .creator-* CSS block ships");
    assert.ok(css27.indexOf(".make-leader-btn {") !== -1 && css27.indexOf(".roster-actions {") !== -1,
      "E10b: the ★ Make Leader roster CSS ships");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E10b: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (the new counter defaults defensively)");
  })

  // 28. E52 — "Tether & Campfire" (F-04 · M-01 · M-04 · S-02 · D182–D186): the Field-Kit
  //     command, Tether Pull revival, the cross-fight IP carryover and the campfire pauses.
  .then(function () {
    var Items28 = RPG.Data.ITEMS;
    var Achv28 = RPG.Engine.Achievements;
    var P28 = RPG.Engine.Party;
    var B28 = RPG.Engine.BattleEngine;
    var RS28 = RPG.Engine.RunState;
    var Fire28 = RPG.Data.CAMPFIRE;

    // (a) the five Field-Kit items: priced, battle-only, stocked at Maren + the Red chests.
    var kitIds28 = ["viper_gall_antidote", "smelling_salts", "brass_lamp_oil", "silver_tipped_cartridge", "crystal_powder_charge"];
    kitIds28.forEach(function (id) {
      var def = Items28[id];
      assert.ok(def && def.fieldKit === true, "E52/F-04: " + id + " ships as a Field-Kit item");
      assert.ok(def.price > 0, "E52: " + id + " carries a price (Maren stocks it)");
      assert.ok(def.name && def.description, "E52: " + id + " has a name + description");
      assert.ok(!def.healHp && !def.healMp, "E52: " + id + " is battle-only (no out-of-battle heal fields)");
    });
    assert.strictEqual(Items28.viper_gall_antidote.cures, "poison", "E52: the Antidote cures Poison");
    assert.strictEqual(Items28.smelling_salts.cures, "stun", "E52: Smelling Salts clears Stun");
    assert.strictEqual(Items28.brass_lamp_oil.revivePct, 0.25, "E52/D181: Tether Pull revives at 25 % HP (no oil resource field)");
    assert.strictEqual(Items28.silver_tipped_cartridge.ignoresPhased, true, "E52/D182: the cartridge ignores Phased");
    assert.strictEqual(Items28.silver_tipped_cartridge.damage, 60, "E52/D182: fixed 60 damage to one foe");
    assert.strictEqual(Items28.crystal_powder_charge.damageAll, 45, "E52/D182: fixed 45 damage to every foe");
    var bagParty28 = P28.createInitialPartyState();
    assert.strictEqual(P28.useBagItem(bagParty28, "brass_lamp_oil"), null,
      "E52: a Field-Kit item never fires from the Global Bag modal");
    var stock28 = RPG.Data.VENDORS.elcid_merchant.stock;
    kitIds28.forEach(function (id) {
      assert.ok(stock28.indexOf(id) !== -1, "E52/D183: Maren the Provisioner stocks " + id);
    });
    var pool28 = RPG.Data.CAVE_TABLES.redLootPool;
    kitIds28.forEach(function (id) {
      assert.ok(pool28.indexOf(id) !== -1, "E52: a run's Red chests can drop " + id);
    });
    assert.strictEqual(pool28[3], "viper_dagger", "E52: the Field-Kit ids are appended — the old Red pool indices stay put");

    // (b) the real battle path: cure / revive / cartridge / charge + the bag is spent.
    var p28 = P28.createInitialPartyState();
    P28.addBagItem(p28, "viper_gall_antidote", 2);
    P28.addBagItem(p28, "smelling_salts", 1);
    P28.addBagItem(p28, "brass_lamp_oil", 1);
    P28.addBagItem(p28, "silver_tipped_cartridge", 1);
    P28.addBagItem(p28, "crystal_powder_charge", 2);
    var battle28 = new B28(p28, RPG.Data.ENCOUNTERS[0]);
    var heroes28 = battle28.getHeroes();
    var foes28 = battle28.getEnemies();
    assert.ok(heroes28.length >= 4 && foes28.length >= 1, "E52: the sandbox battle fields heroes + foes");
    heroes28.forEach(function (u) { u.hp = u.maxHp; });
    foes28.forEach(function (u) { u.hp = 500; u.maxHp = 500; });
    var actor28 = heroes28[0];
    function act28(action) {
      battle28.activeUnitId = actor28.id;
      battle28.phase = "player_input";
      return battle28.executeTurn(action);
    }
    var sick28 = heroes28[1];
    sick28.statuses.poison = 2;
    var curedEv28 = act28({ type: "item", itemId: "viper_gall_antidote", targetId: sick28.id });
    assert.ok(!sick28.statuses.poison, "E52/F-04: the Antidote cures Poison in battle");
    assert.ok(curedEv28.some(function (ev) { return ev.type === "float_text" && ev.text === "CURED"; }),
      "E52: the cure emits its presentation event through the real turn path");
    assert.strictEqual(p28.bag.viper_gall_antidote, 1, "E52: one Antidote was spent from the bag");
    act28({ type: "item", itemId: "viper_gall_antidote" });
    assert.strictEqual(p28.bag.viper_gall_antidote, 1, "E52: no Poisoned ally = nothing spent");
    var stunned28 = heroes28[2];
    stunned28.statuses.stun = 1;
    act28({ type: "item", itemId: "smelling_salts", targetId: stunned28.id });
    assert.ok(!stunned28.statuses.stun, "E52/F-04: Smelling Salts clears Stun in battle");
    assert.ok(!p28.bag.smelling_salts, "E52: the last Smelling Salts leaves the bag");
    var fallen28 = heroes28[3];
    fallen28.alive = false;
    fallen28.hp = 0;
    var entries28b = battle28.getFieldKitEntries(actor28);
    assert.ok(entries28b.filter(function (e) { return e.id === "brass_lamp_oil"; })[0].usable,
      "E52: with a hero down, Brass Lamp Oil is offered as usable");
    act28({ type: "item", itemId: "brass_lamp_oil", targetId: fallen28.id });
    assert.strictEqual(fallen28.alive, true, "E52/M-01: Tether Pull revives the fallen hero in battle");
    assert.strictEqual(fallen28.hp, Math.max(1, Math.floor(fallen28.maxHp * 0.25)),
      "E52/D181: the revived hero stands at 25 % of max HP");
    assert.strictEqual(p28.stats.revives, 1, "E52/D151 scan: the Tether Pull revive bumps the revives counter");
    assert.ok(Achv28.collect(p28, {}).some(function (r) { return r.id === "tether_mended"; }),
      "E52: the first revive unlocks Tether Mended");
    assert.ok(!p28.bag.brass_lamp_oil, "E52: the lamp oil is consumed");
    var phasedFoe28 = foes28[0];
    phasedFoe28.statuses.phased = 3;
    phasedFoe28.abilityId = "phase_shift";
    var foeHp28 = foes28.map(function (u) { return u.hp; });
    act28({ type: "item", itemId: "silver_tipped_cartridge", targetId: phasedFoe28.id });
    assert.strictEqual(phasedFoe28.hp, foeHp28[0] - 60, "E52/D182: the cartridge deals its fixed 60 through Phased");
    assert.strictEqual(foes28[1].hp, foeHp28[1], "E52: the cartridge hits one foe only");
    act28({ type: "item", itemId: "crystal_powder_charge" });
    assert.strictEqual(foes28[0].hp, foeHp28[0] - 60 - 45, "E52/D182: the charge hits the first foe for a fixed 45");
    assert.strictEqual(foes28[1].hp, foeHp28[1] - 45, "E52/D182: the charge hits every foe for a fixed 45");
    assert.strictEqual(p28.bag.crystal_powder_charge, 1, "E52: one charge was spent of two");
    var entries28c = battle28.getFieldKitEntries(actor28);
    assert.strictEqual(entries28c.filter(function (e) { return e.id === "viper_gall_antidote"; })[0].usable, false,
      "E52: an item with no legal target is listed but not usable");
    assert.strictEqual(entries28c.filter(function (e) { return e.id === "crystal_powder_charge"; })[0].usable, true,
      "E52: the charge stays usable while foes stand");

    // (c) the cross-fight IP carryover (M-04): 50 %, floor 25, cap 100.
    assert.strictEqual(B28.IP_CARRY_RATIO, 0.5, "E52: the carry ratio is 50 %");
    assert.strictEqual(B28.IP_CARRY_FLOOR, 25, "E52: the carry floor is 25");
    var carried28 = B28.carryIpFrom({ kael: 60, mirabel: 20, halvard: 100, vesper: 0 });
    assert.strictEqual(carried28.kael, 30, "E52/M-04: 50 % of the ending IP carries into the next fight");
    assert.strictEqual(carried28.mirabel, 25, "E52/M-04: the floor keeps a low IP at 25");
    assert.strictEqual(carried28.halvard, 50, "E52/M-04: 100 ending IP carries 50");
    assert.strictEqual(carried28.vesper, 25, "E52/M-04: even 0 ending IP returns at 25");
    assert.strictEqual(Object.keys(B28.carryIpFrom("junk")).length, 0, "E52: carryIpFrom(junk) is a safe empty map");
    var pCarry28 = P28.createInitialPartyState();
    var flat28 = new B28(pCarry28, RPG.Data.ENCOUNTERS[0]);
    assert.strictEqual(flat28.getHeroes()[0].ip, 25, "E52: outside a run every hero still starts at the flat 25 IP");
    var bCarry28 = new B28(pCarry28, RPG.Data.ENCOUNTERS[0], { startIp: carried28 });
    var hCarry28 = bCarry28.getHeroes();
    assert.strictEqual(hCarry28[0].ip, 30, "E52/M-04: the constructor seeds hero IP from startIp (Kael)");
    assert.strictEqual(hCarry28[2].ip, 50, "E52/M-04: the constructor seeds hero IP from startIp (Halvard)");
    assert.strictEqual(hCarry28[4].ip, 0, "E52: the companion never carries IP");
    hCarry28[0].ip = 77;
    var ending28 = bCarry28.getEndingIp();
    assert.strictEqual(ending28.kael, 77, "E52/M-04: getEndingIp() reads the closing hero IP");
    assert.strictEqual(Object.keys(ending28).length, 4, "E52: the ending map holds the four heroes, never the companion");
    // the hero-down tally the flawless-floor goal reads
    var battleKo28 = new B28(P28.createInitialPartyState(), RPG.Data.ENCOUNTERS[0]);
    assert.strictEqual(battleKo28.heroKos, 0, "E52: a fresh battle has no hero down");
    var koVictim28 = battleKo28.getHeroes()[1];
    koVictim28.hp = 1;
    battleKo28._applyAttackHit(battleKo28.getEnemies()[0], koVictim28, { stat: "str", power: 3, element: "physical" }, []);
    assert.strictEqual(koVictim28.alive, false, "E52: the heavy hit downs the hero");
    assert.strictEqual(battleKo28.heroKos, 1, "E52/D151 scan: a downed hero bumps heroKos (voids the flawless floor)");

    // (d) the run-state carry (defensive default, junk-proof) — SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4).
    var meta28 = {};
    var runP28 = RS28.enter(P28.createInitialPartyState(), meta28, "phenomenon-e52test");
    assert.ok(runP28, "E52: a test run enters");
    assert.strictEqual(RS28.getRun(meta28).carryIp, null, "E52: a fresh run carries no IP");
    var setCarry28 = RS28.setCarryIp(meta28, { kael: 88, mirabel: "junk", bad: -4 });
    assert.strictEqual(setCarry28.kael, 88, "E52: setCarryIp stores the ending IP map on the run");
    assert.strictEqual(setCarry28.mirabel, undefined, "E52: junk values are dropped from the carry map");
    assert.strictEqual(RS28.getRun(meta28).carryIp.kael, 88, "E52: the carry survives the normalizeRun round-trip");
    assert.strictEqual(RS28.normalizeRun({ seed: "phenomenon-abc", carryIp: "junk" }).carryIp, null,
      "E52: a junk carryIp normalizes to null (old saves keep loading)");
    RS28.clearCarryIp(meta28);
    assert.strictEqual(RS28.getRun(meta28).carryIp, null, "E52: clearCarryIp drops the carry when the floor ends");

    // (e) the campfire interludes (S-02): floors 3 / 6 / 9, a 2-line banter, an optional meal.
    assert.ok(Fire28, "E52/S-02: RPG.Data.CAMPFIRE ships (src/data/campfire.js)");
    assert.strictEqual(Fire28.FLOORS.join(","), "3,6,9", "E52/S-02: campfires sit after floors 3, 6 and 9");
    assert.strictEqual(Fire28.isCampfireFloor(3), true, "E52: floor 3 ends at a campfire");
    assert.strictEqual(Fire28.isCampfireFloor(6), true, "E52: floor 6 ends at a campfire");
    assert.strictEqual(Fire28.isCampfireFloor(9), true, "E52: floor 9 ends at a campfire");
    assert.strictEqual(Fire28.isCampfireFloor(4), false, "E52: floor 4 has no campfire");
    assert.strictEqual(Fire28.isCampfireFloor("junk"), false, "E52: isCampfireFloor junk is a safe false");
    [3, 6, 9].forEach(function (f) {
      var b28 = Fire28.banterFor(f);
      assert.ok(b28 && b28.lines.length === 2, "E52/S-02: floor " + f + " carries a 2-line banter exchange");
      b28.lines.forEach(function (line) {
        assert.ok(line.speaker && line.text, "E52: every banter line names a speaker + its text");
      });
    });
    assert.strictEqual(Fire28.banterFor(5), null, "E52: no banter on a non-campfire floor");
    assert.strictEqual(Fire28.RATIONS.itemId, "camp_ration", "E52/D185: the campfire meal spends a Traveler's Ration");
    assert.strictEqual(Fire28.RATIONS.hpPct, 0.35, "E52/D185: the meal restores 35 % of max HP");
    assert.strictEqual(Fire28.RATIONS.mpPct, 0.35, "E52/D185: the meal restores 35 % of max MP");
    var pFire28 = P28.createInitialPartyState();
    pFire28.bag = {}; // the starter bag carries 2 rations — start from an empty one
    assert.strictEqual(Fire28.eatRation(pFire28), null, "E52: with no ration in the bag the meal is a no-op");
    P28.addBagItem(pFire28, "camp_ration", 1);
    pFire28.roster.kael.hp = 10;
    var kaelStats28 = P28.computeHeroStats(pFire28.roster.kael, pFire28);
    var fed28 = Fire28.eatRation(pFire28);
    assert.ok(fed28 && fed28.healed.length >= 4, "E52: one ration feeds the whole party (+ the companion)");
    assert.strictEqual(pFire28.roster.kael.hp, Math.min(kaelStats28.maxHp, 10 + Math.ceil(kaelStats28.maxHp * 0.35)),
      "E52/D185: a hero gains 35 % of max HP, clamped at the maximum");
    assert.ok(!pFire28.bag.camp_ration, "E52: the ration is consumed");
    assert.strictEqual(Fire28.eatRation(pFire28), null, "E52: a second meal needs a second ration");

    // (f) the three new Trophies (D151 scan): counters, goals, unlock + 1 point each (D150).
    assert.strictEqual(Achv28.defaultStats().revives, 0, "E52: revives defaults to 0");
    assert.strictEqual(Achv28.defaultStats().campfires, 0, "E52: campfires defaults to 0");
    assert.strictEqual(Achv28.defaultStats().flawlessFloors, 0, "E52: flawlessFloors defaults to 0");
    assert.strictEqual(JSON.stringify(Achv28.normalizeStats({ kills: 3 }).revives), "0",
      "E52: an old save's stats rehydrate the new counters to 0");
    var goalIds28 = RPG.Data.ACHIEVEMENTS.map(function (r) { return r.id; });
    ["tether_mended", "campfire_embers", "unbroken_floor"].forEach(function (id) {
      assert.ok(goalIds28.indexOf(id) !== -1, "E52/D151 scan: " + id + " ships in the goal table");
    });
    var pAch28 = P28.createInitialPartyState();
    assert.strictEqual(Achv28.collect(pAch28, {}).length, 0, "E52: the three new goals never unlock for free");
    Achv28.bump(pAch28, "revives", 1);
    assert.ok(Achv28.collect(pAch28, {}).some(function (r) { return r.id === "tether_mended"; }),
      "E52: the first revive unlocks Tether Mended");
    Achv28.bump(pAch28, "campfires", 1);
    assert.ok(Achv28.collect(pAch28, {}).some(function (r) { return r.id === "campfire_embers"; }),
      "E52: the first campfire unlocks Embers in the Dark");
    Achv28.bump(pAch28, "flawlessFloors", 2);
    assert.ok(!Achv28.collect(pAch28, {}).some(function (r) { return r.id === "unbroken_floor"; }),
      "E52: two flawless floors are not enough");
    Achv28.bump(pAch28, "flawlessFloors", 1);
    assert.ok(Achv28.collect(pAch28, {}).some(function (r) { return r.id === "unbroken_floor"; }),
      "E52: three flawless floors unlock Not One Down");
    assert.strictEqual(Achv28.points(pAch28), 3, "E52/D150: each new trophy is exactly 1 skill-tree point");
    assert.strictEqual(Achv28.valueFor("revives", p28, {}), 1, "E52: valueFor reads the live revives counter");

    // (g) the wiring (D88): command dock, campfire card, run loop, markup, CSS, SFX bible.
    var RJ28 = RPG.UI.RunUI;
    var fireHtml28 = RJ28.campfireHtml({ partyState: pFire28 }, 3);
    assert.ok(fireHtml28.indexOf("Campfire — Floor 3") !== -1, "E52/D88: the campfire card names its floor");
    assert.ok(fireHtml28.indexOf('data-campfire-continue="1"') !== -1, "E52: the card carries the Continue button");
    assert.ok(fireHtml28.indexOf('data-campfire-eat="1"') !== -1, "E52: the card carries the optional meal button");
    assert.ok(fireHtml28.indexOf("Kael:") !== -1, "E52: the banter renders with its speakers");
    assert.ok(fireHtml28.indexOf("disabled") !== -1, "E52: with no ration left the meal is disabled — Continue never is");
    assert.ok(typeof RJ28.showCampfire === "function" && typeof RJ28.hideCampfire === "function",
      "E52: RunUI exports showCampfire / hideCampfire");
    var ui28 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(ui28.indexOf('data-cmd="item"') !== -1 && ui28.indexOf("Field-Kit</strong>") !== -1,
      "E52/F-04: the command dock carries the Field-Kit button");
    assert.ok(ui28.indexOf('this.menuMode === "item"') !== -1, "E52: the command panel renders the Field-Kit submenu");
    assert.ok(ui28.indexOf("BattleUI.prototype._selectFieldKitItem = function") !== -1,
      "E52/D88: picking an item opens its target picker through a real handler");
    assert.ok(ui28.indexOf('e.key === "6"') !== -1, "E52: the 6 key opens the Field-Kit menu");
    assert.ok(ui28.indexOf('payload.itemId = this.pendingAction.itemId') !== -1,
      "E52/D88: the confirmed target carries the item id to the engine");
    assert.ok(ui28.indexOf('campfireModal: document.getElementById("campfire-modal")') !== -1 && 
      ui28.indexOf('!!(this.els.campfireModal && !this.els.campfireModal.classList.contains("hidden"))') !== -1,
      "E52: the campfire card pauses the world (isAnyModalOpen)");
    var main28 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(main28.indexOf("GameApp.prototype._openCampfire = function") !== -1, "E52: main opens the campfire pause on floors 3/6/9");
    assert.ok(main28.indexOf("GameApp.prototype.closeCampfire = function") !== -1,
      "E52/D88: Continue leaves the campfire through closeCampfire");
    assert.ok(main28.indexOf("GameApp.prototype._descendRunFloor = function") !== -1,
      "E52: the floor bank + descent live in _descendRunFloor");
    assert.ok(main28.indexOf("if (this._campfireFloor === run.floor) return this._openCampfire(run.floor);") !== -1,
      "E52: a second tap on the same stairs never double-banks the floor");
    assert.ok(main28.indexOf('"flawlessFloors"') !== -1 && main28.indexOf('"campfires"') !== -1,
      "E52/D151 scan: main bumps the flawless-floor + campfire counters");
    assert.ok(main28.indexOf("RPG.Engine.BattleEngine.carryIpFrom(runForCarry.carryIp)") !== -1,
      "E52/M-04: startEncounter seeds the fight with the carried IP");
    assert.ok(main28.indexOf("RunState.setCarryIp(this.gameMeta, this.engine.getEndingIp())") !== -1,
      "E52/M-04: returnToWorld stores the ending IP on the run");
    assert.ok(main28.indexOf("RunState.clearCarryIp(this.gameMeta)") !== -1,
      "E52/M-04: the carry is dropped when the floor ends");
    var html28 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html28.indexOf('id="campfire-modal"') !== -1 && html28.indexOf('id="campfire-modal-body"') !== -1,
      "E52: index.html carries the #campfire-modal markup");
    var iCamp28 = html28.indexOf('src="src/data/campfire.js?v=');
    assert.ok(iCamp28 > html28.indexOf('src="src/data/caveTables.js?v=') && iCamp28 < html28.indexOf("src/main.js"),
      "E52: campfire.js loads after caveTables.js and before main.js");
    var css28 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(css28.indexOf(".campfire-wrap {") !== -1 && css28.indexOf("grid-area: item;") !== -1,
      "E52: the append-only .campfire-* CSS + the desktop Field-Kit grid row ship");
    var sfb28 = fs.readFileSync(path.join(rootDir, "docs", "SFX_BIBLE.md"), "utf8");
    assert.ok(sfb28.indexOf("revive_chime") !== -1 && sfb28.indexOf("campfire_ignite") !== -1,
      "E52/D153: both new sounds are spec'd in the SFX bible as planned keys");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4,
      "E52: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (the three new counters default defensively)");
  })

  .then(function () {
    // 29. E57 "Affinity Code" — the 10-element affinity chart (GENERAL_BIBLE §4.1 / §5.7):
    // the 3 new elements, the immune / absorb tiers, the six hero backstory weaknesses
    // (both hero files), the blight reclassification, the monster matrix + the 3 new
    // statuses, wired through battleEngine and the 2 new Trophies (D151 scan). Data +
    // formulas only; SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4).
    var P29 = RPG.Engine.Party;
    var B29 = RPG.Engine.BattleEngine;
    var Achv29 = RPG.Engine.Achievements;
    var F29 = RPG.Engine.Formulas;
    // (a) the 10 elements + the 5 affinity tiers.
    ["physical", "ballistic", "fire", "ice", "lightning", "water", "earth", "blight", "holy", "phantom"].forEach(function (id) {
      var e29 = RPG.Data.ELEMENTS[id];
      assert.ok(e29, "E57/F-02: element '" + id + "' ships in ELEMENTS");
      assert.ok(e29.name && e29.short && e29.color && e29.bg, "E57: element '" + id + "' carries name / short / colour tokens");
    });
    assert.strictEqual(Object.keys(RPG.Data.ELEMENTS).length, 10, "E57/D178: the chart is exactly 10 elements (7 -> 10)");
    assert.strictEqual(RPG.Data.ELEMENTS.ballistic.short, "BAL", "E57: ballistic is BAL");
    assert.strictEqual(RPG.Data.ELEMENTS.earth.short, "ERT", "E57: earth is ERT");
    assert.strictEqual(RPG.Data.ELEMENTS.blight.short, "BLT", "E57: blight is BLT");
    var M29 = RPG.Data.ELEMENT_MULTIPLIERS;
    assert.strictEqual(M29.weak, 1.5, "E57: weak stays 1.5x");
    assert.strictEqual(M29.normal, 1.0, "E57: normal stays 1.0x");
    assert.strictEqual(M29.resist, 0.5, "E57: resist stays 0.5x");
    assert.strictEqual(M29.immune, 0.0, "E57: the immune tier is 0.0x");
    assert.strictEqual(M29.absorb, -0.5, "E57: the absorb tier is -0.5x");

    // (b) the hero backstory weaknesses — heroes.js AND characterParts.js carry the same six rows.
    var heroAff29 = {
      kael: { weak: ["phantom"], resist: ["fire"], arch: "sword_shield" },
      mirabel: { weak: ["ballistic"], resist: ["ice", "phantom"], arch: "staff_mage" },
      halvard: { weak: ["lightning"], resist: ["physical", "earth"], arch: "heavy_blade" },
      vesper: { weak: ["fire"], resist: ["lightning", "blight"], arch: "dual_dagger" },
      gideon: { weak: ["blight"], resist: ["ice", "earth"], arch: "archer" },
      astrid: { weak: ["water"], resist: ["fire", "ballistic"], arch: "spear_knight" }
    };
    var archToHero29 = {};
    Object.keys(heroAff29).forEach(function (id) {
      var row29 = heroAff29[id];
      archToHero29[row29.arch] = id;
      var h29 = RPG.Data.HEROES[id];
      assert.ok(h29, "E57: hero " + id + " exists");
      assert.strictEqual(JSON.stringify(h29.weaknesses), JSON.stringify(row29.weak), "E57/F-03: " + id + " carries its backstory weakness (§4.1)");
      assert.strictEqual(JSON.stringify(h29.resistances), JSON.stringify(row29.resist), "E57/F-03: " + id + " carries its backstory resistances (§4.1)");
      assert.strictEqual(h29.resistances.indexOf("holy"), -1, "E57/F-01: " + id + " never resists holy (gideon's dead holy resist is gone)");
      assert.ok(RPG.Data.ELEMENTS[h29.weaknesses[0]], "E57: " + id + "'s weakness is a real element id");
    });
    var archs29 = RPG.Data.CHARACTER_PARTS.archetypes;
    assert.strictEqual(archs29.length, 6, "E57: characterParts.js still carries the 6 archetypes");
    archs29.forEach(function (a29) {
      var hid29 = archToHero29[a29.id];
      assert.ok(hid29, "E57: archetype " + a29.id + " maps to a lore hero");
      assert.strictEqual(JSON.stringify(a29.weaknesses), JSON.stringify(heroAff29[hid29].weak), "E57/F-03: characterParts " + a29.id + " mirrors " + hid29 + "'s weakness (the two-file trap)");
      assert.strictEqual(JSON.stringify(a29.resistances), JSON.stringify(heroAff29[hid29].resist), "E57/F-03: characterParts " + a29.id + " mirrors " + hid29 + "'s resistances");
    });
    // (c) the affinity reader: immune -> absorb -> weak -> resist -> normal; holy stays unresistable.
    var tgt29 = { weaknesses: ["fire"], resistances: ["ice"], immunities: ["water"], absorbs: ["blight"] };
    assert.strictEqual(F29.getElementAffinity(tgt29, "water").type, "immune", "E57: immunities resolve before everything else");
    assert.strictEqual(F29.getElementAffinity(tgt29, "water").multiplier, 0.0, "E57: the immune multiplier is 0.0");
    assert.strictEqual(F29.getElementAffinity(tgt29, "blight").type, "absorb", "E57: absorbs resolve before weak / resist");
    assert.strictEqual(F29.getElementAffinity(tgt29, "blight").multiplier, -0.5, "E57: the absorb multiplier is -0.5");
    assert.strictEqual(F29.getElementAffinity(tgt29, "fire").type, "weak", "E57: weaknesses stay 1.5x");
    assert.strictEqual(F29.getElementAffinity(tgt29, "ice").type, "resist", "E57: resistances stay 0.5x");
    assert.strictEqual(F29.getElementAffinity(tgt29, "earth").type, "normal", "E57: an unlisted element is normal");
    var holyTgt29 = { weaknesses: [], resistances: ["holy"], immunities: ["holy"], absorbs: ["holy"] };
    assert.strictEqual(F29.getElementAffinity(holyTgt29, "holy").type, "normal", "E57/F-01: holy ignores resistances, immunities and absorbs");
    assert.strictEqual(F29.getElementAffinity({ weaknesses: ["holy"] }, "holy").type, "weak", "E57: holy still lands a weakness where one is listed");

    // (d) calculateDamage resolves the two new tiers before the roll.
    var atk29 = { stats: { str: 40, int: 40 }, statuses: {} };
    var immTarget29 = { stats: { armour: 10, int: 10 }, statuses: {}, weaknesses: [], resistances: [], immunities: ["blight"] };
    var immRes29 = F29.calculateDamage(atk29, immTarget29, { element: "blight", power: 1.2 });
    assert.strictEqual(immRes29.amount, 0, "E57: an immune hit deals 0 damage");
    assert.strictEqual(immRes29.affinity, "immune", "E57: calculateDamage reports the immune affinity");
    var absTarget29 = { stats: { armour: 10, int: 10 }, statuses: {}, weaknesses: [], resistances: [], absorbs: ["fire"] };
    var absRes29 = F29.calculateDamage(atk29, absTarget29, { element: "fire", power: 1.2 });
    assert.strictEqual(absRes29.amount, 0, "E57: an absorbed hit deals 0 damage");
    assert.strictEqual(absRes29.affinity, "absorb", "E57: calculateDamage reports the absorb affinity");
    assert.ok(absRes29.absorbed > 0, "E57: an absorbed hit carries the heal amount the engine applies");

    // (e) the blight reclassification (F-02).
    ["toxic_mist", "ip_venom_fang", "monster_acid_spit", "monster_plague_burst", "enemy_acid_spit", "enemy_dark_flare"].forEach(function (skId) {
      var sk29 = RPG.Data.SKILLS[skId];
      assert.ok(sk29, "E57: skill " + skId + " exists");
      assert.strictEqual(sk29.element, "blight", "E57/F-02: " + skId + " is reclassified to blight");
    });
    // (f) the monster affinity matrix (§5.7) + the enemy mirror.
    var mono29 = RPG.Data.MONSTERS;
    var matrix29 = {
      blighted_carrion: { element: "blight", elements: ["blight"], weak: ["fire", "holy"], resist: ["blight", "water"] },
      skeletal_revenant: { element: "physical", elements: ["physical", "blight"], weak: ["holy", "lightning"], resist: ["ballistic"] },
      blightwing_wraith: { element: "lightning", elements: ["lightning", "phantom"], weak: ["ice", "ballistic"], resist: ["lightning", "earth"] },
      ossuary_behemoth: { element: "ice", elements: ["ice", "earth"], weak: ["fire", "lightning"], resist: ["physical", "ice"], immune: ["blight"] },
      hollow_sovereign: { element: "blight", elements: ["blight", "lightning"], weak: ["holy", "ice"], resist: ["fire", "physical"], absorb: ["blight"] }
    };
    Object.keys(matrix29).forEach(function (mid29) {
      var sp29 = mono29[mid29];
      var row29 = matrix29[mid29];
      assert.strictEqual(sp29.element, row29.element, "E57: " + mid29 + " primary element is " + row29.element);
      assert.strictEqual(JSON.stringify(sp29.elements), JSON.stringify(row29.elements), "E57: " + mid29 + " element list");
      assert.strictEqual(JSON.stringify(sp29.weaknesses), JSON.stringify(row29.weak), "E57: " + mid29 + " weaknesses");
      assert.strictEqual(JSON.stringify(sp29.resistances), JSON.stringify(row29.resist), "E57: " + mid29 + " resistances");
      assert.strictEqual(JSON.stringify(sp29.immunities || []), JSON.stringify(row29.immune || []), "E57: " + mid29 + " immunities");
      assert.strictEqual(JSON.stringify(sp29.absorbs || []), JSON.stringify(row29.absorb || []), "E57: " + mid29 + " absorbs");
    });
    assert.strictEqual(JSON.stringify(mono29.wayay.weaknesses), '["lightning"]', "E57: Wayay's chart row is unchanged");
    assert.strictEqual(JSON.stringify(mono29.wayay.resistances), '["physical","ice"]', "E57: Wayay still resists physical + ice");
    Object.keys(RPG.Data.ENEMIES).forEach(function (eid29) {
      var en29 = RPG.Data.ENEMIES[eid29];
      var sp29b = mono29[en29.monsterId];
      assert.ok(sp29b, "E57: enemy " + eid29 + " has a species");
      assert.strictEqual(JSON.stringify(en29.weaknesses), JSON.stringify(sp29b.weaknesses), "E57: enemy " + eid29 + " mirrors its species weaknesses");
      assert.strictEqual(JSON.stringify(en29.resistances), JSON.stringify(sp29b.resistances), "E57: enemy " + eid29 + " mirrors its species resistances");
      assert.strictEqual(JSON.stringify(en29.immunities || []), JSON.stringify(sp29b.immunities || []), "E57: enemy " + eid29 + " mirrors its species immunities");
      assert.strictEqual(JSON.stringify(en29.absorbs || []), JSON.stringify(sp29b.absorbs || []), "E57: enemy " + eid29 + " mirrors its species absorbs");
    });

    // (g) the 3 new statuses (F-13) — data only, the 5 live rows untouched.
    ["poison", "stun", "atk_up", "def_up", "phased"].forEach(function (s29) {
      assert.ok(RPG.Data.STATUSES[s29], "E57: live status " + s29 + " is untouched");
    });
    ["tether_fray", "rot", "audited"].forEach(function (s29) {
      var st29 = RPG.Data.STATUSES[s29];
      assert.ok(st29 && st29.name && st29.short && st29.color && st29.bg && st29.description && st29.defaultTurns > 0 && st29.type === "debuff",
        "E57/F-13: status " + s29 + " ships as a full debuff row");
    });
    assert.strictEqual(RPG.Data.STATUSES.tether_fray.short, "FRY", "E57: Tether Fray is FRY");
    assert.strictEqual(RPG.Data.STATUSES.rot.short, "ROT", "E57: Rot is ROT");
    assert.strictEqual(RPG.Data.STATUSES.audited.short, "AUD", "E57: Audited is AUD");
    assert.ok(/25%/.test(RPG.Data.STATUSES.tether_fray.description) && /phantom/.test(RPG.Data.STATUSES.tether_fray.description) && /IP/.test(RPG.Data.STATUSES.tether_fray.description),
      "E57: Tether Fray reads +25 % phantom/holy taken, +30 % IP gain");
    assert.ok(/50%/.test(RPG.Data.STATUSES.rot.description) && /healing/i.test(RPG.Data.STATUSES.rot.description), "E57: Rot reads -50 % healing received");
    assert.ok(/25%/.test(RPG.Data.STATUSES.audited.description) && /ballistic/.test(RPG.Data.STATUSES.audited.description), "E57: Audited reads +25 % ballistic/physical taken");
    assert.strictEqual(Object.keys(RPG.Data.STATUSES).length, 8, "E57: the status pool is 5 live + 3 new");
    // (h) the battle engine: immune deals 0, absorb heals, both counters reach the Trophies.
    var bImm29 = new B29(P29.createInitialPartyState(), RPG.Data.ENCOUNTERS[1]);
    var behemoth29 = bImm29.getEnemies().filter(function (u) { return u.enemyId === "frost_golem"; })[0];
    assert.ok(behemoth29, "E57: the Frozen Ossuary carries the Calcified Choir (Ossuary Behemoth)");
    assert.strictEqual(behemoth29.immunities.indexOf("blight") !== -1, true, "E57: the immune showcase unit carries immunities[]");
    var hpBefore29 = behemoth29.hp;
    var immEvs29 = [];
    var immDealt29 = bImm29._applyAttackHit(bImm29.getHeroes()[0], behemoth29, { stat: "int", power: 1.0, element: "blight" }, immEvs29);
    assert.strictEqual(immDealt29, 0, "E57: the immune hit deals nothing");
    assert.strictEqual(behemoth29.hp, hpBefore29, "E57: an immune target keeps every HP");
    assert.ok(bImm29.log.some(function (l) { return /immune/i.test(typeof l === "string" ? l : (l && l.text) || ""); }), "E57: the battle log names the immunity");
    assert.ok(immEvs29.some(function (ev) { return ev.type === "float_text" && ev.text === "IMMUNE"; }), "E57: an IMMUNE float text is pushed");
    assert.ok(!immEvs29.some(function (ev) { return ev.type === "damage"; }), "E57: an immune hit never emits a damage event");
    assert.strictEqual(bImm29.partyState.stats.absorbSeen, 0, "E57: immunity is not an absorb (no Devourer credit)");

    var pAbs29 = P29.createInitialPartyState();
    var bAbs29 = new B29(pAbs29, RPG.Data.ENCOUNTERS[2]);
    var boss29 = bAbs29.getEnemies().filter(function (u) { return u.enemyId === "sinistral_warden"; })[0];
    assert.ok(boss29, "E57: the Hollow Sovereign (False Demiurge) is in the throne encounter");
    assert.strictEqual(boss29.absorbs.indexOf("blight") !== -1, true, "E57: the absorb showcase unit carries absorbs[]");
    boss29.hp = Math.floor(boss29.maxHp / 2);
    var bossHp29 = boss29.hp;
    var absEvs29 = [];
    var absDealt29 = bAbs29._applyAttackHit(bAbs29.getHeroes()[0], boss29, { stat: "int", power: 1.0, element: "blight" }, absEvs29);
    assert.strictEqual(absDealt29, 0, "E57: the absorbed hit deals nothing");
    assert.ok(boss29.hp > bossHp29, "E57: an absorb heals its target instead");
    assert.ok(boss29.hp <= boss29.maxHp, "E57: the absorb heal clamps at max HP");
    assert.ok(absEvs29.some(function (ev) { return ev.type === "float_text" && ev.text === "ABSORB"; }), "E57: an ABSORB float text is pushed");
    assert.strictEqual(pAbs29.stats.absorbSeen, 1, "E57/D151 scan: a witnessed absorb bumps the absorbSeen counter");

    // the weakness hit: a hero fire hit on the Blighted Carrion (weak to fire + holy).
    var pWeak29 = P29.createInitialPartyState();
    var bWeak29 = new B29(pWeak29, RPG.Data.ENCOUNTERS[0]);
    var slime29 = bWeak29.getEnemies().filter(function (u) { return u.enemyId === "emerald_slime"; })[0];
    var slimeHp29 = slime29.hp;
    bWeak29._applyAttackHit(bWeak29.getHeroes()[0], slime29, { stat: "int", power: 1.0, element: "fire" }, []);
    assert.ok(slime29.hp < slimeHp29, "E57: the fire weakness hits for real damage");
    assert.strictEqual(pWeak29.stats.weakHits, 1, "E57/D151 scan: a hero weakness hit bumps the weakHits counter");

    // (i) the 2 new Trophies (D151) — counters, goals, unlock + 1 point each (D150).
    assert.strictEqual(Achv29.defaultStats().weakHits, 0, "E57: weakHits defaults to 0");
    assert.strictEqual(Achv29.defaultStats().absorbSeen, 0, "E57: absorbSeen defaults to 0");
    var oldStats29 = Achv29.normalizeStats({ kills: 4 });
    assert.strictEqual(oldStats29.weakHits, 0, "E57: an old save's stats rehydrate weakHits to 0");
    assert.strictEqual(oldStats29.absorbSeen, 0, "E57: an old save's stats rehydrate absorbSeen to 0");
    var goalIds29 = RPG.Data.ACHIEVEMENTS.map(function (r) { return r.id; });
    ["weak_point", "the_devourer"].forEach(function (id29) {
      assert.ok(goalIds29.indexOf(id29) !== -1, "E57/D151 scan: " + id29 + " ships in the goal table");
    });
    var pAch29 = P29.createInitialPartyState();
    assert.strictEqual(Achv29.collect(pAch29, {}).length, 0, "E57: the two new goals never unlock for free");
    var freshWeak29 = Achv29.collect(pWeak29, {});
    assert.ok(freshWeak29.some(function (r) { return r.id === "weak_point"; }), "E57: the first weakness hit unlocks Weak Point");
    var freshAbs29 = Achv29.collect(pAbs29, {});
    assert.ok(freshAbs29.some(function (r) { return r.id === "the_devourer"; }), "E57: the first absorbed hit unlocks The Devourer");
    assert.ok(freshAbs29.every(function (r) { return r.id !== "weak_point"; }), "E57: a witnessed absorb never credits Weak Point");
    // E53 update: that same weak hit now also staggers the Carrion (M-03), so the party
    // banks Off Balance beside Weak Point — one hit, two trophies, 1 point each (D150).
    assert.ok(Achv29.snapshot(pWeak29, {}).unlocked.indexOf("weak_point") !== -1, "E57/D150: the first weakness hit unlocks Weak Point");
    assert.strictEqual(Achv29.points(pWeak29), 2, "E57/D150 + E53: Weak Point (1) + Off Balance from the stagger (1) = 2 skill-tree points");
    assert.strictEqual(Achv29.valueFor("weakHits", pWeak29, {}), 1, "E57: valueFor reads the live weakHits counter");
    assert.strictEqual(Achv29.valueFor("absorbSeen", pAbs29, {}), 1, "E57: valueFor reads the live absorbSeen counter");
    var dev29 = RPG.Data.getAchievement("the_devourer");
    assert.strictEqual(dev29.secret, true, "E57/D152: The Devourer is a secret row");
    var snap29 = Achv29.snapshot(pAch29, {});
    assert.strictEqual(snap29.total, 41, "E57 + E53 + E68 + E64 + E56 + E38 + E39: the snapshot now reports 41 goals (39 + E39's 2)");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E57: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (the two new counters default defensively)");
  })

  .then(function () {
    // 30. E53 "Read the Tell" — enemy AI archetypes + the boss posture cycle (M-02), Stagger
    // turn pushback (M-03), the three E57 status consumers (D188), the affinity-aware
    // Companion AI (M-05 · D190) and 3 new Trophies (D151 scan). SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4).
    var P30 = RPG.Engine.Party;
    var B30 = RPG.Engine.BattleEngine;
    var F30 = RPG.Engine.Formulas;
    var Achv30 = RPG.Engine.Achievements;
    var S30 = RPG.Data.SKILLS;

    // (a) data: the ai tags, the boss cycle, the 3 new enemy skills.
    assert.strictEqual(RPG.Data.ENEMIES.emerald_slime.ai, "instinctive", "E53/M-02: the Blighted Carrion stays instinctive");
    assert.strictEqual(RPG.Data.ENEMIES.frost_golem.ai, "instinctive", "E53/M-02: the Ossuary Behemoth stays instinctive");
    assert.strictEqual(RPG.Data.ENEMIES.volt_drake.ai, "predatory", "E53/M-02: the Blightwing Wraith is predatory");
    assert.strictEqual(RPG.Data.ENEMIES.goblin_raider.ai, "inquisitorial", "E53/M-02: the Skeletal Revenant is inquisitorial");
    assert.strictEqual(RPG.Data.ENEMIES.sinistral_warden.ai, "boss_cycle", "E53/M-02: the Hollow Sovereign runs the boss cycle");
    assert.strictEqual(JSON.stringify(RPG.Data.ENEMIES.sinistral_warden.bossCycle),
      JSON.stringify(["enemy_gather_tether", "enemy_false_intent_strike", "enemy_dark_flare"]), "E53/D187: the 3-posture cycle (Gather Tether -> False Intent Strike -> Crimson Flare)");
    RPG.Data.ENEMIES.sinistral_warden.bossCycle.forEach(function (id) {
      assert.ok(S30[id], "E53: boss cycle skill " + id + " ships in SKILLS");
    });
    assert.ok(RPG.Data.ENEMIES.goblin_raider.skills.indexOf("enemy_rot_edict") !== -1, "E53: the inquisitor carries Rot Edict");
    assert.ok(RPG.Data.ENEMIES.sinistral_warden.skills.indexOf("enemy_dark_flare") !== -1, "E53/D187: Crimson Flare reuses the shipped enemy_dark_flare");
    var knownAi30 = ["instinctive", "predatory", "inquisitorial", "boss_cycle"];
    Object.keys(RPG.Data.ENEMIES).forEach(function (eid) {
      var en = RPG.Data.ENEMIES[eid];
      assert.ok(!en.ai || knownAi30.indexOf(en.ai) !== -1, "E53: enemy " + eid + " carries a known ai tag");
    });
    var gt30 = S30.enemy_gather_tether, fis30 = S30.enemy_false_intent_strike, re30 = S30.enemy_rot_edict;
    [gt30, fis30, re30].forEach(function (sk) {
      assert.ok(sk && sk.kind === "enemy" && sk.mpCost === 0 && sk.description, "E53: " + (sk && sk.id) + " is a free enemy skill");
    });
    assert.strictEqual(gt30.category, "buff", "E53: Gather Tether is a buff-category cast (no damage)");
    assert.strictEqual(gt30.targetType, "enemy_all", "E53: Gather Tether reaches every hero");
    assert.strictEqual(gt30.element, "phantom", "E53: Gather Tether is phantom");
    assert.strictEqual(gt30.statusEffect.id, "tether_fray", "E53: Gather Tether applies tether_fray");
    assert.strictEqual(gt30.statusEffect.chance, 1, "E53: Gather Tether is a 100 % tether_fray");
    assert.strictEqual(gt30.statusEffect.turns, 3, "E53: tether_fray lasts 3 turns");
    assert.ok(!gt30.power, "E53: Gather Tether deals no damage");
    assert.strictEqual(fis30.category, "attack", "E53: False Intent Strike is an attack");
    assert.strictEqual(fis30.element, "lightning", "E53: False Intent Strike is lightning");
    assert.strictEqual(fis30.power, 1.75, "E53: False Intent Strike is the heavy (1.75x)");
    assert.strictEqual(fis30.targetType, "enemy_single", "E53: False Intent Strike hits one hero");
    assert.strictEqual(fis30.telegraph, true, "E53: False Intent Strike is the telegraphed heavy");
    assert.strictEqual(re30.category, "attack", "E53: Rot Edict is an attack");
    assert.strictEqual(re30.element, "blight", "E53: Rot Edict is blight");
    assert.strictEqual(re30.statusEffect.id, "rot", "E53: Rot Edict applies rot");
    assert.strictEqual(re30.statusEffect.chance, 0.7, "E53: Rot Edict is a 70 % rot");
    assert.ok(!S30.enemy_dark_flare.telegraph && !gt30.telegraph, "E53: only the heavy carries telegraph: true");
    // the unit init copies the archetype + cycle onto every enemy unit.
    var e53Party = P30.createInitialPartyState();
    var e53Engine = new B30(e53Party, RPG.Data.ENCOUNTERS[2]);
    var e53Boss = e53Engine.getEnemies().filter(function (u) { return u.enemyId === "sinistral_warden"; })[0];
    var e53Slime = e53Engine.getEnemies().filter(function (u) { return u.enemyId === "emerald_slime"; })[0];
    assert.strictEqual(e53Boss.ai, "boss_cycle", "E53: the boss unit carries its archetype");
    assert.strictEqual(e53Boss.bossCycle.length, 3, "E53: the boss unit carries its 3-posture cycle");
    assert.strictEqual(e53Boss.bossCycleIndex, 0, "E53: the cycle starts on Gather Tether");
    assert.strictEqual(e53Slime.ai, "instinctive", "E53: an instinctive enemy unit reads instinctive");
    assert.strictEqual(e53Engine.getEnemyIntent(e53Slime), null, "E53/D189: only a boss reports an intent (the NEXT pill)");
    assert.strictEqual(e53Engine.getEnemyIntent(e53Boss).skillId, "enemy_gather_tether", "E53: the boss's first tell is Gather Tether");
    assert.strictEqual(e53Engine.getEnemyIntent(e53Boss).telegraph, false, "E53: Gather Tether is not a telegraphed heavy");

    // (b) the boss cycle: skillChance ignored, 3 postures, the log telegraph.
    assert.strictEqual(e53Engine._chooseEnemyAction(e53Boss).skillId, "enemy_gather_tether", "E53/M-02: boss turn 1 = Gather Tether");
    assert.strictEqual(e53Boss.bossCycleIndex, 1, "E53: the cycle advances after choosing");
    assert.strictEqual(e53Engine.getEnemyIntent(e53Boss).skillId, "enemy_false_intent_strike", "E53: the next tell is False Intent Strike");
    assert.strictEqual(e53Engine.getEnemyIntent(e53Boss).telegraph, true, "E53: the heavy is flagged as the telegraph");
    assert.ok(e53Engine.log.some(function (l) { return /shifts posture/.test(l.text) && /False Intent Strike/.test(l.text); }),
      "E53/D189: the battle log telegraphs the next posture");
    e53Boss.skillChance = 0; // the cycle never rolls skillChance
    assert.strictEqual(e53Engine._chooseEnemyAction(e53Boss).skillId, "enemy_false_intent_strike", "E53: boss turn 2 = False Intent Strike even at skillChance 0");
    assert.strictEqual(e53Boss.bossCycleIndex, 2, "E53: the cycle moves to Crimson Flare");
    assert.strictEqual(e53Engine.getEnemyIntent(e53Boss).skillId, "enemy_dark_flare", "E53: the next tell is Crimson Flare");
    assert.strictEqual(e53Engine._chooseEnemyAction(e53Boss).skillId, "enemy_dark_flare", "E53: boss turn 3 = Crimson Flare");
    assert.strictEqual(e53Boss.bossCycleIndex, 0, "E53: the cycle wraps back to Gather Tether");

    // the real turn path: a Stunned boss loses its turn and the cycle does NOT advance.
    var stunParty30 = P30.createInitialPartyState();
    var stunEngine30 = new B30(stunParty30, RPG.Data.ENCOUNTERS[2]);
    var stunBoss30 = stunEngine30.getEnemies().filter(function (u) { return u.enemyId === "sinistral_warden"; })[0];
    stunBoss30.skillChance = 0;
    stunEngine30.turnQueue = [stunBoss30.id];
    stunEngine30.advanceTurn();
    assert.strictEqual(stunEngine30.phase, "enemy_turn", "E53: the boss's turn is an enemy turn");
    stunBoss30.statuses.stun = 1;
    var stunEvs30 = stunEngine30.executeTurn(null);
    assert.ok(stunEvs30.some(function (e) { return e.type === "float_text" && e.text === "STUNNED"; }), "E53: the Stun branch still fires");
    assert.strictEqual(stunBoss30.bossCycleIndex, 0, "E53: a Stunned boss never advances the posture cycle");
    assert.strictEqual(stunEngine30.getEnemyIntent(stunBoss30).skillId, "enemy_gather_tether", "E53: the tell stays on Gather Tether");
    stunEngine30.turnQueue = [stunBoss30.id];
    stunEngine30.advanceTurn();
    stunEngine30.executeTurn(null);
    assert.strictEqual(stunBoss30.bossCycleIndex, 1, "E53: the unstunned turn executes Gather Tether and advances");
    assert.strictEqual(stunEngine30.getEnemyIntent(stunBoss30).skillId, "enemy_false_intent_strike", "E53: the posture is now False Intent Strike");
    var frayedHeroes30 = stunEngine30.getAliveBySide("hero").filter(function (h) { return !!(h.statuses && h.statuses.tether_fray); });
    assert.strictEqual(frayedHeroes30.length, stunEngine30.getAliveBySide("hero").length, "E53: Gather Tether frays every hero's tether");
    assert.strictEqual(frayedHeroes30[0].statuses.tether_fray, 3, "E53: tether_fray is a 3-turn debuff");
    // (c) telegraph break: a weakness hit while the heavy is telegraphed steps the cycle back.
    var brkParty30 = P30.createInitialPartyState();
    var brkEngine30 = new B30(brkParty30, RPG.Data.ENCOUNTERS[2]);
    var brkBoss30 = brkEngine30.getEnemies().filter(function (u) { return u.enemyId === "sinistral_warden"; })[0];
    var brkHero30 = brkEngine30.getHeroes()[0];
    brkBoss30.bossCycleIndex = 1; // the tell is up (False Intent Strike)
    var brkEvs30 = [];
    brkEngine30._applyAttackHit(brkHero30, brkBoss30, { stat: "int", power: 1.0, element: "ice" }, brkEvs30);
    assert.strictEqual(brkBoss30.bossCycleIndex, 0, "E53/M-03: a weak hit breaks the tell — the cycle steps back");
    assert.strictEqual(brkEngine30.getEnemyIntent(brkBoss30).skillId, "enemy_gather_tether", "E53: the boss falls back to Gather Tether");
    assert.ok(brkEvs30.some(function (e) { return e.type === "float_text" && e.text === "TELL BROKEN"; }), "E53: TELL BROKEN floats over the boss");
    assert.strictEqual(brkParty30.stats.heaviesBroken, 1, "E53/D151 scan: the first broken tell bumps heaviesBroken");
    assert.ok(brkEngine30.log.some(function (l) { return /is broken/.test(l.text); }), "E53: the log names the broken heavy");
    var brkHp30 = brkBoss30.hp;
    brkEngine30._applyAttackHit(brkHero30, brkBoss30, { stat: "int", power: 1.0, element: "ice" }, []);
    assert.strictEqual(brkParty30.stats.heaviesBroken, 1, "E53: with the tell already broken a second weak hit does not credit it again");
    assert.ok(brkBoss30.hp < brkHp30, "E53: the boss still takes the weakness damage");

    // (d) Stagger: a weak hit pushes the enemy's pending turn 1 slot later (2 on a crit),
    // once per enemy per round, and carries into the next round when it already acted.
    var stgParty30 = P30.createInitialPartyState();
    var stgEngine30 = new B30(stgParty30, RPG.Data.ENCOUNTERS[1]);
    var stgGolem30 = stgEngine30.getEnemies().filter(function (u) { return u.enemyId === "frost_golem"; })[0];
    var stgHero30 = stgEngine30.getHeroes()[0];
    var stgOthers30 = stgEngine30.units.filter(function (u) { return u.alive && u.id !== stgGolem30.id; });
    var stgOrder30 = [stgHero30.id, stgGolem30.id, stgOthers30[0].id, stgOthers30[1].id];
    stgEngine30.turnQueue = stgOrder30.slice();
    var stgHp30 = stgGolem30.hp;
    var stgEvs30 = [];
    stgEngine30._applyAttackHit(stgHero30, stgGolem30, { stat: "int", power: 1.0, element: "fire" }, stgEvs30);
    assert.ok(stgGolem30.hp < stgHp30, "E53: the fire weakness hits the Ossuary Behemoth");
    assert.strictEqual(stgEngine30.turnQueue.indexOf(stgGolem30.id), 2, "E53/M-03: the weak hit pushes the golem one slot later in the turn queue");
    assert.ok(stgEvs30.some(function (e) { return e.type === "float_text" && e.text === "STAGGER"; }), "E53: a STAGGER float is pushed");
    assert.strictEqual(stgParty30.stats.staggers, 1, "E53/D151 scan: the first Stagger bumps the staggers counter");
    stgEngine30._applyAttackHit(stgHero30, stgGolem30, { stat: "int", power: 1.0, element: "fire" }, []);
    assert.strictEqual(stgEngine30.turnQueue.indexOf(stgGolem30.id), 2, "E53: a second weak hit in the same round does not push it again");
    assert.strictEqual(stgParty30.stats.staggers, 1, "E53: and it never double-counts the Stagger");
    stgGolem30.staggerRound = 0;
    stgEngine30.turnQueue = stgOrder30.slice();
    stgEngine30._maybeStaggerEnemy(stgHero30, stgGolem30, { affinity: "weak", isCrit: true }, []);
    assert.strictEqual(stgEngine30.turnQueue.indexOf(stgGolem30.id), 3, "E53: a critical weakness hit pushes 2 slots back");
    stgGolem30.staggerRound = 0;
    stgEngine30._maybeStaggerEnemy(stgHero30, stgGolem30, { affinity: "resist", isCrit: true }, []);
    assert.strictEqual(stgEngine30.turnQueue.indexOf(stgGolem30.id), 3, "E53: a resisted hit never staggers");
    // an enemy that already acted carries the pushback into next round's preview + sort
    var carryEngine30 = new B30(P30.createInitialPartyState(), RPG.Data.ENCOUNTERS[1]);
    var carryGolem30 = carryEngine30.getEnemies().filter(function (u) { return u.enemyId === "frost_golem"; })[0];
    carryEngine30.turnQueue = []; // the golem has already acted this round
    carryEngine30._maybeStaggerEnemy(carryEngine30.getHeroes()[0], carryGolem30, { affinity: "weak", isCrit: false }, []);
    assert.strictEqual(carryGolem30.staggerPush, 1, "E53: an enemy that already acted banks the pushback for the next round");
    var aliveCarry30 = carryEngine30.units.filter(function (u) { return u.alive; }).slice().sort(function (a, b) {
      if (b.stats.dex !== a.stats.dex) return b.stats.dex - a.stats.dex;
      if (a.side !== b.side) return a.side === "hero" ? -1 : 1;
      return a.slotIndex - b.slotIndex;
    });
    var idealIdx30 = aliveCarry30.map(function (u) { return u.id; }).indexOf(carryGolem30.id);
    carryEngine30.activeUnitId = null;
    var preview30 = carryEngine30.getUpcomingTurnOrder().map(function (u) { return u.id; });
    assert.strictEqual(preview30.indexOf(carryGolem30.id), Math.min(preview30.length - 1, idealIdx30 + 1),
      "E53: the turn-bar preview already shows the staggered enemy one slot later");
    var roundEngine30 = new B30(P30.createInitialPartyState(), RPG.Data.ENCOUNTERS[1]);
    var roundGolem30 = roundEngine30.getEnemies().filter(function (u) { return u.enemyId === "frost_golem"; })[0];
    var roundHero30 = roundEngine30.getHeroes()[0];
    roundGolem30.stats.dex = 100;   // the fastest unit by a mile
    roundHero30.stats.dex = 99;     // the runner-up
    roundGolem30.staggerPush = 1;   // carried from last round
    var roundOrder30 = roundEngine30._roundOrder(roundEngine30.units.filter(function (u) { return u.alive; }), true);
    assert.strictEqual(roundOrder30[0].id, roundHero30.id, "E53: a staggered fastest enemy drops behind the runner-up");
    assert.strictEqual(roundOrder30[1].id, roundGolem30.id, "E53: the carried pushback slides it exactly one slot");
    assert.strictEqual(roundGolem30.staggerPush, 0, "E53: the pushback is spent once");
    roundHero30.stats.dex = 1;      // now the golem is the clear first
    roundGolem30.staggerPush = 1;
    roundEngine30.turnQueue = [];
    roundEngine30._startNextRound();
    assert.strictEqual(roundGolem30.staggerPush, 0, "E53: _startNextRound spends the carried pushback");
    assert.strictEqual(roundEngine30.turnQueue[0], roundGolem30.id,
      "E53: the staggered golem drops behind the next unit and no longer opens the round");
    // (e) the other two archetypes: predatory hunts the lowest-HP% / Phased hero;
    // inquisitorial punishes 2+ buff stacks and Rots a caster not yet Rot-ed.
    var aiEngine30 = new B30(P30.createInitialPartyState(), RPG.Data.ENCOUNTERS[1]);
    var aiDrake30 = aiEngine30.getEnemies().filter(function (u) { return u.enemyId === "volt_drake"; })[0];
    var aiRaider30 = aiEngine30.getEnemies().filter(function (u) { return u.enemyId === "goblin_raider"; })[0];
    var aiHeroes30 = aiEngine30.getAliveBySide("hero");
    aiHeroes30.forEach(function (h) { h.hp = h.maxHp; h.statuses = {}; });
    var aiWeakling30 = aiHeroes30[2];
    aiWeakling30.hp = Math.max(1, Math.floor(aiWeakling30.maxHp * 0.2));
    aiDrake30.skillChance = 0;
    var aiPrey30 = aiEngine30._chooseEnemyAction(aiDrake30);
    assert.strictEqual(aiPrey30.type, "attack", "E53: the Wraith's predatory turn is a plain attack at skillChance 0");
    assert.strictEqual(aiPrey30.targetId, aiWeakling30.id, "E53/M-02: predatory hunts the lowest-HP% hero");
    aiDrake30.skillChance = 1;
    var aiClaw30 = aiEngine30._chooseEnemyAction(aiDrake30);
    assert.strictEqual(aiClaw30.type, "skill", "E53: predatory spends its skill on the lowest-HP% hero");
    assert.strictEqual(aiClaw30.skillId, "enemy_thunder_claw", "E53: the Wraith's strongest attack is Shock Claw");
    assert.strictEqual(aiClaw30.targetId, aiWeakling30.id, "E53: and it aims at the same prey");
    aiWeakling30.hp = aiWeakling30.maxHp;
    var aiPhased30 = aiHeroes30[0];
    aiPhased30.hp = aiPhased30.maxHp;
    aiPhased30.statuses.phased = 2;
    var aiHurt30 = aiHeroes30[1];
    aiHurt30.hp = Math.max(1, Math.floor(aiHurt30.maxHp * 0.5));
    var aiPhasedPick30 = aiEngine30._chooseEnemyAction(aiDrake30);
    assert.strictEqual(aiPhasedPick30.targetId, aiPhased30.id, "E53/M-02: predatory prefers a Phased hero over a lower-HP% unphased one");

    aiHeroes30.forEach(function (h) { h.hp = h.maxHp; h.statuses = {}; h.mp = 1; });
    var aiCaster30 = aiHeroes30[1];
    aiCaster30.mp = 80;
    var aiEdict30 = aiEngine30._chooseEnemyAction(aiRaider30);
    assert.strictEqual(aiEdict30.type, "skill", "E53/M-02: the inquisitor opens with Rot Edict");
    assert.strictEqual(aiEdict30.skillId, "enemy_rot_edict", "E53: the inquisitor's opener is enemy_rot_edict");
    assert.strictEqual(aiEdict30.targetId, aiCaster30.id, "E53: it Rots the fullest-MP hero (mp > 0)");
    aiCaster30.statuses.rot = 3;
    var aiEdictAgain30 = aiEngine30._chooseEnemyAction(aiRaider30);
    assert.ok(aiEdictAgain30.targetId !== aiCaster30.id, "E53: a Rot-ed caster is skipped — the next mp > 0 hero is picked");
    aiHeroes30.forEach(function (h) { h.statuses = {}; });
    var aiStacker30 = aiHeroes30[2];
    aiStacker30.statuses.atk_up = 3;
    aiStacker30.statuses.def_up = 3;
    var aiPunish30 = aiEngine30._chooseEnemyAction(aiRaider30);
    assert.strictEqual(aiPunish30.targetId, aiStacker30.id, "E53/M-02: a hero carrying 2+ buff stacks is the inquisitor's priority");
    assert.strictEqual(aiPunish30.type, "skill", "E53: the punishment is a skill");
    aiHeroes30.forEach(function (h) { h.statuses = {}; h.mp = 0; });
    aiRaider30.skillChance = 0;
    var aiFallback30 = aiEngine30._chooseEnemyAction(aiRaider30);
    assert.strictEqual(aiFallback30.type, "attack", "E53: with no casters and no buff stacks the inquisitor falls back to the instinctive roll");
    assert.strictEqual(aiEngine30.getUnit(aiFallback30.targetId).side, "hero", "E53: the fallback still targets a hero");
    // (f) affinity-aware Companion AI (M-05 · D190): the best (move, target) pair wins and
    // an immune / absorbing element is never picked.
    var soloP30 = P30.createInitialPartyState();
    soloP30.companionMonster.level = 5;
    var soloB30 = new B30(soloP30, { enemies: ["emerald_slime"] });
    var soloI30 = soloB30.getCompanionIntent();
    assert.strictEqual(soloI30.skillId, "wayay_echo", "E53/M-05: vs a water-resistant Carrion Wayay picks phantom Noumenal Echo over water Splash");
    assert.strictEqual(soloI30.targetId, soloB30.getEnemies()[0].id, "E53: the only foe is the target");
    var ccParty30 = P30.createInitialPartyState();
    var ccEngine30 = new B30(ccParty30, RPG.Data.ENCOUNTERS[2]);
    var ccBoss30 = ccEngine30.getEnemies().filter(function (u) { return u.enemyId === "sinistral_warden"; })[0];
    var ccWayay30 = ccEngine30.getCompanionUnit();
    var blightBomb30 = { id: "test_blight_bomb", element: "blight", category: "attack", power: 4.0, targetType: "enemy_single" };
    var icePick30 = { id: "test_ice_pick", element: "ice", category: "attack", power: 1.2, targetType: "enemy_single" };
    var ccAbsorb30 = ccEngine30._companionAttackAction(ccWayay30, [blightBomb30], [ccBoss30]);
    assert.ok(ccAbsorb30 && ccAbsorb30.skillId !== "test_blight_bomb",
      "E53/M-05: a blight-absorbing boss is never fed blight, however big the move");
    assert.strictEqual(ccAbsorb30.type, "attack", "E53: with only an absorbing move on offer the Companion falls back to the plain attack");
    var ccWeak30 = ccEngine30._companionAttackAction(ccWayay30, [RPG.Data.SKILLS.wayay_echo, icePick30], [ccBoss30]);
    assert.strictEqual(ccWeak30.skillId, "test_ice_pick", "E53/M-05: weak ice (1.2 x 1.5 = 1.8) beats phantom Echo (1.5 x 1.0) on the Hollow Sovereign");
    assert.strictEqual(ccWeak30.targetId, ccBoss30.id, "E53: the weak-element target is the pick");
    var immEngine30 = new B30(P30.createInitialPartyState(), RPG.Data.ENCOUNTERS[1]);
    var immGolem30 = immEngine30.getEnemies().filter(function (u) { return u.enemyId === "frost_golem"; })[0];
    var immPick30 = immEngine30._companionAttackAction(immEngine30.getCompanionUnit(), [blightBomb30], [immGolem30]);
    assert.ok(immPick30 && immPick30.skillId !== "test_blight_bomb", "E53/M-05: a blight-immune behemoth is never fed blight either");
    var ccEvs30 = [];
    ccEngine30._applyAttackHit(ccWayay30, ccBoss30, { stat: "int", power: 1.0, element: "ice" }, ccEvs30);
    assert.strictEqual(ccParty30.stats.companionWeakHits, 1, "E53/D151 scan: a Companion weakness hit bumps companionWeakHits");
    // (g) the three E57 status consumers (D188 · Formulas.STATUS_TUNING). The RNG is pinned
    // to its midpoint for the damage comparisons so every number is exact.
    var T30 = F30.STATUS_TUNING;
    assert.strictEqual(T30.tetherFrayDamageBonus, 0.25, "E53: Tether Fray is +25 % phantom/holy damage taken");
    assert.strictEqual(T30.tetherFrayIpBonus, 0.30, "E53: Tether Fray is +30 % IP on hit");
    assert.strictEqual(T30.auditedDamageBonus, 0.25, "E53: Audited is +25 % ballistic/physical damage taken");
    assert.strictEqual(T30.rotHealMult, 0.5, "E53: Rot is -50 % healing received");
    var atk30 = { stats: { str: 40, int: 40 }, statuses: {} };
    function dmg30(statuses, element) {
      var tgt = { stats: { armour: 10, int: 10 }, statuses: statuses || {}, weaknesses: [], resistances: [] };
      return F30.calculateDamage(atk30, tgt, { stat: "int", power: 1.2, element: element }).amount;
    }
    var realNext30 = RPG.Rand.next;
    RPG.Rand.next = function () { return 0.5; }; // variance midpoint -> 1.0x, no crit (stat mag)
    try {
      assert.strictEqual(dmg30({}, "phantom"), 87, "E53: the baseline phantom hit is 87 (mid-variance)");
      assert.strictEqual(dmg30({ tether_fray: 3 }, "phantom"), 108, "E53: tether_fray takes the phantom hit 87 -> 108 (+25 %)");
      assert.strictEqual(dmg30({ tether_fray: 3 }, "holy"), 108, "E53: tether_fray takes the holy hit 87 -> 108 (+25 %)");
      assert.strictEqual(dmg30({ tether_fray: 3 }, "fire"), 87, "E53: tether_fray leaves fire at 87");
      assert.strictEqual(dmg30({ audited: 3 }, "physical"), 108, "E53: audited takes the physical hit 87 -> 108 (+25 %)");
      assert.strictEqual(dmg30({ audited: 3 }, "ballistic"), 108, "E53: audited takes the ballistic hit 87 -> 108 (+25 %)");
      assert.strictEqual(dmg30({ audited: 3 }, "ice"), 87, "E53: audited leaves ice at 87");
    } finally {
      RPG.Rand.next = realNext30;
    }
    assert.strictEqual(F30.calculateIpGainOnHit(40, 400, false), 19, "E53: the base IP gain on a 10 % hit is 19");
    assert.strictEqual(F30.calculateIpGainOnHit(40, 400, false, { tetherFray: true }), 25, "E53: tether_fray raises the IP gain by 30 % (19 -> 25)");
    assert.strictEqual(F30.adjustHealingReceived({ statuses: { rot: 2 } }, 100), 50, "E53: Rot halves the healing received");
    assert.strictEqual(F30.adjustHealingReceived({ statuses: {} }, 100), 100, "E53: without Rot healing is untouched");
    assert.strictEqual(F30.adjustHealingReceived({ statuses: { rot: 1 } }, 1), 1, "E53: a Rot-ed heal never rounds down to nothing");
    // the engine applies the +30 % IP to a Tether-Frayed hero ...
    var ipParty30 = P30.createInitialPartyState();
    var ipEngine30 = new B30(ipParty30, RPG.Data.ENCOUNTERS[0]);
    var ipHero30 = ipEngine30.getHeroes()[0];
    var ipFoe30 = ipEngine30.getEnemies()[0];
    ipHero30.ip = 0;
    ipHero30.statuses.tether_fray = 3;
    var ipEvs30 = [];
    ipEngine30._applyAttackHit(ipFoe30, ipHero30, { stat: "str", power: 0.6, element: "physical" }, ipEvs30);
    var ipDmg30 = ipEvs30.filter(function (e) { return e.type === "damage"; })[0];
    var ipGain30 = ipEvs30.filter(function (e) { return e.type === "ip_gain"; })[0];
    assert.ok(ipDmg30 && ipGain30, "E53: the hit deals damage and charges IP");
    assert.strictEqual(ipGain30.amount, F30.calculateIpGainOnHit(ipDmg30.amount, ipHero30.maxHp, ipHero30.guarding, { tetherFray: true }),
      "E53: a Tether-Frayed hero gains the +30 % IP on the hit");
    assert.strictEqual(ipHero30.ip, ipGain30.amount, "E53: the IP meter receives exactly that gain");
    // ... and Rot halves the engine's heal branch (calculateHeal stubbed for a fixed 100).
    var rotParty30 = P30.createInitialPartyState();
    var rotEngine30 = new B30(rotParty30, RPG.Data.ENCOUNTERS[0]);
    var rotHealer30 = rotEngine30.getCompanionUnit();
    var rotAlly30 = rotEngine30.getHeroes().filter(function (h) { return !h.isMonster; })[0];
    assert.ok(rotAlly30.maxHp > 101, "E53: the test hero has the HP headroom for the heal check");
    var realHeal30 = F30.calculateHeal;
    RPG.Engine.Formulas.calculateHeal = function () { return 100; };
    try {
      rotAlly30.statuses.rot = 3;
      rotAlly30.hp = 1;
      rotEngine30._executeSkill(rotHealer30, RPG.Data.SKILLS.wayay_mending_rain, rotHealer30.id, []);
      assert.strictEqual(rotAlly30.hp, 51, "E53: a Rot-ed hero receives only half of a 100-point heal");
      delete rotAlly30.statuses.rot;
      rotAlly30.hp = 1;
      rotEngine30._executeSkill(rotHealer30, RPG.Data.SKILLS.wayay_mending_rain, rotHealer30.id, []);
      assert.strictEqual(rotAlly30.hp, 101, "E53: without Rot the same heal lands in full");
    } finally {
      RPG.Engine.Formulas.calculateHeal = realHeal30;
    }
    // (h) the 3 new Trophies (D151 scan) → 30 goals, one skill-tree point each.
    assert.strictEqual(Achv30.defaultStats().staggers, 0, "E53: staggers defaults to 0");
    assert.strictEqual(Achv30.defaultStats().heaviesBroken, 0, "E53: heaviesBroken defaults to 0");
    assert.strictEqual(Achv30.defaultStats().companionWeakHits, 0, "E53: companionWeakHits defaults to 0");
    var oldStats30 = Achv30.normalizeStats({ kills: 4 });
    assert.strictEqual(oldStats30.staggers + oldStats30.heaviesBroken + oldStats30.companionWeakHits, 0,
      "E53: an old save rehydrates the 3 counters to 0");
    var goalIds30 = RPG.Data.ACHIEVEMENTS.map(function (r) { return r.id; });
    ["off_balance", "broke_the_tell", "wayays_angle"].forEach(function (id) {
      assert.ok(goalIds30.indexOf(id) !== -1, "E53/D151 scan: " + id + " ships in the goal table");
    });
    assert.strictEqual(RPG.Data.getAchievement("off_balance").name, "Off Balance", "E53: staggers unlocks Off Balance");
    assert.strictEqual(RPG.Data.getAchievement("broke_the_tell").name, "Broke the Tell", "E53: heaviesBroken unlocks Broke the Tell");
    assert.strictEqual(RPG.Data.getAchievement("broke_the_tell").secret, true, "E53/D152: Broke the Tell is a secret row");
    assert.strictEqual(RPG.Data.getAchievement("wayays_angle").name, "Wayay's Angle", "E53: companionWeakHits unlocks Wayay's Angle");
    var fresh30 = P30.createInitialPartyState();
    assert.strictEqual(Achv30.collect(fresh30, {}).length, 0, "E53: none of the 3 new goals unlocks for free");
    assert.ok(Achv30.collect(stgParty30, {}).some(function (r) { return r.id === "off_balance"; }), "E53: the first Stagger unlocks Off Balance");
    assert.ok(Achv30.collect(brkParty30, {}).some(function (r) { return r.id === "broke_the_tell"; }), "E53: the first broken tell unlocks Broke the Tell");
    var ccFresh30 = Achv30.collect(ccParty30, {});
    assert.ok(ccFresh30.some(function (r) { return r.id === "wayays_angle"; }), "E53: the first Companion weakness hit unlocks Wayay's Angle");
    assert.ok(ccFresh30.every(function (r) { return r.id !== "broke_the_tell"; }), "E53: a Companion weakness hit never credits Broke the Tell");
    var pointsParty30 = P30.createInitialPartyState();
    Achv30.bump(pointsParty30, "staggers", 1);
    assert.strictEqual(Achv30.collect(pointsParty30, {}).length, 1, "E53: one Stagger unlocks exactly one trophy");
    assert.strictEqual(Achv30.points(pointsParty30), 1, "E53/D150: Off Balance is exactly 1 skill-tree point");
    assert.strictEqual(Achv30.valueFor("staggers", stgParty30, {}), 2, "E53: valueFor reads the live staggers counter (the weak hit + the crit stagger = 2)");
    assert.strictEqual(Achv30.valueFor("heaviesBroken", brkParty30, {}), 1, "E53: valueFor reads the live heaviesBroken counter");
    assert.strictEqual(Achv30.valueFor("companionWeakHits", ccParty30, {}), 1, "E53: valueFor reads the live companionWeakHits counter");
    assert.strictEqual(Achv30.snapshot(fresh30, {}).total, 41, "E53 + E68 + E64 + E56 + E38 + E39: the snapshot reports 41 goals");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E53: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (the 3 new counters default defensively)");

    // (i) the wiring (D88): engine hooks, the canvas tell, the 3D mirror, the turn strip, the SFX bible.
    var engineSrc30 = fs.readFileSync(path.join(rootDir, "src", "engine", "battleEngine.js"), "utf8");
    ["getEnemyIntent = function", "_chooseBossAction = function", "_choosePredatoryAction = function",
      "_chooseInquisitorialAction = function", "_chooseInstinctiveAction = function", "_maybeStaggerEnemy = function",
      "_roundOrder = function", "_companionAttackAction = function"].forEach(function (needle) {
      assert.ok(engineSrc30.indexOf(needle) !== -1, "E53: battleEngine.js carries " + needle);
    });
    assert.ok(engineSrc30.indexOf("this._maybeStaggerEnemy(attacker, target, result, events)") !== -1,
      "E53/M-03: _applyAttackHit hands every hero-side weakness hit to the stagger resolver");
    assert.ok(engineSrc30.indexOf("this._addLog(enemy.name + \" shifts posture — next: \"") !== -1,
      "E53/D189: the boss chooser writes the battle-log telegraph");
    var canvasSrc30 = fs.readFileSync(path.join(rootDir, "src", "render", "battleCanvas.js"), "utf8");
    assert.ok(canvasSrc30.indexOf("_drawEnemyIntentPill = function") !== -1, "E53/D189: the canvas carries the NEXT tell helper");
    assert.ok(canvasSrc30.indexOf("this._drawEnemyIntentPill(ctx, engine, unit, nameX, barY + 45)") !== -1,
      "E53/D189: the 2D enemy plate draws the boss tell under the status pills");
    assert.ok(canvasSrc30.indexOf("\"NEXT · \" + intent.skillName") !== -1 && canvasSrc30.indexOf("#451a03") !== -1 && canvasSrc30.indexOf("#fde68a") !== -1,
      "E53/D189: the tell uses the NEXT · <skill> wording + the Companion intent pill palette");
    var b3dSrc30 = fs.readFileSync(path.join(rootDir, "src", "render3d", "battle3d.js"), "utf8");
    assert.ok(b3dSrc30.indexOf("this._drawEnemyIntentPill(ctx, engine, unit, nameX, barY + 45)") !== -1,
      "E53/D189: the 3D battle renderer mirrors the boss tell (no battleUI change needed)");
    var uiSrc30 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(uiSrc30.indexOf("engine.getUpcomingTurnOrder()") !== -1,
      "E53/M-03: the turn strip reads getUpcomingTurnOrder, so the Stagger pushback previews for free");
    assert.strictEqual(uiSrc30.indexOf("_drawEnemyIntentPill"), -1,
      "E53/D189: the boss tell stays canvas-drawn — no DOM pill in battleUI.js");
    var sfb30 = fs.readFileSync(path.join(rootDir, "docs", "SFX_BIBLE.md"), "utf8");
    assert.ok(sfb30.indexOf("stagger_push") !== -1 && sfb30.indexOf("boss_posture") !== -1,
      "E53/D153: both new cues are spec'd in the SFX bible as planned keys");
  })

  .then(function () {
    // 31. E54 "Bleak Grammar" — D179 display-only renames (Disciplines · Scars · Marks ·
    // Iron / Ether / Hand), the split K modal (Labors | Scars tabs + the 1-line live status
    // bar), the Lethean Absolution respec copy and the F-11 bleak NPC voice pass. Ids, save
    // keys, ?v= (64) and SAVE_SCHEMA (3) stay put.
    var html31 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    var css31 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    var sui31 = fs.readFileSync(path.join(rootDir, "src", "ui", "skillsUI.js"), "utf8");
    var achUi31 = fs.readFileSync(path.join(rootDir, "src", "ui", "achievementsUI.js"), "utf8");
    var main31 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    var vend31 = fs.readFileSync(path.join(rootDir, "src", "data", "vendors.js"), "utf8");
    var maps31 = fs.readFileSync(path.join(rootDir, "src", "data", "worldMaps.js"), "utf8");
    var skillsData31 = fs.readFileSync(path.join(rootDir, "src", "data", "skills.js"), "utf8");
    var party31 = fs.readFileSync(path.join(rootDir, "src", "engine", "party.js"), "utf8");

    // (a) the display renames — top bar + both modal headings (index.html).
    assert.ok(html31.indexOf('data-tip="Disciplines — Labors &amp; Scars (K)">Disciplines <span class="nav-kbd">K</span>') !== -1,
      "E54/D179: the top bar reads Disciplines (K)");
    assert.ok(html31.indexOf('data-tip="Marks of Malkuth — earned marks (T)">Marks <span class="nav-kbd">T</span>') !== -1,
      "E54/D179 + E51: the top bar reads Marks (T) with the Marks of Malkuth tip");
    assert.ok(html31.indexOf("<h2>Disciplines</h2>") !== -1, "E54/D179: the K modal heading reads Disciplines");
    assert.ok(html31.indexOf("<h2>Marks of Malkuth</h2>") !== -1, "E54/D179 + E51: the T modal heading reads Marks of Malkuth");
    assert.strictEqual(html31.indexOf("Life Skills, Gathering &amp; Talents"), -1, "E54/D179: the old K modal heading is gone");
    assert.strictEqual(html31.indexOf('>Trophies <span class="nav-kbd">'), -1, "E54/D179: the old Trophies nav label is gone");
    assert.ok(html31.indexOf('id="btn-skills"') !== -1 && html31.indexOf('id="btn-achievements"') !== -1,
      "E54/D179: the rename is display copy only — the button ids stay");
    assert.strictEqual((html31.match(/\?v=/g) || []).length, 89, "E54 + E68 + E69 + E35-L4 layer B + tipUI + D215/D219 + E73 + E56 + E38 + E39 + E72 + E74 + the top-bar volume control + the E64 faction bars (factionUI.js + bagUI.js at E84 + npcPlaceholders.js at E85): ?v= is 88 (idleSync.js + encounterScaling.js + sceneWorld.js + waterMesh.js + world3d.js + world3dRenderer.js + tipUI.js + monsterPlaceholders.js + propPlaceholders.js + worldMotion.js + factionWeight.js + bestiary.js + recipes.js + crafting.js + craftUI.js + quests.js data/engine + journalUI.js + worldBlocks.js + audioUI.js + factionUI.js)");

    // (b) the split K modal — tabs + 1-line status bar, wired through RPG.UI.SkillsUI.
    assert.ok(sui31.indexOf("data-disc-tab") !== -1, "E54/D179: the modal renders the tab bar");
    assert.ok(sui31.indexOf('label: "Labors"') !== -1 && sui31.indexOf('label: "Scars"') !== -1,
      "E54/D179: the two tabs read Labors and Scars");
    assert.ok(sui31.indexOf("Active: <strong>") !== -1 && sui31.indexOf("Node: <strong>") !== -1,
      "E54: the 1-line status bar shows Active + Node");
    assert.ok(sui31.indexOf("Scar etched — ") !== -1, "E54/D179: the buy log line reads Scar etched");
    assert.ok(sui31.indexOf("Lethean Absolution — ") !== -1, "E54: the respec log line names Lethean Absolution");
    assert.ok(sui31.indexOf("[Dev] Mark earned — ") !== -1, "E54: the dev grant log line reads Mark earned");
    assert.strictEqual(sui31.indexOf("Talent learned — "), -1, "E54: the old Talent learned log line is gone");
    assert.strictEqual(sui31.indexOf("Talent tree reset — "), -1, "E54: the old Talent tree reset log line is gone");
    assert.strictEqual(sui31.indexOf("[Dev] Trophy unlocked — "), -1, "E54: the old dev trophy log line is gone");
    assert.ok(css31.indexOf(".disc-tabs {") !== -1 && css31.indexOf(".disc-tab {") !== -1 &&
      css31.indexOf(".disc-status {") !== -1, "E54: the append-only .disc-* CSS block ships");
    if (!RPG.UI.SkillsUI) loadScript(sandbox, "src/ui/skillsUI.js");
    var SUI31 = RPG.UI.SkillsUI;
    assert.ok(SUI31 && typeof SUI31.setTab === "function" && typeof SUI31.getTab === "function" &&
      typeof SUI31.statusLine === "function", "E54/D88: SkillsUI exports setTab · getTab · statusLine headless");
    assert.strictEqual(SUI31.getTab(), "labors", "E54: the modal opens on the Labors tab");
    assert.strictEqual(SUI31.setTab("scars"), "scars", "E54: setTab switches to Scars");
    assert.strictEqual(SUI31.getTab(), "scars", "E54: getTab reports the active tab");
    assert.strictEqual(SUI31.setTab("junk"), "labors", "E54: an unknown tab falls back to Labors");
    var stIdle31 = SUI31.statusLine({});
    assert.strictEqual(stIdle31.active, "Idle", "E54: the status bar reads Idle when nobody gathers");
    assert.strictEqual(stIdle31.node, "—", "E54: no node = the placeholder dash");
    var stGather31 = SUI31.statusLine({ world: { gathering: { glyph: "O" } } });
    assert.strictEqual(stGather31.active, "Gathering", "E54: the status bar reads Gathering during a session");
    assert.strictEqual(stGather31.node, "Oak Tree", "E54: the status bar names the node (Oak Tree)");
    // (c) the Marks window copy + the "Scar" label on the tree abilities.
    assert.ok(achUi31.indexOf("Marks of Malkuth") !== -1, "E54/D179 + E51: the Marks window body uses the new name");
    assert.ok(achUi31.indexOf(" earned · ") !== -1 && achUi31.indexOf('" Mark" + (model.points === 1') !== -1,
      "E54/D179: the header counts earned Marks");
    assert.ok(achUi31.indexOf("Every Mark etches one Scar. A new game starts with an empty list.") !== -1,
      "E54/D179: the footer explains Marks -> Scars");
    assert.ok(achUi31.indexOf("Mark earned — ") !== -1, "E54/D179: the unlock banner reads Mark earned");
    assert.ok(achUi31.indexOf("A secret Mark — keep playing to reveal it.") !== -1, "E54: the hidden row copy says Mark");
    assert.strictEqual(achUi31.indexOf("Trophy unlocked — "), -1, "E54: the old Trophy unlocked banner is gone");
    assert.strictEqual(achUi31.indexOf("<strong>Trophies of Alefia</strong>"), -1, "E54: the old window title is gone");
    assert.ok(main31.indexOf("Mark earned — ") !== -1 && main31.indexOf("Trophy unlocked — ") === -1,
      "E54: the activity log line reads Mark earned");
    assert.ok(skillsData31.indexOf("Scar ability: ") !== -1 && skillsData31.indexOf("Talent ability: ") === -1,
      "E54: the two tree skill descriptions read Scar ability");
    assert.ok(party31.indexOf('gearName: "Scar"') !== -1 && party31.indexOf('gearName: "Talent"') === -1,
      "E54: the tree abilities join the IP list as a Scar (slot stays \"talent\")");
    assert.strictEqual(RPG.Data.ACHIEVEMENTS.length, 41, "E54 + E68 + E64 + E56 + E38 + E39: 41 goal ids (the 30 E54 ones + steady_hand + zealot_mark + equilibrium + field_notes + sharp_eye + first_spark + tempered + whetted_twice + hearthkeeper + ledger_opened + ledger_closed)");

    // (d) F-11 — the bleak NPC voice pass (data strings only, no new NPCs or vendors).
    assert.strictEqual(vend31.indexOf("Coin and candle"), -1, "E54/F-11: Maren's old cheerful greeting is gone");
    assert.ok(vend31.indexOf("Everything on the shelf has a price") !== -1, "E54/F-11: Maren greets in the new bleak voice");
    assert.ok(maps31.indexOf("they do not care how tired you are") !== -1, "E54/F-11: the Town Scout's line is rewritten");
    assert.ok(maps31.indexOf("The road will not care how you slept") !== -1, "E54/F-11: the Innkeeper's line is rewritten");
    assert.ok(maps31.indexOf("The ones that move are the honest ones") !== -1, "E54/F-11: the Gate Scout's line is rewritten");
    assert.ok(maps31.indexOf("or not at all") !== -1, "E54/F-11: the Woods Ranger's line is rewritten");
    assert.strictEqual(maps31.indexOf("Warm yourselves by the hearth at Elcid Inn"), -1, "E54/F-11: the old Innkeeper line is gone");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E54: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (display-only rename)");
  })

  // 32. E68 — "The Canonical Clock" (D207–D209): the idle-synchronizer contract — the pure
  //     clock rules, the bit-masked payload, replay / rollback / clamp and the boot path.
  .then(function () {
    var IS32 = RPG.Engine.IdleSync;
    var LS32 = RPG.Engine.LifeSkills;
    var LSData32 = RPG.Data.LIFE_SKILLS;
    assert.ok(IS32 && typeof IS32.build === "function" && typeof IS32.validate === "function" &&
      typeof IS32.apply === "function", "E68/D88: RPG.Engine.IdleSync exposes build / validate / apply headless");
    var idleSrc32 = fs.readFileSync(path.join(rootDir, "src", "engine", "idleSync.js"), "utf8");
    var idleCode32 = idleSrc32.split(/\r?\n/).filter(function (l) { return l.trim().indexOf("//") !== 0; }).join("\n");
    assert.strictEqual(idleCode32.indexOf("Date.now("), -1, "E68: the contract never reads the clock itself — now is injected");
    assert.strictEqual(idleCode32.indexOf("localStorage"), -1, "E68: the contract never touches storage (rules decoupled from storage)");
    assert.strictEqual(idleCode32.indexOf("document."), -1, "E68: the contract never touches the DOM");
    var html32 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html32.indexOf("src/engine/idleSync.js?v=") > html32.indexOf("src/engine/lifeSkills.js?v="),
      "E68: idleSync.js loads after lifeSkills.js in index.html");

    // (a) D209 — every pool owns one bit, the 6 doc pools + the 6 idle-gathering yields.
    assert.strictEqual(IS32.POOLS.length, 12, "E68/D209: 12 resource pools own a bit (6 doc pools + 6 gathering yields)");
    ["brass_lamp_oil", "sinistral_crystal", "gold", "purified_ash", "blight_distillation", "sheol_salvage",
      "oak_log", "amber_resin", "copper_ore", "rough_gem", "river_trout", "pale_carp"].forEach(function (id) {
      assert.ok(IS32.POOLS.indexOf(id) !== -1, "E68/D209: the pool " + id + " owns a bit");
    });
    assert.strictEqual(IS32.poolsIn(IS32.maskFor({ river_trout: 37, gold: 5 })).sort().join(","), "gold,river_trout",
      "E68/D209: mask round-trip — river_trout + gold set, everything else 0");
    assert.strictEqual(IS32.maskFor({}), 0, "E68/D209: an empty delta map is mask 0 (0 = unchanged)");
    assert.strictEqual(IS32.poolsIn(IS32.maskFor({ oak_log: 3 })).join(","), "oak_log", "E68/D209: one pool set = one bit");

    // (b) the canonical clock: clamp(now - lastVerifiedAt, 0, cap) on the 25 % / 8 h rules.
    var cap32 = 8 * 3600 * 1000;
    var T32 = 1700000000000;
    var eight32 = IS32.clockDelta(T32 + cap32, T32, cap32);
    assert.strictEqual(eight32.awayMs, cap32, "E68: exactly 8 h away = the full cap");
    assert.strictEqual(eight32.capped, false, "E68: exactly at the cap is not flagged as capped");
    assert.strictEqual(eight32.rollback, false, "E68: a forward delta is not a rollback");
    var jump32 = IS32.clockDelta(T32 + 100 * 3600 * 1000, T32, cap32);
    assert.strictEqual(jump32.awayMs, cap32, "E68: a forward jump is clamped at the 8 h cap");
    assert.strictEqual(jump32.capped, true, "E68: the clamp is flagged as capped");
    var back32 = IS32.clockDelta(T32 - 60000, T32, cap32);
    assert.strictEqual(back32.awayMs, 0, "E68/D207: a clock rollback accrues 0 ms");
    assert.strictEqual(back32.rollback, true, "E68/D207: the rollback is flagged");
    assert.strictEqual(IS32.clockDelta(T32 + 5000, 0, cap32).awayMs, 0, "E68: no anchor yet = nothing accrues");

    // (c) the payload: header (seq + 1), bit mask, exact deltas, faction zeros + threshold flags.
    var rec32 = IS32.normalize(null);
    assert.strictEqual(rec32.lastVerifiedAt, 0, "E68/D208: normalize(null) = defensive zeros (old save)");
    assert.strictEqual(rec32.seq, 0, "E68/D208: a fresh ledger starts at seq 0");
    assert.strictEqual(rec32.resources.river_trout, 0, "E68/D208: every pool defaults to 0");
    assert.strictEqual(rec32.faction.warden, 0, "E68/D208: the four faction meters ride along as zeros until E64");
    var open32 = IS32.normalize(rec32);
    open32.lastVerifiedAt = T32;
    var payload32 = IS32.build(open32, { now: T32 + 10 * 60 * 1000, capMs: cap32, resources: { river_trout: 37, pale_carp: 2 } });
    assert.strictEqual(payload32.header.lastVerifiedAt, T32, "E68: the header echoes the anchor it was built on");
    assert.strictEqual(payload32.header.submittedAt, T32 + 10 * 60 * 1000, "E68: the header stamps submittedAt = now");
    assert.strictEqual(payload32.header.seq, 1, "E68: build bumps seq (0 -> 1)");
    assert.strictEqual(payload32.mask, (1 << 10) | (1 << 11), "E68/D209: the mask sets river_trout (bit 10) + pale_carp (bit 11)");
    assert.strictEqual(payload32.resources.river_trout, 37, "E68: the exact delta rides with the bit");
    assert.strictEqual(IS32.poolsIn(payload32.mask).join(","), "river_trout,pale_carp", "E68/D209: poolsIn decodes the mask");
    assert.strictEqual(payload32.faction.warden, 0, "E68: faction deltas are zeros until E64");
    assert.strictEqual(payload32.thresholds.warden.t25, false, "E68: no crossed flag at meter 0");

    // faction flags (§3.9 — D204 canon, amended 2026-12-19: 10 / 25 / 50, verdant id)
    var flags32 = IS32.factionFlags({ warden: 60, foundry: 100, choir: 12, verdant: 25 });
    assert.strictEqual(flags32.warden.t10, true, "E68/D204: meter 60 crosses 10");
    assert.strictEqual(flags32.warden.t25, true, "E68/D204: meter 60 crosses 25");
    assert.strictEqual(flags32.warden.t50, true, "E68/D204: meter 60 crosses 50");
    assert.strictEqual(flags32.choir.t10, true, "E68/D204: meter 12 crosses 10");
    assert.strictEqual(flags32.choir.t25, false, "E68/D204: meter 12 does not cross 25");
    assert.strictEqual(flags32.verdant.t25, true, "E68/D204: verdant 25 crosses exactly 25");
    assert.strictEqual(flags32.verdant.t50, false, "E68/D204: verdant 25 does not cross 50");
    assert.strictEqual(flags32.foundry.t50, true, "E68/D204: meter 100 crosses 50");

    // (d) validate: clean accept, clamp to the offline bound, replay, stale, rollback.
    var ok32 = IS32.validate(payload32, open32, { capMs: cap32, bounds: { river_trout: 37, pale_carp: 2 } });
    assert.strictEqual(ok32.ok, true, "E68: a payload inside its bounds validates");
    assert.strictEqual(ok32.clamped, false, "E68: nothing is clamped when the delta is inside the bound");
    assert.strictEqual(ok32.awayMs, 10 * 60 * 1000, "E68: validate reports the canonical away time");
    assert.strictEqual(ok32.resources.river_trout, 37, "E68: the validated delta is paid out whole");
    var tampered32 = IS32.build(open32, { now: T32 + 10 * 60 * 1000, capMs: cap32, resources: { river_trout: 9999 } });
    var clamp32 = IS32.validate(tampered32, open32, { capMs: cap32, bounds: { river_trout: 37 } });
    assert.strictEqual(clamp32.ok, true, "E68: a clamped payload still commits (clamp before commit)");
    assert.strictEqual(clamp32.clamped, true, "E68: the oversized delta is flagged as clamped");
    assert.strictEqual(clamp32.resources.river_trout, 37, "E68: the delta is clamped to the offline bound (37)");
    assert.strictEqual(clamp32.mask, 1 << 10, "E68: the mask follows the clamped delta");
    assert.strictEqual(IS32.validate(tampered32, open32, { capMs: cap32, bounds: {} }).resources.river_trout, 0,
      "E68: no offline bound = nothing is payable");
    assert.strictEqual(IS32.validate(null, open32, { capMs: cap32 }).reason, "invalid", "E68: a junk payload is invalid");
    assert.strictEqual(IS32.validate({ header: { submittedAt: 0, seq: 1 } }, open32, { capMs: cap32 }).reason, "invalid",
      "E68: a payload without a usable submittedAt is invalid");
    // faction clamping: the E64 bounds gate the meters the same way.
    var fPayload32 = IS32.build(open32, { now: T32 + 10 * 60 * 1000, capMs: cap32, faction: { warden: 30 } });
    assert.strictEqual(fPayload32.thresholds.warden.t25, true, "E68: a +30 warden delta flags the 25 threshold");
    var fClamp32 = IS32.validate(fPayload32, open32, { capMs: cap32, factionBounds: { warden: 10 }, factionWeight: { warden: 40 } });
    assert.strictEqual(fClamp32.faction.warden, 10, "E68: the faction delta clamps to its bound (30 -> 10)");
    assert.strictEqual(fClamp32.thresholds.warden.t50, true, "E68/D204: the flag is recomputed from 40 + 10 (crosses 50)");
    assert.strictEqual(fClamp32.thresholds.warden.t10, true, "E68/D204: 50 is above the 10 threshold too");

    // the committed state, then replay the same payload -> rejected, state untouched.
    var applied32 = IS32.apply(open32, payload32, { capMs: cap32, bounds: { river_trout: 37, pale_carp: 2 } });
    assert.strictEqual(applied32.ok, true, "E68: apply commits the accepted payload");
    assert.strictEqual(applied32.state.seq, 1, "E68: apply advances seq (0 -> 1)");
    assert.strictEqual(applied32.state.lastVerifiedAt, T32 + 10 * 60 * 1000, "E68: apply writes the new lastVerifiedAt");
    assert.strictEqual(applied32.state.submittedAt, T32 + 10 * 60 * 1000, "E68: apply stamps submittedAt");
    assert.strictEqual(applied32.state.resources.river_trout, 37, "E68: the ledger keeps the accepted delta");
    assert.strictEqual(open32.resources.river_trout, 0, "E68: apply is pure — the old record is untouched");
    var replay32 = IS32.apply(applied32.state, payload32, { capMs: cap32, bounds: { river_trout: 37, pale_carp: 2 } });
    assert.strictEqual(replay32.ok, false, "E68: a replayed payload (seq 1 on seq 1) is rejected");
    assert.strictEqual(replay32.reason, "replay", "E68: the reason is replay");
    assert.strictEqual(replay32.state.seq, 1, "E68: a rejected replay never advances the ledger");
    assert.strictEqual(replay32.mask, 0, "E68: a rejected replay grants nothing");
    var stale32 = IS32.validate({ header: { lastVerifiedAt: T32 - 1, submittedAt: T32 + 20 * 60 * 1000, seq: 2 } },
      applied32.state, { capMs: cap32, bounds: { river_trout: 37 } });
    assert.strictEqual(stale32.ok, false, "E68: a payload built on a stale anchor is rejected");
    assert.strictEqual(stale32.reason, "stale", "E68: the reason is stale");

    // D207 on the contract itself: clock earlier than the anchor -> 0 + re-anchor, never a wipe.
    var rolled32 = IS32.apply(applied32.state,
      IS32.build(applied32.state, { now: T32, capMs: cap32, resources: { river_trout: 500 } }),
      { capMs: cap32, bounds: { river_trout: 500 } });
    assert.strictEqual(rolled32.ok, false, "E68/D207: a rollback payload is not paid");
    assert.strictEqual(rolled32.reason, "rollback", "E68/D207: the reason is rollback");
    assert.strictEqual(rolled32.rollback, true, "E68/D207: the rollback flag is set");
    assert.strictEqual(rolled32.mask, 0, "E68/D207: a rollback accrues 0 — the proposed 500 is never granted");
    assert.strictEqual(rolled32.resources.river_trout, 0, "E68/D207: no resource delta survives a rollback");
    assert.strictEqual(rolled32.state.lastVerifiedAt, T32, "E68/D207: the clock is quietly re-anchored to now");
    assert.strictEqual(rolled32.state.seq, 2, "E68/D207: the re-anchor bumps seq (1 -> 2)");
    assert.strictEqual(rolled32.state.resources.river_trout, 0, "E68/D207: the ledger records a zero rollback");

    // (e) boot path (D88): the real payout runs through the contract.
    function boot32(glyph, lastTickAt) {
      var party = RPG.Engine.Party.createInitialPartyState();
      var world = new RPG.Engine.TileWorldEngine(party);
      var skills = LSData32.createInitial(party);
      world.lifeSkillsState = skills;
      world.enterInstance("instance_elcid");
      world._initPartyChain(9, 41, "right");
      return {
        party: party, world: world, skills: skills,
        gathering: { glyph: glyph, skillId: "fishing", tx: 10, ty: 41, instanceId: "instance_elcid",
          startedAt: lastTickAt, lastTickAt: lastTickAt }
      };
    }
    var half32 = function () { return 0.5; };
    // 10 min at the Elcid fishing spot with a fresh ledger: 37 trout, seq 1, anchored to now.
    var b10 = boot32("F", T32);
    var outB10 = LS32.applyOfflineAtBoot({
      partyState: b10.party, state: b10.skills, heroIds: b10.party.activeIds,
      gathering: b10.gathering, now: T32 + 10 * 60 * 1000, rng: half32,
      idleSync: null, resume: function (saved) { return b10.world.resumeGathering(saved); }
    });
    assert.ok(outB10.result && outB10.result.cycles === 37, "E68: a verified 10 min gap still pays 37 fishing cycles");
    assert.strictEqual(b10.party.bag.river_trout, 37, "E68: the contract let the 37 trout through");
    assert.ok(outB10.idle && outB10.idle.ok === true, "E68: the boot payout was accepted by the contract");
    assert.strictEqual(outB10.idle.reason, "ok", "E68: the contract reports ok");
    assert.strictEqual(IS32.poolsIn(outB10.idle.mask).join(","), "river_trout", "E68/D209: the boot payload masks river_trout only");
    assert.strictEqual(outB10.idleSync.seq, 1, "E68: the advanced ledger is seq 1");
    assert.strictEqual(outB10.idleSync.lastVerifiedAt, T32 + 10 * 60 * 1000, "E68: the ledger is anchored to the boot time");
    assert.strictEqual(outB10.idleSync.resources.river_trout, 37, "E68: the ledger records the accepted delta");
    assert.strictEqual(b10.party.stats.idlePayouts, 1, "E68/D151: the accepted payout bumps the idlePayouts counter");
    assert.strictEqual(RPG.Engine.Achievements.collect(b10.party, {}).map(function (r) { return r.id; }).join(","),
      "steady_hand", "E68/D151: the first verified payout unlocks steady_hand");

    // E64/D151: the conviction ladder trophies — valueFor reads meta.factionWeight
    // D204 canon (amended 2026-12-19): tiers at 10 / 25 / 50; the fourth id is verdant (D265)
    assert.strictEqual(RPG.Engine.Achievements.valueFor("factionTierMax", {}, { factionWeight: { faction: { warden: 60, foundry: 12, choir: 0, verdant: 0 } } }), 3, "E64/D151: factionTierMax returns max tier across the four meters");
    assert.strictEqual(RPG.Engine.Achievements.valueFor("factionTierMax", {}, { factionWeight: { faction: { warden: 9, foundry: 9, choir: 9, verdant: 9 } } }), 0, "E64/D151: factionTierMax is 0 when all four tiers are Tier0");
    assert.strictEqual(RPG.Engine.Achievements.valueFor("factionTiersEqual", {}, { factionWeight: { faction: { warden: 0, foundry: 0, choir: 0, verdant: 0 } } }), 0, "E64/D151: factionTiersEqual returns 0 at Tier0 (no free unlock)");
    assert.strictEqual(RPG.Engine.Achievements.valueFor("factionTiersEqual", {}, { factionWeight: { faction: { warden: 25, foundry: 25, choir: 25, verdant: 25, yesod: 25 } } }), 1, "E64/D204: factionTiersEqual returns 1 when all five share Tier 2 (25)");
    assert.strictEqual(RPG.Engine.Achievements.valueFor("factionTiersEqual", {}, { factionWeight: { faction: { warden: 50, foundry: 50, choir: 10, verdant: 10 } } }), 0, "E64/D151: factionTiersEqual returns 0 when the tiers differ");

    var zParty = { inventory: [], stats: {}, achievements: [] };
    RPG.Engine.Achievements.collect(zParty, { factionWeight: { faction: { warden: 60, foundry: 0, choir: 0, verdant: 0 } } });
    assert.strictEqual(zParty.achievements[0], "zealot_mark", "E64/D151: zealot_mark unlocks when a faction reaches Tier 3 (50+)");

    var eParty = { inventory: [], stats: {}, achievements: [] };
    RPG.Engine.Achievements.collect(eParty, { factionWeight: { faction: { warden: 25, foundry: 25, choir: 25, verdant: 25, yesod: 25 } } });
    assert.strictEqual(eParty.achievements[0], "equilibrium", "E64/D151: equilibrium unlocks when all five share Tier 2 (25)");

    var uParty = { inventory: [], stats: {}, achievements: [] };
    RPG.Engine.Achievements.collect(uParty, { factionWeight: { faction: { warden: 30, foundry: 25, choir: 15, verdant: 10 } } });
    assert.strictEqual(uParty.achievements.length, 0, "E64/D151: no conviction trophy unlocks with mixed tiers / no Tier 3");

    // the same ledger after a clock rollback: 0 payout, re-anchor, the session still resumes.
    var bRB = boot32("F", T32 + 10 * 60 * 1000);
    var ledgerRB = IS32.normalize(outB10.idleSync); // anchored at T32 + 10 min
    var outRB = LS32.applyOfflineAtBoot({
      partyState: bRB.party, state: bRB.skills, heroIds: bRB.party.activeIds,
      gathering: bRB.gathering, now: T32 + 5 * 60 * 1000, rng: half32, // the clock now reads EARLIER
      idleSync: ledgerRB, resume: function (saved) { return bRB.world.resumeGathering(saved); }
    });
    assert.strictEqual(outRB.result, null, "E68/D207: a rollback boot pays nothing out");
    assert.strictEqual(outRB.summary, null, "E68/D207: a rollback boot shows no welcome-back screen");
    assert.ok(!bRB.party.bag.river_trout, "E68/D207: no trout enter the bag on a rollback");
    assert.strictEqual(outRB.resumed, true, "E68/D207: the gathering session still resumes (never a wipe)");
    assert.ok(outRB.idle && outRB.idle.rollback === true, "E68/D207: the contract flags the rollback");
    assert.strictEqual(outRB.idleSync.lastVerifiedAt, T32 + 5 * 60 * 1000, "E68/D207: the clock is re-anchored to now");
    assert.strictEqual(outRB.idleSync.seq, ledgerRB.seq + 1, "E68/D207: the re-anchor bumps seq");
    assert.strictEqual(outRB.idleSync.resources.river_trout, 0, "E68/D207: the ledger records a zero rollback");
    assert.strictEqual(bRB.party.stats.idlePayouts, 0, "E68/D207: a rollback never counts as a verified payout");

    // a forward clock jump is clamped at the 8 h cap: a 100 h gap pays the 8 h resolve exactly.
    var bFJ = boot32("F", T32);
    var outFJ = LS32.applyOfflineAtBoot({
      partyState: bFJ.party, state: bFJ.skills, heroIds: bFJ.party.activeIds,
      gathering: bFJ.gathering, now: T32 + 100 * 3600 * 1000, rng: half32,
      idleSync: null, resume: function (saved) { return bFJ.world.resumeGathering(saved); }
    });
    // 8 h at 25 % on a 4.0 s cycle = floor(7200 / 4) = 1800 cycles.
    assert.strictEqual(outFJ.result.cycles, 1800, "E68: a 100 h jump pays the 8 h cap (1800 trout)");
    assert.strictEqual(outFJ.result.capped, true, "E68: the 8 h clamp is flagged as capped");
    assert.strictEqual(outFJ.idle.awayMs, cap32, "E68: the contract's canonical away time is the 8 h cap");
    assert.strictEqual(bFJ.party.bag.river_trout, 1800, "E68: the clamped 1800 trout land in the bag");

    // an existing ledger is respected, not re-anchored: absent 10 min after a verified boot,
    // the payout window is the clock's away time (never more than the session earned).
    var bNext = boot32("F", T32 + 10 * 60 * 1000 + 60 * 1000); // 1 min of live gathering after the boot
    var outNext = LS32.applyOfflineAtBoot({
      partyState: bNext.party, state: bNext.skills, heroIds: bNext.party.activeIds,
      gathering: bNext.gathering, now: T32 + 20 * 60 * 1000, rng: half32,
      idleSync: outB10.idleSync, resume: function (saved) { return bNext.world.resumeGathering(saved); }
    });
    assert.strictEqual(outNext.idle.awayMs, 10 * 60 * 1000, "E68: the clock measures from the verified anchor (10 min)");
    assert.strictEqual(outNext.idleSync.seq, 2, "E68: the second accepted payout bumps seq (1 -> 2)");
    assert.strictEqual(outNext.idleSync.lastVerifiedAt, T32 + 20 * 60 * 1000, "E68: the ledger re-anchors to the new boot");

    // the record survives defensive zeros: an old save's meta.idleSync = junk rehydrates clean.
    var junk32 = IS32.normalize({ lastVerifiedAt: "x", seq: -4, resources: { river_trout: -2, bogus: 9 }, faction: 7 });
    assert.strictEqual(junk32.lastVerifiedAt, 0, "E68: a junk anchor defaults to 0");
    assert.strictEqual(junk32.seq, 0, "E68: a negative seq clamps to 0");
    assert.strictEqual(junk32.resources.river_trout, 0, "E68: a negative delta clamps to 0");
    assert.strictEqual(IS32.POOLS.slice().sort().join(","), Object.keys(junk32.resources).sort().join(","),
      "E68/D208: only the known pools survive normalize");
    assert.strictEqual(junk32.faction.warden, 0, "E68: a junk faction block defaults to the four zeros");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E68/D208: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (meta.idleSync defaults defensively)");

    // wiring: main.js hands the record in / writes the advanced one back; the engine bumps the counter.
    var main32 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(main32.indexOf("idleSync: this.gameMeta.idleSync") !== -1, "E68/D208: main.js passes meta.idleSync into the boot payout");
    assert.ok(main32.indexOf("this.gameMeta.idleSync = out.idleSync") !== -1, "E68/D208: main.js writes the advanced record back");
    assert.ok(main32.indexOf("RPG.Engine.IdleSync.normalize(meta ? meta.idleSync : null)") !== -1,
      "E68/D208: a loaded save gets defensive zeros for meta.idleSync");
    var lifeSrc32 = fs.readFileSync(path.join(rootDir, "src", "engine", "lifeSkills.js"), "utf8");
    assert.ok(lifeSrc32.indexOf("IS.clockDelta(") !== -1, "E68/D88: the boot payout reads the canonical clock through the contract");
    assert.ok(lifeSrc32.indexOf("Achievements.bump(partyState, \"idlePayouts\", 1)") !== -1,
      "E68/D151: the accepted payout bumps the idlePayouts counter");
  })

  .then(function () {
    // G6. E35-L4 (D158 · D159 · D161) — the 3D world scene + its wiring.
    // The pure scene builder + the world layer's defaults, the world pictures
    // packed (3 gates x 2 frames + the 6 props), the D158 pitch, the D161 height
    // steps, the D159 tilt-shift pass, and layer B (the world modules are wired
    // into index.html behind main.js, the renderer extends the 2D world canvas).
    var emb6 = require(path.join(rootDir, "scripts", "embed-textures.js"));
    var chk6 = emb6.check();
    assert.ok(chk6.upToDate, "assets/textures/*.js STALE (" + chk6.stale.join(", ") + ") — run node scripts/embed-textures.js");
    assert.ok(chk6.count >= 25, "the pack set covers the 13 battle pictures AND the 12 world pictures (3 gates x 2 frames + 6 props), got " + chk6.count);
    var packed6 = emb6.manifest().map(function (e) { return e.name; });
    ["gate_village_0", "gate_village_1", "gate_woods_0", "gate_woods_1", "gate_peak_0", "gate_peak_1",
      "node_oak", "node_copper", "node_crystal", "node_fishing", "chest_closed", "chest_open"].forEach(function (n) {
      assert.ok(packed6.indexOf(n) >= 0, "E35-L4/D156: the world picture " + n + " must be packed");
    });

    var sb6 = createSandbox();
    ["src/version.js", "src/render/spriteAssets.js", "src/data/heroes.js", "src/data/worldMaps.js",
      "src/render3d/palette.js", "src/render3d/projection.js", "src/render3d/textures.js",
      "src/render3d/sceneWorld.js", "src/render3d/world3d.js"].forEach(function (f) { loadScript(sb6, f); });
    var R6 = sb6.RPG.Render3D, SW6 = R6.SceneWorld, W6 = R6.World3D, Pj6 = R6.Projection;
    assert.ok(SW6 && W6, "E35-L4: Render3D.SceneWorld + Render3D.World3D must load headless");
    assert.strictEqual(Pj6.CAMERAS.worldDiorama.pitchDeg, 40, "D253: worldDiorama pitch is the E79 pick (40; was D158's 45)");
    assert.strictEqual(W6.PITCH_DEG, 40, "D253: the world layer pins the pitch at 40 (E79 lens pass)");
    var lens6 = W6.lens();
    assert.strictEqual(lens6.pitchDeg, 40, "D253: lens() defaults to 40");
    assert.strictEqual(lens6.yawDeg, 0, "D158 amended: the world lens stands straight on (yaw 0)");
    assert.strictEqual(W6.lens(52).pitchDeg, 52, "the style sheet A/B can ask for the old 52 pitch");
    assert.strictEqual(W6.lens(45, { yawDeg: 30 }).yawDeg, 30, "the style sheet A/B can ask for the old +30 yaw");
    assert.strictEqual(Pj6.CAMERAS.worldDiorama.pitchDeg, 40, "lens() never mutates the locked preset");
    assert.strictEqual(Pj6.CAMERAS.worldDiorama.yawDeg, 0, "lens() never mutates the locked yaw");
    assert.strictEqual(W6.TILT.top, 0.12, "D159: the tilt-shift top band is 12 %");
    assert.strictEqual(W6.TILT.bottom, 0.12, "D159: the tilt-shift bottom band is 12 %");
    var oo6 = W6.outlineOptions();
    assert.ok(oo6.perspective === true && oo6.tiltShift && oo6.tiltShift.top === 0.12, "D159: the world ink pass carries the tilt-shift (and perspective depth)");
    assert.strictEqual(W6.outlineOptions({ tilt: false }).tiltShift, undefined, "the sharp A/B drops the tilt-shift");
    var matSrc6 = fs.readFileSync(path.join(rootDir, "src", "render3d", "materials.js"), "utf8");
    assert.ok(matSrc6.indexOf("TILT_FRAG") !== -1 && matSrc6.indexOf("uTop") !== -1 && matSrc6.indexOf("renderer.render(tiltScene, quadCamera)") !== -1,
      "D159: createOutlinePass must ship the tilt-shift pass");
    var b3Src6 = fs.readFileSync(path.join(rootDir, "src", "render3d", "battle3d.js"), "utf8");
    assert.strictEqual(b3Src6.indexOf("tiltShift"), -1, "D159: the battle screen stays sharp — battle3d never asks for the tilt-shift");
    // D161 + the gate anchors, straight off the real OVERWORLD_MAP
    var map6 = sb6.RPG.Data.OVERWORLD_MAP;
    var desc6 = SW6.build(map6);
    assert.strictEqual(desc6.tiles.length, map6.cols * map6.rows, "E35-L4: one tile per grid cell");
    var height6 = {};
    desc6.tiles.forEach(function (t) { height6[t.kind] = t.height; });
    assert.strictEqual(height6.water, -0.35, "D161: water sits 0.35 u below the plains");
    assert.strictEqual(height6.highland, 0.30, "D161: the highland pass steps up 0.30 u");
    var mountains6 = desc6.tiles.filter(function (t) { return t.kind === "mountain"; });
    var mHeights6 = mountains6.map(function (t) { return t.height; });
    var crag6 = mountains6.filter(function (t) { return t.seaCrag === true; });
    assert.strictEqual(crag6.length, 0,
      "T0107 (Solid Ground): no mountain tile remains in the water, got " + crag6.length + " sea-crag tiles");
    assert.ok(mHeights6.length > 0 && mHeights6.every(function (h) { return Math.abs(h - SW6.STEP.PLAIN) < 1e-9; }),
      "T0107 (Solid Ground): all mountain tiles sit on land at STEP.PLAIN, got " + JSON.stringify(mHeights6.slice(0, 6)));
    var peaks6 = desc6.props.filter(function (p) { return p.kind === "peak"; });
    assert.strictEqual(peaks6.length, 115, "T0107 (Colossal Crowns): 115 merged mountain massifs on the overworld");
    assert.ok(peaks6.every(function (p) { return p.y === SW6.STEP.PLAIN; }),
      "T0107: every peak base sits on the land floor (STEP.PLAIN), got " + JSON.stringify(peaks6.slice(0, 3).map(function (p) { return p.y; })));
    assert.ok(peaks6.some(function (p) { return p.height !== peaks6[0].height; }),
      "T0103: peak heights must vary from tile to tile");
    assert.ok(peaks6.some(function (p) { return p.height >= 4.2; }),
      "T0107: peaks are tall enough for the raised land floor (>= 4.2 u)");
    assert.ok(peaks6.some(function (p) { return p.flanks === 2; }), "T102b: interior mountain peaks carry flank shoulders");
    // T0103 (Spires Return): the blocky Peak Kit meshes are gone — peaks render
    // as the game's own faceted spires standing in the water body.
    assert.ok(peaks6.every(function (p) { return !p.model; }),
      "T0103 (Spires Return): peak props carry no Peak Kit model (the peak_a/b/c cubes are gone)");
    var w3src6 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3d.js"), "utf8");
    assert.ok(w3src6.indexOf("mountPeakDressing") === -1,
      "T0103 (Spires Return): world3d.js no longer mounts mountPeakDressing on peaks");
    // T0108 fix: the Shore Clip must write the clipped vertex back in the mesh's
    // LOCAL space (inverse of position → rotation.y → scale). A world-space write
    // flung coastal peak bases across the map (giant green wedges + black streaks).
    assert.ok(w3src6.indexOf("clipPeakGeometry") !== -1,
      "T0108: world3d.js must keep clipPeakGeometry (Shore Clip)");
    assert.ok(w3src6.indexOf("(cos * dx - sin * dz) / tr.sx") !== -1 &&
      w3src6.indexOf("(sin * dx + cos * dz) / tr.sz") !== -1,
      "T0108: clipPeakGeometry write-back must convert the clipped world point to mesh-local space (/ tr.sx · / tr.sz)");
    assert.ok(w3src6.indexOf("if (!over.length) return baseGeo") !== -1,
      "T0108: clipPeakGeometry must share the cached geometry when no vertex is over water (over.length guard)");
    var wmsrc6 = fs.readFileSync(path.join(rootDir, "src", "render3d", "waterMesh.js"), "utf8");
    assert.ok(wmsrc6.indexOf("seaCrag") === -1,
      "T0107 (Solid Ground): waterMesh.js does not treat mountain tiles as water");
    assert.strictEqual(height6.meadow, 0, "the plains stay on the floor");
    var flat6 = SW6.build(map6, { steps: false });
    assert.ok(flat6.tiles.every(function (t) { return t.height === 0; }), "the flat A/B puts every tile on the floor");
    var gates6 = desc6.props.filter(function (p) { return p.kind === "gate"; });
    assert.strictEqual(gates6.length, 3, "the 3 overworld gates become cutout props");
    var v6 = gates6.filter(function (g) { return g.glyph === "V"; })[0];
    // T0109: the V portal is the 3 x 2 block cols 26-28 x rows 18-19 and carries a `mount`
    // anchor (u 27 = the centre of tile 27, v 18.5 = the row 18/19 seam), so the 3 u x 2 u
    // town_elcid mesh covers it EXACTLY — worldX(27) = -8.5, worldZ(18.5) = -9
    assert.ok(Math.abs(v6.x + 8.5) < 1e-9 && Math.abs(v6.z + 9) < 1e-9,
      "T0109: the Elcid gate anchor sits at the centre of the 3x2 portal block (-8.5, -9), got " + v6.x + ", " + v6.z);
    assert.strictEqual(v6.texture, "gate_village_0", "the gate cutout reads the packed gate_village_0 picture");
    assert.strictEqual(desc6.props.filter(function (p) { return p.kind === "rift"; }).length, 1, "the Phenomenon Gate is an anchor prop");
    assert.strictEqual(desc6.lights.length, 8, "V x2 + D x2 + G x1 + the rift pool + the Watchtower's 2 door pools = 8 lights (E74)");
    assert.strictEqual(desc6.hero.tx, 27, "the hero spawns on the map's own spawn tile (T0109: the 1-tile road col 27)");
    assert.strictEqual(desc6.labels.length, 4, "the 3 gates + the rift carry a label plate");
    // the pack set the runtime reads equals the files on disk (D156 rule)
    var TS6 = R6.TextureStore;
    assert.strictEqual(TS6.isPacked("gate_village_0"), true, "TextureStore.packedNames must include the world gates");
    assert.strictEqual(TS6.isPacked("node_crystal"), true, "TextureStore.packedNames must include the world props");
    assert.strictEqual(Object.keys(TS6.packedNames()).length, chk6.count, "the runtime pack set equals the embedded files on disk");
    // the instances build too (the world screen covers them)
    var inn6 = SW6.build(sb6.RPG.Data.INSTANCES.instance_elcid);
    assert.strictEqual(inn6.props.filter(function (p) { return p.kind === "building"; }).length, 10, "E81: Elcid's ten landmark buildings become placeholder building props");
    assert.strictEqual(inn6.props.filter(function (p) { return p.kind === "node"; }).length, 12, "E81: Elcid's 12 gathering nodes (8 oaks + 4 fishing spots) become cutout props");
    assert.strictEqual(inn6.lights.length, 20, "E81: the ten buildings' two warm door pools each = 20");

    // layer B (E35-L4, D130): the world modules are wired into the game —
    // index.html loads sceneWorld.js -> world3d.js -> world3dRenderer.js after
    // worldCanvas.js and before main.js, and main.js boots the 3D renderer with
    // the 2D world canvas as the fallback (never an in-game switch).
    var html6 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    var iWc6 = html6.indexOf("src/render/worldCanvas.js");
    var iSw6 = html6.indexOf("src/render3d/sceneWorld.js");
    var iW36 = html6.indexOf("src/render3d/world3d.js");
    var iW3r6 = html6.indexOf("src/render3d/world3dRenderer.js");
    var iMain6 = html6.indexOf("src/main.js");
    assert.ok(iWc6 > 0 && iSw6 > iWc6 && iW36 > iSw6 && iW3r6 > iW36 && iMain6 > iW3r6,
      "E35-L4 layer B: index.html must load worldCanvas.js, then sceneWorld.js < world3d.js < world3dRenderer.js, then main.js");
    assert.strictEqual(html6.indexOf('<script src="assets/models/tree_oak.js'), -1,
      "E35-L4 layer B: the prop meshes are lazy-loaded by ModelRegistry, never <script> tags in index.html (D125)");
    var mainSrc6 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(mainSrc6.indexOf("RPG.Render3D.World3DRenderer.create(canvas)") !== -1 &&
      mainSrc6.indexOf("new RPG.Render.TileWorldCanvasRenderer(canvas)") !== -1,
      "E35-L4 layer B: main.js must prefer RPG.Render3D.World3DRenderer.create(canvas) and keep the 2D world canvas as the fallback (D130)");

    // the renderer drop-in: headless load over a stub Base — the 3D world
    // renderer extends TileWorldCanvasRenderer and exposes its pure layout
    var sb6r = createSandbox();
    ["src/version.js", "src/render3d/palette.js", "src/render3d/projection.js", "src/render3d/textures.js",
      "src/render3d/sceneWorld.js", "src/render3d/world3d.js"].forEach(function (f) { loadScript(sb6r, f); });
    sb6r.RPG.Render = { TileWorldCanvasRenderer: function () {} };
    loadScript(sb6r, "src/render3d/world3dRenderer.js");
    var WR6 = sb6r.RPG.Render3D.World3DRenderer;
    assert.ok(WR6 && typeof WR6.create === "function" && typeof WR6.Renderer === "function" && WR6.layout,
      "E35-L4 layer B: world3dRenderer.js must export RPG.Render3D.World3DRenderer = { Renderer, create, layout }");
    assert.strictEqual(Object.getPrototypeOf(WR6.Renderer.prototype), sb6r.RPG.Render.TileWorldCanvasRenderer.prototype,
      "E35-L4 layer B: the 3D world renderer must inherit RPG.Render.TileWorldCanvasRenderer (drop-in, D130)");
    assert.strictEqual(WR6.layout.GL_SCALE, 2, "D142 / D145: the world 3D pass renders at GL_SCALE 2 (1920 x 920)");
    assert.ok(WR6.layout.unitPos(0, 0, 32, 36, 28).x < 0 && WR6.layout.unitTile(-17.5, -13.5, 36, 28).tx === 0,
      "world3dRenderer: unitPos / unitTile must round-trip a tile centre through the 1 tile = 1 unit grid (36 x 28)");
    var w3rSrc6 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    assert.ok(w3rSrc6.indexOf("var Base = RPG.Render.TileWorldCanvasRenderer;") !== -1 &&
      w3rSrc6.indexOf("World3DRenderer.prototype = Object.create(Base.prototype);") !== -1,
      "world3dRenderer: TileWorld3DRenderer must be built on the Base prototype");
    assert.ok(w3rSrc6.indexOf("if (!this.ready || !world || !world.currentMap) {") !== -1 &&
      w3rSrc6.indexOf("return Base.prototype.render.call(this, world, transitionProgress);") !== -1,
      "world3dRenderer: without THREE / WebGL every frame delegates to the 2D pass — never a black screen (D129 spirit)");

    var wpg6 = fs.readFileSync(path.join(rootDir, "docs", "samples", "e35-world-style-sample.html"), "utf8");
    assert.ok(wpg6.indexOf("src/render3d/sceneWorld.js") !== -1 && wpg6.indexOf("W3.buildScene") !== -1,
      "the E35-L4 style sheet page must call the real world modules");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E35-L4 layer B: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (no save shape changed)");

    // D210 — the "Open Sea" pass: the open-sea apron, the haze backdrop, the pulled-back
    // world lens (20 -> 26) and the crisp frame (the 3D pass follows the real backing store).
    var SWs6 = sb6r.RPG.Render3D.SceneWorld, Ws6 = sb6r.RPG.Render3D.World3D, Pjs6 = sb6r.RPG.Render3D.Projection;
    assert.strictEqual(Pjs6.CAMERAS.worldDiorama.distance, 42, "T59: the world lens pulls back to 42 (Medium; was D253's 32)");
    assert.strictEqual(Pjs6.CAMERAS.worldDiorama.pitchDeg, 40, "D253: the world pitch is the E79 pick (40; was D210's 45)");
    assert.strictEqual(Pjs6.CAMERAS.worldDiorama.yawDeg, 0, "D210: the world yaw stays 0");
    assert.strictEqual(Pjs6.CAMERAS.worldDiorama.fovDeg, 30, "D210: the world fov stays 30");
    var owDesc6 = { areaType: "overworld", cols: 36, rows: 28 };
    var bands6 = SWs6.seaBands(owDesc6);
    assert.strictEqual(bands6.length, 4, "D210: the open-sea apron has 4 stepped bands");
    assert.ok(bands6.every(function (b) { return b.y < -0.35; }), "D210: every apron band sits under the water tiles");
    assert.ok(bands6[0].size < bands6[1].size && bands6[1].size < bands6[2].size && bands6[2].size < bands6[3].size,
      "D210: the apron bands are nested, inner -> outer");
    assert.ok(bands6[0].size >= 36 + 12, "D210: the first band clears the island by the 6-tile margin, got " + bands6[0].size);
    assert.ok(bands6[3].size >= 240, "D210: the outer band reaches past the far plane, got " + bands6[3].size);
    assert.notStrictEqual(bands6[0].color, bands6[3].color, "D210: the bands step a palette mix toward the horizon tone");
    assert.ok(/^#[0-9a-f]{6}$/.test(SWs6.skyColor(owDesc6)), "D210: the backdrop sky is a palette hex, got " + SWs6.skyColor(owDesc6));
    assert.notStrictEqual(SWs6.skyColor(owDesc6), SWs6.skyColor({ areaType: "instance", cols: 10, rows: 10 }),
      "D210: an instance gets its own dark fog, not the open sea");
    assert.ok(Ws6.farFor(Pjs6.CAMERAS.worldDiorama) >= 112, "T59: farFor clears the 42 u lens + the apron");
    var w3src6 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3d.js"), "utf8");
    assert.ok(w3src6.indexOf("SW.seaBands(desc).forEach") !== -1 && w3src6.indexOf("SW.skyColor(desc)") !== -1 &&
      w3src6.indexOf("Pal.COLORS.slate") === -1,
      "D210: buildScene must mount the sea apron and take the backdrop from the sky haze (never the slate void)");
    assert.strictEqual(WR6.layout.GL_SCALE_MAX, 3, "D210: the GL pass scale ceiling is CanvasScale.MAX_SCALE (3)");
    assert.strictEqual(WR6.layout.glScaleFor({ _stageScale: 2 }), 2, "D210: glScaleFor reads the canvas _stageScale");
    assert.strictEqual(WR6.layout.glScaleFor({ _stageScale: 9 }), 3, "D210: glScaleFor clamps to 3");
    assert.strictEqual(WR6.layout.glScaleFor({}), 1, "D210: a canvas without _stageScale falls back to 1 (headless)");
    assert.ok(w3rSrc6.indexOf("_syncGlScale") !== -1 && w3rSrc6.indexOf("_reinit3D") !== -1,
      "D210: the renderer must re-init the GL pass when the backing scale changes");
    assert.ok(mainSrc6.indexOf("this.mode === \"battle\" && typeof this.canvas.getBoundingClientRect") === -1 &&
      /_syncStageScale = function[\s\S]{0,600}getBoundingClientRect/.test(mainSrc6),
      "D210: _syncStageScale must measure the canvas on the world screen too (the crisp frame)");
  })

  .then(function () {
    // G7. E35-L4 layer B (D140 · D125 · D129) — the first Blender prop batch:
    // scripts/blender/<name>.py -> .glb -> embedded .js -> the sceneWorld prop
    // `model` key -> world3d.buildScene through ModelRegistry.load. Each script
    // exists and declares its tint slots; each .glb is a glTF v2 binary inside
    // its tri budget; the embedded .js is up to date (D125); the maps carry the
    // model keys; a prop whose mesh fails keeps its placeholder box.
    var conv7 = require(path.join(rootDir, "scripts", "convert-3d-model.js"));
    var MODELS7 = [
      { name: "tree_oak", slots: ["bark", "leaf", "leaf_dark"], budget: 300, kind: "canopy" },
      { name: "rock_boulder", slots: ["rock", "rock_light"], budget: 150, kind: "boulder" },
      { name: "pillar_stone", slots: ["stone", "stone_dark"], budget: 200, kind: "pillar" },
      { name: "town_elcid", slots: ["stone", "stone_dark", "wood", "ember"], budget: 2000, kind: "gate" },
      { name: "grove_woods", slots: ["bark", "grove_leaf", "grove_leaf_dark", "hollow", "wisp"], budget: 2000, kind: "gate" },
      { name: "dungeon_peak", slots: ["stone", "stone_dark", "ember", "hollow"], budget: 2000, kind: "gate" },
      { name: "rift_gate", slots: ["stone", "stone_dark", "rift"], budget: 2000, kind: "rift" },

    ];
    MODELS7.forEach(function (m) {
      var py = path.join(rootDir, "scripts", "blender", m.name + ".py");
      var glb = path.join(rootDir, "assets", "models", m.name + ".glb");
      var js = path.join(rootDir, "assets", "models", m.name + ".js");
      assert.ok(fs.existsSync(py), "E35-L4/D140: scripts/blender/" + m.name + ".py must exist (every mesh comes from a Blender script)");
      assert.ok(fs.existsSync(glb) && fs.existsSync(js), "E35-L4/D125: assets/models/" + m.name + ".glb + .js must ship");
      var pySrc = fs.readFileSync(py, "utf8");
      m.slots.forEach(function (s) {
        assert.ok(pySrc.indexOf('"' + s + '"') !== -1, m.name + ".py must declare the tint slot " + s);
      });
      var buf = fs.readFileSync(glb);
      assert.strictEqual(buf.readUInt32LE(0), 0x46546c67, m.name + ".glb must start with the glTF magic");
      assert.strictEqual(buf.readUInt32LE(4), 2, m.name + ".glb must be glTF container version 2");
      var stats = conv7.readStats(conv7.glbJson(buf));
      assert.ok(stats.tris > 0 && stats.tris <= m.budget,
        m.name + ".glb must stay inside its " + m.budget + "-tri budget, got " + stats.tris);
      assert.strictEqual(stats.joints, 0, m.name + ".glb is a static prop — no skin");
      assert.strictEqual(stats.clips.length, 0, m.name + ".glb carries no animation clips");
      assert.strictEqual(stats.materials.slice().sort().join(","), m.slots.slice().sort().join(","),
        m.name + ".glb materials must be the tint slots " + m.slots.join(" / ") + ", got " + stats.materials.join(","));
      var chk7 = conv7.convert(glb, { check: true });
      assert.ok(chk7.upToDate, "assets/models/" + m.name + ".js is STALE — rerun node scripts/convert-3d-model.js assets/models/" + m.name + ".glb");
    });
    var chkAll7 = conv7.checkAll();
    assert.ok(chkAll7.length >= 4 && chkAll7.every(function (r) { return r.upToDate; }),
      "every shipped assets/models/*.glb must have an up-to-date embedded .js (D125)");

    // the embedded scripts register the three models headless (register() needs no THREE)
    var sb7 = createSandbox();
    ["src/version.js", "src/render3d/modelRegistry.js"].forEach(function (f) { loadScript(sb7, f); });
    MODELS7.forEach(function (m) { loadScript(sb7, "assets/models/" + m.name + ".js"); });
    var MR7 = sb7.RPG.Render3D.ModelRegistry;
    MODELS7.forEach(function (m) {
      var info7 = MR7.info(m.name);
      assert.ok(info7 && info7.tris > 0 && info7.tris <= m.budget,
        "ModelRegistry: " + m.name + " must register with its tri count, got " + JSON.stringify(info7 && info7.tris));
      var bytes7 = MR7.decode(info7.data);
      var glb7 = fs.readFileSync(path.join(rootDir, "assets", "models", m.name + ".glb"));
      assert.ok(bytes7.length === glb7.length && bytes7[0] === 0x67 && bytes7[1] === 0x6c && bytes7[2] === 0x54 && bytes7[3] === 0x46,
        "ModelRegistry: " + m.name + ".js must decode back to its .glb bytes (got " + bytes7.length + " of " + glb7.length + ")");
      assert.strictEqual(info7.clips.length, 0, "ModelRegistry: " + m.name + " registers as a static prop (no clips)");
    });
    // sceneWorld: the props carry their model key + the D129 placeholder fallback
    var sb7w = createSandbox();
    ["src/version.js", "src/render3d/palette.js", "src/render3d/sceneWorld.js", "src/data/worldMaps.js",
      "src/render3d/world3d.js"].forEach(function (f) { loadScript(sb7w, f); });
    var R7w = sb7w.RPG.Render3D, SW7 = R7w.SceneWorld, W7 = R7w.World3D, Pal7 = R7w.Palette;
    var d7 = SW7.build(sb7w.RPG.Data.OVERWORLD_MAP);
    var canopy7 = d7.props.filter(function (p) { return p.kind === "canopy"; });
    assert.ok(canopy7.length > 0 && canopy7.every(function (p) { return p.model === "tree_oak"; }),
      "sceneWorld: every overworld woods tile becomes a canopy prop with model tree_oak (D140)");
    assert.ok(canopy7.every(function (p) { return typeof p.size === "number" && typeof p.height === "number" &&
      p.color === "mossDark" && typeof p.meshScale === "number" && typeof p.rotY === "number" && p.rotY >= 0 && p.rotY < Math.PI * 2; }),
      "sceneWorld: a canopy keeps its D129 placeholder size / height / color plus a deterministic meshScale + rotY");
    var hl7 = d7.tiles.filter(function (t) { return t.kind === "highland"; }).length;
    var boulder7 = d7.props.filter(function (p) { return p.kind === "boulder"; });
    assert.ok(boulder7.length > 0 && boulder7.length <= Math.max(1, Math.floor(hl7 * 0.61)),
      "sceneWorld: boulders are a sparse scatter on the highland plateau (" + boulder7.length + " of " + hl7 + " tiles)");
    assert.ok(boulder7.every(function (p) { return p.model === "rock_boulder" && p.size >= 0.42 && p.size <= 0.64; }),
      "sceneWorld: every boulder sits at its tile height with model rock_boulder");
    var d7b = SW7.build(sb7w.RPG.Data.OVERWORLD_MAP);
    assert.strictEqual(JSON.stringify(d7.props.filter(function (p) { return p.model; })),
      JSON.stringify(d7b.props.filter(function (p) { return p.model; })),
      "sceneWorld: the model scatter must be deterministic (no Math.random) — two builds must match");
    var d7t = SW7.build(sb7w.RPG.Data.INSTANCES.instance_tower);
    var pillar7 = d7t.props.filter(function (p) { return p.kind === "pillar"; });
    assert.strictEqual(pillar7.length, 6, "sceneWorld: the 6 Sinistral Peak pillars become model props");
    assert.ok(pillar7.every(function (p) { return p.model === "pillar_stone" && p.size === 0.42 && p.height === 1.7; }),
      "sceneWorld: every pillar carries model pillar_stone and keeps its placeholder size / height");
    // world3d: the mount path is wired — ModelRegistry.load, a registry-flagged
    // clone with the tinted slots, the blob shadow, and the placeholder fallback
    var w37 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3d.js"), "utf8");
    assert.ok(w37.indexOf("MR.load(name).then(function (gltf) { return gltf; }, function () { return null; })") !== -1,
      "world3d: buildScene must load every prop model through ModelRegistry.load and swallow a rejection (D129)");
    assert.ok(w37.indexOf("if (!gltf || !gltf.root) { modelPlaceholder(p); return; }") !== -1,
      "world3d: a prop whose mesh failed to load must fall back to its placeholder box");
    assert.ok(w37.indexOf("o.userData.registry = true;") !== -1 &&
      w37.indexOf("Units.applyTint(root, p.tintVariant ? propTintFor(Pal, p.tintVariant) : propTint,") !== -1,
      "world3d: a prop mesh clone must be registry-flagged (shared geometry) and tinted through Units.applyTint (D219: the per-prop tint variant falls back to the default propTint)");
    assert.ok(w37.indexOf("Mat.makeBlobShadow({") !== -1 && w37.indexOf("PROP_BLOB") !== -1,
      "world3d: a mounted prop gets a blob shadow (D138)");
    assert.strictEqual(W7.PROP_TINT_KEYS.bark, "grip", "world3d: bark tints with the palette grip brown");
    assert.strictEqual(W7.PROP_TINT_KEYS.leaf, "moss", "world3d: leaf tints with the palette moss green");
    assert.strictEqual(W7.PROP_TINT_KEYS.leaf_dark, "mossDark", "world3d: leaf_dark tints with mossDark");
    assert.strictEqual(W7.PROP_TINT_KEYS.rock, "highland", "world3d: rock tints with the plateau highland tone");
    assert.strictEqual(W7.PROP_TINT_KEYS.rock_light, "stone", "world3d: rock_light tints with palette stone");
    assert.strictEqual(W7.PROP_TINT_KEYS.stone, "stone", "world3d: stone tints with palette stone");
    assert.strictEqual(W7.PROP_TINT_KEYS.stone_dark, "stoneDark", "world3d: stone_dark tints with stoneDark");
    var tint7 = W7.propTintFor(Pal7);
    MODELS7.forEach(function (m) {
      m.slots.forEach(function (s) {
        assert.ok(/^#[0-9a-f]{6}$/.test(tint7[s] || ""), "world3d: slot " + s + " must resolve to a palette hex, got " + tint7[s]);
      });
    });
    assert.ok(W7.PROP_BLOB.canopy > W7.PROP_BLOB.boulder && W7.PROP_BLOB.boulder > 0,
      "world3d: the blob radii follow the mesh footprints (canopy > boulder)");
    // world3dRenderer: the dispose pass must leave the registry's shared geometry alone
    var w3r7 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    assert.ok(w3r7.indexOf("var shared = o.userData && o.userData.registry;") !== -1 &&
      w3r7.indexOf("if (o.geometry && o.geometry.dispose && !shared) o.geometry.dispose();") !== -1,
      "world3dRenderer: disposeBuilt must skip registry-owned geometry (the prop meshes share ModelRegistry buffers)");
    // D217 (reworked 2026-12-18) — the landmark models: the 3 gates carry their
    // mesh keys (town_elcid · grove_woods · dungeon_peak), the rift carries its
    // ring; the tints resolve; the D218 icon rides the 2D overlay pass
    assert.strictEqual(W7.PROP_TINT_KEYS.wood, "timberBridge", "world3d: wood tints with the bridge timber brown");
    assert.strictEqual(W7.PROP_TINT_KEYS.metal, "steel", "world3d: metal tints with palette steel");
    assert.strictEqual(W7.PROP_TINT_KEYS.moss, "moss", "world3d: moss tints with palette moss");
    assert.strictEqual(W7.PROP_TINT_KEYS.ember, "ember", "world3d: ember tints with the gate light-pool ember");
    assert.strictEqual(W7.PROP_TINT_KEYS.rift, "rift", "world3d: rift tints with the cold rift tone");
    assert.strictEqual(W7.PROP_TINT_KEYS.grove_leaf, "groveLeaf", "world3d: grove_leaf tints with the grove green");
    assert.strictEqual(W7.PROP_TINT_KEYS.grove_leaf_dark, "groveLeafDark", "world3d: grove_leaf_dark tints with the dark grove green");
    assert.strictEqual(W7.PROP_TINT_KEYS.hollow, "night", "world3d: hollow tints with the palette night");
    assert.strictEqual(W7.PROP_TINT_KEYS.wisp, "rift", "world3d: wisp tints with the cold rift tone");
    assert.ok(Pal7.COLORS.ember && Pal7.COLORS.rift && Pal7.COLORS.groveLeaf && Pal7.COLORS.groveLeafDark,
      "palette: the D217 tones (ember · rift · groveLeaf · groveLeafDark) must exist");
    var gates7 = d7.props.filter(function (p) { return p.kind === "gate"; });
    assert.strictEqual(gates7.map(function (g) { return g.model; }).sort().join(","),
      "dungeon_peak,grove_woods,town_elcid", "sceneWorld: the 3 overworld gates carry the D217 landmark models");
    assert.ok(gates7.every(function (g) { return g.meshScale === 1 && g.rotY === 0; }),
      "sceneWorld: every landmark model prop carries meshScale 1 + rotY 0");
    var rift7 = d7.props.filter(function (p) { return p.kind === "rift"; })[0];
    assert.strictEqual(rift7.model, "rift_gate", "sceneWorld: the Phenomenon Gate carries model rift_gate");
    assert.ok(rift7.width === 1.86 && Math.abs(rift7.height - 1.99) < 1e-9,
      "sceneWorld: the rift prop takes the ring's footprint (1.86 x 1.99 u), got " + rift7.width + " x " + rift7.height);
    assert.ok(w37.indexOf("if (p.model && MR) modelProps.push(p);") !== -1,
      "world3d: a gate with a model mounts the mesh (D217) — D219 lets the oak node's tree_oak model ride the same branch");
    assert.ok(w37.indexOf("if (p.kind === \"gate\") { mountCutout(p); return; }") !== -1,
      "world3d: a gate whose mesh fails falls back to its shipped PNG cutout (D129)");
    var sb7r = createSandbox();
    sb7r.RPG.Render = { TileWorldCanvasRenderer: function () {} };
    loadScript(sb7r, "src/render3d/world3dRenderer.js");
    var WR7 = sb7r.RPG.Render3D.World3DRenderer;
    assert.strictEqual(typeof WR7.Renderer.prototype._drawGateIcons, "function",
      "D218: the 2D overlay icon pass (_drawGateIcons) must exist");
    assert.strictEqual(WR7.layout.GATE_ICON.width, 36, "D218: the landmark icon is 36 logical px wide");
    assert.strictEqual(WR7.layout.GATE_ICON.bob, 3, "D218: the landmark icon bobs 3 logical px");
    assert.strictEqual(WR7.layout.GATE_ICON.period, 2.4, "D218: the landmark icon bob period is 2.4 s");
    assert.ok(w3r7.indexOf("this._drawNamePlate(ctx, wlabels);") !== -1 &&
      w3r7.indexOf("this._drawGateIcons(ctx, wlabels, this.time);") !== -1,
      "D218: the icon is drawn on the 2D overlay pass right after the name plate (plate underneath)");
    assert.ok(w3r7.indexOf("this._drawNamePlate(ctx, wlabels);") < w3r7.indexOf("this._drawGateIcons(ctx, wlabels, this.time);"),
      "D218: the name plate is drawn BEFORE the icon (it stays underneath)");
    // the style sheet page shows the batch (D89)
    var wpg7 = fs.readFileSync(path.join(rootDir, "docs", "samples", "e35-world-style-sample.html"), "utf8");
    MODELS7.forEach(function (m) {
      assert.ok(wpg7.indexOf('src="../../assets/models/' + m.name + '.js"') !== -1,
        "the E35-L4 style sheet page must load assets/models/" + m.name + ".js");
      assert.ok(wpg7.indexOf("scripts/blender/" + m.name + ".py") !== -1,
        "the E35-L4 style sheet page must name scripts/blender/" + m.name + ".py (D140)");
    });
    assert.ok(wpg7.indexOf("6 · Prop meshes — the first Blender batch") !== -1, "the style sheet page must carry band 6 (the prop meshes)");
    assert.ok(wpg7.indexOf("propShowcase(") !== -1 && wpg7.indexOf("modelStats(") !== -1,
      "band 6 must call the real scene path (propShowcase -> world3d.buildScene)");
    var html7 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.strictEqual(html7.indexOf('<script src="assets/models/'), -1,
      "no assets/models/*.js may be a <script> tag in index.html (D125 — ModelRegistry injects on first need)");
  })

  .then(function () {
    // G8. E69 "Grounded Stone" pass 1 (D221–D227) — the merged water mesh + sea
    // apron (waterMesh.js), the cool ambient + 4-band fog + luma-split grade
    // (world3d.js POLISH, opt-in behind world3dRenderer's WORLD_POLISH flag),
    // the bridge_span Blender mesh (D226) and the pixel-snapped camera target
    // (projection.worldPerPx / snapTarget). Pure + headless: waterMesh.js and
    // projection.js carry no THREE.
    var sb8 = createSandbox();
    ["src/version.js", "src/render3d/palette.js", "src/render3d/projection.js",
      "src/render3d/sceneWorld.js", "src/render3d/waterMesh.js", "src/render3d/world3d.js",
      "src/data/worldMaps.js"].forEach(function (f) { loadScript(sb8, f); });
    var R8 = sb8.RPG.Render3D, WM8 = R8.WaterMesh, SW8 = R8.SceneWorld, W8 = R8.World3D, Pj8 = R8.Projection, Pal8 = R8.Palette;
    assert.ok(WM8 && W8 && Pj8 && SW8, "E69: WaterMesh · World3D · Projection · SceneWorld must load headless");
    var map8 = sb8.RPG.Data.OVERWORLD_MAP;
    var d8 = SW8.build(map8);
    var sf8 = WM8.shoreField(d8), wm8 = WM8.waterMesh(d8), ap8 = WM8.apronMesh(d8);
    // --- D222 · the merged water mesh + the per-corner shore field -----------
    assert.strictEqual(sf8.tiles, 1527, "E69/D222/T52/T0107/T0109: the shore field covers the 1527 `~` tiles of the exact 2x overworld (all mountains are land; the two isthmuses took 29 water tiles)");
    assert.ok(sf8.max >= WM8.SHORE_DEEP, "E69/D222: the shore field reaches the open sea (max >= SHORE_DEEP " + WM8.SHORE_DEEP + ", got " + sf8.max + ")");
    assert.strictEqual(wm8.tileCount, 1527, "E69/D222/T0107/T0109: the merged water mesh covers only the water tiles (no mountains); T0109: the two natural isthmuses are land, 1556 -> 1527");
    assert.strictEqual(wm8.verts, wm8.tileCount * 4, "E69/D222: one quad (4 verts) per water tile");
    assert.strictEqual(wm8.tris, wm8.tileCount * 2, "E69/D222: one quad (2 tris) per water tile");
    assert.strictEqual(wm8.positions.length, wm8.verts * 3, "E69/D222: one position per vertex");
    assert.strictEqual(wm8.shores.length, wm8.verts, "E69/D222: one aShore attribute per vertex");
    assert.strictEqual(wm8.index.length, wm8.tris * 3, "E69/D222: 3 indices per triangle");
    assert.strictEqual(wm8.shoreDeep, 4, "E69/D222: aShore reaches 1 four tiles out from the shore (SHORE_DEEP 4)");
    var sMin8 = 1, sMax8 = 0, sBad8 = 0;
    for (var si8 = 0; si8 < wm8.shores.length; si8++) {
      var sv8 = wm8.shores[si8];
      if (!(sv8 >= 0 && sv8 <= 1)) sBad8++;
      if (sv8 < sMin8) sMin8 = sv8;
      if (sv8 > sMax8) sMax8 = sv8;
    }
    assert.strictEqual(sBad8, 0, "E69/D222: every aShore value stays inside 0..1");
    assert.strictEqual(sMin8, 0, "E69/D222: a corner that touches land carries aShore 0 (the shore tint + foam line)");
    assert.strictEqual(sMax8, 1, "E69/D222: open-sea corners carry aShore 1 (waterDeep)");
    assert.ok(Math.abs(wm8.positions[1] - SW8.STEP.WATER) < 1e-6, "E69/D222: the water mesh sits at the tile's own height (STEP.WATER " + SW8.STEP.WATER + "), got " + wm8.positions[1]);
    // --- D210 · the 4 sea bands merged into one vertex-coloured apron ---------
    assert.strictEqual(ap8.bands, 4, "E69/D210: the merged apron keeps the 4 sea bands");
    assert.strictEqual(ap8.tris, 8, "E69/D210: 4 bands = 8 tris in ONE merged geometry");
    assert.strictEqual(ap8.colors.length, ap8.verts * 3, "E69/D210: one RGB colour per apron vertex");
    assert.ok(ap8.colors.every(function (c) { return c >= 0 && c <= 1; }), "E69/D210: apron colours are 0..1 floats (vertexColors)");
    // --- D222 · the new water ramp --------------------------------------------
    function lum8(hex) {
      var c = Pal8.parse(hex);
      return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    }
    assert.ok(Pal8.COLORS.waterShore && Pal8.COLORS.foam, "E69/D222: the palette gains waterShore + foam");
    // T0103 (Snowline): the high-mountain rock/snow tones + the vertex-colour peak layer
    assert.ok(Pal8.COLORS.snow && Pal8.COLORS.snowShade && Pal8.COLORS.rockLight,
      "T0103 (Snowline): the palette gains snow · snowShade · rockLight");
    var w3snow = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3d.js"), "utf8");
    assert.ok(w3snow.indexOf("peakGeometry(variant, rockHex)") !== -1 && w3snow.indexOf('setAttribute("color"') !== -1,
      "T0103 (Snowline): peak geometry carries a per-vertex rock/snow colour layer");
    assert.ok(lum8(Pal8.COLORS.waterShore) > lum8(Pal8.COLORS.water) && lum8(Pal8.COLORS.water) > lum8(Pal8.COLORS.waterDeep),
      "E69/D222: the depth ramp runs waterShore > water > waterDeep in luma");
    assert.ok(lum8(Pal8.COLORS.foam) > lum8(Pal8.COLORS.waterShore), "E69/D222: the foam rim is the lightest water tone");
    // --- D225 / D227 · the polish block + its opt-in merge ---------------------
    var P8 = W8.POLISH;
    assert.ok(P8 && P8.water && P8.apron && P8.bridges, "E69: the POLISH block carries the water · apron · bridges switches");
    assert.strictEqual(P8.ambientColor, "shadowIndigo", "E69/D225: the polish ambient is the cool shadowIndigo tone");
    assert.strictEqual(P8.ambientIntensity, 0.34, "E69/D225: the cool ambient sits at 0.34");
    assert.strictEqual(P8.grade.amount, 1, "E69/D227: the luma-split grade is on at amount 1");
    assert.strictEqual(P8.grade.shadow.join(","), "0.84,0.9,1.12", "E69/D227: the grade's shadow multiplier pushes toward indigo");
    assert.strictEqual(P8.grade.hi, "parchment", "E69/D227: the top 5 % of luma lifts toward parchment");
    assert.strictEqual(P8.fog.amt.length, 4, "E69/D227: the distance haze has 4 bands");
    assert.ok(P8.fog.edges.length === 4 && P8.fog.edges[0] < P8.fog.edges[3], "E69/D227: the 4 haze edges step outward");
    assert.ok(P8.foamWidth === 0.09 && P8.foamDither === 0 && P8.ripple === 0.18,
      "E69/D222: the foam rim (0.09 u, undithered since D237) + the ripple depth (0.18) are in the polish block");
    // D237 · E69 Patch #2 (signed off 2026-12-19 — "Clear Sight"): the wired tune
    assert.strictEqual(P8.fog.color, "hazeDeep", "D237/Clear Sight: the fog tone is the deep hazeDeep");
    assert.strictEqual(P8.fog.amt.join(","), "0.08,0.16,0.28,0.42", "D237/Clear Sight: the fog amounts are the tuned 4 bands");
    assert.strictEqual(P8.fog.edges.join(","), "32,38,44,50", "D237/Clear Sight: the fog edges start past the world lens");
    assert.strictEqual(P8.fog.height, 2, "D237/Clear Sight: the fog height term is dialled down to 2");
    assert.strictEqual(P8.foamDither, 0, "D237/Clear Sight: the foam dither is off (the white dots are gone)");
    assert.strictEqual(P8.foamTone, "foamMuted", "D237/Clear Sight: the foam rim tone is the muted tone");
    assert.strictEqual(P8.noFogGates, true, "D237/Clear Sight: the landmark gates are exempt from the haze");
    assert.strictEqual(P8.bridgeEdges, true, "D237/Clear Sight: the bridge edge cull is on");
    assert.strictEqual(W8.polishOf({}), null, "E69: buildScene takes the shipped look when no polish flag is passed");
    assert.strictEqual(W8.polishOf({ polish: false }), null, "E69: polish: false keeps the shipped look");
    assert.strictEqual(W8.polishOf({ polish: true }), P8, "E69: polish: true is the full Grounded Stone block");
    var pm8 = W8.polishOf({ polish: { grade: { amount: 0 } } });
    assert.ok(pm8.water === true && pm8.grade.amount === 0 && pm8.grade.hi === "parchment",
      "E69: a partial polish object merges over the block (grade.amount 0, the rest of grade kept)");
    var pf8 = W8.polishOf({ polish: { fog: { amt: [0, 0, 0, 0] } } });
    assert.ok(pf8.fog.amt.join(",") === "0,0,0,0" && pf8.fog.color === "hazeDeep" && pf8.fog.dither === 2.5,
      "E69: a partial fog override keeps the block's other fog keys");
    // --- D226 · the bridge spans: 1 mesh per `=` tile, turned to the walk axis -
    assert.strictEqual(d8.props.filter(function (p) { return p.kind === "bridge"; }).length, 0,
      "E69/D226: the shipped build (no bridges flag) keeps the placeholder bridge boxes — no bridge props");
    var d8b = SW8.build(map8, { bridges: true });
    var br8 = d8b.props.filter(function (p) { return p.kind === "bridge"; });
    // T0109: the overworld has NO `=` tiles any more — the south crossing + east causeway are
    // natural land isthmuses (the T0103 north stub was already gone) — so the bridges flag
    // adds ZERO bridge props; the bridge_span mesh itself still ships (instances' timber bridges).
    assert.strictEqual(br8.length, 0, "E69/D226/T0109: the overworld carries no `=` bridge tile — no bridge props, got " + br8.length);
    assert.ok(d8b.props.filter(function (p) { return p.model; }).length ===
      d8.props.filter(function (p) { return p.model; }).length,
      "T0109: the bridges flag adds no model props on the bridge-free overworld");
    assert.ok(W8.PROP_BLOB.bridge > 0, "E69/D226: the bridge prop carries a blob shadow radius");
    assert.ok(W8.PROP_TINT_KEYS.stone === "stone" && W8.PROP_TINT_KEYS.stone_dark === "stoneDark" && W8.PROP_TINT_KEYS.wood === "timberBridge",
      "E69/D226: the bridge_span slots (stone · stone_dark · wood) resolve to stone · stoneDark · timberBridge");
    // the mesh itself: Blender script -> .glb -> embedded .js (D140 / D125)
    var conv8 = require(path.join(rootDir, "scripts", "convert-3d-model.js"));
    var bpy8 = path.join(rootDir, "scripts", "blender", "bridge_span.py");
    var bglb8 = path.join(rootDir, "assets", "models", "bridge_span.glb");
    var bjs8 = path.join(rootDir, "assets", "models", "bridge_span.js");
    assert.ok(fs.existsSync(bpy8) && fs.existsSync(bglb8) && fs.existsSync(bjs8),
      "E69/D140: scripts/blender/bridge_span.py + assets/models/bridge_span.glb + .js must ship");
    var bpySrc8 = fs.readFileSync(bpy8, "utf8");
    ["stone", "stone_dark", "wood"].forEach(function (s) {
      assert.ok(bpySrc8.indexOf('"' + s + '"') !== -1, "bridge_span.py must declare the tint slot " + s);
    });
    var bbuf8 = fs.readFileSync(bglb8);
    assert.strictEqual(bbuf8.readUInt32LE(0), 0x46546c67, "bridge_span.glb must start with the glTF magic");
    var bstats8 = conv8.readStats(conv8.glbJson(bbuf8));
    assert.ok(bstats8.tris > 0 && bstats8.tris <= 400, "bridge_span.glb must stay inside its 400-tri budget, got " + bstats8.tris);
    assert.strictEqual(bstats8.joints, 0, "bridge_span.glb is a static prop — no skin");
    assert.strictEqual(bstats8.clips.length, 0, "bridge_span.glb carries no animation clips");
    assert.strictEqual(bstats8.materials.slice().sort().join(","), "stone,stone_dark,wood",
      "bridge_span.glb materials must be the tint slots stone / stone_dark / wood, got " + bstats8.materials.join(","));
    assert.ok(conv8.convert(bglb8, { check: true }).upToDate,
      "assets/models/bridge_span.js is STALE — rerun node scripts/convert-3d-model.js assets/models/bridge_span.glb");
    var sb8m = createSandbox();
    ["src/version.js", "src/render3d/modelRegistry.js", "assets/models/bridge_span.js"].forEach(function (f) { loadScript(sb8m, f); });
    var info8 = sb8m.RPG.Render3D.ModelRegistry.info("bridge_span");
    assert.ok(info8 && info8.tris === bstats8.tris && info8.clips.length === 0,
      "ModelRegistry: bridge_span.js must self-register headless with its tri count (no clips)");
    assert.strictEqual(info8.materials.slice().sort().join(","), "stone,stone_dark,wood",
      "ModelRegistry: bridge_span registers its tint slots");
    var html8 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.strictEqual(html8.indexOf("assets/models/bridge_span.js"), -1,
      "bridge_span.js must NOT be an index.html <script> tag (D125 — the registry injects it on first need)");
    assert.ok(html8.indexOf("src/render3d/waterMesh.js") !== -1 &&
      html8.indexOf("src/render3d/sceneWorld.js") < html8.indexOf("src/render3d/waterMesh.js") &&
      html8.indexOf("src/render3d/waterMesh.js") < html8.indexOf("src/render3d/world3d.js"),
      "index.html must load waterMesh.js between sceneWorld.js and world3d.js (pure, no THREE)");
    // --- D227 · the pixel-snapped camera target ------------------------------
    var cam8 = Pj8.CAMERAS.worldDiorama;
    var upp8 = Pj8.worldPerPx(cam8);
    assert.ok(Math.abs(upp8 - 0.04892985253090067) < 0.0002, "E69/D227 + D253: one logical STAGE px is ~0.0489 u at the target plane (2 * 42 * tan15 / 460), got " + upp8);
    assert.ok(Pj8.worldPerPx(cam8, Pj8.BUFFER) > upp8, "E69/D227: the half-res BUFFER doubles the world size of a pixel");
    var bs8 = Pj8.basis(cam8);
    function dot8(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    var tp8 = [1.234, 0.5, -2.71];
    var ts8 = Pj8.snapTarget(tp8, cam8);
    assert.ok(Math.abs(dot8(ts8, bs8.right) / upp8 - Math.round(dot8(ts8, bs8.right) / upp8)) < 1e-6,
      "E69/D227: the snapped target sits on a whole pixel in camera-right space");
    assert.ok(Math.abs(dot8(ts8, bs8.up) / upp8 - Math.round(dot8(ts8, bs8.up) / upp8)) < 1e-6,
      "E69/D227: the snapped target sits on a whole pixel in camera-up space");
    assert.ok(Math.abs(dot8(ts8, bs8.forward) - dot8(tp8, bs8.forward)) < 1e-6,
      "E69/D227: snapping leaves the camera distance untouched (forward component unchanged)");
    var ts8b = Pj8.snapTarget(ts8, cam8);
    assert.ok(Math.abs(ts8b[0] - ts8[0]) < 1e-9 && Math.abs(ts8b[1] - ts8[1]) < 1e-9 && Math.abs(ts8b[2] - ts8[2]) < 1e-9,
      "E69/D227: snapTarget is idempotent — a snapped target never moves again");
    // --- the wiring: every polish branch behind the one flag -------------------
    var w38 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3d.js"), "utf8");
    ["if (polish && polish.water && t.kind === \"water\") return;",
      "if (polish && polish.water && WMr && WMr.waterMesh) {",
      "var wm = WMr.waterMesh(desc);",
      "if (polish && polish.apron && WMr && WMr.apronMesh) {",
      "var ap = WMr.apronMesh(desc);",
      "Mat.makeFogUniforms(polish.fog)",
      "if (fogU) Mat.fogWater(waterMat, fogU);",
      "if (fogU) Mat.applyFog(scene, fogU);",
      "rigOpts.ambientColor = Pal.COLORS[polish.ambientColor] || polish.ambientColor;",
      "grade: polish ? polish.grade : null,",
      "if (s.grade) res.grade = s.grade;"].forEach(function (needle) {
      assert.ok(w38.indexOf(needle) !== -1, "E69/D221: world3d.js must carry the gated line: " + needle);
    });
    var mat8 = fs.readFileSync(path.join(rootDir, "src", "render3d", "materials.js"), "utf8");
    ["function makeWaterMaterial(", "function makeFogUniforms(", "uniform float uGradeAmt;",
      "uniform vec3 uGradeShadow;", "uniform vec3 uGradeHi;",
      "o.ambientIntensity === undefined ? 0.24 : o.ambientIntensity",
      "GRADE_SHADOW", "function waterShaderProblems("].forEach(function (needle) {
      assert.ok(mat8.indexOf(needle) !== -1, "E69: materials.js must carry: " + needle);
    });
    var w3r8 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    assert.ok(/var WORLD_POLISH = (true|false);/.test(w3r8), "E69/D221: world3dRenderer.js carries ONE WORLD_POLISH switch");
    assert.ok(w3r8.indexOf("bridges: WORLD_POLISH") !== -1 && w3r8.indexOf("polish: WORLD_POLISH") !== -1 &&
      w3r8.indexOf("if (WORLD_POLISH) oo.grade = W3.POLISH.grade;") !== -1 &&
      w3r8.indexOf("if (WORLD_POLISH) tgt = Pj.snapTarget(tgt, preset);") !== -1,
      "E69/D221: the renderer passes WORLD_POLISH to the scene build, the bridges, the grade and the camera snap");
    assert.ok(w3r8.indexOf("var WORLD_POLISH = false;") !== -1 || w3r8.indexOf("var WORLD_POLISH = true;") !== -1,
      "E69/D221: WORLD_POLISH is a plain boolean literal (the one line that turns the pass on)");
    // --- the D89 style sheet page ---------------------------------------------
    var ep8 = fs.readFileSync(path.join(rootDir, "docs", "samples", "e69-world-polish.html"), "utf8");
    assert.ok(ep8.indexOf("src/render3d/waterMesh.js") !== -1 && ep8.indexOf("assets/models/bridge_span.js") !== -1,
      "E69/D89: the style sheet page must load waterMesh.js and the bridge_span mesh");
    assert.ok(ep8.indexOf("W3.buildScene") !== -1 && ep8.indexOf("polish:") !== -1 && ep8.indexOf("waterSpots(") !== -1,
      "E69/D89: the style sheet page must render through the real world3d buildScene with and without the polish flag");
    assert.ok(ep8.indexOf("spike only") !== -1 && ep8.indexOf("style-sheet page (D89)") !== -1,
      "E69/D89: the style sheet page keeps the spike note");
    assert.ok(fs.readFileSync(path.join(rootDir, "scripts", "validate-art.js"), "utf8").indexOf("e69-world-polish.html") !== -1,
      "E69: scripts/validate-art.js must check the E69 style sheet page");
    // --- D237 · E69 Patch #2: the tune knobs (signed off 2026-12-19 — the wired look) ---
    assert.strictEqual(P8.foamTone, "foamMuted", "D237: the foam rim tone is the signed-off foamMuted");
    assert.strictEqual(P8.noFogGates, true, "D237: the landmark gates are exempt from the haze (signed off)");
    assert.strictEqual(P8.bridgeEdges, true, "D237: the bridge edge cull is on (signed off)");
    assert.strictEqual(P8.trimShadows, true, "D237: the bridge trims cast shadows (kept ON)");
    assert.strictEqual(P8.shadowBias, -0.0008, "D237: the shadow bias stays the D143 value");
    assert.strictEqual(P8.shadowNormalBias, 0.03, "D237: the shadow normalBias stays the D143 value");
    // the sign-off candidates live in the palette, never as ad-hoc hexes
    assert.ok(Pal8.COLORS.hazeDeep && Pal8.COLORS.hazeNight, "D237: the palette carries the two deep haze candidates");
    assert.ok(lum8(Pal8.COLORS.hazeNight) < lum8(Pal8.COLORS.hazeDeep) && lum8(Pal8.COLORS.hazeDeep) < lum8(Pal8.COLORS.haze),
      "D237: hazeNight < hazeDeep < haze in luma");
    assert.ok(Pal8.COLORS.foamMuted && Pal8.COLORS.foamSlate, "D237: the palette carries the two muted foam candidates");
    assert.ok(lum8(Pal8.COLORS.foamMuted) > lum8(Pal8.COLORS.waterShore) && lum8(Pal8.COLORS.foamMuted) < lum8(Pal8.COLORS.foam) &&
      lum8(Pal8.COLORS.foamSlate) > lum8(Pal8.COLORS.waterShore) && lum8(Pal8.COLORS.foamSlate) < lum8(Pal8.COLORS.foam),
      "D237: the muted foam tones sit between waterShore and foam in luma");
    // the rails mask sceneWorld gives every bridge prop (mesh-local frame: w/e = -X/+X, n/s = -Z/+Z)
    var masks8 = {};
    br8.forEach(function (b) { masks8[b.tx + "," + b.ty] = b.rails; });
    function mask8(k) {
      var r = masks8[k];
      return r ? [r.w, r.e, r.n, r.s].map(function (v) { return v ? 1 : 0; }).join("") : "none";
    }
    // T0109: every overworld crossing is natural land now, so NO overworld tile carries a rails
    // mask (the old south-bridge / north-stub / causeway span lookups all answer "none")...
    assert.strictEqual(mask8("27,28"), "none", "T0109: the former south bridge (27,28) is natural land — no span, got " + mask8("27,28"));
    assert.strictEqual(mask8("27,8"), "none", "T0103/T0109: the north ridge-bridge stub is deleted — no span at (27,8), got " + mask8("27,8"));
    assert.strictEqual(mask8("48,21"), "none", "T0109: the former east causeway (48,21) is natural land — no span, got " + mask8("48,21"));
    assert.strictEqual(mask8("55,20"), "none", "T0109: the former east causeway (55,20) is natural land — no span, got " + mask8("55,20"));
    // ...while the D237 trim cull itself stays covered through pure rail-mask fixtures (the
    // shapes the removed causeway used to produce; the timber bridges of the instances still
    // run the same bridgeTrimVisible()). Mask order = { w, e, n, s } in the mesh's own frame.
    function keepMask8(r) {
      return Object.keys(W8.BRIDGE_TRIMS).filter(function (n) { return W8.bridgeTrimVisible(n, r); }).join(",");
    }
    assert.strictEqual(keepMask8({ w: false, e: true, n: true, s: false }), "rail_e,post_en", "D237: an end span (1 rail + its end post) keeps rail_e + post_en");
    assert.strictEqual(keepMask8({ w: true, e: false, n: false, s: false }), "rail_w", "D237: a middle span keeps just the one rail (the neighbouring spans hold the posts)");
    assert.strictEqual(keepMask8({ w: false, e: false, n: false, s: false }), "", "D237: a span walled in by bridge tiles on every side keeps no trims");
    assert.strictEqual(W8.bridgeTrimVisible("bridge_span", { w: false, e: false, n: false, s: false }), null,
      "D237: the deck is never a trim (bridgeTrimVisible returns null)");
    assert.strictEqual(Object.keys(W8.BRIDGE_TRIMS).length, 6, "D237: BRIDGE_TRIMS names the six trim nodes");
    // the rebuilt mesh: 7 nodes in one GLB (D237)
    assert.strictEqual(bstats8.meshes.slice().sort().join(","), "bridge_span,post_en,post_es,post_wn,post_ws,rail_e,rail_w",
      "D237: bridge_span.glb ships the deck + the six trim nodes, got " + bstats8.meshes.join(","));
    ["rail_w", "rail_e", "post_wn", "post_ws", "post_en", "post_es"].forEach(function (n) {
      assert.ok(bpySrc8.indexOf('"' + n + '"') !== -1, "D237: bridge_span.py must name the trim node " + n);
    });
    assert.ok(bpySrc8.indexOf("def build_parts(") !== -1, "D237: bridge_span.py builds the 7 parts (build_parts)");
    // the module hooks the tune rides on
    assert.ok(mat8.indexOf("if (o.userData && o.userData.noFog) return;") !== -1,
      "D237: applyFog must skip a mesh flagged userData.noFog");
    assert.ok(mat8.indexOf("o.shadowBias") !== -1 && mat8.indexOf("o.shadowNormalBias") !== -1,
      "D237: makeLightRig must accept the shadowBias / shadowNormalBias overrides");
    var w38p = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3d.js"), "utf8");
    ["foamTone: \"foamMuted\"", "noFogGates: true,", "bridgeEdges: true,", "trimShadows: true,",
      "rigOpts.shadowNormalBias = polish.shadowNormalBias;",
      "var vis = bridgeTrimVisible(o.name, p.rails);",
      "if (polish && polish.noFogGates && p.kind === \"gate\") {"].forEach(function (needle) {
      assert.ok(w38p.indexOf(needle) !== -1, "D237: world3d.js must carry: " + needle);
    });
    var sw8 = fs.readFileSync(path.join(rootDir, "src", "render3d", "sceneWorld.js"), "utf8");
    assert.ok(sw8.indexOf("rails: {") !== -1 && sw8.indexOf("function isBridgeCell(") !== -1,
      "D237: sceneWorld.js carries the bridge rails mask");
    // --- D237 / D89 · the Patch #2 style sheet page ------------------------------
    var p2 = fs.readFileSync(path.join(rootDir, "docs", "samples", "e69-patch2-sample.html"), "utf8");
    ["../../vendor/three.min.js", "../../src/render3d/palette.js", "../../src/render3d/materials.js",
      "../../src/render3d/sceneWorld.js", "../../src/render3d/waterMesh.js", "../../src/render3d/world3d.js",
      "../../src/data/worldMaps.js", "../../assets/models/bridge_span.js"].forEach(function (s) {
      assert.ok(p2.indexOf('src="' + s + '"') !== -1, "D237/D89: the Patch #2 sheet must load " + s);
    });
    assert.ok(p2.indexOf("scripts/blender/bridge_span.py") !== -1 && p2.indexOf("SW.build") !== -1 &&
      p2.indexOf("W3.buildScene") !== -1 && p2.indexOf("polish:") !== -1,
      "D237/D89: the Patch #2 sheet must render through sceneWorld.build + world3d.buildScene with the polish flag");
    assert.ok(p2.indexOf("spike only") !== -1 && p2.indexOf("style-sheet page (D89)") !== -1 && p2.indexOf("TextureLoader") === -1,
      "D237/D89: the Patch #2 sheet keeps the spike note and stays file:// safe");
    ["hazeDeep", "hazeNight", "foamMuted", "foamSlate", "noFogGates", "bridgeEdges", "trimShadows", "shadowNormalBias"].forEach(function (k) {
      assert.ok(p2.indexOf(k) !== -1, "D237/D89: the Patch #2 sheet must show the knob " + k);
    });
    assert.ok(fs.readFileSync(path.join(rootDir, "scripts", "validate-art.js"), "utf8").indexOf("e69-patch2-sample.html") !== -1,
      "D237: scripts/validate-art.js must check the Patch #2 style sheet page");
  })

  .then(function () {
    // G9. Gothic tooltips (user instruction 2026-12-18) — the browser's native
    // title popup (system font + square backdrop) is gone: every tip is a
    // [data-tip] attribute shown by RPG.UI.TipUI in the boxless gothic face
    // (#game-tip). Pure placement math is tested headless; the DOM is optional.
    var T9 = RPG.UI.TipUI;
    assert.ok(T9 && T9.positionFor, "G9: tipUI.js loads in the sandbox");
    assert.strictEqual(T9.TIP_ATTR, "data-tip", "G9: the tip text rides data-tip");
    assert.strictEqual(T9.TIP_ID, "game-tip", "G9: one shared tip node");
    var under9 = T9.positionFor({ left: 100, top: 20, width: 80, height: 24, bottom: 44 }, 120, 16, 800, 600);
    assert.strictEqual(under9.left, 140, "G9: the tip is centred under its trigger");
    assert.strictEqual(under9.top, 52, "G9: the tip sits GAP px under the trigger");
    assert.strictEqual(under9.flipped, false, "G9: room below keeps the tip under the trigger");
    var flip9 = T9.positionFor({ left: 100, top: 560, width: 80, height: 24, bottom: 584 }, 120, 16, 800, 600);
    assert.strictEqual(flip9.flipped, true, "G9: a trigger at the bottom flips the tip above");
    assert.strictEqual(flip9.top, 536, "G9: the flipped tip sits GAP px above the trigger");
    var edge9l = T9.positionFor({ left: 0, top: 20, width: 40, height: 24, bottom: 44 }, 120, 16, 800, 600);
    assert.strictEqual(edge9l.left, 66, "G9: a left-edge trigger clamps the tip inside the viewport");
    var edge9r = T9.positionFor({ left: 780, top: 20, width: 20, height: 24, bottom: 44 }, 120, 16, 800, 600);
    assert.strictEqual(edge9r.left, 734, "G9: a right-edge trigger clamps the tip inside the viewport");
    assert.strictEqual(T9.textFor({ getAttribute: function () { return "  Open Global Bag (B)  "; } }), "Open Global Bag (B)",
      "G9: textFor trims the data-tip text");
    assert.strictEqual(T9.textFor(null), "", "G9: textFor tolerates nothing");
    assert.strictEqual(T9.showFor(null), false, "G9: showFor is a headless no-op");
    assert.strictEqual(T9.isShown(), false, "G9: nothing is shown before a hover");

    // Wiring: the node, the script tag, and no native title= left in the markup.
    var html9 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html9.indexOf('id="game-tip"') !== -1, "G9: index.html hosts the one #game-tip node");
    assert.ok(html9.indexOf('src="src/ui/tipUI.js?v=') !== -1 &&
      html9.indexOf('src="src/ui/tipUI.js?v=') < html9.indexOf('src="src/main.js?v='),
      "G9: index.html loads tipUI.js before main.js");
    assert.strictEqual(html9.indexOf('title="'), -1, "G9: no native title popup is left in index.html");
    assert.ok((html9.match(/data-tip="/g) || []).length >= 10, "G9: the top bar + run HUD carry data-tip tooltips");
    ["battleUI.js", "creatorUI.js", "shopUI.js"].forEach(function (f) {
      var src9 = fs.readFileSync(path.join(rootDir, "src", "ui", f), "utf8");
      assert.strictEqual(src9.indexOf('title="'), -1, "G9: " + f + " builds data-tip tooltips only");
    });

    // Styles: the gothic face token, and NO square backdrop on .game-tip.
    var css9 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(/--font-gothic:\s*"Cinzel"/.test(css9), "G9: styles.css defines the --font-gothic face token");
    assert.ok(/\.brand h1\s*\{[^}]*var\(--font-gothic\)/.test(css9), "G9: the brand title uses the gothic face");
    assert.ok(/\.game-tip\s*\{[^}]*font-family:\s*var\(--font-gothic\)/.test(css9),
      "G9: the tooltip uses the gothic face");
    assert.ok(!/\.game-tip\s*\{[^}]*background/.test(css9),
      "G9: the tooltip has NO square backdrop (no background rule)");
    assert.ok(!/\.game-tip\s*\{[^}]*border/.test(css9),
      "G9: the tooltip has NO border box");
    assert.ok(/\.game-tip\.is-on\s*\{[^}]*opacity:\s*1/.test(css9), "G9: .game-tip.is-on shows the tip");

    // D228 / D229 — the vendored gothic face: Cinzel rides as an embedded data-URL @font-face in vendor/fonts/cinzel-embedded.css
    // (a plain url() is blocked over file://), between the two embed-font.js markers; licence text shipped.
    // Ticket 22: the block was isolated out of styles.css; index.html links the isolated file.
    var fsStart9 = "/* ==== EMBEDDED FONT start";
    var fsEnd9 = "/* ==== EMBEDDED FONT end ==== */";
    var fontCss = fs.readFileSync(path.join(rootDir, "vendor", "fonts", "cinzel-embedded.css"), "utf8");
    assert.ok(fontCss.indexOf(fsStart9) !== -1 && fontCss.indexOf(fsEnd9) > fontCss.indexOf(fsStart9),
      "D229: vendor/fonts/cinzel-embedded.css carries the marked embedded-font block (scripts/embed-font.js markers)");
    assert.ok(css9.indexOf(fsStart9) === -1,
      "D229: styles.css no longer carries the embedded-font block");
    var fontBlock9 = fontCss.slice(fontCss.indexOf(fsStart9), fontCss.indexOf(fsEnd9));
    assert.ok(/@font-face\s*\{[^}]*font-family:\s*"Cinzel"/.test(fontBlock9),
      "D229: the embedded block declares the Cinzel family");
    assert.ok(/font-weight:\s*400 700/.test(fontBlock9), "D229: the embedded face is the 400-700 variable weight range");
    assert.ok(/src:\s*url\(data:font\/woff2;base64,[A-Za-z0-9+/=]+\)\s*format\("woff2"\)/.test(fontBlock9),
      "D229: the face rides as a data URL (a plain url() is blocked over file://)");
    assert.ok(fs.existsSync(path.join(rootDir, "vendor", "fonts", "Cinzel-latin.woff2")) &&
      fs.existsSync(path.join(rootDir, "vendor", "fonts", "OFL.txt")),
      "D228: a vendored piece ships with its licence text (vendor/fonts/ + OFL.txt)");
    assert.ok(css9.indexOf("@import url(vendor/fonts/cinzel-embedded.css)") !== -1,
      "D229: styles.css @imports the isolated font stylesheet (vendor/fonts/cinzel-embedded.css)");
  })

  .then(function () {
    // G10. Dev Tools F5 world-look helpers (user instruction 2026-12-18) — dev-only,
    // session-only: the camera snap table, the bookmarkable ?cam=…&fog=off&steps=false
    // URL presets, the fog / foam-dither / terrain-steps toggles, the tune sliders
    // (fog band edges + amounts, fog dither, foamDither, shadow bias) + Copy JSON and
    // the one-line corner stamp (states + tris / calls). Headless trace (D88).
    var sb10 = createSandbox();
    ["src/version.js", "src/render3d/palette.js", "src/render3d/projection.js",
      "src/render3d/sceneWorld.js", "src/render3d/world3d.js", "src/data/worldMaps.js"]
      .forEach(function (f) { loadScript(sb10, f); });
    sb10.RPG.Render = { TileWorldCanvasRenderer: function () {} };
    loadScript(sb10, "src/render3d/world3dRenderer.js");
    var WR10 = sb10.RPG.Render3D.World3DRenderer, L10 = WR10.layout;
    assert.ok(L10 && L10.DEV_CAMS && L10.parseDevQuery && L10.devSummary && L10.devJsonOf,
      "G10: world3dRenderer.layout carries the pure dev look helpers");
    // --- camera snaps ---------------------------------------------------------
    assert.strictEqual(L10.DEV_CAM_ORDER.join(","), "default,westbridge,eastcauseway,northridges",
      "G10: four camera snaps — locked default + west bridge / east causeway / northern ridges");
    var grid10 = sb10.RPG.Data.OVERWORLD_MAP.grid;
    var wb10 = L10.DEV_CAMS.westbridge, ec10 = L10.DEV_CAMS.eastcauseway, nr10 = L10.DEV_CAMS.northridges;
    // T0109: the two crossings are natural land isthmuses now (the snap names stay — they are
    // URL presets + Dev Tools labels): each snap still lands on the former crossing, on land
    assert.strictEqual(grid10[Math.floor(wb10.ty)][Math.floor(wb10.tx)], "d",
      "G10/T0109: the west-bridge snap lands on the south isthmus road (27, 28) — natural land, no bridge");
    assert.ok(grid10[28][27] === "d" && grid10[29][27] === "d" && grid10[30][27] === "d" && grid10[31][27] === "d" &&
      grid10[28][26] === "." && grid10[31][26] === "." && grid10[28][28] === "." && grid10[31][28] === ".",
      "G10/T0109: the south isthmus is a flared meadow neck around the 1-tile road column 27 (rows 28-31)");
    assert.ok(grid10[Math.floor(ec10.ty)][Math.floor(ec10.tx)] !== "~" && grid10[Math.floor(ec10.ty)][Math.floor(ec10.tx)] !== "=",
      "G10/T0109: the east-causeway snap lands on the diamond natural isthmus (rows 19-23, cols 48-57)");
    assert.ok(nr10 && isFinite(nr10.tx) && isFinite(nr10.ty) && nr10.ty <= 3,
      "G10: the northern ridges snap parks on the northern band of the map");
    // --- the URL presets --------------------------------------------------------
    var q10 = L10.parseDevQuery("?cam=westbridge&fog=off&steps=false");
    assert.strictEqual(q10.cam, "westbridge", "G10: ?cam=westbridge picks the snap");
    assert.strictEqual(q10.fog, false, "G10: ?fog=off turns the haze bands off");
    assert.strictEqual(q10.steps, false, "G10: ?steps=false flattens the terrain steps");
    var q10b = L10.parseDevQuery("cam=East-Causeway&foam=0&stamp=on&fogAmt=0.1,0.2,0.3,0.4&fogEdges=10,20,30,40&fogDither=1.5&foamDither=0.12&shadowBias=-0.002");
    assert.strictEqual(q10b.cam, "eastcauseway", "G10: the cam name tolerates dashes + case");
    assert.strictEqual(q10b.foam, false, "G10: ?foam=0 turns the foam / dither off");
    assert.strictEqual(q10b.stamp, true, "G10: ?stamp=on forces the corner stamp");
    assert.strictEqual(q10b.fogAmt.join(","), "0.1,0.2,0.3,0.4", "G10: ?fogAmt= takes the 4 band amounts");
    assert.strictEqual(q10b.fogEdges.join(","), "10,20,30,40", "G10: ?fogEdges= takes the 4 band edges");
    assert.strictEqual(q10b.fogDither, 1.5, "G10: ?fogDither= sets the fog edge dither");
    assert.strictEqual(q10b.foamDither, 0.12, "G10: ?foamDither= sets the foam dither");
    assert.strictEqual(q10b.shadowBias, -0.002, "G10: ?shadowBias= sets the key light's shadow bias");
    var q10c = L10.parseDevQuery("?cam=nowhere&fog=maybe&fogEdges=1,2&shadowBias=abc");
    assert.strictEqual(Object.keys(q10c).length, 0, "G10: unknown / malformed params are ignored (headless, no throw)");
    assert.strictEqual(Object.keys(L10.parseDevQuery("")).length, 0, "G10: no query = no overrides");
    // --- the state, the shipped defaults, the JSON payload, the stamp ----------
    var d10 = L10.devStateDefault();
    assert.ok(d10.cam === "default" && d10.fog === true && d10.foam === true && d10.steps === true && d10.stamp === false,
      "G10: a normal boot starts on the shipped look (every toggle ON)");
    assert.strictEqual(d10.fogEdges.join(","), "32,38,44,50", "G10: the default fog edges are the POLISH block's");
    assert.strictEqual(d10.fogAmt.join(","), "0.08,0.16,0.28,0.42", "G10: the default fog amounts are the POLISH block's");
    assert.strictEqual(d10.fogDither, 2.5, "G10: the default fog dither is the POLISH block's 2.5");
    assert.strictEqual(d10.foamDither, 0, "G10: the default foamDither is the POLISH block's 0");
    assert.strictEqual(d10.shadowBias, -0.0008, "G10: the default shadow bias is the key light's -0.0008");
    assert.strictEqual(L10.DEV_TUNE_DEFAULTS.fogEdges.join(","), "32,38,44,50", "G10: the DEV_TUNE_DEFAULTS fallback matches POLISH.fog.edges");
    assert.strictEqual(L10.DEV_TUNE_DEFAULTS.fogAmt.join(","), "0.08,0.16,0.28,0.42", "G10: the DEV_TUNE_DEFAULTS fallback matches POLISH.fog.amt");
    assert.strictEqual(L10.DEV_TUNE_DEFAULTS.foamDither, 0, "G10: the DEV_TUNE_DEFAULTS fallback matches POLISH.foamDither");
    assert.strictEqual(L10.devActive(d10), false, "G10: the shipped look is not active (the corner stamp stays hidden)");
    var d10b = L10.devStateDefault(); d10b.fog = false;
    assert.strictEqual(L10.devActive(d10b), true, "G10: any dev override marks the look active (stamp on)");
    var d10c = L10.devStateDefault(); d10c.foamDither = 0.2;
    assert.strictEqual(L10.devActive(d10c), true, "G10: a tuned foamDither marks the look active");
    var json10 = L10.devJsonOf(d10c);
    assert.ok(json10.foam === true && json10.tune.foamDither === 0.2 && json10.tune.fogEdges.length === 4,
      "G10: Copy JSON carries the toggles + the 4-edge / 4-amount fog bands + foamDither + shadowBias");
    var sum10 = L10.devSummary(d10b, { tris: 1234, calls: 56 });
    ["cam default", "fog off", "foamDither 0", "steps on", "bias -0.0008", "1234 tris", "56 calls"]
      .forEach(function (bit) {
        assert.ok(sum10.indexOf(bit) !== -1, "G10: the corner stamp must carry '" + bit + "', got: " + sum10);
      });
    // --- the renderer methods on a bare prototype object (no canvas, no THREE) ---
    var fake10 = Object.create(WR10.Renderer.prototype);
    fake10._dev = L10.devStateDefault();
    fake10.applyDevQuery("?cam=westbridge&fog=off&foam=off&steps=false&foamDither=0.11");
    assert.ok(fake10.devState().cam === "westbridge" && fake10.devState().fog === false &&
      fake10.devState().foam === false && fake10.devState().steps === false &&
      Math.abs(fake10.devState().foamDither - 0.11) < 1e-9,
      "G10: applyDevQuery applies the bookmarkable preset to the renderer state");
    assert.strictEqual(fake10._pendingKey, "", "G10: ?steps=false invalidates the scene so the next frame rebuilds it flat");
    assert.strictEqual(fake10.setDevCam("northridges"), "northridges", "G10: setDevCam picks a snap");
    assert.strictEqual(fake10.setDevCam("bogus"), "default", "G10: an unknown cam falls back to the locked default");
    assert.strictEqual(fake10.setDevToggle("fog", true), true, "G10: setDevToggle flips fog back on");
    assert.strictEqual(fake10.setDevToggle("bogus", true), false, "G10: setDevToggle rejects an unknown toggle");
    assert.strictEqual(fake10.setDevTune("fogEdges", 30, 1), true, "G10: a fog band edge slider writes one band");
    assert.strictEqual(fake10.devState().fogEdges[1], 30, "G10: the tuned fog edge is stored in state");
    assert.strictEqual(fake10.setDevTune("fogEdges", 99, 9), false, "G10: an out-of-range band index is rejected");
    assert.strictEqual(fake10.setDevTune("shadowBias", -0.002), true, "G10: the shadow-bias slider writes the state");
    assert.strictEqual(fake10.setDevTune("bogus", 1), false, "G10: setDevTune rejects an unknown key");
    var st10 = fake10.devStats();
    assert.ok(st10.tris === 0 && st10.calls === 0,
      "G10: devStats is a safe zeros read with no GL player");
    fake10.resetDev();
    assert.ok(fake10.devState().cam === "default" && fake10.devState().fog === true &&
      fake10.devState().steps === true && Math.abs(fake10.devState().foamDither - 0) < 1e-9,
      "G10: resetDev returns to the shipped look");
    // --- the wiring --------------------------------------------------------------
    var w3r10 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    ["steps: this._dev.steps !== false", "renderer.info.autoReset = false;",
      "pl.renderer.info.reset();", "self._applyDevUniforms();", "if (snap) return snap;",
      "built.fog.uFogAmt.value.set(", "u.uFoamDither.value = d.foam === false ? 0 : d.foamDither;",
      "key.shadow.bias = d.shadowBias;"].forEach(function (needle) {
      assert.ok(w3r10.indexOf(needle) !== -1, "G10: world3dRenderer.js must carry: " + needle);
    });
    var main10 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(main10.indexOf("applyDevQuery(window.location.search)") !== -1 &&
      main10.indexOf("_syncDevStamp") !== -1 && main10.indexOf("self._syncDevStamp(dt);") !== -1,
      "G10: main.js applies the ?cam=… presets on boot + drives the corner stamp every frame");
    var ui10 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    ["dev-toggle-fog", "dev-toggle-foam", "dev-toggle-steps", "dev-look-copy", "dev-look-reset",
      "data-dev-cam", "data-dev-tune", "dev-world-section"].forEach(function (needle) {
      assert.ok(ui10.indexOf(needle) !== -1, "G10: the Dev Tools panel must carry: " + needle);
    });
    var html10 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html10.indexOf('id="dev-stamp"') !== -1 && html10.indexOf('class="dev-stamp world-only hidden"') !== -1,
      "G10: index.html hosts the hidden #dev-stamp line in the stage");
    var css10 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(/#dev-modal\s*\{[^}]*inset:\s*0 0 0 auto/.test(css10),
      "G10: the dev modal docks to the right edge on desktop (the stage stays visible while tuning)");
    assert.ok(/\.dev-stamp\s*\{[^}]*position:\s*absolute/.test(css10) && /\.dev-tune-row\s*\{/.test(css10),
      "G10: styles.css carries the corner stamp + the tune-slider rows");
    assert.strictEqual(WR10.layout.GL_SCALE, 2, "G10: the dev helpers leave the GL scale untouched");
  })

  .then(function () {
    // G11. D215 · D219 (2026-12-18) — the placeholder pass: the 6 monster
    // placeholders (one unique shape per species, model names per D216), the 6
    // resource placeholders + the choppable oak node (D219), the spawn order in
    // battle3d.js / world3d.js and the index.html wiring. No save field, no
    // achievement (D151 scan — visual stand-ins only).
    var sb11 = createSandbox();
    ["src/version.js", "src/render3d/palette.js", "src/render3d/projection.js", "src/render3d/materials.js",
      "src/render3d/billboards.js", "src/render3d/modelRegistry.js", "src/render3d/units.js",
      "src/render3d/monsterPlaceholders.js", "src/render3d/propPlaceholders.js",
      "src/render3d/sceneWorld.js", "src/render3d/world3d.js", "src/render/spriteAssets.js",
      "src/data/monsters.js", "src/data/worldMaps.js"].forEach(function (f) { loadScript(sb11, f); });
    var R11 = sb11.RPG.Render3D, MP11 = R11.MonsterPlaceholders, PP11 = R11.PropPlaceholders;
    var SW11 = R11.SceneWorld, W11 = R11.World3D, Pal11 = R11.Palette;
    assert.ok(MP11 && PP11, "G11: MonsterPlaceholders + PropPlaceholders must load headless");
    // --- the palette tones (D215) ------------------------------------------------
    ["bone", "blight", "spectre"].forEach(function (k) {
      assert.ok(/^#[0-9a-f]{6}$/.test(Pal11.COLORS[k] || ""), "G11: palette tone " + k + " must be a hex entry");
    });
    // --- the 6 monster species -> 6 unique shapes + the D216 mesh names ---------
    assert.strictEqual(MP11.SHAPES.slice().sort().join(","),
      "brute,ooze,soldier,sovereign,spirit,wraith",
      "G11: the 6 monster shapes are unique (D215)");
    var species11 = Object.keys(sb11.RPG.Data.MONSTERS);
    assert.strictEqual(species11.length, 6, "G11: the roster is 6 monster species, not 7 (D215)");
    var shapes11 = {};
    species11.forEach(function (id) {
      var info = MP11.forSpecies(id);
      assert.ok(info && MP11.SHAPES.indexOf(info.shape) >= 0, "G11: species " + id + " must map to a placeholder shape");
      shapes11[info.shape] = true;
    });
    assert.strictEqual(Object.keys(shapes11).length, 6, "G11: every species gets its OWN shape — 6 species, 6 shapes");
    assert.strictEqual(MP11.forSpecies("blighted_carrion").shape, "ooze", "G11: Blighted Carrion -> ooze");
    assert.strictEqual(MP11.forSpecies("skeletal_revenant").shape, "soldier", "G11: Skeletal Revenant -> bone soldier");
    assert.strictEqual(MP11.forSpecies("blightwing_wraith").shape, "wraith", "G11: Blightwing Wraith -> winged wraith");
    assert.strictEqual(MP11.forSpecies("ossuary_behemoth").shape, "brute", "G11: Ossuary Behemoth -> quadruped brute");
    assert.strictEqual(MP11.forSpecies("wayay").shape, "spirit", "G11: Wayay -> floating spirit");
    assert.strictEqual(MP11.forSpecies("hollow_sovereign").shape, "sovereign", "G11: Hollow Sovereign -> crowned boss");
    // Ticket 43: the mesh mapping is the 4 kept Ticket 36 monsters only — wayay and
    // skeletal_revenant have model null, so makeMesh() rejects and the procedural
    // placeholder stays (the renderers keep it on rejection, never a 2D cutout).
    assert.strictEqual(species11.map(function (id) { return MP11.forSpecies(id).model; }).filter(Boolean).sort().join(","),
      "mon_behemoth,mon_carrion,mon_sovereign,mon_wraith",
      "G11/D216 + T43: the 4 kept real mesh names are mon_carrion · mon_wraith · mon_behemoth · mon_sovereign (wayay + revenant use placeholders)");
    assert.strictEqual(MP11.forSpecies("wayay").model, null, "G11/T43: Wayay has no mon_* mesh mapping");
    assert.strictEqual(MP11.forSpecies("skeletal_revenant").model, null, "G11/T43: Skeletal Revenant has no mon_* mesh mapping");
    // the unit lookup: monsterId first, else the spriteKey map (fixtures)
    assert.strictEqual(MP11.speciesOf({ monsterId: "wayay", spriteKey: "mon_wayay" }), "wayay",
      "G11: speciesOf reads monsterId first");
    assert.strictEqual(MP11.speciesOf({ spriteKey: "enemy_golem" }), "ossuary_behemoth",
      "G11: speciesOf falls back to the spriteKey map (enemy_golem)");
    assert.strictEqual(MP11.speciesOf({ spriteKey: "enemy_skeleton" }), "",
      "G11: an unknown spriteKey has no species -> the cutout path stays");
    assert.strictEqual(typeof MP11.makeMesh, "function", "G11: makeMesh exists for the D216 meshes");
    // --- the 6 resource placeholder names + the notch (D219) --------------------
    assert.strictEqual(PP11.NAMES.join(","), "node_oak,node_copper,node_crystal,node_fishing,chest_closed,chest_open",
      "G11: the 6 resource placeholder texture names (D219)");
    PP11.NAMES.forEach(function (n) {
      assert.ok(PP11.shapeOf(n), "G11: resource " + n + " must map to a placeholder shape");
    });
    assert.strictEqual(PP11.shapeOf("chest_closed"), PP11.shapeOf("chest_open"),
      "G11: the two chest states share one shape (the lid differs)");
    assert.strictEqual(PP11.BLOBLESS.node_fishing, true, "G11: the fishing ripples draw no blob shadow");
    assert.ok(!PP11.BLOBLESS.node_oak && !PP11.BLOBLESS.chest_closed, "G11: the other resources keep their blob shadow");
    assert.strictEqual(typeof PP11.notch, "function", "G11: the axe-cut notch is exported for the tree_oak mesh (D219)");
    assert.strictEqual(PP11.shapeOf("gate_village_0"), null, "G11: a gate texture has no resource placeholder");
    // --- sceneWorld: the choppable oak node + hashed rotY (D219) ----------------
    var elcid11 = SW11.build(sb11.RPG.Data.INSTANCES.instance_elcid);
    var nodes11 = elcid11.props.filter(function (p) { return p.kind === "node"; });
    assert.strictEqual(nodes11.length, 12, "G11/E81: Elcid's 12 gathering nodes build (8 oaks + 4 fishing spots)");
    var oak11 = nodes11.filter(function (p) { return p.glyph === "O"; })[0];
    assert.ok(oak11, "G11: the Elcid instance carries an oak node");
    assert.strictEqual(oak11.model, "tree_oak", "G11/D219: the oak node mounts the shipped tree_oak mesh");
    assert.strictEqual(oak11.meshScale, 0.92, "G11/D219 + Ticket 47: the choppable oak is back to 0.92 scale (~1.0 — Ticket 14b's 1.45 reverted)");
    assert.strictEqual(oak11.tintVariant, "choppable", "G11/D219: the choppable oak carries the tint variant");
    assert.strictEqual(oak11.texture, "node_oak", "G11: the oak node keeps its node_oak texture (the cutout fallback)");
    nodes11.forEach(function (p) {
      assert.ok(typeof p.rotY === "number" && isFinite(p.rotY), "G11/D219: every node prop has a hashed rotY");
    });
    var fish11 = nodes11.filter(function (p) { return p.glyph === "F"; })[0];
    assert.ok(fish11 && fish11.texture === "node_fishing" && !fish11.model,
      "G11: the fishing node has no mesh — it falls to the placeholder ring shape");
    var tower11 = SW11.build(sb11.RPG.Data.INSTANCES.instance_tower);
    var chests11 = tower11.props.filter(function (p) { return p.kind === "chest"; });
    assert.ok(chests11.length >= 1, "G11: the tower's chests build as chest props");
    chests11.forEach(function (p) {
      assert.ok(typeof p.rotY === "number" && isFinite(p.rotY), "G11/D219: every chest prop has a hashed rotY");
      assert.ok(PP11.shapeOf(p.texture), "G11: chest texture " + p.texture + " has a placeholder shape");
    });
    var xnode11 = tower11.props.filter(function (p) { return p.kind === "node"; })[0];
    assert.ok(xnode11 && !xnode11.model && PP11.shapeOf(xnode11.texture),
      "G11: the copper / crystal nodes have no mesh — placeholder shapes");
    // --- world3d: the tint variant + the blob radii + the mount wiring ----------
    assert.strictEqual(W11.PROP_TINT_VARIANTS.choppable.leaf, "groveLeaf", "G11/D219: choppable leaf -> groveLeaf");
    assert.strictEqual(W11.PROP_TINT_VARIANTS.choppable.bark, "ochre", "G11/D219: choppable bark -> ochre");
    assert.strictEqual(W11.propTintFor(Pal11, "choppable").leaf, Pal11.COLORS.groveLeaf,
      "G11: propTintFor(Pal, 'choppable') overrides the leaf slot");
    assert.strictEqual(W11.propTintFor(Pal11).leaf, Pal11.COLORS.moss,
      "G11: the default prop tint is untouched (overworld canopies keep moss)");
    assert.strictEqual(W11.PROP_BLOB.node, 0.46, "G11/D219: the node blob radius is 0.46");
    assert.strictEqual(W11.PROP_BLOB.chest, 0.38, "G11/D219: the chest blob radius is 0.38");
    var w3s11 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3d.js"), "utf8");
    ["function mountPropPlaceholder(p)", "PropPlaceholders", "PP.make(p.texture",
      "if (!PP.BLOBLESS[p.texture])", "p.tintVariant === \"choppable\"", "PP.notch({ castShadow: true })",
      "PROP_TINT_VARIANTS"].forEach(function (needle) {
      assert.ok(w3s11.indexOf(needle) !== -1, "G11/D219: world3d.js must carry: " + needle);
    });
    // --- battle3d: the monster spawn order (hero mesh -> mon_* -> placeholder -> cutout)
    var b3s11 = fs.readFileSync(path.join(rootDir, "src", "render3d", "battle3d.js"), "utf8");
    ["this._spawnMonster(rec, unit);", "Battle3DRenderer.prototype._spawnMonster = function (rec, unit)",
      "RPG.Render3D.MonsterPlaceholders", "var ph = MP.make(key, { castShadow: true })",
      "if (!info) { this._spawnCutout(rec, unit); return; }", "MP.makeMesh(key, { castShadow: true })",
      "rec.placeholder = true"].forEach(function (needle) {
      assert.ok(b3s11.indexOf(needle) !== -1, "G11/D215: battle3d.js must carry: " + needle);
    });
    // --- index.html: the two new classic script tags, in the right order --------
    var html11 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    var q11 = sb11.RPG.VERSION.tag.replace(/^v/, "");
    assert.ok(html11.indexOf('<script src="src/render3d/monsterPlaceholders.js?v=' + q11 + '"></script>') !== -1,
      "G11: index.html loads monsterPlaceholders.js with ?v= (D215)");
    assert.ok(html11.indexOf('<script src="src/render3d/propPlaceholders.js?v=' + q11 + '"></script>') !== -1,
      "G11: index.html loads propPlaceholders.js with ?v= (D219)");
    assert.ok(html11.indexOf("src/render3d/units.js") < html11.indexOf("src/render3d/monsterPlaceholders.js") &&
      html11.indexOf("src/render3d/monsterPlaceholders.js") < html11.indexOf("src/render3d/battle3d.js"),
      "G11: load order units.js -> monsterPlaceholders.js -> battle3d.js");
    assert.ok(html11.indexOf("src/render3d/sceneWorld.js") < html11.indexOf("src/render3d/propPlaceholders.js") &&
      html11.indexOf("src/render3d/propPlaceholders.js") < html11.indexOf("src/render3d/world3d.js"),
      "G11: load order sceneWorld.js -> propPlaceholders.js -> world3d.js");
    // --- docs: the D89 sheet + the asset bible note -----------------------------
    var sheet11 = fs.readFileSync(path.join(rootDir, "docs", "samples", "d215-placeholder-sample.html"), "utf8");
    assert.ok(sheet11.indexOf("monsterPlaceholders.js") !== -1 && sheet11.indexOf("propPlaceholders.js") !== -1 &&
      sheet11.indexOf("Battle3D.layout") !== -1,
      "G11: the D89 sheet must load the real placeholder modules + the battle layout");
    var bible11 = fs.readFileSync(path.join(rootDir, "docs", "3D_BIBLE.md"), "utf8");
    assert.ok(bible11.indexOf("6 species") !== -1 && bible11.indexOf("monsterPlaceholders.js") !== -1 &&
      bible11.indexOf("propPlaceholders.js") !== -1,
      "G11: ASSET_BIBLE §14.4 / §14.5 record the 6-species roster + the placeholder modules");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G11: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (no save shape changed)");
    assert.ok(RPG.Data.ACHIEVEMENTS && Object.keys(RPG.Data.ACHIEVEMENTS).length > 0 &&
      !Object.keys(RPG.Data.ACHIEVEMENTS).some(function (k) { return /placeholder/i.test(k); }),
      "G11/D151: no achievement was added — the placeholder pass is visual only");
  })

  .then(function () {
    // G12. v0.8.14-alpha.005 (Bug #3) — enemy levels on the battle nameplates: the
    // `Lv n` chip beside the name, tinted by threat vs. the party's average level
    // (muted <= party, amber +1, crimson +2 or more). Pure helpers + the row trace.
    var BC12 = RPG.Render && RPG.Render.BattleCanvasRenderer;
    assert.ok(BC12 && typeof BC12.enemyLevelLabel === "function", "G12: battleCanvas exports the level helpers");
    assert.strictEqual(BC12.enemyLevelLabel({ level: 3 }), "Lv 3", "G12: a level 3 foe reads 'Lv 3'");
    assert.strictEqual(BC12.enemyLevelLabel({ level: 10 }), "Lv 10", "G12: two-digit levels read 'Lv 10'");
    assert.strictEqual(BC12.enemyLevelLabel({}), "", "G12: no level -> no chip");
    assert.strictEqual(BC12.enemyLevelLabel(null), "", "G12: a null unit -> no chip");
    assert.strictEqual(BC12.enemyLevelTint({ level: 3 }, 3), BC12.ENEMY_LEVEL_COLORS.muted,
      "G12: a foe at party level keeps the muted chip");
    assert.strictEqual(BC12.enemyLevelTint({ level: 2 }, 4), BC12.ENEMY_LEVEL_COLORS.muted,
      "G12: a foe below party level keeps the muted chip");
    assert.strictEqual(BC12.enemyLevelTint({ level: 4 }, 3), BC12.ENEMY_LEVEL_COLORS.warn,
      "G12: one level above the party -> amber");
    assert.strictEqual(BC12.enemyLevelTint({ level: 5 }, 3), BC12.ENEMY_LEVEL_COLORS.high,
      "G12: two or more above the party -> crimson");
    assert.strictEqual(BC12.enemyLevelTint({ level: 5 }, 0), BC12.ENEMY_LEVEL_COLORS.muted,
      "G12: an unknown party level -> muted");
    assert.strictEqual(BC12.enemyPartyLevel({ getHeroes: function () { return [
      { level: 2, alive: true }, { level: 4, alive: true }, { level: 4, alive: false },
      { level: 99, alive: true, isMonster: true }
    ]; } }), 3, "G12: the yardstick is the mean of the living heroes (downed + companion ignored)");
    assert.strictEqual(BC12.enemyPartyLevel({}), 0, "G12: no getHeroes -> 0");
    assert.ok(/^600 10px /.test(BC12.ENEMY_LEVEL_FONT) && BC12.ENEMY_LEVEL_GAP > 0,
      "G12: the chip has its own 10 px font and a clear gap");
    // the plate layout measures the WHOLE row (chip + gap + name), so nothing clips
    var fakeCtx12 = { font: "", measureText: function (s) { return { width: String(s).length * 6 }; } };
    var row12 = Object.create(BC12.prototype);
    assert.strictEqual(row12._enemyNameRowWidth(fakeCtx12, { name: "Revenant", level: 5 }),
      8 * 6 + 4 * 6 + BC12.ENEMY_LEVEL_GAP, "G12: the plate name width = chip + gap + name");
    assert.strictEqual(row12._enemyNameRowWidth(fakeCtx12, { name: "Revenant" }), 8 * 6,
      "G12: a levelless unit keeps the old name-only width");
    var ops12 = { fill: [], stroke: 0 };
    var drawCtx12 = {
      font: "", textAlign: "", strokeStyle: "", fillStyle: "", lineWidth: 0,
      measureText: function (s) { return { width: String(s).length * 6 }; },
      strokeText: function () { ops12.stroke++; },
      fillText: function (t, x) { ops12.fill.push({ text: t, color: this.fillStyle, x: x }); }
    };
    row12._drawEnemyNameRow(drawCtx12, { name: "Revenant", level: 5 }, 400, 100, 3);
    assert.strictEqual(ops12.fill.map(function (o) { return o.text; }).join("|"), "Lv 5|Revenant",
      "G12: the name row draws the level chip then the name");
    assert.strictEqual(ops12.fill[0].color, BC12.ENEMY_LEVEL_COLORS.high,
      "G12: a Lv 5 chip vs a Lv 3 party draws crimson");
    assert.strictEqual(ops12.fill[1].color, "#e8dfd0", "G12: the enemy name keeps its bone fill");
    assert.strictEqual(ops12.stroke, 2, "G12: both runs get the 3 px ink outline");
    assert.ok(ops12.fill[1].x > ops12.fill[0].x, "G12: the name sits right of the chip");
    assert.strictEqual(drawCtx12.textAlign, "center", "G12: textAlign is restored to centre");
  })

  .then(function () {
    // G12b. The chip's wiring — 2D plate, 3D plate, Monster Info window — and the
    // visual-only guarantee (no save shape, no achievement).
    var BC12b = RPG.Render.BattleCanvasRenderer;
    var bcSrc12 = fs.readFileSync(path.join(rootDir, "src", "render", "battleCanvas.js"), "utf8");
    assert.ok(bcSrc12.indexOf("this._drawEnemyNameRow(ctx, unit, nameX, barY, enemyPartyLevel(engine))") !== -1 &&
      bcSrc12.indexOf("_enemyNameRowWidth = function") !== -1,
      "G12: the 2D enemy plate draws the level chip row");
    var b3Src12 = fs.readFileSync(path.join(rootDir, "src", "render3d", "battle3d.js"), "utf8");
    assert.ok(b3Src12.indexOf("this._drawEnemyNameRow(ctx, unit, nameX, barY,") !== -1 &&
      b3Src12.indexOf("Base3.enemyPartyLevel(engine)") !== -1,
      "G12: the 3D enemy plate mirrors the level chip row");
    var buiSrc12 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(buiSrc12.indexOf("this._unitInfoHtml(unit, partyLv)") !== -1 &&
      buiSrc12.indexOf("BC.enemyLevelTint(unit, partyLevel)") !== -1,
      "G12: the Monster Info window tints its Lv span with the same threat helper");
    if (RPG.UI && RPG.UI.BattleUI) {
      var ui12 = Object.create(RPG.UI.BattleUI.prototype);
      var card12 = ui12._unitInfoHtml({
        name: "Blighted Carrion", level: 5, hp: 40, maxHp: 95, weaknesses: ["fire"],
        resistances: ["ice"], skills: [], monsterId: "blighted_carrion"
      }, 3);
      assert.ok(card12.indexOf('style="color:' + BC12b.ENEMY_LEVEL_COLORS.high + '"') !== -1 &&
        card12.indexOf("Lv 5") !== -1,
        "G12: the info card tints a Lv 5 foe crimson against a Lv 3 party");
      var card12b = ui12._unitInfoHtml({ name: "Slime", level: 2, hp: 5, maxHp: 10 }, 3);
      assert.ok(card12b.indexOf('style="color:' + BC12b.ENEMY_LEVEL_COLORS.muted + '"') !== -1,
        "G12: a foe below party level keeps the muted span");
    }
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G12: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (no save shape changed)");
    assert.ok(!Object.keys(RPG.Data.ACHIEVEMENTS).some(function (k) { return /levelchip|fishingripple|shore/i.test(k); }),
      "G12/D151: no achievement was added — the level chip is visual only");
  })

  .then(function () {
    // G12c. v0.8.14-alpha.005 (Bug #2) — the fishing spots sit IN the water: every
    // `F` tile is blocked, touches water and has a walkable neighbour; the 3D scene
    // treats it as water (kind, height, water-mesh quad) with the ripple prop on it,
    // and the 2D canvas + map modal paint it as river water.
    var sb12 = createSandbox();
    ["src/version.js", "src/render3d/palette.js", "src/render3d/projection.js", "src/render3d/materials.js",
      "src/render3d/billboards.js", "src/render3d/modelRegistry.js", "src/render3d/units.js",
      "src/render3d/sceneWorld.js", "src/render3d/waterMesh.js", "src/render/spriteAssets.js",
      "src/data/worldMaps.js"].forEach(function (f) { loadScript(sb12, f); });
    var SW12 = sb12.RPG.Render3D.SceneWorld, WM12 = sb12.RPG.Render3D.WaterMesh;
    var INST12 = sb12.RPG.Data.INSTANCES;
    assert.ok(SW12 && WM12, "G12: SceneWorld + WaterMesh load headless");
    function tileAt12(m, tx, ty) {
      return (ty >= 0 && ty < m.rows && tx >= 0 && tx < m.cols) ? (m.grid[ty].charAt(tx) || "#") : "#";
    }
    var fCount12 = 0;
    Object.keys(INST12).forEach(function (iid) {
      var m = INST12[iid];
      for (var ty = 0; ty < m.rows; ty++) {
        for (var tx = 0; tx < m.cols; tx++) {
          if (tileAt12(m, tx, ty) !== "F") continue;
          fCount12++;
          var nb12 = [tileAt12(m, tx + 1, ty), tileAt12(m, tx - 1, ty), tileAt12(m, tx, ty + 1), tileAt12(m, tx, ty - 1)];
          assert.ok(nb12.indexOf("~") !== -1,
            "G12: the fishing spot " + iid + " (" + tx + "," + ty + ") sits in the water");
          assert.ok(nb12.some(function (ch) { return ch === "." || ch === "," || ch === "E" || ch === "="; }),
            "G12: the fishing spot " + iid + " (" + tx + "," + ty + ") has a walkable neighbour");
        }
      }
    });
    assert.strictEqual(fCount12, 6, "G12/E81: all six fishing spots (4 Elcid + 2 Woods) sit in the water");
    var elcid12 = INST12.instance_elcid;
    assert.strictEqual(tileAt12(elcid12, 10, 41), "F", "G12/E81: Elcid's west-canal fishing spot sits at (10,41)");
    assert.strictEqual(tileAt12(elcid12, 43, 45), "F", "G12/E81: Elcid's canal-outlet fishing spot sits at (43,45)");
    assert.strictEqual(tileAt12(elcid12, 9, 41), ".", "G12/E81: the shore tile beside the west-canal spot (9,41) is walkable ground");
    // 3D: the F tile is water (kind + height + a water mesh quad) and the ripple rides it
    var ed12 = SW12.build(elcid12);
    var cell12 = {};
    ed12.tiles.forEach(function (t) { cell12[t.tx + "," + t.ty] = t; });
    var fTile12 = cell12["10,41"];
    assert.ok(fTile12 && fTile12.kind === "water", "G12: sceneWorld classifies the Elcid F tile as water");
    assert.strictEqual(fTile12.height, cell12["11,41"].height, "G12: the F tile sits at the canal's water height");
    var wm12 = WM12.waterMesh(ed12);
    assert.strictEqual(wm12.tileCount, ed12.tiles.filter(function (t) { return t.kind === "water"; }).length,
      "G12: the water mesh covers every water tile, the F tiles included");
    var fQuad12 = false;
    for (var qi12 = 0; qi12 < wm12.tileCount; qi12++) {
      var qmx12 = wm12.positions[qi12 * 12] + 0.5, qmz12 = wm12.positions[qi12 * 12 + 2] + 0.5;
      if (Math.abs(qmx12 - fTile12.x) < 1e-6 && Math.abs(qmz12 - fTile12.z) < 1e-6) fQuad12 = true;
    }
    assert.ok(fQuad12, "G12: the water shader gets a quad for the F tile (10,41)");
    var fish12 = ed12.props.filter(function (p) { return p.kind === "node" && p.glyph === "F"; });
    assert.strictEqual(fish12.length, 4, "G12/E81: all four Elcid fishing nodes build as props");
    assert.ok(fish12.every(function (p) { return p.y === fTile12.height; }),
      "G12: the fishing ripple prop rides the water height");
    // map modal + 2D canvas treat F as water
    assert.strictEqual(RPG.UI.MapUI.paletteFor("F"), RPG.UI.MapUI.paletteFor("~"),
      "G12: the map modal paints the fishing spot on river water");
    var wcSrc12 = fs.readFileSync(path.join(rootDir, "src", "render", "worldCanvas.js"), "utf8");
    assert.ok(wcSrc12.indexOf('ch === "F" && !isOverworld') !== -1 &&
      wcSrc12.indexOf('wch !== "~" && wch !== "F"') !== -1,
      "G12: the 2D canvas paints water under F and shimmers it");
    var swSrc12 = fs.readFileSync(path.join(rootDir, "src", "render3d", "sceneWorld.js"), "utf8");
    assert.ok(swSrc12.indexOf('if (glyph === "F") return "water";') !== -1,
      "G12: sceneWorld kindOf maps F -> water");
    assert.ok(!Object.keys(RPG.Data.ACHIEVEMENTS).some(function (k) { return /ripple|shoreline/i.test(k); }),
      "G12/D151: no achievement was added — the fishing-spot fix is visual only");
  })

  .then(function () {
    // G13. E73 "Outward Pressure" (D239–D242, D250) — the open plains are wild now (`.` at
    // rate 0.12), roads / bridge / portal tiles stay safe, the distance level gradient is
    // +1 per 4 tiles from Elcid (cap +6) with a stat / exp scalar. No glyph moved (D242).
    var ES = RPG.Engine.EncounterScaling;
    assert.ok(ES && typeof ES.levelBonus === "function", "G13: RPG.Engine.EncounterScaling loads headless");
    var ow13 = RPG.Data.OVERWORLD_MAP;
    assert.ok(ow13.wildTiles["."] &&
      ow13.wildTiles["."].rate === 0.12 &&
      ow13.wildTiles["."].encounterId === "meadow_patrol",
      "G13/D239+D241: the `.` plains roll meadow_patrol at 0.12 per step");
    ["d", "=", "V", "G", "D"].forEach(function (ch) {
      assert.ok(!ow13.wildTiles[ch], "G13/D239: `" + ch + "` stays a safe tile (no wildTiles row)");
    });
    assert.strictEqual(ow13.wildTiles.g.rate, 0.16, "G13: the tall grass rate is unchanged");
    assert.strictEqual(ow13.wildTiles.w.rate, 0.18, "G13: the dark woods rate is unchanged");
    assert.strictEqual(ow13.wildTiles.s.rate, 0.18, "G13: the highland rate is unchanged");
    // Ticket 52 scaled the map to the exact 2x: the Phenomenon Gate sits at (26, 12), Elcid's V
    // portal at (26, 18), the spawn at (26, 16), and the scaling anchor at (26, 18).
    var rift13 = ow13.portals.filter(function (p) { return p.kind === "rift"; })[0];
    assert.ok(rift13 && rift13.tx === 26 && rift13.ty === 2,
      "G13/T93: the Phenomenon Gate sits at (26,2) on the top highland plateau");
    var v13 = ow13.portals.filter(function (p) { return p.targetInstanceId === "instance_elcid"; })[0];
    assert.ok(v13 && v13.tx === 26 && v13.ty === 18, "G13/T52: Elcid's V portal sits at (26,18) — the scaling anchor");
    assert.ok(ow13.spawn.tx === 27 && ow13.spawn.ty === 20, "G13/T52: the spawn was (26,16); T62 moved it to (26,20); T0109 onto the 1-tile road column (27,20)");
    assert.ok(ES.ANCHOR.tx === 26 && ES.ANCHOR.ty === 18, "G13/T52: the anchor is Elcid's door (26, 18)");
    // D240 — Manhattan tile distance: +1 level per 8 tiles, cap +6 (the anchor followed the 2x map)
    assert.strictEqual(ES.distance(26, 18), 0, "G13: distance 0 at the door");
    assert.strictEqual(ES.levelBonus(26, 18), 0, "G13/D240: no bonus at Elcid's door");
    assert.strictEqual(ES.levelBonus(29, 18), 0, "G13/D240: 3 tiles out is still +0");
    assert.strictEqual(ES.levelBonus(30, 18), 0, "G13: 4 tiles out is still +0 with the 8-tile step");
    assert.strictEqual(ES.levelBonus(34, 18), 1, "G13: 8 tiles out is +1 level");
    assert.strictEqual(ES.levelBonus(42, 18), 2, "G13: 16 tiles out is +2 levels");
    assert.strictEqual(ES.levelBonus(18, 18), 1, "G13: 8 tiles west is +1 level");
    assert.strictEqual(ES.levelBonus(26, 36), 2, "G13: 18 tiles south is +2 levels");
    assert.strictEqual(ES.levelBonus(0, 55), 6, "G13: 60+ tiles out is capped at +6");
    // the small per-block stat / exp scalar
    assert.strictEqual(ES.statScale(0), 1, "G13: no bonus = no stat scale");
    assert.ok(Math.abs(ES.statScale(6) - 1.36) < 1e-9, "G13: +6 is a 1.36x stat scalar");
    assert.ok(Math.abs(ES.expScale(6) - 1.48) < 1e-9, "G13: +6 is a 1.48x exp scalar");
    var baseStats13 = RPG.Data.ENEMIES.emerald_slime.stats;
    var scaled13 = ES.scaleStats(baseStats13, 6);
    assert.strictEqual(scaled13.maxHp, Math.round(baseStats13.maxHp * 1.36), "G13: maxHp scales by the stat scalar");
    assert.strictEqual(scaled13.str, Math.round(baseStats13.str * 1.36), "G13: str scales by the stat scalar");
    assert.strictEqual(scaled13.dex, Math.round(baseStats13.dex * 1.36), "G13: dex scales by the stat scalar");
  })

  .then(function () {
    // G13b. E73 (D239 · D240) — the world engine tags the wild battle event, main.js hands
    // the bonus to BattleEngine, and the engine scales level / stats / exp off it.
    var ESb = RPG.Engine.EncounterScaling;
    var originalChance13 = RPG.Rand.chance;
    var w13 = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
    w13.enterOverworld({ tx: 42, ty: 18 });   // '.' plain, 16 tiles east of the V door (26,18) -> +2
    w13.stepProgress = 1;
    w13.safeSteps = 0;
    RPG.Rand.chance = function () { return true; };
    var wildEv13 = w13._onStepComplete();
    assert.ok(wildEv13 && wildEv13.type === "battle" && wildEv13.source === "wild",
      "G13: stepping on a `.` plain rolls a wild battle");
    assert.strictEqual(wildEv13.encounterId, "meadow_patrol", "G13: the plains encounter is meadow_patrol");
    assert.strictEqual(wildEv13.levelBonus, 2, "G13/D240: the battle event carries the distance bonus (+2 at 9 tiles)");
    assert.strictEqual(w13.safeSteps, 4, "G13: the 4-step cooldown after a fight is unchanged");
    w13.getLeader().tx = 27;
    w13.getLeader().ty = 15;     // T0109: (27, 16) is the silent 1-tile north door — (27, 15) is plain road
    w13.safeSteps = 0;
    var roadEv13 = w13._onStepComplete();
    RPG.Rand.chance = originalChance13;
    assert.strictEqual(roadEv13, null, "G13/D239: the dirt road never rolls a wild encounter");
    var weSrc13 = fs.readFileSync(path.join(rootDir, "src", "engine", "worldEngine.js"), "utf8");
    assert.ok(weSrc13.indexOf("levelBonus: levelBonus") !== -1,
      "G13: worldEngine tags the wild battle event with levelBonus");
    var mainSrc13 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(mainSrc13.indexOf("carryOpts.encounterBonus = battleMeta.levelBonus") !== -1,
      "G13: main.js passes the wild bonus into BattleEngine opts");
    var enc13 = RPG.Data.ENCOUNTERS.filter(function (e) { return e.id === "meadow_patrol"; })[0];
    var plainB13 = new RPG.Engine.BattleEngine(RPG.Engine.Party.createInitialPartyState(), enc13);
    var scaledB13 = new RPG.Engine.BattleEngine(RPG.Engine.Party.createInitialPartyState(), enc13, { encounterBonus: 2 });
    assert.strictEqual(plainB13.encounterBonus, 0, "G13: an unscaled fight keeps bonus 0");
    assert.strictEqual(scaledB13.encounterBonus, 2, "G13: the opts bonus lands on the engine");
    var enPlain13 = plainB13.units.filter(function (u) { return u.side === "enemy"; });
    var enScaled13 = scaledB13.units.filter(function (u) { return u.side === "enemy"; });
    assert.strictEqual(enScaled13.length, enPlain13.length, "G13/D241: group size is unchanged by the scaling");
    assert.strictEqual(enScaled13[0].level, enPlain13[0].level + 2, "G13/D240: the bonus adds to every enemy level");
    var tmpl13 = RPG.Data.ENEMIES[enc13.enemies[0]];
    assert.strictEqual(enScaled13[0].stats.maxHp, Math.round(tmpl13.stats.maxHp * ESb.statScale(2)),
      "G13: the scaled enemy's maxHp follows the stat scalar");
    assert.strictEqual(enScaled13[0].hp, enScaled13[0].maxHp, "G13: a scaled enemy starts on full scaled HP");
    assert.ok(scaledB13.totalExp > plainB13.totalExp, "G13: the exp payout scales with the bonus");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G13: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (no save field)");
    assert.ok(!RPG.Data.ACHIEVEMENTS.some(function (a) { return /outward|pressure|plain/i.test((a && a.id) || ""); }),
      "G13/D151: no achievement was added — E73 is a difficulty tune");
  })

  .then(function () {
    // G14. E51 "Names of Malkuth" (D249, Autopilot list Phase 1.75 item 2) — the text-only
    // display rename pass. Display strings carry the new Kabbalah / Dante / Biblical names;
    // every internal id / save key is unchanged, so old saves still load (SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)).
    var OW14 = RPG.Data.OVERWORLD_MAP;
    assert.strictEqual(OW14.name, "The Vestibule", "E51: the overworld display name is The Vestibule");
    assert.strictEqual(OW14.region, "Malkuth", "E51: the world / region display name is Malkuth");
    assert.strictEqual(OW14.id, "overworld_main", "E51: the overworld id is untouched");
    var inst14 = RPG.Data.INSTANCES;
    assert.strictEqual(inst14.instance_elcid.name, "Elcid Village", "E51: Elcid keeps its name");
    assert.strictEqual(inst14.instance_woods.name, "Whispering Woods", "POI revert: the woods instance is Whispering Woods");
    assert.strictEqual(inst14.instance_tower.name, "Sinistral Peak (1F)", "POI revert: the dungeon instance is Sinistral Peak (1F)");
    assert.strictEqual(inst14.instance_woods.id, "instance_woods", "E51: the woods instance id is untouched");
    assert.strictEqual(inst14.instance_tower.id, "instance_tower", "E51: the tower instance id is untouched");
    function portal14(id) {
      return OW14.portals.filter(function (p) { return p.targetInstanceId === id; })[0];
    }
    assert.strictEqual(portal14("instance_elcid").label, "Elcid Village", "E51: the V portal label stays Elcid Village");
    assert.strictEqual(portal14("instance_woods").label, "Whispering Woods", "POI revert: the G portal label is Whispering Woods");
    assert.strictEqual(portal14("instance_tower").label, "Sinistral Peak", "POI revert: the D portal label is Sinistral Peak");
    assert.strictEqual(OW14.wildTiles.s.zoneName, "Highland Pass (Wild)", "POI revert: the highland wild zone is Highland Pass");
    // LORE display names + the internal ids / parent chains stay put.
    var LORE14 = RPG.Data.LORE;
    assert.strictEqual(LORE14.alefia.name, "Malkuth", "E51: lore alefia displays Malkuth");
    assert.strictEqual(LORE14.tutorial_island.name, "The Vestibule", "E51: lore tutorial_island displays The Vestibule");
    assert.strictEqual(LORE14.whispering_woods.name, "Whispering Woods", "POI revert: lore whispering_woods displays Whispering Woods");
    assert.strictEqual(LORE14.sinistral_peak.name, "Sinistral Peak", "POI revert: lore sinistral_peak displays Sinistral Peak");
    assert.strictEqual(LORE14.highland_pass.name, "Highland Pass", "POI revert: lore highland_pass displays Highland Pass");
    assert.strictEqual(LORE14.ancient_cave.name, "Sheol (The Ninefold Pit)", "E51: lore ancient_cave displays Sheol (The Ninefold Pit)");
    assert.strictEqual(LORE14.elcid_village.name, "Elcid Village", "E51: Elcid Village keeps its lore name");
    assert.strictEqual(LORE14.tutorial_island.parent, "alefia", "E51: the lore id chain is untouched");
    assert.strictEqual(RPG.Data.getLoreEntry("alefia"), LORE14.alefia, "E51: the world is still looked up by its id");
    // Faction-specific world names (locked 2026-12-17, user).
    assert.strictEqual(RPG.Data.WORLD_NAMES.common, "Malkuth", "E51: the common world name is Malkuth");
    assert.strictEqual(RPG.Data.getWorldName("foundry"), "Malkuth", "E51: the Ashbound Foundry calls the world Malkuth");
    assert.strictEqual(RPG.Data.getWorldName("choir"), "Keteris", "E51: the Covenant Choir calls the world Keteris");
    assert.strictEqual(RPG.Data.getWorldName("warden"), "Olam", "E51: the Lantern Wardens call the world Olam");
    assert.strictEqual(RPG.Data.getWorldName("wildgrove"), "Olam", "E51: the Wildgrove calls the world Olam");
    assert.strictEqual(RPG.Data.getWorldName("nope"), "Malkuth", "E51: an unknown faction falls back to Malkuth");
    // NPCs + vendor (display only — the vendor id stays elcid_merchant).
    var V14 = RPG.Data.VENDORS.elcid_merchant;
    assert.strictEqual(V14.name, "Sera of the Scales", "E51: the Elcid vendor is Sera of the Scales");
    assert.strictEqual(V14.id, "elcid_merchant", "E51: the vendor id is untouched");
    var npc14 = inst14.instance_elcid.npcs.filter(function (n) { return n.id === "npc_merchant"; })[0];
    assert.ok(npc14, "E51: the village still carries the merchant NPC");
    assert.strictEqual(npc14.name, "Sera of the Scales", "E51: the merchant NPC displays Sera of the Scales");
    assert.strictEqual(npc14.vendorId, "elcid_merchant", "E51: the merchant NPC still points at the same vendor id");
    // Monsters + enemies (ids stay; mapGen reads the enemy display name for the floor-10 boss).
    var MON14 = RPG.Data.MONSTERS, EN14 = RPG.Data.ENEMIES;
    assert.strictEqual(MON14.blighted_carrion.name, "Severed Husk", "E51: Blighted Carrion -> Severed Husk");
    assert.strictEqual(MON14.skeletal_revenant.name, "Unclaimed Frame", "E51: Skeletal Revenant -> Unclaimed Frame");
    assert.strictEqual(MON14.blightwing_wraith.name, "Torn Cherub", "E51: Blightwing Wraith -> Torn Cherub");
    assert.strictEqual(MON14.ossuary_behemoth.name, "Calcified Choir", "E51: Ossuary Behemoth -> Calcified Choir");
    assert.strictEqual(MON14.hollow_sovereign.name, "The False Demiurge", "E51: Hollow Sovereign -> The False Demiurge");
    assert.strictEqual(MON14.wayay.name, "Wayay", "E51: Wayay is unchanged");
    assert.strictEqual(EN14.emerald_slime.name, "Severed Husk", "E51: the slime enemy is the Severed Husk");
    assert.strictEqual(EN14.goblin_raider.name, "Unclaimed Frame", "E51: the goblin enemy is the Unclaimed Frame");
    assert.strictEqual(EN14.frost_golem.name, "Calcified Choir", "E51: the golem enemy is the Calcified Choir");
    assert.strictEqual(EN14.volt_drake.name, "Torn Cherub", "E51: the drake enemy is the Torn Cherub");
    assert.strictEqual(EN14.sinistral_warden.name, "The False Demiurge", "E51: the boss enemy is The False Demiurge");
    assert.strictEqual(EN14.emerald_slime.monsterId, "blighted_carrion", "E51: the enemy -> species id link is untouched");
    assert.strictEqual(EN14.sinistral_warden.id, "sinistral_warden", "E51: the boss enemy id is untouched");
    assert.strictEqual(RPG.Data.ENCOUNTERS[2].name, "3. The False Demiurge (Boss)", "E51: the throne encounter names The False Demiurge");
    // The living world: roaming labels, the source strings and the screen copy follow the new names.
    var maps14 = fs.readFileSync(path.join(rootDir, "src", "data", "worldMaps.js"), "utf8");
    assert.ok(maps14.indexOf('label: "The False Demiurge (Boss)"') !== -1, "E51: the tower boss roam label is The False Demiurge (Boss)");
    assert.ok(maps14.indexOf('label: "Severed Husk"') !== -1 && maps14.indexOf('label: "Calcified Choir"') !== -1 &&
      maps14.indexOf('label: "Unclaimed Frames"') !== -1 && maps14.indexOf('label: "Torn Cherub"') !== -1,
      "E51: the roaming monster labels carry the new names");
    assert.strictEqual(maps14.indexOf('label: "Skeletal Revenants"'), -1, "E51: the old roaming label Skeletal Revenants is gone");
    assert.strictEqual(maps14.indexOf('label: "Blightwing Wraith"'), -1, "E51: the old roaming label Blightwing Wraith is gone");
    assert.strictEqual(maps14.indexOf("Maren"), -1, "E51: the old vendor name Maren is gone from worldMaps.js");
    var html14 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html14.indexOf('<span id="location-pill" class="location-pill">The Vestibule</span>') !== -1,
      "E51: the top-bar pill reads The Vestibule");
    assert.ok(html14.indexOf("<h2>Marks of Malkuth</h2>") !== -1, "E51: the T modal heading reads Marks of Malkuth");
    assert.strictEqual(html14.indexOf("Marks of Alefia"), -1, "E51: the old Marks of Alefia title is gone");
    var achvSrc14 = fs.readFileSync(path.join(rootDir, "src", "ui", "achievementsUI.js"), "utf8");
    assert.ok(achvSrc14.indexOf("<strong>Marks of Malkuth</strong>") !== -1, "E51: the Marks window body carries the new title");
    var achData14 = RPG.Data.ACHIEVEMENTS.filter(function (a) { return a.id === "alefia_explorer"; })[0];
    assert.strictEqual(achData14.name, "Malkuth Explorer", "E51: Alefia Explorer now displays Malkuth Explorer");
    assert.strictEqual(achData14.id, "alefia_explorer", "E51: the achievement id is untouched (save key)");
    var weSrc14 = fs.readFileSync(path.join(rootDir, "src", "engine", "worldEngine.js"), "utf8");
    assert.ok(weSrc14.indexOf("across Malkuth have respawned") !== -1, "E51: the respawn log names Malkuth");
    assert.ok(weSrc14.indexOf("Whispering Woods, or Sinistral Peak") !== -1, "POI revert: the arrival hint names the reverted landmarks");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E51: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (display-only rename)");
  })

  .then(function () {
    // G15. E74 "The Nine Blocks" (D89 · D238 · D242 · D243 · D249) — the style-sheet gate,
    // and now its shipped state: the sheet docs/samples/e74-nine-blocks-sample.html proposed
    // the gate move (options A (13,7) / B (13,6) / C (13,5)), the Watchtower flank (cols
    // 11-12 west / 15-16 east) and the north ridge socket; the picks were locked 2026-12-19
    // (D259) and wired by E74 — gate tile B (13-14, 6), Watchtower east flank (cols 15-16),
    // the road above the gate reverted, spawn (13, 8), Elcid V (13, 9), bridge row 4 and
    // the highland rows 0-3 untouched (the freed (13-14, 0) is the ridge socket anchor).
    var OW15 = RPG.Data.OVERWORLD_MAP;
    var rift15 = OW15.portals.filter(function (p) { return p.kind === "rift"; })[0];
    assert.ok(!!rift15, "E74: the map carries the kind: rift Phenomenon Gate portal");
    assert.strictEqual(rift15.tx, 26, "Ticket 52: the gate portal is at tx 26 (cols 26-29)");
    assert.strictEqual(rift15.ty, 2, "T93: the gate portal sits on row 2 (rows 2-3) — top highland plateau");
    assert.strictEqual(rift15.w, 4, "Ticket 52: the rift portal is the 4-tile pair (cols 26-29)");
    assert.strictEqual(OW15.cols, 72, "Ticket 52: the map is 72 tiles wide");
    assert.strictEqual(OW15.rows, 56, "Ticket 52: the map is 56 tiles tall");
    assert.ok(OW15.spawn.tx === 27 && OW15.spawn.ty === 20, "Ticket 52: the spawn was (26, 16); T62 moved it to (26, 20); T0109 onto the 1-tile road (27, 20)");
    assert.strictEqual(OW15.grid[16].substr(26, 4), ".d..", "Ticket 52/T0109: the spawn row at cols 26-29 is the 1-tile road (.d..)");
    assert.strictEqual(OW15.grid[18].substr(26, 4), "VVV.", "T0109: Elcid's door V is the 3-wide block at (26-28, 18-19)");
    assert.strictEqual(OW15.grid[19].substr(26, 4), "VVV.", "T0109: Elcid's door V is the 3-wide block at (26-28, 18-19) (row 19)");
    [12, 13, 14, 15, 17].forEach(function (r) {
      assert.strictEqual(OW15.grid[r].substr(26, 4), ".d..",
        "Ticket 52/T0109: the north road row " + r + " at cols 26-29 is the 1-tile road (.d..)");
    });
    assert.strictEqual(OW15.grid[8].substr(26, 4), "....", "T0103: the north bridge stub at row 8 is deleted (meadow at cols 26-29)");
    assert.strictEqual(OW15.grid[9].substr(26, 4), "....", "T0103: the north bridge stub at row 9 is deleted (meadow at cols 26-29)");
    // T0103 — ONE clean 6x6 highland plateau (cols 25-30 x rows 0-5), no stray strips/notches
    for (var pr15 = 0; pr15 <= 7; pr15++) {
      assert.strictEqual(OW15.grid[pr15].substr(24, 8), pr15 <= 5 ? ".ssssss." : "........",
        "T0103: row " + pr15 + " cols 24-31 reads " + (pr15 <= 5 ? "a 6-wide plateau band (cols 25-30)" : "plain meadow below the plateau"));
    }
    assert.strictEqual(OW15.grid[0].substr(26, 2), "ss",
      "Ticket 52: the highland pair at row 0 is ss (the north ridge socket)");
    // the Watchtower flanks stay open terrain — the tower is a buildings[] entry (props, not glyphs)
    [[28, 12], [34, 12], [30, 11], [30, 14], [33, 14]].forEach(function (t) {
      assert.ok(".gwsd".indexOf(OW15.grid[t[1]].charAt(t[0])) !== -1,
        "Ticket 52: the Watchtower flank (" + t[0] + ", " + t[1] + ") stays open terrain on the grid (the building is a prop)");
    });
    // the MapUI model the sheet draws reads the portals as exits (+ the Watchtower building)
    var m15 = RPG.UI.MapUI.buildModel(OW15, OW15.spawn);
    assert.strictEqual(m15.exits.length, 5, "E74/D89 + E81: MapUI.buildModel reads the 5 portals (V, the silent Elcid north door, G, D + the rift)");
    assert.strictEqual(m15.counts.player, 1, "E74/D89: the sheet's map draws one player marker (the spawn)");
    assert.strictEqual(m15.counts.building, 1, "E74: the overworld model carries the Watchtower building marker");
    // the sheet page itself
    var sh15 = fs.readFileSync(path.join(rootDir, "docs", "samples", "e74-nine-blocks-sample.html"), "utf8");
    ["../../src/data/worldMaps.js", "../../src/ui/mapUI.js", "../../src/engine/encounterScaling.js"].forEach(function (s) {
      assert.ok(sh15.indexOf('src="' + s + '"') !== -1, "E74/D89: the sheet must load " + s);
    });
    assert.ok(sh15.indexOf("MapUI.buildModel") !== -1 && sh15.indexOf("MapUI.drawMap") !== -1 &&
      sh15.indexOf("MapUI.paletteFor") !== -1,
      "E74/D89: the sheet draws the shipped grid through the real MapUI module");
    assert.ok(sh15.indexOf("spike only") !== -1 && sh15.indexOf("style-sheet page (D89)") !== -1 &&
      sh15.indexOf("fetch(") === -1,
      "E74/D89: the sheet keeps the spike note and makes no fetch()");
    ["D238", "D242", "D243", "D249", "socketType", "targetRef", "nodeId"].forEach(function (t) {
      assert.ok(sh15.indexOf(t) !== -1, "E74/D89: the sheet must name " + t);
    });
    assert.ok(sh15.indexOf("gate=") !== -1 && sh15.indexOf("tower=") !== -1,
      "E74/D89: the sheet's bookmark query carries both picks (?gate=..&tower=..)");
    assert.ok(fs.readFileSync(path.join(rootDir, "scripts", "validate-art.js"), "utf8").indexOf("e74-nine-blocks-sample.html") !== -1,
      "E74: scripts/validate-art.js must check the E74 style sheet page");
  })

  .then(function () {
    // G16. E56 "Earned Clarity" — battle UI ergonomics (U-01 … U-05) + the progressive
    // bestiary (S-03). S-01 (the 1x / 2x speed button) stays dropped by D173.
    var Best16 = RPG.Engine.Bestiary;
    var P16 = RPG.Engine.Party;
    var B16 = RPG.Engine.BattleEngine;
    assert.ok(Best16 && typeof Best16.recordHit === "function" && typeof Best16.reveal === "function",
      "E56/S-03: RPG.Engine.Bestiary is loaded (recordHit / reveal)");

    // (a) the store: nothing earned -> nothing known; a hit teaches weak / resist once each.
    var ps16 = P16.createInitialPartyState();
    assert.strictEqual(Object.keys(ps16.bestiary).length, 0, "E56: a fresh party knows no affinity facts yet");
    assert.strictEqual(Object.keys(Best16.normalize(null)).length, 0, "E56: a missing / junk bestiary normalizes to {}");
    assert.strictEqual(Best16.listLabel(ps16, "blighted_carrion", "weak", false), "??? · ???",
      "E56/S-03: an unearned weakness list reads ??? · ??? (fire · holy)");
    assert.strictEqual(Best16.listLabel(ps16, "blighted_carrion", "resist", false), "??? · ???",
      "E56/S-03: an unearned resistance list reads ??? · ??? (blight · water)");
    assert.strictEqual(Best16.recordHit(ps16, "blighted_carrion", "fire", "weak"), "weak",
      "E56/S-03: the first fire weak hit teaches fire");
    assert.strictEqual(Best16.recordHit(ps16, "blighted_carrion", "fire", "weak"), null,
      "E56: the same fact is never learned twice");
    assert.strictEqual(Best16.recordHit(ps16, "blighted_carrion", "ice", "weak"), null,
      "E56: a bogus fact (ice is not a Carrion weakness) is refused");
    assert.strictEqual(Best16.listLabel(ps16, "blighted_carrion", "weak", false), "FIR · ???",
      "E56/S-03: after the fire hit the weakness list reads FIR · ???");
    assert.strictEqual(Best16.recordHit(ps16, "blighted_carrion", "blight", "resist"), "resist",
      "E56/S-03: a resisted blight hit teaches the resistance");
    assert.strictEqual(Best16.listLabel(ps16, "blighted_carrion", "resist", false), "BLT · ???",
      "E56/S-03: after the resisted hit the resistance list reads BLT · ???");

    // (b) Examine: reveals every weak + resist at once and marks the species scanned.
    assert.strictEqual(Best16.isScanned(ps16, "blighted_carrion"), false, "E56: not scanned before Examine");
    assert.strictEqual(Best16.reveal(ps16, "blighted_carrion", false), 2,
      "E56/S-03: Examine learns the 2 facts still unknown (holy weak + water resist)");
    assert.strictEqual(Best16.isScanned(ps16, "blighted_carrion"), true, "E56: Examine marks the species scanned");
    assert.strictEqual(Best16.listLabel(ps16, "blighted_carrion", "weak", false), "FIR · HLY",
      "E56/S-03: after Examine the weakness list reads FIR · HLY");
    assert.strictEqual(Best16.listLabel(ps16, "blighted_carrion", "resist", false), "BLT · WTR",
      "E56/S-03: after Examine the resistance list reads BLT · WTR");
    assert.strictEqual(Best16.reveal(ps16, "blighted_carrion", false), 0, "E56: a second Examine learns nothing new");
    var marks16 = Best16.plateMarks(ps16, "blighted_carrion");
    assert.strictEqual(marks16.weak.length, 2, "E56/U-02: plateMarks lists the 2 earned weaknesses");
    assert.strictEqual(marks16.resist.length, 2, "E56/U-02: plateMarks lists the 2 earned resistances");

    // Wayay's scan: only the species' FIRST weakness, never the resistances.
    var ps16b = P16.createInitialPartyState();
    assert.strictEqual(Best16.reveal(ps16b, "skeletal_revenant", true), 1, "E56: Wayay's scan learns one weakness (holy)");
    assert.strictEqual(Best16.listLabel(ps16b, "skeletal_revenant", "weak", false), "HLY · ???",
      "E56: Wayay's scan leaves the second weakness ???");
    assert.strictEqual(Best16.listLabel(ps16b, "skeletal_revenant", "resist", false), "???",
      "E56: Wayay's scan never reveals resistances");
    assert.strictEqual(Best16.reveal(ps16b, "skeletal_revenant", true), 0, "E56: Wayay's scan is idempotent");
    // (c) the engine: Wayay's passive scan fires at battle start, a hero hit records the affinity.
    var ps16c = P16.createInitialPartyState();
    var eng16 = new B16(ps16c, RPG.Data.ENCOUNTERS[0]);
    var slime16 = eng16.getEnemies().filter(function (u) { return u.enemyId === "emerald_slime"; })[0];
    assert.ok(slime16 && slime16.monsterId === "blighted_carrion", "E56: encounter 0 carries the Severed Husk");
    assert.strictEqual(Best16.isKnown(ps16c, "blighted_carrion", "weak", "fire"), true,
      "E56/S-03: with Wayay in the party her passive scan learns the first weakness (fire) at battle start");
    assert.ok(eng16.log.some(function (l) { return /passive scan/i.test(typeof l === "string" ? l : (l && l.text) || ""); }),
      "E56: the battle log names Wayay's passive scan");
    assert.strictEqual(Best16.isKnown(ps16c, "blighted_carrion", "weak", "holy"), false,
      "E56: the scan stops at one weakness — holy is still unearned");
    var weakBefore16 = ps16c.stats.weakDiscovered;
    eng16._applyAttackHit(eng16.getHeroes()[0], slime16, { stat: "int", power: 1.0, element: "holy" }, []);
    assert.strictEqual(Best16.isKnown(ps16c, "blighted_carrion", "weak", "holy"), true,
      "E56/S-03: the holy hit teaches holy");
    assert.strictEqual(ps16c.stats.weakDiscovered, weakBefore16 + 1,
      "E56/D151 scan: a newly learned weakness bumps weakDiscovered");
    eng16._applyAttackHit(eng16.getHeroes()[0], slime16, { stat: "int", power: 1.0, element: "holy" }, []);
    assert.strictEqual(ps16c.stats.weakDiscovered, weakBefore16 + 1,
      "E56: the same weakness never counts twice");

    // (d) U-05: the round-boundary index for the R+1 pill.
    var boundary16 = eng16.getTurnPreviewBoundary();
    assert.ok(boundary16 > 0 && boundary16 < eng16.getUpcomingTurnOrder().length,
      "E56/U-05: the turn strip knows where next round's preview starts (" + boundary16 + ")");

    // (e) U-03: the classless hero-card subtitle.
    var ui16 = Object.create(RPG.UI.BattleUI.prototype);
    ui16.app = { partyState: ps16c };
    var kaelUnit16 = eng16.getHeroes()[0];
    assert.strictEqual(ui16._heroCardMeta(kaelUnit16, eng16), "Flame Brand",
      "E56/U-03: an equipped weapon names the hero card (Flame Brand, not Vanguard)");
    assert.strictEqual(kaelUnit16.role, "Vanguard", "E56/U-03: the legacy role field is untouched");
    assert.strictEqual(kaelUnit16.familyLabel, "Sword & Shield", "E56/U-03: the hero unit carries its archetype's family label");
    var bare16 = { id: "hero_bare", side: "hero", heroId: "none_such", role: "Vanguard", familyLabel: "Sword & Shield", level: 1 };
    assert.strictEqual(ui16._heroCardMeta(bare16, eng16), "Sword & Shield",
      "E56/U-03: an empty weapon slot falls back to the weapon-family label");
    var beast16 = { id: "monster_m_9", isMonster: true, side: "hero", role: "Phantom", monsterId: "wayay" };
    assert.strictEqual(ui16._heroCardMeta(beast16, eng16), "Phantom", "E56/U-03: monsters keep their species role");

    // (f) S-03 in the Monster Info card: ??? until earned, the real label after Examine.
    var ps16d = P16.createInitialPartyState();
    var ui16b = Object.create(RPG.UI.BattleUI.prototype);
    ui16b.app = { partyState: ps16d };
    var foe16 = { id: "enemy_0_emerald_slime", side: "enemy", name: "Severed Husk", level: 1, hp: 10, maxHp: 20,
      weaknesses: ["fire", "holy"], resistances: ["blight", "water"], skills: [], monsterId: "blighted_carrion" };
    var card16 = ui16b._unitInfoHtml(foe16, 1);
    assert.ok(card16.indexOf("??? · ???") !== -1, "E56/S-03: the Monster Info card hides unearned affinities as ???");
    Best16.reveal(ps16d, "blighted_carrion", false);
    var card16b = ui16b._unitInfoHtml(foe16, 1);
    assert.strictEqual(card16b.indexOf("???"), -1, "E56/S-03: after Examine the card reads the real weaknesses");
    assert.ok(card16b.indexOf("FIR · HLY") !== -1 && card16b.indexOf("BLT · WTR") !== -1,
      "E56/S-03: the examined card lists FIR · HLY weak and BLT · WTR strong vs");
    var ui16c = Object.create(RPG.UI.BattleUI.prototype);
    ui16c.app = { partyState: ps16c };
    var heroCard16 = ui16c._unitInfoHtml(kaelUnit16, 1);
    assert.ok(heroCard16.indexOf("No abilities.") === -1, "E56/U-01: a hero's inspect card lists real abilities");
    var html16 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html16.indexOf("[RMB: Inspect]") !== -1, "E56/U-01: the combat footer carries the [RMB: Inspect] hint");
    assert.ok(html16.indexOf('src="src/engine/bestiary.js?v=') !== -1 &&
      html16.indexOf("src/engine/bestiary.js?v=") < html16.indexOf("src/engine/battleEngine.js?v="),
      "E56: bestiary.js loads before battleEngine.js");

    // (g) the source wires: renderers, DOM tokens, CSS.
    var bcSrc16 = fs.readFileSync(path.join(rootDir, "src", "render", "battleCanvas.js"), "utf8");
    assert.ok(bcSrc16.indexOf("_drawAffinityMarks = function") !== -1 && bcSrc16.indexOf("_drawActiveUnitChevron = function") !== -1,
      "E56/U-02 + U-05: the 2D Base carries the affinity dots and the acting-unit chevron");
    assert.ok(bcSrc16.indexOf("this._drawAffinityMarks(ctx, engine, unit, nameX, barY + 22)") !== -1,
      "E56/U-02: the 2D enemy plate draws the earned-affinity dots");
    assert.ok(bcSrc16.indexOf("_drawActiveUnitChevron(ctx, basePos.x, y - drawH / 2 - 44)") !== -1,
      "E56/U-05: the 2D hero pass floats the chevron");
    var b3Src16 = fs.readFileSync(path.join(rootDir, "src", "render3d", "battle3d.js"), "utf8");
    assert.ok(b3Src16.indexOf("this._drawAffinityMarks(ctx, engine, unit, nameX, barY + 22)") !== -1,
      "E56/U-02: the 3D enemy plate mirrors the dots");
    assert.ok(b3Src16.indexOf("_drawActiveUnitChevron(ctx, basePos.x, y - drawH / 2 - 44)") !== -1,
      "E56/U-05: the 3D field floats the brass chevron over the acting hero");
    var uiSrc16 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    ["turn-round-break", "HERO_CARD_LONG_PRESS_MS", "contextmenu", "_heroCardMeta", "_equippedWeaponName", "bestiary-weak"].forEach(function (tok) {
      assert.ok(uiSrc16.indexOf(tok) !== -1, "E56: battleUI.js carries " + tok);
    });
    assert.ok(uiSrc16.indexOf("def.short + (stTurns > 0") !== -1, "E56/U-04: the status badges render short + turns");
    assert.ok(uiSrc16.indexOf("BestEx.reveal(this.app.partyState, unit.monsterId, false)") !== -1,
      "E56/S-03: openUnitInfo is the Examine scout (reveals on inspect)");
    var css16 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(css16.indexOf(".turn-round-break") !== -1 && css16.indexOf(".bestiary-weak") !== -1,
      "E56: the R+1 pill + bestiary Weak-to styles exist");

    // (h) the two E56 Trophies (D151 scan).
    assert.ok(RPG.Data.getAchievement("field_notes") && RPG.Data.getAchievement("field_notes").statKey === "weakDiscovered",
      "E56/D151 scan: Field Notes reads weakDiscovered");
    assert.ok(RPG.Data.getAchievement("sharp_eye") && RPG.Data.getAchievement("sharp_eye").statKey === "weakRevealed",
      "E56/D151 scan: Sharp Eye reads weakRevealed");
    var ps16e = P16.createInitialPartyState();
    Best16.recordHit(ps16e, "blighted_carrion", "fire", "weak");
    RPG.Engine.Achievements.bump(ps16e, "weakDiscovered", 1);
    RPG.Engine.Achievements.bump(ps16e, "weakRevealed", 1);
    var fresh16 = RPG.Engine.Achievements.collect(ps16e, {});
    assert.ok(fresh16.some(function (r) { return r.id === "field_notes"; }),
      "E56: the first learned weakness unlocks Field Notes");
    assert.ok(fresh16.some(function (r) { return r.id === "sharp_eye"; }),
      "E56: the first Examine read unlocks Sharp Eye");

    // (i) the save round-trip: earned facts ride party.serialize / rehydrate; junk is dropped.
    var snap16 = P16.serialize(ps16);
    var back16 = P16.rehydrate(JSON.parse(JSON.stringify(snap16)));
    assert.ok(back16 && back16.bestiary && back16.bestiary.blighted_carrion, "E56/S-03: the bestiary survives a save round-trip");
    assert.strictEqual(Best16.isKnown(back16, "blighted_carrion", "weak", "holy"), true, "E56: an earned weakness is still known after reload");
    assert.strictEqual(Best16.isScanned(back16, "blighted_carrion"), true, "E56: the scanned flag survives a reload");
    var junkBook16 = Best16.normalize({ blighted_carrion: { weak: { fire: 1, ice: 0 }, resist: "junk" }, __junk: 5, hollow_sovereign: "nope" });
    assert.strictEqual(Object.keys(junkBook16).join(","), "blighted_carrion", "E56: junk bestiary entries are dropped");
    assert.strictEqual(Best16.isKnown({ bestiary: junkBook16 }, "blighted_carrion", "weak", "fire"), true, "E56: a truthy fact survives normalization");
    assert.strictEqual(Best16.isKnown({ bestiary: junkBook16 }, "blighted_carrion", "weak", "ice"), false, "E56: a falsy fact is dropped");
    var old16 = P16.rehydrate({ roster: {}, activeIds: [], bestiary: "junk" });
    assert.strictEqual(Object.keys(old16.bestiary).length, 0, "E56: an old / junk save rehydrates to an empty bestiary (SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4))");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E56: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (the bestiary key defaults defensively)");
  })

  .then(function () {
    // G17. v0.8.15-alpha.008 "Stage Left" (user request 2026-12-19) — the battle-frame
    // layout pass: the unit frames top-left, a 3 x 2 command grid with smaller buttons
    // and the Field-Kit as a chip on the command-title row. The formation itself is
    // re-cut by D263 "Front Rank" (see the battle3d layout asserts): heroes in one
    // horizontal row across the lower foreground, foes centred in the mid-upper arena.
    // No save/data change — SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4).
    var L17 = RPG.Render3D.Battle3D.layout;
    var Pj17 = RPG.Render3D.Projection;
    var H17 = L17.stageGeo({ side: "hero", slotIndex: 0 }, Pj17.CAMERAS.battleDiorama);
    var h17b = L17.stageGeo({ side: "hero", slotIndex: 4 }, Pj17.CAMERAS.battleDiorama);
    var e17 = L17.stageGeo({ side: "enemy", slotIndex: 0 }, Pj17.CAMERAS.battleDiorama);
    var e17b = L17.stageGeo({ side: "enemy", slotIndex: 4 }, Pj17.CAMERAS.battleDiorama);
    assert.ok(H17.x > 240 && h17b.x < 620 && Math.abs((H17.x + h17b.x) / 2 - 422.5) < 2,
      "Front Rank (D263): the hero row sits a step LEFT of centre (x " + H17.x.toFixed(0) + ".." + h17b.x.toFixed(0) + ")");
    assert.ok(H17.y > 300 && h17b.y < 400, "Front Rank: the hero row stands low in the frame (feet y " + H17.y.toFixed(0) + ".." + h17b.y.toFixed(0) + ")");
    assert.ok(e17.x < 480 && e17b.x > 480, "Front Rank: the foe flankers straddle the centre (x " + e17.x.toFixed(0) + ".." + e17b.x.toFixed(0) + ")");
    assert.ok(e17.y < H17.y && e17b.y < h17b.y, "Front Rank: the foes stand above the heroes (y " + e17.y.toFixed(0) + ".." + e17b.y.toFixed(0) + ")");
    assert.ok(Math.abs(L17.HERO_SLOTS[2][0] + 0.9) < 1e-9 && Math.abs(L17.ENEMY_SLOTS[1][0] - 1.8) < 1e-9 && L17.BOSS_SLOT[0] === L17.ENEMY_SLOTS[1][0],
      "Front Rank: the hero centre slot sits at x -0.9 (left), the foe centre slot at x 1.8 (right) and the boss on that line");
    assert.ok(L17.HERO_SLOTS[0][1] > 0 && L17.ENEMY_SLOTS[0][1] < 0 && L17.BOSS_SLOT[1] < L17.ENEMY_SLOTS[1][1],
      "Front Rank: heroes near, foes far, the boss furthest back");

    var css17 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(css17.indexOf('"STAGE LEFT"') !== -1, "Stage Left: styles.css carries the append-only layout block");
    var st17 = css17.slice(css17.indexOf('"STAGE LEFT"'));
    assert.ok(/\.party-strip\s*\{\s*top:\s*calc\(var\(--b-tab\) \+ 46px\);\s*bottom:\s*auto;/.test(st17),
      "Stage Left: the unit frames move to the TOP-LEFT (top clears the menu tab — the turn bar now sits top-right, bottom auto)");
    assert.ok(st17.indexOf('"attack magic catch"') !== -1 && st17.indexOf('"defend ip    flee"') !== -1 &&
      st17.indexOf('"item   item  item"') === -1 && st17.indexOf("grid-area: item") === -1,
      "Stage Left: the command grid is 3 x 2 only — no Field-Kit row");
    assert.ok(st17.indexOf(".cmd-kit-chip") !== -1 && st17.indexOf("font-size: 8px") !== -1,
      "Stage Left: the Field-Kit chip + smaller command-button type ship");
    var ui17 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(ui17.indexOf("cmd-kit-chip") !== -1 && ui17.indexOf("kitChip") !== -1,
      "Stage Left: battleUI builds the Field-Kit chip on the command title row");
    assert.ok(ui17.indexOf('data-cmd="item"') !== -1 && ui17.indexOf("Field-Kit</strong>") !== -1,
      "Stage Left: the Field-Kit chip still carries the item command + label");
    assert.ok(ui17.indexOf('self._selectRootCommand("item")') !== -1,
      "Stage Left: the chip click opens the Field-Kit submenu");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "Stage Left: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (layout only)");
  })


  .then(function () {
    // G18. E76 Part A "The Roaming Shapes" (D215 · D216 · D129) — the world pass
    // spawns the companion + roaming monsters through the battle spawn order:
    // real `mon_*` mesh -> D215 placeholder shape -> PNG cutout. No save/data
    // change, no new script tag — SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4).
    var MP18 = RPG.Render3D.MonsterPlaceholders;
    var W18 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    function fn18(name) {
      var i = W18.indexOf("World3DRenderer.prototype." + name + " = function");
      if (i === -1) return "";
      var j = W18.indexOf("\n  };", i);
      return W18.slice(i, j === -1 ? i + 1800 : j + 5);
    }
    var sma18 = fn18("_spawnMonsterActor");
    assert.ok(sma18.length > 200, "E76/A: world3dRenderer must define _spawnMonsterActor");
    var iMake18 = sma18.indexOf("MP.make(species"), iMesh18 = sma18.indexOf("MP.makeMesh(species"),
        iBill18 = sma18.indexOf("_spawnBillboard(");
    assert.ok(iMake18 !== -1 && iMesh18 !== -1 && iBill18 !== -1,
      "E76/A: the spawn path must use MonsterPlaceholders.make, MonsterPlaceholders.makeMesh and the PNG fallback");
    assert.ok(sma18.indexOf("speciesOf({ spriteKey: spriteKey })") !== -1,
      "E76/A: the world resolves the species from the spriteKey (MonsterPlaceholders.speciesOf)");
    assert.ok(sma18.indexOf("monsterUrl(spriteKey)") !== -1,
      "E76/A: the PNG cutout is the last-resort fallback (D129)");
    assert.ok(iMake18 < iBill18 && iBill18 < iMesh18 &&
      /if \(!ph\) \{[\s\S]*?_spawnBillboard\([\s\S]*?return;\s*\}/.test(sma18),
      "E76/A: spawn order is placeholder first; the PNG cutout only in the no-shape fallback (which returns) before the mesh upgrade");
    assert.ok(sma18.indexOf("facingRot(rec.facing") !== -1 && sma18.indexOf("mon.play(\"idle\")") !== -1,
      "E76/A: placeholders face true (facingRot) and a landed mesh plays its idle clip");
    var sync18 = fn18("_syncActors");
    assert.ok(sync18.indexOf("_spawnMonsterActor(crec, compKey, SIZE.companion") !== -1,
      "E76/A: the companion (Wayay) spawns through _spawnMonsterActor");
    assert.ok(sync18.indexOf("_spawnMonsterActor(mrec, mon.spriteKey, mh") !== -1,
      "E76/A: the roaming monsters spawn through _spawnMonsterActor");
    assert.strictEqual(sync18.indexOf("_spawnBillboard(crec"), -1,
      "E76/A: the companion no longer goes straight to the PNG cutout");
    assert.strictEqual(sync18.indexOf("_spawnBillboard(mrec"), -1,
      "E76/A: the roamers no longer go straight to the PNG cutout");
    assert.ok(fn18("_placeActor").indexOf("rec.kind === \"mesh\"") !== -1,
      "E76/A: _placeActor re-aims the placeholder / mesh on every facing change");
    assert.ok(W18.indexOf("MonsterPlaceholders") !== -1 && sync18.indexOf("BOSS_LIGHT") !== -1,
      "E76/A: the boss crimson pool is kept beside the placeholder");
    // the pure mapping: every world spriteKey resolves to a species + its own shape
    [["enemy_slime", "blighted_carrion", "ooze"], ["enemy_goblin", "skeletal_revenant", "soldier"],
     ["enemy_drake", "blightwing_wraith", "wraith"], ["enemy_golem", "ossuary_behemoth", "brute"],
     ["enemy_sinistral", "hollow_sovereign", "sovereign"], ["mon_wayay", "wayay", "spirit"]
    ].forEach(function (row) {
      var sp18 = MP18.speciesOf({ spriteKey: row[0] });
      assert.strictEqual(sp18, row[1], "E76/A: " + row[0] + " -> " + row[1]);
      assert.ok(MP18.forSpecies(sp18) && MP18.forSpecies(sp18).shape === row[2],
        "E76/A: " + row[1] + " -> placeholder shape " + row[2]);
    });
    var roam18 = 0;
    var inst18 = RPG.Data.INSTANCES || {};
    Object.keys(inst18).forEach(function (id) {
      (inst18[id].monsters || []).forEach(function (m) {
        roam18++;
        var sp18 = MP18.speciesOf({ spriteKey: m.spriteKey });
        assert.ok(sp18 && MP18.forSpecies(sp18), "E76/A: roamer " + (m.id || id) + " (" + m.spriteKey + ") must resolve to a species");
      });
    });
    assert.strictEqual(roam18, 6, "E76/A: all 6 authored roamers resolve (got " + roam18 + ")");
    var comp18 = RPG.Data.MONSTERS && RPG.Data.MONSTERS.wayay;
    assert.ok(comp18 && MP18.speciesOf({ spriteKey: comp18.spriteKey }) === "wayay",
      "E76/A: the Wayay companion maps to the spirit placeholder");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E76/A: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (visual only)");
  })


  .then(function () {
    // G19. Single-pipeline progress (Progress.bat / scripts/gen-progress.js).
    // Retired F5 checklist apparatus is gone: docs/f5-checklist.html,
    // docs/f5-latest.js, docs/f5-rules.js, docs/f5-status.js,
    // scripts/f5-shots.js, scripts/capture-shot.js, scripts/f5-review.js,
    // scripts/gen-f5-status.js, Review.bat, docs/f5shots/, docs/timelapse/.
    var tag19 = (/tag:\s*"([^"]+)"/.exec(fs.readFileSync(path.join(rootDir, "src", "version.js"), "utf8")) || [])[1] || "";
    assert.ok(tag19, "G19: src/version.js carries a version tag");
    // gen-progress.js must run cleanly and write both views
    require(path.join(rootDir, "scripts", "gen-progress.js"));
    assert.ok(fs.existsSync(path.join(rootDir, "tools", "progress", "progress.txt")), "G19: tools/progress/progress.txt exists");
    assert.ok(fs.existsSync(path.join(rootDir, "tools", "progress", "progress.html")), "G19: tools/progress/progress.html exists");
    // progress.txt carries the current build tag
    var pg19 = fs.readFileSync(path.join(rootDir, "tools", "progress", "progress.txt"), "utf8");
    assert.ok(pg19.indexOf(tag19) !== -1, "G19: progress.txt carries the current build tag (" + tag19 + ")");
    // merge flag recomputed from git rev-list (dev2-media ahead of main)
    var ahead19 = require("child_process").execSync("git rev-list --count main..origin/dev2-media", { cwd: rootDir, encoding: "utf8" }).trim();
    var mergeRecommended19 = parseInt(ahead19, 10) > 0;
    var pgHtml19 = fs.readFileSync(path.join(rootDir, "tools", "progress", "progress.html"), "utf8");
    if (mergeRecommended19) {
      assert.ok(pgHtml19.indexOf("Merge dev2-media → main recommended") !== -1, "G19: progress.html carries the merge recommendation when dev2-media is ahead");
    }
    // no separate Nightrun overview: the nightrun is the queue (the queue table is the single list)
    assert.ok(pg19.indexOf("Nightrun = queue top-down") === -1, "G19: progress.txt has no Nightrun overview (nightrun = queue)");
    assert.ok(pgHtml19.indexOf("Nightrun = queue top-down") === -1, "G19: progress.html has no Nightrun overview (nightrun = queue)");
    assert.ok(pgHtml19.indexOf("<h2>Queue tickets") !== -1, "G19: progress.html shows the queue table");
    // retired F5 checklist files are gone from the repo
    ["docs/f5-checklist.html", "docs/f5-latest.js", "docs/f5-rules.js", "docs/f5-status.js",
     "scripts/f5-shots.js", "scripts/capture-shot.js", "scripts/f5-review.js",
     "scripts/gen-f5-status.js", "Review.bat"].forEach(function (retired) {
      assert.ok(!fs.existsSync(path.join(rootDir, retired)), "G19: retired " + retired + " is gone from the repo");
    });
    assert.ok(!fs.existsSync(path.join(rootDir, "docs", "f5shots")), "G19: docs/f5shots is gone");
    assert.ok(!fs.existsSync(path.join(rootDir, "docs", "timelapse")), "G19: docs/timelapse is gone");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G19: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (tooling/docs only)");
  })



  .then(function () {
    // G20. E79 "Breathing Room" D89 lens sheet (D253 · D158 · D210) — the old
    // 45° · 26 · 30° lens beside the 40° · 32 · 30° pick, built live on the real
    // 36 x 28 island. The page stays the sign-off record; the pick is now the
    // shipped lens (wired in the E79 lens pass, see G24). SAVE_SCHEMA is 4.
    var e79src = fs.readFileSync(path.join(rootDir, "docs", "samples", "e79-breathing-room.html"), "utf8");
    ["D158", "D210", "D227", "D253", "D254", "D258", "D89", "spike only", "style-sheet page (D89)"].forEach(function (t) {
      assert.ok(e79src.indexOf(t) !== -1, "G20: the e79 sheet must name " + t);
    });
    ["src/render3d/sceneWorld.js", "src/render3d/world3d.js", "src/render3d/waterMesh.js",
      "src/render3d/monsterPlaceholders.js", "assets/models/hero_rig.js", "assets/models/bridge_span.js"].forEach(function (t) {
      assert.ok(e79src.indexOf('src="../../' + t + '"') !== -1, "G20: the e79 sheet must load " + t);
    });
    ["SW.build", "W3.buildScene", "BB.loadTexture", "W3.lens", "Pj.snapTarget", "W3.farFor", "softClampTarget", "waterShare"].forEach(function (t) {
      assert.ok(e79src.indexOf(t) !== -1, "G20: the e79 sheet must use the real path " + t);
    });
    assert.ok(e79src.indexOf("{ pitch: 45, distance: 26, fov: 30 }") !== -1 &&
      e79src.indexOf("{ pitch: 40, distance: 32, fov: 30 }") !== -1,
      "G20: the e79 sheet must carry the shipped 45/26/30 lens and the D253 pick 40/32/30");
    assert.ok(e79src.indexOf("[30, 42, 50]") !== -1, "G20: the e79 sheet must carry the fov row 30 / 42 / 50");
    assert.ok(e79src.indexOf("SHORE_REACH = 6") !== -1 && e79src.indexOf("SHORE_GIVE = 0.35") !== -1,
      "G20: the e79 sheet's soft ocean-edge clamp must be 6 tiles of reach + 35 % give");
    assert.ok(e79src.indexOf("fetch(") === -1 && e79src.indexOf("TextureLoader") === -1, "G20: the e79 sheet stays file:// safe");
    assert.ok(fs.readFileSync(path.join(rootDir, "scripts", "validate-art.js"), "utf8").indexOf("e79-breathing-room.html") !== -1,
      "G20: validate-art.js must cover the e79 sheet");
    // the sheet's TODAY numbers still equal the OLD lens, and the pick really pulls back
    var sb20 = createSandbox();
    ["src/version.js", "src/render3d/palette.js", "src/render3d/projection.js",
      "src/render3d/sceneWorld.js", "src/render3d/world3d.js", "src/data/worldMaps.js"].forEach(function (f) { loadScript(sb20, f); });
    var P20 = sb20.RPG.Render3D.Projection, W20 = sb20.RPG.Render3D.World3D;
    var wd20 = P20.CAMERAS.worldDiorama;
    assert.ok(wd20.pitchDeg === 40 && wd20.distance === 42 && wd20.fovDeg === 30 && wd20.yawDeg === 0,
      "G20/D253: the shipped worldDiorama is the pick — pitch 40 · distance 32 · fov 30 · yaw 0 (the E79 lens pass wired it)");
    assert.strictEqual(W20.PITCH_DEG, 40, "G20/D253: world3d PITCH_DEG is 40 (the E79 lens pass)");
    var t20 = W20.lens(45, { distance: 26 }), p20 = W20.lens();
    assert.ok(p20.pitchDeg === 40 && p20.distance === 42 && p20.fovDeg === 30 && p20.yawDeg === 0,
      "G20: World3D.lens() must give the D253 pick lens (40 · 42 · 30 · yaw 0)");
    assert.ok(t20.pitchDeg === 45 && t20.distance === 26,
      "G20: the sheet's TODAY lens is still reachable as lens(45, { distance: 26 }) for the A/B");
    assert.ok(P20.cameraPosition(p20)[1] > P20.cameraPosition(t20)[1] + 1.5,
      "G20: the pick lens sits higher — camera y " + P20.cameraPosition(p20)[1].toFixed(1) + " vs " + P20.cameraPosition(t20)[1].toFixed(1));
    var heroH20 = 1.55 * P20.WORLD_HERO_SCALE;
    var hT20 = P20.focalPx(t20, P20.STAGE) * heroH20 / t20.distance;
    var hP20 = P20.focalPx(p20, P20.STAGE) * heroH20 / p20.distance;
    assert.ok(hT20 - hP20 > 10, "G20: the pick shrinks the leader on screen (" + hT20.toFixed(1) + " -> " + hP20.toFixed(1) + " px at the target plane)");
    assert.ok(W20.farFor(p20) > W20.farFor(t20), "G20: farFor follows the pulled-back lens (D210: distance + 70)");
    // the 1.5 u north look-ahead drops the leader lower on the stage (yaw 0: -z is north/up-screen)
    var b20 = W20.lens(40, { distance: 32, fovDeg: 30 }); b20.target = [0, 0.4, 0];
    var a20 = W20.lens(40, { distance: 32, fovDeg: 30 }); a20.target = [0, 0.4, -1.5];
    var yB20 = P20.project([0, 0, 0], b20, P20.STAGE).y, yA20 = P20.project([0, 0, 0], a20, P20.STAGE).y;
    assert.ok(yA20 - yB20 > 20, "G20: the 1.5 u north look-ahead drops the leader lower-centre (y " + yB20.toFixed(0) + " -> " + yA20.toFixed(0) + " of 460)");
    // the sheet's water share really tells land from sea on the real grid
    var map20 = sb20.RPG.Data.OVERWORLD_MAP;
    assert.ok(map20.cols === 72 && map20.rows === 56, "G20: the sheet's grid reads the 72 x 56 island (4032 tiles)");
    var grid20 = map20.grid.join("");
    assert.ok(grid20.indexOf("~") !== -1, "G20: the grid carries water tiles for the share metric");
    assert.ok(e79src.indexOf("desc.tiles.forEach") !== -1, "G20: the sheet counts the island tiles in frame off SW.build's desc.tiles");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G20: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (docs/tooling only)");
  })


  .then(function () {
    // G21. E77 "Faction Looks" shared D89 sheet (D252 answered 2026-12-19 — one
    // shared sheet for the four faction looks). Docs/tooling only: the four
    // palettes live in docs/ASSET_BIBLE.md §14.13 + the sheet's swatch pads —
    // nothing is wired (no faction hex in palette.js), SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4).
    var e77src = fs.readFileSync(path.join(rootDir, "docs", "samples", "e77-faction-looks-sample.html"), "utf8");
    var abb21 = fs.readFileSync(path.join(rootDir, "docs", "3D_BIBLE.md"), "utf8");
    assert.ok(abb21.indexOf("14.13 Faction Looks") !== -1, "G21: docs/ASSET_BIBLE.md must carry §14.13 (the palette notes)");
    ["D252", "D89", "D158", "D210", "D244", "spike only", "style-sheet page (D89)", "§14.13"].forEach(function (t) {
      assert.ok(e77src.indexOf(t) !== -1, "G21: the e77 sheet must name " + t);
    });
    ["src/render3d/world3d.js", "src/render3d/sceneWorld.js", "src/render3d/waterMesh.js", "src/render3d/palette.js"].forEach(function (t) {
      assert.ok(e77src.indexOf('src="../../' + t + '"') !== -1, "G21: the e77 sheet must load " + t);
    });
    ["padDesc", "shootPad", "W3.buildScene", "W3.lens", "Pj.tileCenter", "FACTIONS", "GUARDRAIL"].forEach(function (t) {
      assert.ok(e77src.indexOf(t) !== -1, "G21: the e77 sheet must use " + t);
    });
    // the four factions, their palette hexes and the guardrail — page and bible agree
    var F21 = [
      ["choir", "Covenant Choir", ["#E5DAC3", "#C6B79B", "#C9A24B", "#D4AF37", "#4A1F5C", "#321542", "#FFB84D", "#160E1F"]],
      ["foundry", "Ashbound Foundry", ["#2A2623", "#3E3834", "#1E2022", "#B08D57", "#D8D0BE", "#E5A93B", "#121417"]],
      ["warden", "Lantern Wardens", ["#3A4147", "#535C63", "#231F1D", "#9E824C", "#C2BCA8", "#F29F3D", "#2A3F47", "#4D666E"]],
      ["wildgrove", "Verdant Canopy", ["#D4C3A3", "#B89F7D", "#3B7A6F", "#28544D", "#7A5238", "#C8D94E", "#E09F3E", "#261B18"]]
    ];
    F21.forEach(function (f) {
      assert.ok(e77src.indexOf('id: "' + f[0] + '"') !== -1 && e77src.indexOf(f[1]) !== -1,
        "G21: the e77 sheet must carry " + f[1] + " (" + f[0] + ")");
      assert.ok(abb21.indexOf(f[1]) !== -1, "G21: the Asset Bible must name " + f[1]);
      f[2].forEach(function (h) {
        assert.ok(e77src.indexOf(h) !== -1, "G21: the e77 sheet is missing the " + f[0] + " hex " + h);
        assert.ok(abb21.indexOf(h) !== -1, "G21: ASSET_BIBLE §14.13 is missing the " + f[0] + " hex " + h);
      });
    });
    ["crimson", "lacquer", "obsidian", "alabaster", "cobalt", "sun-scorched", "primal timber", "void-chalk"].forEach(function (t) {
      assert.ok(e77src.indexOf(t) !== -1, "G21: the e77 sheet's guardrail must name " + t);
      assert.ok(abb21.indexOf(t) !== -1, "G21: the Asset Bible's guardrail must name " + t);
    });
    // nothing wired: the shipped palette carries none of the faction hexes, and the sheet is file:// safe
    var pal21 = fs.readFileSync(path.join(rootDir, "src", "render3d", "palette.js"), "utf8").toUpperCase();
    F21.forEach(function (f) {
      f[2].forEach(function (h) {
        assert.ok(pal21.indexOf(h) === -1, "G21: the faction hex " + h + " must not be in palette.js yet (nothing wired)");
      });
    });
    assert.ok(e77src.indexOf("fetch(") === -1 && e77src.indexOf("TextureLoader") === -1, "G21: the e77 sheet stays file:// safe");
    // the sheet can hide bands: `?only=N`
    assert.ok(e77src.indexOf("only=") !== -1, "G21: the e77 sheet carries the ?only=N scratch helper");
    // the pads sit at the locked world lens pitch (45° — D158) and D244 keeps the glow sprite, no bloom
    assert.ok(e77src.indexOf("W3.lens(45,") !== -1, "G21: the e77 pads must use the locked 45° world lens");
    assert.ok(e77src.indexOf("shadowMapSize: 1024") !== -1, "G21: the e77 pads are swatch close-ups (1024 shadow map)");
    assert.ok(e77src.indexOf("bloom") !== -1, "G21: the sheet must state the D244 no-bloom rule");
    assert.ok(fs.readFileSync(path.join(rootDir, "scripts", "validate-art.js"), "utf8").indexOf("e77-faction-looks-sample.html") !== -1,
      "G21: validate-art.js must cover the e77 sheet");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G21: SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4) (docs/tooling only)");
  })


  .then(function () {
    // G22. E38 "Forge & Hearth" (D167–D169, autopilot 2026-12-19) — crafting + tempering.
    // The recipe book (src/data/recipes.js) + the pure engine (src/engine/crafting.js): the
    // metal path Bronze -> Wrought Iron -> Crucible Steel + the hearth kitchen; the Elcid
    // forge NPC (D168); the +1 / +2 temper on the gear instance (D169 -> SAVE_SCHEMA 4) and
    // the four new Marks (D151 scan).
    var Cr22 = RPG.Engine.Crafting;
    var P22 = RPG.Engine.Party;
    var Achv22 = RPG.Engine.Achievements;
    assert.ok(Cr22 && typeof Cr22.craft === "function" && typeof Cr22.upgrade === "function",
      "E38: RPG.Engine.Crafting is loaded (craft / upgrade)");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E38/D169: SAVE_SCHEMA is 4 (the temper level rides on the gear instance)");
    assert.strictEqual(RPG.Engine.SaveManager.isCompatible({ schema: 3, gameVersion: RPG.VERSION.tag }), false,
      "E38/D169: a schema-3 envelope is stale now (reset-on-schema-change)");
    assert.strictEqual(RPG.Engine.SaveManager.SAVE_POLICY, "reset-on-schema-change", "E38: the save policy is untouched");

    // (a) the recipe book — 8 rows, every input + output resolves in ITEMS, D167 shapes.
    var recipes22 = Cr22.recipes();
    assert.strictEqual(recipes22.length, 8, "E38/D167: the forge carries 8 recipes (the metal path + the hearth kitchen)");
    ["charcoal", "smoked_trout", "bitter_draught", "bronze_ingot", "salted_ration", "ether_tincture",
      "wrought_iron_bar", "crucible_steel_bar"].forEach(function (rid) {
      assert.ok(Cr22.recipeById(rid), "E38: recipe '" + rid + "' exists");
    });
    var metalIds22 = ["charcoal", "bronze_ingot", "wrought_iron_bar", "crucible_steel_bar"];
    recipes22.forEach(function (r) {
      assert.ok(RPG.Data.ITEMS[r.output.id], "E38: recipe '" + r.id + "' output resolves in ITEMS");
      assert.ok(r.tierName, "E38: recipe '" + r.id + "' carries a tier name (" + r.tier + ")");
      assert.ok(r.inputs.length > 0, "E38: recipe '" + r.id + "' has inputs");
      r.inputs.forEach(function (inp) {
        assert.ok(RPG.Data.ITEMS[inp.id], "E38: recipe '" + r.id + "' input '" + inp.id + "' resolves in ITEMS");
        assert.ok(inp.qty >= 1, "E38: recipe '" + r.id + "' input qty is positive");
      });
      // D43 50 % sell floor — never a money loop: the outputs sell for LESS than the inputs cost.
      var inCost = r.gold;
      r.inputs.forEach(function (inp) { inCost += (RPG.Data.ITEMS[inp.id].price || 0) * inp.qty; });
      var outSell = P22.sellValue(RPG.Data.ITEMS[r.output.id].price || 0) * r.output.qty;
      assert.ok(outSell < inCost, "E38: recipe '" + r.id + "' cannot be crafted to sell for a profit (" + outSell + " < " + inCost + ")");
    });
    // the metal path (D167): charcoal -> bronze -> wrought iron -> crucible steel
    assert.strictEqual(Cr22.recipeById("charcoal").inputs.map(function (i) { return i.id + "x" + i.qty; }).join("|"), "oak_logx2",
      "E38: Charcoal is 2 Oak Logs");
    assert.strictEqual(Cr22.recipeById("charcoal").output.qty, 2, "E38: Charcoal yields 2");
    assert.strictEqual(Cr22.recipeById("bronze_ingot").inputs.map(function (i) { return i.id + "x" + i.qty; }).join("|"),
      "copper_orex3|charcoalx1", "E38: Bronze Ingot is 3 Copper Ore + 1 Charcoal");
    assert.ok(Cr22.recipeById("wrought_iron_bar").inputs.some(function (i) { return i.id === "bronze_ingot"; }) &&
      Cr22.recipeById("wrought_iron_bar").inputs.some(function (i) { return i.id === "sinistral_crystal"; }),
      "E38: Wrought Iron Bar needs the Bronze Ingot + a Sinistral Crystal");
    assert.strictEqual(Cr22.recipeById("crucible_steel_bar").inputs.map(function (i) { return i.id + "x" + i.qty; }).join("|"),
      "wrought_iron_barx2|charcoalx2", "E38: Crucible Steel Bar is 2 Wrought Iron Bars + 2 Charcoal");
    metalIds22.forEach(function (mid) {
      assert.strictEqual(RPG.Data.ITEMS[mid].category, "material", "E38: '" + mid + "' is a forged material");
    });
    ["smoked_trout", "salted_ration", "bitter_draught", "ether_tincture"].forEach(function (cid) {
      assert.strictEqual(RPG.Data.ITEMS[cid].category, "consumable", "E38: '" + cid + "' is a hearth consumable");
      assert.ok(RPG.Data.ITEMS[cid].healHp || RPG.Data.ITEMS[cid].healMp, "E38: '" + cid + "' heals from the Bag");
    });
    assert.strictEqual(Cr22.recipeById("nope"), null, "E38: an unknown recipe id resolves to null");
    assert.strictEqual(Cr22.canCraft(P22.createInitialPartyState(), "nope").reason, "unknown_recipe",
      "E38: crafting an unknown recipe is refused");

    // (b) the craft trace — inputs + gold in, the output in the bag, the D151 counters bumped.
    var ps22 = P22.createInitialPartyState();
    var miss22 = Cr22.canCraft(ps22, "smoked_trout");
    assert.strictEqual(miss22.ok, false, "E38: a fresh party cannot smoke trout (no fish, no oak)");
    assert.strictEqual(miss22.reason, "missing_items", "E38: the refusal names the missing materials");
    assert.strictEqual(miss22.missing.length, 2, "E38: both inputs are listed as short");
    assert.strictEqual(miss22.missing[0].short, 1, "E38: the shortfall count is reported");
    P22.addBagItem(ps22, "river_trout", 1);
    P22.addBagItem(ps22, "oak_log", 1);
    var poor22 = Cr22.canCraft(ps22, "smoked_trout");
    assert.strictEqual(poor22.ok, false, "E38/D41: crafting without the gold fee is refused");
    assert.strictEqual(poor22.reason, "no_gold", "E38: the refusal names the missing gold");
    P22.addGold(ps22, 100);
    assert.strictEqual(Cr22.canCraft(ps22, "smoked_trout").ok, true, "E38: with fish, oak and gold the recipe is ready");
    var made22 = Cr22.craft(ps22, "smoked_trout");
    assert.strictEqual(made22.ok, true, "E38: the craft succeeds");
    assert.strictEqual(made22.name, "Smoked Trout", "E38: the result names the output");
    assert.strictEqual(Cr22.have(ps22, "smoked_trout"), 1, "E38: the smoked trout landed in the bag");
    assert.strictEqual(Cr22.have(ps22, "river_trout"), 0, "E38: the trout was consumed");
    assert.strictEqual(Object.prototype.hasOwnProperty.call(ps22.bag, "river_trout"), false, "E38: an emptied stack is deleted");
    assert.strictEqual(P22.getGold(ps22), 92, "E38: the 8 G forge fee was paid");
    assert.strictEqual(ps22.stats.crafted, 1, "E38/D151: crafted counts the item");
    assert.strictEqual(ps22.stats.recipesCrafted.join("|"), "smoked_trout", "E38/D151: the recipe id is recorded once");
    assert.strictEqual(Cr22.craft(ps22, "smoked_trout").reason, "missing_items", "E38: a second craft is refused (materials spent)");
    // the full metal chain: oak -> charcoal -> bronze -> wrought iron -> crucible steel
    var ps22b = P22.createInitialPartyState();
    ps22b.gold = 0;
    P22.addBagItem(ps22b, "oak_log", 8);
    P22.addBagItem(ps22b, "copper_ore", 6);
    P22.addBagItem(ps22b, "sinistral_crystal", 2);
    P22.addGold(ps22b, 1000);
    assert.strictEqual(Cr22.craft(ps22b, "charcoal").ok, true, "E38: charcoal smelts from 2 oak logs");
    assert.strictEqual(Cr22.craft(ps22b, "charcoal").ok, true, "E38: a second charcoal burn");
    assert.strictEqual(Cr22.craft(ps22b, "charcoal").ok, true, "E38: a third charcoal burn");
    assert.strictEqual(Cr22.craft(ps22b, "charcoal").ok, true, "E38: a fourth charcoal burn");
    assert.strictEqual(Cr22.have(ps22b, "charcoal"), 8, "E38: four burns yield 8 charcoal");
    assert.strictEqual(Cr22.have(ps22b, "oak_log"), 0, "E38: all 8 oak logs were used");
    assert.strictEqual(Cr22.craft(ps22b, "bronze_ingot").ok, true, "E38: 3 copper + 1 charcoal -> a bronze ingot");
    assert.strictEqual(Cr22.craft(ps22b, "bronze_ingot").ok, true, "E38: a second bronze ingot");
    assert.strictEqual(Cr22.have(ps22b, "bronze_ingot"), 2, "E38: two bronze ingots are in the bag");
    assert.strictEqual(Cr22.have(ps22b, "charcoal"), 6, "E38: two charcoal were spent");
    assert.strictEqual(Cr22.craft(ps22b, "wrought_iron_bar").ok, true, "E38: bronze + crystal + charcoal -> wrought iron");
    assert.strictEqual(Cr22.have(ps22b, "wrought_iron_bar"), 1, "E38: the wrought iron bar is in the bag");
    assert.strictEqual(Cr22.have(ps22b, "bronze_ingot"), 1, "E38: one bronze ingot was spent");
    assert.strictEqual(Cr22.craft(ps22b, "crucible_steel_bar").reason, "missing_items",
      "E38: crucible steel needs TWO wrought iron bars — one is not enough");
    assert.strictEqual(Cr22.craft(ps22b, "wrought_iron_bar").ok, true, "E38: a second wrought iron bar");
    assert.strictEqual(Cr22.craft(ps22b, "crucible_steel_bar").ok, true, "E38: 2 wrought iron + 2 charcoal -> crucible steel");
    assert.strictEqual(Cr22.have(ps22b, "crucible_steel_bar"), 1, "E38: the crucible steel bar is in the bag");
    assert.strictEqual(Cr22.have(ps22b, "wrought_iron_bar"), 0, "E38: both wrought iron bars were spent");

    // (c) the temper (D169) — +1 / +2 rides on the gear instance; +20 % of each stat per level.
    assert.strictEqual(Cr22.maxUpgrade(), 2, "E38/D169: the temper caps at +2");
    assert.strictEqual(Cr22.statAt(12, 0), 12, "E38: an untempered stat is unchanged");
    assert.strictEqual(Cr22.statAt(12, 1), 14, "E38: +1 adds 20 % of 12 (rounded) -> 14");
    assert.strictEqual(Cr22.statAt(12, 2), 17, "E38: +2 adds 40 % of 12 (rounded) -> 17");
    assert.strictEqual(Cr22.statAt(4, 1), 5, "E38: a small stat still gains at least +1");
    assert.strictEqual(Cr22.statAt(0, 2), 0, "E38: a stat the piece does not grant stays 0");
    var fb22 = RPG.Data.GEAR.flame_brand;
    assert.strictEqual(JSON.stringify(Cr22.gearStats(fb22, 0)), JSON.stringify(fb22.stats), "E38: temper 0 is the plain gear stats");
    assert.strictEqual(JSON.stringify(Cr22.gearStats(fb22, 1)), JSON.stringify({ str: 14, int: 5, crit: 4 }), "E38: Flame Brand +1 -> STR 14 · INT 5 · Crit 4");
    assert.strictEqual(JSON.stringify(Cr22.gearStats(fb22, 2)), JSON.stringify({ str: 17, int: 6, crit: 4 }), "E38: Flame Brand +2 -> STR 17 · INT 6 · Crit 4");
    var cost22 = Cr22.upgradeCost(fb22, 0);
    assert.strictEqual(cost22.nextLevel, 1, "E38: the first temper goes to +1");
    assert.strictEqual(cost22.gold, 95, "E38: the +1 fee is 25 % of the 380 G price");
    assert.strictEqual(cost22.inputs.map(function (i) { return i.id + "x" + i.qty; }).join("|"), "bronze_ingotx1",
      "E38: the +1 temper needs a Bronze Ingot");
    var cost22b = Cr22.upgradeCost(fb22, 1);
    assert.strictEqual(cost22b.nextLevel, 2, "E38: the second temper goes to +2");
    assert.strictEqual(cost22b.gold, 190, "E38: the +2 fee is 50 % of the 380 G price");
    assert.strictEqual(cost22b.inputs.map(function (i) { return i.id + "x" + i.qty; }).join("|"), "crucible_steel_barx1",
      "E38: the +2 temper needs a Crucible Steel Bar");
    assert.strictEqual(Cr22.upgradeCost(fb22, 2), null, "E38: a +2 piece has no further temper");

    var ps22c = P22.createInitialPartyState();
    var kaelW22 = ps22c.roster.kael.equipment.weapon;
    var inst22 = ps22c.inventory.filter(function (g) { return g.uid === kaelW22; })[0];
    assert.ok(inst22, "E38: the leader's weapon instance is in the inventory");
    assert.strictEqual(inst22.level, 0, "E38/D169: a fresh gear instance carries level 0");
    assert.strictEqual(Cr22.levelOf(inst22), 0, "E38: levelOf reads the instance level");
    assert.strictEqual(Cr22.canUpgrade(ps22c, kaelW22).reason, "missing_items", "E38: no ingot -> no temper");
    P22.addBagItem(ps22c, "bronze_ingot", 1);
    assert.strictEqual(Cr22.canUpgrade(ps22c, kaelW22).reason, "no_gold", "E38: no gold -> no temper");
    P22.addGold(ps22c, 3000);
    var before22 = P22.computeHeroStats(ps22c.roster.kael, ps22c).str;
    var up22 = Cr22.upgrade(ps22c, kaelW22);
    assert.strictEqual(up22.ok, true, "E38: the +1 temper succeeds");
    assert.strictEqual(inst22.level, 1, "E38/D169: the level is stored on the gear instance");
    assert.strictEqual(Cr22.have(ps22c, "bronze_ingot"), 0, "E38: the Bronze Ingot was spent");
    assert.strictEqual(ps22c.stats.gearUpgrades, 1, "E38/D151: gearUpgrades counts the temper");
    var wdef22 = RPG.Data.GEAR[inst22.gearId];
    var delta22 = Cr22.statAt(wdef22.stats.str, 1) - wdef22.stats.str;
    assert.strictEqual(P22.computeHeroStats(ps22c.roster.kael, ps22c).str, before22 + delta22,
      "E38: the hero's STR rises by the tempered weapon's bonus (+" + delta22 + ")");
    P22.addBagItem(ps22c, "crucible_steel_bar", 1);
    var up22b = Cr22.upgrade(ps22c, kaelW22);
    assert.strictEqual(up22b.ok, true, "E38: the +2 temper succeeds");
    assert.strictEqual(inst22.level, 2, "E38: the instance now sits at +2");
    assert.strictEqual(Cr22.canUpgrade(ps22c, kaelW22).reason, "max_level", "E38: a +2 piece cannot be tempered again");
    assert.strictEqual(Cr22.upgrade(ps22c, kaelW22).ok, false, "E38: the third temper is refused");
    var rows22 = Cr22.temperEntries(ps22c);
    assert.strictEqual(rows22.length, ps22c.inventory.length, "E38: the Forge lists every gear instance");
    var row22 = rows22.filter(function (r) { return r.uid === kaelW22; })[0];
    assert.strictEqual(row22.level, 2, "E38: the row reads +2");
    assert.strictEqual(row22.maxed, true, "E38: the row reads MAX at +2");
    assert.strictEqual(row22.statsNext, null, "E38: no next tier at MAX");
    assert.strictEqual(row22.heldBy, "Kael", "E38: the row names the hero wearing it");

    // (d) the save shape (D169) — the temper level survives a snapshot; junk defaults to 0.
    var snap22 = P22.serialize(ps22c);
    var back22 = P22.rehydrate(JSON.parse(JSON.stringify(snap22)));
    var backW22 = back22.inventory.filter(function (g) { return g.uid === kaelW22; })[0];
    assert.strictEqual(backW22.level, 2, "E38/D169: the +2 level survives serialize -> rehydrate");
    var legacy22 = JSON.parse(JSON.stringify(snap22));
    legacy22.inventory.forEach(function (g) { delete g.level; });
    var legacyBack22 = P22.rehydrate(legacy22);
    assert.ok(legacyBack22.inventory.every(function (g) { return g.level === 0; }),
      "E38/D169: a snapshot with no level rehydrates every piece at 0");
    var junk22 = JSON.parse(JSON.stringify(snap22));
    junk22.inventory[0].level = "junk";
    junk22.inventory[1].level = 99;
    junk22.inventory[2].level = -3;
    var junkBack22 = P22.rehydrate(junk22);
    assert.strictEqual(junkBack22.inventory[0].level, 0, "E38: a junk level rehydrates to 0");
    assert.strictEqual(junkBack22.inventory[1].level, 2, "E38: an oversized level clamps to +2");
    assert.strictEqual(junkBack22.inventory[2].level, 0, "E38: a negative level rehydrates to 0");

    // (e) the four new Marks (D151 scan) — first craft, first temper, a piece to +2, every recipe.
    var ach22 = P22.createInitialPartyState();
    assert.strictEqual(Achv22.valueFor("crafted", ach22, {}), 0, "E38: a fresh party has crafted nothing");
    assert.strictEqual(Achv22.valueFor("gearMaxLevel", ach22, {}), 0, "E38: a fresh party owns no tempered gear");
    assert.strictEqual(Achv22.valueFor("recipesCrafted", ach22, {}), 0, "E38: a fresh party knows no recipes");
    assert.strictEqual(Achv22.targetFor(RPG.Data.getAchievement("hearthkeeper")), 8,
      "E38: the Hearthkeeper target is every recipe (8)");
    ach22.gold = 100000;
    P22.addBagItem(ach22, "river_trout", 1);
    P22.addBagItem(ach22, "oak_log", 1);
    Cr22.craft(ach22, "smoked_trout");
    P22.addBagItem(ach22, "bronze_ingot", 1);
    var k22 = ach22.roster.kael.equipment.weapon;
    Cr22.upgrade(ach22, k22);
    var fresh22 = Achv22.collect(ach22, {});
    var freshIds22 = fresh22.map(function (r) { return r.id; });
    assert.ok(freshIds22.indexOf("first_spark") !== -1, "E38/D151: the first craft unlocks First Spark");
    assert.ok(freshIds22.indexOf("tempered") !== -1, "E38/D151: the first temper unlocks Tempered");
    assert.ok(freshIds22.indexOf("whetted_twice") === -1, "E38: +1 is not yet Whetted Twice");
    P22.addBagItem(ach22, "crucible_steel_bar", 1);
    Cr22.upgrade(ach22, k22);
    var fresh22b = Achv22.collect(ach22, {});
    assert.ok(fresh22b.map(function (r) { return r.id; }).indexOf("whetted_twice") !== -1,
      "E38/D151: a piece at +2 unlocks Whetted Twice");
    assert.strictEqual(Achv22.valueFor("gearMaxLevel", ach22, {}), 2, "E38: gearMaxLevel reads 2 at +2");
    // the whole recipe book -> Hearthkeeper
    var all22 = P22.createInitialPartyState();
    all22.gold = 0;
    P22.addGold(all22, 100000);
    [["oak_log", 10], ["copper_ore", 6], ["sinistral_crystal", 3], ["river_trout", 4], ["pale_carp", 1], ["amber_resin", 1]]
      .forEach(function (pair) { P22.addBagItem(all22, pair[0], pair[1]); });
    Cr22.craft(all22, "charcoal"); Cr22.craft(all22, "charcoal"); Cr22.craft(all22, "charcoal"); Cr22.craft(all22, "charcoal");
    Cr22.craft(all22, "bronze_ingot"); Cr22.craft(all22, "bronze_ingot");
    Cr22.craft(all22, "wrought_iron_bar"); Cr22.craft(all22, "wrought_iron_bar");
    Cr22.craft(all22, "crucible_steel_bar");
    Cr22.craft(all22, "smoked_trout"); Cr22.craft(all22, "salted_ration");
    Cr22.craft(all22, "bitter_draught"); Cr22.craft(all22, "ether_tincture");
    assert.strictEqual(all22.stats.recipesCrafted.length, 8, "E38/D151: all 8 recipe ids were recorded");
    assert.strictEqual(Achv22.valueFor("recipesCrafted", all22, {}), 8, "E38: recipesCrafted reads 8");
    assert.ok(Achv22.collect(all22, {}).map(function (r) { return r.id; }).indexOf("hearthkeeper") !== -1,
      "E38/D151: crafting every recipe unlocks Hearthkeeper");
    assert.strictEqual(Achv22.collect(all22, {}).length, 0, "E38: the collect is idempotent");

    // (f) the forge NPC (D168) — Master Tubal in Elcid Village answers with a forge event.
    var elcid22 = RPG.Data.INSTANCES.instance_elcid;
    var smith22 = elcid22.npcs.filter(function (n) { return n.id === "npc_smith"; })[0];
    assert.ok(smith22, "E38/D168: Elcid Village carries the forge NPC");
    assert.strictEqual(smith22.kind, "forge", "E38/D168: the smith's kind is forge");
    assert.strictEqual(smith22.name, "Master Tubal", "E38/D168: the smith is Master Tubal");
    assert.strictEqual(elcid22.grid[smith22.ty].charAt(smith22.tx), ".", "E38: the smith stands on a plain tile");
    var vw22 = new RPG.Engine.TileWorldEngine(P22.createInitialPartyState());
    vw22.enterInstance("instance_elcid");
    var liveSmith22 = vw22.npcs.filter(function (n) { return n.id === "npc_smith"; })[0];
    assert.ok(liveSmith22, "E38/D168: the forge NPC spawns in Elcid Village");
    assert.strictEqual(vw22.isTileWalkable(liveSmith22.tx - 1, liveSmith22.ty), true,
      "E38: the tile west of the smith is walkable (the player can stand there)");
    var lead22 = vw22.getLeader();
    function standAtForge22() {
      lead22.tx = liveSmith22.tx - 1;
      lead22.ty = liveSmith22.ty;
      lead22.facing = "right";
    }
    standAtForge22();
    var forgeEv22 = vw22.interact();
    assert.ok(forgeEv22 && forgeEv22.type === "forge", "E38/D168: interacting with the smith returns a forge event");
    assert.strictEqual(forgeEv22.npcId, "npc_smith", "E38/D168: the event names the NPC");
    assert.strictEqual(forgeEv22.npcName, "Master Tubal", "E38/D168: the event names the smith");
    assert.ok(typeof forgeEv22.greeting === "string" && forgeEv22.greeting.length > 0,
      "E38/D60: the first visit carries the greeting line");
    assert.strictEqual(vw22.activeDialog, null, "E38/D168: a forge interaction leaves no dialog to swallow the next press");
    standAtForge22();
    var forgeEv22b = vw22.interact();
    assert.ok(forgeEv22b && forgeEv22b.type === "forge", "E38: the smith answers every time");
    assert.strictEqual(forgeEv22b.greeting, null, "E38/D60: the greeting shows on the first visit only");
    vw22.enterInstance("instance_woods");
    assert.strictEqual(Object.keys(vw22.vendorGreeted).length, 0, "E38/D62: leaving the village clears the greeting flag");

    // (g) the wiring — main.js sink, battleUI modal, index.html markup + the craftUI render.
    var main22 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(main22.indexOf('worldEvent.type === "forge"') !== -1 && main22.indexOf("openForgeModal") !== -1,
      "E38/D168: main.js routes the forge world event into the forge modal");
    var bui22 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(bui22.indexOf("openForgeModal") !== -1 &&
      bui22.indexOf('forgeModal: document.getElementById("forge-modal")') !== -1,
      "E38: battleUI owns openForgeModal + the forge modal elements");
    assert.ok(bui22.indexOf('!!(this.els.forgeModal && !this.els.forgeModal.classList.contains("hidden"))') !== -1,
      "E38: isAnyModalOpen counts the forge modal (the world pauses while it is up)");
    assert.ok(bui22.indexOf('if (this.els.forgeModal) this.els.forgeModal.classList.add("hidden");') !== -1,
      "E38: closeAllModals closes the forge modal too");
    var html22 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html22.indexOf('id="forge-modal"') !== -1 && html22.indexOf('id="forge-modal-body"') !== -1,
      "E38: index.html carries the #forge-modal markup");
    assert.ok(html22.indexOf("The Forge — Craft &amp; Temper") !== -1,
      "E38: the forge modal heading is The Forge — Craft & Temper");
    assert.ok(html22.indexOf("src/data/items.js") < html22.indexOf("src/data/recipes.js") &&
      html22.indexOf("src/data/recipes.js") < html22.indexOf("src/engine/party.js"),
      "E38: recipes.js loads after items.js (data) and before the engine");
    assert.ok(html22.indexOf("src/engine/party.js") < html22.indexOf("src/engine/crafting.js") &&
      html22.indexOf("src/engine/crafting.js") < html22.indexOf("src/engine/runState.js"),
      "E38: crafting.js loads right after party.js");
    assert.ok(html22.indexOf("src/ui/shopUI.js") < html22.indexOf("src/ui/craftUI.js") &&
      html22.indexOf("src/ui/craftUI.js") < html22.indexOf("src/ui/viewMode.js"),
      "E38: craftUI.js loads after shopUI.js");
    assert.ok(fs.readFileSync(path.join(rootDir, "styles.css"), "utf8").indexOf(".forge-short") !== -1,
      "E38: the append-only E38 CSS block carries the forge tints");
    // the Forge window's pure render (headless: no querySelectorAll -> returns the model)
    var body22 = { innerHTML: "" };
    var model22 = RPG.UI.CraftUI.render(body22, {
      app: { partyState: ps22c }, npcName: "Master Tubal", greeting: "Bring me ore."
    });
    assert.ok(model22 && model22.recipes.length === 8 && model22.gold === Cr22.goldOf(ps22c),
      "E38: CraftUI.render builds the recipe model from the party");
    assert.strictEqual(model22.gear.length, ps22c.inventory.length, "E38: CraftUI.render lists every gear instance");
    assert.ok(body22.innerHTML.indexOf("Craft — Master Tubal") !== -1,
      "E38: the recipe section is headed Craft — <smith>");
    assert.ok(body22.innerHTML.indexOf("Smoked Trout") !== -1 && body22.innerHTML.indexOf("Crucible Steel Bar") !== -1,
      "E38: the Forge window lists the recipes by name");
    assert.ok(body22.innerHTML.indexOf("+2") !== -1 && body22.innerHTML.indexOf("MAX") !== -1,
      "E38: a +2 piece reads MAX in the temper list");
    assert.ok(body22.innerHTML.indexOf("Bring me ore.") !== -1, "E38: the first-visit greeting renders");
    assert.strictEqual(RPG.UI.CraftUI.statsLine({ str: 14, int: 5 }), "STR 14 · INT 5",
      "E38: the stats helper prints the tempered line");
  })

  .then(function () {
    // G23. E39 "Lantern Warden Ledger" (D170–D172, autopilot 2026-12-19) — quests + Journal.
    // The 8 authored entries (src/data/quests.js) + the pure engine (src/engine/quests.js):
    // every entry reads a durable counter the save already keeps (derived — no new save
    // field, SAVE_SCHEMA stays 4), the chain closes in order, and the closing entry flips
    // meta.campaignComplete (D171). Journal UI + its own top-bar button + the J key (D172).
    var Q23 = RPG.Engine.Quests;
    var Party23 = RPG.Engine.Party;
    var Achv23 = RPG.Engine.Achievements;
    var quests23 = RPG.Data.QUESTS;
    assert.ok(Array.isArray(quests23) && quests23.length === 8, "E39/D170: the Lantern Warden Ledger carries the full 8 entries");
    var qIds23 = quests23.map(function (q) { return q.id; });
    assert.strictEqual(qIds23.filter(function (id, i) { return qIds23.indexOf(id) === i; }).length, 8, "E39: every quest id is unique");
    assert.strictEqual(quests23.filter(function (q) { return q.main; }).length, 1, "E39: exactly one closing entry (main)");
    assert.strictEqual(quests23.filter(function (q) { return q.main; })[0].id, "q08", "E39/D171: The Ledger Closed is the closing entry");
    ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"].forEach(function (ch, i) {
      assert.strictEqual(quests23[i].order, i + 1, "E39: entry " + (i + 1) + " sits at order " + (i + 1));
      assert.strictEqual(quests23[i].chapter, ch, "E39: entry " + (i + 1) + " carries chapter " + ch);
    });
    quests23.forEach(function (q) {
      assert.ok(q.id && q.name && q.description && q.glyph && q.label, "E39: row " + q.id + " has an id, name, description, glyph and label");
      assert.ok(Q23.targetFor(q) > 0, "E39: row " + q.id + " has a positive target");
    });
    quests23.filter(function (q) { return q.statKey === "areaVisited"; }).forEach(function (q) {
      var instId = String(q.areaKey || "").replace(/^instance:/, "");
      assert.ok(RPG.Data.INSTANCES[instId], "E39: " + q.id + " names a real instance (" + q.areaKey + ")");
    });
    var qMain23 = RPG.Data.getQuest("q08");
    assert.strictEqual(qMain23.speciesId, "hollow_sovereign", "E39: the closing entry names The False Demiurge's species");
    assert.strictEqual(RPG.Data.ENEMIES.sinistral_warden.monsterId, qMain23.speciesId, "E39: that species is the boss's monsterId (markSpecies writes it on a win)");
    // fresh party: nothing closed, entry I active, the rest sealed.
    var fresh23 = Party23.createInitialPartyState();
    var snap23 = Q23.snapshot(fresh23, {});
    assert.strictEqual(snap23.total, 8, "E39: the snapshot reports 8 entries");
    assert.strictEqual(snap23.done, 0, "E39: a fresh party has closed nothing");
    assert.strictEqual(snap23.activeId, "q01", "E39: entry I is the active entry");
    assert.strictEqual(snap23.mainDone, false, "E39: the campaign is not finished");
    assert.strictEqual(snap23.campaignComplete, false, "E39: the north gate is sealed on a fresh save");
    assert.strictEqual(snap23.entries[0].state, "active", "E39: entry I reads active");
    assert.ok(snap23.entries.slice(1).every(function (e) { return e.state === "locked"; }), "E39: entries II–VIII read sealed");
    assert.strictEqual(Q23.doneCount(fresh23, {}), 0, "E39: doneCount is 0");
    assert.strictEqual(Achv23.valueFor("questsDone", fresh23, {}), 0, "E39/D151: valueFor(questsDone) reads the derived count");
    assert.strictEqual(Achv23.targetFor(RPG.Data.getAchievement("ledger_closed")), 8, "E39/D151: The Ledger Closed targets all 8 entries (questsTotal)");
    assert.strictEqual(Achv23.targetFor(RPG.Data.getAchievement("ledger_opened")), 1, "E39/D151: The Ledger Opens targets 1 entry");

    // progress off the counters + the chain order.
    Achv23.bump(fresh23, "steps", 99);
    assert.strictEqual(Q23.snapshot(fresh23, {}).activeId, "q01", "E39: 99 steps is not yet 100");
    assert.strictEqual(Q23.progressFor(RPG.Data.getQuest("q01"), fresh23, {}).pct, 99, "E39: the progress bar reads 99 %");
    Achv23.bump(fresh23, "steps", 1);
    var snap23b = Q23.snapshot(fresh23, {});
    assert.strictEqual(snap23b.done, 1, "E39: 100 steps closes entry I");
    assert.strictEqual(JSON.stringify(snap23b.doneIds), JSON.stringify(["q01"]), "E39: only entry I is closed");
    assert.strictEqual(snap23b.activeId, "q02", "E39: entry II opens next");

    // a later counter met early stays sealed until the chain reaches it.
    Achv23.bump(fresh23, "kills", 5);
    var snap23c = Q23.snapshot(fresh23, {});
    assert.strictEqual(snap23c.entries[3].state, "locked", "E39: entry IV stays sealed although its counter is met");
    assert.strictEqual(snap23c.entries[3].met, true, "E39: the entry's counter itself reads met");
    Achv23.markArea(fresh23, "instance:instance_elcid");
    Achv23.markArea(fresh23, "instance:instance_woods");
    var snap23d = Q23.snapshot(fresh23, {});
    assert.strictEqual(JSON.stringify(snap23d.doneIds), JSON.stringify(["q01", "q02", "q03", "q04"]), "E39: the chain cascades in order once the counters are met");
    assert.strictEqual(snap23d.activeId, "q05", "E39: entry V is the active entry");
    assert.strictEqual(Q23.valueFor(RPG.Data.getQuest("q02"), fresh23, {}), 1, "E39: areaVisited reads Elcid Village");
    assert.strictEqual(Q23.valueFor(RPG.Data.getQuest("q03"), fresh23, {}), 1, "E39: areaVisited reads Whispering Woods");
    assert.strictEqual(Q23.valueFor(RPG.Data.getQuest("q07"), fresh23, {}), 0, "E39: Sinistral Peak is not visited yet");

    // the rest of the Ledger: 2 chests, 1 craft, Sinistral Peak, the boss slain.
    Achv23.bump(fresh23, "chestsOpened", 2);
    Achv23.bump(fresh23, "crafted", 1);
    Achv23.markArea(fresh23, "instance:instance_tower");
    var snap23e = Q23.snapshot(fresh23, {});
    assert.strictEqual(snap23e.done, 7, "E39: seven entries closed");
    assert.strictEqual(snap23e.activeId, "q08", "E39: the closing entry is open");
    assert.strictEqual(snap23e.mainDone, false, "E39: the campaign waits on The False Demiurge");
    Achv23.markSpecies(fresh23, "hollow_sovereign");
    var snap23f = Q23.snapshot(fresh23, {});
    assert.strictEqual(snap23f.done, 8, "E39/D171: slaying The False Demiurge closes the Ledger");
    assert.strictEqual(snap23f.mainDone, true, "E39/D171: mainDone is true");
    assert.strictEqual(snap23f.activeId, null, "E39: no entry is active once the Ledger is closed");
    assert.strictEqual(snap23f.campaignComplete, true, "E39/D171: campaignComplete reads true through the main entry");
    assert.strictEqual(Q23.valueFor(RPG.Data.getQuest("q08"), fresh23, {}), 1, "E39: speciesSlain reads the boss species");
    assert.strictEqual(Q23.doneCount(fresh23, {}), 8, "E39: doneCount reads 8");
    assert.strictEqual(Q23.snapshot(fresh23, { campaignComplete: true }).campaignComplete, true, "E39/D171: meta.campaignComplete is honoured on its own (the Dev Tools switch stays)");
    // D151 scan: two Marks — the first entry closed and the full Ledger (41 goals).
    assert.strictEqual(RPG.Data.ACHIEVEMENTS.length, 41, "E39/D151: the Ledger adds 2 Marks -> 41 goals");
    var ledParty23 = Party23.createInitialPartyState();
    assert.strictEqual(Achv23.collect(ledParty23, {}).length, 0, "E39/D151: the two Ledger Marks never unlock for free");
    Achv23.bump(ledParty23, "steps", 100);
    var ledFresh23 = Achv23.collect(ledParty23, {}).map(function (r) { return r.id; });
    assert.ok(ledFresh23.indexOf("ledger_opened") !== -1, "E39/D151: the first closed entry unlocks The Ledger Opens");
    assert.ok(ledFresh23.indexOf("ledger_closed") === -1, "E39/D151: one entry is not yet The Ledger Closed");
    Achv23.markArea(ledParty23, "instance:instance_elcid");
    Achv23.markArea(ledParty23, "instance:instance_woods");
    Achv23.bump(ledParty23, "kills", 5);
    Achv23.bump(ledParty23, "chestsOpened", 2);
    Achv23.bump(ledParty23, "crafted", 1);
    Achv23.markArea(ledParty23, "instance:instance_tower");
    Achv23.markSpecies(ledParty23, "hollow_sovereign");
    var ledFresh23b = Achv23.collect(ledParty23, {}).map(function (r) { return r.id; });
    assert.ok(ledFresh23b.indexOf("ledger_closed") !== -1, "E39/D151: all 8 entries unlock The Ledger Closed");
    assert.strictEqual(Achv23.valueFor("questsDone", ledParty23, {}), 8, "E39: questsDone reads 8 after the full Ledger");
    assert.strictEqual(Achv23.collect(ledParty23, {}).length, 0, "E39: the collect is idempotent");
    // the derived state needs no save field: a snapshot round-trip keeps the counters, so the Ledger re-derives.
    var round23 = Party23.rehydrate(JSON.parse(JSON.stringify(Party23.serialize(fresh23))));
    assert.strictEqual(Q23.snapshot(round23, {}).done, 8, "E39: the Ledger re-derives from the saved counters (no new save field)");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "E39: SAVE_SCHEMA stays 4 (the Ledger adds no save shape)");

    // the wiring — main.js (the check + the campaign flip), battleUI (modal + button + J key),
    // index.html (#btn-journal, #journal-modal, script order), styles.css, JournalUI render.
    var main23 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(main23.indexOf("GameApp.prototype._checkQuests = function") !== -1, "E39: main.js owns _checkQuests");
    assert.ok(main23.indexOf("this._checkQuests();") !== -1, "E39: the E36 poll runs the Ledger check too");
    assert.ok(main23.indexOf("this.setRiftOpen(true); // persists meta.campaignComplete") !== -1,
      "E39/D171: the closing entry flips meta.campaignComplete through setRiftOpen(true)");
    assert.ok(main23.indexOf("Ledger entry closed — ") !== -1, "E39: a closed entry writes a world-log line");
    var bui23 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(bui23.indexOf("BattleUI.prototype.openJournalModal") !== -1 &&
      bui23.indexOf('journalModal: document.getElementById("journal-modal")') !== -1,
      "E39/D172: battleUI owns openJournalModal + the journal modal elements");
    assert.ok(bui23.indexOf('journalBtn: document.getElementById("btn-journal")') !== -1 &&
      bui23.indexOf('e.key === "j" || e.key === "J"') !== -1,
      "E39/D172: the Journal button + the J shortcut are wired");
    assert.ok(bui23.indexOf('!!(this.els.journalModal && !this.els.journalModal.classList.contains("hidden"))') !== -1,
      "E39: isAnyModalOpen counts the journal modal (the world pauses while it is up)");
    assert.ok(bui23.indexOf('if (this.els.journalModal) this.els.journalModal.classList.add("hidden");') !== -1,
      "E39: closeAllModals closes the journal modal too");
    var html23 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(html23.indexOf('id="btn-journal"') !== -1, "E39/D172: the top bar carries the Journal button");
    assert.ok(html23.indexOf('id="journal-modal"') !== -1 && html23.indexOf('id="journal-modal-body"') !== -1 &&
      html23.indexOf("<h2>Lantern Warden Ledger</h2>") !== -1,
      "E39: index.html hosts the Lantern Warden Ledger window");
    assert.ok(html23.indexOf("src/data/achievements.js") < html23.indexOf("src/data/quests.js") &&
      html23.indexOf("src/data/quests.js") < html23.indexOf("src/data/talentTree.js"),
      "E39: quests.js loads right after the achievements data");
    assert.ok(html23.indexOf("src/engine/achievements.js") < html23.indexOf("src/engine/quests.js") &&
      html23.indexOf("src/engine/quests.js") < html23.indexOf("src/engine/talentTree.js"),
      "E39: the quests engine loads right after the achievements engine");
    assert.ok(html23.indexOf("src/ui/achievementsUI.js") < html23.indexOf("src/ui/journalUI.js") &&
      html23.indexOf("src/ui/journalUI.js") < html23.indexOf("src/ui/creatorUI.js"),
      "E39: journalUI.js loads after achievementsUI.js");
    assert.ok(fs.readFileSync(path.join(rootDir, "styles.css"), "utf8").indexOf(".quest-row.is-active") !== -1,
      "E39: the append-only E39 CSS block carries the ledger tints");
    // the Journal window's pure render (headless: no querySelectorAll needed)
    var body23 = { innerHTML: "" };
    var model23 = RPG.UI.JournalUI.render(body23, { app: { partyState: fresh23, gameMeta: {} } });
    assert.ok(model23 && model23.total === 8 && model23.done === 8, "E39: JournalUI.render builds the ledger model from the party");
    assert.ok(body23.innerHTML.indexOf("Lantern Warden Ledger") !== -1, "E39: the Journal window is headed Lantern Warden Ledger");
    assert.ok(body23.innerHTML.indexOf("The Ledger Closed") !== -1 && body23.innerHTML.indexOf("The Unlit Road") !== -1,
      "E39: the Journal window lists the entries by name");
    assert.ok(body23.innerHTML.indexOf("✓ Closed") !== -1 && body23.innerHTML.indexOf("8 of 8 entries closed") !== -1,
      "E39: closed entries read Closed and the header counts them");
    assert.ok(body23.innerHTML.indexOf("North Phenomenon Gate: <strong>open</strong>") !== -1,
      "E39/D171: the Journal header names the gate as open once the Ledger is closed");
    var freshBody23 = { innerHTML: "" };
    RPG.UI.JournalUI.render(freshBody23, { app: { partyState: Party23.createInitialPartyState(), gameMeta: {} } });
    assert.ok(freshBody23.innerHTML.indexOf("quest-row is-active") !== -1 && freshBody23.innerHTML.indexOf("Sealed — close entry") !== -1,
      "E39: a fresh party shows entry I active and the rest sealed");
    assert.ok(freshBody23.innerHTML.indexOf("North Phenomenon Gate: <strong>sealed</strong>") !== -1,
      "E39/D171: the Journal header names the gate as sealed on a fresh save");
  })

  .then(function () {
    // G24. E79 "Breathing Room" — the lens wiring (D253, visual upgrade #1, D261).
    // The world lens is the picked 40° · 32 · 30° · yaw 0; the camera target aims
    // 1.5 u north of the leader (lower-centre) and the soft ocean-edge clamp
    // (6 tiles of reach, 35 % give) holds the frame's ground edges near the shore.
    var sb24 = createSandbox();
    ["src/version.js", "src/render/spriteAssets.js", "src/data/heroes.js", "src/data/worldMaps.js",
      "src/render3d/palette.js", "src/render3d/projection.js", "src/render3d/textures.js",
      "src/render3d/sceneWorld.js", "src/render3d/world3d.js"].forEach(function (f) { loadScript(sb24, f); });
    var P24 = sb24.RPG.Render3D.Projection, W24 = sb24.RPG.Render3D.World3D, SW24 = sb24.RPG.Render3D.SceneWorld;
    var MAP24 = sb24.RPG.Data.OVERWORLD_MAP;
    var wd24 = P24.CAMERAS.worldDiorama;
    assert.ok(wd24.pitchDeg === 40 && wd24.distance === 42 && wd24.fovDeg === 30 && wd24.yawDeg === 0,
      "G24/D253: worldDiorama = pitch 40 · distance 32 · fov 30 · yaw 0");
    assert.strictEqual(W24.PITCH_DEG, 40, "G24/D253: World3D.PITCH_DEG is 40");
    assert.strictEqual(W24.AHEAD, 1.5, "G24/D253: AHEAD is 1.5 u north of the leader");
    assert.ok(W24.SHORE && W24.SHORE.reach === 6 && W24.SHORE.give === 0.35,
      "G24/D253: SHORE is 6 tiles of reach + 35 % give");
    assert.ok(typeof W24.softClampTarget === "function" && typeof W24.frameHalf === "function" &&
      typeof W24.frameDepth === "function" && typeof W24.landBounds === "function",
      "G24: the clamp helpers are exported off World3D");
    assert.ok(W24.farFor(W24.lens()) >= 102, "G24/D253: farFor follows the pulled-back lens (32 + 70)");
    var bd24 = P24.CAMERAS.battleDiorama;
    assert.ok(bd24.pitchDeg === 20 && bd24.fovDeg === 40 && bd24.distance === 12.5 && bd24.yawDeg === 0 &&
      bd24.target[0] === 0 && bd24.target[1] === 0.5 && bd24.target[2] === 1.5,
      "G24/G26: the battle lens is the D263 Front Rank pick (pitch 20 · fov 40 · distance 12.5 · yaw 0 · target [0, 0.5, 1.5])");
    // the real island: land bounds + the clamp, driven through the shipped lens
    var desc24 = SW24.build(MAP24, { bridges: true, steps: true });
    var L24 = W24.landBounds(desc24);
    assert.ok(L24 && L24.maxX - L24.minX > 20 && L24.maxZ - L24.minZ > 18,
      "G24: landBounds finds the island, got " + JSON.stringify(L24));
    assert.ok(L24.minX > -MAP24.cols * 0.5 && L24.maxX < MAP24.cols * 0.5 &&
      L24.minZ > -MAP24.rows * 0.5 && L24.maxZ < MAP24.rows * 0.5,
      "G24: the land bounds sit inside the 36 x 28 grid (land, not the water rim)");
    function unit24(tx, ty) {
      // the tile centre (tx + 0.5, ty + 0.5) in unit space — the 3D pass's actor + focus
      // anchor since the "standing on the tile" fix (v0.8.24-alpha.001; was ty + 0.74)
      return {
        x: (tx + 0.5) - 0.5 - (desc24.cols - 1) * 0.5,
        z: (ty + 0.5) - 0.5 - (desc24.rows - 1) * 0.5
      };
    }
    function shot24(tx, ty, clampOn, o) {
      var p = W24.lens();
      var u = unit24(tx, ty);
      var t = [u.x, 0.4, u.z - W24.AHEAD];
      p.target = t;
      if (clampOn) t = W24.softClampTarget(t, p, desc24, o);
      p.target = P24.snapTarget(t, p);
      var feet = P24.project([u.x, 0, u.z], p, P24.STAGE);
      return { target: t, y: feet.y };
    }
    // the leader sits lower-centre at the 2x spawn (26, 16) (y > the 230 stage centre) — clamped too
    var sRaw24 = shot24(26, 16, false), sCl24 = shot24(26, 16, true);
    assert.ok(sRaw24.y > 250 && sCl24.y > 250,
      "G24/D253: the 1.5 u look-ahead keeps the leader lower-centre at spawn (y " + sRaw24.y.toFixed(0) + " / " + sCl24.y.toFixed(0) + " of 460)");
    assert.ok(Math.abs(sCl24.y - sRaw24.y) < 3,
      "G24/D253: the clamp leaves the spawn frame alone (the far edge is the horizon, not the shore)");
    // the north highland (26, 2): still lower-centre — the far edge is NOT held
    var nCl24 = shot24(26, 2, true), nFar24 = shot24(26, 2, true, { far: true });
    assert.ok(nCl24.y > 250, "G24/D253: at the north highland the leader still sits lower-centre (y " + nCl24.y.toFixed(0) + ")");
    assert.ok(nFar24.target[2] > nCl24.target[2],
      "G24: { far: true } is the sheet's page-local reading (the top edge held too — the camera pinned south)");
    // the west shore (4, 8): the clamp pulls the frame back east, inside 6 tiles of reach
    var wRaw24 = shot24(4, 8, false), wCl24 = shot24(4, 8, true);
    var pW24 = W24.lens(); pW24.target = [wRaw24.target[0], 0.4, wRaw24.target[2]];
    var hw24 = W24.frameHalf(pW24);
    var lo24 = (L24.minX - W24.SHORE.reach) + hw24;
    assert.ok(wCl24.target[0] > wRaw24.target[0] + 3,
      "G24/D253: the west-shore clamp drags the camera back east (" + wRaw24.target[0].toFixed(1) + " -> " + wCl24.target[0].toFixed(1) + ")");
    assert.ok(Math.abs(wCl24.target[0] - (lo24 + (wRaw24.target[0] - lo24) * W24.SHORE.give)) < 0.05,
      "G24/D253: beyond the 6-tile hold the leader only drags the camera 35 % of the overflow");
    // inside the hold nothing moves — an inland road tile (28, 22) stays put
    var c24 = shot24(28, 22, true);
    assert.ok(Math.abs(c24.target[0] - unit24(28, 22).x) < 0.05, "G24: an inland target is left where the leader is");
    // the renderer path: AHEAD + the clamp before the D227 snap
    var w3r24 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    assert.ok(w3r24.indexOf("W3.AHEAD") !== -1 && w3r24.indexOf("tgt = W3.softClampTarget(tgt, preset, this._desc);") !== -1,
      "G24: _syncCamera3D aims AHEAD and runs the soft clamp");
    assert.ok(w3r24.indexOf("tgt = W3.softClampTarget(tgt, preset, this._desc);") < w3r24.indexOf("if (WORLD_POLISH) tgt = Pj.snapTarget(tgt, preset);"),
      "G24: the clamp runs before the D227 whole-pixel snap (the target lands on the snapped, held position)");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G24: SAVE_SCHEMA stays 4 (E79 is visual only — no save field)");
  })

  .then(function () {
    // G25. E72 "Diegetic Motion" — batch 1 (D236, visual upgrade #4, D261). The
    // cheap overworld life: the Elcid beacon breath, the chimney smoke, the
    // bridge-post lantern sway, the woods spore motes and the three moored boats.
    var sb25 = createSandbox();
    ["src/version.js", "src/data/worldMaps.js",
      "src/render3d/palette.js", "src/render3d/sceneWorld.js",
      "src/render3d/worldMotion.js"].forEach(function (f) { loadScript(sb25, f); });
    var WM25 = sb25.RPG.Render3D.WorldMotion, SW25 = sb25.RPG.Render3D.SceneWorld;
    var INST25 = sb25.RPG.Data.INSTANCES, MAP25 = sb25.RPG.Data.OVERWORLD_MAP;
    assert.ok(WM25 && typeof WM25.build === "function", "G25: WorldMotion loads headless with build()");
    assert.ok(WM25.BOATS.count === 3 && WM25.BOATS.max === 4, "G25/D236: the boat count parameter defaults to 3 (max 4)");
    assert.strictEqual(WM25.BOATS.scale, 2.2, "G25/Ticket 14b: the moored boats are scaled 2.2x (readable as riverboats)");
    assert.strictEqual(WM25.BEACON.period, 3.6, "G25: the beacon breathes on a slow 3.6 s sine");
    // the pure wave functions
    assert.strictEqual(WM25.breath(0, 3.6, 0.16), 1, "G25: breath(0) = 1");
    assert.ok(Math.abs(WM25.breath(3.6 / 4, 3.6, 0.16) - 1.16) < 1e-9, "G25: a quarter cycle = 1 + amp");
    assert.strictEqual(WM25.sway(0, 0, 2.4, 9), 0, "G25: sway(0) = 0");
    assert.ok(Math.abs(WM25.sway(2.4 / 4, 0, 2.4, 9) - 9 * Math.PI / 180) < 1e-9,
      "G25: a quarter cycle = the full sway angle");
    assert.strictEqual(WM25.bob(0, 0, 2.6, 0.03), 0, "G25: bob(0) = 0");
    var s0 = WM25.smokeOf(0, 0), sMid = WM25.smokeOf(WM25.SMOKE.period * 0.5, 0);
    assert.ok(s0.u === 0 && s0.alpha === 0, "G25: the smoke puff starts at the chimney mouth, transparent");
    assert.ok(sMid.y > 1 && sMid.scale > 1.4 && sMid.alpha > 0,
      "G25: half a cycle up the puff has climbed, grown and is visible");
    // the Elcid town (E81): the brass lamp streetlamps (D266) + smoke + boats
    var dv25 = SW25.build(INST25.instance_elcid, { steps: true });
    var lamps25 = WM25.lampsOf(dv25);
    assert.strictEqual(lamps25.length, 10, "G25/E81: the town carries ten brass lamp streetlamps (D266)");
    var bc25 = WM25.beaconOf(dv25);
    assert.ok(bc25 && bc25.radius === 1.7 && bc25.tx === 31 && bc25.ty === 32 &&
      Math.abs(bc25.x - ((31 - 31.5) - 1.15)) < 1e-9 && Math.abs(bc25.z - (32 - 29.5)) < 1e-9,
      "G25/E81 + Ticket 14b: the first streetlamp stands at the Town Well (31, 32), offset onto the west curb (x -1.65), at r 1.7, got " + JSON.stringify(bc25));
    assert.strictEqual(WM25.beaconOf(dv25, { beaconRadius: 1.4 }).radius, 1.4,
      "G25/D236: beaconRadius is the radius parameter (the later oil / Mirror-Tax hook)");
    assert.ok(lamps25.every(function (l) {
      var t25 = dv25.tiles.filter(function (t) { return t.tx === l.tx && t.ty === l.ty; })[0];
      return !!t25 && t25.kind === "lane" && (Math.abs(l.ox) > 0.2 || Math.abs(l.oz) > 0.2) &&
        Math.abs(l.x - (t25.x + (l.ox || 0))) < 1e-9 && Math.abs(l.z - (t25.z + (l.oz || 0))) < 1e-9;
    }), "G25/Ticket 14b: every brass lamp stands on a cobbled lane, offset off its tile centre onto the curb");
    var dw25 = SW25.build(MAP25, { bridges: true, steps: true });
    assert.strictEqual(WM25.beaconOf(dw25), null, "G25: no beacon outside Elcid");
    var sm25 = WM25.smokeAnchors(dv25);
    assert.ok(sm25.length === 3 && sm25[0].y > 1.4, "G25: 3 chimney smoke columns rise off the Elcid inn roof");
    assert.strictEqual(WM25.smokeAnchors(dw25).length, 0, "G25: smoke only at Elcid");
    var ln25 = WM25.lanternAnchors(dv25);
    assert.strictEqual(ln25.length, 0, "G25: the village crossing is flat tiles in 3D — no post lanterns there");
    var bo25 = WM25.boatsOf(dv25);
    assert.strictEqual(bo25.length, 3, "G25/D236: three moored boats by default");
    assert.strictEqual(WM25.boatsOf(dv25, 4).length, 4, "G25/D236: the count parameter flips 3 -> 4");
    assert.strictEqual(WM25.boatsOf(dv25, 0).length, 0, "G25: boats 0 = none");
    var wet25 = {};
    dv25.tiles.forEach(function (t) { if (t.kind === "water") wet25[t.tx + "," + t.ty] = true; });
    bo25.forEach(function (b, i) {
      var sp = WM25.BOATS.spots[i];
      assert.ok(wet25[sp.tx + "," + sp.ty], "G25: boat " + i + " is moored on a water tile (" + sp.tx + "," + sp.ty + ")");
    });
    // the overworld: lanterns on the two crossings + the woods motes
    var lnw25 = WM25.lanternAnchors(dw25);
    assert.strictEqual(lnw25.length, 0, "G25/T0109: lanterns hang off bridge posts only — the overworld has no bridges any more (natural isthmuses), so 0 (T0103 had 8)");
    assert.ok(lnw25.length <= WM25.LANTERN.max, "G25: the lantern list stops at LANTERN.max");
    assert.strictEqual(WM25.motesOf(dv25).length, 0, "G25: no motes at Elcid");
    var mo25 = WM25.motesOf(SW25.build(INST25.instance_woods, { steps: true }));
    assert.strictEqual(mo25.length, WM25.MOTES.count, "G25: the woods instance carries the full mote scatter");
    assert.strictEqual(WM25.motesOf(SW25.build(INST25.instance_tower, { steps: true })).length, 0,
      "G25: no motes in the dungeon");
    // the wiring: world3d builds + ticks the module, index.html loads it before world3d.js
    var w3s25 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3d.js"), "utf8");
    assert.ok(w3s25.indexOf("WMo.build(scene, desc, { camera: camera, opts: o.motion || null })") !== -1 &&
      w3s25.indexOf("if (motion) motion.update(time);") !== -1, "G25: world3d.js builds + ticks WorldMotion");
    var h25 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    var q25 = sb25.RPG.VERSION.tag.replace(/^v/, "");
    assert.ok(h25.indexOf('<script src="src/render3d/worldMotion.js?v=' + q25 + '"></script>') !== -1,
      "G25: index.html loads worldMotion.js with ?v=");
    assert.ok(h25.indexOf("src/render3d/worldMotion.js") < h25.indexOf("src/render3d/world3d.js"),
      "G25: worldMotion.js loads before world3d.js");
    var m25src = fs.readFileSync(path.join(rootDir, "src", "render3d", "worldMotion.js"), "utf8");
    assert.ok(m25src.indexOf("m.castShadow = false;") !== -1, "G25/D220: no extra shadow casters");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G25: SAVE_SCHEMA stays 4 (E72 is presentation only)");
  })

  .then(function () {
    // G26. E72 "Diegetic Motion" — batch 2 D89 style sheet (D236 · D89 · D220 · D264 open,
    // 2026-12-19, docs/tooling only). The sheet docs/samples/e72-diegetic-motion-sample.html
    // draws the framing + drift proposals live from the real OVERWORLD_MAP + render3d
    // modules at the shipped D253 lens; nothing is wired.
    var e72src = fs.readFileSync(path.join(rootDir, "docs", "samples", "e72-diegetic-motion-sample.html"), "utf8");
    var abb26 = fs.readFileSync(path.join(rootDir, "docs", "3D_BIBLE.md"), "utf8");
    assert.ok(abb26.indexOf("14.15 Diegetic Motion — batch 2") !== -1, "G26: docs/ASSET_BIBLE.md must carry §14.15 (the batch-2 spec)");
    ["D236", "D89", "D220", "D218", "D122", "D140", "D253", "D264", "§14.15", "spike only", "style-sheet page (D89)"].forEach(function (t) {
      assert.ok(e72src.indexOf(t) !== -1, "G26: the e72 sheet must name " + t);
    });
    ["src/render3d/world3d.js", "src/render3d/worldMotion.js", "src/render3d/sceneWorld.js",
      "src/render3d/waterMesh.js", "src/data/worldMaps.js"].forEach(function (t) {
      assert.ok(e72src.indexOf('src="../../' + t + '"') !== -1, "G26: the e72 sheet must load " + t);
    });
    ["SW.build", "W3.buildScene", "W3.lens", "W3.softClampTarget", "rimColumns", "roadCaps", "roadShoulders",
      "applyRidge", "applyCaps", "applyAnchors", "drawPines", "drawSignposts", "drawDrift"].forEach(function (t) {
      assert.ok(e72src.indexOf(t) !== -1, "G26: the e72 sheet must use " + t);
    });
    assert.ok(e72src.indexOf("fetch(") === -1 && e72src.indexOf("TextureLoader") === -1, "G26: the e72 sheet stays file:// safe");
    assert.ok(e72src.indexOf("only=") !== -1, "G26: the e72 sheet carries the ?only=N scratch helper");
    assert.ok(e72src.indexOf("SHIPPED = { pitch: 40, distance: 32, fov: 30 }") !== -1,
      "G26: every frame uses the shipped D253 lens (40 / 32 / 30)");
    ["RIDGE = { depth: 2, rimRow: 3, near: 0.40, far: 0.68, step: 0.42, lift: 0.22, pines: 8 }",
      "CAPS = { mix: 0.5, shoulder: 0.30 }", "SIGNPOSTS = [[18, 13], [17, 25]]"].forEach(function (t) {
      assert.ok(e72src.indexOf(t) !== -1, "G26: the e72 sheet must carry " + t);
    });
    // the sheet's numbers, re-read off the real map (the same rules the page uses)
    var sb26 = createSandbox();
    ["src/version.js", "src/data/worldMaps.js", "src/render3d/palette.js", "src/render3d/sceneWorld.js",
      "src/render3d/waterMesh.js", "src/render3d/worldMotion.js"].forEach(function (f) { loadScript(sb26, f); });
    var MAP26 = sb26.RPG.Data.OVERWORLD_MAP, SW26 = sb26.RPG.Render3D.SceneWorld;
    function g26(tx, ty) {
      if (ty < 0 || ty >= MAP26.rows || tx < 0 || tx >= MAP26.cols) return "~";
      return MAP26.grid[ty].charAt(tx);
    }
    var N426 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    var rim26 = [], i26, j26;
    for (i26 = 0; i26 < MAP26.cols; i26++) {
      for (j26 = 0; j26 < MAP26.rows; j26++) {
        if (g26(i26, j26) === "~") continue;
        if (j26 <= 3) rim26.push({ tx: i26, ty: j26, glyph: g26(i26, j26) });
        break;
      }
    }
    assert.strictEqual(rim26.length, 44, "G26/T52: the ridge band covers 44 north-rim columns (first land row <= 3)");
    var by26 = { "^": 0, ".": 0, "s": 0 };
    rim26.forEach(function (r) { by26[r.glyph] = (by26[r.glyph] || 0) + 1; });
    assert.ok(by26["^"] === 28 && by26["s"] === 6 && by26["."] === 10,
      "G26/T52/T0103: 28 mountain · 6 highland (the 6x6 plateau) · 10 plain rim columns, got " + JSON.stringify(by26));
    assert.strictEqual(rim26.length * 2, 88, "G26/T52: the ridge band is 88 columns (44 x depth 2)");
    var road26 = [];
    for (j26 = 0; j26 < MAP26.rows; j26++) for (i26 = 0; i26 < MAP26.cols; i26++) if (g26(i26, j26) === "d") road26.push([i26, j26]);
    // T0109: every road is ONE tile wide — 88 road tiles (north road 6 · the main network 82:
    // south road col 27 rows 20-39 + the row-40 east-west road cols 27-58 + the east road col 58
    // rows 20-39 + the causeway road row 20 cols 48-57), 2 road caps (the only road tiles that
    // meet a gate: the V door's north and south mouths — there are no `=` bridges any more) and
    // 169 worn shoulders.
    assert.strictEqual(road26.length, 88, "G26/T0109: 88 road tiles once every road is 1 tile wide (152 → 88)");
    var caps26 = road26.filter(function (t) {
      return N426.some(function (d) { var g = g26(t[0] + d[0], t[1] + d[1]); return g === "=" || "VGD".indexOf(g) >= 0; });
    });
    assert.strictEqual(caps26.length, 2, "G26/T0109: 2 road caps (the V door's two mouths (27,17) + (27,20); no bridges left)");
    var sh26 = [];
    for (j26 = 0; j26 < MAP26.rows; j26++) for (i26 = 0; i26 < MAP26.cols; i26++) {
      var gg26 = g26(i26, j26);
      if ("d~^=VGD".indexOf(gg26) >= 0) continue;
      if (N426.some(function (d) { return g26(i26 + d[0], j26 + d[1]) === "d"; })) sh26.push([i26, j26]);
    }
    assert.strictEqual(sh26.length, 169, "G26/T0109: 169 worn-shoulder tiles touch the 1-tile roads (152 → 169: more road edge per road tile)");
    // T0109: a 1-wide road has real ends (the old "no tile with <= 1 road neighbour" test only held
    // because every road was 2 wide). The honest invariants now: no orphan tile (every road tile
    // touches another road tile), the network is exactly TWO connected components — the 6-tile
    // north road and the 82-tile main network (the V door sits between them: the town is the link)
    // — and the only open ends are the four deliberate termini below.
    var roadSet26 = {};
    road26.forEach(function (t) { roadSet26[t[0] + "," + t[1]] = true; });
    var ends26 = [], orphans26 = 0;
    road26.forEach(function (t) {
      var n = 0;
      N426.forEach(function (d) { if (g26(t[0] + d[0], t[1] + d[1]) === "d") n++; });
      if (n === 0) orphans26++;
      if (n === 1) ends26.push(t[0] + "," + t[1]);
    });
    assert.strictEqual(orphans26, 0, "G26/T0109: no orphan road tile (every road tile touches another road tile)");
    assert.strictEqual(ends26.sort().join(" "), "27,12 27,17 27,20 48,20",
      "G26/T0109: the only road ends are the north road's tip (27,12), the V door's two mouths (27,17) + (27,20) and the causeway isthmus' west bank (48,20), got " + ends26.join(" "));
    var comps26 = [], seenR26 = {};
    road26.forEach(function (t) {
      var k0 = t[0] + "," + t[1];
      if (seenR26[k0]) return;
      var stack = [t], size = 0;
      seenR26[k0] = true;
      while (stack.length) {
        var c = stack.pop(); size++;
        N426.forEach(function (d) {
          var nk = (c[0] + d[0]) + "," + (c[1] + d[1]);
          if (roadSet26[nk] && !seenR26[nk]) { seenR26[nk] = true; stack.push([c[0] + d[0], c[1] + d[1]]); }
        });
      }
      comps26.push(size);
    });
    assert.strictEqual(comps26.sort(function (a, b) { return a - b; }).join(","), "6,82",
      "G26/T0109: the road network is exactly two connected pieces (north road 6 + main network 82), got " + comps26.join(","));
    // the two gate anchors the sheet hangs its boxes on
    var dw26 = SW26.build(MAP26, { bridges: true, steps: true });
    var gates26 = dw26.props.filter(function (p) { return p.kind === "gate"; });
    var gv26 = gates26.filter(function (p) { return p.glyph === "V"; })[0];
    var gc26 = gates26.filter(function (p) { return p.glyph === "G"; })[0];
    assert.ok(gv26 && Math.abs(gv26.x - (27 - 35.5)) < 1e-9, "G26/T0109: the Elcid gate stands at the 3x2 (26-28, 18-19) portal (x -8.5)");
    assert.ok(gc26 && Math.abs(gc26.x - (45.5 - 35.5)) < 1e-9, "G26/T52: the Whispering Woods gate stands at the (44-47, 10-11) portal (x 10)");
    // the sheet's constants agree with the Asset Bible §14.15
    ["**24** north-rim columns", "**7** road tiles", "**67** ground tiles", "**26** pale dashes",
      "**8** (`RIDGE.pines`)"].forEach(function (t) {
      assert.ok(abb26.indexOf(t) !== -1, "G26: ASSET_BIBLE §14.15 must carry " + t);
    });
    // E72 batch 2 was wired in v0.8.25-alpha.001 after the user signed D264 off (2026-12-19):
    // the constants + transforms now live in worldMotion.js (block G31 proves them); the
    // fog-tint alternative (FOG_DRIFT) was NOT taken — the streak overlay ships instead
    var wm26 = fs.readFileSync(path.join(rootDir, "src", "render3d", "worldMotion.js"), "utf8");
    ["RIDGE", "CAPS", "ANCHORS", "DRIFT", "applyRidge", "applyCaps", "applyAnchors", "dress", "pineModels"].forEach(function (t) {
      assert.ok(wm26.indexOf(t) !== -1, "G26/D264: " + t + " is in worldMotion.js (batch 2 wired — SIGNPOSTS removed by T45)");
    });
    assert.ok(wm26.indexOf("FOG_DRIFT") === -1, "G26/D264: the fog-tint alternative (FOG_DRIFT) was not taken");
    assert.ok(fs.readFileSync(path.join(rootDir, "scripts", "validate-art.js"), "utf8").indexOf("e72-diegetic-motion-sample.html") !== -1,
      "G26: validate-art.js must cover the e72 sheet");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G26: SAVE_SCHEMA stays 4 (E72 batch 2 is docs/tooling only)");
  })

  .then(function () {
    // G27. E74 "The Nine Blocks" — the gate move + the Watchtower + the road stub + the
    // 3 x 3 world-block grid seam, WIRED (D238 · D242 · D243 · D249 · D259: the D89 sheet
    // docs/samples/e74-nine-blocks-sample.html picks — gate tile B (13-14, 6), Watchtower
    // east flank cols 15-16 row 6). The POI / NPC placement table stays with E50 (Virgil
    // the Unlit is not placed yet).
    var WB27 = RPG.Data.WORLD_BLOCKS;
    var OW27 = RPG.Data.OVERWORLD_MAP;
    assert.ok(WB27 && WB27.cols === 3 && WB27.rows === 3 && WB27.layout.length === 3 &&
      WB27.layout.every(function (r) { return r.length === 3; }),
      "G27/D238: RPG.Data.WORLD_BLOCKS is the 3 x 3 world-block grid");
    assert.strictEqual(JSON.stringify(WB27.SOCKET_TYPES), JSON.stringify(["road", "river", "ridge"]),
      "G27/D238: the three socket types are road · river · ridge");
    assert.strictEqual(WB27.blockAt(1, 1).id, "overworld_main",
      "G27/D238: the centre block (col 1, row 1) is the shipped island (overworld_main)");
    assert.strictEqual(WB27.blockAt(0, 0).id, "ashbound_foundry",
      "G27/D238: the top-left block is the Ashbound Foundry");
    assert.strictEqual(WB27.blockAt(0, 0).name, "Ashbound Foundry", "G27: the Foundry block carries its name");
    assert.strictEqual(WB27.blockAt(0, 0).built, false, "G27/D238: the Foundry block is filed, not authored yet");
    assert.strictEqual(WB27.blockAt(2, 2), null, "G27/D238: the seven later blocks are empty cells");
    assert.strictEqual(WB27.blockAt(-1, 0), null, "G27: a cell outside the grid is null, never a throw");
    var vest27 = WB27.blockOfMap("overworld_main");
    assert.ok(vest27 && vest27.name === "The Vestibule" && vest27.col === 1 && vest27.row === 1 && vest27.built === true,
      "G27: blockOfMap('overworld_main') is The Vestibule, the centre block");
    assert.strictEqual(vest27.cols, OW27.cols, "G27: the block record's width matches the real map (48)");
    assert.strictEqual(vest27.rows, OW27.rows, "G27: the block record's height matches the real map (36)");
    // the seam: the north ridge socket on the tile pair the gate freed
    var socks27 = WB27.socketsOf("overworld_main");
    assert.strictEqual(socks27.length, 1, "G27/D238: the Vestibule carries one socket record (the north ridge seam)");
    var sock27 = socks27[0];
    assert.strictEqual(sock27.nodeId, "vestibule_north", "G27/D238: the socket node is vestibule_north");
    assert.ok(sock27.position.tx === 26 && sock27.position.ty === 0, "G27/Ticket 42: the anchor node sits at local tile (26, 0)");
    assert.strictEqual(sock27.w, 2, "G27: the anchor is the 2-tile pair (cols 17-18)");
    assert.strictEqual(sock27.socketType, "ridge", "G27/D238: the north seam is a ridge socket");
    assert.ok(WB27.SOCKET_TYPES.indexOf(sock27.socketType) !== -1, "G27/D238: the socketType is one of the contract's three");
    assert.ok(sock27.targetRef && sock27.targetRef.blockId === null && sock27.targetRef.nodeId === null,
      "G27/D238: targetRef stays empty until the north block (col 1, row 0) is authored");
    assert.strictEqual(WB27.socketAt("overworld_main", 26, 0), sock27, "G27/Ticket 42: socketAt finds the anchor on (26, 0)");
    assert.strictEqual(WB27.socketAt("overworld_main", 27, 0), sock27, "G27/Ticket 42: socketAt finds the anchor's second tile (27, 0)");
    assert.strictEqual(WB27.socketAt("overworld_main", 25, 0), null, "G27: the tile west of the anchor is not a seam");
    assert.strictEqual(WB27.socketAt("instance_elcid", 17, 0), null, "G27: an instance has no sockets (null, never a throw)");
    assert.ok(OW27.grid[0].charAt(26) === "s" && OW27.grid[0].charAt(27) === "s" && OW27.wildTiles.s,
      "G27/Ticket 42: the ridge socket anchors on the real `s` highland pair (26-27, 0)");
    // the road to the gate (T0103): the 2-tile north road (cols 27-28, rows 12-17) runs up from
    // Elcid; the Phenomenon Gate (T0093) now stands on the 6x6 highland plateau (26, 2, 4x2)
    var w27 = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
    w27.enterOverworld({ tx: 27, ty: 16 });
    assert.ok(w27.getLeader().tx === 27 && w27.getLeader().ty === 16, "G27/T0103: the party starts on the 2-tile north road at (27, 16)");
    assert.strictEqual(w27.isTileWalkable(27, 15), true, "G27: the road tile (27, 15) is walkable");
    assert.strictEqual(w27.isTileWalkable(27, 14), true, "G27: the road tile (27, 14) is walkable");
    assert.strictEqual(w27.isTileWalkable(27, 13), true, "G27: the road tile (27, 13) is walkable");
    assert.strictEqual(w27.isTileWalkable(27, 12), true, "G27: the road tile (27, 12) is walkable");
    w27.safeSteps = 0; // the road: no wild roll can fire on the road steps
    w27._tryStartStep("up");
    var step127 = w27._onStepComplete(); // (27, 15) — road
    assert.strictEqual(step127, null, "G27: the first step up the road is road (no encounter)");
    w27._tryStartStep("up");
    assert.strictEqual(w27.getLeader().ty, 14, "G27: the second step lands on the road row (14)");
    var step227 = w27._onStepComplete(); // (27, 14) — road
    assert.strictEqual(step227, null, "G27: the second step up the road is road (no encounter)");
    // the plateau is reachable on foot from the road (4-neighbour flood from (27, 16) to (27, 3))
    var seen27 = {}, q27 = [[27, 16]], found27 = false;
    seen27["27,16"] = true;
    while (q27.length && !found27) {
      var c27 = q27.shift();
      if (c27[0] === 27 && c27[1] === 3) { found27 = true; break; }
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d27) {
        var nx27 = c27[0] + d27[0], ny27 = c27[1] + d27[1], k27 = nx27 + "," + ny27;
        if (seen27[k27] || !w27.isTileWalkable(nx27, ny27)) return;
        seen27[k27] = true; q27.push([nx27, ny27]);
      });
    }
    assert.ok(found27, "G27/T0103: the plateau gate row (27, 3) is walkable from the north road — no bridge stub needed");
    // the gate answers rift_sealed on its plateau tile (a deliberate teleport: the walk is meadow = wild rolls)
    w27.getLeader().tx = 27; w27.getLeader().ty = 3;
    var gateEv27 = w27._onStepComplete();
    assert.ok(gateEv27 && gateEv27.type === "rift_sealed", "G27/T0103: stepping on the plateau gate (27, 3) answers rift_sealed");
    assert.strictEqual(gateEv27.label, "Phenomenon Gate", "G27: the gate keeps its name");
    assert.ok(w27.getLeader().tx === 27, "G27: the gate leaves the leader where it stands");
    w27.getLeader().tx = 27; w27.getLeader().ty = 13;      // back on the road, off the gate
    w27._onStepComplete();
    // the Watchtower: a buildings[] entry, blocking its footprint; the tiles stay plain
    assert.strictEqual(w27.isTileWalkable(30, 12), false, "G27: the Watchtower's tile (30, 12) is blocked");
    assert.strictEqual(w27.isTileWalkable(33, 13), false, "G27: the Watchtower's tile (33, 13) is blocked");
    assert.strictEqual(w27.isTileWalkable(34, 12), true, "G27: the tile (34, 12) stays walkable beside the tower");
    assert.strictEqual(w27.isTileWalkable(30, 14), true, "G27: the ground below the tower (30, 14) stays walkable");
    assert.ok(w27.currentMap.buildings && w27.currentMap.buildings.length === 1, "G27: the overworld carries one authored building");
    var wt27 = w27.currentMap.buildings[0];
    assert.ok(wt27.tx === 30 && wt27.ty === 12 && wt27.w === 4 && wt27.h === 2 && wt27.sign === "Watchtower",
      "G27/Ticket 52: the Watchtower stands at (cols 30-33, rows 12-13)");
    // the 2D fallback + the 3D scene both read the building
    var wcSrc27 = fs.readFileSync(path.join(rootDir, "src", "render", "worldCanvas.js"), "utf8");
    assert.ok(wcSrc27.indexOf("TileWorldCanvasRenderer.prototype._drawOverworldWatchtower") !== -1 &&
      wcSrc27.indexOf("self._drawOverworldWatchtower(ctx, bld, ts)") !== -1,
      "G27: the 2D fallback draws the overworld building (the Watchtower)");
    var weSrc27 = fs.readFileSync(path.join(rootDir, "src", "engine", "worldEngine.js"), "utf8");
    assert.ok(weSrc27.indexOf("an authored overworld building (the Watchtower beside the Gate) blocks its") !== -1,
      "G27: worldEngine blocks the Watchtower footprint on the overworld");
    var sb27 = createSandbox();
    ["src/version.js", "src/data/worldMaps.js", "src/data/worldBlocks.js", "src/render/spriteAssets.js",
      "src/data/heroes.js", "src/render3d/palette.js", "src/render3d/projection.js", "src/render3d/textures.js",
      "src/render3d/sceneWorld.js"].forEach(function (f) { loadScript(sb27, f); });
    var SW27 = sb27.RPG.Render3D.SceneWorld, Pal27 = sb27.RPG.Render3D.Palette;
    var d27 = SW27.build(sb27.RPG.Data.OVERWORLD_MAP, { bridges: true, steps: true });
    var bld27 = d27.props.filter(function (p) { return p.kind === "building"; });
    assert.strictEqual(bld27.length, 1, "G27: the 3D scene carries the Watchtower building prop");
    var bp27 = bld27[0];
    assert.ok(bp27.tx === 30 && bp27.ty === 12 && bp27.width === 4 && bp27.depth === 2,
      "G27/Ticket 52: the building prop takes the 4 x 2 footprint at (30, 12)");
    assert.strictEqual(bp27.height, 2.4, "G27: the Watchtower prop is 2.4 u tall (the data's height key)");
    assert.strictEqual(bp27.color, "stone", "G27: the Watchtower prop reads its stone colour off the data");
    assert.strictEqual(bp27.roof, "slate", "G27: the Watchtower prop reads its slate roof off the data");
    assert.ok(Pal27.COLORS.stone && Pal27.COLORS.slate, "G27: both look keys resolve to real palette entries");
    assert.strictEqual(bp27.sign, "Watchtower", "G27: the prop keeps the building sign");
    // the inn keeps the defaults (1.5 u · stoneDark · crimson) — no instance regressed
    var inn27 = SW27.build(sb27.RPG.Data.INSTANCES.instance_elcid, { steps: true })
      .props.filter(function (p) { return p.kind === "building"; })[0];
    assert.ok(inn27 && inn27.height === 1.5 && inn27.color === "stoneDark" && inn27.roof === "crimson",
      "G27: Elcid's inn keeps the 1.5 u / stoneDark / crimson defaults");
    // the rift prop follows the portal: the 3D gate rides the 2x portal rows (12-13)
    var rift27 = d27.props.filter(function (p) { return p.kind === "rift"; })[0];
    assert.ok(rift27 && Math.abs(rift27.z - (2.8 - 27.5)) < 1e-9,
      "G27/T0093/T0103: the rift_gate mesh rides the plateau portal at row 2 (z " + (rift27 && rift27.z) + ")");
    // T0103: the Watchtower's two amber light pools sit ON the tower footprint, not 2 rows below it
    assert.strictEqual(wt27.doorTx, 31, "T0103: the Watchtower carries doorTx 31 (footprint centre column)");
    assert.strictEqual(wt27.doorTy, 12, "T0103: the Watchtower carries doorTy 12 (footprint row)");
    var tl27 = d27.lights.filter(function (l) { return Math.abs(l.z - (12.5 - 27.5)) < 1e-9; });
    assert.strictEqual(tl27.length, 2, "T0103: the Watchtower's two door pools sit at z = worldZ(12.5), got " + tl27.length);
    assert.ok(Math.abs(tl27[0].x + tl27[1].x - 2 * (31.5 - 35.5)) < 1e-9,
      "T0103: the Watchtower's pools straddle worldX(31.5) (the tower centre column)");
    assert.strictEqual(d27.lights.filter(function (l) { return Math.abs(l.z - (14.5 - 27.5)) < 1e-9; }).length, 0,
      "T0103: no light pool is left on the grass 2 rows below the tower (row 14.5)");
    // index.html loads the module after worldMaps.js
    var h27 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(h27.indexOf("src/data/worldBlocks.js") > h27.indexOf("src/data/worldMaps.js") &&
      h27.indexOf("src/data/worldBlocks.js") < h27.indexOf("src/engine/worldEngine.js"),
      "G27: index.html loads worldBlocks.js after worldMaps.js and before the engine");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G27: SAVE_SCHEMA stays 4 (E74 adds no save field)");
  })

  .then(function () {
    // G28. The top-bar volume control (user request 2026-12-19: "add a volume slider").
    // RPG.UI.AudioUI: the mute glyph (#btn-sfx-mute) + the range slider (#sfx-volume) beside
    // the Dev cluster, both writing the RPG.Engine.Sfx volume / enabled the Dev Tools ->
    // Audio section edits (sinistral.settings.v1 — no new save field, no new key).
    var AU28 = RPG.UI.AudioUI;
    assert.ok(AU28 && typeof AU28.init === "function" && typeof AU28.sync === "function",
      "G28: RPG.UI.AudioUI loads headless (init / sync)");
    assert.strictEqual(AU28.SLIDER_ID, "sfx-volume", "G28: the top-bar slider id is sfx-volume");
    assert.strictEqual(AU28.MUTE_ID, "btn-sfx-mute", "G28: the top-bar mute glyph id is btn-sfx-mute");
    assert.strictEqual(AU28.MUTED_CLASS, "is-muted", "G28: the muted glyph class is is-muted");
    // the markup: the cluster, the glyph (both paths) + the range slider, before the Dev cluster
    var h28 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(h28.indexOf('id="sfx-cluster"') !== -1 && h28.indexOf('class="sfx-cluster"') !== -1,
      "G28: index.html carries the top-bar audio cluster (#sfx-cluster)");
    assert.ok(h28.indexOf('id="btn-sfx-mute"') !== -1 && h28.indexOf('class="sfx-mute-btn"') !== -1,
      "G28: index.html carries the mute glyph button (#btn-sfx-mute)");
    assert.ok(/<input id="sfx-volume" class="sfx-volume-slider" type="range" min="0" max="100" step="5"/.test(h28),
      "G28: index.html carries the volume range slider (0..100, step 5)");
    assert.ok(h28.indexOf("sfx-wave") !== -1 && h28.indexOf("sfx-x") !== -1,
      "G28: the mute glyph carries both the wave and the X path (CSS swaps them on .is-muted)");
    assert.ok(h28.indexOf('id="world-status-bar"') < h28.indexOf('id="sfx-cluster"') &&
      h28.indexOf('id="sfx-cluster"') < h28.indexOf("</footer>") &&
      h28.indexOf('id="sfx-cluster"') > h28.indexOf("</header>"),
      "G28: the audio cluster sits inside the world status strip (the top bar is at its width limit)");
    assert.ok(h28.indexOf('<script src="src/ui/audioUI.js?v=') !== -1 &&
      h28.indexOf('<script src="src/ui/audioUI.js') > h28.indexOf('<script src="src/ui/viewMode.js') &&
      h28.indexOf('<script src="src/ui/audioUI.js') < h28.indexOf('<script src="src/main.js'),
      "G28: index.html loads audioUI.js after viewMode.js and before main.js");
    var m28 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(m28.indexOf("RPG.UI.AudioUI.init()") !== -1, "G28: main.js boots RPG.UI.AudioUI.init()");
    var css28 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(css28.indexOf(".sfx-cluster {") !== -1 && css28.indexOf(".sfx-mute-btn {") !== -1 &&
      css28.indexOf(".sfx-volume-slider {") !== -1 && css28.indexOf(".sfx-mute-btn.is-muted .sfx-x") !== -1,
      "G28: styles.css carries the .sfx-* block (cluster · mute glyph · slider · the muted swap)");
    var b28 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(b28.indexOf("RPG.UI.AudioUI.sync()") !== -1 && b28.indexOf('id="dev-sfx-volume"') !== -1,
      "G28: the Dev Tools Audio row calls AudioUI.sync() so the top-bar control follows it");
    // a headless DOM trace on a fresh sandbox: the slider drives Sfx, the glyph flips mute,
    // the settings land in the shared sinistral.settings.v1 blob (D67 — no new save field)
    var sb28 = createSandbox();
    var store28 = {};
    sb28.localStorage = {
      getItem: function (k) { return store28[k] === undefined ? null : store28[k]; },
      setItem: function (k, v) { store28[k] = String(v); },
      removeItem: function (k) { delete store28[k]; }
    };
    var listeners28 = {};
    var els28 = {};
    function el28(id) {
      var e = {
        id: id, value: "", textContent: "", attrs: {}, classes: [],
        setAttribute: function (k, v) { this.attrs[k] = v; },
        addEventListener: function (ev, fn) {
          (listeners28[id + ":" + ev] = listeners28[id + ":" + ev] || []).push(fn);
        }
      };
      e.classList = {
        add: function (c) { if (e.classes.indexOf(c) === -1) e.classes.push(c); },
        remove: function (c) { var i = e.classes.indexOf(c); if (i >= 0) e.classes.splice(i, 1); }
      };
      return e;
    }
    ["sfx-volume", "btn-sfx-mute", "dev-sfx-volume", "dev-toggle-sfx"].forEach(function (id) {
      els28[id] = el28(id);
    });
    els28["sfx-volume"].value = "70";
    sb28.document = { getElementById: function (id) { return els28[id] || null; } };
    ["src/engine/sfx.js", "src/ui/audioUI.js"].forEach(function (f) { loadScript(sb28, f); });
    var sfx28 = sb28.RPG.Engine.Sfx, AU28b = sb28.RPG.UI.AudioUI;
    assert.ok(sfx28 && AU28b, "G28: sfx.js + audioUI.js load headless in the sandbox");
    assert.strictEqual(AU28b.init(), true, "G28: init() binds the top-bar control once");
    assert.strictEqual(AU28b.init(), false, "G28: a second init() is a no-op (listeners bound once)");
    assert.strictEqual(AU28b.volumePct(), 70, "G28: volumePct() reads the Sfx default (0.7 -> 70)");
    assert.strictEqual(AU28b.isMuted(), false, "G28: a fresh Sfx is not muted");
    // drag the slider to 35 -> Sfx volume 0.35, persisted; the Dev Tools row follows
    els28["sfx-volume"].value = "35";
    (listeners28["sfx-volume:input"] || []).forEach(function (fn) { fn(); });
    assert.ok(Math.abs(sfx28.getVolume() - 0.35) < 1e-9, "G28: dragging the slider sets Sfx volume (35 % -> 0.35)");
    assert.strictEqual(JSON.parse(store28["sinistral.settings.v1"]).volume, 0.35,
      "G28/D67: the volume persists in sinistral.settings.v1");
    assert.strictEqual(els28["dev-sfx-volume"].value, "35", "G28: the Dev Tools slider follows the top-bar slider");
    // setVolumePct clamps and sync() pushes the clamped value back
    assert.strictEqual(AU28b.setVolumePct(250), 1, "G28: setVolumePct clamps > 100 to 1");
    assert.strictEqual(els28["sfx-volume"].value, "100", "G28: sync() pushes the clamped value back into the slider");
    AU28b.setVolumePct(60);
    // the mute glyph
    (listeners28["btn-sfx-mute:click"] || []).forEach(function (fn) { fn(); });
    assert.strictEqual(sfx28.isEnabled(), false, "G28: clicking the glyph mutes Sfx");
    assert.ok(els28["btn-sfx-mute"].classes.indexOf("is-muted") !== -1 &&
      els28["btn-sfx-mute"].attrs["aria-pressed"] === "true",
      "G28: the muted glyph carries .is-muted + aria-pressed=true");
    assert.strictEqual(els28["dev-toggle-sfx"].textContent, "Sound: MUTED",
      "G28: the Dev Tools sound toggle label follows the glyph");
    assert.strictEqual(JSON.parse(store28["sinistral.settings.v1"]).enabled, false,
      "G28/D67: the mute persists in sinistral.settings.v1");
    (listeners28["btn-sfx-mute:click"] || []).forEach(function (fn) { fn(); });
    assert.strictEqual(sfx28.isEnabled(), true, "G28: a second click unmutes");
    assert.strictEqual(els28["btn-sfx-mute"].classes.indexOf("is-muted"), -1, "G28: the glyph drops .is-muted again");
    assert.strictEqual(els28["dev-toggle-sfx"].textContent, "Sound: ON", "G28: the Dev label reads Sound: ON again");
    // a mute keeps the volume value (muted is a separate flag)
    assert.strictEqual(AU28b.volumePct(), 60, "G28: muting never rewrites the volume (still 60 %)");
    // headless no-DOM: sync is a silent false, no throw
    assert.strictEqual(AU28.sync(), false, "G28: sync() with no DOM is a silent false (headless)");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4,
      "G28: SAVE_SCHEMA stays 4 (the volume lives in settings, not the save)");
  })

  .then(function () {
    // G29. Dev Tools encounter switches (user request 2026-12-19: "also add in dev mode a
    // toggle option for me to not having to fight monsters in overworld or in instance").
    // RPG.DebugFlags.noWildEncounters — the overworld wild tiles never roll a fight;
    // RPG.DebugFlags.noMonsterBattles — the instance roaming monsters never start a battle
    // (bump, contact or E). Both session-only, both default OFF, both Dev Tools buttons.
    var DF29 = RPG.DebugFlags;
    assert.ok(DF29 && DF29.noWildEncounters === false && DF29.noMonsterBattles === false,
      "G29: both encounter flags exist and default OFF (normal fights)");
    assert.strictEqual(DF29.easyCatch, false, "G29: Easy Catch is untouched");
    // the Dev Tools buttons + their bindings
    var b29 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(b29.indexOf('id="dev-toggle-wild"') !== -1 && b29.indexOf('id="dev-toggle-instance-fights"') !== -1,
      "G29: the Dev Tools modal carries the two encounter toggles (#dev-toggle-wild · #dev-toggle-instance-fights)");
    assert.ok(b29.indexOf("Overworld wild encounters: ") !== -1 && b29.indexOf("Instance monsters: ") !== -1,
      "G29: the two toggles carry their ON / OFF labels");
    assert.ok(b29.indexOf("RPG.DebugFlags.noWildEncounters = !RPG.DebugFlags.noWildEncounters") !== -1 &&
      b29.indexOf("RPG.DebugFlags.noMonsterBattles = !RPG.DebugFlags.noMonsterBattles") !== -1,
      "G29: the two buttons flip the DebugFlags through battleUI");
    var we29 = fs.readFileSync(path.join(rootDir, "src", "engine", "worldEngine.js"), "utf8");
    assert.ok(we29.indexOf("_wildEncountersOff") !== -1 && we29.indexOf("_monsterBattlesOff") !== -1,
      "G29: worldEngine carries the two flag readers");
    var f29 = fs.readFileSync(path.join(rootDir, "src", "engine", "formulas.js"), "utf8");
    assert.ok(f29.indexOf("noWildEncounters") !== -1 && f29.indexOf("noMonsterBattles") !== -1,
      "G29: RPG.DebugFlags declares both flags with false defaults (formulas.js)");
    // (a) the overworld wild roll — forced 100 % chance, still no battle while the flag is on
    var w29 = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
    w29.enterOverworld({ tx: 15, ty: 16 });   // a 'w' woods tile (wildTiles "w" 0.18)
    w29.stepProgress = 1;
    var origChance29 = RPG.Rand.chance;
    RPG.Rand.chance = function () { return true; };
    w29.safeSteps = 0;
    var wildOn29 = w29._onStepComplete();
    assert.ok(wildOn29 && wildOn29.type === "battle" && wildOn29.source === "wild",
      "G29: with the toggle OFF a wild plain still rolls its battle (control)");
    RPG.DebugFlags.noWildEncounters = true;
    w29.safeSteps = 0;
    w29.stepProgress = 1;
    var wildOff29 = w29._onStepComplete();
    assert.strictEqual(wildOff29, null,
      "G29: with Overworld wild encounters OFF the same wild tile never rolls a battle");
    // ... and the highland / woods / tall-grass tiles are equally quiet (exact 2x wild tiles)
    // (T0103: the highland probe is (25, 2) — the plateau's west margin; (26-29, 2-3) is the Phenomenon Gate)
    [[25, 2, "highland"], [13, 15, "woods"], [37, 16, "tall grass"]].forEach(function (c) {
      w29._initPartyChain(c[0], c[1], "down");
      w29.safeSteps = 0;
      assert.strictEqual(w29._onStepComplete(), null,
        "G29: with the flag ON the overworld " + c[2] + " tile (" + c[0] + ", " + c[1] + ") never rolls a battle");
    });
    RPG.DebugFlags.noWildEncounters = false;
    // (b) the instance roaming monsters — a bump, a contact step and E facing one
    var w29i = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
    w29i.enterInstance("instance_woods");
    assert.strictEqual(w29i.monsters.length, 3, "G29: Whispering Woods still carries its 3 roaming monsters");
    var mon29 = w29i.monsters[0];
    w29i._initPartyChain(10, 10, "up");
    mon29.tx = 10; mon29.ty = 9; mon29.stationary = true;   // directly in front of the leader
    var bumpOn29 = w29i._tryStartStep("up");
    assert.ok(bumpOn29 && bumpOn29.type === "battle" && bumpOn29.source === "instance_monster",
      "G29: with the toggle OFF bumping a monster starts its battle (control)");
    RPG.DebugFlags.noMonsterBattles = true;
    w29i._initPartyChain(10, 10, "up");
    var bumpOff29 = w29i._tryStartStep("up");
    assert.strictEqual(bumpOff29, null, "G29: with Instance monsters OFF the bump is a normal step (no battle)");
    assert.ok(w29i.getLeader().tx === 10 && w29i.getLeader().ty === 9,
      "G29: the leader simply walks onto the monster's tile");
    // E facing a monster
    w29i._initPartyChain(10, 10, "up");
    mon29.tx = 10; mon29.ty = 9;
    var faceOff29 = w29i.interact();
    RPG.DebugFlags.noMonsterBattles = false;
    assert.strictEqual(faceOff29, null, "G29: with Instance monsters OFF pressing E at a monster does nothing");
    var faceOn29 = w29i.interact();
    assert.ok(faceOn29 && faceOn29.type === "battle" && faceOn29.source === "instance_monster",
      "G29: with the toggle OFF pressing E at the same monster starts its battle (control)");
    // a monster stepping onto the leader (the roam step)
    var mon29b = w29i.monsters[1];
    w29i._initPartyChain(10, 10, "down");
    mon29b.tx = 10; mon29b.ty = 9; mon29b.homeTx = 10; mon29b.homeTy = 9;
    mon29b.stationary = false; mon29b.moveProgress = 1; mon29b.stepTimer = 0;
    var roamOn29 = w29i._updateInstanceMonsters(0.01);
    assert.ok(roamOn29 && roamOn29.type === "battle" && roamOn29.source === "instance_monster",
      "G29: with the toggle OFF a monster stepping onto the leader starts its battle (control)");
    RPG.DebugFlags.noMonsterBattles = true;
    mon29b.tx = 10; mon29b.ty = 9; mon29b.homeTx = 10; mon29b.homeTy = 9;
    mon29b.stationary = false; mon29b.moveProgress = 1; mon29b.stepTimer = 0;
    var roamOff29 = w29i._updateInstanceMonsters(0.01);
    RPG.DebugFlags.noMonsterBattles = false;
    assert.strictEqual(roamOff29, null, "G29: with Instance monsters OFF a roaming step never starts a battle");
    assert.ok(!(mon29b.tx === 10 && mon29b.ty === 10), "G29: the monster never steps onto the leader's tile while OFF");
    RPG.Rand.chance = origChance29;
    // the manual Dev Tools test battles are untouched (they call app.startEncounter directly)
    assert.ok(b29.indexOf('data-dev-enc=') !== -1 && b29.indexOf('self.app.startEncounter(encId, false, { source: "dev" })') !== -1,
      "G29: the manual test battles above still launch while the toggles are off");
    assert.strictEqual(DF29.noWildEncounters, false, "G29: noWildEncounters ends the block OFF");
    assert.strictEqual(DF29.noMonsterBattles, false, "G29: noMonsterBattles ends the block OFF");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G29: SAVE_SCHEMA stays 4 (session-only dev flags)");
  })

  .then(function () {
    // G30. The overworld actor stands on the CENTRE of its own tile (user fix 2026-12-19:
    // "make sure the character in overworld is correctly visibly standing on the tile he's on").
    // The 3D pass carried the 2D canvas's 0.74 feet anchor into unitPos, which put every
    // actor 0.24 tile south of the tile it was on. Now every actor + the camera focus + the
    // actor tags use (tx + 0.5, ty + 0.5) — the same centre the scene's tiles use.
    var w3r30 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    function fn30(name) {
      var i = w3r30.indexOf("World3DRenderer.prototype." + name + " = function");
      if (i === -1) return "";
      var j = w3r30.indexOf("\n  };", i);
      return w3r30.slice(i, j === -1 ? i + 1800 : j + 5);
    }
    assert.strictEqual(w3r30.indexOf("+ 0.74) * ts"), -1, "G30: no 0.74 feet anchor is left in the 3D actor placement");
    assert.strictEqual(w3r30.indexOf("+ 0.72) * ts"), -1, "G30: no 0.72 NPC anchor is left in the 3D actor placement");
    var sync30 = fn30("_syncActors");
    assert.ok(sync30.length > 400, "G30: world3dRenderer must define _syncActors");
    ["(node.prevTy + (node.ty - node.prevTy) * p + 0.5) * ts",
      "(cnode.prevTy + (cnode.ty - cnode.prevTy) * p + 0.5) * ts",
      "(mon.prevTy + (mon.ty - mon.prevTy) * mp + 0.5) * ts",
      "(npc.tx + 0.5) * ts, (npc.ty + 0.5) * ts"].forEach(function (t) {
      assert.ok(sync30.indexOf(t) !== -1, "G30: _syncActors places on the tile centre — " + t);
    });
    var focus30 = fn30("_focusPoint");
    assert.ok(focus30.indexOf("(node.prevTy + (node.ty - node.prevTy) * p + 0.5) * ts") !== -1,
      "G30: _focusPoint aims at the leader's tile centre (the framing stays relative to the hero)");
    var tags30 = fn30("_drawActorTags");
    assert.ok(tags30.indexOf("(npc.ty + 0.5) * ts") !== -1 &&
      tags30.indexOf("(mon.prevTy + (mon.ty - mon.prevTy) * mp + 0.5) * ts") !== -1,
      "G30: the NPC plaque and boss banner ride the same tile centre");
    // T55-B: nameplate declutter — full plaque only within 2 tiles of the leader,
    // otherwise an always-on brass badge dot over the head so clustered plates
    // stop stacking over the village / overworld.
    assert.ok(tags30.indexOf("world.getLeader") !== -1 &&
      tags30.indexOf("var dist = Math.abs(ltx - (npc.tx + 0.5)) + Math.abs(lty - (npc.ty + 0.5));") !== -1 &&
      tags30.indexOf("if (hovered || dist <= 2) {") !== -1,
      "T55-B/T095: nameplate declutter gates the full plaque on the 2-tile leader distance or hovers");
    assert.ok(tags30.indexOf("rgba(163, 131, 74, 0.9)") !== -1 &&
      tags30.indexOf("ctx.arc(base.x, by - 3, Math.max(2, 2.5 * sc), 0, Math.PI * 2);") !== -1,
      "T55-B: far NPCs keep the always-on brass badge dot");
    assert.ok(tags30.indexOf("rgba(163, 131, 74, 0.9)") !== -1 &&
      tags30.indexOf("ctx.arc(base.x, by - 3, Math.max(2, 2.5 * sc), 0, Math.PI * 2);") !== -1,
      "T55-B: far NPCs keep the always-on brass badge dot");

    // T095: the full plaque also renders for a hovered (not near-leader) NPC;
    // the world3dRenderer has hover plumbing (_hoverNpcHit / setHoverPoint / clearHoverPoint)
    // and main.js routes mousemove / mouseleave through those methods.
    var w3rSrc99 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    assert.ok(w3rSrc99.indexOf("_hoverNpcHit") !== -1 && w3rSrc99.indexOf("setHoverPoint") !== -1 && w3rSrc99.indexOf("clearHoverPoint") !== -1,
      "T095: world3dRenderer has the hover plumbing (_hoverNpcHit / setHoverPoint / clearHoverPoint)");
    var mainSrc99 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(mainSrc99.indexOf("self.worldRenderer.setHoverPoint") !== -1 && mainSrc99.indexOf("self.worldRenderer.clearHoverPoint") !== -1,
      "T095: main.js routes hover tracking through worldRenderer.setHoverPoint / clearHoverPoint");

    // the maths: the actor lands exactly on sceneWorld's tile centre

    // the maths: the actor lands exactly on sceneWorld's tile centre
    var ts30 = 32, cols30 = 72, rows30 = 56;
    function unitPos30(wx, wy) {
      return { x: wx / ts30 - 0.5 - (cols30 - 1) * 0.5, z: wy / ts30 - 0.5 - (rows30 - 1) * 0.5 };
    }
    var hero30 = unitPos30((26 + 0.5) * ts30, (16 + 0.5) * ts30);
    assert.ok(Math.abs(hero30.x - (26 - 35.5)) < 1e-9 && Math.abs(hero30.z - (16 - 27.5)) < 1e-9,
      "G30: a hero on (26, 16) lands on the tile centre (-9.5, -11.5), got " + hero30.x + ", " + hero30.z);
    assert.ok(Math.abs(hero30.z - (16 + 0.74 - 0.5 - 27.5)) > 0.2,
      "G30: the old 0.74 anchor sat 0.24 tile south of that centre (the bug)");
    var sb30 = createSandbox();
    ["src/version.js", "src/render/spriteAssets.js", "src/data/heroes.js", "src/data/worldMaps.js",
      "src/render3d/palette.js", "src/render3d/projection.js", "src/render3d/textures.js",
      "src/render3d/sceneWorld.js"].forEach(function (f) { loadScript(sb30, f); });
    var d30 = sb30.RPG.Render3D.SceneWorld.build(sb30.RPG.Data.OVERWORLD_MAP);
    var tile30 = d30.tiles[16 * d30.cols + 26];
    assert.ok(Math.abs(tile30.x - hero30.x) < 1e-9 && Math.abs(tile30.z - hero30.z) < 1e-9,
      "G30: sceneWorld's tile at (26, 16) is centred exactly under the hero (" + tile30.x + ", " + tile30.z + ")");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G30: SAVE_SCHEMA stays 4 (renderer fix only)");
  })

  .then(function () {
    // G31c. Ticket 53 (2026-12-22) — the single-step walk hand/arm flick fix: units.js
    // warm-starts the `walk` clip at the near-rest B keyframe (not the extreme frame-0
    // stride pose) and softens the idle<->walk blend, so a one-tile step no longer pops
    // the hand up. The Blender walk keyframes are sane (no tangent overshoot), so no
    // hero_rig rebuild is required.
    var units53 = fs.readFileSync(path.join(rootDir, "src", "render3d", "units.js"), "utf8");
    // T58 (v0.8.46-alpha.001): the hero_rig rebuild exports clean LINEAR walk
    // tangents, so the T53 WALK_WARM_START seek is retired — a bare walk ENTRY
    // starts at frame 0 and still blends smoothly.
    assert.ok(units53.indexOf("WALK_WARM_START") === -1,
      "T58: units.js no longer carries the T53 walk warm-start (LINEAR rig rebuild)");
    assert.ok(units53.indexOf("a.time = (playOpts && playOpts.at !== undefined ? playOpts.at : 0);") !== -1,
      "T58: a bare walk ENTRY starts at frame 0 (no warm-start seek)");
    assert.ok(units53.indexOf("return 0.18;") !== -1 &&
      units53.indexOf("idle <-> walk / gathering blend a touch softer (0.18 s)") !== -1,
      "T53: the idle<->walk crossfade is the softer 0.18 s blend");
    var rig53 = fs.readFileSync(path.join(rootDir, "scripts", "blender", "hero_rig.py"), "utf8");
    assert.ok(rig53.indexOf("_WALK_A") !== -1 && rig53.indexOf("_WALK_B") !== -1,
      "T53: hero_rig.py still carries the walk A/B key poses (no rebuild taken)");
  })

  .then(function () {
    // T074 (v0.8.56-alpha.001) — setGear single-mesh rule: `weapon: false` hides
    // every weapon mesh, a mesh-name string shows exactly that one, legacy
    // `true` defaults to weapon_sword; wp_spear is 0.72x when THREE is present.
    var units74 = fs.readFileSync(path.join(rootDir, "src", "render3d", "units.js"), "utf8");
    assert.ok(units74.indexOf("var GEAR_MESHES = [\"weapon_sword\", \"wp_staff\", \"wp_greatsword\", \"wp_dagger\", \"wp_spear\", \"wp_bow\", \"shield_round\"];") !== -1,
      "T74: GEAR_MESHES carries all 7 gear meshes (weapon_sword/wp_staff/wp_greatsword/wp_dagger/wp_spear/wp_bow/shield_round)");
    assert.ok(units74.indexOf("if (g.weapon === false) {") !== -1 && units74.indexOf("weaponMesh = null;") !== -1,
      "T74: gear.weapon === false hides every weapon mesh (weaponMesh null)");
    assert.ok(units74.indexOf("} else if (g.weapon === true) {") !== -1 && units74.indexOf("weaponMesh = \"weapon_sword\";") !== -1,
      "T74: legacy gear.weapon === true defaults to weapon_sword");
    assert.ok(units74.indexOf("} else if (typeof g.weapon === \"string\" && GEAR_MESHES.indexOf(g.weapon) >= 0) {") !== -1 &&
      units74.indexOf("weaponMesh = g.weapon;") !== -1,
      "T74: a mesh-name string shows exactly that one mesh (weaponMesh = g.weapon)");
    assert.ok(units74.indexOf("o.visible = (weaponMesh !== null) ? (o.name === weaponMesh) : false;") !== -1,
      "T74: only the chosen weapon mesh is visible (string gear shows only that mesh)");
    assert.ok(units74.indexOf("o.scale.set(0.72, 0.72, 0.72);") !== -1,
      "T74: wp_spear is scaled 0.72x when THREE is present");
    assert.ok(units74.indexOf("o.visible = g.shield !== false;") !== -1,
      "T74: shield_round visibility still keyed off gear.shield");
  })

  .then(function () {
    // G31d. Ticket 54 (2026-12-22) — world NPCs are 3D rigs now: _spawnNpc mounts the
    // shared hero_rig body in each NPC's palette + role identity (gear off, smaller
    // than the party), the 2D canvas billboard stays the fallback, and the dialogue
    // busts stay 2D (Portraits untouched). The dedicated npc_*.js silhouettes are the
    // queued Blender follow-up.
    var w3r54 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    var npc54 = w3r54.indexOf("World3DRenderer.prototype._spawnNpc");
    assert.ok(npc54 !== -1 && w3r54.indexOf("Units.makeHero(def, {", npc54) !== -1 &&
      w3r54.indexOf("var model = \"hero_rig\";", npc54) !== -1 && w3r54.indexOf("model: model,", npc54) !== -1 &&   // T0114: the shared hero_rig body, via the `model` local
      w3r54.indexOf("gear: { weapon: (npc.id && NPC_IDENTITY[npc.id]", npc54) !== -1 &&
      w3r54.indexOf("rig.play(\"idle\")", npc54) !== -1,
      "T54: _spawnNpc mounts a 3D rig (Units.makeHero · hero_rig · gear off · idle)");
    assert.ok(w3r54.indexOf("var NPC_IDENTITY = Object.freeze({") !== -1 &&
      w3r54.indexOf("npc_merchant: \"id_circlet\"") !== -1 && w3r54.indexOf("var NPC_SCALE = 1.15;") !== -1,
      "T54: the per-NPC identity map + the NPC scale exist");
    assert.ok(w3r54.indexOf("getDirectionalSprite") !== -1 && w3r54.indexOf("self._addCutout(rec, tex, sprite, SIZE.npc);") !== -1,
      "T54: the 2D canvas billboard stays as the fallback (never a bare missing NPC)");
    assert.ok(fs.readFileSync(path.join(rootDir, "src", "render", "portraits.js"), "utf8").indexOf("monsterPortraitHtml") !== -1,
      "T54: the dialogue bust path (portraits.js) is untouched");
  })


  .then(function () {
    // T0114 (2026-12-26) — revert NPCs to the shared hero_rig placeholder (undo the
    // broken T0075 npc_* wiring; every npc_*.glb carries Blender's factory Cube).
    var w3r114 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    var npc114 = w3r114.indexOf("World3DRenderer.prototype._spawnNpc");
    assert.ok(npc114 !== -1 && w3r114.indexOf("NPC_MODEL_MAP", npc114) === -1,
      "T0114: _spawnNpc no longer references NPC_MODEL_MAP");
    assert.ok(npc114 !== -1 && w3r114.indexOf('model = "hero_rig"', npc114) !== -1,
      "T0114: _spawnNpc assigns model = \"hero_rig\"");
    assert.ok(npc114 !== -1 && w3r114.indexOf("npc_selina", npc114) === -1,
      "T0114: _spawnNpc performs no npc_* model lookup");
  })

  .then(function () {

    // T0111 — first live BGM set: the 5 mastered oggs in assets/audio/bgm/,
    // the music.js TRACKS map + player API, and the main.js playback hooks.
    var t11music = fs.readFileSync(path.join(rootDir, "src", "engine", "music.js"), "utf8");
    ["bgm_selva_oscura_v1", "bgm_selva_oscura_v2", "bgm_town", "bgm_battle_1", "bgm_battle_2"].forEach(function (k) {
      assert.ok(t11music.indexOf('"' + k + '": { file: "') !== -1,
        "T0111: TRACKS lists " + k + " with file + title");
    });
    assert.ok(t11music.indexOf("RPG.Engine.Music = {") !== -1, "T0111: the Music API object is exposed");
    assert.ok(t11music.indexOf("playExploration") !== -1 && t11music.indexOf("playCombat") !== -1 &&
      t11music.indexOf("stopExploration") !== -1 && t11music.indexOf("setVolume") !== -1 &&
      t11music.indexOf("setEnabled") !== -1 && t11music.indexOf("getState") !== -1,
      "T0111: the Music API (init/playExploration/stopExploration/playCombat/setVolume/setEnabled/getState) exists");
    assert.ok(t11music.indexOf("assets/audio/bgm/") !== -1, "T0111: track files resolve under assets/audio/bgm/");
    var t11main = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(t11main.indexOf("Music.playCombat(battleMeta || encounter)") !== -1, "T0111: startEncounter snaps in combat music");
    assert.ok(t11main.indexOf('Music.playExploration("bgm_selva_oscura")') !== -1, "T0111: instance_woods plays the Whispering Woods pair");
    assert.ok(t11main.indexOf('Music.playExploration("bgm_town")') !== -1, "T0111: instance_elcid plays bgm_town");
    assert.ok(t11main.indexOf("_syncMusicForArea") !== -1, "T0111: the area->BGM sync helper exists");
    ["bgm_selva_oscura_v1.ogg", "bgm_selva_oscura_v2.ogg", "bgm_town.ogg", "bgm_battle_1.ogg", "bgm_battle_2.ogg"].forEach(function (f) {
      assert.ok(fs.existsSync(path.join(rootDir, "assets", "audio", "bgm", f)), "T0111: assets/audio/bgm/" + f + " exists");
    });
    assert.ok(fs.readFileSync(path.join(rootDir, "src", "engine", "saveManager.js"), "utf8").indexOf("SAVE_SCHEMA = 4") !== -1,
      "T0111: SAVE_SCHEMA stays 4");
    var t11html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.strictEqual((t11html.match(/\?v=/g) || []).length, 89, "T0111: ?v= stays 89 (no new script tag)");
  })

  .then(function () {

    // T0126 — checkLoopHandoff ms fix + seamless skip + one-time intro support
    var t126music = fs.readFileSync(path.join(rootDir, "src", "engine", "music.js"), "utf8");
    assert.ok(t126music.indexOf("var remainingMs = (el.duration - el.currentTime) * 1000;") !== -1,
      "T0126: checkLoopHandoff converts remaining seconds to ms");
    assert.ok(t126music.indexOf("if (!(remainingMs > 0) || remainingMs > LOOP_HANDOFF_MS) return;") !== -1,
      "T0126: the handoff only fires within the last LOOP_HANDOFF_MS (ms)");
    assert.ok(t126music.indexOf("var dur = Math.max(10, remainingMs);") !== -1,
      "T0126: rampTo() gets milliseconds (Math.max(10, remainingMs))");
    assert.strictEqual(t126music.indexOf("var remaining = el.duration - el.currentTime;"), -1,
      "T0126: no seconds left over in checkLoopHandoff");
    assert.strictEqual(t126music.indexOf("remaining > LOOP_HANDOFF_MS"), -1,
      "T0126: LOOP_HANDOFF_MS is only compared in milliseconds");
    assert.ok(t126music.indexOf("if (isSeamlessKey(curKey)) return;") !== -1,
      "T0126: checkLoopHandoff skips seamless tracks (no double-trigger)");
    assert.ok(t126music.indexOf("function isSeamlessKey(key)") !== -1,
      "T0126: isSeamlessKey() (seamless flag or intro) exists");
    assert.ok(t126music.indexOf("function startIntroOn(el, key)") !== -1 &&
      t126music.indexOf("function startMainOn(el, key)") !== -1 &&
      t126music.indexOf("function loadTrackSrc(el, key)") !== -1 &&
      t126music.indexOf("function cancelPendingIntro()") !== -1,
      "T0126: intro start/cancel/load helpers exist");
    assert.ok(t126music.indexOf("el.loop = false;") !== -1 && t126music.indexOf("el.loop = true;") !== -1,
      "T0126: the intro plays once (loop = false) and the main track loops (loop = true)");
    assert.ok(t126music.indexOf("entry.intro") !== -1,
      "T0126: TRACKS entries support an optional intro file");
    assert.ok(t126music.indexOf("addEventListener(\"ended\"") !== -1 &&
      t126music.indexOf("removeEventListener(\"ended\"") !== -1,
      "T0126: the intro hands over to the main track on ended");
    assert.ok(t126music.indexOf("cancelPendingIntro()") !== -1,
      "T0126: switchTrack/stopExploration cancel a pending intro-to-loop handoff");
  })

  .then(function () {
    // G31b. Ticket 44 (2026-12-22) — the gathering animations are restored to
    // world3dRenderer.js after the dev2-media merge dropped them: the node glyph ->
    // clip map, the live-gather clip chooser, the node facing and the shortest-angle
    // turn lerp (all from the c8eb6c4 "Walk" build, unaffected by the map work).
    var w3r44 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    assert.ok(w3r44.indexOf("var GATHER_CLIP = Object.freeze({ O: \"chop\", C: \"mine\", X: \"mine\", F: \"fish\" });") !== -1,
      "T44: the node glyph -> gathering clip map is back (GATHER_CLIP)");
    assert.ok(w3r44.indexOf("World3DRenderer.prototype._gatherClip = function (world)") !== -1 &&
      w3r44.indexOf("_gatherClip(world)") !== -1 && w3r44.indexOf("World3DRenderer.prototype._turnTo = function (rec, target)") !== -1,
      "T44: _gatherClip + the _syncActors caller + the _turnTo lerp are back");
    assert.ok(w3r44.indexOf("var want = gather || (moving ? \"walk\" : \"idle\");") !== -1 &&
      w3r44.indexOf("rec.hero.play(want, popts);") !== -1,
      "T44: _placeActor plays the gathering clip (chop / mine / fish) over idle/walk");
    assert.ok(w3r44.indexOf("var dx = g.tx - node.tx, dy = g.ty - node.ty;") !== -1 &&
      w3r44.indexOf("gFace = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? \"left\" : \"right\") : (dy < 0 ? \"up\" : \"down\");") !== -1,
      "T44: the lead hero faces the active node while gathering");
  })

  .then(function () {
    // T61 (2026-12-23): Party follower snake facing — every trailing follower
    // rotates toward the actor/tile ahead of it using the shortest-angle lerp;
    // nothing stays stuck facing north, and _turnTo now uses per-record timing.
    var w3r61 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    assert.ok(w3r61.indexOf("_followerFacing") !== -1,
      "T61: _followerFacing helper on World3DRenderer exists");
    assert.ok(w3r61.indexOf("World3DRenderer.prototype._followerFacing = function (node, ahead, leader)") !== -1,
      "T61: _followerFacing function signature present");
    assert.ok(w3r61.indexOf("rec._lastTurnT") !== -1 && w3r61.indexOf("this._lastTurnT") === -1,
      "T61: _turnTo uses per-record timing (rec._lastTurnT) instead of shared this._lastTurnT");
  })

  .then(function () {
    // G31. E72 "Diegetic Motion" batch 2 — framing & drift WIRED (D236 · D264 ✅ signed
    // off 2026-12-19, v0.8.25-alpha.001). The four signed-off families: the silhouette
    // ridge band + 8 dead pines, the road caps + 67 worn shoulders + 2 signposts, the
    // Elcid tower + Whispering Woods arch skyline anchors, and the streak drift overlay.
    var sb31 = createSandbox();
    ["src/version.js", "src/data/worldMaps.js", "src/render3d/palette.js", "src/render3d/projection.js",
      "src/render3d/sceneWorld.js", "src/render3d/waterMesh.js", "src/render3d/worldMotion.js",
      "src/render3d/world3d.js"].forEach(function (f) { loadScript(sb31, f); });
    var WM31 = sb31.RPG.Render3D.WorldMotion, SW31 = sb31.RPG.Render3D.SceneWorld;
    var W31 = sb31.RPG.Render3D.World3D, Pal31 = sb31.RPG.Render3D.Palette;
    var MAP31 = sb31.RPG.Data.OVERWORLD_MAP, C31 = Pal31.COLORS;
    // the signed-off knobs
    assert.strictEqual(JSON.stringify(WM31.RIDGE),
      JSON.stringify({ depth: 2, rimRow: 3, near: 0.40, far: 0.68, step: 0.42, lift: 0.22, pines: 8 }),
      "G31/D264: RIDGE carries the signed numbers");
    assert.ok(WM31.CAPS.mix === 0.5 && WM31.CAPS.shoulder === 0.30, "G31/D264: CAPS = mix 0.5 · shoulder 0.30");
    assert.strictEqual(WM31.SIGNPOSTS, undefined, "G31/T45: the two overworld signposts are removed (no SIGNPOSTS constant)");
    assert.ok(WM31.ANCHORS.tower.w === 0.62 && WM31.ANCHORS.tower.h === 3.5 && WM31.ANCHORS.tower.back === 0.85 &&
      WM31.ANCHORS.tower.color === "night", "G31/D264: the Elcid tower anchor (0.62 x 3.5 u, 0.85 u back, night)");
    assert.ok(WM31.ANCHORS.arch.w === 0.34 && WM31.ANCHORS.arch.h === 2.6 && WM31.ANCHORS.arch.gap === 1.22 &&
      WM31.ANCHORS.arch.back === 0.35 && WM31.ANCHORS.arch.color === "hazeDeep" &&
      WM31.ANCHORS.arch.crown.w === 0.95 && WM31.ANCHORS.arch.crown.h === 0.5,
      "G31/D264: the Woods arch anchor (2 posts 0.34 x 2.6 u at +-1.22 u + a 0.95 x 0.5 crown)");
    assert.ok(WM31.DRIFT.count === 26 && WM31.DRIFT.len === 46 && Math.abs(WM31.DRIFT.slant - 0.30) < 1e-9 &&
      WM31.DRIFT.alpha === 0.12 && WM31.DRIFT.period === 9 && WM31.DRIFT.rgb === "200, 214, 224",
      "G31/D264: DRIFT = 26 dashes, 46 px, alpha 0.12, 9 s loop");
    // the grid read off the real exact 2x map (the same numbers G26 asserts on the sheet)
    var rim31 = WM31.rimColumns(MAP31);
    assert.strictEqual(rim31.length, 44, "G31/Ticket 52: 44 north-rim columns");
    var by31 = { "^": 0, ".": 0, "s": 0 };
    rim31.forEach(function (r) { by31[r.glyph] = (by31[r.glyph] || 0) + 1; });
    assert.ok(by31["^"] === 28 && by31["s"] === 6 && by31["."] === 10, "G31/Ticket 52/T0103: 28 mountain · 6 highland (the 6x6 plateau) · 10 plain rim columns");
    assert.strictEqual(WM31.roadTiles(MAP31).length, 88, "G31/T0109: 88 road tiles (152 → 88, every road is 1 tile wide)");
    assert.strictEqual(WM31.roadCaps(MAP31).length, 2, "G31/T0109: 2 road caps (10 → 2, no bridges left — only the V door's two mouths)");
    assert.strictEqual(WM31.roadShoulders(MAP31).length, 169, "G31/T0109: 169 worn shoulder tiles (152 → 169)");
    var pines31 = WM31.pineModels(MAP31);
    assert.strictEqual(pines31.length, 8, "G31: 8 dead-pine models (RIDGE.pines)");
    assert.ok(pines31.every(function (p) { return p.h >= 16 && p.h < 34 && Math.abs(p.w - p.h * 0.36) < 1e-9; }),
      "G31: every pine is 16-34 px tall, 0.36 wide");
    assert.strictEqual(JSON.stringify(WM31.pineModels(MAP31)), JSON.stringify(pines31),
      "G31: the pine layout is deterministic (hash)");
    // the scene transform is OPT-IN: the clean desc (the style sheets, the A/B) is untouched
    var clean31 = SW31.build(MAP31, { bridges: true, steps: true });
    assert.strictEqual(clean31.tiles.length, MAP31.cols * MAP31.rows, "G31: without `diegetic` the desc is the clean 48 x 36 grid");
    assert.strictEqual(clean31.diegetic, undefined, "G31: no diegetic info on the clean desc");
    var d31 = SW31.build(MAP31, { bridges: true, steps: true, diegetic: true });
    assert.ok(d31.diegetic && d31.diegetic.ridge === 0 && d31.diegetic.caps === 2 &&
      d31.diegetic.shoulders === 169 && d31.diegetic.anchors === 4,
      "G31/T0109: dress() reports 0 ridge columns · 2 caps · 169 shoulders · 4 anchor props (T0107: the silhouette ridge band is retired), got " + JSON.stringify(d31.diegetic));
    assert.strictEqual(d31.tiles.length, clean31.tiles.length, "G31/T0107: no ridge ground columns are added on the live overworld");
    var ridge31 = d31.tiles.filter(function (t) { return t.kind === "ridge"; });
    assert.strictEqual(ridge31.length, 0, "G31/T0107: no `ridge` tiles on the live overworld (the pure applyRidge helper stays for the sample sheet)");
    // the caps + shoulders recolour existing tiles only (no new mesh, position kept)
    function cell31(desc, tx, ty) {
      return desc.tiles.filter(function (t) { return t.kind !== "ridge" && t.tx === tx && t.ty === ty; })[0];
    }
    assert.strictEqual(cell31(d31, 27, 17).color, Pal31.mix(C31.road, C31.meadow, 0.5),
      "G31/T52: the Elcid door cap (27, 17) blends 50 % road -> meadow");
    assert.strictEqual(cell31(d31, 27, 20).color, Pal31.mix(C31.road, C31.meadow, 0.5),
      "G31/T0109: the Elcid south mouth cap (27, 20) blends 50 % road -> meadow (the causeway elbow cap is gone with the bridges)");
    assert.notStrictEqual(cell31(d31, 56, 20).color, Pal31.mix(C31.road, C31.bridge, 0.5),
      "G31/T0109: the old east causeway elbow (56, 20) is no longer a road->bridge cap");
    var sh31 = WM31.roadShoulders(MAP31)[0];
    var shClean31 = cell31(clean31, sh31[0], sh31[1]);
    assert.strictEqual(cell31(d31, sh31[0], sh31[1]).color, Pal31.mix(shClean31.color, C31.road, 0.30),
      "G31: a worn shoulder blends 30 % toward road");
    assert.strictEqual(cell31(d31, sh31[0], sh31[1]).x, shClean31.x, "G31: a shoulder keeps its tile position (colour only)");
    // the anchor props — the Elcid tower + the Woods arch behind the two gate meshes
    assert.strictEqual(d31.props.length, clean31.props.length + 4, "G31: 4 anchor props added (1 tower + 2 posts + 1 crown)");
    var gv31 = d31.props.filter(function (p) { return p.kind === "gate" && p.glyph === "V"; })[0];
    var gc31 = d31.props.filter(function (p) { return p.kind === "gate" && p.glyph === "G"; })[0];
    var tower31 = d31.props.filter(function (p) { return p.kind === "tuft" && p.color === "night" && p.height === 3.5; })[0];
    assert.ok(tower31 && Math.abs(tower31.z - (gv31.z - 0.85)) < 1e-9 && tower31.size === 0.62,
      "G31: the tower stands 0.85 u behind the Elcid gate");
    var arch31 = d31.props.filter(function (p) { return p.kind === "tuft" && p.color === "hazeDeep"; });
    assert.strictEqual(arch31.length, 3, "G31: the Woods arch = 2 posts + 1 crown");
    var crown31 = arch31.filter(function (p) { return p.height === 0.5; })[0];
    var posts31 = arch31.filter(function (p) { return p.height === 2.6; });
    assert.ok(crown31 && posts31.length === 2 && Math.abs(crown31.y - (gc31.y + 2.6)) < 1e-9 &&
      Math.abs(Math.abs(posts31[0].x - gc31.x) - 1.22) < 1e-9 && Math.abs(posts31[1].x - gc31.x - 1.22) < 1e-9,
      "G31: the arch posts sit at +-1.22 u behind the Woods gate and the crown rides the post tops");
    // the camera clamp reads the clean land bounds (the ridge band is scenery past the shore)
    assert.strictEqual(JSON.stringify(W31.landBounds(d31)), JSON.stringify(W31.landBounds(clean31)),
      "G31: landBounds ignores the ridge band (the E79 clamp is unchanged)");
    // the instances are untouched by the overworld-only transforms
    var in31 = SW31.build(sb31.RPG.Data.INSTANCES.instance_elcid, { diegetic: true });
    assert.strictEqual(in31.diegetic, undefined, "G31: an instance build skips dress() (overworld only)");
    // the wiring: sceneWorld + renderer source
    var sw31src = fs.readFileSync(path.join(rootDir, "src", "render3d", "sceneWorld.js"), "utf8");
    assert.ok(sw31src.indexOf("if (o.diegetic && areaType === \"overworld\" && WM && typeof WM.dress === \"function\")") !== -1 &&
      sw31src.indexOf("desc.diegetic = WM.dress(desc, map);") !== -1,
      "G31: sceneWorld.build calls WorldMotion.dress when `diegetic`");
    var w3r31 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3dRenderer.js"), "utf8");
    assert.ok(w3r31.indexOf("diegetic: true") !== -1, "G31: the world renderer builds the overworld with `diegetic: true`");
    assert.ok(w3r31.indexOf("World3DRenderer.prototype._drawMotionFraming") === -1,
      "G31/T0107: the dead-pine motion framing is retired from the live game");
    assert.ok(w3r31.indexOf("World3DRenderer.prototype._drawDrift = function") !== -1,
      "G31: the 2D pass keeps the drift overlay");
    assert.ok(w3r31.indexOf("this._drawDrift(ctx, this.time);") > w3r31.indexOf("this._drawWeatherAndAtmosphere(ctx, world);"),
      "G31: the drift still draws after the weather pass");
    assert.ok(w3r31.indexOf("fetch(") === -1 && w3r31.indexOf("TextureLoader") === -1,
      "G31: the overlays add no fetch / texture loader");
    var html31b = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    // v0.8.25 added no script tag (84); E84 bagUI.js + E85 npcPlaceholders.js brought it 85 -> 87
    assert.strictEqual((html31b.match(/\?v=/g) || []).length, 89, "G31: ?v= is 88 after bagUI.js (E84) + npcPlaceholders.js (E85) + music.js (T67) on top of the E64 slice (87 <script src> tags + styles.css)");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G31: SAVE_SCHEMA stays 4 (presentation only)");
  })

  .then(function () {
    // G32. E64 "Ideological Weight" — the faction bars slice (D248 ✅ · D204 canon · D265
    // rename, v0.8.26-alpha.001). D204 canon: 10 / 25 / 50 thresholds, four independent
    // 0–100 meters, numeric bars behind a Dev Tools toggle (off by default). D265: the
    // fourth faction is Verdant Canopy — id `verdant`, legacy `wildgrove` read as an alias
    // (no SAVE_SCHEMA bump, no wipe). Also fixes the idleSync.zeroFlags key bug.
    var FW32 = RPG.Engine.FactionWeight, IS32 = RPG.Engine.IdleSync;
    assert.strictEqual(JSON.stringify(FW32.FACTIONS), JSON.stringify(["warden", "foundry", "choir", "verdant", "yesod"]),
      "G32/D281: FactionWeight.FACTIONS = warden · foundry · choir · verdant · yesod (zero-rep gate)");
    assert.strictEqual(FW32.FACTIONS.indexOf("wildgrove"), -1, "G32/D265: the old id is gone from FactionWeight.FACTIONS");
    assert.strictEqual(FW32.REP_GAIN && FW32.REP_GAIN.yesod, 0, "G32/D281: yesod is rep-gated at 0 (REP_GAIN yesod: 0)");
    assert.strictEqual(JSON.stringify(FW32.THRESHOLDS), JSON.stringify([10, 25, 50]), "G32/D204: FactionWeight thresholds are 10 / 25 / 50");
    assert.strictEqual(JSON.stringify(IS32.THRESHOLDS), JSON.stringify([10, 25, 50]), "G32/D204: IdleSync thresholds are 10 / 25 / 50");
    assert.strictEqual(IS32.FACTIONS.indexOf("verdant") !== -1 && IS32.FACTIONS.indexOf("wildgrove") === -1, true,
      "G32/D265: IdleSync.FACTIONS carries verdant, not wildgrove");
    assert.strictEqual(FW32.LEGACY.wildgrove, "verdant", "G32/D265: the legacy alias maps wildgrove -> verdant");
    assert.strictEqual(FW32.getTier(9), "Tier0", "G32/D204: 9 is Tier 0");
    assert.strictEqual(FW32.getTier(10), "Tier1", "G32/D204: 10 is Tier 1");
    assert.strictEqual(FW32.getTier(25), "Tier2", "G32/D204: 25 is Tier 2");
    assert.strictEqual(FW32.getTier(50), "Tier3", "G32/D204: 50 is Tier 3");
    // the idleSync.zeroFlags fix — exactly t10 / t25 / t50, no stray t75
    var zf32 = IS32.normalize({}).thresholds;
    IS32.FACTIONS.forEach(function (id) {
      assert.strictEqual(JSON.stringify(Object.keys(zf32[id]).sort()), JSON.stringify(["t10", "t25", "t50"]),
        "G32: idleSync zeroFlags is exactly t10 / t25 / t50 for " + id);
    });
    // the meters rehydrate (factionWeight.normalize used to drop them to 0)
    var nw32 = FW32.normalize({ faction: { warden: 33, verdant: 61 }, thresholds: { verdant: { t10: true, t25: true, t50: false } } });
    assert.strictEqual(nw32.faction.warden, 33, "G32: a saved meter rehydrates (warden 33)");
    assert.strictEqual(nw32.faction.verdant, 61, "G32: a saved verdant meter rehydrates (61)");
    assert.ok(nw32.thresholds.verdant.t10 === true && nw32.thresholds.verdant.t25 === true && nw32.thresholds.verdant.t50 === false,
      "G32: the saved verdant threshold flags rehydrate");
    // the legacy `wildgrove` save key reads as verdant (no wipe, no throw)
    var lw32 = FW32.normalize({ faction: { wildgrove: 42 }, thresholds: { wildgrove: { t10: true, t25: false, t50: false } } });
    assert.strictEqual(lw32.faction.verdant, 42, "G32/D265: a legacy wildgrove meter rehydrates as verdant (42)");
    assert.strictEqual(lw32.thresholds.verdant.t10, true, "G32/D265: a legacy wildgrove flag row rehydrates");
    var li32 = IS32.normalize({ faction: { wildgrove: 17 }, thresholds: { wildgrove: { t25: true } } });
    assert.strictEqual(li32.faction.verdant, 17, "G32/D265: idleSync reads the legacy wildgrove key as verdant (17)");
    assert.strictEqual(li32.thresholds.verdant.t25, true, "G32/D265: idleSync reads a legacy wildgrove flag row");
    var aw32 = FW32.adjustWeight({ faction: { verdant: 40 } }, "wildgrove", 5);
    assert.ok(aw32.before === 40 && aw32.after === 45, "G32/D265: adjustWeight accepts the legacy id (40 -> 45)");
    // the flags + the UI wiring
    assert.strictEqual(RPG.DebugFlags.showFactionBars, false, "G32/D248: the faction bars dev flag defaults OFF (session-only, never saved)");
    assert.strictEqual(typeof RPG.UI.FactionUI, "function", "G32/D248: RPG.UI.FactionUI loads (headless)");
    var fui32 = fs.readFileSync(path.join(rootDir, "src", "ui", "factionUI.js"), "utf8");
    assert.ok(fui32.indexOf('id: "verdant", name: "Verdant Canopy"') !== -1 && fui32.indexOf("Wildgrove") === -1,
      "G32/D265: the bars read Verdant Canopy (no Wildgrove left)");
    assert.ok(fui32.indexOf("THRESHOLDS = [10, 25, 50]") !== -1, "G32/D204: the bars mark tiers at 10 / 25 / 50");
    var b32 = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(b32.indexOf('id="dev-toggle-faction-bars"') !== -1 &&
      b32.indexOf("RPG.DebugFlags.showFactionBars = !RPG.DebugFlags.showFactionBars") !== -1,
      "G32/D248: the Dev Tools modal carries the #dev-toggle-faction-bars switch");
    assert.ok(b32.indexOf("if (RPG.DebugFlags.showFactionBars) fui.show(); else fui.hide();") !== -1,
      "G32/D248: the switch shows / hides the bars panel");
    var m32 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(m32.indexOf('this._adjustFaction("verdant", 2);') !== -1 && m32.indexOf('this._adjustFaction("wildgrove"') === -1,
      "G32/D265: main.js weighs verdant (the blue-treasure claim) — no old id call left");
    assert.ok(m32.indexOf("if (RPG.DebugFlags && RPG.DebugFlags.showFactionBars) this.factionUI.show();") !== -1,
      "G32/D248: main.js boots the bars hidden unless the dev flag is on");
    var h32 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(h32.indexOf('src="src/ui/factionUI.js') !== -1 && h32.indexOf("src/ui/factionUI.js") < h32.indexOf("src/main.js"),
      "G32/D248: index.html loads src/ui/factionUI.js before main.js");
    assert.strictEqual((h32.match(/\?v=/g) || []).length, 89, "G32: ?v= is 88 (87 <script src> tags + styles.css — factionUI.js is one of them)");
    assert.strictEqual(RPG.Data.WORLD_NAMES.byFaction.verdant, "Olam", "G32/D265: WORLD_NAMES keys verdant (Olam)");
    assert.strictEqual(RPG.Data.getWorldName("wildgrove"), "Olam", "G32/D265: the legacy world-name key still resolves");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G32/D265: SAVE_SCHEMA stays 4 (legacy alias — no wipe)");
  })

  .then(function () {
    // G33. E81 "Elcid — The Crossroads" (the 2026-12-20 redesign, D266–D275) — the 64 x 60
    // town, nine districts, the one doorway rule, the Walled Lamp Inn wake-up, the three
    // talk-only newcomers and the brass-lamp streetlamps.
    var INST33 = RPG.Data.INSTANCES;
    var T33 = INST33.instance_elcid;
    assert.strictEqual(T33.cols, 64, "G33/E81: the town grid is 64 tiles wide");
    assert.strictEqual(T33.rows, 60, "G33/E81: the town grid is 60 tiles tall");
    assert.strictEqual(T33.grid.length, 60, "G33/E81: the town has 60 rows");
    T33.grid.forEach(function (row) { assert.strictEqual(row.length, 64, "G33/E81: every town row is 64 glyphs"); });
    assert.strictEqual(T33.spawn.tx, 31, "G33/E81: the town spawn sits inside the South Gate (tx)");
    assert.strictEqual(T33.spawn.ty, 53, "G33/E81: the town spawn sits inside the South Gate (ty)");
    // nine non-overlapping named districts
    assert.strictEqual(T33.districts.length, 9, "G33/E81: nine named districts");
    T33.districts.forEach(function (d, i) {
      assert.ok(d.id && d.name, "G33/E81: district " + i + " carries an id + a name");
      for (var j = i + 1; j < T33.districts.length; j++) {
        var o = T33.districts[j];
        var overlap = d.tx < o.tx + o.w && o.tx < d.tx + d.w && d.ty < o.ty + o.h && o.ty < d.ty + d.h;
        assert.ok(!overlap, "G33/E81: district " + d.id + " never overlaps " + o.id);
      }
    });
    assert.strictEqual(T33.districts.map(function (d) { return d.name; }).join(", "),
      "Foundry Ward, Watch Row, Scale Row, Lamp Row, The Wellmarket, Chapel Close, Physic Gardens, The Millrace, The Crofts",
      "G33/E81: the nine district names (D266)");
    // ten landmark buildings on `H` footprints; the inn first (smoke + door pools read prop 0)
    assert.strictEqual(T33.buildings.length, 10, "G33/E81: ten landmark buildings");
    assert.strictEqual(T33.buildings[0].sign, "Walled Lamp Inn", "G33/E81: the inn is the first building prop");
    T33.buildings.forEach(function (b) {
      assert.ok(typeof b.doorTx === "number" && typeof b.doorTy === "number", "G33/E81: " + b.sign + " carries a door");
      var footH = true;
      for (var yy = b.ty; yy < b.ty + b.h; yy++) for (var xx = b.tx; xx < b.tx + b.w; xx++) {
        if (T33.grid[yy].charAt(xx) !== "H") footH = false;
      }
      assert.ok(footH, "G33/E81: " + b.sign + " stands on `H` footprint glyphs");
    });
    // eight townsfolk: Selina first, the three E81 newcomers talk-only
    assert.strictEqual(T33.npcs.length, 8, "G33/E81: eight townsfolk in the town");
    assert.strictEqual(T33.npcs[0].id, "npc_selina", "G33/E81: Selina stays the first NPC");
    ["npc_virgil", "npc_cassia", "npc_paracels"].forEach(function (id) {
      var n = T33.npcs.filter(function (x) { return x.id === id; })[0];
      assert.ok(n && n.kind === "dialog" && n.dialogue && n.dialogue.length > 20,
        "G33/E81: " + id + " talks (the talk-only newcomer)");
    });
    assert.strictEqual(T33.npcs.filter(function (n) { return n.kind === "vendor"; }).length, 1,
      "G33/E81: still one vendor (Sera)");
    // the one doorway rule: every gate lands on its paired tile, both ways
    var w33 = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
    w33.enterInstance("instance_elcid");
    w33.getLeader().tx = 31; w33.getLeader().ty = 54;      // the South Gate tiles (30-32, 54)
    var evS33 = w33._onStepComplete();
    assert.ok(evS33 && evS33.type === "exit_instance" && evS33.portalId === "elcid_south_gate",
      "G33/E81: the South Gate doorway returns to the overworld");
    assert.ok(w33.areaType === "overworld" && w33.getLeader().tx === 27 && w33.getLeader().ty === 20,
      "G33/E81/T52/T0109: the South Gate lands at the paired overworld tile on the road column (27, 20)");
    w33.getLeader().tx = 27; w33.getLeader().ty = 16;      // the overworld's silent north door (T0109: ONE tile on the 1-tile road column 27)
    var evN33 = w33._onStepComplete();
    assert.ok(evN33 && evN33.type === "enter_instance" && evN33.instanceId === "instance_elcid" &&
      evN33.portalId === "vestibule_elcid_north", "G33/E81: the overworld's north door steps into the town");
    assert.ok(w33.areaType === "instance" && w33.getLeader().tx === 31 && w33.getLeader().ty === 5,
      "G33/E81: the north door arrives inside the town's North Gate (31, 5)");
    w33.getLeader().tx = 30; w33.getLeader().ty = 4;       // the town's North Gate
    var evN33b = w33._onStepComplete();
    assert.ok(evN33b && evN33b.type === "exit_instance" && evN33b.portalId === "elcid_north_gate",
      "G33/E81: the town's North Gate steps back out");
    assert.ok(w33.areaType === "overworld" && w33.getLeader().tx === 27 && w33.getLeader().ty === 14,
      "G33/E81/T0109: the North Gate arrives ON the 1-tile north road (27, 14)");
    w33.enterInstance("instance_elcid");
    w33.getLeader().tx = 58; w33.getLeader().ty = 29;      // the East Gate (58-59, 29-31)
    var evW33 = w33._onStepComplete();
    assert.ok(evW33 && evW33.type === "exit_instance" && evW33.portalId === "elcid_woods_gate",
      "G33/E81/T62: the town's East Gate steps out onto the overworld");
    assert.ok(w33.getLeader().tx === 30 && w33.getLeader().ty === 19,
      "G33/E81/T62: ... arriving on the overworld tile right of the V door (30, 19)");
    w33.enterInstance("instance_woods");
    w33.getLeader().tx = 0; w33.getLeader().ty = 9;        // the woods' west door
    var evW33b = w33._onStepComplete();
    assert.ok(evW33b && evW33b.type === "exit_instance" && evW33b.portalId === "woods_west_gate",
      "G33/E81/T62: the woods' west door steps out onto the overworld");
    assert.ok(w33.getLeader().tx === 45 && w33.getLeader().ty === 12,
      "G33/E81/T62: ... arriving on the cleared grass south of the woods G gate (45, 12)");
    // the quiet district caption: answered once per entry, silent while you stay
    var d33 = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
    d33.enterInstance("instance_elcid");
    d33.getLeader().tx = 31; d33.getLeader().ty = 28;      // the Wellmarket plaza
    var dev33 = d33._onStepComplete();
    assert.ok(dev33 && dev33.type === "district_enter" && dev33.districtId === "wellmarket" && dev33.name === "The Wellmarket",
      "G33/E81: stepping into the market plaza answers one district caption");
    assert.strictEqual(d33._onStepComplete(), null, "G33/E81: standing in the same district answers nothing more");
    d33.getLeader().tx = 34; d33.getLeader().ty = 22;      // Lamp Row (the inn front)
    var dev33b = d33._onStepComplete();
    assert.ok(dev33b && dev33b.type === "district_enter" && dev33b.districtId === "lamp" && dev33b.name === "Lamp Row",
      "G33/E81: walking on into Lamp Row answers its caption");
    // the Walled Lamp Inn wake-up
    var inn33 = new RPG.Engine.TileWorldEngine(RPG.Engine.Party.createInitialPartyState());
    inn33.recoverAtVillageInn();
    assert.ok(inn33.areaType === "instance" && inn33.getLeader().tx === 36 && inn33.getLeader().ty === 22,
      "G33/E81: a defeat wakes the party outside the Walled Lamp Inn (36, 22)");
    assert.strictEqual(inn33.currentMap.grid[22].charAt(36), ",", "G33/E81: ... on the inn's cobbles");
    // the district caption UI + the wiring
    var TU33 = RPG.UI.TransitionUI;
    assert.strictEqual(TU33.DISTRICT_ID, "district-title", "G33/E81: the district caption id");
    assert.strictEqual(typeof TU33.showDistrict, "function", "G33/E81: TransitionUI.showDistrict exists");
    assert.strictEqual(TU33.showDistrict("The Wellmarket"), false, "G33/E81: showDistrict is a headless no-op (no DOM)");
    var h33 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
    assert.ok(h33.indexOf('id="district-title"') !== -1, "G33/E81: index.html carries the #district-title node");
    var css33 = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    assert.ok(css33.indexOf("@keyframes district-title") !== -1 && css33.indexOf(".district-title.is-showing") !== -1,
      "G33/E81: styles.css carries the quiet district caption");
    var m33 = fs.readFileSync(path.join(rootDir, "src", "main.js"), "utf8");
    assert.ok(m33.indexOf('worldEvent.type === "district_enter"') !== -1 &&
      m33.indexOf("RPG.UI.TransitionUI.showDistrict(worldEvent.name)") !== -1,
      "G33/E81: main.js routes district_enter through handleWorldEvent");
    var we33 = fs.readFileSync(path.join(rootDir, "src", "engine", "worldEngine.js"), "utf8");
    assert.ok(we33.indexOf("TileWorldEngine.prototype._usePortal") !== -1 &&
      we33.indexOf("TileWorldEngine.prototype._districtAt") !== -1,
      "G33/E81: worldEngine carries the doorway rule + the district lookup");
    var wm33 = fs.readFileSync(path.join(rootDir, "src", "render3d", "worldMotion.js"), "utf8");
    assert.ok(wm33.indexOf("lampsOf: lampsOf") !== -1 && wm33.indexOf("Streetlamp") !== -1,
      "G33/E81: worldMotion carries the brass lamp streetlamps");
    assert.strictEqual(RPG.Engine.SaveManager.SCHEMA, 4, "G33/E81: SAVE_SCHEMA stays 4 (no new persisted field)");
  })
  .then(function () {
    // T57. Ticket 57 — the achievement/Ledger toast stack moves to top-left
    // (.banner-stack left:16px, align-items: flex-start) and drops below the
    // battle turn-order strip in battle mode (achievementsUI / journalUI).
    var cssSrc = fs.readFileSync(path.join(rootDir, "styles.css"), "utf8");
    var bs = cssSrc.slice(cssSrc.indexOf(".banner-stack {"));
    var bsBlock = bs.slice(0, bs.indexOf("}"));
    assert.ok(bsBlock.indexOf("position: absolute;") !== -1, "T64: .banner-stack is position:absolute");
    assert.ok(bsBlock.indexOf("position: fixed;") === -1, "T64: .banner-stack no longer position:fixed");
    assert.ok(bsBlock.indexOf("left: 12px;") !== -1, "T64: .banner-stack anchors left (12px)");
    assert.ok(bsBlock.indexOf("right: 12px;") === -1, "T64: .banner-stack never anchors right");
    assert.ok(bsBlock.indexOf("align-items: flex-start;") !== -1, "T57: .banner-stack align-items is flex-start");
    assert.ok(bsBlock.indexOf("align-items: flex-end;") === -1, "T57: .banner-stack no longer uses flex-end");
    var shellBlock = cssSrc.slice(cssSrc.indexOf("#app-shell {"), cssSrc.indexOf("}", cssSrc.indexOf("#app-shell {")) + 1);
    assert.ok(shellBlock.indexOf("position: relative;") !== -1, "T64: #app-shell carries position:relative");
    assert.ok(shellBlock.indexOf("position: fixed;") === -1, "T64: #app-shell no longer position:fixed");
    var aui = fs.readFileSync(path.join(rootDir, "src", "ui", "achievementsUI.js"), "utf8");
    assert.ok(aui.indexOf("main.stage-wrap") !== -1, "T71: achievementsUI.ensureBannerStack mounts inside main.stage-wrap");
    assert.ok(aui.indexOf("turnStrip") !== -1 && aui.indexOf("getBoundingClientRect") !== -1,
      "T57: achievementsUI.ensureBannerStack drops below #turn-strip in battle");
    var jui = fs.readFileSync(path.join(rootDir, "src", "ui", "journalUI.js"), "utf8");
    assert.ok(jui.indexOf("main.stage-wrap") !== -1, "T71: journalUI.ensureBannerStack mounts inside main.stage-wrap");
    assert.ok(jui.indexOf("turnStrip") !== -1 && jui.indexOf("getBoundingClientRect") !== -1,
      "T57: journalUI.ensureBannerStack drops below #turn-strip in battle");
  })



  .then(function () {
    // T0113 — Item Attributes: atk/agi/mag/def retire; primary str/dex/int +
    // secondary crit/armour/res/block/dodge/parry (data, formulas, engine wiring).
    var P11 = RPG.Engine.Party;
    var B11 = RPG.Engine.BattleEngine;
    var F11 = RPG.Engine.Formulas;

    // (a) data: the legacy stat keys are gone from every template bag.
    function noLegacyStatKeys11(obj) {
      if (!obj) return false;
      return !("atk" in obj) && !("agi" in obj) && !("mag" in obj) && !("def" in obj);
    }
    ["kael", "mirabel", "halvard", "vesper", "gideon", "astrid"].forEach(function (id) {
      var t11 = RPG.Data.HEROES[id];
      assert.ok(noLegacyStatKeys11(t11.baseStats), "T0113: " + id + " baseStats has no atk/agi/mag/def");
      assert.ok(noLegacyStatKeys11(t11.growth), "T0113: " + id + " growth has no atk/agi/mag/def");
    });
    Object.keys(RPG.Data.CHARACTER_PARTS.archetypes).forEach(function (id) {
      var a11 = RPG.Data.CHARACTER_PARTS.archetypes[id];
      assert.ok(noLegacyStatKeys11(a11.baseStats) && noLegacyStatKeys11(a11.growth), "T0113: archetype " + id + " has no legacy stat keys");
    });
    Object.keys(RPG.Data.ENEMIES).forEach(function (id) {
      assert.ok(noLegacyStatKeys11(RPG.Data.ENEMIES[id].stats), "T0113: enemy " + id + " stats has no legacy keys");
    });
    Object.keys(RPG.Data.MONSTERS).forEach(function (id) {
      var m11 = RPG.Data.MONSTERS[id];
      assert.ok(noLegacyStatKeys11(m11.baseStats) && noLegacyStatKeys11(m11.growth), "T0113: monster " + id + " baseStats/growth has no legacy keys");
    });

    // (b) the computeHeroStats baseline (kael Lv 1, no gear).
    var kaelBase11 = P11.computeHeroStats({ id: "kael", level: 1, equipment: {} }, null);
    assert.strictEqual(kaelBase11.str, 24, "T0113: kael Lv 1 str 24");
    assert.strictEqual(kaelBase11.dex, 16, "T0113: kael Lv 1 dex 16");
    assert.strictEqual(kaelBase11.int, 16, "T0113: kael Lv 1 int 16");
    assert.strictEqual(kaelBase11.armour, 16, "T0113: kael Lv 1 armour 16");
    assert.strictEqual(kaelBase11.crit, 8, "T0113: heroes carry the crit base 8");
    assert.strictEqual(kaelBase11.block, 0, "T0113: block defaults to 0");
    assert.strictEqual(kaelBase11.dodge, 0, "T0113: dodge defaults to 0");
    assert.strictEqual(kaelBase11.parry, 0, "T0113: parry defaults to 0");
    assert.strictEqual(kaelBase11.res, 0, "T0113: res defaults to 0");

    // (c) a legacy created-avatar template (old keys) computes identical stats.
    var legacyTmpl11 = { baseStats: { maxHp: 100, maxMp: 10, atk: 5, def: 3, mag: 4, agi: 2 }, growth: { maxHp: 2, maxMp: 1, atk: 1, def: 1, mag: 1, agi: 1 } };
    var legacyHero11 = { template: legacyTmpl11, level: 1, equipment: {} };
    var legacyStats11 = P11.computeHeroStats(legacyHero11, null);
    assert.strictEqual(legacyStats11.str, 5, "T0113: legacy template str = atk (5)");
    assert.strictEqual(legacyStats11.dex, 2, "T0113: legacy template dex = agi (2)");
    assert.strictEqual(legacyStats11.int, 4, "T0113: legacy template int = mag (4)");
    assert.strictEqual(legacyStats11.armour, 3, "T0113: legacy template armour = def (3)");
    var newTmpl11 = { baseStats: { maxHp: 100, maxMp: 10, str: 5, dex: 2, int: 4, armour: 3 }, growth: { maxHp: 2, maxMp: 1, str: 1, dex: 1, int: 1, armour: 1 } };
    var newHero11 = { template: newTmpl11, level: 1, equipment: {} };
    assert.deepStrictEqual(P11.computeHeroStats(newHero11, null), legacyStats11, "T0113: a legacy created-avatar template computes identical stats");

    // (d) gear: the 17 items carry the migrated + secondary stats.
    var gearTable11 = {
      flame_brand: { str: 12, int: 4, crit: 3 },
      glacier_blade: { str: 13, armour: 2, parry: 3 },
      viper_dagger: { str: 9, dex: 6, dodge: 4 },
      storm_staff: { str: 5, int: 14, res: 3 },
      hunters_bow: { str: 11, dex: 5, crit: 2, dodge: 2 },
      sunlit_spear: { str: 14, maxHp: 15, parry: 4 },
      alchemist_flask: { str: 7, int: 13, maxMp: 10, res: 3 },
      valkyrie_halberd: { str: 14, int: 7, armour: 3, parry: 3, res: 2 },
      eclipse_katana: { str: 15, dex: 7, crit: 4 },
      knights_plate: { armour: 11, maxHp: 18, block: 5, res: 2 },
      crimson_robe: { armour: 6, int: 8, maxMp: 10, res: 4 },
      ranger_vest: { armour: 7, dex: 5, str: 3, dodge: 4 },
      glacial_mail: { armour: 10, maxHp: 12, int: 4, block: 3, res: 3 },
      silver_charm: { int: 5, maxMp: 8, res: 3 },
      volt_ring: { int: 6, dex: 4, crit: 2, dodge: 2 },
      lion_crest: { str: 5, armour: 4, maxHp: 12, block: 3, parry: 2 },
      sinistral_sigil: { str: 8, int: 8, dex: 5, crit: 3, dodge: 3, parry: 3 }
    };
    Object.keys(gearTable11).forEach(function (id) {
      assert.strictEqual(JSON.stringify(RPG.Data.GEAR[id].stats), JSON.stringify(gearTable11[id]), "T0113: gear " + id + " stats (migrated + secondaries)");
    });

    // (e) formulas: flat Resistance (100 % -> 0 damage) + crit from stats.crit.
    var resHit11 = F11.calculateDamage({ stats: { str: 40 } }, { stats: { armour: 10, res: 100 } }, { stat: "str", power: 1.0, element: "fire" });
    assert.strictEqual(resHit11.amount, 0, "T0113: 100 % flat Resistance deals 0 damage");
    var realChance11 = RPG.Rand.chance;
    RPG.Rand.chance = function () { return true; };
    try {
      var critHit11 = F11.calculateDamage({ stats: { str: 40, crit: 50 } }, { stats: { armour: 10 } }, { stat: "str", power: 1.0, element: "physical" });
      assert.strictEqual(critHit11.isCrit, true, "T0113: the crit stat rolls a crit");
      var defCritHit11 = F11.calculateDamage({ stats: { str: 40 } }, { stats: { armour: 10 } }, { stat: "str", power: 1.0, element: "physical" });
      assert.strictEqual(defCritHit11.isCrit, true, "T0113: the default crit (8 %) still rolls");
      var intCritHit11 = F11.calculateDamage({ stats: { int: 40, crit: 100 } }, { stats: { armour: 10 } }, { stat: "int", power: 1.0, element: "physical" });
      assert.strictEqual(intCritHit11.isCrit, false, "T0113: crit never applies to INT skills");
    } finally {
      RPG.Rand.chance = realChance11;
    }

    // (f) battleEngine wiring: Dodge on any attack, Parry on physical/ballistic only,
    // Block on hero targets (halving the hit). The dodge/parry caps (80 % / 50 %)
    // are exceeded by these values, so the RNG roll is forced for the wiring check.
    var dP11 = P11.createInitialPartyState();
    var dB11 = new B11(dP11, RPG.Data.ENCOUNTERS[0]);
    var dHero11 = dB11.getHeroes()[0];
    var dEnemy11 = dB11.getEnemies()[0];
    dEnemy11.stats.dodge = 100;
    dEnemy11.stats.parry = 100;
    var realChanceD11 = RPG.Rand.chance;
    RPG.Rand.chance = function () { return true; };
    var dEvs11 = [];
    var dDealt11 = dB11._applyAttackHit(dHero11, dEnemy11, { stat: "str", power: 1.0, element: "fire" }, dEvs11);
    assert.strictEqual(dDealt11, 0, "T0113: a 100 % Dodge misses the attack");
    assert.ok(dEvs11.some(function (e) { return e.type === "float_text" && e.text === "DODGE"; }), "T0113: the DODGE float is pushed");
    dEnemy11.stats.dodge = 0;
    var pEvs11 = [];
    var pDealt11 = dB11._applyAttackHit(dHero11, dEnemy11, { stat: "str", power: 1.0, element: "physical" }, pEvs11);
    assert.strictEqual(pDealt11, 0, "T0113: a 100 % Parry (physical) deflects the attack");
    assert.ok(pEvs11.some(function (e) { return e.type === "float_text" && e.text === "PARRY"; }), "T0113: the PARRY float is pushed");
    var p2Evs11 = [];
    var p2Dealt11 = dB11._applyAttackHit(dHero11, dEnemy11, { stat: "str", power: 1.0, element: "fire" }, p2Evs11);
    assert.ok(p2Dealt11 > 0, "T0113: parry does not apply to non-physical elements");
    assert.ok(!p2Evs11.some(function (e) { return e.type === "float_text" && e.text === "PARRY"; }), "T0113: no PARRY for a fire attack");
    RPG.Rand.chance = realChanceD11;
    var blkP11 = P11.createInitialPartyState();
    var blkB11 = new B11(blkP11, RPG.Data.ENCOUNTERS[0]);
    var blkH11 = blkB11.getHeroes()[0];
    blkH11.stats.block = 100;
    var blkEvs11 = [];
    blkB11._applyAttackHit(blkH11, blkH11, { stat: "str", power: 1.0, element: "physical" }, blkEvs11);
    assert.ok(blkEvs11.some(function (e) { return e.type === "float_text" && e.text === "BLOCK"; }), "T0113: a Block roll pushes a BLOCK float");
    assert.ok(blkB11.log.some(function (l) { return /blocked!/.test(typeof l === "string" ? l : (l && l.text) || ""); }), "T0113: the log names the block");
    // the Block must halve the hit: compare the HP loss with and without block.
    function blockHpDrop11(blockPct) {
      var p11b = P11.createInitialPartyState();
      var b11b = new B11(p11b, RPG.Data.ENCOUNTERS[0]);
      var h11b = b11b.getHeroes()[0];
      if (blockPct) h11b.stats.block = blockPct;
      var hpBefore11 = h11b.hp;
      b11b._applyAttackHit(h11b, h11b, { stat: "str", power: 1.0, element: "physical" }, []);
      return hpBefore11 - h11b.hp;
    }
    var dropPlain11 = blockHpDrop11(0);
    var dropBlocked11 = blockHpDrop11(100);
    assert.ok(dropBlocked11 < dropPlain11, "T0113: Block halves the hit (" + dropBlocked11 + " < " + dropPlain11 + ")");

    // (g) turn order sorts on DEX.
    var torA11 = { id: "a", side: "hero", slotIndex: 0, stats: { dex: 1 } };
    var torB11 = { id: "b", side: "hero", slotIndex: 1, stats: { dex: 9 } };
    var torSorted11 = B11.prototype._roundOrder([torA11, torB11], false);
    assert.strictEqual(torSorted11[0].id, "b", "T0113: turn order sorts on DEX (higher dex first)");

    // (h) UI wiring + no legacy stat.* reads in src.
    var b11src = fs.readFileSync(path.join(rootDir, "src", "ui", "battleUI.js"), "utf8");
    assert.ok(b11src.indexOf("function primarySecondaryHtml") !== -1, "T0113: battleUI exposes the PRIMARY/SECONDARY block helper");
    assert.ok(b11src.indexOf("function gearStatsText") !== -1, "T0113: battleUI exposes the gear attribute text helper");
    assert.ok(b11src.indexOf('section-label">Primary') !== -1, "T0113: the hero sheet / monster card show the Primary block");
    assert.ok(b11src.indexOf('section-label">Secondary') !== -1, "T0113: the hero sheet / monster card show the Secondary block");
    var srcFiles11 = ["src/engine/party.js", "src/engine/formulas.js", "src/engine/battleEngine.js", "src/ui/battleUI.js", "src/data/gear.js", "src/data/heroes.js", "src/data/enemies.js", "src/data/monsters.js", "src/data/skills.js", "src/data/talentTree.js", "src/engine/encounterScaling.js"];
    srcFiles11.forEach(function (f) {
      var s = fs.readFileSync(path.join(rootDir, f), "utf8");
      assert.ok(/\.stats\.(atk|agi|mag|def)\b/.test(s) === false, "T0113: no stats.<legacy> in " + f);
    });
  })

  .then(function () {
    console.log("[smoke-test] PASS (" + RPG.VERSION.tag + ") -- E35-L4 layer B The 3D Overworld wired (world3dRenderer.js extends TileWorldCanvasRenderer behind worldCanvas.js + main.js, sceneWorld.js map -> scene description with the D161 height steps, world3d.js lens 40 / tilt-shift 12 % / cutout gates + node props) + the first Blender prop batch (scripts/blender/tree_oak.py · rock_boulder.py · pillar_stone.py -> .glb -> embedded .js via convert-3d-model.js, mounted by ModelRegistry.load -> registry-flagged clone -> Units.applyTint palette slots -> blob shadow, the D129 placeholder fallback, highland boulder scatter, 69 script tags / 70 ?v=, the 12 world pictures packed -> 25 textures), E68 The Canonical Clock (engine/idleSync.js build / validate / apply: awayMs = clamp(now - lastVerifiedAt, 0, 8 h), rollback -> 0 + re-anchor, seq nonce replay rejection, the 12-pool bit mask incl. the 6 gathering yields, faction 25/50/75 flags, the boot payout routed through the contract, steady_hand + conviction ladders -> 33 goals, ?v= 68, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)), E54 Bleak Grammar (D179 display-only renames -- Disciplines / Scars / Marks / Iron-Ether-Hand, the split K modal Labors | Scars tabs + the 1-line live status bar, D180 Tier-5 Scars at 6 Marks each -> 15 nodes / 30-Mark tree, Lethean Absolution respec copy, the F-11 bleak NPC voice pass, ?v= stays 64, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)), E53 Read the Tell (enemy AI archetypes instinctive/predatory/inquisitorial/boss_cycle + the Hollow Sovereign's 3-posture cycle with the amber canvas NEXT tell + telegraph break, Stagger turn pushback 1-2 slots once per enemy per round, the tether_fray/audited/rot consumers, the affinity-aware Companion AI, 3 Trophies -> 30 goals, ?v= stays 64, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)), E57 Affinity Code (the 10-element chart ballistic/earth/blight + the immune 0.0x / absorb -0.5x tiers, the six hero backstory weaknesses in both heroes.js and characterParts.js, the six blight skill reclassifications, the 6-species monster matrix + enemy mirror + statuses tether_fray/rot/audited + 2 Trophies -> 27 goals, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)), E52 Tether & Campfire (data/items.js fieldKit consumables + vendors stock + campfire.js banter/ration, battleEngine Field-Kit actions + Tether Pull revive at 25 % HP + getEndingIp/carryIpFrom, runState carryIp, the main.js campfire pause on floors 3/6/9 + flawless-floor counter, the 3 new Trophies -> 25 goals, docs/SFX_BIBLE.md 8.4, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)), E10b the endgame Character Creator (data/characterParts.js defaultGear starter kits, Avatar.freshAvatarId collision-safe ids, Party.joinCreatedHero replaces Character 1 + grants/equips the starter kit, the heroesCreated counter + forged_hero / hero_maker goals, src/ui/creatorUI.js + #creator-modal, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)), E13 the talent tree (data/talentTree.js 3 branches x 4 nodes, engine/talentTree.js buy / respec / boosts, trophy-point currency, stat + gather boosts, Sunder + Aether Font IP abilities, 250 g respec, the token-CSS tree in the Skills modal, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)), E4/E5 the first playable Phenomenon (caveTables.js + mapGen.js 10-floor generator, worldEngine runtime map lookup, the run loop startRun/_enterRunFloor/_onRunStairs/_endRun/_resumeRun, Red vs Blue chests, score + per-seed personal bests, the share code, src/ui/runUI.js HUD + summary card, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)), E3 layer B run-state spine (runState.js enter/saveFloor/resume/exit, Party.createRunParty, the north Phenomenon Gate rift portal, meta.runState + meta.campaignComplete, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4), ?v= 56 -> 57), Gothic 2.5D, followers, undead roster, VFX, companion monsters, companion auto-battle stances/intents (E15), life skills & idle gathering (E8), instances, save/load, WebAudio SFX, display modes & compact chrome (E20a), HiDPI canvas backing store (E20b), battle command icons & key badges (E22), world map modal (E23), objects layer chests & traps (E24), lore glossary canon (E25: 20 glossary entries + resolving lore keys on heroes/gear/sites/skills/species), vendor economy (E26: prices, 50% sell floor, gold save/reload, Elcid vendor NPC + first-visit greeting, battle gold), transition layer (E28: 250/200 ms area veil + top-of-view title, 140 ms CSS-only modal open, reduced-motion instant), display-font token (D87) and the tap-next-to-vendor trace (D88), the welcome-back offline payout screen (E32: 5 min gate, summary + per-hero XP bars, capped-at-8 h note, resumed/ended, Continue), the pixel landmark gates + instance exit tiles (E29-L1: sprite blit anchored on the portal, derived label tops, exitTile per surface), the battle hit-test under the action camera (v0.7.13-alpha.004: toLogicalPoint inverse, focus eases home, rects ride the lunge, nearest-centre pick, touch probe), the D113/D114 base-body tooling (hero.baseBody + paletteHash, the converter body targets + layer mode, the two mannequin folders), the leader/avatar model and gear-on-sprites, and the E35-L2 3D renderer core (the vendored three.js r147 + GLTFLoader as classic scripts, the scripted hero_rig.glb from a headless Blender 5.3 run, the .glb -> embedded .js converter and the model registry's lazy classic-script loader), the HUD pass (v0.7.15-alpha.005: always-expanded battle menu sized by the measured --combat-bar-h, shared world/battle frame width, game size normal/small in sinistral.settings.v1, sans turn-order pills, non-overlapping enemyPlateLayout plates, neutral Catch button, 2 x 2 + side-column command grid, monster info window), the D156 packed battle textures (the monster / Wayay cutouts + the 3 arena backdrops as embedded base64 data files injected as classic scripts over file://, the plain-Image fallback kept) and the ★ CATCH side-column fix, docs/SFX_BIBLE.md (33 live sfx keys -> 69 files), and the E36 Trophies of Alefia 20-goal achievements (D151-D154 + the E4/E5 Phenomenon scan) verified. + G10 Dev Tools F5 world-look helpers (dev-only, session-only: 4 camera snaps -- locked default / west bridge 2x2 / east causeway / northern ridges, fog + foam/dither + terrain-steps toggles, bookmarkable ?cam=...&fog=off&steps=false URL presets applied on boot, live-tune sliders for the 4 fog edges + 4 fog amounts + fogDither + foamDither + shadowBias with Copy JSON, the one-line corner stamp cam / fog / foamDither / steps / bias / tris / calls, the dev modal docked right on desktop so the stage stays visible, ?v= stays 70, SAVE_SCHEMA is 4 (E38/D169 bumped 3 -> 4)).");
  })
  .catch(function (err) {
    console.error("[smoke-test] FAIL (save/load): line " + err.lineNumber + " col " + err.columnNumber + ": " + (err && err.stack ? err.stack : err));
    process.exit(1);
  });

  // T0119 — Chamfered & Sloped Shorelines (Marching-Squares chamfers, sloped
  // submerged banks, material ramp, optional rocks).
  (function () {
  var gmSrc19 = fs.readFileSync(path.join(rootDir, "src", "render3d", "groundMesh.js"), "utf8");
  assert.ok(gmSrc19.indexOf("function shoreBank(") !== -1, "T0119: groundMesh.js defines shoreBank()");
  assert.ok(gmSrc19.indexOf("GM.shoreBank = shoreBank;") !== -1, "T0119: GM.shoreBank is exported");
  assert.ok(gmSrc19.indexOf("GM.isCoastal = isCoastal;") !== -1, "T0119: GM.isCoastal is exported");
  assert.ok(gmSrc19.indexOf("function isCoastalTileOf(") !== -1, "T0119: isCoastalTileOf (cardinal water => coastal)");
  assert.ok(gmSrc19.indexOf("CHAMFER") !== -1, "T0119: the 45 deg chamfer constant");
  var w3Src19 = fs.readFileSync(path.join(rootDir, "src", "render3d", "world3d.js"), "utf8");
  assert.ok(w3Src19.indexOf("shores: true") !== -1, "T0119: POLISH.shores = true");
  assert.ok(!(w3Src19.indexOf("ShoreBanks") !== -1), "T0131: ShoreBanks mesh removed (replaced by groundMesh embankment)");
  assert.ok(w3Src19.indexOf('userData.polish = "shore"') !== -1, "T0119: the shore mesh carries userData.polish = \"shore\"");
  assert.ok(w3Src19.indexOf("InstancedMesh") !== -1, "T0119: the rock scatter is an InstancedMesh (per-scene)");
  assert.ok(w3Src19.indexOf("allTiles: desc.tiles") !== -1, "T0131: allTiles passed to groundMesh");
  assert.ok(w3Src19.indexOf("areaType: desc.areaType") !== -1, "T0131: areaType passed to groundMesh");
  var scwSrc19 = fs.readFileSync(path.join(rootDir, "src", "render3d", "sceneWorld.js"), "utf8");
  assert.ok(scwSrc19.indexOf("st.shoreMask") !== -1, "T0119: sceneWorld stores st.shoreMask on shore tiles");
  var html19 = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
  assert.strictEqual((html19.match(/\?v=/g) || []).length, 89, "T0119: index.html ?v= stays 89");

  // headless groundMesh load + synthetic-map geometry invariants
  var sb19 = createSandbox();
  loadScript(sb19, "src/render3d/groundMesh.js");
  var GM19 = sb19.RPG.Render3D.GroundMesh;
  assert.ok(GM19 && typeof GM19.shoreBank === "function", "T0119: groundMesh.js loads headless and exposes shoreBank");
  function t19(x, z, tx, ty, kind, h) { return { x: x, z: z, tx: tx, ty: ty, kind: kind, height: h === undefined ? 0 : h, color: "#b9a894" }; }
  var tiles19 = [];
  for (var ty19 = 0; ty19 < 3; ty19++) for (var tx19 = 0; tx19 < 3; tx19++) {
    if (tx19 === 1 && ty19 === 1) tiles19.push(t19(tx19, ty19, tx19, ty19, "water"));
    else tiles19.push(t19(tx19, ty19, tx19, ty19, "land"));
  }
  var desc19 = { cols: 3, rows: 3, areaType: "random", tiles: tiles19 };
  assert.strictEqual(GM19.isCoastal(desc19, tiles19[1]), true, "T0119: a land tile with a water neighbour is coastal");
  assert.strictEqual(GM19.isCoastal(desc19, tiles19[0]), false, "T0119: a land tile with no water neighbour is not coastal");
  assert.strictEqual(GM19.isCoastal(desc19, tiles19[4]), false, "T0119: a water tile is not coastal");
  var sbA19 = GM19.shoreBank(desc19);
  assert.strictEqual(sbA19.tileCount, 4, "T0119: the 4 orthogonal neighbours of the water tile are coastal");
  assert.ok(sbA19.verts > 0 && sbA19.tris > 0, "T0119: the shore bank geometry is non-empty");
  assert.strictEqual(sbA19.index.length, sbA19.tris * 3, "T0119: index length is tris*3");
  assert.strictEqual(sbA19.positions.length, sbA19.verts * 3, "T0119: positions length is verts*3");
  assert.strictEqual(sbA19.colors.length, sbA19.verts * 3, "T0119: colors length is verts*3");
  assert.strictEqual(sbA19.normals.length, sbA19.verts * 3, "T0119: normals length is verts*3");
  assert.strictEqual(sbA19.uvs.length, sbA19.verts * 2, "T0119: uvs length is verts*2");
  var sbB19 = GM19.shoreBank(desc19);
  assert.ok(JSON.stringify(Array.from(sbA19.positions)) === JSON.stringify(Array.from(sbB19.positions)) &&
    JSON.stringify(Array.from(sbA19.index)) === JSON.stringify(Array.from(sbB19.index)) &&
    JSON.stringify(Array.from(sbA19.colors)) === JSON.stringify(Array.from(sbB19.colors)), "T0119: shoreBank is deterministic");
  // toe below the water plane (y = -0.51) and the waterline at y = -0.35
  var toeY19 = -0.51, waterY19 = -0.35;
  var hasToe19 = false, hasWaterline19 = false;
  for (var vi19 = 0; vi19 < sbA19.positions.length; vi19 += 3) {
    var y19 = sbA19.positions[vi19 + 1];
    if (Math.abs(y19 - toeY19) < 1e-6) hasToe19 = true;
    if (Math.abs(y19 - waterY19) < 1e-6) hasWaterline19 = true;
  }
  assert.ok(hasToe19, "T0119: the bank toe dips below the water plane (y = -0.51)");
  assert.ok(hasWaterline19, "T0119: the bank crosses the water plane (y = -0.35)");
  // material ramp: top (land) -> waterline (stone) -> toe (stoneDark)
  function colSum19(c) { return c[0] + c[1] + c[2]; }
  var topSum19 = -1, wetSum19 = -1, toeSum19 = -1;
  for (var vi19b = 0; vi19b < sbA19.colors.length; vi19b += 3) {
    var cy19 = sbA19.positions[vi19b + 1];
    if (Math.abs(cy19) < 1e-6 && topSum19 < 0) topSum19 = colSum19([sbA19.colors[vi19b], sbA19.colors[vi19b + 1], sbA19.colors[vi19b + 2]]);
    else if (Math.abs(cy19 - waterY19) < 1e-6 && wetSum19 < 0) wetSum19 = colSum19([sbA19.colors[vi19b], sbA19.colors[vi19b + 1], sbA19.colors[vi19b + 2]]);
    else if (Math.abs(cy19 - toeY19) < 1e-6 && toeSum19 < 0) toeSum19 = colSum19([sbA19.colors[vi19b], sbA19.colors[vi19b + 1], sbA19.colors[vi19b + 2]]);
  }
  assert.ok(topSum19 > toeSum19, "T0119: the ramp darkens toward the toe (top > toe)");
  assert.ok(wetSum19 > toeSum19, "T0119: the waterline is darker than the toe");
  // rocks: deterministic scatter list on coastal tiles
  assert.ok(Array.isArray(sbA19.rocks), "T0119: shoreBank returns a rocks list");
  })();


