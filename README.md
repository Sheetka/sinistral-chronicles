# Sinistral Chronicles — Prototype (`v0.7.0-alpha.001`)

A dark gothic fantasy 2.5D tile-grid JRPG Overworld & Instance explorer paired with a rear-view turn-based battle system featuring Darkest Dungeon–inspired combat poses, magic visuals, hit impact, and a companion-monster (catch & raise) system.

## Versioning Convention

Releases use semantic pre-release tags with 3-digit build codes (`v<major>.<minor>.<patch>-<alpha|beta>.<NNN>`):
- `v0.1.0-alpha.001` — Battle system baseline, environment setup, and smoke tests
- `v0.2.0-alpha.001` — 2.5D Diorama depth pass + flat Debug View
- `v0.3.0-alpha.001` — SNES tile-grid Overworld (multi-tile portals & wild areas), grid-based Instances, 4-directional sprites, clean Main Top Bar, Global Bag, and separated Dev Tools
- `v0.3.1-alpha.001` — Kael roster, tap/click tile navigation, diagonal battle anchor, and standalone HTML build
- `v0.3.2-alpha.001` — Prominent Combat FLEE command and `canFlee` hook
- `v0.4.0-alpha.001` — Gothic Dark Fantasy overhaul: tilt-ready high-angle 2.5D `Camera25D` foundation, blended mountain ranges & underwater cliff drop-offs, upgraded gothic landmarks & mist/rain weather, village-only party snake, high-res non-anime sprites & scary undead monsters, Darkest Dungeon combat attack/magic animations with hit-stop & critical screen flinch, and forged-iron gothic Menubar
- `v0.5.0-alpha.001` — **Wayay & the Companion Rift**: starter companion Wayay (dual-element Water/Phantom) as the 5th hero-side battle unit, ★ Catch battle command with tension-first odds, 12-slot monster stable, back-view sprites for every monster, cosmetic floating Wayay follower (Overworld + Villages), dedicated Monsters modal (`N`) with companion/stable/bestiary, Easy Catch dev toggle, and `docs/ADDING_MONSTERS.md`
- `v0.6.0-alpha.001` — Companion monsters, instances, combat VFX and cross-release save/load
- `v0.6.1-alpha.001` — **Phone layout & touch pass**: compact one-row world bar with a slide-out ☰ nav drawer, wider phone camera zoom (`1.35` instead of `1.85`), landscape fit-to-viewport for world & battle, vertical centering in portrait, and a tap-vs-drag guard so swipes never walk the party
- `v0.6.2-alpha.001` — **Tutorial Island naming pass**: the island you play on is now **Tutorial Island**, a subcontinent of **Alefia** (the wider world); new `src/data/lore.js` glossary defines Alefia, Tutorial Island, the Noumena and the Phenomena
- `v0.6.3-alpha.001` — **Audio / SFX (E1)**: zero-asset WebAudio synthesis (`src/engine/sfx.js`) — 18 synthesized one-shots for battle hits, crits, heals, catch/recruit, victory/defeat, footsteps, encounters and UI ticks; unlocked on the first gesture; mute + volume in Dev Tools persisted under `sinistral.settings.v1` (survives version wipes)
- `v0.6.4-alpha.001` — **Leader & avatar model (E10a) + item catalog (E9)**: Character 1 = leader = `activeIds[0]` (`leaderId` / `leaderLocked`; campaign locked to Kael) with a "★ Leader" badge in the Party modal, `src/engine/avatar.js` (`getHeroTemplate` / `getHeroVisual` / `createAvatar`), `src/data/characterParts.js` (body · skin · hair · cloak · armor · accent · archetype tables — 6 archetypes mirroring the lore heroes), authoritative archetypes + per-avatar skin colors in the sprite layer, a top-level `meta` save block plus a Dev Tools **Game Mode** switch (the campaign party goes into a save drawer, a fresh endgame party with one randomly generated Character 1 starts, switching back restores it exactly), and `src/data/itemCatalog.js` as a read-only catalog over gear + items
- `v0.6.5-alpha.001` — **Gear visible on sprites (E11)**: new `src/render/gearLayers.js` draws the **equipped** gear on the hero — 9 per-item weapon silhouettes (sword · greatsword · dagger · rod · bow · spear · halberd · censer · katana) that replace the archetype weapon, 4 armor torso overlays (plate · robe · vest · mail) and 4 accessory emblems (harp · ring · crest · sigil) — on both the 32×40 overworld sprite (all four facings) and the 44×52 battle sprite (idle / attack / cast); `Avatar.getHeroVisual(hero, partyState)` resolves gear instance uids through the party inventory onto the palette and `paletteHash` keys on gear so the sprite cache refreshes the moment you equip or unequip
- `v0.6.6-alpha.001` — **Companion auto-battle + intent preview (E15)**: the Companion (the 5th-slot party member; a wild species is still a *monster*) now **acts on its own** — its turn gets its own `companion_turn` phase and resolves automatically 460 ms after it comes up, so you never pick its command. A single **`NEXT · <move> → <target>`** pill on its unit card telegraphs the action it committed to at **round start** (it only re-plans if that plan became unusable, e.g. the target died). A **pre-battle stance** saved on the companion decides the plan: **Aggressive** (strongest affordable attack, area moves only vs 2+ foes), **Guard** (heals itself ≤60% HP, Defends ≤40%, self-buffs when healthy, never attacks) or **Support** (heals/buffs the party first, attacks only when nobody needs help) — picked in **Monsters (`N`) → Active Companion** and locked while a battle runs
- `v0.7.0-alpha.001` — **Alefia's Bounty — Life Skills & Idle Gathering (E8)**: the Skills modal (`K`) is live. Three life skills — **Woodcutting · Mining · Fishing** (cap 10, `xpToNext = 50 + level*25`, yield `1 + floor(level/4)`) — train by interacting with **nodes in the instances**: `O` **Oak Tree** (3.0 s · 10 XP · `oak_log` + 10 % `amber_resin`), `C` **Copper Vein** (3.5 s · 14 XP · `copper_ore` + 10 % `rough_gem`), `X` **Sinistral Crystal Vein** (3.5 s · 25 XP · `sinistral_crystal`, 3 in Sinistral Peak) and `F` **Fishing Spot** (4.0 s · 12 XP · `river_trout` + 12 % `pale_carp`, river ripples in Elcid Village + the Whispering Woods bridge). One interact starts a **continuous cycle** that repeats until you move, interact elsewhere, enter a battle/portal or press **Stop** (new top-bar pill next to the location crest, click = Stop) — a modal only pauses it. Nodes never deplete and every active hero earns the same XP. Every harvest rolls the party bag (shared) — new `category: "resource"` items in `src/data/items.js`. **Offline idle**: closing the tab keeps producing at **25 % of the rate for up to 8 h**; the yield + XP is paid out (and logged) on the next boot, and the session resumes only if the hero still stands next to that node. State lives in the top-level `meta` (`meta.lifeSkills` per hero, `meta.gathering`), **`SAVE_SCHEMA` 1 → 2** with **`SAVE_POLICY = "reset-on-schema-change"`** (the v0.6.6 save is wiped once; from now on tag bumps keep saves). New `src/data/lifeSkills.js`, `src/engine/lifeSkills.js`, `src/ui/skillsUI.js`; the node art is redrawn (oak tree, copper-flecked boulder, crystal spire, water ripples)

