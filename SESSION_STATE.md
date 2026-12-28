# Session State — Nightrun 2026-12-20 (Tickets-drive run)

## 2026-12-28 - Act (Dev 2, `dev2-media`, Parallel): T0082 shipped - 54 armor tier nodes on the char pair

- **T0082** SHIPPED - 54 tier-suffixed `eq_<slot>_<class>_t<n>` armor nodes (3 classes x 3 tiers x 6 slots) added to `scripts/blender/char_kit.py` on the v2 loft envelope, each carrying the `eq_slot` glTF extra (60 eq nodes per model incl. the 6 base T0077 pieces). Cloth: linen soft cap -> runed-silk pointed hat + brim -> voidweave hooded crown; Leather: rawhide cowl -> studded hood + cowl collar -> shadowhide shadowhood; Plate: bronze open helm -> horned iron helm -> steel great-helm. Chest shells grow mantles / studded shoulder caps / pauldron plates; cloth legs are a rigid robe-skirt loft on `hip` (walk swing stays inside the hem); boots / hands / cloak progress per class. Class materials reuse the 9 tint slots (cloth cloak+accent, leather grip+armor, plate armor+accent).
- Export: `char_male.glb` 559,776 B / `char_female.glb` 560,184 B, both **7,292 tris** (base 4,126 + tiers 3,166, avg 58.6 per node, largest 96), 17 joints, 12 LINEAR clips; `report()` now asserts the 60 eq nodes + `tier_tris <= 3800`; embedded `char_male.js` 749,502 B / `char_female.js` 750,062 B; `convert-3d-model.js --check` PASS (51 models).
- Ticket status note: the `main` queue row 0-AC had T0082 parked (solo or Dev 2 lane); Patrick formally unparked it for Dev 2 this session and it was implemented here. No `src/` changes, no version bump (Dev 1 lane).
- **Dev 1 merge to-dos:** (1) widen `Units.setEquipment` to exact eq mesh names - `equipment[slot] === true` currently shows EVERY node of a slot, so the 9 tier variants per slot would stack until the T0081 `eqModel` wiring lands; (2) re-pin the T0077 smoke/validate-art char-pair asserts (<=2400 tris / 6 eq_* meshes -> whole <=8000 / 60 eq_* nodes with extras); (3) QUEUE.md row-id drift (main 0-AC vs dev2 0-N, keep the shipped state); (4) Gate v2 to-dos unchanged (G/D portal `mount {u,v}` + gate icon pack + `_drawGateIcons`); (5) `assets/models/town_elcid.*` + `scripts/blender/town_elcid.py`: keep the main T0133 v2 (1,396 tris), discard the dev2 old 544-tri copy.
- Docs: `docs/QUEUE.md` row 0-N shipped; `docs/3D_BIBLE.md` 14.2 T0082 bullet; `tools/progress/dev2-status.js` T0082 shipped, working null, next empty, `mergeRecommended: true`.
- **Next (Dev 2):** lane empty again - no ready `[3d-blender]` rows; media-autopilot drained.


## 2026-12-28 — Act (Dev 2, `dev2-media`, Parallel): char-models-upgrade shipped (char_male/char_female v2 humanoids)

