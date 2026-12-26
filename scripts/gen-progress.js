#!/usr/bin/env node
// gen-progress.js — stable progress readout for Sinistral Chronicles.
//
// Everything is derived from sources that cannot go stale silently:
//   - current build   -> src/version.js
//   - shipped builds  -> git log (vX.Y.Z-alpha.NNN subjects)
//   - shipped tooling -> git log (T-ticket subjects, no bump)
//   - queue / in-flight -> docs/QUEUE.md (state column + locked nightrun order)
// Output: tools/progress/progress.txt (plain text) and the same text on stdout.
// bump-version.js runs this after every bump; Progress.bat regenerates + shows it.
//
//   node scripts/gen-progress.js        write tools/progress/progress.txt + print it
//   node scripts/gen-progress.js --quiet  write only

'use strict';
var fs = require('fs');
var path = require('path');
var cp = require('child_process');
var vm = require('vm');

var ROOT = path.resolve(__dirname, '..');
var QMD = path.join(ROOT, 'docs', 'QUEUE.md');
var VPATH = path.join(ROOT, 'src', 'version.js');
var OUT_TXT = path.join(ROOT, 'tools', 'progress', 'progress.txt');
var OUT_HTML = path.join(ROOT, 'tools', 'progress', 'progress.html');
var TODAY = new Date().toISOString().split('T')[0];

function sh(cmd) {
  return cp.execSync(cmd, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e7, stdio: ['ignore', 'pipe', 'ignore'] });
}

function titleOf(n) {
  if (!n) return '—';
  var cell = String(n);
  var bm = /(?:^|\s)\*\*([^*]{3,140})\*\*/.exec(cell);
  var s = bm ? bm[1] : cell;
  s = s.replace(/`/g, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  if (!bm) {
    var cuts = [/Version bump/i, /SHIPPED/i, /Smoke asserts?/i];
    for (var i = 0; i < cuts.length; i++) {
      var m = s.match(cuts[i]);
      if (m && m.index > 4) { s = s.slice(0, m.index); break; }
    }
  }
  s = s.replace(/\s+/g, ' ').trim();
  if (s.length > 110) s = s.slice(0, 110).replace(/\s+\S*$/, '') + '...';
  return s || '—';
}

// Canonical comparison key: T069 and T69 are the same ticket; suffixes stay intact.
function normKey(k) {
  return String(k || '').toUpperCase().replace(/^T0*(\d+)/, 'T$1');
}

// Replace Unicode glyphs with ASCII so cmd.exe/type (OEM code page) never shows
// mojibake. HTML keeps the pretty glyphs because the browser is UTF-8.
function asciiOnly(s) {
  return String(s == null ? '' : s)
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2192/g, '->')
    .replace(/\u21C4/g, '<->')
    .replace(/[\u25B6\u25B8]/g, '>')
    .replace(/\u23F8/g, '||')
    .replace(/\u26D4/g, 'X')
    .replace(/\u2705/g, '[done]')
    .replace(/\u2248/g, '~')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x00-\x7F]/g, '');
}

function ticketKey(t) {
  var s = String(t || '').replace(/\*\*/g, '').trim();
  if (/^T[\w\-]*$/.test(s)) return s;
  return 'T' + s.replace(/^Ticket\s*/i, '');
}

function parseQueue(raw) {
  var ls = raw.split(/\r?\n/);
  var sp = -1;
  for (var i = 0; i < ls.length; i++) { if (ls[i].indexOf('|------:') >= 0) { sp = i; break; } }
  if (sp < 0) throw new Error('QUEUE.md has no table separator');
  var rows = [];
  for (var j = sp + 1; j < ls.length; j++) {
    var l = ls[j].trim();
    if (l.charAt(0) !== '|') continue;
    var c = l.split('|').map(function (x) { return x.trim(); });
    if (c.length < 6 || !/^\d+(?:-\d+)?$/.test(c[1])) continue;
    var t = c[2].replace(/\*\*/g, '').trim();
    var key = ticketKey(t);
    var tags = (c[3].match(/\[[^\]]+\]/g) || []);
    var has3d = tags.indexOf('[3d-blender]') >= 0;
    var hasCode = tags.some(function (tag) { return /\[code\]|\[lore\]|\[bosses\]|\[combat\]/.test(tag); });
    var lane = (has3d && hasCode) ? 'dev1+dev2' : (has3d ? 'dev2' : (hasCode ? 'dev1' : 'dev2'));
    var st = c[4] || '';
    var state;
    if (/^✅/.test(st)) state = 'done';
    else if (/▶/.test(st)) state = 'ready';
    else if (/⏸/.test(st)) state = 'paused';
    else if (/⛔/.test(st)) state = 'blocked';
    else state = 'ready';
    rows.push({
      order: c[1],
      n: parseFloat(c[1].replace('-', '.')) || 0,
      ticket: key,
      key: key,
      state: state,
      stateText: st,
      depends: c[5] || '',
      title: titleOf(c.slice(6).join(' ')),
      lane: lane
    });
  }
  if (!rows.length) throw new Error('QUEUE.md has no rows');
  return rows;
}

function lockedOrder(raw) {
  var ls = raw.split(/\r?\n/);
  for (var i = 0; i < ls.length; i++) {
    if (ls[i].indexOf('Locked nightrun order') < 0) continue;
    var m = /Locked nightrun order[^:]*:\s*(.+)$/.exec(ls[i].replace(/\*\*/g, ''));
    if (!m || !m[1]) continue;
    var chain = m[1].replace(/\.\s*\(.*\)\s*\.?\s*$/, '');
    var out = [];
    chain.split('→').forEach(function (tok) {
      var s = tok.replace(/[*`_]/g, '').replace(/\.+$/, '').trim();
      var tm = /^T[\w\-]+/.exec(s);
      if (tm) out.push(tm[0]);
    });
    return out;
  }
  return [];
}

