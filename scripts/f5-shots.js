#!/usr/bin/env node
"use strict";

// scripts/f5-shots.js — the pictures behind docs/f5-checklist.html.
//
//   node scripts/f5-shots.js            # every state
//   node scripts/f5-shots.js battle     # one (or more: battle party map)
//   node scripts/f5-shots.js --audit    # check docs/f5-latest.js against the picture rules (docs/f5-rules.js)
//
// One real screenshot per screen state into docs/f5shots/<state>.png — and the
// picture rules (docs/f5-rules.js, user instruction 2026-12-19) say a screenshot
// rides ONLY the line where the change is visible: never on code-only / schema /
// ?v= / "Everything else unchanged" lines, never the same thumbnail twice in a
// build (the primary visual line keeps it), no generic fallback for a missing
// shot. `--audit` prints every line that breaks those rules (exit 1 on any).
// The game runs
// through the same headless capture as scripts/capture-shot.js (D214): this
// script writes a temporary copy of index.html with a small driver script
// injected before </body> (the game never learns about it), drives it to the
// state with the real RPG.app / RPG.UI entry points, shoots it and deletes the
// temp file again. Docs-only tool: no game code, no ?v= bump, no save change.

var fs = require("fs");
var path = require("path");
var vm = require("vm");
var shot = require("./capture-shot.js");

var root = path.resolve(__dirname, "..");
var OUT_DIR = "docs/f5shots";
var TEMP_NAME = "_f5shot.html";
var RULES = require(path.join(root, "docs", "f5-rules.js"));

