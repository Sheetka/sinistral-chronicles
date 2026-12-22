# docs/QUEUE.md — Sinistral Chronicles Nightrun Queue
*Auto-generated from `G:\My Drive\Tickets\` on 2026-12-22 via `sync all tickets`. All new work enters via the Tickets folder; media queues from `media-autopilot/queue.json`.*

| Order | Ticket | Tags | State | Depends On | Notes / Locked Decisions |
|------:|--------|------|-------|------------|--------------------------|
| 1 | **Ticket 39** | `[code]` | ▶ | — | RUN FIRST. Create this file; retire ROADMAP; fix media scripts. |
| 2 | **Ticket 21** | `[code]` | ✋ | — | slim ROADMAP/`.clineignore`; retire old F5 `v0.8.13–23`. |
| 3 | **Ticket 14a** | `[code]` | ▶ | — | Expand top island of OVERWORLD_MAP (~48×36); preserve bridges & worldBlocks E79. |
| 4 | **Ticket 14b** | `[code]` | ▶ | — | Scale Elcid moored boats/trees; shift streetlamps to road edges. |
| 5 | **Ticket 15** | `[code]` | ▶ | — | Restore `#turn-strip` visibility; remove duplicate top-bar FLEE. |
| 6 | **Ticket 16** | `[code]` | ✅ | — | **Already shipped** (v0.8.28‑E84 bag & shop slot grid). |
| 7 | **Ticket 17** | `[code]` | ▶ | — | Upgrade battle status banner font to bundled `Cinzel`. |
| 8 | **Walk** | `[3d-blender] [code]` | ✅ | — | Smooth hero_rig.py interpolation; new chop/mine/fish clips (T36 unit rig export complete, v0.8.28-alpha.002 "Walk" committed). Units.js + world3dRenderer.js wired: gathering clips crossfade from idle; `_placeActor` reads live gathering state for chop/mine/fish; smoke PASS; F5 audit PASS. |
| 9 | **Ticket 01** | `[code] [3d-blender]` | ▶ | — | Instance street-level camera + DD2 toon ramp & lantern fog; wire into live game. |
| 10 | **Ticket 03** | `[code] [3d-blender]` | ⛔ | Ticket 02 | `E70` passive dodge/parry + numeric resistances; `E40`/`E49`/`E63`. |
| 11 | **Ticket 04** | `[code]` | ⛔ | Ticket 02 | `E50` right-click/long-press Active/Idle/Examine; `E46` 9 new life skills. |
| 12 | **Ticket 05** | `[code]` | ⛔ | Pre-1 & T04 | `E45`/`E64` conviction mutations; 3 world lenses; smuggling vs 50% tax. |
| 13 | **Ticket 06** | `[code]` | ⛔ | Tickets 03 & 05 | Lantern fuel + Tether Dial; relics/shrines; nine circles; permadeath. |
| 14 | **Ticket 07** | `[code] [3d-blender]` | ▶ | — | Codex, banter, essences, gamepad/keys, humor, Babel's Spine, Madness of Alifia. |
| 15 | **Ticket 10** | `[code]` | ▶ | — | Slice A: music.js crossfader+jingle ducking; Slice B: diegetic Sheol stems. Slice C parked (Android wrapper). |
| 16 | **Ticket 16-Boss** | `[lore] [bosses] [combat]` | ▶ | Ticket 02 | 26 living human bosses & mini-bosses wired into `lore.js` & `enemies.js`. |
| 17 | **Ticket 18** | `[lore] [design]` | ⏸ | — | Noumena vs. phenomena epistemic lexicon (`Iconoclast`, `Aporia`, `Doxa`, `Velum`, `Skepsis`). Reference seed for Tickets 05‑07, 11‑13, 20. |
| 18 | **Ticket 23** | `[code] [lore] [asset-creation]` | ▶ | — | Code ready; bust completed via ComfyUI 2026-12-22 (`ASSET-NPC-LARA-BUST`). Media half (painterly cutout) done; Dev 2 code half remains. |
| 19 | **Ticket 24** | `[code]` | ▶ | — | 11 overworld diorama effects (cloud shadows, Kael lantern glow, mist ribbons, etc.). |
| 20 | **Ticket 25** | `[3d-blender]` | ✅ | — | **Done 2026‑12‑22**: `scripts/blender/cat_orange.py` → `assets/models/cat_orange.glb` (258 tris, 11‑bone `CatRig`, 5 tint slots fur/muzzle/nose/eyes/collar, 6 STEP clips: idle 2.0 s, walk 0.8 s, run 0.5 s, sit 2.5 s, groom 2.2 s, sleep 3.0 s) → `assets/models/cat_orange.js` via `convert-3d-model.js` (`--check` clean, smoke‑test PASS). |
| 21 | **Ticket 26** | `[code] [sound-creation]` | ⛔ | Ticket 25 | 5‑spot Elcid routine + Pet/Playful Mode; examine lore `L-15`; SFX queued `SOUND-ELCID-CAT`. |
| 22 | **Ticket 28** | `[code] [lore]` | ▶ | — | Diegetic Seasonal Cosmic Audit / Forced Redraft wipe cycle preserving soul‑bound Heirlooms & Codex unlocks. |
| 23 | **Ticket 29** | `[code] [asset-creation]` | ▶ | Ticket 02 | Code after T02; media fixed by this ticket: 10 anomalies + 5 mundane humans (`ASSET-ENEMIES-T29`). 2D monster cutouts cancelled (`ASSET-ENEMIES-T29/FAUNA-T30/T08B`) per Ticket 40; 3D Blender meshes from Ticket 36 used instead. |
| 24 | **Ticket 30** | `[code] [asset-creation]` | ▶ | Ticket 02 | Code after T02; media fixed by this ticket: 8 Elcid Valley fauna, single‑underscore filenames (`ASSET-FAUNA-T30`). 2D monster cutouts cancelled (`ASSET-ENEMIES-T29/FAUNA-T30/T08B`) per Ticket 40; 3D Blender meshes from Ticket 36 used instead. |
| 25 | **Ticket 31** | `[3d-blender] [code]` | ⏸ | — | Inn portion shipped v0.8.28-alpha.003 (bld_inn.py complete, F5 elcid_buildings captured, smoke PASS, audit PASS). Remaining 9 buildings (scalehouse, chapel, foundry, apothecary, watermill, watchpost, gatehouse, woods_gate, watchtower) + canal bridges + wall coping pending Blender headless + convert-3d-model.js → .js embeds. |
| 26 | **Ticket 32** | `[3d-blender] [code]` | ▶ | — | Low‑poly models for Town Well, streetlamps, canal boats, signposts, grass tufts, market stalls, nodes, chests. |
| 27 | **Ticket 33** | `[asset-creation] [code]` | ▶ | — | 3 painted battle backdrops 1344×768 + 4 tileable surface textures 512×512 (`ASSET-BACKDROPS-AND-SURFACES`). Media completed 2026-12-22 via ComfyUI (PNGs in `assets/backdrops/` + `assets/surfaces/`); Dev 2 code half (embed + `materials.js`/`world3d.js`/`battle3d.js` wiring) remains. |
| 28 | **Ticket 34** | `[code]` | ▶ | — | Chrome: pure CSS notched/double‑frame borders (Recommended); vignette alpha ≈ 0.22 (Recommended). |
| 29 | **Ticket 35** | `[code]` | ▶ | alongside/after T07 `E80` | Save schema: persist defensively on `SAVE_SCHEMA = 4` (Recommended) vs. bump. Clock badge in status strip (Recommended). Dev Tools override (Recommended). |
| 30 | **Ticket 36** | `[3d-blender] [code]` | ✅ | — | Unparked per Ticket 40 (3D‑only monsters). Batch 1 (`mon_carrion`, `mon_revenant`, `mon_wraith`) + Batch 2 (`mon_behemoth`, `mon_wayay`, `mon_sovereign`) built at ≤2 k tris, 17‑bone rig, clips idle/walk/attack/cast/hit → `assets/models/mon_*.js`. 2D monster cutouts cancelled (`ASSET-ENEMIES-T29/FAUNA-T30/T08B`). |
| 31 | **Ticket 37** | `[3d-blender] [code]` | ▶ (Slice B), ✋ (Slice A) | — | **Slice B first**: Woods/Peak perimeter silhouettes + actor rim readability. Then Slice A (4 faction kits) alongside Tickets 31/05 (Recommended). |
| 32 | **Ticket 38** | `[code] [lore]` | ⛔ (Slice A), ⏸ (Slice B) | — | **Yesods discovery gate**: 4 investigative clues, one per major faction (Recommended). **Visual identity**: assign one of 5 unclaimed `E77` palettes (Recommended). **Golem‑crafting scope**: 3 base golem frames + 6 inscribed rune words at hidden cellar/shrine kiln (Recommended) vs. defer Slice B. |