function readVersion() {
  var src = fs.readFileSync(VPATH, 'utf8');
  var tag = (/tag:\s*"([^"]+)"/.exec(src) || [])[1] || '(unknown)';
  var codename = (/codename:\s*"([^"]+)"/.exec(src) || [])[1] || '';
  return { tag: tag, codename: codename, label: (/label:\s*"([^"]+)"/.exec(src) || [])[1] || '' };
}

function collectShipped() {
  var out = '';
  try { out = sh('git log --pretty=format:%h%x1f%ad%x1f%s --date=short -400'); } catch (e) { out = ''; }
  var builds = [], tooling = [], seen = {};
  out.split(/\r?\n/).forEach(function (l) {
    if (!l.trim()) return;
    var p = l.split('\x1f');
    if (p.length < 3) return;
    var commit = p[0], date = p[1], subject = p.slice(2).join('\x1f').replace(/\r$/, '');
    if (/^Merge /.test(subject)) return;
    var vm = /v\d+\.\d+\.\d+-(?:alpha|beta)\.\d{3}/.exec(subject);
    if (vm) {
      if (!seen[vm[0]]) { seen[vm[0]] = 1; builds.push({ tag: vm[0], date: date, commit: commit, subject: subject }); }
      return;
    }
    var tm = /^(T\d[\w\-]*)\b/.exec(subject);
    if (tm) tooling.push({ ticket: tm[1], date: date, commit: commit, subject: subject });
  });
  return { builds: builds, tooling: tooling };
}