- **New Dev 2 ticket found + shipped:** `ticket-2026-12-28-char-models-upgrade.md` (`[3d-blender]`, ready) — upgrade the boxy `char_male`/`char_female` to detailed stylized dark-fantasy humanoids (~4–8 k tris) preserving the `units.js` contract. Recommended picks taken (logged per Nightrun rule): **17-bone CharRig kept** (no clavicle/spine_02 — main's validate-art asserts `joints === 17`), **no baked vertex-colour AO** (renderer rebuilds materials per tint slot; keeps the `.js` smaller), **~6 k tri target** (landed 4,126), **T0082 unparked** (park condition met — T0077 wiring + char pair live on `main`).
- **`char_kit.py` v2 body:** new `loft()` elliptical ring-loft primitive (rings `(z, rx, ry, cx, cy)` stacked along +Z, quad-banded, n-gon caps) replaces the v1 box/taper shells — heel-to-toe boot loft (R_x(90) so +Z→forward), calf-bulge shins, tapered thighs, deltoid caps + sleeve cuffs, curbed waist, hem-flare tunic skirt, belt + buckle, `capex`-scaled bust/pec shelf, collar, subdiv-3 head (320 tris) with nose + ears + male jaw widen. Every ring stays inside the v1 envelope so the `eq_*` shells + `id_*` pieces seat unchanged; materials, bone groups and joint overlaps preserved (rigid weights, D126). Ring density pass 1 was 3,798 tris → bumped sides 12→14 / 14→16 / 18→20 to land at **4,126 tris** (inside the 4–8 k band).
- **Bevel change:** the body now runs `bevel.soften(width=0)` (smooth shading + baked weighted normals only, the rock_boulder precedent) — the v1 chamfer is pointless on organic lofts and unpredictable at this density. All other models keep T0101 unchanged.
- **Export:** Blender 5.3.1 headless → `char_male.glb` 222,628 B / `char_female.glb` 222,736 B (both 4,126 tris — identical topology, gendered via profile scaling), 17 joints, 12 LINEAR clips, all `eq_*` nodes + extras, `report()` asserts raised body 1,000→5,000 / whole 2,400→8,000; `convert-3d-model.js` → `char_male.js` 298,876 B / `char_female.js` 299,036 B; **`--check` PASS (51 models)**. Branch-lag note: dev2's `validate-art.js` fails only on pre-existing main-fixed asserts (hero_rig 11-clip expectation, e35 webp paths) — unrelated to this change.
- **Docs:** `docs/QUEUE.md` row 0-P ✅ + T0082 row 0-N unparked ▶ (with the tier-node naming + Dev 1 wiring note); `docs/3D_BIBLE.md` §14.2 char-pair tri-budget exception; `tools/progress/dev2-status.js` shipped + `mergeRecommended: true`. Dev 1 needs **no wiring** for this drop (identical node/clip/slot names — the lazy loader picks up the new `.js` on merge); F5 check = heroes read as organic humanoids.
- **Next ▶ (Dev 2):** T0082 armor tiers (3 classes × 3 tiers × 6 slots as `eq_<slot>_<class>_t<n>` shells on the v2 envelope, ≤ ~80 tris each) — fresh session recommended (this one is near its context ceiling). The two other new 2026-12-28 tickets (`fix-world3d-units-reference`, `overworld-poi-integration`) are `[code]` Dev 1 lane.

## 2026-12-28 — Act (Dev 2, `dev2-media`, Parallel): Gate v2 — 3×2 portal redesign + ComfyUI gate icons

- **User request (approved plan):** redesign the Sinistral Peak + Whispering Woods overworld portal models at a **3.0 u × 2.0 u footprint** (the `town_elcid` precedent) with a new icon above each.
- **`dungeon_peak` v2** ✅ — `scripts/blender/dungeon_peak.py` rewritten: 3.0×2.0 obsidian crag (stepped plinth, two rock shoulders, cliff massif, ember veins), carved crypt arch (pillars + lintel + keystone + shoulders), deep `hollow` mouth, wide four-step stair, two braziers, **ruined spire crown** (the tower the dungeon climbs to), and the floating **ember sigil** (diamond + two motes) to 3.44 u. 444/2000 tris, same 4 tint slots. Blender 5.3.1 headless → GLB 27,328 B → `convert-3d-model.js` regenerated `dungeon_peak.js`.
- **`grove_woods` v2** ✅ — `scripts/blender/grove_woods.py` rewritten: 3.0×2.0 living doorway (root mound + flaring roots, **twin elder trunks** leaning in to knit the arch, face knots, lintel branch, dark `hollow` heart doorway, grove-green canopy lobes, moss, **six wisps**, flanking saplings) and the floating **wisp leaf-sigil** to 2.74 u. 516/2000 tris, same 5 tint slots. GLB 36,272 B → `grove_woods.js`. Both models keep ONE mesh + the exact slot lists → **no smoke/validate changes needed** (tri budget, 0 joints, 0 clips, slots all hold).
- **Verify:** `node scripts/convert-3d-model.js --check` PASS across all 51 models.
- **`ASSET-GATE-ICONS`** ✅ (new `[asset-creation]` media ticket, queued + run same session) — ComfyUI SDXL base, 512×512, 28 steps, CFG 6.5, seeds 1811 (peak keyhole-arch emblem) / 1812 (woods twin-trunk arch + wisp). Note: the generator ignored "white background" (peak on black, woods on sage-grey), so the shipped alpha comes from an **edge-seeded flood-fill key** (tolerance 30 RGB) + content trim + 128×128 centred downscale → `assets/sprites/icons/gate_icon_peak.png` (32.4 KB) / `gate_icon_woods.png` (26.3 KB); verified transparent corners + opaque centres. Recorded as a **new ComfyUI asset class** (world icon sprites) in `docs/ASSET_BIBLE.md` §15. Tooling lesson: PowerShell `[int]` cast ROUNDS (511.998 → 512) — use bit ops for pixel index math.
- **Dev 1 wiring handoff (src/ lane, on merge):** (1) `mount {u,v}` for the `G` (44,10) + `D` (12,2) portal records in `worldMaps.js` — the 2-deep meshes overhang the 4×2 blocks ~0.3 tile at the 0.65 anchor (the exact fix `V` got in T0109, `sceneWorld.js:406–413` already reads it); (2) pack the icons (add to `spriteAssets.js`'s world-texture manifest → `embed-textures.js`) and draw them in `world3dRenderer._drawGateIcons` (D218 slot) instead of the mini gate PNG. **In-game check (F5):** both portals should now read as full 3×2 dioramas with the glowing sigil above; note the 2D `gate_*` PNG fallbacks are unchanged.
- `docs/QUEUE.md` new row `0-O` ✅; `docs/3D_BIBLE.md` §14.5 rows updated; `tools/progress/dev2-status.js` Gate v2 → shipped, `mergeRecommended: true`.
- **Next ▶ (Dev 2):** lane empty again except T0082 (parked ⏸ until the char model merge + T0077 wiring).

## 2026-12-28 — Act (Dev 2, `dev2-media`, Parallel): "continue dev 2" — lane drained, no ready work

- **Dev 2 ready lane is EMPTY** (hard stop per 03-afk-release). Verified top-down:
  - `docs/QUEUE.md` `[3d-blender]` rows: all shipped (T0115 char pair, T0090 props, T0092 banner/signs, T0101 bevel, T0085 battle_idle, T0108 town_elcid, T0055-C massing, T032 props, T031b buildings, T025 cat). Only **T0082** (3D armor tiers) remains — explicitly parked `⏸` until the char_male/char_female player model is merged into `main` and wired by Dev 1 (T0077/T0083 chain); not unparked here.
  - `media-autopilot/queue.json`: every entry is `completed` or `cancelled` — 0 runnable jobs (music lane cancelled in Plan mode; SOUND-01/SOUND-ELCID-CAT delivered; overworld+battle BGM candidates delivered 2026-12-27).
  - Unsynced tickets T0119–T0132 checked: all `[code]` Dev 1-lane except `T0126-five-overworld-pieces` `[sound-creation]` — already delivered as `ow_overworld_c1..c5` (SOUND-BGM-OVERWORLD-5, 2026-12-27) and covered by the music cancellation. **Dev 1 needs a `sync all tickets` Plan pass for T0119–T0125, T0128–T0132.**
- No files changed this session (temp helper `_tmp-queue-dump.js` created + deleted; untracked `palette.png` / `sera_compressed.webp` scratch from a prior session left in place — Dev 1 may want to delete or commit them).
- `mergeRecommended` stays **true**: `dev2-media` holds finished, `--check`-passing work Dev 1 should merge (T0115 char pair + T0090 props + T0092 signs + T0101 bevel + T0127 WebP compression). Merging unblocks T0082 (armor meshes) as the next Dev 2 ticket.

## 2026-12-27 — Act (Dev 2, `dev2-media`, Parallel): Soundbox overworld BGM batch wrap-up

- **SOUND-BGM-OVERWORLD-5** ✅ — 5 overworld march candidates (ow_overworld_c1..c5, seeds 4501-4505, out/bgm_variants/overworld/): first attempt on `audiocpp-ace-step` failed (Soundbox job error "fetch failed" at ~33 % progress, ~5 min) ; after the user updated `sound-worker.js` (BGM/BGM_intro now default to `audiocpp-stable-audio-3-small-music`, overriding `audiocpp-ace-step`; 1× auto-retry on transient fetch-failed/timeout), ticket re-upserted via `_add-bgm-overworld-5.js` (model switched) and re-run — all 5 completed in ~60 s each (c1 61 s · c2 58 s · c3 57 s · c4 59 s · c5 ~60 s). Files: c1 630 KB/40.9 s, c2 598 KB/40.0 s, c3 613 KB/40.0 s, c4 606 KB/39.2 s, c5 613 KB/40.2 s (stereo 44.1 kHz Vorbis, seamless ~40 s loops, −16 LUFS master). The pending 26-job `SOUND-BGM-CLEAR-MELODY-1X` ticket untouched (queued/eligible; targeted runs used `--ticket`).
- **SOUND-BGM-BATTLE-5** ✅ — 5 distinct battle tracks via `SOUND-BGM-BATTLE-5`: bt_skirmish (150 BPM, D minor), bt_industrial (122 BPM, D phrygian, `_alice` percussion-first horror), bt_elite (155 BPM, E phrygian), bt_sinistral (163 BPM, G minor, gothic symphonic metal) and bt_final (170 BPM, C minor) — all via Soundbox model `audiocpp-stable-audio-3-small-music`, seeds 4511-4515; outputs out/bgm_variants/battle/bt_skirmish..bt_final.ogg (~39.3-40.3 s seamless loops, stereo 44.1 kHz Vorbis, ~640-700 KB each). All 5 jobs completed in ~60 s each; ticket status completed.
- **Next:** user picks favorite battle track(s); melody variants still pending (`SOUND-BGM-CLEAR-MELODY-1X`, 26 jobs, queued/eligible).

## 2026-12-26 — Act (Dev 2, `dev2-media`, Parallel): T0101 bevel + smooth normals shipped

- **T0101** ✅ — new `scripts/blender/bevel.py`: 1-segment chamfer (`bevel.soften(obj, width=0.008, angle=45)`, `segments=1`, `offset_type=OFFSET`, `clamp_overlap=True`) on hard two-faced edges, then shade-smooth all faces + baked WEIGHTED_NORMAL (weight 50, `keep_sharp=True`) applied to the top of the modifier stack; `rock_boulder` runs the smooth+weighted-normal half only (`BEVEL_WIDTH=0.0` — its icosphere facets sit under the 45° cut, budget unchanged 80/150). Wired into `hero_rig.py`, `char_kit.py`, `tree_oak.py`, `rock_boulder.py` (body calls after the object exists, before export).
- **Re-exports:** tree_oak 236/300 tris (3 meshes: bark/leaf/leaf_dark), rock_boulder 80/150, hero_rig 1706 tris (17 joints, 12 clips incl. battle_idle), char_male 2142 / char_female 2098 tris (within char_kit ≤2400 assert) → `.glb`+`.js` via `convert-3d-model.js`; `node scripts/convert-3d-model.js --check` PASS across all 51 models.
- **Fix found this pass:** the weighted-normal modifier must be moved to index 0 *after* making `obj` the active/selected object — `bpy.ops.object.modifier_move_to_index` failed silently otherwise, leaving "Applied modifier was not first" in the logs and an unapplied weighted normal on the rigged body. Re-ran all four affected Blender scripts (tree_oak, rock_boulder, hero_rig, char_kit) with the fixed bevel.py; no "Applied modifier" warnings remain.
- `docs/QUEUE.md` rows 0-M + T0101 → ✅; `tools/progress/dev2-status.js` T0101 → shipped, working → null, `next: []`, `mergeRecommended: true` (merge brings T0115 char pair + T0090 props + T0092 banner/signs; Dev 1 merge to-dos: T0077/T0082 wiring + prop mounting remain).
- **Next ▶ (Dev 2):** none — Dev 2 ready lane drained.


## 2026-12-26 — Act (Dev 2, `dev2-media`, Parallel): T0085 battle_idle shipped
- **T0085** ✅ — `battle_idle` combat stance clip added to `scripts/blender/hero_rig.py` (11→12 clips): the pose was ported 1:1 from `char_kit.py` `_BI_A`/`_BI_B` (bent knees with planted staggered feet — thigh+shin+foot X sum ≈ 0, hips yaw 6° chest countered, weapon arm (`hand_r`) raised/angled forward, off-hand (`hand_l`) held defensively forward); two-beat taut combat breathing on a 1.00 s loop, frames 0/14/25/39/50 with frame 0 == last frame (seamless), LINEAR tangents via `set_smooth`, same-hemisphere quaternions.
- **Export:** Blender 5.3.1 headless → `assets/models/hero_rig.glb` (123,648 B, 1066 tris, 17 joints, 12 clips — `attack 0.48 · battle_idle 1.00 · cast 0.56 · chop 0.40 · dodge 0.20 · downed 0.64 · fish 0.56 · hit 0.30 · idle 1.00 · mine 0.32 · parry 0.16 · walk 0.60 s`) → `node scripts/convert-3d-model.js assets/models/hero_rig.glb` regenerated `hero_rig.js` (166,788 B); `--check` PASS across all 48 shipped models.
- `docs/QUEUE.md` row 0-K → ✅; `tools/progress/dev2-status.js` T0085 → shipped, working → T0092, `mergeRecommended: true` (unblocks Dev 1 T0086 battle-stance wiring on merge).
- **Next ▶ (Dev 2):** T0092 `prop_banner` + 4 hanging signs (prop_sign_scales/inn/foundry/apothecary, bld_kit pattern), then T0101 bevel + smooth normals.

## 2026-12-26 — Act (Dev 2, `dev2-media`, Parallel): T0092 prop_banner + 4 hanging signs shipped
- **T0092** ✅ — `prop_banner` + `prop_sign_scales` / `prop_sign_inn` / `prop_sign_foundry` / `prop_sign_apothecary` via new `scripts/blender/prop_*.py` (bld_kit `K.Builder`/`K.cube`/`K.at`/`K.finish` pattern, factory-reset finish): 84 / 48 / 60 / 36 / 48 tris (0 joints, 0 clips); purple/gold covenant banner for chapel + gatehouse walls; scalehouse golden balance scales, Lamp Inn lantern tavern sign, Foundry anvil/hammer sign, Apothecary mortar/herb sign.
- **Export:** Blender 5.3.1 headless → `assets/models/prop_banner.glb` (4,396 B, 48 tris), `prop_sign_scales.glb` (6,392 B, 84), `prop_sign_inn.glb` (3,660 B, 48), `prop_sign_foundry.glb` (5,096 B, 60), `prop_sign_apothecary.glb` (3,784 B, 36) → `node scripts/convert-3d-model.js` regenerated the matching `assets/models/prop_*.js`; `node scripts/convert-3d-model.js --check` PASS across all models.
- `docs/QUEUE.md` row 0-L → ✅; `tools/progress/dev2-status.js` T0092 → shipped, working → T0101, `mergeRecommended: true`.
- **Next ▶ (Dev 2):** T0101 bevel + smooth normals for characters & trees.


## 2026-12-26 — Act (SOLO, Dev 2 paused): dev2-media merge + T0109 One-Tile Roads (v0.8.86-alpha.001)
- **Merge `89c98b5`** (`origin/dev2-media` → `main`): commit `0ba9608` on dev2 had swept ~190 stale main-owned files into the branch, so a plain merge conflicted on 12 files. Resolved: `--ours` (main) for `README.md`, `index.html`, `scripts/smoke-test.js`, `src/data/worldMaps.js`, `src/render3d/world3dRenderer.js`, `src/version.js`, `docs/QUEUE.md`, `SESSION_STATE.md`, `tools/progress/dev1-status.js` + progress html/txt; `--theirs` for `tools/progress/dev2-status.js`. Net import: `town_elcid.glb/.js` v2 (32,884 B, 544 tris, `convert-3d-model.js --check` up to date) + `scripts/blender/town_elcid.py` + dev2-status.
- **T0109** ✅ — `src/data/worldMaps.js` `paintRow` post-pass: roads 1 tile (col 27 north rows 12–17 / south rows 20–39; row 40 cols 27–58; col 58 rows 20–39; causeway row 20 cols 48–57); south crossing (rows 28–31) + east causeway (rows 19–23) become natural meadow isthmuses (no `=` left); `V` block → cols 26–28 × rows 18–19, portal `w:3` + `mount {u:27, v:18.5}`; spawn / South Gate return `(27,20)`; north door `(27,16)` 1×1; `sceneWorld.build` reads the optional portal `mount` (worldX/worldZ frame). Verified `town_elcid.glb` bounds x ±1.5, z −1..+1.07 → covers the 3×2 block exactly.
- **Smoke/validate re-pinned:** walkable 2045 (all reachable), road 88, caps 2, shoulders 169, water 1527, 0 bridge props, 0 lanterns, gate anchor (−8.5, −9), spawn/arrivals; G26's "no road tile with ≤1 road neighbour" rule (only true because roads were 2 wide) replaced by explicit invariants (no orphan, exactly 2 components 6 + 82, four named road ends); G10 snap asserts retargeted to the isthmus roads; D237 trim-cull still covered through pure rail-mask fixtures. `node scripts/smoke-test.js` EXIT 0, `node scripts/validate-art.js` PASS.
- **Recommended-pick (logged, Nightrun rule):** north road tip `(27,12)` is an open end (the plateau square isn't road); left as is rather than extending road onto the plateau (ticket silent).
- **Next ▶:** T0116 (hero-id rename) → T0112 → T0113 → T0111 → T0084 → T0089 → T0091, then Dev 2 rows (T0115 …) in solo.

## 2026-12-26 — Act: T0103 Plateau Square (v0.8.85-alpha.001)
- **T0103** ✅ — Elcid north area on the exact 2× overworld (`src/data/worldMaps.js`):
  - **Plateau:** one clean 6×6 `s` square (`cols 25–30 × rows 0–5`); the rift portal `(26,2,4×2)` sits centred on it; `(26,0)`/`(27,0)` stay `s` (ridge socket). Replaces the retired T0093 `r93` strokes.
  - **Bridge stub deleted:** rows 8–9 `=` → `.` — the raw 2× block was 4 wide (cols 26–29), so the post-pass clears all four columns (the ticket said cols 27–28; the old T0093 narrowing pass is gone so the full stub had to go).
  - **North road:** rows 12–17 narrowed to cols 27–28; `vestibule_elcid_north` → `(27,16)`; `elcid_north_gate.arriveAt` → `(27,14)`.
  - **Watchtower light:** `doorTx: 31, doorTy: 12` → both amber pools on the tower footprint (`worldZ(12.5)`), none left on row 14.5; `sceneWorld.js` unchanged (already honoured `doorTx`/`doorTy`).
  - **Comment blocks** (`worldMaps.js` header + T52 table) refreshed.
- **Smoke (`scripts/smoke-test.js`) re-pinned to measured values:** bridge props 28→24 (N-S 12→8), lanterns 12→8, road 164→152, caps 12→10, shoulders 154→152, rim mix 28 `^`·6 `s`·10 `.`; `4a` bridge list loses the 4 stub tiles + new "no `=` in rows 0–11" asserts; `E3-B` road-tile asserts → cols 27–28; `G15` rows 8–9 `....` + plateau `.ssssss.` rows 0–5; `G13b` road probe → `(28,15)`; `G27` rewritten for the plateau gate (walk from the road, flood to `(27,3)`, `rift_sealed` on the gate tile, `rift27.z = 2.8 − 27.5`, Watchtower pools at `worldZ(12.5)`); `G29` highland probe `(26,2)` → `(25,2)` (26–29 × 2–3 is now the gate); `G31` rim/road/caps/shoulders; `G33` north door `(27,16)` / return `(27,14)`; T54 assert aligned to the T0114 `var model = "hero_rig"` shape (was failing after T0114).
- **Result:** the pre-existing G27 `rift_sealed` failure is FIXED — `node scripts/smoke-test.js` is fully PASS (first time since T0093). `node scripts/validate-art.js` PASS.
- **Dev 2 readout:** `origin/dev2-media` @ `739994e` — T0108 `town_elcid` 3u×2u mesh delivered (504 tris), `mergeRecommended: true`, next T0115. Merge is queued for the start of T0109 (needs `town_elcid` on main).
- **Next ▶ (Dev 1):** T0109 (1-tile paths + natural isthmuses + Elcid 3×2 mount; supersedes T0103's 2-tile road → 1 tile), then T0116 → T0112 → T0113 → T0111.

## 2026-12-26 — Act: T0105 Bag duplicate-row fix + drag reorder + right-click/long-press menu (commit 2ef1120)
- **T0105** ✅ — root cause fixed: `BattleUI._renderBagModal` now writes `self.els.bagModalBody.innerHTML = html` before building the grid, so repeated uses/re-opens no longer append duplicate `.bag-grid` rows; the intro paragraph, `Gold: N G` line and empty-state hint render again.
- **Party engine:** added `"bagOrder"` to `PARTY_DURABLE_KEYS` (additive D16 policy — SAVE_SCHEMA stays 4), seeded `bagOrder` in all three party factories, `addBagItem` appends new ids, `useBagItem`/`dropBagItem` prune emptied stacks, new exports `getBagOrder`, `swapBagEntries`, `dropBagItem`; `getBagEntries` iterates `bagOrder` with legacy `Object.keys(bag)` fallback.
- **Bag UI:** `renderGrid` accepts `opts.onReorder`/`opts.onMenu`; slots gain `data-item-id`/`data-idx`/`role="button"`/`tabindex="0"`; pointer drag (6 px threshold, `.slot-ghost`, `.dragging`, `.drop-target`) swaps entries; right-click / touch long-press (550 ms) opens a floating `.slot-menu` with Use / Examine / Drop (two-tap confirm), closed by outside click, Escape or `closeAllModals()`.
- **Styles:** `.slot.dragging`, `.slot.drop-target`, `.slot-ghost`, `.slot-menu`, `.slot-menu-btn`, `.bag-examine`, `.empty-grid` rules added.
- **Smoke:** new asserts for `swapBagEntries`, `getBagOrder` legacy fallback and `dropBagItem`; test reaches the pre-existing G27 `rift_sealed` failure only (unrelated to T0105). `?v=` remains 89, SAVE_SCHEMA 4.
- **Next ready item:** T0110 (Dev Tools tabs reorganize + F5 world-look helper retirement).

## 2026-12-26 — Ticket sync (docs/QUEUE.md)

- **2026-12-26 sync (Plan → Act):** `docs/QUEUE.md` rewritten for SOLO mode (2026-12-26 sync):
  - New rows queued `▶`: T0105 (Bag duplicate-row/drag-reorder/right-click menu), T0110 (Dev Tools tabs), T0104 (overworld frame-time optimisation, acceptance criteria written into the row per ticket root cause), T0106 (high-poly snow-peak kit, `[3d-blender]`), T0108 (Elcid 3×2 town model, `[3d-blender]`), T0103 (+T0109 merged map pass), T0111 (first live BGM set, `[sound-creation]`).
  - Backfilled shipped rows: T0074 ✅ (v0.8.56 gen-f5-status repair + bump-version.js F5 hook), T0088 ✅ (v0.8.57 south road narrowing), T0096 ✅ (v0.8.58 south bridge narrowing).
  - De-duplicated rows: T0078 (kept ✅ version), T0079 (kept detailed version), T0099 (kept first ⏸ version).
  - T0077 flipped ⛔ (dep T0076).
  - Locked nightrun order updated: T0105 → T0110 → T0104 → T0106 → T0108 → T0103+T0109 → T0111 → T0090 → T0101 → T0076 → T0082 → then T0089 → T0084 → T0081 → T0077 (after T0076) → T0092 → T55-B rest → T22 → T01 → T03 → T04 → T07 → T10 → T16-Boss → T23 → T24 → T26 → T28 → T29 → T30 → T34 → T35.
  - Dev 2 progress: zero un-merged commits on `origin/dev2-media` (last activity 2026-12-25; no dev2-status.js on origin).
  - `tools/progress/dev1-status.js` refreshed (next: T0105, T0110).


## 2026-12-26 — Act: T0087 Turn Strip Right (v0.8.83-alpha.001)

- **T0087** ✅ — move the battle turn-order strip (`#turn-bar`) to the **top-right** inside `<main class="stage-wrap">`:
  - `styles.css`: `#app-shell.mode-battle .turn-bar` now anchors `top: 12px; right: 12px; left: auto;` (was `top: calc(var(--b-tab) + 12px); left: 12px;`), keeping `max-width: calc(100% - 24px)`; comments realigned top-left → top-right (frame-layout comment + Ticket 15 block comment); `#turn-bar` global rule gains `position: relative;`.
  - `styles.css`: `.banner-stack` (Achievement/Ledger toasts) stays top-left inside `.stage-wrap` — `top: 68px` → `top: 12px` (left 12px unchanged; the ≤640px media rule `top: 64px` → `top: 12px`).
  - `index.html` unchanged (`#turn-bar` already inside `<main class="stage-wrap">` since T071); `#party-strip` (left) and `#bottom-dock`/`#combat-log` (right) untouched.
  - `scripts/smoke-test.js`: new T087 asserts (top-right anchor `top:12px; right:12px; left:auto;` + `.banner-stack` `position:absolute; top:12px; left:12px;`), D145 message corrected (top-left → top-right), Stage-Left message text updated.
  - Version bump `v0.8.83-alpha.001` "Turn Strip Right" (`src/version.js`, `index.html ?v=` + `#version-tag`); README changelog line added; `tools/progress/dev1-status.js` refreshed (T0087 shipped; next T0090).
  - Verify: `node scripts/smoke-test.js` PASS except the pre-existing G27 `rift_sealed` failure (T0093 rift fallout, unrelated).
  - Pending in-game check: F5 the battle — the turn-order strip sits at the top-right corner of the battle frame, clear of the party cards (left) and toasts (top-left).


## 2026-12-26 — Act: T0108 Shore Clip artifact fix (v0.8.82-alpha.001 "Shore Melt")

- **T0108** ✅ — fix the map-wide visual artifacts (giant olive-green wedges + black diagonal streaks) introduced by the T0107 Shore Clip pass:
  - `src/render3d/world3d.js` (`clipPeakGeometry`): the clipped world point `(nx, nz)` was written back into the geometry with world-space numbers as LOCAL vertex positions — the mesh then scales/rotates/translates it again, flinging coastal peak-base vertices 15–40 u across the map (giant grass-coloured triangles + huge shadow-map streaks). The write-back now converts the clipped world point to mesh-local space (exact inverse of position → `rotation.y` → scale): `lx = (cos·dx − sin·dz) / tr.sx`, `lz = (sin·dx + cos·dz) / tr.sz`.
  - `src/render3d/world3d.js`: `if (!over) return baseGeo;` could never trigger (an empty array is truthy) → `if (!over.length) return baseGeo;` (fully-inland massifs share the cached geometry again); removed the dead `if (!over) over = [];` line and the duplicated `var bCx`/`var bCz` declarations in the flank block.
  - `scripts/smoke-test.js`: T0108 pins added in the T0107 block (clipPeakGeometry present · local-space write-back `/ tr.sx` · `/ tr.sz` · `over.length` guard).
  - Version bump `v0.8.82-alpha.001` "Shore Melt" (`src/version.js`, `index.html ?v=` + `#version-tag`); README changelog added; `tools/progress/dev1-status.js` + progress regenerated.
  - Verify: `node scripts/smoke-test.js` runs through the T0107/T0108 block and stops only at the pre-existing G27 `rift_sealed` failure (`scripts/smoke-test.js:9759`, T0093 rift fallout — unrelated).
  - Pending in-game check: F5 the overworld — the diagonal black streaks and green wedges must be gone; coastal massif bases hug the shoreline; islands/peaks otherwise unchanged.

## 2026-12-26 — Act: T0107 Alpine Foothills, "Raised Crowns" (v0.8.79-alpha.001)

- **T0107** ✅ — raise mountain heights for the new land floor + remove remaining mountain-in-water tiles:
  - `src/render3d/sceneWorld.js`: removed `SEA_CRAG_BLOCKS` / `isSeaCragBlock` / `t.seaCrag`; `heightOf` returns `STEP.PLAIN` for every mountain tile; `isWaterCell` is water-only; peak bases now `y: STEP.PLAIN`; heights raised (hero 6.6–7.8 u, interior ×1.35 cap 5.2 u, shore 0.8–1.5 u; flank threshold 3.60 u).
  - `src/render3d/waterMesh.js` + `groundMesh.js`: no `seaCrag` references — only `kind === "water"` counts as water; all mountain tiles are ground.
  - `scripts/smoke-test.js` + `scripts/validate-art.js`: pins re-cut (0 sea-crag tiles, all mountain heights `STEP.PLAIN`, all peak bases `STEP.PLAIN`, water mesh 1556, peaks tall ≥4.2 u).
  - Version bump `v0.8.79-alpha.001` "Raised Crowns" (`src/version.js`, `index.html ?v=` + `#version-tag`); README changelog added; `tools/progress/dev1-status.js` + progress regenerated.
  - Verify: `node --check` clean; `node scripts/validate-art.js` PASS; `node scripts/smoke-test.js` stops only at the pre-existing G27 `rift_sealed` failure.

## 2026-12-26 — Act: T0107 Alpine Foothills, "Solid Ground" (v0.8.78-alpha.001)

- **T0107** ✅ — land under mountains + retired E72 silhouette ridge band:
  - `src/render3d/sceneWorld.js`: `heightOf` returns STEP.PLAIN (land) except three offshore crag blocks `(11,13)`, `(26,8)`, `(13,25)` at STEP.WATER; tiles carry `t.seaCrag`; peak bases sit on land for massifs and on water for crags.
  - `src/render3d/waterMesh.js`: `isLand` excludes seaCrag only; `shoreField` / `waterMesh` count water + sea-crag tiles (1556 + 12).
  - `src/render3d/groundMesh.js`: `landTiles` now carries mountain tiles (`t.kind !== "water" && !t.seaCrag`); `neighborHeight` treats seaCrag as water.
  - `src/render3d/worldMotion.js`: `dress()` returns `ridge: 0` — no live ridge columns; pure `applyRidge` / helpers stay for the sample sheet.
  - `scripts/smoke-test.js` + `scripts/validate-art.js`: pins re-cut (land mountain plinth STEP.PLAIN, sea crag STEP.WATER, 115 massifs, water mesh 1556+12, G31 `ridge === 0`, no `ridge` tiles).
  - Version bump `v0.8.78-alpha.001` "Solid Ground" (`src/version.js`, `index.html ?v=` + `#version-tag`); README changelog added; `tools/progress/dev1-status.js` + progress regenerated.
  - Verify: `node --check` clean on edited files; `node scripts/smoke-test.js` stops only at the pre-existing G27 `rift_sealed` failure (`scripts/smoke-test.js:9753`, T0093 rift fallout — unrelated to T0107).

## 2026-12-26 — Act: T0107 Alpine Foothills, "Colossal Crowns" pass 3 (v0.8.77-alpha.001 "Colossal Crowns")
## 2026-12-26 — Act: T0107 Alpine Foothills, "Colossal Crowns" pass 3 (v0.8.77-alpha.001 "Colossal Crowns")

- **T0107** ✅ — aligned 2×2 mountain blocks merge into ONE peak prop each (115 merged massifs instead of 460 per-tile spires):
  - `src/render3d/sceneWorld.js`: `peakEmitted` map declared at the overworld `tiles.forEach` scope; the mountain branch keys blocks by `bx = floor(tx/2), by = floor(ty/2)` and emits ONE block-centred peak prop per 2×2 block (`span: 4`, `x = worldX(bx*2+0.5)`, `z = worldZ(by*2+0.5)`, `y = STEP.WATER`). Heights: hero blocks 5.2–6.2 u snow-capped (`flanks 2`, `pSize 1.70–1.95`), shore blocks 0.55–1.15 u crags (`flanks 0`), other blocks `0.95 + 1.15·bd + 0.95·region ± 0.575` (+0.8 density spike when `hash(bx,by,88) > 0.84`) + hero gaussian `0.50·exp(−dHeroB²/1.8)`, clamped 0.95–3.95 u (`flanks 1` at ≥2.95 u). Colour / variant / rotY hashed per block. `world3d.js` needed no change (it already sizes peaks off `p.size`/`p.height`/`p.flanks`; `span` is descriptive).
  - `scripts/smoke-test.js`: T102b pin re-cut from "one peak per mountain tile" to the merged block count (`peaks6.length === 115`).
  - Version bump `v0.8.77-alpha.001` "Colossal Crowns" (`src/version.js`, `index.html ?v=` + `#version-tag`, via `bump-version.js`); README changelog added; `tools/progress/dev1-status.js` + progress regenerated.
  - Verify: `node --check` clean on `sceneWorld.js`; `node scripts/smoke-test.js` runs through all mountain/peak asserts (115 massifs, `STEP.WATER` bases, varied heights, flanks, no model) and stops only at the pre-existing G27 `rift_sealed` failure (`scripts/smoke-test.js:9745`, T0093 rift fallout — unrelated to T0107).


## 2026-12-26 — Act: T0107 Alpine Foothills, "Jagged Crowns" pass 2 (v0.8.76-alpha.001 "Jagged Crowns")

- **T0107** ✅ — raised rocky ranges + sharp wedge-faceted peaks:
  - `src/render3d/sceneWorld.js`: non-hero height base raised to `0.85 + 1.55·dens·(0.70+0.35·region) ± 0.30` plus hero gaussian `1.35·exp(−dHero²/5.12)`, capped 2.95 u; real-map tally median **1.63 u**, p75 **2.03**, p90 **2.37**, 238 mid / 219 low / 3 tall (heroes unchanged). Shore crags 0.45–0.95 u; interior `pSize = 0.86 + hash·0.26`; dense cores (`dens ≥ 0.65`, hash > 0.6) get 1 low spur flank alongside the hero ring.
  - `src/render3d/world3d.js`: `peakGeometry` now uses sharp ridge bumps — `Math.pow(1−d, 1.3)` falloff, per-bump axis + aspect wedges (~0.62–0.82), tier 0 = 2 bumps, tier 1 = 3 bumps, tier 2 = 3 wider summits; grid `N = 6` for tier 0/1 and `8` for tier 2; jitter 0.045 (tier 0/1) + ridged crease term `0.06·|sin(...)|`; `xyJit` 0.045; tier-0 grass line 0.48.
  - Version bump `v0.8.76-alpha.001` "Jagged Crowns" (`src/version.js`, `index.html ?v=` + `#version-tag`); README changelog; `tools/progress/dev1-status.js` + progress regenerated.
  - Verify: `node --check` clean on both files; `node scripts/smoke-test.js` stops only at the pre-existing G27 `rift_sealed` failure (`scripts/smoke-test.js:9745`).

## 2026-12-26 — Act: T0107 Alpine Foothills, "Three Crowns" cut (v0.8.75-alpha.001 "Alpine Foothills")

- **T0107** ✅ — flat rolling hills + one snow-capped hero peak per mountain cluster:
  - `src/render3d/sceneWorld.js`: new `HERO_PEAKS` table at module scope — the three cluster hearts `(4,11)` west, `(50,12)` north-east, `(41,52)` south. Hero tiles: `pH 3.4–4.0`, `pSize 1.30–1.45` (~4.0–4.5 tiles across), `flanks 2`. Every other mountain tile is a low rolling hill: `base = 0.42 + 0.8·dens·(0.8+0.3·region) ± 0.24`, plus a gaussian shoulder `1.5·exp(−dHero²/5.12)` capped at 2.9 u (so no other tile reaches snow); flank 1 only within 1.5 tiles of a hero, else 0; shore tiles stay tiny crags 0.35–0.8 u.
  - `src/render3d/world3d.js`: `peakTier(h)` thresholds tightened (≥3.0 → 2 snow, ≥1.6 → 1 rocky, else 0). `peakGeometry` now shapes per tier: tier 0 = one broad soft dome (jitter 0.012), tier 1 = two broad bumps, tier 2 = 2–3 wider summits (jitter 0.030). Colour ramp lines are tier-dependent (foothills stay green up to ~55 % local height, shoulders rock out at ~42 %, heroes 34 %); snow/snowShade only on tier 2. `peakGeometry(variant, rockHex)` signature + `setAttribute("color"` pins preserved.
  - Version bump `v0.8.75-alpha.001` "Alpine Foothills" (`src/version.js`, `index.html ?v=` + `#version-tag`, via `bump-version.js`); README changelog updated; `tools/progress/dev1-status.js` + progress regenerated.
  - Verify: `node --check` clean on both files; `node scripts/smoke-test.js` stops only at the pre-existing G27 `rift_sealed` failure (`scripts/smoke-test.js:9745`).

## 2026-12-26 — Act: T0107 Alpine Foothills (v0.8.74-alpha.001 "Alpine Foothills")

- **T0107** ✅ — density-tiered mountain massifs + green→rock→snow colour tiers:
  - `src/render3d/sceneWorld.js`: peak heights now derive from a 5×5 mountain-density count (`mDens`) + a low-frequency regional wave; `dens = clamp((mDens-8)/15)`, `elev = dens * (0.35 + 0.65*region)`, `pH = 0.5 + 4.2*elev ± hash jitter` (shore tiles stay tiny crags, 0.35–0.8 u). Measured on the overworld: 460 peaks spanning 0.36–4.79 u (183 low <1.5, 186 mid 1.5–3.0, 91 tall ≥3.0), all at `STEP.WATER`, one peak per mountain tile, 223 with 2 flanks.
  - `src/render3d/world3d.js`: `peakGeometry(variant, rockHex)` keeps its pinned signature (a tier is taken via `arguments[2]`; cache key gains `|tN`); new `peakTier(h)` (≥3.0 u → tier 2 snow, ≥1.5 u → tier 1 rocky, else tier 0); per-vertex ramp now grassy (`moss` → `meadowLight`) below 0.34 → rock (0.34–0.58) → rockLight (0.58–0.74), and only tier 2 reaches snowShade (>0.74) → snow (>0.86); main mesh uses `peakTier(p.height)`, flanks `peakTier(fh)` so low shoulders never read as snow.
  - Version bump `v0.8.74-alpha.001` "Alpine Foothills" (`src/version.js`, `index.html ?v=` + `#version-tag`); README changelog added; `tools/progress/dev1-status.js` + progress regenerated.
  - Verify: `node --check` clean on both files; `node scripts/smoke-test.js` runs through the mountain checks and stops only at the pre-existing G27 `rift_sealed` failure (`scripts/smoke-test.js:9745`).

## 2026-12-26 — Act: T0107 Wide Range → Broad Massifs (v0.8.73-alpha.001)

- **T0107** ✅ — mountain massifs rebuilt as broad multi-summit heightfield meshes:
  - `src/render3d/world3d.js`: `peakGeometry(variant, rockHex)` now builds an 8×8 non-indexed heightfield (~128 flat-shaded tris) with 2–3 rounded summits (raised-cosine bumps summed + clamped) and an edge skirt; same per-vertex rock→rockLight→snowShade→snow colour layer; main mesh footprint radius `1.55 × p.size` (~3–4 tiles across) and height `p.height` (~1.8–3.0 u, was ~12 u); flanks `2.5 × fs` low shoulders; second spire mesh removed (the multi-summit geometry covers it).
  - Version bump `v0.8.73-alpha.001` "Broad Massifs"; README changelog added; `tools/progress/dev1-status.js` + progress regenerated.
  - Verify: `node --check src/render3d/world3d.js` clean; `node scripts/smoke-test.js` runs through the mountain checks and stops only at the pre-existing G27 `rift_sealed` failure (`scripts/smoke-test.js:9745`).

## 2026-12-26 — Act: T0103 Snowline (v0.8.71-alpha.001 "Snowline")

- **T0103** ✅ — "Snowline" (snow-capped jagged spires on top of Spires Return):
  - `src/render3d/palette.js`: high-mountain tones — `rockLight #7a8394`, `snow #d6e0ea`, `snowShade #8fa3b8`.
  - `src/render3d/world3d.js`: `peakGeometry(variant, rockHex)` rebuilt — jittered 8×3 faceted horn built non-indexed (flat facets) with a per-vertex `color` layer: rock → rockLight → snowShade → snow up the horn with angular snow streaks; the `kind === "peak"` no-model branch now uses a white vertex-coloured toon material `surf("#ffffff", true)` and passes `colMain` as the rock tone to the main spire, the hashed flank shoulders (`peakGeometry(2 + fi, colMain)`) and the ~40 % second interior spire (`peakGeometry(3, colMain)`).
  - `scripts/smoke-test.js`: Snowline asserts (~7534) — palette gains `snow` / `snowShade` / `rockLight`; `world3d.js` source carries `peakGeometry(variant, rockHex)` + `setAttribute("color"`.
  - Version bump `v0.8.71-alpha.001` "Snowline" (`src/version.js`, `index.html ?v=` + `#version-tag`); README changelog line added by hand; `tools/progress/dev1-status.js` + `progress.txt/.html` regenerated.
  - Verify: `node scripts/smoke-test.js` runs through the Snowline asserts (pass) and stops only at the pre-existing G27 `rift_sealed` failure (`scripts/smoke-test.js:9745`, T0093 rift fallout — unrelated); `node scripts/validate-art.js` PASS (36 sprites).

## 2026-12-25 — Act: T0103 Spires Return (v0.8.70-alpha.001 "Spires Return")

- **T0103** ✅ — "Spires Return" (supersedes the flat-shelf "Rock from the Sea" look):
  - `src/render3d/sceneWorld.js`: peak props drop the `model: peak_a|b|c` line (blocky cubes gone); mountain tile height is now `STEP.WATER` (−0.35) instead of `STEP.WATER − 0.10`.
  - `src/render3d/world3d.js`: removed `mountPeakDressing` (function + call) and the dead peak-mesh scaling block; the no-model peak branch keeps the faceted spire + flank shoulders, drops the rock skirt and tip cap, and adds a second smaller spire on ~40 % of interior massifs (hash 95–99, `peakGeometry(3)`).
  - `src/render3d/waterMesh.js`: `isWater()` and `shoreField()` now include `mountain` tiles, `isLand()` excludes them; `waterMesh()` emits one quad per water OR mountain tile at sea level → rippling water + foam along the real grass/woods bank.
  - `scripts/smoke-test.js`: mountain plinth pin re-cut to `STEP.WATER`; E69 shore-field / water-mesh pins now `1556 + mountain tiles`; source asserts added (no peak `model`, no `mountPeakDressing`, waterMesh includes `mountain`).
  - `scripts/validate-art.js`: mountain plinth pin re-cut to `STEP.WATER`.
  - Version bump `v0.8.70-alpha.001` "Spires Return"; `tools/progress/dev1-status.js` + `progress.txt/.html` regenerated.
  - Verify: `node scripts/smoke-test.js` PASS except pre-existing G27; `node scripts/validate-art.js` PASS.


## 2026-12-25 — Act: SOLO Nightrun start (whole queue, code + Dev 2 3D) + T0098 (v0.8.65-alpha.001 "Instance Props")

- **T0097** ✅ — Overworld environmental props in `src/render3d/sceneWorld.js` (inside the `areaType === "overworld"` block, after the bridge branch):
  - Forest Edge Breakup: meadow/tallgrass tiles 4-adjacent to `w` woods get hashed `edge_tree` (`tree_oak` meshScale 0.55–0.85) — the dense woods box tapers into the plain.
  - Open Plain accents: low sunken bushes (`tree_oak` 0.32–0.45, y −0.12) + small mossy stones (`rock_boulder` 0.28–0.48) on meadow/tallgrass, sparse hashed thresholds.
  - Roadside: `mile_marker` (`pillar_stone` meshScale 0.35–0.50) on meadow 4-adjacent to a road/bridge tile.
  - Highland: occasional `pillar_ruin` (`pillar_stone` 0.55–0.85) on non-boulder highland tiles.
  - Clearance: the new scatter only runs on `meadow`/`tallgrass`/`highland` tiles (never `d` roads, `=` bridges, `~` water, portal glyph tiles — those kinds are excluded by the branch conditions) and uses hashed seeds 5–28 independent of the canopy/boulder seeds.
  - Version bump `v0.8.66-alpha.001` "WildAccents" (`src/version.js`, `index.html ?v=` + `#version-tag`).
  - Verify: `node scripts/smoke-test.js` PASS (v0.8.66-alpha.001).
  - F5: verify in-game via F5 (overworld) — shot key `t97_overworld_props` per ticket (apparatus retired).

## 2026-12-25 — Act: SOLO Nightrun start (whole queue, code + Dev 2 3D) + T0098 (v0.8.65-alpha.001 "Instance Props")

- **Scope change:** flipped `docs/QUEUE.md` scope header PARALLEL → SOLO (Dev 1 owns all `[code]`/`[lore]` + `[3d-blender]` rows; everything ships on `main`; `dev2-media` has zero un-merged commits). Media queue fully drained — T066 Soundbox BGM and T0099 icon-art stay parked.
- **T0098** ✅ — Instance environmental props in `src/render3d/sceneWorld.js` (`areaType !== "overworld"` block):
  - Whispering Woods (`theme === "woods"`): low woodland bushes (hashed `tree_oak` meshes, meshScale ~0.30–0.42, sunk −0.15), small mossy stones (`rock_boulder`, ~0.25–0.45), and dense perimeter trees (tree_oak ~0.70–0.95) on `#` border tiles that touch the map edge.
  - Sinistral Peak / dungeon (`theme === "dungeon"`): crumbled rubble (`rock_boulder` ~0.25–0.45) and weathered ruin/broken pillars (`pillar_stone`, varied meshScale/rotY) near edge/corner tiles.
  - Clearance rule: no props on `,` `=` `~` `E` nodes (O/C/X/F), `P` pillars, spawn/chest/npc/monster tiles; a shared `onPerimeter(tx,ty)` helper serves the woods and dungeon branches.
  - Version bump `v0.8.65-alpha.001` "Instance Props" (`src/version.js` codename corrected to "Instance Props").
  - Verify: `node scripts/smoke-test.js` PASS (v0.8.65-alpha.001); existing instance asserts (E51 instance name/portal label checks) untouched.
  - F5: verify in-game via F5 (instance views) — shot key `t98_instance_props` per ticket (apparatus retired).
- Dev 1 status (`tools/progress/dev1-status.js`) moved T0098 to `shipped`, working → T0097.

## 2026-12-25 — Act: T0103 Rock from the Sea (v0.8.69-alpha.001, commit a996b69)

- **T0103** ✅ — Mountain shore blend / elevation trim:
  - `src/render3d/sceneWorld.js`: `heightOf` now returns `STEP.WATER - 0.10` (flat shelf sunk under the water apron — no ground box, no plinth, no terraces); added `seaStepOf(map, areaType, theme, tx, ty)` (1 = touches water, 2 = one ring inland, 3+ = deeper inland); peak props sit at `STEP.WATER` with sea-step-scaled heights — shore crags 0.8–1.3 (no flanks), mid shoulder 1.2–1.8 (0–1 flank), full massif 1.8–3.0 thick interior + 2 flanks / 1.0–1.6 thin + 0–1 flank — tip cap dropped; removed T070 boulder scatter on mountain tiles.
  - `src/render3d/groundMesh.js`: mountains excluded from terrain-box emission (their tile stays in `cells` so neighbours still cliff down to water).
  - `scripts/smoke-test.js` + `scripts/validate-art.js`: mountain plinth pinned to flat `STEP.WATER - 0.10`; added peak sea-level base + height-variance asserts.
  - Version bump `v0.8.69-alpha.001` "Rock from the Sea" (`src/version.js`, `index.html ?v=` + `#version-tag`); `tools/progress/dev1-status.js` moved T0103 to working/shipped; `tools/progress/progress.txt/.html` regenerated.
  - Verify: `node scripts/smoke-test.js` PASS except pre-existing G27 (rift_sealed); `node scripts/validate-art.js` PASS.
  - Commit a996b69 pushed to origin/main.
- **Pending follow-up (next ready item):** finish the T0102 clean-up in `src/render3d/world3d.js` — stop mounting `mountPeakDressing` on modelled peaks (keep the code-built spire/skirt/flanks only as the mesh-load fallback), clamp the peak blob radius to ≤0.7 u; optional: extend `waterMesh.js` `isWater()` to include mountain tiles so rippling water + foam runs between the spires instead of the dark apron.
- Dev Queue 1 next: `T0082` / `T0090` / `T0077` per `tools/progress/dev1-status.js`.

## 2026-12-25 — Act: T0078 Quiet Bags (solo nightrun opening wave)

- **T0078** ✅ — Bag & Shop slot grid polish (first wave of bags):
  - `styles.css`: `.slot` gets the framed dark-fantasy box (`background: var(--surface-2, #1b1815)`, `border: 1px solid var(--border, #4a3f2d)`, `border-radius: 6px`, `cursor: pointer`) + `.slot:hover` / `.slot.selected` gold `#d6b25e` border.
  - `src/ui/bagUI.js`: `renderGrid()` drops the last inline height override (CSS grid drives geometry), `.slot-qty` stack badge appends to `slotEl` (not `iconArea`), icon-less slots show a readable 2–3 char abbreviation (`slotAbbrev`) instead of the `String.fromCharCode(0x25a1…)` boxes, and every slot sets `data-tip` with name + ` — ` + description (tipUI.js delegation covers dynamic slots).
  - Version bump `v0.8.61-alpha.001` "Quiet Bags" (`src/version.js`, `index.html ?v=` + `#version-tag`).
  - Note: ticket AC asked to update `docs/f5-latest.js` with `t78_bag`, but the F5 checklist apparatus (`docs/f5-latest.js`, `f5shots/`) was retired (eb095ec) — verified in-game via F5 (Bag `B` / shop) instead.
  - Verify: `node scripts/smoke-test.js` PASS (v0.8.61-alpha.001).
  - Commit `d92936c` pushed to `origin/main` (10 files, +156/−122).


## 2026-12-25 — Act: T102 Stone Spires (mountain peak rebuild)

- **T102/T102b** ✅ — Mountain blocks replaced by neighbour-aware faceted peak massifs:
  - `src/render3d/sceneWorld.js`: plinth lowered to `0.55–0.85 u` with deterministic per-tile `hash(tx,ty,41)`; `heightOf` now receives `tx, ty` at the `build()` call site; peak props neighbour-aware — thick tiles (≥2 mountain neighbours) spawn a tall main spire (1.25–2.25 u) + 2 flank shoulders, thinner tiles spawn shorter spires (0.45–0.90 u) + 0–1 flanks; rock skirt covers tile seams; pale cap on tallest peaks; hashed tip colour slot.
  - `src/render3d/world3d.js`: cached `peakGeometry()` / `peakHash()` + facade builders so every mountain tile spawns its peak cluster without duplicating meshes.
  - `scripts/smoke-test.js` + `scripts/validate-art.js`: T70 re-pinned to T102 — heights 0.55–0.85, vary across tiles, every mountain tile spawns a `peak` prop with `flanks ≥ 2` somewhere.
  - Bump `v0.8.60-alpha.001` \"Stone Spires\" (`src/version.js`, `index.html ?v=` + `#version-tag`).
  - F5: new unique shot key `t102b_massif` captured → `docs/f5shots/t102b_massif.png`; build row prepended to `docs/f5-latest.js`; `docs/f5-status.js` regenerated (`rows:78 open:33`); `node scripts/f5-shots.js --audit` PASS (86 builds).
  - Verify: `node scripts/smoke-test.js` PASS (v0.8.60-alpha.001).
  - Commit `cb6c192` pushed to `origin/main` (11 files, +251/−128; new `docs/f5shots/t102b_massif.png`).

## 2026-12-25 — Act: T68 Master BGM loop-wrap & mastering CLI

- **T68** ✅ — Tooling-only: `scripts/master-bgm-loops.js` ffmpeg pipeline (silence trim → equal-power tail-to-head wrap → −2.5 dB mid-scoop @ ~450 Hz → two-pass loudnorm −15 LUFS / TP −1.0 → stereo Ogg Vorbis 44.1 kHz; --help … detects missing ffmpeg). No version bump, no SAVE_SCHEMA change. Version bump + F5 t68_loops + audit PASS. Shipped as part of v0.8.51-alpha.001 "Rig Eleven" build cycle (commit 68fa9ee).
- **T55-B** (architecture/overworld scope): ground chain fix shipped v0.8.53-alpha.001 "Ground Surface Color" (colorMode "multiply" reaches groundMesh); surface PNGs wired to tile kinds; 15 missing shot PNGs captured (t55a_village, t55_tex, t55b_world, t57_toasts, t64_toasts, t65_scale, t59_zoom, t63_tex, t61_follow, t62_spawn, t69_surfaces, t70_mountains, t71_hud_frame, t72_bag; t60_bag already existed). Audit PASS 82 builds.
- **Dev 2 lane (dev2-media)**: T54 npc_* meshes code half shipped, T01 weapon meshes + downed clip, T03 dodge/parry clips; dev2 SESSION_STATE fallback updated; mergeRecommended false.
- **F5:** node scripts/f5-shots.js --audit PASS (82 builds); smoke test PASS (v0.8.51-alpha.001, incl. T68 t68_loops). docs/f5-latest.js backfilled with T069–T072 Rig Eleven blocks + shots t69_surfaces/t70_mountains/t71_hud_frame/t72_bag.

## 2026-12-24 — Act: T55-B nameplate declutter shipped (v0.8.50-alpha.001 "Quiet Plates")

- Nameplates rendered only within 2 tiles of party leader in 3D world; always-on brass badge dot over other NPCs; F5 keys t55b_name–t55b_done; smoke PASS; commit 8dd4dfc pushed to origin/main.

---
## 2026-12-25 — Plan: T68 marked ✅ in QUEUE.md; re-run gen-f5-status.js + f5-shots --audit (rows:78 open:33, 82 builds PASS).

## 2026-12-25 — Act: T074 finish — setGear asserts + downed KO visuals + E70 dodge/parry
- **T074 completed** (v0.8.56-alpha.001 "Wire Unique Weapon Models"): `src/render3d/units.js` `LOOP_CLIPS.downed` → `false` (the `downed` clip is LoopOnce + clamps at its final keyframe, so the KO pose holds); `src/render3d/battle3d.js` KO visuals per `docs/3D_BIBLE.md:571` — fallen hero tint dimmed ×0.58 (`tintRoot(... dead ? 0.58 * ... : ...)`), `rec.ring.visible = false` while down, `rec.blob` widened 1.5× + shifted −0.16 z under the crumpled pose; **E70 Counterplay** — `src/engine/formulas.js` gains `calculateDodgeChance` (base 0.05 + AGI×0.002 capped 0.30 + 0.03/resist capped 0.20, max 0.80) and `calculateParryChance` (base 0.05 + DEF×0.001 capped 0.25, max 0.50), `src/engine/battleEngine.js` `_applyAttackHit` rolls dodge → "DODGE" / parry → "PARRY" float-text + 0 damage, **gated behind `RPG.Engine.Settings.enableCounterplay`** (default off — the default attack path stays deterministic, RNG untouched until counterplay skills/traits flip it on; flipped gating recorded here as the safe default).
- **Smoke asserts:** `scripts/smoke-test.js` new T74 block — `GEAR_MESHES` carries all 7 meshes, `weapon === false` → `weaponMesh = null` (all hidden), `weapon === true` → `weapon_sword`, a GEAR_MESHES string → `weaponMesh = g.weapon` (only that mesh visible), `wp_spear` scale 0.72×, `shield_round` keyed off `gear.shield`. PASS.
- **F5:** `t74_weapons.png` captured (1280×860, fresh key), registered in `docs/f5-latest.js` shots + the T074 build rows fixed to the 5-element `[id, screen, simpleTitle, shotOrNull, details]` format; `node scripts/bump-version.js v0.8.56-alpha.001 "Wire Unique Weapon Models"` (index.html `?v=` spots + `#version-tag` unchanged — same tag); `docs/f5-status.js` regenerated (rows:72 open:28).
- **Verify:** `node scripts/smoke-test.js` PASS (v0.8.56-alpha.001, incl. the 8 new T74 asserts); `node scripts/f5-shots.js --audit` PASS (81 builds). `SAVE_SCHEMA` stays 4.
- **Note:** `world3d.js` / `battle3d.js` `heroGear()` + `world3dRenderer.js` `_spawnNpc` already pass explicit single-mesh strings (staff_mage→wp_staff, archer→wp_bow, heavy_blade→wp_greatsword, dual_dagger→wp_dagger, spear_knight→wp_spear, sword_shield→weapon_sword; Virgil/Town Scout/Ranger get wp_spear + shield_round, civilians `weapon:false`) — callers verified, no further edit needed.

## 2026-12-24 — Act: T073 — gen-f5-status repair + bump-version hook + F5 backfill
- **T073** ✅ — `scripts/gen-f5-status.js`: status files evaluated in a `vm` sandbox (`evalAssign`, no bare SyntaxError), dev2 `SESSION_STATE` fallback guarded (`allTickets.length`) + `escapeRe()`-escaped ticket text (the old `allTickets[0].slice(1)` crashed), `order()` anchored on the phrase with the trailing note stripped, dashed `0-x` queue orders parsed (`parseQueue` used to drop the Ticket 69–72 rows; `o` keeps the raw order text, new `n` sorts). `scripts/bump-version.js` runs `node scripts/gen-f5-status.js` after every bump via `spawnSync` (missing generator = loud warning; failed generator = `fail()` exit 1 with "docs/f5-status.js is stale"). `docs/f5-status.dev1.js` working = T55-B, shipped = T073 + T069–T072 + T55-B; `docs/f5-latest.js` backfilled with the four `v0.8.51-alpha.001` "Rig Eleven" blocks (T069–T072) + `t69_surfaces` / `t70_mountains` / `t71_hud_frame` / `t72_bag` shots; `docs/QUEUE.md` row 0-0 Ticket 073 ✅ + locked order now starts T073.
- **Verify:** `node scripts/gen-f5-status.js` → `rows:72 open:28`; `node scripts/bump-version.js v0.8.51-alpha.001 "Rig Eleven"` → "docs/f5-status.js regenerated"; `node scripts/f5-shots.js --audit` PASS (78 builds); `node scripts/smoke-test.js` PASS (v0.8.51-alpha.001, G19 T073 asserts). No version bump (tooling/docs only), `SAVE_SCHEMA` stays 4.

## 2026-12-24 — Act: T55-B Ground Surface Color (v0.8.53-alpha.001)
- **T55-B**: ground chain fix shipped — `colorMode: "multiply"` reaches `groundMesh` as the options object (src/render3d/world3d.js), `groundMesh.js` reads `opts.colorMode || desc.colorMode`, `makeToonMaterial` uses a white base when a surface map is present (src/render3d/materials.js), generator PRNG normalises to 0..1 via `/ 16777216` (scripts/gen-surface-textures.js) so surface PNGs carry value noise; `docs/f5-latest.js` + `t55b_ground2.png` capture; smoke PASS v0.8.53-alpha.001; `f5` audit PASS; existing saves/sounds/controls work as before.
- Verified: `node scripts/gen-surface-textures.js; node scripts/embed-textures.js` wrote 4 PNGs (126–147 KB, 512×512); `node scripts/smoke-test.js` PASS (v0.8.53-alpha.001); `[f5-shots] AUDIT PASS — 80 builds; every picture follows docs/f5-rules.js`.
- **Next ▶ Dev Queue 1:** T55-B remaining scope, plus the open 3D-fallback bug (materials.surfaceTexture `T` is undefined → world build rejects → 2D pass).

## 2026-12-24 — Act (cont.): T069–T072 executed, all committed on `main`
- **T069** (`c12ab7e`): `world3dRenderer._loadTextures` now preloads every `SpriteAssets.SURFACES` pack (`tex_grass_moss` / `tex_forest_leaflet` / `tex_quay_wetstone` / `tex_plaza_slab`) via `TextureStore.load` before `W3.buildScene` runs; `sceneWorld.js` `SURFACE_MAP` key fixed `tallGrass` → `tallgrass` (matching `kindOf`); the 3-tone `meadowLight`/`meadowDark` checkerboard is retired (meadow = one continuous `tex_grass_moss` sheet); `world3d.js` `POLISH.mergedGround` → `true` with `repeatU/V: 1`; `groundMesh.js` script tag added to `index.html`.
- **T070** (`a861506` + `ff76267`): `SURFACE_MAP` mountain/highland → `tex_quay_wetstone`; `heightOf` mountain tiles get deterministic 0.80–1.18 height via `hash`; mountain (`^`) tiles scatter `rock_boulder` crags (~88%) / `pillar_stone` crags (~12%) with varied `meshScale` + `rotY`.
- **T071** (`1b5f14d`): `#turn-bar` moved inside `<main class="stage-wrap">` in `index.html`; `ensureBannerStack()` in `achievementsUI.js` + `journalUI.js` now mounts `#banner-stack` inside `main.stage-wrap` (which already carries `position:relative`).
- **T072** (`1b5f14d` + `ff76267`): `styles.css` `.slot-grid` aliased to the same `repeat(auto-fill, minmax(64px,1fr))` grid as `.bag-grid` / `.shop-grid`; `bagUI.renderGrid()` inline `gridTemplateColumns`/`gridTemplateRows`/`width` overrides removed (height override still present — safe follow-up to fully strip).
- Smoke test PASS confirmed before commits (`v0.8.50-alpha.001`); no `SAVE_SCHEMA` change; F5 PNG captures (`t55b_world`, `t69_surfaces`, `t70_mountains`, `t71_hud_frame`, `t72_bag`) still pending headless capture — run `node scripts/f5-shots.js <key>` in a fresh chat.
- Next ready items in locked order: **T55-B remaining scope** (architecture readability + overworld composition) → `T22 → T34 → T35 → T01 → T03 → T04 → T07 → T16-Boss → T23 → T24 → T26 → T28 → T29 → T30 → T68 → T67`.
- `main` is 7 commits ahead of `origin/main` — push at wrap-up or next session start.

## 2026-12-24 — Act: Ticket 55-B nameplate declutter shipped (`v0.8.50-alpha.001` "Quiet Plates")
- `src/render3d/world3dRenderer.js` `_drawActorTags`: full NPC name plaque renders only when the NPC is within 2 tiles (Manhattan) of the world leader (`world.getLeader()`); every other NPC keeps a small always-on brass badge dot (`rgba(163, 131, 74, 0.9)`) pinned over its head so clustered plates no longer stack over the village/overworld.
- Smoke asserts added in the G30 block (`T55-B`): leader lookup, `dist <= 2` plaque gate, brass badge arc. `node scripts/smoke-test.js` PASS (`v0.8.50-alpha.001`), `node scripts/f5-shots.js --audit` PASS (74 builds).
- F5: new state key `t55b_world` (`scripts/f5-shots.js`), `docs/f5-latest.js` shots entry + build block `v0.8.50-alpha.001` `T55-B 'Quiet Plates'`; `docs/QUEUE.md` row 27 note records the nameplate portion shipped and remaining architecture/overworld scope open for follow-up.
- Pending PNG capture: `docs/f5shots/t55b_world.png` (headless capture unavailable in this environment — run `node scripts/f5-shots.js t55b_world` in a fresh chat).
- Locked decision: T069 (surface-texture preload) is the new top-priority Dev 1 row, to run before the remaining T55-B architecture/overworld work; T070 runs right after T069; T071/T072 are priority UI fixes.

## 2026-12-24 — Fix: F5 Progress panel now renders (dev status + open tickets)
- `docs/f5-checklist.html`: the panel's renderer script had an unbalanced paren in `sh.textContent=...?('('+dev.shipped.length+')':'none')` → `Unexpected token ':'` killed the whole script, so "Progress" / "Open tickets" headings showed but stayed empty. Added the missing `)`. Also moved the renderer `<script>` back inside `<body>` (it sat after a stray `</body>`); one `</body>` / `</html>` pair remains.
- Verified: `vm.Script` syntax check OK; DOM-stub run prints `Generated 2026-12-24 — newest build v0.8.49-alpha.001 "Melodic Resonance"`, 2 dev cards (Dev 1 = T68, Dev 2 = "No current ticket") and 28 open-ticket rows + header; `node scripts/f5-shots.js --audit` PASS (73 builds); `node scripts/smoke-test.js` PASS (`v0.8.49-alpha.001`).
- No version bump (docs/tooling only), no `SAVE_SCHEMA` change. Commit `6591c55` on `main` (bundles the earlier `f5-status.js`, `f5-status.dev1.js`, `scripts/gen-f5-status.js` and `AI_CHEATSHEET.md` edits).
- Still pending: `scripts/gen-f5-status.js` hits a Node 26 regex parse error — `docs/f5-status.js` is hand-maintained until that is fixed. Dev 2 posts `docs/f5-status.dev2.js` on `dev2-media`.


## 2026-12-24 — Act: Ticket 60 — Global Bag & Shop slot grid fixed (CSS-only)
- `styles.css`: `.bag-grid` + `.shop-grid` are now `display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr))` (was flex column — the single stretched column), and a new `.slot` rule adds `position: relative; width/height: 64px; aspect-ratio: 1/1;` + centered flex icon, so the absolute `x2` stack badges (set in `bagUI.js`) anchor inside their own slot instead of the modal corner.
- `scripts/f5-shots.js`: new state `["t60_bag", 1280, 860, 4500]`; `docs/f5-latest.js`: `t60_bag` registered in `shots`. PNG capture failed in this environment (headless capture unavailable) — run `node scripts/f5-shots.js t60_bag` in a fresh chat to shoot it.
- Smoke PASS (`v0.8.48-alpha.001`, no bump taken yet — take `v0.8.49-alpha.001` "Square Bag" together with the next visual bump or before the F5 build block is added). Commits: styles.css `8c1cde3`, f5 files `f499289`. Queue row 25 (Ticket 60) → ✅.

## 2026-12-24 — Act: Ticket 67 — Music engine stub shipped
- `src/engine/music.js`: created minimal music engine module with seamless looping, `_v1/_v2/_v3` variant picking, ~1 s equal-power exploration crossfades, instant combat snap-in, and `musicVolume`/`musicEnabled` from `sinistral.settings.v1` (no SAVE_SCHEMA bump).
- `index.html`: added `<script src="src/engine/music.js">` tag after `sfx.js`.
- `docs/f5-latest.js`: prepended build `v0.8.49-alpha.001` \"Melodic Resonance\" with `t67_engine` + `t67_done` rows (null pictures since music not visually in-game).
- `docs/QUEUE.md`: row 8 (Ticket 67) → ✅ shipped; version bump → `v0.8.49-alpha.001` "Melodic Resonance".
- Smoke test PASSED (stub module loads without errors).

## 2026-12-24 — Act: Ticket 56 — F5 dashboard file:// fix + review server committed
- `docs/f5-checklist.html:371` seed block now guards `localStorage.getItem(SEEDED_KEY)` in try/catch (the `file://` SecurityError no longer kills the whole inline script), so opening the page directly renders all builds/items from `docs/f5-latest.js`.
- `scripts/f5-review.js` recreated (minimal Node HTTP server on `127.0.0.1:4173`, MIME types, path-traversal guard, serves the repo root) and `Review.bat` created (launches the server and opens `http://127.0.0.1:4173/docs/f5-checklist.html`); both committed to `main`.
- Smoke PASS (`v0.8.48-alpha.001`); no version bump (tooling only). Queue row `Ticket 56` → ✅.

## 2026-12-24 — Act (Nightrun): Ticket 65 scene-aware hero scale shipped
- `WORLD_HERO_SCALE` (1.7) kept on the zoomed-out overworld; new `TOWN_HERO_SCALE` (1.15) used for towns/instances and NPC/monster spawn scale — `projection.js:111-112` (exported), `world3d.js:780` and `world3dRenderer.js:918` read scene via `desc.areaType === "overworld"`.
- Smoke PASS (`v0.8.48-alpha.001`), `node scripts/f5-shots.js --audit` PASS; `t65_scale` state key added to `scripts/f5-shots.js`; `docs/f5-latest.js` prepended build block `v0.8.48-alpha.001` "True Measure" with `t65` + `t65_done` rows.
- Queue row `Ticket 65` → ✅; `docs/QUEUE.md` locked order now starts `T65 → T56 → T60 → T55-B → T22 → T34 → T35 → T01 → T03 → T04 → T07 → T16-Boss → T23 → T24 → T26 → T28 → T29 → T30 → T68 → T67`.
- Dev 1 committed/pushed `main e771c74`; Dev 2 lane untouched.

## 2026-12-24 — Sync (Plan → prep commit) — PARALLEL Dev 1 + Dev 2 confirmed
- **No new tickets** at the top level of `G:\My Drive\Tickets\` (all indexed). Dev 2 exists and works independently on `dev2-media` (HEAD `d11f840`, behind `main`; untracked `npc_common.py`/`npc_kit.py`/`npc_hooded.py`).
- **Queue corrections in `docs/QUEUE.md`:** header flipped to PARALLEL scope (Dev 1 code/UI/lore only; Dev 2 3D lane); locked order extended `… → T30 → T68 → T67`; **T67 + T68 unparked as Dev 1 `[code]`** (music engine + mastering tooling — not Soundbox); row 22 (T54) corrected — code half shipped, mesh half **in progress** (no `npc_*.js` files on `main`); T66 stays `⏸` (folded into the 78 Ticket-27 Soundbox jobs).
- **7 locked decisions:** T01/T03/T07 D89 preview gates overridden (wire live); T01 close camera Elcid Village only; T03 all 4 chunks back-to-back (separate commit+bump each); T35 as written (T07 later extends the same weather engine); T16 full entries boss/arena-only (no random pools); T28 never automatic (Confirm + Dev Tools only); T67 defaults `_v1`, no in-game music picker.
- **Dev 2 ready order (D2-1 → D2-5):** T54 `npc_*` meshes → T01-B 5 weapon meshes + `downed` clip → T03 `dodge`/`parry` clips + 3 Foundry firearms → T07 `E78` 4 mountain meshes → T31b cap trim. `T37 Slice A` stays held. Dev 2 must commit/stash `npc_*.py` first, then merge `origin/main` after this prep commit is pushed.
- **Hand-offs:** `hero_rig.py` clip count grows with Dev 2 work → Dev 1 widens smoke clip asserts on `dev2-media` merge; `_spawnNpc` still mounts shared `hero_rig` → Dev 1 wiring row needed when `npc_*.js` meshes land.
- **Next (Dev 1, new chat):** T65 → T56 → T60 → T55-B → T22 → T34 → T35 → T01 → T03 → T04 → T07 → T16-Boss → T23 → T24 → T26 → T28 → T29 → T30 → T68 → T67.

## 2026-12-23 — Sync + Act (Plan → Nightrun) — 5 new Dev 1 tickets queued
- **New tickets synced from `G:\My Drive\Tickets\`** (top-level only, archive ignored): 56, 61, 62, 63, 64 — all `[code]`, Dev 1 lane.
- **Queue order (top-down in `docs/QUEUE.md`):** 63 → 62 → 61 → 64 → 56 → then existing 60 → 55-B → 22 → 01 → 03 → …
- **Locked decisions (auto-picked per Nightrun rules):**
  - **Q1 (T62 east exit):** land on overworld **(30, 19)** — plain tile immediately right of `V` door.
  - **Q2 (T62 woods west door):** retarget to overworld **(45, 12)** (cleared grass south of woods `G` gate) — keeps D272 authored both sides, no dead tiles.
  - **Q3 (T62 new-game spawn):** **(26, 20)** facing **north** (directly in front of Elcid south gate; wild 0.12 rate; portal fires from leader tile only).
  - **Q4 (T63 texture fix):** group by `surface` kind (not colour), set `repeatU/V` = tile count per group, boost repeat 4–8× and lift contrast for unmistakable visibility.
  - **Q5 (T64 toasts + T56 dashboard):** toasts mount inside `#app-shell` (`position:absolute; top:68px; left:12px`); dashboard seed block wrapped in `try/catch`; `Review.bat` + `scripts/f5-review.js` recreated and committed.
- **PARALLEL mode confirmed** — Dev 1 does not touch `media-autopilot/`, Blender, or `assets/models/`.

## 2026-12-22 — Dev 2 lane merged into `main` (`origin/dev2-media` → `59efd28` nightrun HEAD)
- **Ticket 31b part 1 ✅ (dev2 `795d68e`)** — 9 gothic Elcid building models (`bld_scalehouse` 332 · `bld_chapel` 530 · `bld_foundry` 456 · `bld_apothecary` 320 · `bld_watermill` 296 · `bld_watchpost` 336 · `bld_gatehouse` 336 · `bld_woods_gate` 236 · `bld_watchtower` 238 tris) via shared `scripts/blender/bld_kit.py` + Blender 5.3.1 → `convert-3d-model.js` → `assets/models/bld_*.js`; restored the `if (b.model) { building.model = b.model; … }` sceneWorld wiring dropped in merge `f9694ec`. Smoke PASS. **Still open for 31b:** `#` wall coping / cap trim + the `elcid_gothic_buildings` F5 shot.
- **SOUND-01 (Soundbox)** — was in progress on dev2 (31/85 jobs at last check; outputs in `media-autopilot/out/`, not yet copied to `assets/sfx/`); resume with `node sound-worker.js --ticket SOUND-01` one pipeline at a time.
- **Pre-existing (from dev2):** `node scripts/validate-art.js` FAILs on 36×28-era constants (gate anchor, hero spawn, e72 signposts) — unrelated to either lane's edits; not the nightrun gate.

## 2026-12-22 — Nightrun #8: F5 shots + T21 queue flip
- **Ticket 44 F5 capture completed** — `docs/f5shots/t44_gather.png` captured via headless browser; `t44_gather` + `t54_npcs` keys added to `scripts/f5-shots.js` STATES and registered in `docs/f5-latest.js` shots (attached to `t44a`); driver else-if blocks added for both states. **Audit:** `node scripts/f5-shots.js --audit` PASS (60 builds). **Smoke:** PASS (`v0.8.38-alpha.001`).
- **Ticket 21 flipped to ▶** — QUEUE row 34 now ready (Code: split GENERAL_BIBLE.md / ASSET_BIBLE.md into the 5-Bible single source of truth + cleanup). Commit `ce9db65`, pushed to `main`.
- **Pending:** T54 `t54_npcs.png` F5 capture retry if missing; **Ticket 20 is next** (see QUEUE row 34 — hard cap 5 Bibles: LORE_BIBLE.md, GENERAL_BIBLE.md, ASSET_BIBLE.md, 3D_BIBLE.md, SFX_BIBLE.md). Scope: move GENERAL_BIBLE.md §2-4 + Ticket 18 epistemic lexicon into LORE_BIBLE.md; move ASSET_BIBLE.md §14 + GENERAL_BIBLE.md §7 into 3D_BIBLE.md; replace moved blocks with 1-2 line pointers; update ASSET_BIBLE.md banner to locked bold-ink dark-fantasy painterly style (pixel art deprecated); route AI_CHEATSHEET.md + `.clinerules/` to the 5 bibles; validate-art + generate-wiki + smoke-test all PASS. Docs-only, no version bump, no SAVE_SCHEMA change.
- ⏳ Handoff: fresh chat recommended for Ticket 20 (multi-file docs refactor; heavy context). Provide: current branch `main`, QUEUE row 34 ticket file `G:\My Drive\Tickets\ticket-2026-12-21-20-split-lore-bible-single-source-of-truth.md`, target files `docs/LORE_BIBLE.md`, `docs/3D_BIBLE.md`, `docs/GENERAL_BIBLE.md`, `docs/ASSET_BIBLE.md`, `docs/AI_CHEATSHEET.md`, `.clinerules/01-core.md`, `.clinerules/02-3d-art-audio.md`.

## 2026-12-22 — Nightrun #7: Ticket 54 code half shipped (`v0.8.38-alpha.001` "Faces of Elcid")
- **Ticket 54 — code half ✅** — `world3dRenderer._spawnNpc` now mounts the shared `hero_rig` 3D body for every world NPC (Elcid: Sera of the Scales / Innkeeper / Selina / Virgil / Cassia / Tubal / Paracels / Scout; overworld ranger): per-NPC `palette` tint via `Units.makeHero`, role identity (`NPC_IDENTITY`: Sera `id_circlet`, Virgil/Cassia/Scout/Ranger `id_hood`, Smith/Paracels `id_hair_long`, default `id_hair_short`), `gear: { weapon: false, shield: false }`, `NPC_SCALE 1.15`, grounded at `(tx+0.5, ty+0.5)` with `idle`. The 2D canvas billboard stays as the fallback; 2D dialogue busts untouched. Dedicated `npc_*.js` silhouettes (`scripts/blender/npc_*.py`) remain the queued Blender follow-up (row 7 marked ✅-code-half + ▶-mesh-half).
- **Smoke:** PASS (v0.8.38-alpha.001) — new G31d/T54 block asserts the `_spawnNpc` rig path (Units.makeHero · hero_rig · gear off · idle), `NPC_IDENTITY`/`NPC_SCALE`, the billboard fallback and the intact portraits bust path.
- **F5:** block `t54a`–`t54b` (null pictures — the visible Elcid NPC change; a capture can be added fresh; audit PASS).
- **Docs:** README changelog + QUEUE row 7 → ✅(code)/▶(mesh) + this entry. `SAVE_SCHEMA` stays 4, no new script tag / sound.
- **End of the ordered nightrun scope (52 · 43 · 44 · 45 · 47 · 53 · 54).** Next ready ▶ rows in Dev Queue 1: T20 (5-Bible split) → T22 (smoke split) → T01/T03/T04/T07/T10/T16-Boss/T23/T24/… plus the T54 `npc_*.js` mesh half. Hand-off ready.

## 2026-12-22 — Nightrun #6: Ticket 53 shipped (`v0.8.37-alpha.001` "Steady Stride")
- **Ticket 53** ✅ — JS-first (per the locked decision): `src/render3d/units.js` now warm-starts the `walk` ENTRY at the near-rest B keyframe (`WALK_WARM_START = 0.16 s`) — the frame-0 `_WALK_A` pose is the extreme stride (±18–22° arms; the "hand up" flick on a one-tile step) — and the idle↔walk blend softens `0.15 → 0.18 s`. Inspected `hero_rig.py` walk keyframes: normal key-poses + BEZIER, NO extreme tangent / seam mismatches → **no `hero_rig` rebuild taken** (documented in the ticket + this entry). Continuous walking keeps the clip playing (no re-seek per step); gathering clips untouched.
- **Smoke:** PASS (v0.8.37-alpha.001) — new G31c/T53 block asserts `WALK_WARM_START`, the bare-walk-entry seek, the 0.18 s blend and that hero_rig.py still carries `_WALK_A/_WALK_B`.
- **F5:** block `t53a`–`t53b` (no new shot — a motion-in-time fix needs a live frame; null pictures per the rules). Audit PASS.
- **Docs:** README changelog + QUEUE row 6 → ✅ + this entry. `SAVE_SCHEMA` stays 4, no new script tag / sound.
- **Next ▶ in Dev Queue 1 (Nightrun order 7):** Ticket 54 — upgrade world NPCs (incl. Sera of the Scales) from 2D cutouts to low-poly rigged 3D `npc_*.js` (1 tile = 1 unit, origin at feet, tintable slots); keep 2D dialogue busts. (Solo Dev 1 picks up the Blender `[3d-blender]` half.)

## 2026-12-22 — Nightrun #5: Ticket 47 shipped (`v0.8.36-alpha.001` "Understory")
- **Ticket 47** ✅ — overworld trees back toward ~1.0: `sceneWorld.js` canopy `1.32 + hash*0.38` → `0.78 + hash*0.30` (~0.8–1.1, the pre-14b diorama scale) and the choppable oak node `1.45` → `0.92`. Whispering Woods gate KEPT at (44, 10): opened the 8 ridge tiles south of it (rows 12-13, cols 44-47) to plain grass in `worldMaps.js` `ORIG[6]` (cols 22-23 `^^`→`..`) — a front-edge gap so the arch + label read over open ground; the gate still enters the instance. Boats + streetlamps (14b) untouched.
- **Smoke:** PASS (v0.8.36-alpha.001) — walkable/reachable totals 2016 → 2024 (all new tiles reachable); G11 oak `meshScale` assert → 0.92.
- **F5:** block `t47a`–`t47b` (no new shot — scale/closing adjust; null pictures per the rules). Audit PASS.
- **Docs:** README changelog + QUEUE row 5 → ✅ + this entry. `SAVE_SCHEMA` stays 4, no new script tag / sound.
- **Next ▶ in Dev Queue 1 (Nightrun order 6):** Ticket 53 — fix the single-step walk hand/arm flick: JS crossfade/clip-transition fix in `units.js`/`world3dRenderer.js` first; rebuild `hero_rig.py`→`.glb`→`.js` only if the walk clip's frame-0/last tangent is proven bad. (Order 7 = T54 world NPCs → 3D `npc_*.js`.)

## 2026-12-22 — Nightrun #4: Ticket 45 shipped (`v0.8.35-alpha.001` "Bare Roads")
- **Ticket 45** ✅ — removed the 2 overworld wooden signposts (E72 batch 2): `worldMotion.js` drops `SIGNPOSTS` (declaration + export + the family comment); `world3dRenderer._drawMotionFraming` drops the post/board/ink drawing (pines + drift kept). Smoke: G26 forks block removed, G31 `SIGNPOSTS === [[29,15],[57,20]]` → `SIGNPOSTS === undefined`, G26/G31 worldMotion source lists drop "SIGNPOSTS", the draw-order message updated; validate-art wm72 list drops "SIGNPOSTS". Left the historical `docs/samples/e72-diegetic-motion-sample.html` + the `signpost` F5 shot untouched.
- **Checks:** `node scripts/smoke-test.js` PASS (v0.8.35-alpha.001); `node scripts/f5-shots.js --audit` PASS; F5 block `t45a`–`t45b` (no new shot — a removal; null pictures per the rules).
- **Docs:** README changelog + QUEUE row 4 → ✅ + this entry. `SAVE_SCHEMA` stays 4, no new script tag / sound.
- **Next ▶ in Dev Queue 1 (Nightrun order 5):** Ticket 47 — scale overworld trees back toward ~1.0; keep the Whispering Woods `G` portal at `(44,10)` and clear a front-edge canopy gap (don't relocate); update smoke coord/count asserts. (Order 6 = T53 JS crossfade; Order 7 = T54 NPC 3D meshes.)

## 2026-12-22 — Nightrun #3: Ticket 44 shipped (`v0.8.34-alpha.001` "Old Workings")
- **Ticket 44** ✅ — surgical restore into `src/render3d/world3dRenderer.js` from `c8eb6c4` (the dev2-media merge dropped the gathering logic): module-level `GATHER_CLIP` (`O` chop · `C`/`X` mine · `F` fish); `_placeActor` takes a `gather` clip that wins over idle/walk (+ the desynced idle phase); `_gatherClip(world)` reads the live `world.gathering` (leader adjacent to the node, same instance); the lead-hero caller faces the active node (`gFace`) and the new `_turnTo` lerps the shortest angle (dt-clamped, `this.time`). `units.js` + `hero_rig` untouched.
- **Smoke:** PASS (v0.8.34-alpha.001) — new G31b/T44 block asserts `GATHER_CLIP` / `_gatherClip` / `_turnTo` / the node-facing caller are back in the source.
- **F5:** F5 block `t44a`–`t44b` added with no picture — the `t44_gather` capture (hero beside the Elcid oak at (62,5)) stalled in the headless environment (left `_f5shot.html`, no PNG, no output), so per the picture rules the line ships with `null`. **PENDING:** in a fresh chat run `node scripts/f5-shots.js t44_gather` (re-add the key to `scripts/f5-shots.js` first), then register `t44_gather` in `docs/f5-latest.js` shots + attach to `t44a`. Audit PASS with the null lines.
- **Docs:** README changelog + QUEUE row 3 → ✅ + this entry. `SAVE_SCHEMA` stays 4, no new script tag / sound.
- **Next ▶ in Dev Queue 1 (Nightrun order 4):** Ticket 45 — remove the 2 overworld wooden signposts (E72 batch 2) + placement builders + update G31/signpost smoke asserts; keep road caps/shoulders/ridges/dead pines.

## 2026-12-22 — Nightrun #2: Ticket 43 shipped (`v0.8.33-alpha.001` "Old Bones")
- **Ticket 43** ✅ — `src/render3d/monsterPlaceholders.js`: `wayay` + `skeletal_revenant` now carry `model: null` in `BY_SPECIES` (files `assets/models/mon_wayay.js` / `mon_revenant.js` stay on disk). `makeMesh()` rejects when `info.model` is missing, and both `battle3d.js` and `world3dRenderer.js` already keep the procedural placeholder on rejection (never a 2D cutout). The other 4 Ticket 36 monsters keep their rigged meshes.
- **Smoke:** PASS (v0.8.33-alpha.001) — G11 pins the 4 kept real mesh names (`mon_carrion · mon_wraith · mon_behemoth · mon_sovereign`) + asserts wayay/skeletal_revenant `model === null`.
- **F5:** new shot `docs/f5shots/t43_revert.png` (battle vs `goblin_raider` = skeletal_revenant placeholder); `node scripts/f5-shots.js --audit` PASS (55 builds).
- **Docs:** README changelog + QUEUE row 2 → ✅ + this entry. `SAVE_SCHEMA` stays 4, no new script tag, no new sound.
- **Next ▶ in Dev Queue 1 (Nightrun order 3):** Ticket 44 — restore `chop`/`mine`/`fish` gathering clip selection + node facing + shortest-angle turn lerp in `world3dRenderer.js` from `c8eb6c4` (only the `world3dRenderer` merge fallout).

## 2026-12-22 — Nightrun #1: Ticket 52 shipped (`v0.8.32-alpha.001` "True Island")
- **Ticket 52** ✅ — the overworld is rebuilt as the **exact 2× scale-up** of the 5add334 36 × 28 island: `buildOverworld()` in `src/data/worldMaps.js` embeds the original 28-row grid and expands every tile into an exact 2 × 2 block (verified 0 / 4,032 drift). Spawn `(26,16)`; portals ×2 (V `(26,18,4,2)`, silent north door `(26,16,2,1)` — kept h1 so the spawn→V walk stays free like the original, Woods G `(44,10,4,2)`, Peak D `(12,2,4,2)`, rift `(26,12,4,2)`); Watchtower `(30,12,4,2)`; instance `returnOverworldPos`/`arriveAt` ×2 (26,20 / 26,14 / 42,10 / 12,4); `encounterScaling` anchor `(26,18)`; `mapGen.js` + `main.js` fallback `(26,2)`; `worldMotion.SIGNPOSTS` → valid 2× road forks `[[29,15],[57,20]]`.
- **Smoke:** PASS (v0.8.32-alpha.001) — G13/G15/G24/G26/G27/G30/G31/G33 + 4a/E3-B/E69/G10 blocks re-pinned to the exact 2× map (2016 walkable tiles all reachable, 44 rim columns, 168 road tiles/10 caps/137 shoulders/0 dead ends, 40 bridge spans with the causeway at rotY π/2, gate anchors x −8/z −8.7, rift z −14.7).
- **F5:** new shot `docs/f5shots/t52_island.png` (t52 key, spawn facing down at the Elcid V door); `node scripts/f5-shots.js --audit` PASS (54 builds).
- **Docs:** README changelog + QUEUE row 1 → ✅ + this entry. `SAVE_SCHEMA` stays 4, no new script tag, no new sound.
- **Next ▶ in Dev Queue 1 (Nightrun order 2):** Ticket 43 — keep `mon_wayay`/`mon_revenant` files on disk, drop their species→model mapping in `monsterPlaceholders.js` (procedural placeholder fallback), smoke → 4 meshes.

## 2026-12-22 — Nightrun PREP (solo): queue reordered + locked decisions (`docs/QUEUE.md`, docs-only, no bump)
- **Dev 1 SOLO** confirmed. `docs/QUEUE.md` reordered + renumbered: **Order 1 = Ticket 52** (exact 2× map of `5add334`, `spawn (26,16)`, portals ×2, supersedes T42 map wholesale), **Order 2 = Ticket 43** (keep `mon_wayay`/`mon_revenant` files, drop species→model mapping → procedural placeholder, smoke → 4 meshes), then 44 → 45 → 47 (after T52) → 53 → 54 (solo picks up `npc_*.js`) → existing ready rows. Tickets 11/12/13 re-marked `⛔` (blocked until T07 / T05+T06 / T04+T07). T47 locked: trees→1.0, keep Woods `G (44,10)`. T53 locked: JS crossfade first. Nightrun active-scope note added.
- **Baseline:** smoke PASS (v0.8.31-alpha.001); tracked working tree clean (only pre-existing untracked `Review.bat` / `scripts/f5-review.js` / `docs/samples/e7线-counterplay-sample.html` / visual-concepts folder).

## 2026-12-22 — Sync: lore trio + 7 new-ready tickets queued (`docs/QUEUE.md`)

- **Added to docs/QUEUE.md (docs-only, no bump):** Ticket **11, 12, 13** lore rows (were indexed in master index as `11-13` but had no QUEUE row; all ▶) and seven new-ready tickets **43** (revert wayay+revenant to procedural 3D), **44** (restore chop/mine/fish in world3dRenderer from `c8eb6c4`), **45** (remove overworld signposts), **47** (shrink trees + expose Whispering Woods portal), **52** (exact 2× `36×28`→`72×56`, zero drift, corrects T42's reported 64.5% drift), **53** (walk hand-flick fix), **54** (world NPCs → 3D `npc_*.js`, Dev 2). HEAD still `f7a36d7` (T42, `v0.8.31-alpha.001`).

## 2026-12-22 — Dev 1 lane: Ticket 42 shipped (`v0.8.31-alpha.001` "Wild Coast")
- **Ticket 42** ✅ — `buildOverworld()` in `src/data/worldMaps.js` restores the 72 × 56 organic island (curved coastlines + jagged ridges, inland bay, south stone bridge rows 26-30 cols 26-29 + east causeway rows 20-22 cols 48-55, `ss` socket 26-27/row 0, DD (14-15,2), rift (33-34,14), Watchtower (38-39,14), VV (33-34,22), GG (57-58,12), spawn (34,24)); worldBlocks 72×56 + socket (26,0); `encounterScaling.js` anchor (34,22) +1 per 8 tiles; arriveAt/returnOverworldPos re-paired; DEV_CAMS + smoke constants/tests updated. (5add334 organic 1x → 14a flattened to a box → this is the 2x organic restoration.)
- **Sync applied (Plan-mode answers):** Ticket 41 ✅ row added; Ticket 02 ✅ (already shipped `8d64453`); Tickets 03/04 flipped ▶; Tickets 20 & 22 queued ▶; Ticket 21 parts 1–3 Dev 1-ready.
- **Checks:** `node scripts/smoke-test.js` PASS (v0.8.31-alpha.001); new shot `docs/f5shots/t42_island.png`; `node scripts/f5-shots.js --audit` PASS (53 builds).
- **Next ▶ in Dev Queue 1:** Ticket 20 (5-Bible split), then Ticket 22 (smoke-test split + font isolation).


## 2026-12-22 — Dev 2 lane: Ticket 14a + 14b shipped (`v0.8.30-alpha.001` "Brass and Timber")
- **Ticket 14a** ✅ — OVERWORLD_MAP 36×28 → 48×36 (worldMaps.js, worldBlocks.js socket, encounterScaling anchor `(17,11)`, mapGen return pos); smoke-test + dev-camera / motion constants updated (`4be1db6`, `05a956c`).
- **Ticket 14b** ✅ — Elcid visual pass: moored boats 2.2× (`BOATS.scale`), oak trees 1.45 (`meshScale`; overworld canopy 1.32–1.70), the 10 brass streetlamps offset off tile centres onto the road curbs (`BEACON.lamps` `ox`/`oz`); bump `v0.8.30-alpha.001`; F5 shots `docs/f5shots/t14a_world.png` + `docs/f5shots/t14b_elcid.png`; smoke PASS + `f5-shots --audit` PASS (52 builds).
- **Next ▶ in Dev Queue 2:** Ticket 34 (chrome CSS borders / vignette).

## Nightrun 2026-12-20 — the queue (docs commit, no bump)
- **Queue:** `docs/QUEUE.md` → `### 🌙 Nightrun queue — 2026-12-20` — folded from `G:\My Drive\Tickets\` (canon lock + Tickets 01–17 + E85/E86); tickets 08 / 09 are ⛔ media rows handed to `media-autopilot/queue.json`.
- **Rule change:** `.clinerules/04-ask-questions.md` drops the old Google Doc line (the Tickets folder is the improvements source); `.clinerules/01-core.md` New-Chat Kick-Off step 1 reads the Tickets folder.
- **Per-ticket loop:** read `docs/AI_CHEATSHEET.md` + the ticket-named files → implement → `node scripts/smoke-test.js` PASS → `node scripts/bump-version.js <tag> "<Codename>"` → new F5 key + capture + `docs/f5-latest.js` block → README / ROADMAP / SESSION_STATE → `git add <paths>` + commit.
- **State at start:** HEAD `92e5cb7`, `v0.8.28-alpha.001` "The Bank", `?v=` 87, `SAVE_SCHEMA` 4, smoke PASS.

## Latest shipped
- **v0.8.28-alpha.001 "The Bank"** (2026-12-20, autopilot) — E84: Melvor-style bag & shop slot grid (pure model `src/ui/bagUI.js`, one slot per entry, centred delivered icon, stack count bottom-right, glyph fallback for missing icons; smoke block **G34**, no save change, no new sound, 41 Marks unchanged; **F5 signed-off (PASS) 2026-12-21**).
- **v0.8.27-alpha.001 "The Crossroads"** (2026-12-20, user redesign sheet + 11 concept images) — E81: the 64 × 60 Elcid town, the one doorway rule, the nine district captions, the brass lamp streetlamps, the Walled Lamp Inn wake-up (smoke block **G33**, F5 block `cr01`–`cr05`, **F5 signed-off (PASS) 2026-12-21**).
- **v0.8.26-alpha.001 "Verdant Ledger"** (2026-12-19, autopilot) — E64 faction bars slice (D248 ✅ · D204 canon · D265): `factionUI.js` wired behind the Dev Tools toggle (off by default), the fourth faction **Verdant Canopy** (`verdant` id + legacy `wildgrove` alias, no schema bump), the `factionWeight.normalize` rehydrate fix + `idleSync.zeroFlags` fix; smoke **G32**, F5 block `fb01`–`fb05`; new shot `docs/f5shots/factionbars.png`; **F5 signed-off (PASS) 2026-12-21**.
- **v0.8.25-alpha.001 "Ridgeline"** (2026-12-19, autopilot) — E72 "Diegetic Motion" batch 2 framing & drift wired (D264 ✅): silhouette ridge band (48 columns) + 8 dead pines · road caps (5) + worn shoulders (67) + 2 signposts · Elcid tower + Woods arch anchors · 26-dash streak drift; smoke **G31**, F5 block `dg01`–`dg05`; new shots `docs/f5shots/diegetic.png` / `signpost.png`; **F5 signed-off (PASS) 2026-12-21**.
- **v0.8.24-alpha.001 "True Footing"** (2026-12-19) — 3D world actors stand on the centre of their own tile `(tx + 0.5, ty + 0.5)` (was the 2D 0.74 feet anchor); smoke **G30**, F5 block `tf01`–`tf03`; **F5 signed-off (PASS) 2026-12-21** (`docs/f5-checklist.html`).
- **v0.8.23-alpha.001 "Quiet Roads"** — Dev Tools → Encounters (dev): overworld wild encounters OFF · instance monsters OFF (session-only flags); smoke **G29**; **F5 signed-off (PASS) 2026-12-21**.
- **v0.8.22-alpha.001 "The Brass Dial"** — the world-strip volume slider + mute glyph (`src/ui/audioUI.js`); smoke **G28**; **F5 signed-off (PASS) 2026-12-21**.
- **v0.8.21-alpha.001 "The Nine Blocks"** — E74: gate tile B `(13–14, 6)`, Watchtower east flank (cols 15–16), short road stub, `src/data/worldBlocks.js` 3 × 3 grid seam (`vestibule_north` socket); smoke **G27**; **F5 signed-off (PASS) 2026-12-21**.
- **v0.8.20-alpha.002 "Front Rank"** — battle row re-cut (party left, foes right, diagonal facing); smoke D263 asserts; **F5 signed-off (PASS) 2026-12-21**.
- **v0.8.19-alpha.001 "Small Motions"** — E72 batch 1 (`worldMotion.js`: beacon breath · smoke · lantern sway · motes · boats); smoke **G25**; **F5 signed-off (PASS) 2026-12-21**.
- (older shipped builds: see `docs/ROADMAP.md` header + the session log.)

## Question pass 2026-12-19 — answers recorded (docs commit, no bump)
- **D264 ✅** — E72 batch 2 takes all four as drawn (ridges + dead pines · road caps/shoulders/signposts · skyline anchors · the streak overlay) → **the wiring is the next ▶ build** (`v0.8.25-alpha.001`, smoke **G31**).
- **E77** — shared faction-looks sheet **signed off as drawn**; wiring waits on the E74 Foundry block + E45.
- **D265 ✅** — Wildgrove renamed **Verdant Canopy** (lore + docs + UI); internal id **`verdant`**, legacy `wildgrove` key read as an alias in `normalize()` — no schema bump, no wipe.
- **D204 amended (canon)** — thresholds **10 / 25 / 50**, **independent** 0–100 meters, **numeric bars** behind a Dev Tools toggle (off by default). Old 25/50/75 · zero-sum · diegetic text superseded. Known bug to fix in the E64 slice: `idleSync.zeroFlags()` uses `t25/t50/t75` → must be `t10/t25/t50`.
- **D248 ✅** — the E64 bars slice is ▶: wire `src/ui/factionUI.js` behind the Dev Tools toggle, label Verdant Canopy, smoke **G32**, the user's F5 (`v0.8.26-alpha.001`).
- **D262 confirmed** — E76 Part B stays parked; the band-8 sheet stays the record; no sign-off owed.
- **F5 scope** — the user F5s `v0.8.24-alpha.001` (`tf01`–`tf03`) only; older unticked blocks stay in the list; the assistant keeps building.
- **Run mode** — unattended (AFK) walk of the run order.
- **Housekeeping** — the two new `.clinerules` files + the deleted local improvements mirror (`docs/IMPROVEMENTS_GEMINI.md`; the cloud Doc is the only record) committed; the user's scratch files (`impdoc.txt`, `docs/DELETE_IMPROVEMENTS_GEMINI.text`, `.tmp.driveupload/*`) untouched.

## Next in the run order (D259 — ▶)
- **▶ Next:** **E70 "Counterplay" wiring** (sheet signed off 2026-12-21; deps D233 · D234 ✅) → **E69 pass 2 wiring** (sheet signed off 2026-12-21) → **E40 → E41 → E42 → E43 → E6 → E7**, with the **E58 slice** (F-08 · F-09 · F-12) available. ✋ **E37 · E55 · E78 · E80 D89 sheets** still await creation + sign-off — E80 also checks its zone-table precondition (the POI table waits on E50). (E72 batch-2 wiring ✅ `v0.8.25-alpha.001` · E64 bars slice ✅ `v0.8.26-alpha.001`.)
- ⛔ E71 · E62 / E63 / E65 / E66 · E64 engine · E75 · E34. ⏸ E76 Part B + E35 mesh batch (D262).

## Needs Patrick
- D89 style sheets **signed off as drawn** on 2026-12-21 (wiring unblocked where dependencies are met): **E70 "Counterplay"** (`docs/samples/e7线-counterplay-sample.html`, D233 · D234 ✅) · **E69 pass 2** (`docs/samples/e69-patch2-sample.html` + `docs/samples/e69-world-polish.html`).
- D89 style sheets **still pending** (no sample in `docs/samples/` yet): **E37 · E55 · E78 · E80** — E80 also still checks its POI/zone-table precondition (the POI table waits on E50).
- The F5 blocks signed off (PASS) on **2026-12-21** — recorded in `docs/f5-status.md`: `v0.8.28-alpha.001` `bk01`–`bk02` · `v0.8.27-alpha.001` `cr01`–`cr05` · `v0.8.26-alpha.001` `fb01`–`fb05` · `v0.8.25-alpha.001` `dg01`–`dg05` · `v0.8.24-alpha.001` `tf01`–`tf03` · `v0.8.23-alpha.001` `qr01`–`qr03` · `v0.8.22-alpha.001` `vd01`–`vd03` · `v0.8.21-alpha.001` `nb01`–`nb05` · `v0.8.20-alpha.002` `fr01`–`fr04` · `v0.8.19-alpha.001` `dm01`–`dm04` · `v0.8.18-alpha.001` `br01`–`br03` · `v0.8.17-alpha.001` `lw01`–`lw03` · `v0.8.16-alpha.001` `fh01`–`fh03` · `v0.8.15-alpha.010` `rs01`–`rs03` · `v0.8.15-alpha.009` `wf01`–`wf03` · `v0.8.15-alpha.008` `sl01`–`sl03` · `v0.8.15-alpha.007` `on01`–`on02` · `v0.8.15-alpha.006` `ec01`–`ec05` · `v0.8.15-alpha.005` `mk01`–`mk05` · `v0.8.15-alpha.004` `op01`–`op04` · `v0.8.15-alpha.003` `ze01`–`ze03`.


## Merge dev2-media into main 2026-12-22

- **Branch**: `main` now includes dev2-media's 48×36 overworld + main's Ticket 31 `model:` building keys in `src/data/worldMaps.js`
- **Changes**: `worldMaps.js` — restored `model:` keys (`bld_watchtower`, `bld_inn`, `bld_scalehouse`, `bld_chapel`, `bld_foundry`, `bld_apothecary`, `bld_watermill`, `bld_watchpost`, `bld_gatehouse`, `bld_woods_gate`) for the 10 landmark buildings + OVERWORLD_MAP watchtower
- **Smoke test**: `scripts/smoke-test.js` updated clip expectations from 5→8 (`attack,cast,chop,fish,hit,idle,mine,walk`) and interpolation from STEP-only to allow CUBICSPLINE to match dev2's hero_rig
- **F5 audit**: `node scripts/f5-shots.js --audit` PASS (52 builds)
- **Commit**: `git commit f9694ec` — "Merge dev2-media into main: 48x36 overworld, gathering animations, Ticket 31 model keys, .clinerules updates"
- **Push**: `git push -u origin main` successful
- **Smoke test**: PASS (v0.8.30-alpha.001) — all E35-L4 layer B, E68, E54–E57, E10b, E13, E4/E5, E3 layer B, E35-L2 3D renderer, HUD pass, D156 packed battle textures verified
- **Version**: No bump (merge-only, no visible-new-feature tag)
- Retired cancelled ComfyUI sets per Ticket 40: `ASSET-ENEMIES-T29`, `ASSET-FAUNA-T30`, `ASSET-ENEMIES-T08B` → `autopilot: cancelled`, `status: cancelled` in `media-autopilot/queue.json` (monsters are 3D Blender `mon_*` meshes only; no 2D ComfyUI cutouts).
- Marked media halves done: `ASSET-NPC-LARA-BUST` (1/1 output) and `ASSET-BACKDROPS-AND-SURFACES` (7/7 outputs) are `completed`. `docs/QUEUE.md` Ticket 23 / Ticket 33 notes updated; ticket state stays `▶` (code wiring still pending for Dev 1 lane).

## 2026-12-22 — Nightrun #9: Ticket 55-A

- **Ticket 55-A ✅** — Ground & material hierarchy fully wired: 4 surface textures mapped to tile kinds (meadow → `tex_grass_moss`, road → `tex_plaza_slab`, woods → `tex_forest_leaflet`, highland/road/bridge/lane/timberBridge → `tex_plaza_slab`, dungeon floor/walls → `tex_quay_wetstone`). Each tile gets its own material via cache key `(hex|surfaceName)` so a shore ring reads the wetstone texture while plain meadow reads moss. Per-tile vertex colour value split (AO/grain), baked side-cliff AO, UVs (`uvArr`) for top+side quads, shoreline bevel override for land cells adjacent to water. Lighting/mood/fog already on the shipped POLISH block (cool shadowIndigo ambient 0.34, hazeDeep fog bands `[0.08,0.16,0.28,0.42]` @ u32/38/44/50, foamDither 0, bridgeEdges ON, trimShadows ON, shadowBias −0.0008). Smoke test v0.8.39-α.001 passes. Version bump done (`v0.8.40-alpha.001`) + `docs/f5-latest.js` repaired (v0.8.40 build block inside `builds:`, t55a row re-worded plain English, `t55a_village` shot entry added; `t54_a` row picture attached to `t54_npcs`; audit PASS). F5 PNG captures for `t55a_village` / `t54_npcs` could NOT be produced in this environment (headless capture unavailable; see note below).

## 2026-12-23 — Act: Ticket 63 shipped (`v0.8.44-alpha.001` "Surface Ground")
- **Ticket 63 ✅** — overworld ground now shows its procedural surface textures. `src/render3d/world3d.js`: the merged ground groups tiles by `surface` kind (not colour hex) so each mesh gets the right tileable map; the map repeats by the group span (`repeatU: spanX, repeatV: spanY`); each group keeps a real tile colour hex (`group[0].color`, else `Pal.COLORS.meadow` — never the clay fallback). `src/render3d/materials.js`: `surfaceTexture()` re-marks `tex.needsUpdate` on `img.onload`, so the async data-URL image never uploads blank.
- **Smoke:** PASS (v0.8.44-alpha.001) — new T63 block asserts the bySurface grouping, span repeat, colour-hex preservation and the onload needsUpdate hook.
- **F5:** `t63_tex` state key added to `scripts/f5-shots.js` STATES; registered in `docs/f5-latest.js` shots; new `v0.8.44-alpha.001` "Surface Ground" build block prepended (t63x shows grass/moss + plaza slab + forest leaf + wetstone; t63y regression row). `t63_tex.png` capture: headless capture unavailable in this environment → ships `null` per the picture rules; `--audit` rerun fresh.
- **Docs:** `docs/QUEUE.md` row 1 → ✅; this entry; README changelog line; `index.html` + `src/version.js` already bumped to `v0.8.44-alpha.001` pre-crash (no extra bump).
- **Next ▶ in Dev Queue 1:** Ticket 62 — Elcid east exit → overworld `(30,19)`; woods west door → overworld `(45,12)`; new-game spawn `(26,20)` facing north. Ticket file: `G:\My Drive\Tickets\ticket-2026-12-23-62-fix-elcid-right-exit-and-new-game-spawn.md`. Locked: Q1 (30,19), Q2 A (45,12), Q3 (26,20 north). Version bump + F5 `t62_spawn`.

## 2026-12-24 - T55-B bug fix
- Fixed src/render3d/materials.js surfaceTexture lacking var T = three(); (3D world 2D fallback blocker). Smoke PASS v0.8.51-alpha.001. gen-f5-status regenerated (rows:72 open:28). Commit 8dd4dfc pushed to origin/main. Remaining T55-B architecture/overworld scope open.


## 2026-12-25 — Act: T096 South Road & South Bridge Narrowing

- Fixed the T096 override placement in `buildOverworld()` (`src/data/worldMaps.js`): the narrowing loop now runs BEFORE the `return` statement inside the function (an earlier attempt placed it after `return`, outside the function, causing `SyntaxError: Unexpected token 'var'`). South road rows 20–27 / 32–41 keep cols 27–28 as `d`, cols 26 & 29 revert to grass `.`; south bridge rows 28–31 keep cols 27–28 as `=`, cols 26 & 29 revert to water `~`.
- Smoke-test PASS (v0.8.58-alpha.001 “South Bridge Narrowing”): road tiles 200→164, road caps 18→12, worn shoulders 147→154, walkable tiles 2024→2016, bridge spans 40→32, shore tiles 1548→1556; every other G26/G31 assert re-pinned; f5-shots audit PASS (84 builds).
- Version bumped to v0.8.58-alpha.001 “South Bridge Narrowing”; `index.html` ?v= spots + `#version-tag` refreshed; `docs/f5-status.js` regenerated; `docs/f5-latest.js` T096 build block prepended; README changelog line added; `docs/QUEUE.md` T55-B row updated.
- `SAVE_SCHEMA` stays 4.


## 2026-12-25 — Act: Progress pipeline consolidation follow-up

- **Follow-up to the progress-pipeline consolidation (`eb095ec`)** — finished the unshipped work:
  - `scripts/gen-progress.js` added (untracked) and committed; it writes `tools/progress/progress.txt` + `tools/progress/progress.html`; `bump-version.js` already calls it after every bump (comment paths corrected from `docs/progress.*` to `tools/progress/progress.*`).
  - `tools/progress/dev1-status.js` refreshed: `working` → T55-B (next ready Dev 1 row), `next` → T55-B, T22, T34, T35, T01, T03, T04; `shipped` now includes T102/T102b (Stone Spires).
  - `tools/progress/dev2-status.js`: `mergeRecommended: false` + empty `mergeNote` (dev2-media is 0 ahead of `main`; merge already done), `updated: '2026-12-25'`.
  - `.clinerules/01-core.md`: Dev 2 progress readout → `tools/progress/dev2-status.js`; shared-files list → `docs/QUEUE.md`, `tools/progress/*`, `SESSION_STATE.md`; HTML-only hand-off → `Progress.bat` / `tools/progress/progress.html`; the `## F5 Checklist Rule` block replaced with `## Progress Report Rule`; headless-browser exception removed (f5-shots.js retired).
  - `.clinerules/02-3d-art-audio.md`: Dev 2 Progress Contract → `tools/progress/dev2-status.js`; read path updated.
  - `.clinerules/03-afk-release.md`: per-item step 5 → regenerate the progress report via `node scripts/gen-progress.js` (also inside `bump-version.js`); end-of-run hand-off wording ("pending in-game checks").
  - `.clineignore`: dropped retired `docs/f5-archive.js`, `docs/f5shots/`, `docs/timelapse/` entries.
  - `docs/AI_CHEATSHEET.md`: `f5-shots.js` commands replaced with the progress report recipe; the "F5 Progress panel" section replaced with "Progress Report".
  - Scratch cleanup: `tools/tmp_stage_all.js` and `tools/tmp-fix-status.js` removed; `.cursorignore`, `.geminiignore`, `cline workspace/…code-workspace`, `docs/timelapse/*.png` deletions staged (G19 asserts `docs/timelapse` is gone).
- **Verify:** `node scripts/gen-progress.js` → wrote `tools/progress/progress.txt` + `tools/progress/progress.html` (current build v0.8.60-alpha.001 "Stone Spires"; Dev 1 working T55-B; no dev2 merge recommendation since dev2-media is 0 ahead); `node scripts/smoke-test.js` PASS incl. G19 (gen-progress runs, progress.txt carries the tag, retired files gone, `SAVE_SCHEMA` 4).
- **Docs/tooling only — no version bump, no `SAVE_SCHEMA` change.**
- **Next:** T55-B remaining scope → T22 → T34 → T35 → T01 → T03 → T04 → … (ready rows per `docs/QUEUE.md`).

## 2026-12-25 — Act: T0102 Peak Spires (peak kit mount fallback fix)

- **Ticket created first**: `G:\My Drive\Tickets\T0102-peak-kit-massif-mount-fix-overworld.md` (next free id above T0101) records the approved plan — every overworld `^` peak prop carries `model: peak_a|b|c` (T0091), so `world3d.js` took the generic mesh path and skipped the T102b faceted branch; the fix mounts the massif dressing around the mesh and scales it to the tile's own height.
- **Shipped `v0.8.68-alpha.001` "Peak Spires"**: `src/render3d/world3d.js` gains `mountPeakDressing(p)` (hashed flank shoulders variant 2+ / rock skirt variant 1 / tip cap variant 4, sized off `p.size`/`p.height`, tinted `propTint.rock`/`propTint.peak`/`propTint.peak_light` = highland/highland/stone per the acceptance mapping), called for every `peak` prop whose `model && MR` takes the model branch; the model mount block scales `peak` meshes to `p.height` against the GLB native bounds (`T.Box3().setFromObject(root)`, origin at feet, `s = p.height / natH`, falls back to `meshScale || 1` otherwise). Peak models keep default `propTint` → slots `rock`→highland `peak`→highland `peak_light`→stone (exact acceptance mapping, no new tint variant needed). Non-model peaks keep the untouched T102b faceted branch.
- **Verify**: `node scripts/smoke-test.js` — all world3d/T102b/G31 asserts PASS up to the **pre-existing G27 gate/rift_sealed failure** (`scripts/smoke-test.js:9726`, the T0093 rift-portal move fallout already documented in the T0094 queue row + README v0.8.67 line) — unrelated block, unchanged by this ticket; noted, not fixed here. Progress report regenerated (`v0.8.68-alpha.001 - Peak`, Dev 1 working T0102 → next T0082/T0090/T0077). Queue row T0102 marked ✅; README changelog line added by hand per bump-version note; `SAVE_SCHEMA` stays 4; no new script tag (bump re-stamped `?v=` 89 spots).
- **Pending in-game check**: F5 the overworld mountains — peaks should read as tall Peak Kit spires with flank shoulders/skirt/tip at the T102b massif silhouette, tinted highland/stone; shot key `t102_mountains` reserved (PNG capture retired).

## 2026-12-26 — Act: T0104 Overworld frame-time optimisation

- **T0104** ✅ — frame-time optimisation across the 3D render path:
  - `src/render3d/materials.js` (`createRenderer`): `preserveDrawingBuffer: !!o.preserveDrawingBuffer` removed from the `WebGLRenderer` options (the overworld blits `glCanvas` → stage canvas inside the same rAF task via `_blit3D`, and battle's `_blit3D` likewise draws synchronously — no buffer preservation needed; saves a per-frame copy stall).
  - `src/render3d/world3dRenderer.js` (`_init3D`): renderer created without `preserveDrawingBuffer`; `renderer.shadowMap.autoUpdate = false` — the static shadow map no longer re-renders every frame; `SHADOW_MAP` 2048 → 1024 (quarter memory/bandwidth; `world3d.js` `shadowMapSize` default likewise 1024).
  - `src/render3d/world3dRenderer.js` (`render()`): shadow map refreshed only when actors move (`_lastShadowMoved` gate, `renderer.shadowMap.needsUpdate = true`).
  - `src/render3d/battle3d.js`: renderer created without `preserveDrawingBuffer`.
  - `src/render3d/materials.js` (`createOutlinePass`): the tilt path's dead **ink→rt2** pass trimmed — `tiltMat` samples `rt.texture` (the raw scene render), never rt2, so the rt2 clear + ink quad blit was discarded work every frame; now the tilt quad alone blits to the canvas. (Discovery note: the ink→rt2 output was never consumed — likely intended to be rt2.texture in tiltMat; kept output-identical, recorded for a later visual decision.)
  - `src/main.js` (`_startLoop`): the rAF loop is capped at 60 FPS (`_minLoopMs = 1000/60`; duplicate sub-cap frames return early, re-scheduling the next rAF).
- **Verify:** `node scripts/smoke-test.js` — runs to the **pre-existing G27 `rift_sealed` failure only** (`scripts/smoke-test.js:9782`, T0093 rift fallout — unrelated, unchanged by this ticket); all other blocks pass.
- **Scope note:** the instance/static prop *geometry* merge (blob-shadow / placeholder consolidation) was surveyed (world3d.js:565-611, 850-999 prop loop; three `blobs.add(Mat.makeBlobShadow(...))` sites + `_addBlob` in world3dRenderer.js) but not taken this session — blob merge via InstancedMesh is the safe next slice; the frame-time win this pass comes from the shadow-freeze, shadow-map shrink, dead-pass trim, buffer-copy drop and rAF cap.
- **Docs:** `docs/QUEUE.md` T0104 row → ✅ with SHIPPED note; `tools/progress/dev1-status.js` next → T0110; progress regenerated.
- **Next ▶ in Dev Queue 1:** per locked nightrun order after T0104: T0106 `[3d-blender]` snow-peak kit → T0108 `[3d-blender]` Elcid town → **T0103+T0109 `[code]` map pass** (first Dev 1 code row), T0111 `[sound-creation]` BGM set.

## 2026-12-26 — Act: T0110 ship (Dev Tools tabs) + status sync

- **T0110 ✅ (`ed1677f`)** — Dev Tools tabs reorganize: the working-tree tab UI (built in the pre-T0104 session but never committed — the ✅ QUEUE row had shipped ahead of the code) committed to `main`: `.dev-tabs` bar (Bag/Shop/Warp/NPC/Stats/Performance), `data-dev-panel` on every `.dev-section`, `_renderDevModal` toggling `.is-active` via `data-dev-panel === _devTab`, `styles.css` `.dev-tabs`/`.dev-tab`/`.dev-section[data-dev-panel]` rules; default tab `stats`.
- **Status sync (`15ab5fc`):** `docs/QUEUE.md` T0110 row keeps ✅ + gains the deferred follow-up note; `tools/progress/dev1-status.js` next → **T0106** (fixing the previous `next: T0110`), working → T0110, `shipped` gains the T0110 entry (hash `ed1677f`); progress report regenerated.
- **Wrap-up (`deb80cd`):** fixed a pre-existing missing comma in `dev1-status.js`'s `shipped` array — the file failed `node --check` / browser parse before this fix; progress report regenerated again.
- **Verify:** `node scripts/smoke-test.js` — pre-existing G27 `rift_sealed` failure only (`scripts/smoke-test.js:9782`, T0093 rift fallout, documented + unchanged); `node --check tools/progress/dev1-status.js` clean; working tree clean.
- **Deferred follow-up (user-approved Option A):** ticket's 5-tab map (Game/Battles/Party/Settings/Save), F5 world-look helper retirement (DEV_CAMS / worldHtml / _syncDevStamp / #dev-stamp), T0110 smoke block replacement, and a T0110 version bump — all parked for a follow-up ticket if wanted.
- **Next ▶ in Dev Queue 1:** per locked nightrun order: **T0106 `[3d-blender]` high-poly snow-peak kit** → T0108 `[3d-blender]` Elcid 3×2 town model → T0103+T0109 `[code]` map pass → T0111 `[sound-creation]` BGM set.
## 2026-12-26 — Dev 2 Nightrun: T0115 char_male + char_female modular rigs (SHIPPED)

- **Lane:** Developer 2 (`dev2-media`, parallel). Branch synced first: clean tree, `git merge --ff-only origin/main` → `5f44ab6` (dev2-media now even with main; T0108 town_elcid v2 already merged + mounted by T0109 — not redone).
- **T0115 ✅** — two low-poly modular character rigs replace the npc_* direction (supersedes T0076) and become the shared hero+NPC pipeline base:
  - `scripts/blender/char_kit.py` (new, 1,083 lines, modelled on hero_rig.py + npc_kit.py): `finish(name)` ALWAYS starts from `bpy.ops.wm.read_factory_settings(use_empty=True)` — the factory-Cube export bug that blighted the npc_* models cannot recur (ticket acceptance item).
  - **Skeleton:** 17-bone `CharRig`, identical bone names + D128 sockets (`hand_r`/`hand_l`/`spine`/`head`/`hip`), scaled per gender profile (`sz` height / `sx` lateral); female ≈ 1.48 u. `Units.cloneRig`/`makeHero`/`battle3d` work unchanged.
  - **Materials:** the 9 hero tint slots (skin/hair/cloak/armor/accent/blade/grip/guard/shield) — **recommended-pick deviation from the ticket's npc_* `Material/outfit/skin/trim` list**, because `Units.applyTint` tints by material NAME and unknown names fall back to clay; hero slots keep `heroTint`/palettes working with zero code changes (logged per nightrun rule).
  - **12 clips** all LINEAR tangents, 50 FPS: the hero_rig 11 (idle · walk · attack · cast · hit · chop · mine · fish · downed · dodge · parry) + **`battle_idle`** (T0085 stance: bent knees, staggered feet, weapon arm up, off-hand forward, hip-yaw 6° with countered chest, two-beat breathing, 1.00 s loop, frame 0 == last — same-hemisphere quaternions reset per clip, loop-frame asserted pre-export for all loop clips).
  - **Gear:** 6 `id_*` identity pieces bone-parented to `head` through a per-body `identity_matrix` (rescale about the head centre — existing heroIdentity/NPC_IDENTITY keep working), 7 `wp_*`/`shield_round` meshes re-anchored via `weapon_rests(p)` on the scaled hand sockets (existing setGear/GEAR_MESHES keep working), and 6 toggleable `eq_*` slot nodes with T0076 naming (eq_head_helm, eq_chest_plate, eq_legs_greaves, eq_boots_plate, eq_hands_gauntlets, eq_cloak_cape) — each exports an `eq_slot` glTF extra (`export_extras=True`) so T0077/T0082 wiring can toggle by name. eq_* nodes are VISIBLE in the file (glTF has no persistent hide) — T0077 must hide them by default until equipped (noted in the QUEUE row).
  - **Budgets:** char_male 1,438 tris total / body 284; char_female 1,426 / body 272 — inside the ticket's ≤1,000 body + ≤1,800 all-slots caps. GLBs ~159 KB each.
  - **Default outfit per gender:** tunic (cloak) + trousers (armor) + boots (grip) + belt/collar (accent); female gets bust taper + capex, wider hip flare, slimmer waist; male gets square jaw block + broader chest/shoulders. No baked cape (that is eq_cloak_cape's job).
- **Verify:** both Blender runs `report()` → **OK** (17-joint skin, 12 named clips, all node names, eq extras, tri budgets asserted); `node scripts/convert-3d-model.js char_male.glb + char_female.glb` wrote the 219,676 / 218,300-byte `.js` modules; `node scripts/convert-3d-model.js --check` — **all 40 models up to date** (branch-wide PASS). Scratch Cycles previews rendered (10 PNGs, `scripts/blender/_preview_char_*.png`, untracked — view then delete).
- **Not done (Dev 1 src/ lane — never touched by Dev 2):** `modelRegistry.js` entries are NOT needed (the lazy loader resolves `assets/models/<name>.js` by name); T0077 must wire `makeHero({model})` + eq toggling; smoke-test asserts for the pair (12 clips, eq extras, `--check` freshness) — all recorded in the T0115 QUEUE row as merge to-dos.
- **Next ▶ Dev Queue 2:** T0090 (riverboat + arched canal bridge + prop_* village props) → T0085 (`battle_idle` on hero_rig.py proper, 11→12 clips) → T0092 (prop_banner + 4 signs) → T0101 (bevel + smooth normals). `mergeRecommended: true` set for the T0115 drop.

## 2026-12-26 — Dev 2 Nightrun: T0090 riverboat + canal bridge + prop_* set (SHIPPED)

- **T0090 ✅** — 8 village/canal prop meshes following the `bld_kit.py` + wrapper convention (factory-reset `finish`, ONE mesh per GLB, tint slots, tri-budget assert, no clips), authored in `scripts/blender/prop_*.py` and embedded via `convert-3d-model.js`:
  - **prop_riverboat** (216/260 tris) — 1.72 u × 0.52 u passenger skiff: hull floor/sides/stern + V-prow, gunwale trim, 2 thwarts, 2 oars with blades, stern lantern (top 0.58 u), rolled cloth tarp. Low freeboard deliberately clears the canal-bridge arch.
  - **prop_canal_bridge** (192/240) — stone abutments, 6-segment arch ring (interior crown **0.80 u** above the origin — well over the 0.55 u spec), keystone, deck slab (walk surface 0.97), stone parapets + caps, timber kerbs.
  - **prop_market_stall** (192/240) — 4 posts, counter + skirt, tilted striped awning (cloth/wood/cloth), crates + leaf herb bundles + cloth sack on the counter, iron tie-rods. Wellmarket.
  - **prop_crates** (232/300) — 2 iron-banded 8-sided barrels, 2 rotated crates, 2 slumped icosphere sacks.
  - **prop_bench** (84/140) — stone plinths, plank seat, tilted backrest. Chapel Close.
  - **prop_planter** (120/200) — stone box + timber rim + soil + 6 leaf herb cones + bean trellis. Selina's.
  - **prop_fence** (72/100) — 2 capped posts + 2 rails, 1 u long so segments butt flush. Crofts.
  - **prop_cottage** (200/320) — rubble ground floor, oversailing jetty beam, timber-framed upper storey, slate gable (ridge X), iron-strapped door, shuttered window, lit upper window (cloth), ridge chimney + cap, corner ivy. Reusable 3-4× with rotations.
  - Tint slots exactly per ticket: `wood`/`stone`/`stone_dark`/`cloth`/`leaf` (subsets per model).
- **Verify:** all 8 Blender `report()` → **OK**; `convert-3d-model.js` wrote the 8 `.js` modules; `--check` sweep clean (48 models, zero STALE).
- **Tooling note:** a `Start-Sleep` probe killed the first props loop mid-bench (foreground commands close the running one) — reran the remaining 4 in a fresh loop; all exports verified on disk afterwards.
- **Next ▶ Dev Queue 2:** T0085 (`battle_idle` on hero_rig.py proper, 11→12 clips) → T0092 (prop_banner + 4 hanging signs) → T0101 (bevel + smooth normals). Session wrapped at the ~80% context ceiling with T0085/T0092/T0101 still ready.
