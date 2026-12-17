#!/usr/bin/env node
"use strict";

// =========================================================================
// 3D MODEL CONVERTER (E35, D125) — assets/models/<name>.glb -> assets/models/<name>.js
//
// The .glb stays the Blender source (authored by scripts/blender/<name>.py,
// D140); this zero-dependency Node script emits the EMBEDDED classic script
// the page loads: the glTF bytes as a base64 string + one registration call.
// `file://` blocks fetch(), so the loader injects a classic <script> and the
// registry decodes the base64 with atob() -> ArrayBuffer -> GLTFLoader.parse()
// (src/render3d/modelRegistry.js). The standalone build inlines the same file.
//
// Also reads the GLB's JSON chunk (no deps — a 12-byte header + one chunk) so
// the embedded registration carries the stats the renderer + the smoke tests
// want: joints, tris, mesh / material names, clip names + durations.
//
// Run:
//   node scripts/convert-3d-model.js assets/models/hero_rig.glb
//   node scripts/convert-3d-model.js hero_rig
//   node scripts/convert-3d-model.js --check            (no write; smoke-test G1)
// =========================================================================

var fs = require("fs");
var path = require("path");

var ROOT = path.join(__dirname, "..");
var MODEL_DIR = path.join(ROOT, "assets", "models");

var GLB_MAGIC = 0x46546c67;   // "glTF" little-endian
var CHUNK_JSON = 0x4e4f534a;  // "JSON" little-endian

// --- the GLB container -----------------------------------------------------
function glbJson(buf) {
  if (buf.length < 20 || buf.readUInt32LE(0) !== GLB_MAGIC) {
    throw new Error("not a GLB: bad magic (expected glTF) — " + buf.length + " bytes");
  }
  var version = buf.readUInt32LE(4);
  if (version !== 2) throw new Error("GLB container version must be 2, got " + version);
  var chunkLen = buf.readUInt32LE(12);
  var chunkType = buf.readUInt32LE(16);
  if (chunkType !== CHUNK_JSON) throw new Error("the first GLB chunk must be JSON");
  return JSON.parse(buf.toString("utf8", 20, 20 + chunkLen));
}

// --- the stats the registry + the smoke tests read -------------------------
function readStats(json) {
  var accessors = json.accessors || [];
  var prims = [];
  (json.meshes || []).forEach(function (m) { (m.primitives || []).forEach(function (p) { prims.push(p); }); });
  var tris = 0;
  prims.forEach(function (p) {
    var count = p.indices !== undefined
      ? (accessors[p.indices] || { count: 0 }).count
      : (accessors[p.attributes && p.attributes.POSITION] || { count: 0 }).count;
    tris += Math.round(count / 3);
  });
  var joints = 0;
  (json.skins || []).forEach(function (s) { joints = Math.max(joints, (s.joints || []).length); });

  // one entry per animation: name, duration (the largest sampler input max),
  // interpolation of the first sampler (the rig is all-STEP — D140 / bible 14.5)
  var clips = (json.animations || []).map(function (a) {
    var dur = 0, interp = "LINEAR";
    (a.samplers || []).forEach(function (s, i) {
      var acc = accessors[s.input] || {};
      var max = (acc.max && acc.max[0]) || 0;
      if (max > dur) dur = max;
      if (i === 0) interp = s.interpolation || "LINEAR";
    });
    return { name: a.name || "", duration: Math.round(dur * 1000) / 1000, interpolation: interp };
  }).sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });

  return {
    tris: tris,
    joints: joints,
    meshes: (json.meshes || []).map(function (m) { return m.name || ""; }),
    materials: (json.materials || []).map(function (m) { return m.name || ""; }),
    clips: clips
  };
}

