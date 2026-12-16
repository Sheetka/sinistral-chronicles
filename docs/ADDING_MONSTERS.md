# Adding a Companion Monster (SOP)

This is the authoring checklist for adding a catchable/companion monster to **Sinistral Chronicles**
(`v0.5.0-alpha.001` "Wayay & the Companion Rift" and later).

The companion-monster system is deliberately split into three layers, and adding a monster should
only ever touch the layers below:

| Layer | File(s) | What lives here |
|---|---|---|
| Data | `src/data/monsters.js`, `src/data/skills.js`, `src/data/enemies.js`, `src/data/elements.js`, `src/data/statuses.js` | Species definitions, moves, enemy → species links, element/status labels |
| Engine | `src/engine/party.js`, `src/engine/formulas.js`, `src/engine/battleEngine.js` | Stats, EXP stream, catch odds, 5th hero-side unit, turn actions |
| Presentation | `src/render/sprites.js`, `src/render/battleCanvas.js`, `src/render/worldCanvas.js`, `src/ui/battleUI.js` | Back/front sprites, catch badge & VFX, follower, Monsters modal |

**Rule of thumb:** if a change to a monster would require editing engine or render code, it probably
belongs in `RPG.Data.MONSTERS` instead. Data first.

---

## 1. Add the species (`src/data/monsters.js`)

Copy this template into `RPG.Data.MONSTERS` and fill it in:

```js
my_new_monster: {
  id: "my_new_monster",
  name: "My New Monster",
  role: "Shade",                          // short combat role shown in battle HUD / cards
  title: "Whispering Thing of the Moor",  // flavor subtitle in the Monsters modal
  spriteKey: "enemy_slime",               // battle sprite key (front + auto-derived back view)
  element: "physical",                    // primary element id (must exist in ELEMENTS)
  elements: ["physical"],                 // full element list, primary first (dual-element allowed)
  baseStats: { maxHp: 96, maxMp: 18, atk: 20, def: 11, mag: 16, agi: 12 },
  growth: { maxHp: 16, maxMp: 3, atk: 3.4, def: 2.4, mag: 3, agi: 2 },
  weaknesses: ["fire"],                   // element ids used by Formulas.getElementAffinity
  resistances: ["ice"],
  learnset: [
    { level: 1, skillId: "my_new_monster_bite" },  // kind:"magic" move from skills.js
    { level: 4, skillId: "my_new_monster_howl" }
  ],
  // Optional passive; see "Abilities" below.
  ability: { id: "phase_shift", name: "Phase Shift", description: "..." },
  catchRate: 0.2,                         // base catch chance at FULL HP (see tuning table)
  catchable: true,                        // false = boss / uncatchable
  // uncatchableReason: "No stable can hold a crown.",  // shown when catchable === false
  lore: "One or two sentences for the Bestiary."
}
```

Then add the new id to `RPG.Data.MONSTER_ORDER` — this array drives the Bestiary grid order
and the `known/total` counter in the Monsters modal.

### Dual-element species (Wayay pattern)

- Keep `element` as the **primary** element (first entry of `elements`).
- Put the full list in `elements` (e.g. Wayay is `["water", "phantom"]`).
- Read the list anywhere via `RPG.Data.getMonsterElementIds(species)` and the display label via
  `RPG.Data.getMonsterElementLabel(species)` ("Water / Phantom").
- **Do not** hardcode element behaviour outside `ELEMENTS` / `Formulas.getElementAffinity`.
  Elements are currently labels only; when the full type chart arrives it must be added inside
  `ELEMENT_MULTIPLIERS` + `getElementAffinity` so no monster or skill data needs to change.

### Stats & growth guidelines

- `baseStats` are Lv 1 values. Monsters fight as the 5th hero-side unit, so keep them roughly in the
  hero range (`maxHp` 84–140, `atk` 14–26, `mag` 10–26, `agi` 9–19).
- `growth` is added **per level** (`base + growth * (level - 1)`), same shape as `HEROES`.
- `weaknesses` / `resistances` are plain element-id arrays — they are the only thing that drives the
  WEAK / RESIST multipliers today.

### Catch rate values

`catchRate` is the chance at **full HP**, before bonuses:

| Tier | `catchRate` | Feels like |
|---|---|---|
| Common starter-area pest | `0.22–0.25` | Usually caught in 2–4 tries once weakened |
| Mid species | `0.18–0.20` | Needs real weakening / status |
| Rare / elite | `0.12–0.15` | Project, not yet used |
| Boss / starter-only | `0` + `catchable: false` | Never catchable |

Missing-HP and status bonuses are applied by `Formulas.calculateCaptureChance` on top of this, then
hard-capped at `0.95`. Never bake bonuses into `catchRate`.

---

## 2. Add its moves (`src/data/skills.js`)

Player-controlled monsters use ordinary MP spells with **`kind: "magic"`** — never `kind: "enemy"`.
Follow the existing `monster_*` naming convention:

