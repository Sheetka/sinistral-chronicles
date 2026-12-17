# Sinistral Chronicles — Style Guide (phase 1)

_Status: **phase 1 of E17 — Style bible + phased visual pass** (D25, D59). Docs-only, no code. Written in Session 0 so **E14 — Hero portraits**, **E18 — objects layer** and **E16 — Lore pass** cannot invent a second look. Phases 2–4 (UI tokens → sprites → canvases) are separate sessions; this file is updated whenever one of them ships._

**The look in one sentence:** a night-lit gothic diorama — cold blue-black ground and stone, ink-outlined pixel sprites, and **one** warm brass accent (UI chrome + point light glows). Zero external assets, everything procedural, `file://` must keep working (no npm, no bundlers, no ES modules).

**Precedence:** this file describes what the code does today; when the two disagree, the code is the truth and this file gets fixed in the session that finds it. Every claim below carries a `file:line` so it can be re-verified in one grep.

---

## 1. Colour

### 1.1 The UI palette — the 15 CSS tokens (`styles.css:1-17`)

| Token | Value | Use |
|---|---|---|
| `--bg` | `#08090c` | page base (under the radial body gradient, `styles.css:26-27`) |
| `--surface` | `#14171d` | panels, cards |
| `--surface-2` | `#1c2028` | nested rows, hover fill |
| `--iron-top` / `--iron-bot` | `#262b35` / `#12151b` | forged-iron gradient (top menubar, buttons) |
| `--border` | `#4a3f2f` | default hairline border |
| `--border-hi` | `#8c6f3e` | lit / focus border |
| `--brass` | `#c9a25e` | the single warm accent (chrome, labels, focus) |
| `--text` | `#e7dfd0` | body copy ("bone" white, never pure `#fff`) |
| `--muted` | `#98938a` | secondary copy, hints |
| `--accent` | `#c9a25e` | interactive accent (same value as brass) |
| `--ip` | `#d4a34a` | IP gauge |
| `--hp` | `#2d7a46` | HP gauge |
| `--mp` | `#3b6ea5` | MP gauge |
| `--danger` | `#b91c1c` | destructive / KO |

**Rules**
- New CSS uses a token, not a raw hex — if the value you need does not exist, add a token at `styles.css:1-17` first.
- One warm accent per surface: `--brass` / `--accent`. Everything else stays cold iron/grey/bone.
- Body copy is `--text` (`#e7dfd0`), never `#ffffff`.

### 1.2 Canvas palette (not centralised — read the constants)

- **Ink outline:** `INK = "#090b10"` (`sprites.js:12`, `gearLayers.js:14`), soft ink `INK_SOFT = "#141821"` (`sprites.js:13`). Every sprite silhouette is outlined in ink; layered gear passes the same `INK`.
- **Bone ramp** (`sprites.js:14-17`): `BONE_HI #e6dec8` → `BONE_MID #bfb397` → `BONE_SHADE #7b715c` → `BONE_DARK #453e33` for stone, bone and undead tones.
- **Derive, don't pick:** `shadeHex(hex, factor)` (`sprites.js:51-57`) builds highlights (×1.24–1.30) and shades (×0.38–0.62) from one base colour. A new sprite/palette should carry **one** base colour per material and derive the rest.
- **Hero palette fields:** `hair`, `cloak`, `armor`, `accent`, `skin` (+ derived `*Hi` / `*Dark` / `*Shade`), `hood`, `archetype`, `body` — `resolveHeroPalette` (`sprites.js:59-85`). Skin defaults to `#d8b499` only as a fallback.
- **The single look resolver:** `RPG.Engine.Avatar.getHeroVisual(hero, partyState)` (`src/engine/avatar.js:46-69`) returns the palette **including** `gearWeapon` / `gearArmor` / `gearAccessory`. Never read `hero.palette` or `RPG.Data.HEROES[id].palette` directly in new code.
- **Item colour lives with the item:** `GearLayers.DESCRIPTORS` (`gearLayers.js:41-64`) — 9 weapon families, 4 armor families, 4 accessory emblems; the *family* drives the silhouette, the *item* drives the colours. Unknown ids fall back to `FALLBACK` (`gearLayers.js:67-70`).
- **World turf ramp** (`worldCanvas.js:412-415`): `w` `#1a251f` (wild grass) · `g` `#344631` (dark turf) · `s` `#3d444d` / `#343b44` (slate highland) · `^` `#262d38` / `#212731` (mountain).
- **Lights are `"r, g, b"` strings** for `lights.push({ wx, wy, wz, radius, color, intensity })` — e.g. portal glow `"96, 185, 210"` (`worldCanvas.js:828`), warm candle/lantern `"249, 128, 36"` (`worldCanvas.js:860`). Cold blue = place, warm orange = warmth/threat.

