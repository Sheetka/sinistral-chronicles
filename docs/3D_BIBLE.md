# THE 3D BIBLE: Sinistral Chronicles

---

**3D Blender + Three.js r147 master document.** All geometry, rig, UV/material, shader, camera, budget specs. ComfyUI texture plates & TRELLIS input plates are in `ASSET_BIBLE.md`.

**The 5-Bible set (hard cap — never create a 6th):**
| Bible | Owns |
|---|---|
| **`LORE_BIBLE.md`** | Narrative |
| **`GENERAL_BIBLE.md`** | Gameplay & UI |
| **`ASSET_BIBLE.md`** | 2D ComfyUI art |
| **`3D_BIBLE.md`** (this) | 3D Blender + Three.js |
| **`SFX_BIBLE.md`** | Audio |
---

## 14. THE 3D PIPELINE — the Blender model rounds (E35 · D121–D144)

> **Status: conventions locked 2026-12-17 (D126–D140); the per-model sheets are written here as
> each E35 layer lands.** This chapter replaces Rounds 1–8 (§3–§10, paused / retired under D121).
> Who does what (**D140 — supersedes D124**): the **assistant** authors every mesh with **Blender
> Python (bpy) scripts** — `scripts/blender/<name>.py`, run headless with the installed Blender
> 5.3 (`"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python
> scripts/blender/<name>.py`) → `assets/models/<name>.glb` → `scripts/convert-3d-model.js` (D125)
> → `assets/models/<name>.js`. Scripted modelling only, never hand-sculpted; the assistant also
> writes `src/render3d/**`, the palette + ink-outline shader and the fallback cutout layer, and
> still **never edits a PNG** under `assets/sprites/**` (the 2D Comfy ownership rule stands).
> **You (the artist)** set the direction and sign off the look on the style sheet (D89) before a
> mesh is wired. ComfyUI image-to-3D may later supply **unrigged** props / landmarks only.

### 14.1 Scene units and axes (locked)

- **1 tile = 1.0 unit** — the world grid from `worldMaps.js` is laid out in these units. A hero is
  ~**1.5 units** tall; a monster ~1–2 units depending on species.
- **+Y up, origin at the feet, front = +Z** (toward the locked camera); a prop's origin is its
  ground-contact point, a weapon mesh's origin is its **grip**.
- 1 Blender unit = 1 three.js unit — **apply all transforms** (scale 1, rotation 0) before export.
- **No lights, no cameras, no Draco / mesh compression** in the `.glb` (the loader is plain
  `GLTFLoader.parse()`).
- One `.glb` per asset; its embedded twin is `assets/models/<name>.js` (D125) — never hand-edited.

### 14.2 The universal hero rig (D126)

- **One rig for all six heroes** — kael · torin · soren · bram · lyra · vesper — replacing the
  D113 two-body split (retired).
- **Hero identity = palette tint** on the material slots: `hair` · `skin` · `cloak` · `accent`
  (the hexes `heroes.js` / `Avatar.getHeroVisual` already resolve today). Optional small hair
  pieces parented to `head` later; the body mesh stays neutral.
- **Socket bones — exact names (D128):** `hand_r` (weapon hand — the model's right hand) ·
  `hand_l` (off-hand: shield / focus) · `spine` (torso: armour / cloak) · `head` (hood / hair /
  helm) · `hip` (belt / accessory). No other names, no `.001` suffixes in the exported bone list.
- **Animation clips — exact names:** `idle` · `walk` · `attack` · `cast` · `hit` (`idle` / `walk`
  loop; `attack` / `cast` / `hit` one-shot). **`downed` is the 6th required clip (F-14, 2026-12-18
  — promoted from optional):** `0.64 s`, 32 frames @ 50 FPS, four beats (recoil `root` −0.08 u →
  both knees −0.48 u → side-prone on the left hip −0.74 u → settle), `LoopOnce` +
  `clampWhenFinished`; `units.js` keeps it **out of** `LOOP_CLIPS`, and the rigid plank tilt in
  `battle3d.js` is deleted (tint ×0.58, ring hidden, blob widened — `GENERAL_BIBLE.md` §7.3).
  Sign off on the style sheet (D89) before wiring. Optional later: `guard` · `victory`.
- **Life-skill clips (F0006, 2026-12-29):** `skill_woodcut` 1.2 s · `skill_mine` 0.9 s ·
  `skill_forage` 1.4 s · `skill_fish` 2.0 s · `skill_craft` 1.0 s — dedicated gathering/crafting
  loops added to both `hero_rig.py` and `char_kit.py` (17 LINEAR clips total on each rig; loop
  clips frame 0 == last frame, asserted pre-export via `LOOP_CHECK`).
- Step the keys (hold poses 2–3 frames, 12 fps feel) — the look is pixel art, not smooth modern
  animation.
- **Tri budget:** body ≤ 1.5 k tris · gear mesh ≤ 2 k tris · a full battle scene ≤ 60 k tris
  (phone budget, E33).
- **Char-pair exception (char-models-upgrade, 2026-12-28; budgets raised F0004 2026-12-28):**
  `char_male` / `char_female` are the *detailed stylized humanoids* — their v2 `loft` body
  carries ~2.6 k tris of body + default outfit and the whole model (body + 6 `id_*` + 7
  `wp_*`/shield + 6 `eq_*` shells + the 54 F0004-enriched `eq_<slot>_<class>_t<n>` tier
  shells) sits under the raised `char_kit.py report()` ceilings: **5 k body / 6.2 k tier /
  12 k whole model**. The v1 chamfer is dropped for them (`bevel.soften(width=0)` — smooth
  shading + baked weighted normals only); every other model keeps the T0101 body ≤ 1.5 k rule.

- **T0082 armor tier nodes (2026-12-28):** both char models also carry 54 `eq_<slot>_<class>_t<n>` tier meshes (Cloth Linen / Runed Silk / Voidweave - Leather Rawhide / Studded / Shadowhide - Plate Bronze / Iron / Steel, each class x 3 tiers x head/chest/legs/boots/hands/cloak), each with the `eq_slot` glTF extra, 24-96 tris per node - 3,166 tier tris total (avg 58.6), whole model 7,292 tris, still under the 8 k whole-model ceiling (base 4,126). Class materials reuse the 9 tint slots: cloth `cloak`+`accent`, leather `grip`+`armor`, plate `armor`+`accent`; cloth legs are a rigid robe-skirt loft on `hip`. The 6 base `eq_*` nodes stay as the T0077 default set; tier nodes stay hidden until `Units.setEquipment` is widened to exact mesh names (T0081 `eqModel` wiring, Dev 1).

### 14.3 Gear meshes (D127)

- **Weapon families**, one mesh each, parented to `hand_r`, origin at the grip: `wp_wand` ·
  `wp_sword` · `wp_greatsword` · `wp_axe` · `wp_bow` · `wp_staff` · `wp_dagger` · `wp_mace` ·
  `wp_spear` (≈ 6–8; the exact family list is locked in the L5 table beside the 17 gear items).
  **`wp_greatsword` added 2026-12-18 (A-02 · E55):** today `hero_rig.py` builds only `weapon_sword`
  + `shield_round`, so Mirabel (Rod), Halvard (Greatsword), Vesper (Dagger), Gideon (Bow) and
  Astrid (Spear) all carry the same sword — the next five scripted props are `wp_staff` ·
  `wp_greatsword` · `wp_dagger` · `wp_spear` · `wp_bow`, chosen by the equipped item's weapon family
  in `gear.js` (`GENERAL_BIBLE.md` §7.3 `A-02`).
- **Armour / accessories:** material tint on the body's armour slot, or one small mesh on
  `spine` / `hip` / `head` / `hand_l`.
- **Author in neutral light values** — the per-item colour comes from **data** (the
  `gearLayers.js` `DESCRIPTORS` hexes, kept as data when the 2D compositor retires).
- Tri budget ≤ 2 k per gear mesh; one material per tint slot where possible.

### 14.4 Monsters (D135)

- **One rigged mesh per species** — **6 species** in `monsters.js` (`wayay` + the five enemies — **D215** corrects the old “7” roster count): `mon_carrion` · `mon_revenant` · `mon_wraith` · `mon_behemoth` · `mon_wayay` · `mon_sovereign` (D216, two Blender batches); clips `idle` · `attack` · `cast` · `hit`; ≤ 2 k tris. The same six meshes stand in the **world / instances** as the roaming-monster actors and the companion (**E76 — spec §14.12**). Until a mesh lands the
  **code-built placeholder** stands in the scene (`src/render3d/monsterPlaceholders.js` — six unique
  shapes: ooze · bone soldier · winged wraith · quadruped brute · floating spirit · crowned boss,
  D215), the shipped PNG cutout stays the last-resort fallback (D129). Spawn order: **hero mesh →
  real `mon_*` mesh → placeholder → PNG cutout**.

### 14.5 World meshes

- **Ground comes from the tile grid** (code-built from `worldMaps.js` glyphs) — no ground model.
- **Structures / buildings / landmarks:** `.glb` meshes when they land (E30 re-targeted); until
  then the shipped PNG is a cutout.
- **Props / nodes / chests / gates:** the shipped PNG stays a cutout until a mesh exists; a prop
  mesh's origin is its ground-contact point. **Resource POIs (D219, 2026-12-18):** `node_oak` ·
  `node_copper` · `node_crystal` · `node_fishing` · `chest_closed` / `chest_open` get code-built
  placeholder shapes (`src/render3d/propPlaceholders.js`) — spawn order **mesh → placeholder → PNG
  cutout**. The oak node mounts the shipped `tree_oak` mesh as a **choppable variant** (×1.6 in instances since T0147 — big elder oaks; the overworld canopy band is untouched, leaf → groveLeaf + bark → ochre tint override, plus a pale axe-cut notch — the interactability tell; user pick 2026-12-18) with its placeholder as the fallback.
  `leaf → groveLeaf` + `bark → ochre` tint override, plus a pale axe-cut notch — the interactability
  tell; user pick 2026-12-18) with its placeholder as the fallback.
