# WIKI — Sinistral Chronicles

*Auto-generated from source data. Do not edit by hand (run `node scripts/generate-wiki.js`).*

---

## Elements

The 10-element affinity chart (E57).

| ID | Name | Short | Color | BG |
|---|---|---|---|---|
| physical | Physical | PHY | #cbd5e1 | #334155 |
| fire | Fire | FIR | #fb923c | #7c2d12 |
| ballistic | Ballistic | BAL | #e7c26b | #4a3416 |
| ice | Ice | ICE | #38bdf8 | #0c4a6e |
| lightning | Lightning | LTN | #facc15 | #713f12 |
| holy | Holy | HLY | #fde68a | #422006 |
| water | Water | WTR | #60a5fa | #1e3a8a |
| earth | Earth | ERT | #b08968 | #3e2723 |
| blight | Blight | BLT | #a3e635 | #365314 |
| phantom | Phantom | PHN | #c084fc | #4c1d95 |

---

## Status Effects

| ID | Name | Short | Type | Turns | Color | BG | Description |
|---|---|---|---|---|---|---|---|
| poison | Poison | PSN | debuff | 3 | #c084fc | #3b0764 | Takes 10% max HP damage at the end of each turn. |
| stun | Stun | STN | debuff | 1 | #fde047 | #713f12 | Unable to act on the next turn. |
| atk_up | ATK Up | ATK+ | buff | 3 | #f87171 | #7f1d1d | Attack and Magic damage increased by 35%. |
| def_up | DEF Up | DEF+ | buff | 3 | #60a5fa | #1e3a8a | Incoming damage reduced by 30%. |
| phased | Phased | PHZ | buff | 2 | #c084fc | #4c1d95 | Half-shifted into the noumenal: direct damage taken is reduced by 50%. |
| tether_fray | Tether Fray | FRY | debuff | 3 | #c084fc | #4c1d95 | Unanchored: takes 25% more phantom and holy damage and gains 30% more IP. |
| rot | Rot | ROT | debuff | 3 | #a3e635 | #365314 | Blighted: healing received is reduced by 50%. |
| audited | Audited | AUD | debuff | 3 | #e7c26b | #4a3416 | Foundry target-lock: takes 25% more ballistic and physical damage. |

---

## Skills

