#!/usr/bin/env node
"use strict";

// scripts/f5-shots.js — the pictures behind docs/f5-checklist.html.
//
//   node scripts/f5-shots.js            # every state
//   node scripts/f5-shots.js battle     # one (or more: battle party map)
//
// One real screenshot per screen state into docs/f5shots/<state>.png so every
// line of the F5 checklist can show the screen it talks about. The game runs
// through the same headless capture as scripts/capture-shot.js (D214): this
// script writes a temporary copy of index.html with a small driver script
// injected before </body> (the game never learns about it), drives it to the
// state with the real RPG.app / RPG.UI entry points, shoots it and deletes the
// temp file again. Docs-only tool: no game code, no ?v= bump, no save change.

var fs = require("fs");
var path = require("path");
var shot = require("./capture-shot.js");

var root = path.resolve(__dirname, "..");
var OUT_DIR = "docs/f5shots";
var TEMP_NAME = "_f5shot.html";

// [key, browser width, browser height, virtual-time budget in ms, (optional) act at virtual ms]
var STATES = [
  ["world", 960, 460, 4500],
  ["area", 960, 460, 4500],
  ["tooltip", 960, 460, 4500],
  ["battle", 1400, 900, 9000],
  ["party", 1280, 860, 4500],
  ["monsters", 1280, 860, 4500],
  ["bag", 1280, 860, 4500],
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
  ["woods", 960, 460, 4500]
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
  "      if (s === \"battle\") app.startEncounter(\"goblin_raider\");",
  "      else if (s === \"party\") u.openPartyModal();",
  "      else if (s === \"monsters\") u.openMonstersModal();",
  "      else if (s === \"bag\") u.openBagModal();",
  "      else if (s === \"disciplines\") u.openSkillsModal();",
  "      else if (s === \"map\") u.openMapModal();",
  "      else if (s === \"trophies\") u.openAchievementsModal();",
  "      else if (s === \"dev\") u.openDevModal();",
  "      else if (s === \"devlook\") {",
  "        u.openDevModal();",
  "        var camBtn = document.querySelector('[data-dev-cam=\"eastcauseway\"]');",
  "        if (camBtn) camBtn.click();",
  "      }",
  "      else if (s === \"shop\") u.openShopModal(\"elcid_merchant\", \"\");",
  "      else if (s === \"elcid\" || s === \"elcidmap\") {",
  "        app.world.enterInstance(\"instance_elcid\");",
  "        app.world._initPartyChain(3, 2, \"right\");   // the shore beside the north fishing spot (4,2)",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
  "        if (s === \"elcidmap\") setTimeout(function () { u.openMapModal(); }, 300);",
  "      }",
  "      else if (s === \"woods\") {",
  "        app.world.enterInstance(\"instance_woods\");",
  "        app.world._initPartyChain(10, 4, \"up\");    // on the bridge facing the fishing spot (10,3)",
  "        if (app.transitionUI && app.transitionUI.cancel) app.transitionUI.cancel();",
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

function main(argv) {
  var html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  var tempPath = path.join(root, TEMP_NAME);
  var dir = path.join(root, OUT_DIR);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  var cleanup = function () { try { fs.unlinkSync(tempPath); } catch (e) { /* already gone */ } };
  process.on("exit", cleanup);
  fs.writeFileSync(tempPath, withDriver(html), "utf8");

  var keys = parseKeys(argv);
  keys.forEach(function (key) {
    var def = null;
    STATES.forEach(function (s) { if (s[0] === key) def = s; });
    if (!def) { console.error("[f5-shots] unknown state: " + key); process.exitCode = 1; return; }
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

module.exports = { STATES: STATES, DRIVER: DRIVER, withDriver: withDriver, parseKeys: parseKeys, OUT_DIR: OUT_DIR };

if (require.main === module) main(process.argv.slice(2));
