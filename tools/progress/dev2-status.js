window.F5_STATUS_DEV2 = {
  "updated": "2026-12-28",
  "mode": "parallel",
  "working": { "ticket": "T0134", "title": "Elcid Building Set v2 look pass (bld_* to the T0133 citadel grammar)", "note": "Parallel mode resumed 2026-12-28: dev2-media fast-forwarded to main 2ebed18 (char v2 + T0082 merged). Dev 2 ready lane: T0134 -> T0135 -> T0136 -> T0137 -> T0138 (authored in G:\\My Drive\\Tickets\\).", "since": "2026-12-28" },
  "next": ["T0136 painted battle backdrops set 2", "T0137 monster mesh v2 look pass", "T0138 Elcid NPC dialogue busts v2", "T0142 high arched bridge meshes + ramp (merge origin/main first; blocks Dev 1 T0143)"],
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
  "mergeRecommended": false,
  "mergeNote": "Consumed in main merge 2ebed18 (2026-12-28): char-models-upgrade v2 humanoids + T0082 armor tiers (54 eq_<slot>_<class>_t<n> nodes, 60 eq nodes / 7,292 tris per model) + the gate icon touch-ups incl. the new gate_icon_village.png all shipped and verified (full smoke + validate-art PASS; Dev 1 landed the merge fallout in the same commit: Units.armorEquipment resolves exact base mesh names so tier variants never stack, smoke 05 char-pair asserts re-pinned 2400/6 -> 8000/60 + 54 tier-name coverage, validate-art tier check). Remaining Dev 1 wiring rows: T0081 armor sets + T0082 armorClass/tier map + Gate v2 mount {u,v}/icon pack/_drawGateIcons. Clean slate: both worktrees sit on 2ebed18; dev2-f5/dev2-code stale refs deleted; media queue ALICE-5 job cancelled. New Dev 2 tickets T0134-T0138 authored 2026-12-28."
};