| ID | Name | Kind | MP | IP | Element | Category | Stat | Power | Target | Description |
|---|---|---|---|---|---|---|---|---|---|---|
| spark_bolt | Spark | magic | 6 | 0 | fire | attack | int | 1.4 | enemy_single | Hurls a bolt of fire at one enemy. |
| flame_wave | Flame Wave | magic | 13 | 0 | fire | attack | int | 1.15 | enemy_all | Scorches all enemies with sweeping fire. |
| frost_lance | Frost Lance | magic | 6 | 0 | ice | attack | int | 1.4 | enemy_single | Pierces one enemy with a lance of ice. |
| blizzard | Blizzard | magic | 13 | 0 | ice | attack | int | 1.15 | enemy_all | Engulfs all enemies in freezing wind. |
| volt_arc | Volt Arc | magic | 7 | 0 | lightning | attack | int | 1.32 | enemy_single | Strikes one enemy with lightning. 30% chance to Stun. |
| toxic_mist | Toxic Mist | magic | 6 | 0 | blight | attack | int | 0.85 | enemy_single | Deals light damage and has an 80% chance to Poison. |
| mend | Mend | magic | 6 | 0 | holy | heal | int | 1.6 | ally_single | Restores HP to one ally. |
| sanctuary | Sanctuary | magic | 14 | 0 | holy | heal | int | 1.15 | ally_all | Restores HP to the entire active party. |
| valor_hymn | Valor | magic | 7 | 0 | holy | buff | - | - | ally_single | Grants ATK Up (+35% damage) to one ally for 3 turns. |
| iron_chant | Barrier | magic | 10 | 0 | holy | buff | - | - | ally_all | Grants DEF Up (-30% damage taken) to all allies for 3 turns. |
| ip_blaze_cleave | Blaze Cleave | ip | 0 | 35 | fire | attack | str | 1.95 | enemy_single | Unleashes a flaming sword strike for heavy Fire damage. |
| ip_frostbite_edge | Frostbite Edge | ip | 0 | 35 | ice | attack | str | 1.8 | enemy_single | Freezing slash for heavy Ice damage with a 40% Stun chance. |
| ip_venom_fang | Venom Fang | ip | 0 | 25 | blight | attack | str | 1.5 | enemy_single | Swift envenomed strike with a 90% chance to Poison. |
| ip_thunder_judgment | Thunder Judgment | ip | 0 | 50 | lightning | attack | int | 1.6 | enemy_all | Calls lightning upon all enemies. 40% chance to Stun each. |
| ip_radiant_lance | Radiant Thrust | ip | 0 | 40 | holy | attack | str | 1.85 | enemy_single | Holy lance strike that heals the user for 30% of damage dealt. |
| ip_twin_shot | Twin Volley | ip | 0 | 30 | physical | attack | str | 1 | enemy_single | Fires two rapid arrows at a single target. |
| ip_aegis_wall | Aegis Wall | ip | 0 | 35 | holy | buff | - | - | ally_all | Raises a protective aura granting DEF Up to the whole party. |
| ip_ember_cloak | Ember Nova | ip | 0 | 40 | fire | attack | int | 1.4 | enemy_all | Releases a wave of stored fire energy across all foes. |
| ip_wind_step | Battle Cadence | ip | 0 | 35 | holy | buff | - | - | ally_all | Inspires the whole party with ATK Up for 3 turns. |
| ip_frost_ward | Glacial Ward | ip | 0 | 40 | ice | heal | int | 1 | ally_all | Restores party HP and grants DEF Up for 3 turns. |
| ip_soothing_aria | Soothing Aria | ip | 0 | 30 | holy | heal | int | 1.15 | ally_all | Heals the party and cures Poison and Stun. |
| ip_spark_surge | Volt Surge | ip | 0 | 40 | lightning | attack | int | 1.9 | enemy_single | Concentrated thunder strike with a 55% Stun chance. |
| ip_berserk_roar | Lion's Resolve | ip | 0 | 30 | holy | heal | str | 1.25 | self | Heals the user and grants ATK Up for 3 turns. |
| ip_sinistral_breaker | Sinistral Breaker | ip | 0 | 65 | lightning | attack | hybrid | 2.05 | enemy_all | Channels ancient energy to devastate all foes. |
| ip_aether_elixir | Aether Elixir | ip | 0 | 35 | holy | heal | int | 1.2 | ally_all | Alchemical tonic that heals, cures debuffs, and boosts ATK. |
| ip_glacial_dive | Valkyrie Dive | ip | 0 | 40 | ice | attack | hybrid | 2 | enemy_single | Soaring frost-halberd strike with a 45% Stun chance. |
| ip_phantom_flurry | Phantom Flurry | ip | 0 | 45 | physical | attack | str | 0.78 | enemy_single | Three lightning-fast shadow slashes against one foe. |
| wayay_splash | Splash | magic | 4 | 0 | water | attack | int | 1.25 | enemy_single | A curling ribbon of water strikes one foe. |
| wayay_phase | Phase Shift | magic | 8 | 0 | phantom | buff | - | - | self | Wayay half-shifts into the noumenal: direct damage taken is reduced by 50% for 2 turns. |
| wayay_echo | Noumenal Echo | magic | 7 | 0 | phantom | attack | int | 1.5 | enemy_single | An afterimage strikes from the reality behind reality. |
| wayay_mending_rain | Mending Rain | magic | 12 | 0 | water | heal | int | 1 | ally_all | A soft rain of living water restores HP to the whole party. |
| wayay_tide | Phenomenal Tide | magic | 14 | 0 | water | attack | int | 1.05 | enemy_all | A swelling tide washes over every foe. |
| monster_acid_spit | Acid Spit | magic | 4 | 0 | blight | attack | str | 1.05 | enemy_single | Corrosive spit that can Poison. |
| monster_rot_bite | Rot Bite | magic | 3 | 0 | physical | attack | str | 1.2 | enemy_single | A gnawing bite of rotten teeth. |
| monster_plague_burst | Plague Burst | magic | 11 | 0 | blight | attack | int | 0.95 | enemy_all | Bursts a cloud of blight over all foes. May Poison. |
| monster_bone_slash | Bone Slash | magic | 3 | 0 | physical | attack | str | 1.25 | enemy_single | A ragged claw swipe with splintered bone. |
| monster_war_howl | War Howl | magic | 6 | 0 | physical | buff | - | - | self | A hollow howl that grants ATK Up to the user for 3 turns. |
| monster_grave_dash | Grave Dash | magic | 9 | 0 | physical | attack | str | 0.8 | enemy_single | Two blinding slashes from beyond the grave. |
| monster_static_claw | Static Claw | magic | 4 | 0 | lightning | attack | str | 1.2 | enemy_single | An electrified talon strike. May Stun. |
| monster_wing_gale | Wing Gale | magic | 10 | 0 | physical | attack | int | 1 | enemy_all | A bone-rattling beat of spectral wings hits all foes. |
| monster_overcharge | Overcharge | magic | 12 | 0 | lightning | attack | int | 1.5 | enemy_single | A concentrated arc of lightning. May Stun. |
| monster_frost_breath | Frost Breath | magic | 9 | 0 | ice | attack | int | 0.95 | enemy_all | Sweeps all foes with freezing air. |
| monster_bone_crush | Bone Crush | magic | 4 | 0 | physical | attack | str | 1.3 | enemy_single | A crushing blow from a massive ossified arm. |
| monster_dread_flare | Dread Flare | magic | 12 | 0 | fire | attack | int | 1.15 | enemy_all | Blasts all foes with crimson Sinistral fire. |
| monster_sinister_claw | Sinistral Claw | magic | 6 | 0 | lightning | attack | str | 1.35 | enemy_single | A claw wreathed in hollow lightning. May Stun. |
| enemy_acid_spit | Acid Spit | enemy | 0 | 0 | blight | attack | str | 1.05 | enemy_single | Corrosive spit that can Poison. |
| enemy_frost_breath | Frost Breath | enemy | 0 | 0 | ice | attack | int | 0.95 | enemy_all | Sweeps the party with freezing air. |
| enemy_thunder_claw | Shock Claw | enemy | 0 | 0 | lightning | attack | str | 1.25 | enemy_single | Electrified strike that can Stun. |
| enemy_dark_flare | Crimson Flare | enemy | 0 | 0 | blight | attack | int | 1.15 | enemy_all | Blasts the entire party with Sinistral fire. |
| enemy_warcry | Battle Cry | enemy | 0 | 0 | physical | buff | - | - | self | Raises attack power. |
| enemy_gather_tether | Gather Tether | enemy | 0 | 0 | phantom | buff | - | - | enemy_all | Pulls at every hero's tether — all foes gain Tether Fray (takes 25% more phantom and holy, gains 30% more IP). |
| enemy_false_intent_strike | False Intent Strike | enemy | 0 | 0 | lightning | attack | str | 1.75 | enemy_single | A telegraphed heavy blow. A weakness hit before it lands breaks the tell. |
| enemy_rot_edict | Rot Edict | enemy | 0 | 0 | blight | attack | int | 1.05 | enemy_single | A blighted writ that can Rot its target (healing received -50%). |
| tree_sunder | Sunder | ip | 0 | 35 | physical | attack | str | 1.45 | enemy_all | Scar ability: a sweeping blow that strikes every enemy. |
| tree_aether_font | Aether Font | ip | 0 | 35 | holy | heal | int | 0.85 | ally_all | Scar ability: mends the whole party and washes away Poison and Stun. |

---

## Items

