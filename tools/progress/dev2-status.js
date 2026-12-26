window.F5_STATUS_DEV2 = {
  "updated": "2026-12-26",
  "mode": "parallel",
  "working": null,
  "next": [],
  "titles": {},
  "shipped": [
    {
      "ticket": "T0101",
      "title": "Bevel + smooth normals (hero_rig/char_male/char_female/tree_oak/rock_boulder)",
      "note": "New scripts/blender/bevel.py (1-segment chamfer + shade smooth + baked weighted normals; body modifier ordering fixed); tree_oak 236/300, rock_boulder 80/150, hero_rig 1706 tris, char_male 2142 / char_female 2098 tris (within char_kit <=2400 assert); convert-3d-model.js --check PASS all 51 models"
    }
  ],
  "mergeRecommended": true,
  "mergeNote": "T0115 char_male/char_female rigs + char_kit.py, the T0090 prop set (8 meshes) AND the T0092 banner/sign set (5 meshes) shipped (complete, --check PASS); T0101 bevel + smooth normals (hero_rig, char_male/char_female, tree_oak, rock_boulder) shipped; merging brings only finished work — T0077/T0082 wiring + prop mounting are Dev 1 src/ lane"
};
