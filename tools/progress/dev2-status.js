window.F5_STATUS_DEV2 = {
  "updated": "2026-12-28",
  "mode": "parallel",
  "working": { "ticket": null, "title": "lane drained — nothing ready", "note": "Tier 1 mounts complete (T0137: wayay + skeletal_revenant → mon_wayay / mon_revenant in monsterPlaceholders.js BY_SPECIES; T0138: npcBustUrl + npcPortraitHtml hook in portraits.js + npcBustUrl export in spriteAssets.js; T0146: LANDMARK_ICONS table + landmarkIconUrl + worldTextures pack entries in spriteAssets.js + embed-textures.js repack 32→38 pictures). --check PASS; full smoke PASS (v0.8.113-alpha.001). No version bump (Dev 1 lane). Dev 1 merge to-dos: (1) T0143 bridge mount math from the shipped mesh (deck +0.70 / ramp 0->+0.70 — do NOT pin +0.40) + re-pin bridge mesh asserts; (2) world3dRenderer._drawGateIcons width 36->28 + swap to landmarkIconUrl + smoke pins (landmark icons already on disk + packed); (3) dialogue-UI consumer for npc_*_bust.png plates (portraits.js npcPortraitHtml hook + NPC bust files ready); (4) T0144 boats + T0145 streetlamps; (5) F5 Elcid NPCs + bridges after T0143.", "since": "2026-12-28" },
  "next": ["Dev 1 merge to-dos (src/ lane — Dev 2 cannot touch src/): T0137 re-enable wayay + skeletal_revenant species->model mapping in monsterPlaceholders.js + re-pin G11/D216 asserts; T0138 portraits.js NPC bust hook for npc_*_bust.png plates + bust-file assert re-pins; T0142 T0143 bridge mount math must derive offsets from the mesh (deck +0.70 u / ramp 0->+0.70 — do NOT pin the ticket's +0.40) + re-pin bridge mesh asserts; T0146 install assets/sprites/icons/landmark_{village,woods,peak}.png into spriteAssets.js manifest -> embed-textures.js pack -> _drawGateIcons width 36->28 px + smoke pins; F5 Elcid NPCs + bridges after T0141/T0143."],
  "titles": {},
  "shipped": [
    {
      "ticket": "T0146",
      "title": "Round POI landmark icons (steps 1-2: candidates + final medallion set)",
      "note": "Step 1 candidates (seeds 5210-5212) + step 2 ASSET-LANDMARK-ICONS-FINAL-R2 (seeds 5230-5232, IP-Adapter on the village candidate, weight 0.55, style transfer) via ComfyUI SDXL 512x512 28 steps CFG 6.5. Deterministic _landmark-final-frame.js post: fixed 7 px ring (light 54.5-56, dark 56-60, outer 60-61.5) + circular alpha cut-out. Verified identical across all three icons: corner alpha 0/0/0/0, outer radius 61/62/61/62, ring band 7 px, opaque coverage 72.29%, preview strip (64 px + 28 px rows) checked. Installed assets/sprites/icons/landmark_{village,woods,peak}.png (128x128 RGBA, round cut-out). No src/ edits, no version bump; old gate_icon_*.png untouched. ASSET_BIBLE 18.",
      "since": "2026-12-28"
    },
    {
      "ticket": "T0138",
      "title": "Elcid NPC dialogue busts v2 + hero bust refresh (19 painterly busts)",
      "note": "ASSET-NPC-BUSTS-V2 via ComfyUI (SDXL + fp16 fix VAE, 1024x1024, 28 steps, CFG 6.5, IP-Adapter Bust_Hero_02_Mirabel.png weight 0.55 0.35-0.85; NPCs 'style transfer', heroes 'standard' after 'linear' was rejected by the node, per-job IP-Adapter image = the hero's own current bust): seeds 5300-5318. 13 NPC busts (npc_villager/hooded/selina/innkeeper/smith/paracels + v2 of sera/virgil/cassia/tubal/yael/jonah/lara, same character lines) + 6 hero busts. Post: Node+ffmpeg raw-RGBA pipeline (_busts-v2-post.js; the first PS port hit an op_Multiply bug and was dropped) - edge flood-fill white key (tol 14) + largest-blob + 2x2 box downscale. Installed: assets/sprites/npc/npc_<name>_bust.png 512x512 RGBA plates (new family) + keyed .webp masters; hero plates overwritten in place at assets/sprites/<id>/hero_<id>_bust.png 512x512 RGBA (the family portraits.js reads). No Soundbox, no src/ edits, no version bump. F5: talk to each NPC + party sheet; hero_mirabel_bust (84k px blob) + npc_virgil_bust (88k) keyed smallest - regen candidates, seeds in ASSET_BIBLE 17."
    },
    {
      "ticket": "T0142",
      "title": "High arched bridge meshes: raised span + sloped ramp (prop_canal_bridge v2)",
      "note": "origin/main merged first (5b29e7e; SESSION_STATE both-sides + generated progress files taken ours). scripts/blender/prop_canal_bridge.py rebuilt as a two-mesh script: prop_canal_bridge 240 tris (battered water-footed piers, 7-segment barrel arch, interior crown +0.64 -> 0.99 u over the -0.35 water, spandrels, flat deck walk +0.70, parapets+caps+kerbs) + prop_canal_bridge_ramp 84 tris (35-degree slab 0 -> +0.70, low end Blender -Y, sloped parapets/kerbs, bank footing). Slots stone/stone_dark/wood, origin tile-centre at ground, no clips; convert-3d-model.js --check PASS (58 models); 3D_BIBLE 14.15. Auto-pick logged: deck +0.70 (not the ticket's +0.40) because >=0.95 clearance + a +0.40 deck are mutually exclusive and T0144 cites the 0.95; T0143 derives mounts from the mesh."
    },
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
  "claims": [],
  "mergeNote": "T0138 + T0142 finished and smoke-ready on dev2-media (plus T0137 mon_* v2 from the previous session, still unmerged): 19 painted busts installed (hero 512x512 RGBA plates in place at assets/sprites/<id>/hero_<id>_bust.png - the family portraits.js already reads - + 13 new assets/sprites/npc/npc_<name>_bust.png plates + keyed webp masters) + the two T0142 bridge meshes (bridge 240 / ramp 84 tris, GLB + embedded .js) + ASSET_BIBLE 17 + 3D_BIBLE 14.15, on top of the origin/main merge 5b29e7e. No src/ edits, no version bump. Dev 1 merge to-dos: (1) T0137: re-enable wayay + skeletal_revenant species->model mapping in monsterPlaceholders.js + re-pin G11/D216 asserts; (2) T0138: portraits.js NPC bust hook for the new npc_*_bust.png plates (Dev 1 wiring) + re-pin bust-file asserts; (3) T0142: T0143 mount math must derive offsets from the mesh (deck +0.70 / ramp 0->+0.70 - do NOT pin the ticket's +0.40) and re-pin any bridge mesh asserts; (4) T0146: install assets/sprites/icons/landmark_{village,woods,peak}.png (128×128 RGBA, round cut-out) into spriteAssets.js manifest via embed-textures.js pack; _drawGateIcons width 36→28 px + smoke; (5) F5 Elcid NPCs + bridges after T0143."
};