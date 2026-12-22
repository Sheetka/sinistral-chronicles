# Session State — Nightrun 2026-12-20 (Tickets-drive run)

## 2026-12-22 — Dev 2 lane: SOUND-01 run in progress + Ticket 31b part 1 (`795d68e`)
- **SOUND-01 (Soundbox)** — running via `sound-worker.js --ticket SOUND-01` (sound-run.out.log). **Mid-run fixes (logged decisions):** ① `thunder` job moved to the END of the jobs array (it 404s on wav download; lets the other 84 finish first; still picks up `started` from the old attempt — harmless). ② `lockpick_click_v1..v3` duration 0.16 s → **0.30 s** (Stable Audio SFX reported "clipped noise at 0.16s/0.18s"; 0.30 s completed OK — documented deviation from the 0.18 s SFX_BIBLE sheet, revisit if a sheet value is needed). ③ Worker restarts: whenever a job fails the worker sets the ticket `failed` and exits — reset with `reset-sound-jobs.js` / `_fix-lockpick-dur.js` then relaunch `node sound-worker.js --ticket SOUND-01`. Outputs land in `media-autopilot/out/{sfx,bgm,jingle}/` (NOT yet copied to `assets/sfx/`). Reached 31/85 completed at last check (`crystal_mine_v2` running); remaining jobs = rest of SFX + 16 BGM + 10 jingles + thunder.
- **Ticket 31b part 1 ✅ (commit `795d68e`)** — 9 gothic building models (`bld_scalehouse` 332, `bld_chapel` 530, `bld_foundry` 456, `bld_apothecary` 320, `bld_watermill` 296, `bld_watchpost` 336, `bld_gatehouse` 336, `bld_woods_gate` 236, `bld_watchtower` 238) via shared `scripts/blender/bld_kit.py` + Blender 5.3.1 → `convert-3d-model.js` → `assets/models/bld_*.js`. **Also restored the Ticket 31 `if (b.model) { building.model = b.model; … }` sceneWorld wiring that merge `f9694ec` dropped** (parent 1 had it, HEAD didn't). Smoke-test PASS. **Still open for 31b:** `#` wall coping / cap trim; `elcid_gothic_buildings` F5 shot.
- **Known pre-existing:** `node scripts/validate-art.js` FAILs on 36×28-era constants (gate anchor -4/-4.35, hero spawn 13,8, e72 signposts 29,10 & 14,20) out of the Ticket 14a 48×36 expansion — unrelated to Dev 2 edits.
- **Shared prefix change gotcha:** running Blender/Node via a foreground PowerShell command gets killed when the next command replaces the terminal — launch long runs with `Start-Process … -RedirectStandardOutput` and poll the log.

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


## Media queue housekeeping (2026-12-22 Dev 2 lane)
- Retired cancelled ComfyUI sets per Ticket 40: `ASSET-ENEMIES-T29`, `ASSET-FAUNA-T30`, `ASSET-ENEMIES-T08B` → `autopilot: cancelled`, `status: cancelled` in `media-autopilot/queue.json` (monsters are 3D Blender `mon_*` meshes only; no 2D ComfyUI cutouts).
- Marked media halves done: `ASSET-NPC-LARA-BUST` (1/1 output) and `ASSET-BACKDROPS-AND-SURFACES` (7/7 outputs) are `completed`. `docs/QUEUE.md` Ticket 23 / Ticket 33 notes updated; ticket state stays `▶` (code wiring still pending for Dev 1 lane).