## How to Play

Open `index.html` directly in any modern browser (Chrome, Edge, Firefox). No installation or local server is required.

- **Tutorial Island (Overworld):** Strict 4-directional tile-by-tile movement (`WASD` / `Arrow Keys` or click any tile) with single-file party followers. Walk across **Tall Grass**, **Dark Woods**, or **Highland Pass** wild areas for random manual battles, or step onto multi-tile landmarks (**Elcid Village**, **Whispering Woods**, **Sinistral Peak**) to enter Instances.
- **Instances (Village, Overworld Instance, Dungeon):** Crisp tile-grid local areas featuring wooden bridges, rivers, buildings, NPCs (`E` to talk / rest at Elcid Inn), and visible 2D monsters walking tile-by-tile on the grid with **front, back, and side** sprites.
- **Main Top Bar & Separate Combat UI:**
  - Outside combat, the screen stays ultra-clean SNES style: **Main Top Bar** (`Bag [B]`, `Party [P]`, `Monsters [N]`, `Skills [K]`, `Map [M]`, plus visibly separated `Dev` tools with version number underneath) + Tile-Grid Canvas + slim bottom status strip.
  - During manual combat, the Main Bar auto-collapses into a protruding top handle (**hover** or press **`Tab`** to expand it anytime for Bag, Read-Only Party inspection, Flee, or Dev Tools).