---

## 2. Sprites & scale

| Surface | Size | Entry point |
|---|---|---|
| World hero (4 facings × 2 frames) | **32 × 40** | `buildHeroDirectionalCanvas` (`sprites.js:101`) |
| Battle hero (rear view, poses idle/attack/cast) | **44 × 52** | `buildHeroBattleCanvas` (`sprites.js:349`) |
| World / battle getters | — | `getDirectionalSprite(spriteKey, dir, frame, palette)` (`sprites.js:1056`), `getSprite(spriteKey, palette, pose, view)` (`sprites.js:1025`) |

**Rules**
- **Nearest-neighbour everywhere:** `ctx.imageSmoothingEnabled = false` (`sprites.js:24`); pixels go through `px()` / `poly()` with `Math.round()` (+0.5 for 1px strokes) — `sprites.js:28-49`.
- **Left/right are pre-flipped by the caller**; a sprite routine only draws the canonical facing (`gearLayers.js:297-299`).
- **Layer order (bottom → top):** base body → clothing / hair → archetype weapon (**skipped when `palette.gearWeapon` is set**) → `GearLayers` stack **armor → accessory → weapon** (`gearLayers.js:267-299`, called at `sprites.js:338` world / `:563` battle). The shipped PNG path follows **D114** (§2.1): `body → hair → outfit → hood → armor → accessory → shield → weapon`, every layer with a fallback to these code layers.
- **Cache keys must include the whole look:** `paletteHash` (`sprites.js:996`) hashes hair/cloak/armor/accent/hood/skin/archetype/body **and** the gear fields — a new look-affecting palette field belongs in that hash or the sprite cache goes stale (the planned `baseBody` `a` / `b` of D113 included).
- **PNG override hook:** `RPG.Render.SPRITE_OVERRIDES` (`sprites.js:7`, resolved `:1001`) — async load, and a cross-origin image taints the canvas (see §3).
- **The one asset map (asset pass, `v0.7.13-alpha.003`):** `src/render/spriteAssets.js` (`RPG.Render.SpriteAssets`) registers every delivered PNG under `assets/sprites/` — 6 heroes × (8 dir + 4 battle) keys, 6 monsters (idle + attack, the single roam frame aliased to all 4 dirs × 2 frames, 4 `_back` views), the 3 gates × 2 frames and the 3 exit tiles — plus `heroBustUrl` / `monsterUrl` for the `<img>` portraits. Key = filename without `.png`. **Delivered PNGs are 1.5× the legacy canvas grid** (48×60 · 66×78 · 84×90 · 102×108 · 48×51, gates 100×96 / 104×88 / 104×80, exit 60×60), so a renderer that derives its dest rect from `sprite.width` divides by `Sprites.pixelDensity(sprite)` (1.5 for an `<img>`, 1 for a canvas); the world renderer sizes by the tile rect and needs nothing. Placeholders are overwritten in place (same name, same size) — no code change.
- New art goes in `src/render/gearLayers.js` (gear) or `src/render/sprites.js` (bodies/archetypes) — never inline in a UI file.

