# Sinistral Chronicles — Battle System Prototype

A 2D turn-based JRPG battle prototype inspired by *Lufia II: Rise of the Sinistrals* with a Pokémon-style recruitable hero roster (up to 4 active heroes in battle).

## How to Play

Open `index.html` directly in any modern browser (Chrome, Edge, Firefox). No installation or local server is required.

- **Click** enemies or UI buttons directly, or use keyboard shortcuts (`1`–`4` for commands, `Left`/`Right` + `Enter` to target, `Esc` to cancel).
- **Gear-linked IP Skills:** Taking damage (and defending/hitting weaknesses) charges each hero's **IP Gauge (0–100%)**. Every equipped Weapon, Armor, and Accessory grants a specific IP Skill. Open **Party & Gear** to swap items between heroes and change their IP loadouts.
- **Party Roster:** Swap up to 4 active heroes from the 6-hero starter roster in **Party & Gear**. Reserve heroes earn 50% EXP from battles.
- **Elements & Statuses:** Exploit Fire, Ice, Lightning, and Holy weaknesses (`1.5x` damage + bonus IP), avoid Resistances (`0.5x`), and manage Poison, Stun, ATK Up, and DEF Up.

## Project Structure (Engine-Agnostic Core)

The codebase separates game data, battle rules, and visuals so you can easily redesign the art later or port the exact same rules to Godot or another engine:

- `src/data/` — Pure data tables for elements, status effects, spells/IP skills, gear, heroes, and enemies.
- `src/engine/` — Pure JavaScript combat math (`formulas.js`), party/leveling/equipment state (`party.js`), and turn-based state machine (`battleEngine.js`) with zero DOM or Canvas dependencies.
- `src/render/` — Swappable placeholder sprites (`sprites.js`) and the Lufia II rear-view HTML5 Canvas renderer (`battleCanvas.js`). To swap any placeholder sprite for custom PNG art, add its path to `RPG.Render.SPRITE_OVERRIDES`.
- `src/ui/` — Tactical HUD, command menus, victory/level-up screen, and Party & Gear modal (`battleUI.js`).