| ID | Name | Price | Category | Color | Details | Description |
|---|---|---|---|---|---|---|
| healing_herb | Healing Herb | 40 | consumable | #4ade80 | HP +55 | Restores 55 HP to all active party members outside battle. |
| mana_tonic | Mana Tonic | 45 | consumable | #38bdf8 | MP +20 | Restores 20 MP to all active party members outside battle. |
| camp_ration | Traveler's Ration | 55 | consumable | #fbbf24 | HP +35; MP +10 | Hearty provisions for crossing wild overworld routes. |
| viper_gall_antidote | Viper-Gall Antidote | 30 | consumable | #a7f3d0 | Field-Kit; Cures poison | Field-Kit: cures Poison on one ally in battle. |
| smelling_salts | Smelling Salts | 35 | consumable | #fde68a | Field-Kit; Cures stun | Field-Kit: clears Stun on one ally in battle. |
| brass_lamp_oil | Brass Lamp Oil | 120 | consumable | #f59e0b | Field-Kit; Revive 25% | Field-Kit: Tether Pull — revives one fallen hero at 25 % HP in battle. |
| silver_tipped_cartridge | Silver-Tipped Cartridge | 60 | consumable | #e2e8f0 | Field-Kit; Dmg 60; Ignores Phased | Field-Kit: fixed 60 damage to one foe — Phased cannot slip it. |
| crystal_powder_charge | Crystal-Powder Charge | 90 | consumable | #fb923c | Field-Kit; AoE 45 | Field-Kit: fixed 45 damage to every foe. |
| oak_log | Oak Log | 12 | resource | #a16207 | - | Sturdy oak timber cut from the trees of Whispering Woods. |
| amber_resin | Amber Resin | 60 | resource | #f59e0b | - | A rare bead of golden resin — oak trees give it up only now and then. |
| copper_ore | Copper Ore | 18 | resource | #c2703d | - | Raw copper chipped from a vein inside the instances. |
| rough_gem | Rough Gem | 75 | resource | #a78bfa | - | An uncut gemstone hiding inside a copper vein. |
| sinistral_crystal | Sinistral Crystal | 150 | resource | #38bdf8 | - | A humming pale-blue shard from the veins of Sinistral Peak. |
| river_trout | River Trout | 15 | resource | #60a5fa | - | A plump trout pulled from Elcid's cold river. |
| pale_carp | Pale Carp | 90 | resource | #e2e8f0 | - | A rare ghost-pale carp that only bites in quiet water. |
| charcoal | Charcoal | 16 | material | #334155 | - | Kiln-burnt oak. The forge burns hotter for it. |
| bronze_ingot | Bronze Ingot | 70 | material | #c2703d | - | Copper smelted down over charcoal. Feeds the +1 temper. |
| wrought_iron_bar | Wrought Iron Bar | 150 | material | #94a3b8 | - | Bronze re-smelted around a Sinistral shard — it hums when struck. |
| crucible_steel_bar | Crucible Steel Bar | 320 | material | #e2e8f0 | - | Wrought iron folded with charcoal until it rings. Feeds the +2 temper. |
| purified_ash | Purified Ash | 65 | material | #cbd5e1 | - | Pale ash scrubbed clean of blight — the Wardens burn it in the road-lamps. |
| blight_distillation | Blight Distillation | 85 | material | #84cc16 | - | A flask of thick, slow-moving blight drawn off a fallen husk. |
| sheol_salvage | Sheol Salvage | 110 | material | #a8a29e | - | Bent brass and set-bone fittings pried from something that walked out of Sheol. |
| smoked_trout | Smoked Trout | 60 | consumable | #60a5fa | HP +30; MP +10 | Restores 30 HP and 10 MP to all active party members outside battle. |
| salted_ration | Salted Ration | 110 | consumable | #fbbf24 | HP +60; MP +20 | Restores 60 HP and 20 MP to all active party members outside battle. |
| bitter_draught | Bitter Draught | 130 | consumable | #fde68a | MP +45 | Restores 45 MP to all active party members outside battle. |
| ether_tincture | Ether Tincture | 190 | consumable | #38bdf8 | MP +60 | Restores 60 MP to all active party members outside battle. |

---

## Gear

| ID | Name | Price | Slot | Stats | IP Skill | Description | Lore |
|---|---|---|---|---|---|---|---|
| flame_brand | Flame Brand | 380 | weapon | STR 12, INT 4, CRIT 3 | ip_blaze_cleave | Forged in volcanic embers. Grants Blaze Cleave. | sinistral_peak |
| glacier_blade | Glacier Blade | 420 | weapon | STR 13, ARMOUR 2, PARRY 3 | ip_frostbite_edge | Cold-tempered greatsword. Grants Frostbite Edge. | highland_pass |
| viper_dagger | Viper Dagger | 280 | weapon | STR 9, DEX 6, DODGE 4 | ip_venom_fang | Quick curved blade coated in toxin. Grants Venom Fang. | whispering_woods |
| storm_staff | Storm Rod | 460 | weapon | STR 5, INT 14, RES 3 | ip_thunder_judgment | Crackles with static charge. Grants Thunder Judgment. | sinistral_blight |
| hunters_bow | Gale Bow | 320 | weapon | STR 11, DEX 5, CRIT 2, DODGE 2 | ip_twin_shot | Balanced recurve bow. Grants Twin Volley. | whispering_woods |
| sunlit_spear | Sunlit Spear | 520 | weapon | STR 14, MAXHP 15, PARRY 4 | ip_radiant_lance | Blessed pike that restores vigor. Grants Radiant Thrust. | lantern_wardens |
| alchemist_flask | Aether Censer | 440 | weapon | STR 7, INT 13, MAXMP 10, RES 3 | ip_aether_elixir | Distills glowing mana mist. Grants Aether Elixir. | elcid_village |
| valkyrie_halberd | Frost Halberd | 640 | weapon | STR 14, INT 7, ARMOUR 3, PARRY 3, RES 2 | ip_glacial_dive | Northern polearm etched in rime. Grants Valkyrie Dive. | highland_pass |
| eclipse_katana | Eclipse Blade | 760 | weapon | STR 15, DEX 7, CRIT 4 | ip_phantom_flurry | Dark-forged katana of blinding speed. Grants Phantom Flurry. | companion_rift |
| knights_plate | Aegis Plate | 560 | armor | ARMOUR 11, MAXHP 18, BLOCK 5, RES 2 | ip_aegis_wall | Heavy steel cuirass. Grants Aegis Wall. | lantern_wardens |
| crimson_robe | Ember Vestment | 340 | armor | ARMOUR 6, INT 8, MAXMP 10, RES 4 | ip_ember_cloak | Woven with fire threads. Grants Ember Nova. | sinistral_peak |
| ranger_vest | Scout Brigandine | 300 | armor | ARMOUR 7, DEX 5, STR 3, DODGE 4 | ip_wind_step | Light armored coat. Grants Battle Cadence. | whispering_woods |
| glacial_mail | Glacial Mail | 460 | armor | ARMOUR 10, MAXHP 12, INT 4, BLOCK 3, RES 3 | ip_frost_ward | Frost-engraved chainmail. Grants Glacial Ward. | highland_pass |
| silver_charm | Silver Harp | 220 | accessory | INT 5, MAXMP 8, RES 3 | ip_soothing_aria | Resonates with restorative chimes. Grants Soothing Aria. | elcid_village |
| volt_ring | Volt Ring | 260 | accessory | INT 6, DEX 4, CRIT 2, DODGE 2 | ip_spark_surge | Stores high-voltage arcs. Grants Volt Surge. | sinistral_blight |
| lion_crest | Lion Crest | 360 | accessory | STR 5, ARMOUR 4, MAXHP 12, BLOCK 3, PARRY 2 | ip_berserk_roar | Emblem of steadfast warriors. Grants Lion's Resolve. | lantern_wardens |
| sinistral_sigil | Sinistral Sigil | 900 | accessory | STR 8, INT 8, DEX 5, CRIT 3, DODGE 3, PARRY 3 | ip_sinistral_breaker | Rare boss relic. Grants Sinistral Breaker. | hollow_sovereign |

