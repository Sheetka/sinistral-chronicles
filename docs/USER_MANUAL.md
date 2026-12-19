# USER MANUAL — Sinistral Chronicles

*Auto-generated from source data. Do not edit by hand (run `node scripts/generate-wiki.js`).*

---

## How to Play

Sinistral Chronicles is a Lufia II-inspired roguelite RPG. You lead a party of 4 heroes (+ 1 companion monster) across The Vestibule, delving into instances, gathering resources, and descending through the Phenomenon (procedural floors).

### Core Loop

1. **Overworld**: Walk the 36×28 tile grid (WASD / arrows / click). Tall grass (`g`), dark woods (`w`), and highland passes (`s`) trigger wild battles. Step onto portals (`V`, `G`, `D`) to enter instances.

2. **Instances**: Village (Elcid), Overworld Instance (Whispering Woods), Dungeon (Sinistral Peak). Visible monsters walk the grid — bump to fight. Gather at nodes (`O`, `C`, `X`, `F`). Open chests, avoid traps.

3. **Battle**: Turn-based. Heroes act on their turn (Attack / Skill / Item / Flee). The Companion monster auto-fights per its stance (Aggressive / Guard / Support). Win for XP, gold, and catch chances.

4. **Progression**: Heroes level up (learn spells). Talent Tree (K) spends achievement points for permanent stat boosts and Scar abilities. Gear grants IP skills (equip to swap). Companion monsters gain XP separately.

5. **Phenomenon (E4/E5)**: Enter the north Phenomenon Gate (rift) for a 10-floor run. Seed = `phenomenon-<8 hex>`. Score = floors × enemies + gold. Personal bests tracked per seed.

---

## Controls

| Context | Key / Action | Description |
|---|---|---|
| Overworld | WASD / Arrows | Move (4-directional, tile-snapped) |
| Overworld | Click / Tap | Set walk target (BFS pathfinding) |
| Overworld | Enter / Space | Interact (NPC, node, chest, portal) |
| Overworld | M | Open World Map modal |
| Overworld | K | Open Disciplines (Talent Tree) modal |
| Overworld | T | Open Marks (Achievements) modal |
| Overworld | I | Open Inventory / Bag |
| Overworld | C | Open Companions modal |
| Overworld | Escape | Pause / Close modal |
| Battle | 1–4 / Click | Select hero action target |
| Battle | A | Attack (default action) |
| Battle | S | Open Skill submenu |
| Battle | I | Open Item / Field-Kit submenu |
| Battle | F | Flee |
| Battle | T | Open Marks (Achievements) |
| Battle | Escape | Cancel / Close submenu |
| Modals | Tab / Shift+Tab | Cycle focus |
| Modals | Escape | Close modal |
| Menus | Enter / Click | Confirm |
| Global | F5 | Dev Tools (if enabled) |

---

## Systems Reference

### Elements (10)

Physical · Fire · Ice · Lightning · Holy · Ballistic · Water · Earth · Blight · Phantom. Weak 1.5×, Resist 0.5×, Immune 0.0×, Absorb -0.5× (heals). Holy is unresistable.

### Status Effects

Debuffs: Poison (10% max HP/turn), Stun (skip turn), Tether Fray (+25% phantom/holy taken, +30% IP gain), Rot (-50% healing), Audited (+25% ballistic/physical taken). Buffs: ATK Up (+35% dmg), DEF Up (-30% dmg taken), Phased (-50% direct dmg).

### Life Skills

Woodcutting (Oak Log / Amber Resin), Mining (Copper Ore / Rough Gem / Sinistral Crystal), Fishing (River Trout / Pale Carp). Gather at instance nodes → resources flow to Global Bag.

### Talent Tree (Disciplines)

3 branches: Iron (Fighter), Ether (Mystic), Hand (Gatherer). 5 nodes each — the Tier 5 deep Scar costs 6 Marks. Node cost = 1 Mark (a Mark of Malkuth). Respec (Lethean Absolution) = 250 gold. Abilities: Sunder (Iron) / Aether Font (Ether) / Harvest Feast (Hand).

### Companion Monster

5th slot, auto-battle. Stances: Aggressive (attack), Guard (heal/defend), Support (heal/buff party). Caught in battle (weakened + status = higher rate). 12-slot stable. Separate XP stream.

### Field-Kit (Battle Items)

Viper-Gall Antidote (cure Poison), Smelling Salts (cure Stun), Brass Lamp Oil (Tether Pull: revive 25%), Silver-Tipped Cartridge (60 fixed dmg, ignores Phased), Crystal-Powder Charge (45 AoE fire).

### Campfire

Floors 3, 6, 9 of Phenomenon. Eat Ration (HP+MP), banter, save. Carries IP to next floor (50%, floor 25).

### The Forge (E38)

Master Tubal in Elcid Village opens **The Forge — Craft & Temper**: 8 recipes — the metal path Charcoal → Bronze Ingot → Wrought Iron Bar → Crucible Steel Bar and the hearth kitchen Smoked Trout · Salted Ration · Bitter Draught · Ether Tincture — plus the +1 / +2 temper on any gear piece (+20 % of each base stat per level; +1 = Bronze Ingot + 25 % of the piece's price, +2 = Crucible Steel Bar + 50 %). Crafting spends gold and bag resources; it never pays gold out.

### The Lantern Warden Ledger (E39)

The Journal (J) lists the 8 authored Lantern Warden entries — walk 100 steps, enter Elcid Village and Whispering Woods, defeat 5 monsters, open 2 chests, forge your first item, enter Sinistral Peak, then defeat The False Demiurge. Entries close in order, every one reads a counter the save already keeps, and closing the last entry opens the north Phenomenon Gate.

---

## Quick Reference Tables

### Elements

| ID | Name | Short | Color |
|---|---|---|---|
| physical | Physical | PHY | #cbd5e1 |
| fire | Fire | FIR | #fb923c |
| ballistic | Ballistic | BAL | #e7c26b |
| ice | Ice | ICE | #38bdf8 |
| lightning | Lightning | LTN | #facc15 |
| holy | Holy | HLY | #fde68a |
| water | Water | WTR | #60a5fa |
| earth | Earth | ERT | #b08968 |
| blight | Blight | BLT | #a3e635 |
| phantom | Phantom | PHN | #c084fc |

### Status Effects

| ID | Name | Short | Type | Turns | Description |
|---|---|---|---|---|---|
| poison | Poison | PSN | debuff | 3 | Takes 10% max HP damage at the end of each turn. |
| stun | Stun | STN | debuff | 1 | Unable to act on the next turn. |
| atk_up | ATK Up | ATK+ | buff | 3 | Attack and Magic damage increased by 35%. |
| def_up | DEF Up | DEF+ | buff | 3 | Incoming damage reduced by 30%. |
| phased | Phased | PHZ | buff | 2 | Half-shifted into the noumenal: direct damage taken is reduced by 50%. |
| tether_fray | Tether Fray | FRY | debuff | 3 | Unanchored: takes 25% more phantom and holy damage and gains 30% more IP. |
| rot | Rot | ROT | debuff | 3 | Blighted: healing received is reduced by 50%. |
| audited | Audited | AUD | debuff | 3 | Foundry target-lock: takes 25% more ballistic and physical damage. |

