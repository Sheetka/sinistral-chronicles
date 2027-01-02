# .clinerules/02-3d-art-audio.md — Always ON (3D, Art & Media)

## CC0-First & Commercial-Safe Pipeline
- **Commercial-safe only:** MIT/CC0 models (`Quaternius`, `Kenney`, `TRELLIS.2`, `Pixal3D`, `SDXL`, `BiRefNet`). Never use non-commercial `FLUX` / UltraTex for shippable assets.
- **Check CC0 libraries before building from scratch:**
  - `assets/cc0/quaternius/` (13 packs: `base_characters/`, `animations/` UAL1, `animations_ual2/` UAL2, `modular_outfits_fantasy/`, `medieval_weapons/`, `medieval_village/`, `fantasy_props/`, `modular_dungeon/`, `nature_pack/`, `stylized_trees/`, `dungeon_monsters/`, `easy_enemies/`, `farm_animals/`).
  - `assets/cc0/sketchfab_armor/` (4 standalone Iron armor GLBs).
  - `assets/cc0/kenney_audio/` (282 CC0 SFX: `rpg_audio/`, `impact_sounds/`, `interface_sounds/`).
  - Inventory: `docs/references/Quaternius-CC0-Library.md`.
- **Audio lane:** Paused/cancelled unless explicitly requested. Prefer Kenney CC0 SFX first; if Soundbox (`http://127.0.0.1:17494`) is explicitly requested, follow `docs/SFX_BIBLE.md` (never run ComfyUI and Soundbox simultaneously).

## Player Rig & Blender 5.3 Rules
- **Canonical player base (`T0185`):** Quaternius CC0 `hero_cc0` (`Male.glb` / `Female.glb`, 65 joints, Y-up, metres, feet at `Y=0`, non-RM `UAL1_Standard.glb` + `UAL2_Standard.glb`). Do **not** revert to MPFB2 `Body A` / `retarget_mixamo.py`.
- **Blender 5.3 path:** `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"` (always `--factory-startup --background`).
- **Blender 5.3 Slotted Actions (CRITICAL):** `act.fcurves` was removed in Blender 5.3 (use `getattr(act, "fcurves", [])`). Every NLA strip **must** set `strip.action_slot = act.slots[0]` (when `act.slots` is non-empty) before glTF export, or clips export as frozen 2-keyframe T-poses.
- **Sockets & export verification:** Create bone-parented sockets (`hand_r`, `hand_l`, `head`) **after** any object cleanup loop. After converting with `node scripts/convert-3d-model.js`, verify via Node that **every clip has `>10` keyframes** and required sockets exist.
- **Armor & gear split:** Bending armor/outfits (`modular_outfits_fantasy/` or fitted Blender meshes) ride `hero_cc0` with baked AO/cavity + subtle grain (no comic ink outlines on `.glb` textures). Rigid 1-bone gear (`helmets`, `weapons`, `shields`) attaches to sockets.

## Monsters, Props, Icons & ComfyUI
- **Monsters are 3D only** (no 2D monster cutouts).
  - Legacy procedural `mon_*.py`: `≤2,000` tris, front `+Z`, slots `bone`/`blight`/`spectre`/`body`/`dark`/`crown`.
  - TRELLIS.2 / CC0 showcase monsters: decimate to **`8k–12k` tris**, **`1024×1024` PBR**, ground feet at `Y=0` (or `Z=0` in Blender before Y-up export). Default to Three.js procedural motion (breathing idle, lunge, hit flash/knockback, death tilt/fade).
- **2D item icons (`T0171`):** Auto-render `256×256` RGBA PNGs straight from real `.glb` models via `scripts/blender/render_item_icons.py` (3/4 angle, 2–3 px `#0b0c10` outline, subtle cel/posterize + contrast + grain). Leave original `.glb` textures untouched.
- **Automated render pixel check:** Every Blender preview/icon script must assert on the exported PNG and **fail loudly** if: (1) mean brightness of opaque pixels `< 25/255` (catches pitch-black silhouettes), (2) opaque coverage `< 10%` or `> 90%` (catches missed/empty cameras), or (3) opaque pixels touch the image border (catches cropped models/tails). **And open/view the rendered PNG(s) with your image-read tool before committing.**
- **ComfyUI (`http://127.0.0.1:8188`):** Call `/prompt` API from scripts (avoid UI clicking). Pure `#FFFFFF` background, no plinth/floor shadow, flat studio lighting. Never leave `ComfyUI_00001_.glb` names. Backdrops/busts/surfaces specs: `docs/ASSET_BIBLE.md`; 3D specs: `docs/3D_BIBLE.md`.
- **Textures:** Embedded base64 classic scripts via `node scripts/embed-textures.js` under `assets/textures/<name>.js`.

## Dev 2 Tier 1 Mount Points & Status Contract
Dev 2 may edit **only** these `src/` registration entries while holding the claim in `tools/progress/dev2-status.js` `claims` (never geometry, transforms, lighting, camera, fog, gameplay, UI, or `bump-version.js`):
- `src/render3d/monsterPlaceholders.js` (`BY_SPECIES` / `speciesOf`)
- `src/render3d/units.js` (`EQ_SLOTS`, `EQ_NODES`, `ARMOR_EQ`, `armorEquipment()`, `GEAR_MESHES`)
- `src/render3d/sceneWorld.js` & `src/render3d/world3d.js` (`model:` name fields on existing records)
- `src/render/spriteAssets.js` (`SURFACES`, `BACKDROPS`, `GATE_ICONS`, manifest path tables, `worldTextures()`)
- `src/render/portraits.js` (bust path resolution)

**Claim protocol:** add `// <ticket> mount-point edit (dev2-media)` header → edit registration lines only → commit & push exact paths to `dev2-media` → update `tools/progress/dev2-status.js` (`working`, `next`, `shipped`, `claims`, `mergeRecommended: true`, `mergeNote`). **Never edit `docs/QUEUE.md` directly on `dev2-media`** (Dev 1 owns `docs/QUEUE.md` and updates rows when merging). Dev 1 reviews & merges.
