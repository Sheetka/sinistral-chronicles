# THE GENERAL BIBLE: Sinistral Chronicles

Canonical reference for world-building, philosophy, factions, characters, monsters, mechanics-as-lore, UI palette tokens, the style guide (§11, merged from `STYLE_GUIDE.md`), companion SOP, and 3D visual grammar. Reconciled from the live codebase (`v0.8.89-alpha.001` "Item Attributes", `SAVE_SCHEMA` 4), the Design Feedback review, the Gemini design handoff (`docs/IMPROVEMENTS_GEMINI.md`, 2026-12-18 — routed into `docs/ROADMAP.md` E62–E66 and §1 · §3.6 · §3.9 · §5.11 · §5.12 · §12 below), the live Doc's Cycle "Patch #2 (Fresh Start)" (2026-12-18 — **§3.10** below, plus `docs/ROADMAP.md` E70–E72 and D231–D236, mirrored in `docs/IMPROVEMENTS_GEMINI.md` `## Current sync`), and code-grounded systems analysis.

---

## 1. High Concept, Identity & Creative Charter

- **Title & Build:** Sinistral Chronicles (`v0.8.28-alpha.001`, `SAVE_SCHEMA` 4).
- **Platform:** Windows PC desktop first (no-build vanilla HTML/CSS/JS plus vendored Three.js r147 and the bundled Cinzel face (D228 · D229), double-click `index.html` over `file://`). Smartphone mode (**E33**) is deferred until the PC version is solid.
- **Genre:** Pixelated-3D gothic JRPG with a seeded roguelite endgame (*The Phenomena / Sheol*) and *Melvor Idle* / *Old School RuneScape*-style Life Skills.
- **Core Inspirations:** *Lufia II: Rise of the Sinistrals* (Ancient Cave, IP gear skills, Red vs. Blue chests), *Octopath Traveler* (2.5D diorama), *Darkest Dungeon* (bleak tone, torchlight risk), *RIFT Online* (Guardians vs. Defiant faction split), *Melvor Idle* / *Old School RuneScape* (slow idle gathering, active cues, right-click *Examine*).
- **Classless Weapon-Driven Roles:** There are **no fixed character classes**, only **equipped weapon families**. Combat roles come from equipped gear (`sword`, `greatsword`, `dagger`, `rod`, `bow`, `spear`, `halberd`, `censer`, `katana`, plus future Foundry ballistic weapon families).

### Creative, Tone & Difficulty Charter

→ Moved to `docs/LORE_BIBLE.md` (verbatim).

## 5. Philosophy-as-Systems Mechanics (Shipped & Integrated Design)

### 5.1 Combat Rules, Talent Tree (`v0.8.1`) & Code-Grounded Tuning

- **Manual Tactical Combat Only:** No idle auto-repeat combat. Turn-based 4 heroes + 1 auto-battling Companion (`Wayay`, whose **`NEXT ...` Intent** you read because Companions are free astral fragments, never puppets).
- **Shipped E13 Talent Tree (`src/data/talentTree.js`, 1 Mark per E36 achievement, 250G respec):**
  - **Iron** *(code id `fighter`; display name via `U-06`)*: `Iron Skin` (+10% Max HP) · `Keen Edge` (+8% STR) · `Bulwark` (+12% Armour) · `Sunder` (35 IP sweeping AoE strike) · **`Iron Blood`** (+20% Max HP — **Tier 5, 6 Marks**).
  - **Ether** *(code id `mystic`)*: `Deep Well` (+15% Max MP) · `Arcane Focus` (+8% INT) · `Swift Mind` (+8% DEX) · `Aether Font` (35 IP party heal + cures Poison and Stun) · **`Still Well`** (+20% Max MP — **Tier 5, 6 Marks**).
  - **Hand** *(code id `gatherer`)*: `Steady Hands` (+20% gather XP) · `Swift Rhythm` (15% faster cycles, live & offline) · `Lucky Find` (+5% rare drop chance) · `Harvest Feast` (+1 extra item per harvest) · **`Old Roots`** (+15% faster gather cycles, live & offline — **Tier 5, 6 Marks**).
  - **Display renames (`U-06` · `E54` · `D179`):** the tree reads **Scars**, its three branches **Iron · Ether · Hand**, and its currency the **Mark** (one per unlocked achievement — the `Trophies [T]` panel becomes **`Marks [T]`**). JS ids and save keys are unchanged.
  - **Tier 5 — spending the surplus (`F-10` · `D180`):** `achievements.js` grants ~20 Marks but the 12 shipped nodes cost only 12 → add a **Tier 5** of deep Scars under each of the three branches, priced so the full Mark total can be spent (no fourth branch); retheme the generic node/trophy copy (*Anamnesis Scars*, *First Bleed*, *Salvage Broker*) in the `E51` pass. **✅ shipped `v0.8.6-alpha.001` (E54):** 3 Tier-5 nodes at **6 Marks** each — `f_iron_blood` **Iron Blood** (+20% max HP) · `m_still_well` **Still Well** (+20% max MP) · `g_old_roots` **Old Roots** (+15% gather cycle) → **15 nodes / 30 Marks**; `engine/talentTree.js` gains `nodeCost(nodeOrId)` (internal `baseCost()`), `spent()` / `respec` refund the real per-node cost and `snapshot()` exposes per-node `cost` + top-level `nodeCost`. The 30 goal ids and the trophy copy ship **unchanged** (`G-16`'s trophy rework stays out).
- **Planned Combat Polish (`E40`) & Deep-Dive Improvements:**
  - Front Row / Back Row formation, Boss telegraphs, Stagger/Delay/Break, Elemental/Status Resonance combos, `1x`/`2x` speed.
  - Keep `holy` unresistable and add a magic payoff (small crit chance against `weak` targets or Elemental Resonance).
  - Add proactive IP gain (`+6-8` IP on normal `Attack`, `+4` on weakness hits) alongside hit-IP so glass-cannon casters also build IP.
  - Rework `Phased` from a flat `0.5x` shield into **`0.25x` vs `physical`** while taking **`100-125%`** from `phantom`, `holy`, and **Silver-Tipped Cartridges**.
  - Add an early-game Spiritual cleanse (`purify` / `Viper-Gall Antidote` / `Smelling Salts`) to complement `Aether Font`, and give heavy enemy skills turn cooldowns while keeping `mp: 0`.
  - **Enemy AI archetypes (`M-02` · `E53`):** tag `ENEMIES` entries — *Predatory* (hounds/wraiths) focus the lowest-HP% or `Phased` target; *Inquisitorial* (Choir/Foundry) punish buff stacking or `Stun`/`Rot` `mp > 0` casters; *Telegraphed Boss Cycle* (Hollow Sovereign / False Demiurge) repeats a 3-turn posture (*Gather Tether* → *False Intent Strike* → *Crimson Flare* AoE). Simple beasts and carrion stay instinctive; `_chooseEnemyAction` (`battleEngine.js:711-731`) stops rolling uniform random. **✅ shipped `v0.8.5-alpha.001` (E53, D187 · D189):** `ai` field (`instinctive` · `predatory` · `inquisitorial` · `boss_cycle`, absent = instinctive) + `bossCycle` on `sinistral_warden`; `_chooseEnemyAction` dispatches to `_choose{Instinctive,Predatory,Inquisitorial,Boss}Action`, `getEnemyIntent(unit)` returns the boss's next posture, the canvas draws its amber `NEXT · <skill>` tell + a battle-log telegraph line, and a `weak` hit on a telegraphed heavy (`telegraph: true`) breaks it (cycle steps back). New skills `enemy_gather_tether` · `enemy_false_intent_strike` · `enemy_rot_edict`; the 3 E57 statuses gained their consumers (`tether_fray` +25 % phantom/holy taken & +30 % IP on hit · `audited` +25 % ballistic/physical taken · `rot` −50 % healing received, `Formulas.STATUS_TUNING`).
  - **Stagger / turn pushback (`M-03` · `E53`):** a hit on an enemy's `weak` element pushes its next action **1–2 slots back** in `turnQueue` (`battleEngine.js:237-246` sorts only by static `dex` today), or breaks a telegraphed heavy boss skill — element discovery becomes turn-order play, beside the existing `stun`. **✅ shipped `v0.8.5-alpha.001`:** `_maybeStaggerEnemy` in `_applyAttackHit` (1 slot, 2 on a crit, once per enemy per round; a target that already acted banks `staggerPush` for the next round), `_roundOrder()` applies the pushback at round start **and** in the `getUpcomingTurnOrder()` preview (so the turn bar shows it), the telegraph break steps `bossCycleIndex` back with a `TELL BROKEN` float; Trophies `off_balance` · `broke_the_tell` (secret) · `wayays_angle`.
  - **Affinity-aware Companion AI (`M-05` · `E53`):** `_companionAttackMove` (`battleEngine.js:771-782`) multiplies its `power * hits * enemyCount` score by known enemy affinity via `Formulas.getElementAffinity`, so Wayay and caught beasts stop throwing `wayay_tide` into water-resistant foes. **✅ shipped `v0.8.5-alpha.001`:** `_companionAttackAction(unit, moves, enemies)` scores every attack option (the moves + the plain physical attack) per target — weak 1.5 · normal 1.0 · resist 0.5 · immune / absorb never picked — and picks the best (move, target) pair; the intent pill semantics are unchanged.
  - **Battle speed toggle (`S-01` · `E40`):** a compact `1x / 2x` button in the top-right combat bar multiplies animation lerp / wait timers in `main.js` — never RNG or damage math — so multi-floor Sheol runs stay snappy.

### 5.2 False Intent & Noumenal Sight (Combat UI Subversion)

- **Mimetic Intents:** Uncanny *Phenomena* enemies display false E40 intent icons (e.g., showing a normal "Defend" icon marked only by a subtle 1px tremor, slight hue shift, or extra joint twitch on the 3D mesh).
- **Counterplay:** Spending **Brass Lamp Oil**, using Wayay's passive scan, or using Right-Click **Examine** in combat strips the illusion and exposes the true **Noumenal Intent** (e.g., "Defend" cracks open into "Counter-Drain"). No tutorial: players learn by getting bitten when they trust appearances on Floor 3.
- **Progressive Bestiary Discovery (`S-03` · `E56`):** enemy weaknesses read `???` in both the Monster Info popup and the Bestiary until earned — by hitting them with that element, using `Examine`, or Wayay's passive scan. `Examine` becomes a real combat scouting tool instead of pure flavour.
- **Gemini handoff (2026-12-18):** `G-11` restates this section — **no change**; the mechanical siblings of the same idea (`G-07` hallucination, `G-21` prompt injection) are specced in **§5.11** (E62).

### 5.3 Lantern Fuel & The Tether Dial (Sheol Risk/Reward Loop)

Turns *The Brass Lamp Beacon* into an active resource inside Sheol:

- **Bright Tether (75–100% Oil):** Full Noumenal anchor, honest telegraphs, normal Salvage Tax, safe retreat to Elcid.
- **Dim Tether (25–74% Oil):** The Four-Soul Tether frays. `Phased` triggers more often on both sides, IP charges 30% faster from Ether friction, and Blue Chest drop rate rises.
- **Snuffed (0% Oil):** Enemy HP bars and intents vanish, *Unlit Sentinels* hunt the floor, and a fallen hero does not snap back to Elcid's beacon. Their husk stays on that floor as a mini-boss you must defeat on a future seed to recover their Blue Chest gear.
- **Code note (`D181`):** no lantern-fuel field exists in `src/` yet — the Tether Dial is design-only until the `E52` lantern-fuel work lands, and Tether Pull revival therefore ships **without** its `−10%` Oil drain (§5.8, `M-01`).
- **Gemini handoff (2026-12-18):** `G-12` restates this section — **no change**; the Deep Circles' fuel pressure (`G-19`: Circles 7–9 burn Brass Lamp Oil **2× faster**) is **E65**.

### 5.4 Smuggling vs. Stamping & *Contrapasso* Relics

- **Legal Route (Master Tubal / Sera):** Declare your Sheol haul at the gate, pay the **50% Salvage Tax**, gain Foundry Standing, and receive Stamped gear eligible for Forge upgrades.
- **Smuggling Route (Old Jonah / Paracels):** Dump unstamped Red Chest relics into the Misty Pier's net-traps or Paracels' cellar before entering Elcid. Bypass the 50% tax and dissolve Mimetic Copies into **Raw Astral Ash** (for Runecrafting/Alchemy). Caught contraband spikes Task Board quotas and doubles Elcid shop prices for 3 days.
- **Red vs. Blue Chests & Unidentified Loot:** Red Chests drop ephemeral *Mimetic Copies* (and unidentified items like *"Unmarked Husk-Blade"* until Examined); Blue Chests drop permanent *True Forms*.
- ***Contrapasso* Relics (Cursed Blue Chest Gear):**
  - *Usurer's Ledger (Accessory):* Doubles gold drops and halves Salvage Tax, but every 100G carried reduces wearer's Max HP by 1%.
  - *Tongue of Babel (Staff):* Casts two elements simultaneously for solo Resonance combos, but scrambles party combat tooltips into untranslated glyphs while equipped.
  - *Censor's Signet (Ring):* Grants immunity to False Intent (always reveals true telegraphs), but permanently blinds the wearer's minimap/fog-of-war in Sheol.
  - *The Scribe's Loupe (Accessory, `G-25` · `E65`):* reveals enemy False Intents and weaknesses on turn 1, but adds **+10 % Salvage Tax** to that floor's haul per secret revealed.
  - *Punch-Card Rosary (Accessory — Choir / Foundry hybrid, `G-25` · `E65`):* **−25 % MP cost** on all spells; every 3rd cast forces the wearer to repeat the previous turn's skill verbatim (`D202` — MP only, not IP).
  - *Lead-Foil Blindfold (Accessory, `G-25` · `E65`):* immunity to `audited` and `tether_fray`, but the wearer's HP bar is hidden until below 25 % HP — you read posture and breathing instead.
  - *Oren's Cracked Wick (Accessory, `E58` · effect `G-04`, `D206`):* Oren's charred, half-melted brass wick-holder on a faded crimson watch-ribbon. **Boon — *Memory of the Watch*:** +20 IP at the start of every Sheol battle and one hidden enemy weakness revealed on turn 1. **Contrapasso — *The Cold Lamp*:** the wearer cannot be revived by Tether Pull / Brass Lamp Oil, and on Kael his `phantom` weakness sharpens from 1.5× to **1.75×**.
  - **Gemini handoff (2026-12-18) — `G-13` / `G-14` restate the three base relics above: no change.** The three newer relics (`G-25`) are filed under **E65**, the *Oren's Cracked Wick* effect (`G-04`) under **E66**; *Sera's 50 % Salvage Tax* and the smuggling routes above are the §5.11 `G-13` echo.
- **`blueLoot` cleanup (`F-08` · `E58`):** `caveTables.js:68-79` still lists `knights_plate`, `glacier_blade`, `glacial_mail`, `storm_staff`, `volt_ring`, `lion_crest` and `sunlit_spear` — all seven are already equipped at game start. Replace them (floors 2 / 5 / 8 first) with Sheol-exclusive permanent *True Forms* and the four *Contrapasso* relics above.

### 5.5 The "Smuggled Provision" Bridge (Idle Life Skills -> Sheol)

Prevents offline gathering from trivializing Floor 1 in permanent Steel plate by making Life Skills craft **expedition consumables, contraband, and permanence anchors**:

| Life Skill | Feeds Into Sheol (Roguelite) | Feeds Into Elcid (Campaign) |
|---|---|---|
| **Smithing / Ordnance** | Field-Kit Charges (`Crystal-Powder Charge`, `Silver-Tipped Cartridge` bypassing `Phased`). | Permanent Bronze/Iron/Steel gear for campaign bosses. |
| **Alchemy (Paracels)** | `Brass Lamp Oil` (controls Tether Dial) and Blight Distillations (high-risk buffs with withdrawal debuffs). | Antidotes, resistance tonics, smelling salts. |
| **Runecrafting (Cassia)** | **Anchor Seals** (rare consumable converting 1 Red Chest item per run into a permanent Blue Chest True Form). | Socketing runes/essences into Blue Chest relics. |
| **Fishing / Cooking (Jonah)** | Between-floor Campfire Rations (uncanny catches like `Pale Carp` / `Charred Eel` grant floor-long mutators). | Steady HP/MP recovery and passive food buffs. |
| **Farming / Beast Mastery (Yael)** | **Wayay's Diet** (feeding specific *Selva Oscura* herbs alters Wayay's auto-battle posture: Aggro / Phased Tank / Intent Scanner). | Companion stat scaling and Catch % boosts. |

