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
//   - LABEL_TOPS still matches the old D54 art tops (the labels must not move),
//   - E35: the render3d palette ramps + the locked camera maths (project /
//     unproject round trip, D88), the vendored three.js r147 files (D131) and
//     the E35 spike page (docs/samples/e35-style-sample.html) dry run.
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
  "src/render/structureSprites.js",
  // E35 (D121–D140): the 3D replacement's pure modules + the thin THREE
  // layers — materials.js / billboards.js load headless because THREE is only
  // touched inside their functions (validate-art never creates a WebGL context)
  "src/render3d/palette.js",
  "src/render3d/projection.js",
  "src/render3d/materials.js",
  "src/render3d/billboards.js",
  // E35-L2 (D125): the embedded-model registry — pure base64 decode + the
  // lazy <script> loader; the generated assets/models/<name>.js registers here
  "src/render3d/modelRegistry.js",
  // E35-L4 (D158 / D159 / D161): the pure world scene builder + the thin THREE
  // world layer (headless-safe: THREE is only touched inside its functions)
  "src/render3d/sceneWorld.js",
  "src/render3d/world3d.js",
  // D215 / D219 (2026-12-18): the code-built monster + resource placeholders
  // (headless-safe — THREE is only touched inside make() / makeMesh() / notch())
  "src/render3d/monsterPlaceholders.js",
  "src/render3d/propPlaceholders.js"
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

// ---- base bodies (D113 / D114 S2) ----------------------------------------
// The two shared mannequins on disk: assets/sprites/bases/body_<a|b>/ — 13 files
// each (the converter's body targets, bible §11.1). Decoded zero-dep (IHDR +
// IDAT inflate + unfilter) and asserted:
//   - the exact canvas of every file (48x60 world, 66x78 battle, 90x90 bust),
//   - 8-bit RGBA (PNG colour type 6),
//   - a visible silhouette with a 1 px ink outline,
//   - ONE MATERIAL ONLY: every opaque pixel is on the shared skin ramp (§3.1) or ink.
// Partially transparent pixels are the baked ground shadow (alpha 89) — skipped.
var zlib = require("zlib");
function readPng(file) {
  var buf = fs.readFileSync(file);
  if (buf.readUInt32BE(0) !== 0x89504e47) return null;
  var off = 8, w = 0, h = 0, depth = 0, ctype = 0, idat = [];
  while (off < buf.length) {
    var len = buf.readUInt32BE(off);
    var type = buf.toString("ascii", off + 4, off + 8);
    if (type === "IHDR") {
      w = buf.readUInt32BE(off + 8); h = buf.readUInt32BE(off + 12);
      depth = buf[off + 16]; ctype = buf[off + 17];
    } else if (type === "IDAT") {
      idat.push(buf.slice(off + 8, off + 8 + len));
    }
    off += 12 + len;
  }
  if (depth !== 8 || ctype !== 6) return { w: w, h: h, depth: depth, ctype: ctype, px: null };
  var raw = zlib.inflateSync(Buffer.concat(idat));
  var bpp = 4, stride = w * 4, out = Buffer.alloc(h * stride), pos = 0;
  for (var y = 0; y < h; y++) {
    var f = raw[pos++];
    for (var x = 0; x < stride; x++) {
      var a = x >= bpp ? out[y * stride + x - bpp] : 0;
      var up = y > 0 ? out[(y - 1) * stride + x] : 0;
      var c = (x >= bpp && y > 0) ? out[(y - 1) * stride + x - bpp] : 0;
      var v = raw[pos++];
      if (f === 1) v = (v + a) & 255;
      else if (f === 2) v = (v + up) & 255;
      else if (f === 3) v = (v + ((a + up) >> 1)) & 255;
      else if (f === 4) {
        var pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c);
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? up : c)) & 255;
      } else if (f !== 0) return null; // unknown filter type
      out[y * stride + x] = v;
    }
  }
  return { w: w, h: h, depth: depth, ctype: ctype, px: out };
}

var BODY_RAMP = { d8b499: 1, f2dcc4: 1, a98268: 1, "7d5f4a": 1, "090b10": 1 }; // §3.1 + ink
var BODY_FILES = [
  { name: "dir_body_<b>_down_0.png", w: 48, h: 60 },
  { name: "dir_body_<b>_down_1.png", w: 48, h: 60 },
  { name: "dir_body_<b>_up_0.png", w: 48, h: 60 },
  { name: "dir_body_<b>_up_1.png", w: 48, h: 60 },
  { name: "dir_body_<b>_right_0.png", w: 48, h: 60 },
  { name: "dir_body_<b>_right_1.png", w: 48, h: 60 },
  { name: "dir_body_<b>_left_0.png", w: 48, h: 60 },
  { name: "dir_body_<b>_left_1.png", w: 48, h: 60 },
  { name: "body_<b>.png", w: 66, h: 78 },
  { name: "body_<b>_attack.png", w: 66, h: 78 },
  { name: "body_<b>_cast.png", w: 66, h: 78 },
  { name: "body_<b>_hit.png", w: 66, h: 78 },
  { name: "body_<b>_bust.png", w: 90, h: 90 }
];
["a", "b"].forEach(function (b) {
  BODY_FILES.forEach(function (f) {
    var rel = "assets/sprites/bases/body_" + b + "/" + f.name.replace("<b>", b);
    var full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) {
      failures.push("base body PNG missing: " + rel);
      return;
    }
    var png = readPng(full);
    if (!png) { failures.push(rel + ": unreadable PNG"); return; }
    ok(png.depth === 8 && png.ctype === 6, rel + ": must be 8-bit RGBA (depth " + png.depth + ", type " + png.ctype + ")");
    ok(png.w === f.w && png.h === f.h, rel + ": size " + png.w + "x" + png.h + " != " + f.w + "x" + f.h);
    if (!png.px) return;
    var opaque = 0, inkPx = 0, offRamp = {};
    for (var i = 0; i < png.px.length; i += 4) {
      if (png.px[i + 3] !== 255) continue; // alpha 89 = the baked shadow
      opaque++;
      var hex = [png.px[i], png.px[i + 1], png.px[i + 2]]
        .map(function (v) { return (v < 16 ? "0" : "") + v.toString(16); }).join("");
      if (hex === "090b10") inkPx++;
      if (!BODY_RAMP[hex]) offRamp[hex] = true;
    }
    ok(opaque >= 60, rel + ": silhouette looks empty (" + opaque + " opaque px)");
    ok(inkPx >= 20, rel + ": no 1 px ink outline (" + inkPx + " ink px)");
    var offKeys = Object.keys(offRamp);
    ok(offKeys.length === 0, rel + ": off the shared skin ramp (§3.1) — " + offKeys.slice(0, 4).join(", "));
    rows.push("  base " + b + " " + (f.name.replace("<b>", b) + "                                  ").slice(0, 26) +
      (png.w + "x" + png.h + "        ").slice(0, 10) + " opaque " + String(opaque).padEnd(5) + " ink " + String(inkPx).padEnd(4) +
      " ramp " + (offKeys.length === 0 ? "ok" : "OFF"));
  });
});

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

// ---- E35-L1: the render3d pure modules + vendored three.js (D121–D132) -----
// No browser here: palette + projection are pure maths, materials touches
// THREE only inside its functions, and the E35 spike page is dry-run with NO
// THREE to prove its friendly fallback branch instead of a crash.
var RD = (RPG && RPG.Render3D) || {};
var RDPal = RD.Palette, RDProj = RD.Projection, RDMat = RD.Materials;
ok(!!RDPal && !!RDProj && !!RDMat, "render3d: one of palette / projection / materials did not load");

if (RDPal) {
  var hexRe = /^#[0-9a-f]{6}$/;
  ok(RDPal.INK === "#090b10", "palette: INK must be the 2D art's ink #090b10, got " + RDPal.INK);
  ok(RDPal.names().length >= 12, "palette: expected the full fixed palette, got " + RDPal.names().length + " entries");
  RDPal.names().forEach(function (n) {
    ok(hexRe.test(RDPal.COLORS[n]), "palette: " + n + " is not a 6-digit hex (" + RDPal.COLORS[n] + ")");
  });
  function lum(h) { var c = RDPal.parse(h); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; }
  ["brass", "crimson", "steel", "moss", "stone", "clay"].forEach(function (n) {
    var r = RDPal.ramp(RDPal.COLORS[n]);
    ok(hexRe.test(r.hi) && hexRe.test(r.base) && hexRe.test(r.lo) && hexRe.test(r.deep), "palette: ramp(" + n + ") has a bad hex");
    ok(lum(r.hi) > lum(r.base) && lum(r.base) > lum(r.lo) && lum(r.lo) > lum(r.deep),
      "palette: ramp(" + n + ") must read hi > base > lo > deep (" + [r.hi, r.base, r.lo, r.deep].join(" ") + ")");
    var v = RDPal.rampVec3(RDPal.COLORS[n]);
    ok(v.base.length === 3 && v.deep[0] >= 0 && v.deep[0] <= 1 &&
      Math.abs(v.base[1] - RDPal.parse(RDPal.COLORS[n]).g / 255) < 1e-9, "palette: rampVec3(" + n + ") is off");
  });
  ok(RDPal.nearest(RDPal.COLORS.stone).name === "stone", "palette: nearest() must return the exact entry for a palette hex");
  ok(RDPal.mix("#000000", "#ffffff", 0.5) === "#808080", "palette: mix(black, white, 0.5) = " + RDPal.mix("#000000", "#ffffff", 0.5));
}

