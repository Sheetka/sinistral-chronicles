# Session State — Nightrun 2026-12-20 (Tickets-drive run)

## Nightrun 2026-12-20 — the queue (docs commit, no bump)
- **Queue:** `docs/ROADMAP.md` → `### 🌙 Nightrun queue — 2026-12-20` — folded from `G:\My Drive\Tickets\` (canon lock + Tickets 01–17 + E85/E86); tickets 08 / 09 are ⛔ media rows handed to `media-autopilot/queue.json`.
- **Rule change:** `.clinerules/04-ask-questions.md` drops the old Google Doc line (the Tickets folder is the improvements source); `.clinerules/01-core.md` New-Chat Kick-Off step 1 reads the Tickets folder.
- **Per-ticket loop:** read `docs/AI_CHEATSHEET.md` + the ticket-named files → implement → `node scripts/smoke-test.js` PASS → `node scripts/bump-version.js <tag> "<Codename>"` → new F5 key + capture + `docs/f5-latest.js` block → README / ROADMAP / SESSION_STATE → `git add <paths>` + commit.
- **State at start:** HEAD `92e5cb7`, `v0.8.28-alpha.001` "The Bank", `?v=` 87, `SAVE_SCHEMA` 4, smoke PASS.

## Latest shipped
- **v0.8.28-alpha.001 "The Bank"** (2026-12-20, autopilot) — E84: Melvor-style bag & shop slot grid (pure model `src/ui/bagUI.js`, one slot per entry, centred delivered icon, stack count bottom-right, glyph fallback for missing icons; smoke block **G34**, no save change, no new sound, 41 Marks unchanged).
- **v0.8.27-alpha.001 "The Crossroads"** (2026-12-20, user redesign sheet + 11 concept images) — E81: the 64 × 60 Elcid town, the one doorway rule, the nine district captions, the brass lamp streetlamps, the Walled Lamp Inn wake-up (smoke block **G33**, F5 block `cr01`–`cr05`, not yet `F5`-tested).
- **v0.8.26-alpha.001 "Verdant Ledger"** (2026-12-19, autopilot) — E64 faction bars slice (D248 ✅ · D204 canon · D265): `factionUI.js` wired behind the Dev Tools toggle (off by default), the fourth faction **Verdant Canopy** (`verdant` id + legacy `wildgrove` alias, no schema bump), the `factionWeight.normalize` rehydrate fix + `idleSync.zeroFlags` fix; smoke **G32**, F5 block `fb01`–`fb05`; new shot `docs/f5shots/factionbars.png`; not yet `F5`-tested.
- **v0.8.25-alpha.001 "Ridgeline"** (2026-12-19, autopilot) — E72 "Diegetic Motion" batch 2 framing & drift wired (D264 ✅): silhouette ridge band (48 columns) + 8 dead pines · road caps (5) + worn shoulders (67) + 2 signposts · Elcid tower + Woods arch anchors · 26-dash streak drift; smoke **G31**, F5 block `dg01`–`dg05`; new shots `docs/f5shots/diegetic.png` / `signpost.png`; not yet `F5`-tested.
- **v0.8.24-alpha.001 "True Footing"** (2026-12-19) — 3D world actors stand on the centre of their own tile `(tx + 0.5, ty + 0.5)` (was the 2D 0.74 feet anchor); smoke **G30**, F5 block `tf01`–`tf03`; **the user F5s this one** (`docs/f5-checklist.html`).
- **v0.8.23-alpha.001 "Quiet Roads"** — Dev Tools → Encounters (dev): overworld wild encounters OFF · instance monsters OFF (session-only flags); smoke **G29**.
- **v0.8.22-alpha.001 "The Brass Dial"** — the world-strip volume slider + mute glyph (`src/ui/audioUI.js`); smoke **G28**.
- **v0.8.21-alpha.001 "The Nine Blocks"** — E74: gate tile B `(13–14, 6)`, Watchtower east flank (cols 15–16), short road stub, `src/data/worldBlocks.js` 3 × 3 grid seam (`vestibule_north` socket); smoke **G27**.
- **v0.8.20-alpha.002 "Front Rank"** — battle row re-cut (party left, foes right, diagonal facing); smoke D263 asserts.
- **v0.8.19-alpha.001 "Small Motions"** — E72 batch 1 (`worldMotion.js`: beacon breath · smoke · lantern sway · motes · boats); smoke **G25**.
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
- **▶ Next:** **E70 "Counterplay" D89 sheet** → **E69 pass 2 D89 sheet** → **E37 D89 sheet** → **E55 D89 sheet** → **E78 D89 sheet** (north ridge socket landed with E74) → **E80 D89 sheet** (check the zone-table precondition — the POI table waits on E50) → **E40 → E41 → E42 → E43 → E6 → E7**, with the **E58 slice** (F-08 · F-09 · F-12) available. (E72 batch-2 wiring ✅ `v0.8.25-alpha.001` · E64 bars slice ✅ `v0.8.26-alpha.001`.)
- ⛔ E71 · E62 / E63 / E65 / E66 · E64 engine · E75 · E34. ⏸ E76 Part B + E35 mesh batch (D262).

## Needs Patrick
- `F5` of `v0.8.26-alpha.001` "Verdant Ledger" — `docs/f5-checklist.html` block `fb01`–`fb05`.
- `F5` of `v0.8.25-alpha.001` "Ridgeline" — `docs/f5-checklist.html` block `dg01`–`dg05`.
- `F5` of `v0.8.24-alpha.001` "True Footing" — `docs/f5-checklist.html` block `tf01`–`tf03`.
- The D89 sheets built in the run (E70 · E69 pass 2 · E37 · E55 · E78 · E80) await sign-off before their wiring.
