#!/usr/bin/env node
// gen-f5-status.js — regenerate docs/f5-status.js from QUEUE.md + dev notes + f5-latest.js
// Dev 1 reads Dev 2's progress via docs/f5-status.dev2.js (on dev2-media) or the dev2-media SESSION_STATE.md fallback.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const QMD = path.join(ROOT, 'docs', 'QUEUE.md');
const D1 = path.join(ROOT, 'docs', 'f5-status.dev1.js');
const LAT = path.join(ROOT, 'docs', 'f5-latest.js');
const OUT = path.join(ROOT, 'docs', 'f5-status.js');
const TODAY = new Date().toISOString().split('T')[0];

function sh(cmd) {
  return execSync(cmd, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e7, stdio: ['ignore', 'pipe', 'ignore'] });
}

function title(n) {
  if (!n) return '—';
  let s = String(n).replace(/`/g, '').replace(/\*\*/g, '');
  for (const c of [/Version bump/i, /SHIPPED/i, /Smoke asserts?/i, /Dev 1/i, /Dev 2/i]) {
    const m = s.match(c);
    if (m) { s = s.slice(0, m.index); break; }
  }
  const d = s.indexOf('. ');
  if (d > 8 && d < 90) s = s.slice(0, d + 1);
  s = s.trim().replace(/\s+/g, ' ');
  if (s.length > 110) s = s.slice(0, 110).replace(/\s+\S*$/, '') + '…';
  return s || '—';
}

function rowKey(s) {
  const t = String(s || '').trim();
  if (/^T[\w\-]*$/.test(t)) return t;
  return 'T' + t.replace(/^Ticket\s*/, '');
}

function parseQueue(raw) {
  const ls = raw.split(/\r?\n/);
  let sp = ls.findIndex(l => l.includes('|------:'));
  if (sp < 0) throw new Error('no sep');
  const rows = [];
  for (let i = sp + 1; i < ls.length; i++) {
    const l = ls[i].trim();
    if (!l.startsWith('|')) continue;
    const c = l.split('|').map(x => x.trim());
    // T073: accept the dashed 0-x priority orders (0-0, 0-1 ...) as well as plain numbers
    if (c.length < 6 || !/^\d+(?:-\d+)?$/.test(c[1])) continue;
    const t = c[2].replace(/\*\*/g, '').trim();
    const tags = c[3].match(/\[[^\]]+\]/g) || [];
    const lane = tags.includes('[3d-blender]') ? 'dev2' : (tags.some(t => /\[code\]|\[lore\]|\[bosses\]|\[combat\]/.test(t)) ? 'dev1' : 'dev2');
    const open = !/^✅$/.test(c[4]);
    const n = c.slice(5).join('|').trim();
    const ord = c[1];
    rows.push({ o: /^\d+$/.test(ord) ? parseInt(ord, 10) : ord, n: parseFloat(ord.replace('-', '.')) || 0, t: t, g: tags, l: lane, s: c[4], open: open, title: title(n), dep: c[5] || '' });
  }
  if (!rows.length) throw new Error('no rows');
  return rows;
}

function order(raw) {
  for (const line of raw.split(/\r?\n/)) {
    if (!line.includes('Locked nightrun order')) continue;
    // anchor on the phrase itself - the queue header carries other colons earlier in the line
    const m = /Locked nightrun order[^:]*:\s*(.+)$/.exec(line.replace(/\*\*/g, ''));
    if (!m || !m[1]) continue;
    // drop the trailing ". (...)" note after the arrow chain, then split the chain
    const chain = m[1].replace(/\.\s*\(.*\)\s*\.?\s*$/, '');
    return chain.split('→').map(s => s.replace(/[*`_]/g, '').replace(/\.+$/, '').trim()).filter(Boolean);
  }
  return [];
}

// escape a literal fragment before it is built into a RegExp source
function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// evaluate a window.<varName> = {...}; status file in its own sandbox. The old
// new Function('return ' + tail) form threw a bare SyntaxError on any stray
// text after the object; a malformed file now simply reads as no status yet.
function evalAssign(src, varName) {
  try {
    const box = { window: {} };
    vm.runInNewContext(String(src || ''), box, { filename: varName + '.js', timeout: 2000 });
    return (box.window && box.window[varName]) || null;
  } catch (e) {
    return null;
  }
}