if (RDProj) {
  ok(RDProj.BUFFER.width === 480 && RDProj.BUFFER.height === 230, "projection: buffer must be 480x230 (half the 960x460 stage, D122)");
  var cb = RDProj.CAMERAS.battle, cw = RDProj.CAMERAS.world;
  ok(!!cb && !!cw && cb.yawDeg === 0 && cw.yawDeg === 0, "projection: both locked cameras must have yaw 0 (D121)");
  ok(cw.pitchDeg === 55, "projection: the world camera must sit at the 55 deg down-tilt (D136), got " + (cw && cw.pitchDeg));
  ok(Math.abs(cw.viewHeight - 10.65) < 1e-9, "projection: the world viewHeight must be 10.65 u (the real game zoom, D136), got " + (cw && cw.viewHeight));
  ok(RDProj.WORLD_HERO_SCALE === 1.15, "projection: WORLD_HERO_SCALE must be 1.15 (overworld scale D136), got " + RDProj.WORLD_HERO_SCALE);
  // D136: the numbers the style-sheet band prints — 1 tile ~21.6 buffer px wide,
  // the world hero (1.55 u x 1.15) ~27 buffer px tall, ~13 tile rows in view
  var wTile = Math.abs(RDProj.project([0.5, 0, 0], cw).x - RDProj.project([0, 0, 0], cw).x) * 2;
  ok(Math.abs(wTile - 21.6) < 0.1, "projection: a 1-unit world tile must be ~21.6 buffer px wide, got " + wTile.toFixed(2));
  var wHero = RDProj.project([0, 0, 0], cw).y - RDProj.project([0, 1.55 * RDProj.WORLD_HERO_SCALE, 0], cw).y;
  ok(wHero > 20 && wHero < 30, "projection: the world hero must read ~25 buffer px tall (D136 with scale 1.15), got " + wHero.toFixed(2));
  var wVisRows = cw.viewHeight / Math.sin(cw.pitchDeg * Math.PI / 180);
  ok(wVisRows > 12 && wVisRows < 14, "projection: the world view must show ~13 tile rows, got " + wVisRows.toFixed(1));
  ok(RDProj.TOWN_HERO_SCALE === 1.7, "projection: TOWN_HERO_SCALE must be 1.7 (instance scale), got " + RDProj.TOWN_HERO_SCALE);
  ["battle", "world"].forEach(function (name) {
    var cam = RDProj.CAMERAS[name], b = RDProj.orthoBounds(cam, RDProj.BUFFER);
    ok(Math.abs((b.right - b.left) / (b.top - b.bottom) - 480 / 230) < 1e-9, "projection: " + name + " ortho aspect must match the buffer");
    ok(Math.abs(b.top + b.bottom) < 1e-9 && Math.abs(b.left + b.right) < 1e-9, "projection: " + name + " ortho frustum must be centred");
    var c = RDProj.project(cam.target, cam);
    ok(Math.abs(c.x - 240) < 1e-6 && Math.abs(c.y - 115) < 1e-6,
      "projection: " + name + " target must project to the buffer centre, got " + c.x.toFixed(2) + "," + c.y.toFixed(2));
    // D88: the hit-test inverse — project a floor point, unproject it, get it back
    [[0, 0, 0], [1.5, 0, -1.0], [-2.25, 0, 2.5]].forEach(function (p) {
      var s = RDProj.project(p, cam);
      var back = RDProj.unprojectGround(s.x, s.y, cam);
      ok(!!back && Math.abs(back[0] - p[0]) < 1e-6 && Math.abs(back[2] - p[2]) < 1e-6,
        "projection: " + name + " project/unproject round trip broke for " + p.join(","));
    });
    ok(RDProj.project([0, 0, -1], cam).y < RDProj.project([0, 0, 0], cam).y, "projection: " + name + " must draw -Z higher on screen");
    ok(RDProj.project([0, 1.55, 0], cam).y < RDProj.project([0, 0, 0], cam).y, "projection: " + name + " must draw +Y higher on screen");
  });
  // tile (0, 0) is the BACK-left tile of a 3x3 patch (row 0 → -Z); (1, 1) is the centre
  ok(RDProj.tileCenter(0, 0, 3, 3, 1).join(",") === "-1,0,-1" && RDProj.tileCenter(1, 1, 3, 3, 1).join(",") === "0,0,0",
    "projection: tileCenter(3x3) is off, got " + RDProj.tileCenter(0, 0, 3, 3, 1).join(","));

  // E35-L1 pass 3 (D141 / D142): the crisp 960x460 stage + the two diorama
  // presets — a locked 3/4 yaw with a PERSPECTIVE lens beside the shipped ortho
  ok(RDProj.STAGE.width === 960 && RDProj.STAGE.height === 460, "projection: STAGE must be the 960x460 crisp stage (D142)");
  ok(typeof RDProj.isPerspective === "function" && typeof RDProj.focalPx === "function",
    "projection: isPerspective / focalPx missing (D141)");
  ok(!RDProj.isPerspective(cb) && !RDProj.isPerspective(cw), "projection: the shipped battle / world presets must stay orthographic (D137)");
  // D212 (2026-12-18, "Straight Horizon"): the battle diorama stands straight on
  // (yaw 0) so the slab's far edge is a dead-straight horizontal line. D263
  // ("Front Rank", 2026-12-19 — the user's straight-on rear-facing JRPG view):
  // the battle lens sits lower / closer to the party row — pitch 20 · fov 40 ·
  // distance 12.5 · target [0, 0.5, 1.5]. D253 (E79 "Breathing Room",
  // 2026-12-19): the world pitch is 40, the world yaw 0.
  [["battleDiorama", 0, 20, 40], ["worldDiorama", 0, 40, 30]].forEach(function (row) {
    var name = row[0], cam = RDProj.CAMERAS[name];
    ok(!!cam, "projection: the diorama preset " + name + " is missing (D141)");
    if (!cam) return;
    ok(RDProj.isPerspective(cam) && cam.fovDeg === row[3], "projection: " + name + " must be a perspective lens at fov " + row[3] + " (D141 / D146), got " + cam.fovDeg);
    ok(cam.yawDeg === row[1], "projection: " + name + " must be yawed " + row[1] + " deg (D141), got " + cam.yawDeg);
    ok(cam.pitchDeg === row[2], "projection: " + name + " must sit at " + row[2] + " deg down-tilt, got " + cam.pitchDeg);
    var f = RDProj.focalPx(cam, RDProj.STAGE);
    ok(Math.abs(f - (RDProj.STAGE.height * 0.5) / Math.tan(cam.fovDeg * Math.PI / 360)) < 1e-9,
      "projection: " + name + " focalPx disagrees with the fov maths");
    var ctr = RDProj.project(cam.target, cam, RDProj.STAGE);
    ok(Math.abs(ctr.x - RDProj.STAGE.width / 2) < 1e-6 && Math.abs(ctr.y - RDProj.STAGE.height / 2) < 1e-6,
      "projection: " + name + " target must project to the stage centre, got " + ctr.x.toFixed(2) + "," + ctr.y.toFixed(2));
    // D88 under the perspective lens: project a floor point, unproject it, get it back
    [[0, 0, 0], [1.5, 0, -1.0], [-2.25, 0, 2.5]].forEach(function (p) {
      var s = RDProj.project(p, cam, RDProj.STAGE);
      var back = RDProj.unprojectGround(s.x, s.y, cam, RDProj.STAGE);
      ok(!!back && Math.abs(back[0] - p[0]) < 1e-6 && Math.abs(back[2] - p[2]) < 1e-6,
        "projection: " + name + " project/unproject round trip broke for " + p.join(","));
    });
    ok(RDProj.project([0, 0, -1], cam, RDProj.STAGE).y < RDProj.project([0, 0, 0], cam, RDProj.STAGE).y,
      "projection: " + name + " must draw -Z higher on screen");
    ok(RDProj.project([0, 1.55, 0], cam, RDProj.STAGE).y < RDProj.project([0, 0, 0], cam, RDProj.STAGE).y,
      "projection: " + name + " must draw +Y higher on screen");
    // the lens really is perspective: a near tile reads wider than a far one
    var nearW = Math.abs(RDProj.project([0.5, 0, 2], cam, RDProj.STAGE).x - RDProj.project([-0.5, 0, 2], cam, RDProj.STAGE).x);
    var farW = Math.abs(RDProj.project([0.5, 0, -2], cam, RDProj.STAGE).x - RDProj.project([-0.5, 0, -2], cam, RDProj.STAGE).x);
    ok(nearW > farW * 1.05, "projection: " + name + " a near unit must read wider than a far one, got " + nearW.toFixed(1) + " vs " + farW.toFixed(1));
  });
}
if (RDMat) {
  ["makeSteppedMaterial", "createRenderer", "createOutlinePass"].forEach(function (fn) {
    ok(typeof RDMat[fn] === "function", "materials: " + fn + " missing");
  });
  ok(RDMat.EDGE_DEPTH_WORLD > 0 && RDMat.EDGE_DEPTH_WORLD < 0.2, "materials: outline depth step out of range");
  ok(RDMat.LIGHT_DIR[1] > 0 && RDMat.LIGHT_DIR[0] < 0, "materials: the light must come from above and the left (the 2D art's rule)");
  var noThreeThrew = false;
  try { RDMat.makeSteppedMaterial({ color: "#ffffff" }); } catch (e) { noThreeThrew = true; }
  ok(noThreeThrew, "materials: without window.THREE it must throw a clear error (headless path)");
  // D138: the blob shadow — lower-right offset (+X, +Z on the world camera)
  ok(typeof RDMat.makeBlobShadow === "function", "materials: makeBlobShadow missing (D138)");
  ok(RDMat.BLOB_OFFSET && RDMat.BLOB_OFFSET.x > 0 && RDMat.BLOB_OFFSET.z > 0,
    "materials: the blob shadow must sit lower-right (+X, +Z), got " + JSON.stringify(RDMat.BLOB_OFFSET));
  var blobThrew = false;
  try { RDMat.makeBlobShadow({}); } catch (e) { blobThrew = true; }
  ok(blobThrew, "materials: makeBlobShadow without window.THREE must throw a clear error (headless path)");
}

// D129 / D139: the cutout fallback — a camera-facing billboard quad, no depth
// write so the ink pass skips it (headless-safe file, like materials.js)
var RDBB = RD.Billboards;
ok(!!RDBB && typeof RDBB.makeCutout === "function" && typeof RDBB.faceCamera === "function",
  "billboards: Billboards.makeCutout / faceCamera did not load (D139)");
ok(!!RDBB && typeof RDBB.textureFromUrl === "function" && typeof RDBB.loadTexture === "function",
  "billboards: textureFromUrl / loadTexture helpers did not load (file:// Image loader)");
if (RDBB) {
  var cutThrew = false;
  try { RDBB.makeCutout("x.png", {}); } catch (e) { cutThrew = true; }
  ok(cutThrew, "billboards: makeCutout without window.THREE must throw a clear error (headless path)");
  var bbSrc = fs.readFileSync(path.join(ROOT, "src/render3d/billboards.js"), "utf8");
  ok(bbSrc.indexOf("depthWrite: false") >= 0 && bbSrc.indexOf("noInk") >= 0,
    "billboards: the cutout must write no depth and be flagged noInk (D139 — the ink pass skips it)");
  ok(bbSrc.indexOf("NearestFilter") >= 0, "billboards: the cutout texture must be nearest-filtered");
  ok(bbSrc.indexOf("textureFromUrl(url)") >= 0, "billboards: makeCutout must use the Image-based textureFromUrl loader");
  // Ensure billboards.js no longer uses TextureLoader
  ok(bbSrc.indexOf("TextureLoader") === -1, "billboards: no TextureLoader usage (file:// safe)");
}

// E35-L2 (D125 / D140): the embedded-model registry + the first scripted mesh
var RDM = RD.ModelRegistry;
ok(!!RDM && typeof RDM.register === "function" && typeof RDM.load === "function" && typeof RDM.decode === "function",
  "modelRegistry: Render3D.ModelRegistry did not load (D125)");
