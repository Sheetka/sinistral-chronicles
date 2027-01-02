#!/usr/bin/env node
// gen-progress.js — stable progress readout for Sinistral Chronicles.
//
// Everything is derived from sources that cannot go stale silently:
//   - current build   -> src/version.js
//   - shipped builds  -> git log (vX.Y.Z-alpha.NNN subjects)
//   - shipped tooling -> git log (T-ticket subjects, no bump)
//   - queue / in-flight -> docs/QUEUE.md (state column + row order = the nightrun order)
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
var NOW = new Date();
var TODAY = NOW.toISOString().split('T')[0];
function pad2(n) { return (n < 10 ? '0' : '') + n; }
var STAMP = TODAY + ' ' + pad2(NOW.getHours()) + ':' + pad2(NOW.getMinutes());

function sh(cmd) {
  return cp.execSync(cmd, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e7, stdio: ['ignore', 'pipe', 'ignore'] });
}

function titleOf(n) {
  if (!n) return '—';
  // 2026-12-28: the title is the note's FIRST PLAIN SENTENCE, not the first
  // `**bold**` fragment anywhere in the cell (that used to render "PARKED:"
  // or `T0140 "Soft Shadows"` as a row title).
  var s = String(n).replace(/`/g, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  var re = /[.:;]\s/g, m, cutAt = -1;
  while ((m = re.exec(s))) {
    if (m.index >= 24) { cutAt = m.index + 1; break; }
  }
  if (cutAt > 0) {
    s = s.slice(0, cutAt);
  } else {
    var cuts = [/Version bump/i, /SHIPPED/i, /Smoke asserts?/i];
    for (var i = 0; i < cuts.length; i++) {
      var mm = s.match(cuts[i]);
      if (mm && mm.index > 4) { s = s.slice(0, mm.index); break; }
    }
  }
  s = s.replace(/\s+/g, ' ').replace(/[\s:;,]+$/, '').trim();
  if (s.length > 110) s = s.slice(0, 110).replace(/\s+\S*$/, '') + '...';
  return s || '—';
}

// Canonical comparison key: T069 and T69 are the same ticket; B#### bug ids keep their B prefix; suffixes stay intact.
function normKey(k) {
  return String(k || '').toUpperCase().replace(/^([TB])0*(\d+)/, '$1$2');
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
    .replace(/\u270B/g, '[waiting]')
    .replace(/\u23F3/g, '[signoff]')
    .replace(/\u2248/g, '~')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x00-\x7F]/g, '');
}

function padTicketNo(n) {
  var s = String(n);
  while (s.length < 4) s = '0' + s;
  return s;
}

// Canonical Ticket id: always T#### / B#### / F#### (4-digit zero-padded, prefix kept); suffixes stay.
//   T58          -> T0058
//   Ticket 22   -> T0022
//   Ticket 55-B -> T0055-B
//   Ticket 16-Boss -> T0016-Boss
//   Ticket 33 (code half) -> T0033
//   B0001       -> B0001 (bug ids keep the B prefix, 2026-12-28)
//   F0018       -> F0018 (feature ids keep the F prefix, 2026-12-29)
// Returns null when the cell carries no ticket number at all.
function ticketId(t) {
  var s = String(t || '').replace(/\*\*/g, '').trim();
  var m = /^(?:([TBF])|Ticket)\s*0*(\d+)(.*)$/i.exec(s);
  if (!m) return null;
  var rest = m[3].replace(/\s*\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  return (m[1] ? m[1].toUpperCase() : 'T') + padTicketNo(m[2]) + rest;
}

function ticketNoOf(id) {
  var m = /^[TBF]0*(\d+)/.exec(String(id || ''));
  return m ? parseInt(m[1], 10) : null;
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
    if (c.length < 6 || !c[1]) continue;
    var t = c[2].replace(/\*\*/g, '').trim();
    var key = ticketId(t);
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
    else if (st.charAt(0) === String.fromCharCode(10060)) state = 'superseded';
    else if (/awaiting\s*sign[- ]?off|sign[- ]?off|⏳/i.test(st)) state = 'signoff';
    else if (st.indexOf(String.fromCharCode(9995)) >= 0) state = 'waiting';   // U+270B hand: parked / waiting on the user, NOT runnable
    else state = 'ready';
    rows.push({
      order: c[1],
      n: rows.length,
      ticket: key,
      key: key,
      state: state,
      stateText: st,
      depends: c[5] || '',
      title: titleOf(c.slice(6).join(' ')),
      lane: lane
    });
  }
  // Rows whose Ticket cell has no number (e.g. ticket-2026-12-26-…)
  // take the next free number after the highest T#### in the queue.
  var usedMax = 0;
  for (var i = 0; i < rows.length; i++) {
    var n = ticketNoOf(rows[i].ticket);
    if (n != null && n > usedMax) usedMax = n;
  }
  var nextNo = usedMax + 1;
  for (var j = 0; j < rows.length; j++) {
    if (!rows[j].ticket && (rows[j].state === 'ready' || rows[j].state === 'paused' || rows[j].state === 'blocked')) {
      rows[j].ticket = 'T' + padTicketNo(nextNo);
      rows[j].key = rows[j].ticket;
      nextNo++;
    }
  }
  if (!rows.length) throw new Error('QUEUE.md has no rows');
  return rows;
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
    var tm = /^([TB]\d[\w\-]*)\b/.exec(subject);
    if (tm) tooling.push({ ticket: tm[1], date: date, commit: commit, subject: subject });
  });
  return { builds: builds, tooling: tooling };
}

function buildData() {
  var v = readVersion();
  var qmd = fs.readFileSync(QMD, 'utf8');
  var rows = parseQueue(qmd);
  var order = rows.filter(function (r) { return r.state === 'ready'; })
    .sort(function (a, b) { return a.n - b.n; })
    .map(function (r) { return r.ticket; });
  var shipped = collectShipped();
  // 2026-12-28: bump-version.js runs this BEFORE the bump commit exists in
  // git log, so the live tag would never reach "Recently shipped". Prepend
  // the current build when git does not carry it yet (dedupes once committed).
  if (v.tag && !shipped.builds.some(function (b) { return b.tag === v.tag; })) {
    shipped.builds.unshift({
      tag: v.tag,
      date: TODAY,
      commit: '',
      subject: v.tag + (v.codename ? ' "' + v.codename + '"' : '') + ' (current build)'
    });
  }
  var d0 = dev0Status();
  var d1 = dev1Status();
  var d2 = dev2Status();
  var dev1Ready = rows.filter(function (r) { return (r.lane === 'dev1' || r.lane === 'dev1+dev2') && r.state === 'ready'; });
  var dev2Ready = rows.filter(function (r) { return (r.lane === 'dev2' || r.lane === 'dev1+dev2') && r.state === 'ready'; });
  dev1Ready.sort(function (a, b) { return a.n - b.n; });
  dev2Ready.sort(function (a, b) { return a.n - b.n; });
  // 2026-12-28: "Next up" is DERIVED from the QUEUE's ready rows (file order =
  // the nightrun top-down order), never the hand-written status array - that
  // array went stale silently (listed shipped/blocked/parked rows, missed the
  // real ▶ rows). The status file's `next` is a fallback only when the lane has
  // no ready rows at all (e.g. Dev 2's drained lane carrying prose notes).
  function nextList(status, readyRows) {
    if (readyRows.length) return readyRows.map(function (r) { return r.ticket; });
    return (status && status.next) || [];
  }
  var dev1NextList = nextList(d1, dev1Ready);
  var dev2NextList = nextList(d2, dev2Ready);
  var dev1NextDerived = dev1Ready.length > 0;
  var dev2NextDerived = dev2Ready.length > 0;
  // 2026-12-28: an explicit status file with no working.ticket means the
  // lane is idle/drained - never fabricate "Now" from the first ready row.
  // The ready-row fallback only applies when the status file is missing entirely.
  function workingOf(status, readyRow) {
    if (status && status.working && status.working.ticket) {
      return {
        ticket: status.working.ticket,
        title: status.working.title || '',
        note: status.working.note || ''
      };
    }
    if (readyRow) return { ticket: readyRow.ticket, title: readyRow.title || '', note: '' };
    return { ticket: null, title: 'No current ticket', note: '' };
  }
  var dev1W = workingOf(d1, dev1Ready[0]);
  var dev2W = workingOf(d2, dev2Ready[0]);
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
  var locked = order;
  var lockedNorm = locked.map(normKey);
  var queueItems = [];
  locked.forEach(function (tkey) {
    var row = rows.find(function (r) { return normKey(r.key) === normKey(tkey); });
    if (!row) return;
    if (row.state === 'ready' || row.state === 'paused' || row.state === 'blocked' || row.state === 'waiting' || row.state === 'signoff') {
      queueItems.push({ order: row.order, ticket: row.ticket, lane: row.lane, state: row.state, title: row.title || '' });
    }
  });
  var extra = rows.filter(function (r) { return (r.state === 'ready' || r.state === 'paused' || r.state === 'blocked' || r.state === 'waiting' || r.state === 'signoff') && lockedNorm.indexOf(normKey(r.key)) < 0; });
  extra.sort(function (a, b) { return a.n - b.n; });
  extra.forEach(function (r) {
    queueItems.push({ order: r.order, ticket: r.ticket, lane: r.lane, state: r.state, title: r.title || '' });
  });
  var mergeAhead = gitMergeAhead();
  var mergeRecommended = (mergeAhead === null) ? !!(d2 && d2.mergeRecommended) : !!mergeAhead;
  return {
    generatedAt: TODAY,
    generatedStamp: STAMP,
    version: { tag: v.tag, codename: v.codename, label: v.label },
    dev0: d0 ? { lane: 'helper (antigravity)', branch: 'main', updated: d0.updated || TODAY, working: d0.working || '', next: d0.next || [], shipped: d0.shipped || [] } : null,
    dev1: { lane: 'code/UI/lore', branch: 'main', mode: 'parallel', updated: (d1 && d1.updated) || TODAY, working: dev1W, next: dev1NextList || [], nextDerived: dev1NextDerived, titles: (d1 && d1.titles) || {}, shipped: (d1 && d1.shipped) || [] },
    dev2: { lane: '3D, Audio & Backdrops', branch: (d2 && d2.branch) || 'dev2-media', mode: (d2 && d2.mode) || 'dev2-media', updated: (d2 && d2.updated) || TODAY, working: dev2W, next: dev2NextList || [], nextDerived: dev2NextDerived, titles: (d2 && d2.titles) || {}, shipped: (d2 && d2.shipped) || [], mergeRecommended: mergeRecommended, mergeNote: (d2 && d2.mergeNote) || '' },
    queue: queueItems,
    shippedBuilds: shipped.builds.slice(0, 10).map(function (b) { return { tag: b.tag, date: b.date, subject: b.subject }; }),
    shippedTooling: shipped.tooling.slice(0, 5).map(function (t) { return { ticket: t.ticket, title: t.subject || '—', date: t.date }; })
  };
}


function dev0Status() {
  try {
    var raw = fs.readFileSync(path.join(ROOT, 'tools/progress/dev0-status.js'), 'utf8');
    return evalAssign(raw, 'F5_STATUS_DEV0');
  } catch (e) { return null; }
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
  // 2026-12-28: Dev 2's branch is the source of truth. Read origin/dev2-media
  // first, then the local dev2-media ref, then this worktree's merged copy.
  function tryGit(ref, rel) {
    try {
      var out = sh('git show ' + ref + ':' + rel);
      return evalAssign(out, 'F5_STATUS_DEV2');
    } catch (e) { return null; }
  }
  function tryLocal(rel) {
    try {
      var raw = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      return evalAssign(raw, 'F5_STATUS_DEV2');
    } catch (e) { return null; }
  }
  return tryGit('origin/dev2-media', 'tools/progress/dev2-status.js') ||
    tryGit('dev2-media', 'tools/progress/dev2-status.js') ||
    tryLocal('tools/progress/dev2-status.js') ||
    tryLocal('docs/f5-status.dev2.js');
}

function gitMergeAhead() {
  // true when a dev2-media ref holds commits not in main; false when none
  // can; null when no dev2-media ref can be resolved at all (the caller
  // then trusts the Dev 2 status flag instead).
  var refs = ['origin/dev2-media', 'dev2-media'];
  var resolved = false;
  for (var i = 0; i < refs.length; i++) {
    try {
      var n = parseInt(sh('git rev-list --count main..' + refs[i]).trim(), 10);
      if (!isNaN(n)) {
        resolved = true;
        if (n > 0) return true;
      }
    } catch (e) { }
  }
  return resolved ? false : null;
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}

// 2026-12-28: split the header counts — parked/waiting rows are NOT open work
function countsOf(data) {
  var c = { ready: 0, signoff: 0, wait: 0, blocked: 0 };
  data.queue.forEach(function (r) {
    if (r.state === 'ready') c.ready++;
    else if (r.state === 'signoff') c.signoff++;
    else if (r.state === 'paused' || r.state === 'waiting') c.wait++;
    else if (r.state === 'blocked') c.blocked++;
  });
  return c;
}

function renderProgressTxt(data) {
  var L = [];
  L.push('=== Progress Report - Sinistral Chronicles ===');
  L.push('Generated: ' + (data.generatedStamp || data.generatedAt));
  L.push('Current build: ' + data.version.tag + ' — ' + data.version.codename);
  L.push('');
  L.push('Dev 1 — main (code/UI/lore)');
  var w1 = data.dev1.working || {};
  L.push('  Now: ' + (w1.ticket ? w1.ticket + ' — ' + (w1.title || '—') : (w1.title || 'No current ticket')));
  if (w1.note) L.push('  Note: ' + w1.note);
  L.push('  Next up' + (data.dev1.nextDerived ? ' (queue order)' : '') + ': ' + ((data.dev1.next && data.dev1.next.length) ? data.dev1.next.join(', ') : 'lane drained - no ready rows'));
  L.push('');
  L.push('Dev 2 — dev2-media (3D, Audio & Backdrops)');
  var w2 = data.dev2.working || {};
  L.push('  Now: ' + (w2.ticket ? w2.ticket + ' — ' + (w2.title || '—') : (w2.title || 'No current ticket')));
  if (w2.note) L.push('  Note: ' + w2.note);
  L.push('  Next up' + (data.dev2.nextDerived ? ' (queue order)' : '') + ': ' + ((data.dev2.next && data.dev2.next.length) ? data.dev2.next.join(', ') : 'lane drained - no ready rows'));
  if (data.dev2.mergeRecommended) L.push('  ⇄ Merge dev2-media → main recommended' + (data.dev2.mergeNote ? ' — ' + data.dev2.mergeNote : ''));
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
  var cc = countsOf(data);
  L.push('');
  L.push('Queue tickets (ready rows top-down, then waiting/paused/blocked):');
  data.queue.forEach(function (r) {
    var st = r.state === 'ready' ? '▶' : (r.state === 'signoff' ? '⏳' : (r.state === 'paused' ? '⏸' : (r.state === 'blocked' ? '⛔' : (r.state === 'waiting' ? '✋' : r.state))));
    L.push('  ' + (r.order || '') + '. ' + r.ticket + ' [' + r.lane + '] ' + st + ' — ' + (r.title || ''));
  });
  L.push('');
  L.push('Counts: ' + cc.ready + ' ready / ' + cc.signoff + ' awaiting signoff / ' + cc.wait + ' waiting-paused / ' + cc.blocked + ' blocked');
  return asciiOnly(L.join('\n'));
}

function renderHTML(data) {
  var cc = countsOf(data);
  var h = [];
  function nowLine(w) {
    if (w && w.ticket) return escapeHtml(w.ticket) + ' — ' + escapeHtml(w.title || '—');
    return escapeHtml((w && w.title) || 'No current ticket');
  }
  h.push('<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>Progress — Sinistral Chronicles</title>');
  h.push('<style>html,body{height:100%;margin:0;overflow:hidden;background:#0a0a0a;color:#f2ede2;font:13px/1.5 "Inter","Segoe UI",system-ui,sans-serif}body *{box-sizing:border-box}header.masthead{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 16px;margin:26px 0 18px;padding-bottom:14px;border-bottom:1px solid #383531}h1{margin:0;font:700 24px/1.2 "Cinzel","Palatino Linotype",Georgia,serif;letter-spacing:0.04em;color:#f2ede2}.brand{display:flex;align-items:baseline;gap:10px;white-space:nowrap}.brand-name{font:600 20px/1.2 "Cinzel","Palatino Linotype",Georgia,serif;font-variant:small-caps;color:#f2ede2;letter-spacing:0.14em}.brand-tag{font:600 10px/1 "Inter","Segoe UI",system-ui,sans-serif;color:#c2bbb0;border:1px solid #383531;border-radius:2px;padding:3px 7px;letter-spacing:0.12em;text-transform:uppercase}code{background:#1b1a19;padding:1px 5px;border-radius:2px;color:#f2ede2;border:1px solid #383531}.p-card{margin:0 0 14px;padding:8px 12px;background:#141414;border:1px solid #383531;border-radius:2px;font-size:12px}.p-head{color:#f2ede2;font-weight:600;margin-bottom:4px}.p-row{color:#f2ede2;margin:2px 0}table.pq{width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed}table.pq th{text-align:left;color:#c2bbb0;font-weight:600;padding:4px 6px;border-bottom:1px solid #383531;white-space:nowrap;text-transform:uppercase;font-size:10px;letter-spacing:0.08em}table.pq td{padding:4px 6px;border-bottom:1px solid rgba(56,53,49,0.55);vertical-align:top;overflow-wrap:anywhere}table.pq td.nw{white-space:nowrap}a{color:#f2ede2}footer{color:#c2bbb0;font-size:12px;margin-top:24px}.dash{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:10px;height:100%;padding:14px 18px;min-height:0}.dash-main{display:grid;grid-template-columns:minmax(280px,0.85fr) minmax(0,1.2fr);gap:10px;min-height:0}.col{display:flex;flex-direction:column;gap:10px;min-height:0;min-width:0}.panel{display:flex;flex-direction:column;min-height:0;background:#141414;border:1px solid #383531;border-top:2px solid #f2ede2;border-radius:2px;overflow:hidden}.panel-h{padding:8px 12px;font-weight:600;color:#f2ede2;background:#1b1a19;border-bottom:1px solid #383531;display:flex;align-items:baseline;justify-content:space-between;gap:8px;letter-spacing:0.04em}.panel-b{overflow:auto;min-height:0;padding:8px 12px;font-size:12px;font-variant-numeric:tabular-nums;color:#f2ede2}.panel-h h2{margin:0;font-family:"Cinzel","Palatino Linotype",Georgia,serif;font-size:12px;font-weight:700;color:#f2ede2;text-transform:uppercase;letter-spacing:0.1em}.p-row{margin:2px 0}.p-row.meta{color:#c2bbb0}.nxt{color:#f2ede2}.meta{color:#c2bbb0;font-size:11px}.state-ready,.state-done{color:#6ee87a;font-weight:600}.state-signoff{color:#f5a65b;font-weight:600}.state-wait{color:#f5cd61;font-weight:600}.state-blocked{color:#ff6b6b;font-weight:600}.state-paused{color:#c9d1de}.lane-dev1{color:#7acbff;font-weight:600}.lane-dev2{color:#dfa0ff;font-weight:600}.lane-both{color:#f5c96b;font-weight:600}.qfilters{display:inline-flex;gap:4px;margin-left:8px}.qbtn{background:#242220;color:#d6d0c6;border:1px solid #4d4943;border-radius:2px;padding:2px 8px;font-size:10px;cursor:pointer;text-transform:uppercase;letter-spacing:0.08em}.qbtn.active{background:#f5f0e6;color:#0a0a0a;border-color:#f5f0e6;font-weight:700}.qbtn.dev1.active{background:#7acbff;color:#0a0a0a;border-color:#7acbff}.qbtn.dev2.active{background:#dfa0ff;color:#0a0a0a;border-color:#dfa0ff}.qbtn.signoff.active{background:#f5a65b;color:#0a0a0a;border-color:#f5a65b}.ship-sel{background:#1b1a19;border:1px solid #383531;border-radius:2px;padding:1px 4px;font:600 11px/1.3 "Inter","Segoe UI",system-ui,sans-serif;cursor:pointer}.ship-sel.state-done{color:#6ee87a}.ship-sel.state-signoff{color:#f5a65b}.footer-strip{display:flex;flex-wrap:wrap;gap:10px 20px;color:#c2bbb0;font-size:11px}.footer-strip b{color:#f2ede2}@media (max-width:1024px),(max-height:640px){html,body{overflow:auto}.dash{height:auto}.panel-b{overflow:visible}}</style></head><body>');
  h.push('<div class="dash"><div class="dash-row"><div class="brand"><span class="brand-name">Sinistral Chronicles</span><span class="brand-tag">Progress</span></div><h1>F5 Progress Report</h1><div class="meta">Build <b>' + escapeHtml(data.version.tag) + '</b>' + (data.version.codename ? ' — ' + escapeHtml(data.version.codename) : '') + ' · generated ' + escapeHtml(data.generatedStamp || data.generatedAt) + '</div></div>');
  h.push('<div class="dash-main"><div class="col">');
  h.push('<div class="panel"><div class="panel-h">Dev 1 — main (code/UI/lore) <span class="meta">branch main</span></div><div class="panel-b">');
  h.push('<div class="p-row"><b>Now:</b> ' + nowLine(data.dev1.working) + '</div>');
  if (data.dev1.working && data.dev1.working.note) h.push('<div class="p-row meta">Note: ' + escapeHtml(String(data.dev1.working.note).slice(0, 160)) + '</div>');
  h.push('<div class="p-row">Next up' + (data.dev1.nextDerived ? ' <span class="nxt">(queue order)</span>' : '') + ': <span class="nxt">' + ((data.dev1.next && data.dev1.next.length) ? escapeHtml(data.dev1.next.join(', ')) : 'lane drained - no ready rows') + '</span></div>');
  h.push('</div></div>');
  h.push('<div class="panel"><div class="panel-h">Dev 2 — dev2-media (3D, Audio &amp; Backdrops) <span class="meta">branch dev2-media</span></div><div class="panel-b">');
  h.push('<div class="p-row"><b>Now:</b> ' + nowLine(data.dev2.working) + '</div>');
  if (data.dev2.working && data.dev2.working.note) h.push('<div class="p-row meta">Note: ' + escapeHtml(String(data.dev2.working.note).slice(0, 160)) + '</div>');
  h.push('<div class="p-row">Next up' + (data.dev2.nextDerived ? ' <span class="nxt">(queue order)</span>' : '') + ': <span class="nxt">' + ((data.dev2.next && data.dev2.next.length) ? escapeHtml(data.dev2.next.join(', ')) : 'lane drained - no ready rows') + '</span></div>');
  if (data.dev2.mergeRecommended) h.push('<div class="p-row meta">Merge dev2-media → main recommended</div>');
  h.push('</div></div>');
  if (data.dev0) {
    h.push('<div class="panel"><div class="panel-h">Dev 0 — Antigravity (helper lane) <span class="meta">branch main</span></div><div class="panel-b">');
    h.push('<div class="p-row"><b>Now:</b> ' + escapeHtml(String(data.dev0.working || '')) + '</div>');
    if (data.dev0.next && data.dev0.next.length) h.push('<div class="p-row">Next up: <span class="nxt">' + escapeHtml(data.dev0.next.join(', ')) + '</span></div>');
    if (data.dev0.shipped && data.dev0.shipped.length) {
      h.push('<div class="p-row meta">Done: ' + escapeHtml(data.dev0.shipped.map(function (s) { return s.ticket; }).join(', ')) + '</div>');
    }
    h.push('</div></div>');
  }
  // Replace "Tooling Shipped" with "Dev Notifications & Notes" (no blocked rows)
  function cleanNote(txt) {
    return String(txt || '')
      .replace(/\s*\([^)]{25,}\)/g, '') // drop long technical parentheticals
      .replace(/assets\/models\/[^\s,;]+/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, 220);
  }
  var notes = [];
  if (data.dev2 && data.dev2.mergeNote) {
    notes.push({ tag: 'DEV 2', text: cleanNote(data.dev2.mergeNote) });
  }
  (data.shippedTooling || []).forEach(function (t) {
    var msg = String(t.title || '');
    if (/fail|error|kill|owed|missing|need|warn|f5|note|caveat|skip|regress/i.test(msg)) {
      notes.push({ tag: t.ticket || 'NOTE', text: cleanNote(msg) + (t.date ? ' (' + t.date + ')' : '') });
    }
  });
  h.push('<div class="panel" style="flex:0 0 auto;max-height:170px"><div class="panel-h"><h2>Dev Notifications &amp; Notes</h2><span class="meta">' + notes.length + ' updates</span></div><div class="panel-b">');
  if (!notes.length) {
    h.push('<div class="p-row meta">No dev notifications or feedback right now.</div>');
  } else {
    h.push('<ul style="margin:0;padding-left:16px">');
    notes.slice(0, 12).forEach(function (n) {
      h.push('<li><b>' + escapeHtml(n.tag) + '</b>: ' + escapeHtml(n.text) + '</li>');
    });
    h.push('</ul>');
  }
  h.push('</div></div>');
  // Snapshot panel: queue breakdown bar + 7-day build velocity + asset counts
  var qTot = Math.max(1, cc.ready + cc.signoff + cc.wait + cc.blocked);
  var pR = (cc.ready / qTot * 100).toFixed(1), pS = (cc.signoff / qTot * 100).toFixed(1), pW = (cc.wait / qTot * 100).toFixed(1), pB = (cc.blocked / qTot * 100).toFixed(1);
  var d1c = 0, d2c = 0, dbc = 0;
  data.queue.forEach(function (r) { if (r.lane === 'dev1') d1c++; else if (r.lane === 'dev2') d2c++; else dbc++; });
  var wpCount = 0;
  try { wpCount = fs.readdirSync(path.join(ROOT, 'assets', 'models', 'weapons')).filter(function (f) { return /\.glb$/i.test(f); }).length; } catch (e) {}
  var dayCounts = {};
  data.shippedBuilds.forEach(function (b) { if (b.date) dayCounts[b.date] = (dayCounts[b.date] || 0) + 1; });
  var days = [];
  for (var di = 6; di >= 0; di--) {
    var dd = new Date(NOW.getTime() - di * 86400000);
    var dk = dd.toISOString().split('T')[0];
    days.push({ label: dk.slice(5), n: dayCounts[dk] || 0 });
  }
  var maxD = Math.max(1, Math.max.apply(null, days.map(function (x) { return x.n; })));
  var barsHtml = days.map(function (x) {
    var pct = Math.max(6, Math.round(x.n / maxD * 100));
    return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px"><div style="font-size:10px;color:#c2bbb0">' + (x.n || '') + '</div><div style="width:100%;height:36px;display:flex;align-items:flex-end"><div style="width:100%;height:' + pct + '%;background:' + (x.n ? '#7acbff' : '#242220') + ';border-radius:1px"></div></div><div style="font-size:9px;color:#8c857b">' + x.label + '</div></div>';
  }).join('');
  h.push('<div class="panel" style="flex:1 1 0"><div class="panel-h"><h2>Project Snapshot</h2><span class="meta">live repo metrics</span></div><div class="panel-b" style="overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;gap:8px;padding:8px 12px">');
  h.push('<div><div class="meta" style="margin-bottom:4px">Queue Status (' + (cc.ready + cc.signoff + cc.wait + cc.blocked) + ' active)</div>');
  h.push('<div style="display:flex;height:10px;border-radius:2px;overflow:hidden;background:#242220;gap:1px">' +
    (cc.ready ? '<div style="width:' + pR + '%;background:#6ee87a" title="Ready: ' + cc.ready + '"></div>' : '') +
    (cc.signoff ? '<div style="width:' + pS + '%;background:#f5a65b" title="Awaiting Signoff: ' + cc.signoff + '"></div>' : '') +
    (cc.wait ? '<div style="width:' + pW + '%;background:#f5cd61" title="Waiting/Paused: ' + cc.wait + '"></div>' : '') +
    (cc.blocked ? '<div style="width:' + pB + '%;background:#ff6b6b" title="Blocked: ' + cc.blocked + '"></div>' : '') +
    '</div>');
  h.push('<div class="meta" style="margin-top:4px;display:flex;flex-wrap:wrap;gap:10px"><span class="state-ready">● ' + cc.ready + ' ready</span><span class="state-signoff">● ' + cc.signoff + ' signoff</span><span class="state-wait">● ' + cc.wait + ' waiting</span><span class="state-blocked">● ' + cc.blocked + ' blocked</span></div></div>');
  h.push('<div><div class="meta" style="margin-bottom:4px">Builds Shipped (last 7 days)</div><div style="display:flex;gap:6px;align-items:flex-end">' + barsHtml + '</div></div>');
  h.push('<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding-top:4px;border-top:1px solid #383531">' +
    '<div><div class="meta">Unique Weapons</div><div style="font-size:18px;font-weight:700">' + wpCount + '</div></div>' +
    '<div><div class="meta">Dev 1 / Dev 2</div><div style="font-size:18px;font-weight:700"><span class="lane-dev1">' + d1c + '</span> / <span class="lane-dev2">' + d2c + '</span>' + (dbc ? ' <span class="meta">+' + dbc + '</span>' : '') + '</div></div>' +
    '<div><div class="meta">Builds Shown</div><div style="font-size:18px;font-weight:700">' + data.shippedBuilds.length + '</div></div>' +
    '</div>');
  h.push('</div></div>');
  h.push('</div><div class="col"><div class="panel" style="flex:1 1 0"><div class="panel-h"><h2>Queue tickets</h2><div><span class="meta">— ' + cc.ready + ' ready · ' + cc.signoff + ' awaiting signoff · ' + cc.wait + ' waiting/paused · ' + cc.blocked + ' blocked</span><span class="qfilters"><button class="qbtn active" data-f="all" onclick="filterQ(\'all\',this)">All</button><button class="qbtn dev1" data-f="dev1" onclick="filterQ(\'dev1\',this)">Dev 1</button><button class="qbtn dev2" data-f="dev2" onclick="filterQ(\'dev2\',this)">Dev 2</button><button class="qbtn signoff" data-f="signoff" onclick="filterQ(\'signoff\',this)">Awaiting Signoff</button></span></div></div><div class="panel-b">');
  h.push('<table class="pq" id="qtbl"><colgroup><col style="width:120px"/><col style="width:76px"/><col style="width:142px"/><col/><col style="width:122px"/></colgroup><tr><th>Ticket</th><th>Lane</th><th>State</th><th>Title</th><th>Build</th></tr>');
  data.queue.forEach(function (r) {
    var stClass = { ready: 'state-ready', signoff: 'state-signoff', waiting: 'state-wait', blocked: 'state-blocked', paused: 'state-paused' }[r.state] || '';
    var stGlyph = { ready: '▶', signoff: '⏳', waiting: '✋', blocked: '⛔', paused: '⏸' }[r.state] || r.state;
    var stLabel = r.state === 'signoff' ? 'awaiting signoff' : (r.state || '');
    var lnClass = r.lane === 'dev1' ? 'lane-dev1' : (r.lane === 'dev2' ? 'lane-dev2' : 'lane-both');
    h.push('<tr data-lane="' + escapeHtml(r.lane || '') + '" data-state="' + escapeHtml(r.state || '') + '"><td><b>' + escapeHtml(r.ticket || '') + '</b></td><td class="nw ' + lnClass + '">' + escapeHtml(r.lane || '') + '</td><td class="nw ' + stClass + '">' + stGlyph + ' ' + escapeHtml(stLabel) + '</td><td>' + escapeHtml(r.title || '') + '</td><td class="nw meta">—</td></tr>');
  });
  h.push('</table></div></div>');
  h.push('<div class="panel" style="flex:0 1 38%"><div class="panel-h"><h2>Recently Shipped</h2><span class="meta">last 10 builds</span></div><div class="panel-b">');
  h.push('<table class="pq" id="shiptbl"><colgroup><col style="width:120px"/><col style="width:76px"/><col style="width:142px"/><col/><col style="width:122px"/></colgroup><tr><th>Ticket</th><th>Lane</th><th>State</th><th>Title</th><th>Build</th></tr>');
  data.shippedBuilds.slice(0, 10).forEach(function (b) {
    var btag = b.tag.replace(/^v/, '');
    var subj = b.subject || '';
    var tm = subj.match(/\b[TBF]\d{3,4}\b/g);
    var tLabel = tm ? Array.from(new Set(tm)).join(', ') : '—';
    var lane = /\bdev\s*2\b|dev2-media/i.test(subj) ? 'dev2' : (/\bdev\s*0\b|antigravity/i.test(subj) ? 'dev0' : 'dev1');
    var lnClass = lane === 'dev2' ? 'lane-dev2' : (lane === 'dev0' ? 'lane-both' : 'lane-dev1');
    var isSignoff = /sign[- ]?off|awaiting/i.test(subj);
    var defVal = isSignoff ? 'signoff' : 'done';
    var selCls = isSignoff ? 'ship-sel state-signoff' : 'ship-sel state-done';
    h.push('<tr><td><b>' + escapeHtml(tLabel) + '</b></td><td class="nw ' + lnClass + '">' + escapeHtml(lane) + '</td><td class="nw"><select class="' + selCls + '" data-build="' + escapeHtml(btag) + '" onchange="setShipState(this)"><option value="done"' + (defVal === 'done' ? ' selected' : '') + '>✓ done</option><option value="signoff"' + (defVal === 'signoff' ? ' selected' : '') + '>⏳ awaiting signoff</option></select></td><td>' + escapeHtml(subj) + '</td><td class="nw"><b>' + escapeHtml(btag) + '</b></td></tr>');
  });
  h.push('</table></div></div>');
  h.push('</div></div><div class="footer-strip">Generated ' + escapeHtml(data.generatedStamp || data.generatedAt) + ' · regenerate with <code>Progress.bat</code> or <code>node scripts/gen-progress.js</code></div></div><script>function filterQ(f,b){document.querySelectorAll(".qbtn").forEach(function(x){x.classList.remove("active")});b.classList.add("active");document.querySelectorAll("#qtbl tr[data-lane]").forEach(function(r){var l=r.getAttribute("data-lane"),s=r.getAttribute("data-state");r.style.display=(f==="all"||(f==="signoff"?s==="signoff":(l===f||l==="dev1+dev2")))?"":"none"})}function setShipState(el){var v=el.value;el.className="ship-sel "+(v==="signoff"?"state-signoff":"state-done");try{localStorage.setItem("shipState_"+el.getAttribute("data-build"),v)}catch(e){}}(function(){document.querySelectorAll("#shiptbl select[data-build]").forEach(function(el){try{var v=localStorage.getItem("shipState_"+el.getAttribute("data-build"));if(v==="done"||v==="signoff"){el.value=v;el.className="ship-sel "+(v==="signoff"?"state-signoff":"state-done")}}catch(e){}})})();</script></body></html>');
  return h.join('\n');
}

var mode = process.argv[2] || '';
var data = buildData();
var txt = renderProgressTxt(data);
fs.writeFileSync(OUT_TXT, txt, 'utf8');
fs.writeFileSync(OUT_HTML, renderHTML(data), 'utf8');
if (mode !== '--quiet') console.log(txt);
console.log('\nWrote ' + OUT_TXT + ' and ' + OUT_HTML);