---

## Heroes

| ID | Name | Role | Archetype | BaseBody | Weaknesses | Resistances | Default Gear | Learnset |
|---|---|---|---|---|---|---|---|---|
| kael | Kael | Vanguard | sword_shield | a | phantom | fire | flame_brand / knights_plate / lion_crest | Lv1 spark_bolt, Lv1 mend, Lv3 valor_hymn |
| mirabel | Mirabel | Arcanist | staff_mage | b | ballistic | ice, phantom | storm_staff / crimson_robe / silver_charm | Lv1 frost_lance, Lv1 volt_arc, Lv1 mend, Lv2 flame_wave, Lv4 sanctuary |
| halvard | Halvard | Bruiser | heavy_blade | a | lightning | physical, earth | glacier_blade / glacial_mail / - | Lv1 valor_hymn, Lv3 iron_chant |
| vesper | Vesper | Tactician | dual_dagger | b | fire | lightning, blight | viper_dagger / ranger_vest / volt_ring | Lv1 toxic_mist, Lv1 mend, Lv1 iron_chant, Lv3 blizzard |
| gideon | Gideon | Sage Archer | archer | a | blight | ice, earth | hunters_bow / - / - | Lv1 blizzard, Lv1 sanctuary, Lv2 volt_arc |
| astrid | Astrid | Sentinel | spear_knight | b | water | fire, ballistic | sunlit_spear / - / - | Lv1 valor_hymn |

---

## Monsters (Companion Species)

| ID | Name | Role | Title | Element(s) | Weaknesses | Resistances | Immunities | Absorbs | Catchable | Catch Rate | Learnset | Ability | Lore |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| wayay | Wayay | Phantom | Phantom of the Threshold | water/phantom | lightning | physical, ice | - | - | No | 0 | Lv1 wayay_splash, Lv1 wayay_phase, Lv3 wayay_echo, Lv4 wayay_mending_rain, Lv5 wayay_tide | Phase Shift: While not Phased, a direct hit has a 12% chance to pass straight through Wayay. | A blue spirit caught between the world as it appears (phenomena) and the world as it is (noumena). Wayay drifts through both at once, and blows that should land sometimes find nothing at all. |
| blighted_carrion | Severed Husk | Blight | Rotting Mire-Slime | blight | fire, holy | blight, water | - | - | Yes | 0.25 | Lv1 monster_acid_spit, Lv1 monster_rot_bite, Lv4 monster_plague_burst | - | A sodden mass of blighted remains. Slow, patient, and endlessly hungry. |
| skeletal_revenant | Unclaimed Frame | Reaver | Restless Bone-Bound | physical/blight | holy, lightning | ballistic | - | - | Yes | 0.22 | Lv1 monster_bone_slash, Lv1 monster_war_howl, Lv4 monster_grave_dash | - | A marauder's skeleton that never learned it was dead. It still howls the old war cries. |
| blightwing_wraith | Torn Cherub | Wraith | Stormsick Shade | lightning/phantom | ice, ballistic | lightning, earth | - | - | Yes | 0.18 | Lv1 monster_static_claw, Lv1 monster_wing_gale, Lv4 monster_overcharge | - | A drake that died mid-flight and forgot to fall. Lightning still crawls along its bones. |
| ossuary_behemoth | Calcified Choir | Colossus | Walking Ossuary | ice/earth | fire, lightning | physical, ice | blight | - | No | 0 | Lv1 monster_bone_crush, Lv1 monster_frost_breath | - | A crypt's worth of bones fused into one frame. It does not pursue; it simply arrives. |
| hollow_sovereign | The False Demiurge | Sovereign | Dread-Lord of the Peak | blight/lightning | holy, ice | fire, physical | - | blight | No | 0 | Lv1 monster_sinister_claw, Lv1 monster_dread_flare | - | The hollow throne's occupant. It wears the Peak's silence like a mantle. |

---

## Maps

### Overworld (The Vestibule)

- **Size**: 72×56 tiles

- **Spawn**: (27, 20)

- **Region**: Malkuth (The Vestibule)

- **Tile Legend**: `.` plains · `d` road · `g` tall grass (wild) · `w` dark woods (wild)

  · `s` highland (wild) · `^` ridge (blocked) · `=` bridge · `~` water

  · `V` Elcid · `G` Whispering Woods · `D` Sinistral Peak

  · `O` Oak · `C` Copper · `X` Crystal · `F` Fishing


### Portals

| Glyph | Label | Type | Target | Position | Size |
|---|---|---|---|---|---|
| V | Elcid Village | Village Instance | instance_elcid | (26,18) | 3×2 |
| rift | Elcid North Gate | Village Instance | instance_elcid | (27,16) | 1×1 |
| G | Whispering Woods | Overworld Instance | instance_woods | (44,10) | 4×2 |
| D | Sinistral Peak | Dungeon Instance | instance_tower | (12,2) | 4×2 |
| rift | Phenomenon Gate | Rift Gate | generated | (26,2) | 4×2 |


### Instances

#### Elcid Village (instance_elcid)

- **Kind**: village (Village Instance)

- **Theme**: village

- **Size**: 64×60 @ 40px

- **Spawn**: (31, 53)

- **Return**: (27, 20)

- **NPCs**: Selina (dialog), Shop & Innkeeper (inn), Sera of the Scales (vendor), Town Scout (dialog), Master Tubal (forge), Virgil the Unlit (dialog), Sister Cassia (dialog), Paracels (dialog)

- **Monsters**: 

- **Objects**: 

