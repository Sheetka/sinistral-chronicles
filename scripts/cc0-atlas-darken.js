// scripts/cc0-atlas-darken.js — CC0 atlas dark-gothic prep (Dev 2, F0036/T0182 "meanwhile" pass)
// Darkens + desaturates Quaternius CC0 *_BaseColor.png character/outfit atlases into
// assets/cc0/darkgothic/<pack>/<relative-path> — originals are NEVER modified.
// Requires ffmpeg on PATH. Pure Node (no deps). Run: node scripts/cc0-atlas-darken.js
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CC0 = path.join(ROOT, 'assets', 'cc0', 'quaternius');
const OUT = path.join(ROOT, 'assets', 'cc0', 'darkgothic');
const PACKS = ['base_characters', 'modular_outfits_fantasy'];

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/_BaseColor\.png$/i.test(e.name)) out.push(p);
  }
}

// Simpler, alpha-safe filter chain:
// hue=s=0.72  -> desaturate (keep luma, lower saturation)
// eq=brightness=-0.06 -> darken slightly
// format=rgba -> ensure RGBA output
const vf = 'hue=s=0.72,eq=brightness=-0.06,format=rgba';

function run(src, dst, cb) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  execFile('ffmpeg', ['-y', '-i', src, '-vf', vf, '-pix_fmt', 'rgba', '-frames:v', '1', dst], { windowsHide: true }, (err) => cb(err));
}

let files = [];
for (const pack of PACKS) {
  const packDir = path.join(CC0, pack);
  if (!fs.existsSync(packDir)) { console.log('SKIP missing pack: ' + pack); continue; }
  const sub = [];
  walk(packDir, sub);
  console.log(pack + ': ' + sub.length + ' BaseColor atlas(es)');
  files = files.concat(sub.map((f) => ({ f, pack })));
}
console.log('Total atlases: ' + files.length);

let i = 0, fails = 0;
(function next() {
  if (i >= files.length) {
    console.log('DONE: ' + (files.length - fails) + ' written, ' + fails + ' failed -> ' + OUT);
    process.exit(fails ? 1 : 0);
  }
  const { f, pack } = files[i];
  const rel = path.relative(path.join(CC0, pack), f);
  const dst = path.join(OUT, pack, rel);
  run(f, dst, (err) => {
    if (err) { fails++; console.log('FAIL ' + rel + ': ' + err.message.split('\n')[0]); }
    else console.log('ok  ' + rel);
    i++; next();
  });
})();
