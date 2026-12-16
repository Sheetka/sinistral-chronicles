# Sinistral Chronicles — Roadmap

_Living doc. Shipped tag: `v0.6.4-alpha.001` (working tree, uncommitted). Git `HEAD`: `8bf2d78` — `v0.6.3-alpha.001` (E1) pushed to `origin/main` (`a0d8d65..8bf2d78`); E10a + E9 sit on top as the next commit._

**Next session:** E11 — gear visible on sprites (`v0.6.5`). **After that:** E15 — companion auto-battle + intent preview (needs D20–D22).

## How to use this file in a new chat

Paste this as the first message:

> "Read `docs/ROADMAP.md`. Show me what's shipped, what's unblocked, and recommend the next task. Kick-off first: verify the header facts against the repo, go through every topic, say where you need more context or have a tip, and ask me your questions before starting — I'll be in Plan mode."

Rules for the assistant:

- **Epics are the unit of work.** Never start an epic whose **Depends on** is not ✅.
- One epic per task; split M/L epics into _data → engine → UI_ tasks.
- **New code goes in NEW small files.** Treat `src/render/worldCanvas.js` (2158 lines), `src/render/battleCanvas.js` (1809), `src/ui/battleUI.js` (1686) and `src/render/sprites.js` (1064) as read-only unless the epic is explicitly visual. New UI goes in `src/ui/<name>UI.js`.
- New modules must be added to `scripts/smoke-test.js` `coreScripts` (line 38) and get 1–2 asserts.
- A version bump = **26 `?v=` spots** (25 scripts + `styles.css`) **+ the visible `<span id="version-tag">`** in `index.html` + `src/version.js` + a `README.md` log line — do them as **one edit pass** at the end of an epic. Every bump wipes `localStorage` (`SAVE_POLICY = "reset-on-any-version"`).
- **Kick-off (do this before any edit):** verify the header line against `git log -1 --oneline`, `src/version.js` and `git status --short`; make sure the user is in **Plan mode** (ask them to press `Shift+Tab` if not); then go **topic by topic** through the request and state for each whether context is missing or a tip applies; ask the blocking questions (question tool, one at a time) and wait.

### `[[Sinistral Roadmap update]]` dumps

When the first message starts with **`[[Sinistral Roadmap update]]`** the user is dumping raw ideas in no particular order. Then:

- file each idea into this file — a new epic (`E16`, `E17`, …) or notes on an existing one — and keep the roadmap updated;
- **ground it in the code first** (file + line refs) so the entry states what already exists and what is genuinely new;
- say plainly if an idea is out of place, conflicts with an epic, or is already covered;
- add any new open decision (`D19`, `D20`, …) and **ask questions** to confirm or challenge the idea;
- no code in the same turn.

## Session planning (one chat = one session)

A chat is a **session**. The assistant plans every session around the point where the user opens a new chat, and states that plan before starting:

- **Plan line the session starts with:** `This session: <epic / task>` → `Done when: smoke test PASS + bump + roadmap/README updated (+ user F5 check for visual work)` → `Next session: <the item that gets its own chat>` → `Files: <what I will read>`.
- **Budget:** one epic per session. A release bump may bundle 2 small epics **only if the plan says so up front**. Split M/L epics by layer (data → engine → UI) — each layer is its own session. Keep a session to ≤ 2 files over 1,000 lines; if it needs more, stop and hand off.
- **Mid-session split:** if the work turns out bigger than planned (or a second epic sneaks in), stop after the current verified step, write the hand-off, and tell the user to start a new chat for the rest. Never roll into the next epic without a fresh plan.
- **Hand-off checklist (before saying "start a new chat"):** `node scripts/smoke-test.js` PASS · version bump + `?v=` pass if an epic shipped · roadmap updated (epic ✅, **Next session:** line in the header, session-log entry ending in **Next:**) and README log line · say plainly what is uncommitted and what the user has not `F5`-tested yet.
- **A new chat is needed when:** an epic is shipped and verified (smoke test PASS + user `F5`, normal case) · the next item is an unrelated epic (hard stop) · the session already read its budget of large files (nudge) · the user switches topic (hard stop). **Stay in the same chat for:** 2–3 small follow-ups or bug fixes on the feature just built · finishing an epic already in progress · a `[[Sinistral Roadmap update]]` dump (docs only) unless the session is already long.
- **The user decides when the session ends.** The assistant only flags the moment ("good point for a new chat — next session: …").