### 2.1 Base-body contract — the gear anchor table (D102, amended D113 · D114, 2026-12-17)

**Split of responsibility:** the AI-generated hero PNG is the **body only**; the game draws
everything a hero wears on top (hair · outfit · hood · weapon · shield · armour · accessory) so a
gear swap stays visible on a PNG-override sprite (keeps **E11** intact). Two decisions
(`docs/ASSET_BIBLE.md` §3 · §4 · §10.3):

- **D113 — two shared base bodies:** the six painted per-hero bodies are replaced by **two
  featureless naked mannequins** — **Body A** (male: kael · torin · soren · bram) and **Body B**
  (female: lyra · vesper) — one shared skin ramp (`#d8b499` · light `#f2dcc4` · shade `#a98268` ·
  deep `#7d5f4a`) and **one skeleton**. A hero PNG is delivered bald, featureless and unclothed —
  nothing held, nothing worn, the chest a plain flat surface.
- **D114 — layer assets:** hair, hood, the two shared outfit sets (`outfit_a` / `outfit_b`) and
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

**Status:** D113 / D114 are **spec** — the per-hero painted PNGs are still what the game shows.
Wiring order: converter body targets + layer mode (bible §11.4 gaps 8–9) **✅ done 2026-12-17**
→ `hero.baseBody` + `paletteHash` **✅ done 2026-12-17** (`heroes.js` `baseBody` a / b →
`Avatar.getHeroVisual` → `sprites.js` `paletteHash` + `portraits.js` `lookSignature`;
`validate-art.js` base-body block) → body PNGs (`body_a_down` first — the user, ComfyUI) →
wardrobe / gear layers.

---

## 3. Portraits (the contract **E14 — Hero portraits** builds on)

Decided for E14 (**D55 — bust crop**, **D56 — party modal only**, **D58 — companion card gets monster portrait**):

- **Delivered bust PNG first (asset pass, D91):** for the six lore heroes the portrait *is* the delivered **90 × 90** `assets/sprites/<id>/hero_<id>_bust.png`, referenced as a plain relative `<img src>` (30 × 30 crop of the down frame, ×3). No canvas, so no `file://` taint. Six monsters likewise: `assets/sprites/monsters/<key>.png` (front) and `<key>_back.png` for the four that shipped a back view.
- **Crop, don't redraw (fallback):** take the **18 × 18 top-centre block** of the hero's **down-facing** directional sprite, scale it **×5 with nearest-neighbour** → **90 × 90 CSS px** — used for created avatars (`hero_avatar`, no PNG) and for monster views without art (golem / sinistral back). No new pixel art, no smoothing.
- **Box size (D91):** `.portrait-frame` / `.hero-portrait` are **90 × 90** CSS px (since `v0.7.13-alpha.003`).
- **Frame in CSS, never in pixels:** the brass border / background is a CSS rule on the portrait wrapper — the bitmap stays frame-less so the same bitmap can be re-framed anywhere.
- **One shared module:** `src/render/portraits.js`. `monsterPortraitHtml` moves out of `battleUI.js:23-36` into it (a second copy is not allowed), and hero portraits go through the same data-URL helper.
- **Look resolver:** `Avatar.getHeroVisual(hero, partyState)` only — so a created avatar (E10b) and its gear (E11) show up in the portrait for free. (A PNG bust cannot follow gear / palette changes until the D102 gear layer lands.)
- **Taint-safe + cached:** `toDataURL()` throws on a tainted canvas — wrap in `try/catch` and return `""` on failure (as `battleUI.js:26-33` does today); cache the returned **data-URL string**, not the canvas.
- **Placement (D56/D58):** the party modal's roster rows (hero portraits) + the Companion card (monster portrait). Nothing else in E14.

---

## 4. Typography

