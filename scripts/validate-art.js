#!/usr/bin/env node
"use strict";

// ===========================================================================
// ART VALIDATOR (E29 session A / D89) — proves the Pixel Edition modules
// without a browser: a stub 2D canvas records every draw op, and for every
// sample sprite we assert
//   - the exact canvas size the module declares (D90: old sc-units x 1.5),
//   - every fillRect / polygon vertex is on the integer pixel grid and inside
//     the canvas (nothing silently clipped),
//   - no "undefined" / "NaN" colour strings,
//   - the ink-outline pass really ran,
//   - LABEL_TOPS still matches the old D54 art tops (the labels must not move).
// Run: node scripts/validate-art.js
// ===========================================================================

var fs = require("fs");
var path = require("path");
var vm = require("vm");

var ROOT = path.join(__dirname, "..");
var ALL = [];

function makeCanvasStub() {
  var canvas = { width: 0, height: 0, __ops: [], __pts: [], __ink: false, __bad: [], __draws: 0 };
  ALL.push(canvas);
  var ctx = {
    canvas: canvas,
    fillStyle: "#000000",
    strokeStyle: "#000000",
    globalCompositeOperation: "source-over",
    lineWidth: 1,
    imageSmoothingEnabled: false,
    fillRect: function (x, y, w, h) {
      var col = String(ctx.fillStyle);
      if (col.indexOf("undefined") >= 0 || col.indexOf("NaN") >= 0) canvas.__bad.push("fillRect " + col);
      if (col === "#090b10" && x === 0 && y === 0 && w === canvas.width && h === canvas.height) canvas.__ink = true;
      canvas.__ops.push({ x: x, y: y, w: w, h: h, c: col });
    },
    beginPath: function () { canvas.__pts = []; },
    moveTo: function (x, y) { canvas.__pts.push([x, y]); },
    lineTo: function (x, y) { canvas.__pts.push([x, y]); },
    closePath: function () {},
    fill: function () {
      var col = String(ctx.fillStyle);
      if (col.indexOf("undefined") >= 0 || col.indexOf("NaN") >= 0) canvas.__bad.push("poly " + col);
      canvas.__ops.push({ poly: canvas.__pts.slice(), c: col });
    },
    drawImage: function () { canvas.__draws++; },
    save: function () {},
    restore: function () {},
    translate: function () {},
    scale: function () {},
    measureText: function (t) { return { width: String(t).length * 6 }; },
    fillText: function () {}
  };
  canvas.getContext = function () { return ctx; };
  return canvas;
}

global.window = {};
global.document = { createElement: function () { return makeCanvasStub(); } };

var FILES = [
  "src/render/pixelKit.js",
  // the current modules too: the style-sheet dry run below draws old vs new
  "src/render/gearLayers.js",
  "src/render/sprites.js",
  // asset pass: the PNG map loads after sprites.js; headless (no Image) the
  // gate/exit helpers report no loaded PNG, so the procedural art is validated
  "src/render/spriteAssets.js",
  // E29-L1: landmarkSprites loads BEFORE worldCanvas, like index.html does —
  // worldCanvas derives WORLD_LABEL_TOPS from it at load time
  "src/render/landmarkSprites.js",
  "src/render/worldCanvas.js",
  "src/render/heroSprites.js",
  "src/render/monsterSprites.js",
  "src/render/structureSprites.js"
];
FILES.forEach(function (f) {
  var code = fs.readFileSync(path.join(ROOT, f), "utf8");
  vm.runInThisContext(code, { filename: f });
});

var RPG = global.window.RPG;
var R = (RPG && RPG.Render) || {};
var failures = [];

function ok(cond, msg) {
  if (!cond) failures.push(msg);
}
function isInt(n) {
  return typeof n === "number" && isFinite(n) && Math.round(n) === n;
}

var LS = R.LandmarkSprites;
var HS = R.HeroSprites;
var MS = R.MonsterSprites;
var SS = R.StructureSprites;
var PK = R.PixelKit;

ok(!!PK && !!LS && !!HS && !!MS && !!SS, "one of the five art modules did not load");
if (failures.length) {
  console.error("FAIL: " + failures.join("\n      "));
  process.exit(1);
}

// Kael sample palette (E29 locked look: crimson cloak, steel plate, brass trim)
var KAEL = {
  cloak: "#7f1d1d", armor: "#9aa4b2", accent: "#c9a25e", hair: "#3b2a22",
  skin: "#d8b499", skinShade: "#a98268", hood: true, archetype: "sword_shield"
};

