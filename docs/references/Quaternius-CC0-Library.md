# Quaternius CC0 Asset Library

*All 13 packs extracted under `assets/cc0/quaternius/`. 100% CC0 (commercial-safe, editable in Blender).*

| Folder | Pack | Contents | Use In Game |
|---|---|---|---|
| `base_characters/` | Universal Base Characters | `Male.glb`, `Female.glb` (Y-up, metres) | `hero_cc0` player & NPC base (`T0185`) |
| `animations/` | Universal Animation Library 1 | `UAL1_Standard.glb` (43 clips, no RM) | Core idle/walk/attack/cast/hit/downed/dodge |
| `animations_ual2/` | Universal Animation Library 2 | `UAL2_Standard.glb` (43 clips, no RM) | `TreeChopping_Loop`, `Farm_Harvest`, `Idle_Lantern_Loop`, `Sword_Block`, `Shield_Dash`, `Zombie_*` |
| `modular_outfits_fantasy/` | Modular Character Outfits - Fantasy | 108 models (`Peasant`, `Ranger`, full + modular parts) | Player base outfits & Elcid NPCs |
| `medieval_weapons/` | Medieval Weapons Pack | 24 `.fbx` weapons & shields | Instant Bronze/Iron/Steel socket weapons |
| `medieval_village/` | Medieval Village MegaKit | 352 modular building models | Elcid buildings, walls, docks, bridges |
| `fantasy_props/` | Fantasy Props MegaKit | 188 textured props | Stalls, crates, barrels, blacksmith, tavern |
| `modular_dungeon/` | Updated Modular Dungeon | 96 modular dungeon pieces | Sheol / Babel's Spine interiors |
| `nature_pack/` | Ultimate Nature Pack | 300 models | Terrain trees, bushes, rocks, grass, flowers |
| `stylized_trees/` | Textured Stylized Trees | 90 models | Overworld & Whispering Woods canopy |
| `dungeon_monsters/` | Bestiary - Dungeon Monsters Kit | `Imp.glb`, `Puglin.glb` | Early dungeon/battle enemies |
| `easy_enemies/` | Easy Animated Enemy Pack | `Frog`, `Rat`, `Snake`, `Snake_Angry`, `Spider`, `Wasp` (`.blend` + `.fbx`) | Overworld critters & Act I fauna (`T030`) |
| `farm_animals/` | Farm Animals Animated | `Cow`, `Horse`, `Llama`, `Pig`, `Pug`, `Sheep`, `Zebra` (`.blend` + `.fbx`) | Elcid village & farmland ambience |

## Important Rules
- Always use **`*_Standard.glb`** (no root motion), **never** `*_RM`.
- Ignore `assets/animations/mixamo/` (deprecated due to cm-scale root-motion/retarget bugs).
- Darken/desaturate palette textures in Blender where needed to fit Sinistral Chronicles' dark-gothic tone.
