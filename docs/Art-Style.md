# Sinistral Chronicles — Art Style

*Obsidian vault note: `[[Home]]` · tags: `art`, `style`, `visual-direction`*

---

## Visual Direction

**Dark-fantasy gothic** with **Darkest Dungeon 2** vibe: bold heavy ink outlines, muted cel-painterly shading, gritty crosshatching, weathered charcoal-wash shadows. Colour palette is desaturated except for brass/gold accents (`#c9a24b`) and selective crimson/plum highlights.

- **Environments**: overgrown ruins, mist-choked valleys, candlelit citadels, ash-snow peaks.
- **Characters**: exaggerated silhouettes, hand-animated poses, visible brush-stroke texture on busts.
- **UI**: forged-iron frames, brass hairlines, notched 45° corners, Cinzel headlines, Inter body text.

---

## Proportions & Scale

| Asset Class | Reference | Notes |
|---|---|---|
| Hero / NPC body | `char_male` / `char_female` (4,126 tris v2) | 1 tile = 1 unit, origin at feet, +Y up |
| Monster | `mon_*` (≤2,000 tris) | same rig contract: 17-bone, 12 clips |
| Prop / Building | `bld_*` / `prop_*` (≤2,000 tris) | `bld_kit.py` grammar, origin tile-centre |
| Backdrop plate | 576×294 PNG (centre crop) | embedded via `embed-textures.js` |
| Bust (dialogue) | 512×512 RGBA PNG | painterly class, IP-Adapter from `Bust_Hero_01_Kael.png` |

---

## Material & Lighting Rules

- **Toon ramp**: 4-step vertex-colour gradient (moss → slate → rockLight → snowShade) — see `3D_BIBLE.md` §7.
- **No PBR** — flat/vertex-colour only, `MeshToonMaterial` with custom ramp texture.
- **Fog**: `FogExp2` + per-layer haze bands (`horizonBands()` in `battle3d.js`).
- **Shadows**: single directional + hemisphere fill; blob shadows are soft radial-gradient discs (0.92 opacity).
- **Emissive accents**: ember windows, lantern glows, brazier particles — additive quads, no shadow casters.

---

## Cross-References

- [[3D_BIBLE]] — modelling pipeline, tri budgets, rig contract, Blender scripts
- [[ASSET_BIBLE]] — ComfyUI prompts, seeds, backdrop/bust specs, texture embed rules
- [[GENERAL_BIBLE]] — gameplay/UI tone, naming conventions, lore anchors
- [[LORE_BIBLE]] — faction aesthetics, region palettes
- [[SFX_BIBLE]] — audio style that matches the visual grit