- **One family stack:** `"Segoe UI", system-ui, -apple-system, sans-serif` (`styles.css:29`). No web fonts (offline `file://`).
- **Base:** `14px` / `line-height: 1.4` (`styles.css:30-31`).
- **Sizes in use:** `9px` (micro chips/labels) · `10–12px` (tags, hints, small buttons) · `14px` (body) · `16px` (section titles). Anything larger belongs to a hero/header moment only.
- **Labels are uppercase + letter-spaced:** `text-transform: uppercase` with `letter-spacing: 0.02–0.08em` (`styles.css:121-122`, `:228-229`, `:163`, `:301`) — headings take `0.08em`, small captions `0.02–0.05em`.
- Numbers in the HUD are **not** letter-spaced; keep gauges/tabular values tight.

---

## 5. Layout & chrome

- **Shell:** `.app-shell { max-width: var(--shell-max-w, 1020px); padding: 10px 14px 16px; gap: 8px }` (`styles.css:41-49`; the token block is the E20a appendix at the end of the file). **Standard** = 1020px, **Compact** (`#app-shell.is-compact`) = **1280px** with a tighter chrome pass — every new screen lives inside this shell and must look right in both modes.
- **Stage cap:** `.app-shell.mode-battle #battle-canvas { max-height: var(--stage-max-h, min(44dvh, 460px)) }` — Standard `min(44dvh, 460px)`, Compact `min(58dvh, 560px)`; the phone rule `max-height: 40dvh` still wins. Never write a new pixel cap for the stage.
- **Overlays are viewport-fixed:** `.battle-overlay { position: fixed; inset: 0; z-index: 36 }` — above the fixed menubar (z 30), below `.modal-backdrop` (z 40). Anything that must cover the stage lives here, never inside `.stage-wrap` (`overflow: hidden`). **One deliberate exception:** the E28 **area title** (`#area-title.area-title`) is anchored **inside** `.stage-wrap` on purpose — it belongs to the game view, sits at its top and is clipped by the frame; it is `pointer-events: none` and never eats input.
- **Display font (D87):** headings — the area title (`.area-title-name` / `.area-title-region`) and `.overlay-card h2` (Victory / Party Defeated) — use **`var(--font-display)`** (`Georgia, "Times New Roman", serif`, defined once in `:root`). Never write a literal serif stack in CSS; body text, numbers and `.kbd` keep the body face.
- **Mode split:** `.app-shell.mode-world` hides `.combat-only`, `.mode-battle` hides `.world-only` (`styles.css:52-58`). A control that only makes sense in one mode gets one of those two classes — do not write a new visibility rule.
- **Radii are 1–3px** (`border-radius: 1px` / `2px`, `0 0 3px 3px` on the collapsed menubar tab) — forged iron, not rounded cards.
- **Borders:** 1px `var(--border)` by default, `var(--border-hi)` when lit/focused.
- **Collapsed top bar:** fixed position; the content offset is `padding-top: calc(var(--combat-tab-h, 32px) + 2px)` (`styles.css:257-260`) and the token is **measured** from `#combat-bar-handle` by `RPG.UI.ViewMode.measureTab()` (D50, shipped in E20a) — the old hard-coded `32px` + the conflicting `padding-top: 6px` are gone, so the tab no longer overlaps the first row. Derive any new offset from `--combat-tab-h`, never a new magic number.
- **Modals:** one host (`battleUI.js`), opened via `isAnyModalOpen()`; the world engine pauses (never cancels) gathering while a modal is open (`main.js:636-638`).

---

## 6. The world tile-glyph contract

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

---

## 7. Diorama, depth & lighting

- **Camera:** 2.5D projection with a ground raycast — `Camera25D.project` / `unprojectGround`; the round-trip accuracy is asserted in smoke block 5, so any change to pitch/FOV must keep that test green.
- **Depth:** everything that stands on a tile pushes a `sortY` and is drawn back-to-front; a prop can also push a light (`lights.push`) so its glow lands on the ground pass.
- **Labels/banners go in a post-pass:** landmark banners and name plates are painted **after every prop**, anchored **above** the art they label — never inside the prop's own draw closure (painting a banner inside a prop is what let the mountain row clip the Elcid Village label; **E21 — World labels** fixes it).
- **Light budget:** one ambient gradient + the prop lights; add a new warm light only where a prop visually emits it (hearth, lantern, candle, portal).

