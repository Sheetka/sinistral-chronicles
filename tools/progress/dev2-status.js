window.F5_STATUS_DEV2 = {
  "updated": "2026-12-28",
  "mode": "parallel",
  "working": { "ticket": "T0135", "title": "Battlefield midground prop kit (5 bg_* silhouettes)", "note": "T0134 shipped this session: the 10 bld_* Elcid buildings rebuilt to the T0133 citadel grammar (bld_kit.py taper + merlon/buttress/frame_win/arch/moss_tuft helpers), 452-1046 tris each, --check PASS 51 models. Dev 2 ready lane: T0135 -> T0136 -> T0137 -> T0138.", "since": "2026-12-28" },
  "next": ["T0136 painted battle backdrops set 2", "T0137 monster mesh v2 look pass", "T0138 Elcid NPC dialogue busts v2"],
  "titles": {},
  "shipped": [
    {
      "ticket": "T0134",
      "title": "Elcid Building Set v2 look pass (bld_* to the T0133 citadel grammar)",
      "note": "All 10 bld_* models rebuilt via scripts/blender/bld_kit.py + per-building wrappers: new taper() primitive + merlon/buttress/frame_win/arch/moss_tuft grammar helpers; every building gains a battered plinth, string course + eaves cornice, battered buttresses/corner piers with sloped caps, framed ember windows with sills, a voussoir-arch doorway with keystone + threshold steps, corbelled crowns/chimney caps, ridge caps and moss at the base. New tris (budget 2000 each): chapel 1046, inn 656, foundry 860, apothecary 584, watermill 500, scalehouse 572, watchpost 804, gatehouse 684, woods_gate 452, watchtower 634. bld_inn.py converted to the K.finish() pattern. Footprints, door anchors, tint slots (+ legal moss/metal superset) and the roofTerracotta/roofGreen roof_slate variant keys unchanged - no src/ edits, no version bump. convert-3d-model.js --check PASS (51 models). docs/3D_BIBLE.md 14.5 gains the first building-set sheet. In-game F5: one continuous battered gothic village matching the town_elcid gate."
    },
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
  "mergeNote": "T0134 shipped on dev2-media (2026-12-28): the 10 bld_* Elcid building v2 meshes (452-1046 tris, budget 2000) + embedded .js regenerated, bld_kit.py grammar helpers, docs/3D_BIBLE 14.5 building sheet, QUEUE 0-AI done, SESSION_STATE entry. Dev 1 merge: straight git merge of dev2-media - no src/ conflicts expected (no src/ files touched), no wiring needed (identical node/slot names; lazy loader picks up the new .js; the new moss/metal slots are already in world3d PROP_TINT_KEYS). In-game F5: the Elcid village interior should read as one continuous battered gothic town matching the town_elcid gate (terrGreen/terracotta roof variants still tinting)."
};