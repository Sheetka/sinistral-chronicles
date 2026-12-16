# Sinistral Chronicles — Roadmap

_Living doc. Shipped tag: `v0.6.3-alpha.001` (working tree). Git `HEAD`: `ab90234` — `v0.6.1` + `v0.6.2` pushed to `origin/main` (`a0d8d65..ab90234`); E1 is on top as the next commit._

## How to use this file in a new chat

Paste this as the first message:

> "Read `docs/ROADMAP.md`. Show me what's shipped, what's unblocked, and recommend the next task."

Rules for the assistant:

- **Epics are the unit of work.** Never start an epic whose **Depends on** is not ✅.
- One epic per task; split M/L epics into _data → engine → UI_ tasks.
- **New code goes in NEW small files.** Treat `src/render/worldCanvas.js` (1966 lines), `src/render/battleCanvas.js` (1644), `src/ui/battleUI.js` (1471) and `src/render/sprites.js` (966) as read-only unless the epic is explicitly visual. New UI goes in `src/ui/<name>UI.js`.
- New modules must be added to `scripts/smoke-test.js` `coreScripts` (line 38) and get 1–2 asserts.
- A version bump = 22 `?v=` spots + the visible `<span id="version-tag">` in `index.html` + `src/version.js` + a `README.md` log line — do them as **one edit pass** at the end of an epic. Every bump wipes `localStorage` (`SAVE_POLICY = "reset-on-any-version"`).

## Status legend

💡 idea · 🧭 planned · 🚧 in progress · ✅ shipped · ⛔ blocked (needs a decision)

## Shipped

- ✅ `v0.6.0-alpha.001` — companion monsters, instances, VFX, cross-release save/load (git `a0d8d65`, `origin/main`).
- ✅ `v0.6.1-alpha.001` — **phone layout & touch pass**: slide-out nav drawer (world mode only), phone camera zoom 1.85 → 1.35, landscape fit-to-viewport, portrait vertical centering, tap-vs-drag guard. Committed in `ab90234`; **still not tested on a real device**.
- ✅ `v0.6.2-alpha.001` — **Tutorial Island naming pass (E2)**: pill/Map modal/Dev Tools/README renamed, `OVERWORLD_MAP.region = "Alefia"`, new `src/data/lore.js` glossary. Committed in `ab90234`.
- ✅ `v0.6.3-alpha.001` — **Audio / SFX (E1)**: `src/engine/sfx.js` (WebAudio synth, 18 one-shots), hooks in `main.js` + `worldEngine.js`, Dev Tools mute/volume persisted in `sinistral.settings.v1`, smoke test PASS.

## Epics (backlog)

### E1 — Audio / SFX ✅

- **Shipped in `v0.6.3-alpha.001`.** D5 answered as: **WebAudio synth in `src/engine/sfx.js`** (zero assets) + **`localStorage` key `sinistral.settings.v1`** for mute/volume (survives the save wipe on any version bump).
  - `src/engine/sfx.js` (233 lines): `RPG.Engine.Sfx` = `RECIPES` (18 one-shots: `ui_click`, `ui_open`, `step`, `hit_physical`, `hit_magic`, `crit`, `heal`, `guard`, `status_apply`, `ko`, `catch_throw`, `catch_success`, `catch_fail`, `recruit`, `level_up`, `encounter`, `victory`, `defeat`), `unlock()`, `play(name)`, `battleEvent(ev)`, `worldEvent(ev)`, `isEnabled/setEnabled`, `getVolume/setVolume`. Lazy `AudioContext`, per-name throttling, everything guarded — a silent no-op with no `window`/`AudioContext`/`localStorage`. `level_up` is reserved (no EXP/level-up event exists yet).
  - **Correction to the old note:** the battle `events` array is consumed in **`src/main.js` `_runTurn` (`events.forEach`, ~line 342)**, not in `battleUI.js`. The dispatcher got one `Sfx.battleEvent(ev)` call per event (so sound follows the existing visual pacing); the world loop got one `Sfx.worldEvent(worldEvent)` (battle → `encounter`, enter/exit instance → `ui_open`); `worldEngine._onStepComplete` plays `step`.
  - Unlock: `GameApp._bindAudioUnlock()` adds capture-phase `pointerdown`/`keydown` listeners on `document` (no edits to existing handlers); button presses also play `ui_click`.
  - Dev Tools: new "Audio / SFX" section (Sound ON/MUTED, volume slider, Test Sound) in `battleUI._renderDevModal`, reusing the `dev-pitch-row` class — no CSS changes.
  - `scripts/smoke-test.js`: `src/engine/sfx.js` in `coreScripts` + block **9** (recipe table, headless no-throws, clamping, settings round-trip into `sinistral.settings.v1`).