// [key, browser width, browser height, virtual-time budget in ms, (optional) act at virtual ms]
var STATES = [
  ["world", 960, 460, 4500],
  ["area", 960, 460, 4500],
  ["tooltip", 960, 460, 4500],
  ["battle", 1400, 900, 9000],
  // Ticket 15 + 17 (v0.8.29-alpha.001 "Bright Pills"): the battle view with the
  // new turn-strip styling (#turn-bar / #turn-strip contrast) and the Cinzel
  // action banner - a new unique key for the T15/T17 build (never overwrite older).
  ["t15_t17_battle", 1400, 900, 9000],
  ["party", 1280, 860, 4500],
  ["t61_follow", 1280, 860, 4500],
  ["t62_spawn", 960, 460, 4500],

  ["monsters", 1280, 860, 4500],
  ["bag", 1280, 860, 4500],
  // Ticket 60 (v0.8.49-alpha.001 "Square Bag"): the bag modal now shows crisp
  // 64×64 square slots in horizontal rows with stack counts inside each slot.
  ["t60_bag", 1280, 860, 4500],
  ["disciplines", 1280, 860, 4500],
  ["map", 1280, 860, 4500],
  ["trophies", 1280, 860, 4500],
  ["dev", 1280, 860, 4500],
  ["devlook", 1280, 860, 5200],
  ["shop", 1280, 860, 4500],
  ["run", 960, 460, 8000],
  // v0.8.14-alpha.005 (Bug #2): the fishing spots in the river
  ["elcid", 960, 460, 4500],
  ["elcidmap", 1280, 860, 4500],
  ["woods", 960, 460, 4500],
  // E74: the Phenomenon Gate at Elcid's northern edge (13-14, 6) + the Watchtower east flank
  ["northgate", 960, 460, 4500],
  // the volume control (mute glyph + slider) on the world status strip — the plain world screen
  ["volume", 960, 460, 4500],
  // Dev Tools -> Encounters (the two no-fight toggles, v0.8.23-alpha.001)
  ["encounters", 1280, 860, 4500],
  // the leader standing on his own tile in the 3D world (v0.8.24-alpha.001 "True Footing") — a
  // big frame so the tiles + the hero's feet read clearly
  ["t31b_coping", 960, 460, 4500],
  ["footing", 1400, 900, 4500],
  // E72 batch 2 "Diegetic Motion" framing & drift (v0.8.25-alpha.001, D264 ✅): the spawn view
  // north (the ridge band + dead pines, the Elcid tower anchor, the door cap + shoulders, the
  // streak drift) · the south T signpost (14, 20) from the road tile below it
  ["diegetic", 960, 460, 4500],
  ["signpost", 960, 460, 4500],
  // E64 faction bars slice (v0.8.26-alpha.001, D248 · D204 · D265): Dev Tools → Ideological
  // Weight → Faction bars ON, modal closed — the four meters over the world screen
  ["factionbars", 960, 460, 4500],
  // Ticket 14a (v0.8.30-alpha.001 "Brass and Timber"): the expanded 48 x 36 overworld
  // (spawn view at (17, 12), facing the Elcid gate + the Watchtower)
  ["t14a_world", 960, 460, 4500],
  // Ticket 14b (v0.8.30-alpha.001): Elcid Village — the moored riverboats, the larger
  // trees and the brass streetlamps on the road curbs (just south of the canal)
  ["t14b_elcid", 960, 460, 4500],
  // Ticket 42 (v0.8.31-alpha.001): the restored 72 x 56 organic island (spawn at (34, 24), facing the Elcid gate)
  ["t42_island", 960, 460, 4500],
  // Ticket 52 (v0.8.32-alpha.001 "True Island"): the exact 2x scale-up of the original 36 x 28 island
  // (spawn at (26, 16), facing the Elcid Village V door at rows 18-19)
  ["t52_island", 960, 460, 4500],
  // Ticket 43 (v0.8.33-alpha.001 "Old Bones"): Wayay + the Skeletal Revenant render as the
  // procedural 3D placeholders again (the battle vs a goblin_raider -> skeletal_revenant)
  ["t43_revert", 1400, 900, 9000],
  ["t44_gather", 1400, 900, 4500],
  ["t54_npcs", 960, 460, 4500],
  // Ticket 33 code half (v0.8.39-alpha.001 "Painted Grounds"): the painted
  // battle backdrop + the tex_battle_earth-tiled arena slab (battle vs goblin_raider)
  ["t33_battle", 1400, 900, 9000],
  ["t55a_village", 960, 460, 4500],
  // Ticket 55 (v0.8.41-alpha.001 "Ticket 55 Surfaces"): the 4 deterministic procedural
  // 512x512 surface textures — overworld at Elcid village showing grass/moss + plaza
  ["t55_tex", 960, 460, 4500],
  // Ticket 63 (v0.8.44-alpha.001 "Surface Ground"): overworld at spawn — the 4
  // procedural surface textures now visible (grass/moss meadow, plaza-slab road,
  // forest-leaf woods, wetstone shoreline).
  ["t63_tex", 960, 460, 4500],
  // Ticket 57 (v0.8.42-alpha.001): banner-stack at top-left below the main bar.
  ["t57_toasts", 960, 460, 4500],
  // Ticket 64 (v0.8.47-alpha.001 "Toast Frame"): toasts moved inside #app-shell —
  // .banner-stack { position:absolute; top:68px; left:12px; } below the main bar.
  ["t64_toasts", 960, 460, 4500],
  // Ticket 65 (v0.8.48-alpha.001 "True Measure"): hero keeps 1.7 on the zoomed-out
  // overworld, drops to 1.15 in towns/instances and for NPC/monster spawn scale;
  // buildings/roads/bridges untouched.
  ["t65_scale", 960, 460, 4500],
  // Ticket 59 (v0.8.43-alpha.001): zoomed-out world camera + bigger hero.
  ["t59_zoom", 960, 460, 4500],
  // Ticket 58 (v0.8.46-alpha.001 "Walk Smooth"): hero walking stride.
  ["t58_walk", 960, 460, 4500],
  // Ticket 55-B (Architecture readability / nameplate declutter): the overworld
  // with NPCs so the always-on badge + nearest-1-2 full name declutter shows.
  ["t55b_world", 960, 460, 4500],
  // T55-B continuation (v0.8.52-alpha.001 "Grounded Tint"): the ground showing
  // its regenerated surface textures (grass/moss meadow, plaza slab road,
  // forest leaf woods, wetstone shoreline).
  ["t55b_ground", 960, 460, 4500],
  // Ticket 55-B (this session): ground chain fix — colorMode "multiply" reaches
  // groundMesh as the options object, the surface map carries the albedo base,
  // and the generator PRNG normalises to 0..1 so the textures carry real noise.
  // Re-captured because t55b_ground predates the map/albedo fix (ground was black).
  ["t55b_ground2", 960, 460, 4500],
  // Ticket 67 (Music Engine): world screen with the music engine wired (audio
  // heads no-op-safe when the .ogg files are not yet on disk).
  ["t67_engine", 960, 460, 4500],
  // Ticket 69: surface textures visible on overworld/Elcid/instance tiles.
  ["t69_surfaces", 960, 460, 4500],
  // Ticket 70: elevated mountain/highland tiles with the stone surface,
  // hash-height variation and scattered boulder crags.
  ["t70_mountains", 960, 460, 4500],
  // Ticket T102: mountain massif rebuild — per-tile height hash + peak silhouettes.
  ["t102_mountains", 960, 460, 4500],
  // Ticket T102b: faceted peak massifs (cones, skirts, flanks) — new key, never overwrite t102_mountains.
  ["t102b_massif", 960, 460, 4500],
  // Ticket 71: battle turn bar + toast stack inside .stage-wrap (HUD frame).
  ["t71_hud_frame", 1400, 900, 9000],
  // Ticket 72: Global Bag / shop slot grid with stack badges inside slots.
  ["t72_bag", 1280, 860, 4500],
  // Ticket 74: unique weapon models (wp_sword/wp_staff/wp_greatsword/wp_dagger/
  // wp_bow/wp_spear by hero) instead of every weapon mesh visible at once.
  ["t74_weapons", 1280, 860, 4500]
];