if (RDM) {
  var dec = RDM.decode("Z2xURg==");
  ok(dec.length === 4 && dec[0] === 0x67 && dec[1] === 0x6c && dec[2] === 0x54 && dec[3] === 0x46,
    "modelRegistry: decode('Z2xURg==') must yield the 4 glTF magic bytes, got " + Array.prototype.join.call(dec, ","));
  var srcMR = fs.readFileSync(path.join(ROOT, "src/render3d/modelRegistry.js"), "utf8");
  ok(srcMR.indexOf('createElement("script")') >= 0 && srcMR.indexOf('"assets/models/"') >= 0,
    "modelRegistry: the loader must inject a classic <script src=\"assets/models/<name>.js\"> (D125)");
  ok(srcMR.replace(/\/\/[^\n]*/g, "").indexOf("fetch(") === -1,
    "modelRegistry: the loader must never fetch() — file:// blocks it (D125)");

  var srcBS = fs.readFileSync(path.join(ROOT, "scripts", "build-standalone.js"), "utf8");
  ok(srcBS.indexOf('"models"') >= 0 && srcBS.indexOf("data-model") >= 0,
    "build-standalone.js must inline the embedded models into dist/ (D125 — a single file cannot lazily inject them)");
  var srcHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  ok(/<\/body>/i.test(srcHtml), "index.html needs its </body> closing tag for the standalone model-inline pass");

  var modelPath = path.join(ROOT, "assets", "models", "hero_rig.js");
  var glbPath = path.join(ROOT, "assets", "models", "hero_rig.glb");
  ok(fs.existsSync(modelPath), "hero_rig.js missing — run node scripts/convert-3d-model.js assets/models/hero_rig.glb");
  ok(fs.existsSync(glbPath), "hero_rig.glb missing — run scripts/blender/hero_rig.py headless (D140)");
  if (fs.existsSync(modelPath)) {
    vm.runInThisContext(fs.readFileSync(modelPath, "utf8"), { filename: "assets/models/hero_rig.js" });
    ok(RDM.has("hero_rig"), "modelRegistry: assets/models/hero_rig.js did not register \"hero_rig\"");
    var hInfo = RDM.info("hero_rig");
    var glbBuf = fs.existsSync(glbPath) ? fs.readFileSync(glbPath) : null;
    if (hInfo && glbBuf) {
      ok(hInfo.bytes === glbBuf.length, "hero_rig: the registration says " + hInfo.bytes + " bytes, the .glb is " + glbBuf.length);
      var rawBytes = RDM.decode(hInfo.data);
      ok(rawBytes.length === glbBuf.length && rawBytes[0] === 0x67 && rawBytes[1] === 0x6c && rawBytes[2] === 0x54 && rawBytes[3] === 0x46,
        "hero_rig: the embedded base64 must decode back to the .glb bytes (got " + rawBytes.length + " bytes)");
      ok(hInfo.joints === 17, "hero_rig: the rig must carry the 17-bone HeroRig armature (D128), got " + hInfo.joints);
      ok(hInfo.meshes.indexOf("HeroBody") >= 0 && hInfo.meshes.indexOf("weapon_sword") >= 0 && hInfo.meshes.indexOf("shield_round") >= 0,
        "hero_rig: missing a mesh the rig owns — " + hInfo.meshes.join(","));
      ok(hInfo.materials.indexOf("blade") >= 0 && hInfo.materials.indexOf("cloak") >= 0,
        "hero_rig: materials must survive as the palette names — " + hInfo.materials.join(","));
      var clipNames = hInfo.clips.map(function (c) { return c.name; }).join(",");
      ok(clipNames === "attack,battle_idle,cast,chop,dodge,downed,fish,hit,idle,mine,parry,skill_craft,skill_fish,skill_forage,skill_mine,skill_woodcut,walk",
        "hero_rig: clips are the 17 rig clips (12 combat/world + dodge + 5 skill_*), got " + clipNames);
      ok(hInfo.clips.length === 17,
        "hero_rig: expected 17 clips, got " + hInfo.clips.length);
      var durOf = {};
      hInfo.clips.forEach(function (c) { durOf[c.name] = c.duration; });
      ok(Math.abs(durOf.idle - 1.0) < 0.011 && Math.abs(durOf.walk - 0.6) < 0.011 && Math.abs(durOf.attack - 0.48) < 0.011 &&
        Math.abs(durOf.cast - 0.56) < 0.011 && Math.abs(durOf.hit - 0.3) < 0.011 && Math.abs(durOf.battle_idle - 1.0) < 0.011,
        "hero_rig: clip durations are off (idle 1.00 · walk 0.60 · attack 0.48 · cast 0.56 · hit 0.30 · battle_idle 1.00 s), got " + JSON.stringify(durOf));
      // D125: the embedded .js is CURRENT — the converter reproduces it byte-for-byte
      var conv3d = require(path.join(ROOT, "scripts", "convert-3d-model.js"));
      var chk3d = conv3d.convert("assets/models/hero_rig.glb", { check: true });
      ok(chk3d.upToDate, "hero_rig.js is STALE — rerun node scripts/convert-3d-model.js assets/models/hero_rig.glb");
    }
  }
  // T0077/T0115 — the char_male/char_female pair: registered, current, 17 joints,
  // the 12 clips, and the 6 eq_* armor slot meshes the eq toggles address.
  ["char_male", "char_female"].forEach(function (name) {
    var mPath = path.join(ROOT, "assets", "models", name + ".js");
    var gPath = path.join(ROOT, "assets", "models", name + ".glb");
    ok(fs.existsSync(mPath), name + ".js missing — run node scripts/convert-3d-model.js assets/models/" + name + ".glb");
    ok(fs.existsSync(gPath), name + ".glb missing — run scripts/blender/" + name + ".py headless (T0115)");
    if (fs.existsSync(mPath)) {
      vm.runInThisContext(fs.readFileSync(mPath, "utf8"), { filename: "assets/models/" + name + ".js" });
      ok(RDM.has(name), "modelRegistry: assets/models/" + name + ".js did not register \"" + name + "\"");
      var cInfo = RDM.info(name);
      if (cInfo) {
        ok(cInfo.joints === 17, name + ": the rig must carry the 17-bone armature (T0115), got " + cInfo.joints);
        var cClips = cInfo.clips.map(function (c) { return c.name; }).join(",");
        ok(cClips === "attack,battle_idle,cast,chop,dodge,downed,fish,hit,idle,mine,parry,skill_craft,skill_fish,skill_forage,skill_mine,skill_woodcut,walk",
          name + ": clips must be the 17 rig clips (12 + dodge + 5 skill_*), got " + cClips);
        ["eq_head_helm", "eq_chest_plate", "eq_legs_greaves", "eq_boots_plate",
         "eq_hands_gauntlets", "eq_cloak_cape"].forEach(function (m) {
          ok(cInfo.meshes.indexOf(m) >= 0, name + ": missing the " + m + " armor slot mesh (T0077)");
        });
        // T0082 (merged 2026-12-28): the 54 tier meshes eq_<slot>_<class>_t<n>
        var tierMeshes = cInfo.meshes.filter(function (m) {
          return /^eq_(head|chest|legs|boots|hands|cloak)_(cloth|leather|plate)_t[123]$/.test(m);
        });
        ok(tierMeshes.length === 54,
          name + ": the char pair must ship the 54 T0082 tier meshes (3 classes x 3 tiers x 6 slots), got " + tierMeshes.length);
        var cBuf = fs.existsSync(gPath) ? fs.readFileSync(gPath) : null;
        if (cBuf) ok(cInfo.bytes === cBuf.length,
          name + ": the registration says " + cInfo.bytes + " bytes, the .glb is " + cBuf.length);
      }
    }
  });
  // T0175/T0170 — body_a_rigged: the live MPFB2 CharRig hero body (moved from
  // assets/raw -> assets/models, registered by ModelRegistry). Its baked clips
  // are the 12 Mixamo retargets (no dodge; includes idle_injured); units.js
  // CLIP_ALIAS maps dodge/parry and skill_* to those gather counterparts.
  (function () {
    var n = "body_a_rigged";
    var mPath = path.join(ROOT, "assets", "models", n + ".js");
    var gPath = path.join(ROOT, "assets", "models", n + ".glb");
    ok(fs.existsSync(mPath), n + ".js missing — run node scripts/convert-3d-model.js assets/models/" + n + ".glb");
    ok(fs.existsSync(gPath), n + ".glb missing (T0170)");
    if (!fs.existsSync(mPath)) return;
    vm.runInThisContext(fs.readFileSync(mPath, "utf8"), { filename: "assets/models/" + n + ".js" });
    ok(RDM.has(n), "modelRegistry: assets/models/" + n + ".js did not register \"" + n + "\"");
    var bInfo = RDM.info(n);
    if (!bInfo) return;
    ok(bInfo.joints === 17, n + ": the rig must carry the 17-bone CharRig (T0170), got " + bInfo.joints);
    var bClips = bInfo.clips.map(function (c) { return c.name; }).join(",");
    ok(bClips === "attack,battle_idle,cast,chop,downed,fish,hit,idle,idle_injured,mine,parry,walk",
      n + ": clips must be the 12 retargeted CharRig clips, got " + bClips);
    ok(bInfo.meshes.indexOf("base_hero_male") >= 0, n + ": missing the base_hero_male body mesh");
    if (fs.existsSync(gPath)) {
      var bBuf = fs.readFileSync(gPath);
      ok(bInfo.bytes === bBuf.length, n + ": the registration says " + bInfo.bytes + " bytes, the .glb is " + bBuf.length);
    }
  })();
  // T0185/T0193 — body_a (Quaternius CC0 male): baseBody "a" now rides this rig.
  // registered, current, 65 joints, 14 clips (incl. jog), byte size matches.
  (function () {
    var n = "body_a";
    var mPath = path.join(ROOT, "assets", "models", n + ".js");
    var gPath = path.join(ROOT, "assets", "models", n + ".glb");
    ok(fs.existsSync(mPath), n + ".js missing — run node scripts/convert-3d-model.js assets/models/" + n + ".glb");
    ok(fs.existsSync(gPath), n + ".glb missing — run scripts/blender/build_body_a.py headless (T0185/T0193)");
    if (!fs.existsSync(mPath)) return;
    vm.runInThisContext(fs.readFileSync(mPath, "utf8"), { filename: "assets/models/" + n + ".js" });
    ok(RDM.has(n), "modelRegistry: assets/models/" + n + ".js did not register \"" + n + "\"");
    var cInfo = RDM.info(n);
    if (!cInfo) return;
    ok(cInfo.joints === 65, n + ": the rig must carry the 65 joints (T0185), got " + cInfo.joints);
    var cClips = cInfo.clips.map(function (c) { return c.name; }).join(",");
    ok(cClips === "attack,battle_idle,cast,chop,downed,fish,hit,idle,idle_lantern,jog,mine,parry,skill_forage,walk",
      n + ": clips must be the 14 Quaternius target clips (T0193 jog), got " + cClips);
    ok(cInfo.clips.length === 14, n + ": expected 14 clips, got " + cInfo.clips.length);
    if (fs.existsSync(gPath)) {
      var cBuf = fs.readFileSync(gPath);
      ok(cInfo.bytes === cBuf.length, n + ": the registration says " + cInfo.bytes + " bytes, the .glb is " + cBuf.length);
    }
  })();
  // T0188 — body_b (Quaternius CC0 female): baseBody "b" now rides this rig.
  // registered, current, 65 joints, 13 clips, byte size matches.
  (function () {
    var n = "body_b";
    var mPath = path.join(ROOT, "assets", "models", n + ".js");
    var gPath = path.join(ROOT, "assets", "models", n + ".glb");
    ok(fs.existsSync(mPath), n + ".js missing — run node scripts/convert-3d-model.js assets/models/" + n + ".glb");
    ok(fs.existsSync(gPath), n + ".glb missing — run scripts/blender/build_body_b.py headless (T0188)");
    if (!fs.existsSync(mPath)) return;
    vm.runInThisContext(fs.readFileSync(mPath, "utf8"), { filename: "assets/models/" + n + ".js" });
    ok(RDM.has(n), "modelRegistry: assets/models/" + n + ".js did not register \"" + n + "\"");
    var cInfo = RDM.info(n);
    if (!cInfo) return;
    ok(cInfo.joints === 65, n + ": the rig must carry the 65 joints (T0188), got " + cInfo.joints);
    var cClips = cInfo.clips.map(function (c) { return c.name; }).join(",");
    ok(cClips === "attack,battle_idle,cast,chop,downed,fish,hit,idle,idle_lantern,mine,parry,skill_forage,walk",
      n + ": clips must be the 13 Quaternius target clips, got " + cClips);
    ok(cInfo.clips.length === 13, n + ": expected 13 clips, got " + cInfo.clips.length);
    if (fs.existsSync(gPath)) {
      var cBuf = fs.readFileSync(gPath);
      ok(cInfo.bytes === cBuf.length, n + ": the registration says " + cInfo.bytes + " bytes, the .glb is " + cBuf.length);
    }
  })();
  ok(RDM.url("hero_rig") === "assets/models/hero_rig.js", "modelRegistry: url() must point at the embedded script, got " + RDM.url("hero_rig"));
  ok(RDM.has("goblin") === false && RDM.loaded("hero_rig") === null,
    "modelRegistry: has() must be false for an unregistered name and loaded() null before any parse");
}

