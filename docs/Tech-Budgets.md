# Sinistral Chronicles — Technical Budgets

*Obsidian vault note: `[[Home]]` · tags: `tech`, `budgets`, `pipeline`*

---

## Polycount Targets

| Asset Type | Hard Limit | Typical | Notes |
|---|---|---|---|
| Hero / NPC (char_male / char_female v2) | 12,000 tris | 9,008 whole | body ≤5,000; 6 `id_*` + 7 `wp_*`/shield + 54 `eq_<slot>_<class>_t<n>` tier shells |
| Hero rig (hero_rig) | 2,500 tris | 2,222 | 17 joints, 12 LINEAR clips |
| Monster (`mon_*`) | 2,000 tris | 1,200–1,900 | 17-bone rig, 12 clips (`idle/attack/cast/hit`) |
| Building (`bld_*`) | 2,000 tris | 500–1,100 | `bld_kit.py` grammar, origin at tile-centre |
| Prop (`prop_*`) | 600 tris | 70–300 | `bld_kit.py` `K.finish()` pattern |
| Battle midground (`bg_*`) | 300 tris | 176–256 | flat-shaded silhouettes, parallax band z −9…−15 |
| Critter (`critter_*`) | 200 tris | 24–92 | 3-bone rig, idle/move clips |
| Backdrop plate | — | 576×294 PNG | embedded base64 in `assets/sprites/backdrops/*.js` |
| Bust | — | 512×512 RGBA | painterly class, WebP master in `assets/sprites/npc/` |

---

## LOD Ratios (per T0163 `blender_postprocess.py`)

| LOD | Ratio | Use Case |
|---|---|---|
| LOD0 | 1.0 | Near / gameplay camera |
| LOD1 | 0.5 | Mid distance |
| LOD2 | 0.25 | Far / background |

Generated automatically by `scripts/blender_postprocess.py` (Decimate modifier) → `assets/export/<name>_LOD{0,1,2}.glb`.

---

## Texture Sizes & Formats

| Map | Size | Format | Pipeline |
|---|---|---|---|
| Battle backdrop plate | 576×294 | PNG (256-colour quantised) | `embed-textures.js` → base64 `.js` |
| Bust plate | 512×512 | RGBA PNG | ComfyUI → `assets/sprites/<id>/hero_<id>_bust.png` |
| Bust master | 1024×1024 | WebP | ComfyUI → `assets/sprites/npc/*.webp` (IP-Adapter) |
| Surface tiles | 512×512 | PNG | `embed-textures.js` |
| Gate / landmark icon | 128×128 | RGBA PNG (round cut-out) | ComfyUI → `assets/sprites/icons/landmark_*.png` |
| UI icons | 256×256 (viewBox) | SVG | `vendor/`, stroke-width 7, sheen overlay |

---

## Scale / Origin Conventions

- **1 tile = 1 unit** (world block coordinates)
- **Origin**: bottom-centre (feet on Y = 0)
- **Front**: +Z (glTF +Y up converted on export)
- **Hero world scale**: `WORLD_HERO_SCALE = 1.7` overworld, `1.15` in towns/instances
- **Instance oak scale**: `INSTANCE_OAK_SCALE = 1.6` legacy name retained; T0201 band `INSTANCE_OAK_SCALE_MIN = 1.8` → `INSTANCE_OAK_SCALE_MAX = 2.4` (Elcid oaks + Whispering Woods elder oaks), clamped to floor 1.8 near doorways / bridges
- **Boat scale**: `BOATS.scaleGlide = 1.60` (~2.2 u glide skiff), `BOATS.scaleMoored = 1.55` (~2.1 u moored skiff)

---

## Pipeline Scripts

| Script | Purpose | Output |
|---|---|---|
| `scripts/blender/*.py` | Model authoring (Blender 5.3.1) | `.glb` in `assets/models/` |
| `scripts/convert-3d-model.js` | GLB → embedded base64 `.js` + `--check` | `assets/models/*.js` |
| `scripts/embed-textures.js` | PNG → base64 `.js` + TextureStore registration | `assets/textures/*.js`, `assets/sprites/backdrops/*.js` |
| `scripts/blender_postprocess.py` | Headless LOD + origin normalise | `assets/export/*_LOD{0,1,2}.glb` |
| `scripts/bump-version.js` | Version tag, `?v=` cache-bust, progress regen | `src/version.js`, `index.html`, `progress.*` |

---

## Cross-References

- [[3D_BIBLE]] — full modelling bible, rig contract, Blender script index
- [[ASSET_BIBLE]] — ComfyUI prompts, seed tables, asset naming
- [[Art-Style]] — visual direction that drives the budgets
- [[SFX_BIBLE]] — audio budgets (LUFS, length, format)