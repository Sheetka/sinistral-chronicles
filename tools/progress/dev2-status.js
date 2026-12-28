window.F5_STATUS_DEV2 = {
  "updated": "2026-12-28",
  "mode": "parallel",
  "working": { "ticket": "T0082", "title": "3D armor tiers (cloth/leather/plate) on the v2 char pair", "note": "UNPARKED - T0077 wiring + char pair live on main. Next Dev 2 ticket: eq_<slot>_<class>_t<n> shells on the v2 loft envelope (fresh session).", "since": "2026-12-28" },
  "next": ["T0082 armor tiers"],
  "titles": {},
  "shipped": [
    {
      "ticket": "char-models-upgrade (2026-12-28 ticket)",
      "title": "char_male/char_female v2 - detailed stylized humanoids",
      "note": "char_kit.py v2 body: new loft() elliptical ring-loft primitive (heel-to-toe boots, calf/forearm bulges, tapered thighs, deltoid caps + cuffs, curbed waist, hem-flare skirt, belt + buckle, capex bust/pec shelf, collar, subdiv-3 head + nose + ears + male jaw widen) inside the v1 envelope so eq_*/id_* seat unchanged; 17-bone CharRig, 12 LINEAR clips, 9 tint slots, rigid weights kept; bevel.soften(width=0) smooth + weighted normals. Both models 4,126 tris (body 2,644) / ~218 KB glb / ~299 KB js; report() asserts 5,000 body / 8,000 whole; convert-3d-model.js --check PASS (51 models). No Dev 1 wiring needed (same node/clip/slot names); F5 = organic heroes, not boxes."
    },
    {
      "ticket": "Gate v2 (user request)",
      "title": "3x2 portal redesign + new gate icons",
      "note": "grove_woods v2 (516 tris, twin-trunk living doorway + heart hollow + 6 wisps + wisp leaf-sigil) and dungeon_peak v2 (444 tris, obsidian crag + crypt arch + ruined spire crown + ember sigil), 3.0x2.0 u footprints, same tint slots; Blender 5.3.1 -> convert-3d-model.js --check PASS (51 models). ComfyUI ASSET-GATE-ICONS: 2 painted 512x512 emblem icons (seeds 1811/1812), flood-fill keyed to transparency + 128x128 -> assets/sprites/icons/gate_icon_{peak,woods}.png. Dev 1 wiring pending: G/D mount {u,v} in worldMaps.js + icon pack (spriteAssets manifest -> embed-textures.js) + _drawGateIcons."
    },
    {
      "ticket": "T0127",
      "title": "NPC bust/backdrop WebP compression",
      "note": "9 NPC busts + 3 battle backdrops PNG -> WebP (18.2 MB -> 1.3 MB); validate-art + smoke re-pinned."
    },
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
  "mergeRecommended": true,
  "mergeNote": "char-models-upgrade (char_male/char_female v2 detailed humanoids, 4,126 tris each, --check PASS, ZERO wiring needed - same node/clip/slot names) PLUS the prior Gate v2 3x2 portal redesign + gate icon sprites all shipped on dev2-media. Dev 1 merge to-dos remain from Gate v2: G/D portal mount {u,v} overrides in worldMaps.js + icon pack (_drawGateIcons wiring). T0082 armor tiers unparked as the next Dev 2 ticket."
};
