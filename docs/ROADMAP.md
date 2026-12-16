# Sinistral Chronicles — Roadmap

_Living doc. Shipped tag: `v0.6.6-alpha.001` — E15, committed as `1fd896e` (2026-12-16, not pushed). Git `HEAD`: `1fd896e` + a docs-only follow-up; next code commit = E8 (`v0.7.0`)._

**Next session:** E8 — Life Skills (`v0.7.0`; answer **D6** first, and **D28** for whether E18 lands before it). **After that:** E3 spine (`v0.7.x`), then **E19 — Sound design pass** (`v0.7.1` S1 `sfx.js` v2 → `v0.7.2` S2 `music.js` + `assets/audio/`; **D29 answered** = hybrid, D30–D32 open). **Dump #4 backlog (unplaced):** E16 lore · E17 style · E18 interactables — answer D24–D28.

## How to use this file in a new chat

Paste this as the first message:

> "Read `docs/ROADMAP.md`. Show me what's shipped, what's unblocked, and recommend the next task. Kick-off first: verify the header facts against the repo, go through every topic, say where you need more context or have a tip, and ask me your questions before starting — I'll be in Plan mode."

Rules for the assistant:

- **Epics are the unit of work.** Never start an epic whose **Depends on** is not ✅.
- One epic per task; split M/L epics into _data → engine → UI_ tasks.
- **New code goes in NEW small files.** Treat `src/render/worldCanvas.js` (2158 lines), `src/render/battleCanvas.js` (1809), `src/ui/battleUI.js` (1686) and `src/render/sprites.js` (1064) as read-only unless the epic is explicitly visual. New UI goes in `src/ui/<name>UI.js`.
- New modules must be added to `scripts/smoke-test.js` `coreScripts` (line 38) and get 1–2 asserts.
- A version bump = **27 `?v=` spots** (26 scripts + `styles.css`) **+ the visible `<span id="version-tag">`** in `index.html` + `src/version.js` + a `README.md` log line — do them as **one edit pass** at the end of an epic. Every bump wipes `localStorage` (`SAVE_POLICY = "reset-on-any-version"`).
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
- ✅ `v0.6.4-alpha.001` — **E10a (leader + avatar model) + E9 (item catalog)**: `characterParts.js` + `avatar.js` (new), leader durability (`leaderId`/`leaderLocked`), top-level `meta` save block + Dev Tools Game Mode switch, authoritative archetypes/skins in `sprites.js`, `itemCatalog.js` view over GEAR + ITEMS, smoke test PASS. Committed as `48685df` and pushed (`8bf2d78..48685df`).
- ✅ `v0.6.5-alpha.001` — **E11 (gear visible on sprites)**: new `src/render/gearLayers.js` (17 gear descriptors + neutral fallbacks; `drawBattle` / `drawWorld` layer stacks), `Avatar.resolveGearIds` + `getHeroVisual(hero, partyState)` -> `palette.gearWeapon/gearArmor/gearAccessory`, gear in `paletteHash`, archetype weapon gated on equipped weapon, callers `battleEngine.js:32` + `worldCanvas.js:987` pass the party. Smoke test PASS (new block 7j). Committed as `faa72fb` (not pushed yet).
- ✅ `v0.6.6-alpha.001` — **E15 (companion auto-battle + intent preview)**: `advanceTurn` gives the Companion its own `companion_turn` phase (never `player_input`); new MP-based chooser `_chooseCompanionAction(unit)` with 3 stances (`RPG.Data.COMPANION_STANCES`, saved on `companionMonster.stance`), `_planCompanionIntent()` at round start + `getCompanionIntent()` (stable for the round, re-plans only when unusable), one `NEXT · …` pill on the Companion's unit card, stance picker in the Monsters modal, D20 hybrid rename. Smoke test PASS (new block 7k).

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

