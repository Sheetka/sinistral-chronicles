"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const child_process = require("child_process");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const STATUS_FILE = path.join(ROOT, "docs", "f5-status.md");
const ROADMAP_FILE = path.join(ROOT, "docs", "ROADMAP.md");
const VERSION_FILE = path.join(ROOT, "src", "version.js");
const SAVE_FILE = path.join(ROOT, "src", "engine", "saveManager.js");
const LATEST_JS = path.join(ROOT, "docs", "f5-latest.js");
const TICKETS_DIR = process.env.F5_TICKETS_DIR || "G:\\My Drive\\Tickets\\";
const SMOKE_TIMEOUT_MS = 180000;

function readText(file) { try { return fs.readFileSync(file, "utf8"); } catch (e) { return ""; } }
function readBytes(file) { try { return fs.readFileSync(file); } catch (e) { return null; } }
function sendJSON(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Content-Length": Buffer.byteLength(body), "Cache-Control": "no-store" });
  res.end(body);
}
function sendText(res, code, type, body) {
  res.writeHead(code, { "Content-Type": type + "; charset=utf-8", "Content-Length": Buffer.byteLength(body), "Cache-Control": "no-cache" });
  res.end(body);
}
function sendFile(res, file, type) {
  const b = readBytes(file);
  if (!b) { sendText(res, 404, "text/plain", "not found"); return; }
  const contentType = type.indexOf("text/") === 0 ? type + "; charset=utf-8" : type;
  res.writeHead(200, { "Content-Type": contentType, "Content-Length": b.length, "Cache-Control": "no-cache" });
  res.end(b);
}
function getVersion() {
  const src = readText(VERSION_FILE);
  const v = {};
  const tagM = /tag:\s*"([^"]+)"/.exec(src);
  const codenameM = /codename:\s*"([^"]+)"/.exec(src);
  const labelM = /label:\s*"([^"]+)"/.exec(src);
  if (tagM) v.tag = tagM[1];
  if (codenameM) v.codename = codenameM[1];
  if (labelM) v.label = labelM[1];
  return v;
}
function getSchema() {
  const src = readText(SAVE_FILE);
  const m = /SAVE_SCHEMA\s*=\s*(\d+)/.exec(src);
  return m ? +m[1] : null;
}
function getCommitLine() {
  try {
    return child_process.execFileSync("git", ["log", "-1", "--oneline"], { cwd: ROOT, encoding: "utf8", timeout: 10000 }).trim();
  } catch (e) { return "unknown"; }
}
function loadF5Latest() {
  const src = readText(LATEST_JS);
  if (!src) return null;
  const ctx = { window: {} };
  ctx.window = ctx;
  try {
    vm.createContext(ctx);
    vm.runInContext(src, ctx);
    return ctx.F5_LATEST || null;
  } catch (e) { return null; }
}
// ---- readiness marks ----
const READY = "\u25B6";   // â–¶
const WAITING = "\u270B"; // âœ‹
const BLOCKED = "\u26D4"; // â›”
const PARKED = "\u23F8";  // â¸