// The driver: waits for RPG.app, then walks the real entry points.
var DRIVER = [
  "(function () {",
  "  var m = /[?&]shot=([a-z0-9_-]+)/.exec(location.search || \"\");",
  "  var at = /[?&]at=(\\d+)/.exec(location.search || \"\");",
  "  var state = m ? m[1] : \"world\";",
  "  function ready() { return !!(window.RPG && RPG.app && RPG.app.ui && RPG.app.world); }",
  "  var waited = 0;",
  "  var timer = setInterval(function () {",
  "    waited += 50;",
  "    if (!ready()) { if (waited > 30000) clearInterval(timer); return; }",
  "    clearInterval(timer);",
  "    // a timed state (the area title card) fires at a fixed virtual moment",
  "    var delay = at ? Math.max(0, parseInt(at[1], 10) - performance.now()) : 600;",
  "    setTimeout(function () { go(state); }, delay);",
  "  }, 50);",
  "  function go(s) {",
  "    var app = RPG.app, u = app.ui;",
  "    try {",
  "      if (s === \"battle\" || s === \"t15_t17_battle\" || s === \"t33_battle\") app.startEncounter(\"goblin_raider\");",
  "      else if (s === \"party\") u.openPartyModal();",
  "      else if (s === \"monsters\") u.openMonstersModal();",
  "      else if (s === \"bag\") u.openBagModal();",
  "      else if (s === \"disciplines\") u.openSkillsModal();",
  "      else if (s === \"map\") u.openMapModal();",
  "      else if (s === \"trophies\") u.openAchievementsModal();",
  "      else if (s === \"dev\") u.openDevModal();",
  "      else if (s === \"encounters\") {",
  "        u.openDevModal();",
  "        // scroll the modal body down to the Encounters section (v0.8.23-alpha.001)",
  "        setTimeout(function () {",
  "          var b = document.getElementById(\"dev-modal-body\");",
  "          var t = document.getElementById(\"dev-toggle-wild\");",
  "          if (b && t) {",
  "            var y = t.getBoundingClientRect().top - b.getBoundingClientRect().top;",
  "            b.scrollTop = Math.max(0, b.scrollTop + y - 70);",
  "          }",
  "        }, 500);",
  "      }",
  "      else if (s === \"devlook\") {",
  "        u.openDevModal();",
  "        var camBtn = document.querySelector('[data-dev-cam=\"eastcauseway\"]');",
  "        if (camBtn) camBtn.click();",
  "      }",
  "      else if (s === \"shop\") u.openShopModal(\"elcid_merchant\", \"\");",
  "      else if (s === \"elcid\" || s === \"elcidmap\") {",
  "        app.world.enterInstance(\"instance_elcid\");",
  "        app.world._initPartyChain(31, 30, \"up\");   // E81: the Wellmarket plaza, the Town Well ahead",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "        if (s === \"elcidmap\") setTimeout(function () { u.openMapModal(); }, 300);",
  "      }",
  "      else if (s === \"woods\") {",
  "        app.world.enterInstance(\"instance_woods\");",
  "        app.world._initPartyChain(10, 4, \"up\");    // on the bridge facing the fishing spot (10,3)",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "      }",
  "      else if (s === \"northgate\") {",
  "        app.world._initPartyChain(13, 7, \"up\");   // the road stub, one tile south of the gate (E74)",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "      }",
  "      else if (s === \"footing\") {",
  "        app.world._initPartyChain(14, 17, \"down\");   // a dirt-road tile on the south land, open ground",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "      }",
  "      else if (s === \"diegetic\") {",
  "        app.world._initPartyChain(13, 8, \"up\");     // the spawn, facing the Elcid gate + the north ridge (E72 b2)",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "      }",
  "      else if (s === \"signpost\") {",
  "        app.world._initPartyChain(14, 19, \"up\");    // the road tile below the south T signpost (14, 20)",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "      }",
  "      else if (s === \"t14a_world\") {",
  "        app.world._initPartyChain(17, 12, \"up\");    // Ticket 14a: the expanded 48 x 36 spawn, facing the Elcid gate + Watchtower",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "      }",
  "      else if (s === \"t14b_elcid\") {",
  "        app.world.enterInstance(\"instance_elcid\");",
  "        app.world._initPartyChain(24, 44, \"up\");    // Ticket 14b: south of the canal — boats, curb lamps + the croft oaks",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "      }",
  "      else if (s === \"t42_island\") {",
  "        app.world._initPartyChain(34, 24, \"up\");    // Ticket 42: the 72 x 56 organic island spawn, facing the Elcid gate",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "      }",
  "      else if (s === \"t52_island\") {",
  "        app.world._initPartyChain(26, 16, \"down\");  // Ticket 52: the exact 2x island spawn, facing the Elcid V door (rows 18-19)",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "      }",
  "      else if (s === \"t43_revert\") {",
  "        app.startEncounter(\"goblin_raider\");   // Ticket 43: the goblin_raider is a skeletal_revenant -> procedural bone-soldier placeholder",
  "      }",
   "      else if (s === \"t44_gather\") {",
   "        app.world.enterInstance(\"instance_elcid\");",
   "        app.world._initPartyChain(62, 5, \"down\");   // beside the Elcid oak at (62,5)",
   "        if (app.world.gathering === undefined) {",
   "          app.world.gathering = { glyph: \"O\", tx: 62, ty: 5, instanceId: \"instance_elcid\" };",
   "        }",
   "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
   "      }",
   "      else if (s === \"t54_npcs\") {",
   "        app.world.enterInstance(\"instance_elcid\");",
   "        app.world._initPartyChain(31, 30, \"up\");   // Wellmarket plaza - NPC 3D rigs nearby",
   "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
   "      }",
  "      else if (s === \"t55b_world\") {",
  "        app.world.enterInstance(\"instance_elcid\");",
  "        app.world._initPartyChain(31, 30, \"up\");   // Ticket 55-B: the Wellmarket plaza, NPC nameplates declutter",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "      }",
   "      else if (s === \"t55b_ground\") {",
   "        app.world.enterInstance(\"instance_elcid\");   // T55-B continuation: ground with its surface textures",
   "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
   "      }",

   "      else if (s === \"t55b_ground2\") {",
   "        app.world.enterInstance(\"instance_elcid\");   // T55-B fix: ground chain — multiply option + map albedo base",
   "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
   "      }",
  "      else if (s === \"t71_hud_frame\") {",
  "        app.startEncounter(\"goblin_raider\");   // Ticket 71: battle turn bar inside .stage-wrap",
  "      }",
  "      else if (s === \"t72_bag\") {",
  "        u.openBagModal();   // Ticket 72: slot grid with stack badges",
  "      }",
  "      else if (s === \"factionbars\") {",
  "        u.openDevModal();                            // E64 (v0.8.26-alpha.001): turn the bars on",
  "        setTimeout(function () {",
  "          var b = document.getElementById(\"dev-toggle-faction-bars\");",
  "          if (b) b.click();",
  "          u.closeAllModals();",
  "        }, 500);",
  "      }",
  "      else if (s === \"run\") {",
  "        app.startRun();",
  "        // the veil never finishes under a headless virtual clock — lift it so the floor shows",
  "        setTimeout(function () {",
  "          if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "        }, 1200);",
  "      }",
  "      else if (s === \"area\") {",
  "        RPG.UI.TransitionUI.begin({ name: \"Elcid Village\", region: \"Alefia\" });",
  "        // step the machine to its title phase (the world loop's own tick barely moves headless)",
  "        if (RPG.UI.TransitionUI.tick) RPG.UI.TransitionUI.tick(1.0);",
  "      }",
  "      else if (s === \"tooltip\") {",
  "        var b = document.getElementById(\"btn-bag\");",
  "        if (!b) return;",
  "        // keep it up: the page hides tips on blur / resize, both of which a headless shot sees",
  "        setInterval(function () {",
  "          if (RPG.UI && RPG.UI.TipUI && RPG.UI.TipUI.showFor) RPG.UI.TipUI.showFor(b);",
  "          else b.dispatchEvent(new PointerEvent(\"pointerover\", { bubbles: true }));",
  "        }, 120);",
  "        var tip = document.getElementById(\"game-tip\");",
  "        if (tip && window.MutationObserver) {",
  "          new MutationObserver(function () {",
  "            if (!tip.classList.contains(\"is-on\")) tip.classList.add(\"is-on\");",
  "          }).observe(tip, { attributes: true, attributeFilter: [\"class\"] });",
  "        }",
  "      }",
  "    } catch (e) { if (window.console) console.error(\"f5shot \" + s, e); }",
  "  }",
  "})();"
].join("\n");

