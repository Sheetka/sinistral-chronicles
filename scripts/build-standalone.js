#!/usr/bin/env node
"use strict";

var fs = require("fs");
var path = require("path");
var vm = require("vm");

var root = path.resolve(__dirname, "..");
var sb = { window: {}, RPG: {} };
sb.window = sb;
vm.runInNewContext(fs.readFileSync(path.join(root, "src/version.js"), "utf8"), sb);
var versionTag = (sb.RPG.VERSION && sb.RPG.VERSION.tag) || "dev";

var distDir = path.join(root, "dist");
fs.mkdirSync(distDir, { recursive: true });

var html = fs.readFileSync(path.join(root, "index.html"), "utf8");
var css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
html = html.replace(/<link\s+rel="stylesheet"\s+href="styles\.css(?:\?[^"]*)?"\s*\/?>/, function () {
  return "<style>\n" + css + "\n</style>";
});

var inlinedCount = 0;
html = html.replace(/<script\s+src="([^"]+)"><\/script>/g, function (_, relPath) {
  // index.html cache-busters every script with ?v=<tag>; the file on disk has no query.
  var filePath = relPath.split("?")[0];
  var code = fs.readFileSync(path.join(root, filePath), "utf8").replace(/<\/script>/gi, "<\\/script>");
  inlinedCount += 1;
  return '<script data-src="' + relPath + '">\n' + code + "\n</script>";
});

// D125: model embeds are lazily injected at runtime (assets/models/<name>.js),
// which cannot resolve from a single dist/ file — inline every embedded model
// so each one registers itself into the model registry (or its __pending
// queue) at load. The registry then finds it already registered and never
// injects a <script> tag. Scratch models (_*.js) never ship.
var modelsDir = path.join(root, "assets", "models");
var modelFiles = fs.existsSync(modelsDir)
  ? fs.readdirSync(modelsDir).filter(function (f) {
      return /\.js$/.test(f) && f.charAt(0) !== "_";
    }).sort()
  : [];
var modelBlocks = modelFiles.map(function (f) {
  var code = fs.readFileSync(path.join(modelsDir, f), "utf8").replace(/<\/script>/gi, "<\\/script>");
  return '<script data-model="assets/models/' + f + '">\n' + code + "\n</script>";
}).join("\n");
if (modelBlocks) {
  html = html.replace(/<\/body>/i, function (m) { return modelBlocks + "\n" + m; });
}

// D156: the packed battle pictures (assets/textures/<name>.js) are lazily
// injected the same way — inline every one so TextureStore finds it already
// registered and never injects a <script> tag (the inlined scripts run after
// src/render3d/textures.js, so register() exists and the __pending queue is
// unused here).
var texturesDir = path.join(root, "assets", "textures");
var textureFiles = fs.existsSync(texturesDir)
  ? fs.readdirSync(texturesDir).filter(function (f) {
      return /\.js$/.test(f) && f.charAt(0) !== "_";
    }).sort()
  : [];
var textureBlocks = textureFiles.map(function (f) {
  var code = fs.readFileSync(path.join(texturesDir, f), "utf8").replace(/<\/script>/gi, "<\\/script>");
  return '<script data-texture="assets/textures/' + f + '">\n' + code + "\n</script>";
}).join("\n");
if (textureBlocks) {
  html = html.replace(/<\/body>/i, function (m) { return textureBlocks + "\n" + m; });
}

var outName = "sinistral-chronicles-" + versionTag + ".html";
var outPath = path.join(distDir, outName);
fs.writeFileSync(outPath, html, "utf8");
console.log("[build-standalone] Built " + path.relative(root, outPath) + " (" + Buffer.byteLength(html, "utf8") + " bytes, " + inlinedCount + " scripts inlined, " + modelFiles.length + " models inlined, " + textureFiles.length + " textures inlined).");
