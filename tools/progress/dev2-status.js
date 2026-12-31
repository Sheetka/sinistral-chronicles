window.F5_STATUS_DEV2 = {
  "updated": "2026-12-31",
  "mode": "parallel",
  "working": "T0188 blocked: headless Blender export killed repeatedly (environment blocker; T0193 shipped)",
  "next": [ "T0182", "T0188" ],
  "claims": [],
  "titles": {},
  "shipped": [
    {
      "ticket": "F0036",
      "title": "CC0 atlas dark-gothic prep (meanwhile pass)",
      "note": "scripts/cc0-atlas-darken.js processed 28 *_BaseColor.png atlases from base_characters (4) + modular_outfits_fantasy (24) via ffmpeg (hue s=0.72 + eq brightness=-0.06) -> assets/cc0/darkgothic/ preserving alpha. Originals untouched. Reversible local prep for future hero_cc0 + Bronze/Iron/Steel gear.",
      "since": "2026-12-31"
    },
    {
      "ticket": "F0022",
      "title": "Elcid canal-quay dressing (Dev 2 half)",
      "note": "scripts/blender/prop_bollard.py - iron-capped wooden post on stone plinth with coiled rope rings; assets/models/prop_bollard.{glb,js}, 224 tris, slots wood/stone/stone_dark/cloth, PROP_TINT_KEYS only; convert-3d-model.js --check PASS. Dev 1 half: worldMaps.js quay placement pending.",
      "since": "2026-12-31"
    },
    {
      "ticket": "T0176",
      "title": "Severed Husk PBR monster mesh (Dev 2 half)",
      "note": "scripts/blender/mon_severed_husk.py: collapse-decimate 699,786 -> 10,000 tris, ffmpeg-lanczos 1024px PBR downscale (baseColor/metalRough/normal/AO), normalised 1.45 u feet-at-origin -> assets/raw/mon_severed_husk.glb (4.41 MB) + embedded mon_severed_husk.js (5.88 MB); convert-3d-model.js --check PASS. Dev 1 half: battle wiring + procedural idle/attack/hit/death.",
      "since": "2026-12-30"
    },
    {
      "ticket": "T0190",
      "title": "Replace cat orange with Somali cat",
      "note": "Somali cat (CC-BY DreamNoms) imported from assets/cc0/sketchfab_cat/somali_cat_src.glb; stray stand meshes deleted; tail slimlined 0.65x(base)..0.55x(tip) radially around the 4 tail bones (102 verts shrunk); feet grounded, shoulder ~0.34 m; NLA tracks idle/walk/sit_down/sit_idle/stand_up with strip.action_slot = act.slots[0]; exported assets/models/cat_orange.{glb,js} (7632 tris, 35 joints, 5 clips: idle 49 / walk 33 / sit_down 37 / sit_idle 49 / stand_up 37 keys, all >10); preview 512x512 -> assets/previews/cat_somali_preview.png; convert-3d-model.js --check PASS; keyframes verified via Node.",
      "since": "2026-12-31"
    },
    {
      "ticket": "T0171",
      "title": "Armor icons (Phase 2)",
      "note": "render_item_icons.py run on 12 F0036 armor GLBs (chest/gauntlets/greaves/helm x base|high|lean) -> assets/icons/armor/wpcc0_armor_plate_<slot>_<tier>.png (256x256 ink-outline icons). Post-filter fixed: tone ops now run in sRGB (pixels are linear), luminance-only rounded posterize K=5, median-anchored contrast, softer grain. Chest faces +Y so it gets a 180deg azimuth offset + rotated light rig. convert-3d-model.js --check PASS; keyframes verified via Node.",
      "since": "2026-12-31"
    },
    {
      "ticket": "T0193",
      "title": "hero_cc0 Shift-to-jog clips + footstep cadence",
      "note": "Rebuilt hero_cc0.glb via headless Blender 5.3.1 (Jog_Fwd_Loop->jog NLA strips, strip.action_slot fixed). node convert-3d-model.js re-emitted hero_cc0.js (14 clips: idle/battle_idle/walk/jog/attack/cast/hit/downed/chop/mine/fish/parry/skill_forage/idle_lantern). Verified walk=33 keys / jog=23 keys (>10), sockets hand_r/hand_l/head present. Dev 1 follow-up: add jog to CLIPS/LOOP_CLIPS in units.js + Shift handler.",
      "since": "2026-12-31"
    }
  ],
  "mergeRecommended": false,
  "mergeNote": "T0190 Somali cat build complete + T0171 Phase 2 armor icons complete. Dev 1 follow-ups after merge: re-pin cat smoke/validate asserts (new stats 7632 tris/35 joints/clips idle/walk/sit_down/sit_idle/stand_up; WalkClean->walk 1.6-1.8x); CC-BY 4.0 credit 'Somali Cat Animated ver 1.2' by DreamNoms; assets/icons/armor/ needs Dev 1 wiring (spriteAssets.js BACKDROPS? no—armor icon mount point pending) ; Dev 2 lane only, no src/ edits, no bump-version. T0193 hero_cc0 Shift-to-jog clips rebuilt via headless Blender 5.3.1 (jog NLA), convert-3d-model.js re-emitted hero_cc0.js — verified walk=33 keys / jog=23 keys (>10), sockets hand_r/hand_l/head present — SHIPPED 2026-12-31. T0182 Plate/Leather/Cloth base outfits and T0188 female-hero swap blocked: headless Blender export killed repeatedly (environment blocker; retry flagged).",
  "mergeNoteEnd": "2026-12-31"
};
