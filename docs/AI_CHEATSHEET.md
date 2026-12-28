# Sinistral Chronicles — AI Cheatsheet (Read This First)

Compact project map for routine tasks. **Do not read full `docs/QUEUE.md` (15 KB), `README.md` (147 KB), `styles.css` (140 KB), or `*_BIBLE.md` (>115 KB)** — search or read targeted line ranges only.

## Work Queue (the only sources of new work)
- **All incoming work lives in `G:\My Drive\Tickets\`.** Ask every open question in Plan mode (`sync all tickets`) before placing jobs into the queue.
- **The active queue is `docs/QUEUE.md`** (code / 3D / lore tickets) — `docs/ROADMAP.md` is archived (historical log only, never modified as an active queue).
- **Art / audio media jobs live in `media-autopilot/queue.json`** (`node media-autopilot/worker.js --status` · `node media-autopilot/sound-worker.js --status`).

## Core Architecture
- **Stack:** Vanilla HTML/CSS/JS over `file://`. Classic `<script>` tags attaching to `window.RPG` (`RPG.Data`, `RPG.Engine`, `RPG.Render`, `RPG.Render3D`, `RPG.UI`). No npm, no bundler, no `import`/`export`, no `fetch()`.
- **Entry & Wiring:** `index.html` loads all `<script src="...?v=<tag>">` in dependency order (`src/version.js` → `vendor/` → `src/data/` → `src/engine/` → `src/render/` → `src/render3d/` → `src/ui/` → `src/main.js`). New modules MUST be added to `index.html` and `scripts/smoke-test.js` (`coreScripts`).
- **World Events:** All world interactions route through `GameApp.handleWorldEvent()` in `src/main.js`.
- **Saves:** `src/engine/saveManager.js` — `SAVE_SCHEMA = 4`, `SAVE_POLICY = "reset-on-schema-change"`. Add defensive defaults in `normalize()` for any new persisted field.
- **State Snapshot:** Check `SESSION_STATE.md` (small, ~5 KB) before touching `docs/QUEUE.md`.

## Module Map (`src/`)
- `src/data/`: `achievements`, `campfire`, `caveTables`, `characterParts`, `elements`, `enemies`, `gear`, `heroes`, `itemCatalog`, `items`, `lifeSkills`, `lore`, `monsters`, `quests`, `recipes`, `skills`, `statuses`, `talentTree`, `vendors`, `worldBlocks`, `worldMaps`.
- `src/engine/`: `achievements`, `avatar`, `battleEngine`, `bestiary`, `crafting`, `encounterScaling`, `factionWeight`, `formulas`, `idleSync`, `lifeSkills`, `mapGen`, `party`, `quests`, `rng`, `runState`, `saveManager`, `sfx`, `talentTree`, `worldEngine`.
- `src/render/`: `canvasScale`, `gearLayers`, `landmarkSprites`, `pixelKit`, `portraits`, `spriteAssets` (booted) + ARCHIVED (T0129, not booted): `battleCanvas`, `sprites`, `worldCanvas` (+ unloaded legacy art helpers `heroSprites`, `monsterSprites`, `structureSprites`).
- `src/render3d/`: `battle3d`, `battleBase`, `billboards`, `groundMesh`, `materials`, `modelRegistry`, `monsterPlaceholders`, `palette`, `projection`, `propPlaceholders`, `sceneWorld`, `textures`, `units`, `waterMesh`, `world3d`, `world3dRenderer`, `worldBase`, `worldMotion` (`battleBase`/`worldBase` = the lightweight bases the 3D renderers extend, T0129).
- `src/ui/`: `achievementsUI`, `audioUI`, `bagUI`, `battleUI`, `commandIcons`, `craftUI`, `creatorUI`, `factionUI`, `journalUI`, `mapUI`, `runUI`, `shopUI`, `skillsUI`, `tipUI`, `transitionUI`, `victoryReveal`, `viewMode`.

## Key Commands
- **Smoke test (required after edits):** `node scripts/smoke-test.js` (full suite; T0130 split it into domain suites under `scripts/smoke/` — manifest `scripts/smoke/order.json`; `--list` shows them, `--only=<name>` runs the prefix harness..<name>; new ticket asserts go in `scripts/smoke/10-latest-tickets.js` or a new `12-*` suite + `order.json` row)
- **Version bump:** `node scripts/bump-version.js <tag> ["Codename"]`
- **Progress report:** `node scripts/gen-progress.js` → `tools/progress/progress.txt` + `progress.html` (also runs inside `bump-version.js`); `Progress.bat` regenerates + shows it.
- **Art validation / Wiki regen:** `node scripts/validate-art.js` · `node scripts/generate-wiki.js`
- **Asset compilers (when changing 3D/textures/font):** `node scripts/convert-3d-model.js` · `node scripts/embed-textures.js` · `node scripts/embed-font.js`

## Local Media & Git Quick Rules
- **Mutually exclusive media:** `"start asset creation"` runs ComfyUI (`127.0.0.1:8188`) and pauses Soundbox; `"start audio creation"` runs Soundbox (`127.0.0.1:17494`) and pauses ComfyUI.
- **Git:** Local `git commit` (explicit paths only) per verified change; `git pull --rebase origin main && git push origin main` once at milestone / AFK / session end (merge branch into `main` first if not on `main`).

## The 5 Bibles (Hard Cap — Never Create a 6th)

| Bible | Domain | When to Read |
|---|---|---|
| `docs/LORE_BIBLE.md` | Narrative: charter & tone · cosmology & glossary · world, factions & twists · cast & NPCs · epistemic lexicon | All lore tickets, world-building, faction design, naming |
| `docs/GENERAL_BIBLE.md` | High concept · platform/tech · gameplay & systems (mechanics-as-lore, combat, Life Skills, talents, bestiary, UI, style guide, companion SOP) | Gameplay/mechanics tickets, UI, formulas, economy |
| `docs/ASSET_BIBLE.md` | 2D ComfyUI art direction: dialogue busts · battle backdrops · tileable surface textures · icons · palettes | 2D art tickets, ComfyUI prompts, texture plates |
| `docs/3D_BIBLE.md` | Blender + Three.js r147 pipeline and the 3D visual grammar | 3D model tickets, Blender scripts, convert-3d-model.js |
| `docs/SFX_BIBLE.md` | Music, SFX, ambience, diegetic soundscape | Audio tickets, Soundbox prompts, sfx.js recipes |

**Rule:** Never create a 6th bible.

## Progress Report (replaces the retired F5 Checklist panel)
The progress report is `tools/progress/progress.txt` + `tools/progress/progress.html`, generated by `scripts/gen-progress.js` from `src/version.js`, `docs/QUEUE.md`, git history, and the Dev status notes (`tools/progress/dev1-status.js` on `main`, `tools/progress/dev2-status.js` on `dev2-media`). `bump-version.js` regenerates it after every bump; run `Progress.bat` to regenerate + open the HTML view. Set `mergeRecommended: true` in the Dev 2 status to flag a merge of dev2-media -> main.
 All new specs must fit into one of these five.
