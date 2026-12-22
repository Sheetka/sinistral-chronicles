# docs/QUEUE.md — Sinistral Chronicles Nightrun Queue
*Unified queue synced across `main` + `dev2-media` on 2026-12-22. All new work enters via `G:\My Drive\Tickets\`; media queues live in `media-autopilot/queue.json`.*

| Order | Ticket | Tags | State | Depends On | Notes / Locked Decisions |
|------:|--------|------|-------|------------|--------------------------|
| 1 | **Ticket 39** | `[code]` | ✅ | — | Shipped (`5add334`): created `docs/QUEUE.md`, retired `ROADMAP.md` as active queue. |
| 2 | **Ticket 21** | `[code]` | ✋ | — | Parts 1–3 ▶ for Dev 1 now (slim ROADMAP.md/README.md, archive F5 v0.8.13–23, .clineignore + scratch files); Part 4 (media-autopilot/queue.json) left for Dev 2 / solo Dev 1. |
| 3 | **Ticket 14a** | `[code]` | ✅ | — | Shipped (`4be1db6` + `05a956c` on `dev2-media`, `v0.8.30-alpha.001`). Superseded in shape by Ticket 42. |
| 4 | **Ticket 14b** | `[code]` | ✅ | — | Shipped (`5f7bd9f`, `v0.8.30-alpha.001` "Brass and Timber"): boats 2.2x, oaks scaled, brass streetlamps offset to curbs. |
| 5 | **Ticket 15** | `[code]` | ✅ | — | Shipped (`3e09987`, `v0.8.29-alpha.001` "Bright Pills"): `#turn-strip` restored, duplicate top-bar FLEE removed. |
| 6 | **Ticket 16** | `[code]` | ✅ | — | Shipped (`v0.8.28-alpha.001` E84 bag & shop slot grid). |
| 7 | **Ticket 17** | `[code]` | ✅ | — | Shipped (`3e09987`, `v0.8.29-alpha.001`): battle status banner upgraded to bundled `Cinzel`. |
| 8 | **Walk** | `[3d-blender] [code]` | ✅ | — | Shipped (`c8eb6c4`, `v0.8.28-alpha.002` "Walk"): `hero_rig.py` 8 smooth clips + crossfade + gathering animations. |
| 9 | **Ticket 42** | `[code]` | ✅ | — | Shipped (`v0.8.31-alpha.001` "Wild Coast"): `buildOverworld()` restores the 72 × 56 organic island (top island · inland bay · southern landmass, curved coasts + jagged ^ ridges, `ss` socket at 26-27/row 0, south stone bridge rows 26-30 cols 26-29, east causeway rows 20-22 cols 48-55); portals/spawn (34,24)/Watchtower (38,14)/worldBlocks socket (26,0); `encounterScaling.js` anchor (34,22) +1 per 8 tiles. Smoke + F5 audit PASS. |
| 9 | **Ticket 41** | `[code]` | ✅ | — | Parallel lanes locked in `.clinerules` (Dev 1 on `main` code/UI/lore + sole bump-version.js; Dev 2 on `dev2-media` 3D/audio/backdrops). Shared files: `docs/QUEUE.md`, `docs/f5-latest.js`, `SESSION_STATE.md`. |
| 10 | **Ticket 20** | `[code] [lore] [3d-blender]` | ▶ | — | 5-Bible single source of truth: split `LORE_BIBLE.md` & `3D_BIBLE.md` from `GENERAL`/`ASSET`, update `AI_CHEATSHEET.md` + `.clinerules/`. Docs-only, no bump. |
| 11 | **Ticket 22** | `[code]` | ▶ | — | Split `scripts/smoke-test.js` into `scripts/smoke/*.js`; isolate base64 Cinzel font into `vendor/fonts/cinzel-embedded.css`. Tooling-only, no bump. |
| 12 | **Ticket 01** | `[code] [3d-blender]` | ▶ | — | Instance street-level camera + DD2 toon ramp & lantern fog (Dev 1 code half); weapon meshes/downed clip are Dev 2 `[3d-blender]` half. |
| 13 | **Ticket 02** | `[code]` | ✅ | — | Already shipped (`8d64453`): combat resource drops, anomaly roster, E58 pools, F-06 fix, F-15, quick fixes. Unblocks Tickets 03 / 04 / 16-Boss / 29 / 30. |
| 14 | **Ticket 03** | `[code] [3d-blender]` | ▶ | Ticket 02 ✅ | `E70` passive dodge/parry + numeric resistances; `E40`/`E49`/`E63`. Dev 1 code half; `[3d-blender]` weapon/clips are Dev 2 lane. |
| 15 | **Ticket 04** | `[code]` | ▶ | Ticket 02 ✅ | `E50` right-click/long-press Active/Idle/Examine; `E46` 9 new life skills; `E44` Warden's Task Board. |
| 13 | **Ticket 05** | `[code]` | ⛔ | Pre-1 & T04 | `E45`/`E64` conviction mutations; 3 world lenses; smuggling vs 50% tax. |
| 14 | **Ticket 06** | `[code]` | ⛔ | Tickets 03 & 05 | Lantern fuel + Tether Dial; relics/shrines; nine circles; permadeath. |
| 15 | **Ticket 07** | `[code] [3d-blender]` | ▶ | — | Codex, banter, essences, gamepad/keys, humor, Babel's Spine, Madness of Alifia. |
| 16 | **Ticket 10** | `[code]` | ▶ | — | Slice A: `music.js` crossfader + jingle ducking; Slice B: diegetic Sheol stems. Slice C parked (Android wrapper). |
| 17 | **Ticket 16-Boss** | `[lore] [bosses] [combat]` | ▶ | Ticket 02 | 26 living human bosses & mini-bosses wired into `lore.js` & `enemies.js`. |
| 18 | **Ticket 18** | `[lore] [design]` | ⏸ | — | Noumena vs. phenomena epistemic lexicon (`Iconoclast`, `Aporia`, `Doxa`, `Velum`, `Skepsis`). Reference seed for Tickets 05–07, 11–13, 20. |
| 19 | **Ticket 23** | `[code] [lore] [asset-creation]` | ▶ | — | Code half ready for Dev 1; bust completed via ComfyUI (`ASSET-NPC-LARA-BUST`). |
| 20 | **Ticket 24** | `[code]` | ▶ | — | 11 overworld diorama effects (cloud shadows, Kael lantern glow, mist ribbons, etc.). |
| 21 | **Ticket 25** | `[3d-blender]` | ✅ | — | Shipped (`5635f02`): `scripts/blender/cat_orange.py` → `assets/models/cat_orange.js` (258 tris, 11-bone rig, 6 clips). |
| 22 | **Ticket 26** | `[code] [sound-creation]` | ▶ | — | Unblocked (Ticket 25 ✅): 5-spot Elcid routine + Pet/Playful Mode + lore `L-15`; SFX queued in `SOUND-ELCID-CAT`. |
| 23 | **Ticket 28** | `[code] [lore]` | ▶ | — | Diegetic Seasonal Cosmic Audit / Forced Redraft wipe cycle preserving soul-bound Heirlooms & Codex unlocks. |
| 24 | **Ticket 29** | `[code] [lore]` | ▶ | Ticket 02 | 10 anomalies + 5 mundane humans in code/lore (2D cutouts cancelled per Ticket 40; uses 3D `mon_*` meshes). |
| 25 | **Ticket 30** | `[code] [lore]` | ▶ | Ticket 02 | 8 Elcid Valley fauna in code/lore (2D cutouts cancelled per Ticket 40; uses 3D `mon_*` meshes). |
| 26 | **Ticket 31 (Inn)** | `[3d-blender] [code]` | ✅ | — | Shipped (`5a0958e`, `v0.8.28-alpha.003` "Gothic Buildings"): `bld_inn.py` + `worldMaps.js` model mounting + `elcid_buildings` F5 shot. |
| 27 | **Ticket 31b (Remainder)** | `[3d-blender]` | ▶ | — | Remaining 9 gothic Elcid buildings (`bld_scalehouse`, `bld_chapel`, `bld_foundry`, `bld_apothecary`, `bld_watermill`, `bld_watchpost`, `bld_gatehouse`, `bld_woods_gate`, `bld_watchtower`) + canal bridges + `#` wall coping via Blender 5.3.1 → `convert-3d-model.js`. |
| 28 | **Ticket 32** | `[3d-blender] [code]` | ▶ | — | Low-poly models for Town Well, streetlamps, canal boats, signposts, grass tufts, market stalls, nodes, chests. |
| 29 | **Ticket 33** | `[code]` | ▶ | — | Media completed via ComfyUI (`ASSET-BACKDROPS-AND-SURFACES`, 7/7 PNGs in `assets/backdrops/` + `assets/surfaces/`); Dev 1 code half (embed + `materials.js`/`world3d.js`/`battle3d.js` wiring) ready. |
| 30 | **Ticket 34** | `[code]` | ▶ | — | Chrome: pure CSS notched/double-frame borders (Recommended); vignette alpha ≈ 0.22 (Recommended). |
| 31 | **Ticket 35** | `[code]` | ▶ | alongside/after T07 `E80` | Save schema: persist defensively on `SAVE_SCHEMA = 4` (Recommended). Clock badge in status strip + Dev Tools override. |
| 32 | **Ticket 36** | `[3d-blender] [code]` | ✅ | — | Shipped (`91b4e5a` / `3fd30b4` / `b19e6b1`): 6 core 3D `mon_*` meshes (`mon_carrion`, `mon_revenant`, `mon_wraith`, `mon_behemoth`, `mon_wayay`, `mon_sovereign`) → `assets/models/mon_*.js`. |
| 33 | **Ticket 37** | `[3d-blender] [code]` | ▶ (Slice B), ✋ (Slice A) | — | **Slice B first**: Woods/Peak perimeter silhouettes + actor rim readability. Then Slice A (4 faction kits) alongside Tickets 31b/05. |
| 34 | **Ticket 38** | `[code] [lore]` | ⛔ (Slice A), ⏸ (Slice B) | — | **Yesods discovery gate**: 4 investigative clues, one per major faction; unclaimed `E77` palette; 3 base golem frames + 6 rune words. |
| 35 | **Ticket 11** | `[code] [lore]` | ▶ | T07 & Pre-1 | Boss/hero/NPC cross-links (Cantor↔Mirabel tinted fork · Surveyor-Rig Zero↔Oren's wick · First Watchman↔Tether Dial); verbatim lore in `src/data/`, pointers only in `docs/GENERAL_BIBLE.md` §4. |
| 36 | **Ticket 12** | `[code] [lore]` | ▶ | alongside T05 & T06 | Cosmology bridges (Olam/Malkuth/Keteris ledger · Splint-Mother Canopy golem wake · Dredge-Bell Sovereign Mirror-Tax drift + E67 bell-silence cue). |
| 37 | **Ticket 13** | `[code] [lore]` | ▶ | T04 & T07 | Diegetic hooks: Redacted Marginalia = Maker's Mark · Wayay herb diet → Noumenal Sight False-Intent hints · Halvard's dry humour as Anti-Drift Anchor. |
| 38 | **Ticket 43** | `[code] [3d-blender]` | ▶ | — | Revert `mon_wayay` + `mon_revenant` to prior procedural 3D placeholders (remove their Ticket 36 `.glb`/`.js` refs); keep other 4 Ticket 36 monsters; no 2D cutouts. |
| 39 | **Ticket 44** | `[code]` | ▶ | — | Restore `chop`/`mine`/`fish` gathering clip selection + node facing + shortest-angle turn lerp in `world3dRenderer.js` from commit `c8eb6c4` (only the `world3dRenderer` merge fallout). |
| 40 | **Ticket 45** | `[code]` | ▶ | — | Remove the 2 overworld wooden signposts (E72 batch 2) + placement builders + update G31/signpost smoke asserts; keep road caps/shoulders/ridges/dead pines. |
| 41 | **Ticket 47** | `[code]` | ▶ | — | Scale overworld trees back toward ~1.0; clear/move Whispering Woods portal (`G` tiles + `portals[]`) to a visible front-edge clearing; update smoke coord/count asserts. |
| 42 | **Ticket 52** | `[code]` | ▶ | relates to T42 | Rebuild `72×56` as exact 2× scale of original `36×28` (`5add334`), zero drift (`0/4032` mismatched), `spawn (26,16)`; corrects T42's reported 64.5% drift. |
| 43 | **Ticket 53** | `[code] [3d-blender]` | ▶ | — | Fix single-step walk hand/arm flick: inspect `world3dRenderer`/`units.js` clip transitions + `walk` first/last frame in `hero_rig.py`; rebuild `.glb`→`.js` if changed. |
| 44 | **Ticket 54** | `[3d-blender] [code]` | ▶ | Dev 2 (or Dev 1 Solo) | Upgrade world NPCs (incl. Sera of the Scales) from 2D cutouts to low-poly rigged 3D `npc_*.js` (1 tile = 1 unit, origin at feet, tintable slots); keep 2D dialogue busts. |

*Locked decisions applied from Plan-mode sync (2026-12-22): T39 pipeline: ComfyUI first (done), then Soundbox overnight (one pipeline at a time). T34 chrome: pure CSS notched/double-frame borders; vignette alpha ≈ 0.22. T35 save schema: stay `SAVE_SCHEMA = 4`, add clock badge + Dev Tools picker. T37 slice order: Slice B first. T38: 4 clues, palette from `E77`, 3-frame golem + 6 runes. T40: 3D-only monsters (`mon_*`), 2D cutouts cancelled. T41: Dev 1 on `main` (Code/UI/Lore + sole `bump-version.js`, can pick up Dev 2 work when solo); Dev 2 optional on `dev2-media` (3D/Audio/Backdrops).*
