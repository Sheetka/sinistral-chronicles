# .clinerules/02-3d-art-audio.md — Toggle ON for art / 3D / SFX sessions

## Local HTTP APIs
- **Soundbox:** `http://127.0.0.1:17494` (`POST /api/generate`).
- **ComfyUI:** `http://127.0.0.1:8188` (`POST /prompt`).

## 3D Pipeline (D126–D148)
- Author meshes via Blender Python scripts in `scripts/blender/*.py` → `.glb` → embedded `.js` (`node scripts/convert-3d-model.js`). One universal hero rig, sockets exactly `hand_r`, `hand_l`, `spine`, `head`, `hip`; clip names `idle`, `walk`, `attack`, `cast`, `hit`. 1 tile = 1 unit, origin at feet, +Y up.
- Weapon-family gear meshes parented to sockets with armour/accessory tint from data (D127).
- Style sheet first (D89) before wiring visual changes.

## Battle Textures
- Ship as embedded base64 classic scripts (`node scripts/embed-textures.js`) under `assets/textures/<name>.js` (D156 route). Never a `<script>` tag in `index.html`, never `fetch()`.

## Art/SFX Ownership
- New art specs/prompts go into `docs/ASSET_BIBLE.md`.
- New SFX specs go into `docs/SFX_BIBLE.md` (use existing `sfx.js` synth fallback until files land).
- Never generate or edit PNGs under `assets/sprites/**`.

## Headless trace & verification
- Every new UI interaction ships with smoke-test asserts proving the effect (e.g., vendor event returns from `setTileWalkTarget`), not just that a function exists.
- World events go through `GameApp.handleWorldEvent()` in `main.js`, never a second handler.

## F5 checklist rule
- Prepend build block to top of `builds` in `docs/f5-latest.js` (newest row first, never renumber IDs, never rewrite `docs/f5-checklist.html`).
