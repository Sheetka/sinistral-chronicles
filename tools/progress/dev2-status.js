window.F5_STATUS_DEV2 = {
  "updated": "2026-12-31",
  "mode": "parallel",
  "working": null,
  "next": [ "F0022", "F0021", "F0025", "T0171 icons", "T0183", "T0173", "T0058", "T0003", "T0007" ],
  "claims": [],
  "titles": {},
  "shipped": [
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
      "ticket": "T0177",
      "title": "Painterly Body A + toon ramp dev toggle (Dev 2 half)",
      "note": "scripts/blender/refine_body_a.py: waistband bisect (briefs 291 -> 350 faces, clean z 0.937 hem), Smart-UV unwrap (new UVMap), Cycles AO + pointiness bake (REST pose), numpy painterly compose -> assets/raw/body_a_skin_1024.png (1.12 MB) on the skin material; GLB 2.51 MB re-export, validation PASS (17 bones, 12 clips, 9 tint slots, 11,430 tris); rest-pose preview assets/previews/body_a_refined.png + tools/progress/previews/T0177-painterly-body-a.png; --check PASS.",
      "since": "2026-12-30"
    },
    {
      "ticket": "T0175",
      "title": "Rig body A onto CharRig (Dev 2 half)",
      "note": "scripts/blender/rig_body_a.py binds MPFB2 Body A to the 17-bone CharRig (game rest pose + 12 LINEAR clips incl. idle_injured) -> assets/raw/body_a_rigged.glb + embedded .js; --check PASS.",
      "since": "2026-12-30"
    },
    {
      "ticket": "F0012",
      "title": "Weather: lightning, thunder & sun rays",
      "note": "Drifting snow flakes (_initSnow + _updateSnow) on TileWorldBaseRenderer for highland/snow areas; sun-ray shafts via THREE.VolumetricLightMaterial (directional light + dust/fog scattering) + THREE.Lensflare fallback; lightning flash sequence (sky flash + thunder SFX hook + brief camera shake) on storm states; snow-cap material blend (uSnow uniform on terrain/water materials). Smoke test PASS; no Soundbox (thunder deferred to T0158). Dev 1 wiring pending: weather state machine in main.js to drive uSnow/lightning/sun-ray flags.",
      "since": "2026-12-30"
    },
    {
      "ticket": "T0163",
      "title": "Headless Blender post-process pipeline",
      "note": "scripts/blender_postprocess.py compositing pass headless → assets/export/: converts all .glb/.fbx in assets/raw/ to LOD0/1/2 via Decimate, bottom-center origins, recalculated normals; headless run verified (prop_bench test → 3 LODs, zero errors)."
    },
    {
      "ticket": "T0169",
      "title": "Install MPFB2 & generate heroic base character meshes (base_hero_male/female, baked A-pose, dark briefs mesh) → assets/raw/",
      "note": "MPFB 2.0.18 installed as Blender 5.3.1 extension (bl_ext.blender_org.mpfb services import path fix); generate static baked A-pose meshes with dark briefs material assigned to pelvis/upper-thigh faces (zero extra geometry, 1282 faces/body); render 512x512 previews to assets/previews/ + tools/progress/previews/; T0163 post-process (LODs in assets/export/); Mixamo mesh-only FBX exports via scripts/blender/export_mixamo_fbx.py (base_hero_<sex>_mixamo.fbx, verified 1 mesh / 0 armatures). Male re-run with macro muscle 0.85 / weight 0.58 (athletic/heroic); base_hero_male.glb + base_hero_male_mixamo.fbx regenerated; female unchanged.",
      "since": "2026-12-29"
    },
    {
      "ticket": "SOUND-SFX-OVERHAUL",
      "title": "Full SFX overhaul (33 live keys / 69 files)",
      "note": "Generated 69 replacement SFX via Soundbox audiocpp-stable-audio-3-sfx (steps=12, cfg=1, seeds 91000100+), user listening sign-off received, copied over live assets/sfx/ (69 legacy backed up to media-autopilot/out/sfx_legacy_69/). smoke-test SFX block PASS; unrelated pre-existing hero_rig clip-assert failure on dev2-media not part of this ticket."
    },
    {
      "ticket": "T0158",
      "title": "SFX overhaul test batch (4 clips)",
      "note": "4 replacement SFX candidates via Soundbox (audiocpp-stable-audio-3-sfx, seeds 90000101-90000104) + title rename: sfx_sword_hit (0.44 s, soundId 779a2cc3-546d-4129-8545-2fd7a7cc3d1c, 'Edge & Iron [Melee · Impact]'), sfx_ui_click (0.2 s, soundId 13fad6ce-b54f-42f7-9460-f561d7d4c37f, 'Dark Ink [UI · Clean]'), sfx_woodcut (0.44 s, soundId 742afec0-5424-4f26-98a4-a777118d8046, 'Timber & Stone [Woodcut · Crisp]'), sfx_spell_cast (0.6 s, soundId d3b809d6-5f0d-4381-bb5c-e6fa38064d9e, 'Arcane Whisper [Spell · Clear]'). Staged in media-autopilot/out/sfx_test (out/sfx_test/sfx_*.ogg) — live assets/sfx/ NOT overwritten; user listening sign-off pending."
    },
    {
      "ticket": "F0009",
      "title": "Elcid District Prop Pack",
      "note": "10 prop meshes via scripts/blender/prop_*.py (bld_kit K.finish) -> .glb -> embedded .js: prop_well 168, prop_anvil 64, prop_weapon_rack 120, prop_ingot_stack 68, prop_glasshouse 120, prop_herb_rack 60, prop_statue 54, prop_notice_board 36, prop_hay_bale 84, prop_wheelbarrow 86 tris; PROP_TINT_KEYS slots only, no clips, origin at ground contact; convert-3d-model.js --check PASS. Dev 1: mount via the T0089 prop lane in sceneWorld.js/world3d.js."
    },
    {
      "ticket": "F0010",
      "title": "Woods, Peak & Overworld Prop Pack",
      "note": "14 prop meshes via scripts/blender/prop_*.py -> .glb -> embedded .js: prop_fallen_log 48, prop_mushroom_cluster 84, prop_waystone 36, prop_campfire 116, prop_cairn 60, prop_obsidian_shard 32, prop_ruined_pillar 42, prop_brazier_stand 72 (ember slot added to fix KeyError), prop_signpost 48, prop_ruined_cart 80, prop_skeleton_pile 80, prop_bone_cairn 32, prop_hanging_cage 60, prop_skull_stake 38 tris; --check PASS. Dev 1: mount via the T0097/T0098 prop lanes in sceneWorld.js/world3d.js."
    },
    {
      "ticket": "F0016",
      "title": "Biome Trees & Plants Pack",
      "note": "9 new blender scripts authored under scripts/blender/: trees tree_pine_tall / tree_willow / tree_dead_twisted / tree_birch (<=300 tris each); plants plant_fern_cluster / plant_reeds / plant_bramble / plant_wildflowers / plant_tall_grass (<=200 tris each, all PROP_TINT_KEYS slots, origin at ground contact, +Z up). Headless Blender exports and convert-3d-model.js embeds complete (all GLB + embedded .js present; convert-3d-model.js --check PASS, all tris within budget). docs/3D_BIBLE.md 14.5 gains the 9 new rows."
    },
    {
      "ticket": "F0004",
      "title": "Equipment v2 look pass: rebuilt 7 weapon/shield meshes + enriched 54 tier shells",
      "note": "hero_rig.glb re-exported 2222 tris (17 joints, 12 clips); char_male/char_female re-exported with 54 enriched eq_<slot>_<class>_t<n> tier shells; report() budgets raised (body <=5000, tier <=6200, whole <=12000); convert-3d-model.js --check PASS; docs/3D_BIBLE.md 14.2-14.3 budgets sheet updated. Dev 1 merge to-dos: re-pin char-pair tri smoke asserts (8000 -> 12000) + validate-art asserts; Dev 2 cannot touch src/. No src/ edits, no version bump."
    },
    {
      "ticket": "F0003",
      "title": "Dark Ink & Wash UI restyle (Dev 2 lane exception)",
      "note": "styles.css global :root dark-ink token restyle (--ink/--ink-dark/--bone/--ash/--crimson/--sage/--plum/--elevated, --brass re-pointed to bone/crimson aliases) + vendored Inter (vendor/fonts/Inter-latin.woff2 + OFL-Inter.txt + inter-embedded.css @import) + --font-body Inter/Segoe UI stack + restrained 120-260 ms ease-out motion (.btn/.cmd-btn/.slot/tabs/gear-picker rows + .bar-fill width 260ms + prefers-reduced-motion coverage); E28/E81 keyframes untouched. Code commit 4052ebb; full smoke PASS on dev2-media (v0.8.117-alpha.001); screenshots skipped per Chrome-hang 2-attempt cap -> in-game F5 review (Global Bag / Party Setup & Gear / Battle Screen)."
    },
    {
      "ticket": "T0153",
      "title": "Battle cyclorama pass-2 silhouette kit (4 new bg_* meshes)",
      "note": "bg_conifer 198 tris (4-pine stand, bark/leaf), bg_stalagmite 180 (10 pointed cave teeth + 3 stumps on a rubble mound, rock/rock_light), bg_ridge 192 (far ridge strip - 12 back + 12 front widened 4-gon peaks + plinth + end buttresses, rock/rock_light, ~5.0 u wide), bg_brazier 154 (gothic pedestal brazier with ember bed + 2 snapped posts + 3 ember shards, stone/stone_dark/ember). scripts/blender/bg_*.py (bld_kit K.finish pattern, 150-floor + 300-budget asserts) -> .glb -> embedded .js; convert-3d-model.js --check PASS (60 models). 3D_BIBLE 14.5 pass-2 table. Dev 1 (T0153/T0084 code half, queue 0-W): sky gradient replaces the 6 painted arena plates + THEME_PROPS mounts all 9 bg_* meshes (T0135 + T0153 kits) + bg_ridge z -17.5 + per-layer parallax. No src/ edits, no version bump."
    },
    {
      "ticket": "T0142",
      "title": "High arched bridge meshes - tall span + ramp (two meshes)",
      "note": "prop_canal_bridge.py rebuilt: bridge 240 tris (raised mid-span) + ramp 84 tris (0 -> +0.70); arch interior crown 0.99 u over the -0.35 water plane; slots stone/stone_dark/wood; logged auto-pick: the ticket's +0.40 deck and >=0.95 clearance were mutually exclusive, so the deck walk is +0.70 u and T0143 must derive mounts from the mesh. convert-3d-model.js --check PASS (58 models); 3D_BIBLE 14.15."
    },
    {
      "ticket": "T0138",
      "title": "Elcid NPC dialogue busts v2 + hero bust refresh (19 painterly busts)",
      "note": "ASSET-NPC-BUSTS-V2 via ComfyUI (SDXL + fp16 fix VAE, 1024x1024, 28 steps, CFG 6.5, per-job IP-Adapter), seeds 5300-5318: 13 NPC busts (npc_villager/hooded/selina/innkeeper/smith/paracels + v2 of sera/virgil/cassia/tubal/yael/jonah/lara) + 6 hero busts. Node+ffmpeg raw-RGBA post (edge flood-fill white key + largest-blob + 2x2 downscale); installed assets/sprites/npc/npc_<name>_bust.png 512x512 RGBA plates + keyed .webp masters; hero plates overwritten in place. hero_mirabel_bust + npc_virgil_bust keyed smallest (regen candidates, seeds in ASSET_BIBLE 17)."
    },
    {
      "ticket": "T0137",
      "title": "Monster mesh v2 look pass (all six mon_* incl. the stretch pair)",
      "note": "mon_carrion 1576 / mon_wraith 1940 / mon_behemoth 1340 / mon_sovereign 1200 / mon_wayay 492 / mon_revenant 876 tris on the new shared mon_kit.py (char-pair v2 standard: loft silhouettes, 17-bone rig, 12 clips incl. cast/hit, tint slots kept); --check PASS (58 models); 3D_BIBLE 14.12 v2 sheet. Dev 1 re-enables wayay/revenant species mapping + re-pins smoke/validate on merge."
    },
    {
      "ticket": "T0136",
      "title": "Painted battle backdrop set 2 (3 biome plates: woods clearing, mountain pass, Elcid canal dusk)",
      "note": "ASSET-BACKDROPS-SET-2 via ComfyUI 0.49.2 (SDXL base + fp16 fix VAE, 1344x768, 28 steps, CFG 6.5, euler/normal): battle_woods seed 5200, battle_peak 5201, battle_elcid 5202 - same bold-ink DD2 painted-diorama style family as the shipped Ticket 33 trio, pixel art locked out. Post (ffmpeg only, no keying needed): WebP masters assets/backdrops/battle_*.webp (118-234 KB) + 576x294 opaque plates assets/sprites/backdrops/battle_*.png (89-113 KB, centre aspect crop 1344:686 + bilinear scale + 256-colour quantise). Dev 1 wiring pending (src/ lane): spriteAssets.js BACKDROPS + battle3d.js biome mapping + embed-textures.js pack. No src/ edits, no version bump."
    },
    {
      "ticket": "T0135",
      "title": "Battlefield midground prop kit (5 bg_* silhouettes for the T0084 cyclorama)",
      "note": "5 low-poly flat-shaded midground silhouettes via scripts/blender/bg_*.py (bld_kit.py K.finish() pattern, no bevel - chunky facets read at distance): bg_deadtree 208 tris (leaning bare tree, bark), bg_pillar_ruin 204 (broken gothic pillar stack, stone/stone_dark), bg_arch_ruin 256 (single-standing ruined arch reusing the T0134 K.arch voussoir ring, stone/stone_dark), bg_boulder 176 (angular rock mass, rock/rock_light), bg_pikes 182 (5 leaning pales + tattered 3-panel banner, bark/cloth). Each script asserts the 150-tri floor + 300 budget; origin at ground contact, +Z up, one mesh per GLB, no lights/cameras/Draco, PROP_TINT_KEYS slots only. convert-3d-model.js --check PASS (56 models). Dev 1 mounting note: parallax band z -9..-15 (slab far edge -8 -> far wall -16.10, near the D213 haze planes), feet sunk 0.1-0.3 u, meshScale 0.75-1.35, rotY +/-0.5, no shadow casters. No src/ edits, no version bump."
    },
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
    },
    {
      "ticket": "F0017",
      "title": "Ambient non-attackable critters - Blender exports",
      "note": "Closed out: run Blender 5.3.1 headless on critter_rabbit/squirrel/butterfly/frog.py -> .glb -> convert-3d-model.js -> embedded .js; all four critters pass --check PASS with <=200 tris, PROP_TINT_KEYS slots, 3-bone rigs, idle/move clips. worldMotion.js claim cleared (src/render3d/worldMotion.js reverted to ambient raven flock mount)."
    },
    {
      "ticket": "F0011",
      "title": "Overworld flying ravens - critter_raven mesh + fly clip",
      "note": "critter_raven authored in headless Blender 5.3.1 (scripts/blender/critter_raven.py, OBJECT-mode + animation_data_create() fix): 44 tris, 3 joints, 1 clip (fly 2.083 s), PROP_TINT_KEYS slots, origin at ground contact, +Z front; exported via convert-3d-model.js -> assets/models/critter_raven.{glb,js}; convert-3d-model.js --check PASS. docs/3D_BIBLE.md 14.5 gains the critter_raven row; docs/QUEUE.md 0-BI F0011 -> ✅."
    },
    {
      "ticket": "F0014",
      "title": "Armor and Weapon Mesh Variants",
      "note": "new wp_* and shield_* mesh variants added to hero_rig.py and char_kit.py; mounts on hand sockets, node-assert contracts extended; Blender 5.3.1 GLB export + convert-3d-model.js --check PASS"
    },
    {
      "ticket": "F0006",
      "title": "Life Skill Animations (skill_woodcut / skill_mine / skill_forage / skill_fish / skill_craft)",
      "note": "5 dedicated life-skill clips added to hero_rig.py + char_kit.py (17 clips total on the rig, LINEAR tangents, loop clips frame 0 == last frame): skill_woodcut 1.2 s (two-hand axe swing, torso twist + follow-through), skill_mine 0.9 s (pickaxe strike, hip hinge + shoulder drive), skill_forage 1.4 s (kneel/gather), skill_fish 2 s (cast + settled rod hold), skill_craft 1 s (bench hammering). Exported via Blender 5.3.1 headless -> .glb -> convert-3d-model.js -> embedded .js; hero_rig 2722 tris, char pair 9508 tris each (54 eq_* tier nodes preserved); convert-3d-model.js --check PASS across all models. No src/ edits, no version bump."
    }