- **Buildings**: Walled Lamp Inn 6×5, Scalehouse 6×4, Covenant Chapel 6×8, Foundry Annex 7×9, Apothecary 5×5, Watermill 3×3, Watchpost 5×3, North Gate 5×2, South Gate 5×2, Whispering Woods Gate 3×2

#### Whispering Woods (instance_woods)

- **Kind**: overworld_instance (Overworld Instance)

- **Theme**: woods

- **Size**: 20×12 @ 40px

- **Spawn**: (10, 10)

- **Return**: (42, 10)

- **NPCs**: Woods Ranger (dialog)

- **Monsters**: Severed Husk, Unclaimed Frames, Torn Cherub

- **Objects**: chest @(2,2), chest @(17,4), trap @(9,5), trap @(8,9)

- **Buildings**: 

#### Sinistral Peak (1F) (instance_tower)

- **Kind**: dungeon (Dungeon Instance)

- **Theme**: dungeon

- **Size**: 20×12 @ 40px

- **Spawn**: (10, 10)

- **Return**: (12, 4)

- **NPCs**: 

- **Monsters**: Calcified Choir, Torn Cherub, The False Demiurge (Boss)

- **Objects**: chest @(17,6), trap @(10,8), trap @(7,5)

- **Buildings**: 


### Objects Shared Tables

- **Chest Loot Table**: healing_herb, mana_tonic, camp_ration, copper_ore, oak_log, river_trout
- **Trap Damage**: 10% max HP (min 1)
- **Trap Reveal Range**: 2 tiles
---

## Lore Glossary

### Malkuth (alefia)

*world*

The world. Coral coasts, dark woods and highland passes, all under the long shadow of Sinistral Peak.

### The Vestibule (tutorial_island)

*subcontinent*

The subcontinent of Malkuth where every journey begins — a fixed, hand-built land that teaches the rules before the world stops obeying them.

*Parent: alefia*

### The Noumena (noumena)

*cosmology*

Reality as it is: the authored campaign and the shared combat rules beneath it. Fixed, reliable, the same for every traveller.

### The Phenomena (phenomena)

*cosmology*

Reality as it appears: runs instantiated from a seed. Endlessly recombined, never twice the same, and measured only by what you carry out.

### Gaia (gaia)

*cosmology*

The living world-soul beneath Malkuth: the soil, waters, and beasts as one breathing organism. Both the Sinistral Blight and reckless crystal extraction wound her; the Nature circle tends her recovery.

*Parent: alefia*

### The Astral Ether (astral_ether)

*cosmology*

The permanent spiritual plane beneath The Noumena. Bodies rot and minds forget, but the soul endures in the Ether — carrying its true scars and recollections across every descent.

*Parent: noumena*

### The Husk (the_husk)

*cosmology*

The temporary vessel that anchors a soul to the waking world. When a husk is severed from its soul — or bound to another's will — it walks the Blight as an uncanny, hollow thing.

*Parent: phenomena*

### Soul-Engineering (soul_engineering)

*canon*

The unspoken craft shared by priests and brokers alike: using symbols, hymns, and contracts as rituals to bend, tether, or harvest the souls of the willing and the desperate.

*Parent: astral_ether*

### The Ledger's Tether (the_ledger_tether)

*canon*

A modern ritual disguised as commerce. Through quotas, debt-charms, and endless shift-work, the Foundry binds the living to the Rift far more tightly than any iron chain.

*Parent: soul_engineering*

### The Cipher Seed (the_cipher_seed)

*cosmology*

Every descent into The Phenomena is stamped by a Cipher etched into the north gate. The Choir calls it proof of fixed fate; the Wardens say your choices inside the seed are the only free will left.

*Parent: phenomena*

### The Brass Lamp Beacon (brass_beacon)

*canon*

Elcid's brass street lamps act as a tether in the Astral Ether, pulling defeated Wardens back into mended husks before they drift into Revenants. When the lantern goes out, the tether snaps.

*Parent: lantern_wardens*

### Gaia's Scar Tissue (crystal_scar)

*canon*

Where the Rift tore into Gaia, raw Astral Ether bled into stone and hardened into Sinistral Crystals — ground into powder by the Foundry, carved into runes by the Choir, and mourned by the Verdant Canopy.

*Parent: gaia*

### The Phased State (phased_state)

*cosmology*

When a husk slips halfway out of The Noumena into the Astral Ether. Steel passes harmlessly through an unanchored shell, though the mind risks forgetting how to return.

*Parent: astral_ether*

### Intrinsic Power (Anamnesis) (intrinsic_power)

*canon*

The bound memory sleeping inside forged gear. Friction in battle awakens the weapon's True Form for a single strike, ignoring mortal limits.

*Parent: soul_engineering*

### The Four-Soul Tether (lantern_tether_cap)

*canon*

One brass lantern can anchor at most four living souls and a single stray astral fragment beyond Elcid's walls. Anyone left behind must remain inside the Beacon's reach.

*Parent: lantern_wardens*

### The Salvage Tax (salvage_tax)

*canon*

The Ashbound Foundry's half-price buyback law: anything dragged out of The Phenomena is classed as unverified salvage until the Foundry skims fifty percent to stamp it legal.

*Parent: the_ledger_tether*

### Errata (anomaly_errata)

*canon*

What the Lantern Wardens call the anomalies of Elcid Valley: entries the ledger has to correct, struck through in red ink and walked out of the world.

*Parent: lantern_wardens*

### The Uncounted (anomaly_uncounted)

*canon*

The Ashbound Foundry's word for anomalies — things that never made it onto the tally. If it cannot be weighed, it is scrapped.

*Parent: elcid_village*

### The Frayed (anomaly_frayed)

*canon*

The Excommunicated Choir's word for anomalies: threads pulled loose from the weave. The Choir sings them back down into the pattern.

*Parent: elcid_village*

### Elcid Village (elcid_village)

*settlement*

The last walled village before the wilds. Lantern-lit, frugal and stubborn — its inn keeps a hearth burning for anyone who walks back in alive.

*Parent: tutorial_island*

### Whispering Woods (whispering_woods)

*site*

Old growth split by a stone bridge and a slow river. Travellers say the canopy repeats what you say — but a half-breath late, and in a voice not quite yours.

*Parent: tutorial_island*

### Sinistral Peak (sinistral_peak)

*site*

The crooked tower at the island's high point. Its braziers burn without fuel, its floor hums with pale blue crystal, and the dead inside never stay down for long.