- **Resource sink (`F-07` · `E58`):** `items.js:36-92` leaves `oak_log`, `amber_resin`, `copper_ore`, `rough_gem`, `sinistral_crystal`, `river_trout` and `pale_carp` useful only for selling at 50% gold (`vendors.js`). Wire all seven into the **Smuggled Provision Bridge** recipes — `Brass Lamp Oil`, `Antidotes`, `Anchor Seals`, `Silver-Tipped Cartridges`, `Campfire Rations` — so gathering feeds combat.

### 5.6 Activity Mode, Party-Wide Levels & Uncanny Active Gathering (`E50`)

- **Station-Based Activity Mode:** Walk to a physical node or station; **Right-click / long-press** opens a *RuneScape*-style context menu (**Active [Skill]**, **Idle [Skill]**, **Examine**).
- **Slow Idle Baseline (100% Online/Offline Parity) vs. Active Mode:** Idle runs slowly (so overnight AFK sessions supply steady basics without flooding the economy); paying attention to Active cues yields **2x–4x** speed and rare drops. **Farming** ticks in parallel. *(Live code today: `OFFLINE.rate: 0.25` over fast 3.0–4.0 s cycles, `src/data/lifeSkills.js:94-96` → set `OFFLINE.rate: 1.0` and slow the live cycles; `F-05`.)*
- **Party-Wide Skill Lookup Fix (`lifeSkills.js:64-69`):** Change `getLevel` from reading only `heroIds[0]` (leader) to `Math.max` across active heroes (or store Life Skills party-wide in `meta.lifeSkills`) so rotating the leader never drops your gathering level.
- **Uncanny Active Cues (Anti-Bot Feel):**
  - *Mining:* A copper vein occasionally bleeds or twitches (a *Crystal Crawler* mimic). Clicking the bleed triggers an ambush; letting the beat pass lets you harvest a `Sinistral Shard` safely.
  - *Fishing (Old Jonah's Pier):* Sometimes the bobber sinks upward or knocks in a steady human *knock-knock-knock* rhythm. Reeling it in yields uncanny contraband or lost expedition dog-tags (turn in to Virgil for unredacted lore, or to Cassia to suppress for Choir rep).

### 5.7 Element, Resistance & Affinity System (✅ shipped `v0.8.4-alpha.001` — `E57` "Affinity Code"; the `E40` combat consumers stay planned)

Replaces the initial 7-element stub (`physical`, `fire`, `ice`, `lightning`, `holy`, `water`, `phantom`) with a tight 10-element chart across 5 affinity tiers (`weak` 1.5x, `normal` 1.0x, `resist` 0.5x, `immune` 0.0x for elites/bosses, `absorb` -0.5x for Phase 2 bosses or cursed gimmicks).

**The 10 Elements:**

| Group | ID | Short | Role, Lore & Matchups |
|---|---|---|---|
| Material | `physical` | `PHY` | Melee blades, spears, and blunt strikes. Heavy stone/iron plates resist steel more reliably than gunpowder. |
| Material | `ballistic` | `BAL` | **(New)** Ashbound Foundry firearms, grenades, and ordnance (`E49`). Strong vs. winged/fleshy husks (*Torn Cherub*, *Thornback Stalker*); `Silver-Tipped Cartridges` pierce `Phased`. |
| Natural | `fire` | `FIR` | Hearth flame and Sinistral cinders. Scatters `blight` husks and oiled gear, weak into deep water. |
| Natural | `ice` | `ICE` | Purgatory Ridge frost. Bites into `earth` and airborne `lightning` wraiths; resisted by cold constructs. |
| Natural | `lightning` | `LTN` | Conductive arcs with Stun pressure. Tears through `water` spirits and conductive metal gear, grounded by `earth`. |
| Natural | `water` | `WTR` | **(Activated)** Underworld shoreline and Wayay tides. Quenches `fire` and Foundry slag/steam hulls, feeds `earth`, weak vs. `lightning` and `ice`. |
| Natural | `earth` | `ERT` | **(New)** Gaia, *Selva Oscura* briars, and quarry stone. Grounds `lightning` and resists unanchored `phantom`, vulnerable to `blight` and `ice`. |
| Metaphysical | `blight` | `BLT` | **(New)** Sinistral rot, venom, and dark decay. Reclassifies `toxic_mist`, `ip_venom_fang`, `enemy_acid_spit`, `monster_plague_burst`, and `enemy_dark_flare`. Countered by `fire` and `holy`. |
| Metaphysical | `holy` | `HLY` | Noumenal Light anchored in the Astral Ether. Remains universally unresistable (`formulas.js:16`); Gideon/Soren drops the dead-code `holy` resist for `earth`. |
| Metaphysical | `phantom` | `PHN` | **(Activated)** Astral echoes and `Phased` strikes. Pierces `Phased` targets alongside `holy` and Silver-Tipped shot; resisted by rooted `earth` beasts. |

**Updated Monster Affinity Matrix (Current 6 + Planned 12):**

| Species (`E51` Rename) | Element(s) | Weak (1.5x) | Resist (0.5x) | Immune / Absorb (Planned) |
|---|---|---|---|---|
| **Wayay** *(Companion)* | `water`, `phantom` | `lightning` | `physical`, `ice` | — |
| **Severed Husk** *(Blighted Carrion)* | `blight` | `fire`, `holy` | `blight`, `water` | — |
| **Unclaimed Frame** *(Skeletal Revenant)* | `physical`, `blight` | `holy`, `lightning` | `ballistic` | — |
| **Torn Cherub** *(Blightwing Wraith)* | `lightning`, `phantom` | `ice`, `ballistic` | `lightning`, `earth` | — |
| **Calcified Choir** *(Ossuary Behemoth)* | `ice`, `earth` | `fire`, `lightning` | `physical`, `ice` | Elite: `blight` Immune |
| **The False Demiurge** *(Hollow Sovereign, Boss)* | `blight`, `lightning` | `holy`, `ice` | `fire`, `physical` | Phase 2: `blight` Absorb |
| **Thornback Stalker** *(Selva Oscura, catchable)* | `earth` | `fire`, `ballistic` | `lightning`, `phantom` | — |
| **Mire Croaker** *(Selva Oscura, catchable)* | `water`, `blight` | `lightning`, `holy` | `water`, `fire` | — |
| **Weeping Sapling** *(Selva Oscura)* | `earth`, `blight` | `fire`, `ice` | `water`, `lightning` | — |
| **Crystal Crawler** *(Quarry Vein Mimic)* | `earth`, `phantom` | `water`, `physical` | `lightning`, `ice` | — |
| **Unlit Sentinel** *(Lantern Shade)* | `phantom`, `blight` | `holy`, `fire` | `physical` | `Phased` cuts `physical` to 0.25x |
| **Cinder Gargoyle** *(Catacombs, catchable)* | `earth`, `fire` | `water`, `ice` | `fire`, `ballistic` | — |
| **Foundry Strider** *(Brass Automaton)* | `ballistic`, `fire` | `water`, `lightning` | `physical`, `blight` | — |
| **Ashbound Fusilier** *(Foundry)* | `ballistic` | `blight`, `phantom` | `fire` | — |
| **Slag Behemoth** *(Foundry)* | `fire`, `earth` | `water`, `ice` | `fire`, `physical` | — |
| **Pale Boatman** *(Sheol Mini-Boss)* | `water`, `phantom` | `lightning`, `holy` | `water`, `ice` | — |
| **Ashbound Cerberus** *(Sheol, rare catchable)* | `fire`, `ballistic` | `water`, `ice` | `fire`, `blight` | — |
| **Seraph of Ash** *(Sheol Elite/Boss)* | `blight`, `fire` | `holy`, `water` | `fire`, `lightning` | Elite: `blight` Immune |

**Combat Status Pool — 5 live + 3 planned (`F-13` · `E40` / `E57`):** `src/data/statuses.js` ships only `poison`, `stun`, `atk_up`, `def_up` and `phased`; the three lore statuses below join them with the 10-element chart.

| Status | Id | Effect |
|---|---|---|
| Poison | `poison` | **live** — damage over time, cured by `Aether Font` / Field-Kit `Antidote` |
| Stun | `stun` | **live** — skips the unit's next turn |
| ATK Up | `atk_up` | **live** — attack buff |
| DEF Up | `def_up` | **live** — defence buff |
| Phased | `phased` | **live** — flat 0.5x shield today; becomes 0.25x vs `physical` (§5.1) |
| Tether Fray *(Unanchored)* | `tether_fray` | **data only (`E57` ✅)** — +25 % `phantom` / `holy` damage taken, +30 % IP gain (engine consumer with `E53` / `E40`) |
| Rot *(Blighted)* | `rot` | **data only (`E57` ✅)** — healing received reduced by 50 % (engine consumer with `E53` / `E40`) |
| Audited *(Foundry Target-Lock)* | `audited` | **data only (`E57` ✅)** — +25 % `ballistic` / `physical` damage taken (engine consumer with `E53` / `E40`) |

- **Resonance (Layer 2, `E63`):** the Soul-vs-Husk combos built on these statuses + the elements, the three statuses' *active consumers* (`G-01`) and the boss signatures (`G-15`) are specced in **§5.12**.

### 5.8 Sheol Field-Kit, Tether Pull & Campfire Interludes (`E52`)

- **In-battle Field-Kit command (`F-04`):** `items.js:7-34` limits `healing_herb` and `mana_tonic` to outside battle, and `poison` / `stun` can only be cured in combat by 30–35 IP skills (`ip_soothing_aria`, `ip_aether_elixir`, `tree_aether_font`). Add a combat **Field-Kit / Item** command — `Antidote`, `Smelling Salts`, `Brass Lamp Oil`, `Silver-Tipped Cartridges`, `Crystal-Powder Charges` — so Alchemy, Cooking and Foundry ordnance matter live in tactical combat.
- **Tether Pull — in-battle revival (`M-01` · `D181`):** `battleEngine.js:540-558,703-706` skips `!ally.alive` on every heal and target resolve and `items.js` has no revival item, so a round-2 KO stays down until the battle ends. Add a Choir revival spell / `Brass Lamp Oil` combat action reviving **one fallen hero at 25 % HP**. The `−10 %` Lantern Fuel drain inside Sheol is deferred until a lantern-fuel system exists (§5.3 note).
- **Cross-fight IP carryover (`M-04`):** `battleEngine.js:50` hard-resets every hero's `ip` to `25` at battle start. Inside Sheol (`meta.runState`) carry **50 % of ending hero IP** — floor **25** minimum — into the next encounter on the same floor, so resource management spans rooms instead of resetting every skirmish.
- **Campfire interludes (`S-02`):** every 3 floors (after floors 3, 6 and 9) insert a one-screen pause between stairs: eat *Old Jonah* / smuggled rations, spend `Brass Lamp Oil` if needed, and read a 2-line **Party Institutional Friction** banter exchange reacting to the current oil tier or Foundry / Choir / Verdant Canopy standing.
- **✅ Shipped `v0.8.3-alpha.001` "Tether & Campfire" (2026-12-18, E52 — D182–D186):** the battle **Field-Kit [6]** command (`src/data/items.js` `fieldKit: true` — Viper-Gall Antidote · Smelling Salts · Brass Lamp Oil revive 25 % HP · Silver-Tipped Cartridge fixed 60 ignoring Phased · Crystal-Powder Charge fixed 45 AoE, all five on Maren's stock + the run's Red-chest pool), the cross-fight IP carryover (50 %, floor 25, `RunState.carryIp`), and the campfire card after floors 3 / 6 / 9 (`src/data/campfire.js`, optional 1 Traveler's Ration = +35 % HP / MP, resting free). 3 new Trophies → 25; `docs/SFX_BIBLE.md` §8.4 specs `revive_chime` / `campfire_ignite` (synth fallbacks `heal` / `ui_confirm`).

### 5.9 Grounded Renames & the `K` Modal (`U-06` · `E54`)

Display names only — every internal JS id and save key stays exactly as it is (`fighter`, `mystic`, `gatherer`, `trophies`, `lifeSkills`, …).

| Where | Current | Approved |
|---|---|---|
| Top bar | `Skills [K]` | **`Disciplines [K]`** (`D179`) |
| `K` modal heading | `Life Skills, Gathering & Talents` | **`Labors`** + **`Scars`** — two tabs, not one scroll |
| Talent tree | `Talents` | **`Scars`** — links straight to *Anamnesis* (`L-03`, §2.4) |
| Talent branches | `Fighter` / `Mystic` / `Gatherer` | **`Iron`** / **`Ether`** / **`Hand`** |
| Achievement panel | `Trophies [T]` | **`Marks [T]`** |
| Currency | trophy point | **`Mark`** — 1 Mark per unlocked milestone etches 1 Scar |

- **Layout fix (`src/ui/skillsUI.js` + `index.html`):** split the `K` modal into two tabs (**Labors** | **Scars**) instead of one long scrolling window, and replace the 3-line instruction paragraph with a compact 1-line live status bar (`Active: Idle` / `Node: Oak Tree`) so the cards are visible immediately (no hand-holding).
- **Respec name (`G-16`, Gemini handoff 2026-12-18):** the 250-gold respec at Sister Cassia's chapel is the service **Lethean Absolution** — the *Lethe Draught* (`L-03`, §2.4) is the reagent it is made from. `G-16`'s "Scar Trophies over grind Trophies" rework is **not** part of E54 (it would change the 30 shipped goal ids) — parked for a future `achievements.js` pass under E36.

### 5.10 Battle UI Ergonomics (`U-01` … `U-05` · `E56`)

- **Hero-card right-click inspect (`U-01`):** right-click / long-press already opens `openUnitInfo` on 3D units (`battleUI.js:274`) but nothing advertises it. Let right-click on any `.hero-card` in `#party-strip` open its elemental affinity / skill summary, and add a subtle `[RMB: Inspect]` hint in the combat footer/bar.
- **Enemy plate W/R badges (`U-02`):** keep unknown affinities hidden (`???` — §5.2 `S-03`), and once a weakness or resistance is triggered in battle (or scanned via `Examine` / Wayay), show tiny micro-dots under that enemy's HP bar — `W` orange, `R` slate. Tactical clarity is earned through play; the `Iron Ledger` no-cheatsheet rule stands.
- **Classless hero-card subtitle (`U-03`):** `battleUI.js:683` still prints legacy classes (`Lv 1 · Vanguard`, `Arcanist`, `Bruiser`, `Tactician`). Replace `u.role` on hero cards with the equipped weapon family or weapon name (`Lv 1 · Flame Brand` / `Sword & Shield`); `role` stays for monsters (`Phantom`, `Reaver`).
- **Status turn counts (`U-04`):** `battleUI.js:674` prints `PSN`, `ATK+`, `DEF+`, `PHZ` with no remaining turns — render compact `short + turns` (`PSN 2`, `ATK+ 3`, `PHZ 1`).
- **Round boundary & active-unit chevron (`U-05`):** `getUpcomingTurnOrder` (`battleEngine.js:208-230`) stitches next round's preview straight onto this round's queue. Insert a crisp vertical hairline / `R+1` pill between the two in `#turn-strip` (`battleUI.js:603-613`), and float a small brass chevron above the acting unit on the 3D field so `… CHOOSE COMMAND` draws the eye to the right rig.

### 5.11 The Loom of Voices — the Foundry Engine (Gemini `G-06` … `G-10`, `G-21` … `G-24` · `E62`)

**The one rule:** the engine does not think — it predicts. Everything it writes sounds calm, polite and authoritative, which is exactly what makes it dangerous.

| Id | Mechanic | The tell / counterplay |
|---|---|---|
| `G-06` | **The Loom of Voices (Lorentz Engine)** — Master Tubal's brass-and-crystal calculating engine, fed by crushed Sinistral Crystal and the Choir's confiscated expedition ledgers: it predicts the next most likely word, route or action from thousands of dead Wardens' journals. Origin of the Task Board bounties, the Cipher Seed routes and the battle predictions. | always calm, always sure — even when it invents a bridge that is not there |
| `G-07` | **Hallucination** — deeper floors grow a pixel-perfect **phantom Blue Chest** or fake exit stair (`E`); interacting triggers a Crystal Crawler ambush or drains **10 % Brass Lamp Oil**. A Foundry-stamped Ledger Scroll can print a confident **wrong** weakness. | the E55 outline tell (1 px flicker / misregistration) or *Examine* before committing — never pure RNG griefing |
| `G-08` | **Model Collapse** — every extracted Blue Chest removes an "original" from the training data (`meta.phenomenon.blueFound`, `src/engine/runState.js:215`); past the thresholds (3+ · 6+ · 9+ — `D194`) floors warp, enemy silhouettes repeat with fused limbs and lore degrades into garbled half-sentences. | visible in the floor itself — the world gets more monochrome and repetitive the deeper you extract |
| `G-09` | **Alignment & Guardrails** — the Choir's brass chimes and redaction bars make the engine refuse queries about lost expeditions, dead Wardens and *Alefia* (`L-14`). | **Jailbreak** (Paracels · Mirabel): raw Blight distillations (`D195`) or paradoxical *Examine* queries → Unredacted lore + forbidden Runecrafting recipes, at the cost of `tether_fray` or an Unlit Sentinel hunt |
| `G-10` | **The Obsolete Warden** — Foundry Striders and Brass Automata replace living Lantern Wardens in Sheol (no oil tether, no families); the Council cuts the Wardens' oil budget because "the Striders map Sheol faster". | the Striders only haul back soulless Mimetic junk — Astrid (`bram`) and Kael's friction with Tubal; a docked automaton outside the Foundry at standing rank 2 (`D196`) |
| `G-21` | **Prompt Injection** — *Examine* (or a Forged Cipher Slip, `L-04`) injects a Contradictory Statement — speaking *Alefia*, citing Halvard's paid-off debt-writ — into Inquisitorial / Foundry enemies. | STUN (skip turn), redirect an `audited` target-lock onto an ally, or expose a `Phased` vulnerability; dedicated button vs. contextual trigger is `D198` |
| `G-22` | **Synthetic Witnesses** — at Mirror-Tax Tier 2+ (`L-15`) or high Foundry standing, one 2-line campfire interlude on floors 3 / 6 / 9 is eerily polite, frictionless and wrong ("the next floor has no traps" · "Ice heals Wayay"). | it *agrees* with you (sycophancy) — the flag source is `D199` |
| `G-23` | **The Dead Author's Fee** — the Loom scrapes Vesper's stolen trail maps and Oren's missing expedition journal without credit or consent. Side with Tubal (cheaper Bolt Carbines, auto-marked Crystal Veins, −Vesper / Kael trust) or poison the punch-card hopper with Mirabel / Vesper (Model Collapse output, extra Crystal Crawlers, Old Jonah's back-alley smuggling discount). | trust deltas + rewards are `D200` |
| `G-24` | **The Echoing Mirror** — a rare room (Circles 4–8): a motionless replica of the party around a dead brass lamp, outlines flickering, weapons mismatched. | *Examine* a mirror-hero for a warped memory · take the lamp oil (+30 % fuel, `tether_fray` for 2 battles) · challenge the Echo (8–12 FPS mirror fight → Anchor Seal or a *Contrapasso* relic); spawn weight `D201` |

- **Already specced elsewhere — pointers only, no duplicate entry:** `G-11` False Intent / Noumenal Sight = **§5.2** · `G-12` Lantern Fuel & the Tether Dial = **§5.3** · `G-13` Smuggling vs. Stamping and `G-14` the first three *Contrapasso* relics = **§5.4** · `G-18` audio-as-gameplay = `docs/SFX_BIBLE.md` **§14** (roadmap **E67**) · the §4 visual-polish reminders = **§7.1 / §7.2** and **E55**.
- **`G-16` — partly parked:** the respec ships as **Lethean Absolution** (§5.9) · "Scar Trophies over grind Trophies" is **parked** for a future `achievements.js` pass under E36 (E54 keeps the 30 shipped goal ids) · the **Hardcore Revenant Echo** (Virgil crosses the dead hero off the watch-roll; the next descent spawns their Severed Husk wearing the Blue Chest gear they died with) and **Over-Awakening IP** (standard IP skill at 50 % gauge, True Form *Anamnesis* IP at 100 % cracking the weapon's resonance for the rest of the floor) wait on **E6** and an **E13** follow-up.
- **Lore upgrades from the same handoff:** `L-15` Mirror-Tax drift · `L-16` the tuning forks crack · `L-17` the archaeological contradiction (all three in §3.6).

### 5.12 Resonance — the Two-Layer Elemental Model (Gemini §2 · `G-01` · `G-15` · `E63`)

**Layer 1** is the shipped 10-element weakness chart (§5.7, E57) — kept intact so players lean on JRPG muscle memory, no tutorial. **Layer 2** is Soul-vs-Husk **Resonance**: a Status / State the target already carries plus the matching element.

| Setup (Status / State) | Trigger (Element) | Resonance | Payoff | Party combo (Gemini's example — verify skill ids at build time) |
|---|---|---|---|---|
| Blight / Poison | Ice | **Calcification** | delays the enemy's turn order; the next physical hit shatters it for self-damage | Vesper (`toxic_mist`) → Mirabel (`frost_lance`) or Gideon (`blizzard`) |
| `Phased` state | Fire | **Kindling** | Brass Flame anchors the husk back into the Noumena — strips physical immunity + instant Stagger | an enemy phase → Mirabel (`flame_wave`) or Kael's *Flame Brand* IP |
| Armour cracked / Staggered | Lightning | **Severance** | strips armour for the rest of the fight; magic deals 1.5×–2× | Halvard (Heavy Strike) → Kael (`spark_bolt`) or Mirabel (`volt_arc`) |
| Wet / Drenched (Water) | Lightning | **Conduction** (classic) | arcs bonus damage to adjacent enemies in the same row | Wayay (Water) → Gideon (`volt_arc`) |

**`G-01` — "The Witnessed": active consumers for the three E57 statuses**

- **`tether_fray`** (+25 % phantom / holy taken, +30 % IP gain): a hero can be made to take it **voluntarily** (Wayay or a Choir hymn) as a risk / reward stance to farm IP in boss fights.
- **`audited`** (+25 % ballistic / physical taken): when an Ashbound Fusilier stamps a hero, draw a Foundry ledger-stamp marker; **break or kill the Fusilier before the next turn** and `audited` flips onto the nearest enemy.
- **`rot`** (−50 % healing received): a Choir / Alchemy cleanse (**Purified Ash**, Field-Kit) applied on the same round the `rot` lands converts it into a 1-turn REGEN.

**`G-15` — boss signatures & companion rule-breakers**

- **The False Demiurge** (Babel's Spine): every 3 turns issues an **Edict** banning one UI command (Defend · Items · Skills); breaking its Stagger gauge shatters the Edict and reflects the penalty onto the boss.
- **Pale Boatman** (Circle 3): demands an **Obol** (gold) toll each round — paying keeps him passive past a wave of adds; refusing makes him hunt whoever holds the most gold or the highest-value Blue Chest relic.
- **Ashbound Cerberus** (Circle 6): three heads tracking **Quota** (most turns taken), **Debt** (lowest HP) and **Furnace** (highest IP); killing one head permanently buffs the other two.
- **Seraph of Ash** (Circle 9): **inverted healing** — while its wings are open, Mend and Sanctuary damage the party while Blight / Toxic Mist heals them.
- **Companion rule-breakers:** Wayay slips into `Phased` to whiff single-target strikes · the Weeping Sapling converts 10 % incoming Blight / Poison into party MP regen · the Mire Croaker swallows one enemy buff per turn.

- **Note:** **Purified Ash** is still only a §6.2 planned item (not in `src/data/items.js`) — its recipe, gold price and Field-Kit slot belong to E38 / E58 (`F-07`).

### 5.13 Elcid — the expanded village anchor map (E81, 2026-12-20 redesign sheet · D266–D275)

**Sheet (user, 2026-12-20):** `assets/Sinistral Chronicles — Visual Concepts & Style Sheets/Elcid_Village_Expanded_TopDown_Grid.jpg` — "Elcid Village (Expanded Region)". The label axes run **64 columns × 60 rows** (the footer's "Area: Elcid Valley Crossroads · Grid Resolution: 64 x 40" — 64 × 40 is the tile pixel shape, not the grid). *Elcid* stays the name everywhere (§3.2); the districts are new names the assistant picked (D266). The town is authored from clean rectangles in `src/data/worldMaps.js` (`buildElcidTown` → `finishElcidTown` → `elcidTownRecord`), **no new glyph**, tileSize 40, `instance_elcid` replaced in place (D271).

**Anchor table** (0-based tiles — cols 0–63 west → east, rows 0–59 north → south):

| Sheet landmark | Tile rect | District | In the game |
|---|---|---|---|
| Elcid Foundry Annex (sheet "Master Thoal" → **Master Tubal**, D269) | cols 2–16, rows 4–30; hall 3–9 × 6–14; pier (17–18, 12–13) | **Foundry Ward** | `npc_smith` (2, 18) |
| Lantern Wardens Watchpost | cols 22–33, rows 2–13; building 24–28 × 4–6 | **Watch Row** | `npc_virgil` (26, 8) — D267 |
| North Gate (To Phenomenon Gate) | gatehouse 29–33 × 2–3; doorway (30–32, 4) | Watch Row | doorway → overworld north door (13, 8) · arrival (31, 5) |
| Sera's Scalehouse & Market | cols 22–29, rows 17–25; building 23–28 × 17–20 | **Scale Row** | `npc_merchant` (Sera) at (26, 22) |
| The Walled Lamp Inn | cols 33–40, rows 17–25; building 34–39 × 17–21 | **Lamp Row** | `npc_innkeeper` (36, 23); wake-up tile (36, 22) |
| Central Market & Town Well | cols 21–39, rows 27–35; the well (35, 31) | **The Wellmarket** | map fixture `well` |
| Covenant Chapel (sheet "Chater Cassia" → **Sister Cassia**, D269) | precinct 42–55 × 4–22; chapel 47–52 × 9–16 | **Chapel Close** | `npc_cassia` (49, 18) |
| Whispering Woods Gate | gatehouse 57–59 × 27–28; doorway (58–59, 29–31) | — | doorway → woods west door (0, 9–10) · arrival (1, 9) |
| Apothecary & Gardens — Selina | cols 44–58, rows 31–46; house 53–57 × 37–41 | **Physic Gardens** | `npc_selina` (55, 43); `npc_paracels` (52, 42) — the cellar |
| Canal Docks & Watermill | cols 34–43, rows 36–49; mill 35–37 × 36–38; pier (39–40, 40–42) | **The Millrace** | fishing spots (37, 40) · (43, 45) |
| South Gate (To Grishard & Misty Pier) | gatehouse 29–33 × 55–56; doorway (30–32, 54) | — | doorway → overworld (13, 10) · arrival (31, 53) = the town spawn |
| River · canal · outlet | river 17–20 × 0–41 · canal 10–40 × 40–42 · outlet 41–43 × 43–59 · avenue bridge (30–32, 40–42) | — | water + `=` bridges; fishing spots (10, 41) · (19, 12) |
| The Crofts | cols 0–20, rows 43–59 (+ the in-wall field 22–28 × 45–54) | **The Crofts** | oaks (5, 44) · (15, 45) |

Other anchors: 8 oaks on the woods edge (62, 5 / 12 / 30 / 40 / 50 and (61, 20)); the South Gate foreground arch fixture `arch` (30, 56.45); the east-west road rows 29–31 from the river bridge to the woods gate.

**Districts (D266):** Foundry Ward · Watch Row · Scale Row · Lamp Row · The Wellmarket · Chapel Close · Physic Gardens · The Millrace · The Crofts — the rects never overlap; `worldEngine._districtAt` answers `{ type: "district_enter", districtId, name }` once per entry (deferred on a tap-to-interact step) and `TransitionUI.showDistrict` paints `#district-title` — the area title's fade, smaller and quieter (`clamp(9px, 1.4vw, 12px)`, 0.22em, 68 % opacity, 2100 ms; reduced-motion instant).

**The one doorway rule (D272):** every authored doorway is a portal record written on BOTH sides — `{ id, nodeId, tx, ty, w, h, targetInstanceId | targetRef.mapId, targetRef: { mapId, nodeId }, arriveAt: { tx, ty }, label, typeLabel }`. `worldEngine._usePortal` loads the target map and lands the party on `arriveAt` (one tile inside the paired door): the town's **South Gate** ↔ the overworld V door (13–14, 9), **North Gate** ↔ the overworld's silent **north door** (13, 8) (no tileChar — no second gate sprite / name plate / light), **Whispering Woods Gate** ↔ the woods' new **west door** (0, 9–10) — a direct town ↔ woods link. The legacy `E` glyph still exits an instance with no portal record (the tower; generated floors keep `run_stairs`).

**Beacon → brass lamp streetlamps (D268):** `WorldMotion.BEACON.lamps` lists 10 tiles (Town Well, the market corners, the avenue, the chapel path, the east-west road), `lampsOf(desc)` returns one anchor per lamp, each tile gets a breathing ground pool (r 1.7 u) + a code-built post (stone foot, brass stem, ember head, halo); `beaconOf` returns the first lamp. `BOATS.spots` moved onto the canal; the Walled Lamp Inn stays the chimney-smoke building.

**Look & reference (D273 · D274):** `Elcid_Village_3D_Street_Scene_Concept.jpg` is the village night look — later the nights go darker and more uncomfortable (an E80 / E34 look target). `Phenomenon_Gate_Approach_Grimdark_Exploration_Mockup.jpg` is reference art only.

**Monster / boss inbox (D275):** `ASSET_BIBLE.md` §14.16 — 3 new planned faction species and 5 canon planned bosses (also §6.3 below).


---

## 6. Economy, Gear, Materials & Monster Roster

### 6.1 Shipped Gear (`src/data/gear.js` — 17 Pieces) & Items (`src/data/items.js` — 10 Items)

- **Weapons (9):** `Flame Brand` (380G), `Glacier Blade` (420G), `Viper Dagger` (280G), `Storm Rod` (460G), `Gale Bow` (320G), `Sunlit Spear` (520G), `Aether Censer` (440G), `Frost Halberd` (640G), `Eclipse Blade` (760G).
- **Armour (4):** `Aegis Plate` (560G), `Ember Vestment` (340G), `Scout Brigandine` (300G), `Glacial Mail` (460G).
- **Accessories (4):** `Silver Harp` (220G), `Volt Ring` (260G), `Lion Crest` (360G), `Sinistral Sigil` (900G).
- **Consumables (3) & Resources (7):** `Healing Herb` (40G), `Mana Tonic` (45G), `Traveler's Ration` (55G) · `Oak Log` (12G), `Amber Resin` (60G), `Copper Ore` (18G), `Rough Gem` (75G), `Sinistral Crystal` (150G), `River Trout` (15G), `Pale Carp` (90G).

### 6.2 Planned Crafting Tiers, Consumables & Foundry Ballistics (`E38` / `E46` / `E49`)

- **First 3 Active Tiers:**
  - *Metals (Ores -> Bars):* **Bronze** (`Copper Ore` + `Bog Tin` -> `Bronze Ingot`) -> **Iron** (`Quarry Iron Ore` -> `Wrought Iron Bar`) -> **Steel** (`Wrought Iron Bar` + `Charcoal` from `Oak Log` -> `Crucible Steel Bar`).
  - *Bows & Staves:* **Oak** (`Oak Log`) -> **Yew** (`Yew Bough`) -> **Ashwood** (`Ashen Timber`).
  - *Robes & Vests:* **Linen** (`Raw Flax` -> `Linen Bolt`) -> **Boiled Leather** (`Beast Hide` -> `Boiled Leather`) -> **Velvet / Warden Weave**.
- **Later Placeholders (Do Not Build Yet):** *Blacksteel Ingot · Silversteel Bar · Voidglass Shard (Obsidian) · Sinistralite Bar · Starforged Ingot* (plus *Dreadwood* and *Sinistral Silk*).
- **Herbs, Tonics, Cooked Food, Choir Runes & Foundry Ordnance:** `Grave-Moss`, `Bitter Nightshade`, `Warden's Rue`, `Ashen Poppy` · `Bitter Draught`, `Ether Tincture`, `Viper-Gall Antidote`, `Smelling Salts`, `Brass Lamp Oil` · `Smoked Trout`, `Salted Ration`, `Bitter Broth`, `Charred Eel` · `Blank Slate Rune`, `Sinistral Shard`, `Purified Ash`, `Tether Sigil`, `Anchor Seal` · `Saltpetre`, `Lead Shot`, `Brass Casing`, `Crystal-Powder Charge` (grenade), `Silver-Tipped Cartridge` (plus industrial Rift-tech pistols, bolt carbines, and trench shotguns).

### 6.3 Monsters: Current 6 (`src/data/monsters.js`) & Planned 12

**Current 6 Species (with `E51` Display Renames — Wayay Unchanged):**
1. **Wayay** (`water`, Companion): "A blue spirit caught between the world as it appears (phenomena) and the world as it is (noumena). Wayay drifts through both at once, and blows that should land sometimes find nothing at all."
2. **Blighted Carrion -> Severed Husk** (`physical`): "A sodden mass of blighted remains. Slow, patient, and endlessly hungry."
3. **Skeletal Revenant -> Unclaimed Frame** (`physical`): "A marauder's skeleton that never learned it was dead. It still howls the old war cries."
4. **Blightwing Wraith -> Torn Cherub** (`lightning`): "A drake that died mid-flight and forgot to fall. Lightning still crawls along its bones."
5. **Ossuary Behemoth -> Calcified Choir** (`ice`): "A crypt's worth of bones fused into one frame. It does not pursue; it simply arrives."
6. **Hollow Sovereign -> The False Demiurge** (`lightning`, Boss): "The hollow throne's occupant. It wears the Peak's silence like a mantle."

**Planned 12 Biome/Faction Species:**
- *Selva Oscura / Gaia:* **Thornback Stalker** (catchable), **Mire Croaker** (catchable), **Weeping Sapling**
- *Quarry / Catacombs:* **Crystal Crawler** (Vein Mimic), **Unlit Sentinel** (Lantern Shade), **Cinder Gargoyle** (catchable)
- *Ashbound Foundry:* **Foundry Strider** (Brass Automaton), **Ashbound Fusilier**, **Slag Behemoth**
- *Sheol / Bosses:* **Pale Boatman** (Ferryman mini-boss), **Ashbound Cerberus** (rare catchable), **Seraph of Ash** (elite/boss)
- **Faction species (2026-12-20 inbox, D275 · `ASSET_BIBLE.md` §14.16):** **Foundry Riveted Brute** (*Ashbound Foundry* — riveted brass boiler-armour, furnace chimney, hook + sledge; suggested `fire` / `ballistic`; kept beside the Slag Behemoth) · **Choir Gilded Zealot** (*Covenant Choir* — gilded lantern-cage helm, purple-gold tabard, spear; suggested `holy` / `physical`) · **Canopy Spore Abomination** (*Verdant Canopy* / blight — bloated spore hulk, chartreuse pustules, roots; suggested `blight` / `earth`). The **Severed Husk** adopts the standing flayed-husk look (no longer a mire-slime, D275).
- **Canon planned bosses (concepts, 2026-12-20 inbox, D275):** **The Splint-Mother** (Whispering Woods — a stitched corpse-giant, spiked crown, splint rack) · **Surveyor-Rig Zero — "The Uncounted"** (an Ashbound Foundry boss anomaly — a brass boiler-automaton with a balance scale: one pan of glowing ore, one of hands) · **Cantor of the Redacted Verse** (Covenant Choir — the Gilded Zealot's boss: gilded cage-helm, chain-censer, fork-blade) · **The Dredge-Bell Sovereign** (Southern Coast / Misty Pier — "The Pier-Tide" to fishers, "Bleed-Hulk" to the Wardens: a drowned diving-bell horror with a gaff hook) · **The First Watchman** (corrupted former Lantern Warden — "The Frayed Zero": a sheared-apart torso in teal mist, an oil-beacon flail).

- **Floor pools & mutators (`F-09` · `E58`):** `caveTables.js:42-53` repeats `frost_cavern` on floors 4–9. Split floors 4–9 into distinct circle-specific encounter pools and add floor mutators as the 12 planned monsters arrive.
- **Catch scaling & stable training (`F-12` · `E58`):** `monsters.js:26,38` holds `catchStartLevel: 1` and `companionExp.stableRate: 0.0`, so a caught beast never catches up to Wayay. Scale the caught level to `max(1, enemy.level − 1)` and grant passive `stableRate: 0.25` (or unlock stable training through Yael's Verdant Canopy perks).

---

## 7. 3D Visual Grammar

→ Moved to `docs/3D_BIBLE.md` (verbatim).

## 8. Open Brainstorming Prompts for Gemini

1. **Redacted Lore Pairs:** Draft Public vs. Unredacted handwritten marginalia for 6–8 `lore.js` entries (*The Lantern Wardens*, *The Hollow Sovereign*, *Elcid Village*, *The Companion Rift*, *Sinistral Crystal*, *The Brass Lamp Beacon*).
2. **Hero Institutional Friction Banter:** Write 2-3 line Elcid Inn / Campfire Ration exchanges where Kael, Mirabel, Halvard, Vesper, Gideon, and Astrid clash over Cassia's ledgers, Tubal's debt-charms, and Astrid's literal Warden orders.
3. **Uncanny *Examine* & Fishing/Mining Dread Lines:** Short 1-line observations for nodes, Blue/Red chests, *knock-knock-knock* pier pulls, bleeding copper veins, and False Intent monster tells.
4. **Faction Questlines & Betrayals:** Multi-step missions in *The Vestibule* and *Sheol* culminating in *"The Seed is a Receipt"* in Circle 7.

---

## 9. UI Palette Tokens (`styles.css:1-17`, merged from `STYLE_GUIDE.md` — the rest of the style guide is **§11**)

New CSS must use these tokens rather than raw hex values. Keep one warm accent per surface (`--brass` / `--accent`), body copy in `--text` (`#e7dfd0`, never `#ffffff`), and everything else cold iron/grey/bone.

| Token | Value | Use |
|---|---|---|
| `--bg` | `#08090c` | Page base under radial body gradient |
| `--surface` | `#14171d` | Panels and cards |
| `--surface-2` | `#1c2028` | Nested rows and hover fills |
| `--iron-top` / `--iron-bot` | `#262b35` / `#12151b` | Forged-iron gradient (top menubar, buttons) |
| `--border` | `#4a3f2f` | Default hairline border |
| `--border-hi` | `#8c6f3e` | Lit / focus border |
| `--brass` | `#c9a25e` | Single warm accent (chrome, labels, focus) |
| `--text` | `#e7dfd0` | Body copy (bone white) |
| `--muted` | `#98938a` | Secondary copy and hints |
| `--accent` | `#c9a25e` | Interactive accent (matches brass) |
| `--ip` | `#d4a34a` | IP gauge |
| `--hp` | `#2d7a46` | HP gauge |
| `--mp` | `#3b6ea5` | MP gauge |
| `--danger` | `#b91c1c` | Destructive / KO |

---

## 10. Companion Monster Authoring Checklist (merged from `ADDING_MONSTERS.md`)

Adding a catchable companion species touches only the data layer (`RPG.Data.*`) unless a brand-new passive ability hook is needed:

1. **Species (`src/data/monsters.js`):** Add entry to `RPG.Data.MONSTERS` (`id`, `name`, `role`, `title`, `spriteKey`, primary `element`, full `elements` array for dual-element species like Wayay `["water", "phantom"]`, Lv 1 `baseStats` in hero range `maxHp` 84–140 / `str` 14–26 / `int` 10–26 / `dex` 9–19, per-level `growth`, `weaknesses`, `resistances`, `learnset`, `catchRate`, `catchable`, `lore`, `loreId`) and append its `id` to `RPG.Data.MONSTER_ORDER`.
   - `catchRate` full-HP baseline: `0.22–0.25` (common), `0.18–0.20` (mid), `0.12–0.15` (rare), `0` + `catchable: false` (bosses).
2. **Moves (`src/data/skills.js`):** Companion moves use `kind: "magic"` (never `kind: "enemy"`), follow `monster_*` naming, and reference valid `ELEMENTS` and `STATUSES` keys (2 moves at Lv 1, third around Lv 4).
3. **Enemy Link (`src/data/enemies.js`):** Point enemy template at `monsterId` with `catchable: true`.
4. **Tunables (`RPG.Data.MONSTER_TUNING`):** Caught monsters join at Lv 1 (`catchStartLevel`), stable cap is `12` (`stableCap`), companion gains `1.0` active battle EXP (`0.0` in stable).
5. **Verify:** Run `node scripts/smoke-test.js` (validates species <-> enemy <-> skill links) and check Bestiary `???` -> discovered toggle.

---

## 11. Style Guide (E17 phase 1 — merged from `STYLE_GUIDE.md`)

> **Status & scope.** The 11-section style guide written in Session 0 (E17 phase 1 · D25 / D59,
> 2026-12-16) lives here now — `docs/STYLE_GUIDE.md` was deleted in the docs restructure. It was
> written for the 2D canvas era: the **3D pivot** (E35, D121–D148 — §7 above) supersedes the canvas
> sections for the battle and world renderers, while the HTML UI rules, the portrait contract, the
> tile-glyph table and the anchor / layer contracts still bind (the 2D code stays as the fallback
> until each screen flips). `file:line` numbers were accurate when recorded — re-grep when a number
> matters; when the code and this text disagree the code is the truth and the text gets fixed in the
> session that finds it. The UI palette tokens (old §1.1) are **§9** above.

**The look in one sentence:** a night-lit gothic diorama — cold blue-black ground and stone,
ink-outlined pixel sprites, and **one** warm brass accent (UI chrome + point light glows). Zero
external assets, everything procedural, `file://` must keep working (no npm, no bundlers, no ES
modules).

### 11.1 Canvas palette (old §1.2 — not centralised, read the constants)

- **Ink outline:** `INK = "#090b10"` (`sprites.js:12`, `gearLayers.js:14`), soft ink `INK_SOFT = "#141821"` (`sprites.js:13`). Every sprite silhouette is outlined in ink; layered gear passes the same `INK`.
- **Bone ramp** (`sprites.js:14-17`): `BONE_HI #e6dec8` → `BONE_MID #bfb397` → `BONE_SHADE #7b715c` → `BONE_DARK #453e33` for stone, bone and undead tones.
- **Derive, don't pick:** `shadeHex(hex, factor)` (`sprites.js:51-57`) builds highlights (×1.24–1.30) and shades (×0.38–0.62) from one base colour. A new sprite/palette should carry **one** base colour per material and derive the rest.
- **Hero palette fields:** `hair`, `cloak`, `armor`, `accent`, `skin` (+ derived `*Hi` / `*Dark` / `*Shade`), `hood`, `archetype`, `body` — `resolveHeroPalette` (`sprites.js:59-85`). Skin defaults to `#d8b499` only as a fallback.
- **The single look resolver:** `RPG.Engine.Avatar.getHeroVisual(hero, partyState)` (`src/engine/avatar.js:46-69`) returns the palette **including** `gearWeapon` / `gearArmor` / `gearAccessory`. Never read `hero.palette` or `RPG.Data.HEROES[id].palette` directly in new code.
- **Item colour lives with the item:** `GearLayers.DESCRIPTORS` (`gearLayers.js:41-64`) — 9 weapon families, 4 armor families, 4 accessory emblems; the *family* drives the silhouette, the *item* drives the colours. Unknown ids fall back to `FALLBACK` (`gearLayers.js:67-70`).
- **World turf ramp** (`worldCanvas.js:412-415`): `w` `#1a251f` (wild grass) · `g` `#344631` (dark turf) · `s` `#3d444d` / `#343b44` (slate highland) · `^` `#262d38` / `#212731` (mountain).
- **Lights are `"r, g, b"` strings** for `lights.push({ wx, wy, wz, radius, color, intensity })` — e.g. portal glow `"96, 185, 210"` (`worldCanvas.js:828`), warm candle/lantern `"249, 128, 36"` (`worldCanvas.js:860`). Cold blue = place, warm orange = warmth/threat.

### 11.2 Sprites & scale (old §2)

| Surface | Size | Entry point |
|---|---|---|
| World hero (4 facings × 2 frames) | **32 × 40** | `buildHeroDirectionalCanvas` (`sprites.js:101`) |
| Battle hero (rear view, poses idle/attack/cast) | **44 × 52** | `buildHeroBattleCanvas` (`sprites.js:349`) |
| World / battle getters | — | `getDirectionalSprite(spriteKey, dir, frame, palette)` (`sprites.js:1056`), `getSprite(spriteKey, palette, pose, view)` (`sprites.js:1025`) |

**Rules**
- **Nearest-neighbour everywhere:** `ctx.imageSmoothingEnabled = false` (`sprites.js:24`); pixels go through `px()` / `poly()` with `Math.round()` (+0.5 for 1px strokes) — `sprites.js:28-49`.
- **Left/right are pre-flipped by the caller**; a sprite routine only draws the canonical facing (`gearLayers.js:297-299`).
- **Layer order (bottom → top):** base body → clothing / hair → archetype weapon (**skipped when `palette.gearWeapon` is set**) → `GearLayers` stack **armor → accessory → weapon** (`gearLayers.js:267-299`, called at `sprites.js:338` world / `:563` battle). ⚰ The D114 shipped-PNG stack (`body → hair → outfit → hood → armor → accessory → shield → weapon`) is **retired under D121**; the code layers remain the 2D fallback.
- **Cache keys must include the whole look:** `paletteHash` (`sprites.js:996`) hashes hair/cloak/armor/accent/hood/skin/archetype/body **and** the gear fields — a new look-affecting palette field belongs in that hash or the sprite cache goes stale.
- **PNG override hook:** `RPG.Render.SPRITE_OVERRIDES` (`sprites.js:7`, resolved `:1001`) — async load, and a cross-origin image taints the canvas (see §11.3).
- **The one asset map (asset pass, `v0.7.13-alpha.003`):** `src/render/spriteAssets.js` (`RPG.Render.SpriteAssets`) registers every delivered PNG under `assets/sprites/` — 6 heroes × (8 dir + 4 battle) keys, 6 monsters (idle + attack, the single roam frame aliased to all 4 dirs × 2 frames, 4 `_back` views), the 3 gates × 2 frames and the 3 exit tiles — plus `heroBustUrl` / `monsterUrl` for the `<img>` portraits. Key = filename without `.png`. **Delivered PNGs are 1.5× the legacy canvas grid** (48×60 · 66×78 · 84×90 · 102×108 · 48×51, gates 100×96 / 104×88 / 104×80, exit 60×60), so a renderer that derives its dest rect from `sprite.width` divides by `Sprites.pixelDensity(sprite)` (1.5 for an `<img>`, 1 for a canvas); the world renderer sizes by the tile rect and needs nothing. Placeholders are overwritten in place (same name, same size) — no code change.
- New art goes in `src/render/gearLayers.js` (gear) or `src/render/sprites.js` (bodies/archetypes) — never inline in a UI file.

#### 11.2.1 Base-body contract — the gear anchor table (D102, amended D113 · D114)

*(2D-era contract: D121 replaced the two-mannequin / layer plan with the 3D universal rig — `.clinerules`, E35. The anchor pixel table below is still the reference geometry of `src/render/heroSprites.js`, which the code-drawn gear layers and the 2D fallback must match.)*

**Split of responsibility:** the AI-generated hero PNG is the **body only**; the game draws
everything a hero wears on top (hair · outfit · hood · weapon · shield · armour · accessory) so a
gear swap stays visible on a PNG-override sprite (keeps **E11** intact). Two decisions
(`docs/ASSET_BIBLE.md` §3–§4 · §10.3):

- **D113 — two shared base bodies** ⚰: the six painted per-hero bodies are replaced by **two
  featureless naked mannequins** — **Body A** (male: kael · torin · soren · bram) and **Body B**
  (female: lyra · vesper) — one shared skin ramp (`#d8b499` · light `#f2dcc4` · shade `#a98268` ·
  deep `#7d5f4a`) and **one skeleton**. A hero PNG is delivered bald, featureless and unclothed —
  nothing held, nothing worn, the chest a plain flat surface.
- **D114 — layer assets** ⚰: hair, hood, the two shared outfit sets (`outfit_a` / `outfit_b`) and
  the 18 gear overlays are **separate per-frame PNGs on the body frame's own canvas and origin**
  (48×60 world / 66×78 battle, `assets/sprites/overlays/`), authored against the body frame (the
  layer = dressed frame minus body frame, denoise ≤ 0.5–0.6) and tinted per hero from the
  palette (`cloak` · `accent` · `hair` · `hairHi`).
- **Stack, bottom → top:** `body → hair → outfit → hood → armor → accessory → shield → weapon`.
  `world_up`: armour / shield / weapon overlays are empty frames (the cloak covers the back).
- **Per-layer fallback:** a loaded layer PNG is blitted; a missing one falls back to the code-drawn
  equivalent (`heroSprites.js` wardrobe for outfit · hair · hood, `gearLayers.js` for gear). The
  code wardrobe is **mandatory** while the base body is naked.
- The **portrait** is the shared body bust (`body_<b>_bust.png`) + the hair / hood layer.
- The **shield moves to code** (Kael is no longer shield-baked; the world `up` view hides it); a
  hero with an empty weapon slot draws **nothing** in the hand.

**Anchor pixels — centre of each empty fist, inside the canvas (identical for both bodies).**
These numbers are the reference geometry of `src/render/heroSprites.js` (world 48×60 `cx 24 / feet
y 56`; battle 66×78 `cx 33 / feet y 72`), which the code-drawn gear layers must match:

| Surface | Frame / pose | weapon hand | off-hand (shield) |
|---|---|---|---|
| world 48×60 | down | (35, 40) | (13, 39) |
| world 48×60 | up | (35, 40) | (13, 39) |
| world 48×60 | right (leading hand) | (34, 34) | (16, 38) |
| world 48×60 | left (= right mirrored) | (13, 34) | (31, 38) |
| battle 66×78 | idle | (50, 44) | (18, 49) |
| battle 66×78 | attack (leanX +3, leanY −3) | (45, 39) | (21, 46) |
| battle 66×78 | cast (leanX +1, leanY −2) | (48, 36) | (19, 47) |
| battle 66×78 | hit (leanX −5, leanY +2) | (42, 50) | (13, 51) |

- **World frame 1** is the 1 px bob: every anchor on frame 1 sits **1 px higher**.
- **Tolerance ±1 px**; the measured pixel of the first accepted **`body_a` `world_down_0`** locks
  the table (mirror it into `docs/ASSET_BIBLE.md` §1.2 and the code-side `GEOM` table).
- `world/left` = `world/right` mirrored about the canvas (`x → 47 − x`); battle poses shift with
  the pose's `leanX / leanY` from `HeroSprites.POSE`.
- A **layer carries no anchors of its own**: a same-size, same-origin transparent PNG (48×60 /
  66×78) lands where its pixels are — never cropped, re-centred or feet-lined on its own. Only a
  held piece (weapon, shield) is pinned to an anchor above.
- The prompt copy of this contract is **`docs/ASSET_BIBLE.md` §1.2 + §3 / §4** (the asset book; the
  old `Asset Generation Prompt - Pixel Edition.txt` was merged into it and deleted).

### 11.3 Portraits (old §3 — the contract E14 hero portraits builds on)

Decided for E14 (**D55 — bust crop**, **D56 — party modal only**, **D58 — companion card gets monster portrait**):

- **Delivered bust PNG first (asset pass, D91):** for the six lore heroes the portrait *is* the delivered **90 × 90** `assets/sprites/<id>/hero_<id>_bust.png`, referenced as a plain relative `<img src>` (30 × 30 crop of the down frame, ×3). No canvas, so no `file://` taint. Six monsters likewise: `assets/sprites/monsters/<key>.png` (front) and `<key>_back.png` for the four that shipped a back view.
- **Crop, don't redraw (fallback):** take the **18 × 18 top-centre block** of the hero's **down-facing** directional sprite, scale it **×5 with nearest-neighbour** → **90 × 90 CSS px** — used for created avatars (`hero_avatar`, no PNG) and for monster views without art (golem / sinistral back). No new pixel art, no smoothing.
- **Box size (D91):** `.portrait-frame` / `.hero-portrait` are **90 × 90** CSS px (since `v0.7.13-alpha.003`).
- **Frame in CSS, never in pixels:** the brass border / background is a CSS rule on the portrait wrapper — the bitmap stays frame-less so the same bitmap can be re-framed anywhere.
- **One shared module:** `src/render/portraits.js`. `monsterPortraitHtml` moves out of `battleUI.js:23-36` into it (a second copy is not allowed), and hero portraits go through the same data-URL helper.
- **Look resolver:** `Avatar.getHeroVisual(hero, partyState)` only — so a created avatar (E10b) and its gear (E11) show up in the portrait for free. (A PNG bust cannot follow gear / palette changes until the gear layer lands.)
- **Taint-safe + cached:** `toDataURL()` throws on a tainted canvas — wrap in `try/catch` and return `""` on failure (as `battleUI.js:26-33` does today); cache the returned **data-URL string**, not the canvas.
- **Placement (D56/D58):** the party modal's roster rows (hero portraits) + the Companion card (monster portrait). Nothing else in E14.

### 11.4 Typography (old §4)

- **One family stack:** `"Segoe UI", system-ui, -apple-system, sans-serif` (`styles.css:29`). No web fonts (offline `file://`). *(Headings use the display face — D87, `.clinerules`.)*
- **Base:** `14px` / `line-height: 1.4` (`styles.css:30-31`).
- **Sizes in use:** `9px` (micro chips/labels) · `10–12px` (tags, hints, small buttons) · `14px` (body) · `16px` (section titles). Anything larger belongs to a hero/header moment only.
- **Labels are uppercase + letter-spaced:** `text-transform: uppercase` with `letter-spacing: 0.02–0.08em` (`styles.css:121-122`, `:228-229`, `:163`, `:301`) — headings take `0.08em`, small captions `0.02–0.05em`.
- Numbers in the HUD are **not** letter-spaced; keep gauges/tabular values tight.

### 11.5 Layout & chrome (old §5)

- **Shell:** `.app-shell { max-width: var(--shell-max-w, 1020px); padding: 10px 14px 16px; gap: 8px }` (`styles.css:41-49`; the token block is the E20a appendix further down the file). **One view only since D211:** Standard is 1020px — the E20a Compact mode (`#app-shell.is-compact`, 1280px + the tighter chrome pass) and its top-bar `View: Standard` toggle are **retired** (the compact CSS block is deleted; `#app-shell.is-compact` can never be applied; a legacy `displayMode:"compact"` in `sinistral.settings.v1` boots Standard) — every new screen lives inside this one shell.
- **Stage cap:** `.app-shell.mode-battle #battle-canvas { max-height: var(--stage-max-h, min(44dvh, 460px)) }` — the one view's cap is `min(44dvh, 460px)` (the retired Compact's `min(58dvh, 560px)` is gone); the phone rule `max-height: 40dvh` still wins. Never write a new pixel cap for the stage.
- **Overlays are viewport-fixed:** `.battle-overlay { position: fixed; inset: 0; z-index: 36 }` — above the fixed menubar (z 30), below `.modal-backdrop` (z 40). Anything that must cover the stage lives here, never inside `.stage-wrap` (`overflow: hidden`). **One deliberate exception:** the E28 **area title** (`#area-title.area-title`) is anchored **inside** `.stage-wrap` on purpose — it belongs to the game view, sits at its top and is clipped by the frame; it is `pointer-events: none` and never eats input.
- **Display font (D87):** headings — the area title (`.area-title-name` / `.area-title-region`) and `.overlay-card h2` (Victory / Party Defeated) — use **`var(--font-display)`** (`Georgia, "Times New Roman", serif`, defined once in `:root`). Never write a literal serif stack in CSS; body text, numbers and `.kbd` keep the body face.
- **Mode split:** `.app-shell.mode-world` hides `.combat-only`, `.mode-battle` hides `.world-only` (`styles.css:52-58`). A control that only makes sense in one mode gets one of those two classes — do not write a new visibility rule.
- **Radii are 1–3px** (`border-radius: 1px` / `2px`, `0 0 3px 3px` on the collapsed menubar tab) — forged iron, not rounded cards.
- **Borders:** 1px `var(--border)` by default, `var(--border-hi)` when lit/focused.
- **Collapsed top bar:** fixed position; the content offset is `padding-top: calc(var(--combat-tab-h, 32px) + 2px)` (`styles.css:257-260`) and the token is **measured** from `#combat-bar-handle` by `RPG.UI.ViewMode.measureTab()` (D50, shipped in E20a) — the old hard-coded `32px` + the conflicting `padding-top: 6px` are gone, so the tab no longer overlaps the first row. Derive any new offset from `--combat-tab-h`, never a new magic number.
- **Modals:** one host (`battleUI.js`), opened via `isAnyModalOpen()`; the world engine pauses (never cancels) gathering while a modal is open (`main.js:636-638`).

### 11.6 The world tile-glyph contract (old §6)

A **glyph is a tile** (one character in a map's `grid` string). Anything that is *not* a tile — portals, NPCs, buildings, roaming monsters, and E18's chests/traps/objects — lives in a **per-map array**, never as a new glyph.

| Glyph | Meaning | Blocked? | Art source |
|---|---|---|---|
| `~` | ocean (overworld) / river (instance) | yes (both) | `worldCanvas.js:309` |
| `.` | plains / grass | no | `:487` |
| `,` | cobblestone village lane | no | `:550` |
| `d` | dirt road | no | `:440` |
| `=` | bridge (timber + iron bolts) | no | `:456`, `:573` |
| `w` | wild grass (overworld wild-encounter zone) | no | `:434`, `:779` |
| `g` | dark turf | no | `:413`, `:791` |
| `s` | slate highland | no | `:424`, `:476` |
| `^` | mountain peak | **yes** | `:415`, `:762` |
| `T` | dense canopy | **yes** | engine only (`worldEngine.js:131`) |
| `#` | wall / fence | **yes** (instance) | `:837` |
| `H` | building | **yes** (instance) | building art |
| `P` | pillar | **yes** (instance) | `:849` |
| `O` | **Oak Tree** (Woodcutting node) | **yes** | `:862` (E8 art) |
| `C` | **Copper Vein** (Mining node) | **yes** | `:862` |
| `X` | **Sinistral Crystal Vein** (Mining node) | **yes** | `:862` |
| `F` | **Fishing Spot** (Fishing node) | **yes** | `:862` |
| `f` | wildflowers (decor) | no | `:589` |
| `V` / `G` / `D` | overworld portal glyphs (village / woods / dungeon) | walkable *into* the portal | `portals[]` + landmark art |
| `E` | instance exit tile | no (monsters may not step on it, `worldEngine.js:153`) | `:525`, `:569` |

Blocked-glyph lists: `worldEngine.js:131` (overworld) and `:136` (instances). Node glyphs are owned by **E8 — Life Skills & Idle Gathering**; **E18 — objects layer** adds `objects[]` (chests + traps) and does not touch this table (D26).

### 11.7 Diorama, depth & lighting (old §7)

*(3D pivot: the locked `diorama` camera presets replace this 2.5D camera — `.clinerules` D141 / D145; the `Camera25D` round-trip test in smoke block 5 still guards the 2D fallback.)*

- **Camera:** 2.5D projection with a ground raycast — `Camera25D.project` / `unprojectGround`; the round-trip accuracy is asserted in smoke block 5, so any change to pitch/FOV must keep that test green.
- **Depth:** everything that stands on a tile pushes a `sortY` and is drawn back-to-front; a prop can also push a light (`lights.push`) so its glow lands on the ground pass.
- **Labels/banners go in a post-pass:** landmark banners and name plates are painted **after every prop**, anchored **above** the art they label — never inside the prop's own draw closure (painting a banner inside a prop is what let the mountain row clip the Elcid Village label; **E21 — World labels** fixes it).
- **Light budget:** one ambient gradient + the prop lights; add a new warm light only where a prop visually emits it (hearth, lantern, candle, portal).

### 11.8 UI component conventions (old §8)

- **Reuse before you add CSS.** Existing primitives: `.location-pill` (top-bar pill), `.mini-pills` + `.toggle-party-btn` (small option rows), `.status-tag` (micro label), `.monster-row-card` / `.monster-row-portrait` (roster rows), `dev-pitch-row` (Dev Tools rows). E15 added a 3-button stance picker with **zero** `styles.css` edits by composing these.
- **New classes** are prefixed by their component (`.portrait-frame`, `.shop-row`) and appended at the end of the relevant `styles.css` section; never re-style an existing class for a new purpose.
- **Buttons:** `type="button"` always; disabled state via the `disabled` attribute + the existing `disabled` styling.
- **Ids / `data-*` hooks are API:** don't rename `data-dev-jump`, `#battle-canvas`, `#gather-pill`, etc. — `main.js` and the smoke tests select on them.
- **Escaping:** any data-derived string interpolated into HTML goes through the UI module's `escapeHtml` (`battleUI.js`), never raw.

### 11.9 Copy & naming (old §9)

- **Companion vs monster (D20):** a party member is a **Companion**; a wild species is a **monster** ("Catch Monster", "Bestiary", the Monsters nav/modal).
- **Tutorial Island vs Alefia (D7):** Tutorial Island is the subcontinent we play on; **Alefia** is the world/region context.
- **Noumena / Phenomena:** the authored campaign is the *Noumena*; generated runs are the *Phenomena* (`src/data/lore.js`).
- **Version strings are assistant-owned:** never hand-edit `src/version.js` or a `?v=` query — run `node scripts/bump-version.js <tag> ["Codename"]`.
- **Grounded renames (`U-06`, `D179`):** `Disciplines [K]`, `Labors`, `Scars`, `Iron · Ether · Hand`, `Marks [T]` — display only, ids and save keys unchanged (§5.9).

### 11.10 Do / Don't (old §10)

**Do**
- Start pixel work from an existing palette + a `shadeHex` derivation.
- Route every hero look through `getHeroVisual`.
- Put a new look-affecting field in `paletteHash`.
- Add a glyph only when the thing really is a tile; otherwise extend the map's arrays.
- Verify with `node scripts/smoke-test.js` and let the user `F5` the visual result.

**Don't**
- Don't add a raw hex to CSS when a token exists; don't add a token before you've checked the 15 in `styles.css:1-17` (§9).
- Don't draw a label inside a prop's draw closure (§11.7).
- Don't smooth a sprite (`imageSmoothingEnabled = false`).
- Don't redraw a portrait by hand — crop ×5 (§11.3).
- Don't introduce an asset file (PNG/woff) or a dependency; `file://` + zero-dep is fixed.

### 11.11 Where the truth lives (old §11)

| Topic | File |
|---|---|
| UI palette tokens | `styles.css:1-17` (§9 above) |
| Shell / layout / mode split | `styles.css:41-58`, `:250-320` |
| Sprite canvas sizes, ink, shade helpers | `src/render/sprites.js:12-57`, `:101`, `:349`, `:1025-1075` |
| Hero palette resolution | `src/engine/avatar.js:46-69`, `src/render/sprites.js:59-85` |
| Gear families & layer stack | `src/render/gearLayers.js:41-70`, `:267-299` |
| Available body / skin / hair / archetype parts | `src/data/characterParts.js` |
| Tile art + lights + sortY + landmark art | `src/render/worldCanvas.js` (tile pass `:300-600`, props `:760-880`, art `:1556+`) |
| 2.5D camera | `Camera25D` in `src/render/worldCanvas.js` (smoke block 5) |
| World glyph semantics | `src/engine/worldEngine.js:131-153` |
| Battle canvas / diorama | `src/render/battleCanvas.js` (3D: `src/render3d/battle3d.js` — §7) |
| Lore / world vocabulary | `src/data/lore.js` (mirrored in §2 above) |

---

## 12. Idle Synchronizer Contract & Parked — Far Horizon (Gemini handoff §10–§12, 2026-12-18)

### 12.1 Adopted locally — the Canonical Clock & Idle State Contract (the handoff's **`[VERY IMPORTANT — DO THIS FIRST]`** trio → **E68**)

Three of the handoff's chapters are tagged **`[VERY IMPORTANT — DO THIS FIRST]`** (`docs/IMPROVEMENTS_GEMINI.md` §10 line 293 · §12 lines 313–321): *Decouple core game rules via abstract interfaces* · *Idle State Synchronizer Data Contract* · *Canonical Clock Rules & Server Validation*. The **server** half cannot exist on `file://`, but the **contract** half needs nothing but pure functions — so it is adopted, not parked → **E68 "The Canonical Clock"**:

- **The canonical clock (local rule).** One module owns "how much time passed while the tab was closed": `awayMs = clamp(now − lastVerifiedAt, 0, cap)` on the shipped `offlineRules()` numbers (25 % rate · 8 h cap, `src/engine/lifeSkills.js`). A **negative delta** (system clock rolled back) accrues **0** and re-anchors the clock; a forward jump is clamped at the cap; every payout writes a new `lastVerifiedAt` and bumps `seq`. Touching the system clock can no longer farm oil, gold or XP — the honest local form of the handoff's "authoritative clock".
- **The idle synchronizer payload (§12.1), persisted as `meta.idleSync`:**
  - *Timestamped header* — `lastVerifiedAt` (last verified clock) · `submittedAt` · `seq` (the nonce; a `seq` that does not increase = a replayed payload → rejected).
  - *Bit-masked resource deltas* — one bit per pool (Brass Lamp Oil · Sinistral Crystal · Gold · Purified Ash · Blight Distillation · the Sheol salvage pools) plus the exact delta per pool; `0` = unchanged, no full inventories.
  - *Faction Ideological Weight deltas* — the four meters (§3.9) plus the crossed **25 / 50 / 75** threshold flags, so a narrative checkpoint can fire on return.
  - *Validation flow* — `validate()` checks the header against the clock and clamps every delta to the offline bound; `apply()` commits (reject or clamp before commit).
- **Rules stay pure (the decoupling ask).** The rule functions take the state in and return the next state — no `localStorage`, no DOM, no `Date.now()` inside the rule (the caller passes `now`) — so a future transport or server wraps the same rules unchanged. New pure module `src/engine/idleSync.js` (smoke-test traced, `coreScripts`); `SAVE_SCHEMA` stays **3** (`meta.idleSync` with defensive zeros).
- **Answered (2026-12-18, user — shipped as E68 `v0.8.7-alpha.001`):** `D207` a rollback accrues **0** and quietly re-anchors `lastVerifiedAt` to now — never a wipe · `D208` a **new pure module `src/engine/idleSync.js`** (`RPG.Engine.IdleSync`: `normalize` · `clockDelta` · `maskFor` · `poolsIn` · `factionFlags` · `build` · `validate` · `apply`) + the persisted record **`meta.idleSync`** (`{ lastVerifiedAt, submittedAt, seq, resources, faction, thresholds }`, `SAVE_SCHEMA` stays **3**) · `D209` **every** pool owns a bit, the idle-gathering yields included — 12 pools of the 32-bit mask: `brass_lamp_oil · sinistral_crystal · gold · purified_ash · blight_distillation · sheol_salvage` + `oak_log · amber_resin · copper_ore · rough_gem · river_trout · pale_carp`; the four §3.9 faction meters (`warden · foundry · choir · verdant` — renamed from `wildgrove`, D265) ride as zeros until E64.

### 12.2 Parked — far horizon (server-only, **not an epic**)

The rest of the handoff's §10–§12 is **parked in full** — the text is preserved verbatim in `docs/IMPROVEMENTS_GEMINI.md`, and none of it can be built on this stack:

| Gemini asks for | Why it is parked here |
|---|---|
| A **cloud backend**, server-side validation, a centralized anti-cheat layer | the game ships as a **double-click `index.html` over `file://`** — no server, no `fetch()`, one save in `localStorage` (`sinistral.save.v1`). There is no runtime to validate against. *(The local clock rules + the contract are adopted — §12.1.)* |
| **Asynchronous world-streaming** + radial trigger volumes | the world is one authored **tile-grid island** (`src/data/worldMaps.js`) plus instanced areas — no monolithic terrain to stream, no memory ceiling that needs chunking. |
| **Delta-state bit-mask binary cloud saves** | the save is a small JSON envelope (`SaveManager`, `SAVE_SCHEMA` 3) — exactly what `localStorage` already handles. *(The bit-mask **delta contract** is adopted locally — §12.1.)* |
| **PvP arenas (2v2–4v4)**, matchmaking handoff, instance isolation | needs the backend above; the campaign is single-player. |
| **Bounded-counter shared world** / Play Store release | smartphone mode is **E33** — deferred until the PC build is solid (§1). |

- **What would unblock it:** a shipped PC release, a server runtime, and a decision to leave `file://` — none of which is on the roadmap.
- **What is *not* parked:** the **contract** half of the technical chapters (**§12.1**, **E68**) and the **design** half of the same handoff — the Loom arc (§5.11, **E62**), Resonance (§5.12, **E63**), Ideological Weight (§3.9, **E64**), the Deep Circles (**E65**), Elcid's Seams (**E66**) and the Diegetic Soundscape (**E67**) — all `file://`-compatible and filed as epics.

---

## 13. Appendix — Base Technical Specification (BTS) summary (T0151)

> **Source (one-line pointer):** `G:\My Drive\Sanity Check Response - BTS Sheet.md` (the sanity-check copy of the source Google Doc, doc ID `1Jsll7IvHpaxHC64kky3aqQnRjujREAZAFv359xmf04Y`); this appendix is a compact self-contained summary, not a copy. The future online model lives there — every future ticket must follow it without re-reading Drive. The single-player build remains the rules/content prototype while core mechanics are finished.

### 13.1 Locked decisions (owner Q&A, Q1–Q19, 2026-12-28)

| # | Question | Decision |
|---|---|---|
| 1 | Purpose | Replaces the single-player game entirely — the future of Sinistral Chronicles is this online world |
| 2 | Timing | Finish the core mechanics first; every new mechanic is designed now with this online model in mind |
| 3 | Campaign → online | The online part starts after ending the campaign / intro |
| 4 | Player scale | Large — plan for 1,000+ concurrent players from the start |
| 5 | Reset unit | Open (default: the whole chunk resets as one unit) |
| 6 | Frontier building | Players cannot modify the overworld or instances; no in-world building (possible future player housing in an instance) |
| 7 | Frontier content | Procedural frontier plus hand-authored sub-chunks at fixed world positions that override generation and are never wiped |
| 8 | Frontier chunk size | 3×3 sub-chunks per chunk; created lazily on first visit, then cached |
| 9 | Season length | 8-week seasons, 72-hour warning, fixed Monday 00:00 UTC |
| 10 | Idle gathering cap | 24 hours of accrual |
| 11 | Anti-cheat strictness | Strict day one for items, trades, gates and economy; movement/combat validation tightens in phase 2 |
| 12 | Client platform | Phone-first from day one — touch controls and mobile performance as the baseline |
| 13 | Phone delivery channel | Open (default: mobile web first, app-store wrapper later) |
| 14 | Dev tooling | Build tools and packages allowed for the online server/protocol (TypeScript + protobuf codegen); the single-player game stays vanilla |
| 15 | Hosting & budget | Free/local during development; at launch one mid-size cloud server per region (~$40–100/mo) + managed database, growing with players |
| 16 | World sharing | One shared world — the core chunk stays consistent; everything outside resets on the interval |
| 17 | Campaign hand-off | Campaign is played solo (private copy of the hub); finishing it drops the player into the shared online world |
| 18 | Phone orientation | Landscape only — keep the desktop game's wide view, add touch controls |
| 19 | Private instances | Instance mechanism designed in from the start (the solo campaign needs it); player housing content comes later |

### 13.2 Three world categories

1. **Campaign Chunk (Core)** — the permanent base chunk, a modular 3×3-sub-chunk hub island; the center sub-chunk houses Tutorial Island ("The Vestibule"); the 8 surrounding sub-chunks are for expansion and gate transitions outward.
2. **Peripheral Frontier** — procedurally generated chunks attached to the outer edges of the Campaign Chunk and to one another; deterministic from `(masterSeed, ttlEpoch, chunkX, chunkY)`; accessible to all players after the campaign; subject to TTL epoch resets (8-week seasons).
3. **Static authored sub-chunks** — hand-made sub-chunks at fixed world coordinates that override procedural generation and are **never wiped** by TTL resets (the third category, added from the Q7 decision; Core + authored = permanent).

Sub-chunk transitions happen **only through predefined three-tile-wide gates** on sub-chunk edges; positions use normalized spatial hashing `(chunkX, chunkY, localSubX, localSubY)` + `(u, v)`, never fixed meters.

### 13.3 Three persistence classes (per T0150 `SAVE_SECTIONS`)

1. **Core** — persistent database layer; fixed world IDs; never purged during frontier resets (Campaign Chunk + authored sub-chunk content).
2. **Frontier** — transient cache / scoped-key layer; TTL epoch; expired keys purged; fresh chunks regenerate deterministically around the untouched Core.
3. **Instance** — private copies of zones (solo campaign runs in a private copy of the hub; the same mechanism later hosts player housing); designed in from the start (Q19).

### 13.4 Five architectural consequences (source §5)

1. **Third world category — static authored sub-chunks:** fixed coordinates, override generation, never wiped; Core + authored = permanent, Frontier = TTL.
2. **No player block edits:** players cannot modify the overworld or instances, so `modifiedBlocks` only needs to carry server-driven changes (doors, switches, scripted events).
3. **Private instance layer:** the campaign runs in a private copy of the hub; the same mechanism later hosts player housing.
4. **Mobile-first presentation:** phone-first, landscape, touch controls is the baseline for every future mechanic and UI.
5. **Determinism guard:** integer tile coordinates (no floats) so client prediction cannot drift between phone and desktop runtimes; version number on the generation rules (shipped locally as `GEN_RULES_VERSION`, T0152) so an old cached client never generates a different frontier than the server within one epoch.

### 13.5 Determinism guard (rule of the repo)

- **Gameplay state uses integer tile coordinates only** (floats exist in render lerps only).
- **New persisted fields must pick a lifecycle class** (Core / Frontier / Instance) — see T0150.
- **Rules/engine logic stays pure and injected** (no `document` / `localStorage` / `Date.now()` inside rules modules — the `idleSync.js` pattern), so a future transport or server wraps the same rules unchanged.
- The same three rules live in `.clinerules/01-core.md` (T0151).
