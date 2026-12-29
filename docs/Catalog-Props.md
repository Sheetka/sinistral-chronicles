# Sinistral Chronicles — Props & Buildings Catalogue

*Obsidian vault note: `[[Home]]` · tags: `catalog`, `props`, `status`*

---

## Prop models (Blender → `assets/models/*.glb` + embedded `.js`)

| Model | Source script | Tris | Tint slots | Status |
|---|---|---|---|---|
| `prop_riverboat` | `prop_riverboat.py` | 216 | `wood`/`stone`/`leaf` | ✅ shipped (T0090) |
| `prop_canal_bridge` | `prop_canal_bridge.py` | 192 | `stone`/`wood` | ✅ shipped (T0090) |
| `prop_canal_bridge_ramp` | `prop_canal_bridge.py` | 84 | `stone`/`wood` | ✅ shipped (T0142) |
| `prop_market_stall` | `prop_market_stall.py` | 192 | `wood`/`cloth` | ✅ shipped (T0090) |
| `prop_crates` | `prop_crates.py` | 232 | `wood` | ✅ shipped (T0090) |
| `prop_bench` | `prop_bench.py` | 84 | `wood` | ✅ shipped (T0090) |
| `prop_planter` | `prop_planter.py` | 120 | `wood`/`leaf` | ✅ shipped (T0090) |
| `prop_fence` | `prop_fence.py` | 72 | `wood` | ✅ shipped (T0090) |
| `prop_cottage` | `prop_cottage.py` | 200 | `wood`/`stone`/`cloth` | ✅ shipped (T0090) |
| `prop_obsidian_shard` | `prop_obsidian_shard.py` | 32 | `stone_dark` | ✅ shipped (D140) |
| `prop_bone_cairn` | `prop_bone_cairn.py` | — | — | ✅ shipped (T0166) |
| `prop_brazier_stand` | `prop_brazier_stand.py` | — | — | ✅ shipped (T0166) |
| `prop_cairn` | `prop_cairn.py` | — | — | ✅ shipped (T0166) |
| `prop_campfire` | `prop_campfire.py` | — | — | ✅ shipped (T0166) |
| `prop_fallen_log` | `prop_fallen_log.py` | — | — | ✅ shipped (T0166) |
| `prop_hanging_cage` | `prop_hanging_cage.py` | — | — | ✅ shipped (T0166) |
| `prop_mushroom_cluster` | `prop_mushroom_cluster.py` | — | — | ✅ shipped (T0166) |
| `prop_ruined_cart` | `prop_ruined_cart.py` | — | — | ✅ shipped (T0166) |
| `prop_ruined_pillar` | `prop_ruined_pillar.py` | — | — | ✅ shipped (T0166) |
| `prop_signpost` | `prop_signpost.py` | — | — | ✅ shipped (T0166) |
| `prop_skeleton_pile` | `prop_skeleton_pile.py` | — | — | ✅ shipped (T0166) |
| `prop_skull_stake` | `prop_skull_stake.py` | — | — | ✅ shipped (T0166) |
| `prop_waystone` | `prop_waystone.py` | — | — | ✅ shipped (T0166) |

> All props: origin at ground contact / bottom-centre, +Z front, tint slots from `PROP_TINT_KEYS` only (`stone`/`stone_dark`/`wood`/`cloth`/`leaf`/`metal`/`moss`/`bark`), `bevel.py` normal finish, registered in `RPG.Render3D.ModelRegistry` via `convert-3d-model.js --check`. Dev 1 mounting happens in `sceneWorld.js`/`worldMaps.js` (T0089/T0091 lanes etc.); Dev 2 never edits placement code.

---

## Battle midground silhouettes (T0135 + T0153 kits)

