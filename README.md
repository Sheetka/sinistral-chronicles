# Sinistral Chronicles — Prototype (`v0.2.0-alpha.001`)

A 2.5D diorama turn-based JRPG prototype inspired by *Lufia II: Rise of the Sinistrals* with a Pokémon-style recruitable hero roster (up to 4 active heroes in battle) and a walkable overworld clearing.

## Versioning Convention

Releases use semantic pre-release tags with 3-digit build/patch codes (`v<major>.<minor>.<patch>-<alpha|beta>.<NNN>`):
- `v0.1.0-alpha.001` — Battle system baseline, environment setup, and smoke tests
- `v0.2.0-alpha.001` — 2.5D Diorama depth pass + flat Debug View, mid-battle hero recruitment, and walkable Whispering Clearing overworld

## How to Play

Open `index.html` directly in any modern browser (Chrome, Edge, Firefox). No installation or local server is required.

- **Walkable Overworld Clearing:** Explore the *Whispering Clearing* using `WASD` / `Arrow Keys` or click-to-walk. Rest at the **Campfire** (`E` or click) to restore HP/MP, inspect the **Ancient Waystone**, and approach roaming enemy patrols to transition straight into battle.
- **2.5D Diorama & Debug View (`V`):** Toggle between the **2.5D Diorama** depth pass (soft background depth-of-field, drifting light rays, subtle parallax camera sway, blurred foreground leaves/stones) and the clean, flat **Debug View** (hitboxes, collision bounds, patrol radii, and live telemetry).
- **Mid-Battle Hero Recruitment (`5`):** Wandering heroes (**Lexis**, **Rhea**, **Kael**) appear alongside enemy patrols. Weaken their HP, inflict Stun/Poison, or charge `>=50%` IP for IP Resonance to boost your Recruit odds and add them (with their signature IP gear) to your roster.
- **Gear-Linked IP Skills:** Taking damage, defending, and hitting weaknesses charges each hero's **IP Gauge (0–100%)**. Every Weapon, Armor, and Accessory grants a specific IP Skill. Open **Party & Gear** (`P`) to swap active heroes and gear loadouts.
- **Elements & Statuses:** Exploit Fire, Ice, Lightning, and Holy weaknesses (`1.5x` damage + bonus IP), avoid Resistances (`0.5x`), and manage Poison, Stun, ATK Up, and DEF Up.

## Project Structure (Engine-Agnostic Core)

The codebase separates game data, battle/overworld rules, and visuals so the exact same rules can later port cleanly into Godot HD-2D:

- `src/version.js` — Centralized semantic pre-release version metadata (`RPG.VERSION`).
- `src/data/` — Pure data tables for elements, status effects, spells/IP skills, gear, starter & recruitable heroes, and enemies/encounters.
- `src/engine/` — Pure JavaScript combat & recruitment math (`formulas.js`), party/leveling/recruitment state (`party.js`), turn-based battle state machine (`battleEngine.js`), and walkable overworld simulation (`overworld.js`) with zero DOM or Canvas dependencies.
- `src/render/` — Swappable pixel sprites (`sprites.js`), Lufia II rear-view 2.5D Diorama + flat Debug View battle renderer (`battleCanvas.js`), and overworld clearing renderer with JRPG battle transitions (`overworldCanvas.js`). To swap any placeholder sprite for custom PNG art, add its path to `RPG.Render.SPRITE_OVERRIDES`.
- `src/ui/` — Unified Overworld & Battle HUD, command menus, mid-battle recruitment prompts, victory/level-up screen, and Party & Gear modal (`battleUI.js`).
- `scripts/smoke-test.js` — Zero-dependency Node.js smoke test covering data, combat, recruitment, and overworld simulation.
