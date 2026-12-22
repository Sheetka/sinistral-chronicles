# Session State — Nightrun 2026-12-20 (Tickets-drive run)

## Work Sources (exclusively — per Ticket 39)
- All incoming work lives in `G:\My Drive\Tickets\`. The active queue is `docs/QUEUE.md` (code/3D/lore tickets) and `media-autopilot/queue.json` (art/audio jobs).
- `docs/ROADMAP.md` is the archived historical roadmap/log only — never modified as an active queue.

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

## Walk & Gathering animations (2026-12-22) - Nightrun continuation
- **v0.8.28-alpha.002 "Walk"** — hero_rig.glb / .js now carry 8 clips (idle · walk · attack · cast · hit · chop · mine · fish) with CUBICSPLINE interpolation; units.js CLIPS/LOOP_CLIPS extended and play() now crossfades between clips (no hard stop); world3dRenderer.js `_placeActor` selects chop/mine/fish from the live gathering state, faces the node, and turns with a shortest-angle lerp; smoke test PASS, F5 audit PASS.
## Needs Patrick
- D89 style sheets **signed off as drawn** on 2026-12-21 (wiring unblocked where dependencies are met): **E70 "Counterplay"** (`docs/samples/e7线-counterplay-sample.html`, D233 · D234 ✅) · **E69 pass 2** (`docs/samples/e69-patch2-sample.html` + `docs/samples/e69-world-polish.html`).
- D89 style sheets **still pending** (no sample in `docs/samples/` yet): **E37 · E55 · E78 · E80** — E80 also still checks its POI/zone-table precondition (the POI table waits on E50).
- The F5 blocks signed off (PASS) on **2026-12-21** — recorded in `docs/f5-status.md`: `v0.8.28-alpha.001` `bk01`–`bk02` · `v0.8.27-alpha.001` `cr01`–`cr05` · `v0.8.26-alpha.001` `fb01`–`fb05` · `v0.8.25-alpha.001` `dg01`–`dg05` · `v0.8.24-alpha.001` `tf01`–`tf03` · `v0.8.23-alpha.001` `qr01`–`qr03` · `v0.8.22-alpha.001` `vd01`–`vd03` · `v0.8.21-alpha.001` `nb01`–`nb05` · `v0.8.20-alpha.002` `fr01`–`fr04` · `v0.8.19-alpha.001` `dm01`–`dm04` · `v0.8.18-alpha.001` `br01`–`br03` · `v0.8.17-alpha.001` `lw01`–`lw03` · `v0.8.16-alpha.001` `fh01`–`fh03` · `v0.8.15-alpha.010` `rs01`–`rs03` · `v0.8.15-alpha.009` `wf01`–`wf03` · `v0.8.15-alpha.008` `sl01`–`sl03` · `v0.8.15-alpha.007` `on01`–`on02` · `v0.8.15-alpha.006` `ec01`–`ec05` · `v0.8.15-alpha.005` `mk01`–`mk05` · `v0.8.15-alpha.004` `op01`–`op04` · `v0.8.15-alpha.003` `ze01`–`ze03`.

## Dev 1 media lane (2026-12-22, act continuation)
- **Paused** in `media-autopilot/queue.json` the three ComfyUI tickets that Ticket 40 cancelled: `ASSET-ENEMIES-T29` (15 jobs), `ASSET-FAUNA-T30` (8 jobs), `ASSET-ENEMIES-T08B` (11 jobs) → `autopilot: "paused"` (Ticket 40 lock: monsters are 3D Blender `mon_*` meshes only; no 2D cutout jobs in ComfyUI). Allowed asset jobs stay ready: `ASSET-NPC-LARA-BUST` (1) and `ASSET-BACKDROPS-AND-SURFACES` (7).
- **Launched the ComfyUI asset worker** (`start asset creation`) detached; Soundbox (17494) was already down, so the one-pipeline rule holds.
- **Note:** a previous ComfyUI run already completed `ASSET-ENEMIES-T29` (15 outputs) and `ASSET-FAUNA-T30` (8 outputs); they were re-staged as queued/0 outputs, so they are now paused instead.

## Dev 1 Nightrun 2026-12-22 — Ticket 31 blocker log
- **Blender not installed** on this machine (`blender.exe` not found in PATH or `C:\Program Files`). Cannot run headless Blender 5.3 to build `.glb` → `.js` for Ticket 31 `[3d-blender]` ▶ ("Replace 11 flat grey building boxes with custom gothic low‑poly Blender models"), nor Ticket 32 / Ticket 37 Slice B (Slice B first).
- **👉 Recommended default taken:** block Ticket 31 on missing Blender tooling; do **not** author unverified `bld_*.py` scripts blind (they require verified headless-Blender runs + `convert-3d-model.js --check` + smoke validation). Ticket remains ▶ pending Blender availability.
- Smoke test PASS on dev1 workspace (`v0.8.28-alpha.002 "Walk"`). media-autopilot `node worker.js --status` + `node sound-worker.js --status` both show valid, error-free entries.
- Next executable Dev 1 items: none in `[3d-blender]` lane without Blender; media-autopilot jobs either completed (`ASSET-NPC-LARA-BUST`, `ASSET-BACKDROPS-AND-SURFACES`) or paused per Ticket 40.

## Dev 1 Nightrun 2026-12-22 (continuation) — Ticket 31 close-out
- **Blender found:** 5.3.1 at `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe` (not on PATH — the earlier "Blender not installed" blocker was wrong).
- **Committed** `.clinerules/*.md` rule updates (bac6c5f) and Ticket 31 close-out (5a0958e): version bumped **v0.8.28-alpha.002 "Walk" → v0.8.28-alpha.003 "Gothic Buildings"** (src/version.js + 87 `?v=` spots + #version-tag), missing `docs/f5shots/elcid_buildings.png` captured and committed, `node scripts/f5-shots.js --audit` PASS (51 builds), smoke test PASS on dev1 tree (the earlier "72 !== 48" failure was from running in the dev2 working dir).
- **Ticket 31 honestly reopened** in `docs/QUEUE.md`: `✅ → ⏸` — the Walled Lamp Inn mesh shipped in alpha.003; the remaining 9 building scripts (`bld_scalehouse`, `bld_chapel`, `bld_foundry`, `bld_apothecary`, `bld_watermill`, `bld_watchpost`, `bld_gatehouse`, `bld_woods_gate`, `bld_watchtower`) + canal bridges + `#` wall coping are still pending (worldMaps.js already carries the `model:` keys; they fall back to D129 grey boxes).
- **Soundbox blocker:** `soundbox-desktop.exe` (PID 9792) is running but **port 17494 refuses connections** — audio lane (SOUND-01 / ELCID-CAT / BGM batches) blocked; Soundbox app likely needs its window/server started manually. ComfyUI (8188) up but asset queue has no eligible jobs.
- **Next ▶:** Ticket 31 remainder (author 9 `bld_*.py` following `bld_inn.py`, headless Blender → `convert-3d-model.js`, then Ticket 32 prop/node/chest scripts, Ticket 37 Slice B perimeters).
