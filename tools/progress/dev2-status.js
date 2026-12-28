window.F5_STATUS_DEV2 = {
  "updated": "2026-12-28",
  "mode": "parallel",
  "working": null,
  "next": [],
  "titles": {},
  "shipped": [
    {
      "ticket": "T0082",
      "title": "3D armor tiers (cloth/leather/plate) on the v2 char pair",
      "note": "54 eq_<slot>_<class>_t<n> nodes (3 classes x 3 tiers x 6 slots) added to scripts/blender/char_kit.py on the v2 loft envelope, each with the eq_slot glTF extra (60 eq nodes per model incl. the 6 base T0077 ones); 24-96 tris per node, 3,166 tier tris (avg 58.6), both char_male/char_female re-exported at 7,292 tris (17 joints, 12 LINEAR clips); class materials reuse the 9 tint slots (cloth cloak+accent, leather grip+armor, plate armor+accent); cloth legs = rigid robe-skirt loft on hip; report() asserts the 60 eq nodes + tier_tris <= 3800; convert-3d-model.js --check PASS (51 models). No src/ changes, no version bump (Dev 1 lane)."
    },
    {
      "ticket": "char-models-upgrade (2026-12-28 ticket)",
      "title": "char_male/char_female v2 - detailed stylized humanoids",
      "note": "char_kit.py v2 body: new loft() elliptical ring-loft primitive (heel-to-toe boots, calf/forearm bulges, tapered thighs, deltoid caps + cuffs, curbed waist, hem-flare skirt, belt + buckle, capex bust/pec shelf, collar, subdiv-3 head + nose + ears + male jaw widen) inside the v1 envelope so eq_*/id_* seat unchanged; 17-bone CharRig, 12 LINEAR clips, 9 tint slots, rigid weights kept; bevel.soften(width=0) smooth + weighted normals. v2 base 4,126 tris; no Dev 1 wiring needed (same node/clip/slot names)."
    },
    {
      "ticket": "Gate v2 (user request)",
      "title": "3x2 portal redesign + new gate icons",
      "note": "grove_woods v2 (516 tris, twin-trunk living doorway + heart hollow + 6 wisps + wisp leaf-sigil) and dungeon_peak v2 (444 tris, obsidian crag + crypt arch + ruined spire crown + ember sigil), 3.0x2.0 u footprints, same tint slots; ComfyUI ASSET-GATE-ICONS: flood-fill keyed 128x128 assets/sprites/icons/gate_icon_{peak,woods}.png. Dev 1 wiring pending: G/D mount {u,v} in worldMaps.js + icon pack + _drawGateIcons."
    },
    {
      "ticket": "T0127",
      "title": "NPC bust/backdrop WebP compression",
      "note": "9 NPC busts + 3 battle backdrops PNG -> WebP (18.2 MB -> 1.3 MB); validate-art + smoke re-pinned."
    },
    {
      "ticket": "SOUND-BGM-OVERWORLD-5",
      "title": "5 overworld BGM candidates (Soundbox, same mood 5 seeds)",
      "note": "ow_overworld_c1..c5 (seeds 4501-4505) via Soundbox audiocpp-stable-audio-3-small-music; media-autopilot/out/bgm_variants/overworld/; ~40 s seamless loops, stereo 44.1 kHz Vorbis."
    },
    {
      "ticket": "SOUND-BGM-BATTLE-5",
      "title": "5 distinct battle tracks (bt_skirmish / bt_industrial / bt_elite / bt_sinistral / bt_final)",
      "note": "5 distinct battle tracks via Soundbox model audiocpp-stable-audio-3-small-music, seeds 4511-4515; out/bgm_variants/battle/bt_*.ogg; ~39.3-40.3 s seamless loops."
    },
    {
      "ticket": "T0101",
      "title": "Bevel + smooth normals (hero_rig/char_male/char_female/tree_oak/rock_boulder)",
      "note": "New scripts/blender/bevel.py (1-segment chamfer + shade smooth + baked weighted normals); tree_oak 236/300, rock_boulder 80/150, hero_rig 1706 tris."
    }
  ],
  "mergeRecommended": true,
  "mergeNote": "dev2-media holds T0082 armor tiers (54 eq_<slot>_<class>_t<n> tier nodes on the char pair; char_male/char_female 7,292 tris, 17 joints, 12 clips, 60 eq nodes each; --check PASS; NO src/ edits needed to land) PLUS the char-models-upgrade v2 humanoids and the Gate v2 portal meshes + gate icons. Dev 1 merge to-dos: (1) widen Units.setEquipment to exact eq mesh names - equipment[slot] === true currently shows EVERY node of a slot, so the 9 tier variants of a slot would stack until the T0081 eqModel wiring lands; (2) re-pin the T0077 smoke/validate-art char-pair asserts (<=2400 tris / 6 eq_* meshes -> whole model <=8000 / 60 eq_* nodes with eq_slot extras); (3) QUEUE.md row-id drift - main row 0-AC vs dev2 row 0-N, keep the shipped state; (4) Gate v2 to-dos unchanged: G/D portal mount {u,v} in worldMaps.js + gate icon pack + _drawGateIcons; (5) assets/models/town_elcid.* + scripts/blender/town_elcid.py: keep main's T0133 v2 (1,396 tris), discard dev2's old 544-tri copy."
};