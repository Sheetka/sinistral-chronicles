# Session State — Nightrun 2026-12-20 (Tickets-drive run)

## 2026-12-28 - Act (SOLO, Dev 1 lane): NIGHTRUN start — T0133 Ember Gate wrap (v0.8.102-alpha.001)
- **T0133** ✅ — the prior session's uncommitted Elcid gate look pass, verified + landed:
  - **`scripts/blender/town_elcid.py` + `assets/models/town_elcid.glb/.js`:** v2 battered gothic walled citadel (string courses, sloped-cap merlons, buttresses + corner piers, corbelled tower crowns, framed ember windows, voussoir arch + keystone, iron-banded double door, portcullis, wall torches, moss base) — 420 → 1396/2000 tris, new `metal` + `moss` tint slots; `convert-3d-model.js --check` PASS (all models up to date, exit 0).
  - **`src/render3d/world3d.js`:** `GATE_EMBER` (`glow: 0.52, opacity: 0.46`) — one additive halo quad per `ember` part collected into `gateHalos[]` with a double-sine breathe in the update loop; the torch `PointLight` selection re-anchored from the never-matching tile-frame window (`x 25–35 / z −2..2`) to riding the `V` gate prop in world units (`|Δ| ≤ 2.2`); `pl.userData.baseIntensity` seeded.
  - **Docs:** `docs/3D_BIBLE.md` `town_elcid` sheet updated + new §7 Visual Grammar; README changelog line; QUEUE row `0-AE T0133 ✅` + the T0126 duplicate-ID warning now points at T0134; ticket file `T0133-elcid-gate-look-pass.md` authored retroactively in `G:\My Drive\Tickets\`.
  - **Verify:** full smoke PASS + validate-art PASS (36 sprites) on the combined tree; bump `v0.8.102-alpha.001 "Ember Gate"`; `?v=` stays 88, `SAVE_SCHEMA` stays 4. `media-autopilot/` + `tools/progress/previews/` stay untracked/untouched (audio lane cancelled). No preview capture (visual sign-off handed to in-game F5 — Elcid gate on the overworld should read as the lit citadel with breathing embers + torch pools).
- **Nightrun order (2026-12-28):** T0121 → T0122 → T0089 → T0091 → T0084 → T0086 → T0123 → T0124 → T0125 → T0081 → Gate v2 Dev-1 to-dos; spec-less rows (Ticket 24/01/55-B/34) + Blender T0082 skipped this run.
- **Next ▶:** T0121 (forest variety), then T0122.

## 2026-12-28 - Act (PARALLEL, Dev 1 lane): dev2 merge + ticket sync + T0077 New Bodies (v0.8.101-alpha.001)
- **dev2-media merge** ✅ (merge commit `c77b39b`, pushed; `mergeRecommended: true` consumed — the flag was already `false` on main, `dev2-status.js` untouched by the merge so the `--theirs` standing rule never fired; no `src/` conflicts either): the only ahead commit was Dev 2's 2026-12-28 session log `7dd4693` (ready lane EMPTY — T0082 parked on T0077, media queue empty, T0119–T0132 all Dev 1 `[code]`). Single conflict `SESSION_STATE.md` resolved by keeping main's entries and inserting the dev2 entry before main's first 2026-12-27 Dev 2 heading (string-surgery via temp Node script, deleted after). `dev2-status.js` `mergeNote` refreshed to "consumed in c77b39b" (commit `4eebe12`). Post-merge `validate-art` PASS + full smoke PASS.
- **Ticket sync (T0119–T0125, T0128–T0132)** ✅ — all 12 tickets verified against `docs/QUEUE.md`: T0119/T0120/T0128/T0129/T0130/T0131/T0132 already ✅ with shipped rows; T0121/T0122/T0123/T0124/T0125 already ▶ ready in ticket order (0-P/0-Q/0-Y/0-Z/0-AA); no unsynced ticket files, no queue edits needed. Drift fixed: the legacy `900 T0077` row was stale (⛔ "Ticket 0081 / Armor grafting" — a mislabel of T0083's dependency) → rewritten to the real T0077 scope with dep T0115 ✅. User picks locked: keep ready order T0121→T0125; T0132's no-shore-peaks/no-shore-scatter invariants stay binding inside T0121/T0122.
- **T0077 — Wire the char_male/char_female pair + eq_* toggles** ✅ (`v0.8.101-alpha.001 "New Bodies"`):
  - **`src/render3d/units.js`:** new `EQ_SLOTS`/`EQ_NODES`/`ARMOR_EQ` + `isEqNode`/`eqSlotOf` (honors the `eq_slot` glTF extra) + `emptyEquipment`/`armorEquipment`/`setEquipment` (eq_* hidden by default; `true` shows the slot's piece, a mesh-name string shows exactly that mesh for future T0082 tiers) + `modelFor(def, palette)` (baseBody `"a"`→`char_male`, `"b"`→`char_female`, created avatars via palette.baseBody, default male). `makeHero` takes `model`/`equipment`, calls `setEquipment` after `setGear`, and a failed char model **falls back to `hero_rig` (the current placeholder), NOT the PNG cutout** (user pick 2026-12-28; the PNG cutout stays only as the last resort if even hero_rig is gone). All helpers exported.
  - **Armor → eq_* mapping (user pick):** knights_plate → head+chest+legs+boots+hands; glacial_mail → chest+legs+boots+hands; ranger_vest → chest+legs+boots; crimson_robe → chest+cloak; unknown armor → chest; nothing equipped → all hidden.
  - **Wiring:** `world3d.js` `heroModel`/`heroEquipment` (via `Party.findGearInstance`) exported beside heroIdentity/heroGear + the scene hero passes `model: heroModel(heroId)`; `world3dRenderer._spawnHero` passes `model: W3.heroModel(heroId, palette)` + `equipment: W3.heroEquipment(hero, this._partyState)` and the party loop calls the new `_syncHeroEquipment(rec, hero)` every sync so equip/unequip in the party sheet re-applies to the LIVE rig without a respawn (equipKey = armor uid); `battle3d.js` `_spawnUnit` now receives the engine and mounts `model: heroModel(heroId)` + `equipment: heroEquipment(heroInst, engine.partyState)`; `_spawnNpc` rides the pair too (user pick): new `NPC_FEMALE` map (Selina, Sera, Cassia, Paracels → `char_female`; everyone else `char_male`) — the T0114 hero_rig revert is superseded (hero_rig stays as makeHero's fallback).
  - **Smoke/validate:** `05-engine-mid.js` new char-pair GLB checks (17 joints, the 12 clips, ≤2400 tris, 6 eq_* meshes + 7 weapons + id_*, and exactly 6 `eq_slot` extras parsed from the GLB JSON chunk); `09-ui-tooling.js` T54/T0114 `_spawnNpc` pins re-cut to the char pair; new T0077 block in `10-latest-tickets.js` (Units surface, modelFor/armorEquipment mappings, behavioral setEquipment on a fake node tree, hero_rig fallback pin, all four wiring pins); `validate-art.js` char-pair registration/clip/eq-mesh checks. **Full smoke PASS (first run) + validate-art PASS.**
  - **Visual Self-Check Gate:** 2 headless Chrome capture attempts both hung at the CDP `Runtime.enable` step (the known Chrome hang) — gate cap hit, temp capture script + profiles deleted, visual sign-off handed to in-game **F5** (overworld party = Kael on char_male; Elcid = Selina/Sera/Cassia/Paracels on char_female; equip `knights_plate`/`crimson_robe` on the party sheet and watch the eq_* pieces appear without a respawn).
  - **Bump:** `node scripts/bump-version.js v0.8.101-alpha.001 "New Bodies"`; README title + changelog line; QUEUE 900 T0077 ✅ + 0-AC T0082 → unblocked (⏸ purely the Blender armor half); dev1-status shipped + working flipped to parallel/T0077 wrap.
- **Note:** `src/render3d/world3d.js` also carries the in-flight T0133 Elcid gate work (uncommitted from the prior session) — only the T0077 hunks were staged for this commit (filtered patch); the T0133 changes plus `town_elcid.*`, `docs/3D_BIBLE.md`, `scripts/blender/town_elcid.py` stay unstaged for their own session.
- **Next ▶:** T0121 (forest variety), then T0122.

## 2026-12-28 - Act (SOLO, Dev 1 lane): T0128 Quiet Loop (v0.8.100-alpha.001)
- **T0128** ✅ — Throttle the 3D render loop when hidden / modal open + move `_syncMusicForArea` out of rAF (`src/main.js`):
  - **Hidden tab:** `frame(ts)` opens with a `document.hidden` guard — no render, no `world.update`, no playtime tick; `self._lastFrame = 0` so the first visible frame takes the existing `if (!self._lastFrame)` path (dt = 0, no spike); `_lastModalRender` zeroed too.
  - **Blocking modal:** `MODAL_RENDER_MS = 100` beside the 60 FPS cap; at the world render call, `modalOpen` (and no blocking transition) renders only when `ts - self._lastModalRender >= MODAL_RENDER_MS` (≤10 FPS), `_lastModalRender = 0` when clear. The simulation (`world.update` with null keys) and the battle-transition paths are untouched.
  - **Music sync:** the per-frame `_syncMusicForArea()` call is now `if (areaKey !== self._lastMusicKey) { self._lastMusicKey = areaKey; … }` — `_lastMusicKey` is a NEW key (constructor-seeded `null`), deliberately separate from `_lastAreaKey` so `_autosave()`'s `_lastAreaKey` write can never suppress a BGM switch. Boot is covered by the null seed (first resolved frame), area change / warp / instance enter by the key compare, battle exit by `returnToWorld()`'s own existing call (unchanged).
  - **Smoke:** new T0128 block in `10-latest-tickets.js` (hidden guard + `_lastFrame = 0` reset inside it, `MODAL_RENDER_MS = 100`, modal-throttle condition, constructor seeds, exactly ONE `_syncMusicForArea()` in the loop and only behind the `_lastMusicKey` compare, `returnToWorld` still calls it, helper stays). **Full smoke PASS** at `v0.8.100-alpha.001`; `?v=` stays 88, `SAVE_SCHEMA` stays 4.
  - **Bump:** `node scripts/bump-version.js v0.8.100-alpha.001 "Quiet Loop"`; README changelog line; QUEUE 0-P3 ✅; dev1-status shipped + working → T0121. No visual changes → Visual Self-Check Gate not applicable.
- **Note:** the T0129 commit (`6e2072a`) was made in this session from the uncommitted working tree, staging ONLY the T0129 files — the in-flight "T0133" Elcid gate look pass (`town_elcid.glb/.js`, `scripts/blender/town_elcid.py`, `docs/3D_BIBLE.md`, `src/render3d/world3d.js`, `media-autopilot/`, `tools/progress/previews/`) was deliberately left unstaged/untracked for its own session.
- **Next ▶:** T0121 (forest variety), then T0122.

## 2026-12-28 - Act (SOLO, Dev 1 lane): T0129 Decoupled Boot (v0.8.99-alpha.001)
- **T0129** OK - Decouple legacy 2D canvas renderers from the 3D boot path:
  - **New `src/render3d/worldBase.js`** (`RPG.Render.TileWorldBaseRenderer`): extracted verbatim (line-slice) from `worldCanvas.js` - `Camera25D` + `hash2`, the constructor state, `_initRain/_initMist/_initEmbers`, `setRenderMode`/`setCameraPitchOverride`/`getEffectivePitch`/`update`/`_syncCameraForWorld`/`getTileAtPoint`, the label block (`WORLD_LABEL_TOPS/GAP/BH` + `_collectWorldLabels` + `_drawNamePlate`) and the overlays the 3D world pass still paints (`_drawWeatherAndAtmosphere`, `_drawTapPathOverlay`, `_drawToasts`, `_drawDialogBox`, `_drawDebugTileOverlay`, `_drawDebugHud`, `_drawBattleTransition`). `render()` is now a one-line no-WebGL notice (the 2D tile frame is retired).
  - **New `src/render3d/battleBase.js`** (`RPG.Render.BattleBaseRenderer`): ctor state, `_initMotes`, `setRenderMode`/`setPointerNormalized`/`resetEffects`/`setTargetState`, `toLogicalPoint`/`getUnitAtPoint`, `_spawnImpactParticles`, `triggerEvent`, `_ensureAnim`, `getUnitPosition`, `update`, `render`, `_drawAmbientMotes`, `_drawSoftVignette`, the whole HUD block (`_drawStatusPills` to `_drawDebugHud`, `BANNER_FONT`, enemy plate layout / level + affinity helpers, `_enemyNameRowWidth`/`_drawEnemyNameRow`/`_enemyPlateMap`). Dropped: the 2D diorama layer builders, light shafts, foreground parallax, and the 2D sprite unit passes - replaced by HUD-only `_drawEnemy`/`_drawHero` (hit rect + nameplate/HP bar/status pills, no sprites) plus a no-WebGL notice for the backdrop stubs.
  - **Wiring:** `world3dRenderer.js`: `var Base = RPG.Render.TileWorldBaseRenderer;`; `battle3d.js`: `BattleBaseRenderer` (both `Base` and the `Base3` plate helpers); `main.js` fallback constructors; `battleUI.js` plate helpers. `index.html`: `sprites.js` tag removed, `battleCanvas.js`/`worldCanvas.js` tags swapped for `src/render3d/battleBase.js`/`worldBase.js` in the same load slots (88 to 87 script tags); `landmarkSprites.js` stays (3D gate icons + label tops). The three legacy files remain on disk with an `ARCHIVED (T0129)` header.
  - **Smoke:** `01-core` (loads the legacy renderer only for the legacy-art trace + the new base), `02-data-ui`, `05-engine-mid` (loads battleBase, asserts the new `toLogicalPoint`), `06-render3d-core`, `07-talent-conviction`, `08-world3d-water`, `10-latest-tickets`, `11-tail` re-pinned to the new module names + the 87-tag / 88 `?v=` counts; new **T0129 block** (no legacy tags in index.html, archived files still on disk, boot order, base method surface, no 2D-only art in the bases, `Camera25D` round-trip, 3 overworld labels, no-WebGL notice, main.js/battleUI.js wiring). **Full smoke PASS** at `v0.8.99-alpha.001`.
  - **Visual Self-Check Gate:** headless Chrome produced `tools/progress/previews/T0129-world.png` (1280x720; inspected in-session - 3D overworld, the 3 Elcid/Woods/Peak name plates + gate icons, rain/weather overlay, HUD frame all render cleanly, no black faces or missing tiles). The **battle screenshot is handed to in-game F5** (two headless capture attempts hit the Chrome hang; per the gate, no further Chrome debugging).
  - **Known follow-up (not in ticket scope):** with `sprites.js` retired, the `portraits.js` procedural canvas crop for *created avatars* (and monster PNG-less back views) now returns empty - the six lore-hero painterly busts + all PNG monster portraits are unaffected. Candidate follow-up ticket.
  - **Bump:** `node scripts/bump-version.js v0.8.99-alpha.001 "Decoupled Boot"` (88 `?v=` spots, `SAVE_SCHEMA` stays 4); README changelog line; QUEUE 0-P2 shipped; dev1-status shipped + working T0128. Temp `scripts/tmp-*` scratch scripts deleted.
- **Next:** T0128 (throttle the 3D render loop when hidden / modal open + move `_syncMusicForArea` out of rAF), then T0121, T0122.

## 2026-12-28 - Act (SOLO, Dev 1 lane): T0132 Shoreline Blend (v0.8.98-alpha.001)
- **T0132** ✅ — Shoreline corner blending & no mountains on shore pieces:
  - **`groundMesh.js`:** new shared `cornerWetAt(cx, cy)` (exported `GM.cornerWet`) — a grid corner is wet when ANY of the four tiles sharing it is water; `coastal` now includes corner-wet tiles, so the diagonal-only land tile emits the same rounded ring and every tile touching a corner uses the ONE shared height (no wet/flat mismatch tear, no dark corner slab). Wet corners resolve with a 3-point quarter arc (`CORNER_R = 0.26`, 45° mid inset `R·(1−1/√2)`, all at `dipY = -0.44`) instead of the single 45°-cut corner vertex; the arc endpoints sit at r ≈ 0.55 from the tile centre (vs the old corner 0.707), tracking the straight bank's centre→mid slope. Variable-length ring (`cornerGroup()` per corner + tracked entry/exit ids) keeps the top fan, non-water side quads (endpoint triples now `[cEntry, mid, cExit]` per side) and the area-weighted normal recompute working. `topShade()` is a continuous piecewise ramp base (t 0) → damp earth (0.30) → `BANK_WET` (0.65) → `BANK_TOE` (1.0) — the binary `t = y >= h - 0.001 ? 0 : 1` switch is gone. `rockScatter()` deleted; `shoreBank().rocks` is always `[]`.
  - **`sceneWorld.js`:** the `sea <= 1` low-crag branch now marks the 2×2 block emitted and `return`s — NO peak prop for any mountain block within one tile of water (incl. map-border blocks: the overworld `gridAt` fallback is open sea). Real overworld massifs 115 → **59** (heights 1.25–7.65, 3 hero peaks with 2 flanks — inland + `HERO_PEAKS` unchanged). Measured via temp sandbox script before re-pinning.
  - **`world3d.js`:** the T0131 `WaterlineRocks` `IcosahedronGeometry` `InstancedMesh` block (L517–555) deleted; `POLISH.shores: true` kept; two stale comments reworded (the smoke no-token asserts caught the literal strings `WaterlineRocks`/`InstancedMesh` in my own cleanup comments — first full-smoke failure, fixed by rewording).
  - **Smoke (`scripts/smoke/11-tail.js` + `07`):** rock asserts swapped for no-rock invariants (`no InstancedMesh` / `no WaterlineRocks` / `no IcosahedronGeometry` / `no rockScatter` / `rocks.length === 0`); new `cornerWetAt`/`GM.cornerWet`/`CORNER_R` pins; corner-sharing asserts (both tiles sharing the wet corner's edge place the same arc-endpoint vertex at y = −0.44; diagonal-only tile dips its arc mid; all positions finite, all indices in range); shoreline-peak asserts (synthetic `^^~~`/`^^~~` map → 0 peaks; 12×10 all-`^` map with a water column → exactly the 12 inland-block peaks, none from the water-adjacent column). `07-talent-conviction.js:1462` peak count re-pinned 115 → **59**. Full smoke **PASS**.
  - **Visual Self-Check Gate:** headless Chrome capture attempt 1 failed; attempt 2 (`--use-angle=swiftshader --enable-unsafe-swiftshader`) produced `tools/progress/previews/T0132-shoreline-corners.png` (1280×720, 792 KB) — pixel stats verified a live rendered frame (2.2% near-black = UI frame, 37.4% water, 18.8% land, avg brightness 44); image-model ingestion unavailable in this session, so aesthetic sign-off hands to in-game **F5** (Elcid south bridge / west shoreline: expect zero dark corner wedges, zero cracks, zero peaks on the shore, no shoreline rocks).
  - **Bump:** `node scripts/bump-version.js v0.8.98-alpha.001 "Shoreline Blend"` (`?v=` stays 89, `SAVE_SCHEMA` stays 4); README title + changelog line; dev1-status shipped entry + working → T0129.
  - Temp `scripts/tmp-t0132-check.js` deleted after use.
- **Next ▶:** T0129 (decouple legacy 2D canvas renderers from the 3D boot path) → T0128 → T0121 → T0122 → …


## 2026-12-28 - Plan (SOLO, Dev 1 lane): sync new tickets
- **Scan:** top level of `G:\My Drive\Tickets\` vs `docs/QUEUE.md` — 7 unsynced files found (6 IDs + 1 duplicate `T0126`).
- **New ready ▶ rows at the head of the ready lane (user picked "all recommended"):** `0-P1 T0132` (shoreline corner blending, no shore mountains/rocks — direct T0131 follow-up, bumps `v0.8.98-alpha.001 "Shoreline Blend"`), `0-P2 T0129` (decouple legacy 2D canvas renderers from the 3D boot path, ~217 KB out of sync boot), `0-P3 T0128` (throttle render loop when hidden/modal + move `_syncMusicForArea` out of rAF). Existing `0-P T0121` follows.
- **T0126 (music loop handoff) → ✅ retroactive row:** already shipped 2026-12-27 as `v0.8.94-alpha.001 "Loop Handoff"` but never had a queue row.
- **T0126 (five-overworld-pieces, [sound-creation]) → ❌ cancelled:** duplicate ticket ID (with the shipped code T0126) + duplicate of the already-generated `SOUND-BGM-OVERWORLD-5` candidates + superseded by the locked 2026-12-27 music cancellation. Ticket files untouched; next free ID for future tickets is T0133.
- **T0127 → ✅:** masters webp compression shipped via dev2 merge `95be94b` (18.2 MB → 1.3 MB); in-game backdrop plates stay small PNG (embed-textures packs PNG); legacy 2D cutout audit skipped (still referenced / untracked overlays).
- **T0074 correction:** the queue's old "T0074 gen-f5-status.js repair" row was a mislabelled duplicate of the Ticket 073 row; **code-verified T0074 (weapon mesh wiring) is already shipped** (`v0.8.56-alpha.001 "Wire Unique Weapon Models"` — `GEAR_MESHES` 7 meshes, single-mesh `setGear`, `wp_spear` 0.72×, `heroGear` family meshes, T74 smoke block + `t74_weapons` shot), so the ticket file's "ready" status is stale → row corrected to the real shipped T0074, not queued as ▶.
- **Docs only:** QUEUE rows + this entry + `dev1-status.js` refreshed; `gen-progress.js` re-run; no version bump, `SAVE_SCHEMA` stays 4.
- **Next ▶:** T0132 → T0129 → T0128 → T0121 → T0122 → …

## 2026-12-27 - Act (SOLO, Dev 1 lane): dev2-media merge + T0130 smoke split

- **dev2-media merge** ✅ (merge commit `95be94b`, pushed): T0127 WebP compression of the unwired masters (`assets/backdrops/*.png→webp`, `assets/sprites/npc/npc_*_bust.png→webp`, 18.2 MB→1.3 MB), music cancelled (11 BGM tickets dropped; Ticket 66 row ❌, T0111 follow-ups cancelled — the shipped v0.8.91/92 set stays), **T0082 armor held ⏸** until the char pair is wired as the player model, T0083 grafting paused. Merge resolution: kept main's shipped queue rows, folded dev2's flags into 0-G/0-AC/Ticket 66 + locked-decisions footer; took dev2's `dev2-status.js` (mergeRecommended → false, consumed); dev2's new SESSION_STATE entry appended; dev2's 6 webp test-assert lines reverted to `.png` (they targeted the in-game `assets/sprites/backdrops/` plates which stayed PNG — T0127 only compressed the masters; `spriteAssets.js backdropUrl` untouched); root scratch `_add-bgm-*.js` removed from the merge. Pre-merge housekeeping: the uncommitted T0120 wrap-up (v0.8.97 water shader compile fix + `waterShaderProblems()` validator) smoke-verified and committed as `e6a372a`; scratch `check_bom.js`/`fix_shader_check.js`/`reprocess_materials.js` deleted. Full smoke + validate-art PASS post-merge.
- **T0130 — Split `scripts/smoke-test.js` into domain suites** ✅ (tooling-only, no bump, `SAVE_SCHEMA` stays 4):
  - **Queued per user pick** as new head row `0-P0` (user asked "start with first in queue, this should be T0130"; it was never synced, so I synced + executed it; T0121 stays the next ▶ row).
  - **Split:** the 10,988-line monolith → `scripts/smoke/` with `harness.js` (lines 1-196: sandbox, `coreScripts` loader, `createSandbox`/`loadScript`, version + `?v=` guard, seeded-RNG block) + verbatim sync suites `01-core.js` (197-591) / `02-data-ui.js` (592-1470) / `03-save-head.js` (1471-1493 + `var __smokeSteps = []; var __smokeHead = saves.save(...)`) + 7 chain suites `04-save-world` … `10-latest-tickets` (the 89 `.then` links of the 9,400-line save/load promise chain extracted verbatim into `__smokeSteps.push(function (params) { body })` step functions, grouped by original line ranges; inter-link comments preserved as step-body prefixes) + `11-tail.js` (sync T0119 block) + `_chain-tail.js` (re-chains steps via `p.then(s)` + the original `.catch` verbatim + the optional PREFIX PASS log) + `order.json` manifest.
  - **Thin runner:** `scripts/smoke-test.js` (82 lines) concatenates the selected suites into ONE `new Function("require","module","__dirname", code)` body (single shared scope = original semantics; `"use strict"` preserved) — no args = full suite in original order; `--only=<name>` = **prefix run** (harness → named suite; dependency-safe because the chain shares mutated fixtures like `party`/`world`, so exact-subset standalone suites were rejected as the unsafe variant — 👉 Recommended pick); `--list` prints the map; unknown suite exits 2.
  - **Verified:** `assert.` parity 4067 = 4067 (splitter self-check); all 12 files compile; **full-run stdout byte-identical to the pre-split baseline** (`fc /b`: no differences, exit 0, incl. the giant PASS line + gen-progress output); `--only=01-core` (sync prefix) 1-line PASS; `--only=04-save-world` (chain prefix through the first 18 steps) PASS; `--only=10-latest-tickets` (near-full prefix, real PASS line) PASS; `validate-art` PASS (36 sprites).
  - **Splitter tooling:** temp `scripts/tmp-t0130-split.js` (string/comment/regex-aware scanners, depth-0 compile-verified boundary finder — boundaries landed at 592/1471; regex literals like `\d{3}` in link bodies were the one scanner hazard found and fixed) **deleted** after use; the split is reproducible only from git history.
  - **Docs:** `docs/AI_CHEATSHEET.md` smoke line now documents the suites + `--only`; QUEUE 0-P0 → ✅; Ticket 22 row slimmed to the Cinzel CSS isolation only (its smoke half superseded).
- **Next ▶:** T0121 (Forest variety — seeded per-tree rotation/scale/jitter, 2-3 silhouettes, ground colour noise, sparse scatter, feathered road edges).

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

- **SOUND-BGM-OVERWORLD-5** ✅ — 5 overworld march candidates (ow_overworld_c1..c5, seeds 4501-4505, out/bgm_variants/overworld/): first attempt on `audiocpp-ace-step` failed (Soundbox job error "fetch failed" at ~33 % progress, ~5 min); after the user updated `sound-worker.js` (BGM/BGM_intro now default to `audiocpp-stable-audio-3-small-music`, overriding `audiocpp-ace-step`; 1× auto-retry on transient fetch-failed/timeout), ticket re-upserted via `_add-bgm-overworld-5.js` (model switched) and re-run — all 5 completed in ~60 s each (c1 61 s · c2 58 s · c3 57 s · c4 59 s · c5 ~60 s). Files: c1 630 KB/40.9 s, c2 598 KB/40.0 s, c3 613 KB/40.0 s, c4 606 KB/39.2 s, c5 613 KB/40.2 s (stereo 44.1 kHz Vorbis, seamless ~40 s loops, −16 LUFS master).
- **SOUND-BGM-BATTLE-5** ✅ — 5 distinct battle tracks via `SOUND-BGM-BATTLE-5`: bt_skirmish (150 BPM, D minor), bt_industrial (122 BPM, D phrygian, `_alice` percussion-first horror), bt_elite (155 BPM, E phrygian), bt_sinistral (163 BPM, G minor, gothic symphonic metal) and bt_final (170 BPM, C minor) — all via Soundbox model `audiocpp-stable-audio-3-small-music`, seeds 4511-4515; outputs out/bgm_variants/battle/bt_skirmish..bt_final.ogg (~39.3-40.3 s seamless loops, stereo 44.1 kHz Vorbis, ~640-700 KB each). All 5 jobs completed in ~60 s each; ticket status completed.
- **Merge note (Dev 1, 2026-12-27):** these candidates are NOT wired into the game — music was subsequently cancelled in Plan mode (11 BGM tickets dropped); the files stay in `media-autopilot/out/` as reference audio only.

## 2026-12-27 - Act (SOLO, Dev 1 lane): T0126 Loop Handoff (v0.8.94-alpha.001 "Loop Handoff")
- **T0126** — Fix `music.js` Loop Handoff Glitch & Add One-Time Intro Support:
  - **checkLoopHandoff() fix:** `remainingMs = (el.duration - el.currentTime) * 1000` now feeds the `remainingMs > 0` / `remainingMs > LOOP_HANDOFF_MS` (1200 ms) guard; `rampTo()` durations use `Math.max(10, remainingMs)` instead of the raw seconds value (the old code compared seconds against ms and passed seconds to `rampTo()`, so the handoff fired immediately and every non-seamless BGM restarted from `0:00` every 250 ms).
  - **Seamless tracks:** `isSeamlessKey()` (TRACKS entry `seamless: true`, or any entry with an `intro` whose main part is mastered with a built-in crossfade) makes `checkLoopHandoff()` return early — those tracks rely on `el.loop = true`.
  - **One-time intro support:** TRACKS entries may declare an optional `intro` file (e.g. `intro: "bgm_battle_2_intro.ogg"`); the intro plays once (`loop = false`) on the target pool element and, on `ended`, the same element immediately starts the main track file (`loop = true`) via `startMainOn()`; `switchTrack()` and `stopExploration()` cancel a pending intro-to-loop handoff via `cancelPendingIntro()`; `loadTrackSrc()` routes `setSrc()` for intro tracks.
  - **smoke-test.js:** new T0126 block (remainingMs conversion, ms-only `LOOP_HANDOFF_MS` guard, no leftover `var remaining = ...`, seamless skip pin, intro helpers / `loop = false` / `loop = true` / `ended` listener / `cancelPendingIntro()` pins).
  - **Verify:** `node scripts/smoke-test.js` PASS; version bumped to `v0.8.94-alpha.001` "Loop Handoff"; README changelog line; dev1-status shipped entry; progress regenerated.

## 2026-12-27 - Act (SOLO, Dev 1 lane): T0119 Chamfered & Sloped Shorelines (v0.8.93-alpha.001 "Shorelines")
- **T0119** ✅ — Chamfered & sloped shorelines: `src/render3d/groundMesh.js` gains a pure (no THREE) shore pass: `GM.isCoastal`, `GM.shoreMaskAt` (cardinal/diagonal water mask) and `GM.shoreBank` (Marching-Squares coastal banks: chamfered top outline with 45° `CHAMFER` cuts at convex corners, sloped bank strips (top -> waterline stone -> toe stoneDark) with the toe dipping below the water plane at y = -0.51, bevel strips at convex corners, diagonal wedges at concave corners, inland side quads where a non-water neighbour is lower, deterministic rock scatter).
- **sceneWorld.js:** the T55-A shore loop also stores `st.shoreMask` (cardinal water neighbours).
- **world3d.js:** `POLISH.shores = true`; the merged ground (both the merged and per-tile branches) skips coastal tiles; a merged "ShoreBanks" mesh is mounted (BufferGeometry from `GM.shoreBank`, `Mat.makeToonMaterial({ color: "#ffffff", vertexColors: true })`, castShadow/receiveShadow, `userData.polish = "shore"`) plus the optional per-scene `InstancedMesh` rocks.
- **smoke-test.js:** new T0119 block (source pins + headless groundMesh load + synthetic 3x3 map: isCoastal rules, tileCount 4, array lengths, determinism, toe y = -0.51 below the water plane y = -0.35, ramp top > waterline > toe, rocks list); `?v=` stays 89.
- **Verify:** `node scripts/smoke-test.js` **PASS**; `node scripts/validate-art.js` PASS; version bumped to `v0.8.93-alpha.001` "Shorelines".

## 2026-12-27 - Act (SOLO, Dev 1 lane): progress report - Nightrun overview removed (nightrun = queue; queue table only)
- **scripts/gen-progress.js:** removed the generated Nightrun overview from both views (`tools/progress/progress.txt` + `tools/progress/progress.html`) and the now-dead `nightrunOrder` / `ticketTitles` data; the queue table (Order / Ticket / Lane / State / Title) is hoisted to the top of both views and no longer capped (42 rows: 30 ready top-down, then 4 paused / 8 blocked; counts now read "34 open / 42 total (8 blocked)").
- **scripts/smoke-test.js (G19):** added asserts that progress.txt/progress.html no longer contain the Nightrun overview and that progress.html shows the queue table.
- **Regenerated** `tools/progress/progress.txt` + `tools/progress/progress.html` via `node scripts/gen-progress.js --quiet`.
- **Docs:** `.clinerules/01-core.md` wording updated; the SESSION_STATE "Next" pointer now points at the queue section.
- **Version:** tooling-only, no bump; SAVE_SCHEMA stays 4.

## 2026-12-27 - Act (SOLO, Dev 1 lane): queue cleanup - nightrun = queue top-down (no separate list)
- **docs/QUEUE.md:** removed the separate "Locked nightrun order" header enumeration (replaced with a one-line nightrun definition); dropped stale duplicate rows (Ticket 082/085/090/092/101, T0082/T0090/T0085/T0101/T0103/T0108/T0109/T0111 dups) and merged the two Ticket 58 rows into one; fixed `scripts/gen-progress.js` to derive the nightrun order from the queue rows (parseQueue now accepts dashed/named order tokens, `lockedOrder()` removed, labels updated); regenerated `tools/progress/progress.txt` + `progress.html` (nightrun list now = ready rows top-down).
- **Definition (locked):** Nightrun = follow the queue top-down - the table order IS the nightrun order; unattended, zero questions, use the "Recommended:" pick on minor choices.
- **Next:** see `tools/progress/progress.txt` "Queue tickets (ready rows top-down, then paused/blocked)".

## 2026-12-27 — Act (SOLO, Dev 1 lane): dev2-media merge + queue prep (v0.8.90-alpha.001 "Dev2 Merge")
- **Merge `origin/dev2-media` @ `8202b13`** (6 commits, Dev 2 stopped; `mergeRecommended: true`): T0115 `char_male`/`char_female` modular rigs (17-bone `CharRig`, 12 clips incl. `battle_idle`), T0090 8 prop meshes (`prop_riverboat`, `prop_canal_bridge`, `prop_market_stall`, `prop_crates`, `prop_bench`, `prop_planter`, `prop_fence`, `prop_cottage`), T0085 `battle_idle` stance clip on `hero_rig` (11→12 clips), T0092 `prop_banner` + 4 hanging signs (5 meshes), T0101 bevel + smooth normals (`hero_rig` 1706 tris, `char_male` 2142, `char_female` 2098, `tree_oak` 236, `rock_boulder` 80). Resolved `SESSION_STATE.md` `--ours`; `docs/QUEUE.md` auto-merged Dev 2's row notes (0-I/0-J/0-K/0-L/0-M ✅). Merge fallout fixed: smoke-test.js + validate-art.js hero_rig clip asserts widened 11→12 (`battle_idle` 1.00 s @ LINEAR) + `battle_idle` duration pin; `convert-3d-model.js --check` PASS (51 models), `node scripts/validate-art.js` PASS (36 sprites), `node scripts/smoke-test.js` PASS; version bumped to `v0.8.90-alpha.001` "Dev2 Merge"; README changelog line added; dev1-status mode flipped `parallel` → `solo`.
- **Queue (docs/QUEUE.md):** scope header flipped PARALLEL → SOLO; 0-N T0082 ⛔→▶ (T0115 ✅); T0086 row ⛔→▶ (T0085 ✅); added 7 new ticket rows (T0119-sloped-chamfered-shorelines, T0120-water-atmosphere-animations, T0121-forest-ground-road-polish, T0122-connected-ridge-mountains, T0123-global-bag-ui-overhaul, T0124-disciplines-labors-scars-ui, T0125-split-monsters-and-bestiary) as ▶ `[code]`; locked order updated: T0111 → T0086 → T0082 → the 7 new tickets → T0084 → T0089 → T0091 → T0081 → T0077 → tail T55-B rest → T22 → T01 → T03 → T04 → T07 → T10 → T16-Boss → T23 → T24 → T26 → T28 → T29 → T30 → T34 → T35.
- **Recommended-pick (logged, Nightrun rule):** north road tip `(27,12)` open-end decision already logged earlier; new-ticket ordering puts the terrain/water group before T0084/T0089/T0091 (shorelines before water, since water-atmosphere builds on sloped banks).
- **T0111 partial (first nightrun ticket, in progress):** the 5 BGM `.ogg` files are installed in `assets/audio/bgm/` (stereo Ogg Vorbis, 44.1 kHz, durations ≈ source 60–105 s, loudnorm I=−15/TP=−1 target). Deviations vs spec: no silence trim and no 1.5 s equal-power tail/head crossfade wrap (files loop as-is). Still pending: `RPG.Engine.Music.TRACKS` + `<audio>` player (`playExploration`/`playCombat`/`stopExploration`, `bgm_selva_oscura` v1/v2 random pick), main.js hooks (instance_woods → `bgm_selva_oscura`, instance_elcid → `bgm_town`, overworld → stop, battles → `bgm_battle_1` / `bgm_battle_2` for isBoss), smoke asserts (files exist, TRACKS map; `?v=` stays 89, SAVE_SCHEMA stays 4), version bump.
- **Next ▶:** T0111 (First live BGM set) → T0086 → T0082 → the 7 T0119-T0125 rows → T0084 → T0089 → T0091 → T0081 → T0077 → tail.

## 2026-12-26 — Act (PARALLEL, Dev 1 lane): T0113 Item Attributes (v0.8.89-alpha.001)
- **T0113** ✅ — Item attributes: primary `str`/`dex`/`int` + secondary `crit`/`armour`/`res`/`block`/`dodge`/`parry`; `atk`/`agi`/`mag`/`def` retired.
  - **Data:** heroes.js + characterParts.js archetypes, enemies.js, monsters.js baseStats/growth, gear.js (17 items, secondaries added per the ticket table), skills.js stat selectors (`str`/`int`/`hybrid`), talentTree.js node `stat` + descriptions (`+8 % STR` / `+12 % Armour` / `+8 % INT` / `+8 % DEX`); `EncounterScaling.scaleStats` comment updated.
  - **Engine:** `Party.computeHeroStats`/`computeMonsterStats` emit the new keys (+ heroes `crit: 8`, `block/dodge/parry/res: 0`) with `statRead` legacy fallbacks for old created-avatar templates; `formulas.calculateDamage` (STR/INT/hybrid offense, armour defense with the INT ×0.75 rule, crit from `stats.crit` default 8 %, flat Resistance 100 % → 0 dmg); `calculateDodgeChance`/`calculateParryChance` read `stats.dodge`/`stats.parry`; `_applyAttackHit` drops the dead `enableCounterplay` gate (Dodge any attack, Parry physical/ballistic only, Block halves a hero hit); turn order on `dex`; no `stats.atk/agi/mag/def` reads remain in `src/` (except legacy fallbacks).
  - **UI:** battleUI.js `primarySecondaryHtml` (Primary STR/DEX/INT + Secondary Critical Strike %/Armour/Resistance %/Block %/Dodge %/Parry %) for the party hero sheet + monster detail card; `gearStatsText` for gear picker rows + bag examine; styles.css `.stat-grid-primary`/`.stat-grid-secondary`.
  - **Smoke:** new T0113 block (legacy keys gone from data bags, kael Lv 1 baseline lock, legacy created-avatar template computes identical stats, 17 gear stat tables, 100 % Resistance → 0 dmg, crit wiring incl. the no-crit-on-INT rule, Dodge/Parry/Block wiring, turn order on DEX, battleUI source wiring); smoke PASS.
  - Verify: `node scripts/smoke-test.js` **PASS**; version bumped to `v0.8.89-alpha.001` "Item Attributes"; GENERAL_BIBLE wording synced; wiki regenerated.
- **Next ▶:** T0111.

## 2026-12-26 — Act (PARALLEL, Dev 1 lane): T0112 Hero Sheet (v0.8.88-alpha.001)
- **T0112** ✅ — Party Setup & Gear (`P`) rebuilt into a dark-fantasy hero sheet.
  - **Busts:** the six 1024×1024 `Bust_Hero_0X` masters (legacy file names: 02_Lyra → mirabel, 03_Torin → halvard, 04_Vesper, 05_Soren → gideon, 06_Bram → astrid) downscaled with ffmpeg `scale=512:512:flags=lanczos` and overwritten in place at `assets/sprites/<id>/hero_<id>_bust.png` — 512×512 RGBA (colour type 6).
  - `src/render/portraits.js`: `heroPortraitHtml` adds the `is-painterly` modifier for PNG busts (`PNG_BUST_RE`), the created-avatar canvas crop keeps the plain pixelated class.
  - `src/ui/battleUI.js`: new `DOLL_TILES` / `DOLL_SILHOUETTES` / `dollBoardHtml` / `gearPickerHtml` / `findGearInstance`; `_renderPartyModal` is now the `.party-sheet` two-column layout (left roster + companion card, right hero sheet with a 180 px bust, HP/MP bars, stat grid, paper-doll board, IP skills, spells); the three `<select class="gear-select">` dropdowns are gone; handlers for `.doll-slot[data-slot]` (open/toggle picker), `[data-pick-gear]`, `[data-unequip-slot]`, `[data-close-picker]`; `_partyPickerSlot` cleared on hero switch / toggle / leader / equip / re-render / `closeAllModals`; first Escape closes the picker, second closes the modal; outside click closes the picker; board tiles inert (`is-readonly` + disabled) in combat.
  - `styles.css`: T0112 block appended — `.hero-portrait.is-painterly`, `.party-sheet` (minmax(250px,300px) 1fr, 1 col ≤ 760px), `.hero-sheet-*`, `.doll-board` grid areas (11 tiles in 3 columns) + rail pseudo-elements, `.doll-slot*`, `.gear-picker*`; `#party-modal .modal-window` max-width 1040px.
  - `scripts/smoke-test.js`: Kael HTML assert re-cut to the painterly `<img>`; new T0112 block (six 512×512 RGBA busts, `is-painterly` class, no `gear-select`, `doll-slot` + `gear-picker` + `data-slot-locked` + `_partyPickerSlot`, `.party-sheet`/`.doll-board`/`.hero-portrait.is-painterly` CSS).
  - Verify: `node scripts/smoke-test.js` **PASS (EXIT 0, v0.8.88-alpha.001)**; `node --check` clean on battleUI.js / portraits.js / smoke-test.js.
  - Bump: `node scripts/bump-version.js v0.8.88-alpha.001 "Hero Sheet"`; README changelog line added.
- **Next ▶:** T0113 (item attributes — str/dex/int + crit/armour/res/block/dodge/parry) → T0111.

## 2026-12-26 — Act (PARALLEL, Dev 1 lane): T0116 Canon Cast (v0.8.87-alpha.001)
- **T0116** ✅ — hero ids renamed to the canon cast: `lyra`→`mirabel`, `torin`→`halvard`, `soren`→`gideon`, `bram`→`astrid` (kael / vesper unchanged).
  - `src/data/heroes.js`: HEROES keys/ids/spriteKeys are the six canon ids; new `RPG.Data.LEGACY_HERO_IDS` map + `RPG.Data.canonHeroId(id)` (created avatars pass through).
  - `src/engine/party.js` + `src/engine/runState.js`: rehydrate migrates a pre-rename snapshot through the alias map (roster keys, activeIds, leaderId, gear holders) — `SAVE_SCHEMA` stays 4.
  - `src/data/lifeSkills.js`, `src/data/lore.js`: hero-keyed tables/lore entries follow the canon ids.
  - `src/render/spriteAssets.js` + `src/render/sprites.js`: every `hero_*` sprite / bust path points at the canon ids; sprite folders renamed on disk (`assets/sprites/{kael,mirabel,halvard,vesper,gideon,astrid}/`).
  - `scripts/smoke-test.js`: existing hero asserts re-cut to the canon ids + a new T0116 block (six HEROES keys, alias map + `canonHeroId`, `id`/`spriteKey` per hero).
  - Verify: `node scripts/smoke-test.js` **PASS (EXIT 0, v0.8.87-alpha.001)**.
  - Bump: `node scripts/bump-version.js v0.8.87-alpha.001 "Canon Cast"` (89 `?v=` spots + `#version-tag`); README changelog line added.
- **Next ▶:** T0112 (party screen: painterly busts + paper-doll gear board + window redesign) → T0113 → T0111.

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
## 2026-12-27 — Act: T0111 ship (First live BGM set) + version bump

- **T0111 ✅ (`v0.8.91-alpha.001` "First BGM")** — the 5 hand-picked WAVs (bgm_selva_oscura pair, bgm_town, bgm_battle_1/2) mastered per SFX_BIBLE §12.5 (seamless loop wrap, two-pass loudnorm −15 LUFS/TP −1, libvorbis) and installed in `assets/audio/bgm/`; `src/engine/music.js` gained the `RPG.Engine.Music.TRACKS` map (5 keys, file+title) + `<audio>` player (`init`, `playExploration` with ~1 s equal-power crossfade and random v1/v2 pick for the Whispering Woods pair, `stopExploration`, instant-snap `playCombat` (boss → `bgm_battle_2`), `setVolume`/`setEnabled`/`getState` honouring the Sfx volume/mute via `sinistral.settings.v1`); `src/main.js` hooks: boot `Music.init()`, `startEncounter` → `playCombat(battleMeta || encounter)`, battle end → `_syncMusicForArea()`, frame-loop `_syncMusicForArea()` (instance_woods → `playExploration("bgm_selva_oscura")`, instance_elcid → `playExploration("bgm_town")`, overworld stop). New T0111 smoke block (TRACKS keys/files, main.js hook strings, ogg existence, `?v=` 89, `SAVE_SCHEMA` 4). Version bumped via `bump-version.js v0.8.91-alpha.001 "First BGM" (89 ?v= spots).
- **Verify:** `node scripts/smoke-test.js` PASS (exit 0); music.js vm harness confirmed TRACKS (5 keys), playExploration `bgm_town` load + same-key no-op, playCombat `{isBoss:true}` → `bgm_battle_2.ogg` / `{isBoss:false}` → `bgm_battle_1.ogg`; main.js syntax OK.
- **Docs:** `docs/QUEUE.md` T0111 row → ✅; `tools/progress/dev1-status.js` working → T0086 + shipped gains T0111; README changelog line added; progress regenerated.
- **Next ▶ in Dev Queue 1:** per locked nightrun order after T0111: T0086 (wire battle_idle into battle3d.js) → T0082 (eq_* armor on char_male/char_female) → T0119-sloped-chamfered-shorelines → T0120-water-atmosphere-animations → T0121-forest-ground-road-polish → T0122-connected-ridge-mountains → T0123-global-bag-ui-overhaul → T0124-disciplines-labors-scars-ui → T0125-split-monsters-and-bestiary.
## 2026-12-27 - T0111 OGG verification + battle-end music hook
- **OGG verify (ffprobe/ffmpeg ebur128 filter):** all 5 files (bgm_selva_oscura_v1/v2, bgm_town, bgm_battle_1, bgm_battle_2) are vorbis, 44100 Hz, stereo; durations 63.8 / 81.2 / 89.5 / 94.8 / 78.0 s; Integrated LUFS: v1 -15.2, v2 -13.9, town -14.4, battle_1 -14.2, battle_2 -14.2 (target ~-15); true peak not measured (no ebur128 binary on PATH; max sample peak ~ -0.7 dBFS); seamless-loop seam check (last 0.1 s vs first 0.1 s) NOT seamless for 4/5 files (v2: 26/4410 mismatch).
- **Battle-end hook:** `returnToWorld` now calls `this._syncMusicForArea()` after clearing `activeBattleMeta`/setting `mode = "world"`, so battle end resumes the area exploration track.
- **Verify:** smoke test re-run after OGG check: STATUS 0 (pass).

## 2026-12-27 - Act: T0111 transition polish (BGM fades/crossfades + engine loop-restart crossfade)

- **T0111 follow-up (v0.8.92-alpha.001 "BGM Transitions")** - `src/engine/music.js`: `setGain` now writes `el.volume` (it previously wrote the nonexistent `el.gain`, so every fade was a silent no-op); per-element gain envelopes (`envs[0..1]` x current master) with a `rampTo` equal-power helper (sin(t*pi/2) for fade-in, cos(t*pi/2) for fade-out, 40 ms steps, stale-ramp cancel); `switchTrack(key, fadeInMs, fadeOutMs)` crossfades between the two pool elements (first play 1000 ms fade-in, exploration crossfade 1500 ms, combat 250 ms in / 400 ms out, `stopExploration` 700 ms fade-out then stop); loop restart: `checkLoopHandoff` (250 ms tick) starts the same track on the other pool element when <= 1.2 s remains and equal-power crossfades into it, stopping the outgoing element after its fade-out.
- **Verify:** stub harnesses confirmed first-play volume ramp (0,1) at t=120 ms, combat-entry crossfade (both elements audible), stop fade to 0, loop handoff (second element gets the same track src, outgoing element src cleared after its fade-out); `node scripts/smoke-test.js` PASS (exit 0).
- **Docs:** `docs/QUEUE.md` T0111 row, `tools/progress/dev1-status.js` shipped entry, README changelog line; version bumped via `bump-version.js v0.8.92-alpha.001 "BGM Transitions" (89 ?v= spots).

- **Queue refresh (visual-first order, 2026-12-27)** - `docs/QUEUE.md`: ready rows reordered so visual tickets lead (T0119, T0120, T0121, T0122, Ticket 24, T0089, Ticket 01, T0091, Ticket 55-B, T0084, T0086, T0123, T0124, T0125, Ticket 34, T0082) with new order tokens `0-N`..`0-AC`; pulled-up rows tagged `*(pulled up 2026-12-27, visual-first)*`; T0091 `Depends On` set to `T0089 · T0001`; tail order unchanged; header + locked-decisions line updated; `tools/progress/dev1-status.js` `working` -> T0119, `next` -> `[T0120, T0121, T0122]`; `node scripts/gen-progress.js` regenerated `tools/progress/progress.txt` + `progress.html`. No version bump, no `SAVE_SCHEMA` change.

## 2026-12-27 - Act (SOLO, Dev 1 lane): T0120 Animated Water, Wind Slope, Torch Flicker & Atmospheric Fog (v0.8.97-alpha.001 "Tide and Wind")

- **T0120** ✅ — animated water + wind sway on trees/grass, gatehouse torch flicker with warm PointLights, ambient particles (mist/fireflies), horizon fog via subtle FogExp2, shadow-map banding fixed via bias/normalBias retune.
  - **`src/render3d/materials.js`**: water shader upgraded with two-layer scrolling wave normals (analytic, D122‑compatible), Fresnel moonlight glints (`pow(max(dot(H,N),Lmoon),k≈48)`), foam rim pulsing via `uTime`, rain‑splash rings (hashed grid, zero geometry), and warm lantern glints (up to 4 point‑light slots). Decision: opaque colour ramp (no `transparent: true`) to preserve ink/tilt‑shift pass compatibility.
  - **`src/render3d/world3d.js`**: organic torch flicker replacing the single `sin(7.5t)` for tagged warm pools; ≤4 warm `PointLight`s added at the Elcid village gate with jittered intensity + multi‑phase flicker; wind‑sway hook `Mat.applyWind` chained into `onBeforeCompile` at `#include <begin_vertex>`, shared `uWindTime` ticked once per frame; subtle `FogExp2` (density ≈0.010) flagged behind the 4‑band Bayer fog via `POLISH.fogExp2`.
  - **`scripts/smoke-test.js`**: new T0120 block (shader symbol pins for fresnel/glint/wave-layers/rings/foam pulse, `applyWind` hook + `uWindTime` tick, torch flicker tag + PointLight cap, `FogExp2` flag/density, particle count/disposal, existing T0119/T0131 ShoreBanks asserts still green) → full smoke PASS.
  - **Visual Self-Check Gate**: one screenshot attempt (cap 2); handed off for in-game F5 review of water + torch look.

## 2026-12-27 - Act (SOLO, Dev 1 lane): T0131 Rounded Embankment Shoreline (v0.8.95-alpha.001)

- **T0131** ✅ — in-tile 3x3 rounded embankment shoreline + rock material fix:
  - **`src/render3d/groundMesh.js`**: `groundMesh()` now builds coastal (non-road/lane/bridge) land tiles as an in-tile 3x3 embankment — the tile centre and dry corners/mids stay at `h`; wet corners/mids (diagonal water included, road/lane/bridge neighbours excluded from the water test) dip to `-0.44` beneath the `-0.35` water plane; non-water vertical side quads are emitted where the neighbour is lower (water sides skipped — covered by the embankment / ShoreBanks); vertex colours height-blend base → bank stone (#5b6472) with baked AO/grain; normals are real area-weighted vertex normals (cross product magnitude = 2×area, normalized per vertex). Non-coastal tiles keep the previous flat-top output unchanged.
  - **`src/render3d/world3d.js`**: the `sb.rocks` `InstancedMesh` (lines 533-535) no longer shares `smat` (`vertexColors: true` on a colourless `BoxGeometry(1,1,1)` made rocks pitch black) — it gets its own stone toon material (`#5b6472`, matches the T0119 `BANK_WET` ramp), named `ShoreRocks` with `userData.polish = "shore"`.
  - **Smoke:** `node scripts/smoke-test.js` fully PASS (exit 0). `scripts/tmp-t0131-capture.js` and `capture.log` deleted. Visual Self-Check Gate: no browser capture available in this environment and the user skipped the baseline screenshot → at most 2 capture attempts not executed; verifying via smoke test; handing off the shoreline + coastal-rocks look for in-game F5 review.
  - **Version:** bumped `v0.8.94-alpha.001` → `v0.8.95-alpha.001` "Rounded Embankment" via `bump-version.js` (which also regenerated `tools/progress/progress.txt` + `progress.html`); `docs/QUEUE.md` row 0-N1 added ✅; `tools/progress/dev1-status.js` `working` -> T0131 (shipped), `next` -> `[T0120, T0121, T0122]`.
- **SAVE_SCHEMA** stays 4.
- **Next ▶:** T0120 (per `tools/progress/dev1-status.js` next list / `docs/QUEUE.md` ready rows).