## Status legend

💡 idea · 🧭 planned · 🚧 in progress · ✅ shipped · ⛔ blocked (needs a decision)

## Shipped

- ✅ `v0.6.0-alpha.001` — companion monsters, instances, VFX, cross-release save/load (git `a0d8d65`, `origin/main`).
- ✅ `v0.6.1-alpha.001` — **phone layout & touch pass**: slide-out nav drawer (world mode only), phone camera zoom 1.85 → 1.35, landscape fit-to-viewport, portrait vertical centering, tap-vs-drag guard. Committed in `ab90234`; **still not tested on a real device**.
- ✅ `v0.6.2-alpha.001` — **Tutorial Island naming pass (E2)**: pill/Map modal/Dev Tools/README renamed, `OVERWORLD_MAP.region = "Alefia"`, new `src/data/lore.js` glossary. Committed in `ab90234`.
- ✅ `v0.6.3-alpha.001` — **Audio / SFX (E1)**: `src/engine/sfx.js` (WebAudio synth, 18 one-shots), hooks in `main.js` + `worldEngine.js`, Dev Tools mute/volume persisted in `sinistral.settings.v1`, smoke test PASS.
- ✅ `v0.6.4-alpha.001` — **E10a (leader + avatar model) + E9 (item catalog)**: `characterParts.js` + `avatar.js` (new), leader durability (`leaderId`/`leaderLocked`), top-level `meta` save block + Dev Tools Game Mode switch, authoritative archetypes/skins in `sprites.js`, `itemCatalog.js` view over GEAR + ITEMS, smoke test PASS.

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
  - **`meta` is already a top-level save block** (shipped in E10a): `envelope.meta = { mode: "campaign" | "endgame", campaignParty }`, where `campaignParty` is a `Party.serialize()` drawer. `GameApp.setGameMode()` in `src/main.js` is the whole pattern: snapshot party → swap `this.partyState` → re-point `world.partyState` → `ui.renderAll()` → `_autosave("mode")`. **E3 reuses that exact drawer/snapshot path for `runState`** (a run only adds `seed/kind/depth/floor/score` + the level-1 template party) instead of inventing a second swap mechanism; `campaignComplete` joins the same `meta` object.
- **New files:** `src/engine/rng.js`, `src/engine/runState.js`.
- **Touches:** `formulas.js`, `battleEngine.js`, `worldEngine.js`, `party.js`, `saveManager.js`, `main.js`, `worldMaps.js` (gate portal), `index.html`, `scripts/smoke-test.js`.
- **Depends on:** — (nothing). **Blocks E4, E5, E6, E7, E10b.**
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
- **Depends on:** — (nothing). **Open decisions:** none (D1 ✅ answered — keeps `v0.7.0`).

### E9 — Item catalog / single source of truth 🧭 ✅ (`v0.6.4-alpha.001`)

- **Shipped:** `src/data/itemCatalog.js` → `RPG.Data.ITEM_CATALOG` = pure read-only view over `RPG.Data.GEAR` + `RPG.Data.ITEMS` (`entries`, `categories`, `has/get/getName/getIcon/getCategory/getDescription/byCategory/allIds`; gear entries carry `kind:"gear"` + `slot` + `stats` + `ipSkillId`, consumables `kind:"item"` + `healHp`/`healMp`). No table was edited, so nothing can drift; smoke asserts cover unique ids, `ipSkillId` → `SKILLS`, `defaultGear` → catalog + matching slot.
- **Idea:** the item database from dump #2 — one authored table that gear, consumables and (later) crafting / skill-tree unlocks all point at, instead of three parallel lists.
- **Grounded:** items live today in `src/data/gear.js` (`RPG.Data.GEAR`) + `src/data/items.js` (`RPG.Data.ITEMS`: `healing_herb`, `mana_tonic`, `camp_ration`), with gear → `ipSkillId` pointing into `src/data/skills.js`. Leave both files untouched — the catalog is a **view** over them, so nothing breaks.
- **New file:** `src/data/itemCatalog.js` (`RPG.Data.ITEM_CATALOG` — index + categories + name/icon/desc lookups).
- **Touches:** `index.html` script tag, `scripts/smoke-test.js` (`coreScripts` + asserts: no duplicate ids, every `ipSkillId` resolves, every `defaultGear` entry resolves).
- **Depends on:** — (nothing). **Blocks E11** (`defaultGear` lookups), **E13** (unlock data), **E10b** (starting kit).
- **Open decisions:** none.

