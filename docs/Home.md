# Sinistral Chronicles — Vault Home

*Obsidian vault for Sinistral Chronicles docs · tags: `home`, `index`*

Welcome. This vault holds starter notes shared by Dev 1 (code/UI/lore) and Dev 2 (3D/art/audio) so agents and the human developer share one source of truth. Nothing here is gameplay content — all references live in code (`src/`), bibles (`docs/` bible files), and `docs/QUEUE.md`.

---

## Starter notes

- [[Art-Style]] — dark-fantasy gothic visual direction (Darkest Dungeon 2 vibe): ink outlines, cel-painterly shading, brass accents, proportions, material & lighting rules.
- [[Tech-Budgets]] — polycount targets per asset class, LOD ratios 1.0/0.5/0.25 (matches `scripts/blender_postprocess.py`), texture sizes, scale/origin conventions, pipeline scripts.
- [[Catalog-Characters]] — hero models/busts, NPC bust plates (13 plates), monster models (3D only), critter models.
- [[Catalog-Props]] — prop models, building set v2, battle midground silhouettes (`bg_*`), gates, signs/banners.

## Lane tags (used in `docs/QUEUE.md` and ticket headers)

| Tag | Owner | Lane |
|---|---|---|
| `[code]` | Dev 1 (`main`) | code/UI/lore, runs `bump-version.js` |
| `[lore]` | Dev 1 (`main`) | lore content |
| `[combat]` | Dev 1 (`main`) | combat/balance |
| `[bosses]` | Dev 1 (`main`) | boss encounters |
| `[3d-blender]` | Dev 2 (`dev2-media`) | Blender models → embedded `.js` |
| `[asset-creation]` | Dev 2 (`dev2-media`) | ComfyUI backdrops / surfaces / busts / icons |
| `[sound-creation]` | Dev 2 (`dev2-media`) | Soundbox SFX/BGM (currently paused — audio lane cancelled) |

> Never bump `SAVE_SCHEMA` without a recorded decision; it stays at **4** (`reset-on-schema-change`).

## Related repos & paths

- Main workspace: `c:\Users\patri\sinistral-chronicles` (`main`)
- Dev 2 workspace: `c:\Users\patri\sinistral-chronicles-dev2` (`dev2-media`)
- Tickets (top-level only, never `archive\`): `G:\My Drive\Tickets\` — named `T####`, `B####` or `F####`
- Media pipeline: `media-autopilot/` (ComfyUI `worker.js`, Soundbox `sound-worker.js`); never run both at once.

## Progress

Regenerated each activity: `node scripts/gen-progress.js` → `tools/progress/progress.txt` + `tools/progress/progress.html` (`Progress.bat` opens it).

## Where to read next

- `docs/AI_CHEATSHEET.md` — module paths & coding conventions
- `docs/QUEUE.md` — nightrun queue (ready `▶` rows top-down)
- `.clinerules/01-core.md`, `.clinerules/02-3d-art-audio.md` — lane rules & contracts