- **Shipped in `v0.6.2-alpha.001`** (committed in `ab90234`). D7 answered as: **Alefia stays the world**, **Tutorial Island is its subcontinent** — the pill shows "Tutorial Island" only, and Alefia is context in the arrival log, Map modal and README.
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
- **Note (dump #4):** chests are proposed as a shared object built in **E18** (D26) — don't add a second chest system here.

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
- **Note (dump #4):** the tree/ore nodes are proposed as **E18's `objects[]`** layer (D26); if E18 lands first, E8 consumes it instead of adding glyphs. The tree/ore glyph art must be reconciled first (see E18's mismatch note).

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

### E11 — Gear visible on sprites 🧭 ✅ (`v0.6.5-alpha.001`)

- **Idea:** equipped weapon / armor / accessory change the drawn hero instead of being invisible stats.
- **Grounded:** hero draw routines are `sprites.js:96` (world) and `:339` (battle, rear view, weapon block `:423–490`); cache keys `:1015` / `:1042`; `paletteHash` `:996`; `hero_` prefix detection `:1014` / `:1041`; callers `sprites.js:1022` / `:1046`, `battleCanvas.js:1326`, `worldCanvas.js:1810`. `battleEngine.js:40–41` reads `tmpl.spriteKey` / `palette` (instance override ignored) while `worldCanvas.js:985–987` already honours `hero.spriteKey || heroDef.spriteKey` → unify through `getHeroTemplate`.
- **New file:** `src/render/gearLayers.js` (pure layer drawing: weapon → silhouette, armor → torso overlay, accessory → accent).
- **Touches:** `sprites.js` (targeted: signatures `:96` / `:339`, weapon block, cache keys + `paletteHash` — they must include the equipped item ids or the sprite cache goes stale), `battleCanvas.js:1326`, `worldCanvas.js:1810`.
- **Depends on:** E10a (archetype/skin), E9 (`defaultGear`).
- **Open decisions:** none.
- **Shipped (`v0.6.5-alpha.001`):** `src/render/gearLayers.js` (`RPG.Render.GearLayers`: `DESCRIPTORS` for all 17 gear ids — 9 weapon families sword/greatsword/dagger/rod/bow/spear/halberd/censer/katana, 4 armor families plate/robe/vest/mail, 4 accessory emblems harp/ring/crest/sigil — plus neutral per-slot fallbacks; `drawBattle(ctx, palette, {cx, leanY, pose})` and `drawWorld(ctx, palette, {cx, dir, bob})` layer armor → accessory → weapon). `avatar.js` `resolveGearIds` maps `hero.equipment[slot]` (a `g_N` uid) → `partyState.inventory[].gearId`; `getHeroVisual(hero, partyState)` puts `gearWeapon` / `gearArmor` / `gearAccessory` on the palette (no gear = no keys; the one-arg call stays valid). `sprites.js`: gear fields in `paletteHash`, archetype weapon gated on `!palette.gearWeapon` (world down/up + side + battle), `GearLayers.drawWorld` / `.drawBattle` at the end of both build routines. Callers `battleEngine.js:32` + `worldCanvas.js:987` pass `partyState`; `index.html` loads `gearLayers.js` right above `sprites.js`. `battleCanvas.js:1326` / `worldCanvas.js:1810` needed **no** edit — they just forward `unit.palette` / the visual's palette.

### E12 — Generated wiki + user manual 🧭

- **Idea:** `scripts/generate-wiki.js` loads `RPG.Data.*` in the same `vm` sandbox the smoke test uses (`scripts/smoke-test.js:11–35`) and writes `docs/WIKI.md` (elements, statuses, skills, items, gear, heroes, monsters, maps) + `docs/USER_MANUAL.md` (how to play, controls, systems). Node-only, zero deps, no browser/`file://` impact.
- **New files:** `scripts/generate-wiki.js`, `docs/WIKI.md`, `docs/USER_MANUAL.md`.
- **Recurring chore:** re-run the generator whenever `src/data/*` changes — best first run after E9 + E8 so the first publication is complete.
- **Depends on:** — (nothing).
- **Open decisions:** D18.
- **Note (dump #4):** **E16** (lore pass) should land before the first publication (D24).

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
- **Note (dump #4):** **E17**'s `docs/STYLE_GUIDE.md` should land before portraits (D25).
- **Open decisions:** none.

### E15 — Companion auto-battle + intent preview 🧭 ✅ (`v0.6.6-alpha.001`)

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
- **Decisions (all answered 2026-12-16):** **D20 = hybrid rename** (party-member UI says *Companion*; a wild species stays *monster* — "Catch Monster", "Bestiary", the Monsters nav/modal keep their names; `data-*` hooks and element ids untouched) · **D21 = hard auto + pre-battle stance** (`aggressive` / `guard` / `support`) · **D22 = HTML pill on the Companion's unit card only** (no canvas badge, no `styles.css` edit) · **D23 = own bump** (`v0.6.6`).
- **Shipped (`v0.6.6-alpha.001`):**
  - `src/data/monsters.js`: `RPG.Data.COMPANION_STANCES` (3 stances with `id` / `label` / `desc`; first entry = default).
  - `src/engine/party.js`: `normalizeCompanionStance` / `getCompanionStance(monster)` / `setCompanionStance(monster, id)` (unknown or missing → default, never persists junk) + `stance` on every new monster instance. The field rides on `companionMonster`, so it survives `serialize` / `rehydrate` with **no schema change**.
  - `src/engine/battleEngine.js`: companion unit carries `stance`; `advanceTurn` gives it `phase = "companion_turn"` (never `player_input`); `executeTurn(null)` runs `getCompanionIntent()` for a hero-side `isMonster` unit; new block of helpers — `_companionMoves` (MP-affordable attack/heal/buff moves), `_companionAttackMove` (power × hits, area moves only vs 2+ foes), `_companionHealAction`, `_companionBuffAction`, `_chooseCompanionAction` (stance policy), `_intentUsable`, `_planCompanionIntent` (called in `_startNextRound`), `getCompanionIntent` (stable for the round; re-plans only when the plan became unusable — dead target, MP spent). Knobs: `COMPANION_GUARD_HP_PCT = 0.4`, `COMPANION_SUPPORT_HP_PCT = 0.6` at the top of that block.
  - Stance policy: **Aggressive** = strongest affordable attack on the lowest-HP-fraction enemy (plain attack when out of MP) · **Guard** = heal self at ≤60% HP, Defend at ≤40%, self-buff when healthy, otherwise Defend (never attacks) · **Support** = heal the most wounded ally at ≤60% HP (party heals allowed), then buffs, then attacks.
  - `src/main.js`: `_checkAutoTurn` also auto-runs `companion_turn` (460 ms, `_runTurn(null)`), so the Companion never waits for input.
  - `src/ui/battleUI.js`: `_companionIntentPill` → one `NEXT · <move> → <target>` (or `(all foes)` / `(party heal)` / `Defend`) `.status-tag` on the Companion's unit card; `_renderCommandPanel` shows `"<name> — Companion (auto)"` + stance + the same pill while the auto turn resolves; `_companionStanceHtml` → 3-button stance picker (`.mini-pills` + `.toggle-party-btn`, **no CSS edit**) inside the Active Companion card, `disabled` during combat; read-only "Stance …" on the Party modal's 5th-slot card; D20 strings ("5th Slot: Companion", party modal title, Monsters tooltip, Dev Tools "Companion Tuning").
  - Smoke block **7k**: stance defaults/normalization, save round-trip, Aggressive pick + stability within a round, dead-target re-plan, area-move gating vs 1 vs 3 foes, MP-out fallback, Guard (self-buff → Defend at 30% → Defend with buff up), `companion_turn` phase + auto-Defend with no command, Support (buff when nobody hurt → Mending Rain when an ally is at 25%).
  - **Deferred (not in this bump):** a sprite badge above the Companion on the battle canvas (touches `battleCanvas.js`) and the active-turn glow for `companion_turn` in `battleCanvas.js:1314` (still keyed to `player_input`).
- **Open decisions:** none.

### E16 — Lore pass: glossary, canon + an in-world surface 🧭

- **Idea (idea dump #4, 2026-12-16):** "plan a lore update somewhere".
- **Grounded — the glossary exists but is dead data:**
  - `src/data/lore.js` (shipped `v0.6.2`, E2) = `RPG.Data.LORE` with **4 entries only** (`alefia`, `tutorial_island` (`parent: "alefia"`), `noumena`, `phenomena`), each `{ id, name, kind, blurb }` + `getLoreEntry(id)`.
  - **No runtime UI reads it:** grep for `RPG.Data.LORE` / `getLoreEntry` hits only `lore.js` itself (+ the `index.html:180` script tag and the smoke asserts in block 4b). Nothing renders a lore entry today.
  - Lore text that *is* in the game: monster `lore` fields (`src/data/monsters.js:72, 94, 116, 138, 160, 183` — 6 of 7 monsters) shown in the bestiary (`battleUI.js:1248`); NPC `dialogue` (`worldMaps.js:117–147` — Selina, Shop & Innkeeper (`kind: "inn"`), Town Scout; `:178–189` Woods Ranger); the arrival line (`worldEngine.js:46`) and the node preview line (`:488–490`).
  - **Missing:** hero backstories (Kael has none — `heroes.js` has no description field), gear/consumable flavour (`gear.js` `desc` is a stat line), skills, map/site canon (maps carry `name` + `typeLabel` only), any history of Alefia / Sinistral Peak / the Ancient Cave.
- **What a "lore update" can be (D24):**
  - (a) **content only** — more `LORE` entries + `lore` strings on heroes / gear / maps; no UI work;
  - (b) **content + a surface** — a read-only Codex/Lore modal (new `src/ui/loreUI.js`): entry list from `LORE`, one card per row, optionally locked until discovered;
  - (c) **tie-ins only** — the same vocabulary quoted by E15's Companion text, E8's life skills and E12's wiki.
- **Notes:** the cheapest epic in the backlog — data strings + at most one small UI file, no save key, no schema change, no engine edit. It should land **before E12** (otherwise the generated wiki publishes stale lore) and is nice-to-have before E14 if portraits get blurbs. A pure-text pass can ride the same bump as another small epic if the plan says so up front.
- **New file (only for (b)):** `src/ui/loreUI.js`. **Touches:** `src/data/lore.js`, `src/data/heroes.js` / `gear.js` (`lore` keys, data only), `index.html`, `scripts/smoke-test.js`.
- **Depends on:** — (nothing). **Open decisions:** D24.

### E17 — Style bible + phased visual pass 🧭

- **Idea (idea dump #4):** "plan a visual and style update somewhere".
- **Grounded — no style guide exists:** `docs/` holds only `ROADMAP.md` + `ADDING_MONSTERS.md`. The look is spread over 4 large files + 2 new ones: `styles.css` **2348 lines**, `src/render/worldCanvas.js` **2158** (tile grid, 2.5D diorama via `camera.project`, `lights.push` glow, `_drawGothicBuilding3D` `:1598`), `src/render/battleCanvas.js` **1808**, `src/render/sprites.js` **1079**, plus `src/render/gearLayers.js` (E11, 334) and `src/data/characterParts.js` (E10a).
- **Cheap layer — UI theming is already centralised:** the **15 CSS custom properties** at the top of `styles.css` (`--bg #08090c`, `--surface`, `--surface-2`, `--border`, `--brass #c9a25e`, `--text #e7dfd0`, `--muted`, `--accent`, `--hp`, `--mp`, `--ip`, …) drive the HTML UI, so restyling the HUD/modals is a `styles.css`-only job.
- **Expensive layer — canvas art is not centralised:** colours are inline hex per routine (`_drawResourceProp` `worldCanvas.js:1576–1594`; `sprites.js` skin fallback `#d8b499`), themes are string switches (`m.theme === "dungeon"` / `"woods"`; maps declare `theme: "village" | "woods" | "dungeon"`, `worldMaps.js:94, 157, 229`). A tile/lighting restyle means touching the two biggest files in the repo → the token-expensive path.
- **Constraints that stay:** zero external assets (no PNGs except the optional `SPRITE_OVERRIDES` hook in `sprites.js`), `file://` must keep working, no npm.
- **Existing systems a style pass should extend, not bypass:** E10a's part tables (`CHARACTER_PARTS`: body/skin/hair/archetype options) and E11's layer stack (`GearLayers`: armor → accessory → weapon).
- **Proposed shape — 4 phases, one session each, cheap → expensive (D25):**
  1. **`docs/STYLE_GUIDE.md`** (docs only, zero code): palette tokens, sprite scale/canvas rules, layer order, the tile-glyph ↔ art contract (see E18's glyph mismatch), typography and UI spacing.
  2. **UI pass** (`styles.css` only, via the 15 tokens; no JS).
  3. **Sprites pass** (`characterParts.js` + `gearLayers.js` + ranged `sprites.js` edits).
  4. **World/battle canvas pass** (only if 1–3 are not enough; both canvases are >1,000 lines → one session each at most).
- **Notes:** the vaguest of the three dump ideas — the real scope is "define the look, then apply it in layers". Phase 1 is what stops E14 (portraits), E8/E18 (props) and E16 from inventing a second look, so it should land **before E14**. Phases 2–4 are visual work → each needs a user `F5` check.
- **New file:** `docs/STYLE_GUIDE.md`. **Touches (by phase):** `styles.css`; `sprites.js` + `src/data/*`; `worldCanvas.js` + `battleCanvas.js`.
- **Depends on:** — (phase 1 needs nothing; phases 3–4 build on shipped E10a + E11). **Open decisions:** D25.

### E18 — Overworld & village interactables: objects layer (nodes, chests, traps) 🧭

- **Idea (idea dump #4):** interactable entities on the overworld map and in villages — base objects like trees and ore veins, chests you can open, traps on the floor.
- **Already exists — the interaction pipeline (reuse, don't rebuild):**
  - `TileWorldEngine.prototype.interact` (`worldEngine.js:432`) is the single dispatch: portals → NPC in front/adjacent (`:453–482`; `kind: "inn"` restores HP/MP, else `activeDialog = { speaker, text }`) → **resource placeholder `:485–493`** (returns `{ type: "node_preview", label }`) → facing monster = battle (`:495–507`).
  - Tap-to-walk + auto-interact: `pendingInteract` (`:33`, set `:396`) → on arrival auto-face and call `interact()` (`:702–705`). NPC tap path `:297–313`; **resource tap path `:322–341`**.
  - Per-map entity **arrays** are the established data shape: `portals` (`worldMaps.js:54`), `npcs` (`:117`, `:178`, `:250`), `buildings` (`:114`), `monsters` (`:190`). Grids stay one-glyph strings, so a new entity type belongs in an array, not a new glyph.
  - Persisted per-instance state precedent: `defeatedMonstersByInstance` (`worldEngine.js:759` serialize, `:766` restore).
  - Rendering precedent: Y-sorted props — `drawables.push({ sortY, layer: 2, draw })` (`worldCanvas.js:862–876`) → `_drawResourceProp` (`:1556–1596`); a prop can also push a light (`:873–875`).
- **What exists today is only a placeholder:** glyphs `"O"` (engine label **"Oak Tree (Woodcutting)"**) and `"C"` (**"Ore Vein (Mining)"**), `worldEngine.js:488`; blocked at `:121–124`; drawn `worldCanvas.js:862–876`. Placed in `instance_woods` (`worldMaps.js:165–171` — 3 `O` + 2 `C`), `instance_tower` (`:239` — 2 `C`) and **one `O` in Elcid Village** (`:102`, tx 17, ty 1). Interacting says "Life skills & idle gathering arrive in the next patch!" (`worldEngine.js:489`). **None on the overworld** (overworld `isTileWalkable` only blocks `~`, `T`, `^`, `:115–118`).
- **⚠ Mismatch found while grounding (fix in whichever epic lands first):** the engine calls `O` a **tree** and `C` an **ore vein**, but the renderer draws `O` as an **iron/slate ore boulder** (`worldCanvas.js:1557–1578`) and `C` as a **glowing pale-blue crystal spire** (`:1579–1595`, blue light `:873–875`). No glyph draws a tree. Glyph ↔ label ↔ art must be reconciled before nodes produce yields.
- **Genuinely new:** a per-map `objects: [{ id, kind, tx, ty, … }]` array + a generic `interact()` branch + a renderer dispatcher; **chests** (open → loot via `ITEM_CATALOG`; nothing exists today — grep `chest` only hits a hair colour) and **traps** (floor hazards: damage / a status from `statuses.js` / ambush battle; nothing exists).
- **Overlaps — the reason this needs a decision (D26):**
  - **E8 Life Skills** (promised `v0.7.0`, `worldEngine.js:489`) *is* the consumer of trees/ore (XP, timers, yields). If E18 builds the object layer first, E8 plugs into it; if E8 goes first it will grow nodes ad hoc.
  - **E5** already counts **chests** in its score ("score = floors cleared + chests + turns"), so generated floors (E4) want the same chest object.
  - **E3 seeded RNG:** chest loot and trap rolls add new RNG call sites → consume `RPG.Rand` once E3 lands.
  - **D6 / save policy:** persisted opened chests / harvested nodes is a new durable key (same family as `defeatedMonstersByInstance`).
- **Recommended split:** E18 = generic object layer + **chests + traps** (small, own bump); E8 = life skills on top of it; E4/E5 reuse chests. Alternative: fold nodes into E8 and keep E18 for chests/traps only.
- **Touches:** `worldMaps.js` (`objects: []` per map), `worldEngine.js` (`interact()` branch, collision, serialize/restore), `worldCanvas.js` (~40 lines near `:862` / `:1556`), `scripts/smoke-test.js`.
- **Depends on:** — (nothing) for the layer; E9 (shipped) for item ids; E3 only for seeded loot. **Open decisions:** D26, D27.

### E19 — Sound design pass (hybrid audio) 🧭

- **Idea:** replace the E1 placeholder beeps with a real sound-design pass, driven by the external brief *Gothic Visceral JRPG Audio Specification* (Lufia II–inspired structure, modern gothic production; supplied 2026-12-16, lives outside the repo in `~/Downloads/gothic_visceral_jrpg_audio_specification.txt` — **copy it to `docs/AUDIO_SPEC.md` at the start of S1**): layered combat foley per weapon type, gothic UI materials, micro-jingles per event, 4-tier battle music. Structural reference: *Lufia II* pacing — the **audio files themselves stay out of the repo** (copyright) and the brief bans the 16-bit lo-fi tone.
- **What exists today (why it sounds bad):** `src/engine/sfx.js` = 232 lines, 18 recipes, every one a **single oscillator or raw noise burst + one gain envelope** (`hit_physical: square 220→90 Hz, 0.12 s`). No filter, no layers, no reverb, no variations, no pitch jitter, no buses, no BGM. Consumption points: `main.js` `_bindAudioUnlock` / `_runTurn` (`events.forEach` → `Sfx.battleEvent`) / world loop (`Sfx.worldEvent`), `worldEngine._onStepComplete` (`step`), Dev Tools controls in `battleUI.js` (~`:1661`).
- **Split (D29 = hybrid):**
  - **S1 — `src/engine/sfx.js` v2 (`v0.7.1`, zero assets, code only):** bus graph `master → uiBus / combatBus / jingleBus / bgmBus` + a `ConvolverNode` with a synthesized crypt-hall impulse; layered voices (`whoosh` bandpass-swept noise + `metal` inharmonic partials + `thump` 60–150 Hz sine drop); **3–4 variations per recipe + ±4 % pitch/rate jitter**; the brief's sound list (weapon swing / hit-flesh / hit-armor per weapon class, crit finisher, enemy death, bow release, UI cursor · confirm · cancel · error, stone push, mechanism unlock, chest/coffin) with the **18 old names kept as aliases** so `main.js` / `worldEngine.js` / smoke block 9 don't break; weapon-aware mapping from the 9 `gearLayers.js` shapes; `duckBgm()` hook exported for S2.
  - **S2 — `src/engine/music.js` + `assets/audio/` (`v0.7.2`):** `<audio>`-element player (file://-safe), crossfade, per-state track map (overworld · town · tavern · dungeon · cathedral · battle tier 1–4 · victory bed), jingle cues that duck the BGM, `musicVolume` / `musicEnabled` in `sinistral.settings.v1` (survives version wipes), Dev Tools controls, silent no-op in the bare `vm` sandbox. Ducking via `audioEl.volume` ramps — **not** `createMediaElementSource` (can go silent on `file://`). The track map doubles as the **asset manifest**.
  - **S3 — asset production (outside the repo):** generate/collect the `.ogg`s from the manifest, trim clean loop points (no fade-outs), normalise (BGM −14…−16 LUFS, foley/jingles −9…−11 LUFS), drop them into `assets/audio/bgm/` + `assets/audio/jingle/`.
- **Constraints:** `index.html` must keep working from `file://` (`fetch()` / `decodeAudioData` blocked → `<audio>` elements only; `<audio loop>` is *near*-gapless, sample-accurate loops need a decoded buffer); `scripts/build-standalone.js` inlines only CSS + `<script src>` → see **D30**; brief budget 15–25 MB total; `<audio>` Ogg support = **iOS 18.4+** (see **D32**).
- **Touches:** `src/engine/sfx.js` (rewrite), `src/engine/music.js` (new), `src/main.js` (hooks), `src/ui/battleUI.js` (Dev Tools audio section), `index.html` (new script tag + `?v=`), `scripts/build-standalone.js` (per D30), `scripts/smoke-test.js` (block 9 extension + a music block), `assets/audio/` (new).
- **Depends on:** E1 (✅ shipped). **Sequenced after E8** (user decision 2026-12-16 — E8 keeps `v0.7.0`). **Open decisions:** D30, D31, D32.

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
- **D20** — ✅ answered (2026-12-16, E15): **hybrid rename** — the party member is a **Companion** ("5th Slot: Companion", party modal title, Monsters tooltip, Dev Tools "Companion Tuning"); a wild species stays a **monster** ("Catch Monster", "Monsters Caught", "Bestiary", the Monsters nav/modal). Element ids and `data-*` hooks untouched.
- **D21** — ✅ answered (2026-12-16, E15): **hard auto + a pre-battle stance** — `aggressive` / `guard` / `support`, saved on the companion instance (`companionMonster.stance`, default `aggressive`), picked in the Monsters modal (*Active Companion* card), locked during combat. No per-turn override, no manual switch.
- **D22** — ✅ answered (2026-12-16, E15): **one HTML pill on the Companion's unit card only** (`.status-tag`, "NEXT · Splash → Blighted Carrion A") — no canvas badge, no `styles.css` edit. Canvas badge deferred.
- **D23** — ✅ answered (2026-12-16, at the E11 release): **E15 gets its own bump (`v0.6.6`)** — E11 shipped alone as `v0.6.5-alpha.001`, so each epic keeps its own commit + save wipe.
- **D24** — Lore update (E16): content only (`src/data/lore.js` + hero/gear/map `lore` strings), content + a read-only Codex modal, or tie-ins only (E15 / E8 / E12 quote the existing glossary)? And does canon get written now (Kael's backstory, Alefia's history) or stay at the 4-entry glossary?
- **D25** — Visual/style update (E17): docs-first (`docs/STYLE_GUIDE.md`) and then which layer — UI tokens (`styles.css`, cheap), sprites (`characterParts.js` / `gearLayers.js` / `sprites.js`, mid), or the canvas tiles + lighting (`worldCanvas.js` / `battleCanvas.js`, expensive)?
- **D26** — Interactables (E18): build the generic `objects[]` layer + chests + traps as its own epic **before E8**, fold nodes into E8 (so E18 = chests/traps only), or build chests only for the dungeons (E4/E5)?
- **D27** — Interactable state (E18): persist opened chests / harvested nodes (like `defeatedMonstersByInstance`, `worldEngine.js:759`) or per-session only? And do nodes respawn — on re-enter, on a timer, or never?
- **D28** — Train placement for E16–E18: **E18 before E8** (`v0.6.7` then `v0.7.0`)? Style bible before E14? Lore before E12? Or keep all three at the back of the queue?
- **D29** — ✅ answered (2026-12-16, E19): **hybrid audio** — combat/UI SFX stay procedural (zero-asset WebAudio, `src/engine/sfx.js` v2) while **BGM + big jingles ship as real rendered `.ogg` files** played through `<audio>` elements (new `src/engine/music.js`; `fetch()`/`decodeAudioData` is blocked on `file://`, so `<audio>` is the only file-based route). Ripped Lufia II / Forfeit Island audio is **reference only** — not shippable (Neverland / Taito / Natsume, music by Yasunori Shiono; Taito announced *Lufia I & II: The Sinistrals Saga* in Sept 2026) and the brief bans the 16-bit lo-fi tone anyway.
- **D30** — Sound assets in the standalone build (E19): base64-inline the `.ogg`s into the single HTML (+33 % size on a 15–25 MB budget) or ship `dist/assets/audio/` next to the HTML and drop the one-file ideal for the release build?
- **D31** — Source of the rendered audio (E19 S3): an AI generator (Suno / Udio / Stable Audio / ElevenLabs SFX …), CC0 / royalty-free libraries (Freesound CC0, Sonniss, Pixabay, Kevin MacLeod CC-BY), or a commissioned composer?
- **D32** — Audio format (E19): Ogg Vorbis only (caniuse 2026: Chrome/Firefox/Edge ✅, **Safari/iOS 18.4+ only**, 96.7 % global) or Ogg + an `.m4a` fallback chosen with `canPlayType`?

## Recommended order (chosen 2026-12-16: base mechanics first)

Base mechanics first: the two zero-decision foundations (E10a + E9) land in one bump, the visual payoff (E11) follows immediately, then the in-game promise (E8) and the trunk (E3). Art and docs come last.

0. Commit + push `v0.6.1` and verify on the phone (drawer, 1.35 zoom, portrait centering, landscape fit, drag-vs-tap guard, landscape battle canvas).
1. ~~**E2** naming pass~~ ✅ (`v0.6.2`) + ~~**E1** audio~~ ✅ (`v0.6.3`).
2. ~~**`v0.6.4` — E10a + E9**~~ ✅ (base mechanics: Character 1 / leader, avatar plumbing, `meta.mode`, item catalog — one bump, one save wipe).
3. ~~**`v0.6.5` — E11** gear visible on sprites~~ ✅ (the first visible payoff; needs only E10a + E9).
   - ~~**`v0.6.6` — E15** companion auto-battle + intent preview~~ ✅ (small, no schema change, D20–D22 answered).
   - *pending D28:* **`v0.6.7` — E18** objects layer (nodes / chests / traps) before E8, so E8's node promise plugs into it instead of growing glyphs.
   - *next:* **`v0.7.0` — E8** Life Skills (**answers D6 first**). **← next**
   - *after E8:* **`v0.7.1` — E19 S1** `sfx.js` v2 (zero assets) → **`v0.7.2` — E19 S2** `music.js` + `assets/audio/` — **D29 answered (hybrid)**; D30–D32 open; S3 (render the `.ogg`s) happens outside the repo.
4. **`v0.7.0` — E8** Life Skills — keeps the in-game promise (D1 answered); answer D6 here. Pending D26: consumes E18's `objects[]` if E18 lands first.
5. **`v0.7.x` — E3** spine (seeded RNG, `runState`, campaign gate, schema bump) — unblocks E4–E7 + E10b.
6. **`v0.8.0` — E4 → E5** first playable Phenomena (10 floors, seeds, score, personal bests).
7. **E10b** creator → **E6** hardcore / infinite death / loop closure → **E7** leaderboard once D4 is answered → **E13** skill trees once D17 is answered.
8. **Last: E14** portraits + **E12** wiki/manual (regenerate the wiki per release) — with **E17** style bible before E14 (D25) and **E16** lore before E12 (D24).

## Token map (why this order is cheap)

- **Big files — keep out of scope unless visual work is requested:** `src/render/worldCanvas.js` 2158 · `src/render/battleCanvas.js` 1809 · `src/ui/battleUI.js` 1686 · `src/render/sprites.js` 1064 · `src/data/skills.js` 697.
- **Cheap files — fine to read whole:** engine data/helper files (`saveManager.js` 200, `formulas.js` 174, `sfx.js`, `avatar.js`), `src/data/*` (except `skills.js`), `worldMaps.js` 280; **mid-size, read in ranges:** `src/main.js` 554 · `party.js` 723 · `battleEngine.js` 785 · `worldEngine.js` 797.
- **Planned new files:** `src/engine/rng.js`, `src/engine/runState.js`, `src/engine/mapGen.js`, `src/data/caveTables.js`, `src/data/lifeSkills.js`, `src/ui/runUI.js`, `src/ui/skillsUI.js`, `src/render/gearLayers.js`, `src/render/portraits.js`, `src/ui/creatorUI.js`, `src/ui/loreUI.js` (E16, only if D24 picks a surface), `docs/STYLE_GUIDE.md` (E17 phase 1), `scripts/generate-wiki.js` (+ the generated `docs/WIKI.md`, `docs/USER_MANUAL.md`). (Shipped already: `src/engine/sfx.js`, `src/data/lore.js`, `src/data/itemCatalog.js`, `src/data/characterParts.js`, `src/engine/avatar.js`.)
- **Per-epic chores:** new `<script>` tag in `index.html`; entry in `scripts/smoke-test.js` `coreScripts` (line 38); 1–2 asserts; `README.md` log line; `?v=` bump spots (**26** = 25 scripts + `styles.css?v=`, + the `version-tag` span = 27 edit spots) + `src/version.js`.
- **Per-release chore (from E12):** `node scripts/generate-wiki.js` whenever `src/data/*` changes — Node-only, zero deps, no browser/`file://` impact.

## Session log

- **2026-12-16 (idea dump #4 — docs only)** — Three new ideas filed as epics. **E16** lore pass — grounded: `src/data/lore.js` has 4 entries and **nothing reads it** (no UI call site at all), and the only lore text in the game is monster `lore` + NPC `dialogue`. **E17** style bible + phased visual pass — grounded: no style guide in `docs/`; 15 CSS tokens in `styles.css` vs inline hex in `worldCanvas.js` / `sprites.js`; phases 1→4 cheap→expensive. **E18** overworld/village interactables (objects layer: nodes, chests, traps) — grounded: `worldEngine.interact()` `:432` + `pendingInteract` + the per-map `npcs` / `monsters` / `portals` arrays already exist as the pattern; `O`/`C` placeholders exist in 3 maps (incl. one `O` in Elcid Village) and none on the overworld; **no** chest or trap anywhere. **Finding: glyph mismatch** — the engine labels `O` = Oak Tree / `C` = Ore Vein (`worldEngine.js:488`), the renderer draws `O` = ore boulder / `C` = crystal spire (`worldCanvas.js:1557–1595`); no glyph draws a tree. Flagged overlaps: E18 ↔ E8 (nodes), E5 (chests), E3 (seeded loot), D6 (persisted open-state). Open: **D24–D28**. No code touched, no version bump.

- **2026-12-16 (planning — sound design, no code)** — User supplied an external brief (*Gothic Visceral JRPG Audio Specification*, Lufia II–inspired structure, modern gothic production) and asked three questions. (a) **Extract Lufia II / Forfeit Island audio?** Technically yes (`.spc` dumps rendered by `snes_spc`/foobar2000, or VGMTrans → MIDI + SoundFont), **legally no and pointless here**: Neverland / Taito / Natsume, music by Yasunori Shiono, and Taito announced *Lufia I & II: The Sinistrals Saga* in Sept 2026 — reference/study only, never in the repo. (b) **Can the assistant make SFX itself?** Partly: whooshes, steel rings, sub-thumps, organ/harpsichord/bell timbres are feasible procedurally and the brief's *systems* (3-layer melee, 3–4 variations, ±4 % jitter, 4 buses, ducking) are 100 % code — but wet gore foley, choir/brass and full BGM are not, and the assistant cannot audition what it writes. (c) **Another AI?** Yes for BGM + big jingles (Suno / Udio / Stable Audio / AIVA / Soundraw for music; ElevenLabs SFX or CC0 libraries — Freesound CC0, Sonniss, Pixabay — for realistic foley; Meta AudioGen weights are CC-BY-NC). Grounded state: `sfx.js` = 18 single-oscillator beeps, no filters/reverb/layers/buses/BGM; `build-standalone.js` inlines only CSS + JS; caniuse 2026: Ogg in `<audio>` = Chrome/Firefox/Edge ✅, **Safari/iOS 18.4+ only**; `fetch()`/`decodeAudioData` blocked on `file://` → `<audio>` elements are the only file-based route. Filed **E19 — Sound design pass (hybrid: S1 `sfx.js` v2 → S2 `music.js` + assets → S3 render the files outside the repo)**. **D29 answered (hybrid)**; **D30–D32 open**. Sequencing decided: **E8 (`v0.7.0`) stays next**, E19 after it. No code touched, no version bump. **Next: E8 — Life Skills (`v0.7.0`; answer D6 first, and D28 for E18's slot).**

- **2026-12-16 (E15)** — **Shipped as `v0.6.6-alpha.001`, committed as `1fd896e`** (10 files, +477/−58, not pushed). Step 0: E11 committed as `faa72fb` first, so E15 was its own clean diff. **D20** hybrid rename ("Companion" for the party member, "monster" for a wild species), **D21** hard auto + pre-battle stance on the companion instance, **D22** HTML pill on the unit card only. `monsters.js`: `RPG.Data.COMPANION_STANCES` (3 stances, first = default). `party.js`: `normalize/get/setCompanionStance` + `stance` on new instances (rides on `companionMonster` → **no schema change**, old saves fall back to Aggressive). `battleEngine.js`: companion unit carries `stance`; `advanceTurn` gives it `phase = "companion_turn"`; `executeTurn(null)` runs `getCompanionIntent()` for a hero-side `isMonster`; new MP-based chooser block (`_companionMoves` / `_companionAttackMove` / `_companionHealAction` / `_companionBuffAction` / `_chooseCompanionAction` / `_intentUsable` / `_planCompanionIntent` / `getCompanionIntent`), knobs `COMPANION_GUARD_HP_PCT = 0.4`, `COMPANION_SUPPORT_HP_PCT = 0.6`. `main.js`: `_checkAutoTurn` also auto-runs `companion_turn`. `battleUI.js`: `NEXT · <move> → <target>` pill (`_companionIntentPill`), "Companion (auto)" command-panel state, 3-button stance picker (`_companionStanceHtml`, reuses `.mini-pills` + `.toggle-party-btn` → **zero `styles.css` edits**), D20 strings. Bump = **27 `?v=` spots (26 scripts + `styles.css`) + the `version-tag` span = 28 edits** + `src/version.js` + README + this file. `node scripts/smoke-test.js` PASS (new block 7k; UI helpers additionally verified in a stub `vm` sandbox, no DOM). Corrections captured: `_chooseEnemyAction` is gated on `skillChance` (and the companion is built with `skillChance: 0`), so the chooser had to be MP-based and new; `battleCanvas.js:1314` keys the active glow on `player_input`, so the Companion gets no glow and no sprite badge this bump (deferred). `F5`-verified in the browser by the user (stance picker, `NEXT · …` pill, auto-turn panel, D20 strings). **Next: E8 — Life Skills (`v0.7.0`; answer D6 first, and D28 for E18's slot).**

- **2026-12-16 (E11)** — **Shipped as `v0.6.5-alpha.001`** (working tree, uncommitted). Step 0: the `v0.6.4-alpha.001` work (E10a + E9) committed as `48685df` and pushed (`8bf2d78..48685df`). New `src/render/gearLayers.js` (`RPG.Render.GearLayers`: one descriptor per GEAR id — 17 total, 9 weapon families + 4 armor + 4 accessory emblems — plus neutral per-slot fallbacks; `drawBattle` / `drawWorld` layer stacks armor → accessory → weapon; battle weapons follow the idle/attack/cast shifts, world weapons have front/back + side variants). `avatar.js` gained `resolveGearIds(hero, partyState)` (instance uid → inventory `gearId`) and `getHeroVisual(hero, partyState)` now writes `gearWeapon` / `gearArmor` / `gearAccessory` (no gear = no keys; one-arg calls stay valid). `sprites.js`: gear fields in `paletteHash`, archetype weapon gated on `!palette.gearWeapon` (world down/up, world side, battle), `GearLayers.drawWorld` / `.drawBattle` at the end of `buildHeroDirectionalCanvas` / `buildHeroBattleCanvas`. `battleEngine.js:32` + `worldCanvas.js:987` pass `partyState`; `index.html` loads `gearLayers.js` above `sprites.js`. Bump = **27 `?v=` spots (26 scripts + `styles.css`) + the `version-tag` span = 28 edits** + `src/version.js` + README + this file. `node scripts/smoke-test.js` PASS (new block 7j: descriptor coverage, uid → gear id resolution, equip/unequip flip, stub-ctx draw for every gear id on battle + all four world facings). Correction captured: `hero.equipment[slot]` stores a gear **instance uid** (`g_N`), so the palette can only be resolved with the party state in hand — both callers already had it. Not yet `F5`-tested in the browser. **Next: E15 — companion auto-battle + intent preview (answer D20–D22 first; own bump `v0.6.6`).**

- **2026-12-16 (workflow)** — Two standing protocols recorded in `.clinerules` (**New-Chat Kick-off Protocol**) and in this file's *How to use* section (**`[[Sinistral Roadmap update]]` dumps**): new chats start with a roadmap check + Plan-mode confirmation + a topic-by-topic context/tip pass + questions before any edit; idea dumps get grounded in the code, filed as epics/decisions, and questioned — never coded in the same turn.

- **2026-12-16 (workflow — session planning)** — Added **`## Session planning (one chat = one session)`** to this file (a chat = a session; the session starts with a `This session / Done when / Next session / Files` plan line; one epic per session with bundling only when planned; ≤ 2 files over 1,000 lines; mid-session split; hand-off checklist; new-chat triggers; the user decides when the session ends) and a `Next session:` pointer line under the header. `.clinerules` kick-off step 5 now asks for the session plan; tip #1 names the next session. Added **D23** (E15 bundled with E11 or own bump). Still open: **D2, D3, D4, D6, D16, D17, D18, D20, D21, D22, D23** + the `v0.6.1` phone check. Working tree still holds the uncommitted `v0.6.4-alpha.001` (E10a+E9) changes; **Next:** E11 gear-on-sprites (`v0.6.5`), new file `src/render/gearLayers.js`.

- **2026-12-16 (idea dump #3)** — New idea: **Companions act automatically, the UI previews their next action** (+ the monster → "Companion" naming). Filed as **E15** (no new file needed; touches the `battleEngine.js` chooser, `main.js:351 _checkAutoTurn`, `battleUI.js:423` hero cards). Found while grounding it: the Companion is **fully player-commanded today** (`battleEngine.js:259`), the enemy AI hook (`:292–294` / `:702`) + `_checkAutoTurn` make it a small epic, and it costs the player one Catch turn per round. Naming touches the Monsters nav/modal/stable strings (D20). Open: D19–D22. No code touched.

- **2026-12-16 (E10a + E9)** — **Shipped as `v0.6.4-alpha.001`** (uncommitted, one bump). New `src/data/characterParts.js`, `src/engine/avatar.js`, `src/data/itemCatalog.js`; leader durability + `getLeaderId`/`setLeader`/`isLeaderLocked` + `createEndgameParty()` in `party.js`; top-level `meta` block in the save envelope (`saveManager.save`), `gameMeta` + `getGameMode` + `setGameMode` (drawer swap) in `main.js`; `palette.skin`/`archetype`/`body` + `paletteHash` in `sprites.js`; `getHeroVisual` in `worldCanvas.js:985` + `battleEngine.js:30`; ★ Leader badge + locked toggle and a Dev Tools "Game Mode" section in `battleUI.js`; `.leader-badge` CSS. `node scripts/smoke-test.js` PASS (new blocks 7h, 7i, 10). Corrections captured: (a) `heroes.js` palettes have **no** `archetype` field, so `getHeroVisual` has to inject `palette.archetype` from the template or `sprites.js` silently falls back to `inferArchetype`; (b) every renderer lookup like `hero.palette || heroDef.palette` must go through `getHeroVisual`; (c) a bump is now **26 `?v=` spots (25 scripts + `styles.css`) + the `version-tag` span = 27 edits**. **Next: E11 (gear visible on sprites — needs only E10a + E9).**

- **2026-12-16 (E1)** — **Step 0 done**: `v0.6.1` + `v0.6.2` committed as `ab90234` and pushed (`a0d8d65..ab90234`). **E1 shipped** as `v0.6.3-alpha.001` (working tree): new `src/engine/sfx.js`, hooks in `main.js` (`_bindAudioUnlock`, `_runTurn`, world loop) + `worldEngine._onStepComplete`, Dev Tools Audio section in `battleUI.js`, `index.html` script tag, smoke-test block 9. D5 answered (synth + `sinistral.settings.v1`). `node scripts/smoke-test.js` PASS. Captured corrections: the battle event dispatcher lives in `main.js`, not `battleUI.js`; a `?v=` bump is now **23 spots + the `version-tag` span**. Still open: `v0.6.1` has not been verified on a real phone. **Next: E3 (needs D2 + D6).**
- **2026-12-16 (later)** — **E2 shipped** as `v0.6.2-alpha.001` (uncommitted). D7 answered: Alefia = the world, Tutorial Island = its subcontinent; pill shows "Tutorial Island" only. Added `src/data/lore.js` + 5 smoke asserts, generic `region` line in the arrival log, relabelled Map modal + Dev Tools teleport. `node scripts/smoke-test.js` PASS. Correction captured: a bump is 22 `?v=` spots **+** the `version-tag` span (23 edit spots). Next: E1 (needs D5) or E3 (needs D2 + D6).

- **2026-12-16** — Roadmap dump captured. Ideas: sound effects · skill trees · core gameplay loop (roguelike elements, capture monsters, recruit team members, hardcore mode, infinite death) · randomization (Tutorial Island static, test via north edge) · rename to "Tutorial Island" · Campaign & Endgame concept · Lufia-style Ancient Cave competitive mode · noumena/phenomena lore base. `v0.6.1` phone pass finished in working tree, uncommitted, untested on device. Roadmap file created; no code touched.
- **2026-12-16 (dump #2 → roadmap rewrite, docs only)** — 7 new epics added (E9 item catalog, E10a leader/avatar, E10b creator, E11 gear on sprites, E12 wiki+manual, E13 skill trees ⛔, E14 portraits) and `meta.mode` folded into E3 (which now also blocks E10b). Decisions: D1 ✅ (E8 keeps `v0.7.0`), D9 ✅ (Kael = the campaign avatar), D15 ✅ (Character 1 = leader = `activeIds[0]`, campaign-locked, endgame-swappable, stored as `leaderId` + `leaderLocked`), new D16–D18 (run persistence / skill-tree shape / wiki surface). Train chosen: **base mechanics first** — `v0.6.4` E10a+E9 → `v0.6.5` E11 → `v0.7.0` E8 → `v0.7.x` E3 → `v0.8.0` E4/E5 → E10b → E13 → E14+E12 last. No code touched, no version bump.