### E10a — Character 1 (leader) + avatar model 🧭 ✅ (`v0.6.4-alpha.001`)

- **Shipped:** `src/data/characterParts.js` (`RPG.Data.CHARACTER_PARTS` + `getCharacterPart`), `src/engine/avatar.js` (`RPG.Engine.Avatar`: `getHeroTemplate`, `getHeroVisual`, `createAvatar`, `randomName`), leader durability + `getLeaderId`/`setLeader`/`isLeaderLocked` + `createEndgameParty()` in `party.js`, `meta` in `saveManager.save()`, `gameMeta`/`getGameMode`/`setGameMode` in `main.js`, `palette.skin`/`archetype`/`body` + `paletteHash` in `sprites.js`, `getHeroVisual` in `worldCanvas.js:985` + `battleEngine.js:30`, ★ Leader badge + disabled lock in the Party modal, Dev Tools "Game Mode" section. Smoke blocks 7h + 10.
- **D15 answered:** there is always a **Character 1** — the lead, drawn in front of the chain (`worldCanvas.js:974–986`) and the single overworld sprite. **Campaign: locked to Kael. Endgame: reassignable.** Characters 2–4 are followers.
- **Durable party state** (`src/engine/party.js`; `SAVE_SCHEMA` stays 1 — the defensive default covers the new keys):
  - `createInitialPartyState` `:233–244` → add `leaderId: "kael"`, `leaderLocked: true` right after `activeIds` (`:235`).
  - `PARTY_DURABLE_KEYS` `:524` → add `"leaderId"`, `"leaderLocked"`.
  - `rehydrateParty` fix-up `:553–565` → after the `activeIds` filter/refill (`:562–565`): coerce `leaderLocked` to boolean (default `true`); if `leaderId` ∉ `activeIds`, set `leaderId = activeIds[0]`.
  - `toggleActiveParty` `:347–357` → while locked, refuse to splice out `activeIds[0]`; in endgame, re-point `leaderId` to the new `activeIds[0]` when the leader leaves.
  - Exports `:606` → `getLeaderId(ps)`, `setLeader(ps, heroId)` (`false` while locked; on success moves that hero to `activeIds[0]`), `isLeaderLocked(ps)`.
  - `activeIds` order stays authoritative for rendering and battle slots → **zero edits** to `worldCanvas.js`, `battleCanvas.js`, `battleEngine.js`.
- **Avatar model plumbing (what E11 / E10b need):**
  - `getHeroTemplate(hero)` = `RPG.Data.HEROES[hero.id] || hero.template || …`; convert the 4 direct lookups: `party.js:16`, `party.js:71`, `party.js:379`, `battleEngine.js:30`. Fixes the trap where `rehydrateParty` `:557` drops roster entries whose id is not in `RPG.Data.HEROES`.
  - `archetype` in `heroes.js` is dead data today (`inferArchetype`, `sprites.js:84–91`, hardcodes the 6 hero keys and falls back to `sword_shield`) → make it authoritative.
  - `skin` is hardcoded `"#d8b499"` at `sprites.js:75`; `paletteHash` (`sprites.js:996`) hashes only hair/cloak/armor/accent/hood → stale sprite cache if skin / archetype / body change.
  - New files: `src/data/characterParts.js` (body/skin/hair/archetype option tables), `src/engine/avatar.js` (`createAvatar()`, `getHeroTemplate()`, palette resolution).
- **`meta` block on the save (decided B):** `envelope.meta = { mode, campaignParty }` sits at the **top level of the save envelope**, never inside the party — E3 swaps the whole party for a run, so game-level facts must survive that swap. `SAVE_SCHEMA` stays 1. The live copy in `src/main.js` is `this.gameMeta` (not `this.mode`, which already means world/battle).
- **Dev Tools "Game Mode" toggle (dev only):** campaign → endgame stores `Party.serialize(partyState)` in `meta.campaignParty` (the drawer) and starts a fresh `Party.createEndgameParty()` (one randomly created avatar as an unlocked Character 1 + starter Wayay + starter bag); endgame → campaign restores the drawer exactly (Kael in front, locked). Map/world state is untouched — `worldEngine` only holds `this.partyState`, so re-pointing it is the whole swap.
- **UI:** Party modal leader row renders its toggle disabled with a "★ Leader" badge while locked (`battleUI.js:1124–1128`). The "★ Make Leader" button ships in **E10b** (switching only matters in endgame).
- **No 7th hero:** Kael *is* the pregenerated lore avatar (D9), so `RPG.Data.HEROES` stays at 6 and the smoke asserts (`activeIds.length === 4`) stay valid.
- **Notes:** **dev = two parallel games in one save** (campaign party in the drawer, endgame party live, switchable both ways — both persist); **shipping = one active mode** (in real endgame the drawer is simply never rewritten). `leaderId` / `leaderLocked` stay inside the party, `meta` stays top-level.
- **Depends on:** — (nothing). **Blocks E11, E10b.**
- **Open decisions:** none.