function buildData() {
  var v = readVersion();
  var qmd = fs.readFileSync(QMD, 'utf8');
  var rows = parseQueue(qmd);
  var order = lockedOrder(qmd);
  var shipped = collectShipped();
  var d1 = dev1Status();
  var d2 = dev2Status();
  var dev1Ready = rows.filter(function (r) { return (r.lane === 'dev1' || r.lane === 'dev1+dev2') && r.state === 'ready'; });
  var dev2Ready = rows.filter(function (r) { return (r.lane === 'dev2' || r.lane === 'dev1+dev2') && r.state === 'ready'; });
  dev1Ready.sort(function (a, b) { return a.n - b.n; });
  dev2Ready.sort(function (a, b) { return a.n - b.n; });
  var dev1NextList = (d1 && d1.next) ? d1.next : [];
  var dev2NextList = (d2 && d2.next) ? d2.next : [];
  var dev1Working = (d1 && d1.working && d1.working.ticket) ? d1.working.ticket : (dev1Ready.length ? dev1Ready[0].ticket : null);
  var dev2Working = (d2 && d2.working && d2.working.ticket) ? d2.working.ticket : (dev2Ready.length ? dev2Ready[0].ticket : null);
  var dev1WorkingTitle = (d1 && d1.working && d1.working.ticket) ? d1.working.title || '' : (dev1Ready.length ? dev1Ready[0].title : '');
  var dev2WorkingTitle = (d2 && d2.working && d2.working.ticket) ? d2.working.title || '' : (dev2Ready.length ? dev2Ready[0].title : '');
  var dev1WorkingNote = (d1 && d1.working && d1.working.note) ? d1.working.note : '';
  var dev2WorkingNote = (d2 && d2.working && d2.working.note) ? d2.working.note : '';
  var shipList = [];
  shipped.builds.slice(0, 10).forEach(function (b) {
    shipList.push({ tag: b.tag.replace(/^v/, ''), name: b.codename || b.tag, date: b.date });
  });
  if (d2 && d2.shipped) {
    d2.shipped.slice(0, 5).forEach(function (s) {
      var exists = shipList.some(function (x) { return x.tag === s.ticket || x.name === s.ticket; });
      if (!exists) shipList.push({ tag: s.ticket, name: s.title || s.ticket, date: s.date || TODAY });
    });
  }
  var ticketTitles = {};
  rows.forEach(function (r) { ticketTitles[normKey(r.key)] = r.title || ''; });
  shipped.tooling.forEach(function (t) {
    var nk = normKey(t.ticket);
    if (t.ticket && !ticketTitles[nk]) ticketTitles[nk] = titleOf(t.subject);
  });
  var locked = order.filter(function (t) { return t.indexOf('T') === 0; });
  var lockedNorm = locked.map(normKey);
  var queueItems = [];
  locked.forEach(function (tkey) {
    if (queueItems.length >= 25) return;
    var row = rows.find(function (r) { return normKey(r.key) === normKey(tkey); });
    if (!row) return;
    if (row.state === 'ready' || row.state === 'paused' || row.state === 'blocked') {
      queueItems.push({ order: row.order, ticket: row.ticket, lane: row.lane, state: row.state, title: row.title || '' });
    }
  });
  var extra = rows.filter(function (r) { return (r.state === 'ready' || r.state === 'paused' || r.state === 'blocked') && lockedNorm.indexOf(normKey(r.key)) < 0; });
  extra.sort(function (a, b) { return a.n - b.n; });
  extra.slice(0, 25 - queueItems.length).forEach(function (r) {
    queueItems.push({ order: r.order, ticket: r.ticket, lane: r.lane, state: r.state, title: r.title || '' });
  });
  return {
    generatedAt: TODAY,
    version: { tag: v.tag, codename: v.codename, label: v.label },
    nightrunOrder: order,
    ticketTitles: ticketTitles,
    dev1: { lane: 'code/UI/lore', branch: 'main', mode: 'parallel', updated: (d1 && d1.updated) || TODAY, working: { ticket: dev1Working || '—', title: dev1WorkingTitle || '—', note: dev1WorkingNote }, next: dev1NextList || [], titles: (d1 && d1.titles) || {}, shipped: (d1 && d1.shipped) || [] },
    dev2: { lane: '3D, Audio & Backdrops', branch: (d2 && d2.branch) || 'dev2-media', mode: (d2 && d2.mode) || 'dev2-media', updated: (d2 && d2.updated) || TODAY, working: { ticket: dev2Working || '—', title: dev2WorkingTitle || '—', note: dev2WorkingNote }, next: dev2NextList || [], titles: (d2 && d2.titles) || {}, shipped: (d2 && d2.shipped) || [], mergeRecommended: (!!d2 && d2.mergeRecommended) || gitMergeAhead(), mergeNote: d2 && d2.mergeNote || '' },
    queue: queueItems,
    shippedBuilds: shipped.builds.slice(0, 10).map(function (b) { return { tag: b.tag, date: b.date, subject: b.subject }; }),
    shippedTooling: shipped.tooling.slice(0, 5).map(function (t) { return { ticket: t.ticket, title: t.subject || '—', date: t.date }; })
  };
}


