#!/usr/bin/env node
"use strict";
//
// T0130 — thin smoke-test runner (2026-12-27).
// The 10,988-line monolith was split into domain suites under scripts/smoke/
// (manifest: scripts/smoke/order.json). The suites share one scope: the runner
// concatenates harness + selected suites into a single function body and
// executes it, so the full run keeps the original assertion order, output,
// and exit codes.
//
// Usage:
//   node scripts/smoke-test.js              full suite (all domains, original order)
//   node scripts/smoke-test.js --only=NAME  prefix run: harness .. NAME
//                                            (later suites are skipped, but every
//                                             dependency before the target runs,
//                                             because the original order is preserved)
//   node scripts/smoke-test.js --list        list the suites
//
// Suite map (prefix order):
//   harness .. 01-core .. 02-data-ui .. 03-save-head (chain head)
//   .. 04-save-world .. 05-engine-mid .. 06-render3d-core .. 07-talent-conviction
//   .. 08-world3d-water .. 09-ui-tooling .. 10-latest-tickets .. 11-tail
// New ticket smoke blocks: append a fresh step/suite near the end (10-* grows,
// or add 12-* after 11-tail and register it in order.json).
//
var fs = require("fs");
var path = require("path");

var smokeDir = path.join(__dirname, "smoke");
var manifest = JSON.parse(fs.readFileSync(path.join(smokeDir, "order.json"), "utf8"));

var only = null;
var wantList = false;
process.argv.slice(2).forEach(function (a) {
  if (a === "--list") wantList = true;
  else if (a.indexOf("--only=") === 0) only = a.slice("--only=".length);
});

if (wantList) {
  console.log("smoke suites (prefix order — --only=NAME runs harness .. NAME):");
  manifest.forEach(function (e) {
    console.log("  " + e.name + "  [" + e.kind + "]  lines " + e.lines + "  — " + e.desc);
  });
  return;
}

// Prefix selection: manifest[0] is the harness (always included); the run
// includes every suite UP TO AND INCLUDING the named one, then stops.
var selected = [manifest[0]];
var unknown = only !== null;
for (var i = 1; i < manifest.length; i++) {
  selected.push(manifest[i]);
  if (manifest[i].name === only) { unknown = false; break; }
}
if (unknown) {
  console.error("[smoke-test] unknown suite: " + only);
  console.error("[smoke-test] known suites: " + manifest.map(function (e) { return e.name; }).join(", "));
  process.exit(2);
}

var hasChain = selected.some(function (e) { return e.kind === "chain"; });
var parts = [
  "\"use strict\";",
  "var __smokePrefixName = " + (only === null ? "null" : JSON.stringify(only)) + ";"
];
selected.forEach(function (e) {
  parts.push(fs.readFileSync(path.join(smokeDir, e.file), "utf8"));
});
if (hasChain) {
  parts.push(fs.readFileSync(path.join(smokeDir, "_chain-tail.js"), "utf8"));
} else if (only !== null) {
  // sync-only prefix: report after the last sync suite completes
  parts.push("console.log(\"[smoke-test] PREFIX PASS (through \" + __smokePrefixName + \")\");");
}

var code = parts.join("\n");
var fn;
try {
  fn = new Function("require", "module", "__dirname", code);
} catch (e) {
  console.error("[smoke-test] COMPILE FAIL: " + e.message);
  process.exit(1);
}
fn(require, module, __dirname);
