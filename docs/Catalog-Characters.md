# Sinistral Chronicles — Character Catalogue

*Obsidian vault note: `[[Home]]` · tags: `catalog`, `characters`, `status`*

---

## Heroes (playable party)

| ID | Canon Name | Model | Bust | Status | Notes |
|---|---|---|---|---|---|
| `kael` | Kael | `char_male` (v2) | `hero_kael_bust.png` | ✅ shipped | Leader, sword + shield |
| `vesper` | Vesper | `char_female` (v2) | `hero_vesper_bust.png` | ✅ shipped | Rogue, dual daggers |
| `mirabel` | Mirabel | `char_female` (v2) | `hero_mirabel_bust.png` | ✅ shipped | Cleric, staff |
| `halvard` | Halvard | `char_male` (v2) | `hero_halvard_bust.png` | ✅ shipped | Warrior, greatsword |
| `gideon` | Gideon | `char_male` (v2) | `hero_gideon_bust.png` | ✅ shipped | Mage, wand |
| `astrid` | Astrid | `char_female` (v2) | `hero_astrid_bust.png` | ✅ shipped | Ranger, bow |

> **Rig contract (all heroes):** 17-bone `CharRig`, 12 LINEAR clips (`idle`, `walk`, `attack`, `cast`, `hit`, `battle_idle`, `downed`, `dodge`, `parry`, `skill_woodcut`, `skill_mine`, `skill_forage`, `skill_fish`, `skill_craft`), 9 tint slots, `eq_*` tier shells (cloth/leather/plate × 3 tiers × 6 slots).

---

## NPCs (dialogue busts + 3D world bodies)

Bust plates live in `assets/sprites/npc/` (13 plates, T0138 v2):

| Bust plate | World body model | Status |
|---|---|---|
| `npc_cassia_bust.png` | `char_female` / `hero_rig` fallback | ✅ shipped |
| `npc_hooded_bust.png` | `char_male` | ✅ shipped |
| `npc_innkeeper_bust.png` | `char_female` | ✅ shipped |
| `npc_jonah_bust.png` | `char_male` | ✅ shipped |
| `npc_lara_bust.png` | `char_female` | ✅ shipped |
| `npc_paracels_bust.png` | `char_male` | ✅ shipped |
| `npc_selina_bust.png` | `char_female` | ✅ shipped |
| `npc_sera_bust.png` | `char_female` | ✅ shipped |
| `npc_smith_bust.png` | `char_male` | ✅ shipped |
| `npc_tubal_bust.png` | `char_male` | ✅ shipped |
| `npc_villager_bust.png` | `char_male` / `char_female` | ✅ shipped |
| `npc_virgil_bust.png` | `char_male` | ✅ shipped (T0161 regen candidate) |
| `npc_yael_bust.png` | `char_female` | ✅ shipped |

> All NPC plates: 512×512 RGBA PNG (ComfyUI, IP-Adapter from `Bust_Hero_01_Kael.png`, seeds 5300–5318). Resolution hook in `portraits.js` `npcBustUrl()`. 3D world bodies mount the char pair via `Units.modelFor`/`makeHero` (T0077; `hero_rig` fallback per T0114).

---

## Monsters (3D only — no 2D cutouts)

| Species | Model | Clips | Tint Slots | Status |
|---|---|---|---|---|
| `carrion` | `mon_carrion` | 12 | `bone`/`blight`/`body` | ✅ shipped v2 (1,576 tris) |
| `wraith` | `mon_wraith` | 12 | `spectre`/`body` | ✅ shipped v2 (1,940 tris) |
| `behemoth` | `mon_behemoth` | 12 | `blight`/`body`/`crown` | ✅ shipped v2 (1,340 tris) |
| `sovereign` | `mon_sovereign` | 12 | `dark`/`crown`/`body` | ✅ shipped v2 (1,200 tris) |
| `wayay` | `mon_wayay` | 12 | `blight`/`body` | ✅ shipped v2 (492 tris) — mapping re-enabled T0137 |
| `skeletal_revenant` | `mon_revenant` | 12 | `bone`/`spectre` | ✅ shipped v2 (876 tris) — mapping re-enabled T0137 |

> All monsters: ≤2,000 tris, origin at feet, front +Z, 17-bone rig, clips `idle/attack/cast/hit` + stance. Material slots per `mon_kit.py`. Species→model mapping in `src/render3d/monsterPlaceholders.js` `BY_SPECIES`.

---

## Critters (ambient, non-attackable)

| Model | Tris | Clips | Tint | Biome | Status |
|---|---|---|---|---|---|
| `critter_rabbit` | 92 | idle/move | bark/leaf/rock | meadow/tallgrass | ✅ shipped (F0017) |
| `critter_squirrel` | 80 | idle/move | bark/leaf/rock | meadow/tallgrass | ✅ shipped (F0017) |
| `critter_frog` | 68 | idle/move | leaf_dark/leaf | water margins | ✅ shipped (F0017) |
| `critter_butterfly` | 24 | idle/move | bark | meadow/tallgrass | ✅ shipped (F0017) |
| `critter_raven` | 44 | fly | bark/leaf | overworld skies | ✅ shipped mesh (F0011), Dev 1 wiring ▶ |

> Spawn: `worldMotion.js` `CRITTERS` config (count 8, period 1.6 s, bob 0.06 u, sway 8°). Deterministic per-tile anchors on meadow/tallgrass.

---

## Cross-References

- [[Art-Style]] — visual direction for characters
- [[Tech-Budgets]] — polycount & rig contract details
- [[3D_BIBLE]] — Blender scripts, rig contract, monster kit
- [[ASSET_BIBLE]] — ComfyUI bust prompts, seeds
- [[LORE_BIBLE]] — character lore, faction affiliations