*Locked decisions applied from Plan‑mode sync (2026‑12‑22): T39 pipeline: ComfyUI first, then Soundbox overnight (one pipeline at a time). T34 chrome: pure CSS notched/double‑frame borders; vignette alpha ≈ 0.22. T35 save schema: stay `SAVE_SCHEMA = 4`, add clock badge, add Dev Tools picker. T37 slice order: Slice B first. T38: 4 clues, palette from `E77`, 3‑frame golem + 6 runes. T36: built (Batch 1+2 3D mon_* meshes); row 30 ✅.*

## Acceptance Criteria (Ticket 39)

- [ ] `docs/QUEUE.md` exists, stays lean (<15 KB), and accounts for all open tickets in `G:\My Drive\Tickets\`.
- [ ] `docs/ROADMAP.md` has the archival header notice and is no longer modified as an active queue.
- [ ] `docs/AI_CHEATSHEET.md` and `SESSION_STATE.md` point exclusively to `docs/QUEUE.md` and `G:\My Drive\Tickets\`.
- [ ] `node worker.js --status` and `node sound-worker.js --status` inside `media-autopilot` show valid, error‑free entries for `ASSET-ENEMIES-T29` (true roster), `ASSET-FAUNA-T30` (single‑underscore filenames), `ASSET-BACKDROPS-AND-SURFACES` (7 jobs), and `ASSET-ENEMIES-T08B` (11 jobs).
- [ ] `node scripts/smoke-test.js` passes (no version bump needed; tooling/docs/queue pass only) and changes are committed cleanly.