### E10b — Endgame character creator 🧭

- **Idea:** in endgame the player builds their own Character 1 (name, body, skin, hair, archetype, accent) from `characterParts.js`; the created hero takes the `activeIds[0]` / `leaderId` slot with `leaderLocked = false`, and a "★ Make Leader" button in the Party modal lets the player reassign the lead later.
- **Grounded:** created heroes must survive `rehydrateParty` (`party.js:557` drops unknown ids) → the hero carries `hero.template`; `spriteKey` must be a real sprite key; gear layers come from E11; the starting kit comes from E9.
- **New file:** `src/ui/creatorUI.js`.
- **Touches:** `avatar.js`, `party.js`, `battleUI.js` (modal host), `index.html`, `scripts/smoke-test.js`.
- **Depends on:** **E3** (endgame mode + run state), **E10a** (avatar model), **E11** (gear layers), **E9** (starting kit).
- **Open decisions:** D16.

### E11 — Gear visible on sprites 🧭

- **Idea:** equipped weapon / armor / accessory change the drawn hero instead of being invisible stats.
- **Grounded:** hero draw routines are `sprites.js:96` (world) and `:339` (battle, rear view, weapon block `:423–490`); cache keys `:1015` / `:1042`; `paletteHash` `:996`; `hero_` prefix detection `:1014` / `:1041`; callers `sprites.js:1022` / `:1046`, `battleCanvas.js:1326`, `worldCanvas.js:1810`. `battleEngine.js:40–41` reads `tmpl.spriteKey` / `palette` (instance override ignored) while `worldCanvas.js:985–987` already honours `hero.spriteKey || heroDef.spriteKey` → unify through `getHeroTemplate`.
- **New file:** `src/render/gearLayers.js` (pure layer drawing: weapon → silhouette, armor → torso overlay, accessory → accent).
- **Touches:** `sprites.js` (targeted: signatures `:96` / `:339`, weapon block, cache keys + `paletteHash` — they must include the equipped item ids or the sprite cache goes stale), `battleCanvas.js:1326`, `worldCanvas.js:1810`.
- **Depends on:** E10a (archetype/skin), E9 (`defaultGear`).
- **Open decisions:** none.

### E12 — Generated wiki + user manual 🧭

- **Idea:** `scripts/generate-wiki.js` loads `RPG.Data.*` in the same `vm` sandbox the smoke test uses (`scripts/smoke-test.js:11–35`) and writes `docs/WIKI.md` (elements, statuses, skills, items, gear, heroes, monsters, maps) + `docs/USER_MANUAL.md` (how to play, controls, systems). Node-only, zero deps, no browser/`file://` impact.
- **New files:** `scripts/generate-wiki.js`, `docs/WIKI.md`, `docs/USER_MANUAL.md`.
- **Recurring chore:** re-run the generator whenever `src/data/*` changes — best first run after E9 + E8 so the first publication is complete.
- **Depends on:** — (nothing).
- **Open decisions:** D18.

### E13 — Skill trees ⛔

- **Idea:** progression trees (the dump asked for skill trees; the Skills button already exists at `index.html:31` with `is-planned`, `styles.css:183`).
- **Blocked:** **D17** must be answered first (per-hero vs per-archetype trees, unlock currency, and whether it shares a system with E8 Life Skills).
- **Depends on:** E9 (unlock data), E8 (if currencies are shared), D17.

### E14 — Hero portraits 🧭

