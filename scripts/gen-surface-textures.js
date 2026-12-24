#!/usr/bin/env node
"use strict";

// scripts/gen-surface-textures.js (Ticket 55)
// Deterministic procedural seamless 512x512 surface textures for the overworld.
// Zero dependencies: Node fs + zlib only. Outputs overwrite assets/surfaces/tex_*.png
// masters; re-pack with `node scripts/embed-textures.js` afterwards.
//
// Tileability: a small random value grid is bilinear-interpolated with wrap-around
// at the edges, so left/right and top/bottom seams match exactly.
//
// Palettes: muted dark-fantasy (desaturated greens, stone gray, wet slate, earth brown).

var fs = require("fs");
var zlib = require("zlib");
var path = require("path");

var root = path.resolve(__dirname, "..");
var OUT_DIR = "assets/surfaces";
var SIZE = 512;

// --- LCG PRNG (32-bit, deterministic per seed) -------------------------------
function makeRng(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s >>> 8) / 16777216; // 0 .. 1, scaled to full 32-bit range
  };
}

// --- Tileable value-noise field (bilinear, wrap-around edges) ----------------
function valueNoise(seed, gridSize) {
  var rng = makeRng(seed);
  var grid = new Float32Array(gridSize * gridSize);
  for (var i = 0; i < grid.length; i++) grid[i] = rng();

  var data = new Float32Array(SIZE * SIZE);
  for (var y = 0; y < SIZE; y++) {
    var fy = (y / SIZE) * gridSize;
    var gy0 = Math.floor(fy) % gridSize;
    var gy1 = (gy0 + 1) % gridSize;
    var ty = fy - Math.floor(fy);
    var baseY = y * SIZE;
    for (var x = 0; x < SIZE; x++) {
      var fx = (x / SIZE) * gridSize;
      var gx0 = Math.floor(fx) % gridSize;
      var gx1 = (gx0 + 1) % gridSize;
      var tx = fx - Math.floor(fx);
      var v00 = grid[gy0 * gridSize + gx0];
      var v10 = grid[gy0 * gridSize + gx1];
      var v01 = grid[gy1 * gridSize + gx0];
      var v11 = grid[gy1 * gridSize + gx1];
      var v0 = v00 * (1 - tx) + v10 * tx;
      var v1 = v01 * (1 - tx) + v11 * tx;
      data[baseY + x] = v0 * (1 - ty) + v1 * ty;
    }
  }
  return data;
}

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// --- Palette definitions (RGBA 0..255) ---------------------------------------
var PAL = {
  // Muted dark-fantasy grass / moss: deep greens + earth
  grass_moss: [
    [34, 42, 26, 255],   // shadow green
    [46, 58, 36, 255],   // mid moss
    [60, 72, 46, 255],   // lit moss
    [74, 86, 58, 255],   // highlight
    [58, 44, 30, 255],   // earth shadow
    [78, 60, 40, 255],   // earth mid
  ],
  // Forest floor: leaf litter, dark loam, pine needle browns
  forest_leaflet: [
    [26, 22, 18, 255],   // deep shadow loam
    [42, 34, 26, 255],   // shadow litter
    [58, 48, 36, 255],   // mid litter
    [78, 64, 48, 255],   // lit litter
    [46, 40, 32, 255],   // pine shadow
    [62, 54, 44, 255],   // pine lit
  ],
  // Plaza slab: worn stone with mortar lines
  plaza_slab: [
    [68, 66, 62, 255],   // stone shadow
    [90, 88, 84, 255],   // stone mid
    [112, 110, 106, 255],// stone lit
    [130, 128, 124, 255],// stone highlight
    [44, 42, 40, 255],   // mortar shadow
    [60, 58, 56, 255],   // mortar mid
  ],
  // Quay wetstone: dark wet slate, blue-gray, damp stone
  quay_wetstone: [
    [30, 34, 40, 255],   // wet shadow
    [46, 52, 62, 255],   // wet mid
    [62, 70, 82, 255],   // wet lit
    [78, 86, 100, 255],  // wet highlight
    [52, 58, 68, 255],   // damp stone shadow
    [70, 78, 90, 255],   // damp stone lit
  ],
};