*Parent: tutorial_island*

### Highland Pass (highland_pass)

*site*

A cold rock corridor between the peaks. Frost takes the grass by noon, and storms gather over the ridges as if called.

*Parent: tutorial_island*

### Sheol (The Ninefold Pit) (ancient_cave)

*site*

A rift in the northern rock that the Wardens sealed and never mapped. The old texts call it the place where Malkuth stops agreeing with itself.

*Parent: tutorial_island*

### The Lantern Wardens (lantern_wardens)

*faction*

The watch that keeps the lamps of Elcid lit and walks the passes with them. Their one rule: never carry an unlit lantern past the walls.

*Parent: tutorial_island*

### Sinistral Crystal (sinistral_crystal)

*relic*

Pale blue shards that grow in the Peak's veins. They hum when something is about to happen, and they are the only stone that does not go dark at night.

*Parent: sinistral_peak*

### The Sinistral Blight (sinistral_blight)

*blight*

A pale creeping rot that seeps out of Sinistral Peak and lifts the dead where it pools. Fire scatters it; nothing yet has cured it.

*Parent: sinistral_peak*

### The False Demiurge (hollow_sovereign)

*figure*

The crowned thing on the Peak's throne. No chronicle records it arriving — only that the tower was found already kneeling to it.

*Parent: sinistral_peak*

### The Companion Rift (companion_rift)

*cosmology*

Where a caught wild thing stops being an enemy of the Phenomena and becomes a Companion of the Noumena. Whatever steps through fights beside you — as itself, and as it appears.

*Parent: phenomena*

### Kael (hero_kael)

*hero*

The first name on Elcid's watch-roll. Kael took the Lantern Wardens' oath the year the Peak's braziers lit themselves, and has been walking toward them ever since — fire holds no fear for him.

*Parent: elcid_village*

### Mirabel (hero_mirabel)

*hero*

An Arcanist who studied the noumena in Elcid's back room until the books stopped being enough. She reads the hum of Sinistral Crystal the way other people read weather.

*Parent: elcid_village*

### Halvard (hero_halvard)

*hero*

Raised on the passes, where you learn that a heavy blade and a patient arm outlast any storm. Halvard came down from Purgatory Ridge hauling a glacier-forged greatsword and very little else.

*Parent: highland_pass*

### Vesper (hero_vesper)

*hero*

A tactician who mapped the woods' trails before anyone called it a job. Vesper counts the seconds between a foe's footing and its fall — lightning leaves her unbothered.

*Parent: whispering_woods*

### Gideon (hero_gideon)

*hero*

A sage archer who learns a beast before he looses at it. His arrows carry the cold of the highlands and a blessing older than the Wardens' lanterns.

*Parent: whispering_woods*

### Astrid (hero_astrid)

*hero*

Last veteran of Elcid's standing guard. Astrid holds the line where the map ends, spear planted, and has never stepped back from a fire.

*Parent: elcid_village*

---

## Talent Tree (Scars)

- **Node Cost**: 1 Mark per node (Tier 5 deep Scars cost 6)
- **Respec Cost**: 250 gold (Lethean Absolution)
- **Currency**: Achievement Marks (1 per unlocked Mark of Malkuth)

#### Iron (fighter)

The body remembers every blow — the whole party stands longer and hits harder.

| ID | Name | Tier | Kind | Cost | Effect |
|---|---|---|---|---|---|
| f_iron_skin | Iron Skin | 1 | stat | 1 | Every hero gains +10 % maximum HP. |
| f_keen_edge | Keen Edge | 2 | stat | 1 | Every hero gains +8 % STR. |
| f_bulwark | Bulwark | 3 | stat | 1 | Every hero gains +12 % Armour. |
| f_sunder | Sunder | 4 | ability | 1 | Ability — Sunder (35 IP): a sweeping blow that strikes every enemy. |
| f_iron_blood | Iron Blood | 5 | stat | 6 | Deep Scar — every hero gains +20 % maximum HP. Stacks with Iron Skin. |

#### Ether (mystic)

What the mind keeps — mana, spells and speed for the whole party.

| ID | Name | Tier | Kind | Cost | Effect |
|---|---|---|---|---|---|
| m_deep_well | Deep Well | 1 | stat | 1 | Every hero gains +15 % maximum MP. |
| m_arcane_focus | Arcane Focus | 2 | stat | 1 | Every hero gains +8 % INT. |
| m_swift_mind | Swift Mind | 3 | stat | 1 | Every hero gains +8 % DEX. |
| m_aether_font | Aether Font | 4 | ability | 1 | Ability — Aether Font (35 IP): mends the whole party and cures Poison and Stun. |
| m_still_well | Still Well | 5 | stat | 6 | Deep Scar — every hero gains +20 % maximum MP. Stacks with Deep Well. |

#### Hand (gatherer)

What the hands forget — patience at the node, faster cycles and richer harvests.

| ID | Name | Tier | Kind | Cost | Effect |
|---|---|---|---|---|---|
| g_steady_hands | Steady Hands | 1 | gather | 1 | Gathering awards +20 % XP. |
| g_swift_rhythm | Swift Rhythm | 2 | gather | 1 | Gather cycles run 15 % faster (live and offline). |
| g_lucky_find | Lucky Find | 3 | gather | 1 | Rare drops from nodes are 5 % more likely. |
| g_harvest_feast | Harvest Feast | 4 | ability | 1 | Ability — every harvest yields +1 extra item. |
| g_old_roots | Old Roots | 5 | gather | 6 | Deep Scar — gather cycles run another 15 % faster. Stacks with Swift Rhythm (live and offline). |

---

## Achievements (Marks of Malkuth)