| Model | Tris | Tint slots | Role |
|---|---|---|---|
| `bg_deadtree` | 208 | `bark` | leaning bare tree |
| `bg_pillar_ruin` | 204 | `stone`/`stone_dark` | broken gothic pillar stack |
| `bg_arch_ruin` | 256 | `stone`/`stone_dark` | voussoir ring arch |
| `bg_boulder` | 176 | `rock`/`rock_light` | angular rock mass |
| `bg_pikes` | 182 | `bark`/`cloth` | leaning pales + banner |
| `bg_conifer` | 198 | `bark`/`leaf` | 4-pine stand |
| `bg_stalagmite` | 180 | `rock`/`rock_light` | teeth + stumps on rubble |
| `bg_ridge` | 192 | `rock`/`rock_light` | far ridge strip |
| `bg_brazier` | 154 | `stone`/`stone_dark`/`ember` | pedestal brazier + ember shards |

> Flat-shaded, no shadow casters, origin at ground contact, parallax band z −9…−15 (dev2 `dev2-status.js` notes). Dev 1 mounts via `THEME_PROPS` in `battle3d.js` (queue row 0-W, T0084/T0153).

---

## Buildings (Elcid district set v2)

| Model | Tris | Source | Tint slots | Status |
|---|---|---|---|---|
| `chapel` | 1,046 | `bld_chapel.py` | `stone`/`moss`/`metal`/`roof_*` | ✅ shipped v2 (T0134) |
| `inn` | 656 | `bld_inn.py` | `wood`/`stone`/`cloth`/`roof_*` | ✅ shipped v2 (T0134) |
| `foundry` | 860 | `bld_foundry.py` | `metal`/`stone`/`stone_dark` | ✅ shipped v2 (T0134) |
| `apothecary` | 584 | `bld_apothecary.py` | `stone`/`cloth`/`moss` | ✅ shipped v2 (T0134) |
| `watermill` | 500 | `bld_watermill.py` | `wood`/`stone`/`water` | ✅ shipped v2 (T0134) |
| `scalehouse` | 572 | `bld_scalehouse.py` | `wood`/`stone` | ✅ shipped v2 (T0134) |
| `watchpost` | 804 | `bld_watchpost.py` | `stone`/`moss`/`metal` | ✅ shipped v2 (T0134) |
| `gatehouse` | 684 | `bld_gatehouse.py` | `stone`/`metal` | ✅ shipped v2 (T0134) |
| `woods_gate` | 452 | `bld_woods_gate.py` | `stone`/`moss` | ✅ shipped v2 (T0134) |
| `watchtower` | 634 | `bld_watchtower.py` | `stone`/`moss`/`cloth` | ✅ shipped v2 (T0134) |

> Rebuilt to the `town_elcid` citadel grammar via shared `bld_kit.py` (`taper()`, `merlon()`, `buttress()`, `frame_win()`, `arch()`, `moss_tuft()`). Every model ≤2,000 tris; `convert-3d-model.js --check` PASS.

---

## POI gates & hero rigs

| Model | Tris | Joints | Clips | Role |
|---|---|---|---|---|
| `town_elcid` | 1,396–2,000 | — | — | Elcid gate POI (T0133 v2) |
| `grove_woods` | 516 | — | — | Woods gate v2 (Gate v2, 0-AD) |
| `dungeon_peak` | 444 | — | — | Peak gate v2 (Gate v2, 0-AD) |
| `hero_rig` | 2,222 | 17 | 12 incl. `battle_idle`/`downed` | placeholder player body (T0001/T0085/T0074) |

---

## Signs & banners

| Model | Tris | Status | Notes |
|---|---|---|---|
| `prop_sign_scales` | 84 | ✅ shipped (T0092) | hanging shop sign |
| `prop_sign_inn` | 48 | ✅ shipped (T0092) | hanging inn sign |
| `prop_sign_foundry` | 60 | ✅ shipped (T0092) | hanging foundry sign |
| `prop_sign_apothecary` | 36 | ✅ shipped (T0092) | hanging apothecary sign |
| `prop_banner` | 48 | ✅ shipped (T0092) | hanging banner |

---

## Cross-References

- [[Art-Style]] — visual direction for props
- [[Tech-Budgets]] — prop tri budgets (≤600 typical), LOD ratios 1.0/0.5/0.25 (T0163)
- [[3D_BIBLE]] — `bld_kit.py` grammar, `bevel.py`, `convert-3d-model.js` contract
- [[ASSET_BIBLE]] — ComfyUI assets related to props