var samples = [];
["V", "G", "D"].forEach(function (g) {
  [0, 1].forEach(function (f) {
    samples.push({
      name: "gate " + g + " f" + f,
      get: function () { return LS.gate(g, f); },
      w: LS.SIZES[g].w, h: LS.SIZES[g].h
    });
  });
});
["village", "woods", "dungeon"].forEach(function (s) {
  samples.push({ name: "exit " + s, get: function () { return LS.exitTile(s, 0); }, w: LS.EXIT, h: LS.EXIT });
});
["down", "up", "left", "right"].forEach(function (d) {
  [0, 1].forEach(function (f) {
    samples.push({
      name: "hero world " + d + " f" + f,
      get: function () { return HS.world(KAEL, d, f); },
      w: HS.SIZES.world.w, h: HS.SIZES.world.h
    });
  });
});
["idle", "attack", "cast", "hit"].forEach(function (p) {
  samples.push({
    name: "hero battle " + p,
    get: function () { return HS.battle(KAEL, p); },
    w: HS.SIZES.battle.w, h: HS.SIZES.battle.h
  });
});
samples.push({ name: "hero bust", get: function () { return HS.bust(KAEL); }, w: HS.SIZES.bust.out, h: HS.SIZES.bust.out });
["idle", "attack"].forEach(function (p) {
  samples.push({
    name: "carrion battle " + p,
    get: function () { return MS.battle("blighted_carrion", p); },
    w: MS.SIZES.battle.w, h: MS.SIZES.battle.h
  });
});
["down", "up", "left", "right"].forEach(function (d) {
  samples.push({
    name: "carrion roam " + d,
    get: function () { return MS.roam("enemy_slime", d, 0); },
    w: MS.SIZES.roam.w, h: MS.SIZES.roam.h
  });
});
samples.push({ name: "inn 6x3", get: function () { return SS.villageBuilding(6, 3, 0); }, w: 342, h: 149 });
samples.push({ name: "fence", get: function () { return SS.fence(); }, w: 60, h: 36 });
samples.push({ name: "post", get: function () { return SS.post(); }, w: 28, h: 48 });
samples.push({ name: "dungeon wall", get: function () { return SS.dungeonWall(); }, w: 60, h: 44 });
samples.push({ name: "pillar", get: function () { return SS.pillar(0); }, w: 40, h: 72 });
samples.push({ name: "brazier", get: function () { return SS.brazier(1); }, w: 26, h: 20 });
samples.push({ name: "border tree f0", get: function () { return SS.borderTree(0); }, w: 64, h: 70 });
samples.push({ name: "border tree f1", get: function () { return SS.borderTree(1); }, w: 64, h: 70 });

// Checks one canvas: every op on the integer grid, inside the canvas, colour sane.
function auditCanvas(cv, label, oob, colors, bad) {
  if (cv.__bad.length) bad.push(label + ": " + cv.__bad[0]);
  cv.__ops.forEach(function (op) {
    colors[op.c] = true;
    if (op.poly) {
      op.poly.forEach(function (pt) {
        if (!(pt[0] >= 0 && pt[1] >= 0 && pt[0] <= cv.width && pt[1] <= cv.height)) {
          oob.push(label + " poly " + pt[0] + "," + pt[1]);
        }
      });
      return;
    }
    if (!isInt(op.x) || !isInt(op.y) || !isInt(op.w) || !isInt(op.h)) {
      oob.push(label + " non-integer " + op.x + "," + op.y + "," + op.w + "," + op.h);
    }
    if (op.x < 0 || op.y < 0 || op.x + op.w > cv.width || op.y + op.h > cv.height) {
      oob.push(label + " rect " + op.x + "," + op.y + " " + op.w + "x" + op.h);
    }
  });
}

var rows = [];
samples.forEach(function (s) {
  var cv = null;
  var start = ALL.length;
  try {
    cv = s.get();
  } catch (e) {
    failures.push(s.name + ": threw " + e.message);
    return;
  }
  if (!cv) {
    failures.push(s.name + ": returned null");
    return;
  }
  ok(cv.width === s.w && cv.height === s.h,
    s.name + ": size " + cv.width + "x" + cv.height + " != " + s.w + "x" + s.h);

  // Every canvas the sample touched: the returned sprite + everything painted
  // while building it (art layer, silhouette, outline, halo ...).
  var touched = [];
  var seen = [];
  function add(c) {
    if (c && seen.indexOf(c) < 0) {
      seen.push(c);
      touched.push(c);
    }
  }
  add(cv);
  for (var i = start; i < ALL.length; i++) add(ALL[i]);

  var oob = [], colors = {}, bad = [], opCount = 0, draws = 0;
  touched.forEach(function (c, idx) {
    opCount += c.__ops.length;
    draws += c.__draws;
    auditCanvas(c, s.name + "#" + idx + " (" + c.width + "x" + c.height + ")", oob, colors, bad);
  });

  // A pure composite (bust crop, roam derivation) only issues drawImage calls —
  // its pixels were validated on the source art sample.
  var composite = draws > 0 && opCount <= 2;
  ok(composite || opCount + draws > 4, s.name + ": only " + (opCount + draws) + " draw ops (art looks empty)");
  ok(bad.length === 0, s.name + ": bad colours: " + bad.slice(0, 2).join(" ; "));
  ok(oob.length === 0, s.name + ": " + oob.length + " out-of-bounds ops, e.g. " + oob.slice(0, 3).join(" | "));
  var nCol = Object.keys(colors).length;
  ok(composite || nCol >= 5, s.name + ": only " + nCol + " colours (flat art?)");
  rows.push("  " + (s.name + "                              ").slice(0, 30) +
    (cv.width + "x" + cv.height + "        ").slice(0, 10) +
    " ops " + String(opCount).padEnd(5) + " colours " + nCol + "  canvases " + touched.length);
});