```js
my_new_monster_bite: {
  id: "my_new_monster_bite",
  name: "Mire Bite",
  kind: "magic",
  mpCost: 3,
  ipCost: 0,
  element: "physical",
  category: "attack",          // "attack" | "heal" | "buff"
  stat: "atk",                 // "atk" | "mag"
  power: 1.2,
  targetType: "enemy_single",  // enemy_single | enemy_all | ally_single | ally_all | self
  // statusEffect: { id: "poison", chance: 0.5, turns: 3 },
  description: "A gnawing bite of rotten teeth."
}
```

Checklist for a move:
- Every `learnset[].skillId` must exist in `RPG.Data.SKILLS` and have `kind: "magic"`
  (the smoke test asserts this).
- `element` must be a key in `RPG.Data.ELEMENTS`.
- Any `statusEffect.id` must exist in `RPG.Data.STATUSES`.
- Keep Lv 1 monsters at 2 moves; add a third around Lv 4.

---

## 3. Link an enemy to the species (`src/data/enemies.js`)

An enemy becomes catchable by pointing at a species:

```js
emerald_slime: {
  // ...
  monsterId: "blighted_carrion",  // species in RPG.Data.MONSTERS
  catchable: true                 // also requires species.catchable !== false and catchRate > 0
}
```

The engine only marks a battle unit catchable when **all** of these hold:
`enemy.catchable === true`, `species` exists, `species.catchable !== false`, `species.catchRate > 0`.

---

## 4. Sprites (front, back, overworld)

- Front battle sprites and 4-directional roaming sprites are procedural in `src/render/sprites.js`.
  Reusing an existing `enemy_*` key is fine and is what the current species do.
- **Back views** are derived automatically: `Sprites.getSprite(key, palette, pose, "back")` returns a
  mirrored + back-lit version of the front art. The hero-side companion unit always requests
  `view: "back"`.
- To override any back view with hand-drawn art, register it in `SPRITE_OVERRIDES`:

```js
// anywhere after scripts load (same hook as the existing sprite overrides)
RPG.Render.SPRITE_OVERRIDES["enemy_slime_back"] = "assets/sprites/carrion_back.png";
// pose-specific overrides use the same suffix pattern:
RPG.Render.SPRITE_OVERRIDES["enemy_slime_back_attack"] = "assets/sprites/carrion_back_attack.png";
```

- The dedicated starter `mon_wayay` has a fully hand-drawn front **and** back view in
  `buildWayayBattleCanvas(pose, view)`.

---

## 5. Abilities (optional passives)

Abilities are data-only descriptors plus a small engine hook in `battleEngine._applyAttackHit`.
Today only `phase_shift` exists (Wayay: 12% chance to ignore a direct hit while not `phased`).
To add one: describe it in the species `ability` object, then add a matching `abilityId` check in
`battleEngine.js` — keep the hook tiny and data-driven.

---

## 6. Levels, EXP and starting level

- Caught monsters join at `RPG.Data.MONSTER_TUNING.catchStartLevel` (currently **Lv 1**). When the
  design changes to "join at the level caught", change that single constant — the caught enemy level
  is already recorded on the instance as `caughtLevel`.
- Monsters level on their **own EXP stream** inside `Party.grantExp` (`results.monsterResults`).
  Hero EXP shares are untouched.
- `MONSTER_TUNING.stableCap` (default `12`) caps the stable. Duplicates are allowed; there is no
  release UI yet.

---

## 7. Tunables (`RPG.Data.MONSTER_TUNING`)

| Key | Default | Meaning |
|---|---|---|
| `catchStartLevel` | `1` | Level a newly caught monster joins at |
| `stableCap` | `12` | Max monsters in the stable (companion slot excluded) |
| `capture.hpBonusMax` | `0.45` | Bonus at 1 HP remaining, scaled linearly by missing HP |
| `capture.statusBonus.stun` | `0.15` | Bonus while the target is Stunned |
| `capture.statusBonus.poison` | `0.10` | Bonus while the target is Poisoned |
| `capture.minChance` / `maxChance` | `0.05` / `0.95` | Clamp band for normal catch odds |
| `companionExp.activeRate` | `1.0` | Fraction of battle EXP the companion gains |
| `companionExp.stableRate` | `0.0` | Reserved (stable monsters gain nothing until swapped in) |

Dev Tools (`~` / `F2` / `` ` ``) has a session-only **Easy Catch** toggle that sets
`RPG.DebugFlags.easyCatch = true`, forcing `calculateCaptureChance` to return a guaranteed 100%.

---

## Definition of Done — new monster checklist

- [ ] Species added to `RPG.Data.MONSTERS` **and** its id added to `RPG.Data.MONSTER_ORDER`.
- [ ] Every move in `learnset` exists in `src/data/skills.js` with `kind: "magic"`.
- [ ] `element` / `elements` / `weaknesses` / `resistances` all reference real `ELEMENTS` keys.
- [ ] At least one enemy in `src/data/enemies.js` points at the species with `monsterId` + `catchable`.
- [ ] `catchRate` is a full-HP value (`0.15–0.25` for normal species, `0` for bosses).
- [ ] `lore` written (it fills the Bestiary card once discovered).
- [ ] Back view checked in battle (generated by default, or an override registered).
- [ ] `node scripts/smoke-test.js` passes (it validates species ↔ enemy ↔ skill links).
- [ ] Bestiary entry shows `???` before discovery and the full card after catching it.

