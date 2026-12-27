// _add-bgm-overworld-5.js — upsert SOUND-BGM-OVERWORLD-5: 5 overworld-candidate
// BGM jobs (same dark overworld march mood, 5 seeds) in out/bgm_variants/overworld/.
// Seeds continue after the Ticket-27 (4300-4377) and clear-melody (4401-4426) ranges.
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
const positive =
  'Dark gothic fantasy overworld march theme, 116 BPM, D minor, relentless brooding dark march with a clear, memorable, singable lead melody up front on solo oboe and French horn; driving cello ostinato, heroic yet tragic French horn melody, heavy war snare accenting beats two and three, harp and nylon guitar arpeggios, warm symphonic strings, melodic walking bass, atmospheric wind pad; warm modern orchestral studio production, strictly instrumental, no chiptune, no vocals. Track: overworld candidates (5 x same dark overworld march, 40 s). Seamless loopable, bar-aligned loop point, no fade-out, no silence tail.';

const jobs = [];
for (let i = 1; i <= 5; i++) {
  jobs.push({
    id: 'ow_overworld_c' + i,
    file: 'bgm_variants/overworld/ow_overworld_c' + i + '.ogg',
    assetClass: 'bgm',
    model: bgmModel,
    positive: positive,
    duration_s: 40,
    steps: 8,
    cfg: 1.0,
    variations: 1,
    seed: 4500 + i,
    status: 'queued'
  });
}

const ticket = {
  id: 'SOUND-BGM-OVERWORLD-5',
  title: 'Overworld BGM candidates — 5 takes of the classic overworld march (same mood, 5 seeds)',
  source: 'user request — 5 overworld BGM songs (same mood, 5 seeds) via Soundbox',
  kind: 'sound-creation',
  tag: '[sound-creation]',
  autopilot: 'eligible',
  status: 'queued',
  trigger: 'start audio creation',
  note: 'SOUND-BGM-OVERWORLD-5 - 5 tracks x 1 overworld-candidate variant (same dark overworld march mood, 5 seeds). Stable Audio 3.0 Small Music (audiocpp-stable-audio-3-small-music), steps=8, cfg=1.0, instrumental, no lyrics, seeds 4501-4505.',
  lock: { owner: null, since: null },
  defaults: {}, style: {},
  jobs
};

let q = readQueue();
const idx = q.findIndex(function (t) { return t.id === ticket.id; });
if (idx >= 0) q[idx] = ticket; else q.push(ticket);
writeQueue(q);
console.log('upserted ' + ticket.id + ' (jobs=' + ticket.jobs.length + ', seeds 4501-4505)');
console.log('done');
