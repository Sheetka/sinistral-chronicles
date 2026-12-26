window.F5_STATUS_DEV2 = {
  "updated": "2026-12-27",
  "mode": "solo",
  "working": null,
  "next": [],
  "titles": {},
  "shipped": [
    {
      "ticket": "T0115",
      "title": "char_male/char_female modular rigs (char_kit.py + wrappers)",
      "note": "17-bone CharRig (identical bone names + D128 sockets), 12 LINEAR clips incl. battle_idle (T0085 pose), 6 id_* pieces rescaled per body, 7 wp_*/shield_round meshes re-anchored; male 1438 / female 1426 tris (body 284/272)"
    },
    {
      "ticket": "T0090",
      "title": "Riverboat + arched canal bridge + prop_* village props (8 meshes)",
      "note": "prop_riverboat 216, prop_canal_bridge 192, prop_market_stall 192, prop_crates 232, prop_bench 84, prop_planter 120, prop_fence 72, prop_cottage 200 tris"
    },
    {
      "ticket": "T0085",
      "title": "battle_idle clip on hero_rig (11→12 clips)",
      "note": "1.00 s stance loop, LINEAR tangents, frame 0 == last frame; hero_rig 1066 tris, 17 joints, 12 clips"
    },
    {
      "ticket": "T0092",
      "title": "prop_banner + 4 hanging sign meshes (5 meshes)",
      "note": "prop_sign_scales 84, prop_sign_inn 48, prop_sign_foundry 60, prop_sign_apothecary 36, prop_banner 48 tris"
    },
    {
      "ticket": "T0101",
      "title": "Bevel + smooth normals (hero_rig/char_male/char_female/tree_oak/rock_boulder)",
      "note": "New scripts/blender/bevel.py (1-segment chamfer + shade smooth + baked weighted normals; body modifier ordering fixed); tree_oak 236/300, rock_boulder 80/150, hero_rig 1706 tris, char_male 2142 / char_female 2098 tris (within char_kit <=2400 assert); convert-3d-model.js --check PASS all 51 models"
    }
  ],
  "mergeRecommended": false,
  "mergeNote": "Merged into main via merge commit 657a541 on 2026-12-27; Dev 1 solo mode picks up T0077/T0082 wiring + prop mounting"
};