function dev1Status() {
  // preferred: tools/progress/dev1-status.js; legacy fallback: docs/f5-status.dev1.js
  function tryRead(rel) {
    try {
      var raw = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      return evalAssign(raw, 'F5_STATUS_DEV1');
    } catch (e) { return null; }
  }
  return tryRead('tools/progress/dev1-status.js') || tryRead('docs/f5-status.dev1.js') || null;
}

// evaluate `window.<varName> = {...};` in a sandbox; null on any parse error
function evalAssign(src, varName) {
  try {
    var box = { window: {} };
    vm.runInNewContext(String(src || ''), box, { filename: varName + '.js', timeout: 2000 });
    return (box.window && box.window[varName]) || null;
  } catch (e) {
    return null;
  }
}

function dev2Status() {
  // read Dev 2's status from tools/progress/dev2-status.js first, then origin/dev2-media paths, then legacy docs path
  function tryRead(rel) {
    try {
      var raw = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      return evalAssign(raw, 'F5_STATUS_DEV2');
    } catch (e) { return null; }
  }
  var local = tryRead('tools/progress/dev2-status.js') || tryRead('docs/f5-status.dev2.js');
  if (local) return local;
  try {
    var out = sh('git show origin/dev2-media:tools/progress/dev2-status.js 2>/dev/null');
    var gitLocal = evalAssign(out, 'F5_STATUS_DEV2');
    if (gitLocal) return gitLocal;
  } catch (e) { }
  try {
    var out2 = sh('git show origin/dev2-media:docs/f5-status.dev2.js 2>/dev/null');
    return evalAssign(out2, 'F5_STATUS_DEV2');
  } catch (e) { return null; }
}

function gitMergeAhead() {
  try {
    var n = parseInt(sh('git rev-list --count main..origin/dev2-media').trim(), 10);
    return !isNaN(n) ? n > 0 : false;
  } catch (e) { return false; }
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}

function renderProgressTxt(data) {
  var L = [];
  L.push('=== Progress Report - Sinistral Chronicles ===');
  L.push('Generated: ' + data.generatedAt);
  L.push('Current build: ' + data.version.tag + ' — ' + data.version.codename);
  L.push('');
  L.push('Locked Nightrun Order (top 30):');
  data.nightrunOrder.slice(0, 30).forEach(function (t, i) {
    var tt = (data.ticketTitles && data.ticketTitles[normKey(t)]) || '';
    L.push('  ' + (i + 1) + '. ' + t + (tt ? ' - ' + tt : ''));
  });
  L.push('');
  L.push('Dev 1 — main (code/UI/lore)');
  L.push('  Now: ' + (data.dev1.working && data.dev1.working.ticket ? data.dev1.working.ticket + ' — ' + (data.dev1.working.title || '—') : 'No current ticket'));
  if (data.dev1.working && data.dev1.working.note) L.push('  Note: ' + data.dev1.working.note);
  if (data.dev1.next && data.dev1.next.length) L.push('  Next up: ' + data.dev1.next.join(', '));
  L.push('');
  L.push('Dev 2 — dev2-media (3D, Audio & Backdrops)');
  L.push('  Now: ' + (data.dev2.working && data.dev2.working.ticket ? data.dev2.working.ticket + ' — ' + (data.dev2.working.title || '—') : 'No current ticket'));
  if (data.dev2.working && data.dev2.working.note) L.push('  Note: ' + data.dev2.working.note);
  if (data.dev2.next && data.dev2.next.length) L.push('  Next up: ' + data.dev2.next.join(', '));
  if (data.dev2.mergeRecommended) L.push('  ⇄ Merge dev2-media → main recommended' + (data.dev2.mergeNote ? ' — ' + data.dev2.mergeNote : ''));
  L.push('');
  L.push('Queue tickets (top 25, locked order):');
  data.queue.slice(0, 25).forEach(function (r) {
    var st = r.state === 'ready' ? '▶' : (r.state === 'paused' ? '⏸' : (r.state === 'blocked' ? '⛔' : r.state));
    L.push('  ' + (r.order || '') + '. ' + r.ticket + ' [' + r.lane + '] ' + st + ' — ' + (r.title || ''));
  });
  L.push('');
  L.push('Recently shipped builds (last 10):');
  data.shippedBuilds.slice(0, 10).forEach(function (b) {
    var tag = b.tag.replace(/^v/, '');
    var datePart = b.date ? ' (' + b.date + ')' : '';
    L.push('  ' + tag + datePart + ': ' + (b.subject || '').slice(0, 70));
  });
  if (data.shippedTooling && data.shippedTooling.length) {
    L.push('');
    L.push('Tooling-only shipped:');
    data.shippedTooling.forEach(function (t) {
      L.push('  ' + t.ticket + ': ' + (t.title || '') + ' (' + (t.date || TODAY) + ')');
    });
  }
  var openCount = data.queue.filter(function (r) { return r.state === 'ready' || r.state === 'paused'; }).length;
  var blockedCount = data.queue.filter(function (r) { return r.state === 'blocked'; }).length;
  L.push('');
  L.push('Counts: ' + openCount + ' open / ' + (openCount + blockedCount) + ' total (' + blockedCount + ' blocked)');
  return asciiOnly(L.join('\n'));
}

