# CC0 weapon/shield family map (F0036 meanwhile prep)

Staging outputs from `scripts/blender/cc0_weapons_convert.py` (headless Blender 5.3.1),
input: `assets/cc0/quaternius/medieval_weapons/FBX/*.fbx` (24 models, flat materials, no textures).

- Output dir: `assets/cc0/weapons_glb/` (gitignored, local-only)
- Base pass: 24 files `wpcc0_<slug>.glb`
- Tier passes: 24 files each `wpcc0_<slug>_<tier>.glb` for `tier` in {bronze, iron, steel}
- Total: 96 GLBs (24 × 4). All tris ≤ 2,000 (Axe_Double auto-decimated from ~2,062).
- Conventions (final grip/socket fit lands at F0036/T0182 via `src/render3d/units.js` EQ_NODES):
  - one joined mesh per GLB, object/mesh named `wpcc0_<slug>` / `wpcc0_<slug>` (tier suffix only in filename)
  - length axis aligned to +Y, uniform scale per class (sword 1.0 m, dagger 0.35 m, axe/hammer 0.9 m, scythe/claymore 1.6 m, spear 2.1 m, bow 1.2 m, shield diameter 0.7 m)
  - origin at bbox centre; grip socket offset to be added in the fitting pass

## Game weapon family -> CC0 source model

| Game mesh (GEAR_MESHES) | CC0 source (base) | CC0 source (tiers) |
|---|---|---|
| `weapon_sword` | `Sword.fbx` (1H sword) | `Sword.fbx` (greatsword = `Sword_Big.fbx`, claymore = `Claymore.fbx`) |
| `wp_greatsword` | `Sword_Big.fbx` / `Claymore.fbx` | same |
| `wp_dagger` | `Dagger.fbx` | same |
| `wp_spear` | `Spear.fbx` | same |
| `wp_bow` | `Bow_Wooden.fbx` | same (special variants: `Bow_Evil.fbx`, `Bow_Golden.fbx` — decorative only) |
| `shield_round` | `Shield_Round.fbx` | `Shield_Heater.fbx` (heater shield) |
| — (axe/hammer/scythe/arrow) | `Axe*.fbx`, `Hammer*.fbx`, `Scythe.fbx`, `Arrow.fbx` | — (not in game GEAR_MESHES yet) |

Suggested staging mesh names for the fitting pass (fidelity TBD at F0036):
- `wpcc0_sword`, `wpcc0_sword_big`, `wpcc0_claymore`, `wpcc0_dagger`, `wpcc0_spear`, `wpcc0_bow`, `wpcc0_shield_round`, `wpcc0_shield_heater`, plus tier variants `wpcc0_<slug>_<tier>` (e.g. `wpcc0_sword_bronze`).

## Tier palette (from the CC0 pack material inspection)

Original pack materials (flat colors, no textures): `Steel`, `Gold`, `LightSteel`, `DarkSteel`, `LightWood`, `DarkWood`, `Red`, `Black`, `White`.

Tier swaps (all material slots recolored, metallic + roughness set):
| Tier | metal base RGB | wood base RGB | metallic | roughness |
|---|---|---|---|---|
| bronze | (0.70, 0.47, 0.26) warm weathered brass/bronze | (0.30, 0.18, 0.10) dark-brown leather | 0.85 | 0.55 |
| iron | (0.38, 0.40, 0.43) dark hammered charcoal | (0.17, 0.12, 0.09) | 0.90 | 0.70 |
| steel | (0.74, 0.78, 0.82) cool pale steel | (0.26, 0.22, 0.20) | 0.95 | 0.38 |

Note: no staff model exists in the CC0 weapon pack — flag for F0036 (hand-model or reuse Spear/Scythe variants).