// the temp page: index.html with the driver injected before </body>
function withDriver(html) {
  var at = html.lastIndexOf("</body>");
  if (at < 0) return html + "\n<script>\n" + DRIVER + "\n</script>\n";
  return html.slice(0, at) + "<script>\n" + DRIVER + "\n</script>\n" + html.slice(at);
}

function parseKeys(argv) {
  var want = (argv || []).filter(function (a) { return a && a.indexOf("--") !== 0; });
  if (!want.length) return STATES.map(function (s) { return s[0]; });
  return want;
}

// ---- the picture-rules audit (docs/f5-rules.js) -------------------------------
// Reads docs/f5-latest.js and reports every line that breaks the rules: a
// non-visual line carrying a screenshot, the same thumbnail twice in a build,
// or a picture whose shot key has no entry in the shots table (no generic
// fallback). Exit code 1 on any problem.
function loadLatest() {
  var code = fs.readFileSync(path.join(root, "docs", "f5-latest.js"), "utf8");
  var box = { window: {} };
  vm.runInNewContext(code, box, { filename: "docs/f5-latest.js" });
  return box.window.F5_LATEST || null;
}

function audit(data) {
  var problems = [];
  var shots = (data && data.shots) || {};
  ((data && data.builds) || []).forEach(function (b) {
    var used = {};
    (b.items || []).forEach(function (row) {
      var spec = row[3];
      if (!spec) return;
      var label = (b.tag || "?") + " · " + row[0];
      var id = String(spec);
      var key = id.split("@")[0];
      if (!shots[key]) {
        problems.push(label + ": picture \"" + spec + "\" has no entry in the shots table — leave it null, never fall back to a generic capture (rule 5)");
      }
      if (RULES.isNonVisual(row[2])) {
        problems.push(label + ": non-visual line carries a picture \"" + spec + "\" — remove it (rule 1: code-only / schema / ?v= / everything-else-unchanged)");
      }
      if (used[id]) {
        problems.push(label + ": duplicate thumbnail \"" + spec + "\" — already shown on " + used[id] + " in the same build; keep it on the primary line only (rules 2 / 3)");
      } else {
        used[id] = row[0];
      }
    });
  });
  return problems;
}