// D131: the vendored three.js is the pinned r147 build and all three files are in place
["vendor/three.min.js", "vendor/GLTFLoader.js", "vendor/THREE-LICENSE.txt"].forEach(function (f) {
  ok(fs.existsSync(path.join(ROOT, f)), "vendor: " + f + " is missing (D131)");
});
if (fs.existsSync(path.join(ROOT, "vendor/three.min.js"))) {
  var threeSrc = fs.readFileSync(path.join(ROOT, "vendor/three.min.js"), "utf8");
  ok(threeSrc.indexOf('"147"') >= 0, "vendor: three.min.js is not the pinned r147 build");
  ok(threeSrc.length > 400000, "vendor: three.min.js looks truncated (" + threeSrc.length + " bytes)");
  var gltfSrc = fs.readFileSync(path.join(ROOT, "vendor/GLTFLoader.js"), "utf8");
  ok(gltfSrc.indexOf("GLTFLoader") >= 0 && gltfSrc.length > 60000, "vendor: GLTFLoader.js looks truncated (" + gltfSrc.length + " bytes)");
}

// D228 / D229: the vendored display face — Cinzel (one variable woff2, latin, 400–700) + its OFL licence,
// and the embedded @font-face block it feeds inside styles.css.
["vendor/fonts/Cinzel-latin.woff2", "vendor/fonts/OFL.txt"].forEach(function (f) {
  ok(fs.existsSync(path.join(ROOT, f)), "vendor: " + f + " is missing (D228 / D229)");
});
if (fs.existsSync(path.join(ROOT, "vendor/fonts/Cinzel-latin.woff2"))) {
  var fontBuf = fs.readFileSync(path.join(ROOT, "vendor/fonts/Cinzel-latin.woff2"));
  ok(fontBuf.length > 4000 && fontBuf.toString("latin1", 0, 4) === "wOF2",
    "vendor: Cinzel-latin.woff2 is not a woff2 (header / size " + fontBuf.length + " bytes)");
  var oflSrc = fs.readFileSync(path.join(ROOT, "vendor/fonts/OFL.txt"), "utf8");
  ok(oflSrc.indexOf("SIL Open Font License") >= 0 && oflSrc.indexOf("Cinzel") >= 0,
    "vendor: OFL.txt is not the Cinzel font licence text");
  var EF = require("./embed-font.js");
  ok(EF.check().upToDate,
    "vendor/fonts/cinzel-embedded.css: the embedded Cinzel @font-face block is missing or stale — run node scripts/embed-font.js (D229)");
}

// ---- E35-L1 spike page: docs/samples/e35-style-sample.html -----------------
var e35 = fs.readFileSync(path.join(ROOT, "docs", "samples", "e35-style-sample.html"), "utf8");
["../../vendor/three.min.js", "../../vendor/GLTFLoader.js", "../../src/render3d/palette.js",
  "../../src/render3d/projection.js", "../../src/render3d/materials.js", "../../src/render3d/billboards.js"].forEach(function (s) {
  ok(e35.indexOf('src="' + s + '"') >= 0, "e35 page: missing script tag " + s);
});
ok(e35.indexOf("spike only") >= 0 && e35.indexOf("Nothing here is wired into the game yet") >= 0,
  "e35 page: missing the spike-only / not-wired notes (D89)");
// Ensure the page no longer uses the cross‑origin TextureLoader
ok(e35.indexOf("TextureLoader") === -1, "e35 page: no TextureLoader usage (file:// safe)");
ok(e35.indexOf("BB.loadTexture") >= 0, "e35 page: must use Billboards.loadTexture (file:// safe)");
// second pass (D136–D139): the three new bands call the real modules
["2 · World angle at the real game zoom", "4 · Cutout fallback", "5 · Blob shadow + backdrop plate"].forEach(function (t) {
  ok(e35.indexOf(t) >= 0, "e35 page: missing the band \"" + t + "\" (second pass)");
});
ok(e35.indexOf("makeBlobShadow") >= 0 && e35.indexOf("makeCutout") >= 0 && e35.indexOf("WORLD_HERO_SCALE") >= 0,
  "e35 page: the second-pass bands must call the real modules (makeBlobShadow / makeCutout / WORLD_HERO_SCALE)");
ok(e35.indexOf("battle_meadow.png") >= 0 && e35.indexOf("enemy_goblin.png") >= 0,
  "e35 page: the backdrop / cutout bands must reference the shipped PNGs");
["assets/sprites/backdrops/battle_meadow.png", "assets/sprites/monsters/enemy_goblin.png",
  "assets/sprites/kael/dir_hero_kael_down_0.png", "assets/sprites/kael/hero_kael.png"].forEach(function (f) {
  ok(fs.existsSync(path.join(ROOT, f)), "e35 page: referenced PNG missing on disk — " + f);
});
var e35inline = e35.match(/<script>([\s\S]*?)<\/script>/);
ok(!!e35inline, "e35 page: inline script not found");
if (e35inline) {
  var e35host = { innerHTML: "", children: [], appendChild: function (c) { this.children.push(c); return c; } };
  var e35doc = {
    createElement: function (tag) {
      var e = { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [],
        appendChild: function (c) { e.children.push(c); return c; } };
      return e;
    },
    getElementById: function () { return e35host; }
  };
  var e35threw = null;
  try {
    vm.runInNewContext(e35inline[1], { window: global.window, document: e35doc, console: console },
      { filename: "e35-style-sample.html" });
  } catch (e) { e35threw = e; }
  ok(!e35threw, "e35 page threw without THREE: " + (e35threw && e35threw.message));
  ok(e35host.innerHTML.indexOf("failed to load") >= 0, "e35 page: the no-THREE fallback message did not render");
}

// ---- E69 "Grounded Stone" world polish sheet: docs/samples/e69-world-polish.html
var e69pg = fs.readFileSync(path.join(ROOT, "docs", "samples", "e69-world-polish.html"), "utf8");
["../../vendor/three.min.js", "../../src/render3d/palette.js", "../../src/render3d/projection.js",
  "../../src/render3d/materials.js", "../../src/render3d/textures.js", "../../src/render3d/billboards.js",
  "../../src/render3d/modelRegistry.js", "../../src/render3d/units.js", "../../src/render3d/sceneWorld.js",
  "../../src/render3d/waterMesh.js", "../../src/render3d/world3d.js", "../../src/data/worldMaps.js",
  "../../assets/models/bridge_span.js"].forEach(function (s) {
  ok(e69pg.indexOf('src="' + s + '"') >= 0, "e69 page: missing script tag " + s);
});
ok(e69pg.indexOf("spike only") >= 0 && e69pg.indexOf("style-sheet page (D89)") >= 0,
  "e69 page: missing the spike-only (D89) note");
ok(e69pg.indexOf("scripts/blender/bridge_span.py") >= 0,
  "e69 page: band 3 must name the Blender mesh script scripts/blender/bridge_span.py (D140)");
ok(e69pg.indexOf("TextureLoader") === -1, "e69 page: no TextureLoader usage (file:// safe)");
ok(e69pg.indexOf("SW.build") >= 0 && e69pg.indexOf("W3.buildScene") >= 0 && e69pg.indexOf("polish:") >= 0,
  "e69 page: the frames must call the real modules (sceneWorld.build / world3d.buildScene) with and without the polish flag");
ok(e69pg.indexOf("WaterMesh.waterMesh") >= 0 && e69pg.indexOf("bridgeShowcase") >= 0,
  "e69 page: the sheet must show the merged water mesh and the bridge span");
["D222", "D225", "D226", "D227"].forEach(function (d) {
  ok(e69pg.indexOf(d) >= 0, "e69 page: must name the build decision " + d);
});
var e69Inline = e69pg.match(/<script>([\s\S]*?)<\/script>/);
ok(!!e69Inline, "e69 page: inline script not found");
if (e69Inline) {
  var e69Host = { innerHTML: "", children: [], appendChild: function (c) { this.children.push(c); return c; } };
  var e69Doc = {
    createElement: function (tag) {
      var e = { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [],
        appendChild: function (c) { e.children.push(c); return c; } };
      return e;
    },
    getElementById: function () { return e69Host; }
  };
  var e69Threw = null;
  try {
    vm.runInNewContext(e69Inline[1], { window: global.window, document: e69Doc, console: console },
      { filename: "e69-world-polish.html" });
  } catch (e) { e69Threw = e; }
  ok(!e69Threw, "e69 page threw without THREE: " + (e69Threw && e69Threw.message));
  ok(e69Host.innerHTML.indexOf("failed to load") >= 0, "e69 page: the no-THREE fallback message did not render");
}

// ---- E69 Patch #2 world-tune sheet (D237): docs/samples/e69-patch2-sample.html
var e69p2 = fs.readFileSync(path.join(ROOT, "docs", "samples", "e69-patch2-sample.html"), "utf8");
["../../vendor/three.min.js", "../../src/render3d/palette.js", "../../src/render3d/projection.js",
  "../../src/render3d/materials.js", "../../src/render3d/textures.js", "../../src/render3d/billboards.js",
  "../../src/render3d/modelRegistry.js", "../../src/render3d/units.js", "../../src/render3d/sceneWorld.js",
  "../../src/render3d/waterMesh.js", "../../src/render3d/world3d.js", "../../src/data/worldMaps.js",
  "../../assets/models/bridge_span.js"].forEach(function (s) {
  ok(e69p2.indexOf('src="' + s + '"') >= 0, "e69 patch2 page: missing script tag " + s);
});
ok(e69p2.indexOf("spike only") >= 0 && e69p2.indexOf("style-sheet page (D89)") >= 0,
  "e69 patch2 page: missing the spike-only (D89) note");
ok(e69p2.indexOf("scripts/blender/bridge_span.py") >= 0,
  "e69 patch2 page: band 3 must name the Blender mesh script scripts/blender/bridge_span.py (D140)");
ok(e69p2.indexOf("TextureLoader") === -1, "e69 patch2 page: no TextureLoader usage (file:// safe)");
ok(e69p2.indexOf("SW.build") >= 0 && e69p2.indexOf("W3.buildScene") >= 0 && e69p2.indexOf("polish:") >= 0,
  "e69 patch2 page: the frames must call the real modules (sceneWorld.build / world3d.buildScene) with the polish flag");
["hazeDeep", "hazeNight", "foamMuted", "foamSlate", "noFogGates", "bridgeEdges", "trimShadows",
  "shadowNormalBias", "BRIDGE_TRIMS"].forEach(function (k) {
  ok(e69p2.indexOf(k) >= 0, "e69 patch2 page: must show the Patch #2 knob " + k);
});
var e69p2Inline = e69p2.match(/<script>([\s\S]*?)<\/script>/);
ok(!!e69p2Inline, "e69 patch2 page: inline script not found");
if (e69p2Inline) {
  var p2Host = { innerHTML: "", children: [], appendChild: function (c) { this.children.push(c); return c; } };
  var p2Doc = {
    createElement: function (tag) {
      var e = { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [],
        appendChild: function (c) { e.children.push(c); return c; } };
      return e;
    },
    getElementById: function () { return p2Host; }
  };
  var p2Threw = null;
  try {
    vm.runInNewContext(e69p2Inline[1], { window: global.window, document: p2Doc, console: console },
      { filename: "e69-patch2-sample.html" });
  } catch (e) { p2Threw = e; }
  ok(!p2Threw, "e69 patch2 page threw without THREE: " + (p2Threw && p2Threw.message));
  ok(p2Host.innerHTML.indexOf("failed to load") >= 0, "e69 patch2 page: the no-THREE fallback message did not render");
}

// ---- E35-L4 world style sheet: docs/samples/e35-world-style-sample.html ------
var wpg = fs.readFileSync(path.join(ROOT, "docs", "samples", "e35-world-style-sample.html"), "utf8");
["../../vendor/three.min.js", "../../src/render3d/palette.js", "../../src/render3d/projection.js",
  "../../src/render3d/materials.js", "../../src/render3d/textures.js", "../../src/render3d/billboards.js",
  "../../src/render3d/modelRegistry.js", "../../src/render3d/units.js", "../../src/render3d/sceneWorld.js",
  "../../src/render3d/world3d.js", "../../src/data/worldMaps.js", "../../assets/models/hero_rig.js",
  "../../assets/models/tree_oak.js", "../../assets/models/rock_boulder.js", "../../assets/models/pillar_stone.js"].forEach(function (s) {
  ok(wpg.indexOf('src="' + s + '"') >= 0, "world page: missing script tag " + s);
});
ok(wpg.indexOf("spike only") >= 0 && wpg.indexOf("Layer B is wired") >= 0,
  "world page: missing the spike-only (D89) / layer-B-wired notes");
