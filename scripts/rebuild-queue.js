#!/usr/bin/env node
/* Rebuild docs/QUEUE.md with the Player Model + Gear First block at top of ready lanes. */
const fs = require('fs');
const path = require('path');
const QUEUE_FILE = path.join(__dirname, '..', 'docs', 'QUEUE.md');
const raw = fs.readFileSync(QUEUE_FILE, 'utf8');
const lines = raw.split('\n');
let tableStart = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('| Order | Ticket |')) { tableStart = i; break; }
}
if (tableStart === -1) { console.error('Table header not found'); process.exit(1); }
const headerLines = lines.slice(0, tableStart + 1);
const rowLines = lines.slice(tableStart + 2);
const rows = [];
for (const line of rowLines) {
  if (!line.startsWith('|')) continue;
  const parts = line.split('|').slice(1, -1).map(s => s.trim());
  if (parts.length < 6) continue;
  const [order, ticket, tags, state, depends, notes] = parts;
  rows.push({ order, ticket, tags, state, depends, notes, raw: line });
}
const shipped = rows.filter(r => r.state === '✅');
const cancelled = rows.filter(r => r.state === '❌');
const blocked = rows.filter(r => r.state === '⛔');
const parked = rows.filter(r => r.state === '⏸');
const waiting = rows.filter(r => r.state === '✋');
let ready = rows.filter(r => r.state === '▶');
const unknown = rows.filter(r => !['✅','❌','⛔','⏸','✋','▶'].includes(r.state));
console.log(`Parsed: shipped=${shipped.length}, cancelled=${cancelled.length}, blocked=${blocked.length}, parked=${parked.length}, waiting=${waiting.length}, ready=${ready.length}, unknown=${unknown.length}`);
const flipReadyToShipped = ['T0157', 'T0162'];
const flipReadyToCancelled = ['T0161', 'T0171'];
ready = ready.map(r => {
  const tid = r.ticket.replace(/\*\*/g,'').trim();
  if (flipReadyToShipped.includes(tid)) return {...r, state: '✅'};
  if (flipReadyToCancelled.includes(tid)) return {...r, state: '❌'};
  return r;
});
const newlyShipped = ready.filter(r => r.state === '✅');
const newlyCancelled = ready.filter(r => r.state === '❌');
ready = ready.filter(r => r.state === '▶');
const allShipped = [...shipped, ...newlyShipped];
const allCancelled = [...cancelled, ...newlyCancelled];
const dev2ReadyOrder = [
  'T0170', 'T0172', 'F0036', 'T0168', 'F0041', 'F0025', 'F0012', 'F0013', 'T0159', 'F0022', 'F0021',
];
const dev1ReadyOrder = [
  'T0172', 'B0008', 'F0014', 'F0015', 'F0005', 'F0031', 'B0015', 'F0023', 'F0029', 'F0028',
  'F0026', 'F0030', 'B0006', 'F0035', 'F0039', 'F0040', 'F0041', 'F0032', 'F0033', 'F0034',
  'F0037', 'F0038',
];
function findReady(ticketId) {
  const clean = ticketId.replace(/\*\*/g,'').trim();
  return ready.find(r => r.ticket.replace(/\*\*/g,'').trim() === clean);
}
const newDev2Ready = [];
const newDev1Ready = [];
const used = new Set();
for (const tid of dev2ReadyOrder) {
  const r = findReady(tid);
  if (r) { newDev2Ready.push(r); used.add(r.raw); } else { console.warn('Dev2 ready not found:', tid); }
}
for (const tid of dev1ReadyOrder) {
  const r = findReady(tid);
  if (r) { newDev1Ready.push(r); used.add(r.raw); } else { console.warn('Dev1 ready not found:', tid); }
}
const remainingReady = ready.filter(r => !used.has(r.raw));
console.log('Remaining ready rows not in plan:', remainingReady.length);
remainingReady.forEach(r => console.log('  ', r.ticket, r.state));
const existingTickets = new Set();
for (const r of [...allShipped, ...allCancelled, ...blocked, ...parked, ...waiting, ...newDev2Ready, ...newDev1Ready, ...remainingReady]) {
  existingTickets.add(r.ticket.replace(/\*\*/g,'').trim());
}
const newRowsToAdd = [
  { ticket: 'B0015', tags: '[bug] [code]', depends: 'F0020 ✅', notes: 'Fix VictoryReveal row-by-row animation; each loot row staggers in sequentially; mouse-hold fast-forward works across all rows. Ticket B0015.' },
  { ticket: 'T0172', tags: '[code] [3d-blender]', depends: 'T0170 ✅', notes: 'Player model + Gear First: wire base_hero meshes into creator/party paper-doll; wp_crossbow/wp_wand/wp_warhammer/shield_kite/shield_tower + plate_t1_<slot> icon wiring.' },
  { ticket: 'F0032', tags: '[code]', depends: '—', notes: 'Player gear live 3D preview panel in creator (equipped weapon/armor on base_hero).' },
  { ticket: 'F0033', tags: '[code]', depends: '—', notes: 'Per-weapon stance/attack clip switching (crossbow/wand/warhammer, clips from T0170).' },
  { ticket: 'F0034', tags: '[code]', depends: '—', notes: 'shield_kite / shield_tower equip visuals + block animation wiring.' },
  { ticket: 'F0035', tags: '[code]', depends: '—', notes: 'Iron plate t2 visual distinctness (darker metal tint, engraved trim) vs Bronze t1.' },
  { ticket: 'F0036', tags: '[3d-blender]', depends: 'T0170 ✅', notes: 'Bronze/Iron weapon & shield mesh variants on base_hero rig (Dev 2).' },
  { ticket: 'F0037', tags: '[code]', depends: '—', notes: 'Steel plate t3 visual distinctness (polished steel, filigree) vs Iron t2.' },
  { ticket: 'F0038', tags: '[code]', depends: '—', notes: 'Armor set bonus tooltips + full-set equipped UI indicator.' },
  { ticket: 'F0039', tags: '[code]', depends: '—', notes: 'Weapon mastery passive tree skeleton (per weapon family).' },
  { ticket: 'F0040', tags: '[code]', depends: '—', notes: 'Shield bash skill + cooldown + animation event wiring.' },
  { ticket: 'F0041', tags: '[code]', depends: 'F0041 (mesh) ✅', notes: 'Dev 1 code wiring for F0041 weapon/shield variant meshes: eqModel mapping + setGear toggles.' },
];
function makeRow(order, ticket, tags, state, depends, notes) {
  return { order, ticket, tags, state, depends, notes };
}
for (const nr of newRowsToAdd) {
  if (existingTickets.has(nr.ticket)) continue;
  existingTickets.add(nr.ticket);
  const row = makeRow('NEW', `**${nr.ticket}**`, `\`${nr.tags}\``, '▶', nr.depends, nr.notes);
  if (nr.tags.includes('[3d-blender]')) newDev2Ready.push(row); else newDev1Ready.push(row);
}
const finalRows = [
  ...allShipped, ...allCancelled, ...blocked, ...parked, ...waiting,
  ...newDev2Ready, ...newDev1Ready, ...remainingReady, ...unknown,
];
function orderLabel(idx) {
  let n = idx, s = '';
  while (true) {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
    if (n < 0) break;
  }
  return '0-' + s;
}
const outLines = [...headerLines];
finalRows.forEach((r, i) => {
  outLines.push(`| ${orderLabel(i)} | ${r.ticket} | ${r.tags} | ${r.state} | ${r.depends} | ${r.notes} |`);
});
fs.writeFileSync(QUEUE_FILE, outLines.join('\n') + '\n', 'utf8');
console.log('QUEUE.md rebuilt with', finalRows.length, 'rows.');