- **Idea:** front-view hero portraits for menus / modals / dialogue.
- **Grounded:** copy the `monsterPortraitHtml` pattern (`battleUI.js:22–36`); battle hero art is **rear-view**, so portraits need their own front draw routine; `toDataURL()` throws on a tainted canvas → wrap in `try/catch` like `battleUI.js:26–33` and cache the data-URL **string**, not just the canvas. `RPG.Render.SPRITE_OVERRIDES` (`sprites.js:7`, resolved `:982`) is the existing PNG-swap hook (async load + taint caveat).
- **New file:** `src/render/portraits.js`.
- **Touches:** `styles.css` (append new portrait rules), `battleUI.js` (roster rows), `index.html`, `scripts/smoke-test.js`.
- **Depends on:** E10a (archetype/skin, so a created hero's portrait matches its sprite).
- **Open decisions:** none.

### E15 — Companion auto-battle + intent preview 💡

- **Idea (idea dump #3, 2026-12-16):** monsters in the party are from now on called **Companions**; a Companion **acts on its own** in battle — the player never picks its command — but the UI **shows what its next action will be**, so it stays a tactical piece on the board instead of dead weight.
- **Grounded — today it is fully player-commanded:** the Companion is a hero-side unit with `isMonster: true` (`battleEngine.js:66–90`), `getCompanionUnit()` `:191`. `advanceTurn` `:259` hands **every** hero-side unit `phase = "player_input"`, and `battleUI._renderCommands` `:506` merely trims the grid (`isMonsterTurn` → Attack / Moves / Defend, no IP — `:520–525`; title `:514` "(Companion)"). So the player drives the monster by hand right now.
- **Already exists — reuse, don't rebuild:**
  - Enemy auto-action: `executeTurn` `:292–294` `if (unit.side === "enemy" && !action) action = this._chooseEnemyAction(unit)`. `_chooseEnemyAction` `:702` targets `getAliveBySide("hero")` → must become **side-aware** (`_chooseAutoAction(unit)` picking the opposite side) or take a `side` param.
  - Auto-turn driver: `main.js:351 _checkAutoTurn()` already runs `phase === "enemy_turn" || isActiveUnitStunned()` → `_runTurn(null)` after 460 ms. **One extra condition** (`engine.getActiveUnit().isMonster`) makes the Companion's turn resolve itself with zero UI input.
  - Commit point for the preview: `_startNextRound` `:243–245` (the `turnQueue` is rebuilt there every round).
- **D19 answered:** the intent is committed **once at round start** and stays visible for the whole round (a plan the player can play around). At execution time, if the target is dead/gone, the Companion **retargets the same move** to the next valid enemy — no re-roll. So the preview never changes mid-round.
- **Notes:**
  - **Transient only:** the intent lives on the battle unit (`unit.intent`), never in `partyState` → **no save / schema change**; the ordinary `?v=` wipe is all that happens.
  - **Preview surface:** cheapest is the hero unit card (`battleUI.js:423 _heroCardsHtml`, one line: `Bite → Slime B`). A badge above the sprite on the canvas means touching `battleCanvas.js` (1809 lines) — D22.
  - **Balance side effect:** the Companion's turn is currently a normal player turn and the **Catch** button (`battleUI.js:656`) sits on *every* hero turn — `scripts/smoke-test.js:256–258` even issues `catch` from the companion unit. Auto-battle removes that turn as a Catch chance (4 instead of 5 per round).
  - **Seeded RNG (E3):** the auto-chooser adds new RNG call sites; if E3 (rng) lands first it should consume `RPG.Rand`, if E15 lands first E3's "prerequisite facts" list must gain these lines.
  - **Naming pass ("Companions"):** `index.html:30` (nav button "Monsters" + title), `:74` (help line), `:94` ("Catch monster"), `:102` ("1 Monster Slot"), `:144–148` (modal), `battleUI.js:514 / :521 / :1077 / :1175–1178` ("(Companion)", "monster moves (MP)", "Active Companion (5th Battle Slot)", "Manage in Monsters"), `docs/ADDING_MONSTERS.md`, README. Scope = D20.
  - **Token cost: small.** No new file needed (`src/data/monsterAi.js` only if the chooser should become data-driven); edits are ~5 lines in `battleEngine.js`, 1 in `main.js`, ~15 in `battleUI.js` + 2–3 smoke asserts.
- **Touches:** `battleEngine.js` (side-aware chooser + intent + retarget), `main.js` (one condition in `_checkAutoTurn`), `battleUI.js` (preview line; the Companion command grid becomes unreachable), `scripts/smoke-test.js`, `index.html` + docs for the naming pass.
- **Depends on:** — (nothing). Independent of E3 (only the RNG call sites overlap).
- **Open decisions:** D20 (how far "Companions" renames), D21 (any player override?), D22 (where the preview is drawn), D23 (own bump or bundled with E11).

## Open decisions

- **D1** — ✅ answered (2026-12-16, base-first train): **E8 (Life Skills) keeps `v0.7.0`**; the endgame spine moves to `v0.7.x`.
- **D2** — Hardcore mode + infinite death: campaign option, Phenomena-run modifier, or both? On death: delete the save, or keep a persistent record/graveyard?
- **D3** — What is still missing from "recruit additional team members" / the capture loop, given catch + `recruitHero` + 12-slot stable already exist?
- **D4** — Leaderboard: offline personal bests + share codes (fits today's architecture) or a real shared backend (new infra)?
- **D5** — ✅ answered (`v0.6.3`): WebAudio synth (zero assets) + a separate `sinistral.settings.v1` key for mute/volume, so a version bump never resets sound settings.
- **D6** — Switch `SAVE_POLICY` to `"reset-on-schema-change"` when schema 2 lands (so runs/records survive tag bumps), or keep wiping until v1.0? ⏰ **Answer before `v0.7.0`** — E8 adds its own persisted state and is the first schema bump after this plan.
- **D7** — ✅ answered (`v0.6.2`): **Alefia stays the world**, **Tutorial Island is its subcontinent** — the pill shows "Tutorial Island" only; Alefia is context in the arrival log, Map modal and README.
- **D9** — ✅ answered (2026-12-16): campaign Character 1 = the pregenerated lore avatar (**Kael**); endgame Character 1 = player-created (E10b).
- **D15** — ✅ answered (2026-12-16): Character 1 = leader = `activeIds[0]`; campaign locked to Kael; endgame reassignable; stored as durable `leaderId` + `leaderLocked` (never a new hero id).
- **D16** — Endgame run persistence: does a run (incl. the created Character 1) survive a page refresh, or is it discarded and you return to the campaign?
- **D17** — Skill trees (E13): per-hero or per-archetype trees; what currency unlocks them; separate from or merged with E8 Life Skills?
- **D18** — Wiki/manual surface: generated `docs/WIKI.md` + `docs/USER_MANUAL.md` only, or also a rendered in-game Help modal?
- **D19** — ✅ answered (2026-12-16, E15): the Companion's intent is committed **once at round start** (`unit.intent`, set in `_startNextRound` where the `turnQueue` is rebuilt) and shown for the whole round, so the player can plan around a stable promise. If the target is gone at execution time, the Companion **retargets the same move** to the next valid enemy instead of re-rolling.
- **D20** — "Companions" (E15): umbrella term for **all** caught monsters (5th slot + stable + bestiary + logs → a naming pass like E2 touched) or only the active 5th-slot unit (leave the "Monsters" nav, modal and "Stable" labels alone)?
- **D21** — Companion auto-battle (E15): **hard** auto (no override, ever) or a player-facing override (a per-battle stance such as Aggressive / Defensive / Support, or a Settings toggle back to manual)?
- **D22** — Where the "next action" preview is drawn (E15): HTML unit card only (cheap) or also a badge above the sprite on the battle canvas (touches `battleCanvas.js`)?
- **D23** — Release bundling for E15: own bump (`v0.6.6`, clean per-epic history) or bundled into E11's bump (`v0.6.5`, one save wipe instead of two)?

## Recommended order (chosen 2026-12-16: base mechanics first)

Base mechanics first: the two zero-decision foundations (E10a + E9) land in one bump, the visual payoff (E11) follows immediately, then the in-game promise (E8) and the trunk (E3). Art and docs come last.

0. Commit + push `v0.6.1` and verify on the phone (drawer, 1.35 zoom, portrait centering, landscape fit, drag-vs-tap guard, landscape battle canvas).
1. ~~**E2** naming pass~~ ✅ (`v0.6.2`) + ~~**E1** audio~~ ✅ (`v0.6.3`).
2. ~~**`v0.6.4` — E10a + E9**~~ ✅ (base mechanics: Character 1 / leader, avatar plumbing, `meta.mode`, item catalog — one bump, one save wipe).
3. **`v0.6.5` — E11** gear visible on sprites — the first visible payoff; needs only E10a + E9. **← next**
   - *candidate right after it:* **E15** (Companion auto-battle + intent preview) — small, no schema change, only D19–D22 to answer. Can share E11's bump if one save wipe is preferred.
4. **`v0.7.0` — E8** Life Skills — keeps the in-game promise (D1 answered); answer D6 here.
5. **`v0.7.x` — E3** spine (seeded RNG, `runState`, campaign gate, schema bump) — unblocks E4–E7 + E10b.
6. **`v0.8.0` — E4 → E5** first playable Phenomena (10 floors, seeds, score, personal bests).
7. **E10b** creator → **E6** hardcore / infinite death / loop closure → **E7** leaderboard once D4 is answered → **E13** skill trees once D17 is answered.
8. **Last: E14** portraits + **E12** wiki/manual (regenerate the wiki per release).

## Token map (why this order is cheap)

- **Big files — keep out of scope unless visual work is requested:** `src/render/worldCanvas.js` 2158 · `src/render/battleCanvas.js` 1809 · `src/ui/battleUI.js` 1686 · `src/render/sprites.js` 1064 · `src/data/skills.js` 697.
- **Cheap files — fine to read whole:** engine data/helper files (`saveManager.js` 200, `formulas.js` 174, `sfx.js`, `avatar.js`), `src/data/*` (except `skills.js`), `worldMaps.js` 280; **mid-size, read in ranges:** `src/main.js` 554 · `party.js` 723 · `battleEngine.js` 785 · `worldEngine.js` 797.
- **Planned new files:** `src/engine/rng.js`, `src/engine/runState.js`, `src/engine/mapGen.js`, `src/data/caveTables.js`, `src/data/lifeSkills.js`, `src/ui/runUI.js`, `src/ui/skillsUI.js`, `src/render/gearLayers.js`, `src/render/portraits.js`, `src/ui/creatorUI.js`, `scripts/generate-wiki.js` (+ the generated `docs/WIKI.md`, `docs/USER_MANUAL.md`). (Shipped already: `src/engine/sfx.js`, `src/data/lore.js`, `src/data/itemCatalog.js`, `src/data/characterParts.js`, `src/engine/avatar.js`.)
- **Per-epic chores:** new `<script>` tag in `index.html`; entry in `scripts/smoke-test.js` `coreScripts` (line 38); 1–2 asserts; `README.md` log line; `?v=` bump spots (**26** = 25 scripts + `styles.css?v=`, + the `version-tag` span = 27 edit spots) + `src/version.js`.
- **Per-release chore (from E12):** `node scripts/generate-wiki.js` whenever `src/data/*` changes — Node-only, zero deps, no browser/`file://` impact.

## Session log

- **2026-12-16 (workflow)** — Two standing protocols recorded in `.clinerules` (**New-Chat Kick-off Protocol**) and in this file's *How to use* section (**`[[Sinistral Roadmap update]]` dumps**): new chats start with a roadmap check + Plan-mode confirmation + a topic-by-topic context/tip pass + questions before any edit; idea dumps get grounded in the code, filed as epics/decisions, and questioned — never coded in the same turn.

- **2026-12-16 (workflow — session planning)** — Added **`## Session planning (one chat = one session)`** to this file (a chat = a session; the session starts with a `This session / Done when / Next session / Files` plan line; one epic per session with bundling only when planned; ≤ 2 files over 1,000 lines; mid-session split; hand-off checklist; new-chat triggers; the user decides when the session ends) and a `Next session:` pointer line under the header. `.clinerules` kick-off step 5 now asks for the session plan; tip #1 names the next session. Added **D23** (E15 bundled with E11 or own bump). Still open: **D2, D3, D4, D6, D16, D17, D18, D20, D21, D22, D23** + the `v0.6.1` phone check. Working tree still holds the uncommitted `v0.6.4-alpha.001` (E10a+E9) changes; **Next:** E11 gear-on-sprites (`v0.6.5`), new file `src/render/gearLayers.js`.

- **2026-12-16 (idea dump #3)** — New idea: **Companions act automatically, the UI previews their next action** (+ the monster → "Companion" naming). Filed as **E15** (no new file needed; touches the `battleEngine.js` chooser, `main.js:351 _checkAutoTurn`, `battleUI.js:423` hero cards). Found while grounding it: the Companion is **fully player-commanded today** (`battleEngine.js:259`), the enemy AI hook (`:292–294` / `:702`) + `_checkAutoTurn` make it a small epic, and it costs the player one Catch turn per round. Naming touches the Monsters nav/modal/stable strings (D20). Open: D19–D22. No code touched.

- **2026-12-16 (E10a + E9)** — **Shipped as `v0.6.4-alpha.001`** (uncommitted, one bump). New `src/data/characterParts.js`, `src/engine/avatar.js`, `src/data/itemCatalog.js`; leader durability + `getLeaderId`/`setLeader`/`isLeaderLocked` + `createEndgameParty()` in `party.js`; top-level `meta` block in the save envelope (`saveManager.save`), `gameMeta` + `getGameMode` + `setGameMode` (drawer swap) in `main.js`; `palette.skin`/`archetype`/`body` + `paletteHash` in `sprites.js`; `getHeroVisual` in `worldCanvas.js:985` + `battleEngine.js:30`; ★ Leader badge + locked toggle and a Dev Tools "Game Mode" section in `battleUI.js`; `.leader-badge` CSS. `node scripts/smoke-test.js` PASS (new blocks 7h, 7i, 10). Corrections captured: (a) `heroes.js` palettes have **no** `archetype` field, so `getHeroVisual` has to inject `palette.archetype` from the template or `sprites.js` silently falls back to `inferArchetype`; (b) every renderer lookup like `hero.palette || heroDef.palette` must go through `getHeroVisual`; (c) a bump is now **26 `?v=` spots (25 scripts + `styles.css`) + the `version-tag` span = 27 edits**. **Next: E11 (gear visible on sprites — needs only E10a + E9).**

- **2026-12-16 (E1)** — **Step 0 done**: `v0.6.1` + `v0.6.2` committed as `ab90234` and pushed (`a0d8d65..ab90234`). **E1 shipped** as `v0.6.3-alpha.001` (working tree): new `src/engine/sfx.js`, hooks in `main.js` (`_bindAudioUnlock`, `_runTurn`, world loop) + `worldEngine._onStepComplete`, Dev Tools Audio section in `battleUI.js`, `index.html` script tag, smoke-test block 9. D5 answered (synth + `sinistral.settings.v1`). `node scripts/smoke-test.js` PASS. Captured corrections: the battle event dispatcher lives in `main.js`, not `battleUI.js`; a `?v=` bump is now **23 spots + the `version-tag` span**. Still open: `v0.6.1` has not been verified on a real phone. **Next: E3 (needs D2 + D6).**
- **2026-12-16 (later)** — **E2 shipped** as `v0.6.2-alpha.001` (uncommitted). D7 answered: Alefia = the world, Tutorial Island = its subcontinent; pill shows "Tutorial Island" only. Added `src/data/lore.js` + 5 smoke asserts, generic `region` line in the arrival log, relabelled Map modal + Dev Tools teleport. `node scripts/smoke-test.js` PASS. Correction captured: a bump is 22 `?v=` spots **+** the `version-tag` span (23 edit spots). Next: E1 (needs D5) or E3 (needs D2 + D6).

- **2026-12-16** — Roadmap dump captured. Ideas: sound effects · skill trees · core gameplay loop (roguelike elements, capture monsters, recruit team members, hardcore mode, infinite death) · randomization (Tutorial Island static, test via north edge) · rename to "Tutorial Island" · Campaign & Endgame concept · Lufia-style Ancient Cave competitive mode · noumena/phenomena lore base. `v0.6.1` phone pass finished in working tree, uncommitted, untested on device. Roadmap file created; no code touched.
- **2026-12-16 (dump #2 → roadmap rewrite, docs only)** — 7 new epics added (E9 item catalog, E10a leader/avatar, E10b creator, E11 gear on sprites, E12 wiki+manual, E13 skill trees ⛔, E14 portraits) and `meta.mode` folded into E3 (which now also blocks E10b). Decisions: D1 ✅ (E8 keeps `v0.7.0`), D9 ✅ (Kael = the campaign avatar), D15 ✅ (Character 1 = leader = `activeIds[0]`, campaign-locked, endgame-swappable, stored as `leaderId` + `leaderLocked`), new D16–D18 (run persistence / skill-tree shape / wiki surface). Train chosen: **base mechanics first** — `v0.6.4` E10a+E9 → `v0.6.5` E11 → `v0.7.0` E8 → `v0.7.x` E3 → `v0.8.0` E4/E5 → E10b → E13 → E14+E12 last. No code touched, no version bump.