["tree_oak", "rock_boulder", "pillar_stone"].forEach(function (n) {
  ok(wpg.indexOf("scripts/blender/" + n + ".py") >= 0,
    "world page: band 6 must name the Blender mesh script scripts/blender/" + n + ".py (D140)");
});
ok(wpg.indexOf("TextureLoader") === -1, "world page: no TextureLoader usage (file:// safe)");
ok(wpg.indexOf("BB.loadTexture") >= 0 && wpg.indexOf("SW.build") >= 0 && wpg.indexOf("W3.buildScene") >= 0,
  "world page: the frames must call the real modules (sceneWorld.build / world3d.buildScene)");
["D158", "D159", "D161"].forEach(function (d) {
  ok(wpg.indexOf(d) >= 0, "world page: must name the answered decision " + d);
});
// E76 Part C — band 8: the six monster placeholders beside the shipped cutouts
ok(wpg.indexOf('src="../../src/render3d/monsterPlaceholders.js"') >= 0,
  "world page: band 8 must load MonsterPlaceholders (E76 Part C)");
["E76", "D215", "D216", "monsterShowcase", "_spawnMonsterActor", "meshTint"].forEach(function (t) {
  ok(wpg.indexOf(t) >= 0, "world page: band 8 must name " + t);
});
var MON8 = [["blighted_carrion", "enemy_slime", "ooze", "mon_carrion"],
  ["skeletal_revenant", "enemy_goblin", "soldier", "mon_revenant"],
  ["blightwing_wraith", "enemy_drake", "wraith", "mon_wraith"],
  ["ossuary_behemoth", "enemy_golem", "brute", "mon_behemoth"],
  ["hollow_sovereign", "enemy_sinistral", "sovereign", "mon_sovereign"],
  ["wayay", "mon_wayay", "spirit", "mon_wayay"]];
MON8.forEach(function (r) {
  ok(wpg.indexOf('species: "' + r[0] + '", spriteKey: "' + r[1] + '"') >= 0,
    "world page: band 8 must list " + r[0] + " (" + r[1] + ")");
  ok(wpg.indexOf(r[2]) >= 0 && wpg.indexOf(r[3]) >= 0,
    "world page: band 8 must carry the " + r[0] + " shape / mesh names (" + r[2] + " · " + r[3] + ")");
});
["1.4", "2.35", "1.05"].forEach(function (h) {
  ok(wpg.indexOf("height: " + h) >= 0, "world page: band 8 must use the SIZE height " + h + " u");
});
var wInline = wpg.match(/<script>([\s\S]*?)<\/script>/);
ok(!!wInline, "world page: inline script not found");
if (wInline) {
  var wHost = { innerHTML: "", children: [], appendChild: function (c) { this.children.push(c); return c; } };
  var wDoc = {
    createElement: function (tag) {
      var e = { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [],
        appendChild: function (c) { e.children.push(c); return c; } };
      return e;
    },
    getElementById: function () { return wHost; }
  };
  var wThrew = null;
  try {
    vm.runInNewContext(wInline[1], { window: global.window, document: wDoc, console: console },
      { filename: "e35-world-style-sample.html" });
  } catch (e) { wThrew = e; }
  ok(!wThrew, "world page threw without THREE: " + (wThrew && wThrew.message));
  ok(wHost.innerHTML.indexOf("failed to load") >= 0, "world page: the no-THREE fallback message did not render");
}

// ---- D215 / D219 placeholder sheet: docs/samples/d215-placeholder-sample.html ----
var d215pg = fs.readFileSync(path.join(ROOT, "docs", "samples", "d215-placeholder-sample.html"), "utf8");
["../../vendor/three.min.js", "../../vendor/GLTFLoader.js", "../../src/render3d/palette.js",
  "../../src/render3d/projection.js", "../../src/render3d/materials.js", "../../src/render3d/modelRegistry.js",
  "../../src/render3d/units.js", "../../src/render3d/monsterPlaceholders.js", "../../src/render3d/battle3d.js",
  "../../src/render3d/sceneWorld.js", "../../src/render3d/propPlaceholders.js", "../../src/render3d/world3d.js",
  "../../assets/models/hero_rig.js", "../../assets/models/tree_oak.js"].forEach(function (s) {
  ok(d215pg.indexOf('src="' + s + '"') >= 0, "d215 page: missing script tag " + s);
});
ok(d215pg.indexOf("spike only") >= 0 && d215pg.indexOf("style-sheet page (D89)") >= 0,
  "d215 page: missing the spike-only (D89) note");
ok(d215pg.indexOf("TextureLoader") === -1, "d215 page: no TextureLoader usage (file:// safe)");
["D215", "D219", "MonsterPlaceholders", "PropPlaceholders", "MP.make", "W3.buildScene", "Battle3D.layout",
  "tintVariant"].forEach(function (t) {
  ok(d215pg.indexOf(t) >= 0, "d215 page: must name / call " + t);
});
var d215blocks = d215pg.match(/<script>([\s\S]*?)<\/script>/g) || [];
var d215Inline = d215blocks.length ? d215blocks[d215blocks.length - 1].replace(/^<script>/, "").replace(/<\/script>$/, "") : null;
ok(!!d215Inline, "d215 page: inline script not found");
if (d215Inline) {
  var d215Host = { innerHTML: "", children: [], appendChild: function (c) { this.children.push(c); return c; } };
  var d215Doc = {
    createElement: function (tag) {
      var e = { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [],
        appendChild: function (c) { e.children.push(c); return c; } };
      return e;
    },
    getElementById: function () { return d215Host; }
  };
  var d215Threw = null;
  try {
    vm.runInNewContext(d215Inline, { window: global.window, document: d215Doc, console: console },
      { filename: "d215-placeholder-sample.html" });
  } catch (e) { d215Threw = e; }
  ok(!d215Threw, "d215 page threw without THREE: " + (d215Threw && d215Threw.message));
  ok(d215Host.innerHTML.indexOf("failed to load") >= 0, "d215 page: the no-THREE fallback message did not render");
}
ok(!!RD.MonsterPlaceholders && RD.MonsterPlaceholders.SHAPES.length === 6,
  "monsterPlaceholders: Render3D.MonsterPlaceholders must load headless with its 6 shapes (D215)");
ok(!!RD.PropPlaceholders && RD.PropPlaceholders.NAMES.length === 6 && typeof RD.PropPlaceholders.notch === "function",
  "propPlaceholders: Render3D.PropPlaceholders must load headless with its 6 names + notch() (D219)");
ok(RD.PropPlaceholders && RD.PropPlaceholders.shapeOf("node_oak") === "oak" && RD.PropPlaceholders.BLOBLESS.node_fishing === true,
  "propPlaceholders: node_oak maps to the oak shape and node_fishing is the blob-less one");

// ---- E35-L4 (D158 / D159 / D161): the 3D world scene builder + the world page --
var RDSW = RD.SceneWorld, RDW = RD.World3D;
ok(!!RDSW && typeof RDSW.build === "function" && typeof RDSW.anchors === "function",
  "sceneWorld: Render3D.SceneWorld did not load (E35-L4)");
ok(!!RDW && typeof RDW.buildScene === "function" && typeof RDW.lens === "function" && typeof RDW.outlineOptions === "function",
  "world3d: Render3D.World3D did not load (E35-L4)");
