# Sinistral Chronicles — Game Overview (Current Truth)

*Updated: 2027-01-01 · Build: `v0.8.167-alpha.002` "Elcid Body Rename" (T0197: `hero_cc0`/`hero_cc0_female` → `body_a`/`body_b`; Elcid NPCs ride the CC0 pair) · Vault home: `[[Home]]` · tags: `overview`, `truth`*

> **Keep this note current:** Whenever a ticket ships a visible feature, asset swap, or structural change, update the affected line here (brief bullet only — details live in `src/`, `docs/QUEUE.md`, and the 5 Bibles).

---

## 1. Tech Stack & Hard Constraints

- **Runtime:** Vanilla JS + classic `<script>` tags loaded directly over `file://` (no bundler, no ES modules, no `fetch()`).
- **3D Renderer:** Three.js `r147` (`src/render3d/`), toon/cel aesthetic with atmospheric fog & lantern `PointLight` pools.
- **Saves:** `SAVE_SCHEMA = 4` (never bump without explicit decision); fields classified as `core` / `frontier` / `instance` (`T0150`).
- **World Coordinates:** Integer tile coordinates only; deterministic seeded generation (`GEN_RULES_VERSION = 1`).
- **Commercial Licensing:** **CC0 / MIT / commercially cleared only** — never `NC` assets or `FLUX`/UltraTex.

---

## 2. Live Core Loop (What Actually Works Today)

- **World & Instances:** Fixed overworld island + `instance_elcid` (walled canal village with arched bridges, boats, lamps), `instance_woods` (Whispering Woods), and `instance_tower` (Sinistral Peak).
- **Turn-Based Battle (`battle3d.js`):** Party vs. enemy formations, 3D cyclorama backdrop + horizon haze, primary stats (`STR`/`DEX`/`INT`) + secondary stats (`crit`, `armour`, `res`, `block`, `dodge`, `parry`), IP resonance (`>=50 IP` recruit bonus), KO `downed` state, Victory reveal + jingle.
- **Items, Bag & Forge:** Global Bag modal (category filters, drag-reorder, right-click menu), Shop, Forge (26 recipes: Bronze T1, Iron T2, Steel T3 plate sets + gear), paper-doll 11-tile equipment board.
- **Progression & UI:** Disciplines (`Labors` life skills + `Scars` talent tree), Journal (includes Bestiary), Companions/Stable manager (12-slot cap), dark-ink & Cinzel/Inter UI (`F0003`), live BGM mute/volume (`B0001`).

---

## 3. Live vs. Queued Assets

| Area | Currently Live | Queued / Next |
|---|---|---|
| **Male Heroes & most Elcid NPCs (`baseBody: "a"`)** | **`body_a`** (renamed from `hero_cc0` in `T0197`; Quaternius CC0 `Male.glb` + `UAL1`/`UAL2`, 65 joints, 14 clips incl. `jog`) — `_spawnNpc` mounts `body_a` for every non-`NPC_FEMALE` villager, with per-NPC identity hair + guard spear/shield (`NPC_IDENTITY`) | `T0182` outfit overlays (peasant/ranger/plate) & `F0036` Bronze/Iron gear; further per-NPC outfit/tint/idle variety queued |
| **Female Heroes & named female NPCs (`baseBody: "b"`)** | **`body_b`** (renamed from `hero_cc0_female` in `T0197`; Quaternius CC0 `Female.glb`, 65 joints, 13 clips) — Elcid NPCs Selina / Sera of the Scales / Sister Cassia / Paracels ride `body_b` via `NPC_FEMALE` | `T0182` outfit overlays & `F0036` gear; further per-NPC outfit/tint/idle variety queued |
| **Armor & Weapons** | Legacy `eq_*` shells + 7 weapon meshes | 24 CC0 `medieval_weapons/` + 4 standalone CC0 Sketchfab armor GLBs (`assets/cc0/sketchfab_armor/`) + `modular_outfits_fantasy/` |
| **Monsters** | 6 `mon_*` (`carrion`, `wraith`, `behemoth`, `sovereign`, `wayay`, `revenant`) | Wire `mon_severed_husk` PBR (`T0176`); optional `dungeon_monsters/` & `easy_enemies/` (`T030`) |
| **Environment & Props** | Procedural/Blender `bld_*`, `prop_*`, `bg_*`, biome trees/plants | CC0-first dressing from `assets/cc0/quaternius/` + dark-gothic lighting (`T0159`) + **bld_* box-projected UVs & tileable surface fallbacks (T0200 code-only; PNG masters from Dev 2 next)** |
| **Audio** | 5 live Ogg BGM tracks (`assets/audio/bgm/`) + `assets/sfx/` | 282 Kenney CC0 SFX ready (`assets/cc0/kenney_audio/`) + Freesound CC0 picks (`B0016` war drum) |

---

## 4. Key Dev & Verification Commands

- `node scripts/smoke-test.js` — full headless test suite (must PASS after `src/` edits)
- `node scripts/validate-art.js` — verifies registered models, embedded byte parity, clip/joint counts, and sprites
- `node scripts/convert-3d-model.js assets/models/<name>.glb` (`--check`) — embeds `.glb` → `.js` for `file://` loading
- `node scripts/bump-version.js <ver> "<label>"` — updates `src/version.js`, `index.html` `?v=` cache-busters, and progress
- `node scripts/gen-progress.js` — regenerates `tools/progress/progress.{html,txt}`
- Blender 5.3 headless: always pass `--factory-startup --background` + forward-slash absolute paths

---

## 5. Vault Navigation

- `[[Home]]` · `[[QUEUE]]` · `[[Catalog-Characters]]` · `[[Catalog-Props]]` · `[[Art-Style]]` · `[[Tech-Budgets]]`
- Bibles: `[[LORE_BIBLE]]` · `[[GENERAL_BIBLE]]` · `[[ASSET_BIBLE]]` · `[[3D_BIBLE]]` · `[[SFX_BIBLE]]`
- Libraries & Approved Galleries: `[[Quaternius-CC0-Library]]` · `[[Bronze-Set-Gallery]]` · `[[Iron-Set-Gallery]]` · `[[3D-Turnaround-Prompts]]`