---

## 8. UI component conventions

- **Reuse before you add CSS.** Existing primitives: `.location-pill` (top-bar pill), `.mini-pills` + `.toggle-party-btn` (small option rows), `.status-tag` (micro label), `.monster-row-card` / `.monster-row-portrait` (roster rows), `dev-pitch-row` (Dev Tools rows). E15 added a 3-button stance picker with **zero** `styles.css` edits by composing these.
- **New classes** are prefixed by their component (`.portrait-frame`, `.shop-row`) and appended at the end of the relevant `styles.css` section; never re-style an existing class for a new purpose.
- **Buttons:** `type="button"` always; disabled state via the `disabled` attribute + the existing `disabled` styling.
- **Ids / `data-*` hooks are API:** don't rename `data-dev-jump`, `#battle-canvas`, `#gather-pill`, etc. — `main.js` and the smoke tests select on them.
- **Escaping:** any data-derived string interpolated into HTML goes through the UI module's `escapeHtml` (`battleUI.js`), never raw.

---

## 9. Copy & naming

- **Companion vs monster (D20):** a party member is a **Companion**; a wild species is a **monster** ("Catch Monster", "Bestiary", the Monsters nav/modal).
- **Tutorial Island vs Alefia (D7):** Tutorial Island is the subcontinent we play on; **Alefia** is the world/region context.
- **Noumena / Phenomena:** the authored campaign is the *Noumena*; generated runs are the *Phenomena* (`src/data/lore.js`).
- **Version strings are assistant-owned:** never hand-edit `src/version.js` or a `?v=` query — run `node scripts/bump-version.js <tag> ["Codename"]`.

---

## 10. Do / Don't

**Do**
- Start pixel work from an existing palette + a `shadeHex` derivation.
- Route every hero look through `getHeroVisual`.
- Put a new look-affecting field in `paletteHash`.
- Add a glyph only when the thing really is a tile; otherwise extend the map's arrays.
- Verify with `node scripts/smoke-test.js` and let the user `F5` the visual result.

**Don't**
- Don't add a raw hex to CSS when a token exists; don't add a token before you've checked the 15 in `styles.css:1-17`.
- Don't draw a label inside a prop's draw closure (§7).
- Don't smooth a sprite (`imageSmoothingEnabled = false`).
- Don't redraw a portrait by hand — crop ×4 (§3).
- Don't introduce an asset file (PNG/woff) or a dependency; `file://` + zero-dep is fixed.

---

## 11. Where the truth lives

| Topic | File |
|---|---|
| UI palette tokens | `styles.css:1-17` |
| Shell / layout / mode split | `styles.css:41-58`, `:250-320` |
| Sprite canvas sizes, ink, shade helpers | `src/render/sprites.js:12-57`, `:101`, `:349`, `:1025-1075` |
| Hero palette resolution | `src/engine/avatar.js:46-69`, `src/render/sprites.js:59-85` |
| Gear families & layer stack | `src/render/gearLayers.js:41-70`, `:267-299` |
| Available body / skin / hair / archetype parts | `src/data/characterParts.js` |
| Tile art + lights + sortY + landmark art | `src/render/worldCanvas.js` (tile pass `:300-600`, props `:760-880`, art `:1556+`) |
| 2.5D camera | `Camera25D` in `src/render/worldCanvas.js` (smoke block 5) |
| World glyph semantics | `src/engine/worldEngine.js:131-153` |
| Battle canvas / diorama | `src/render/battleCanvas.js` |
| Lore / world vocabulary | `src/data/lore.js` |

