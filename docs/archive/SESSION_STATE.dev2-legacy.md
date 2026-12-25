# SESSION STATE — Sinistral Chronicles Nightrun

**Date**: 2026-12-24  
**Developer**: Developer 2 (branch `dev2-media`, Dev Queue 2 — 3D models, audio & backdrops lane; prior Dev 1 solo wrap-up retained below)

## Dev 2 session wrap-up (2026-12-24)
- **D2-2 (pushed, `064a598`)**: Ticket 01 Dev 2 half — 5 weapon-family meshes (`wp_staff`, `wp_greatsword`, `wp_dagger`, `wp_spear`, `wp_bow`, bone-parented to `hand_r`) + `downed` KO clip (0.64 s) in `hero_rig.glb`/`hero_rig.js`.
- **D2-3 (this commit)**: Ticket 03 Dev 2 half — `hero_rig.py` gained `dodge` (10 frames @ 50 fps = 0.20 s) and `parry` (8 frames = 0.16 s) clips; `hero_rig.glb` + `hero_rig.js` regenerated via Blender 5.3.1 → `convert-3d-model.js` (11 clips, 1066 tris, 17 joints). `docs/QUEUE.md` Ticket 03 row updated with the full 11-clip list. `.clinerules/01-core.md` + `02-3d-art-audio.md` carry the new Live F5 Progress + Dev 2 status-contract wording (synced from main tooling). `docs/f5-status.dev2.js` finalized: lane clear, `mergeRecommended: true`.
- **Verification (pre-merge)**: `convert-3d-model.js --check` up-to-date (header byte count matches). `smoke-test.js` fails only on the stale Dev 1-owned clip asserts at `smoke-test.js:3434` and `:3475` (8-clip set vs. 11). `validate-art.js` fails only on the stale clip asserts at `validate-art.js:615–618`. No other failures. No scratch files; media queue empty (15 completed, 3 cancelled).
- **Dev 1 merge checklist (on merge to `main`)**: widen smoke-test.js:3434/:3475 + validate-art.js:615–618 clip asserts to 11 clips (`attack,cast,chop,dodge,downed,fish,hit,idle,mine,parry,walk`) + optional duration pins (downed 0.64 s · dodge 0.20 s · parry 0.16 s) + wire `setGear` weapon-family visibility (`wp_*`) · `downed` on KO in `battle3d.js` · `dodge`/`parry` in `formulas.js`/`battleEngine.js` (E70). Version bump + F5 handled by Dev 1 code row on main.
- **Next Dev 2 candidate**: Ticket 07 / `E78` Stepped Ridge mountain kit — **gated on a D89 preview sheet** that doesn't exist yet; needs Dev 1 to create the sample before Dev 2 can start.

## Sync summary
- Synced ticket `ticket-2026-12-23-1.txt` (renumbered from mislabeled Ticket 14 → Ticket 55) against `docs/QUEUE.md` and `SESSION_STATE.md`.
- Added queue rows: Ticket 33 code half hoisted to Order 1, Tickets 55-A/B/C at Orders 2‑4, shifted existing rows down, updated Ticket 24 note (static duplicates moved to T55).
- Created `media-autopilot/_add-t55.js` upsert script; upserted `ASSET-SURFACES-T55` into `queue.json` with 4 tileable surface texture jobs (`tex_grass_moss`, `tex_forest_leaflet`, `tex_quay_wetstone`, `tex_plaza_slab` seeds 5100+, locked ink-painterly prefix/negative).
- Ran `node scripts/embed-textures.js` — packed 3 painted battle backdrops (`battle_meadow`, `battle_cavern`, `battle_shrine`) into `assets/textures/` via classic base64 scripts. Surface textures pending ComfyUI restart.

## Media worker status
- ComfyUI worker started detached (`Start-Process`). Current status: `ASSET-BACKDROPS-AND-SURFACES` completed (7 outputs: 3 backdrops + 4 surfaces). `ASSET-SURFACES-T55` blocked_endpoint (ComfyUI down). **T33 surface wiring** (map/apply, procedural canvas fallback) pending ComfyUI restart.

## Nightrun progress (ready `▶` rows)
| Order | Ticket | State | Notes |
|------|--------|-------|-------|
| 7 | Ticket 54 | ✅ (code half) | `npc_*.js` mesh half shipped |
| 8 | Ticket 33 (code half) | ✅ | SHIPPED (`v0.8.39-alpha.001` "Painted Grounds"): surfaces + backdrops embedded; `tex_battle_earth` tiled slab (8×6); `makeToonMaterial` map support + `surfaceTexture()` helper; F5 `t33_battle` shot + audit PASS; smoke PASS |
| 9 | Ticket 55-A | ▶ | Ground & material hierarchy, lighting, AO |
| 10 | Ticket 55-B | ▶ | Architecture readability, overworld composition, nameplate declutter |
| 11 | Ticket 55-C | ▶ (solo) | Secondary massing on 9 `bld_*` models + T31b `#` wall coping |
| 13 | Ticket 22 | ▶ | Tooling only, no bump |

## Completed tasks (nightrun)
- Queue rows written (Order 1‑11 updated, Ticket 24 note updated).
- Ticket 33 backdrops + surface textures embedded via `embed-textures.js` (pack count 29).
- `ASSET-SURFACES-T55` entry in `queue.json` (4 outputs completed, PNGs await worker pickup).
- Old duplicate Ticket 33 row removed from queue; renumbered subsequent rows (51 rows).
- **Ticket 33 code half SHIPPED** (`v0.8.39-alpha.001` "Painted Grounds"): battle backdrops + `tex_battle_earth` tiled slab + material map support + F5 `t33_battle` + audit PASS.
- `docs/f5-latest.js` prepended with new build `v0.8.39-alpha.001` (4 rows).