function parseRoadmap() {
  const text = readText(ROADMAP_FILE);
  const lines = text.split(/\r?\n/);
  const groups = { ready: [], waiting: [], blocked: [], parked: [], unmarked: [] };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const m = /^###\s+(E\d+)\s*\u2014\s*(.*)$/.exec(l);
    if (!m) continue;
    const id = m[1];
    let title = m[2];
    let line = l;
    if (i + 1 < lines.length && !/^(?:###|##|\[|\|)/.test(lines[i + 1])) line += " " + lines[i + 1];
    const marks = [];
    for (const ch of line) {
      if (ch === READY) marks.push("ready");
      else if (ch === WAITING) marks.push("waiting");
      else if (ch === BLOCKED) marks.push("blocked");
      else if (ch === PARKED) marks.push("parked");
    }
    const lastMark = marks.length ? marks[marks.length - 1] : null;
    const shipped = /\b(shipped|\u2705|archived)\b/i.test(title) && lastMark !== "ready" && lastMark !== "waiting";
    if (shipped) continue;
    title = title.replace(/\*\*/g, "").replace(/`/g, "");
    const entry = { id, title: title.trim(), mark: lastMark || null, line: i + 1 };
    if (lastMark === "ready") groups.ready.push(entry);
    else if (lastMark === "waiting") groups.waiting.push(entry);
    else if (lastMark === "blocked") groups.blocked.push(entry);
    else if (lastMark === "parked") groups.parked.push(entry);
    else groups.unmarked.push(entry);
  }
  return groups;
}

// ---- status parse & delta write ----
function parseStatus() {
  const text = readText(STATUS_FILE);
  if (!text) return { signed: {}, roadmap: {}, notes: {}, updated: null, source: "missing" };
  const signed = {}, roadmap = {}, notes = {};
  const lines = text.split(/\r?\n/);
  let section = null, updated = null;
  for (const l of lines) {
    if (/#\s*F5\s*Status/.test(l)) continue;
    const um = /_Last updated:\s*([_\d-]+)_/.exec(l);
    if (um) updated = um[1].replace(/_/g, "");
    if (/^##\s*Signed-off/.test(l)) { section = "signed"; continue; }
    if (/^##\s*Roadmap/.test(l)) { section = "roadmap"; continue; }
    if (/^##\s*Notes/.test(l)) { section = "notes"; continue; }
    const sm = /- \[x\]\s+`([a-z]+\d+)`\s*\u2014\s*([_\d-]+)/.exec(l);
    if (sm && section === "signed") { signed[sm[1]] = sm[2].replace(/_/g, ""); continue; }
    const rm = /- \[[x ]\]\s+`E(\d+)`\s*\u2014\s*([_\d-]+)(?:\s*\u2014?\s*(.+))?$/.exec(l);
    if (rm && section === "roadmap") { roadmap[rm[1]] = { approved: /\[x\]/.test(l), date: rm[2].replace(/_/g, ""), note: rm[3] || "" }; continue; }
    const nm = /-\s*`([a-z]+\d+|E\d+)`\s*\u2014\s*(.+)$/.exec(l);
    if (nm && section === "notes") notes[nm[1]] = nm[2];
  }
  return { signed, roadmap, notes, updated, source: "file" };
}

function writeStatus(patch) {
  const prev = parseStatus();
  const mergedSigned = { ...prev.signed, ...patch.signed };
  const mergedRoadmap = { ...prev.roadmap, ...patch.roadmap };
  const mergedNotes = { ...prev.notes, ...patch.notes };
  const date = patch.date || new Date().toISOString().split("T")[0];

  let out = "";
  out += "# F5 Status Sign-off\n";
  out += `_Last updated: ${date}_\n\n`;
  out += "## Signed-off F5 items\n";
  Object.keys(mergedSigned).sort().forEach(id => {
    if (mergedSigned[id] == null || mergedSigned[id] === "") return;
    out += `- [x] \`${id}\` \u2014 ${mergedSigned[id]}\n`;
  });
  out += "\n## Roadmap approvals\n";
  Object.keys(mergedRoadmap).sort((a, b) => +a - +b).forEach(id => {
    const e = mergedRoadmap[id];
    out += `- ${e.approved ? "[x]" : "[ ]"} \`E${id}\` \u2014 ${e.date} \u2014 ${e.note || ""}\n`;
  });
  out += "\n## Notes\n";
  Object.keys(mergedNotes).sort().forEach(id => {
    out += `- \`${id}\` \u2014 ${mergedNotes[id]}\n`;
  });
  out += "\n_New format \u2014 signed via /api/status (delta merge). Date YYYY-MM-DD._\n";
  const tmp = STATUS_FILE + ".tmp";
  fs.writeFileSync(tmp, out);
  fs.renameSync(tmp, STATUS_FILE);
  return { signed: mergedSigned, roadmap: mergedRoadmap, notes: mergedNotes, updated: date, source: "file" };
}
// ---- assets ----
function listDir(dir, ext) {
  try {
    const entries = fs.readdirSync(dir);
    const out = [];
    for (const name of entries) {
      if (!name.toLowerCase().endsWith(ext)) continue;
      try {
        const stat = fs.statSync(path.join(dir, name));
        if (stat.isFile()) out.push({ name, url: encodeURI(name), size: stat.size, mtime: stat.mtime.toISOString() });
      } catch (e) { /* skip */ }
    }
    out.sort((a, b) => new Date(b.mtime) - new Date(a.mtime));
    return out;
  } catch (e) { return []; }
}
function getAssets() {
  return {
    shots: listDir(path.join(ROOT, "docs", "f5shots"), ".png"),
    samples: listDir(path.join(ROOT, "docs", "samples"), ".html"),
    timelapse: listDir(path.join(ROOT, "docs", "timelapse"), ".png")
  };
}
// ---- tickets ----
function listTickets() {
  try {
    const entries = fs.readdirSync(TICKETS_DIR);
    const items = [];
    for (const name of entries) {
      if (!name.endsWith(".md")) continue;
      try {
        const stat = fs.statSync(path.join(TICKETS_DIR, name));
        if (!stat.isFile()) continue;
        const content = readText(path.join(TICKETS_DIR, name));
        const tm = /^#\s+Ticket\s+\d+:\s*(.+)$/m.exec(content);
        items.push({ name, title: tm ? tm[1].trim() : name.replace(/\.md$/, ""), modified: stat.mtime.toISOString(), size: stat.size });
      } catch (e) { /* skip */ }
    }
    items.sort((a, b) => new Date(b.modified) - new Date(a.modified));
    return { available: true, path: TICKETS_DIR, items };
  } catch (e) { return { available: false, path: TICKETS_DIR, items: [] }; }
}
// ---- smoke ----
let lastSmoke = null;
function runSmoke() {
  const start = Date.now();
  try {
    const out = child_process.execFileSync(process.execPath, [path.join(ROOT, "scripts", "smoke-test.js")], {
      cwd: ROOT, encoding: "utf8", timeout: SMOKE_TIMEOUT_MS, maxBuffer: 8 * 1024 * 1024
    });
    lastSmoke = { ok: true, pass: /\[smoke-test\]\s*PASS/.test(out), fail: /\[smoke-test\]\s*FAIL/.test(out), exitCode: 0, durationMs: Date.now() - start, ranAt: new Date().toISOString(), tail: out.slice(-4096) };
  } catch (e) {
    const out = ((e.stdout || "") + (e.stderr || "")) || "";
    lastSmoke = { ok: false, pass: /\[smoke-test\]\s*PASS/.test(out), fail: /\[smoke-test\]\s*FAIL/.test(out), exitCode: e.status || -1, durationMs: Date.now() - start, ranAt: new Date().toISOString(), tail: out.slice(-4096) };
  }
  return lastSmoke;
}
// ---- counts ----
function countItems() {
  const latest = loadF5Latest();
  if (!latest) return { total: 0, signed: 0, unsigned: 0, builds: 0 };
  let total = 0, signed = 0;
  latest.builds.forEach(b => { total += b.items.length; });
  const status = parseStatus();
  for (const id of Object.keys(status.signed)) { if (latest.builds.some(b => b.items.some(r => r[0] === id))) signed++; }
  return { total, signed, unsigned: total - signed, builds: latest.builds.length };
}
// ---- server routing ----
function safeJoin(base, target) {
  const norm = path.normalize(path.join(base, target));
  if (norm.indexOf(path.normalize(base)) !== 0) return null;
  return norm;
}
function handleAPI(req, res, url) {
  if (url.pathname === "/api/overview") {
    const latest = loadF5Latest();
    const counts = countItems();
    const roadmap = parseRoadmap();
    const status = parseStatus();
    const tickets = listTickets();
    sendJSON(res, 200, {
      ok: true,
      version: getVersion(),
      schema: getSchema(),
      commit: getCommitLine(),
      counts: counts,
      roadmap: { ready: roadmap.ready.length, waiting: roadmap.waiting.length, blocked: roadmap.blocked.length, parked: roadmap.parked.length, unmarked: roadmap.unmarked.length },
      assets: { shots: getAssets().shots.length, samples: getAssets().samples.length, timelapse: getAssets().timelapse.length },
      tickets: tickets.items.length,
      signedCount: Object.keys(status.signed).length,
      unsignedCount: counts.unsigned,
      lastSmoke
    });
    return;
  }
  if (url.pathname === "/api/status" && req.method === "GET") {
    sendJSON(res, 200, parseStatus());
    return;
  }
  if (url.pathname === "/api/status" && req.method === "POST") {
    let body = "";
    req.on("data", chunk => { body += chunk; if (body.length > 1024 * 1024) req.connection.destroy(); });
    req.on("end", () => {
      try {
        const patch = JSON.parse(body || "{}");
        const result = writeStatus({
          signed: patch.signed || {},
          roadmap: patch.roadmap || {},
          notes: patch.notes || {},
          date: patch.date || new Date().toISOString().split("T")[0]
        });
        sendJSON(res, 200, { ok: true, ...result });
      } catch (e) {
        sendJSON(res, 400, { ok: false, error: "invalid json" });
      }
    });
    return;
  }
  if (url.pathname === "/api/roadmap") {
    sendJSON(res, 200, parseRoadmap());
    return;
  }
  if (url.pathname === "/api/assets") {
    sendJSON(res, 200, getAssets());
    return;
  }
  if (url.pathname === "/api/tickets") {
    sendJSON(res, 200, listTickets());
    return;
  }
  if (url.pathname === "/api/smoke" && req.method === "POST") {
    const result = runSmoke();
    sendJSON(res, 200, { ok: true, ...result });
    return;
  }
  // static serving
  let filePath = null;
  if (url.pathname === "/" || url.pathname === "/index.html") filePath = path.join(ROOT, "index.html");
  else if (url.pathname === "/styles.css") filePath = path.join(ROOT, "styles.css");
  else if (url.pathname.startsWith("/docs/")) filePath = safeJoin(path.join(ROOT, "docs"), url.pathname.slice("/docs/".length));
  else if (url.pathname.startsWith("/src/")) filePath = safeJoin(path.join(ROOT, "src"), url.pathname.slice("/src/".length));
  else if (url.pathname.startsWith("/vendor/")) filePath = safeJoin(path.join(ROOT, "vendor"), url.pathname.slice("/vendor/".length));
  else if (url.pathname.startsWith("/assets/")) filePath = safeJoin(ROOT, "assets", url.pathname.slice("/assets/".length));
  else if (url.pathname.startsWith("/api/")) { sendJSON(res, 404, { ok: false, error: "api not found" }); return; }
  if (!filePath) { sendText(res, 403, "text/plain", "forbidden"); return; }
  const ext = path.extname(filePath).toLowerCase();
  const type = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".json": "application/json", ".png": "image/png", ".md": "text/plain", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".ogg": "audio/ogg", ".woff2": "application/font-woff2", ".svg": "image/svg+xml" }[ext] || "application/octet-stream";
  sendFile(res, filePath, type);
}

// ---- start ----
const server = http.createServer((req, res) => {
  let u;
  try { u = new URL(req.url || "/", "http://127.0.0.1"); } catch (e) { sendText(res, 400, "text/plain", "bad url"); return; }
  if (u.pathname === "/api" || u.pathname.startsWith("/api/")) {
    handleAPI(req, res, u);
    return;
  }
  handleAPI(req, res, u); // static serving inside handleAPI
});

const BASE_PORT = 4173;
let PORT = BASE_PORT;
server.listen(PORT, "127.0.0.1", () => {
  const url = `http://127.0.0.1:${PORT}/docs/f5-checklist.html`;
  console.log("f5-review listening on " + url);
  try {
    child_process.spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
  } catch (e) { console.warn("browser open failed:", e.message); }
  console.log("Close this window to stop the server.");
});
server.on("error", e => { console.error("listen error:", e.code, e.message); if (e.code === "EADDRINUSE") process.exit(1); });