// --- Build one texture --------------------------------------------------------
function buildTexture(name, seed, gridSize, palette) {
  var n = valueNoise(seed, gridSize);
  var grain = valueNoise(seed + 1, gridSize * 2);

  var buf = Buffer.alloc(SIZE * SIZE * 4);

  for (var y = 0; y < SIZE; y++) {
    var base = (y * SIZE + 0) * 4;
    for (var x = 0; x < SIZE; x++) {
      var idx = y * SIZE + x;
      var v = n[idx];
      var g = grain[idx];
      var m = clamp(v * 0.75 + g * 0.25, 0, 1);

      var bandCount = palette.length;
      var scaled = m * (bandCount - 1);
      var bi = Math.floor(scaled);
      var t = scaled - bi;
      bi = clamp(bi, 0, bandCount - 2);
      var c0 = palette[bi];
      var c1 = palette[bi + 1];

      var r = Math.round(lerp(c0[0], c1[0], t));
      var gx = Math.round(lerp(c0[1], c1[1], t));
      var b = Math.round(lerp(c0[2], c1[2], t));
      var a = 255;

      buf[base + x * 4 + 0] = r;
      buf[base + x * 4 + 1] = gx;
      buf[base + x * 4 + 2] = b;
      buf[base + x * 4 + 3] = a;
    }
  }
  return buf;
}

// --- PNG encoder (minimal, zlib-compressed, no filters) -----------------------
function encodePNG(w, h, rgba) {
  function chunk(type, data) {
    var len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    var crcVal = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
    var crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crcVal >>> 0, 0);
    return Buffer.concat([len, Buffer.from(type, "ascii"), data, crcBuf]);
  }

  function crc32(buf) {
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < buf.length; i++) {
      crc ^= buf[i];
      for (var j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (-(crc & 1) & 0xEDB88320);
      }
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  var sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

  var ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // color type RGBA
  ihdr[10] = 0;  // compression
  ihdr[11] = 0;  // filter (none)
  ihdr[12] = 0;  // interlace

  var rawLen = SIZE * (1 + SIZE * 4);
  var raw = Buffer.alloc(rawLen);
  for (var y = 0; y < SIZE; y++) {
    var off = y * (1 + SIZE * 4);
    raw[off] = 0; // filter: none
    rgba.copy(raw, off + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
  }

  var idat = zlib.deflateSync(raw, { level: 9 });

  var iend = Buffer.alloc(0);

  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", iend)]);
}

// --- Main ---------------------------------------------------------------------
var texDefs = [
  { name: "tex_grass_moss", seed: 0x47525353, gridSize: 16, palette: PAL.grass_moss },
  { name: "tex_forest_leaflet", seed: 0x464F5245, gridSize: 16, palette: PAL.forest_leaflet },
  { name: "tex_plaza_slab", seed: 0x504C5A41, gridSize: 14, palette: PAL.plaza_slab },
  { name: "tex_quay_wetstone", seed: 0x51554159, gridSize: 14, palette: PAL.quay_wetstone },
];

fs.mkdirSync(OUT_DIR, { recursive: true });

texDefs.forEach(function (d) {
  var rgba = buildTexture(d.name, d.seed, d.gridSize, d.palette);
  var png = encodePNG(SIZE, SIZE, rgba);
  var out = path.join(root, OUT_DIR, d.name + ".png");
  fs.writeFileSync(out, png);
  console.log("[gen-surface] wrote " + out + " (" + png.length + " bytes, " + SIZE + "x" + SIZE + " px)");
});

console.log("[gen-surface] done — now run: node scripts/embed-textures.js");