if (RDSW && RDW) {
  // the world builder reads the real maps + the hero tables (worldCanvas does
  // the same in the page); load them here for the headless run
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, "src/data/heroes.js"), "utf8"), { filename: "src/data/heroes.js" });
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, "src/data/worldMaps.js"), "utf8"), { filename: "src/data/worldMaps.js" });
  // D253 / D159: the world lens is 40° · 32 · 30° (E79 "Breathing Room") and the tilt-shift band is 12 %
  ok(RDW.PITCH_DEG === 40, "world3d: D253 pins the world pitch at 40 (was D158's 45), got " + RDW.PITCH_DEG);
  ok(RDProj.CAMERAS.worldDiorama.pitchDeg === 40, "projection: D253 pulls worldDiorama to pitch 40 (was 45), got " + RDProj.CAMERAS.worldDiorama.pitchDeg);
  var wl = RDW.lens();
  ok(wl.pitchDeg === 40 && wl.yawDeg === 0 && wl.fovDeg === 30 && wl.distance === 42,
    "world3d/D253: lens() must clone the locked worldDiorama (40 / 0 / 30 / 42), got " + JSON.stringify(wl));
  ok(RDW.farFor && RDW.farFor(RDProj.CAMERAS.worldDiorama) >= 102,
    "world3d/D253: farFor clears the 32 u lens + the sea apron, got " + (RDW.farFor ? RDW.farFor(RDProj.CAMERAS.worldDiorama) : "n/a"));
  ok(RDW.lens(52).pitchDeg === 52 && RDW.lens(45, { yawDeg: 30 }).yawDeg === 30 && RDW.lens(45, { distance: 44 }).distance === 44,
    "world3d: lens() overrides the pitch / yaw / distance for the A/B and the overview");
  ok(RDProj.CAMERAS.worldDiorama.pitchDeg === 40 && RDProj.CAMERAS.worldDiorama.yawDeg === 0,
    "world3d: lens() must never mutate the locked preset");
  // E79 (D253): the look-ahead + the soft ocean-edge clamp, exported pure helpers
  ok(RDW.AHEAD === 1.5 && RDW.SHORE && RDW.SHORE.reach === 6 && RDW.SHORE.give === 0.35,
    "world3d/D253: AHEAD 1.5 + SHORE { reach 6, give 0.35 } (the E79 lens wiring), got " + RDW.AHEAD + " / " + JSON.stringify(RDW.SHORE));
  ok(typeof RDW.softClampTarget === "function" && typeof RDW.frameHalf === "function" &&
    typeof RDW.frameDepth === "function" && typeof RDW.landBounds === "function",
    "world3d/D253: the clamp helpers must be exported (softClampTarget / frameHalf / frameDepth / landBounds)");
  var descSmoke = { cols: 4, rows: 4, tiles: [
    { tx: 0, ty: 0, kind: "water" }, { tx: 1, ty: 1, kind: "land" }, { tx: 3, ty: 3, kind: "land" }
  ] };
  var lbSmoke = RDW.landBounds(descSmoke);
  ok(lbSmoke && lbSmoke.minX === RDProj.tileCenter(1, 1, 4, 4)[0] && lbSmoke.maxX === RDProj.tileCenter(3, 3, 4, 4)[0],
    "world3d/D253: landBounds must read the non-water tile extremes, got " + JSON.stringify(lbSmoke));
  var clSmoke = RDW.lens(); clSmoke.target = [0, 0.4, 0];
  ok(RDW.frameHalf(clSmoke) > 5 && RDW.frameDepth(clSmoke).far > RDW.frameDepth(clSmoke).near,
    "world3d/D253: frameHalf / frameDepth must measure the real frame (" + RDW.frameHalf(clSmoke).toFixed(2) + " u half-width)");
  var clFar = RDW.softClampTarget([-999, 0.4, -999], clSmoke, descSmoke);
  ok(clFar[0] > -999, "world3d/D253: softClampTarget must pull a far-west target back toward the island");
  var clSouth = RDW.softClampTarget([0, 0.4, 999], clSmoke, descSmoke);
  ok(clSouth[2] < 999, "world3d/D253: softClampTarget must pull a far-south target back (the near edge is ground)");
  var clFarSheet = RDW.softClampTarget([-999, 0.4, -999], clSmoke, descSmoke, { far: true });
  ok(clFarSheet[2] > clFar[2], "world3d/D253: { far: true } restores the sheet's page-local reading (the top edge held too)");
  ok(RDW.TILT.top === 0.12 && RDW.TILT.bottom === 0.12 && RDW.TILT.radius > 0,
    "world3d: D159 tilt-shift must be top / bottom 12 %, got " + JSON.stringify(RDW.TILT));
  var oo = RDW.outlineOptions();
  ok(oo.perspective === true && oo.tiltShift && oo.tiltShift.top === 0.12 && oo.tiltShift.bottom === 0.12,
    "world3d: outlineOptions() must carry the D159 tilt-shift + perspective depth");
  ok(RDW.outlineOptions({ tilt: false }).tiltShift === undefined, "world3d: tilt:false must drop the tilt-shift (the sharp A/B)");
  var bo = RDW.blobOffsetFor();
  var wbs = RDProj.basis(RDProj.CAMERAS.worldDiorama);
  var boRight = bo.offsetX * wbs.right[0] + bo.offsetZ * wbs.right[2];
  ok(boRight > 0.12 && Math.sqrt(bo.offsetX * bo.offsetX + bo.offsetZ * bo.offsetZ) > 0.15,
    "world3d: blobOffsetFor must push the blob screen-right in the world lens's axes, got " + JSON.stringify(bo));
  ok(RDW.heroIdentity("kael") === "id_hood",
    "world3d: heroIdentity must read heroes.js (D128) — Kael is the hood, got " + RDW.heroIdentity("kael"));
  ok(RDW.heroGear("kael").weapon === "weapon_sword" && RDW.heroGear("kael").shield === "shield_round",
    "world3d: heroGear must read heroes.js — Kael carries sword + shield");
  var w3Threw = false;
  try { RDW.buildScene({}); } catch (e) { w3Threw = true; }
  ok(w3Threw, "world3d: buildScene without window.THREE must throw a clear error (headless path)");
  var tiltSrc = fs.readFileSync(path.join(ROOT, "src/render3d/materials.js"), "utf8");
  ok(tiltSrc.indexOf("uTop") >= 0 && tiltSrc.indexOf("TILT_FRAG") >= 0 && tiltSrc.indexOf("tiltShift") >= 0,
    "materials: createOutlinePass must carry the D159 tilt-shift pass");
}
if (RDSW && RDW) {
  // the real overworld map -> the scene description (D161 heights, gates, lights)
  var owMap = RPG.Data.OVERWORLD_MAP;
  var ow = RDSW.build(owMap);
  ok(ow.tiles.length === owMap.cols * owMap.rows, "sceneWorld: one tile per grid cell, got " + ow.tiles.length);
  ok(ow.baseY < -0.5, "sceneWorld: the terrain columns must start below the water (baseY), got " + ow.baseY);
  var hs = {};
  ow.tiles.forEach(function (t) { hs[t.kind] = t.height; });
  ok(hs.water === -0.55, "sceneWorld/D161: water recessed 0.55 u (F0044), got " + hs.water);
  ok(hs.highland === 0.3, "sceneWorld/D161: the highland pass plateau is +0.30 u, got " + hs.highland);
  var mountainTiles = ow.tiles.filter(function (t) { return t.kind === "mountain"; });
  var mountainHs = mountainTiles.map(function (t) { return t.height; });
  var seaCragTiles = mountainTiles.filter(function (t) { return t.seaCrag === true; });
  ok(seaCragTiles.length === 0,
    "sceneWorld/T0107 (Solid Ground): no mountain tile remains in the water, got " + seaCragTiles.length);
  ok(mountainHs.length > 0 && mountainHs.every(function (h) { return Math.abs(h - (RDSW.STEP.PLAIN)) < 1e-9; }),
    "sceneWorld/T0107 (Solid Ground): every mountain plinth sits at STEP.PLAIN, got " + JSON.stringify(mountainHs.slice(0, 6)));
  // T0109: the overworld has no `=` tile any more, so no `bridge` kind exists here (undefined is right)
  ok(hs.meadow === 0 && hs.road === 0 && hs.woods === 0 && hs.bridge === undefined,
    "sceneWorld/D161/T0109: the walkable plains stay at 0 (and the bridge-free overworld has no bridge tile kind)");
  var flat = RDSW.build(owMap, { steps: false });
  ok(flat.tiles.every(function (t) { return t.height === 0; }), "sceneWorld: { steps: false } must flatten every tile");
  ok(RDSW.heightAt(owMap, 0, 15) === -0.55 && RDSW.heightAt(owMap, 13, 8) === 0, "sceneWorld: heightAt reads the tile's level (T0229 Quaternius props mounted)");
  // D210 — the open sea apron: concentric bands under and around the island
  var seaB = RDSW.seaBands(ow);
  ok(seaB.length === 4, "sceneWorld/D210: the open-sea apron has 4 stepped bands, got " + seaB.length);
  ok(seaB.every(function (b) { return b.y < -0.35; }), "sceneWorld/D210: every apron band sits under the water tiles");
  ok(seaB.every(function (b, i) { return i === 0 || b.size > seaB[i - 1].size + 8; }), "sceneWorld/D210: the bands are strictly nested, inner -> outer");
  ok(seaB.every(function (b, i) { return i === 0 || b.y < seaB[i - 1].y; }), "sceneWorld/D210: each outer band drops a hair (depth order, no z-fight)");
  ok(seaB[0].size >= Math.max(ow.cols, ow.rows) + 12, "sceneWorld/D210: the first band clears the island by the 6-tile margin, got " + seaB[0].size);
  ok(seaB[seaB.length - 1].size >= 240, "sceneWorld/D210: the outer band reaches past the far plane, got " + seaB[seaB.length - 1].size);
  ok(/^#[0-9a-f]{6}$/.test(seaB[0].color) && seaB[0].color !== seaB[seaB.length - 1].color, "sceneWorld/D210: the bands step a palette mix toward the horizon tone");
  ok(/^#[0-9a-f]{6}$/.test(RDSW.skyColor(ow)) && RDSW.skyColor(ow) !== seaB[seaB.length - 1].color, "sceneWorld/D210: the backdrop sky is its own horizon tone (never the void)");
  ok(RDSW.skyColor({ areaType: "instance", cols: 10, rows: 10 }) !== RDSW.skyColor(ow), "sceneWorld/D210: an instance gets its own dark fog, not the open sea");
  var gates = ow.props.filter(function (p) { return p.kind === "gate"; });
  ok(gates.length === 3 && gates.map(function (g) { return g.glyph; }).sort().join("") === "DGV",
    "sceneWorld: the 3 overworld gates (V · G · D) must be cutout props, got " + gates.map(function (g) { return g.glyph; }).join(""));
  var vGate = gates.filter(function (g) { return g.glyph === "V"; })[0];
  // T0109: the grid centres on cols/rows, and the Elcid V block is the 3x2 rect (26-28, 18-19)
  // with a `mount` anchor — u 27 / v 18.5 -> x -8.5, z -9 (the 3 u x 2 u town_elcid footprint)
  ok(Math.abs(vGate.x + 8.5) < 1e-9 && Math.abs(vGate.z + 9) < 1e-9,
    "sceneWorld: the Elcid gate sits at the centred 3x2 portal anchor (-8.5, -9) on the exact 2x grid, got " + vGate.x + ", " + vGate.z);
  ok(Math.abs(vGate.width - 2.0833) < 0.01 && Math.abs(vGate.height - 2) < 0.01,
    "sceneWorld: gate V is 100 x 96 sprite px at K 1.5 / tile 32 = 2.08 x 2.0 u, got " + vGate.width + " x " + vGate.height);
  ok(vGate.texture === "gate_village_0" && vGate.altTexture === "gate_village_1" && /gate_village_0\.png$/.test(vGate.url),
    "sceneWorld: the gate cutout must carry both packed frames (D156), got " + vGate.texture + " / " + vGate.url);
  ok(ow.props.filter(function (p) { return p.kind === "rift"; }).length === 1, "sceneWorld: the Phenomenon Gate (rift) is an anchor prop");
  // E74/T52: the Watchtower building prop (cols 30-33, rows 12-13) joins the overworld scene + its 2 door pools
  var watchtower = ow.props.filter(function (p) { return p.kind === "building"; });
  ok(watchtower.length === 1 && watchtower[0].sign === "Watchtower" && watchtower[0].height === 2.4 &&
    watchtower[0].color === "stone" && watchtower[0].roof === "slate",
    "sceneWorld/E74: the Watchtower building prop (2.4 u · stone · slate roof) stands on the overworld, got " + JSON.stringify(watchtower[0] && { h: watchtower[0].height, c: watchtower[0].color, r: watchtower[0].roof }));
  ok(ow.lights.length === 8, "sceneWorld: V x2 + D x2 + G x1 + the rift pool + the Watchtower's 2 door pools = 8 lights, got " + ow.lights.length);
  ok(ow.labels.length === 4 && ow.labels[0].text === "Elcid Village", "sceneWorld: the 4 labels (3 gates + the rift) ride the props");
  ok(ow.hero.tx === 27 && ow.hero.ty === 20 && ow.hero.y === 0,
    "sceneWorld/T62/T0109: the hero spawns at (27, 20) on the 1-tile road column, got " + JSON.stringify(ow.hero));
  // the instances: the inn, its two door pools, the node + chest cutouts
  var elc = RDSW.build(RPG.Data.INSTANCES.instance_elcid);
  var inn = elc.props.filter(function (p) { return p.kind === "building"; })[0];
  ok(!!inn && inn.width === 6 && inn.depth === 5, "E81: the inn placeholder matches the 6 x 5 Walled Lamp Inn footprint");
  var elcNodes = elc.props.filter(function (p) { return p.kind === "node"; });
  ok(elcNodes.length === 28, "E81/T0089: Elcid's 28 node glyphs (24 oaks + 4 fishing spots) become cutout props, got " + elcNodes.length);
  ok(elcNodes.every(function (p) { return /^node_/.test(p.texture); }), "sceneWorld: the node cutouts use the shipped node_* PNGs");
  ok(elc.lights.length === 20 && elc.lights[0].color[0] === 245, "E81: the ten buildings' two warm door pools each = 20");
  var elcWall = elc.tiles.filter(function (t) { return t.kind === "wall"; })[0];
  ok(!!elcWall && elcWall.height === 0.6, "E81: the town wall tiles are raised blocks (+0.6 u)");
  var two = RDSW.build(RPG.Data.INSTANCES.instance_tower);
  ok(two.theme === "dungeon" && two.tiles[0].kind === "dungeonWall" && two.tiles[0].height === 0.9,
    "sceneWorld: the dungeon theme walls rise +0.9 u");
  ok(two.lights.length === 9, "sceneWorld: 6 pillar braziers + 3 crystal veins = 9 dungeon pools, got " + two.lights.length);
  var woodsDesc = RDSW.build(RPG.Data.INSTANCES.instance_woods, { openedChests: { chest_woods_west: true } });
  var chests = woodsDesc.props.filter(function (p) { return p.kind === "chest"; });
  ok(chests.length === 2 && chests[0].texture === "chest_open" && chests[1].texture === "chest_closed",
    "sceneWorld: an opened chest takes chest_open, the other stays closed");
  ok(/props\/node_oak\.png$/.test(elcNodes.filter(function (p) { return p.texture === "node_oak"; })[0].url),
    "sceneWorld: the prop urls point at the shipped assets/sprites/props PNGs");
  // E35-L4 layer B (D140): the first Blender prop batch is wired into the scene
  var canopies = ow.props.filter(function (p) { return p.kind === "canopy"; });
  ok(canopies.length > 0 && canopies.every(function (p) { return p.model === "tree_oak"; }),
    "sceneWorld: every woodland canopy carries model tree_oak (D140), got " + canopies.length + " canopies");
  ok(canopies.every(function (p) { return typeof p.meshScale === "number" && typeof p.rotY === "number" && typeof p.size === "number"; }),
    "sceneWorld: a canopy keeps its placeholder size / height (D129 fallback) plus a hashed meshScale + rotY");
  var boulders = ow.props.filter(function (p) { return p.kind === "boulder"; });
  ok(boulders.length > 0 && boulders.every(function (p) { return p.model === "rock_boulder"; }),
    "sceneWorld/T70: boulders scatter with model rock_boulder (highland at +0.30 u, mountain at their hash height), got " + boulders.length);
  var pillars = two.props.filter(function (p) { return p.kind === "pillar"; });
  ok(pillars.length === 6 && pillars.every(function (p) { return p.model === "pillar_stone" && p.height === 1.7; }),
    "sceneWorld: the 6 dungeon pillars carry model pillar_stone (height 1.7), got " + pillars.length);
  ok(RDW.PROP_TINT_KEYS.bark === "grip" && RDW.PROP_TINT_KEYS.rock === "highland" && RDW.PROP_TINT_KEYS.stone_dark === "stoneDark",
    "world3d: the prop mesh tint slots must map to palette entries");
  // E69 (D226): bridge_span joins the Blender prop batch — the 1 x 1 stone
  // span that replaces the `=` placeholder boxes under the polish flag
  [
    "tree_oak",
    "tree_pine_tall",
    "tree_willow",
    "tree_birch",
    "tree_dead_twisted",
    "plant_fern_cluster",
    "plant_reeds",
    "plant_bramble",
    "plant_wildflowers",
    "plant_tall_grass",
    "critter_rabbit",
    "critter_squirrel",
    "critter_frog",
    "critter_butterfly"
  ].forEach(function (n) {
    ok(fs.existsSync(path.join(ROOT, "assets", "models", n + ".glb")) && fs.existsSync(path.join(ROOT, "assets", "models", n + ".js")),
      "models: assets/models/" + n + ".glb + .js must ship (D140 / D125)");
    ok(fs.existsSync(path.join(ROOT, "scripts", "blender", n + ".py")),
      "models: scripts/blender/" + n + ".py is missing (D140 — every mesh comes from a Blender script)");
  });

  // F0016/F0017: biome-pack and critters mount through the same deterministic anchors as
  // the existing tree/bush lanes. every planted edge tree and bush carries a model
  // from the F0016 biome pack.
  var biomeKinds = ["edge_tree", "plain_bush"];
  var biomePlanted = ow.props.filter(function (p) { return biomeKinds.indexOf(p.kind) >= 0 && p.model; });
  ok(biomePlanted.every(function (p) {
    return ["tree_pine_tall", "tree_willow", "tree_birch", "tree_dead_twisted", "plant_fern_cluster",
            "plant_reeds", "plant_bramble", "plant_wildflowers", "plant_tall_grass"]
           .indexOf(p.model) >= 0;
  }), "sceneWorld/F0016: every planted edge tree, bush and grass carries a biome-pack model");
}

// ---- E74 "The Nine Blocks" style sheet (D89 · D238 · D242 · D243 · D249):
//      docs/samples/e74-nine-blocks-sample.html — the page loads the real
//      worldMaps.js + mapUI.js + encounterScaling.js; the dry run below builds all
//      six bands from the shipped grid (nothing is wired — the gate is still at (13, 0)).
var e74pg = fs.readFileSync(path.join(ROOT, "docs", "samples", "e74-nine-blocks-sample.html"), "utf8");
["../../src/data/worldMaps.js", "../../src/ui/mapUI.js", "../../src/engine/encounterScaling.js"].forEach(function (s) {
  ok(e74pg.indexOf('src="' + s + '"') >= 0, "e74 page: missing script tag " + s);
});
ok(e74pg.indexOf("spike only") >= 0 && e74pg.indexOf("style-sheet page (D89)") >= 0,
  "e74 page: missing the spike-only (D89) note");
ok(e74pg.indexOf("fetch(") === -1 && e74pg.indexOf("TextureLoader") === -1,
  "e74 page: no fetch() / TextureLoader usage (file:// safe)");
["MapUI.buildModel", "MapUI.drawMap", "MapUI.paletteFor"].forEach(function (t) {
  ok(e74pg.indexOf(t) >= 0, "e74 page: must call the real map module (" + t + ")");
});
["D238", "D242", "D243", "D249", "socketType", "targetRef", "nodeId", "GATE_OPTIONS", "TOWER_FLANKS"].forEach(function (t) {
  ok(e74pg.indexOf(t) >= 0, "e74 page: must name " + t);
});
var e74Inline = e74pg.match(/<script>([\s\S]*?)<\/script>/);
ok(!!e74Inline, "e74 page: inline script not found");
if (e74Inline) {
  // 1) no modules -> the friendly fallback (never a throw, never a blank page)
  var e74Host0 = { innerHTML: "", children: [], appendChild: function (c) { this.children.push(c); return c; } };
  var e74Doc0 = {
    createElement: function (tag) {
      return { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [],
        appendChild: function (c) { return c; } };
    },
    getElementById: function () { return e74Host0; }
  };
  var e74Threw0 = null;
  try {
    vm.runInNewContext(e74Inline[1], { window: {}, document: e74Doc0, console: console },
      { filename: "e74-nine-blocks-sample.html (no modules)" });
  } catch (e) { e74Threw0 = e; }
  ok(!e74Threw0, "e74 page threw without the map modules: " + (e74Threw0 && e74Threw0.message));
  ok(e74Host0.innerHTML.indexOf("failed to load") >= 0, "e74 page: the no-modules fallback message did not render");
  // 2) the real modules + a stub canvas -> all six bands build from the shipped grid
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, "src/ui/mapUI.js"), "utf8"), { filename: "src/ui/mapUI.js" });
  var e74Ctx = function () {
    return {
      fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, font: "", textAlign: "left", textBaseline: "alphabetic",
      fillRect: function () {}, strokeRect: function () {}, beginPath: function () {}, moveTo: function () {},
      lineTo: function () {}, closePath: function () {}, fill: function () {}, stroke: function () {},
      save: function () {}, restore: function () {}, fillText: function () {},
      measureText: function (t) { return { width: String(t).length * 6 }; }, setLineDash: function () {}
    };
  };
  var e74El = function (tag) {
    return { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [],
      appendChild: function (c) { this.children.push(c); return c; },
      addEventListener: function () {}, setAttribute: function () {} };
  };
  var e74Hosts = {};
  ["bands", "status", "controls", "qstring"].forEach(function (id) { e74Hosts[id] = e74El("div"); });
  var e74Doc = {
    createElement: function (tag) {
      if (tag === "canvas") {
        var c = e74El("canvas"); c.width = 0; c.height = 0;
        var ctx = e74Ctx();
        c.getContext = function () { return ctx; };
        return c;
      }
      return e74El(tag);
    },
    getElementById: function (id) { return e74Hosts[id] || null; }
  };
  var e74Threw = null;
  try {
    vm.runInNewContext(e74Inline[1], { window: global.window, document: e74Doc, console: console },
      { filename: "e74-nine-blocks-sample.html" });
  } catch (e) { e74Threw = e; }
  ok(!e74Threw, "e74 page threw with the real map modules: " + (e74Threw && e74Threw.message));
  ok(e74Hosts.bands.children.length === 6, "e74 page: all six bands must build, got " + e74Hosts.bands.children.length);
  var e74Text = JSON.stringify(e74Hosts.bands.children) + e74Hosts.status.textContent;
  ok(e74Text.indexOf("Two tiles up") >= 0 && e74Text.indexOf("13–14, 6") >= 0,
    "e74 page: the default pick is option B on the road row 6");
  ok(e74Text.indexOf("socketType") >= 0 && e74Text.indexOf("vestibule_north") >= 0,
    "e74 page: the seam socket record must render");
  ok(e74Text.indexOf("failed to load") === -1, "e74 page: the real run must not show the fallback");
}

