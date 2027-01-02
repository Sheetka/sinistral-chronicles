window.F5_STATUS_DEV2 = {
  "updated": "2027-01-02",
  "mode": "parallel",
  "working": "B0016 — staged 3 Kenney CC0 war-drum takes for combat entry (media-autopilot/out/sfx_b0016/encounter_v1..v3.ogg). Live wiring half = Dev 1: sfx.js CLIP_COUNT.encounter 1→3 + smoke file-count assert 69→71 + copy approved takes into assets/sfx/.",
  "next": [
    "T0231"
  ],
  "claims": [
    "docs/QUEUE.md T0197 row wording (hero_cc0/hero_cc0_female -> body_a/body_b)",
    "src/render3d/propGallery.js MANIFEST names (hero_cc0/hero_cc0_female -> body_a/body_b)",
    "src/render3d/units.js outfit mount re-enable (o.outfit) — T0231"
  ],
  "titles": {},
  "shipped": [
    {
      "ticket": "T0223",
      "title": "CC0 road & grass texture variety (Dev 2 texture masters)",
      "note": "Copied 18 Poly Haven CC0 1.0 512x512 dark-gothic processed PNGs from C:\\Users\\patri\\Downloads\\horrd-cc0-textures\\processed-512 into assets/surfaces: tex_roof_slate, tex_wall_stone, tex_wall_slate, tex_wood_timber, tex_bark_oak, tex_bark_willow, tex_road_cobble_01, tex_road_cobble_02, tex_road_cobble_alt, tex_road_gravel, tex_road_mossy, tex_road_mud, tex_grass_meadow, tex_grass_woods, tex_grass_leaves, tex_grass_mud_leaves, tex_grass_rock, tex_moss_bank. Verified 512x512 + mean luminance 48.8-124.5/255. Created docs/references/Open-Source-Credits.md with Poly Haven CC0 entries + Somali cat CC-BY 4.0 credit. Dev 1 half: run embed-textures.js + wire tile/zone variety.",
      "since": "2027-01-02"
    },
    {
      "ticket": "B0023",
      "title": "Somali cat preview camera + 12 black armor icons",
      "note": "scripts/blender/build_cat_somali.py: added --preview-only + assert_preview_pixels() (foreground = pixels differing from median bg; mean lum >=25/255, coverage 10-90%, no border pixel) and a silhouette auto-fit camera loop (<=4 passes, bbox ~78-90% fill, centred). scripts/blender/render_item_icons.py: added assert_icon_pixels() on the alpha mask (same 3 rules) + --az-offset debug override; chest icon front confirmed at az=180 (az=0 was the back plate). All 12 wpcc0_armor_plate_*.png re-rendered from assets/models/armor_plate_*.glb and every one passes the gate. Cat preview re-rendered (mean 194.4/255, cover 20.8%, no border).",
      "since": "2026-12-31"
    },
    {
      "ticket": "T0188",
      "title": "Swap female hero to Quaternius CC0",
      "note": "scripts/blender/build_hero_cc0_female.py -> assets/models/hero_cc0_female.{glb,js} (14,418 tris, 65 joints, 13 clips: attack 37 / battle_idle 41 / cast 13 / chop 25 / downed 58 / fish 49 / hit 9 / idle 61 / idle_lantern 61 / mine 21 / parry 30 / skill_forage 61 / walk 33 max keys, identical to male hero_cc0 minus jog); sockets hand_r/hand_l/head present; action_slot set on every NLA strip. Preview assets/previews/hero_cc0_female.png (512x512, lit, pixel gate mean 189.8/255 cover 11.7% border=False); convert-3d-model.js --check PASS. Note: 'hit' is a 0.333 s clip with 9 sampled keys (same as shipped male hero_cc0 - not a frozen T-pose).",
      "since": "2026-12-31"
    },
    {
      "ticket": "T0182",
      "title": "Quaternius CC0 base outfits (Peasant=Light, Ranger=Medium)",
      "note": "scripts/blender/build_outfit_cc0.py (--outfit peasant|ranger) imports the Quaternius Male_<Outfit>.gltf, swaps the BaseColor atlas for the dark-gothic pass (assets/cc0/darkgothic), downscales BaseColor to 1024 + Normal/ORM to 512, folds every material to the single tint slot 'armor', drops the stray unskinned Icosphere, exports asset+preview. Outputs: outfit_peasant.{glb,js} (8,520 tris, 4 meshes) and outfit_ranger.{glb,js} (26,082 tris, 9 meshes incl. hood/pauldron/bracers/boots); both 65 joints, 0 clips, skeleton joint list identical to hero_cc0.glb (mesh-only overlay on the hero armature). Previews assets/previews/outfit_{peasant,ranger}.png pixel-gated (mean 151.4/255 cover 18.9%, mean 140.7/255 cover 17.1%, no border); convert-3d-model.js --check PASS. Third outfit (Plate / Heavy) now built: outfit_plate.{glb,js} (27,995 tris, 4 meshes, 65 joints, 0 clips, single 'armor' tint material, mesh-only overlay on the hero_cc0 skeleton; built by scripts/blender/build_outfit_plate.py from the 4 armor_plate_*_high.glb pieces); convert-3d-model.js --check PASS. Assembled 512x512 hero-wearing-full-set preview attempt was killed by the environment right after the Cycles render save (2 attempts), so the preview hand off is F5.",
      "since": "2026-12-31"
    },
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
    },
    {
      "ticket": "T0202",
      "title": "Riverboat enlarge — prop_riverboat.glb via headless Blender 5.3",
      "note": "headless Blender 5.3 regenerated assets/models/prop_riverboat.glb (496 tris, 0 joints, 0 clips, slots wood/stone_dark/cloth); node scripts/convert-3d-model.js assets/models/prop_riverboat.glb --check PASS; node scripts/smoke-test.js PASS. validate-art.js has 4 pre-existing failures unrelated to this change (hero_cc0 jog clip pin from T0193, sceneWorld/E81). Dev 2 mesh half complete — Dev 1 scale/wake follow-up remains.",
      "since": "2027-01-01"
    },
    {
      "ticket": "T0203",
      "title": "Replace Elcid boxy props with Quaternius fantasy_props models",
      "note": "headless Blender 5.3 via scripts/blender/cc0_fantasy_props.py exported 36 priority props (single mesh, Y=0 grounded, dark-gothic pass, 256px BaseColor). Tris per prop: 208–1200 (budget 300–1200). GLB sizes: 16–139 KB (all under 400 KB cap). All 36 .js regenerated via convert-3d-model.js --check PASS. smoke-test.js PASS (v0.8.166-alpha.001). validate-art.js only 2 pre-existing failures (sceneWorld heightAt, E81 inn footprint). Dev 1 mount half pending (sceneWorld.js prop swap + facing/overlap rules).",
      "since": "2027-01-01"
    },
    {
      "ticket": "T0226",
      "title": "Town idle replacement + Idle_FoldArms/Idle_Talking variety",
      "note": "scripts/blender/build_body_a.py + build_body_b.py: idle source changed Idle_Loop -> Idle_Rail_Loop (relaxed non-combat stance); added idle_fold_arms (UAL2 Idle_FoldArms_Loop) + idle_talking (UAL1 Idle_Talking_Loop) ren lines + strip/NLA/keep lists (strip.action_slot = act.slots[0] on all). Rebuilt body_a.glb + body_b.glb headless Blender 5.3.1; body_a.js + body_b.js re-emitted via convert-3d-model.js --check PASS, both now 16 clips (idle, idle_fold_arms, idle_talking, jog, walk, battle_idle, attack, cast, hit, downed, chop, mine, fish, parry, skill_forage, idle_lantern). Dev 1 follow-up: staggered random idle timers after 6-12 s standing can now consume idle_fold_arms/idle_talking.",
      "since": "2027-01-02"
    },
    {
      "ticket": "T0227",
      "title": "Add jog/run clip to body_b",
      "note": "Jog_Fwd_Loop -> jog ren + strip/NLA/keep lists already present in scripts/blender/build_body_b.py; the body_b.glb rebuild (T0226 pass) re-exported jog so body_b now carries 16 clips incl. jog (body_a parity). body_b.js re-emitted via convert-3d-model.js --check PASS. Dev 1 follow-up: ensure runtime uses jog for body_b heroes/NPCs (CLIPS/LOOP_CLIPS + Shift handler parity with body_a).",
      "since": "2027-01-02"
    },
    {
      "ticket": "T0231",
      "title": "Normalize outfit_peasant/ranger/plate rest-pose scale & axes to match body_a/body_b",
      "note": "headless Blender 5.3 re-exported all three outfit GLBs with transform_apply(scale=True, rotation=True) on armature + meshes after glTF import so the rest pose lands ~1 m Y-up feet-at-Y=0 matching body_a/body_b (fixes the 100x mount explosion when o.outfit mounts). outfit_peasant.glb 851.5 KB / 8,520 tris / 65 joints / 0 clips, outfit_ranger.glb 3,045 KB / 26,082 tris / 9 meshes / 65 joints / 0 clips, outfit_plate.glb 2,887 KB / 65 joints / 0 clips single armor tint material. All three .js re-emitted via convert-3d-model.js (check up to date). Preview PNGs re-rendered + pixel-gated peasant mean 151.4 cover 18.9 border=False / ranger mean 140.7 cover 17.1 border=False. src/render3d/units.js outfit mount re-enabled (if (o.outfit)).",
      "since": "2027-01-02"
    },
    {
      "ticket": "B0016",
      "title": "Replace weird combat-entry SFX (3 war-drum options)",
      "note": "SHIPPED (dev2): 3 Kenney CC0 war-drum takes generated from impact_sounds heavy impacts (impactBell_heavy_000, impactMetal_heavy_000, impactWood_heavy_000) → ffmpeg dark-gothic pass (-12% pitch, 6.5 kHz LPF, -10 LUFS) → media-autopilot/out/sfx_b0016/encounter_v1.ogg / v2.ogg / v3.ogg. Live wiring half = Dev 1: sfx.js CLIP_COUNT.encounter 1→3, smoke file-count assert 69→71, copy approved takes into assets/sfx/. User sign-off pending.",
      "since": "2027-01-02"
    }
  ],

  "mergeRecommended": true,
  "mergeNote": "T0223 and F0036 Dev 2 halves SHIPPED: T0223 = 18 Poly Haven CC0 PNGs + Open-Source-Credits.md with Poly Haven CC0 entries + Somali cat CC-BY 4.0 credit; F0036 = CC0 atlas dark-gothic prep + armor GLB previews. Dev 1 half: run embed-textures.js + wire tile/zone variety (T0223) + GEAR_MESHES registration + sceneWorld prop swaps (F0036). B0016 (audio) Dev 2 half SHIPPED: 3 Kenney CC0 war-drum takes staged in media-autopilot/out/sfx_b0016/ (encounter_v1..v3.ogg); Dev 1 half: sfx.js CLIP_COUNT.encounter 1→3, smoke file-count assert 69→71, copy approved takes into assets/sfx/. Claims: docs/QUEUE.md T0197 row wording (hero_cc0/hero_cc0_female -> body_a/body_b) + src/render3d/propGallery.js MANIFEST names (hero_cc0/hero_cc0_female -> body_a/body_b). mergeRecommended: true for Dev 1 queue merge.",
  "mergeNoteEnd": "2027-01-02"
};
