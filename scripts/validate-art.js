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
  "src/render3d/modelRegistry.js"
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
  ok(RDProj.WORLD_HERO_SCALE === 1.3, "projection: WORLD_HERO_SCALE must be 1.3 (D136), got " + RDProj.WORLD_HERO_SCALE);
  // D136: the numbers the style-sheet band prints — 1 tile ~21.6 buffer px wide,
  // the world hero (1.55 u x 1.3) ~25 buffer px tall, ~13 tile rows in view
  var wTile = Math.abs(RDProj.project([0.5, 0, 0], cw).x - RDProj.project([0, 0, 0], cw).x) * 2;
  ok(Math.abs(wTile - 21.6) < 0.1, "projection: a 1-unit world tile must be ~21.6 buffer px wide, got " + wTile.toFixed(2));
  var wHero = RDProj.project([0, 0, 0], cw).y - RDProj.project([0, 1.55 * RDProj.WORLD_HERO_SCALE, 0], cw).y;
  ok(wHero > 24 && wHero < 26, "projection: the world hero must read ~25 buffer px tall (D136), got " + wHero.toFixed(2));
  var wVisRows = cw.viewHeight / Math.sin(cw.pitchDeg * Math.PI / 180);
  ok(wVisRows > 12 && wVisRows < 14, "projection: the world view must show ~13 tile rows, got " + wVisRows.toFixed(1));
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
  // D145 / D146: the battle diorama sits BEHIND the hero line on the low shoulder
  // lens (yaw -18 · pitch 17 · fov 38); the world diorama stays +30
  [["battleDiorama", -18, 17, 38], ["worldDiorama", 30, 52, 30]].forEach(function (row) {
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
      ok(clipNames === "attack,cast,hit,idle,walk",
        "hero_rig: clips must be the 5 rig clips idle · walk · attack · cast · hit, got " + clipNames);
      ok(hInfo.clips.every(function (c) { return c.interpolation === "STEP"; }),
        "hero_rig: every clip must be STEP-interpolated (bible 14.5)");
      var durOf = {};
      hInfo.clips.forEach(function (c) { durOf[c.name] = c.duration; });
      ok(Math.abs(durOf.idle - 1.0) < 0.011 && Math.abs(durOf.walk - 0.6) < 0.011 && Math.abs(durOf.attack - 0.48) < 0.011 &&
        Math.abs(durOf.cast - 0.56) < 0.011 && Math.abs(durOf.hit - 0.3) < 0.011,
        "hero_rig: clip durations are off (idle 1.00 · walk 0.60 · attack 0.48 · cast 0.56 · hit 0.30 s), got " + JSON.stringify(durOf));
      // D125: the embedded .js is CURRENT — the converter reproduces it byte-for-byte
      var conv3d = require(path.join(ROOT, "scripts", "convert-3d-model.js"));
      var chk3d = conv3d.convert("assets/models/hero_rig.glb", { check: true });
      ok(chk3d.upToDate, "hero_rig.js is STALE — rerun node scripts/convert-3d-model.js assets/models/hero_rig.glb");
    }
  }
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

console.log("Art samples (" + samples.length + "):");
console.log(rows.join("\n"));
console.log("Ink-outline passes: " + ink + "   canvases created: " + ALL.length);
console.log("LABEL_TOPS: " + JSON.stringify(LS.LABEL_TOPS) + "  (old 43 / 39 / 34)");

if (failures.length) {
  console.error("\nFAIL:\n  - " + failures.join("\n  - "));
  process.exit(1);
}
console.log("\nPASS — " + samples.length + " sprites validated");