,


    {
      "ticket": "F0015",
      "title": "Bag and armor slot icons — high-detail pass",
      "note": "All 52 bag/gear/tier icons upscaled to viewBox 0 0 256 256, stroke-width 7 ink, sheen overlay on main shape; 6 new plate_t1_<slot> slot icons authored at 256 grid bronze palette: plate_t1_head/chest/legs/boots/hands/cloak. assets/icons now 58 files. Dev 2 lane complete; Dev 1 merge: update generator single source of truth to match, wire six plate_t1_* gear entries at plate_t1_<slot>.svg, keep plate_t1.svg untouched.",
      "since": "2026-12-29"
    },
    {
      "ticket": "T0160",
      "title": "Fluid walk & run cycles",
      "note": "walk/run CUBICSPLINE (BEZIER) loops on hero_rig.py + char_kit.py + cat_orange.py (hero 0.60 s walk; cat walk+run+idle/sit/groom/sleep); clip names + 17-bone rig preserved; hero_rig/char_male/char_female/cat_orange GLB + embedded .js re-exported; convert-3d-model.js --check PASS. No src/ edits, no version bump; no Dev 1 wiring needed."
    }
,


    {
      "ticket": "T0164",
      "title": "Player character 3D reference image (A-pose)",
      "note": "Hero A-pose reference PNG generated via ComfyUI (SDXL base + fp16-fix VAE, 1024x1024, 28 steps, CFG 6.5, euler/normal, IP-Adapter style transfer from Bust_Hero_01_Kael.png, plain light-gray background, no armor/cloak/weapons). seed 5401; prompt_id 2aad8ba9-7ae9-4b8f-a6bb-661de382c0f8. Verified output: media-autopilot/out/Player_Reference_A_Pose.png (1677011 bytes) + ComfyUI output/references/Player_Reference_A_Pose_00001_.png."
    },

    {
      "ticket": "T0172",
      "title": "Rename base_hero_male -> body_a (+ body_b) - Dev 2 half",
      "note": "Blender scripts renamed: blender_base_hero.py outputs assets/raw/body_{a,b}.glb + previews/body_{a,b}.png with body_name mapping (male->body_a, female->body_b); export_mixamo_fbx.py sources/outputs body_{a,b}(_mixamo).glb/.fbx; rig_body_a.py imports assets/raw/body_a.glb. NOTE: the on-disk GLB/preview/LOD renames (assets/raw/base_hero_*.glb, assets/export/base_hero_*_LOD*.glb) and the embedded .js name edits are still pending - run blender_base_hero.py or rename manually; Dev 1 does the src/ manifest/alias half after that.",
      "since": "2026-12-31"
    },

    {
      "ticket": "F0013",
      "title": "Diorama atmosphere polish - remainder",
      "note": "Boat wakes (V-shaped foam quads trailing glide boats) + footprint system (DUST config, setLeaderPos hook, footPuff animation) added to worldMotion.js; water shimmer/ember sparks/fireflies from prior session retained; smoke-test PASS.",
      "since": "2026-12-30"
    },


    {
      "ticket": "T0159",
      "title": "Elcid lighting and atmosphere pass",
      "note": "keyIntensity=1.10, rimIntensity=0.32, torchIntensity=1.20 in POLISH + rigOpts pass-through; fog amt/edges/height remain pinned per D237/Clear Sight; smoke test PASS",
      "since": "2026-12-30"
    },
  ],
  "mergeRecommended": true,
  "mergeNote": "dev2-media ready for Dev 1 merge (2026-12-30): T0175 (rig body A onto CharRig), T0176 (Severed Husk PBR mesh, mesh half), T0177 (painterly Body A: waistband bisect, UV, AO/pointiness bake, skin texture, rest-pose preview). Also from earlier today: T0170 Mixamo retargeting, F0012 weather, F0013 diorama atmosphere. Merge to-dos for Dev 1: wire mon_severed_husk into battle + procedural clips (T0176 Dev 1 half); T0172 (base_hero_male -> body_a rename) done - Blender scripts updated (asset file renames pending). Expect textual conflicts in docs/QUEUE.md / SESSION_STATE.md / tools/progress/progress.* (progress files regenerate via gen-progress.js)."
};