// --- the emitted classic script --------------------------------------------
function emit(name, buf, stats) {
  var q = function (v) { return JSON.stringify(v); };
  var out = [
    "// GENERATED FILE — do not edit by hand (E35, D125).",
    "// Source: assets/models/" + name + ".glb (" + buf.length + " bytes, " + stats.tris + " tris, " + stats.joints + " joints, " + stats.clips.length + " clips)",
    "// Mesh script: scripts/blender/" + name + ".py (D140, headless Blender)",
    "// Rebuild: node scripts/convert-3d-model.js assets/models/" + name + ".glb",
    "// The bytes ride as base64: the loader injects this file as a classic <script>,",
    "// the registry decodes it to an ArrayBuffer and GLTFLoader.parse() reads it —",
    "// no fetch(), no server, index.html still opens by double-click.",
    "(function (RPG) {",
    "  RPG.Render3D = RPG.Render3D || {};",
    "  var R = RPG.Render3D.ModelRegistry = RPG.Render3D.ModelRegistry || {};",
    "  var entry = {",
    "    name: " + q(name) + ",",
    "    source: " + q(name + ".glb") + ",",
    "    bytes: " + buf.length + ",",
    "    tris: " + stats.tris + ",",
    "    joints: " + stats.joints + ",",
    "    meshes: " + q(stats.meshes) + ",",
    "    materials: " + q(stats.materials) + ",",
    "    clips: " + q(stats.clips) + ",",
    "    data: " + q(buf.toString("base64")),
    "  };",
    "  if (typeof R.register === \"function\") R.register(" + q(name) + ", entry);",
    "  else (R.__pending = R.__pending || []).push([" + q(name) + ", entry]);",
    "})((window.RPG = window.RPG || {}));",
    ""
  ];
  return out.join("\n");
}

// --- the CLI ---------------------------------------------------------------
function convert(target, opts) {
  var o = opts || {};
  var abs = path.isAbsolute(target) ? target : path.join(ROOT, target);
  if (!fs.existsSync(abs)) {
    var guess = path.join(MODEL_DIR, String(target).replace(/\.glb$/, "") + ".glb");
    if (fs.existsSync(guess)) abs = guess;
    else throw new Error("no such model: " + target + " (tried " + abs + " and " + guess + ")");
  }
  if (path.extname(abs).toLowerCase() !== ".glb") throw new Error("expected a .glb source, got " + abs);
  var name = path.basename(abs, path.extname(abs));
  if (name.charAt(0) === "_") throw new Error("refusing to convert a scratch model (" + name + ") — scratch files never ship");
  var buf = fs.readFileSync(abs);
  var json = glbJson(buf);
  var stats = readStats(json);
  var code = emit(name, buf, stats);
  var outAbs = path.join(path.dirname(abs), name + ".js");
  var res = { name: name, out: outAbs, stats: stats, bytes: buf.length, code: code };

  if (o.check) {
    var current = fs.existsSync(outAbs) ? fs.readFileSync(outAbs, "utf8") : "";
    res.upToDate = current === code;
    return res;
  }
  fs.writeFileSync(outAbs, code, "utf8");
  res.upToDate = true;
  return res;
}

// --check with no target checks every shipped model in assets/models
function checkAll(opts) {
  var names = fs.existsSync(MODEL_DIR)
    ? fs.readdirSync(MODEL_DIR).filter(function (f) { return /\.glb$/i.test(f) && f.charAt(0) !== "_"; })
    : [];
  return names.map(function (f) { return convert(path.join(MODEL_DIR, f), { check: true }); });
}

module.exports = { convert: convert, checkAll: checkAll, emit: emit, readStats: readStats, glbJson: glbJson, MODEL_DIR: MODEL_DIR };

if (require.main === module) {
  var args = process.argv.slice(2);
  var check = args.indexOf("--check") !== -1;
  args = args.filter(function (a) { return a !== "--check"; });
  try {
    var done = args.length ? [convert(args[0], { check: check })] : checkAll();
    if (!done.length) {
      console.error("[convert-3d-model] no .glb found in assets/models");
      process.exit(1);
    }
    done.forEach(function (r) {
      var s = r.stats;
      console.log("[convert-3d-model] " + r.name + ".glb " + r.bytes + " bytes | " + s.tris + " tris | " + s.joints +
        " joints | " + s.clips.length + " clips (" + s.clips.map(function (c) { return c.name + " " + c.duration + " s"; }).join(", ") + ")");
      if (check) console.log("  " + (r.upToDate ? "up to date" : "STALE — rerun without --check") + ": " + path.relative(ROOT, r.out));
      else console.log("  wrote " + path.relative(ROOT, r.out) + " (" + r.code.length + " bytes)");
    });
    if (check && done.some(function (r) { return !r.upToDate; })) process.exit(1);
  } catch (e) {
    console.error("[convert-3d-model] ERROR: " + (e && e.message ? e.message : e));
    process.exit(1);
  }
}
