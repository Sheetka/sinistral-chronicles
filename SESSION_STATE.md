# Session State — AFK run 2026-12-19

## Latest shipped (this session)
- **E38 "Forge & Hearth" → `v0.8.16-alpha.001` "Forge & Hearth"** (2026-12-19, autopilot, smoke PASS incl. new block **G22**, not yet `F5`-tested — tick list `docs/f5-checklist.html` block `fh01`–`fh03`). Elcid Village forge: **Master Tubal** (`npc_smith`, tile 16,5, kind `forge`) → **The Forge — Craft & Temper** modal (`#forge-modal`, `src/ui/craftUI.js`). New `src/data/recipes.js` (8 recipes: Charcoal → Bronze Ingot → Wrought Iron Bar → Crucible Steel Bar + Smoked Trout · Salted Ration · Bitter Draught · Ether Tincture) + `src/engine/crafting.js` (pure `canCraft / craft / upgradeCost / canUpgrade / upgrade / gearStats / temperEntries`) + gear-instance temper `level` 0 / +1 / +2 (+20 % stat per level; +1 = Bronze Ingot + 25 % price, +2 = Crucible Steel Bar + 50 % price). **`SAVE_SCHEMA` 3 → 4** (D169 — old save resets once), 4 new Marks → **39 goals** (`first_spark` · `tempered` · `whetted_twice` · `hearthkeeper`), `?v=` 78, WIKI + USER_MANUAL regenerated.
- **E77 "Faction Looks" shared D89 sheet — built 2026-12-19 (D252 ✅ one shared sheet; docs/tooling only, no bump, awaiting sign-off):** `docs/samples/e77-faction-looks-sample.html` — the four faction looks as swatch pads in one frame + one look at a time with its own shadow ambient + the swatch cards (every hex, the **Not** anti-trope) + the unclaimed-territories guardrail. `?only=N`; `scripts/validate-art.js` + smoke **G21** assert it. Nothing wired.
- **E77 "Faction Looks" palette notes — built 2026-12-19 (docs/tooling only, no bump):** `docs/ASSET_BIBLE.md` **§14.13** — the four faction swatch table (Covenant Choir · Ashbound Foundry · Lantern Wardens · Verdant Canopy) + the unclaimed-territories guardrail + the shared rules; the shared D89 sheet waits on **D252** (never unattended). Nothing wired.
- **E79 "Breathing Room" D89 lens sheet — built 2026-12-19 (docs/tooling only, no bump, awaiting sign-off):** `docs/samples/e79-breathing-room.html` — today's shipped 45° · 26 · 30° lens beside the D253 pick 40° · 32 · 30° (target 1.5 u north → leader lower-centre) on the real 36 × 28 island, the fov row 30 / 42 / 50°, a live numbers table and the soft ocean-edge clamp band (west shore: today 62 % water · pick 71 % · pick + clamp 59 %). `?only=N`; `scripts/validate-art.js` + smoke **G20** assert it. Nothing wired.
- **F5 checklist picture rules (2026-12-19, docs/tooling only, no bump):** new `docs/f5-rules.js` (non-visual skip, no duplicate thumbnail per build, primary line keeps it, no generic fallback), `docs/f5-checklist.html` renders from `plan(b, shots)`, `docs/f5-latest.js` cleaned, `node scripts/f5-shots.js --audit` PASS, smoke **G19**.
- **E76 Part C band-8 style sheet — built 2026-12-19 (docs/tooling only, no bump, awaiting sign-off):** `docs/samples/e35-world-style-sample.html` band 8 — the six monster placeholders beside the shipped PNG cutouts at the locked world camera (`?only=8`); `src/render3d/monsterPlaceholders.js` loaded in the page; validate-art asserts it. Nothing wired for Part B.
- **E76 Part A "The Roaming Shapes" → `v0.8.15-alpha.010` "Roaming Shapes"** (2026-12-19, autopilot, smoke PASS incl. new block **G18**, not yet `F5`-tested — tick list `docs/f5-checklist.html` block `rs01`–`rs03`). `world3dRenderer._spawnMonsterActor`: the companion Wayay + the roaming monsters spawn through the battle order — real `mon_*` mesh → D215 placeholder shape → PNG cutout; face true, blob shadow + boss crimson pool kept. `?v=` 75, `SAVE_SCHEMA` stays 3.
- **Docs routing (no bump — tag stays `v0.8.15-alpha.009`)**: Gemini Doc "(4)" filed → **E77 "Faction Looks"** · **E78 "Stepped Ridge"** · **E79 "Breathing Room"** · **E80 "Skies of Alefia"** (Patrick Review items 24–27, D252–D258); **D243 Sinistral Peak = northwest, FINAL** (southwest wording removed).

