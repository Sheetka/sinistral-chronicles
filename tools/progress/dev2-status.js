window.F5_STATUS_DEV2 = {
  "updated": "2026-12-28",
  "mode": "parallel",
  "working": { "ticket": "T0138", "title": "Elcid NPC dialogue busts v2 (ComfyUI painterly)", "note": "T0137 SHIPPED on dev2-media 2026-12-28: all six mon_* v2 meshes rebuilt on the new shared scripts/blender/mon_kit.py (17-bone MonsterRig, loft silhouettes, bevel.py smooth/weighted-normal finish, 5 STEP clips at the shipped durations) - carrion 1576, wraith 1940, behemoth 1340, sovereign 1200, wayay 492 + revenant 876 (stretch pair shipped), all <=2000 tris, convert-3d-model.js --check PASS. Dev 1 merge to-dos: re-enable the wayay + skeletal_revenant species->model mapping in monsterPlaceholders.js (T43 revert) + re-pin any G11/D216 smoke/validate asserts naming the mesh set; F5 per species (world + battle). Dev 2 ready lane: T0138 -> T0142 -> T0146.", "since": "2026-12-28" },
  "next": ["T0142 high arched bridge meshes + ramp (merge origin/main first; blocks Dev 1 T0143)", "T0146 round POI landmark icons (ComfyUI; 3 candidates then auto-pick + IP-Adapter set; media queue ASSET-LANDMARK-ICONS queued)"],
  "titles": {},
  "shipped": [
    {
      "ticket": "T0137",
      "title": "Monster mesh v2 look pass (all six mon_*: carrion, wraith, behemoth, sovereign + the wayay/revenant stretch pair)",
      "note": "New shared scripts/blender/mon_kit.py (17-bone MonsterRig identical to hero_rig so Units.cloneRig works, loft() ring-loft primitive, place() helper, rigid-weight Builder, the 5 STEP clips idle/walk/attack/cast/hit at the shipped Ticket 36 durations, strict report() asserts, factory-reset finish() running bevel.soften() after the vertex groups). Six v2 meshes, all <=2000 tris / 17 joints / 5 clips: mon_carrion 1576 (Severed Husk blight heap, chamfer), mon_wraith 1940 (Torn Cherub floater, chamfer), mon_behemoth 1340 (Calcified Choir hunch brute, width=0 smooth), mon_sovereign 1200 (False Demiurge ~2.35 u crowned boss with raised arm, width=0), mon_wayay 492 (stretch: wisp tail + orb + fins + brass halo, width=0), mon_revenant 876 (stretch: Unclaimed Frame bone frame + spiked shoulder plate + saw-blade arm, width=0). Budget fix logged: the chamfer pushed behemoth/sovereign to 2758/2458 tris on first export - the loft-dominated pair switched to bevel.soften(width=0), the char_kit v2 body precedent. Per-species tint-slot subsets of the six names (degenerate carrier triangles gone; meshTint still maps every used slot). Export: Blender 5.3.1 headless -> 6 GLBs -> convert-3d-model.js one-per-invocation -> embedded .js; --check PASS. No src/ edits, no version bump. 3D_BIBLE 14.12 gains the v2 sheet."
    },
    {
      "ticket": "T0136",
      "title": "Painted battle backdrop set 2 (3 biome plates: woods clearing, mountain pass, Elcid canal dusk)",
      "note": "ASSET-BACKDROPS-SET-2 via ComfyUI 0.49.2 (SDXL base + fp16 fix VAE, 1344x768, 28 steps, CFG 6.5, euler/normal): battle_woods seed 5200, battle_peak 5201, battle_elcid 5202 - same bold-ink DD2 painted-diorama style family as the shipped Ticket 33 trio, pixel art locked out. Post (ffmpeg only, no keying needed): WebP masters assets/backdrops/battle_*.webp (118-234 KB) + 576x294 opaque plates assets/sprites/backdrops/battle_*.png (89-113 KB, centre aspect crop 1344:686 + bilinear scale + 256-colour quantise). Dev 1 wiring shipped in merge 760369b (spriteAssets BACKDROPS + biome theme mapping + embed-textures pack, v0.8.111-alpha.001 Biome Plates). No src/ edits by Dev 2, no version bump."
    },
    {
      "ticket": "T0135",
      "title": "Battlefield midground prop kit (5 bg_* silhouettes for the T0084 cyclorama)",
      "note": "5 low-poly flat-shaded midground silhouettes via scripts/blender/bg_*.py (bld_kit.py K.finish() pattern, no bevel - chunky facets read at distance): bg_deadtree 208 tris (leaning bare tree, bark), bg_pillar_ruin 204 (broken gothic pillar stack, stone/stone_dark), bg_arch_ruin 256 (single-standing ruined arch reusing the T0134 K.arch voussoir ring, stone/stone_dark), bg_boulder 176 (angular rock mass, rock/rock_light), bg_pikes 182 (5 leaning pales + tattered 3-panel banner, bark/cloth). Each script asserts the 150-tri floor + 300 budget; origin at ground contact, +Z up, one mesh per GLB, no lights/cameras/Draco, PROP_TINT_KEYS slots only. convert-3d-model.js --check PASS (56 models). Dev 1 mounting note: parallax band z -9..-15, feet sunk 0.1-0.3 u, meshScale 0.75-1.35, rotY +/-0.5, no shadow casters. No src/ edits, no version bump."
    },
    {
      "ticket": "T0134",
      "title": "Elcid Building Set v2 look pass (bld_* to the T0133 citadel grammar)",
      "note": "All 10 bld_* models rebuilt via scripts/blender/bld_kit.py + per-building wrappers: new taper() primitive + merlon/buttress/frame_win/arch/moss_tuft grammar helpers; every building gains a battered plinth, string course + eaves cornice, battered buttresses/corner piers with sloped caps, framed ember windows with sills, a voussoir-arch doorway with keystone + threshold steps, corbelled crowns/chimney caps, ridge caps and moss at the base. New tris (budget 2000 each): chapel 1046, inn 656, foundry 860, apothecary 584, watermill 500, scalehouse 572, watchpost 804, gatehouse 684, woods_gate 452, watchtower 634. bld_inn.py converted to the K.finish() pattern. Footprints, door anchors, tint slots (+ legal moss/metal superset) and the roofTerracotta/roofGreen roof_slate variant keys unchanged - no src/ edits, no version bump. convert-3d-model.js --check PASS. docs/3D_BIBLE.md 14.5 gains the first building-set sheet."
    },
    {
      "ticket": "T0082",
      "title": "3D armor tiers (cloth/leather/plate) on the v2 char pair",
      "note": "54 eq_<slot>_<class>_t<n> nodes (3 classes x 3 tiers x 6 slots) added to scripts/blender/char_kit.py on the v2 loft envelope, each with the eq_slot glTF extra (60 eq nodes per model incl. the 6 base T0077 pieces); 24-96 tris per node, 3,166 tier tris, both char_male/char_female re-exported at 7,292 tris (17 joints, 12 LINEAR clips); class materials reuse the 9 tint slots (cloth cloak+accent, leather grip+armor, plate armor+accent); cloth legs = rigid robe-skirt loft on hip; report() asserts the 60 eq nodes + tier_tris <= 3800; convert-3d-model.js --check PASS. No src/ changes, no version bump (Dev 1 lane)."
    },
    {
      "ticket": "char-models-upgrade (2026-12-28 ticket)",
      "title": "char_male/char_female v2 - detailed stylized humanoids",
      "note": "char_kit.py v2 body: new loft() elliptical ring-loft primitive (heel-to-toe boots, calf/forearm bulges, tapered thighs, deltoid caps + cuffs, curbed waist, hem-flare skirt, belt + buckle, capex bust/pec shelf, collar, subdiv-3 head + nose + ears + male jaw widen) inside the v1 envelope so eq_*/id_* seat unchanged; 17-bone CharRig, 12 LINEAR clips, 9 tint slots, rigid weights kept; bevel.soften(width=0) smooth + weighted normals. v2 base 4,126 tris; no Dev 1 wiring needed (same node/clip/slot names)."
    },
    {
      "ticket": "Gate v2 (user request)",
      "title": "3x2 portal redesign + new gate icons",
      "note": "grove_woods v2 (516 tris, twin-trunk living doorway + heart hollow + 6 wisps + wisp leaf-sigil) and dungeon_peak v2 (444 tris, obsidian crag + crypt arch + ruined spire crown + ember sigil), 3.0x2.0 u footprints, same tint slots; ComfyUI ASSET-GATE-ICONS: flood-fill keyed 128x128 assets/sprites/icons/gate_icon_{peak,woods}.png. Dev 1 wiring shipped (v0.8.109-alpha.001 Ember Medallions)."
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
  "mergeNote": "T0137 monster mesh v2 look pass is finished and smoke-ready on dev2-media: 6 rebuilt mon_* meshes (GLB + embedded .js) + the new shared scripts/blender/mon_kit.py + the 3D_BIBLE 14.12 v2 sheet. No src/ edits, no version bump. Dev 1 merge to-dos: (1) re-enable the wayay + skeletal_revenant species->model mapping in monsterPlaceholders.js (the T43 revert - both stretch meshes now ship); (2) re-pin any G11/D216 smoke/validate-art asserts that name the monster mesh set or its tri counts; (3) in-game F5 per species (world roaming + battle). Behemoth/sovereign use bevel width=0 (smooth + weighted normals only) - logged pick, the char_kit v2 body precedent."
};