function renderHTML(data) {
  var openCount = data.queue.filter(function (r) { return r.state === 'ready' || r.state === 'paused'; }).length;
  var blockedCount = data.queue.filter(function (r) { return r.state === 'blocked'; }).length;
  var h = [];
  h.push('<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>Progress — Sinistral Chronicles</title>');
  h.push('<style>body{margin:0 auto;max-width:1120px;padding:0 28px 64px;background:#0d1016;color:#e7dcc5;font:15px/1.6 "Segoe UI",system-ui,sans-serif}body *{box-sizing:border-box}header.masthead{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 16px;margin:26px 0 18px;padding-bottom:14px;border-bottom:1px solid #2a323f}h1{margin:0;font:700 24px/1.2 Georgia,"Times New Roman",serif;letter-spacing:0.02em}.brand{display:flex;align-items:baseline;gap:10px;white-space:nowrap}.brand-name{font:600 20px/1.2 Georgia,"Times New Roman",serif;font-style:italic;font-variant:small-caps;color:#c9a25e;letter-spacing:0.14em}.brand-tag{font:600 10px/1 "Segoe UI",system-ui,sans-serif;color:#93a0b4;border:1px solid #2a323f;border-radius:3px;padding:3px 7px;letter-spacing:0.12em;text-transform:uppercase}code{background:#10151d;padding:1px 5px;border-radius:3px;color:#e7dcc5}.p-card{margin:0 0 14px;padding:8px 12px;background:#0f141c;border:1px solid #2a323f;border-radius:4px;font-size:12px}.p-head{color:#c9a25e;font-weight:600;margin-bottom:4px}.p-row{color:#e7dcc5;margin:2px 0}table.pq{width:100%;border-collapse:collapse;font-size:12px}table.pq th{text-align:left;color:#93a0b4;font-weight:600;padding:2px 6px;border-bottom:1px solid #2a323f}table.pq td{padding:2px 6px;border-bottom:1px solid rgba(42,50,63,0.4);vertical-align:top}a{color:#c9a25e}footer{color:#93a0b4;font-size:12px;margin-top:24px}</style></head><body>');
  h.push('<header class="masthead"><div class="brand"><span class="brand-name">Sinistral Chronicles</span><span class="brand-tag">Progress</span></div><h1>F5 Progress Report</h1></header>');
  h.push('<p>Current build: <b>' + escapeHtml(data.version.tag) + '</b>' + (data.version.codename ? ' — ' + escapeHtml(data.version.codename) : '') + ' · generated ' + escapeHtml(data.generatedAt) + '</p>');

  h.push('<h2>Locked Nightrun Order (top 30)</h2><ol>');
  data.nightrunOrder.slice(0, 30).forEach(function (t) {
    var tt = (data.ticketTitles && data.ticketTitles[normKey(t)]) || '';
    h.push('<li><b>' + escapeHtml(t) + '</b>' + (tt ? ' — ' + escapeHtml(tt) : '') + '</li>');
  });
  h.push('</ol>');

  h.push('<h2>Dev 1 — main (code/UI/lore)</h2><div class="p-card"><div class="p-head">Dev 1 — main</div>');
  h.push('<div class="p-row">Now: ' + (data.dev1.working && data.dev1.working.ticket ? escapeHtml(data.dev1.working.ticket) + ' — ' + escapeHtml(data.dev1.working.title || '—') : 'No current ticket') + '</div>');
  if (data.dev1.working && data.dev1.working.note) h.push('<div class="p-row">Note: ' + escapeHtml(String(data.dev1.working.note).slice(0, 120)) + '</div>');
  if (data.dev1.next && data.dev1.next.length) h.push('<div class="p-row">Next up: ' + escapeHtml(data.dev1.next.join(', ')) + '</div>');
  h.push('</div>');

  h.push('<h2>Dev 2 — dev2-media (3D, Audio & Backdrops)</h2><div class="p-card"><div class="p-head">Dev 2 — dev2-media</div>');
  h.push('<div class="p-row">Now: ' + (data.dev2.working && data.dev2.working.ticket ? escapeHtml(data.dev2.working.ticket) + ' — ' + escapeHtml(data.dev2.working.title || '—') : 'No current ticket') + '</div>');
  if (data.dev2.working && data.dev2.working.note) h.push('<div class="p-row">Note: ' + escapeHtml(String(data.dev2.working.note).slice(0, 120)) + '</div>');
  if (data.dev2.next && data.dev2.next.length) h.push('<div class="p-row">Next up: ' + escapeHtml(data.dev2.next.join(', ')) + '</div>');
  if (data.dev2.mergeRecommended) h.push('<div class="p-row">⇄ Merge dev2-media → main recommended' + (data.dev2.mergeNote ? ' — ' + escapeHtml(data.dev2.mergeNote) : '') + '</div>');
  h.push('</div>');

  h.push('<h2>Queue tickets — ' + openCount + ' open / ' + (openCount + blockedCount) + ' shown (' + blockedCount + ' blocked)</h2>');
  h.push('<table class="pq"><tr><th>Order</th><th>Ticket</th><th>Lane</th><th>State</th><th>Title</th></tr>');
  data.queue.slice(0, 25).forEach(function (r) {
    h.push('<tr><td>' + escapeHtml(r.order || '') + '</td><td><b>' + escapeHtml(r.ticket || '') + '</b></td><td>' + escapeHtml(r.lane || '') + '</td><td>' + escapeHtml(r.state || '') + '</td><td>' + escapeHtml(r.title || '') + '</td></tr>');
  });
  h.push('</table>');

  h.push('<h2>Recently Shipped (last 10 builds)</h2><ol>');
  data.shippedBuilds.slice(0, 10).forEach(function (b) {
    h.push('<li><b>' + escapeHtml(b.tag.replace(/^v/, '')) + '</b>' + (b.date ? ' · ' + escapeHtml(b.date) : '') + ': ' + escapeHtml((b.subject || '').slice(0, 80)) + '</li>');
  });
  h.push('</ol>');
  if (data.shippedTooling && data.shippedTooling.length) {
    h.push('<h3>Tooling-only shipped</h3><ol>');
    data.shippedTooling.forEach(function (t) {
      h.push('<li><b>' + escapeHtml(t.ticket || '') + '</b>: ' + escapeHtml(t.title || '') + ' (' + escapeHtml(t.date || '') + ')</li>');
    });
    h.push('</ol>');
  }
  h.push('<footer>Generated ' + escapeHtml(data.generatedAt) + ' · regenerate with <code>Progress.bat</code> or <code>node scripts/gen-progress.js</code></footer>');
  h.push('</body></html>');
  return h.join('\n');
}

var mode = process.argv[2] || '';
var data = buildData();
var txt = renderProgressTxt(data);
fs.writeFileSync(OUT_TXT, txt, 'utf8');
fs.writeFileSync(OUT_HTML, renderHTML(data), 'utf8');
if (mode !== '--quiet') console.log(txt);
console.log('\nWrote ' + OUT_TXT + ' and ' + OUT_HTML);