function dev1Status() {
  let d1 = null;
  try {
    const raw = fs.readFileSync(D1, 'utf8');
    d1 = evalAssign(raw, 'F5_STATUS_DEV1');
  } catch (e) {}
  return d1 || {};
}

function dev2Status() {
  let d2 = null;
  // Dev 1 on `main` reads Dev 2's latest status from the dev2-media branch first
  try {
    const out = sh('git show origin/dev2-media:docs/f5-status.dev2.js');
    d2 = evalAssign(out, 'F5_STATUS_DEV2');
  } catch (e) {}
  if (!d2) {
    try {
      const raw = fs.readFileSync(path.join(ROOT, 'docs', 'f5-status.dev2.js'), 'utf8');
      d2 = evalAssign(raw, 'F5_STATUS_DEV2');
    } catch (e) {}
  }
  if (!d2) {
    // Fallback: newest entry in origin/dev2-media:SESSION_STATE.md + last commits
    let ss = '';
    try { ss = sh('git show origin/dev2-media:SESSION_STATE.md'); } catch (e) {}
    d2 = { lane: '3D, Audio & Backdrops', branch: 'dev2-media', mode: 'dev2-media', updated: null, working: {}, next: [], titles: {}, shipped: [], mergeRecommended: false, mergeNote: 'Dev 2 has not posted docs/f5-status.dev2.js yet' };
    const lines = ss.split(/\r?\n/);
    let hi = -1;
    for (let i = 0; i < lines.length; i++) { if (/^##\s+\d{4}-\d{2}-\d{2}\b/.test(lines[i])) { hi = i; break; } }
    if (hi >= 0) {
      try {
        const hm = lines[hi].match(/^##\s+(\d{4}-\d{2}-\d{2})/);
        d2.updated = hm ? hm[1] : null;
        let sec = [];
        for (let i = hi + 1; i < lines.length; i++) { if (/^##\s/.test(lines[i])) break; sec.push(lines[i]); }
        const allTickets = [];
        for (const l of sec) {
          const m = /Ticket\s+(\d[\w\-]*)/.exec(l);
          if (m) allTickets.push('T' + m[1]);
        }
        d2.next = allTickets.slice(0, 4);
        // guard the fallback matcher: an empty section used to crash on allTickets[0],
        // and the ticket text is escaped so it can never break the RegExp parser
        if (allTickets.length) {
          const re = new RegExp('Ticket\\s+' + escapeRe(allTickets[0].slice(1)) + '\\s+([^—;]*)', 'i');
          const mm = re.exec(sec.find(l => /Next\s*▶?\s*in Dev Queue 2/.test(l)) || '');
          d2.working = { ticket: allTickets[0], title: (mm && mm[1].trim()) || 'Dev 2 work', note: 'Dev 2 progress recovered from dev2-media SESSION_STATE.md (no f5-status.dev2.js posted yet)', since: d2.updated };
        }
      } catch (e) { /* a malformed SESSION_STATE never blocks the status file */ }
    }
    if (!d2.working.ticket && d2.next.length) d2.working = { ticket: d2.next[0], title: 'Dev 2 work', note: 'Dev 2 progress recovered from dev2-media SESSION_STATE.md', since: d2.updated };
    if (!d2.working.ticket && !d2.next.length) {
      // QUEUE.md derivation: show the ready [3d-blender] lane so Dev 2's card reflects
      // the parallel-run queue even when no dev2 status file / SESSION_STATE entry exists.
      try {
        const qrows = parseQueue(fs.readFileSync(QMD, 'utf8'));
        const d2rows = qrows.filter(r => r.g.includes('[3d-blender]') && !r.g.includes('[code]') && r.s === '▶');
        if (d2rows.length) {
          d2rows.sort((a, b) => a.n - b.n);
          d2.working = { ticket: d2rows[0].t, title: d2rows[0].title || 'Dev 2 work', note: d2rows.length + ' 3D ticket(s) ready in Dev Queue 2', since: d2.updated };
          d2.next = d2rows.slice(0, 4).map(r => r.t);
        }
      } catch (e) {}
    }
    try {
      const log = sh('git log origin/dev2-media -8 --pretty=%s');
      const seen = new Set();
      for (const s of log.split(/\r?\n/)) {
        const t = s.trim(); if (!t) continue;
        const m = /Ticket\s+(\d[\w\-]*)\s*:\s*(.+)/.exec(t);
        if (m) { const k = 'T' + m[1]; if (!seen.has(k)) { seen.add(k); d2.shipped.push({ ticket: k, title: title(m[2]) }); } }
      }
    } catch (e) {}
  }
  // Always recompute the merge flag from git, regardless of what the status file says
  let ahead = 0;
  try { ahead = parseInt(sh('git rev-list --count main..origin/dev2-media').trim(), 10) || 0; } catch (e) { ahead = 0; }
  d2.mergeRecommended = ahead > 0;
  d2.mergeNote = ahead > 0 ? ahead + ' commit(s) on dev2-media are not in main yet' : 'dev2-media is fully merged into main';
  return d2;
}

function readDev2Status() {
  return dev2Status();
}

const qmd = fs.readFileSync(QMD, 'utf8');
const rows = parseQueue(qmd);
const orderList = order(qmd);

const d1 = dev1Status();
const d2 = readDev2Status();

const wt = new Set();
if (d1.working && d1.working.ticket) wt.add(rowKey(d1.working.ticket));
if (d2.working && d2.working.ticket) wt.add(rowKey(d2.working.ticket));
if (d2.next) d2.next.forEach(t => wt.add(rowKey(t)));

const queue = rows.map(r => {
  const key = rowKey(r.t);
  const working = wt.has(key);
  let t = r.title;
  const td = (d1.titles || {})[key];
  if (td) t = td;
  const tdd = (d2.titles || {})[key];
  if (tdd) t = tdd;
  return Object.assign({}, r, { working: working, title: t });
}).sort((a, b) => a.n - b.n);

const lat = fs.readFileSync(LAT, 'utf8');
let latest = { tag: null, name: null };
const bm = lat.match(/builds:\s*\[/);
if (bm) {
  const fo = lat.substring(bm.index).match(/\{\s*tag:\s*'([^']+)'\s*,\s*code:[^}]*?name:\s*'([^']+)'/);
  if (fo) { latest.tag = fo[1]; latest.name = fo[2]; }
}
let d1ship = (d1.shipped || []);
if (!d1ship.length) {
  const bs = [];
  const re = /\{\s*tag:\s*'([^']+)'(?:[\s\S]{0,200}?)name:\s*'([^']+)'/g;
  let mm;
  while ((mm = re.exec(lat)) && bs.length < 3) bs.push({ tag: mm[1], name: mm[2] });
  d1ship = bs;
}
if (!d1ship.length) d1ship = [{ tag: 'v0.8.28-alpha.001', name: '—' }];

let d2ship = (d2.shipped || []);
if (!d2ship.length) {
  const media = queue.filter(r => r.l === 'dev2').filter(r => r.s === '✅').slice(0, 3).map(r => ({ ticket: r.t.replace(/^Ticket\s*/, 'T'), title: r.title || '—' }));
  d2ship = media.length ? media : [{ ticket: '—', title: 'No shipped items yet' }];
}

const S = {
  generatedAt: TODAY,
  newestBuild: latest,
  nightrunOrder: orderList,
  dev1: { lane: 'code/UI/lore', branch: 'main', mode: (d1.mode || 'parallel'), updated: (d1.updated || TODAY), working: d1.working || { ticket: 'T68', title: 'Master BGM loop-wrap & mastering CLI', note: '...', since: TODAY }, next: d1.next || ['T68', 'T55-B', 'T22'], titles: d1.titles || {}, shipped: d1ship },
  dev2: { lane: d2.lane || '3D, Audio & Backdrops', branch: d2.branch || 'dev2-media', mode: d2.mode || 'dev2-media', updated: d2.updated || TODAY, working: d2.working || { ticket: '—', title: '—', note: 'No status note yet; waiting for Dev 2 to post one.', since: TODAY }, next: d2.next || [], titles: d2.titles || {}, shipped: d2ship, mergeRecommended: !!(d2.mergeRecommended), mergeNote: d2.mergeNote || '' },
  queue: queue
};
// staleness guard for Dev 1: if the status file wasn't refreshed after the latest bump, remind to update it
if (d1.updated && d1.updated < TODAY && S.dev1.working && S.dev1.working.note) {
  S.dev1.working.note = '⚠ status file older than newest build — refresh docs/f5-status.dev1.js; ' + S.dev1.working.note;
}
fs.writeFileSync(OUT, 'window.F5_STATUS = ' + JSON.stringify(S, null, 2) + ';\n// generated by gen-f5-status.js');
console.log('Wrote ' + OUT + ' | rows:' + S.queue.length + ' open:' + S.queue.filter(r => r.open).length);