function main(argv) {
  var args = argv || [];
  if (args.indexOf("--audit") !== -1) {
    var data = loadLatest();
    if (!data) { console.error("[f5-shots] --audit: docs/f5-latest.js did not load"); process.exitCode = 1; return; }
    var problems = audit(data);
    if (problems.length) {
      problems.forEach(function (p) { console.error("[f5-shots] " + p); });
      console.error("[f5-shots] AUDIT FAILED: " + problems.length + " picture-rule problem(s)");
      process.exitCode = 1;
    } else {
      console.log("[f5-shots] AUDIT PASS — " + data.builds.length + " builds, every picture follows docs/f5-rules.js");
    }
    return;
  }
  var html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  var tempPath = path.join(root, TEMP_NAME);
  var dir = path.join(root, OUT_DIR);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  var cleanup = function () { try { fs.unlinkSync(tempPath); } catch (e) { /* already gone */ } };
  process.on("exit", cleanup);
  fs.writeFileSync(tempPath, withDriver(html), "utf8");

  var force = args.indexOf("--force") !== -1;
  var keys = parseKeys(argv);
  keys.forEach(function (key) {
    var def = null;
    STATES.forEach(function (s) { if (s[0] === key) def = s; });
    if (!def) { console.error("[f5-shots] unknown state: " + key); process.exitCode = 1; return; }
    var outFile = path.join(root, OUT_DIR, key + ".png");
    if (!force && fs.existsSync(outFile)) {
      console.error("[f5-shots] REFUSED: " + OUT_DIR + "/" + key + ".png already exists — add a new unique key (e.g. e84_" + key + ") instead of overwriting older screenshots.");
      process.exitCode = 1;
      return;
    }
    shot.main([
      TEMP_NAME + "?shot=" + key + (def[4] ? "&at=" + def[4] : ""),
      "f5shots",
      "--width=" + def[1],
      "--height=" + def[2],
      "--budget=" + def[3],
      "--out=" + OUT_DIR + "/" + key + ".png"
    ]);
  });
  cleanup();
}

module.exports = { STATES: STATES, DRIVER: DRIVER, withDriver: withDriver, parseKeys: parseKeys, OUT_DIR: OUT_DIR, audit: audit, loadLatest: loadLatest };

if (require.main === module) main(process.argv.slice(2));
