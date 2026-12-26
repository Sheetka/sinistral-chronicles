#!/usr/bin/env node
"use strict";

// Assistant-owned version bump (see .clinerules -> Versioning & Save Policy).
//   node scripts/bump-version.js v0.7.2-alpha.001 ["Codename"]
// Rewrites src/version.js (all fields), every ?v= query string in index.html
// (one per <script src> tag + styles.css, count derived from the markup) and
// the visible #version-tag span.
// Refuses to write unless it finds exactly those counts, so a partial bump can
// never ship. The README.md changelog line + docs/ROADMAP.md header/checkmark
// are written by hand afterwards.

var fs = require("fs");
var path = require("path");

var root = path.resolve(__dirname, "..");
var TAG_RE = /^v(\d+)\.(\d+)\.(\d+)-(alpha|beta)\.(\d{3})$/;

function fail(msg) {
  console.error("[bump-version] " + msg);
  process.exit(1);
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

var tag = (process.argv[2] || "").trim();
var codename = (process.argv[3] || "").trim();
if (!tag) fail('usage: node scripts/bump-version.js vX.Y.Z-(alpha|beta).NNN ["Codename"]');
var m = TAG_RE.exec(tag);
if (!m) fail('malformed tag "' + tag + '" - expected vX.Y.Z-(alpha|beta).NNN (e.g. v0.7.2-alpha.001)');

var versionPath = path.join(root, "src", "version.js");
var indexPath = path.join(root, "index.html");
var versionSrc = fs.readFileSync(versionPath, "utf8");
var html = fs.readFileSync(indexPath, "utf8");

var currentMatch = /tag:\s*"([^"]+)"/.exec(versionSrc);
var currentTag = currentMatch ? currentMatch[1] : "?";
var queryValue = tag.replace(/^v/, "");

// --- src/version.js ---------------------------------------------------------
function setField(src, key, value, quoted) {
  var re = new RegExp("(" + key + ":\\s*)" + (quoted ? '"[^"]*"' : "[^,\\r\\n]+"));
  if (!re.test(src)) fail("src/version.js is missing the `" + key + "` field");
  return src.replace(re, "$1" + (quoted ? '"' + value + '"' : String(value)));
}

var nextVersion = versionSrc;
nextVersion = setField(nextVersion, "major", m[1], false);
nextVersion = setField(nextVersion, "minor", m[2], false);
nextVersion = setField(nextVersion, "patch", m[3], false);
nextVersion = setField(nextVersion, "stage", m[4], true);
nextVersion = setField(nextVersion, "build", m[5], true);
nextVersion = setField(nextVersion, "tag", tag, true);
nextVersion = setField(nextVersion, "label", tag + " (" + capitalize(m[4]) + ")", true);
if (codename) nextVersion = setField(nextVersion, "codename", codename, true);

// --- index.html: every ?v= cache-buster -------------------------------------
var vValues = [];
html.replace(/\?v=([^"']*)/g, function (all, value) {
  vValues.push(value);
  return all;
});
// Expected count is derived from the markup: one ?v= per <script src> tag + one for styles.css.
var scriptTags = html.match(/<script\s+src="[^"]+"\s*><\/script>/g) || [];
var expectedSpots = scriptTags.length + 1;
if (vValues.length !== expectedSpots) {
  fail("index.html has " + vValues.length + " ?v= spots, expected " + expectedSpots + " (" + scriptTags.length + " scripts + styles.css) - refusing to write");
}
var nextHtml = html.replace(/\?v=[^"']*/g, "?v=" + queryValue);

// --- index.html: the visible #version-tag span ------------------------------
var spanRe = /(<span\s+id="version-tag"[^>]*>)([^<]*)(<\/span>)/;
if (!spanRe.test(html)) fail("index.html is missing the #version-tag span - refusing to write");
nextHtml = nextHtml.replace(spanRe, function (all, open, oldText, close) {
  return open + tag + close;
});

// --- write ------------------------------------------------------------------
var versionChanged = nextVersion !== versionSrc;
var htmlChanged = nextHtml !== html;
if (versionChanged) fs.writeFileSync(versionPath, nextVersion, "utf8");
if (htmlChanged) fs.writeFileSync(indexPath, nextHtml, "utf8");

if (!versionChanged && !htmlChanged) {
  console.log("[bump-version] Already at " + tag + " - nothing to do (" + vValues.length + " ?v= spots + #version-tag span verified).");
} else {
  console.log("[bump-version] " + currentTag + " -> " + tag + (codename ? ' "' + codename + '"' : ""));
  console.log("[bump-version] src/version.js: " + (versionChanged ? "updated" : "unchanged") +
    " | index.html: " + vValues.length + " ?v= spots + #version-tag span -> " + (htmlChanged ? "updated" : "unchanged"));
}
  console.log("[bump-version] Next: add the README.md changelog line by hand, then run the smoke test.");

var cp = require("child_process");

// --- T073: regenerate the stable progress report after every bump ------------
// tools/progress/progress.txt / tools/progress/progress.html are derived from git + QUEUE.md +
// src/version.js, so they must be refreshed after every version bump.
var gpScript = path.join(root, "scripts", "gen-progress.js");
if (fs.existsSync(gpScript)) {
  var gpRun = cp.spawnSync(process.execPath, [gpScript, "--quiet"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60000 });
  if (gpRun.status !== 0) {
    if (gpRun.stdout) process.stdout.write(gpRun.stdout);
    if (gpRun.stderr) process.stderr.write(gpRun.stderr);
    fail("gen-progress.js failed (exit " + gpRun.status + (gpRun.error ? ", " + gpRun.error.message : "") + ") - tools/progress/progress.txt was NOT regenerated");
  } else {
    console.log("[bump-version] docs/progress.txt + docs/progress.html regenerated");
  }
} else {
  console.log("[bump-version] WARNING: scripts/gen-progress.js not found - tools/progress/progress.txt was NOT regenerated.");
}
