# THE LORE BIBLE: Sinistral Chronicles

---

**Narrative master document.** Single source of truth for story, cosmology, philosophy-as-lore, world, factions, cast, naming grammar. Verbatim in-game prose lives in `src/data/` (`lore.js`, `heroes.js`, `skills.js`, `items.js`); this Bible records the canon and the reasoning.

**The 5-Bible set (hard cap — never create a 6th):**
| Bible | Owns |
|---|---|
| **`LORE_BIBLE.md`** (this) | Narrative: charter & tone · cosmology & glossary · world, factions & twists · cast & NPCs · epistemic lexicon |
| **`GENERAL_BIBLE.md`** | High concept · platform/tech · gameplay & systems (combat, Life Skills, talents, bestiary, UI, style guide, companion SOP) |
| **`ASSET_BIBLE.md`** | 2D ComfyUI: busts · battle backdrops · tileable textures · icons · palettes |
| **`3D_BIBLE.md`** | Blender + Three.js r147 pipeline & 3D visual grammar |
| **`SFX_BIBLE.md`** | Music, SFX, ambience, diegetic soundscape |

---

### Creative, Tone & Difficulty Charter

- **Uncanny, Uncomfortable & Controversial:** Both style and lore are raw, philosophical, and unsettling. The game explores Biblical myth, Plato, Dante and Virgil, Kant, Kabbalah (Soul-Engineering), Gaia, and modern capitalistic extraction without sanitizing them.
- **Restraint & Contrast:** Keep Elcid Village and the Lantern Wardens bleak, dry, and stoic so cursing lands when someone snaps. Make *Phenomena* monsters **quietly wrong** (too many joints, hollow villager-voice mimics, mimicking a Defend pose while charging a spell) rather than relying on constant shock value.
- **Conspiracies as In-World Institutional Rot:** Express conspiracy themes as grounded institutional corruption, never internet slang or memes. Examples: *The Ashbound Foundry* faking Blight alerts to spike brass-oil prices, or *The Covenant Choir* suppressing Blue Chest records from expeditions that never returned.
- **No Hand-Holding & Intuitive Feel:** Hard difficulty with no forced tutorials, no quest GPS arrows, and no walls of explanatory text for familiar RPG/idle mechanics. Players learn through intuitive visual/audio feedback, *Examine* lore snippets, and crisp 1-line combat tooltips.

### The Tonal Humour Pillar — Integral Humorous Side Stories (Part 7 inbox, `[APPROVED]`)

- **Design intent:** Humour is an **integral side layer** of Sinistral Chronicles, not a spin-off. It relieves the heavy, uncanny and controversial seriousness of the main plot — the *Lufia II* balance, where tragic Sinistral stakes sit beside eccentric side-quests and recurring comic relief so the dark and emotional beats land harder.
- **Execution rule:** keep main-plot revelations, Phenomena and villain threats **grave and uncanny**; weave recurring dry / absurdist humour, bumbling thief or rival subplots, and sharp party banter into **optional side stories, NPCs and town encounters**.
- **Halvard (`torin`) — the comic archetype:** the lovable bulky-strongman, bombastically overconfident powerhouse (the *Dekar* type). His tragic Foundry debt-writ backstory gets the comedy: he is too proudly thick-headed to read the fine print on his own chest-writ (which is how Master Tubal hid the anonymous payoff for two years), brags loudly about being the strongest man alive, is baffled by Mirabel's Choir terminology, and charges headfirst into traps flexing his glacier greatsword.
- **Roadmap:** backlog epic **E59 — "Laughter Between the Graves"**.

### Technological Flair — the AI-Mirror Directive (Gemini handoff 2026-12-18, locked by Patrick)

- **Directive:** wherever Sinistral Chronicles is developed, expanded or routed, add a **technological flair that mirrors real-world AI development** — LLMs and training data, hallucinations, model collapse, alignment / guardrails / jailbreaking, and automated labour displacement.
- **Strict tone rule:** never break the dark gothic register with modern buzzwords, smartphones or internet slang. Translate every modern AI concept into **Foundry / Kabbalistic industrial machinery** — brass punch-cards, crystal-powder neural lattices, hollowed-out *Phenomena* echoes trained on dead Wardens' ledgers, Choir redaction chimes (§2.1, §3.3).
- **Where it lives:** the Loom of Voices arc (**§5.11**, roadmap **E62**) · faction Ideological Weight (**§3.9**, **E64**) · the two-layer Resonances (**§5.12**, **E63**) · the Deep Circles (**E65**) and Elcid's Seams (**E66**) · the diegetic soundscape (`docs/SFX_BIBLE.md` **§14**, **E67**).
- **The player's core skill — don't trust the output:** scrutinise what the game and its institutions tell you with *Examine*, audio tells (`G-18`) and the 1 px outline grammar (§7.1).

### Mature Themes, Perspectives & the Protagonist's Ideological Arc (Gemini handoff 2026-12-18, locked by Patrick)

- **Adult ≠ NSFW:** the mature rating covers **thematically adult, controversial real-world subject matter** — institutional rot, labour displacement, censorship, complicity, economic coercion, moral ambiguity — never explicit or shock-value content.
- **Complexity made accessible through a forced perspective:** no topic is ever flattened into a preachy good-versus-evil binary. The game makes a position *understood* by putting the player inside a compromised perspective — showing why rational people endorse ugly systems.
- **The protagonist's ideological arc:** the campaign protagonist starts from an ordinary, conventional baseline and passes through distinct ideological phases tied to the four factions (§3.3), pulled by the cast acting as **ideological prisms** rather than quest-givers — Kael, Mirabel, Halvard, Vesper, Gideon, Astrid and the named NPCs of §4.2.
- **Where it is specced:** Ideological Weight (§3.9, **E64**), the faction collisions `G-17` (**E64**), the Mirror-Tax drift `L-15` (§3.6), the Madness of Alifia (§3.8, `L-16`).

---

## 2. Cosmology, Philosophy & Live Glossary (`src/data/lore.js` — 32 Entries)