// ---- E79 "Breathing Room" camera-lens sheet (D89 · D253 · D158 · D210):
//      docs/samples/e79-breathing-room.html — the page loads the real render3d
//      modules and draws today's 45° · 26 · 30° lens beside the 40° · 32 · 30°
//      pick on the real 36 × 28 island; nothing is wired.
var e79pg = fs.readFileSync(path.join(ROOT, "docs", "samples", "e79-breathing-room.html"), "utf8");
["../../vendor/three.min.js", "../../src/render3d/palette.js", "../../src/render3d/projection.js",
  "../../src/render3d/materials.js", "../../src/render3d/textures.js", "../../src/render3d/billboards.js",
  "../../src/render3d/modelRegistry.js", "../../src/render3d/units.js", "../../src/render3d/sceneWorld.js",
  "../../src/render3d/waterMesh.js", "../../src/render3d/world3d.js", "../../src/data/worldMaps.js",
  "../../assets/models/hero_rig.js"].forEach(function (s) {
  ok(e79pg.indexOf('src="' + s + '"') >= 0, "e79 page: missing script tag " + s);
});
ok(e79pg.indexOf("spike only") >= 0 && e79pg.indexOf("style-sheet page (D89)") >= 0,
  "e79 page: missing the spike-only (D89) note");
ok(e79pg.indexOf("fetch(") === -1 && e79pg.indexOf("TextureLoader") === -1,
  "e79 page: no fetch() / TextureLoader usage (file:// safe)");
["SW.build", "W3.buildScene", "BB.loadTexture", "W3.lens", "Pj.snapTarget", "W3.farFor"].forEach(function (t) {
  ok(e79pg.indexOf(t) >= 0, "e79 page: must call the real modules (" + t + ")");
});
["D158", "D210", "D227", "D253", "D254", "D258", "D89", "TODAY", "PICK", "FOV_ROW",
  "softClampTarget", "waterShare"].forEach(function (t) {
  ok(e79pg.indexOf(t) >= 0, "e79 page: must name " + t);
});
ok(e79pg.indexOf("{ pitch: 45, distance: 26, fov: 30 }") >= 0 && e79pg.indexOf("{ pitch: 40, distance: 32, fov: 30 }") >= 0,
  "e79 page: the TODAY / PICK lens numbers must be the shipped 45/26/30 and the D253 pick 40/32/30");
ok(e79pg.indexOf("[30, 42, 50]") >= 0, "e79 page: the fov row must be 30 / 42 / 50");
ok(e79pg.indexOf("SHORE_REACH = 6") >= 0 && e79pg.indexOf("SHORE_GIVE = 0.35") >= 0,
  "e79 page: the soft ocean-edge clamp must be 6 tiles of reach + 35 % give");
if (RDProj) {
  var wd79 = RDProj.CAMERAS.worldDiorama;
  // the sheet is the sign-off record: its TODAY column is the OLD lens (45 / 26 / 30),
  // and the shipped worldDiorama is now the D253 pick it recommended (40 / 42 / 30)
  ok(e79pg.indexOf("var TODAY = { pitch: 45, distance: 26, fov: 30 }") >= 0,
    "e79 page: the sheet's TODAY column stays the old lens (45 / 26 / 30) as the record");
  ok(wd79.pitchDeg === 40 && wd79.distance === 42 && wd79.fovDeg === 30 && wd79.yawDeg === 0,
    "e79 page: the shipped worldDiorama is the D253 pick (40 / 42 / 30 / yaw 0) — the E79 lens wiring");
  ok(RDProj.WORLD_HERO_SCALE === 1.15, "e79 page: the world hero scale is now 1.15 (overworld scale)");
  ok(RDProj.TOWN_HERO_SCALE === 1.7, "e79 page: the town/instance hero scale is 1.7");
}
var e79Inline = e79pg.match(/<script>([\s\S]*?)<\/script>/);
ok(!!e79Inline, "e79 page: inline script not found");
if (e79Inline) {
  var e79Host = { innerHTML: "", children: [], appendChild: function (c) { this.children.push(c); return c; } };
  var e79Doc = {
    createElement: function (tag) {
      return { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [],
        appendChild: function (c) { return c; } };
    },
    getElementById: function () { return e79Host; }
  };
  var e79Threw = null;
  try {
    vm.runInNewContext(e79Inline[1], { window: {}, document: e79Doc, console: console },
      { filename: "e79-breathing-room.html (no modules)" });
  } catch (e) { e79Threw = e; }
  ok(!e79Threw, "e79 page threw without THREE: " + (e79Threw && e79Threw.message));
  ok(e79Host.innerHTML.indexOf("failed to load") >= 0, "e79 page: the no-three fallback message did not render");
}