- **Original idea:** sound effects. Hook points and the zero-dependency/`file://` reasoning are unchanged.

### E2 — "Tutorial Island" + Noumena / Phenomena vocabulary ✅

- **Shipped in `v0.6.2-alpha.001`** (working tree, uncommitted). D7 answered as: **Alefia stays the world**, **Tutorial Island is its subcontinent** — the pill shows "Tutorial Island" only, and Alefia is context in the arrival log, Map modal and README.
  - `worldMaps.js`: `OVERWORLD_MAP.name = "Tutorial Island"` + new `region: "Alefia"` field (feeds the pill, both arrival/return logs and the debug overlay for free).
  - `worldEngine.js:46`: arrival log appends `" — a subcontinent of <region>"` generically (any map with a `region` inherits it). `worldEngine.js:263` still says "Alefia" on purpose — it's the world name.
  - `battleUI.js`: Map modal row + Dev Tools teleport button relabelled (`data-dev-jump="overworld"` id untouched).
  - New **`src/data/lore.js`** (`RPG.Data.LORE` + `getLoreEntry(id)`): alefia / tutorial_island (`parent: "alefia"`) / noumena / phenomena. Wired into `index.html` and `scripts/smoke-test.js` (`coreScripts` + 5 asserts in block 4b).
  - The vocabulary was already in shipped combat data (Wayay's lore `monsters.js:72`, `Noumenal Echo` `skills.js:404`, `Phenomenal Tide` `skills.js:430`, `phased` `statuses.js:53`) — E2 promoted it to the world/UI layer.
  - Left alone on purpose: `worldCanvas.js:213` (code comment only).
- **Ideas (original):** call the current static island **Tutorial Island**; base the game on phenomena/noumena — start in the Noumena (reality = campaign), which guides you into the Phenomena (endgame).
- **Notes:** text-only pass. **Must land before new UI text in E3–E5** so we don't rename twice. Proposed mechanical mapping (to confirm): **Noumena** = the authored, fixed campaign (Tutorial Island + its instances); **Phenomena** = procedurally instantiated runs (endless, recombinable, each with a "phenomenon seed"); the shared combat rules are the noumenal substrate, generation is the phenomenal appearance.
- **Touches:** `src/data/worldMaps.js` (`name: "Alefia Continent"` line 24 + portal labels), `index.html` strings, `README.md`; optional new `src/data/lore.js` glossary.
- **Depends on:** — (nothing).
- **Open decisions:** D7.

### E3 — Spine: seeded RNG + run state + campaign→endgame gate 🧭

- **Ideas covered:** Campaign & Endgame concept ("forced through campaign until endgame"), "everyone starts at level 1", scoring, death handling.
- **Prerequisite facts (grounded):**
  - **No seeded RNG exists.** `Math.random()` is called directly at `src/engine/formulas.js:12,67` (variance, crit), `src/engine/battleEngine.js:359,406,578,639,705-718` (recruit, catch, phase shift, status chance, enemy AI), `src/engine/worldEngine.js:230,593,638-663` (monster timers, wild-encounter roll, roaming). A run seed is meaningless until these consume `RPG.Rand`.
  - `src/engine/rng.js` (~40 lines): mulberry32 / LCG + `Rand.seed(tag)`, `Rand.next()`, `Rand.int(n)`, `Rand.chance(p)`; unseeded default falls back to `Math.random`.
  - `src/engine/runState.js` (~200 lines): run = `{ seed, kind, depth, floor, score, partySnapshot, startedAt }`. Enter = snapshot campaign party (`RPG.Engine.Party.serialize`) + swap in level-1, no-gear template; exit = restore snapshot, drop run gear. Never let a run mutate `partyState` without snapshot/restore.
  - Save schema → 2 (`SAVE_SCHEMA` in `src/engine/saveManager.js:12`). `rehydrate` must tolerate missing new fields (defensive defaults) if the policy moves to `reset-on-schema-change`.
  - **Campaign gate = the north edge.** `worldMaps.js:36` row 0 is walkable at tx 10–17; the `ss` highland pair at tx 13–14 is where a "Phenomenon gate" portal belongs (walking north today leads to nothing). Gate flag persisted (e.g. `meta.campaignComplete`) + a Dev Tools "Open the Rift" toggle so the endgame is testable before the campaign is finished.
- **New files:** `src/engine/rng.js`, `src/engine/runState.js`.
- **Touches:** `formulas.js`, `battleEngine.js`, `worldEngine.js`, `party.js`, `saveManager.js`, `main.js`, `worldMaps.js` (gate portal), `index.html`, `scripts/smoke-test.js`.
- **Depends on:** — (nothing). **Blocks E4, E5, E6, E7.**
- **Open decisions:** D2, D6.

### E4 — Procedural floors + north rift test zone 💡

- **Idea:** randomization — Tutorial Island stays static; random generation is tested first by going north on the overworld (which currently leads to nothing).
- **Notes:** the generator emits the **existing map object shape** `{ id, name, kind, tileSize, cols, rows, spawn, grid: [string, ...], portals, wildTiles }` — engine and renderer read `world.currentMap` generically, so a generated map should render for free (verify every emitted tile char is in the legend handled by `worldCanvas.js`). Generation must consume the same seeded RNG (E3) so a seed reproduces a run.
- **Recommendation:** build the **dungeon/floor generator first** (rooms/corridors/floors — E5 needs it anyway); the overland generator (biomes, landmarks, 28×16 style) is the harder second consumer of the same primitives and should never replace the authored Tutorial Island overworld.
- **Touches:** `src/engine/worldEngine.js` (runtime map lookup instead of `RPG.Data.INSTANCES[id]` only), `worldMaps.js` (north gate portal — see E3), `scripts/smoke-test.js` (assert generated grid rows match `cols`/`rows`, like lines 96–106 do for authored maps).
- **Depends on:** E3.
- **Open decisions:** does the north rift open onto _dungeon-style_ blocks first (cheap) or an overworld biome map (expensive)?

### E5 — Ancient Cave rules on top of E4 💡

- **Idea:** dungeons with a random layout based on Lufia's Ancient Cave; competitive high score; everyone starts at level 1; this is the repeatable gameplay loop.
- **Confirmed from source** (lufia.fandom.com, *Lufia II: Rise of the Sinistrals*): the Ancient Cave is a "sidedungeon of 99 randomly generated floors where the player can acquire powerful equipment. Levels in the Ancient Cave are reset to 1, while all equipment is removed except for few items." It was the first game in the series with randomly generated rooms. (Wiki has an "Escape" item page: "Escape from dungeons and labyrinths", 100G.)
- **Unconfirmed** (from memory — re-check before copying exactly): blue vs red chest rules, the every-10-floors gift, the "Providence" escape item, and the GBC "Gift Mode" (exporting cave items to another save).
- **Proposed first slice:** 10 floors (= one block) with `depth` as a constant → later 99; score = floors cleared + chests + turns; personal best per seed in the save; shareable seed + score code reusing the `SaveManager` codec pattern (`exportCode`/`importCode`) — no backend.
- **New files:** `src/data/caveTables.js`, `src/ui/runUI.js`.
- **Depends on:** E3, E4.
- **Open decisions:** D2 (death/hardcore link), D4 (leaderboard).

### E6 — Hardcore mode, infinite death, recruit/roster expansion 💡

- **Idea:** "core gameplay loop (roguelike elements, capture monsters, recruit additional team members, hardcore mode and infinite death)".
- **Already shipped:** capturing monsters (v0.5.0 — `battleEngine.js:406`, `Party.catchMonster`, 12-slot stable, bestiary), and a recruit path exists (`battleEngine.js:359-361` → `Party.recruitHero`). So this epic closes the loop; it does **not** build capture from scratch.
- **Touches:** `saveManager.js`, `party.js`, death path in `src/main.js`.
- **Depends on:** E3 (runs + death handling). **Open decisions:** D2, D3.

### E7 — Competitive records / leaderboard ⛔

- **Idea:** players compete for the highest score.
- **Blocked:** there is no server/backend (zero-dependency, opens from `file://`, `localStorage` only). Options: (a) offline personal bests + shareable seed/score codes — no infra, recommended first; (b) static hosting + a tiny serverless API — new infra decision, changes the standalone build story; (c) "hall of records" via imported codes only.
- **Depends on:** E3 + D4.

### E8 — Life Skills & Idle Gathering 🧭 (already promised as `v0.7.0`)

- **Already promised in-game:** the Skills modal text and `src/engine/worldEngine.js:489` mention v0.7.0; the Skills button exists in `index.html:31` with class `is-planned` (`styles.css:183`).
- **Notes:** adds a new persisted `lifeSkills` state → save schema change.
- **New files:** `src/data/lifeSkills.js`, `src/ui/skillsUI.js`.
- **Touches:** `party.js`, `saveManager.js`, `index.html`, `src/main.js`, `scripts/smoke-test.js`.
- **Depends on:** — (nothing). **Open decisions:** D1.

## Open decisions

- **D1** — Does E8 (Life Skills) keep the `v0.7.0` slot it's already promised in-game, or does the endgame spine take `v0.7.0` and E8 get renumbered?
- **D2** — Hardcore mode + infinite death: campaign option, Phenomena-run modifier, or both? On death: delete the save, or keep a persistent record/graveyard?
- **D3** — What is still missing from "recruit additional team members" / the capture loop, given catch + `recruitHero` + 12-slot stable already exist?
- **D4** — Leaderboard: offline personal bests + share codes (fits today's architecture) or a real shared backend (new infra)?
- **D5** — ✅ answered (`v0.6.3`): WebAudio synth (zero assets) + a separate `sinistral.settings.v1` key for mute/volume, so a version bump never resets sound settings.
- **D6** — Switch `SAVE_POLICY` to `"reset-on-schema-change"` when schema 2 lands (so runs/records survive tag bumps), or keep wiping until v1.0?
- **D7** — "Alefia Continent" → "Tutorial Island" outright, or in-world name with "Tutorial Island" as a system label?

## Recommended order (strawman)

0. Commit + push `v0.6.1` and verify on the phone (drawer, 1.35 zoom, portrait centering, landscape fit, drag-vs-tap guard, landscape battle canvas).
1. ~~**E2** naming pass~~ ✅ (`v0.6.2`) + ~~**E1** audio~~ ✅ (`v0.6.3`).
2. **E3** spine — the trunk; schema 2 → decide D6.
3. **E4 + E5** first playable Phenomena (10 floors, seeds, score, personal bests).
4. **E6** hardcore / infinite death / loop closure.
5. **E7** leaderboard once D4 is answered.

## Token map (why this order is cheap)

- **Big files — keep out of scope unless visual work is requested:** `src/render/worldCanvas.js` 1966 · `src/render/battleCanvas.js` 1644 · `src/ui/battleUI.js` 1471 · `src/render/sprites.js` 966 · `src/data/skills.js` 686.
- **Cheap files — fine to read whole:** every engine file ≤ 708 lines (`battleEngine.js` 708, `worldEngine.js` 701, `party.js` 564, `saveManager.js` 200, `formulas.js` 174), `src/data/*` (except `skills.js`), `worldMaps.js` 280, `src/main.js` 425.
- **Planned new files:** `src/engine/rng.js`, `src/engine/runState.js`, `src/engine/mapGen.js`, `src/data/caveTables.js`, `src/data/lifeSkills.js`, `src/ui/runUI.js`, `src/ui/skillsUI.js`. (Shipped already: `src/engine/sfx.js`, `src/data/lore.js`.)
- **Per-epic chores:** new `<script>` tag in `index.html`; entry in `scripts/smoke-test.js` `coreScripts` (line 38); 1–2 asserts; `README.md` log line; `?v=` bump spots (**23** since E1 added `sfx.js`, + the `version-tag` span = 24 edits) + `src/version.js`.

## Session log

- **2026-12-16 (E1)** — **Step 0 done**: `v0.6.1` + `v0.6.2` committed as `ab90234` and pushed (`a0d8d65..ab90234`). **E1 shipped** as `v0.6.3-alpha.001` (working tree): new `src/engine/sfx.js`, hooks in `main.js` (`_bindAudioUnlock`, `_runTurn`, world loop) + `worldEngine._onStepComplete`, Dev Tools Audio section in `battleUI.js`, `index.html` script tag, smoke-test block 9. D5 answered (synth + `sinistral.settings.v1`). `node scripts/smoke-test.js` PASS. Captured corrections: the battle event dispatcher lives in `main.js`, not `battleUI.js`; a `?v=` bump is now **23 spots + the `version-tag` span**. Still open: `v0.6.1` has not been verified on a real phone. **Next: E3 (needs D2 + D6).**
- **2026-12-16 (later)** — **E2 shipped** as `v0.6.2-alpha.001` (uncommitted). D7 answered: Alefia = the world, Tutorial Island = its subcontinent; pill shows "Tutorial Island" only. Added `src/data/lore.js` + 5 smoke asserts, generic `region` line in the arrival log, relabelled Map modal + Dev Tools teleport. `node scripts/smoke-test.js` PASS. Correction captured: a bump is 22 `?v=` spots **+** the `version-tag` span (23 edit spots). Next: E1 (needs D5) or E3 (needs D2 + D6).

- **2026-12-16** — Roadmap dump captured. Ideas: sound effects · skill trees · core gameplay loop (roguelike elements, capture monsters, recruit team members, hardcore mode, infinite death) · randomization (Tutorial Island static, test via north edge) · rename to "Tutorial Island" · Campaign & Endgame concept · Lufia-style Ancient Cave competitive mode · noumena/phenomena lore base. `v0.6.1` phone pass finished in working tree, uncommitted, untested on device. Roadmap file created; no code touched.