- **Shipped prop meshes (E35-L4 layer B, `v0.8.8-alpha.001` "First Growth", D140):**

  | model | Blender script | tris (budget) | tint slots | size (u) | where it spawns |
  |---|---|---|---|---|---|
  | `tree_oak` | `scripts/blender/tree_oak.py` | 140 (300) | `bark` · `leaf` · `leaf_dark` | 1.6 w × 2.5 h | every overworld `w` woods tile — the canopy prop in `sceneWorld.js`, hashed `meshScale` 0.78–1.08 · `rotY` |
  | `rock_boulder` | `scripts/blender/rock_boulder.py` | 80 (150) | `rock` · `rock_light` | 0.9 w × 0.5 h | a sparse deterministic scatter on the overworld `s` highland tiles (+0.30 u), `meshScale` 0.70–1.05 |
   | `tree_birch` | `scripts/blender/tree_birch.py` | 50 (300) | `bark` · `leaf` · `leaf_dark` | 1.2 w × 3.0 h | every overworld `w` woods tile — hashed `meshScale` 0.75–1.10 · `rotY` |
   | `tree_dead_twisted` | `scripts/blender/tree_dead_twisted.py` | 84 (300) | `bark` · `leaf` · `leaf_dark` | 1.0 w × 2.5 h | every overworld `w` woods tile — hashed `meshScale` 0.75–1.10 · `rotY` |
   | `tree_pine_tall` | `scripts/blender/tree_pine_tall.py` | 80 (300) | `bark` · `leaf` · `leaf_dark` | 0.8 w × 4.0 h | every overworld `w` woods tile — hashed `meshScale` 0.75–1.10 · `rotY` |
   | `tree_willow` | `scripts/blender/tree_willow.py` | 104 (300) | `bark` · `leaf` · `leaf_dark` | 1.5 w × 5.0 h | every overworld `w` woods tile — hashed `meshScale` 0.75–1.10 · `rotY` |
   | `plant_bramble` | `scripts/blender/plant_bramble.py` | 66 (200) | `bark` · `leaf` · `leaf_dark` | 0.5 w × 0.5 h | overworld meadow procedural scatter |
   | `plant_fern_cluster` | `scripts/blender/plant_fern_cluster.py` | 54 (200) | `bark` · `leaf` · `leaf_dark` | 0.4 w × 0.6 h | overworld meadow procedural scatter |
   | `plant_reeds` | `scripts/blender/plant_reeds.py` | 120 (200) | `bark` · `leaf` · `leaf_dark` | 0.3 w × 1.5 h | overworld meadow procedural scatter |
   | `plant_tall_grass` | `scripts/blender/plant_tall_grass.py` | 72 (200) | `bark` · `leaf` · `leaf_dark` | 0.3 w × 1.2 h | overworld meadow procedural scatter |
   | `plant_wildflowers` | `scripts/blender/plant_wildflowers.py` | 108 (200) | `bark` · `leaf` · `leaf_dark` | 0.5 w × 0.4 h | overworld meadow procedural scatter |
   | `critter_rabbit` | `scripts/blender/critter_rabbit.py` | 150 (200) | `bark` · `leaf` · `leaf_dark` | 1.5 w × 3.0 h | overworld meadow procedural scatter
   | `critter_squirrel` | `scripts/blender/critter_squirrel.py` | 160 (200) | `bark` · `leaf` · `leaf_dark` | 1.7 w × 3.5 h | overworld meadow procedural scatter
   | `critter_butterfly` | `scripts/blender/critter_butterfly.py` | 140 (200) | `bark` · `leaf` · `leaf_dark` | 0.9 w × 2.5 h | overworld meadow procedural scatter
   | `critter_frog` | `scripts/blender/critter_frog.py` | 170 (200) | `bark` · `leaf` · `leaf_dark` | 1.6 w × 3.2 h | overworld meadow procedural scatter
   | `critter_raven` | `scripts/blender/critter_raven.py` | 44 (250) | `night` · `slate` · `accent` | 0.9 w × 1.2 h | overworld ambient raven flock — circles above the meadow/world tables for animated diorama life

  | `pillar_stone` | `scripts/blender/pillar_stone.py` | 132 (200) | `stone` · `stone_dark` | 0.52 w × 1.70 h | the six `P` pillars of Sinistral Peak 1F (`instance_tower`), `rotY` hashed |

  Every one: origin at the ground contact, +Z up in Blender (→ +Y up in the glTF), flat-shaded
  chunky parts, neutral grey slot materials tinted in code by `world3d.js` `PROP_TINT_KEYS`
  (`bark → grip` · `leaf → moss` · `leaf_dark → mossDark` · `rock → highland` · `rock_light → stone` ·
  `stone → stone` · `stone_dark → stoneDark`), a blob shadow (D138), and the D129 placeholder box
  kept as the fallback when the mesh does not load. Still placeholders: the grass tufts (`g`) and
  the village inn.

- **Landmark meshes (E35-L4 "Gatekeepers", `v0.8.13-alpha.001` "Halls and Hollows", D217 — reworked
  2026-12-18 after the user's note "I dont really want gates": the three overworld doorways are
  landmarks, not gate arches):**

  | model | Blender script | tris (budget) | tint slots | size (u) | where it spawns |
  |---|---|---|---|---|---|
  | `town_elcid` | `scripts/blender/town_elcid.py` | 1396 (2000) | · `stone` · `stone_dark` · `wood` · `ember` · `metal` · `moss` | 2.20 w × 2.38 h | the Elcid Village portal (`V`) — a walled citadel (T0133 look pass): battered curtain wall with string courses + sloped-cap merlons, buttresses + corner piers, two towers with corbelled crowns, pyramid roofs + framed ember windows, a gatehouse with a voussoir arch + keystone, iron-banded wood double door, portcullis + ember wall torches, moss at the base |
  | `grove_woods` | `scripts/blender/grove_woods.py` | 516 (2000) | `bark` · `grove_leaf` · `grove_leaf_dark` · `hollow` · `wisp` | 2.90 w × 1.84 d × 2.74 h | the Whispering Woods portal (`G`) — **v2 (2026-12-28), a 3×2 living doorway**: a root mound with flaring bark roots, TWO great elder trunks leaning in to knit a living arch (dark `hollow` heart doorway + a face knot per trunk), a lintel branch, grove-green canopy lobes, moss patches, six drifting wisps, two flanking saplings, and the floating wisp leaf-sigil (diamond + two motes) above the canopy |
  | `dungeon_peak` | `scripts/blender/dungeon_peak.py` | 444 (2000) | `stone` · `stone_dark` · `ember` · `hollow` | 2.96 w × 1.98 d × 3.44 h | the Sinistral Peak portal (`D`) — **v2 (2026-12-28), a 3×2 obsidian crag**: a broad stepped plinth, two rock shoulders + the cliff massif, a carved crypt arch (pillars + lintel + keystone + shoulders), a deep dark mouth, a wide four-step stair, two braziers, glowing ember veins in the rock, a RUINED SPIRE CROWN (the tower the dungeon climbs to), and the floating ember sigil (diamond + two motes) above the broken crown |
  | `rift_gate` | `scripts/blender/rift_gate.py` | 224 (2000) | `stone` · `stone_dark` · `rift` | 1.86 w × 1.99 h | the Phenomenon Gate (`kind: "rift"`) — the broken stone ring (9 of 10 segments) + the cold glow plate |

  The new tint keys in `world3d.js` `PROP_TINT_KEYS`: `wood → timberBridge` · `metal → steel` ·
  `moss → moss` · `ember → ember` · `rift → rift` · `grove_leaf → groveLeaf` ·
  `grove_leaf_dark → groveLeafDark` · `hollow → night` · `wisp → rift`; new palette tones in
  `palette.js` — `ember` `#f97316` · `rift` `#3f8ea8` · `groveLeaf` `#2f5a4c` ·
  `groveLeafDark` `#1c3a33`. A landmark prop keeps its shipped PNG as the D129 cutout fallback (a
  failed mesh load draws the PNG). **D218:** the PNG also floats as a small always-visible icon
  (28 logical px, 4 px above the plate, bob 3 px / 2.4 s — `world3dRenderer.js` `GATE_ICON` ·
  `_drawGateIcons`, drawn on the 2D overlay pass right after `_drawNamePlate` so the plate stays
  underneath) — crisp pixel art, not palette-quantised, never tilt-shifted. **F0002 (v0.8.118-alpha.002):**
  a revealed (near/hovered) instance plaque lets the medallion dip ~6 px onto its top edge as a crest;
  far icons keep the full D218 gap.