// ---- E77 "Faction Looks" shared sheet (D89 · D252 answered 2026-12-19):
//      docs/samples/e77-faction-looks-sample.html — the four faction palettes
//      (docs/ASSET_BIBLE.md §14.13) as swatch pads at the locked 45° world
//      camera; nothing wired.
var e77pg = fs.readFileSync(path.join(ROOT, "docs", "samples", "e77-faction-looks-sample.html"), "utf8");
["../../vendor/three.min.js", "../../src/render3d/palette.js", "../../src/render3d/projection.js",
  "../../src/render3d/materials.js", "../../src/render3d/sceneWorld.js",
  "../../src/render3d/waterMesh.js", "../../src/render3d/world3d.js"].forEach(function (s) {
  ok(e77pg.indexOf('src="' + s + '"') >= 0, "e77 page: missing script tag " + s);
});
ok(e77pg.indexOf("spike only") >= 0 && e77pg.indexOf("style-sheet page (D89)") >= 0,
  "e77 page: missing the spike-only (D89) note");
ok(e77pg.indexOf("fetch(") === -1 && e77pg.indexOf("TextureLoader") === -1,
  "e77 page: no fetch() / TextureLoader usage (file:// safe)");
["padDesc", "shootPad", "W3.buildScene", "W3.lens", "Pj.tileCenter", "FACTIONS", "GUARDRAIL"].forEach(function (t) {
  ok(e77pg.indexOf(t) >= 0, "e77 page: must use " + t);
});
["D252", "D89", "D158", "D210", "D244", "§14.13", "§14.11"].forEach(function (t) {
  ok(e77pg.indexOf(t) >= 0, "e77 page: must name " + t);
});
["choir", "foundry", "warden", "wildgrove"].forEach(function (id) {
  ok(e77pg.indexOf('id: "' + id + '"') >= 0, "e77 page: must carry the faction " + id);
});
// every faction hex on the page must also be in the Asset Bible §14.13 (same colours)
var abb77 = fs.readFileSync(path.join(ROOT, "docs", "3D_BIBLE.md"), "utf8");
["#E5DAC3", "#C6B79B", "#C9A24B", "#D4AF37", "#4A1F5C", "#321542", "#FFB84D", "#160E1F",
  "#2A2623", "#3E3834", "#1E2022", "#B08D57", "#D8D0BE", "#E5A93B", "#121417",
  "#3A4147", "#535C63", "#231F1D", "#9E824C", "#C2BCA8", "#F29F3D", "#2A3F47", "#4D666E",
  "#D4C3A3", "#B89F7D", "#3B7A6F", "#28544D", "#7A5238", "#C8D94E", "#E09F3E", "#261B18"
].forEach(function (h) {
  ok(e77pg.indexOf(h) >= 0, "e77 page: missing the faction hex " + h);
  ok(abb77.indexOf(h) >= 0, "e77 page: the Asset Bible §14.13 must carry the same hex " + h);
});
ok(abb77.indexOf("14.13 Faction Looks") >= 0, "e77 page: docs/ASSET_BIBLE.md must carry §14.13");
["crimson", "lacquer", "obsidian", "alabaster", "cobalt", "sun-scorched", "primal timber", "void-chalk"].forEach(function (t) {
  ok(e77pg.indexOf(t) >= 0 && abb77.indexOf(t) >= 0, "e77 page + bible: the guardrail must name " + t);
});
// nothing wired: no faction hex lives in the shipped palette
var pal77 = fs.readFileSync(path.join(ROOT, "src", "render3d", "palette.js"), "utf8");
["#E5DAC3", "#C9A24B", "#3B7A6F", "#F29F3D", "#E5A93B"].forEach(function (h) {
  ok(pal77.toUpperCase().indexOf(h) === -1, "e77 page: the faction hex " + h + " must NOT be in palette.js yet (nothing wired)");
});
var e77Inline = e77pg.match(/<script>([\s\S]*?)<\/script>/);
ok(!!e77Inline, "e77 page: inline script not found");
if (e77Inline) {
  var e77Host = { innerHTML: "", children: [], appendChild: function (c) { this.children.push(c); return c; } };
  var e77Doc = {
    createElement: function (tag) {
      return { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [],
        appendChild: function (c) { return c; } };
    },
    getElementById: function () { return e77Host; }
  };
  var e77Threw = null;
  try {
    vm.runInNewContext(e77Inline[1], { window: {}, document: e77Doc, console: console },
      { filename: "e77-faction-looks-sample.html (no modules)" });
  } catch (e) { e77Threw = e; }
  ok(!e77Threw, "e77 page threw without THREE: " + (e77Threw && e77Threw.message));
  ok(e77Host.innerHTML.indexOf("failed to load") >= 0, "e77 page: the no-three fallback message did not render");
}

// ---- E72 "Diegetic Motion" batch 2 style sheet (D89 · D236 · D220 · D264 open):
//      docs/samples/e72-diegetic-motion-sample.html — the page loads the real
//      render3d modules + the real OVERWORLD_MAP and draws the framing + drift
//      proposals (the ridge band + dead pines, the road caps + signposts, the
//      skyline anchors, the streak overlay) at the shipped D253 lens; nothing wired.
var e72pg = fs.readFileSync(path.join(ROOT, "docs", "samples", "e72-diegetic-motion-sample.html"), "utf8");
["../../vendor/three.min.js", "../../src/render3d/palette.js", "../../src/render3d/projection.js",
  "../../src/render3d/materials.js", "../../src/render3d/sceneWorld.js", "../../src/render3d/waterMesh.js",
  "../../src/render3d/worldMotion.js", "../../src/render3d/world3d.js", "../../src/data/worldMaps.js"].forEach(function (s) {
  ok(e72pg.indexOf('src="' + s + '"') >= 0, "e72 page: missing script tag " + s);
});
ok(e72pg.indexOf("spike only") >= 0 && e72pg.indexOf("style-sheet page (D89)") >= 0,
  "e72 page: missing the spike-only (D89) note");
ok(e72pg.indexOf("fetch(") === -1 && e72pg.indexOf("TextureLoader") === -1,
  "e72 page: no fetch() / TextureLoader usage (file:// safe)");
["SW.build", "W3.buildScene", "W3.lens", "W3.softClampTarget", "W3.outlineOptions", "Pj.tileCenter",
  "rimColumns", "roadCaps", "roadShoulders", "applyRidge", "applyCaps", "applyAnchors",
  "drawPines", "drawSignposts", "drawDrift", "RIDGE", "CAPS", "SIGNPOSTS", "ANCHORS", "DRIFT", "FOG_DRIFT"].forEach(function (t) {
  ok(e72pg.indexOf(t) >= 0, "e72 page: must use " + t);
});
["D236", "D89", "D220", "D218", "D122", "D140", "D253", "D264", "§14.15"].forEach(function (t) {
  ok(e72pg.indexOf(t) >= 0, "e72 page: must name " + t);
});
ok(e72pg.indexOf("RIDGE = { depth: 2, rimRow: 3, near: 0.40, far: 0.68, step: 0.42, lift: 0.22, pines: 8 }") >= 0,
  "e72 page: the ridge band constants must be the sheet's own (depth 2 · rimRow 3 · near 0.40 · far 0.68 · 8 pines)");
ok(e72pg.indexOf("SIGNPOSTS = [[18, 13], [17, 25]]") >= 0,
  "e72 page: the signposts must stand on the two forks (18, 13) and (17, 25)");
ok(e72pg.indexOf("SHIPPED = { pitch: 40, distance: 32, fov: 30 }") >= 0 &&
  e72pg.indexOf("W3.softClampTarget(focusTarget(desc, tile[0], tile[1], W3.AHEAD), preset, desc)") >= 0,
  "e72 page: every frame uses the shipped D253 lens (40 / 42 / 30) + AHEAD + the soft clamp");
ok(RDProj && RDProj.CAMERAS.worldDiorama.distance === 42 && RDProj.CAMERAS.worldDiorama.fovDeg === 30 &&
  RDProj.CAMERAS.worldDiorama.pitchDeg === 40,
  "e72 page: the shipped worldDiorama is still the D253 lens the sheet renders (40 / 42 / 30)");
// the batch-2 spec sits in the Asset Bible §14.15, with the same numbers
var abb72 = fs.readFileSync(path.join(ROOT, "docs", "3D_BIBLE.md"), "utf8");
ok(abb72.indexOf("14.15 Diegetic Motion — batch 2") >= 0, "e72 page: docs/ASSET_BIBLE.md must carry §14.15 (the batch-2 spec)");
["**24** north-rim columns", "**7** road tiles", "**67** ground tiles", "**26** pale dashes", "`(29, 10)`", "`(14, 20)`",
  "RIDGE { depth: 2, rimRow: 3, near: 0.40, far: 0.68, step: 0.42, lift: 0.22 }", "FOG_DRIFT"].forEach(function (t) {
  ok(abb72.indexOf(t) >= 0, "e72 page: ASSET_BIBLE §14.15 must carry " + t);
});
// E72 batch 2 was wired in v0.8.25-alpha.001 after D264 was signed off (2026-12-19):
// the constants + transforms now live in worldMotion.js (smoke block G31 proves them);
// the fog-tint alternative (FOG_DRIFT) was NOT taken — the streak overlay ships instead
var wm72 = fs.readFileSync(path.join(ROOT, "src", "render3d", "worldMotion.js"), "utf8");
["RIDGE", "CAPS", "ANCHORS", "DRIFT", "applyRidge", "applyCaps", "applyAnchors", "dress", "pineModels"].forEach(function (t) {
  ok(wm72.indexOf(t) !== -1, "e72 page: " + t + " is in worldMotion.js (batch 2 wired — SIGNPOSTS removed by T45)");
});
ok(wm72.indexOf("FOG_DRIFT") === -1, "e72 page: the fog-tint alternative (FOG_DRIFT) was not taken");
var e72Inline = e72pg.match(/<script>([\s\S]*?)<\/script>/);
ok(!!e72Inline, "e72 page: inline script not found");
if (e72Inline) {
  var e72Host = { innerHTML: "", children: [], appendChild: function (c) { this.children.push(c); return c; } };
  var e72Doc = {
    createElement: function (tag) {
      return { tagName: tag, className: "", style: {}, textContent: "", innerHTML: "", children: [],
        appendChild: function (c) { return c; } };
    },
    getElementById: function () { return e72Host; }
  };
  var e72Threw = null;
  try {
    vm.runInNewContext(e72Inline[1], { window: {}, document: e72Doc, console: console },
      { filename: "e72-diegetic-motion-sample.html (no modules)" });
  } catch (e) { e72Threw = e; }
  ok(!e72Threw, "e72 page threw without THREE: " + (e72Threw && e72Threw.message));
  ok(e72Host.innerHTML.indexOf("failed to load") >= 0, "e72 page: the no-three fallback message did not render");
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