- **Battle System (2.5D Diorama + Debug View):** Lufia II rear-view combat with Gear-linked IP skills, elemental weaknesses, statuses, soft background DOF, drifting light rays, subtle parallax sway, and blurred foreground foliage — toggle clean flat **Debug View** via `V` or **Dev Tools**.

## Project Structure (Engine-Agnostic Core)

- `src/version.js` — Semantic pre-release version metadata (`RPG.VERSION`).
- `src/data/` — Pure data tables (`elements.js`, `statuses.js`, `skills.js`, `gear.js`, `items.js`, `lifeSkills.js`, `itemCatalog.js`, `heroes.js`, `characterParts.js`, `monsters.js`, `enemies.js`, `worldMaps.js`, `lore.js`).
- `src/engine/` — Pure JS combat math (`formulas.js`), hero templates & avatar visuals (`avatar.js`), party/gear/Global Bag (`party.js`), life-skill curves/harvest/offline math (`lifeSkills.js`), turn-based combat (`battleEngine.js`), strict 4-directional tile-grid world/instance simulation (`worldEngine.js`), save handling (`saveManager.js`), and zero-asset WebAudio sound effects (`sfx.js`).
- `src/render/` — 4-directional pixel sprite bank (`sprites.js`), SNES tile-grid Overworld & Instance renderer (`worldCanvas.js`), and 2.5D Diorama + Debug View battle renderer (`battleCanvas.js`).
- `src/ui/` — Unified Main Bar, hover-expand combat menu, centered overlay modals (Bag, Party, Monsters, Skills, Map, Dev Tools), the Life Skills modal body (`skillsUI.js`), and Combat HUD (`battleUI.js`).
- `scripts/smoke-test.js` — Zero-dependency Node.js smoke test suite.
- `docs/ADDING_MONSTERS.md` — Authoring SOP / definition-of-done checklist for new companion monsters.

## Companion Monsters

- **Wayay** (starter, dual-element Water / Phantom) always fills the 5th battle slot and fights as a hero-side unit from its back-view sprite.
- The Companion **battles on its own** in the stance you picked (Aggressive · Guard · Support, saved per companion). Its unit card shows `NEXT · …`: the action it committed to at round start.
- During battle, any **hero** can use the **★ Catch** command (`C`) on a weakened wild monster. Odds are tension-first: low at full HP, higher when the target is damaged, Stunned or Poisoned (hard cap 95%). Bosses cannot be caught.
- Caught monsters join the stable at Lv 1 and level on their own EXP stream. Open **Monsters (`N`)** to inspect, swap the companion, or view the bestiary (`???` until discovered).
- **Dev Tools** has an Easy Catch toggle (session only) that makes every catch succeed.

## Life Skills & Idle Gathering

- Walk next to a node in an instance and interact (`E`, or tap the node): **`O` Oak Tree** (Woodcutting), **`C` Copper Vein** and **`X` Sinistral Crystal Vein** (Mining), **`F` Fishing Spot** (Fishing — the ripples in Elcid's river and beside the Whispering Woods bridge).
- The cycle repeats on its own (3.0 s · 3.5 s · 3.5 s · 4.0 s) and keeps producing until you **move away, interact elsewhere, enter a battle/portal, or press Stop** (the new top-bar pill next to the location crest is clickable, and so is the Stop button in the modal). An open modal pauses the timer — it never cancels it.
- Every harvest puts the resources into the **Global Bag** (`B`) and awards the same XP to **all four active heroes**. Levels go to 10; the harvest yield grows at Lv 4 and Lv 8.
- **Offline:** close the tab while gathering and the node keeps working at 25 % of the rate for up to 8 hours. The next time you load the save the yield and XP are granted (and logged), and the session resumes only if your hero still stands next to that node.
- **Skills modal (`K`):** hero tabs, a card per skill (level, XP bar, yield, where to gather), the live session line with Stop, plus a Dev Tools row to grant XP / bump a level.
- **Dev-only note:** the save policy is now `reset-on-schema-change` (schema 2) — the v0.6.6 save is reset once at `v0.7.0`, and later version bumps keep your progress. A save from an older schema is wiped on boot.

## Audio

- All sound effects are **synthesized at runtime with WebAudio** (`src/engine/sfx.js`) — no audio files, so the game still opens straight from `file://`.
- Sound starts on your first tap / key press (browser autoplay policy). **Dev Tools** has a Sound ON/MUTED toggle, a volume slider and a Test Sound button; both settings persist in `localStorage` under `sinistral.settings.v1`, so they survive version bumps that reset the save.