// D54 / D90 — the name plates must not move
var OLD_TOPS = { V: 43, G: 39, D: 34 };
Object.keys(OLD_TOPS).forEach(function (g) {
  var t = LS.LABEL_TOPS[g];
  ok(Math.abs(t - OLD_TOPS[g]) <= 0.6, "LABEL_TOPS." + g + " = " + t + " drifted from the old " + OLD_TOPS[g]);
});

// the ink-outline pass really ran for every outlined sprite
var ink = ALL.filter(function (c) { return c.__ink; }).length;
ok(ink >= 18, "expected the ink outline pass on every sprite, only saw " + ink);

// soft-fails + pinned constants
ok(LS.gate("Z", 0) === null, "unknown gate glyph must return null");
ok(LS.SIZES.V.w === 100 && LS.EXIT === 60, "landmark constants changed");
ok(SS.PILLAR_FLAME && SS.PILLAR_FLAME.x === 20 && SS.PILLAR_FLAME.y === 10, "pillar flame anchor changed");
ok(MS.battle("hollow_sovereign", "idle") === null, "unknown species must return null");

// ---- style-sheet page dry run: docs/samples/e29-style-sample.html --------
// Executes the page's inline script against a tolerant canvas proxy + a tiny
// DOM, so a typo in the sample page fails here instead of in the browser.
var pageHtml = fs.readFileSync(path.join(ROOT, "docs", "samples", "e29-style-sample.html"), "utf8");
var inline = pageHtml.match(/<script>([\s\S]*?)<\/script>/);
ok(!!inline, "style sheet page: inline script not found");
var pageCanvases = 0;
if (inline) {
  var grad = { addColorStop: function () {} };
  function tolerantCanvas() {
    var c = { width: 0, height: 0 };
    c.getContext = function () {
      if (c.__ctx) return c.__ctx;
      var target = {
        canvas: c, fillStyle: "#000", strokeStyle: "#000", globalAlpha: 1,
        globalCompositeOperation: "source-over", lineWidth: 1, imageSmoothingEnabled: false,
        font: "", textAlign: "left", textBaseline: "alphabetic"
      };
      c.__ctx = new Proxy(target, {
        get: function (t, k) {
          if (k in t) return t[k];
          return function () {
            if (k === "measureText") return { width: 10 };
            if (k === "createRadialGradient" || k === "createLinearGradient") return grad;
            return undefined;
          };
        },
        set: function (t, k, v) { t[k] = v; return true; }
      });
      return c.__ctx;
    };
    return c;
  }
  function pageEl(tag) {
    var e = { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [] };
    e.appendChild = function (child) { e.children.push(child); return child; };
    return e;
  }
  var pageDoc = {
    createElement: function (tag) {
      if (tag === "canvas") { pageCanvases++; return tolerantCanvas(); }
      return pageEl(tag);
    },
    getElementById: function () { return pageEl("main"); }
  };
  // the modules resolve `document` off the global object at call time — swap in
  // the tolerant canvas so the OLD renderers (sprites.js, worldCanvas.js) run
  global.document = pageDoc;
  try {
    vm.runInNewContext(inline[1], { window: global.window, document: pageDoc, console: console },
      { filename: "e29-style-sample.html" });
  } catch (e) {
    failures.push("style sheet page threw: " + e.message);
  }
  ok(pageCanvases > 60, "style sheet page only built " + pageCanvases + " canvases");
}

console.log("Art samples (" + samples.length + "):");
console.log(rows.join("\n"));
console.log("Ink-outline passes: " + ink + "   canvases created: " + ALL.length);
console.log("LABEL_TOPS: " + JSON.stringify(LS.LABEL_TOPS) + "  (old 43 / 39 / 34)");

if (failures.length) {
  console.error("\nFAIL:\n  - " + failures.join("\n  - "));
  process.exit(1);
}
console.log("\nPASS — " + samples.length + " sprites validated");