| ID | Name | Stat | Target | Secret | Description |
|---|---|---|---|---|---|
| first_blood | First Blood | kills | 1 | No | Defeat your first monster. |
| slayers_oath | Slayer's Oath | kills | 50 | No | Defeat 50 monsters. |
| wanderer | Wanderer | steps | 1000 | No | Take 1,000 steps across Malkuth. |
| pathfinder | Pathfinder | steps | 5000 | No | Take 5,000 steps across Malkuth. |
| new_friend | New Friend | catches | 1 | No | Catch your first monster. |
| stable_keeper | Stable Keeper | catches | 5 | No | Catch 5 monsters. |
| coin_purse | Coin Purse | goldEarned | 1000 | No | Earn 1,000 gold. |
| merchants_favourite | Merchant's Favourite | goldEarned | 10000 | No | Earn 10,000 gold. |
| curious_fingers | Curious Fingers | chestsOpened | 1 | No | Open your first chest. |
| treasure_hunter | Treasure Hunter | chestsOpened | 10 | No | Open 10 chests. |
| seasoned | Seasoned | heroLevel | 10 | No | Raise a hero to level 10. |
| well_equipped | Well Equipped | gearOwned | 25 | No | Own 25 pieces of gear. |
| alefia_explorer | Malkuth Explorer | areas | 4 | No | Visit every area of Malkuth. |
| master_gatherer | Master Gatherer | skillMax | 5 | No | Reach level 5 in any life skill. |
| bestiary_keeper | Bestiary Keeper | species | 5 | Yes | Win battles against 5 different monster species. |
| dedicated | Dedicated | playtime | 3600 | Yes | Play for one hour in total. |
| rift_walker | Rift Walker | phenomenonFloors | 1 | No | Clear your first Phenomenon floor. |
| deep_descent | Deep Descent | phenomenonFloor | 10 | No | Reach floor 10 of the Phenomenon. |
| azure_hoard | Azure Hoard | phenomenonBlue | 1 | Yes | Carry a Blue-chest treasure out of the Phenomenon. |
| phenomenon_champion | Phenomenon Champion | phenomenonBest | 1000 | Yes | Bank a Phenomenon run score of 1,000. |
| forged_hero | Forge a Hero | heroesCreated | 1 | No | Create your own hero in the Character Creator. |
| hero_maker | Hero Maker | heroesCreated | 6 | No | Create 6 heroes of your own. |
| tether_mended | Tether Mended | revives | 1 | No | Revive a fallen hero with Brass Lamp Oil. |
| campfire_embers | Embers in the Dark | campfires | 1 | Yes | Rest at a campfire inside the Phenomenon. |
| unbroken_floor | Not One Down | flawlessFloors | 3 | No | Clear 3 Phenomenon floors without losing a hero. |
| weak_point | Weak Point | weakHits | 1 | No | Strike an enemy's elemental weakness in battle. |
| the_devourer | The Devourer | absorbSeen | 1 | Yes | Watch an enemy absorb an element it was fed. |
| off_balance | Off Balance | staggers | 1 | No | Knock an enemy back in the turn order with a weakness hit. |
| broke_the_tell | Broke the Tell | heaviesBroken | 1 | Yes | Break a boss's telegraphed heavy attack before it lands. |
| wayays_angle | Wayay's Angle | companionWeakHits | 1 | No | Have your Companion strike an enemy's elemental weakness. |
| steady_hand | Steady Hand | idlePayouts | 1 | No | Claim your first verified idle payout. |
| zealot_mark | Zealot's Mark | factionTierMax | 3 | No | Reach Tier 3 in any faction conviction. |
| equilibrium | Equilibrium | factionTiersEqual | 1 | No | All four faction conviction meters at the same tier. |
| field_notes | Field Notes | weakDiscovered | 1 | No | Learn an enemy's weakness by striking it in battle. |
| sharp_eye | Sharp Eye | weakRevealed | 1 | No | Examine a foe to reveal its elemental affinities. |
| first_spark | First Spark | crafted | 1 | No | Craft your first item at the forge. |
| tempered | Tempered | gearUpgrades | 1 | No | Temper a piece of gear to +1. |
| whetted_twice | Whetted Twice | gearMaxLevel | 2 | No | Temper a piece of gear to +2. |
| hearthkeeper | Hearthkeeper | recipesCrafted | 1 | No | Craft every recipe at the forge. |
| ledger_opened | The Ledger Opens | questsDone | 1 | No | Close your first entry of the Lantern Warden Ledger. |
| ledger_closed | The Ledger Closed | questsDone | 1 | No | Close every entry of the Lantern Warden Ledger. |

---

## Quests — The Lantern Warden Ledger (E39)

| # | ID | Name | Giver | Counter | Target | Main | Description |
|---|---|---|---|---|---|---|---|
| I | q01 | The Unlit Road | The Lantern Wardens | steps | 100 | No | Walk a hundred steps under Malkuth's sky. A lantern that never leaves the shelf never learns to gutter. |
| II | q02 | The Walled Lamp | Selina, the Elcid watch | visit instance:instance_elcid | 1 | No | Enter Elcid Village. Keep your lanterns lit past the walls — the watch wants to see who is carrying one. |
| III | q03 | Where the Boughs Whisper | The Woods Ranger | visit instance:instance_woods | 1 | No | Walk into Whispering Woods. Something beneath those boughs has learned to walk back — engage it carefully, or not at all. |
| IV | q04 | Bones That Refuse | The Lantern Wardens | kills | 5 | No | Defeat 5 monsters of the Phenomena. They do not stay down on their own — that is the whole trouble. |
| V | q05 | What the Dead Left Behind | The Lantern Wardens | chestsOpened | 2 | No | Open 2 chests. What earlier Wardens carried, they carried no further. |
| VI | q06 | A Steady Hand | Master Tubal | crafted | 1 | No | Forge your first item at the Elcid hearth. Bring your own ore — the fire is not free, and neither is my patience. |
| VII | q07 | The Peak's Shadow | The Lantern Wardens | visit instance:instance_tower | 1 | No | Enter Sinistral Peak. The tower was found kneeling; whatever it kneels to is still inside. |
| VIII | q08 | The Ledger Closed | The Lantern Wardens | slay hollow_sovereign | 1 | Yes | Defeat The False Demiurge at Sinistral Peak. Close the Ledger, and the north Phenomenon Gate answers. |

---

## Vendors

### Sera of the Scales (elcid_merchant)

- **Title**: Elcid Provisioner

- **Location**: instance_elcid · NPC `npc_merchant`

- **Stock**: healing_herb, mana_tonic, camp_ration, viper_gall_antidote, smelling_salts, brass_lamp_oil, silver_tipped_cartridge, crystal_powder_charge, viper_dagger, hunters_bow, flame_brand, ranger_vest, crimson_robe, silver_charm, volt_ring

- **Sell Price**: floor(price / 2)

- **Greeting**: Everything on the shelf has a price, and none of it is charity. I buy what you drag out of the dark — if it still has a shape. Coin first.

---

## The Forge — Recipes (E38)

