#!/usr/bin/env node
"use strict";

// scripts/embed-textures.js (E35-L3 bug 2, D156) — the embedded battle pictures.
//
//   node scripts/embed-textures.js            write assets/textures/<name>.js
//   node scripts/embed-textures.js --check    exit 1 when a file is stale
//
// Over file:// an <img src="assets/sprites/…png"> cannot be uploaded as a WebGL
// texture (the upload throws SecurityError — the image taints the texture), so
// every picture the 3D battle pass draws ships as an embedded data file, the
// same route the 3D models take (D125): one classic <script> per picture that
// registers its PNG bytes as base64 with RPG.Render3D.TextureStore.
//
// The picture list is DERIVED from src/render/spriteAssets.js (MONSTER_KEYS +
// MONSTER_BACKS backs + the 3 BACKDROPS + E35-L4's worldTextures(): the 3 gates
// x 2 frames + the 6 instance props) — the one source of truth the game also
// reads, so the pack set can never drift from the sprites on disk.
//
// The plain-Image path stays as the fallback (a dev server / http://): a name
// that is not packed simply resolves to null and the caller loads the PNG.

var fs = require("fs");
var path = require("path");
var vm = require("vm");

var root = path.resolve(__dirname, "..");
var OUT_DIR = "assets/textures";

function spriteAssets() {
  var sb = { window: {} };
  sb.window = sb;
  vm.runInNewContext(fs.readFileSync(path.join(root, "src/render/spriteAssets.js"), "utf8"), sb);
  return sb.RPG.Render.SpriteAssets;
}

// every picture the 3D battle pass draws: [{ name, png: "assets/sprites/…png" }]
function manifest() {
  var SA = spriteAssets();
  var list = [];
  (SA.MONSTER_KEYS || []).forEach(function (k) {
    list.push({ name: k, png: SA.monsterUrl(k) });          // the front cutout
  });
  (SA.MONSTER_BACKS || []).forEach(function (k) {
    list.push({ name: k + "_back", png: SA.monsterUrl(k, "back") }); // the companion back
  });
  Object.keys(SA.BACKDROPS || {}).sort().forEach(function (theme) {
    list.push({ name: SA.BACKDROPS[theme], png: SA.backdropUrl(theme) }); // the arena plate
  });
  // E35-L4: the world pass — the 3 overworld gates (2 frames each) + the 6
  // instance props (nodes O/C/X/F + the 2 chest states), same D156 route
  (typeof SA.worldTextures === "function" ? SA.worldTextures() : []).forEach(function (e) {
    list.push({ name: e.name, png: e.png });
  });
  // Ticket 33 Batch 2: the 4 seamless tileable surface textures (512x512),
  // same D156 embedded route — name = file stem, png = assets/surfaces/<stem>.png
  Object.keys(SA.SURFACES || {}).sort().forEach(function (k) {
    list.push({ name: path.basename(SA.SURFACES[k], ".png"), png: SA.SURFACES[k] });
  });
  return list;
}

// PNG width / height straight out of the IHDR chunk (bytes 16..24, big-endian)
function pngSize(buf) {
  if (buf.length < 24 || buf.toString("latin1", 1, 4) !== "PNG") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function fileFor(name) { return OUT_DIR + "/" + name + ".js"; }

function emit(entry, b64) {
  return [
    "// GENERATED FILE — do not edit by hand (E35-L3, D156).",
    "// Source: " + entry.png + " (" + entry.bytes + " bytes, " + entry.width + "x" + entry.height + " px)",
    "// Rebuild: node scripts/embed-textures.js",
    "// Over file:// an <img> cannot become a WebGL texture: the bytes ride as base64,",
    "// TextureStore injects this file as a classic <script> and hands the plain",
    "// Image path a data: URL — no fetch(), no server, still opens by double-click.",
    "(function (RPG) {",
    "  RPG.Render3D = RPG.Render3D || {};",
    "  var R = RPG.Render3D.TextureStore = RPG.Render3D.TextureStore || {};",
    "  var entry = {",
    "    name: \"" + entry.name + "\",",
    "    source: \"" + entry.png + "\",",
    "    bytes: " + entry.bytes + ",",
    "    width: " + entry.width + ", height: " + entry.height + ",",
    "    data: \"" + b64 + "\"",
    "  };",
    "  if (typeof R.register === \"function\") R.register(\"" + entry.name + "\", entry);",
    "  else (R.__pending = R.__pending || []).push([\"" + entry.name + "\", entry]);",
    "})((window.RPG = window.RPG || {}));",
    ""
  ].join("\n");
}

// one picture → { name, png, bytes, width, height, text }
function build(entry) {
  var buf = fs.readFileSync(path.join(root, entry.png));
  var size = pngSize(buf);
  if (!size) throw new Error(entry.png + " is not a PNG (no IHDR)");
  var full = { name: entry.name, png: entry.png, bytes: buf.length, width: size.width, height: size.height };
  full.text = emit(full, buf.toString("base64"));
  return full;
}

function check() {
  var stale = [];
  var list = manifest().map(build);
  list.forEach(function (p) {
    var out = path.join(root, fileFor(p.name));
    if (!fs.existsSync(out) || fs.readFileSync(out, "utf8") !== p.text) stale.push(p.name);
  });
  return { upToDate: stale.length === 0, stale: stale, count: list.length };
}

function writeAll() {
  var dir = path.join(root, OUT_DIR);
  fs.mkdirSync(dir, { recursive: true });
  var list = manifest().map(build);
  list.forEach(function (p) { fs.writeFileSync(path.join(root, fileFor(p.name)), p.text, "utf8"); });
  return list;
}

module.exports = { OUT_DIR: OUT_DIR, manifest: manifest, pngSize: pngSize, fileFor: fileFor, build: build, check: check, writeAll: writeAll };

if (require.main === module) {
  if (process.argv.indexOf("--check") !== -1) {
    var c = check();
    if (!c.upToDate) {
      console.error("[embed-textures] STALE: " + c.stale.join(", ") + " — run node scripts/embed-textures.js");
      process.exit(1);
    }
    console.log("[embed-textures] OK — " + c.count + " embedded pictures up to date");
  } else {
    var list = writeAll();
    console.log("[embed-textures] wrote " + list.length + " pictures to " + OUT_DIR + "/ (" +
      list.map(function (p) { return p.name + " " + p.bytes + "B"; }).join(", ") + ")");
  }
}