## Shipped earlier this run
- **E56 "Earned Clarity" → `v0.8.15-alpha.006` "Earned Clarity"** (committed `b67bb7f`, smoke PASS incl. new block **G16**, not yet `F5`-tested — tick list `docs/f5-checklist.html` block `ec01`–`ec05`).
  - U-01 hero-card right-click / touch long-press inspect + `[RMB: Inspect]` footer hint + hero skill summary on the card
  - U-02 enemy-plate `W` (orange) / `R` (slate) micro-dots under the HP bar (earned affinities only), 2D Base + 3D mirror
  - U-03 classless hero-card subtitle (equipped weapon name, else the archetype weapon-family label); monsters keep their role
  - U-04 status badges print turn counts (`PSN 2`, `ATK+ 3`)
  - U-05 `R+1` pill in `#turn-strip` (`getTurnPreviewBoundary`) + brass chevron over the acting hero (2D + 3D)
  - S-03 progressive bestiary: new `src/engine/bestiary.js` (`RPG.Engine.Bestiary`), durable `partyState.bestiary`, hit / Wayay passive scan (first weakness) / Examine (Monster Info) learn facts, `???` until earned (Monster Info + Bestiary)
  - D151 scan: `field_notes` (Field Notes) + `sharp_eye` (Sharp Eye) → **35 goals**; `?v=` 75 (74 script tags); `SAVE_SCHEMA` stays 3

## Follow-up shipped (user request, same day)
- **`v0.8.15-alpha.007` "Old Places"** (commit `92b10bb`, smoke PASS): the three POI / place names reverted to **Whispering Woods** · **Sinistral Peak** · **Highland Pass (Wild)**; rest of D249 stands (Malkuth, The Vestibule, Sera of the Scales, monster names, Marks of Malkuth). F5 block `on01`–`on02`.

## Planned (docs only, 2026-12-19 — no bump)
- **E76 "The Roaming Shapes"** filed: 3D monster models in the world / instances. Part A = wire the signed D215 placeholders into `world3dRenderer` (companion + roamers, spawn order mesh → placeholder → PNG cutout — no sign-off needed); Part B = the six `mon_*` meshes (D135 · D216, spec `docs/ASSET_BIBLE.md` §14.12); Part C = D89 style sheet band 8 on `docs/samples/e35-world-style-sample.html`. Patrick Review list item 23 (never unattended).

## Next in the run order (D259 — ▶)
- ✅ **E77** — palette notes (`docs/ASSET_BIBLE.md` §14.13) + the shared D89 sheet (`docs/samples/e77-faction-looks-sample.html`, D252 ✅ one shared sheet) — both built 2026-12-19, awaiting sign-off.
- ✅ **E79 D89 sheet** — built 2026-12-19: `docs/samples/e79-breathing-room.html` (awaiting sign-off, D253 open; nothing wired).
- **▶ Run order (D259, 2026-12-19):** the unattended stretch is **E39 → E40 → E41 → E42 → E43 → E70 → E72 → E74 (grid · gate · Watchtower) → E79 (lens wiring) → E6 → E7**, then the **E58 slice** (now ▶ — E38 landed 2026-12-19). **D253–D258 ✅ answered 2026-12-19** (E79 pull-back lens 40° · 32 · 30° · E79 expansion its own epic after E74 · E80 replaces the 2D weather on 3D · weather not saved · density Medium · E78 + E79 after E74); **E74 picks locked** (gate tile B + Watchtower east). ⛔ E71 · E62 / E63 / E65 / E66 · E64 engine · E75 · E34. ✋ still owed: E77 shared sheet sign-off · E76 Part C band 8 sign-off · `F5` of `v0.8.16-alpha.001` (block `fh01`–`fh03`) and `v0.8.15-alpha.010` (block `rs01`–`rs03`).
- **E58 "Phenomenon Pools & Sinks"** — ▶ **available now** (E38 landed 2026-12-19): the F-08 / F-09 / F-12 slice (D206 ✅) can ship on its own; the F-07 recipe sink stays with the crafting / farming epics.

## Earlier blocked note — E58 "Phenomenon Pools & Sinks" — BLOCKED (AFK hard stop)
- **F-07** needs a recipe / crafting system (`Smuggled Provision Bridge` recipes) — no recipe or crafting code exists in `src/`; the roadmap itself says "Depends on: E38 / E46 for the recipe sink".
- **F-08** needs the four *Contrapasso* relics + Sheol-exclusive True Forms — neither exists in data; the 4th relic (*Oren's Cracked Wick*) has an **open decision** (its effect is "decide at build time").
- **F-09** floor pools / mutators and **F-12** catch scaling (`max(1, enemy.level − 1)`, `companionExp.stableRate: 0.25`) could ship alone but are only part of the epic.

## Needs Patrick
- `F5` for `v0.8.15-alpha.006` (block `ec01`–`ec05`), plus still open: `v0.8.15-alpha.004` / `.005` checks.
- E58 unlock: either sign off a minimal scope (F-12 + F-08/F-09 without recipes/relics), or ship E38/E46 recipe foundation first, and decide *Oren's Cracked Wick*'s effect.
- E74 "The Nine Blocks" D89 sheet sign-off (`docs/samples/e74-nine-blocks-sample.html`, options A/B/C + Watchtower flank) still awaits the user.