## Pending decisions
- Restart ComfyUI to generate the 4 new surface textures (seeds 5100+) and finalize T55‑A ground materials.
- Finish T33 code‑half surface texture wiring (procedural fallback in `materials.js`, apply `tex_*` maps to Elcid streets/cliffs/dungeon walls and battle slab).
- Run smoke test / F5 audit after each visible change.

## Next steps
1. If desired, restart ComfyUI (`launch-art.ps1` / `launch-night.ps1`) to generate `ASSET-SURFACES-T55` PNGs.
2. Execute nightrun: T33 code‑half (embed + procedural canvas fallback), bump version, new F5 `t33_village` + audit, commit.
3. Then 55‑A, 55‑B, 55‑C, T54 meshes, following top‑down queue.

**Hard stop**: Context reached ~80 %. Recommend fresh chat after nightrun wrap‑up.
## Dev 1 session wrap-up (2026-12-24, T55-B ground fix)
- **Ticket 55-B (ground rendering) ✅** — root cause of the black ground found in `scripts/gen-surface-textures.js` (Ticket 55 generator): (1) `zlib.deflateRawSync` instead of `deflateSync` (PNG needs a zlib stream, so browsers rejected the IDAT); (2) chunk CRC computed over `Buffer.from(type,"ascii") + data` (JS string concat, not bytes) → wrong CRC on every chunk; (3) IEND written with a 4-byte zero payload instead of a 0-length one. All three fixed.
- Regenerated the 4 surface PNGs (`assets/surfaces/tex_grass_moss|tex_forest_leaflet|tex_plaza_slab|tex_quay_wetstone.png`, 512×512) and verified: PNG signature OK, every chunk CRC matches, `zlib.inflateSync(IDAT)` = 1,049,088 bytes (= 512 × 2049), IHDR bit depth 8 / colour type RGBA.
- Repacked via `node scripts/embed-textures.js` (29 pictures, `--check` OK), so `assets/textures/tex_*.js` now carry valid data URLs the browser can actually decode → the ground's `map` no longer samples black.
- Note: the generated textures are flat single-tone images (luminance variance 0 in all 4 PNGs — pre-existing generator palette/`bandCount-2` clamping behaviour). They now decode and tint the ground correctly, but the noise grain still needs a follow-up ticket if a textured look is wanted.
- **F5**: new state key `t55b_ground` added to `scripts/f5-shots.js` (STATES + case), registered in `docs/f5-latest.js` shots, new `v0.8.52-alpha.001` "Grounded Tint" build block prepended. `node scripts/f5-shots.js --audit` PASS (79 builds).
- **Smoke**: `node scripts/smoke-test.js` PASS (`v0.8.52-alpha.001`); `docs/f5-status.dev1.js` working/shipped updated.
- **Commit** `091df43` pushed to `origin/main` (explicit paths only). Temp scripts (`tmp_check_png.js`, `tmp_dbg_tex.js`, `tmp_patch_f5.js`) deleted; stale untracked `docs/f5shots/t55b_world.png` removed.
- **Next**: check the ground in-game via F5 (`docs/f5-checklist.html` → v0.8.52 "Grounded Tint"); if the flat-texture grain matters, queue a generator noise follow-up.

## Dev 1 session (2026-12-25, "continue dev 1" — dev2-media merge + T074 slice A)
- **Merged `dev2-media` → `main`** (merge commit `411daf6`; Dev 2 status had `mergeRecommended: true`): T01 weapon meshes + `downed` clip, T03 `dodge`/`parry` clips (11-clip `hero_rig`), T080 Melvor-style SVG icon generator/preview scripts. No conflicts.
- **Merge checklist status:** smoke-test.js:3438/:3479 and validate-art.js:615–618 clip asserts were already widened to the 11-clip set on `main` (verified by reading both files) — no edit needed.
- **T074 Slice A shipped (`76bf530`)** — `src/render3d/units.js`: `GEAR_MESHES` now carries all 7 gear meshes (`weapon_sword`, `wp_staff`, `wp_greatsword`, `wp_dagger`, `wp_spear`, `wp_bow`, `shield_round`); `setGear(root, gear)` rewritten — `gear.weapon === false` hides every weapon mesh, a mesh-name string shows exactly that one mesh, legacy `true` defaults to `weapon_sword`; `wp_spear` scaled 0.72× when THREE is present; `shield_round` still keyed off `gear.shield`.
- **T074 remaining (next session):** (1) callers — `world3d.js` `heroGear()` must pass mesh names (`staff_mage` → `wp_staff`, `archer` → `wp_bow`, etc.), `world3dRenderer.js` `_spawnNpc` keeps `gear: { weapon: false, shield: false }` for civilians and gives Virgil/Town Scout/Woods Ranger a single matching weapon, `battle3d.js` hero spawn passes the hero's family mesh; (2) smoke-test asserts for setGear single-mesh rule + `t74_weapons` F5 key + `docs/f5-latest.js` block + `node scripts/bump-version.js`; (3) `node scripts/smoke-test.js` PASS + `node scripts/f5-shots.js --audit` PASS.
- **Other merge-checklist items still open:** `downed` on KO in `battle3d.js`; `dodge`/`parry` passive wiring in `formulas.js`/`battleEngine.js` (E70); version bump + F5 shot for the whole T01/T03 code-half merge wave.
- **Not yet pushed:** `main` holds the merge commit + T074 slice A (push at session end or next session).