- **Elcid building set v2 (T0134 look pass, 2026-12-28 — the 10 `bld_*` village models rebuilt to
  the T0133 citadel grammar; Ticket 31b's first sheet):** battered plinths, proud string courses +
  eaves cornices, battered buttresses / corner piers with sloped caps, framed ember windows with
  sills, voussoir-arch doorways with keystones + threshold steps, corbelled crowns / chimney caps
  with sloped capstones, ridge caps, and moss at every base — all via the shared
  `scripts/blender/bld_kit.py` (its new `taper()` primitive + `merlon` / `buttress` / `frame_win` /
  `arch` / `moss_tuft` grammar helpers, each building script ≤ 2000 tris, `report()` asserting its
  own budget; `convert-3d-model.js --check` PASS, 51 models). Footprints, door anchors and the
  `roof_slate` tint variant keys (`roofTerracotta` / `roofGreen`) are unchanged — no `src/` wiring.

  | model | Blender script | tris (budget) | tint slots | size (w × d × h, u) | where it spawns |
  |---|---|---|---|---|---|
  | `bld_chapel` | `bld_chapel.py` | 1046 (2000) | `stone` · `stone_dark` · `wood` · `ember` · `roof_slate` · `metal` · `hollow` · `moss` | 6.2 × 8.2 × 7.3 | Covenant Chapel — battered-plinth nave, 8 flanking buttresses, framed lancets, corbelled belfry crown + sloped-cap merlons under the pointed spire |
  | `bld_inn` | `bld_inn.py` | 656 (2000) | `stone` · `stone_dark` · `wood` · `ember` · `roof_slate` · `metal` · `moss` | 6.2 × 5.3 × 4.3 | Walled Lamp Inn — jetty corbels, slate gable + ridge cap, framed dormers, corbelled chimney, voussoir-arch iron-strapped double door |
  | `bld_foundry` | `bld_foundry.py` | 860 (2000) | `stone` · `stone_dark` · `wood` · `ember` · `roof_slate` · `metal` · `hollow` · `moss` | 7.1 × 9.1 × 4.9 | Foundry Annex — battered corner piers, sawtooth roof with ridge caps, corbel-ringed smokestacks with sloped caps, voussoir-arch loading doors, framed furnace grate |
  | `bld_apothecary` | `bld_apothecary.py` | 584 (2000) | `stone` · `stone_dark` · `wood` · `ember` · `roof_slate` · `moss` · `hollow` | 5.1 × 5.2 × 4.3 | Apothecary — jettied upper + corbels, crooked roof + ridge cap, corbelled chimney, greenhouse lean-to, herb rack, voussoir-arch door |
  | `bld_watermill` | `bld_watermill.py` | 500 (2000) | `stone` · `stone_dark` · `wood` · `ember` · `roof_slate` · `moss` · `metal` | 3.2 × 3.2 × 3.5 | Watermill — string course, jetty corbels, spoked wheel, framed upper windows, voussoir-arch door, water-stained moss |
  | `bld_scalehouse` | `bld_scalehouse.py` | 572 (2000) | `stone` · `stone_dark` · `wood` · `ember` · `roof_slate` · `metal` · `hollow` · `moss` | 6.2 × 4.1 × 3.1 | Scalehouse — jetty corbels + posts, ridge-capped gable, barred framed windows, voussoir-arch door under the awning |
  | `bld_watchpost` | `bld_watchpost.py` | 804 (2000) | `stone` · `stone_dark` · `wood` · `ember` · `metal` · `hollow` · `moss` | 5.1 × 3.2 × 2.4 | Watchpost — cornice band, 14 sloped-cap merlons, door buttresses, framed arrow slits, voussoir-arch door, brass beacon |
  | `bld_gatehouse` | `bld_gatehouse.py` | 684 (2000) | `stone` · `stone_dark` · `wood` · `ember` · `metal` · `hollow` · `moss` | 5.1 × 2.2 × 2.5 | North/South Gatehouse — battered bastions with corbelled crowns + sloped-cap merlons, voussoir-arch portal, portcullis |
  | `bld_woods_gate` | `bld_woods_gate.py` | 452 (2000) | `stone` · `stone_dark` · `wood` · `ember` · `roof_slate` · `metal` · `moss` · `hollow` | 3.2 × 2.2 × 3.0 | Whispering Woods gate — battered piers with corbelled crowns + sloped moss caps, voussoir arch under the lintel, lantern |
  | `bld_watchtower` | `bld_watchtower.py` | 634 (2000) | `stone` · `stone_dark` · `wood` · `ember` · `roof_slate` · `metal` · `hollow` · `moss` | 2.0 × 1.1 × 4.4 | Overworld Watchtower — battered octagonal shaft, two string bands, corbelled crown flare + 8 sloped-cap merlons, framed slits, voussoir-arch door |

- **Battlefield midground silhouette kit (T0135, 2026-12-28 — the 5 `bg_*` meshes for the T0084 battle
  cyclorama parallax band):** ONE flat-shaded mesh per model, origin at the ground contact, +Z up
  (→ +Y up in glTF), 1 tile = 1 unit, **150–300 tris each** (each script asserts its own floor +
  300 budget via `bld_kit.py` `report()`), no lights/cameras/Draco, no clips, tint slots only from
  `world3d.js` `PROP_TINT_KEYS` — chunky facets deliberately beat detail: they read as dark
  silhouettes at distance in the `battleDiorama` lens (§14.10). Dev 1 mounts them in `battle3d.js`
  (T0084 / queue 0-W); suggested band **z ≈ −9 … −15** (between the slab far edge z −8 and the far
  wall z −16.10, on/near the D213 haze planes z −11/−14), feet sunk ~0.1–0.3 u, `meshScale`
  0.75–1.35 seed-hashed, `rotY` ±0.5 rad, no shadow casters, tinted via `PROP_TINT_KEYS`
  (optionally `Pal.mix` toward `slate`/`night` for silhouette punch).

  | model | Blender script | tris (budget 300) | tint slots | size (w × h, u) | role |
  |---|---|---|---|---|---|
  | `bg_deadtree` | `scripts/blender/bg_deadtree.py` | 208 | `bark` | 1.0 × 2.0 | leaning bare tree — root flare + 3 trunk segments leaning 8°→22°→34°, snapped spire, 6 limbs (one broken stub) + 4 twigs |
  | `bg_pillar_ruin` | `scripts/blender/bg_pillar_ruin.py` | 204 | `stone` · `stone_dark` | 0.9 × 1.65 | broken gothic pillar — battered plinth, 2 octagonal drums, the upper one tilted 9° + jaggedly snapped, a fallen drum + rubble |
  | `bg_arch_ruin` | `scripts/blender/bg_arch_ruin.py` | 256 | `stone` · `stone_dark` | 1.7 × 1.8 | single-standing ruined arch — battered piers + the T0134 `K.arch` voussoir ring (proud keystone), one broken wall stub, rubble |
  | `bg_boulder` | `scripts/blender/bg_boulder.py` | 176 | `rock` · `rock_light` | 1.4 × 0.85 | angular rock mass — 7 squashed subdiv-1 icosphere blobs (the `rock_boulder` precedent) + 3 wedge shards, bottoms sunk ~0.08 |
  | `bg_pikes` | `scripts/blender/bg_pikes.py` | 182 | `bark` · `cloth` | 1.0 × 1.4 | leaning pike cluster — low mound, 5 pointed 4-gon pales + 2 snapped stakes, crossbar, tattered 3-panel banner |

- **Battlefield cyclorama pass 2 — the T0153 kit (2026-12-28, `dev2-media`):** the four
  per-biome silhouettes that complete the `THEME_PROPS` sets (same contract as T0135 —
  origin at the ground contact, +Z up, 1 tile = 1 unit, 150–300 tris, `PROP_TINT_KEYS`
  slots only, no lights/cameras/Draco, no clips):

  | model | Blender script | tris (budget 300) | tint slots | size (w × h, u) | role |
  |---|---|---|---|---|---|
  | `bg_conifer` | `scripts/blender/bg_conifer.py` | 198 | `bark` · `leaf` | 1.6 × 2.6 | four-pine stand — tapered trunks + 4 stacked 6-gon cone tiers each (meadow, woods, peak) |
  | `bg_stalagmite` | `scripts/blender/bg_stalagmite.py` | 180 | `rock` · `rock_light` | 1.6 × 1.9 | cave teeth — rubble mound + 10 pointed stalagmites + 3 snapped stumps (cavern) |
  | `bg_ridge` | `scripts/blender/bg_ridge.py` | 192 | `rock` · `rock_light` | 5.0 × 1.85 | far ridge strip — 12 back + 12 front widened 4-gon peaks on a plinth + end buttresses (far layer, z ≈ −17.5) |
  | `bg_brazier` | `scripts/blender/bg_brazier.py` | 154 | `stone` · `stone_dark` · `ember` | 1.0 × 1.45 | gothic pedestal brazier — stepped plinth, 6-gon shaft, flared bowl + ember bed, 2 snapped posts, 3 ember shards (shrine, elcid) |

  These four replace the six painted arena plates (the 576×294 PNGs on the D213 far wall)
  in the T0153 cyclorama: the wall becomes a stepped vertex-colour sky gradient, the ridge
  and `bg_*` props carry the horizon (see §14.10's open question on per-biome horizon ramps).

### 14.6 Export + convert (D124 / D125)

1. Blender ▸ File ▸ Export ▸ glTF 2.0, format **glb**, +Y up, apply modifiers, no Draco — in the
   scripted route (D140) the same export call sits at the end of each `scripts/blender/<name>.py`.
2. Keep the `.glb` source at `assets/models/<name>.glb` (committed).
3. `node scripts/convert-3d-model.js assets/models/<name>.glb` → `assets/models/<name>.js`
   (base64 bytes + an `RPG.Models.register("<name>", …)` call — classic `<script>`, no fetch).
4. The model loads lazily on first need; a missing model falls back to its cutout (D129).

### 14.7 Checklist for every model

- [ ] origin at the feet (props: ground contact; weapons: the grip), +Y up, transforms applied
- [ ] socket bones exactly `hand_r` · `hand_l` · `spine` · `head` · `hip`
- [ ] clip names exactly `idle` · `walk` · `attack` · `cast` · `hit` (whatever the asset uses)
- [ ] no lights, no cameras, no Draco; neutral light material values (tinted in code)
- [ ] tri budget respected (body 1.5 k · gear 2 k · monster 2 k · scene 60 k)
- [ ] the `.glb` at `assets/models/<name>.glb` + its generated `assets/models/<name>.js`
- [ ] 1 tile = 1 unit — the hero stands ~1.5 units tall beside a 1-unit tile patch
- [ ] the mesh was authored by a committed `scripts/blender/<name>.py` (D140) — no hand-sculpted mesh

### 14.8 The locked cameras, the shadow and the cutout (D136–D139)

- **Both cameras are strictly orthographic and never orbit** (D121 · D137 · *amended for the battle
  screen by D141 / D144 — see §14.9, and now front-on under D212 — see §14.10: the shipped battle
  lens is the 3/4 perspective `battleDiorama`, pending the user's sign-off*): battle = side diorama,
  yaw 0, **22°** down-tilt, `viewHeight` 8.8 u; **world = 55° down-tilt** (D136 — was the 2D map's
  73°), yaw 0, `viewHeight` **10.65 u**. The 3D world reads flatter than today's perspective 2D
  camera (fov 28°, zoom 1.08) — signed off on the style sheet.
- **World zoom derivation:** 2D instance map = `tileSize` 40 × zoom 1.08 = **43.2 logical px per
  tile** = 21.6 buffer px → `viewHeight` = 230 / 21.6 ≈ **10.65 u** → **22 × 13 tiles visible**
  (the 2D view shows ~22 × 11).
- **Hero scale in the world (D136):** the rig stays ~1.55 u (§14.1); the **world scene scales it
  ×1.3** (`Projection.WORLD_HERO_SCALE`) → 2.015 u → ~25 buffer px = **~50 logical px** tall
  beside the shipped 48×60 world PNG. Battle size unchanged (hero ~40 buffer px = ~80 logical px
  vs the 66×78 PNG).
- **Ground shadow = blob disc (D138):** a flat dark ellipse on the ground plane under every unit
  and prop, offset **lower-right** (the 2D art's cast direction, D97 / D98), **colour pass only**
  — no depth write, so the depth-based ink pass adds no ring around it; unlit palette hex
  (`Materials.makeBlobShadow()`).
- **Cutout fallback = in-scene billboard quad (D129 · D139):** where the registry has no mesh, the
  shipped PNG is drawn as a **camera-facing quad inside the 3D scene** — depth-sorted with the
  meshes, **skipped by the ink pass** (no depth write → the PNG keeps its own baked outline).
  Module: `src/render3d/billboards.js` (`makeCutout` · `faceCamera`).
- **Backdrop plates (D134):** the 3 shipped `backdrops/battle_*.png` plates fill the background
  behind the ground slab and the units (a camera-facing plane behind the scene, nearest filter).
- **Authoring route (D140):** every mesh comes from a committed **Blender Python script** in
  `scripts/blender/` (headless run → `.glb` → `scripts/convert-3d-model.js` → embedded `.js`);
  the first one is the universal hero rig, `scripts/blender/hero_rig.py` (E35-L2).

### 14.9 The battle renderer as built (D141–D148 · E35-L3, `v0.7.15-alpha.001` → `alpha.004`)

- **The locked 3/4 `diorama` lens (D141 · D145 · D146):** the battle scene is seen through one fixed
  **perspective** preset — `Projection.CAMERAS.battleDiorama` = the D146 **low shoulder lens**: yaw
  **-18°** (the lens sits behind the hero line) · pitch **17°** · **fov 38°** · distance 16 ·
  target `[1.80, 0.19, 0.68]` (D145 ran yaw -30° · pitch 29° · fov 30° · distance 18 · `[0, 0.3, 0.25]`;
  shipped at yaw 30° · target `[0, 0.85, 0]`); `worldDiorama` = yaw 30° · pitch 52° ·
  fov 30° · distance 20 · target `[0, 0.4, 0]` (for L4). A preset **with** `fovDeg` is
  perspective, without it orthographic; the ortho `battle` (yaw 0 · 22° · `viewHeight` 8.8) and
  `world` (yaw 0 · 55° · `viewHeight` 10.65) presets stay in the table as the fallback. Never an orbit.
  **Amended by D212 (§14.10, `v0.8.12-alpha.001`):** the battle lens is **front-on** now — `yaw 0° ·
  pitch 23° · fov 36° · distance 16 · target [0, 0.45, 0]` — and the slot tables + the backdrop plate
  below describe the D146 lens; §14.10 has the current numbers.
- **D144 is open:** the user signs off (or rejects) `battleDiorama` — now the D146 low shoulder
  lens — on the first `F5` of the 3D battle screen; `worldDiorama` is asked again at L4.
  Rejected → flip the battle `_preset` to the ortho lock. Accepting amends D121 / D136 / D137's
  "strictly orthographic" wording for that screen.
- **Crisp 960 × 460 stage, rendered at 2× (D142 + D145):** `Projection.STAGE` 960 × 460 — the
  game's own logical stage size — WebGL renderer `pixelRatio 1`, `antialias: false`; since D145 the
  WebGL canvas **and** its ink target render at `GL_SCALE` = **2** (1920 × 920, a true double
  resolution, not an upscale) and `_blit3D` maps it onto the logical 960 × 460 rect (smoothing on;
  1 : 1 when the backing store is 2×). `createOutlinePass({ sampleScale })` steps `uTexel` by
  `sampleScale` device texels so the ink ring keeps its 1-logical-px weight. The 2D stage backing
  store follows the on-screen width (`CanvasScale.stageScale` = max(DPR scale, ceil(cssWidth × DPR
  scale / 960)), capped at 3 — `main.js._syncStageScale()`). The pixel charm comes from the palette ramps, the
  6-tone toon bands and the 1 px ink outline, not from an upscaled 480 × 230 buffer (`BUFFER` stays
  as the 2D stage reference).
- **Toon surface + 3-light rig + hard shadows (D143 · D145):** `materials.js` — `makeToonMaterial`
  (6-tone ladder over the D122 palette), `makeLightRig` (key with a real shadow map at
  `BasicShadowMap` — hard-edged, no PCF blur · fill · rim; `yawDeg` turns the whole rig about Y so
  the key light stays **screen-top-left** when the lens yaws — the battle rig runs at
  `yaw - LIGHT_BASE_YAW` = -48°), `createRenderer` (no AA, pixel ratio 1, shadow map on); the blob
  disc (D138) stays under every unit — its lower-right offset is expressed in the camera's own
  right / ground-up axes (`battle3d.js` `blobOffsetFor`) so it still reads lower-right at any yaw.
- **Spotlight pre-tint (D143):** the 2D pass lays a **46 %** veil over the whole frame, so the 3D
  pass pre-tints its materials (`battle3d.js` `_spotTint`): the acting pair **× (1 + 0.75 · spot)**,
  everyone else **× (1 − 0.22 · spot)** — after the veil the actors stay bright while the table dims.
- **The battle layout (pure, headless-asserted):** `SLAB` **24 × 20** tiles with **`centerZ: 2`** (D148 —
  grown 4 tiles forward so the meadow runs past the bottom of the frame: world x −12 … 12, **z −8 … 12**;
  D145 was 24 × 16, D141 16 × 10 — `thickness` 0.2, `top` 0.004, the checker indexed from world
  coordinates) · `HERO_SLOTS` `[-4.0, 4.6] · [-2.8, 5.0] · [-1.6, 5.4] · [-0.4, 5.8] ·
  [0.8, 6.2]` (5, front-left, D146) · `ENEMY_SLOTS` `[1.8, -4.4] · [3.0, -4.8] · [4.2, -5.2] ·
  [5.4, -5.6] · [6.6, -6.0]` (5, back-right, 1.2 / 0.4 steps, D146) · `BOSS_SLOT` `[4.0, -4.0]` ·
  `FOE_FOCUS` `[4.2, -5.2]` (the point the hero meshes face — `facingFor` returns `atan2(dx, dz)` to
  it, so every hero turns AWAY from the lens; companions + foes keep 0) · `GL_SCALE` 2 ·
  `LIGHT_BASE_YAW` 30 · `PLATE_BACK` 15 (the backdrop plate sits behind the far slab corner, which
  lies 10.96 u along the D146 ray) · `blobOffsetFor` · `BODY` heights (hero 1.55 · companion 1.5 ·
  enemy 1.55 · recruitable 1.66 · boss 1.9) · `POSE_CLIP` (idle · walk · attack · cast · hit) ·
  `slotFor` · `bodyHeight` · `facingFor` · `cutoutKeys` · `heroIdentity` (the D128 piece per hero) ·
  `heroGear` (weapon / shield per archetype) · `stageGeo`. The D146 cast: **heroes** ~91 px tall,
  feet y 341–342, x **213–527** (clear of the left hero-card column, which ends ~x 148); **foes**
  44–50 px, feet y 170–190, x **429–551** (clear of the right log column); boss 61 px.
- **Battle HUD — bottom-centre commands, log on the right (D146, CSS only):** `#bottom-dock` is a
  pass-through layer (`inset: 0`, `pointer-events: none`) so the field keeps its taps; its **1st**
  `.panel` (Command) sits bottom-centre in `min(560px, 52%)` as a **3 × 2** `.cmd-grid`
  (`repeat(3, minmax(0, 1fr))`, CATCH / RECRUIT `grid-column: auto`), its **2nd** `.panel` (Combat
  Log) stays on the right edge at `clamp(228px, 25%, 300px)` with `.log-list` 190 px; ≤ 1150 px hides
  `.cmd-btn small`. `#party-strip` (hero cards, left) is untouched; `#turn-bar` sits in the
  **top-right** corner (T0087; B0002 tucks it `top: 8px; right: 8px; left: auto`, padding
  `3px 8px`, gap `6px`) so it stays clear of the action banner below it.
- **The action banner (D147 + B0002):** painted by `battleCanvas.js` `_drawBanner` (the 3D pass and the 2D
  fallback share it) — **11 px** Cinzel 600 in a **≥ 264 px wide, 24 px tall** box (D147 was 12 px /
  320 / 30; pre-D147 17 px / 560 / 42), text padding +28, top at `this.bannerTop` (constructor
  default 30; `battleUI._renderTurnStrip` measures the DOM strip bottom and pushes the exact
  clearance — `max(30, ceil(stripBottom * 960 / canvasWidth) + 6)` — every render, DOM-guarded).
- **The ground is attached to the bottom of the frame (D148):** at the D146 lens the old z +8 near
  edge crossed the stage bottom-right (x 242 → y 330 at screen x 959) over a dark void, so the table
  read as a floating island. The slab now runs to **z +12** — `_buildSlab()` translates the plane and
  its skirt by `centerZ`, the checker row index is `floor(z + 8)` (world-anchored, every old tile
  keeps its colour); the bottom stage row unprojects to **z 10.56** (10.91 at the widest sway) and the
  near edge projects to **y 591** at screen x 959 (556 swayed) — off the 460 px stage. The far edge
  stays z −8 (`PLATE_BACK` 15), the slab's **right edge (x 12)** is still visible above the log until
  the backdrop pass.
- **The renderer contract:** `RPG.Render3D.Battle3D.create(canvas)` / `.Renderer` **extends**
  `RPG.Render.BattleCanvasRenderer`; the 3D pass draws first (slab · backdrop plate · units · ink
  pass), blits 1 : 1, then `Base` draws every 2D HUD layer on top (the 2D that stays: busts D132,
  icons D133). No THREE / no WebGL → one **"staying on the 2D battle canvas"** warning and every
  gated method delegates to the base.
- **Not yet built (→ L5):** the monster meshes (D135) — every monster is its PNG cutout; the other
  weapon-family gear meshes (D127 — `hero_rig` carries `weapon_sword` + `shield_round` today);
  backdrop props / parallax.

### 14.10 Straight Horizon — the front-on battle lens, the far edge and the timelapse (D212–D214, `v0.8.12-alpha.001`)

**Background context.** At the D146 lens (yaw −18°) the table was seen from a shoulder, so the slab's
far edge (z −8, x ±12) projected to y **196.9** on one side and **151.9** on the other — the horizon
was a diagonal that read as a tilted table rather than a world. The user asked for a straight far
edge with something behind it (D212 · D213) and for the work to be captured as screenshots for a
timelapse (D214).

- **The lens (D212) — supersedes D146's yaw:** `Projection.CAMERAS.battleDiorama` = `yaw 0° ·
  pitch 23° · fov 36° · distance 16 · target [0, 0.45, 0]`. The slab's far edge sits at **y 148.46 at
  both corners** (x 119…841, pixel-identical left and right); heroes ≈ 84–93 px tall at y 374–439,
  foes ≈ 49–52 px at y 163–179, boss ≈ 65 px, hero / foe ratio 1.62, every slot on the slab. The
  ortho `battle` preset (yaw 0 · 22° · `viewHeight` 8.8) stays as the fallback.
- **The re-flattened cast (`battle3d.js`):** `HERO_SLOTS [-4.8, 4.9] · [-2.6, 5.2] · [-0.4, 5.5] ·
  [1.8, 5.8] · [4.0, 6.1]` (a level row low in the frame, clear of the left hero-card column ending
  ~x 148) · `ENEMY_SLOTS [0.4, -4.6] · [1.7, -5.0] · [3.0, -5.4] · [4.3, -5.8] · [5.6, -6.2]` (1.3 /
  0.4 steps) · `BOSS_SLOT [2.4, -4.2]` · `FOE_FOCUS [3.0, -5.4]` (the mean of the enemy row — the
  point `facingFor` turns each hero mesh to; under yaw 0 the last hero slot wraps to −3.0549 rad, so
  the facing check is a monotonic fan off straight-away, not `facing4 > facing0`).
- **The horizon group (D213) — nothing black above the line:** `HORIZON` config + pure helpers
  `horizonSky()` · `horizonBands()` · `horizonWall(cam)` · `frameAtZ(cam, zW)`, built as one
  `noInk` group in `battle3d.js` `_buildHorizon`:
  - **4 haze bands** — nested rectangles around the slab, `stepOut` 3 tiles larger each, `stepDown`
    0.02 lower each, `Pal.mix(moss → slate)` at `steps: [0.20, 0.40, 0.58, 0.72]`
    (`#35422f · #2e3b2f · #283430 · #242f30`, z −11 / −14 / −17 / −20) — the D210 sea-band convention,
    stepped, never a smooth fog (D122).
  - **the far wall** — a single quad at **z −16.10**, **41.52** wide, **5.00** tall (foot `wallFoot`
    0.5 sunk below the ground, head `wallHead` 0.5 above the frame's top row at that plane), carrying
    the **top 23.6 %** of the 576 × 294 arena backdrop (`repeat.y` 0.236, `offset.y` 0.764 — sky,
    trees, the cavern roof; `picAspect` 576 / 294) so the picture runs off the top of the frame.
  - `scene.background` = `horizonSky()` — `Pal.mix(moss → slate, 0.80)` = `#212c30`, the same tone as
    the wall's base, so there is never a black sky gap at any pitch or sway.
  - **Depth + ink:** the bands and the wall are unlit `MeshBasicMaterial` in the `noInk` group; the
    **wall writes depth** so the outer bands (out to z −20) can never paint over the picture, and the
    wall foot meets the ground at the same world z the apron starts, so the depth field stays
    continuous across the seam and the ink pass fires no ring along it.
- **The timelapse rule (D214):** `scripts/capture-shot.js <url> [name] [--size=WxH]` — headless Edge
  (Chrome fallback) `--screenshot` into `docs/timelapse/<date>-<session>-<nn>.png`; the rule lives in
  the `.clinerules` **file** (`## Timelapse (D214)`): one shot after every verified step, at minimum
  the style sheet / sample page and the live game screen.
- **D89 style sheet:** `docs/samples/e35-straight-horizon.html` (+ `docs/samples/sheet.js`) — the
  before / after lens, the far edge at 4×, the three arena pictures on the wall, the numbers. The
  page must list the 5 embedded texture data files (`assets/textures/battle_meadow|battle_shrine|
  battle_cavern|enemy_goblin|enemy_slime.js`) **before** `sheet.js`, because over `file://` the
  TextureStore's lazy script inject resolves relative to the page and would otherwise miss them.
- **Links:** `src/render3d/projection.js` (`CAMERAS.battleDiorama`) · `src/render3d/battle3d.js`
  (`HORIZON` · `HERO_SLOTS` · `ENEMY_SLOTS` · `BOSS_SLOT` · `FOE_FOCUS` · `_buildHorizon`) ·
  `scripts/smoke-test.js` block **G3** · `scripts/validate-art.js` lens table · `docs/f5-checklist.html`.
- **Open questions for development:** `worldDiorama`'s pitch (D158) is still signed off only on the
  world sheet · the horizon bands are a fixed moss → slate ramp — an instance (`slate` → `night`) or
  a future arena biome needs its own `HORIZON.base` / `.haze` pair · nothing parallaxes yet (a
  later pass may let the wall track the 2D camera sway).

### 14.11 Faction architecture & props — the Blender modelling guide (Gemini Doc "IMPROVEMENTS_GEMINI — Redraft", Cycle Patch #2, item 11 — 2026-12-18)

**Background context.** Gemini's companion block to `GENERAL_BIBLE.md` §3.10 turns the cultural matrix into a
**modelling** guide: modular box-modelling with silhouette-first geometry and **material slots mapped to the
world palette**, matching the 1 × 1 u grid and the low-poly mobile / web budget (`bridge_span.py` → `.glb` →
`.js`, ~144 tris, D140 / D125). Nothing here is built yet — it is the sheet the faction kits are authored
against when an epic asks for them (E71's four NPCs, E72's silhouette / beacon props, E64's faction buildings).

**Decision-making context — the shared setup (match the overworld pipeline, §14.2 / §14.4):**
- **Scale & units:** metric, **1.0 unit = 1 tile (1 × 1 u)**, origin at **bottom-centre** (Z 0 = ground level,
  or −0.32 u sunk into water, the `STEP.WATER` depth).
- **Shading:** **flat shading** so crisp planes catch the directional light and the `dot(normal, up)`
  edge-readability read (D224).
- **Material slots — no UV textures:** named slots (`stone` · `stone_dark` · `wood` · `iron` · `brass` ·
  `parchment` …) that the loader maps to world palette colours (`world3d.js` `PROP_TINT_KEYS`, D122 stepped palette).
- **Triangle budget:** **100–250 tris** per modular tile / building facade, **20–60 tris** per prop (post, crate, jar, weight).

**The four kits (one silhouette each, readable before any dialogue loads):**

| Faction | Silhouette & material | How to build it in Blender (box modelling) |
|---|---|---|
| **Foundry / Audit-Minded** | stepped brick / stone gables, iron tie-rods, numbered lintels, narrow ledger windows | **Gable:** Cube 1.0 × 0.25 × 1.2, four vertical loop cuts along the gable edge, extrude alternate strips up in crisp 0.15 u stair-steps · **window:** tall narrow 0.12 u rectangle, inset (I), extrude inward −Y 0.06 u, proud (+0.02 u) horizontal lintel box · **tie-rod:** thin rotated plane / flat cube 0.08 × 0.02 × 0.08 as an X or S anchor plate (`iron` / `stone_dark`) · **props (20–40 tris):** stacked flat boxes with a chamfered top bar for the ledger desk, a 6-sided cylinder for brass weights |
| **Choir / Archival-Liturgical** | thick ashlar walls, acoustic vaults, recessed niches, wax-sealed plaques | **niche:** thick wall block 1.0 × 0.35 × 1.4, vertical loop cut down the centre, bevel the top opening (Ctrl+B, 2–3 segments) or raise the centre vertex for an arch, extrude inward 0.15 u · **vault:** 6-sided cylinder, delete the bottom half, scale slightly in Z, bridge the open front faces or solidify 0.05 u · **plaque:** thin flat cube 0.25 × 0.02 × 0.35 (`parchment`) flush on the wall + flattened 6-sided cylinder at the bottom corner for the wax seal |
| **Wardens / Frontier-Watch** | batter-walled stone, storm shutters, tarred oak, signal brackets | **tower:** cube 1.0 × 1.0 × 1.6, select the top 4 vertices and scale inward to 0.82 for the wind-scoured batter · **parapet:** inset the top face (I, 0.12), extrude the outer ring up 0.18 u, 2–3 loop cuts per side, alternate the teeth for chunky crenellations · **shutter / bracket:** thin angled cube flaps rotated 30–45° outward (`wood` = tarred oak); an L-shaped bracket (2 joined boxes) off the parapet corner for hanging beacons / lanterns |
| **Canopy / Refiners & Salvagers** | terraced courtyards, louvered vents, glazed cisterns, reed screens | **terrace:** platform 1.0 × 1.0 × 0.3, duplicate, shrink to 0.7, raise 0.25 u, carve a 0.08 u-wide / 0.04 u-deep groove along the edge for the moss-trapped drainage channel · **louver:** 3–4 thin horizontal slats tilted 35° on X inside an Array modifier (applied before export) instead of cutting holes · **cistern / screen:** 8-sided cylinder tapered inward at the top with an inset top face and a tiny lid knob; a thin angled plane / box framed by 2 timber poles (~12–24 tris) |

**Export checklist (every script, D140):** apply transforms (`Ctrl+A` → all transforms, rotation 0,0,0 ·
scale 1,1,1) · keep quads / tris clean (the glTF exporter triangulates) · **recalculate normals outside**
(`Shift+N`) so the `dot(normal, up)` read and backface culling never invert a wall · export **glTF 2.0
(.glb)** with apply-modifiers and selected objects only (no cameras, no lights) — scriptable with `bpy`, as
`scripts/blender/bridge_span.py` already is → `node scripts/convert-3d-model.js` → `assets/models/<name>.js`.

**System / lore links.** `GENERAL_BIBLE.md` **§3.10** (the cultural DNA this kit set models) · §14.2 / §14.4
(the rig and mesh conventions, D126–D148) · §14.5 (world props) · §14.8 (`bridge_span` and the `=` bridge tiles) ·
`src/render3d/palette.js` + `world3d.js` `PROP_TINT_KEYS` (the material-slot → palette map) · D140 (Blender
Python only, D157 keeps it) · D112 (a new kit is written into this bible before it is built).

**Open questions for development.** (1) Which kit is built first — recommend the **Foundry** kit for E71's
Clerk Bramwell (one gable facade + ledger desk + weights, the cheapest read on the world lens). (2) Whether
a kit ships as **one building mesh per faction plus prop models** (recommended) or a tileable facade set.
(3) Whether the six material slots stay fixed or gain `brass` / `parchment` variants per kit — the palette map
reads `PROP_TINT_KEYS`, so a new slot needs a token there first. (4) Whether any of this is 2D-paused under
D121 — no: meshes are the live path, the busts are the paused part.

### 14.12 The roaming monster meshes in the world (E76 — filed 2026-12-19)

**Status: planned (no mesh yet).** The world / instance pass still draws every roaming monster
and the companion as a flat PNG cutout billboard (`world3dRenderer.js` `_spawnBillboard`, D129);
this sheet is what the six `mon_*` scripts are authored against (D135 · D216, two batches) and
what the world renderer spawns once they land — the same **real mesh → D215 placeholder → PNG
cutout** order battle already uses (`battle3d.js` `_spawnMonster`). The D215 shapes
(`src/render3d/monsterPlaceholders.js` — `BY_SPECIES` · `SPRITE` · `speciesOf` · `make` ·
`makeMesh`) already map every sprite key to a species; Part A (placeholders in the world) needs
no new art and no style sheet.

**Shared conventions (all six — §14.1 / §14.2 apply):** 1 tile = 1.0 u · origin at the feet,
front = +Z · flat-shaded chunky parts · **flat-shaded slot materials** (no UV textures) named
`bone` · `blight` · `spectre` · `body` · `dark` · `crown` — the map `MonsterPlaceholders.meshTint()`
already applies (`bone → bone` · `blight → blight` · `spectre → spectre` · `body → bone` ·
`dark → night` · `crown → brass`); a blob shadow (D138) is added in code, never baked; clips
`idle` · `walk` · `attack` · `cast` · `hit` (D128 names — `walk` optional for the roaming glide,
the world uses `idle`); **≤ 2 k tris** per mesh (world-scale budgets: aim 300–600).

| mesh (D216) | species · display name | batch | silhouette (D215 shape) | world height (`SIZE`) | where it roams |
|---|---|---|---|---|---|
| `mon_carrion` | `blighted_carrion` · Severed Husk | 1 | **ooze** — a low sagging heap: stacked blobs sunk into a puddle base, one bone shard poking out; `blight` + `bone` + `dark` | 1.4 u (`monster`) | Whispering Woods (`woods_slime_1`) |
| `mon_revenant` | `skeletal_revenant` · Unclaimed Frame | 1 | **soldier** — a gaunt upright bone-frame: ribcage slab, thin limb boxes, a ragged shoulder plate; `bone` + `dark` | 1.4 u (`monster`) | Whispering Woods (`woods_goblin_1`) |
| `mon_wraith` | `blightwing_wraith` · Torn Cherub | 1 | **wraith** — a floating torso with two ragged wing planes, no legs, tail taper; `spectre` + `dark` | 1.4 u (`monster`) | Woods + Sinistral Peak (`woods_drake_1` · `tower_drake_1`) |
| `mon_behemoth` | `ossuary_behemoth` · Calcified Choir | 2 | **brute** — a wide quadruped/hunch of stacked ossuary slabs, heavy shoulders, short legs; `bone` + `blight` | 1.4 u (`monster`) | Sinistral Peak (`tower_golem_1`) |
| `mon_wayay` | `wayay` · Wayay | 2 | **spirit** — the floating crescent spirit: core orb, two trailing fins, a halo ring; the `wayay` palette tones already in `monsters.js` (`body` · `bodyHi` · `bodyShade` · `core` · `aura` · `eye`) | 1.05 u (`companion`, the player's side) | the companion — every area |
| `mon_sovereign` | `hollow_sovereign` · The False Demiurge | 2 | **sovereign** — the tall crowned dread-lord: long cloak block, crown spikes, one raised arm; `dark` + `crown` + `blight` | 2.35 u (`boss`; crimson `BOSS_LIGHT` pool in code) | Sinistral Peak boss (`tower_boss_1`) |

**Per-model checklist (every script, D140):** `scripts/blender/mon_<name>.py` → headless Blender
5.3 → `assets/models/mon_<name>.glb` → `node scripts/convert-3d-model.js` →
`assets/models/mon_<name>.js` (lazily injected, D125 — no `?v=` change) · origin at the ground
contact, scale applied, no cameras / lights / Draco · recalculate normals outside · material slot
names exactly the six above · clips present under the D128 names · a failed load falls back to the
D215 placeholder, then the PNG cutout (D129) · a world actor keeps its face from `mon.facing`
(`_placeActor`), the blob shadow, and the boss keeps its crimson pool.

**The T0137 monster mesh v2 look pass (2026-12-28, `dev2-media`).** All six `mon_*` meshes rebuilt via the new shared `scripts/blender/mon_kit.py` kit — 17-bone `MonsterRig` (identical bone names, so `Units.cloneRig` keeps working), `loft()` ring-loft silhouettes, rigid weights, `bevel.py` smooth + weighted-normal finish, the 5 STEP clips at the shipped durations, and per-species tint-slot subsets (the degenerate carrier triangles of the Ticket 36 batch are gone; `meshTint()` still maps every used slot):

| mesh v2 | tris (budget 2000) | finish | tint slots used | silhouette |
|---|---|---|---|---|
| `mon_carrion` | 1576 | chamfer 0.008 | `blight`+`bone`+`dark`+`spectre` | Severed Husk blight heap: puddle skirt, stacked mound lofts, exposed rib bars, back bone shards, hunched skull + dark maw |
| `mon_wraith` | 1940 | chamfer 0.008 | `spectre`+`dark` | Torn Cherub floater: ghost tail taper, ragged wing blades + spars + tatters, dark hood over a pale mask, chest hollow + core |
| `mon_behemoth` | 1340 | width=0 smooth | `bone`+`blight`+`dark` | Calcified Choir hunch brute: ossuary slabs on the hump, blight gut + sacs, rib spikes, knuckle-walking fists |
| `mon_sovereign` | 1200 | width=0 smooth | `dark`+`crown`+`blight`+`bone`+`spectre` | False Demiurge boss (~2.35 u): floor-length robe, brass belt + shoulder crowns + collar, long cloak, skull-mask, 5-spike crown, raised right arm |
| `mon_wayay` | 492 | width=0 smooth | `spectre`+`body`+`crown`+`dark` | the Wayay spirit (~1.05 u class): wisp tail, two-ring body orb, two swept fins, 8-block brass halo, dark eyes |
| `mon_revenant` | 876 | width=0 smooth | `bone`+`dark` | Unclaimed Frame: thin bone frame, rib bars + sternum + dark hollow, spiked dark shoulder plate, 9-gon saw-blade on the left hand |

`convert-3d-model.js --check` PASS. Dev 1 merge to-dos: re-enable the `wayay` + `skeletal_revenant` species→model mapping in `monsterPlaceholders.js` (the T43 revert) and re-pin any G11/D216 smoke/validate asserts naming the mesh set; visual sign-off per species in-game F5 (world + battle).
**Open questions for development.** (1) Whether the roaming glide needs a real `walk` clip on the
six (recommended: yes for the three batch-1 walkers — the carrion, revenant and wraith slide/step
across `stepInterval` 0.65–0.72 s — and `idle` only for the others). (2) Whether the placeholder
Part A ships alone first (recommended — it needs no style sheet, D215 is signed). (3) Whether
`mon_wayay`'s `companion` size (1.05 u) is also right for the wild Wayay cutout never seen in
the world (yes — only the companion shows). (4) The 12 planned species (Round 3.2, §5A) reuse
this sheet's rows when their art lands (E58 F-09) — no new sheet needed.

### 14.13 Faction Looks — the four palettes and the unclaimed guardrail (E77 — notes filed 2026-12-19, sheet waits on D252)

**Status: notes + the shared D89 sheet built 2026-12-19 (D252 answered — one shared sheet; `docs/samples/e77-faction-looks-sample.html`), awaiting sign-off; nothing wired.** Gemini Doc "(4)" (2026-12-19, 18:04–18:09 CET) filed four faction
art-direction specs for **E77 "Faction Looks"** (Patrick Review list item 24) — each a narrow material + architectural
era, deliberately avoiding the generic trope of its kind — plus one **guardrail** note listing the palettes left
unclaimed for future factions. They are the colour / prop-cue half of the §14.11 faction kits: §14.11 says **how**
a faction's kit is modelled (box modelling, flat shading, slot → palette), this section says **what it looks
like**. The shared D89 sheet that swatches them side by side is **`docs/samples/e77-faction-looks-sample.html`**
(built 2026-12-19 — D252 answered: one shared sheet); nothing is built or wired before that sheet is signed.

**Shared rules (all four — §14.1 / §14.11 apply):**
- **Palette → tokens first.** A faction tone only becomes a mesh/sprite colour once it has a token in
  `src/render3d/palette.js` (`Pal.COLORS`) and, for a Blender slot, an entry in `world3d.js` `PROP_TINT_KEYS`
  (the §14.11 open question 3: a new slot needs a token there first).
- **Mobile budgets (D244):** vertex-coloured limestone / soot / AO tint beats extra materials; **one instanced kit**
  per faction (arch · pillar · stair block · candelabra, or the faction's equivalent); light pools and candle halos
  are **sprites + the existing glow texture** (`world3d.glowTexture`) — **no bloom, no real particle systems**;
  fog / AO tints pull toward the faction's shadow tone (never flat black).
- **Anti-trope is part of the spec:** each faction names what it must **not** look like — the trope is the easy read,
  and the spec is the refusal of it.
- **Territory only.** A faction's kit is wired when its block or interior lands: the **Foundry block** top-left of
  the 3 × 3 grid (E74), **E45 Factions** (E45 → E49), the **E50** POIs, the Elcid interiors.

| Faction (data id) | Era / reference | Walls & floors | Accents | Light over shadow | Prop cues | Landmarks | Mobile notes | **Not** |
|---|---|---|---|---|---|---|---|---|
| **Covenant Choir** (`choir`) | gold & Byzantine purple | polished marble `#E5DAC3`–`#C6B79B` | burnished gold `#C9A24B` / `#D4AF37` · Byzantine purple `#4A1F5C` / `#321542` | amber candle pools `#FFB84D` over plum-indigo shadows `#160E1F` | processional gilded staircases · gilded arches · floor candelabras | Covenant Chapel (Elcid) · Cloister of the Seven Forks · Redaction Scriptorium | candle-halo **sprites** (no bloom) · vertex AO pulled to purple · one instanced kit (arch · pillar · stair block · candelabra) | — |
| **Ashbound Foundry** (`foundry`) | soot-clinker, stamped brass & sodium gaslight — Hanseatic / Ruhr industrial bureaucracy | umber-charcoal brick `#2A2623`–`#3E3834` · iron grating `#1E2022` | muted brass `#B08D57` · ledger-parchment `#D8D0BE` | sodium yellow-ochre `#E5A93B` over soot-grey `#121417` | stepped-gable facades · iron tie-rods · hanging scales · punched-card sorters | Klockhaven · Quota Viaduct (Weigh-Gate) · Punched-Card Vault · Debt-Writ Foundry · Elcid Foundry Annex | soot **baked into vertex colours** · instanced grating, gable caps, gas-lamp cages | molten lava · red-and-black factory tropes |
| **Lantern Wardens** (`warden`) | salt-crusted basalt, tarred timber & sea-fret teal — North Sea beacon architecture | wet basalt `#3A4147`–`#535C63` · tarred driftwood `#231F1D` | worn brass `#9E824C` · raw hemp `#C2BCA8` | tallow / oil amber `#F29F3D` against sea-fret teal fog `#2A3F47` / `#4D666E` | batter-walled towers · iron storm-shutters · gimbaled lanterns | The Uncounted Lighthouse (Beacon Zero) · Maren's Cistern Outpost · Torg's Wick · The Deprecation Bell | AO toward muted **sea-teal** (not black) · instanced batter-wall wedges, bracing, lantern rigs | bright-blue ice / frost tropes |
| **Verdant Canopy** (`verdant` — id renamed from `wildgrove` 2026-12-19, D265) | sun-baked limestone, glazed verdigris & amber resin — Levantine / Mediterranean apothecary terraces | travertine `#D4C3A3`–`#B89F7D` · aged cedar `#7A5238` | glazed verdigris `#3B7A6F` / `#28544D` · spore-chartreuse `#C8D94E` · amber `#E09F3E` | over terracotta-umber `#261B18` | stepped stone cisterns · cedar louvre screens · glass distillation flasks | Salt-Cask Reach · The Fermenting Cellars · The Moss-Trapped Dyke · Paracels' Apothecary Cellar (Elcid) | vertex-coloured limestone + **one shared glaze trim sheet** · unlit liquid planes · spore-mote **billboards** | bright emerald druid-forest tropes |

**Unclaimed design territories (the guardrail — [REFERENCE], reserved for future factions; none of the four above
uses them):** crimson / lacquer / obsidian · alabaster / cobalt / silver · bleached bone / terracotta / sun-scorched
sand · lush deep emerald / primal timber · iridescent / monochrome / void-chalk.

**System / lore links.** `GENERAL_BIBLE.md` §3.3 (the faction list) · §14.11 (the shared box-modelling + slot
rules) · E74 (the 3 × 3 block grid — the Foundry block top-left) · E45 Factions · E50 POIs · `src/data/worldMaps.js`
(`RPG.Data.WORLD_NAMES` keys `foundry` · `choir` · `warden` · `verdant` — the faction-specific world names, E51 /
D249) · D112 (a new style is written into this bible before it is built) · D244 (mobile budgets) · D89 (style sheet
first).

**Open questions for development.** (1) **D252 ✅ answered 2026-12-19** — one shared sheet for all four; the sheet is
built (`docs/samples/e77-faction-looks-sample.html`) and awaits its sign-off. (2) Whether the four palettes land as new
`Pal.COLORS` tokens now or only when each kit is built (recommended: at build time, so the palette does not carry
unused tones). (3) Whether a faction's kit reuses the §14.11 material slots or adds a per-faction tone set
(recommended: reuse the slots; the faction colour comes from the swatch, not a new slot). (4) Whether the four
landmark names above are display names only for now (yes — ids and save keys unchanged).

### 14.14 Diegetic Motion — the batch-1 motion spec (E72, D236 · shipped `v0.8.19-alpha.001`)

E72 "Diegetic Motion" batch 1 (autopilot 2026-12-19) ships **no new art files**: everything is code-built in
`src/render3d/worldMotion.js` (`RPG.Render3D.WorldMotion`) with the §14.4 / §14.5 budget rule (D220 — a time value, a
handful of quads, three tiny meshes; no particle systems, no new lights, no extra shadow casters, no PNG). This block is
the record of what is on screen so a later pass (batch 2 framing · a private mesh batch) has the numbers.

| item | where | what it is | the clock | parameter |
|---|---|---|---|---|
| **Beacon breath** | Elcid Village square `(12, 6)` | one additive ground decal — 64 px canvas radial gradient (`rgba(255,255,255,1)` → 0), tinted `[245, 172, 72]` | opacity `0.22 × (1 ± 0.16 · sin(t / 3.6 · 2π))` | `beaconRadius` (default **2.6 u** — the later Brass Lamp Oil / Tether or Mirror-Tax wipe-count hook) |
| **Chimney smoke** | Elcid inn roof (`building` prop, 3 columns at `±0.31 · w`) | 3 camera-facing quads, canvas puff gradient (`rgba(226,224,218,0.9)` → 0), `noInk`, `depthWrite: false`, `alphaTest` off | 4.6 s loop: rises `2.2 u`, grows ×1.9 from `0.46 u`, fades to 0; `drift` +0.18 u in X | — |
| **Lantern sway** | every surviving bridge post (the sceneWorld `rails` mask: 4 north bridge · 4 south bridge · 4 east causeway = **12**, `LANTERN.max`) | pivot group at the post top (`y + 0.34`): a `0.075 × 0.10 × 0.075` toon box in `Pal.COLORS.ember` + a `0.42 u` additive halo quad (`[245, 172, 72]`, opacity 0.5); `castShadow: false`, `noInk` | pendulum `rotation.z = ±9°`, period 2.4 s, phase `i · 1.7` | — |
| **Spore / dust motes** | Whispering Woods (theme `woods`, walkable tiles) + the overworld's `w` / `g` tiles — **18** (`MOTES.count`) | additive quads `0.11 u`, glow gradient tinted `[207, 230, 164]`, opacity 0.42, `noInk` | X / Z sine drift (`0.45` / `0.30 u`), upward loop `0.30 u` over 7.5 s, per-mote speed 0.7–1.3 | — |
| **Moored boats** | the Elcid river by the two fishing spots — water tiles `(5,2)` · `(5,9)` · `(4,3)` · `(4,8)` (ordered candidates) | low-poly group: hull box `0.24 × 0.10 × 0.50` (`timberBridge`), 4-sided bow cone `r 0.12 × 0.22` at `+Z 0.35`, thwart `0.20 × 0.03 × 0.08` (`ochre`); `castShadow: false`, **no blob** (rides the water — the node_fishing rule) | bob `±0.03 u` (2.6 s) · roll `±4.5°` · yaw ±4° | `boats` (default **3**, `max` 4 — Mirror-Tax Tier 1 flips it to 4) |

**Rules kept:** D122 (stepped palette / 1 px ink — the boats are toon material, the glows are additive and `noInk`);
D129 / D139 (a missing texture never blanks — a null canvas skips the glow / puff elements, the rest still build);
D141 (the lens never orbits, so the camera-facing quads are faced once at build); `world3d.js` adds nothing for a map
with no anchors (the dungeon frame costs nothing). **Not in batch 1 (batch 2):** silhouette ridges / dead pines, road
caps + signposts, the Elcid anchor + Whispering Woods skyline, the scrolling weather overlay — a D89 sheet first (D236).

### 14.15 Diegetic Motion — batch 2: framing & drift (E72, D236 · D264 ✅ signed off 2026-12-19 · sheet built 2026-12-19)

E72 "Diegetic Motion" batch 2 (the **framing + drift** half of D236 — batch 1 shipped `v0.8.19-alpha.001`) ships **no new art
files** either: like batch 1 everything is code-built under the D220 budget (a time value, a handful of quads, no particle
systems, no new lights, no extra shadow casters, no PNG). **The D89 gate for this batch is
`docs/samples/e72-diegetic-motion-sample.html`** — every frame rendered live from the real `OVERWORLD_MAP` through
`sceneWorld.js` + `world3d.js` at the shipped D253 lens (pitch 40° · distance 32 · fov 30° · AHEAD 1.5 u · the soft
ocean-edge clamp). **D264 ✅ signed off 2026-12-19 — all four as drawn** (silhouette ridges + dead pines · road caps/shoulders/signposts · skyline anchors · the streak overlay). **The wiring is the next ▶ build.**

| item | where (the shipped 36 × 28 grid) | what it is | parameters |
|---|---|---|---|
| **Silhouette ridges** | just OUTSIDE the north border — the **24** north-rim columns (first land row ≤ 3): 16 mountain · 2 highland · 6 plain | extra dark ground columns behind the rim, **2** deep: the near band `mountain` → `night` **40 %**, the far band **68 %**; the height steps off the rim tile's own kind — `1.30 u` behind `^` · `1.10 u` behind `s` · `0.82 u` behind a plain gap, `−0.42 u` per step, ± `0.11 u` hash (`WorldMotion.hash`) — **48** columns | `RIDGE { depth: 2, rimRow: 3, near: 0.40, far: 0.68, step: 0.42, lift: 0.22 }` |
| **Dead pines** | one per third rim column on the near ridge column — **8** (`RIDGE.pines`) | a camera-facing silhouette quad (code-drawn canvas, `Palette.INK` `#090b10` at 0.88 — no PNG), 16–34 px tall at the frame's own scale, leans by hash | `RIDGE.pines` |
| **Road caps** | the **7** road tiles that meet a bridge `=` or a gate `V` / `G` / `D` — the Elcid door `(13–14, 8)` · the north bridge `(13–14, 5)` · the east causeway elbow `(28, 10)` · the south bridge `(13–14, 16)` | the tile's own vertex colour blended **50 %** toward the neighbour it meets (`Palette.bridge` `#4d5561` at a bridge, `Palette.meadow` `#2d3b2d` at the village door) — no mesh, the existing ground boxes | `CAPS.mix = 0.5` |
| **Worn shoulders** | the **67** ground tiles touching a road (35 plain · 19 tall grass · 9 woods · 4 highland) | each tile's colour blended **30 %** toward `Palette.road` (`#4b4946`) — the taper that reads the road into the grass | `CAPS.shoulder = 0.30` |
| **Signposts** | the two forks on the shipped road — the east road's elbow **`(29, 10)`** and the south T **`(14, 20)`** | a dark post (`grip` `#4a3423`) + an `ochre` (`#8a6a3c`) board with a 2 px ink arrow — two tiny toon props, no shadow caster | `SIGNPOSTS = [[29, 10], [14, 20]]` |
| **Elcid anchor** | behind the village gate `(13–14, 9)` | a faint vertical tower silhouette — the sheet's box stand-in `0.62 × 3.5 u` in `night` `#0d1016`, `0.85 u` back; the real silhouette would be a mesh (D140) or a vertex-coloured shape | `ANCHORS.tower` |
| **Whispering Woods arch** | behind the grove gate `(22–23, 5)` | two `0.34 × 2.6 u` posts at ± `1.22 u` + a `0.95 × 0.5 u` crown in `hazeDeep` `#101520`, `0.35 u` back — the skyline rises a storey at the grove | `ANCHORS.arch` |
| **Streak overlay (👉)** | the 2D overlay pass over the whole 960 × 460 frame | **26** pale dashes (`rgb 200,214,224` · α `0.12` · `46 px` · `10.6°` lean · `9 s` loop) scrolling on one code-drawn canvas texture — **0 WebGL cost, never fogged (D218)** | `DRIFT` |
| **Fog tint drift (alt)** | the E69 fog uniforms (per zone — Elcid vs the Woods) | the far bands one step deeper: fog colour `hazeNight` `#0b0e17` · amt `0.10 / 0.20 / 0.34 / 0.50` · edges `32 / 38 / 44 / 50 u` · height `2` (the shipped E69 values: `hazeDeep` `#101520` · `0.08 / 0.16 / 0.28 / 0.42`) | `FOG_DRIFT` |

**Rules kept:** D220 (budget — the ridges are toon ground boxes, the pines / overlay are additive-free 2D or `noInk` quads,
no new light, no shadow caster); D218 (a floating overlay is drawn on the 2D pass, never fogged); D122 (stepped palette /
1 px ink — every tone is a `Palette.COLORS` entry, the signpost board carries the 1 px ink ring); D140 (a ship-able
silhouette mesh comes from a `scripts/blender/*.py` script); D129 (a missing picture never blanks the frame);
`world3d.js` adds nothing for a map with no anchors. **Not in batch 2:** the full five-state weather — **E80 "Skies of
Alefia"** (its own D89 sheet, D255–D257 ✅) · the stepped mountain kit — **E78 "Stepped Ridge"** · the island expansion /
further lens change — **E79** (D254) · the E74 Watchtower is a separate building, the Elcid anchor here is the far
backdrop only. **D264 ✅ signed off 2026-12-19** — the wiring lands as one patch on
`worldMotion.js` (or a small new sibling module) + `sceneWorld.js` / `world3d.js` + the 2D overlay pass, with smoke block
**G31** + a new F5 block.




### 14.16 The 2026-12-20 Elcid redesign & monster inbox (E81 · D266–D275)

**Status: reference concepts — filed, nothing generated.** Eleven artworks the user added on 2026-12-20 live in the **untracked** folder `assets/Sinistral Chronicles — Visual Concepts & Style Sheets/` (leave it untracked — the user's asset drop). They are painted concept art, not the pixel / 1 px-outline cutout style of §1 / §5: treat them as design canon for the Blender meshes (§14.2 · §14.12) and the D129 cutouts, never as shipping sprites. Palette check: every sheet lands on the E77 Faction Looks palettes (§14.13) — Foundry soot/brass, Choir gold/purple, Canopy chartreuse/amber, Wardens sea-teal/amber — no new quadrant claimed.

**The town anchor map (E81).** `Elcid_Village_Expanded_TopDown_Grid.jpg` — the 64 × 60 tile sheet; the anchor table, districts and doorway pairing live in `GENERAL_BIBLE.md` §5.13 (shipped in code as `instance_elcid`). Its companion night-street plate `Elcid_Village_3D_Street_Scene_Concept.jpg` is the village night look (D273): cold slate shadows, warm brass lamps, purple-gold Choir banner, the north gatehouse + the chapel spire — and the user's after-note: **later the nights go darker and more uncomfortable**. `Phenomenon_Gate_Approach_Grimdark_Exploration_Mockup.jpg` (gibbets, hanging cages, ruined arches, floating shards) is **reference art only** (D274) — not a named zone and no battle backdrop.

**Character assets & props — `Sinistral_Chronicles_3D_Asset_Style_Sheet.jpg` (D275).**
- **Characters (the design look for five canon faces):** *Rugged Swordsman* = **Kael** · *Storm-Rod Mage* = **Mirabel** · *Hooded Dagger Rogue* = **Vesper** · *Lantern Warden* = **Virgil the Unlit** · *Foundry Blacksmith* = **Master Tubal** (bare-headed, leather apron, hammer, ember light).
- **Environment & props (the E77 faction props, now drawn):** *Covenant Choir Arch* (white marble + gold trim + purple-gold banner — the Chapel precinct) · *Ashbound Foundry Wall* (dark brick + hanging brass scales — the foundry, and a natural Sera shop sign) · *Lantern Warden Beacon Post* (stone post, brass lantern — the **target look** for the E81 brass-lamp streetlamps, D268) · *Verdant Canopy Apothecary Bench* (travertine + verdigris glassware — Selina's Apothecary & Gardens).

**The monster style sheet — `Sinistral_Chronicles_Monster_Boss_Style_Sheet_PoE.jpg` (D275).** Five monsters, all on octagonal plinths against slate:
- **Severed Husk** — a **re-skin**: a standing flayed husk (exposed ribs, stitches, spikes) instead of the shipped mire-slime. The 3D placeholder shape `ooze` (§14.12 `mon_carrion`) and the title "Rotting Mire-Slime" need the update when the mesh is authored; the sprite key `enemy_slime` stays until then.
- **Unclaimed Frame** — consistent with `skeletal_revenant`; adds a spiked shoulder plate, chains and a saw-blade arm (`mon_revenant`, the `soldier` shape).
- **Foundry Riveted Brute** — *new planned species* (Ashbound Foundry): a hulking brute in riveted brass boiler-armour, furnace chimney + smoke, hook left arm, sledge right; suggested `fire` / `ballistic`; mesh id `mon_brute` (batch 3, `brute` shape). Kept beside the planned Slag Behemoth.
- **Choir Gilded Zealot** — *new planned species* (Covenant Choir): gaunt undead zealot, gilded lantern-cage helm, purple-gold tabard, nails through the torso, spear + kris; suggested `holy` / `physical`; mesh id `mon_zealot` (batch 3, `soldier` shape). The first Choir enemy.
- **Canopy Spore Abomination** — *new planned species* (Verdant Canopy / blight): bloated spore hulk, chartreuse-gold pustules, roots at the ankles; suggested `blight` / `earth`; mesh id `mon_spore` (batch 3, `brute` / `ooze` hybrid shape). The first Canopy-toned enemy.

**The five canon planned bosses (concepts, D275).** Not cutouts yet — `768x768` boss canvas (§2.5) / D140 meshes when built:
1. **The Splint-Mother** (*Whispering Woods*) — a colossal stitched corpse-giant: spiked iron crown, wooden splints and beams racked across the back, chest cavity glowing gold, branch-club in hand.
2. **Surveyor-Rig Zero — "The Uncounted — Boss Anomaly"** (*Ashbound Foundry*) — a brass boiler-automaton, furnace chest, a giant balance scale across its shoulders: one pan of green-glowing ore, one of severed hands; one arm mechanical, one a huge bare hand.
3. **Cantor of the Redacted Verse — "Boss · Covenant Choir"** — the Gilded Zealot's boss: gilded cage-helm, purple-gold vestments, nails through the ribs, chain-censer + long fork-blade.
4. **The Dredge-Bell Sovereign** (*Southern Coast / Misty Pier* — fishers' "The Pier-Tide", the Wardens' "Bleed-Hulk") — a bloated, multi-limbed coastal horror tangled in rotting seine nets, a rusty gaff hook, a cracked barnacle-encrusted diving bell over the torso with drowned faces at the viewport around a dim amber lamp.
5. **The First Watchman** (*corrupted former Lantern Warden* — "The Frayed Zero") — a gaunt hooded figure in a shredded oilskin coat and iron cage-mask, the torso sheared cleanly apart with floating basalt shards in teal mist between exposed ribs, dragging a cracked watchtower oil-beacon flail.

**The battle mock — `Sinistral_Chronicles_3D_Battle_Scene_Mockup.jpg`.** Reference only: a boss-sized Lv. 10 Unclaimed Frame over two Lv. 2 Severed Husks in the ruined-arch graveyard; the party cards use the pre-E51 names (VESPER · KAEL · **LYRA** · **TORIN**) — ignored, canon is Kael · Mirabel · Halvard · Vesper · Gideon (§4.1).

**Wiring rule.** Docs only for the monsters/bosses (D275) — a mesh batch would need its own D89 sheet + D140 Blender scripts (§14.12 rows extend: `mon_brute` · `mon_zealot` · `mon_spore`).

## 7. Visual Grammar (Three.js r147 + Blender) & Typography

### 7.1 Weaponizing the `1px #090b10` Outline & Zone Palettes

- **Outline Grammar:**
  - *Anchored / Real (`Noumena`, Blue Chests, Elcid):* Solid, unbroken `1px #090b10` ink outline.
  - *Phased State / Astral Ether:* Drop the `#090b10` outline completely and render the mesh with a **4x4 Bayer ordered-dither** alpha pattern (via `onBeforeCompile`), making `Phased` instantly readable without an icon.
  - *Mimetic / Uncanny (Red Chests, False Intent enemies):* Outline flickers or drops on one side for 2 frames every few seconds, or shifts 1px off-center like a misregistered woodcut.
- **4-Tone Zone Palettes:**
  - *Elcid:* Cold slate shadows (`#090b10` to `#1e2430`) cut by warm brass highlights (`#c99a45` to `#f2d388`).
  - *Selva Oscura:* Deep peat/verdigris shadows with moss-gold highlights; Sinistral Crystal Scars are the sole harsh cyan/violet, reading like an infection.
  - *The Ashbound Foundry:* Soot charcoal, blued steel, furnace ember orange (zero greens).
  - *Sheol (The Ninefold Pit):* Desaturate by 10–15% every 2 circles until Circles 7–9 read as near-monochrome woodcut, letting piercing cobalt Blue Chests and warm amber Brass Lantern light pop immediately.

### 7.2 Pixel-Stability, Uncanny Stepping & Blender `.glb` Rules

- **Texel-Snapped Camera:** Snap the locked camera's world position to `worldUnitsPerPixel` every frame to prevent sub-pixel edge shimmer. For `world3d.js` (`E35-L4`), use a **42° to 48° pitch** with height-stepped terrain (recessed water `~`, raised hills/mountains).
- **Integer Animation Stepping:** Step *Phenomena* monster `.glb` mixers at **8–12 FPS** (uncanny stop-motion jerkiness) while heroes animate at **24 FPS**.
- **Quantized Light Bands:** Snap Three.js lantern falloff into 3–4 hard concentric bands; when Lantern Fuel drops, the outer band snaps inward abruptly.
- **Blender `.glb` Pipeline:** Exaggerate silhouettes over micro-detail; bake subtle AO into vertex colors and use flat `16x16` palette-strip lookup textures. Export `.glb` into `assets/models/` and convert via `node scripts/convert-3d-model.js <name>`.
- **UI & Typography (`E17` Phase 2):** Bundle a crisp gothic/medieval-readable font in `assets/fonts/` for `file://`, fix blurry scaled canvas labels by rendering at native HiDPI / HTML overlay without `shadowBlur`, and apply notched/beveled dark-iron + brass double-frame chrome.

### 7.3 3D Diorama Polish & the KO Clip (`A-01` … `A-05` · `F-14` · `F-15` · `E55`)

*Style-sheet gate (D89): every visual item below is signed off on `docs/samples/e35-style-sample.html` before it is wired.*

- **Ground slab weathering & perimeter framing (`A-01`):** the `24x20` vertex-coloured checker slab reads flat and mathematical. Add seeded per-tile vertex-colour noise (worn stone, dark peat patches, muted tile seams), darken the outer perimeter edge vertices into the night shadow, and drop 3–4 non-colliding low-poly perimeter props (broken column base, briar tuft, rusted iron post) outside `HERO_SLOTS` / `ENEMY_SLOTS`.
- **Weapon-family meshes on `hand_r` (`A-02` · `E35-L5`):** `scripts/blender/hero_rig.py` builds only `weapon_sword` and `shield_round`, so Mirabel (Rod), Halvard (Greatsword), Vesper (Dagger), Gideon (Bow) and Astrid (Spear) all carry the same sword. Add scripted Blender props `wp_staff`, `wp_greatsword`, `wp_dagger`, `wp_spear` / `wp_bow` on `hand_r`, driven by the equipped item's weapon family in `gear.js`.
- **Theme rim light, element hit flash & hit-stop (`A-03`):** `materials.js:224` uses one cool `0x9fb6d8` rim everywhere and `battle3d.js:688` flashes plain white. Tint the rim by battle theme (`meadow` cold moon blue, `cavern` cyan frost, `shrine` crimson ember, `foundry` furnace orange, `sheol_deep` bone monochrome), tint the hit flash by attack element (`fire` orange, `lightning` yellow, `blight` violet, `holy` gold), and add a `40 ms` hit-stop pulse on weakness / crit blows.
- **Bayer dither for `Phased` (`A-04`):** `statuses.js:46` defines `phased`, which today shows only a `PHZ` pill. Inject a `4x4` ordered-dither discard pass via `onBeforeCompile` in `materials.js` and switch the `#090b10` depth outline off (`noInk`) on `Phased` units, so unanchored entities look visibly half-erased in 3D (§7.1).
- **Grounded idle posture (`A-05` · `hero_rig.py`):** standing heroes hold straight locked knees with identical weapon angles. Bend the knees `5–8°`, angle torsos `12°` toward the diagonal foe focus, stagger the idle breathing offset per slot index so the four heroes do not bob in unison, and give Spear / Staff / Greatsword distinct arm-rest offsets.
- **Hero KO — the `downed` clip (`F-14`):** today `battle3d.js:672-674` fakes KO by tipping the rigid standing mesh backward (`rec.body.rotation.x → −1.32`) and freezing updates (`battle3d.js:383`), so fallen heroes look like planks. Ship a 6th `hero_rig.py` clip **`downed`** — `0.64 s`, 32 frames @ 50 FPS, 17-bone `HeroRig`, four beats:
  - Beat 1 (frames 0–6): fatal stagger recoil, limbs jolting outward, `root` −0.08 u.
  - Beat 2 (frame 12): collapse onto both knees (`root` −0.48 u, sharp knee bend, spine and head slumping forward, weapon arm limp).
  - Beat 3 (frame 20): crumple sideways onto the left hip and shoulder, bent-knee side-prone (`root` −0.74 u), sword / shield resting flat beside the body so gear never clips vertically into the slab.
  - Beat 4 (frames 28–32): heavy settle, held via `clampWhenFinished`.
  - Wiring: add `"downed"` to `CLIPS` in `units.js` and keep it **out of** `LOOP_CLIPS` (`LoopOnce` + `clampWhenFinished = true`); delete the plank tilt; `battle3d.js` `update` plays `downed` once on `rec.down` and keeps advancing until the final keyframe, returning to `idle` on revive; dim the fallen tint (`× 0.58`), hide `rec.ring`, widen / shift `rec.blob` under the crumpled pose; keep `Sfx.play("ko")`, optionally a quiet ground-thud at frame 20. Re-export `assets/models/hero_rig.glb` → `node scripts/convert-3d-model.js assets/models/hero_rig.glb` → `hero_rig.js`, then sign off on the style sheet (D89).
- **Wayay cutout bounding box (`F-15`):** the 2026-12-18 screenshot shows a crisp 1-px dark rectangle around the whole billboard quad of `mon_wayay_back.png`. Check that PNG for stray opaque edge pixels and the cutout path (`materials.js` outline pass — `userData.noInk` / `depthWrite: false` for cutouts in `billboards.js:88-93`) so billboards render with zero bounding-box outline (D139: cutouts are skipped by the ink pass).

*(For audio/SFX specs and BGM track sheets, see `docs/SFX_BIBLE.md`. For Blender/ComfyUI asset sheets, see `docs/ASSET_BIBLE.md`.)*

---


### 14.15 High arched canal bridge pair (T0142, 2026-12-28)

The T0090 canal bridge rebuilt as a TALL two-mesh crossing. One script (`scripts/blender/prop_canal_bridge.py`, `bld_kit` `K.cube/at/taper/Builder` primitives), two exports:

- **`prop_canal_bridge`** (mid-span tile) — **240 tris**. Battered stone_dark abutment footings rise out of the water (−0.35) at both walk ends, stone shaft piers to the soffit, a **7-segment barrel arch ring** (interior radius 0.62, springing z +0.02, dark keystone) whose **interior crown is +0.64 u → 0.99 u clearance over the −0.35 water plane** (acceptance ≥ 0.95), stone spandrel side walls, a flat **stone deck at walk surface +0.70 u**, stone parapets with sloped caps, timber kerbs.
- **`prop_canal_bridge_ramp`** (end tile) — **84 tris**. A 35° sloped stone slab ramping the walk surface **0 u at the LOW bank end (Blender −Y, front) → +0.70 u at the inner edge** (its inner edge rests on the mid-span pier, top 0.64 ≈ ramp underside), sloped stone_dark parapet walls + timber kerbs riding the slab, a stone_dark bank footing at the foot, one arch springer under the inner edge.
- **Geometry auto-pick (logged):** the ticket's "+0.40 u walk surface" and "≥0.95 u interior crown over −0.35 water" are mutually exclusive (a +0.40 deck maxes at ~0.69 u of opening). The ≥0.95 u acceptance number (also what T0144's boat math cites) wins: deck +0.70, ramp 0 → +0.70. **T0143 derives its mount offsets from the mesh**, so nothing downstream pins +0.40.
- Slots `stone / stone_dark / wood`, origin tile-centre at ground level, front Blender −Y, walk axis Y, no clips; `convert-3d-model.js --check` PASS (58 models).

