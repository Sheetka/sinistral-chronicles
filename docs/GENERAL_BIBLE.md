# THE GENERAL BIBLE: Sinistral Chronicles

Canonical reference for world-building, philosophy, factions, characters, monsters, mechanics-as-lore, UI palette tokens, the style guide (§11, merged from `STYLE_GUIDE.md`), companion SOP, and 3D visual grammar. Reconciled from the live codebase (`v0.8.15-alpha.005` "Names of Malkuth", `SAVE_SCHEMA` 3), the Design Feedback review, the Gemini design handoff (`docs/IMPROVEMENTS_GEMINI.md`, 2026-12-18 — routed into `docs/ROADMAP.md` E62–E66 and §1 · §3.6 · §3.9 · §5.11 · §5.12 · §12 below), the live Doc's Cycle "Patch #2 (Fresh Start)" (2026-12-18 — **§3.10** below, plus `docs/ROADMAP.md` E70–E72 and D231–D236, mirrored in `docs/IMPROVEMENTS_GEMINI.md` `## Current sync`), and code-grounded systems analysis.

---

## 1. High Concept, Identity & Creative Charter

- **Title & Build:** Sinistral Chronicles (`v0.8.15-alpha.005`, `SAVE_SCHEMA` 3).
- **Platform:** Windows PC desktop first (no-build vanilla HTML/CSS/JS plus vendored Three.js r147 and the bundled Cinzel face (D228 · D229), double-click `index.html` over `file://`). Smartphone mode (**E33**) is deferred until the PC version is solid.
- **Genre:** Pixelated-3D gothic JRPG with a seeded roguelite endgame (*The Phenomena / Sheol*) and *Melvor Idle* / *Old School RuneScape*-style Life Skills.
- **Core Inspirations:** *Lufia II: Rise of the Sinistrals* (Ancient Cave, IP gear skills, Red vs. Blue chests), *Octopath Traveler* (2.5D diorama), *Darkest Dungeon* (bleak tone, torchlight risk), *RIFT Online* (Guardians vs. Defiant faction split), *Melvor Idle* / *Old School RuneScape* (slow idle gathering, active cues, right-click *Examine*).
- **Classless Weapon-Driven Roles:** There are **no fixed character classes**, only **equipped weapon families**. Combat roles come from equipped gear (`sword`, `greatsword`, `dagger`, `rod`, `bow`, `spear`, `halberd`, `censer`, `katana`, plus future Foundry ballistic weapon families).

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

## 5. Philosophy-as-Systems Mechanics (Shipped & Integrated Design)

### 5.1 Combat Rules, Talent Tree (`v0.8.1`) & Code-Grounded Tuning

- **Manual Tactical Combat Only:** No idle auto-repeat combat. Turn-based 4 heroes + 1 auto-battling Companion (`Wayay`, whose **`NEXT ...` Intent** you read because Companions are free astral fragments, never puppets).
- **Shipped E13 Talent Tree (`src/data/talentTree.js`, 1 Mark per E36 achievement, 250G respec):**
  - **Iron** *(code id `fighter`; display name via `U-06`)*: `Iron Skin` (+10% Max HP) · `Keen Edge` (+8% ATK) · `Bulwark` (+12% DEF) · `Sunder` (35 IP sweeping AoE strike) · **`Iron Blood`** (+20% Max HP — **Tier 5, 6 Marks**).
  - **Ether** *(code id `mystic`)*: `Deep Well` (+15% Max MP) · `Arcane Focus` (+8% MAG) · `Swift Mind` (+8% AGI) · `Aether Font` (35 IP party heal + cures Poison and Stun) · **`Still Well`** (+20% Max MP — **Tier 5, 6 Marks**).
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
  - **Stagger / turn pushback (`M-03` · `E53`):** a hit on an enemy's `weak` element pushes its next action **1–2 slots back** in `turnQueue` (`battleEngine.js:237-246` sorts only by static `agi` today), or breaks a telegraphed heavy boss skill — element discovery becomes turn-order play, beside the existing `stun`. **✅ shipped `v0.8.5-alpha.001`:** `_maybeStaggerEnemy` in `_applyAttackHit` (1 slot, 2 on a crit, once per enemy per round; a target that already acted banks `staggerPush` for the next round), `_roundOrder()` applies the pushback at round start **and** in the `getUpcomingTurnOrder()` preview (so the turn bar shows it), the telegraph break steps `bossCycleIndex` back with a `TELL BROKEN` float; Trophies `off_balance` · `broke_the_tell` (secret) · `wayays_angle`.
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

1. **Species (`src/data/monsters.js`):** Add entry to `RPG.Data.MONSTERS` (`id`, `name`, `role`, `title`, `spriteKey`, primary `element`, full `elements` array for dual-element species like Wayay `["water", "phantom"]`, Lv 1 `baseStats` in hero range `maxHp` 84–140 / `atk` 14–26 / `mag` 10–26 / `agi` 9–19, per-level `growth`, `weaknesses`, `resistances`, `learnset`, `catchRate`, `catchable`, `lore`, `loreId`) and append its `id` to `RPG.Data.MONSTER_ORDER`.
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
