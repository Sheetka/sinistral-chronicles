# Sinistral Chronicles — Prototype (`v0.6.6-alpha.001`)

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
- `src/data/` — Pure data tables (`elements.js`, `statuses.js`, `skills.js`, `gear.js`, `items.js`, `itemCatalog.js`, `heroes.js`, `characterParts.js`, `monsters.js`, `enemies.js`, `worldMaps.js`, `lore.js`).
- `src/engine/` — Pure JS combat math (`formulas.js`), hero templates & avatar visuals (`avatar.js`), party/gear/Global Bag (`party.js`), turn-based combat (`battleEngine.js`), strict 4-directional tile-grid world/instance simulation (`worldEngine.js`), save handling (`saveManager.js`), and zero-asset WebAudio sound effects (`sfx.js`).
- `src/render/` — 4-directional pixel sprite bank (`sprites.js`), SNES tile-grid Overworld & Instance renderer (`worldCanvas.js`), and 2.5D Diorama + Debug View battle renderer (`battleCanvas.js`).
- `src/ui/` — Unified Main Bar, hover-expand combat menu, centered overlay modals (Bag, Party, Monsters, Skills, Map, Dev Tools), and Combat HUD (`battleUI.js`).
- `scripts/smoke-test.js` — Zero-dependency Node.js smoke test suite.
- `docs/ADDING_MONSTERS.md` — Authoring SOP / definition-of-done checklist for new companion monsters.

## Companion Monsters

- **Wayay** (starter, dual-element Water / Phantom) always fills the 5th battle slot and fights as a hero-side unit from its back-view sprite.
- The Companion **battles on its own** in the stance you picked (Aggressive · Guard · Support, saved per companion). Its unit card shows `NEXT · …`: the action it committed to at round start.
- During battle, any **hero** can use the **★ Catch** command (`C`) on a weakened wild monster. Odds are tension-first: low at full HP, higher when the target is damaged, Stunned or Poisoned (hard cap 95%). Bosses cannot be caught.
- Caught monsters join the stable at Lv 1 and level on their own EXP stream. Open **Monsters (`N`)** to inspect, swap the companion, or view the bestiary (`???` until discovered).
- **Dev Tools** has an Easy Catch toggle (session only) that makes every catch succeed.

## Audio

- All sound effects are **synthesized at runtime with WebAudio** (`src/engine/sfx.js`) — no audio files, so the game still opens straight from `file://`.
- Sound starts on your first tap / key press (browser autoplay policy). **Dev Tools** has a Sound ON/MUTED toggle, a volume slider and a Test Sound button; both settings persist in `localStorage` under `sinistral.settings.v1`, so they survive version bumps that reset the save.
