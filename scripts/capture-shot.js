#!/usr/bin/env node
"use strict";

// scripts/capture-shot.js (D214, "Straight Horizon", 2026-12-18) — the timelapse.
//
//   node scripts/capture-shot.js <target> <session> [--width=960] [--height=460]
//                               [--budget=3000] [--out=<file.png>] [--browser=<exe>]
//
// Shoots one PNG into docs/timelapse/<date>-<session>-<nn>.png with a headless
// Edge (Chrome as the fallback) — the running record of how the look moves
// from step to step. Zero dependencies: the browser's own `--screenshot` does
// the work, Node only resolves the paths, numbers the shot and waits.
//
//   <target>   a repo-relative path (index.html, docs/samples/x.html) or a full
//              URL (http://, https://, file://)
//   <session>  the session slug — lowercase a-z, 0-9, '-'
//
// Rule (see .clinerules -> Timelapse): after every verified step capture the
// preview page AND the battle screen (`index.html`), so each step leaves two
// pictures side by side in docs/timelapse/.
//
// Pure helpers are exported for the smoke test (the shot naming never launches
// a browser there).

var fs = require("fs");
var path = require("path");
var os = require("os");
var cp = require("child_process");

var root = path.resolve(__dirname, "..");
var OUT_DIR = "docs/timelapse";

// ---- pure naming helpers (exported) ----------------------------------------
function pad2(n) { return (n < 10 ? "0" : "") + n; }

// local date stamp YYYY-MM-DD (the user's own day, not UTC)
function dateStamp(d) {
  var t = d || new Date();
  return t.getFullYear() + "-" + pad2(t.getMonth() + 1) + "-" + pad2(t.getDate());
}

// lowercase a-z / 0-9 / '-' only — every other run collapses to one '-'
function slugify(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// the next free two-digit index for a date + session (01 when none exist yet)
function nextIndex(existing, session) {
  var re = new RegExp("-" + session + "-(\\d{2,})\\.png$");
  var max = 0;
  (existing || []).forEach(function (name) {
    var m = re.exec(name);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return max + 1;
}

function shotName(date, session, index) {
  var i = index < 10 ? "0" + index : String(index);
  return date + "-" + session + "-" + i + ".png";
}

function shotPath(dir, date, session, index) {
  return path.join(dir, shotName(date, session, index));
}

// repo-relative paths become file:// URLs; anything with a scheme passes through
function toUrl(target) {
  var s = String(target || "");
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) return s;
  var abs = path.isAbsolute(s) ? s : path.resolve(root, s);
  var p = abs.replace(/\\/g, "/");
  if (p.charAt(0) !== "/") p = "/" + p;      // C:/... -> /C:/...
  return "file://" + encodeURI(p).replace(/#/g, "%23");
}

// ---- the browser ------------------------------------------------------------
function browserCandidates(env) {
  var e = env || process.env;
  var out = [];
  if (e.CAPTURE_BROWSER) out.push(e.CAPTURE_BROWSER);
  var pf = e.ProgramFiles || "C:\\Program Files", pf86 = e["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
  var local = e.LOCALAPPDATA || "";
  // Edge first (ships with Windows), Chrome as the fallback
  out.push(path.join(pf86, "Microsoft", "Edge", "Application", "msedge.exe"));
  out.push(path.join(pf, "Microsoft", "Edge", "Application", "msedge.exe"));
  out.push(path.join(pf, "Google", "Chrome", "Application", "chrome.exe"));
  out.push(path.join(pf86, "Google", "Chrome", "Application", "chrome.exe"));
  if (local) out.push(path.join(local, "Google", "Chrome", "Application", "chrome.exe"));
  return out;
}

function findBrowser(env) {
  var c = browserCandidates(env);
  for (var i = 0; i < c.length; i++) {
    if (c[i] && fs.existsSync(c[i])) return c[i];
  }
  return null;
}

// the headless screenshot flags (one place — the smoke test asserts them)
function buildArgs(o) {
  return [
    "--headless=new",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--hide-scrollbars",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--window-size=" + o.width + "," + o.height,
    "--user-data-dir=" + o.profile,
    "--virtual-time-budget=" + o.budget,
    "--screenshot=" + o.out,
    o.url
  ];
}

// ---- the CLI ----------------------------------------------------------------
function parseArgs(argv) {
  var o = { width: 960, height: 460, budget: 3000, out: null, browser: null, target: null, session: null };
  for (var i = 0; i < argv.length; i++) {
    var a = argv[i];
    if (a.indexOf("--width=") === 0) o.width = parseInt(a.slice(8), 10) || o.width;
    else if (a.indexOf("--height=") === 0) o.height = parseInt(a.slice(9), 10) || o.height;
    else if (a.indexOf("--budget=") === 0) o.budget = parseInt(a.slice(9), 10) || o.budget;
    else if (a.indexOf("--out=") === 0) o.out = a.slice(6);
    else if (a.indexOf("--browser=") === 0) o.browser = a.slice(10);
    else if (a.indexOf("--") === 0) continue;
    else if (!o.target) o.target = a;
    else if (!o.session) o.session = a;
  }
  return o;
}

function fail(msg) {
  console.error("[capture-shot] " + msg);
  process.exit(1);
}

function main(argv) {
  var o = parseArgs(argv || process.argv.slice(2));
  if (!o.target || !o.session) {
    fail("usage: node scripts/capture-shot.js <target> <session> [--width=960] [--height=460] [--budget=3000] [--out=file.png]");
  }
  var session = slugify(o.session);
  if (!session) fail('session slug "' + o.session + '" is empty after slugifying (use a-z, 0-9, "-")');

  var dir = path.join(root, OUT_DIR);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  var date = dateStamp();
  var out;
  if (o.out) {
    out = path.isAbsolute(o.out) ? o.out : path.resolve(root, o.out);
  } else {
    var existing = fs.readdirSync(dir);
    out = shotPath(dir, date, session, nextIndex(existing, session));
  }

  var browser = o.browser || findBrowser();
  if (!browser || !fs.existsSync(browser)) {
    fail("no headless browser found (looked for Edge + Chrome) — pass --browser=<path to msedge.exe / chrome.exe>");
  }

  // a scratch profile so the user's own browser session is never touched
  var profile = fs.mkdtempSync(path.join(os.tmpdir(), "sinistral-shot-"));
  var url = toUrl(o.target);
  var args = buildArgs({ url: url, out: out, width: o.width, height: o.height, budget: o.budget, profile: profile });

  var res = cp.spawnSync(browser, args, { stdio: ["ignore", "ignore", "pipe"], timeout: 60000, windowsHide: true });
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* the OS cleans tmp */ }

  if (!fs.existsSync(out) || fs.statSync(out).size < 100) {
    var err = res && res.stderr ? String(res.stderr).split(/\r?\n/).slice(-4).join(" | ") : "";
    fail("no screenshot written to " + out + (res && res.error ? " (" + res.error.message + ")" : "") + (err ? " — " + err : ""));
  }
  var bytes = fs.statSync(out).size;
  console.log("[capture-shot] " + path.relative(root, out) + "  (" + bytes + " bytes, " + o.width + "x" + o.height + ")");
  return out;
}

module.exports = {
  OUT_DIR: OUT_DIR,
  dateStamp: dateStamp,
  slugify: slugify,
  nextIndex: nextIndex,
  shotName: shotName,
  shotPath: shotPath,
  toUrl: toUrl,
  browserCandidates: browserCandidates,
  findBrowser: findBrowser,
  buildArgs: buildArgs,
  parseArgs: parseArgs,
  main: main
};

if (require.main === module) main();