The entire setting revolves around a **Spiritual vs. Material Battle** spanning Biblical myth (*Babel / Plagues / Covenants / dusty silent Sheol*), Plato (*Forms / Allegory of the Cave / Anamnesis*), Dante and Virgil (*Selva Oscura / Nine Circles / Contrapasso / the Stars*), Kant (*Noumena vs. Phenomena / Categorical Imperative*), Kabbalah (*Astral Ether / The Husk / Soul-Engineering*), Gaia, and modern capitalistic extraction (*The Ledger's Tether / Salvage Tax*).

### 2.1 Cosmology, Planes & Canon Entries (Verbatim from `src/data/lore.js`)

| ID | Name | Kind | Parent | Canon Text |
|---|---|---|---|---|
| `alefia` | Alefia | `world` | — | "The world. Coral coasts, dark woods and highland passes, all under the long shadow of Sinistral Peak." |
| `tutorial_island` | Tutorial Island | `subcontinent` | `alefia` | "The subcontinent of Alefia where every journey begins — a fixed, hand-built land that teaches the rules before the world stops obeying them." |
| `noumena` | The Noumena | `cosmology` | — | "Reality as it is: the authored campaign and the shared combat rules beneath it. Fixed, reliable, the same for every traveller." |
| `phenomena` | The Phenomena | `cosmology` | — | "Reality as it appears: runs instantiated from a seed. Endlessly recombined, never twice the same, and measured only by what you carry out." |
| `gaia` | Gaia | `cosmology` | `alefia` | "The living world-soul beneath Alefia: the soil, waters, and beasts as one breathing organism. Both the Sinistral Blight and reckless crystal extraction wound her; the Nature circle tends her recovery." |
| `astral_ether` | The Astral Ether | `cosmology` | `noumena` | "The permanent spiritual plane beneath The Noumena. Bodies rot and minds forget, but the soul endures in the Ether — carrying its true scars and recollections across every descent." |
| `the_husk` | The Husk | `cosmology` | `phenomena` | "The temporary vessel that anchors a soul to the waking world. When a husk is severed from its soul — or bound to another's will — it walks the Blight as an uncanny, hollow thing." |
| `soul_engineering` | Soul-Engineering | `canon` | `astral_ether` | "The unspoken craft shared by priests and brokers alike: using symbols, hymns, and contracts as rituals to bend, tether, or harvest the souls of the willing and the desperate." |
| `the_ledger_tether` | The Ledger's Tether | `canon` | `soul_engineering` | "A modern ritual disguised as commerce. Through quotas, debt-charms, and endless shift-work, the Foundry binds the living to the Rift far more tightly than any iron chain." |
| `the_cipher_seed` | The Cipher Seed | `cosmology` | `phenomena` | "Every descent into The Phenomena is stamped by a Cipher etched into the north gate. The Choir calls it proof of fixed fate; the Wardens say your choices inside the seed are the only free will left." |
| `brass_beacon` | The Brass Lamp Beacon | `canon` | `lantern_wardens` | "Elcid's brass street lamps act as a tether in the Astral Ether, pulling defeated Wardens back into mended husks before they drift into Revenants. When the lantern goes out, the tether snaps." |
| `crystal_scar` | Gaia's Scar Tissue | `canon` | `gaia` | "Where the Rift tore into Gaia, raw Astral Ether bled into stone and hardened into Sinistral Crystals — ground into powder by the Foundry, carved into runes by the Choir, and mourned by the Verdant Canopy." |
| `phased_state` | The Phased State | `cosmology` | `astral_ether` | "When a husk slips halfway out of The Noumena into the Astral Ether. Steel passes harmlessly through an unanchored shell, though the mind risks forgetting how to return." |
| `intrinsic_power` | Intrinsic Power (Anamnesis) | `canon` | `soul_engineering` | "The bound memory sleeping inside forged gear. Friction in battle awakens the weapon's True Form for a single strike, ignoring mortal limits." |
| `lantern_tether_cap` | The Four-Soul Tether | `canon` | `lantern_wardens` | "One brass lantern can anchor at most four living souls and a single stray astral fragment beyond Elcid's walls. Anyone left behind must remain inside the Beacon's reach." |
| `salvage_tax` | The Salvage Tax | `canon` | `the_ledger_tether` | "The Ashbound Foundry's half-price buyback law: anything dragged out of The Phenomena is classed as unverified salvage until the Foundry skims fifty percent to stamp it legal." |
| `companion_rift` | The Companion Rift | `cosmology` | `phenomena` | "Where a caught wild thing stops being an enemy of the Phenomena and becomes a Companion of the Noumena. Whatever steps through fights beside you — as itself, and as it appears." |
| `lantern_wardens` | The Lantern Wardens | `faction` | `tutorial_island` | "The watch that keeps the lamps of Elcid lit and walks the passes with them. Their one rule: never carry an unlit lantern past the walls." |
| `sinistral_crystal` | Sinistral Crystal | `relic` | `sinistral_peak` | "Pale blue shards that grow in the Peak's veins. They hum when something is about to happen, and they are the only stone that does not go dark at night." |
| `sinistral_blight` | The Sinistral Blight | `blight` | `sinistral_peak` | "A pale creeping rot that seeps out of Sinistral Peak and lifts the dead where it pools. Fire scatters it; nothing yet has cured it." |
| `hollow_sovereign` | The Hollow Sovereign | `figure` | `sinistral_peak` | "The crowned thing on the Peak's throne. No chronicle records it arriving — only that the tower was found already kneeling to it." |

### 2.2 Sites (Verbatim from `src/data/lore.js`)

| ID | Name | Kind | Canon Text |
|---|---|---|---|
| `elcid_village` | Elcid Village | `settlement` | "The last walled village before the wilds. Lantern-lit, frugal and stubborn — its inn keeps a hearth burning for anyone who walks back in alive." |
| `whispering_woods` | Whispering Woods | `site` | "Old growth split by a stone bridge and a slow river. Travellers say the canopy repeats what you say — but a half-breath late, and in a voice not quite yours." |
| `sinistral_peak` | Sinistral Peak | `site` | "The crooked tower at the island's high point. Its braziers burn without fuel, its floor hums with pale blue crystal, and the dead inside never stay down for long." |
| `highland_pass` | Highland Pass | `site` | "A cold rock corridor between the peaks. Frost takes the grass by noon, and storms gather over the ridges as if called." |
| `ancient_cave` | The Ancient Cave | `site` | "A rift in the northern rock that the Wardens sealed and never mapped. The old texts call it the place where Alefia stops agreeing with itself." |

### 2.3 Six Code-to-Lore Reinforcements (Grounded in Engine Math)

1. **Why `holy` Cannot Be Resisted (`src/engine/formulas.js:16`):** `getElementAffinity` skips `target.resistances` for `"holy"`. In a fractured material world, husks can adapt to fire, ice, or lightning, but `holy` is **Noumenal Light** anchored in the Astral Ether above *The Phenomena*. Nothing made of *The Husk* can resist it.
2. **Why Taking Hits Builds IP (`src/engine/formulas.js:90-95`):** `calculateIpGainOnHit` awards `6-55` IP on taking damage (`+12` when guarding). Under *Intrinsic Power (Anamnesis)*, a weapon's bound memory awakens through battle friction and endurance (*Contrapasso*).
3. **Why `Phased` Only Fears `phantom`, `holy`, and Silver-Tipped Rounds (`phased_state`):** When a creature slips halfway into the Astral Ether, ordinary iron passes through empty air. Only Etheric forces (`phantom` like Wayay), Noumenal Light (`holy`), or Foundry **Silver-Tipped Cartridges** (crystal-laced lead) strike across the boundary.
4. **Why Enemy Skills Cost `mp: 0` (`src/data/skills.js`):** Heroes spend MP through the strain of their Intermediary Mind. Severed Husks (`the_husk`) have no mind to tire: they are hollow shells running an endless echo of their final act, so heavy enemy skills are paced by **turn cooldowns** rather than MP exhaustion.
5. **Why Recruit Uses `>= 50 IP` Resonance (`src/engine/formulas.js:117`):** `calculateRecruitChance` adds `+15%` when `actor.ip >= 50` (`usesIpResonance`). Recruiting requires matching soul-frequency across your weapon/lantern to anchor a new soul onto your **Four-Soul Tether** (`lantern_tether_cap`).
6. **Why Wayay Is `water` + `phantom` (`src/data/monsters.js:55-80`):** Water in Kabbalah and Dante marks the underworld shoreline (Styx / Old Jonah's Pier), while Phantom is the Ether. **Wayay** is a wandering soul-fragment caught on the shore between *Malkuth* and *The Astral Ether*.

### 2.4 Nine Code-to-Lore Reinforcements, Round 2 (`L-01` … `L-09`)

1. **The Dead Watch's Hand-Me-Downs (`L-01`) — 17 starting gear pieces:** `party.js` / `achievements.js` start the party with 17 equipped pieces. Elcid issues salvaged *True Forms* stripped from earlier Wardens whose lanterns failed. Every starting piece hides scratched-out initials under the grip-wrap, and their dead owners' *Unclaimed Frames* still walk Sheol wearing shadows of your own kit.
2. **The Mining of Forms / Platonic Amputation (`L-02`) — `blueFound`:** `runState.js` permanently marks claimed Blue Chests in `blueFound`. Red Chests hold dissolving *Mimetic Copies*; Blue Chests hold single *True Forms*. Carrying a Blue Chest home literally amputates an Archetype from Sheol, leaving that vault empty forever and turning deeper floors hollow and monochrome.
3. **Anamnesis Scars & the Lethe Draught (`L-03`) — talents + the 250G respec:** The Phenomenon Gate strips the mortal *Husk* to Lv 1 with empty hands, but the Astral Soul keeps its witnessed Trophy scars (*Anamnesis*). Paying 250 gold buys a chemical *Lethe Draught* from Paracels or Cassia to scrub soul memory clean and re-etch it.
4. **Contraband Cipher Slips (`L-04`) — `makeShareCode`:** Seed strings (`phenomenon-<hex>`) act in-world as forged Foundry shipping coordinates stamped onto lead foil and traded under Elcid tavern tables — tying directly into Circle 7's *"The Seed is a Receipt"* (§3.5).
5. **The Ten Floors as Elcid's Inverted Sins (`L-05`) — `caveTables.js` `floorNames`:**
   - F1 *The Threshold* — Astrid's south gate and the eleven uncounted refugees.
   - F2 *Fractured Gallery* (Blue) — quarry walls echoing Halvard's debt chimes.
   - F3 *Whispering Dark* — the canopy mimicking Vesper's doctored trail maps.
   - F4 *Cistern of Echoes* — flooded stone holding catches from Old Jonah's pier.
   - F5 *The Broken Stair* (Blue) — arches vibrating at the shared Choir/Foundry pitch Mirabel heard beneath the chapel stones.
   - F6 *Hall of Mirrors* — *False Intent* enemies mimicking Defend telegraphs.
   - F7 *Ember Vault* — a Foundry manifest printed with the current run's Cipher Seed.
   - F8 *Hollow Choir* (Blue) — unredacted chapel liturgy chanting erased casualties.
   - F9 *The Long Descent* — a frozen quarry gallery holding Halvard's buried crew.
   - F10 *Heart of the Phenomenon* — the False Demiurge's throne and Oren's cold lamp.
6. **Gaia's Forced Regrowth (`L-06`) — non-depleting gathering nodes:** Sinistral Crystal contamination traps Gaia in an unnatural, panicked healing loop. Trees and veins bleed back within seconds; `Amber Resin` is clotting sap, while `Rough Gems` and `Sinistral Crystals` are calcified nerve-knots — driving Gideon's and Yael's hatred of industrial harvesting.
7. **The Half-Born Soul (`L-07`) — what Wayay might be:** When a Warden's lantern snaps inside Sheol, Elcid's Beacon sometimes drags a wet, unformed scrap across the underworld shoreline while the husk stays behind. Wayay is neither beast nor complete human; the game never states bluntly whether it is a stray Rift echo or the shred of Kael's brother Oren that reached the gate.
8. **The Soul-Market Dilemma (`L-08`) — `stableCap: 12`:** Caught echoes fill Elcid's 12-slot stable. Yael wants them tended back into *The Noumena*, Cassia pays to audit their voices for lost villagers, and Tubal pays to bleed shades and automata into Foundry battery cores.
9. **The Brass-Oil Hoax (`L-09`) — the `X` vein inside `instance_tower`:** Brass Lamp Oil is secretly refined from crushed Sinistral Crystal mined beneath Babel's Spine. Burning it anchors human souls inside the walls while sending a lighthouse hum across the Astral Ether that draws more *Phenomena* south — keeping the Council, the Foundry and the Choir indispensable.

---

## 3. World, Deliberate Uncertainty, Factions & Narrative Twists

### 3.1 Faction-Dependent World Names (Deliberate Confusion)

Even the inhabitants do not agree on what the world is called, creating deliberate uncertainty about where the player really is:

- **The Ashbound Foundry** calls the world **Malkuth** (Kabbalah: the lowest, material realm of ore and extraction).
- **The Covenant Choir** calls it **Keteris** (from *Keter*, the Crown: a fallen reflection waiting to be purified).
- **The Lantern Wardens & Verdant Canopy** call it **Olam** (Hebrew: "world / hidden eternity" to endure and tend).

### 3.2 Regions & Planned Rename Pass (`E51` — *Elcid* stays unchanged)

- **Elcid Village:** Unchanged. The walled sanctuary lit by Brass Flame lamps.
- **Tutorial Island -> The Vestibule:** Dante's Ante-Inferno, the fixed threshold before the Rift.
- **Whispering Woods -> Selva Oscura:** Dante's Dark Wood where the straight road is lost.
- **Sinistral Peak -> Babel's Spine:** The shattered tower built to storm *The Noumena*.
- **Highland Pass -> Purgatory Ridge:** The cold rock ascent to the north gate.
- **The Ancient Cave -> Sheol (The Ninefold Pit):** In the Hebrew Bible, Sheol is a silent, shadowy, dusty pit where the dead drift as hollow shades (*rephaim*) rather than fire-and-brimstone hell. Blending Biblical Sheol with Dante's Nine Circles fits the bleak, hollow grey tone of *The Phenomena*.

### 3.3 The Four Factions (`E45` — *RIFT Online* Guardians vs. Defiant Dynamic)

1. **The Lantern Wardens** (*Spiritual / Duty & Protection*): Kantian unconditional duty (*"never carry an unlit lantern past the walls"*). Perks: protection, survival, Blue Chest preservation.
2. **The Covenant Choir** (*Spiritual / Faith & Arcana*): Magic, healing, purifying the Blight, MP sustain, elemental Resonance, and **Runecrafting / Soulbinding**, while secretly suppressing lost expedition ledgers and tethering souls into the Chapel's lattice.
3. **The Verdant Canopy Keepers** (*Nature / Gaia & Animals*): Protects *Selva Oscura*, wild beasts, and Gaia against both the Blight and Foundry drills. Perks: **Beast Mastery**, **Catch %**, Companion posture/stats, **Foraging**, and **Farming**.
4. **The Ashbound Foundry** (*Material / Technocratic Weaponcraft*): Engineers, gunsmiths, and Rift profiteers treating *The Phenomena* as an infinite extraction mine. Supplies **industrial Rift-tech ballistics** (`E49`), runs **Task Board** (`E44`) quotas, enforces the **50% Salvage Tax**, and exploits debt-charms.

### 3.4 Faction-Exclusive "World Lenses"

Whichever faction currently holds the player's highest standing alters the UI, `Examine` text, and Cipher Seed modifiers:

- **High Foundry Standing (*Malkuth*):** Resource nodes display market GP value on hover; Sheol floors spawn more Crystal Veins and Foundry Strider salvage, while Gaia's wildlife in *Selva Oscura* turns hostile on sight.
- **High Choir Standing (*Keteris*):** `Examine` text shifts to theological judgment; Chapel altars purify Cursed relics, but certain lost-expedition codex entries become redacted with black ink bars (Cassia's censorship literally touches your UI).
- **High Verdant Canopy Standing (*Olam*):** You hear Gaia's heartbeat near hidden Crystal Scars; natural beasts occasionally refuse to attack, while Foundry shopkeepers charge a "Non-Compliance Surcharge."

### 3.5 Narrative Twists & Redacted Lore

- **"The Seed is a Receipt" Twist (Circle 7 of Sheol):** The Choir calls the Cipher Seed fixed fate; the Wardens call your choices inside it free will. Deep in the 7th circle of Sheol, the party uncovers a Foundry Ledger bearing the **exact Cipher Seed of their current run** printed on a shipping manifest dated three weeks in the future. Someone is instantiating seeds on purpose to farm Blue Chest True Forms.
- **Redacted vs. Unredacted Lore (`lore.js`):** Give 6 to 8 lore entries two states: the **Public Entry** (what Elcid believes) and the **Unredacted Entry**, unlocked by catching Cassia's hidden ledgers, reeling up expedition dog-tags at Old Jonah's pier, or surviving a 0%-oil floor. Unlocks render as handwritten marginalia contradicting the printed record.

### 3.6 Approved Lore Ideas (`L-10` … `L-17`)

- **The Choir's Tuning Forks (`L-10`) — Chapel Resonance:** Sister Cassia keeps seven silver tuning forks locked in the Chapel sacristy, each filed to match the crystal pitch of one of Sheol's deeper circles. Her Novices think they are hymnal pitch pipes; Mirabel realised they are used to tune dead Wardens' vocal cords until they obey Foundry Ledger commands.
- **The Uncounted Twelfths (`L-11`) — Elcid's shrinking map:** Behind Elcid's main square sit several boarded-up stone cottages with no doors facing the street. Years ago the Council shrank the Beacon's outer oil radius to cut costs, abandoning the outermost houses to *The Phenomena*. Official Elcid maps omit that street entirely; Astrid still patrols past those bricked doors every dusk.
- **The Mirror-Tax on Death (`L-12`) — the subtle Husk drift:** Every time the party wipes inside Sheol and snaps back to Elcid's Beacon, one minor detail in NPC `Examine` text shifts slightly (Sera calls a regular customer by the wrong name; Old Jonah insists there were always four boats instead of three) — implying the Brass Lamp rebuilds Husks imperfectly from the Astral Ether.
- **Gaia Beasts vs. Phenomena Husks (`L-13`) — the ecological split:** World and combat teach the player to tell a living beast from a *Phenomena* abomination. Gaia's beasts (*Thornback*, *Mire Croaker*) bleed red, flee at 15 % HP unless cornered, and never drop Fake Intents; *Phenomena* husks never bleed, stop animating smoothly (8–12 FPS step), and mimic UI cues.
- **The Naming Prohibition (`L-14`) — *Alefia*:** No NPC calls the land *Alefia* any more. The name derives from Kabbalah *Alef* — the silent first breath before the world split. The Foundry mocks it as superstition (*Malkuth* = real dirt), the Choir banned it as heresy (*Keteris*), and only Wayay's bestiary echoes and old pre-Rift boundary stones still bear the carved word.
- **The Mirror-Tax drift, three tiers (`L-15`, Gemini `L-01`) — the `wipes` counter:** the Mirror-Tax (`L-12`) formalises around one integer, **`partyState.stats.wipes`**. **Tier 1 (1–2 wipes)** — tiny continuity errors (Old Jonah counts four boats instead of three; Sera's lantern sits on the opposite side of her scale). **Tier 2 (3–5)** — the Naming Prohibition (`L-14`) cracks: a villager accidentally says *Alefia*, pauses, stares for two seconds, resets to *Malkuth* / *Olam*. **Tier 3 (6+)** — one minor Elcid NPC switches to **8–12 FPS** stepping (the *Phenomena* husk tell, `L-13`), implying the Beacon rebuilds husks imperfectly. *Code note: **no `wipes` counter exists in `src/` yet** — it lands as a defensive `partyState.stats` default (`D205`).*
- **The tuning forks crack (`L-16`, Gemini `L-02`) — how E61 begins:** when the **Noumenal Seal** atop Babel's Spine (`E60`, §3.7) cracks, Sister Cassia's seven silver forks (`L-10`) ring on their own and broadcast Sheol's acoustic frequency across Elcid — citizens hear Unredacted truths and *Phenomena* echoes at once. **Tonal contrast:** Halvard first hears a rumour that he owes a *second* Foundry debt to "a giant crab in the harbour" and marches to Old Jonah's pier to fight it (comic relief, `E59`) — then the event bends that appetite into unsettling extremism.
- **The archaeological contradiction (`L-17`, Gemini `L-03`) — one maker's mark:** the Foundry claim (*Malkuth*) is that human quarrymen cut the mines after the Rift opened; the Choir claim (*Keteris*) is that the Chapel was raised first, to contain the Rift. The hidden *Examine* contradiction: the foundation stones beneath **Babel's Spine, The Covenant Chapel and The Misty Pier** all carry the same carved maker's mark — dated ~300 years before Elcid's founding, etched in the same monospace serif as the Circle 7 Cipher Seed receipt (`L-04`).

### 3.7 Featured Dungeon Pillar — Babel's Spine Watchtower Dungeon (Part 7 inbox, `[APPROVED]`)

- **Pillar:** elevate **Babel's Spine** into a signature **multi-floor vertical tower dungeon**, inspired by *Lufia II*'s **Watchtowers of the Seal**.
- **Gameplay & lore tie-in:** ascending **puzzle-rich tower chambers** with ancient **oil-less braziers**, **resonant seal locks**, and escalating uncanny architecture as the party climbs toward the **Noumenal Seal**. Ties straight into **Kael's missing brother Oren** (§4.1) and the Watchtowers sealing away ancient Sinistral forces.
- **Score:** `bgm_tower_babel` (planned, `docs/SFX_BIBLE.md` §12.8).
- **Roadmap:** backlog epic **E60 — "Babel's Spine"**.

### 3.8 Future Event Lore Arc — The Madness of Alifia (Reality-Fiction Collapse) (Part 7 inbox, `[APPROVED]`)

- **Premise:** a planned future patch / late-game world event in which the population of Alifia succumbs to **mass madness**, losing the ability to tell reality (*Phenomena*) from fiction, rumour, myth and hallucination — driving ordinary people and factions into extreme, disturbing action.
- **Lore & philosophical integration:** ties into the *Phenomena* / *Noumena* divide, the conflicting faction names for the world (§3.1), and soul-engineering perception control (the Beacon, Choir chimes, or a Sinistral veil fracture). When consensus reality breaks, citizens mistake neighbours for husks, carry out desperate purges or self-destructive rituals to prove they are real, treat fabricated rumours as literal orders, or chase phantom apparitions into Sheol.
- **Gameplay & tonal hooks:** contradictory NPC testimony and subtly unreliable *Examine* lore lines; uncomfortable moral dilemmas where stopping extremists means confronting people who genuinely believe they are saving Alifia. Contrasts sharply with the humorous side-story layer (§1) as early eccentricities curve into unsettling extremism.
- **Roadmap:** backlog epic **E61 — "The Madness of Alifia"**.

### 3.9 Ideological Weight — Faction Conviction Ladders (`G-26` · `E64`)

Every major faction choice, quest resolution and campfire debate shifts the protagonist's **Ideological Weight** — one 0–100 meter per faction (§3.3), with opposing axes creating friction. High conviction **mutates standard abilities**, unlocks a faction passive and locks out the opposing philosophy. The core tradeoff: raw combat synergy against narrative access, vendor availability and side-character trust.

| Faction (ideological core) | Tier 1 (10+) | Tier 2 (25+) | Tier 3 (50+) | Friction & locks |
|---|---|---|---|---|
| **Lantern Wardens** — pragmatic preservation, human cost | healing / guard skills gain flat mitigation against ambient Sheol hazards | **Lantern-Bearer's Toll** — Guard redirects ally damage onto the user and generates a little Brass Lamp Oil on block | single-target heals become **Triage Ward** (HP + clears `tether_fray`, −speed next turn) | cheaper field gear / charts; Foundry automation costs more and Tubal's high-tier ballistics quests lock out |
| **Ashbound Foundry** — extraction, industrial optimisation | ballistic / machine-tag skills cost less and act earlier in the order | **Punch-Card Calibration** — repeating the same skill on consecutive turns stacks damage / accuracy | raw attacks become **Audited Strike** (applies `audited`, bonus follow-up damage; long runs risk Model Collapse variance — §5.11) | unlocks Loom map automation + cheaper Bolt Carbines; Warden / Verdant Canopy trust drops, Warden journals and Verdant Canopy rites lock out |
| **Covenant Choir** — orthodoxy, righteous censorship | resistance to `tether_fray`, fear and mental debuffs; *Examine* reveals fewer Unredacted anomalies | **Sanctioned Silence** — debuff / control skills may inflict SILENCE or strip enemy buffs (bypasses `Phased`) | support buffs become **Redacted Decree** (party-wide defence / MP boost, but Alefia speech and Prompt Injection are locked for that battle) | Purified Ash seals + Choir sanctuary; Verdant Canopy rites and Mirabel / Vesper contraband lock out |
| **Verdant Canopy** (`verdant`, renamed from Wildgrove 2026-12-19, D265) — adaptive autonomy, raw pulse | DoT / terrain-linked skills scale higher the lower the wearer's HP | **Feral Resonance** — elemental attacks leave lingering status / terrain ticks instead of pure burst | **Unchained Instinct** — stance shifts (crit / evasion up, immunity to `audited` lock) with periodic self-drain; no Choir safe-channel buffs | back-alley / wilderness shrines + sabotage questlines; the Choir redacts vendor stock and the Foundry marks the party hostile |

- **Answered (`D204`, amended 2026-12-19 — canon):** thresholds **10 / 25 / 50** (Tier 1 at 10+ · Tier 2 at 25+ · Tier 3 at 50+); the four meters are **independent** 0–100 scores (no zero-sum pairs — the friction & locks stay flavour per the table above); the surface is **numeric bars** behind a Dev Tools toggle, off by default (`src/ui/factionUI.js`, E64 slice). The earlier 25 / 50 / 75 · zero-sum · diegetic-only wording is superseded. **Rename (`D265`, 2026-12-19):** the fourth faction is **Verdant Canopy** — internal id `verdant` (legacy `wildgrove` read as an alias in `normalize()`, no save wipe).
- **Persisted shape:** `meta.factionWeight` as four defensive zeros — **`SAVE_SCHEMA` stays 3** unless the build needs more.

### 3.10 Faction Cultural DNA — architecture, naming & dialect (Gemini Doc "IMPROVEMENTS_GEMINI — Redraft", Cycle Patch #2, item 10 — 2026-12-18)

**Background context.** Gemini's Patch #2 block asks for a repeatable cultural grammar per faction so that writers, NPC authors and 3D modellers produce consistent material without a style guide in their head: *refract a real-world historical anchor through material survival rather than direct cosplay*, filtered through three layers — **architecture & materiality · naming & onomastics · register & dialect**.

| Faction (anchor) | Architecture & visual cues | Names & titles | Dialect & speech |
|---|---|---|---|
| **Ashbound Foundry** — Hanseatic counting-houses, Ruhr guildhalls | stepped brick / stone gables, iron tie-rods, numbered lintels, narrow ledger windows; **no ornament unless it is load-bearing** | short utilitarian given names + an occupational / ledger tag (*Bramwell · Klock · Haver · Master-of-Weights*) | clipping, passive voice, accounting metaphors ("carried over", "net loss", "unbooked"), sparse adjectives |
| **Covenant Choir** — Byzantine scriptoria, Iberian cloisters, Latinate canon law | thick ashlar walls, acoustic vaults, recessed niches, wax-sealed plaques, ink-and-chalk signage | saintly / calendar names, double-barrelled offices, archaic honorifics (*Cantor · Vicar · Sub-Reader*) | ceremonial cadence, euphemisms for deletion ("reconciled", "set aside", "cleared of dust"), courtroom conditionals |
| **Lantern Wardens** — North Sea beacons, border towers, peat-and-timber garrisons | batter-walled stone, storm shutters, tarred oak, wind-scoured parapets, signal brackets | weather- / land-rooted names, squad call-signs, kinship epithets (*Maren · Torg · Cistern-born*) | terse imperatives, nautical / tether idioms, dry understatement, dropped articles in hurried speech |
| **Verdant Canopy** — Levantine apothecaries, marsh-dyke cooperatives, port fermentaries | terraced courtyards, louvered vents, glazed cisterns, woven reed screens, moss-trapped channels | botanical / trade nicknames, matronymics, graft-names (*Veyl · Paracels · Salt-Cask*) | sensory, cyclical phrasing, fermentation / rot metaphors ("steeped", "souring", "turned"), warm-but-guarded |

**Decision-making context.** Three rules keep it usable in a game with no build step and no glossary: **a shared "Common" floor** for every UI label, road sign and everyday survival noun, so nothing in the interface ever needs a glossary · **syntax before slang** — shift sentence length, formality and metaphor first, and reserve **one or two signature words per faction** (no heavy phonetic eye-dialect) · **anchor names in function** (a repeatable naming grammar per faction) so writers and the assistant can generate consistent NPCs. Friction shows up in **desks and props** rather than in lecturing dialogue: brass weights and stamped slips (Foundry) vs. bone folders and scraped parchment (Choir) vs. glass jars and stained rags (Canopy). Rejected: a fifth conlang, a phonetically spelled dialect per faction, and a hard mechanical link (culture is flavour — it must not gate any choice).

**System / lore links.** §3.3 faction overview · §3.9 Ideological Weight (the conviction ladders the dialect colours) · §4 named NPCs (Sister Cassia, Master Tubal, Old Jonah, Maren the Provisioner — the voice pass of E54 "Bleak Grammar") · the E45 founding work and the E71 "The Four Counters" hub NPCs (`docs/ROADMAP.md` — Maren clash: **D235**) · the E64 3D faction kits (`docs/ASSET_BIBLE.md` **§14.11**, the modelling side of this table) · the naming pool `src/data/characterParts.js` and the vendor / campfire records (`src/data/vendors.js`, `src/data/campfire.js`, `src/data/worldMaps.js`). One naming grammar clause is load-bearing for E71: a Warden keeps a **kinship epithet** of this grammar (*Maren Cistern-born*), which is the recommended resolution of D235.

**Open questions for development.** (1) Whether a faction's register is enforced per speaker table (a style check in the smoke test) or stays a writing convention — recommend convention. (2) Whether the "Common" word list gets written out (≈ 40 survival nouns) or stays implicit. (3) Which faction gets a second named speaker first — E71's four NPCs (E70 / E71 are outlined, unblocked, but need D233–D236 answered first).

---

## 4. Cast: Playable Heroes & Named NPCs

### 4.1 The 6 Playable Heroes (3M / 3F Roster · Kael Protagonist + Element & Faction Rework)

One brass lantern tethers at most 4 living heroes plus 1 Companion (`lantern_tether_cap`). Roles come strictly from equipped weapon families rather than rigid classes. Every starter carries distinct faction friction, a single clear weakness, one or two resistances tied to their history, and a Public vs. Unredacted lore record (internal IDs `kael`, `lyra`, `torin`, `vesper`, `soren`, `bram` and `spriteKey` values remain unchanged in data/saves during any rename pass):

**The roster is 3 male / 3 female** — 2M + 2F in the starting active four (Kael · Mirabel · Halvard · Vesper) and 1M + 1F in Reserve (Gideon · Astrid). Only `bram` flips `baseBody` from `"a"` to `"b"`, which costs one rerolled bust portrait (`hero_bram_bust.png`, `docs/ASSET_BIBLE.md` Round 1.5).

| Slot | Hero (Code ID) | Gender (`baseBody`) | Default Weapon Family | Faction Tie & World-Name | Resists (0.5x) | Weak (1.5x) |
|---|---|---|---|---|---|---|
| 1 | **Kael** (`kael`, Protagonist) | Male (`a`) | Sword & Shield (`Flame Brand`, `Aegis Plate`, `Lion Crest`) | Lantern Wardens (*Olam*) | `fire` | `phantom` |
| 2 | **Mirabel** (`lyra`) | Female (`b`) | Rod / Staff (`Storm Rod`, `Ember Vestment`, `Silver Harp`) | Excommunicated Choir (*Keteris*) | `ice`, `phantom` | `ballistic` |
| 3 | **Halvard** (`torin`) | Male (`a`) | Greatsword (`Glacier Blade`, `Glacial Mail`) | Ashbound Foundry Debtor (*Malkuth*) | `physical`, `earth` | `lightning` |
| 4 | **Vesper** (`vesper`) | Female (`b`) | Dagger (`Viper Dagger`, `Scout Brigandine`, `Volt Ring`) | Fallen Verdant Canopy / Smuggler (*Olam* / *Malkuth*) | `lightning`, `blight` | `fire` |
| 5 | **Gideon** (`soren`) | Male (`a`) | Bow (`Gale Bow`) | Verdant Canopy Keepers (*Olam*) | `ice`, `earth` | `blight` |
| 6 | **Astrid** (`bram`) | Female (`b`) | Spear (`Sunlit Spear`) | Old-Guard Lantern Warden (*Olam*) | `fire`, `ballistic` | `water` |

*✅ Shipped `v0.8.4-alpha.001` (`E57` "Affinity Code", `D178`): the rows above are live in BOTH `src/data/heroes.js` and `src/data/characterParts.js` (`weaknesses` + `resistances`; `soren`'s dead `holy` resistance is replaced by `earth`).*

- **Kael (Main Protagonist, Sword & Shield, `spark_bolt`, `mend`, `valor_hymn`):** Kael never asked to sit at the top of Elcid's watch-roll. Three years ago, when Babel's Spine lit its braziers without oil or flint, his older brother Oren led the first Warden detail up the ridge. Four men went north; three came back carrying Oren's cold brass lamp. Virgil the Unlit scraped Oren off the ledger and wrote Kael onto line one. Kael still carries that scorched lamp (leaving ordinary `fire` unable to blister him), and Wayay latched onto its blue afterglow outside the walls. The unreturned bond to his brother leaves his own tether half-open to Astral (`phantom`) strikes.
  - *Public Lore:* First name on Elcid's watch-roll. Took the Lantern Wardens' oath the year Babel's Spine burned and has been walking toward the Peak ever since.
  - *Unredacted Lore:* Virgil never logged Oren as dead. In Sister Cassia's sealed chapel register, Oren's soul-weight is still marked "drawn, unreturned" somewhere inside Sheol.
- **Mirabel (replaces Lyra, Rod / Staff, `frost_lance`, `volt_arc`, `mend`, `flame_wave`, `sanctuary`):** Mirabel spent seven years calibrating Sinistral Crystal chimes in freezing Covenant Choir vaults, bleaching her hair bone-white at twenty-four and hardening her against `ice` and Astral `phantom` resonance, though thin Choir robes offer no defense against Foundry gunpowder (`ballistic`). Expelled by Sister Cassia after asking why the Chapel's soul-lattice hums at the same frequency as Master Tubal's Foundry drills, she now rents a damp back room behind Elcid's Inn and slips into calling the world *Keteris* by habit.
  - *Public Lore:* Former Choir scholar dismissed for erratic nerves. Studies Sinistral Crystal from a rented room in Elcid and reads its hum like weather.
  - *Unredacted Lore:* The night she was barred from the vault, Mirabel tore three pages from Cassia's Blue Chest manifest. One lists a Cipher Seed and a delivery date three weeks in the future.
- **Halvard (replaces Torin, Greatsword, `valor_hymn`, `iron_chant`):** Raised on Purgatory Ridge where frost splits quarry stone by noon, Halvard signed a seven-year Ledger's Tether contract with Master Tubal to pay his mother's winter fuel and apothecary debts; she died in the fourth month and the Foundry kept compounding the interest. A lifetime in the shafts hardened him against `physical` blows and falling rock (`earth`), though the stamped brass debt-charm riveted beneath his collarbone and his iron mail conduct `lightning`. After a ridge shaft collapse, he pried an ice-tempered greatsword from a frozen husk and takes Sheol contracts to buy back his chest-writ. **Comic archetype (Part 7, §1):** the lovable bulky-strongman, bombastically overconfident powerhouse — too proudly thick-headed to read the fine print on his own chest-writ, brags loudly about being the strongest man alive, and charges headfirst into traps flexing his glacier greatsword.
  - *Public Lore:* Ridge-born quarry breaker who walked down from Purgatory Ridge hauling a glacier-forged greatsword and very little else.
  - *Unredacted Lore:* An anonymous Choir transfer paid off Halvard's debt-charm two years ago. Master Tubal never canceled the writ because Halvard hauls more crystal than any three men.
- **Vesper (kept, Dagger, `toxic_mist`, `mend`, `iron_chant`, `blizzard`):** Charted game trails and Blight sinks across *Selva Oscura* for Yael of the Briar before surviving a dry-lightning strike on the high ridge canopy at sixteen, leaving pale branching scars down her left forearm and bitter immunity to stray arcs and stagnant venom (`lightning`, `blight`). Oiled trail leathers and alchemical flasks leave her badly exposed to `fire`. Two winters ago, when famine hit outer logging camps, she sold hidden forest trail maps to Master Tubal for rations and oil; she shifts between *Olam* and *Malkuth* by buyer and knows how to dump contraband loot at Old Jonah's pier.
  - *Public Lore:* Trail-mapper and scout who learned every sinkhole, bridge, and ambush lane in *Selva Oscura* before anyone paid for it.
  - *Unredacted Lore:* Vesper deliberately misdrew two ravines on the copy she sold Tubal, steering a Foundry survey crew straight into a Thornback nest. She plays both sides and sleeps with her dagger bare.
- **Gideon (replaces Soren, Bow, `blizzard`, `sanctuary`, `volt_arc`):** Remembers childhood hunts through *Selva Oscura* by starlight before Elcid bolted brass lamps to every street post. He studies a beast before loosing and tips his arrows with highland frost and old Gaia rites (`ice`, `earth`). Refusing Choir soul-wards while walking close to Gaia's soil replaces the old dead-code `holy` resistance with `earth`, leaving Sinistral `blight` to bite harder into him than anyone else in camp. He views the Brass Lamp Beacon as a collar, clashes with Vesper over the betrayed trails, and trusts Wayay more than most humans.
  - *Public Lore:* Quiet highland tracker and Verdant Canopy hunter who lends his bow to Elcid when the Blight presses south.
  - *Unredacted Lore:* Years ago, Gideon snuffed an outlying Warden road-lamp on purpose to prove the dead would stay buried without the Beacon. They did not, and he still wears the soot-stained bow-glove from that night.
- **Astrid (replaces Bram, Female `baseBody` `"b"`, Spear, `valor_hymn`):** Weathered fifty-something veteran and last survivor of Elcid's standing wall-guard, in an oxblood cloak stained by tallow, smoke and black powder (`fire`, `ballistic` resist). Heavy iron plate and stiff knees expose her to `water` and underworld tide strikes. Twelve years ago during a winter surge she barred Elcid's south gate against eleven logging-camp refugees because the Beacon lacked oil to anchor eleven extra souls, and still calls it duty. Virgil placed her on Kael's roster as an unspoken minder.
  - *Public Lore:* Last veteran of Elcid's standing guard. Holds the line where the map ends, spear planted, and has never stepped back from fire.
  - *Unredacted Lore:* Astrid keeps eleven bent copper coat-buttons sewn inside her cloak hem from the gate-ditch after the surge, counting them before every descent.
- **Optional 7th Recruit (Weapon-Family Driven, No Class):** An Ashbound-affiliated recruit (or Endgame avatar) who defaults to Foundry **ballistic weapon families** (bolt carbines, trench shotguns, crystal-powder charges) once **E49** lands, giving the Foundry's worldview a voice in camp without breaking the classless weapon-family system.

**Party Friction Hooks:**
- **Astrid vs. Kael:** literal Warden oil duty vs. Kael's refusal to abandon Oren.
- **Mirabel vs. Astrid:** twin soul-engineering cages vs. Babel's Spine hubris.
- **Gideon vs. Vesper:** betrayed Verdant Canopy trails vs. starving logging camps.
- **Halvard vs. everyone:** collarbone debt vs. romanticized poverty.

### 4.2 Named NPCs & Planned World Points of Interest (`E50` / `E51`)

| NPC (Rename Pass -> Current) | Location / POI | Role & Backstory |
|---|---|---|
| **Sera of the Scales** (*Maren*) | Elcid Village Shop | Runs the fixed-stock store and enforces the Foundry's 50% Salvage Tax on haul buybacks. |
| **Virgil the Unlit** (*Verrin*) | The Watchtower / Lantern Outpost | Veteran Warden who lost his left hand on a denied expedition. Guards the north pass with a cold-burning lamp, runs the **Task Board** (`E44`), and guides you through Sheol's circles without ever crossing the Rift himself. |
| **Sister Cassia** (*Mirelle*) | The Covenant Chapel | Keeper of sealed expedition ledgers. Preaches purity while hiding lost names so Elcid does not panic; teaches **Runecrafting** in exchange for Blue Chest relics. |
| **Master Tubal** (*Krenn*) | The Ashbound Foundry | Former quarryman wearing a riveted brass brace over a crushed hand. Builds **Steel** and **Rift-tech carbines**; rumoured to fake Blight alerts to spike Foundry orders. |
| **Yael of the Briar** (*Tamsin*) | The Verdant Canopy Sanctuary | Treats **Gaia** as a wounded animal, hates both Foundry drills and Choir bells, trains **Beast Mastery** and Companion bonding. |
| **Paracels** (*Vael*) | The Apothecary Cellar | Disgraced exiled physician with one milky-white eye who tests Blight distillations on himself; teaches **Alchemy**. |
| **Old Jonah** (*Bramwell*) | The Misty Pier / Boathouse | Half-deaf fisherman who teaches **Fishing & Cooking**, trades dry gallows humour, and occasionally hauls uncanny non-fish things up in his nets. |

**Full 10-POI Map Plan (with Tutorial Island / *Vestibule* & Elcid Redesign):** *The Quarry & Smelter*, *The Watchtower*, *The Logging Camp / Sawmill*, *The Misty Pier / Boathouse*, *The Walled Garden / Village Plots*, *The Apothecary Cellar*, *The Ashbound Foundry*, *The Covenant Chapel*, *The Verdant Canopy Sanctuary*, and *The Old Catacombs / Crypt Gate*.

**NPC Voice & Tone (`F-11` · `E54`):** Elcid is bleak, tired and matter-of-fact — no "Coin and candle, friend!", no heroic cheerleading, no cozy banter. Each of the seven speaks with one hard register:

- **Sera of the Scales:** clipped, transactional — quotes prices like a ledger entry.
- **Virgil the Unlit:** dry warnings; names the cost before he names the plan.
- **Sister Cassia:** gentle words carrying hard terms.
- **Master Tubal:** blunt shop-floor economics; money is the unit of mercy.
- **Yael of the Briar:** talks about Gaia as a wounded animal she is nursing back.
- **Paracels:** clinical, faintly amused by his own decay.
- **Old Jonah:** half-deaf gallows humour; never finishes a sentence he does not have to.

---

