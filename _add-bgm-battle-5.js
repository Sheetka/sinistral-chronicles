// _add-bgm-battle-5.js — upsert SOUND-BGM-BATTLE-5: 5 distinct battle tracks
// (bt_skirmish / bt_industrial / bt_elite / bt_sinistral / bt_final) in
// out/bgm_variants/battle/. Model: audiocpp-stable-audio-3-small-music (BGM
// default in the updated sound-worker.js; audiocpp-ace-step times out).
'use strict';
const fs = require('fs');
const QUEUE_PATH = __dirname + '/queue.json';
function readQueue() {
  let raw = fs.readFileSync(QUEUE_PATH, 'utf8');
  if (raw.charCodeAt(0) === 0xFEFF) raw = raw.slice(1);
  return JSON.parse(raw);
}
function writeQueue(q) { fs.writeFileSync(QUEUE_PATH, JSON.stringify(q, null, 2) + '\n'); }

const bgmModel = 'audiocpp-stable-audio-3-small-music';
const commonTail =
  ' warm modern dark production, strictly instrumental, no chiptune, no vocals. Seamless loopable, bar-aligned loop point, no fade-out, no silence tail.';
const positives = [
  'Aggressive fast gothic combat theme, 150 BPM, D minor, gritty and driven, with a clear, memorable lead melody up front on sharp harpsichord and lead-synth riff hook; punchy heavy drums, distorted bass, aggressive staccato strings, heroic yet tragic string melody answers.',
  'Oppressive percussion-first dark gothic industrial horror battle, 122 BPM, D phrygian; booming war drums driving the rhythm, scraping iron chains, heavy anvil clangs, low ominous string drone, dissonant brass stabs and an eerie minimal violin melody.',
  'Brutal oppressive gothic boss battle theme, 155 BPM, E phrygian, heavy low-end; chugging low-tuned guitars and synths, thunderous war drums, growling low brass, tense chromatic string trills and a menacing French horn lead motif.',
  'High-intensity gothic symphonic metal boss theme, 163 BPM, G minor; virtuosic baroque pipe organ and harpsichord runs battling heavy drums, a soaring tragic lead violin with overdriven guitar, and an ominous choir.',
  'Apocalyptic final boss theme, 170 BPM, C minor, multi-phase gothic climax; full dark orchestra, massive cathedral organ, roaring choir, industrial percussion and pounding timpani weaving into an overwhelming finale.'
];

const jobs = [
  { id: 'bt_skirmish', dur: 150, pos: positives[0] },
  { id: 'bt_industrial', dur: 122, pos: positives[1] },
  { id: 'bt_elite', dur: 155, pos: positives[2] },
  { id: 'bt_sinistral', dur: 163, pos: positives[3] },
  { id: 'bt_final', dur: 170, pos: positives[4] }
];
const jobsOut = [];
let seed = 4510;
for (const t of jobs) {
  seed++;
  jobsOut.push({
    id: t.id,
    file: 'bgm_variants/battle/' + t.id + '.ogg',
    assetClass: 'bgm',
    model: bgmModel,
    positive: t.pos + '. ' + commonTail,
    duration_s: 40,
    steps: 8,
    cfg: 1.0,
    variations: 1,
    seed: seed,
    status: 'queued'
  });
}

const ticket = {
  id: 'SOUND-BGM-BATTLE-5',
  title: '5 distinct battle tracks (bt_skirmish / bt_industrial / bt_elite / bt_sinistral / bt_final)',
  source: 'user request — 5 different-sounding overworld-adjacent battle BGM songs via Soundbox',
  kind: 'sound-creation',
  tag: '[sound-creation]',
  autopilot: 'eligible',
  status: 'queued',
  trigger: 'start audio creation',
  note: 'SOUND-BGM-BATTLE-5 - 5 tracks x 1 distinct battle variant (skirmish / industrial / elite / sinistral / final), model audiocpp-stable-audio-3-small-music, steps=8, cfg=1.0, instrumental, no lyrics, seeds 4511-4515.',
  lock: { owner: null, since: null },
  defaults: {}, style: {},
  jobs: jobsOut
};

let q = readQueue();
const idx = q.findIndex(function (t) { return t.id === ticket.id; });
if (idx >= 0) q[idx] = ticket; else q.push(ticket);
writeQueue(q);
console.log('upserted ' + ticket.id + ' (jobs=' + ticket.jobs.length + ')');
console.log('done');
