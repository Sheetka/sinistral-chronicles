# .clinerules/02-3d-art-audio.md — Toggle ON for art / 3D / SFX sessions

## Local Media APIs & Mutual Exclusion (Hard Rule)
- **ComfyUI:** `http://127.0.0.1:8188` (`POST /prompt`) — trigger `"start asset creation"` runs ComfyUI and halts/pauses Soundbox.
- **Soundbox:** `http://127.0.0.1:17494` (`POST /api/generate`) — trigger `"start audio creation"` runs Soundbox and halts/pauses ComfyUI.
- **Never run ComfyUI and Soundbox simultaneously.** Tag tickets `[asset-creation]` or `[sound-creation]`; mark automated completions `autopilot`.

## Art & Audio Direction
- **Art (Locked Style):** 3D dark-fantasy/gothic (Darkest Dungeon 2 vibe). **No pixel art** for busts/creatures (`sinistral_pixel_art_w...` is deprecated). Combined style: bold heavy black ink outlines, muted cel-painterly shading, fine gritty ink crosshatching, and weathered charcoal wash shadows, cleanly cut out on pure solid white/transparent backgrounds (zero stray background lines) matching `Bust_Hero_01_Kael.png`–`Bust_Hero_06_Astrid.png` and `Boss_Concept_01`–`05`. Busts/creatures: 1024×1024 PNG; IP-Adapter style transfer (`Bust_Hero_01_Kael.png`) where supported.
- **Audio:** Loopable, percussion-first metallic/industrial dark gothic Soundbox prompts (115–130 BPM war drums, scraping chains, ominous string drones, dissonant brass stabs).

## 3D & Texture Pipeline (D126–D156)
- Blender scripts `scripts/blender/*.py` → `.glb` → embedded `.js` (`node scripts/convert-3d-model.js`). Universal hero rig sockets: `hand_r`, `hand_l`, `spine`, `head`, `hip`; clips: `idle`, `walk`, `attack`, `cast`, `hit`; 1 tile = 1 unit, origin at feet, +Y up.
- Weapon-family meshes parented to sockets with data-driven armour/accessory tint (D127). Style sheet first (D89) before wiring visuals.
- Battle textures: embedded base64 classic scripts (`node scripts/embed-textures.js`) under `assets/textures/<name>.js` (never a `<script>` tag in `index.html`, never `fetch()`).

## Ownership & Verification
- New art specs → `docs/ASSET_BIBLE.md`; new SFX specs → `docs/SFX_BIBLE.md` (keep `sfx.js` synth fallback until files land).
- **Auto-fill media queue:** Whenever an epic adds new missing visual assets or SFX, append a `queued` ticket/job entry to `C:\Users\patri\.cline\data\workspaces\chat\media-autopilot\queue.json` (with `autopilot: "eligible"`, `ipadapter: true` for painterly busts/creatures, no pixel art) so the side worker picks it up automatically.
- UI interactions ship with smoke-test asserts proving the effect; all world events route through `GameApp.handleWorldEvent()` in `main.js`.