| ID | Name | Tier | Inputs | Output | Gold Fee | Description |
|---|---|---|---|---|---|---|
| charcoal | Charcoal | 1 Hearth | Oak Log ×2 | Charcoal ×2 | 4 | Kiln-burnt oak — the forge's fuel for the hotter smelts. |
| smoked_trout | Smoked Trout | 1 Hearth | River Trout ×1 + Oak Log ×1 | Smoked Trout ×1 | 8 | River trout smoked over oak. A cheap meal that mends the whole party. |
| bitter_draught | Bitter Draught | 1 Hearth | Pale Carp ×1 + Oak Log ×1 | Bitter Draught ×1 | 15 | A pale carp boiled down to a tonic the tongue hates and the mind thanks. |
| bronze_ingot | Bronze Ingot | 2 Bronze | Copper Ore ×3 + Charcoal ×1 | Bronze Ingot ×1 | 18 | Copper smelted down over charcoal. Feeds the +1 temper. |
| salted_ration | Salted Ration | 2 Bronze | River Trout ×2 + Amber Resin ×1 | Salted Ration ×1 | 18 | Trout packed in amber resin-salt — it keeps, and it mends deep. |
| ether_tincture | Ether Tincture | 2 Bronze | Sinistral Crystal ×1 + River Trout ×1 | Ether Tincture ×1 | 20 | A Sinistral shard steeped in trout broth. Restores a deep well of MP. |
| wrought_iron_bar | Wrought Iron Bar | 3 Steel | Bronze Ingot ×1 + Sinistral Crystal ×1 + Charcoal ×1 | Wrought Iron Bar ×1 | 35 | Bronze re-smelted around a Sinistral shard — it hums when struck. |
| crucible_steel_bar | Crucible Steel Bar | 3 Steel | Wrought Iron Bar ×2 + Charcoal ×2 | Crucible Steel Bar ×1 | 60 | Wrought iron folded with charcoal until it rings. Feeds the +2 temper. |

- **Temper (D169)**: max +2 · +20 % of each base stat per level (rounded, min +1) · +1 = bronze_ingot ×1 + 25 % of the piece's price · +2 = crucible_steel_bar ×1 + 50 % of the piece's price

---

## Life Skills

- **Max Level**: 10

- **Offline Rate**: 25% of live accrual

- **Offline Cap**: 8 hours


### Skills

| ID | Name | Where | Primary Item | Rare Item | Lore |
|---|---|---|---|---|---|
| woodcutting | Woodcutting | Oak Trees (O) — Whispering Woods & Elcid Village | oak_log | amber_resin | whispering_woods |
| mining | Mining | Copper Veins (C) — Whispering Woods & Sinistral Peak · Crystal Veins (X) — Sinistral Peak | copper_ore | rough_gem | sinistral_peak |
| fishing | Fishing | Fishing Spots (F) — Elcid Village river & Whispering Woods bridge | river_trout | pale_carp | elcid_village |

### Nodes

| Glyph | Node | Skill | Action | Cycle (s) | XP | Rare % | Item | Rare Item |
|---|---|---|---|---|---|---|---|---|
| O | Oak Tree | woodcutting | Chopping | 3 | 10 | 10 | oak_log | amber_resin |
| C | Copper Vein | mining | Mining | 3.5 | 14 | 10 | copper_ore | rough_gem |
| X | Sinistral Crystal Vein | mining | Mining | 3.5 | 25 | 0 | sinistral_crystal | - |
| F | Fishing Spot | fishing | Fishing | 4 | 12 | 12 | river_trout | pale_carp |

---

## Campfire

- **Floors**: 3, 6, 9

- **Ration**: `camp_ration` — restores 35% HP / 35% MP

- **Note**: One Traveler's Ration feeds the whole party (+35 % HP / MP). Resting is free — Continue never costs anything.


### Banter

#### Floor 3

- **Kael:** Three floors down and the lamp is still half full. Either Sera waters her oil, or the Phenomenon drinks slower than we do.
- **Halvard:** Spare me the accounting. Hand me a ration and tell me the fire is real before I start believing in it.

#### Floor 6

- **Mirabel:** The Choir's ledgers never record a floor below six. Strange how the oil runs cheapest exactly where the records stop.
- **Vesper:** The Foundry prints blight alerts the way it prints coin. Sit closer to the flame — you will want the warmth when the price goes up.

#### Floor 9

- **Halvard:** Old Jonah's rations taste like the bottom of a well. I would complain, but the well is listening.
- **Kael:** Then eat quiet. Whatever waits below has been counting our footsteps since the Threshold — let it count us fed.

---

## Phenomenon Cave Tables

- **Depth**: The Phenomenon — 10 floors

- **Grid**: 24×14 tiles @ 40 px · 6–8 rooms

- **Floor Names**: The Threshold, Fractured Gallery, Whispering Dark, Cistern of Echoes, The Broken Stair, Hall of Mirrors, Ember Vault, Hollow Choir, The Long Descent, Heart of the Phenomenon

- **Score**: floor 100 · chest 25 · battle 10

- **Red Chests**: 2 · **Blue Chest Floors**: 2, 5, 8

- **Red Loot Pool**: healing_herb, mana_tonic, camp_ration, viper_dagger, ranger_vest, silver_charm, crimson_robe, hunters_bow, flame_brand, viper_gall_antidote, smelling_salts, brass_lamp_oil, silver_tipped_cartridge, crystal_powder_charge, oak_log, amber_resin, copper_ore, rough_gem, sinistral_crystal, purified_ash, blight_distillation, sheol_salvage, river_trout, pale_carp

- **Blue Loot**: knights_plate, glacier_blade, glacial_mail, storm_staff, volt_ring, lion_crest, sunlit_spear, alchemist_flask, valkyrie_halberd, sinistral_sigil


### Encounters

| Floor | Encounter | Monsters | Boss |
|---|---|---|---|
| 1 | meadow_patrol | 2 | - |
| 2 | meadow_patrol | 2 | - |
| 3 | meadow_patrol | 3 | - |
| 4 | frost_cavern | 3 | - |
| 5 | frost_cavern | 3 | - |
| 6 | frost_cavern | 3 | - |
| 7 | frost_cavern | 4 | - |
| 8 | frost_cavern | 4 | - |
| 9 | frost_cavern | 4 | - |
| 10 | sinistral_throne | 2 | sinistral_warden |
