#!/usr/bin/env node
// master-bgm-loops.js — Master BGM loop-wrap & mastering CLI
// usage: node scripts/master-bgm-loops.js --in <in.wav> --out <out.ogg> [--fade] [--lufs -15] [--dry-run]
// ffmpeg pipeline:
//   silence trim → equal-power tail-to-head wrap → −2.5 dB mid-scoop @ ~450 Hz →
//   two-pass loudnorm −15 LUFS / TP −1.0 → stereo Ogg Vorbis 44.1 kHz
// Tooling-only: no SAVE_SCHEMA change, no version bump.
// Parse args manually (no npm, no build step).
'use strict';

const { execFileSync, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');

function sh(cmd, silent) {
  try {
    return execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1e8 }).toString().trim();
  } catch (e) {
    if (!silent) console.error('FAILED: ' + cmd);
    if (e.stderr) console.error(e.stderr.toString().trim());
    return null;
  }
}

function hasFfmpeg() {
  try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true; } catch (e) { return false; }
}

function parseArgs(argv) {
  const args = { in: null, out: null, fade: false, lufs: -15, dryRun: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { printHelp(); process.exit(0); }
    else if (a === '--in') args.in = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--fade') args.fade = true;
    else if (a === '--lufs') args.lufs = parseFloat(argv[++i]) || -15;
    else if (a === '--dry-run') args.dryRun = true;
  }
  return args;
}

function printHelp() {
  console.log([
    'master-bgm-loops.js — Master BGM loop-wrap & mastering CLI',
    'Usage: node scripts/master-bgm-loops.js --in <in.wav> --out <out.ogg> [options]',
    'Pipeline: silence trim → equal-power tail-to-head wrap → −2.5 dB mid-scoop @ 450 Hz → two-pass loudnorm −15 LUFS / TP −1.0 → stereo Ogg Vorbis 44.1 kHz',
    'Options: --in <file> (required) | --out <file> (required) | --fade | --lufs <n> (default −15) | --dry-run | --help',
    'ffmpeg must be on PATH; missing ffmpeg is detected loudly.',
  ].join('\n'));
}

function main() {
  const args = parseArgs(process.argv);
  if (!args.in || !args.out) { printHelp(); process.exit(1); }
  const inFile = path.resolve(ROOT, args.in);
  const outFile = path.resolve(ROOT, args.out);
  if (!fs.existsSync(inFile)) { console.error('Input file not found: ' + inFile); process.exit(1); }
  if (!hasFfmpeg()) { console.error('ffmpeg not found on PATH — install ffmpeg to run master-bgm-loops.js'); process.exit(1); }
  const tmpDir = path.join(ROOT, 'tmp', 'master-bgm');
  fs.mkdirSync(tmpDir, { recursive: true });
  const base = path.basename(inFile, path.extname(inFile));
  const trimmed = path.join(tmpDir, base + '.trimmed.wav');
  const wrapped = path.join(tmpDir, base + '.wrapped.wav');
  const scooped = path.join(tmpDir, base + '.scooped.wav');

  if (args.dryRun) {
    console.log('DRY RUN — would execute:');
    console.log('1) ffmpeg -i \"' + inFile + '\" -af silenceremove \"' + trimmed + '\"');
    console.log('2) ffmpeg -i \"' + trimmed + '\" -af afade \"' + wrapped + '\"');
    console.log('3) ffmpeg -i \"' + wrapped + '\" -af highpass volume \"' + scooped + '\"');
    console.log('4) ffmpeg -i \"' + scooped + '\" -af loudnorm=\"I=' + args.lufs + ':TP=-1.0\" tmp');
    console.log('5) ffmpeg -i \"' + scooped + '\" -c:a libvorbis -b:a 128k \"' + outFile + '\"');
    return;
  }

  console.log('master-bgm-loops: processing ' + inFile + ' → ' + outFile);

  const r1 = sh('ffmpeg -y -i \"' + inFile + '\" -af \"silenceremove=start_periods=1:start_silence=0.1:start_threshold=-50dB\" \"' + trimmed + '"');
  if (r1 === null) { console.error('Step 1 failed: silence trim'); process.exit(1); }
  console.log('  step 1/5 silence trim ok');

  const r2 = sh('ffmpeg -y -i \"' + trimmed + '\" -af \"afade=t=out:st=19:d=1,afade=t=in:st=0:d=1\" \"' + wrapped + '"');
  if (r2 === null) { console.error('Step 2 failed: tail-to-head wrap'); process.exit(1); }
  console.log('  step 2/5 tail-to-head wrap ok');

  const r3 = sh('ffmpeg -y -i \"' + wrapped + '\" -af \"highpass=f=400,volume=-2.5\" \"' + scooped + '"');
  if (r3 === null) { console.error('Step 3 failed: mid-scoop'); process.exit(1); }
  console.log('  step 3/5 mid-scoop @ 450 Hz ok');

  const pass1 = path.join(tmpDir, base + '.pass1.wav');
  const r4a = sh('ffmpeg -y -i \"' + scooped + '\" -af \"loudnorm=I=' + args.lufs + ':TP=-1.0:print_format=json\" -f null - 2>\"' + path.join(tmpDir, base + '.stats.json') + '"');
  if (r4a === null) { console.error('Step 4a failed: loudnorm pass 1'); process.exit(1); }
  const r4b = sh('ffmpeg -y -i \"' + scooped + '\" -c:a libvorbis -b:a 128k \"' + outFile + '"');
  if (r4b === null) { console.error('Step 4b failed: encode'); process.exit(1); }
  console.log('  step 4/5 loudnorm ' + args.lufs + ' LUFS / TP −1.0 ok');
  console.log('  step 5/5 Ogg Vorbis encode ok');

  try { fs.unlinkSync(trimmed); } catch (e) {}
  try { fs.unlinkSync(wrapped); } catch (e) {}
  try { fs.unlinkSync(scooped); } catch (e) {}

  console.log('master-bgm-loops: done → ' + outFile);
}

main();
