window.F5_STATUS_DEV2 = {
  "updated": "2026-12-28",
  "mode": "parallel",
  "working": { "ticket": "T0082", "title": "3D modular armor tiers (on hold: new player model pending)", "note": "T0082 held until char_male/char_female player model lands; T0083 armor grafting paused. T0127 NPC bust/backdrop compression complete (18.2 MB → 1.3 MB, WebP)." },
  "next": ["T0127 documented", "T0082 unblocked after model merge"],
  "titles": {},
  "shipped": [
    {
      "ticket": "SOUND-BGM-OVERWORLD-5",
      "title": "5 overworld BGM candidates (Soundbox, same mood 5 seeds)",
      "note": "5 overworld march candidates ow_overworld_c1..c5 (seeds 4501-4505) via Soundbox audiocpp-stable-audio-3-small-music (ACE-Step timed out -> stable-audio-3-small-music default); media-autopilot/out/bgm_variants/overworld/ow_overworld_c1..c5.ogg; ~40 s seamless loops, stereo 44.1 kHz Vorbis; c1 40.9 s / c2 40.0 s / c3 40.0 s / c4 39.2 s / c5 40.2 s"
    },
    {
      "ticket": "SOUND-BGM-BATTLE-5",
      "title": "5 distinct battle tracks (bt_skirmish / bt_industrial / bt_elite / bt_sinistral / bt_final)",
      "note": "5 distinct battle tracks bt_skirmish/bt_industrial/bt_elite/bt_sinistral/bt_final (skirmish 150 BPM D minor, industrial 122 BPM D phrygian, elite 155 BPM E phrygian, sinistral 163 BPM G minor, final 170 BPM C minor) via Soundbox model audiocpp-stable-audio-3-small-music, seeds 4511-4515; media-autopilot/out/bgm_variants/battle/bt_*.ogg; ~39.3-40.3 s seamless loops, stereo 44.1 kHz Vorbis, ~640-700 KB each"
    },
    {
      "ticket": "T0101",
      "title": "Bevel + smooth normals (hero_rig/char_male/char_female/tree_oak/rock_boulder)",
      "note": "New scripts/blender/bevel.py (1-segment chamfer + shade smooth + baked weighted normals; body modifier ordering fixed); tree_oak 236/300, rock_boulder 80/150, hero_rig 1706 tris, char_male 2142 / char_female 2098 tris (within char_kit <=2400 assert); convert-3d-model.js --check PASS all 51 models"
    }
  ],
  "mergeRecommended": false,
  "mergeNote": "Consumed in main merge c77b39b (2026-12-28, session-log-only merge 7dd4693): T0115 char_male/char_female rigs + char_kit.py, the T0090 prop set (8 meshes) AND the T0092 banner/sign set (5 meshes) shipped (complete, --check PASS); T0101 bevel + smooth normals (hero_rig, char_male/char_female, tree_oak, rock_boulder) shipped; T0077/T0082 wiring + prop mounting are Dev 1 src/ lane; music cancelled in Plan mode (11 BGM tickets cancelled, SOUND-01/SOUND-ELCID-CAT remain completed with SFX in-game); T0082 armor unblocks once Dev 1 wires the char pair as the player model (T0077)."
};
