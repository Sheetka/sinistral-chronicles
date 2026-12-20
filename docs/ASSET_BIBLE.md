# THE ASSET BIBLE — Sinistral Chronicles · Pixel Edition

**One book for every pixel asset of the game.** Each round is one chapter that holds both halves
that used to be in two separate files: the **asset sheet** (files, canvases, hex palettes,
checklists) and the **ComfyUI prompts** for that round. It replaces
`Asset Generation Prompt - Pixel Edition.txt` and `Comfy Workflow Prompt - Pixel Edition.md` —
both merged into this book on 2026-12-17 and deleted (§13.2).

> ⏸ **PAUSED under D121 (2026-12-17) — the full 3D pivot.** Rounds 1–8 below describe the **2D
> sprite rounds** (ComfyUI PNGs → `convert-comfy-sprite.ps1`). They are **on hold** while the game
> moves to live 3D meshes rendered through a locked orthographic camera (Blender `.glb` →
> `scripts/convert-3d-model.js` → embedded `.js` data; `docs/ROADMAP.md` **D121–D125**, epic
> **E35**). Shipped 2D PNGs stay wired as the fallback until each piece is replaced by a mesh. The
> **3D model pipeline is now §14** (Blender conventions: the one universal rig, the socket bones,
> the clip names, weapon-family gear meshes, export + convert — D126–D135); the 3D asset rounds
> are written there as the E35 layers land (§0.7, D112).

- **Art ownership:** *you* generate every PNG in local ComfyUI · `scripts/convert-comfy-sprite.ps1`
  converts it · the game draws anchors, glow and UI on top. The coding assistant writes code,
  never art (`.clinerules` → Art Ownership). *(3D, D140: the assistant scripts every mesh via `scripts/blender/<name>.py` → `.glb` → `.js`; the user sets direction and signs off style sheets — D124 is reversed, see §14.)*
- **Live code numbers:** `docs/GENERAL_BIBLE.md` **§11** style guide (what the game actually draws
  today — merged from the deleted `STYLE_GUIDE.md`) · `docs/ROADMAP.md` (decisions D102, D108–D111).
- **The sound sibling:** every sound round lives in **`docs/SFX_BIBLE.md`** — the SFX bible
  (R1–R8, one chapter per round, keys read from the live `src/engine/sfx.js`, 69 files under
  `assets/sfx/`; the 10 BGM loops §12, the 9 long micro-jingles §12.6, the design brief §13 —
  merged from the deleted `docs/AUDIO_SPEC.md`).

## 0. HOW TO USE THIS BOOK

### 0.1 The pipeline in five lines

1. Pick a round (§3–§10). Read its **asset sheet** first: files, canvas, hex block, checklist.
2. Build the prompt: `§2.2` style prefix + the round's character / subject line + the pose tail
   from the round's own `ComfyUI prompts` sub-section.
3. **Look at the raw PNG before converting** — every round has a "look at the raw PNG" line.
   Re-roll the seed until it passes: the converter cannot separate a baked weapon from a body,
   undo a crop, or flatten a gradient.
4. Run the converter command from that round's `Commands` block (what the converter covers today:
   §11).
5. Refresh `index.html` (`F5`). `src/render/spriteAssets.js` maps delivered file paths to sprite
   keys; a missing file falls back to the procedural sprite, so assets can land one at a time.

### 0.2 Who draws what

| The step | Owns | Never ask Comfy for it |
|---|---|---|
| **ComfyUI** (you) | one subject per file, flat colour blocks, pure white background | — |
| **Converter** (docs §11) | 1 px ink outline `#090b10`, the hex palette quantise (4 stepped tones), the baked ground shadow, world frame 1, `left` mirrors, the 90×90 bust, the 48×51 monster roam, anchor-aware crops, gate frame 1, opaque plates | the outline, exact hexes, shadow, frames, mirrors, busts, roams, anchor pixels |
| **The game** (runtime) | glow halos, vignette, light rays, drifting motes, floating "+", gate flicker smoke / wisps / flames, icon slot borders, every text label | glow, halos, frames, text |

### 0.3 The round map

⏸ *Paused under **D121** (the 3D pivot) — the round map below is the **2D sprite plan**; the 3D
rounds (Blender meshes, `docs/ROADMAP.md` E35) replace it and their conventions live in **§14**.
See the banner at the top of this book.*

| Round | Subject | Files | Authored generations | Chapter |
|---|---|---|---|---|
| 1 | **Body A** — the male base mannequin (style proof, D113) | 13 | 7 | §3 |
| 2 | **Body B** — the female base mannequin | 13 | 7 | §4 |
| 3 | monsters — 6 species | 18 required (+16 optional) | 2 per species | §5 |
| 4 | instance entrances — 3 gates + 3 exits | 9 | 9 | §6 |
| 5 | item icons — 10 bag items + 17 gear pieces | 27 | 27 | §7 |
| 6 | battle backdrops — 3 theme plates | 3 | 3 | §8 |
| 7 | world props — 4 nodes + 2 chest states | 6 | 6 | §9 |
| 8 | **body animation set** — 103 frames per body + the layer sets (outfit · hood · hair · 18 gear overlays, D114) | 206 bodies (+28 mirrors) + 1,854 overlays (+ the outfit / hood / hair sets, spec only) | 103 per body + ~108 item angles | §10 |
| — | the converter: real commands, coverage, gaps | — | — | §11 |
| — | delivery order, scale fallback, master checklist | — | — | §12 |
| — | decisions, lineage, history | — | — | §13 |
| 1.5 | **bust portraits** — 90×90 busts: the Astrid reroll (`hero_bram_bust`) + 7 NPC busts — **planned** | 8 | 8 | §4A |
| 3.2 | **the 12 planned monsters** — ComfyUI cutouts + `-Pose back` for the 4 catchables — **planned** | 28 | 24 (+4 back) | §5A |
| 4.2 / 7.2 | **missing gates, landmarks & station props** — 4 gates/landmarks + 7 props — **planned** | 11 | 11 | §9A |
| 5.2 | **planned icons** — ballistics 6 · crafting tiers 9 · herbs/potions/food 11 · runes & relics 7 — **planned** | 33 | 33 | §7A |
| 6.2 | **3 new battle backdrops** — Sheol upper · Sheol deep · Foundry — **planned** | 3 | 3 | §8A |
| 3D | **the Blender model rounds** — universal hero rig · weapon families · gear · 7 monster species · structures (E35, D126–D135; replaces Rounds 1–8) | per model (`.glb` → embedded `.js`) | **Blender**, not ComfyUI (D140) | §14 |

**Planned 2D rounds — 2026-12-18 inbox, all `[APPROVED]` (not counted in the 89):** the five rows
marked *planned* above are specced and prompt-ready below, but they add **nothing** to the 89-file
total in §12 — 2D is paused under D121. They land as they are needed: the busts (D132) and icons
(D133) stay 2D, the backdrops are the D134 backdrop layer, and the monsters/props ship as D129
cutout billboards until their meshes exist. Every new chapter carries the ⏸ PAUSED (D121) banner.

**Rounds 1–2 are two shared naked mannequins, not six painted heroes** (D113, 2026-12-17): every
hero is `body_a` (kael · torin · soren · bram) or `body_b` (lyra · vesper) plus **layer assets**
that fit the skeleton — hair, hood, outfit, gear (§10.3, D114). Rounds 1–7 total **89 files**
(§12). Round 8 is the animation upgrade of Rounds 1–2: the accepted body files become frame 0 of
their stance (§10.1 — legacy map).

**3M / 3F roster note (2026-12-18, `GENERAL_BIBLE.md` §4.1):** hero 6 is now **Astrid** (`bram`,
female) — `bram` flips `baseBody` from `"a"` to `"b"`, so the D113 split becomes Body A =
kael · torin · soren, Body B = lyra · vesper · bram. The 2D cost is one bust reroll
(`hero_bram_bust.png`, §4A); the 3D cost is zero (one universal rig, D126).

### 0.4 The order of work

**Body A `down_0` first, and stop** — that PNG is the style proof and locks the real anchor
table for both mannequins (§1.2, D102, D113). Only after approval: the rest of Body A, then
Round 2 (Body B), Round 3 (monsters), Round 4 (entrances), Round 5 (icons), Round 6
(backdrops), Round 7 (props), then Round 8 (body animation, starting with Body A's world set)
and the layer sets (outfit · hood · hair · gear, §10.3). The full order, the stop points and the
master checklist are in §12.

### 0.5 Practical tips when you send a round to an image AI

- Attach (1) a screenshot of the running game (world + battle view), (2) a screenshot of the
  Global Bag modal and (3) `docs/samples/e29-style-sample.html` as visual references.
- The round's **sheet** (hex codes, pixel coordinates, "no …" lines) is a spec for *conversion* —
  a diffusion model cannot read it. Send the round's `ComfyUI prompts` text instead (§2.1).
- Generations needed: a hero is 7 poses, a monster 2 — the rest of the 13 / 3 files is derived.
- The caps sub-headings inside the Round 4–7 chapters (`FILES`, `CANVAS SIZES`,
  `ROUND n CHECKLIST`) are those sheets' own headings — they mean the same as the `x.y` /
  `x.y.z` headings in Rounds 1–3 and §10.

### 0.6 ROLE — the framing paragraph

Paste this in front of any round when you send it to an image AI (ComfyUI does **not** need it —
§2.1):

```text
You are a senior pixel artist producing game-ready sprite PNGs for "Sinistral Chronicles",
a zero-dependency retro JRPG in the spirit of SNES-era classics (Lufia II, Final Fantasy VI).
The game draws its world as a night-lit gothic pixel diorama: cold blue-black ground and stone,
ink-outlined pixel sprites, and ONE warm brass accent.

This delivery starts with a STYLE PROOF of ONE base mannequin: Body A, the male body — bald,
featureless, UNCLOTHED and empty-handed: no hair, no hood, no cloak, no tunic, no belt, no
boots, no weapon, no shield, no armour piece. Every hero is built on this body, and the game
layers the outfit, the hair or hood and every equipped gear piece on top of it at fixed anchor
pixels (§1.2, §10.3), so the body must stay bare and leave the two hand spots clear.
If the look is approved the same rules roll out to Body B, the female mannequin (§4), then the
six monsters (§5), the instance entrances (§6), the item icons (§7), the
three battle backdrops (§8) and the six world props (§9).
Draw ONLY the round you are asked for.
```

### 0.7 How this book grows — a new asset requirement, the bible only (D112)

Every future asset instruction lands **in this document** — never in a new asset doc, prompt
file or scratch spec (`docs/ROADMAP.md` D112 · `.clinerules`). This book is edited directly; the
one-off merge machinery of 2026-12-17 is gone. When the game needs new art:

1. **A new round** (a whole new asset family) → a new `## N. ROUND …` chapter **right after the
   last round chapter**, which shifts the three closing chapters down by one (this §11 converter
   → §12, §12 totals → §13, §13 history → §14) — fix their `§` references when you do. Keep the
   round shape: `### N.1` the **sheet** (files, canvases, hex blocks, checklist) and `### N.2
   ComfyUI prompts` (prefix + subject line + one prompt tail per file + the `Convert:` line
   naming the `-Pose`).
2. **More of an existing round** (an extra icon, prop, frame, overlay) → add it to that round's
   sheet **and** its prompt table, then bump the counts in the chapter title, the §0.3 round map
   and the §12 totals.
3. **A new converter need** → a numbered gap in §11.4 and its `-Pose` row in §11.1.
4. **A new locked number** (anchor pixel, canvas, frame name) → the next `D`-number in
   `docs/ROADMAP.md` plus a row in §13.1.
5. Say it in **generation counts**: how many raw Comfy generations the user runs, and what the
   converter derives from them (§0.1, §0.3).

---

## 1. THE LOOK — style rules, palette and hand anchors

### 1.1 Non-negotiable style rules

- True pixel art on an integer pixel grid. NO anti-aliasing, NO gradients, NO blur,
  NO noise/dithering textures, NO soft glow, NO sub-pixel detail. Flat shapes, hard edges.
- 4 stepped tones per material: highlight / base / shade / deep. No more.
- 1 px ink outline #090b10 around the complete outer silhouette, uniform weight.
  Interior lines (belt, tunic seams, hood edge) use the material's deep tone, never ink.
- ONE light source: top-left at ~45 degrees.
    * 1 px rim light on every edge facing the top-left (base colour x1.5-1.6)
    * right flank / off-hand side / lower-right falls into shade
    * dark AO creases (deep tone) under the chin, under the hood brow, under the
      cloak collar and under the belt
    * a baked GROUND SHADOW: a flattened dark oval to the LOWER-RIGHT under the feet
      (e.g. rgba(9,11,16,0.35)), composited UNDER the ink outline, inside the canvas —
      heroes, monsters and landmarks only: item icons have NO ground shadow (§7)
- No pure white (#ffffff) and no pure black. Brightest value is #f1f5f9, darkest #090b10.
  Where a palette below lists #ffffff, use #f1f5f9 instead.
- These rules hold for EVERY subject in every round: heroes, monsters, landmarks (gates,
  exit tiles), item icons, world props and battle backdrops. A landmark is a building /
  terrain sprite: no living figure inside it, no sky, no backdrop. A monster is a creature
  sprite: no ground plane, no arena. An item icon is a flat inventory object in its own
  32 x 32 canvas — no ground shadow, no floor, no frame — ONE object dead centre in the square slot (§7.0, §7). A world prop is one
  small terrain object on a transparent 64 x 72 canvas (§9). A battle backdrop is
  the ONE exception to the transparency rule: a full-bleed opaque scene plate (§8).
- Background fully transparent (alpha 0) — battle backdrops excepted (opaque plate). No
  ground plane, no scenery, no frame, no border, no fake checkerboard, no text, no labels,
  no signature, no watermark. ONE subject per file — a backdrop is one whole scene.
- HERO ROUNDS (1 and 2) ARE BASE MANNEQUINS — see §1.2 and §3.1: a bald, featureless,
  UNCLOTHED body with empty hands. No hair, no hood, no cloak, no tunic, no belt, no boots,
  no glove, no jewellery, no weapon, no shield, no armour piece, no emblem, no glow, no spell
  specks, no swing arc. Everything a hero wears is a **layer asset** the game draws on top
  (D113 / D114, §10.3), so never bake any of it in.
- ROUND 1 (Body A) only: no invented extras — no wings, no glowing eyes, no tattoos, no
  scars, no body hair, no muscle-definition lines. The face is a minimal neutral face with two
  dark eye pixels only. The figure fills the height described in §3.2 — do not shrink or
  upscale it to fill the canvas.
- POST-PROCESSING ONLY [PP] — enforced by scripts/convert-comfy-sprite.ps1, NEVER by the
  image model: the 1 px ink outline #090b10, the exact hex palette and the 4 stepped tones
  (quantise), the baked ground shadow, world frame 1 (bob + stride + hem sway), the
  mirrored left files, the 90x90 bust crop and the 48x51 monster roam. If you generate in
  Comfy, those become NEGATIVE terms (§2.3) — ask
  for a flat-shaded figure on pure white, no shadow, no frame, no text.

### 1.2 Hand anchor contract — empty hands at fixed pixels (every hero)

The game draws the equipped weapon, the armour plate, the emblem and the shield ON TOP of
your body and pins them to two anchor pixels, so the body MUST put an EMPTY hand on both
anchors in every frame:
  - WEAPON HAND = the hand on the VIEWER'S RIGHT in the world down / up frames and in all
    four battle poses; the LEADING hand in the right-facing profile (mirrored for left).
  - OFF-HAND = the other hand — the shield sits on it, and the world down / up views hide
    it completely, so draw it normally but expect it to be covered.
  - Hands are empty: a small relaxed fist or open hand, 3-4 px, skin or leather glove.
    NEVER a grip on a hilt, shaft, bow or string, never a pointing finger, never a held
    object of any kind.
  - The arm hangs or reaches along the pose so the FIST CENTRE lands on the anchor pixel
    (+-1 px). Both arms stay OUTSIDE the torso: never crossed in front of the chest, never
    tucked behind the back, never raised across the face.
  - Frame 1 of the world sprite is the 1 px bob: every anchor on frame 1 sits 1 px HIGHER.
  - The chest stays a plain, flat-shaded surface (the equipped armour is laid over it):
    no emblem, no sash across the chest, no hair falling over it.
ANCHOR PIXELS — the CENTRE of the fist, (x, y) inside the canvas:

  WORLD  48 x 60                    weapon hand      off-hand (shield)
    down  (facing the viewer)         (35, 40)          (13, 39)
    up    (back view)                 (35, 40)          (13, 39)
    right (profile, facing RIGHT)     (34, 34)          (16, 38)
    left  (= right mirrored)          (13, 34)          (31, 38)
  BATTLE 66 x 78  (rear view)       weapon hand      off-hand (shield)
    idle   (standing)                 (50, 44)          (18, 49)
    attack (lunge forward-left)       (45, 39)          (21, 46)
    cast   (arms raised)              (48, 36)          (19, 47)
    hit    (recoil, leaning back)     (42, 50)          (13, 51)

These numbers are the same for **both mannequins** — Body A and Body B share ONE skeleton
(D113): same head centre, shoulder line, arm length, foot line and both fist centres, so the
outfit, the hair / hood and every gear layer fit either body (§10.3). The table locks the
moment the first **`body_a world_down_0`** PNG is accepted (D102).

**A layer asset carries no anchors of its own:** it is a transparent PNG on the body frame's
own canvas and origin (48×60 / 66×78, §10.3), so it lands where its pixels are. Only a *held*
piece (weapon, shield) is still authored against the anchor pixels above.

---

## 2. THE COMFYUI PIPELINE — roundtrip, prefix, negative, parameters, sizes

### 2.1 The roundtrip (read this first)

1. **ComfyUI generates ONE pose image per file** — a flat-shaded, full-body figure on a
   **plain pure-white (`#ffffff`) background**. Nothing else: no outline pass, no palette
   lock, no ground shadow, no frame, no second figure.
2. **`scripts/convert-comfy-sprite.ps1` does the rest** (all seven rounds — §11):
   - flood-fills the near-white / alpha-0 background in from the canvas edge,
   - crops to the figure's bounding box, rescales to the target height, centres it on the
     canvas centre line and puts the feet on the feet line,
   - **quantises every pixel** to that target's palette (`BuildPalette`),
   - adds the **1 px `#090b10` ink outline** (`ApplyOutline`),
   - bakes the **ground-shadow ellipse** (`BakeShadow`) — heroes and monsters only,
   - derives **world frame 1** (1 px bob + leg stride / robe hem sway, `MakeWalk1`),
   - derives **`left` = `right` mirrored** (`MirrorX`),
   - derives the **90×90 bust** (30×30 crop of `down_0`, ×3 nearest) and the **48×51 roam**
     from a monster `idle`.
3. **Never ask Comfy for anything in step 2.** Not the outline, not the hexes, not the
   shadow, not frame 1, not the mirror, not the bust, not the anchor pixels. Every
   "no anti-aliasing / 1 px ink / baked shadow / anchor (35, 40)" rule in this book is
   a **post-processing rule**: it lives in the converter, not in the prompt.
4. **Generations per asset** (not the file count):
   - body (Body A / Body B): **7** generations → 13 files (down, up, right, idle, attack, cast, hit)
   - monster: **2** generations → 3 files (idle, which also yields the roam, + attack),
     optional `cast`, `hit`, and a `back` view
   - **Rounds 4–7 convert too** — gates, exit tiles, icons, backdrops and props each have a `-Pose` path (§11.1).
5. **Anchor rule:** the §1.2 anchor pixels are **layout guidance only** — "arms hang relaxed
   at the sides, fists clear of the torso, at hip height". The converter re-centres the
   body, so the **first accepted `body_a down_0` PNG locks the real anchor table for both
   mannequins** (D102, D113) and `gearLayers.js` re-fits to it.
6. **Output naming:** save each Comfy image as `<target>_<pose>.png` (e.g. `body_a_down.png`,
   `enemy_slime_attack.png`) so the commands in §3.4–§5.1 are a straight copy-paste.
7. **Wiring:** nothing to register by hand. `src/render/spriteAssets.js` maps the delivered
   files under `assets/sprites/bases/body_a|body_b/…` (the two mannequins),
   `assets/sprites/overlays/…` (the layer sets, §10.3) and `assets/sprites/monsters/…`,
   `assets/sprites/entrances/…` by **path** to sprite keys → `SPRITE_OVERRIDES`. A file that
   is missing or not yet loaded simply falls back to the procedural sprite (or the code-drawn
   wardrobe / gear), so bodies and layers can land one at a time.

#### 2.1.1 What Comfy must not draw (owned by the pipeline or the game)

| Never in the Comfy image | Who owns it |
|---|---|
| the 1 px ink outline | converter `ApplyOutline` |
| the 4 stepped tones / exact hex palette / quantise | converter `BuildPalette` |
| the ground-shadow ellipse | converter `BakeShadow` |
| world frame 1 (1 px bob, leg stride, lyra hem sway) | converter `MakeWalk1` |
| every mirrored `left` file | converter `MirrorX` |
| hair, hood, outfit (tunic · belt · trousers · boots · cloak), any clothing | a **layer asset** (§10.3, D114); the code wardrobe is the fallback |
| the 90×90 bust (30×30 crop ×3) | converter, from `down_0` |
| the 48×51 monster roam | converter, from monster `idle` |
| anchor pixels, "art starts at row 4", shadow centre + radii | converter geometry (centre line + feet line) |
| glow halos, vignette, light rays, drifting motes, floating "+" | the game, at runtime |
| gate frame 1 flicker, chimney smoke, arch wisps, brazier flames | the game, at runtime (leave those spots plain) |
| the slot / frame border around an icon | the UI |

### 2.2 Fixed style prefix — paste at the start of EVERY positive prompt

```
pixel, pixel art sprite, 16-bit SNES JRPG, dark gothic night palette, flat shading, hard edges, 1px dark outline, limited palette, 4 tones per material, top-left lighting, single subject, full body, plain pure white background
```

- Always **prefix + character line + pose tail**, comma-separated tags, one line. No prose,
  no hex codes (CLIP ignores `#7f1d1d` — write "deep crimson"), no pixel coordinates
  (CLIP cannot put a fist on `(35, 40)`).
- **Never write "no …" in the positive prompt.** Every prohibition is a negative-prompt
  term (§2.3) — diffusion models draw what the positive text names.
- Per-round prefix tail swaps:
  - **Round 4 (gates):** `single building isolated on plain pure white background` (sky / ground plane are in that round's negative list, §2.3)
  - **Round 5 (icons):** `single inventory icon, centered, plain pure white background`
  - **Round 6 (backdrops):** do **not** use this prefix — it has a white background; use the dedicated backdrop prefix in §8.1
  - **Round 7 (props):** `single small terrain object on plain pure white background`

### 2.2.1 View words — making `up`, `right` and rear poses actually turn (view rule)

Diffusion models and the IP-Adapter both default to the FRONT of a character: the reference
`down_0` is a front view, OpenPose **cannot express yaw** (a back-view skeleton is identical to
a front-view skeleton), and CLIP reads a mid-prompt "seen from behind" as a weak hint. So the
side and back profiles come back as front views unless the view is forced three ways at once.
**Mandatory for every reroll and every future round:**

| Pose class | Lead the tail with (view words FIRST) | "View negative" (add to §2.3) |
|---|---|---|
| **BACK** — `up`, the 4 battle poses (`idle` / `attack` / `cast` / `hit`), `<monster>_back` | `back view, seen from directly behind, turned away from the viewer, back of the head only, back of the cloak filling the frame, walking away,` | `front view, facing viewer, facing camera, looking at viewer, face, eyes, nose, mouth, three-quarter view, looking over shoulder, turned head` |
| **PROFILE** — `right` (the `left` files are its mirror) | `full body side view, strict profile facing right, nose pointing right, one eye visible, one arm and one leg visible, walking to the right,` | `front view, facing viewer, both eyes visible, symmetrical shoulders, three-quarter view, facing left` |
| **FRONT** — `down`, monster battle | (unchanged) | (unchanged) |

- State the view **positively** and forbid the wrong one in the negative (§2.2: never "no …" in
  the positive). Echo the key pair at the **very end** of the whole prompt (`…, back view, seen
  from behind` / `…, side view, profile`).
- Drop face words from the character line on BACK / PROFILE poses — "shadowed face opening with
  two small eye highlights" pulls the face straight back in. Use garment words instead (cloak
  over the back, back of the hood, hair over the nape).
- Adapter + ControlNet settings for these poses are in §2.4 ("Pose + Identity Lock (BACK / PROFILE)"),
  the pass/fail gate is in §2.6 ("view gate").
- **Why the skeletons alone cannot turn a figure:** the `pose_up` / `pose_ne_*` OpenPose images are
  front-body skeletons without face dots. OpenPose encodes joint XY only — no yaw — so at
  `strength 0.95` ControlNet locks a **front-facing body** and outvotes the words "back view".
  A rear pose therefore needs a depth/canny guide of a real back silhouette (or a much weaker
  OpenPose), and `pose_right` must be a **true side-on skeleton** (one arm, one leg, overlapping
  shoulders) or it turns back into a front view.

### 2.3 Negative prompts — the negative `CLIPTextEncode` node

**Core negative (every asset):**

```
anti-aliasing, blurry, soft shading, smooth gradient, glow, bloom, dithering, noise, jpeg artifacts, 3d render, realistic, photo, anime, text, letters, watermark, signature, frame, border, ground shadow, drop shadow, checkerboard background, multiple characters, cropped, extra limbs, lowres
```

**Add per the pose's view class (§2.2.1) — every BACK pose (`up`, battle `idle`/`attack`/`cast`/`hit`, `<monster>_back`):**

```
front view, facing viewer, facing camera, looking at viewer, face, eyes, nose, mouth, three-quarter view, looking over shoulder, turned head
```

**Add for every PROFILE pose (`right`):**

```
front view, facing viewer, both eyes visible, symmetrical shoulders, three-quarter view, facing left
```

**Add for Rounds 1–2 (the two base mannequins — bald, featureless, unclothed, empty hands):**

```
clothing, shirt, tunic, robe, gambeson, cloak, cape, hood, armour, breastplate, pauldrons, gorget, belt, boots, shoes, gloves, jewellery, emblem, crest, crown, helmet, hat, hair, long hair, ponytail, beard, weapon, sword, shield, staff, rod, bow, quiver, magic sparkles, glow, swing arc, held object, pointing finger, crossed arms, underwear, bra, panties, lingerie, lace, see-through, explicit, nsfw, sexual content, nipples, genitalia, suggestive pose
```

The pair **`smooth featureless mannequin anatomy, unclothed`** in the positive body line
(§3.4 / §4.2) is what keeps SDXL on a smooth artist's-dummy body; if a seed adds clothes or
draws explicit anatomy, reroll with the negative strengthened.

**Add for Round 3 (monsters):** `arena, ground plane, spell effect, aura, halo, pedestal`

**Add for Round 4 (gates / exit tiles):** `person, figure, creature, sky, ground plane, banner, smoke, flame, wisps`

**Add for Round 5 (icons):** `figure, hand, character, ground shadow, floor, frame, border, backing plate, slot border, pile, stack, text, numbers`

**Add for Round 6 (backdrops):** `character, monster, figure, weapon, spell effect, ui, tactical grid, text, vignette, light rays, floating motes`

**Add for Round 7 (props):** `character, creature, glow, halo, sparkles, pickaxe, cart, fishing rod, line, hook, fish, gold, gems, coins, tool, weapon, sign, lock, keyhole, acorns, animals`

### 2.4 Workflow parameters

| Node | Setting |
|---|---|
| Checkpoint + VAE | `sd_xl_base_1.0.safetensors` + `sdxl_vae_fp16_fix.safetensors` + `pixel-art-xl.safetensors` through `LoraLoader` at weight **1.2** (model) / **1.0** (clip) |
| `CLIPTextEncode` (positive) | style prefix (§2.2) + character line + pose tail from §3.4–§9.1 |
| `CLIPTextEncode` (negative) | core negative + the round add (§2.3) + the **view negative** for the pose class in §2.3 / §2.2.1 (BACK on `up` + rear battle poses + `<monster>_back`, PROFILE on `right`) |
| `EmptyLatentImage` | the **generate at** size in §2.5 (SDXL-native, always a multiple of 64) |
| `KSampler` | steps **25** · CFG **6.5** · sampler **euler** · scheduler **normal** · denoise **1.0** |
| Seed | **fixed per character** — the same seed for all 7 poses of one body / both poses of one monster; note it next to the files |
| Pose + Identity Lock (bodies) | **OpenPose ControlNet** (`controlnet-openpose-sdxl-1.0.safetensors`, `strength 0.95`, `0.0 → 0.85`) using `pose_up` / `pose_right` / `pose_ne_*` (no face dots on rear views) + **IP-Adapter** from approved `down_0` (`weight_type: "style transfer"`, `weight 0.55`, **`start_at 0.35`**, `end_at 0.85` — delaying to `0.35` prevents the front face from overriding back/side angles) |
| Pose + Identity Lock (**BACK / PROFILE**, §2.2.1) | the front-body skeletons at `0.95` are what turn rear poses back into front views — OpenPose has no yaw. For `up` / battle-rear / `_back`: (a) add a **Depth ControlNet** (`depth_anything_v2` preprocessor, strength **0.5–0.7**, `0.0 → 0.9`) built from the code-drawn back frame (`src/render/heroSprites.js` → `sprites.js` `up` path) and lower OpenPose to **0.45–0.55**; (b) take the IP-Adapter reference from an accepted **rear / profile** frame for the other rear / profile poses instead of `down_0` (`weight 0.45–0.5`, `start_at 0.4`, `end_at 0.75`); (c) for `right`: a **true side-on skeleton** (one arm, one leg, overlapping shoulders) or Depth from the code-drawn `right` frame, never a front-ish skeleton; (d) CFG **7.5** and the §2.2.1 view lead + view negative |
| Save | PNG · name it `<target>_<pose>.png` |
| Optional tidy | `ImageScale` (nearest-exact) to the ×4 target before saving — the converter resamples anyway, so this is a nicety, not a rule |

**Sampling policy:** render **2–4 seeds per pose** and keep the one with the cleanest
silhouette (hard shape, no stray floating pixels, nothing cropped at a canvas edge). Keep
that seed for the whole character and write it in the file name's notes if you like.

### 2.5 Generation size table

Comfy latents must be multiples of 8 (SDXL prefers 64) — almost none of the spec canvases
are, so Comfy always generates **big** and the converter shrinks to the exact canvas.

| Asset | Converter canvas | **Generate at** | Notes |
|---|---|---|---|
| **body** world (down / up / right) | 48×60 | **896×1152** | SDXL portrait — Body A / Body B (§3 / §4) |
| **body** battle (idle / attack / cast / hit) | 66×78 | **896×1152** | SDXL portrait (3/4 rear facing north-east) |
| layer asset (outfit · hood · hair · gear, §10.3) | the body frame's own canvas | **896×1152** | generated **from the accepted body frame**, never from a blank canvas (§10.4.2) |
| monster battle | 84×90 | **1024×1024** | 3/4 front-left facing south-west (down-left) |
| boss `enemy_sinistral` | 102×108 | **1024×1024** | 3/4 front-left facing south-west (down-left) |
| gate V `gate_village` | 100×96 | **1024×1024** | |
| gate G `gate_woods` | 104×88 | **1152×1024** | |
| gate D `gate_peak` | 104×80 | **1216×960** | |
| exit tile | 60×60 | **1024×1024** | top-down, opaque full-bleed |
| item / gear icon | 32×32 | **1024×1024** | one isolated object, centred, generous margin |
| world prop | 64×72 | **896×1024** | |
| battle backdrop | 576×294 | **1152×640** | then centre-crop to **1152×588** (26 px off top and bottom) and downscale ×0.5 → 576×294 |

**Do NOT generate these — the converter derives them:**
world frame `_1` (from frame 0) · every `left` file (mirror of `right`) · `body_a_bust.png` /
`body_b_bust.png` (crop of `down_0`) · monster roam `dir_<key>_down_0.png` (from monster
`idle`) · the hero portraits (bust + hair / hood layer, §10.3) · any layer's `world_left`
mirror.

### 2.6 Master check before converting (every round)

- [ ] one subject, centred, full length, white (or matching) margin on all four sides — nothing cropped
- [ ] Rounds 1–2: bare mannequin — bald, featureless, unclothed, hands empty · Round 3: monsters keep their weapons
- [ ] no ground shadow, no frame, no text, no signature, no second figure
- [ ] **view gate (§2.2.1):** `up` and the 4 battle poses show the BACK of the head / body — no face, no eyes; `right` is a true profile — one eye, one arm, one leg, nothing symmetrical. Any face on a rear frame, or a front-facing `right` = reroll that seed before converting
- [ ] hard flat colour blocks — no soft gradient, no dither, no halo
- [ ] the figure still reads at target size (≈ 60 px tall for a hero, 32 px for an icon)
- [ ] same seed kept for every pose of one character
- [ ] after converting: open `index.html`, check the World and the Battle screen, and run
      `node scripts/smoke-test.js` if anything in `src/` was touched

---

## 3. ROUND 1 — BODY A, the male base mannequin (7 generations → 13 files)

> **D113 (2026-12-17):** the six painted per-hero base bodies are **retired**. The party is built
> on **two shared naked mannequins** — **Body A (male)**: kael · torin · soren · bram,
> **Body B (female)**: lyra · vesper — and everything a hero wears is a **separate layer asset**
> that fits the skeleton: hair, hood, outfit and every gear piece (§10.3, D114). So this round
> draws **a body, not a hero**: bald, featureless, unclothed — no hair, no cloak, no tunic, no
> belt, no boots.
> **Generate `body_a_down.png` first and STOP** — that one accepted PNG locks the §1.2 anchor
> table for both bodies (D102).

### 3.1 The subject — the male mannequin — the prompt block

Adult man, athletic lean build, **smooth bald head**, **minimal neutral face** (two small dark
eye pixels, no brows), **smooth featureless mannequin anatomy**, unclothed, bare arms, bare
legs, bare feet, standing relaxed. It must read like an artist's drawing mannequin made of
skin: no muscle-definition lines, no nipples, no genitalia, no navel shadow, no body hair, no
tattoos, no scars, no jewellery.

Use EXACTLY these colours — **one shared skin ramp for BOTH bodies** (D113), so there is no
second hue anywhere in the 13 files:

```
  skin .......... base #d8b499   light #f2dcc4   shade #a98268   deep #7d5f4a
  INK OUTLINE ... #090b10
```

GEAR + WARDROBE REFERENCE — DO NOT DRAW ANY OF THIS (the game layers it on top, §10.3):
  hair (torin · bram short brown at the head line; lyra long silver) · hood UP (kael · soren ·
  vesper) · the shared base outfit set `outfit_a` (tunic · belt · trousers · boots · cloak),
  tinted per hero from that hero's palette (`hair` `hairHi` `cloak` `accent`) · the 18 gear
  overlays (17 gear pieces + `shield_kite`) — all authored later against this body.

### 3.2 Files to deliver — Body A (13 files, PNG-32 with alpha, exact pixel sizes)

A) WORLD SPRITE — canvas 48 x 60 per frame. Centre x = 24, soles rest on y = 56 (4 px of empty
   floor below the feet), figure ~44-48 px tall from crown to sole. 8 files: four facings × two
   walk frames.
     dir_body_a_down_0.png    dir_body_a_down_1.png      (facing the viewer)
     dir_body_a_up_0.png      dir_body_a_up_1.png        (back view)
     dir_body_a_right_0.png   dir_body_a_right_1.png     (profile, facing RIGHT)
     dir_body_a_left_0.png    dir_body_a_left_1.png      (= the two right files mirrored
                                                          horizontally, pixel-exact)
   Rules:
   - Frame 0 and frame 1 are the SAME drawing: frame 1 differs only by a 1 px vertical bob and
     a 2-3 px leg stride. Never redesign between frames.
   - BASE BODY, hands empty on the §1.2 anchors — nothing held, nothing worn:
   - down : both arms hang relaxed at the sides, empty fists on (35, 40) and (13, 39).
   - right: the leading arm swings forward, empty fist on (34, 34); the off arm trails back.
   - up   : the bare back is fully visible; both empty fists hang at the sides on (35, 40) and
            (13, 39).
   - the torso is a plain, smooth surface front and back — the outfit, the armour and the
     emblem are laid over it.

B) BATTLE SPRITE (REAR view — the body seen from behind, facing the enemies) —
   canvas 66 x 78 per pose. Centre x = 33, soles rest on y = 72. 4 files:
     body_a.png          idle  : standing, arms relaxed, empty fists on (50, 44) and (18, 49)
     body_a_attack.png   attack: a forward lunge with the torso twisted to the left, the
                                 weapon arm reaching out and up, empty fist on (45, 39) — the
                                 BODY action only: no weapon, no swing arc, no trail
     body_a_cast.png     cast  : both arms raised, the weapon hand high on (48, 36), the free
                                 hand open on (19, 47) — no specks, no glow (the game adds it)
     body_a_hit.png      hit   : recoil, torso leaning back, arms flung wide, empty fists on
                                 (42, 50) and (13, 51)
   All four poses are the same body, same proportions, same colours as the world sprite.

C) BUST / PORTRAIT — canvas 90 x 90:
     body_a_bust.png
   Do NOT draw new art: this is the 30 x 30 top-centre block of dir_body_a_down_0.png (source
   columns 9-38, rows 0-29) scaled x3 with nearest-neighbour. It is the bare head and shoulders
   — the portrait a hero shows is this bust with the hair / hood layer drawn on top (§10.3).
   If your tool cannot crop, deliver down_0 and say so — we will crop it.

### 3.3 Scale fallback (applies to every round)

SCALE FALLBACK: if your image tool cannot output the exact small canvases, output at an exact
INTEGER multiple (x4: world 192 x 240, battle 264 x 312, bust 360 x 360) with hard pixels and
NO smoothing, and state the scale factor. Never deliver a non-integer scale.

### 3.4 ComfyUI prompts — Body A's 7 generations

#### 3.4.1 Paste-ready — `body_a_down.png` (row 1 · the style proof · generate this ONE first)

One assembled pair — copy-paste as-is, nothing to concatenate (§2.2 prefix + §3.4 body line +
row 1 tail; §2.3 core negative + the mannequin add — row 1 is FRONT, so **no** view negative).

**Positive (`CLIPTextEncode`):**

```text
pixel, pixel art sprite, 16-bit SNES JRPG, dark gothic night palette, flat shading, hard edges, 1px dark outline, limited palette, 4 tones per material, top-left lighting, single subject, full body, plain pure white background, male base body, adult man, athletic lean build, smooth bald head, minimal neutral face, two small dark eyes, pale skin, smooth featureless mannequin anatomy, unclothed, bare arms, bare legs, bare feet, relaxed standing pose, facing the viewer, standing straight, arms hanging relaxed with a small gap from the torso, level shoulders, empty open hands, smooth featureless torso, minimal neutral face with two small dark eyes
```

**Negative (`CLIPTextEncode`):**

```text
anti-aliasing, blurry, soft shading, smooth gradient, glow, bloom, dithering, noise, jpeg artifacts, 3d render, realistic, photo, anime, text, letters, watermark, signature, frame, border, ground shadow, drop shadow, checkerboard background, multiple characters, cropped, extra limbs, lowres, clothing, shirt, tunic, robe, gambeson, cloak, cape, hood, armour, breastplate, pauldrons, gorget, belt, boots, shoes, gloves, jewellery, emblem, crest, crown, helmet, hat, hair, long hair, ponytail, beard, weapon, sword, shield, staff, rod, bow, quiver, magic sparkles, glow, swing arc, held object, pointing finger, crossed arms, underwear, bra, panties, lingerie, lace, see-through, explicit, nsfw, sexual content, nipples, genitalia, suggestive pose
```

**Settings (§2.4 / §2.5):** `sd_xl_base_1.0.safetensors` + `sdxl_vae_fp16_fix.safetensors` +
`pixel-art-xl.safetensors` LoRA **1.2** model / **1.0** clip · `KSampler` steps **25** · CFG **6.5** ·
euler / normal · denoise **1.0** · `EmptyLatentImage` **896×1152** · one fixed seed you keep for
every pose of this body. **No IP-Adapter on this frame** — this PNG *becomes* the `down_0` reference
the other six poses lock onto. Render 2–4 seeds, keep the cleanest silhouette.

**Save as:** `body_a_down.png` · PNG · plain pure white background (the converter keys it out).

**Look at the raw PNG before converting (§3.4 / §2.6):** one figure · centred · full length with white
margin on all four sides · nothing cropped · **bald, no hair, no hood, no cloak, no tunic, no belt, no
boots, no gloves — completely unclothed** · hands empty, nothing held ·
**arms clear of the torso with a small visible gap, level shoulders, head level, both feet flat on
one ground line, two readable fists** (they become the anchor pixels, §10.2) ·
**smooth featureless
anatomy** (no nipples, no genitalia, no body hair) · minimal neutral face, two dark eye pixels · no
ground shadow · no frame, no text · hard flat colour blocks.

**Animation (Round 8) — this PNG is the rest pose.** The converted `dir_body_a_down_0.png` becomes
`body_a_world_down_idle_0.png` (§10.1) and is attached as the **reference for all 103 animation
frames** (§10.4, one seed per body); the locked world anchors (35, 40) / (13, 39) are measured on
it, and every other frame is `frame-0 anchor + motion offset` (§10.2). So the silhouette must stay
animatable: **arms clear of the torso with a visible gap** (the walk / attack guides need separable
arms), **level shoulders and head**, **both feet flat on one ground line**, **two readable fists**
— and nothing lopsided, because a left-facing frame is a mirror of the right (§10.2).

**Then STOP** — `body_a_down.png` locks the §1.2 anchor table for **both** mannequins. Do not generate
rows 2–7 until it is accepted.

**Convert (after the tooling session — §11.4 gap 8):**
`.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\body_a_down.png" -Target body_a -Pose down`
→ `assets/sprites/bases/body_a/dir_body_a_down_0.png` + `dir_body_a_down_1.png` + `body_a_bust.png`.

**Body line (constant for all 7 poses):**

```
male base body, adult man, athletic lean build, smooth bald head, minimal neutral face, two small dark eyes, pale skin, smooth featureless mannequin anatomy, unclothed, bare arms, bare legs, bare feet, relaxed standing pose
```

**Pose tails** — the full positive prompt is `§2.2 prefix` + `, ` + the body line + `, ` + the
tail. **View rule (§2.2.1):** rows 2 and 4–7 are BACK poses — prefix the tail with the BACK
view lead and add the BACK view negative; row 3 (`right`) is a PROFILE — prefix with the
PROFILE lead and add the PROFILE negative; row 1 (`down`) stays FRONT. Every row uses the §2.3
mannequin negative add.

| # | Save as | Pose tail |
|---|---|---|
| 1 | `body_a_down.png` | `facing the viewer, standing straight, arms hanging relaxed with a small gap from the torso, level shoulders, empty open hands, smooth featureless torso, minimal neutral face with two small dark eyes` |
| 2 | `body_a_up.png` | `seen from behind, back view, smooth bare back, arms hanging relaxed at the sides, empty hands` |
| 3 | `body_a_right.png` | `side profile facing right, mid-walk, smooth bald head, leading arm swinging forward with an empty hand, trailing arm back` |
| 4 | `body_a_idle.png` | `seen from behind, rear view, standing idle, arms relaxed at the sides, empty hands` |
| 5 | `body_a_attack.png` | `seen from behind, rear view, forward lunge, torso twisted to the left, weapon arm reaching out and up to the upper left, empty fist, feet planted` |
| 6 | `body_a_cast.png` | `seen from behind, rear view, both arms raised high, hands empty` |
| 7 | `body_a_hit.png` | `seen from behind, rear view, recoil, torso leaning back, arms flung wide, empty hands` |

**Commands** — `-Pose down` also writes `down_1` + the 90×90 bust; `-Pose right` also writes
`left_0` / `left_1`. ⚠ `-Target body_a` + the body output folder are added to the converter in
the tooling session (**§11.4 gap 8**):

```
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\body_a_down.png"   -Target body_a -Pose down
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\body_a_up.png"     -Target body_a -Pose up
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\body_a_right.png"  -Target body_a -Pose right
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\body_a_idle.png"   -Target body_a -Pose idle
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\body_a_attack.png" -Target body_a -Pose attack
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\body_a_cast.png"   -Target body_a -Pose cast
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\body_a_hit.png"    -Target body_a -Pose hit
```

**Look at the raw PNG before converting:** one figure · centred · full length with white
margin on all four sides · nothing cropped · **bald, no hair, no hood, no cloak, no tunic, no
belt, no boots, no gloves — completely unclothed** · hands empty, nothing held ·
**arms clear of the torso with a small visible gap, level shoulders, head level, both feet flat on
one ground line, two readable fists** (they become the anchor pixels, §10.2) · **smooth
featureless anatomy** (no nipples, no genitalia, no body hair — reroll with the negative
strengthened if a seed adds them) · minimal neutral face, two dark eye pixels · no ground
shadow · no frame, no text · hard flat colour blocks (not a soft gradient).

### 3.5 Round 1 delivery checklist (self-check before handing over Body A)

- [ ] 13 files, names exactly as listed, PNG with transparent background
- [ ] every canvas exactly the size above (or a clearly stated integer multiple)
- [ ] **bald, unclothed, featureless**: no hair, no hood, no cloak, no tunic, no belt, no boots,
      no glove, no jewellery, no tattoo, no body hair
- [ ] **one material only** — the skin ramp of §3.1; no second hue anywhere in the 13 files
- [ ] 1 px ink outline #090b10 around the whole silhouette on every frame
- [ ] no anti-aliasing, no gradients, no blur, no baked checkerboard, no text
- [ ] top-left light: rim on upper-left edges, shade lower-right, ground shadow baked
      lower-right under the feet
- [ ] world frame 0 and frame 1 identical except the 1 px bob / leg stride
- [ ] at 100% zoom the sprite reads immediately as a bare mannequin — nothing worn, nothing held
- [ ] BASE BODY: no weapon, no shield, no breastplate, no pauldrons, no gorget, no emblem,
      no glow, no specks, no swing arc anywhere in the 13 files
- [ ] the weapon-hand fist centre sits on its §1.2 anchor pixel (+-1 px) in every
      frame; the off-hand fist sits on the off-hand anchor; frame 1 anchors are 1 px higher
- [ ] the torso is plain and smooth front and back (the outfit and the armour go on top)
- [ ] bust is the exact x3 crop of the down frame, not a redraw

## 4. ROUND 2 — BODY B, the female base mannequin (7 generations → 13 files)

Send this section only AFTER `body_a_down.png` is approved and the §1.2 anchor table is locked.
Same canvases, same file pattern and same rules as Round 1 — replace `body_a` with `body_b`:

```
  dir_body_b_down_0.png  dir_body_b_down_1.png     (48 x 60, facing the viewer)
  dir_body_b_up_0.png    dir_body_b_up_1.png       (48 x 60, back view)
  dir_body_b_right_0.png dir_body_b_right_1.png    (48 x 60, profile facing RIGHT)
  dir_body_b_left_0.png  dir_body_b_left_1.png     (= the two right files mirrored)
  body_b.png  body_b_attack.png  body_b_cast.png  body_b_hit.png  (66 x 78, REAR view)
  body_b_bust.png                                  (90 x 90 = the x3 crop of the down frame)
```

### 4.1 The subject — the female mannequin — the prompt block

Adult woman, slim athletic build, **smooth bald head**, **minimal neutral face** (two small
dark eye pixels, no brows), **smooth featureless mannequin anatomy**, unclothed, bare arms,
bare legs, bare feet, standing relaxed. Same rules as Body A: a smooth featureless chest (no
breast detail), no genitalia, no body hair, no muscle-definition lines, no jewellery, no
tattoos, and **nothing worn** — no hair, no hood, no cloak, no tunic, no belt, no boots.

**Same skin ramp as Body A** (§3.1: base `#d8b499` · light `#f2dcc4` · shade `#a98268` · deep
`#7d5f4a`, ink `#090b10`) — both mannequins use **one shared skin tone** (D113). The 13 files
carry no second material, exactly as Round 1.

**ONE SKELETON RULE (D113, locked by the accepted `body_a_down`):** Body B is authored
*against* the accepted Body A frames — same head centre and head size, same shoulder line,
same arm length, same hip height, same foot line (soles on y 56 world / y 72 battle, centre
x 24 / x 33), **both fist centres on the same §1.2 anchor pixels (±1 px)** and the same clear
chest rect. The silhouette may differ only inside the **wardrobe envelope** (shoulder width /
chest / hip ±2 px), because one shared outfit set must fit both bodies (§10.3).

**Method:** attach the accepted `dir_body_a_down_0.png` (then the accepted `dir_body_a_up_0.png`
for the rear poses) as the IP-Adapter / pose reference — `weight 0.45–0.55`, `start_at 0.35`,
`end_at 0.85` (§2.4) — and swap only the positive body line below. Reroll until the hips,
shoulders and both fists sit on the Body A skeleton.

### 4.2 ComfyUI prompts — Body B's 7 generations

**Body line (constant for all 7 poses):**

```
female base body, adult woman, slim athletic build, smooth bald head, minimal neutral face, two small dark eyes, pale skin, smooth featureless mannequin anatomy, unclothed, bare arms, bare legs, bare feet, relaxed standing pose
```

**Pose tails** — identical to §3.4 (rows 1–7), saved as `body_b_down.png` · `body_b_up.png` ·
`body_b_right.png` · `body_b_idle.png` · `body_b_attack.png` · `body_b_cast.png` ·
`body_b_hit.png`. Same view rule (§2.2.1) and the same §2.3 mannequin negative add.

**Commands** — the §3.4 block with `body_b` as both the file name and the `-Target`
(⚠ `-Target body_b` lands with the same tooling session, §11.4 gap 8):

```
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\body_b_<pose>.png" -Target body_b -Pose <pose>
```

Poses: `down` · `up` · `right` · `idle` · `attack` · `cast` · `hit`

### 4.3 Round 2 checklist (Body B)

The §3.5 checklist applies word for word with `body_b` names, **plus**:

- [ ] the skeleton matches the accepted Body A frame: head centre, shoulder line, arm length,
      foot line and both fist centres on the §1.2 anchors (±1 px)
- [ ] the silhouette differs only inside the wardrobe envelope (±2 px) — one outfit fits both
- [ ] the same skin ramp as Body A — the two bodies read as one mannequin pair

## 4A. ROUND 1.5 — BUST PORTRAITS (8 busts — planned, 2026-12-18 inbox)

> ⏸ **PAUSED under D121** — 2D on hold; busts themselves **stay 2D** (D132) and are not counted in the 89-file total (§12).

**Sheet:** `90x90` PNG-32 with alpha, plain pure white background removed, head-and-shoulders
framing. Paste the **§2.2 style prefix** with `full body` swapped for `head and shoulders portrait,
close-up bust`, plus the **§2.3 core negative** and `full body, legs, hands, weapon, frame, border`.
8 files, 8 generations — the Astrid reroll of the 3M / 3F roster (`GENERAL_BIBLE.md` §4.1) plus
the 7 named NPCs of `GENERAL_BIBLE.md` §4.2.

| File | Who | Why |
|---|---|---|
| `hero_bram_bust.png` | **Astrid** (`bram`, Female, Spear) | slot 6 reroll — `bram` flips `baseBody` `"a"` → `"b"` |
| `npc_sera_bust.png` | Sera of the Scales | Elcid provisioner (Shop) |
| `npc_virgil_bust.png` | Virgil the Unlit | Watchtower Warden (Task Board) |
| `npc_cassia_bust.png` | Sister Cassia | Covenant Choir (Runecrafting) |
| `npc_tubal_bust.png` | Master Tubal | Ashbound Foundry (Smithing, ballistics) |
| `npc_yael_bust.png` | Yael of the Briar | Verdant Canopy Keepers (Beast Mastery, Farming) |
| `npc_paracels_bust.png` | Paracels | Apothecary Cellar (Alchemy) |
| `npc_jonah_bust.png` | Old Jonah | Misty Pier (Fishing, Cooking) |

### 4A.1 ComfyUI prompts

- **`hero_bram_bust.png`** (Astrid): `weathered fifty-year-old female wall-guard veteran, sharp scarred jawline, steely greying tied-back hair, grim stern expression, dark oxblood cloak pinned at collar over forged iron gorget and pauldrons, front three-quarter bust portrait facing slightly left`
- **`npc_sera_bust.png`** (Sera of the Scales): `sharp-eyed middle-aged female merchant in dark brown wool vest over soot-stained linen shirt, tiny brass balance-scale clasp pinning an ash-grey shawl, tied dark hair, guarded calculating expression, bust portrait`
- **`npc_virgil_bust.png`** (Virgil the Unlit): `gaunt veteran male warden in heavy dark slate wool coat, neat greying beard, hollow tired eyes, tarnished cold brass lantern collar-clasp on shoulder, stern stoic expression, bust portrait`
- **`npc_cassia_bust.png`** (Sister Cassia): `austere pale middle-aged choir nun in black high-collared liturgical habit and dark plum veil, silver geometric crystal pin at throat, severe cold unblinking stare, bust portrait`
- **`npc_tubal_bust.png`** (Master Tubal): `broad-shouldered soot-smudged master smith, heavy leather apron straps over blued steel gorget, pushed-up brass welding goggles resting on scarred brow, cropped dark beard, gruff shrewd expression, bust portrait`
- **`npc_yael_bust.png`** (Yael of the Briar): `weather-beaten wildgrove herbalist woman in deep moss-green hooded mantle stitched with dried grey briar twigs, silver streak in dark braided hair, sharp watchful eyes, bust portrait`
- **`npc_paracels_bust.png`** (Paracels): `hunched disgraced apothecary in stained dark charcoal coat, one milky-white scarred blind left eye and one intense dark right eye, thin pale hair, high-collared linen wrap covering mouth, bust portrait`
- **`npc_jonah_bust.png`** (Old Jonah): `grizzled half-deaf old fisherman in dark salt-crusted oilskin rain hood, thick weathered grey beard, squinted crow-footed eyes, dry gallows-humour smirk, bust portrait`

### 4A.2 Checklist

- [ ] `90 x 90`, PNG-32 with alpha, head-and-shoulders framing (no legs, hands, weapon, frame)
- [ ] Astrid's bust matches the **female** body read (`baseBody` `"b"`) and the oxblood cloak / iron gorget of `hero_bram_bust.png`
- [ ] the 7 NPC busts match their §4.2 roles and the 3-light gothic palette (`#090b10` outline on the outer silhouette only)

## 5. ROUND 3 — MONSTERS (6 species)

### 5.1 The six species — canvases, files, prompt blocks and checklist

The monsters are the ENEMY side of the battle screen (top-right), so they face **3/4 front-left (south-west, looking down-left toward the heroes)**.
The catchable ones can also join the party as the 5th unit — the hero side sees them from
behind (an optional back view, listed below). **Consistency rule:** always generate `idle` first
as the base default creature, then feed that approved `idle` image into **IP-Adapter** (`style transfer`,
`weight 0.65`, `start_at 0.25` for `attack`; `weight 0.55`, `start_at 0.35` for `back`) so the monster
never transforms into a different creature across poses. Same rules as the heroes: 1 px ink outline
#090b10 around the silhouette (never around the cast shadow), 4 stepped tones per material,
ONE light source top-left ~45°, baked ground shadow to the lower-right under the art,
transparent background. No arena, no ground plane, no spell effect baked in.

#### CANVAS SIZES
  battle : 84 x 90    every species except the boss
  boss   : 102 x 108  the Hollow Sovereign only
  roam   : 48 x 51    the small overworld / instance sprite (42 x 45 art in a 3 px pad)
Placement inside the canvas: the creature is centred on x = 42 (84-wide) or x = 51 (102-wide),
its base / feet rest on y = 84 (84x90) or y = 100 (102x108); the baked ground shadow lies
just under and to the right of the base, so leave 4-6 px of room on the right and bottom.

FILES PER SPECIES (spriteKey = enemy_slime, enemy_goblin, enemy_drake, enemy_golem,
enemy_sinistral, mon_wayay) — keep these EXACT names, they are the game's override keys:
  enemy_slime.png             idle   (battle canvas)
  enemy_slime_attack.png      attack (the lunge goes forward-LEFT, toward the heroes)
  enemy_slime_cast.png        optional: casting pose
  enemy_slime_hit.png         optional: recoil pose
  dir_enemy_slime_down_0.png  the roam sprite — ONE frame, facing the camera. The game
                              mirrors it for left/right, darkens it for "up" and bobs it
                              for frame 1, so those four files are NOT needed.
BACK VIEWS (optional, only for the heroes' companion unit — the 3 catchable species
  and the starter):
  enemy_slime_back.png        rear view, idle   (+ enemy_slime_back_attack.png if you like)
  mon_wayay_back.png          rear view, idle
  The boss and the Ossuary Behemoth never join the party — no back views.

----- BLIGHTED CARRION — spriteKey enemy_slime — 84 x 90 — CATCHABLE -----
A writhing corpse-ooze: a low gooey mound with a protruding ribcage wrapping both flanks,
an embedded cracked human skull weeping rot tears, one big reaching skeletal claw (near,
left) and one smaller far claw (right), glowing plague pustules. This is the reference
creature of the style sheet — check docs/samples/e29-style-sample.html band 10.
  goo       deep #253022  mid #3b4a2f  wet highlight #55683d  glint #6f8a50 / #8aa862
            crevices #1a2218  #1d261a
  bone      mid #bfb397  highlight #e6dec8  shade #7b715c  far side #5c5443
  eyes      hollow ink sockets, necrotic glow #a3e635, core #d9f99d
  pustules  #65a30d with a #4d7c0f shade ring and a #d9f99d core
  attack: the skull and the near claw lunge toward the heroes (skull forward, claw raised).

----- SKELETAL REVENANT — spriteKey enemy_goblin — 84 x 90 — CATCHABLE -----
A hunched bone soldier in rusted iron and tattered burial rags, wielding a huge notched,
blood-stained iron cleaver. Bony legs with rusted greaves, a ragged shroud hanging behind
the torso, an exposed spine and a 4-bar ribcage, a spiked iron pauldron on the right
shoulder, a grinning skull with a snarling jaw, a bony sword arm on the left.
  bone      same ramp as the Carrion (#bfb397 / #e6dec8 / #7b715c / #5c5443)
  rags      #2a2326   lit fold #3d3035
  rusted iron  pauldron #4a3f3a  spike #8a7568  greaves #2c2a29
  cleaver   idle blade #7b8490  attack blade #8a94a0  blood notch #7f1d1d
  eyes      two pale ember pinpricks #f59e0b inside hollow ink sockets
  attack: the cleaver lifted high and swung across, the hunch dropping ~3 px.

----- BLIGHTWING WRAITH — spriteKey enemy_drake — 84 x 90 — CATCHABLE -----
A gaunt skeletal wyvern that died mid-flight: two tattered bat-bone wings, a serpentine
spine and 4-bar ribcage, a whipping skeletal tail, an elongated horned drake skull, a
2 px storm crackle on the wing membranes.
  wing membrane #232638   wing struts bone mid   spine #1b1e2b   tail bone shade #7b715c
  skull bone highlight #e6dec8   eyes #38bdf8   mouth spark #7dd3fc
  lightning veins #a5f3fc — 2x2 px specks / 2-3 px zigzag lines only, never a glow
  attack: the wings sweep back and up (~6 px higher), the skull snaps forward, a small
  #7dd3fc arc between the horns (1-2 px wide).

----- OSSUARY BEHEMOTH — spriteKey enemy_golem — 84 x 90 — NOT catchable -----
A towering stitched-bone-and-frost-iron colossus — a crypt's worth of bones in one frame.
Wide, heavy, slow: massive iron-and-bone legs, a hunched ribcage torso with a caged stolen
frost-soul core behind bone rib bars, jagged ice-bone shoulders, a horned skull-helm sunken
between them, colossal chained fists. "It does not pursue; it simply arrives."
  iron legs / torso  #3b4757  /  #25303f    knee bones #7b715c
  cage cavity #0c1929   frost-soul core #0284c7 -> #7dd3fc -> core spark #f1f5f9
  rib bars bone mid #bfb397   skull-helm bone highlight #e6dec8   eyes #38bdf8
  fists #4b5a6e with bone knuckles #bfb397
  attack: the left fist slams forward-left, the core flares one step brighter.

----- HOLLOW SOVEREIGN — spriteKey enemy_sinistral — BOSS 102 x 108 — NOT catchable -----
The final boss: a crowned dread-lich in blackened gothic plate under a ragged crimson
mantle, cathedral-spire pauldrons, a hollow crowned helm with a pitch face void and two
burning eyes, a rib-cuirass over a glowing cursed core heart, and a colossal notched
cursed greatsword. "It wears the Peak's silence like a mantle."
  mantle            deep #290c14   inner #4c111e
  gothic plate      #1e2430   cuirass cavity #0f131a   rib bars #64748b (top rib brass #c9a25e)
  cursed core heart #991b1b -> #f97316 -> #fef08a   (3 stepped rings, 6x6 px at most)
  pauldrons         #333c4d with brass #c9a25e ridges
  dread-helm        #272f3d   face void #050608   burning eyes #ef4444 with #fef08a pinpricks
  greatsword        idle blade #64748b   attack blade #94a3b8   blood #b91c1c / #ef4444
                    guard brass #c9a25e
  halo: three pale miniature skulls (bone highlight) orbit behind the shoulders on a
  ring of single brass pixels (#c9a25e at ~70 % alpha) — a DOTTED pixel ring, never a
  stroked arc, never a soft glow.
  attack: the greatsword sweeps across, the helm lifts ~4 px, the halo skulls rise with it.

----- WAYAY — spriteKey mon_wayay — 84 x 90 — the starter companion (never an enemy) -----
A floating blue spirit caught between the world as it appears and the world as it is: a
water-blob body with a drifting tail wisp, a droplet crest, a violet phantom core glowing
through the belly, two big ink eyes. "Blows that should land sometimes find nothing at all."
  body #38bdf8   shade #0284c7   belly #7dd3fc   highlight #bae6fd
  tail wisp #1d4ed8 / #3b82f6   crest droplet #e0f2fe
  phantom core #c084fc -> #e9d5ff -> #f1f5f9 (no pure white)
  eyes: ink sockets, pupils #a5f3fc (idle) / #f0abfc (attack)
  aura: a 1-2 px violet rim (#a78bfa at ~30 % alpha) hugging the top-left of the blob —
  no radial glow, no blur, no halo disc.
  attack: a needle of water (#bae6fd, #e0f2fe) stabs toward the heroes;
  cast: violet specks (#c084fc, 1-2 px) above the crest.
  BACK view (hero-side companion view): a ridge down the back, side fins (#1e40af), the
  core glowing through, a curled back-of-crest fin (#60a5fa).

ROUND 3 CHECKLIST (per species)
- [ ] battle canvas 84 x 90 (boss 102 x 108), roam canvas 48 x 51, exact file names
- [ ] creature FRONT-FACING and centred on x = 42 / 51, base on y = 84 / 100
- [ ] idle and attack are the SAME creature, same palette, same footprint
- [ ] top-left light: lit crown / left flank, right flank + belly in shade, AO crevices
- [ ] ground shadow baked to the lower-right, flat alpha, under the ink outline
- [ ] palette only from that species' block; no glow, no spell effect, no arena

### 5.2 ComfyUI prompts — monsters

Unlike heroes, monsters **keep** their weapons and limbs — the converter keeps the whole
silhouette. Full positive = `§2.2 prefix` + `, ` + the prompt below. Save as
`<target>_idle.png` and `<target>_attack.png`.

Note the output names: `-Pose idle` writes `assets/sprites/monsters/<target>.png` **plus**
the 48×51 roam `dir_<target>_down_0.png`; `-Pose attack` writes
`monsters/<target>_attack.png`; `-Pose back` writes `monsters/<target>_back.png`.
The `_back` generation is a BACK pose — apply the §2.2.1 BACK view lead + view negative
(it is the party-side view, seen from behind like the hero battle sprites).

#### 5.2.1 `enemy_slime` — Blighted Carrion

```
sickly olive-green corpse-ooze mound, protruding bone ribcage, cracked human skull, one huge skeletal claw reaching forward on the left, a smaller skeletal claw on the right, glowing acid-green plague pustules, bone white highlights, front view facing the viewer
```

```
sickly olive-green corpse-ooze mound leaning forward, cracked skull and huge left skeletal claw lunging toward the upper left, brighter acid-green pustules, bone white ribs, front view
```

#### 5.2.2 `enemy_goblin` — Skeletal Revenant

```
hunched skeletal revenant soldier, exposed spine and ribcage, grinning skull with ember-orange eye pinpricks, tattered dark burial rags, rusted spiked iron pauldron on the right shoulder, bony sword arm on the left holding a huge notched rusted iron cleaver, front view facing the viewer
```

```
hunched skeletal revenant soldier swinging a huge notched rusted iron cleaver high overhead toward the upper left, torso hunched low, ribcage and spine exposed, ember-orange eye pinpricks, rags whipping
```

#### 5.2.3 `enemy_drake` — Blightwing Wraith

```
gaunt skeletal wyvern hovering, two tattered bat-bone wings spread wide, serpentine spine and ribcage, long whipping skeletal tail, elongated horned drake skull, ice-blue eyes, faint cyan lightning veins across the wing membranes, front view facing the viewer
```

```
gaunt skeletal wyvern diving forward, wings swept back and up, horned drake skull snapping forward, ice-blue eyes, a small cyan lightning arc between the horns, tail whipping
```

#### 5.2.4 `enemy_golem` — Ossuary Behemoth

```
towering stitched-bone and frost-iron colossus, massive iron and bone legs, hunched ribcage torso with a glowing frost-blue soul core caged behind bone bars, jagged ice-bone shoulders, horned skull helmet sunk between the shoulders, colossal chained fists hanging at its sides, front view facing the viewer
```

```
towering stitched-bone and frost-iron colossus slamming its left chained fist forward toward the lower left, frost-blue soul core flaring bright, horned skull helmet lowered, ice-bone shoulders hunched
```

#### 5.2.5 `enemy_sinistral` — Hollow Sovereign (boss, generate at **768×768**)

```
crowned dread-lich in blackened gothic plate under a ragged crimson mantle, cathedral-spire pauldrons, hollow crowned helmet with a pitch-black face void and two burning red eyes, ribbed cuirass over a glowing crimson core heart, colossal notched cursed greatsword held point-down, three pale miniature skulls orbiting behind the shoulders on a dotted brass ring, front view facing the viewer
```

```
crowned dread-lich swinging a colossal notched cursed greatsword in a wide arc across the left side, crimson mantle flaring, burning red eyes, glowing crimson core heart, pale miniature skulls trailing behind the shoulders
```

#### 5.2.6 `mon_wayay` — Wayay

```
floating round blue water-blob spirit, drifting tail wisp below, droplet crest on top, violet core glowing through the belly, two big dark ink eyes, thin violet rim light along the top left edge of the blob, front view facing the viewer
```

```
floating blue water-blob spirit thrusting a needle-thin spear of water toward the lower left, violet core glowing through the belly, big dark ink eyes, droplet crest, tail wisp trailing
```

**Optional extras (same character line, new tail):**

| Pose | Tail |
|---|---|
| `cast` | `both arms or claws raised, violet-blue energy gathering in the air above the head` |
| `hit` | `recoil, body leaning back, limbs flung wide, lighter core` |
| `back` | `seen from behind, back view, the same silhouette, plain back of the head and torso` |

**Commands (6 targets × 2 poses = 12):**

```
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\enemy_slime_idle.png"      -Target enemy_slime      -Pose idle
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\enemy_slime_attack.png"    -Target enemy_slime      -Pose attack
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\enemy_goblin_idle.png"     -Target enemy_goblin     -Pose idle
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\enemy_goblin_attack.png"   -Target enemy_goblin     -Pose attack
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\enemy_drake_idle.png"      -Target enemy_drake      -Pose idle
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\enemy_drake_attack.png"    -Target enemy_drake      -Pose attack
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\enemy_golem_idle.png"      -Target enemy_golem      -Pose idle
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\enemy_golem_attack.png"    -Target enemy_golem      -Pose attack
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\enemy_sinistral_idle.png"  -Target enemy_sinistral  -Pose idle
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\enemy_sinistral_attack.png" -Target enemy_sinistral -Pose attack
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\mon_wayay_idle.png"        -Target mon_wayay        -Pose idle
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\mon_wayay_attack.png"      -Target mon_wayay        -Pose attack
```

**Look at the raw PNG before converting:** the whole creature inside the frame with white
margin · wings, tail and claws not cut off at an edge · no arena, no ground plane, no
spell effect, no aura · no text, no frame · flat colour blocks.

---

## 5A. ROUND 3.2 — THE 12 PLANNED MONSTERS (planned cutouts, 2026-12-18 inbox)

> ⏸ **PAUSED under D121** — 2D on hold. These 12 species are the `GENERAL_BIBLE.md` §5.7 matrix
> additions and ship as **D129 cutout billboards** (camera-facing quad, D139) until each has a
> D140 Blender mesh. Not counted in the 89-file total (§12).

**Sheet:** 24 cutouts (idle + attack per species) + 4 `-Pose back` passes for the catchable
species = **28 files**. Paste the **§2.2 style prefix** before every prompt and the **§2.3 Round 3
negatives** after. Catchable species (`enemy_thornback`, `enemy_croaker`, `enemy_gargoyle`,
`enemy_cerberus`) also take a `-Pose back` pass using the **§2.2.1 BACK leads and view
negatives**. `enemy_seraph` is the boss: generate at **`768x768`**.

| Species | File stem | Catchable | Biome / element |
|---|---|---|---|
| Thornback Stalker | `enemy_thornback` | yes (+back) | *Selva Oscura* / Earth |
| Mire Croaker | `enemy_croaker` | yes (+back) | *Selva Oscura* / Water-Blight |
| Weeping Sapling | `enemy_sapling` | — | *Selva Oscura* / Earth-Blight |
| Crystal Crawler | `enemy_crawler` | — | Quarry Vein Mimic / Earth-Phantom |
| Unlit Sentinel | `enemy_sentinel` | — | Lantern Shade / Phantom-Blight |
| Cinder Gargoyle | `enemy_gargoyle` | yes (+back) | Catacombs / Earth-Fire |
| Foundry Strider | `enemy_strider` | — | Brass Automaton / Ballistic-Fire |
| Ashbound Fusilier | `enemy_fusilier` | — | Foundry Rifleman / Ballistic |
| Slag Behemoth | `enemy_slag` | — | Foundry Heavy / Fire-Earth |
| Pale Boatman | `enemy_boatman` | — | Sheol Mini-Boss / Water-Phantom |
| Ashbound Cerberus | `enemy_cerberus` | yes, rare (+back) | Sheol / Fire-Ballistic |
| Seraph of Ash | `enemy_seraph` | — (`768x768`) | Sheol Boss / Blight-Fire |

### 5A.1 ComfyUI prompts — idle + attack

- **`enemy_thornback`** (Thornback Stalker — catchable, *Selva Oscura* / Earth)
  - idle: `gaunt four-legged forest hound fused with twisted blackthorn bark and pale bone horns, thorny ridge down the spine, moss-dark hide, narrow glowing amber eyes, crouched stalking stance, front view facing the viewer`
  - attack: `thorny hound creature lunging forward toward the lower left, jagged blackthorn jaws wide, pale horn lowered, dry briar splinters flaring from the back`

- **`enemy_croaker`** (Mire Croaker — catchable, *Selva Oscura* / Water-Blight)
  - idle: `bloated corpse-pale swamp toad-beast, translucent throat sac glowing faint toxic violet, sunken dark eye sockets, webbed clawed forelegs dripping dark mire water, crouched front view facing the viewer`
  - attack: `bloated pale swamp toad-beast snapping a long barbed violet-tipped tongue toward the lower left, throat sac puffed wide, clawed forelegs braced low`

- **`enemy_sapling`** (Weeping Sapling — *Selva Oscura* / Earth-Blight)
  - idle: `twisted ash-bark humanoid treant sapling, hollow split trunk revealing pale blue sinistral crystal sap inside the chest, drooping ragged peat leaves, root-claw feet, asymmetrical gnarled arms hanging uneven, front view facing the viewer`
  - attack: `twisted ash-bark treant whipping a long knotted branch arm toward the lower left, pale blue crystal chest slit flaring bright, roots bracing`

- **`enemy_crawler`** (Crystal Crawler — Quarry Vein Mimic / Earth-Phantom)
  - idle: `multi-jointed pale crab-like bone horror bursting out of a dark copper ore boulder, six uneven spider-thin iron legs, glowing cyan sinistral crystal clusters jutting through cracked stone carapace, front view facing the viewer`
  - attack: `multi-jointed crystal ore spider rearing up on jagged stone legs, twin ragged mineral pincers snapping toward the lower left, glowing cyan crystal spines flared`

- **`enemy_sentinel`** (Unlit Sentinel — Lantern Shade / Phantom-Blight)
  - idle: `tall faceless hooded warden shade in tattered storm-slate cloak, hollow ribcage visible inside open coat, clutching a cold dead blackened brass streetlamp held forward in one bony hand, faint grey mist swirling around ragged hem, front view facing the viewer`
  - attack: `tall hollow warden shade sweeping a blackened brass lantern down toward the lower left like a mace, torn slate cloak billowing upward, cold pale blue flame slit inside the glass`

- **`enemy_gargoyle`** (Cinder Gargoyle — catchable, Catacombs / Earth-Fire)
  - idle: `stocky weathered basalt stone gargoyle, jagged stubby bat wings folded tight, horned slate skull, ember-orange furnace glow radiating between cracked chest plates, heavy clawed feet planted, front view facing the viewer`
  - attack: `weathered stone gargoyle diving forward with jagged basalt wings flared, heavy ember-cracked fist smashing toward the lower left, glowing orange jaws open`

- **`enemy_strider`** (Foundry Strider — Brass Automaton / Ballistic-Fire)
  - idle: `heavy riveted brass-and-blued-steel walking boiler automaton, smoky glass furnace viewport in the torso, twin stubby iron cannon arms, brass chimney stack on one shoulder, stumpy mechanical tripod legs, front view facing the viewer`
  - attack: `riveted brass boiler automaton bracing forward, raised right iron barrel firing a small orange-white muzzle spark toward the lower left, furnace chest vents glowing hot`

- **`enemy_fusilier`** (Ashbound Fusilier — Foundry Rifleman / Ballistic)
  - idle: `hunched soot-stained industrial soldier in dark grey oilskin coat, brass-rimmed respirator mask with dull glass lenses, iron shoulder plate, holding a heavy dark-wood bolt-action carbine across the chest, front view facing the viewer`
  - attack: `soot-stained masked rifleman leaning into a braced stance aiming a long dark-wood carbine toward the lower left, faint pale smoke puff from the barrel tip`

- **`enemy_slag`** (Slag Behemoth — Foundry Heavy / Fire-Earth)
  - idle: `hulking broad-shouldered iron smelting-crucible golem, molten ember-orange slag sloshing inside an open cast-iron crown skull, thick riveted armor slabs, dragging a massive rusted sledge hammer, front view facing the viewer`
  - attack: `hulking cast-iron crucible golem slamming a massive rusted iron hammer overhead toward the lower left, bright orange molten slag spilling over the cracked crown rim`

- **`enemy_boatman`** (Pale Boatman — Sheol Mini-Boss / Water-Phantom)
  - idle: `tall gaunt skeletal ferryman wrapped in wet soaked dark funerary linen, sunken pale face under a broad brimmed reed hat, leaning on a long dark iron punt-pole wrapped in copper dog-tags, cold river-blue mist around knees, front view facing the viewer`
  - attack: `gaunt shrouded ferryman thrusting a long dark iron punt-pole diagonally toward the lower left, wet linen sleeves trailing, cold pale river-blue lantern glare around the tip`

- **`enemy_cerberus`** (Ashbound Cerberus — rare catchable, Sheol / Fire-Ballistic)
  - idle: `three-headed gaunt charcoal-furred foundry war-hound wearing a heavy riveted brass triple-collar, iron boiler core glowing orange behind scarred ribs, three scarred snouts snarling in uneven heights, front view facing the viewer`
  - attack: `three-headed brass-collared iron war-hound lunging toward the lower left, three charred jaws snapping with cinder sparks inside the throats, heavy spiked collar gleaming`

- **`enemy_seraph`** (Seraph of Ash — Sheol Boss, **`768x768`**, Blight-Fire)
  - idle: `colossal weeping fallen angel statue-creature, six asymmetrical ash-grey feathered wings riddled with black rot holes, blindfolded pale marble skull weeping dark ember tears, shattered brass halo rings floating behind shoulders, cracked iron censer hanging from chained arms, front view facing the viewer`
  - attack: `colossal six-winged ash seraph sweeping chained iron censer and blindfolded marble face forward toward the lower left, blackened wing feathers flaring, dark crimson ash burst around the broken halo rings`

### 5A.2 Back poses & checklist

- **`-Pose back`** (×4 — `enemy_thornback`, `enemy_croaker`, `enemy_gargoyle`, `enemy_cerberus`): re-run the **idle** prompt with the **§2.2.1 BACK leads** and view negatives so the catchable species read from behind in the 3D scene (D129 cutout / caught-companion back view). `enemy_seraph` stays **`768x768`** (boss canvas), the rest follow the §2.5 monster canvas.
- [ ] 24 cutouts (idle + attack) + 4 back poses = **28 files**, names exactly `enemy_<species>_<pose>.png`
- [ ] `enemy_seraph` at `768x768`; catchables carry the back pass
- [ ] palette per species from the `GENERAL_BIBLE.md` §5.7 elements (cyan/violet only on Sinistral Crystal, ember orange only on Foundry / fire)

## 6. ROUND 4 — INSTANCE ENTRANCES (3 gates + 3 exit tiles = 9 files)

### 6.1 The three gates and the three exit tiles

The overworld shows three landmark GATES — the portals into the instance maps — and every
instance map has one 60 x 60 EXIT tile set into the ground. A gate is blitted at a FIXED
anchor, so canvas size and anchor pixel are part of the contract: the game pins (ax, ay) to
the portal's ground point on the map and scales the sprite so today's footprint stays.

CANVAS + ANCHOR (ax, ay = the pixel inside the sprite that lands on the portal ground point)
  gate V  Elcid Village     100 x 96    anchor (50, 68)   art starts at row 4
  gate G  Whispering Woods  104 x 88    anchor (52, 62)   art starts at row 4
  gate D  Sinistral Peak    104 x 80    anchor (52, 56)   art starts at row 5
  exit tile                  60 x 60    full-bleed opaque ground tile (no transparency)
Frames: TWO per gate (0 and 1) — the SAME drawing; only the warm lights step one tone
brighter in frame 1 (the game alternates them for the flicker). One frame per exit tile is
enough (frame 1 = the same tile with its glow one tone brighter, optional).
Ground shadow: a flat dark ellipse rgba(6, 9, 13, ~0.5) under the art, drawn under the ink
outline, at  V: centre (50, 86) rx 44 ry 9 · G: centre (52, 69) rx 50 ry 15 · D: centre (52, 63) rx 48 ry 13.
LIVE MOTION IS NOT BAKED: the game animates it at these anchors, so keep those spots of the
art clean (a chimney top, an open pocket of air, an empty bowl):
  V: chimney smoke rises from (57, 10)  — chimney top at about x 50-56, rows 12-25
  G: two wisps drift at (28, 53) and (75, 48) — open air inside the arch / under the canopy
  D: flames sit in the twin brazier bowls at (24, 50) and (80, 50) — bowls at rows 50-59

#### FILES
  gate_village_0.png   gate_village_1.png     (V — Elcid Village)
  gate_woods_0.png     gate_woods_1.png       (G — Whispering Woods)
  gate_peak_0.png      gate_peak_1.png        (D — Sinistral Peak)
  exit_village_0.png   exit_woods_0.png   exit_dungeon_0.png   (60 x 60 ground tiles)

----- V — ELCID VILLAGE — 100 x 96, anchor (50, 68) -----
A steep-roofed gothic hamlet behind a crenellated wall. Three cottages: one tall spired
house at the back (ridge around row 19, walls ~24 px, steep slate roof ~22 px) and two
smaller cottages in front at the left and right. Roof slate rows #2f3e54 / #232e40, a
shingle row every 3rd row, the right flap in shade (rgba(8,11,16,0.30)); eave shadow
#1b222d. Wall #4d5561 lit on the left, right third #363d47, 2 px lit edge #5b6470; oak
beams #2a211c / #221b17; stone plinth #2c333e with a lit stub #3b4450.
Warm leaded windows (two per house, ~4x5 px): frame #1a1f28, glass #fbbf24 in frame 0
-> #fcd34d in frame 1, 2 px top highlight #fde68a -> #fef3c7, a 1 px dark mullion #3a2b12.
Chimney at x 50-56, rows 12-25: #3a424e with a lit edge #48525f and a cap #4e5967 (the
smoke is the live overlay). A brass peak cap #c9a25e with a #e7c87f glint sits over the
tall ridge (~rows 4-7). Arched door #120e0b / #2b1d16 on the left cottage.
A crenellated perimeter wall across the front (~rows 65-76): #363f4d, top lit #4a5462,
base #222a35, merlons every 12 px, a few hard stone flecks. Set into it, centred on the
anchor: an iron gate arch — opening #0f141c, 4 vertical bars #3f4756, a small lintel
crest #5b6675. Two gatepost lanterns at x 37 and x 63 (~rows 59-66): housing #1b2230,
lamp #fbbf24 (frame 0) -> #fcd34d (frame 1), core #fde68a -> #fef3c7; their halo is a
HARD-EDGED flat disc of alpha (~15 %), max 7 px radius — no radial gradient.

----- G — WHISPERING WOODS — 104 x 88, anchor (52, 62) -----
An overgrown mossy gothic arch under gnarled oaks. Two trunks behind the canopy at about
x 22 and x 75 (rows 38-68): #2b2119 with a #3a2c20 lit edge, roots flaring at the base
(~rows 65-68). Canopy: three overlapping clumps centred around (25, 38), (79, 38) and the
crown at (52, 26) — deep #152219, mid #1e3327 nudged 4 px down, lit #2c4637 on the upper-
left of each clump, then hard 1-2 px leaf flecks #3d5c48 (light) and #16241a (deep).
The arch: outer radius 20 px, a semicircular head springing at row 43, legs down to row 68
— stone #525e66 with a lit left edge #66737c and shaded right #39434b, course ticks every
8 rows (#3c464e left leg, #39434b right leg), moss flecks #3f5a45. Dark passage inside: an
11 px radius opening #0e1b22, a floor shadow #0a1218 at the bottom, right jamb inner edge
#1b2830. Hanging vines from the arch head at x -18, -8, +8, +17 from the anchor: #2e4a36
with #3f5f45 tops, 11-19 px long. The two wisps (live) drift in the open air of the arch.

----- D — SINISTRAL PEAK — 104 x 80, anchor (52, 56) -----
A crypt gate carved into the obsidian cliffside. Obsidian massif filling the canvas from
row 5 to row 62: a stepped, slightly sinuous silhouette that is ~36 px wide at the very
top and opens to the full width at the base — body rows alternate #262d38 / #2c3542 every
9 rows, lit left facet #3a4453 (3 px), shaded right #1a2029 (3 px), a horizontal crack
line #1f2630 every 17 rows, sparse flecks #333d4b.
Carved gothic facade rising to a gable apex at (52, 11), shoulders 24 px half-width from
row 32 down: wall #4a5361 / #444d5a alternating every 7 rows with strata lines #39424e,
lit left edge #5c6776, shade right #333c48, flecks #5c6776. Gable finial — the very top
of the art, rows 5-11: a 3 px column #5c6776 with a 5 px cap #6b7887.
Pointed-arch gate centred on the anchor: rim #2b333d (1 px), opening pitch #080a0f,
keystone #6b7887 / #8a98a6 just above the arch, an iron portcullis of 4 bars #3f4756
with a crossbar #39424e (top edge #4b5563).
Twin ritual braziers at x 24 and x 80: tapered bowls rows 50-59 (#465162 rim, #2c3340
body, #3d4959 lit left edge) on two legs #20262f at rows 60-63. The FLAMES are live
overlays — leave the bowls empty.

----- EXIT TILES — 60 x 60 each, full-bleed opaque ground tiles -----
  exit_village_0.png  —  a cobblestone lane with a brass portal arch
  exit_woods_0.png    —  a mossy forest floor with a cyan portal arch
  exit_dungeon_0.png  —  moonlit flagstones with an open flight of exit stairs
The cobble / moss / flagstone pattern fills the whole 60 x 60 tile edge to edge (the tile
sits in the ground atlas and must line up with the map's own floor tile), and the entrance
marker sits in the middle with its base on the tile's lower third.
  exit_village_0.png: base #2b333d; offset cobble courses (12 px stones, odd rows shifted
  6 px) in #4c5b6e / #3d4a5c / #333f4f with a 2 px top-left highlight
  rgba(155,182,210,0.18). Centred at (30, 28): a brass-and-stone arch — lintel 27x6
  (#20262f with a 2 px brass #d4a856 top edge), two 4 px posts (#242b35, brass caps
  #d4a856, a 1 px brass sheen on the left post), a glowing doorway 14x21 (core #fde68a ->
  #ffffff in frame 1; use #f1f5f9), a pitch threshold #12161d under the posts and a
  33x3 step slab #2c333e with a 1 px brass line (~60 % alpha).
  exit_woods_0.png: base #22301f, ~26 hard 4x2 moss patches #2b3d29 / #19241a, a mossy
  slate path of 11x10 tiles every 14 px (#3a4a3f / #33413a with rgba(126,168,130,0.18)
  top-left glints), then the same arch marker re-coloured cold: lintel/posts #20262f /
  #242b35, metal #6fb3c9, glow #7dd3fc, core #bae6fd.
  exit_dungeon_0.png: base #252d39, 12 px flagstones #2b3441 / #262f3b with
  rgba(130,152,178,0.14) top-left glints; four moonlit steps going up the tile (48 px
  wide slabs every 13 px from row 9: #4b5563 / #3b4454 alternating, 2 px top edge #64748b,
  8 px shaded right end #2c3542, a 4x6 glint on the left end #64748b -> #93c5fd in
  frame 1), a baseline shadow bar #151a22 at row 58 and a flat moonlit blue haze
  (#93c5fd at 10-16 % alpha) over the stairs; top edge #7d9cc4 -> #bfdbfe in frame 1.
  No brass here — the dungeon exit is cold blue.

#### ROUND 4 CHECKLIST
- [ ] canvases 100x96 / 104x88 / 104x80 and 60x60, exact file names
- [ ] the portal opening's ground point sits exactly on the anchor (ax, ay) of that gate
- [ ] gate frame 1 = frame 0 with the warm lights one tone brighter, nothing else moved
- [ ] the live-overlay spots (chimney top, wisp air, brazier bowls) are left clear
- [ ] a gate has a transparent background around the art; an exit tile is fully opaque
- [ ] 1 px ink outline around the outer silhouette (buildings, arches, trunks, canopy)
- [ ] top-left light on every roof / wall / stone; ground shadow baked under the art

### 6.2 ComfyUI prompts — gates and exit tiles

> **Convert:** `-Pose gate` for the three gates (writes frame 0 + frame 1) and `-Pose exit` for the three exit tiles — see §11.1.

Round 4 prefix tail: `single building isolated on plain pure white background` (sky and ground
plane are in this round's negative add, §2.3).
Negative add for this round (§2.3). **Keep the doorway centred horizontally in the frame** —
the converter will later pin the portal's ground point to the gate anchor, so the arch must
be the middle of the picture, not off to one side.
**Leave the live spots plain** — the game animates chimney smoke, two drifting wisps inside
the woods arch and the flames in the brazier bowls: draw a plain chimney top, clear air in
the arch, empty brazier bowls.

#### 6.2.1 `gate_village_0.png` — Elcid Village · generate 512×512

```
sleepy gothic hamlet behind a crenellated stone wall at night, three steep slate-roofed cottages, one tall spired house at the back behind two smaller cottages left and right, warm amber leaded windows, one plain chimney on the tall house, brass peak cap on the spire, oak beams on the walls, stone plinth, arched wooden door on the left cottage, a crenellated perimeter wall across the front with a centred iron gate arch, four vertical bars, two lantern-topped gateposts flanking the gate, front view, single building isolated on plain pure white background
```

#### 6.2.2 `gate_woods_0.png` — Whispering Woods · generate 576×512

```
overgrown mossy gothic stone arch standing among gnarled oaks at night, two thick trunks behind the canopy, three overlapping dark green canopy clumps, moss flecks on the stonework, a semicircular arch head on two stone legs, a dark passage inside the arch, hanging vines from the arch head, front view, single structure isolated on plain pure white background
```

#### 6.2.3 `gate_peak_0.png` — Sinistral Peak · generate 640×512

```
crypt gate carved into an obsidian cliff face at night, stepped dark basalt massif opening to the full width at the base, carved gothic facade with a gable apex and a pointed finial at the very top, pointed-arch gateway with a pitch-black opening and an iron portcullis of four bars, stone keystone above the arch, twin empty stone braziers on two legs flanking the gate, front view, single structure isolated on plain pure white background
```

#### 6.2.4 Exit tiles (60×60 opaque, full-bleed top-down) · generate 512×512

Prefix tail: `top-down game ground tile, texture filling the whole frame edge to edge, seamless`.

| Save as | Prompt |
|---|---|
| `exit_village_0.png` | `top-down cobblestone lane filling the whole frame edge to edge, a brass and stone portal arch marker centred in the tile, glowing warm doorway, low stone step at its base, seamless cobbles` |
| `exit_woods_0.png` | `top-down dark mossy forest floor filling the whole frame edge to edge, hard moss patches and a mossy slate path, a cold cyan glowing portal arch marker centred in the tile, seamless` |
| `exit_dungeon_0.png` | `top-down moonlit dungeon flagstones filling the whole frame edge to edge, a short flight of four stone steps rising to the top of the tile, pale blue moonlight sheen over the stairs, seamless` |

**Note:** the vertical strip of the gate sprites must read at 100 px wide — three cottages, a
wall, an arch and two lanterns is already a lot. If one seed turns to mush, drop detail
(two cottages instead of three) rather than adding more.

---

## 7. ROUND 5 — ITEM AND GEAR ICONS (10 bag items + 17 gear pieces = 27 icons)

### 7.0 The slot rule — one item, dead centre, in a square slot (Melvor reference)

The reference is a Melvor Idle bank grid: a wall of identical dark square slots, each holding
exactly ONE object dead centre. Two things are strictly separated — **the slot** (a box the game
draws) and **the icon** (one object, transparent, centred, sized to sit inside that box).

**THE SLOT — drawn by the UI, never part of the icon file**

- one square rounded-corner slot per item — the dark iron panel (#14171d) of the bag / shop /
  gear picker; the same square everywhere an item is listed
- the icon is centred in the slot and scaled to fill it; an EMPTY slot is the plain dark square
  (there is no "empty icon" asset)
- the stack count ("9", "1.2K") is UI text in the slot's BOTTOM-RIGHT corner — outlined, bright,
  overlapping the slot. Never part of the icon (§7.1: no numbers)

**THE ICON — one object, centred, ~80 % of the box**

- **ONE object per file** — one herb, one vial, one log, one blade. A stack of 9 logs is still
  ONE log: no pile, no second copy peeking, no quantity pips, no digits
- **DEAD CENTRE** — the object's visual mass (not merely its bounding box) sits on the canvas
  centre (16, 16). Measured on the 27 delivered icons: centre x 15-16, y 15-15.5
- **FILL** — the longest axis, ink outline included, is 24-26 px of the 32 px canvas (~75-80 %),
  2-3 px of clear transparent margin on all four sides, nothing touching the edge. Too small
  reads as a dot, too big is clipped by the slot. The 27 delivered icons sit at 26 px
  (x 3-28 / y 3-28); the two rings reach 28-29 px
- **diagonal for long thin objects** (feather · rod · blade · bow · fish · log) — the trick that keeps
  every slot at the same visual weight
- **EQUAL VISUAL MASS across the family** — every icon carries about the same amount of colour
  in its slot. A gem or a bead is drawn at slot scale, not real-world scale: no icon may be
  mostly empty, none may be a solid blob
- **READ ON DARK** — saturated mid-tones + a bright top-left rim and lit top-left face so the
  object separates from #14171d; the dark items (coal, ash, obsidian, a dark ore chunk) get a
  lighter rim or lit facet — a near-black shape is a hole, not an icon
- **ONE angle per family** (§7.1 PER-CATEGORY POSE): consumables upright · resources upright or lying
  flat · weapons on the diagonal, grip lower-left → tip upper-right · armour front view · accessories a
  centred medallion. A row of 27 reads as one family
- **KEEP THE BOTTOM-RIGHT CORNER QUIET** — the UI prints the stack count there. Nothing whose
  legibility depends on that corner (a fish eye, a gem sparkle, a grip) may sit in the
  bottom-right 8 x 8 px
- **NO ground shadow, no plinth, no halo, no frame, no slot border, no backing plate** — the slot
  supplies the depth (item icons are the one exception to the §1.1 cast-shadow rule)
- **SILHOUETTE FIRST** — shapes must be tellable apart by outline alone; hue is the second cue,
  never the only one

**Slot-size test (before converting):** shrink the PNG to 32 x 32 and drop it on #14171d beside the
other 26 — does it read instantly as its name, at the same weight as its neighbours, dead centre
with a clear margin all round?

### 7.1 The 27 icons — hex blocks, prompt block and checklist

The Global Bag lists every item as one row: the icon sits on the dark iron modal
panel (#14171d) beside the item's name, and the shop / party gear pickers reuse the
same icons. That dark panel is the background an icon must read against — the ink
outline melts into it, so every object needs a lit top-left rim and a brightest-tone
body that separates it from #14171d.

CANVAS — every icon is ONE file, 32 x 32, PNG-32, transparent background:
  - the object INCLUDING its 1 px ink outline sits inside a 26 x 26 safe box —
    columns 3-28, rows 3-28 — centred on (16, 16); at least 3 px of empty
    transparent margin on every side, nothing touches the canvas edge (the 27 delivered icons sit at 26 px, x 3-28 / y 3-28)
  - NO ground shadow, NO floor, NO frame, NO backing plate, NO slot border —
    the bag row draws its own square slot (§7.0); item icons are the one exception to the
    §1.1 cast-shadow rule)
  - 1 px ink outline #090b10 around the whole outer silhouette; interior lines
    use the material's deep tone
  - 4 stepped tones per material; ONE light source top-left ~45 degrees; a 1 px
    rim highlight on the top-left edge of every shape
  - thick shapes: no stroke thinner than 3 px, except a 1-2 px detail that
    carries the identity (a gem facet, a fish eye, a spark)
  - ONE object per icon (one herb sprig, one vial, one log, one blade) — not a
    pile, not a stack, no quantity pips
  - no text, letters, numbers, runes that read as writing, no watermark; no soft
    glow, no radial halo, no gradient, no anti-aliasing, no noise
  - no pure white (#ffffff -> #f1f5f9 where a palette says white), no pure black
  - palette from that item's own block below; the block's first hex is the `color`
    the bag tints the item NAME with, so the icon must live in that hex family

PER-CATEGORY POSE (so a list of icons reads as one family):
  consumable  herb: upright sprig, stem down, leaves up; vial / ration: upright,
              stopper or seal at the top
  resource    upright chunk / bead / log / fish — the whole object inside the box
  weapon      on the DIAGONAL: grip at the LOWER-LEFT, tip / head at the
              UPPER-RIGHT (bow: wooden limb curving on the LEFT, string on the
              RIGHT, arrow nocked pointing upper-right)
  armor       FRONT view of the garment alone: collar at the top, waist at the
              bottom, sleeves folded in — no figure inside
  accessory   centred medallion: the emblem fills the safe box, no chain and no
              ribbon hanging out of the box

FILES — item_<id>.png for every key of RPG.Data.ITEMS, gear_<id>.png for every key
of RPG.Data.GEAR; <id> is the game's own item id — keep it EXACT:
  item_healing_herb.png   item_mana_tonic.png   item_camp_ration.png
  item_oak_log.png        item_amber_resin.png  item_copper_ore.png
  item_rough_gem.png      item_sinistral_crystal.png
  item_river_trout.png    item_pale_carp.png
  gear_flame_brand.png    gear_glacier_blade.png      gear_viper_dagger.png
  gear_storm_staff.png    gear_hunters_bow.png        gear_sunlit_spear.png
  gear_alchemist_flask.png  gear_valkyrie_halberd.png  gear_eclipse_katana.png
  gear_knights_plate.png  gear_crimson_robe.png
  gear_ranger_vest.png    gear_glacial_mail.png
  gear_silver_charm.png   gear_volt_ring.png
  gear_lion_crest.png     gear_sinistral_sigil.png

----- BAG ITEMS — the 10 entries of RPG.Data.ITEMS (10 icons) -----
----- item_healing_herb.png — "Healing Herb" — color #4ade80 -----
A fresh herb sprig: five broad serrated leaves fanning up from one green stem,
a single pale bud at the top, a thin leather band tied round the stem base.
  leaf base #4ade80 · highlight #86efac · shade #22c55e · deep #166534
  leaf vein #15803d · stem #3f6212 · band #3a2920 · band light #5c4234

----- item_mana_tonic.png — "Mana Tonic" — color #38bdf8 -----
A round-shouldered glass vial of bright cyan liquor: a cork stopper, a narrow
neck, a round body ~20 px tall, a 2 px glass shine on the left shoulder, a flat
1 px meniscus line across the liquid.
  glass #1e293b · glass rim #94a3b8 · glass shine #bae6fd
  liquid #38bdf8 · highlight #7dd3fc · shade #0284c7 · deep #075985
  cork #5c4234 · cork dark #3a2920

----- item_camp_ration.png — "Traveler's Ration" — color #fbbf24 -----
A cloth-wrapped travel bundle: a cut round loaf standing in a waxed wrap, a
twine cross-tie, one corner of the cloth turned back over the loaf.
  bread #fbbf24 · highlight #fde68a · shade #b45309 · deep #78350f
  cloth #6b6350 · lit fold #8f866c · dark fold #463f33
  twine #3a2920 · twine light #5c4234

----- item_oak_log.png — "Oak Log" — color #a16207 -----
A cut oak log at a slight diagonal, one cut end facing the viewer (concentric
rings), bark along the body, one short branch stub.
  bark #5c3a1a · lit edge #8a5a2b · deep #2f1d0c
  cut face #a16207 · rings #7c4a12 · highlight #d19a3f · pith #4a2c10

----- item_amber_resin.png — "Amber Resin" — color #f59e0b -----
A single teardrop bead of golden resin, broad at the bottom and tapering to a
point at the top, one dark trapped speck inside, a 2 px hard glint on the
upper-left.
  base #f59e0b · highlight #fde68a · glint #fef3c7 · shade #b45309
  deep #78350f · trapped speck #7c2d12

----- item_copper_ore.png — "Copper Ore" — color #c2703d -----
A jagged chunk of grey rock split by three thick copper veins, one cut facet on
the upper-left catching the light, a 2 px copper fleck inside the rock.
  rock #4b5563 · lit facet #6b7280 · shade #374151 · deep #1f2937
  copper #c2703d · highlight #ea9a66 · shade #85421f · deep #5c2c12

----- item_rough_gem.png — "Rough Gem" — color #a78bfa -----
An uncut crystal chunk: a blocky violet stone with three hard facet planes (a
bright top-left face, a mid face, a dark right face), a 1-2 px pale glint line
on the top-left facet edge, seated on a small dark granite stub.
  gem #a78bfa · highlight #ddd6fe · mid #8b5cf6 · shade #7c3aed · deep #4c1d95
  granite #4b5563 · granite shade #374151

----- item_sinistral_crystal.png — "Sinistral Crystal" — color #38bdf8 -----
A tall humming pale-blue shard: one long prism leaning slightly, a shorter side
shard growing out of its base, a 1-2 px #f1f5f9 core glint near the upper facet
(2 px specks / a 2-3 px zigzag only — never a glow, no rays leaving the stone).
  base #38bdf8 · mid #7dd3fc · highlight #bae6fd · shade #0284c7
  deep #1e3a8a · core glint #f1f5f9

----- item_river_trout.png — "River Trout" — color #60a5fa -----
A plump trout in profile facing LEFT, back arched, tail to the right, a small
dorsal fin, three hard spot flecks along the flank, an ink eye with a 1 px light
pinprick, a 1 px gill line.
  back #2563eb · flank #60a5fa · highlight #93c5fd · belly #bae6fd
  shade #1d4ed8 · deep #1e3a8a · spots #3b82f6 · fin edge #93c5fd
  eye ink #090b10 · eye pinprick #f1f5f9

----- item_pale_carp.png — "Pale Carp" — color #e2e8f0 -----
A ghost-pale carp in profile facing LEFT — rounder and heavier than the trout,
two long barbels, a tall fan tail, a big dorsal fin, faint scale arcs on the
flank, a pale blue eye.
  base #e2e8f0 · highlight #f1f5f9 · shade #94a3b8 · deep #475569
  fins #cbd5e1 · fin shade #94a3b8 · eye #60a5fa · barbels #cbd5e1

----- GEAR — the 17 entries of RPG.Data.GEAR (17 icons) -----
Gear icons use the same 32 x 32 canvas and the same rules as the bag items. The
hexes are EXACTLY the ones the game draws on the hero sprite today (the gear
layers), so an icon and its worn version match; a "glow" hex becomes the icon's
hard highlight, never a halo. No hero, no hand, no figure — the object alone.

WEAPONS (the 9 blades / staffs — same diagonal, same weight, one family)
----- gear_flame_brand.png — "Flame Brand" — ember sword -----
A straight arming sword on the diagonal: an ember blade with the lighter cutting
edge along its upper-left side, a brass cross-guard, a wrapped leather grip and a
flat brass pommel; two 1 px ember flecks inside the blade (no flame leaving it).
  blade #fb923c · edge #fdba74 · blade shade #ea580c · grip #7c2d12
  grip light #a84a1c · guard #f59e0b · guard shade #b45309

----- gear_glacier_blade.png — "Glacier Blade" — greatsword -----
A broad greatsword on the diagonal — the widest blade of the nine: a frost-blue
blade with a pale edge, a heavy slate cross-guard, an ice-blue wrapped grip, a
thick pommel, two 1 px rime notches in the cutting edge.
  blade #bae6fd · edge #e0f2fe · blade shade #7dd3fc · grip #1e3a5f
  guard #94a3b8 · guard shade #64748b · pommel #e0f2fe

----- gear_viper_dagger.png — "Viper Dagger" — curved dagger -----
A short curved dagger on the diagonal, the blade hooking toward the upper-left
tip: a venom-green blade with a pale edge, a dark green guard and grip, one 1 px
toxin bead inside the curve (still inside the safe box).
  blade #4ade80 · edge #bbf7d0 · blade shade #16a34a · grip #14532d
  guard #166534 · guard light #22c55e

----- gear_storm_staff.png — "Storm Rod" — orb staff -----
A long staff on the diagonal: the wooden shaft rises from the LOWER-LEFT to a
violet orb cradled in a slate three-prong cage at the UPPER-RIGHT; a 1 px grain
line down the shaft, the orb lit on its upper-left, two 1-2 px #e9d5ff zigzags
inside the orb only — never a glow or rays outside the cage.
  orb #a78bfa · orb glow #e9d5ff · orb shade #7c3aed · shaft #6b4f35
  shaft light #8c6a48 · shaft deep #3f2d1e · cage #334155 · cage light #475569

----- gear_hunters_bow.png — "Gale Bow" — recurve bow -----
A recurve bow on the diagonal: the wooden limb curves on the LEFT, the pale
string stands on the RIGHT, one nocked arrow points to the upper-right — lime
head and fletching, a dark wood limb with two grip bands, a 1 px wind fleck
beside the string.
  limb #8c6239 · limb light #b08050 · limb deep #5c3a1a · string #cbd5e1
  arrow #cbd5e1 · head + fletching #bef264 · fletching shade #84cc16

----- gear_sunlit_spear.png — "Sunlit Spear" — spear -----
A long spear on the diagonal, its golden leaf blade at the UPPER-RIGHT with a
bright edge, a wooden shaft, a brass collar under the blade and a 1 px sun glint
on the blade's top-left edge.
  blade #fcd34d · edge #fef3c7 · blade shade #d97706 · shaft #78573a
  shaft light #9a7250 · shaft deep #3f2d1e · collar #c9a25e

----- gear_alchemist_flask.png — "Aether Censer" — caged censer -----
A caged censer on the staff diagonal: a short wooden shaft rises from the
LOWER-LEFT to a teal orb held in a slate three-prong cage at the UPPER-RIGHT;
2-3 px mist flecks inside the orb only, never outside the cage.
  orb #5eead4 · glow #ccfbf1 · orb shade #14b8a6 · deep #0f766e
  shaft #6b4f35 · shaft light #8c6a48 · cage #334155 · cage light #475569

----- gear_valkyrie_halberd.png — "Frost Halberd" — halberd -----
A northern polearm on the diagonal: a long shaft, a crescent axe blade on the
upper-left side, a frost spike at the UPPER-RIGHT tip, an ice-blue edge, a small
back spike at the blade base.
  blade #e0f2fe · edge #93c5fd · blade shade #60a5fa · shaft #78573a
  shaft light #9a7250 · shaft deep #3f2d1e

----- gear_eclipse_katana.png — "Eclipse Blade" — katana -----
A slender curved katana on the diagonal, the blade bowing gently toward the
upper-left: a deep violet blade with a bright lavender edge, a dark indigo
wrapped grip, a violet guard, a 1 px glint on the curve.
  blade #4c1d95 · edge #c4b5fd · blade shade #2e1065 · grip #1e1b4b
  guard #7c3aed · guard light #a78bfa

ARMOR (4 pieces — front view of the garment alone, no figure inside)
----- gear_knights_plate.png — "Aegis Plate" — steel cuirass -----
A steel cuirass seen from the front: broad shoulders, a v-shaped gorget notch at
the top, a plated chest lit on the left half and shaded on the right, one brass
band at the waist, a 2 px brass rivet at the centre — no lion, no emblem.
  base #94a3b8 · light #e2e8f0 · dark #475569 · deep #1e293b
  trim #c9a25e · trim shade #8c6f3e

----- gear_crimson_robe.png — "Ember Vestment" — robe -----
A hoodless vestment front: wide sleeves folded to the body, a deep crimson robe
lit on the left shoulder, a vertical amber trim down the centre, an amber hem
band, a dark inner collar.
  base #991b1b · light #dc2626 · highlight #ef4444 · dark #450a0a
  deep #1f0606 · trim #f59e0b · trim shade #b45309

----- gear_ranger_vest.png — "Scout Brigandine" — leather coat -----
A sleeveless quilted leather coat seen from the front: a lit left panel, a dark
centre opening line, a brass buckle at the collar and one at the waist, two
shoulder straps folded in.
  base #7c5a3a · light #a8845c · dark #3f2d1e · deep #241810 · trim #c9a25e

----- gear_glacial_mail.png — "Glacial Mail" — chainmail shirt -----
A chainmail shirt seen from the front: rows of 2 px frost-blue rings on a slate
body, a lit left half, two horizontal frost engraving lines across the chest, a
pale trim collar.
  base #7d93a8 · light #bae6fd · dark #334155 · deep #1e293b · trim #e0f2fe

ACCESSORIES (4 emblems — centred medallion, hard highlight instead of glow)
----- gear_silver_charm.png — "Silver Harp" — harp charm -----
A small silver harp from the front: a curved neck on the left, a straight pillar
on the right, four pale strings between them, a 1 px shine on the top-left of
the neck.
  base #e5e7eb · highlight #f8fafc · shade #94a3b8 · deep #475569
  strings #f1f5f9

----- gear_volt_ring.png — "Volt Ring" — ring -----
A thick gold ring seen slightly from above (an oval band around a dark hole),
one flat-top stone set in the upper-left, two 1-2 px pale zigzag sparks on the
ring only — no glow outside the ring.
  base #fde047 · highlight #fef9c3 · shade #ca8a04 · deep #854d0e
  spark #fef9c3 / #f1f5f9 · hole ink #090b10

----- gear_lion_crest.png — "Lion Crest" — heraldic shield -----
A brass heater shield with a simplified lion face inside: a muzzle, two eye
pixels, a jaw line, a mane ring of 2 px points, lit from the top-left, the right
half in brass shade.
  base #f59e0b · highlight #fde68a · shade #b45309 · deep #78350f

----- gear_sinistral_sigil.png — "Sinistral Sigil" — sigil medallion -----
A violet sigil medallion: a dark violet ring around a four-point star / slit
pupil, a bright lavender highlight on the top-left of the ring, a 2 px pale core
in the pupil — hard pixels, no glow.
  base #a855f7 · mid #c084fc · highlight #e9d5ff · shade #7c3aed
  deep #4c1d95 · core #f1f5f9

#### ROUND 5 CHECKLIST
- [ ] 27 files, names exactly as listed (item_<id>.png / gear_<id>.png), PNG-32
      with a transparent background
- [ ] every canvas exactly 32 x 32 (or a stated integer multiple, x4 = 128 x 128)
- [ ] the object + its 1 px ink outline sits inside x 3-28 / y 3-28, centred on
      (16, 16), 3 px clear margin all round
- [ ] NO ground shadow, NO floor, NO frame, NO backing plate, NO slot border
- [ ] 1 px ink outline #090b10; 4 tones per material; top-left light; 1 px rim
      on the top-left edges
- [ ] no anti-aliasing, no gradient, no soft glow, no noise, no text, no watermark
- [ ] palette only from that item's block; the icon's main hex sits in the same
      hex family as the item's `color`
- [ ] at 100% zoom on a dark panel the icon reads immediately as its name — and
      the 9 weapons read as one family, the 4 armors as one family
- [ ] weapons on the diagonal (grip lower-left, tip upper-right); armor front
      view; accessories a centred medallion; fish facing left
- [ ] gear icons match the hexes the hero wears (same gearLayers colours)
- [ ] **slot rule (§7.0):** ONE object dead centre on (16, 16), 26 px longest axis (24-28 px ok), 3 px clear margin, the same visual mass as the other 26, the bottom-right 8 x 8 px corner kept quiet (the UI prints the stack count there)
- [ ] dark items carry a lit top-left rim / facet so they read on #14171d

### 7.2 ComfyUI prompts — the 27 icons

> **Convert:** `-Pose icon` — the icon path bakes **no** shadow and uses the shared gothic palette (§11.1).

Prefix tail: `single inventory icon, centered, plain pure white background`.
One object per icon, dead centre in the square slot (§7.0), a wide white margin on every side, nothing touching the frame
edge. **No ground shadow, no frame, no slot border, no pile, no numbers.** Labels here are
the in-game names — the file name to save is the backticked one.

#### 7.2.1 Bag items (10)

| Save as | Prompt |
|---|---|
| `item_healing_herb.png` | `fresh herb sprig, five broad serrated green leaves fanning up from one green stem, a single pale bud at the top, a thin brown leather band tied round the stem base, upright, stem down` |
| `item_mana_tonic.png` | `small round-shouldered glass vial of bright cyan potion, cork stopper, narrow neck, round body, a pale glass shine on the left shoulder, a flat meniscus line across the liquid, upright` |
| `item_camp_ration.png` | `cloth-wrapped travel bundle, a cut round golden loaf standing in a waxed dark cloth wrap, twine cross tie, one corner of the cloth turned back over the loaf, upright` |
| `item_oak_log.png` | `cut oak log on a slight diagonal, one cut end facing the viewer with concentric rings, brown bark along the body, one short branch stub, warm cut face catching the light` |
| `item_amber_resin.png` | `single teardrop bead of golden amber resin, broad at the bottom tapering to a point at the top, one dark trapped speck inside, a hard pale glint on the upper left` |
| `item_copper_ore.png` | `jagged grey rock chunk split by three thick copper veins, one cut facet on the upper left catching the light, a small copper fleck inside the rock` |
| `item_rough_gem.png` | `uncut violet crystal chunk, blocky stone with three hard facet planes, bright top-left face, mid face, dark right face, a pale glint line on the top-left facet edge, seated on a small dark granite stub` |
| `item_sinistral_crystal.png` | `tall pale-blue crystal shard prism leaning slightly, a shorter side shard growing out of its base, a small pale core glint near the upper facet, clean hard facets` |
| `item_river_trout.png` | `plump trout in side profile facing left, arched back, blue flank, pale belly, small dorsal fin, three hard dark spots along the flank, ink eye with a light pinprick, tail to the right` |
| `item_pale_carp.png` | `ghost-pale carp in side profile facing left, round heavy body, two long barbels, tall fan tail, big dorsal fin, faint scale arcs on the flank, pale blue eye` |

#### 7.2.2 Gear (17) — weapons on the diagonal, armour front view, accessories a centred medallion

Save under the backticked file name — **several differ from the in-game name** (Storm Rod →
`gear_storm_staff`, Aegis Plate → `gear_knights_plate`, etc.).

| Save as | Prompt |
|---|---|
| `gear_flame_brand.png` | `straight arming sword on the diagonal, grip at the lower left, tip at the upper right, ember orange blade with a lighter cutting edge along the upper-left side, brass cross-guard, wrapped brown leather grip, flat brass pommel` |
| `gear_glacier_blade.png` | `broad greatsword on the diagonal, grip at the lower left, tip at the upper right, frost-blue blade with a pale edge, heavy slate cross-guard, ice-blue wrapped grip, thick pommel` |
| `gear_viper_dagger.png` | `short curved dagger on the diagonal, grip at the lower left, tip at the upper right, venom-green blade with a pale edge, the blade hooking toward the upper-left tip, dark green guard and grip` |
| `gear_storm_staff.png` | `long staff on the diagonal, wooden shaft rising from the lower left to a violet orb cradled in a slate three-prong cage at the upper right, the orb lit on its upper left, tiny pale zigzags inside the orb` |
| `gear_hunters_bow.png` | `recurve bow on the diagonal, dark wooden limb curving on the left, pale string on the right, one nocked arrow pointing to the upper right with a lime-green head and fletching, two grip bands on the limb` |
| `gear_sunlit_spear.png` | `long spear on the diagonal, wooden shaft from the lower left, golden leaf-shaped blade at the upper right with a bright edge, a brass collar under the blade, a pale sun glint on the blade's top-left edge` |
| `gear_alchemist_flask.png` | `caged censer on the staff diagonal, short wooden shaft rising from the lower left to a teal orb held in a slate three-prong cage at the upper right, a few pale mist flecks inside the orb` |
| `gear_valkyrie_halberd.png` | `northern polearm on the diagonal, long wooden shaft, a crescent axe blade on the upper-left side, a frost spike at the upper-right tip, an ice-blue edge, a small back spike at the blade base` |
| `gear_eclipse_katana.png` | `slender curved katana on the diagonal, grip at the lower left, tip at the upper right, the blade bowing gently toward the upper left, deep violet blade with a bright lavender edge, dark indigo wrapped grip, violet guard` |
| `gear_knights_plate.png` | `steel cuirass seen from the front, broad shoulders, v-shaped gorget notch at the top, plated chest lit on the left half and shaded on the right, one brass band at the waist, a small brass rivet at the centre` |
| `gear_crimson_robe.png` | `hoodless crimson vestment seen from the front, wide sleeves folded to the body, lit on the left shoulder, a vertical amber trim down the centre, an amber hem band, a dark inner collar` |
| `gear_ranger_vest.png` | `sleeveless quilted leather coat seen from the front, lit left panel, dark centre opening line, a brass buckle at the collar and one at the waist, two shoulder straps folded in` |
| `gear_glacial_mail.png` | `chainmail shirt seen from the front, rows of frost-blue rings on a slate body, lit left half, two horizontal frost engraving lines across the chest, a pale trim collar` |
| `gear_silver_charm.png` | `small silver harp medallion seen from the front, curved neck on the left, straight pillar on the right, four pale strings between them, a shine on the top-left of the neck` |
| `gear_volt_ring.png` | `thick gold ring seen slightly from above, oval band around a dark hole, one flat-top pale stone set in the upper left, two tiny pale zigzag sparks on the ring` |
| `gear_lion_crest.png` | `brass heater shield medallion with a simplified heraldic lion face, a muzzle, two eye pixels, a jaw line, a mane ring of small points, lit from the top left, the right half in brass shade` |
| `gear_sinistral_sigil.png` | `violet sigil medallion, dark violet ring around a four-point star slit pupil, a bright lavender highlight on the top-left of the ring, a pale core in the pupil` |

**Look at the raw PNG:** the object reads as its name at thumbnail size · one object, no pile ·
weapons all on the same diagonal · armour is an empty garment (no figure) · no halo, no
sparks outside the object · white margin all round.

---

## 7A. ROUND 5.2 — PLANNED ICONS (33 icons, 2026-12-18 inbox)

> ⏸ **PAUSED under D121** — 2D on hold; icons themselves **stay 2D** (D133). Not counted in the
> 89-file total (§12).

**Sheet:** `32x32` per the Round 5 slot rule (§7.0 — one object, dead centre, 26 px safe box, no
frame, no ground shadow). Paste the **§2.2 icon prefix swap** and the **§2.3 icon negatives**.
Groups: Foundry ballistics & ordnance **6** · crafting tiers **9** · herbs, potions & cooked food
**11** · Choir runes & *Contrapasso* relics **7** = **33 files**.

### 7A.1 Foundry ballistics & ordnance (6)

- **`icon_pistol_flintlock`**: `heavy iron and walnut flintlock pistol with tarnished brass lockplate, angled diagonally`
- **`icon_carbine_bolt`**: `industrial dark steel bolt-action carbine rifle with carved ash stock and brass barrel bands, angled diagonally`
- **`icon_shotgun_trench`**: `stubby twin-barrel blued-steel trench shotgun with ribbed grip and riveted brass muzzle cap, angled diagonally`
- **`icon_cartridge_silver`**: `single tall tarnished brass rifle cartridge tipped with gleaming pale silver conical bullet, upright`
- **`icon_charge_crystal`**: `heavy riveted brass cylinder grenade banded with glowing cyan sinistral crystal slits and iron fuse pin`
- **`icon_brass_oil`**: `squat riveted dark brass lantern-oil flask stoppered with waxed cork and glowing faint amber rim`

### 7A.2 Crafting tiers — metals, timber & cloth (9)

- **`icon_ingot_bronze`**: `single cast dull warm bronze metal ingot bar angled diagonally`
- **`icon_ingot_iron`**: `single rough hammered dark wrought iron ingot bar angled diagonally`
- **`icon_ingot_steel`**: `single sharp honed blued crucible steel ingot bar angled diagonally`
- **`icon_ore_iron`**: `jagged dark slate rock chunk laced with matte silver-grey raw iron ore seams`
- **`icon_wood_yew`**: `pale reddish-brown curved yew tree bough cut clean at both ends`
- **`icon_wood_ashwood`**: `charred silver-grey ashwood timber log with dark ember grain lines`
- **`icon_cloth_linen`**: `neatly rolled bolt of unbleached bone-grey coarse linen cloth tied with hemp cord`
- **`icon_leather_boiled`**: `folded dark espresso-brown stiffened leather hide sheet with stitched awl edge`
- **`icon_cloth_warden`**: `folded bolt of deep storm-slate heavy wool weave trimmed with thin tarnished brass thread`

### 7A.3 Herbs, potions & cooked food (11)

- **`icon_herb_gravemoss`**: `small clump of damp pale grey-green gravemoss clinging to tiny bone chip`
- **`icon_herb_nightshade`**: `single sprig of dark thorny nightshade stem bearing three glossy black-violet berries`
- **`icon_herb_rue`**: `bundled sprig of pale silver-green warden rue leaves tied with thin dark twine`
- **`icon_herb_poppy`**: `single drooping ash-grey poppy blossom with cracked dark charcoal seed pod`
- **`icon_potion_bitter`**: `narrow dark glass bottle filled with murky brown-green herbal draught and twine neck wrap`
- **`icon_potion_ether`**: `faceted glass apothecary phial holding pale glowing ice-blue ether tincture with lead cap`
- **`icon_antidote_viper`**: `small curved dark vial filled with sharp emerald-green venom antidote liquid and wax seal`
- **`icon_smelling_salts`**: `tiny corked white-salt glass ampoule wrapped in coarse linen strip`
- **`icon_food_smoked_trout`**: `single golden-brown smoked river trout fish resting on dark slate cut diagonal`
- **`icon_food_salted_ration`**: `waxed brown parchment travel parcel tied with dark cord beside cured dark jerky strip`
- **`icon_food_charred_eel`**: `dark coal-charred glossy underworld eel curled slightly in an S-shape`

### 7A.4 Choir runes & *Contrapasso* / Blue Chest relics (7)

- **`icon_rune_blank`**: `flat hexagonal carved cold grey slate runestone tablet with bare recessed border`
- **`icon_sinistral_shard`**: `jagged splinter of glowing pale cyan-violet sinistral crystal shard`
- **`icon_anchor_seal`**: `heavy round lead-and-brass stamped wax tether seal engraved with small lantern glyph`
- **`icon_relic_usurer_ledger`**: `thick black iron-clasped accounting ledger book leaking faint crimson blood stain from pages`
- **`icon_relic_tongue_babel`**: `twisted silver-and-obsidian twin-pronged ritual wand carved with fractured script rings`
- **`icon_relic_censor_signet`**: `heavy dark iron signet ring set with flat black blindfolded eye onyx stone`
- **`icon_relic_oren_wick`**: `charred half-melted brass lantern wick holder wrapped in faded crimson watch-ribbon`

### 7A.5 Checklist

- [ ] 33 files, names exactly as listed, `32 x 32`, 26 px safe box, no frame, no ground shadow
- [ ] the four `icon_relic_*` files match the *Contrapasso* relics (`GENERAL_BIBLE.md` §5.4: *Usurer's Ledger*, *Tongue of Babel*, *Censor's Signet*, *Oren's Cracked Wick*)
- [ ] `icon_cartridge_silver` / `icon_charge_crystal` / `icon_brass_oil` read as the three Foundry combat consumables (`E49`)

## 8. ROUND 6 — BATTLE BACKDROPS (3 theme plates)

### 8.1 The three plates

Every fight in Sinistral Chronicles is staged on ONE of three plates, picked by the
encounter theme: a moonlit MEADOW clearing, an ice CAVERN, or a ruined blood-red SHRINE.
The plate is the SCENERY ONLY. The game draws the party, the monsters, the spell VFX, the
light rays, the drifting motes and the corner vignette ON TOP of it at runtime — none of
that is painted here. There is no blurred foreground layer any more: the near foliage
lives in the plate's own top corners.

CANVAS — one OPAQUE PNG per theme, PNG-32, NO transparency anywhere, full bleed:
  canvas 576 x 294, opaque edge to edge, no border, no frame line, no rounded corners
  VISIBLE FRAME = the inner rectangle x 48-527, y 32-261 (480 x 230 art px): that is the
  whole battle stage, shown at exactly 2x on a 960 x 460 stage, so 1 art px = 2 screen px
  BLEED = the 48 px left and right, the 32 px top and bottom around the frame: the camera
  zooms in up to 13 % and shakes ~30 px during an attack, so the same scenery must simply
  continue into the bleed (more sky, more floor — no new objects there, nothing important)
  and there must be NO seam where the frame edge would be: paint ONE scene across the
  whole canvas. ALL coordinates below are FRAME coordinates (x 0-479, y 0-229) unless a
  line says canvas (canvas = frame + 48 in x, + 32 in y).

WHERE THE FIGHTERS STAND — do NOT move this layout, the game places the sprites:
  horizon line (far scenery ends, arena floor begins) ..... frame row 67
  ground light pool ....................................... centre (240, 139), r ~170
  enemy band (three monsters, side by side) .............. x 240-470, feet rows 81-103,
                                                            heads up to row 35
  boss head room (one large boss, same spot) ............. x 330-470, rows 15-60
  hero band (the party, rear view, lower-left) ........... x 20-250, feet rows 157-197,
                                                            heads up to row 114
  ⇒ ABOVE frame row 67: paint the scenery (sky, moon / orb, far ridge, the midground
    trees / stalagmites / pillars, the two top corners).
    BELOW frame row 67: keep the floor CALM — a flat dark ramp, the light pool, a few
    sparse ground marks. NO trees, NO pillars, NO foliage and NO bright highlight inside
    the two fighter bands: those sprites are dark with a 1 px ink outline and must read
    against the floor.

PIXEL RULES FOR A SCENE PLATE (§1.1 holds, with these decisions):
- flat colour bands with hard edges: the sky is 3-4 horizontal bands of one hue ramp (hard
  steps), NO dither, NO soft gradient, NO blur, NO glow, NO noise, NO anti-aliasing
- 4 stepped tones per material; ONE light source (the moon / sun of that theme, upper-
  centre or upper-right): the left / top-left flank of every tree, rock, pillar and
  boulder is lit, the right flank and the base fall into shade
- 1 px ink #090b10 only on the silhouette of the NEAREST layer (midground trees, rocks,
  pillars, crystal clusters, the top corner foliage). The far ridge is a bare shape with
  NO outline; the sky has none.
- no pure #ffffff and no pure #000000 (brightest #f1f5f9, darkest #090b10)
- no figures, no monsters, no characters, no weapons, no spell effects, no UI, no tactical
  grid, no text, no labels, no watermark, no signature — scenery only
- the vignette, the light rays and the drifting motes are added by the game: leave them out

#### FILES
  battle_meadow.png    theme "meadow"
  battle_cavern.png    theme "cavern"
  battle_shrine.png    theme "shrine"

----- battle_meadow.png — MOONLIT MEADOW CLEARING — 576 x 294 (frame 480 x 230) -----
A night clearing sunk between pine ridges under a cold moon.
  sky ramp (frame rows 0-66, 4 hard bands): #070b14 -> #132033 -> #1d2c3e (blend step)
    -> #243746
  moon: pale disc #d8e4f0, radius 13 px, centred frame (356, 19) (canvas (404, 51)) —
    a 3 px terminator shade #94a3b8 on its lower-right, a 1 px rim #f1f5f9 on its
    upper-left, and two concentric hard rings behind it (#2a3b4c r 26, #1d2c3e r 40) =
    the moon bloom baked flat — NO fade, NO rays (the game adds its own light rays)
  far ridge (bare silhouette, NO outline): #121b28, peaks between rows 22 and 46, the
    tallest at frame x 240, falling away to both edges
  pine line along the horizon: #16211e, a saw-tooth of ~24 pine tips across the full
    canvas, tips between rows 43 and 60; the left slope of the nearest pines carries a
    1 px lit edge #1e3a30
  midground (the nearest layer, outlined): mossy tree clumps #14452f with crown tops
    #185437, tops rows 44-56 (two clumps left of centre, two right), plus ONE broken mossy
    stone arch at frame x 106-184: two pillars #334155 with a lit left edge #475569, a
    lintel across rows 33-39, moss caps #14532d, 1 px ink outline on the whole arch
  horizon mist: one flat band of #3b4f5e, full width, frame rows 63-75 (the code's haze
    overlay rgba(120, 148, 168, 0.22) baked flat between sky and floor; no fade, no dither)
  floor ramp (frame rows 67-229, 4 hard bands): #222e24 at the horizon -> #1d2820
    (blend step) -> #19231c -> #0e1411 at the bottom edge; the light pool #94b2a5 at 11 %
    centred (240, 139) drawn as 3 concentric flat ellipses (r 170 / 115 / 60), NOT a
    gradient
  ground marks: 9 flat mossy stepping stones (ellipses about 11 x 3 px, #2b3a2e with a
    1 px lit top #3b4c3c) scattered on frame rows 105-190 between x 60 and x 420, plus a
    few 1-2 px grass ticks #1d2a20 — nothing brighter, nothing bigger
  top corners (the plate's only near foliage, both outlined in ink): dark canopy masses
    #052e1e coming in from the top edge — left frame x 0-95 rows 0-30, right frame
    x 385-479 rows 0-28 — hard 3-4 px leaf lobes, a 1 px lit upper edge #0c4a30 on the
    outer leaves, the ink line only on the lower silhouette of each lobe
  bottom corners: a dark rock rim #1e293b hugging frame rows 210-229 at x 0-46 and
    x 434-479 with a moss top #064e3b — do NOT rise above row 210

----- battle_cavern.png — ICE CRYSTAL CAVERN — 576 x 294 (frame 480 x 230) -----
The inside of a vast frozen cavern: a vault of hanging stalactites, glowing blue crystal
clusters rising along the far floor, boulders carrying veins of the same crystal.
  vault ramp (frame rows 0-66, 4 hard bands): #04070e -> #0c172b -> #12203a (blend step)
    -> #182942
  cold light: #7dd3fc at 28 %, centred frame (229, 25) (canvas (277, 57)), drawn as 3
    concentric flat rings (#102a44 r 95, #17395a r 60, #1f4a70 r 32) — hard edges, no halo
  hanging stalactites from the top edge: #081224, 18 of them across the full canvas,
    tips between rows 13 and 35; the nearest 6 carry a lit left edge #16263f and a 1 px
    ink outline, the far ones are flat silhouettes
  far cavern wall (bare silhouette, NO outline): #0d1626, peaks rows 22-45
  crystal clusters on the floor line: rock bases #142033 with 5-9 shard spires #38bdf8,
    each shard's LEFT face lit #bae6fd and its right face in shade #0ea5e9, deep #0b6ea8,
    tips rows 40-62; ONE larger cluster at frame x 96-150, smaller ones at x 260-300,
    x 330-362 and x 420-460; 1 px ink outline around each cluster
  boulders (outlined): #172554 with a lit top-left face #21396b, shade #0f1a38, tops rows
    43-52, at frame x 60-120, x 300-360 and x 430-478; each carrying a 2-3 px crystal
    vein #7dd3fc
  horizon mist: one flat band of #1b3550, full width, frame rows 63-75 (the code's haze
    overlay rgba(86, 138, 180, 0.20) baked flat)
  floor ramp (frame rows 67-229, 4 hard bands): #1c2636 -> #182231 (blend step) ->
    #141c28 -> #0a0e16; light pool #7dd3fc at 13 % centred (240, 139) as 3 concentric
    flat ellipses (r 170 / 115 / 60)
  ground marks: sparse flat ice sheen — 1 x 6 px bars #2b3f58 and a few 2 x 2 px glints
    #1f4a70 on frame rows 105-190, nothing brighter
  top corners: near stalactite clusters #0b1529 hanging from the top edge, left frame
    x 0-80 rows 0-34, right frame x 400-479 rows 0-32, 1 px ink outline on the inner edge
  bottom corners: dark rock rims #0b1529 hugging frame rows 205-229 at x 0-70 and
    x 410-479, each with one 2 px ice glint #38bdf8 — do NOT rise above row 205

----- battle_shrine.png — RUINED CRIMSON SHRINE — 576 x 294 (frame 480 x 230) -----
A broken temple court at dusk under a blood-red sky: shattered pillars, a violet-lit arch
and a brass rune circle cut into the floor.
  sky ramp (frame rows 0-66, 4 hard bands): #09050b -> #1a0a12 (blend step) -> #220c18
    -> #3b1424
  dying sun: flat disc #dc4437, radius 15 px, centred frame (240, 25) (canvas (288, 57)),
    1 px rim #f0917e on the upper-left, a 4 px shade #8f2c25 on the lower-right, and two
    concentric hard rings behind it (#4a1418 r 40, #2d0d14 r 62) — the sun bloom baked
    flat, NO soft glow
  far broken colonnade (bare silhouette, NO outline): #190c14, a stepped skyline of
    snapped columns between rows 25 and 52, one tall broken pier at frame x 120-140
    reaching row 22
  broken shrine pillars (the nearest layer, outlined): #24111b, 7 across the frame with
    uneven broken tops between rows 30 and 52, lit left edge #3a2030, shade #150a12,
    1 px ink outline; one fallen drum lying at frame x 380-420, rows 58-66
  violet arch glow: two piers #2b124c at frame x 28-60 and x 420-452 carrying a 6 px rune
    slit #a855f7 with a 2 px core #e9d5ff, frame rows 40-70, 1 px ink outline on the piers
  horizon mist: one flat band of #5c2530, full width, frame rows 63-75 (the code's haze
    overlay rgba(153, 46, 56, 0.24) baked flat)
  floor ramp (frame rows 67-229, 4 hard bands): #271822 -> #211620 (blend step) ->
    #190f17 -> #0c070c; light pool #dc6040 at 14 % centred (240, 139) as 3 concentric
    flat ellipses (r 170 / 115 / 60)
  rune circle on the floor (the shrine's ground mark, deliberately faint — the sprites
    are drawn over it): 1 px arcs of #facc15 at 14 %, two concentric ellipses centred
    frame (240, 134) — outer rx 125 ry 37, inner rx 85 ry 25 — stepped by hand (no
    anti-aliasing), with 8 short 2 px rune ticks between the two rings
  top corners: dark drapery / cracked vault stone #12091c hanging into the top edge, left
    frame x 0-88 rows 0-32, right frame x 392-479 rows 0-30, 1 px ink outline
  bottom corners: obsidian rubble #160a24 hugging frame rows 205-229 at x 0-80 and
    x 400-479, one violet shard glint #7e22ce — do NOT rise above row 205

#### ROUND 6 CHECKLIST
- [ ] 3 files, names exactly battle_meadow.png / battle_cavern.png / battle_shrine.png
- [ ] every canvas 576 x 294, 100 % opaque edge to edge; no border, no frame line
- [ ] the whole composition sits inside the visible frame (canvas x 48-527, y 32-261);
      the bleed only continues sky and floor, with no seam at the frame edge
- [ ] horizon on frame row 67 (canvas row 99); light pool centred frame (240, 139)
- [ ] the two fighter bands (enemy x 240-470 rows 15-140, hero x 20-250 rows 114-200)
      stay calm and dark: no scenery and no bright highlight behind the sprites
- [ ] flat colour bands, hard edges: no dither, no blur, no glow, no anti-aliasing
- [ ] 1 px ink outline on the nearest layer only; the far ridge and the sky have none
- [ ] palette of that theme only; no pure #ffffff, no pure #000000
- [ ] no figures, monsters, spell effects, UI, tactical grid, text or watermark

### 8.2 ComfyUI prompts — the 3 backdrops

> **Convert:** `-Pose backdrop` — centre-crops the input to 576×294 and skips the flood fill (§11.1). Generate 1152×640 for detail: 576×294 is not a valid latent size.

**Backdrop prefix (replaces the §2.2 prefix — no white background here):**

```
pixel art scene plate, 16-bit SNES JRPG, dark gothic night palette, flat shading, hard edges, limited palette, 4 tones per material, flat horizontal colour bands, full-bleed background illustration, scenery only, empty calm foreground floor
```

Composition that keeps the stage usable: the horizon sits a bit **above** the middle of the
frame · everything above it is scenery (sky, moon/sun, far ridge, midground objects, the two
top corners) · everything below it is a calm, dark, empty floor with one flat light pool and
a few sparse marks · the plate fills the whole frame edge to edge (no border, no frame line,
no white margin) · no figures, no VFX, no UI, no text.

#### 8.2.1 `battle_meadow.png` — Moonlit Meadow Clearing

```
night meadow clearing sunk between pine ridges under a cold moon, four flat horizontal bands of dark navy sky, a pale full moon high in the upper centre-right with two flat concentric rings behind it, a bare dark far ridge silhouette, a saw-tooth dark green pine line along the horizon, mossy tree clumps in the midground and one broken mossy stone arch left of centre, a flat dark green floor with a flat centred light pool of three nested ellipses, a few sparse mossy stepping stones on the floor, dark canopy masses hanging into the top corners, dark rock rims hugging the bottom corners, calm dark empty floor in the lower half
```

#### 8.2.2 `battle_cavern.png` — Ice Crystal Cavern

```
vast frozen ice cavern interior, a vault of hanging stalactites across the ceiling, four flat horizontal bands of dark blue, a cold pale-blue glow high in the upper centre-left with three flat concentric rings, a bare dark far cavern wall silhouette, glowing blue crystal clusters rising along the distant floor line with faceted shards, dark blue boulders carrying cyan crystal veins, a flat dark blue floor with a flat centred pale-blue light pool of three nested ellipses, sparse flat ice sheen marks, near stalactite clusters hanging into the top corners, dark rock rims hugging the bottom corners, calm dark empty floor in the lower half
```

#### 8.2.3 `battle_shrine.png` — Ruined Crimson Shrine

```
ruined crimson temple court at dusk under a blood-red sky, four flat horizontal bands of dark red sky, a low dying red sun in the upper centre with two flat concentric rings behind it, a bare silhouette of a broken colonnade skyline, seven broken shrine pillars with uneven snapped tops and one fallen column drum, two dark piers carrying a violet rune slit glow, a faint yellow rune circle drawn in thin arcs on the floor, a flat dark maroon floor with a flat centred warm light pool of three nested ellipses, dark drapery and cracked vault stone hanging into the top corners, obsidian rubble hugging the bottom corners, calm dark empty floor in the lower half
```

---

## 8A. ROUND 6.2 — 3 NEW BATTLE BACKDROPS (2026-12-18 inbox)

> ⏸ **PAUSED under D121** — 2D on hold; the backdrops become the **D134 backdrop layer** behind the
> 3D scene. Not counted in the 89-file total (§12).

**Sheet:** 3 plates, `1152x640` → `-Pose backdrop`. Paste the **§8.2 backdrop prefix** and the
**§2.3 backdrop negatives**. Same rules as Round 6: full-bleed, opaque, no figures / text / UI /
vignette / rays / motes, the visible frame inside the bleed.

- **`battle_sheol_upper.png`** (Sheol Circles 1–4 — *Cistern of Echoes* / *Threshold*): `underground flooded gothic limestone cistern, four flat horizontal bands of ash-grey stone shadow, a distant broken iron watergate arch in the upper centre-right, a single small pale amber brass lantern reflection point high in the mist, calm flooded dark slate floor with three nested flat puddle ripple rings, crumbling wet vault corners overhead, calm dark empty floor in the lower half`
- **`battle_sheol_deep.png`** (Sheol Circles 7–9 — monochrome woodcut + cobalt Rift): `desaturated bone-grey and woodcut-black underground cathedral chasm, four flat horizontal bands of ash and charcoal mist, jagged shattered gothic rib-arches along the horizon, one sharp narrow vertical pale cobalt-blue rift crack glowing in the center far stone wall, flat cracked monochrome stone floor with a narrow faint blue reflection band, dark jagged arch rubble in top corners, calm dark empty floor in the lower half`
- **`battle_foundry.png`** (Ashbound Foundry interior): `industrial gothic subterranean iron foundry, four flat horizontal bands of dark soot-charcoal ceiling haze, heavy riveted blued-steel support girders and tall furnace pipes along the midground, three dim furnace grate vents glowing dull ember orange near the horizon line, a flat oiled dark iron grating floor with a dim dull orange reflection pool, heavy iron chains hanging into the top corners, calm dark empty floor in the lower half`

**Checklist:** 3 files exactly named as above · `1152x640` → `-Pose backdrop` · the Sheol deep plate
must read near-monochrome so the cobalt rift and Blue Chests pop (`GENERAL_BIBLE.md` §7.1).

## 9. ROUND 7 — WORLD PROPS (4 gathering nodes + 2 chest states = 6 files)

### 9.1 The six props

The overworld and the instance maps draw the gathering nodes and the treasure chests on the
tiled 2.5D world; today those are simple vector shapes, and these six PNGs replace them.
Each prop is blitted at ONE fixed anchor pixel, so canvas size and anchor are part of the
contract: the game will pin (32, 58) to the ground point of the map tile and scale the sprite
at the SAME 1.5x pixel density as the gates and exit tiles of round 4 (1 art px = 2/3
world units) — so an oak 55 px tall stands about 37 world units tall (today's vector oak
is 37 units), a hair taller than a hero sprite.

CANVAS + ANCHOR — every prop is ONE file, 64 x 72, PNG-32, transparent background:
  - anchor (32, 58) = the pixel the game pins to the tile's ground point: the object stands
    ON that row (its lowest outline row is 58) and is centred on x = 32
  - rows 0-1 and cols 0-3 stay empty (transparent) on every prop
  - baked GROUND SHADOW: a flat dark ellipse rgba(6, 9, 13, 0.45) to the lower-right, under
    the ink outline, inside the canvas — centre about (35, 61), rx 15-19, ry 5.5-7 (each
    prop's block gives its own); it must never reach past row 68 (the canvas ends at
    row 71).
    EXCEPTION: node_fishing.png is WATER, not an object — no ground shadow there
  - 1 px ink outline #090b10 around the object silhouette; 4 stepped tones per material;
    ONE light source top-left ~45 degrees; 1 px rim on the lit edges; AO in the creases
  - no anti-aliasing, no gradient, no soft glow, no halo, no noise, no text, no watermark
  - no pure #ffffff, no pure #000000 (brightest #f1f5f9, darkest #090b10)
  - the game animates its own extras at runtime (see each prop) — never bake them in:
    no drifting sparkles, no ripples beyond the two painted rings, no glow aura around
    anything, no floating "+" sign, no tool or weapon leaning on the prop

#### FILES
  node_oak.png       gathering node "oak"     — the woodcutting node (glyph O)
  node_copper.png    gathering node "copper"  — the copper vein (glyph C)
  node_crystal.png   gathering node "crystal" — the Sinistral crystal vein (glyph X)
  node_fishing.png   fishing spot (glyph F)
  chest_closed.png   treasure chest, closed
  chest_open.png     the SAME chest, looted (lid up, mouth dark, no lock)

----- node_oak.png — OAK TREE (glyph O) — 64 x 72, anchor (32, 58) -----
A broad night-oak, the biggest prop of the set: it uses rows 3-58 and cols 7-57.
Trunk: 9 px wide, cols 28-36, rows 38-58, flaring to 12 px at the base, one root stub to
the left and one to the right; trunk tones highlight #7c4a22 on the left face, base
#5b3a1e, shade #3a2513 on the right face, deep #24170f under the crown; a 3 px soil
skirt #7c4a22 across cols 22-42 on rows 56-58.
Crown: three overlapping leaf lobes — left lobe a 14 px circle centred (18, 34), right
lobe a 14 px circle centred (46, 32), top lobe a 17 px circle centred (32, 20) — hard
lobed silhouettes (3-4 px leaf lobes, not smooth circles), 1 px ink outline all round.
Crown tones: base #14532d, light #166534 on the upper-left of each lobe, catch light
#22c55e in two or three 3 px clusters on the top-left of the left and top lobes, deep
#0b3520 in the under-crevices between lobes and along the bottom of the crown.
Ground shadow as in the contract (ellipse centred (35, 61), rx 19, ry 7).
No acorns, no animals, no glow.

----- node_copper.png — COPPER VEIN (glyph C) — 64 x 72, anchor (32, 58) -----
A low slate boulder split by copper nuggets: cols 15-49, rows 34-58.
Boulder: a jagged mound — the left shoulder rises from (15, 58) to a broken ridge at
(26, 34), a notch, then the higher right peak at (40, 37), falling to (49, 58).
Tones: lit top-left face #5d6776, base #48515f, shade #313946 on the right third,
deep #20262f along the base and inside the crack; 1 px ink outline.
Copper: a 2-3 px vein running up the lit face with four 3-4 px nuggets — #c98b44 with a
1-2 px #f0b46a glint on the upper-left of two nuggets and #7c4f22 deep at the bottom of
each; nothing bright on the shaded right side.
Ground shadow as in the contract (ellipse centred (35, 61), rx 17, ry 6).
No pick-axe, no cart, no glow.

----- node_crystal.png — SINISTRAL CRYSTAL VEIN (glyph X) — 64 x 72, anchor (32, 58) -----
A cluster of three angular blue shards growing out of a small slate rock — the crystal the
whole game is named after: cols 20-44, rows 24-58.
Rock base: #48515f, lit left face #5d6776, shade #313946, rows 50-58, cols 20-44,
1 px ink outline (the shard outlines merge into it).
Shards — a tall main spire leaning very slightly left, tip at (31, 24), 9 px wide at its
foot (row 52); a second shorter shard behind it to the right, tip at (39, 33); a small
third one to the left, tip at (24, 40). Each a clean faceted prism with three faces:
left facet #bae6fd (the lit edge of the cluster), front facet #38bdf8, right facet
#0ea5e9, deep #0b6ea8 at the foot where it meets the rock; 1 px ink outline on every
shard edge that faces the sky.
Ground shadow as in the contract (ellipse centred (35, 61), rx 16, ry 5.5).
The blue light the game casts on the ground is a runtime overlay: NO painted halo,
NO glow, NO drifting sparkles.

----- node_fishing.png — FISHING SPOT (glyph F) — 64 x 72, anchor (32, 58) -----
A ripple on the river with a float sitting in it. WATER, NOT AN OBJECT:
NO ground shadow, NO ink outline on the rings — the water inside and between the rings
stays fully TRANSPARENT so the river tile shows through.
Outer ripple ring: an ellipse centred (32, 59.5), rx 18, ry 6.75, 2 px thick — the
upper-left arc #bae6fd (lit), the lower-right arc #7dd3fc (shade), hard stepped pixels,
no anti-aliasing.
Inner ripple ring: an ellipse centred (32, 59.5), rx 9, ry 3.4, 1 px thick, #7dd3fc.
Float: a round red float, centre (32, 52), radius 3.5 — body #f87171, shade #dc2626 on
its lower-right, a 1-2 px glint #fef2f2 on its upper-left, 1 px ink outline #090b10
around the float ONLY. The game bobs it +-2 px at runtime — do not draw a second float,
no fishing line, no hook, no rod, no fish.

----- chest_closed.png — TREASURE CHEST, CLOSED — 64 x 72, anchor (32, 58) -----
A stout stave-bound chest, front three-quarter view, facing the viewer: cols 15-48,
rows 24-58.
Body: cols 15-48, rows 41-58 — oak #5b3a1e, lit left and top edge #7c4a22, right third in
shade #3f2a14, deep #2a1c0e along the base; one iron band across rows 48-50 (#9ca3af,
lit top row #cbd5e1, under row #64748b) with a 2 px rivet at each end; a vertical corner
strap on each side edge.
Lid (closed): a rounded cap across rows 24-41, the full width of the body, 2 px inset at
the top corners; #6b4423, a 2 px lit strip #8a5a2e along its top-left, shade #4a2e17
along the bottom curve; 1 px ink outline around the whole chest.
Lock: a 5 x 6 px brass plate centred on cols 29-33, rows 42-47 — #facc15 with a
2 px #fde68a highlight upper-left, #b45309 shade lower-right and a 2 px dark keyhole
#3a2b12.
Ground shadow as in the contract (ellipse centred (35, 61), rx 15.5, ry 5.5).

----- chest_open.png — TREASURE CHEST, LOOTED — 64 x 72, anchor (32, 58) -----
The SAME chest as chest_closed.png — same body, same colours, same footprint, same
shadow — with only these three changes:
  - the lid is flipped up BEHIND the body: a trapezoid from cols 18-45 at row 26 widening
    to cols 16-47 at row 42, #3f2a14 with its inner face #2a1c0e, the top rim lit
    #5b3a1e, 1 px ink outline
  - the body's mouth: a 6 px dark opening #0b0d12 across cols 17-46, rows 41-46, with a
    2 px inner lip #1a1a22 above it
  - the lock and its keyhole are GONE; the iron band and the rivets stay
No gold, no gems, no sparkle — the chest is empty.

#### ROUND 7 CHECKLIST
- [ ] 6 files, names exactly as listed; PNG-32 with a transparent background
- [ ] every canvas 64 x 72, anchor (32, 58): the prop stands ON row 58, centred on x 32
- [ ] the oak is the only prop filling the canvas (rows 3-58, cols 7-57); the veins and the
      chest stay small, in the middle of the canvas
- [ ] chest_closed.png and chest_open.png are the same chest: only the lid, the mouth and
      the lock differ
- [ ] baked ground shadow rgba(6, 9, 13, 0.45) to the lower-right, under the outline,
      never past row 68 — node_fishing.png has NO shadow (it is water)
- [ ] 1 px ink outline #090b10; 4 tones per material; top-left light with a 1 px rim
- [ ] no anti-aliasing, no gradient, no glow, no halo, no noise, no text, no watermark
- [ ] palettes only from that prop's block; no pure #ffffff, no pure #000000

### 9.2 ComfyUI prompts — the 6 props

> **Convert:** `-Pose prop` — pins the (32, 58) anchor row and bakes the shadow except on `node_fishing` (§11.1).

Prefix tail: `single small terrain object on plain pure white background`. One object, centred
horizontally, standing on its own base, generous white margin. The ground shadow is baked by
the pipeline later — **do not draw one**.

| Save as | Prompt |
|---|---|
| `node_oak.png` | `broad night oak tree, thick brown trunk flaring at the base with one root stub to each side, three overlapping round dark green leaf lobes forming a wide crown, the upper left of each lobe lit, a few bright leaf clusters on the top left of the crown, deep shadow under the crown, full height of the frame` |
| `node_copper.png` | `low jagged slate boulder split by copper nuggets, a broken ridge rising to a higher right peak, a thick copper vein running up the lit face with four copper nuggets, a dark crack down the middle, small, sitting low in the frame` |
| `node_crystal.png` | `cluster of three angular pale-blue crystal shards growing out of a small slate rock, one tall main spire leaning slightly left, a shorter shard behind it to the right, a small shard to the left, clean faceted prisms, lit left facets, deep blue at the foot, small, sitting low in the frame` |
| `node_fishing.png` | `concentric elliptical water ripple rings seen from a low angle, two hard thin ripple rings, a small round red fishing float sitting in the centre with a pale glint on its upper left, small, sitting low in the frame` |
| `chest_closed.png` | `stout stave-bound wooden treasure chest, front three-quarter view facing the viewer, rounded closed lid, an iron band across the front with a rivet at each end, a brass lock plate with a dark keyhole in the centre, small, sitting low in the frame` |
| `chest_open.png` | `the same stout stave-bound wooden treasure chest, front three-quarter view facing the viewer, the lid flipped up behind the body, a dark empty mouth across the top of the body, iron band and rivets, small, sitting low in the frame` |

**Special cases to keep in mind:**
- `node_fishing.png` is **water**: no ground shadow, and the water between the rings must end
  up transparent (the river tile shows through) — that is a post-process step the converter
  cannot do yet.
- `chest_closed` / `chest_open` must read as **the same chest** — keep the seed, the prompt
  head and the framing identical; only the lid, the mouth and the lock change.
- The oak is the only prop that fills the frame; the veins and the chest stay small.

---

## 9A. ROUND 4.2 & 7.2 — MISSING GATES, LANDMARKS & WORLD STATION PROPS (11 prompts, 2026-12-18 inbox)

> ⏸ **PAUSED under D121** — 2D on hold; not counted in the 89-file total (§12).

**Sheet:** 11 new files — 4 gates & landmarks (use the **§2.2 gate prefix** + **Round 4 negatives**)
and 7 world props & crafting stations (use the **§2.2 prop prefix** + **Round 7 negatives**). These
are the physical stations of the 10-POI map plan (`GENERAL_BIBLE.md` §4.2) and the new Red / Blue
chest pair.

### 9A.1 Gates & landmarks (4)

- **`gate_phenomenon_rift`**: `tall jagged obsidian stone archway standing split open in highland slate, pale cobalt-blue vertical dimensional fracture crack humming inside the dark void arch, frost-rimed weathered pillars, single building isolated on plain pure white background`
- **`landmark_watchtower`**: `squat fortified dark slate stone warden watchtower with iron-barred slit windows, wooden shingle roof overhang, cold tarnished brass signal bracket mounted beside the heavy oak door, single building isolated on plain pure white background`
- **`landmark_chapel`**: `narrow bleak gothic grey-stone covenant chapel with steep pitched slate roof, small rose iron-lattice window glowing faint cold violet, pointed bell gable, heavy oak double doors, single building isolated on plain pure white background`
- **`landmark_foundry`**: `heavy soot-blackened brick and riveted iron foundry smithy building with tall smoking stone chimney stack, wide arched furnace mouth glowing dull ember orange inside, iron crane hook over doorway, single building isolated on plain pure white background`

### 9A.2 World props & crafting stations (7)

- **`prop_forge_anvil`**: `heavy horned blackened-iron blacksmith anvil mounted on thick charred oak stump beside small glowing ember coal brazier bucket, single small terrain object on plain pure white background`
- **`prop_apothecary_still`**: `compact weathered dark oak alchemist table holding copper alembic condenser coil over small glass distillation flask, single small terrain object on plain pure white background`
- **`prop_campfire_hearth`**: `ring of soot-darkened field stones around low burning orange-amber wood embers with simple iron tripod spit, single small terrain object on plain pure white background`
- **`prop_farm_plot`**: `small timber-bordered square raised garden bed filled with damp dark furrowed peat soil and pale green herb sprouts, single small terrain object on plain pure white background`
- **`prop_task_board`**: `tall weathered dark timber village notice post with pitched wooden rain hood and three pinned parchment bounty notices, single small terrain object on plain pure white background`
- **`prop_chest_blue`**: `heavy iron-bound dark blue painted timber treasure chest with bright silver-blue lockplate and crisp beveled lid, closed front three-quarter view, single small terrain object on plain pure white background`
- **`prop_chest_red`**: `weathered crimson-lacquered iron-strapped dungeon chest with dull tarnished brass clasp, closed front three-quarter view, single small terrain object on plain pure white background`

**Checklist:** 11 files exactly named as listed · gates / landmarks follow the Round 4 canvas and
anchor rules · props follow Round 7 (`64 x 72`, anchor `(32, 58)`, baked shadow) · `prop_chest_red`
is the missing Red Chest counterpart of the shipped blue chest.

## 10. ROUND 8 — THE BODY ANIMATION SET (103 frames per body + the layer sets)

> ⛔ **Retired under D121 / D126 (2026-12-17)** — the 3D pivot replaces this round (one universal
> rig + animation clips, §14). Kept for history only; nothing in it is generated any more.
>
> **Status: spec — nothing generated yet** (D108–D111, `docs/ROADMAP.md`).
> **Locked** numbers come from code that already ships (`GEOM`, `GRID_*_EMBLEM`, the `DESCRIPTORS`
> colours and the `draw*` pin rules in `src/render/gearLayers.js`) — they must not drift.
> *(proposed)* numbers are this spec's layout proposal for frames that have no shipped
> counterpart yet: they lock the moment the first accepted frame of that stance is converted,
> exactly the way §1.2 did for D102.

Why this round exists: a shipped base body is **13 static files** (2 world frames per facing, 4
battle poses). Round 8 turns the body into a real pixel actor — 103 authored frames per body,
each with its own anchor row — and moves **everything a hero wears** off the canvas into **layer
assets**: the outfit, the hair / hood and one PNG overlay per gear piece, so the game composites
`body → hair → outfit → hood → armor → accessory → shield → weapon` (§10.3) and both the code
wardrobe (`heroSprites.js`) and the code-drawn gear (`gearLayers.js`, D102) become the fallback.

### 10.0 What one body costs

| View | Canvas | Stances (frames) | Authored |
|---|---|---|---|
| `world_down` | 48×60 | idle 6 · walk 8 | 14 |
| `world_up` | 48×60 | idle 6 · walk 8 | 14 |
| `world_right` | 48×60 | idle 6 · walk 8 | 14 |
| `world_left` | 48×60 | **mirror of `world_right`** — derived, never authored | 0 (14 derived) |
| `battle_rear` | 66×78 | idle 6 · attack 8 · cast 7 · hit 4 · guard 3 · downed 2 · victory 6 | 36 |
| `battle_side` (facing right) | 66×78 | idle 6 · attack 8 · cast 7 · hit 4 | 25 |
| **per body** | | | **103** (+14 derived mirrors) |

Two bodies → **206 authored body PNGs** + 28 derived `world_left` files (was 438 + 60 with six
painted heroes — D113).
Gear overlays: 18 layers × 103 frames = **1,854 PNGs**, derived from ~108 raw item generations
(§10.4.1).
Wardrobe layer sets (§10.4.2, D114, **spec only**): `outfit_a` · `outfit_b` · `hood_a` ·
`hood_b` · `hair_short_a` · `hair_short_b` · `hair_long_b` — 7 sets × 103 frames = 721 layer
PNGs, one generation per wrapped frame.

The body `world_up` frame keeps the D102 rule: the mantle covers the back, so **armour, shield
and weapon overlays for `world_up` are fully transparent frames** (they exist so the loader path
is uniform) — only the accessory emblem has pixels there. The hair / hood layer still shows on
`world_up` (back of the head).

### 10.1 File names, frame indices and the legacy map

Frames are 0-based (`0 … n−1`) and always loop. A body lives in its own folder
(`assets/sprites/bases/body_<b>/`), the name is the contract:

```
body_<b>_world_down_idle_0.png      … _idle_5.png
body_<b>_world_down_walk_0.png      … _walk_7.png
body_<b>_world_up_*  ·  body_<b>_world_right_*  ·  body_<b>_world_left_*  (derived mirror)
body_<b>_battle_rear_idle_0.png     … _idle_5.png
body_<b>_battle_rear_attack_0.png   … _attack_7.png
body_<b>_battle_rear_cast_0.png     … _cast_6.png
body_<b>_battle_rear_hit_0.png      … _hit_3.png
body_<b>_battle_rear_guard_0..2.png · _downed_0..1.png · _victory_0..5.png
body_<b>_battle_side_idle_0..5.png · _attack_0..7.png · _cast_0..6.png · _hit_0..3.png
```

`<b>` = the body tag: **`a`** (male — kael · torin · soren · bram) or **`b`** (female — lyra ·
vesper), D113. A **layer** uses the same `<view>_<stance>_<n>` tail under
`assets/sprites/overlays/<layer>_…` (§10.3), so one frame is `body_a_world_down_idle_0.png` +
`outfit_a_world_down_idle_0.png` + `hair_short_a_…` + … .

**The six per-hero sets are retired (D113):** `body_kael_*` / `body_lyra_*` / … are no longer
authored — a hero is a **body + a layer stack** (§10.3).

**Legacy map — the 13 shipped files become frame 0 of their stance** (no file is orphaned):

| Shipped today (Rounds 1–2, per body) | Becomes |
|---|---|
| `dir_body_<b>_down_0.png` | `body_<b>_world_down_idle_0.png` |
| `dir_body_<b>_down_1.png` | `body_<b>_world_down_walk_0.png` |
| `dir_body_<b>_up_0.png` / `_up_1.png` | `world_up_idle_0` / `world_up_walk_0` |
| `dir_body_<b>_right_0.png` / `_right_1.png` | `world_right_idle_0` / `world_right_walk_0` |
| `dir_body_<b>_left_0.png` / `_left_1.png` | `world_left_idle_0` / `world_left_walk_0` (mirror) |
| `body_<b>.png` | `battle_rear_idle_0.png` |
| `body_<b>_attack.png` · `_cast.png` · `_hit.png` | `battle_rear_attack_0` · `_cast_0` · `_hit_0` |
| `body_<b>_bust.png` | unchanged — 90×90, ×3 crop of `down_0` (cols 9–38, rows 0–29) |

The accepted `_1` frames (the converter's `MakeWalk1` — 1 px bob + leg stride) are the **first
walk frame** of the new set; frames 1–5 of each walk and 1–3 of each idle are new. The six
retired `dir_hero_<id>_*` / `hero_<id>_*` files are not remapped.

### 10.2 The anchor contract, per frame

§1.2 still holds for every authored frame — both fist centres sit on their anchor pixel (±1 px)
**for that frame**. What changes in Round 8: an anchor is no longer a property of the *stance*,
it is a property of the **frame**:

```
frame anchor = stance frame-0 anchor (locked tables below) + the frame's motion offset (§10.2.3 – §10.2.4)
```

Which hand is which: **weapon hand** = the viewer's-right hand in `world_down`, `world_up` and
`battle_rear`; the **leading** (bigger-x) hand in `world_right` / `battle_side`; `world_left` is
`world_right` mirrored, so its anchors are `x' = 47 − x`. The other hand is the **off-hand**.

#### 10.2.1 WORLD 48×60 — stance frame-0 anchors (**locked**, `GEOM.world`)

| View | Weapon hand | Off-hand |
|---|---|---|
| `world_down` | (35, 40) | (13, 39) |
| `world_up` | (35, 40) | (13, 39) |
| `world_right` | (34, 34) | (16, 38) |
| `world_left` (= mirror) | (13, 34) | (31, 38) |

Chest for the armour layer: `cx − (side ? 6 : 8), 26 + bob`, size `side ? 12 : 16` × 16 (the live
`drawArmor` rect). Emblem anchors, relative to `(cx, bob)` — cell 2 (locked, `GRID_WORLD_EMBLEM` /
`GRID_WORLD_EMBLEM_SIDE`): harp `[3,35]` · ring `[9,33]` · crest `[−12,23]` · sigil `[−2,26]`
(front views) and harp `[0,35]` · ring `[2,30]` · crest `[−5,23]` · sigil `[−2,26]` (side).

#### 10.2.2 BATTLE 66×78 — stance frame-0 anchors

| Stance | Weapon hand | Off-hand | Lean `[dx, dy]` | Lock |
|---|---|---|---|---|
| idle | (50, 44) | (18, 49) | `[0, 0]` | locked (`GEOM.battle`) |
| attack | (45, 39) | (21, 46) | `[3, −3]` | locked |
| cast | (48, 36) | (19, 47) | `[1, −2]` | locked |
| hit | (42, 50) | (13, 51) | `[−5, 2]` | locked |
| guard | (49, 42) | (20, 45) | `[0, 1]` | *(proposed)* |
| downed | (44, 63) | (20, 63) | `[0, 10]` | *(proposed)* |
| victory | (50, 36) | (20, 47) | `[0, −1]` | *(proposed)* |

`battle_side` (facing right, 66×78, same chest + emblem rules) — **all rows *(proposed)***:

| Stance | Weapon hand | Off-hand | Lean `[dx, dy]` |
|---|---|---|---|
| idle | (48, 44) | (24, 49) | `[0, 0]` |
| attack | (55, 40) | (27, 47) | `[3, −3]` |
| cast | (50, 37) | (26, 45) | `[1, −2]` |
| hit | (40, 50) | (20, 51) | `[−5, 2]` |

Chest for the battle armour layer: `cx − 12, 30 + ly`, size 24 × 22, with `cx = 33 + lean[0]`,
`ly = lean[1]` (the live `drawBattleGrid` rect). Emblem anchors relative to `(cx, ly)`, cell 3
(locked, `GRID_BATTLE_EMBLEM`): harp `[3,39]` · ring `[11,24]` · crest `[−17,26]` · sigil
`[−3,29]`. `battle_side` emblems are *(proposed)*: harp `[1,40]` · ring `[3,30]` · crest
`[−6,26]` · sigil `[−2,29]` — lock them on the first accepted `battle_side` frame.

#### 10.2.3 WORLD per-frame anchors *(proposed)* — 48×60

`world_down` / `world_up` (same rows for both; base (35,40) / (13,39)):

| Frame | Stance | bob | Weapon hand | Off-hand |
|---|---|---|---|---|
| 0 | idle | 0 | (35, 40) | (13, 39) |
| 1 | idle | −1 | (35, 39) | (13, 38) |
| 2 | idle | −1 | (35, 39) | (13, 38) |
| 3 | idle | −1 | (35, 39) | (13, 37) |
| 4 | idle | 0 | (35, 40) | (13, 38) |
| 5 | idle | 0 | (35, 40) | (13, 39) |
| 0 | walk | 0 | (35, 40) | (13, 39) |
| 1 | walk | −1 | (35, 39) | (13, 38) |
| 2 | walk | −1 + weapon swing | (35, 38) | (13, 38) |
| 3 | walk | 0 | (35, 40) | (13, 39) |
| 4 | walk | 0 | (35, 40) | (13, 39) |
| 5 | walk | −1 | (35, 39) | (13, 38) |
| 6 | walk | −1 + off swing | (35, 39) | (13, 37) |
| 7 | walk | 0 | (35, 40) | (13, 39) |

`world_right` (base (34,34) / (16,38); `world_left` = `47 − x`):

| Frame | Stance | Weapon hand | Off-hand |
|---|---|---|---|
| 0 | idle | (34, 34) | (16, 38) |
| 1 | idle | (34, 33) | (16, 37) |
| 2 | idle | (34, 33) | (16, 37) |
| 3 | idle | (33, 33) | (16, 37) |
| 4 | idle | (34, 34) | (16, 37) |
| 5 | idle | (34, 34) | (16, 38) |
| 0 | walk | (36, 34) | (15, 38) |
| 1 | walk | (35, 33) | (16, 37) |
| 2 | walk | (34, 33) | (17, 37) |
| 3 | walk | (32, 34) | (18, 38) |
| 4 | walk | (34, 34) | (17, 38) |
| 5 | walk | (35, 34) | (16, 38) |
| 6 | walk | (35, 33) | (16, 37) |
| 7 | walk | (36, 33) | (15, 37) |

The `bob` column is what the armour layer uses (`26 + bob`); an emblem rides the same bob
(`bob + ap[1]`, §10.2.1).

#### 10.2.4 BATTLE per-frame anchors *(proposed)* — 66×78

`battle_rear` — weapon hand / off-hand:

| Stance | f0 | f1 | f2 | f3 | f4 | f5 | f6 | f7 |
|---|---|---|---|---|---|---|---|---|
| idle (6) | 50,44 / 18,49 | 50,43 / 18,48 | 50,43 / 18,48 | 50,43 / 18,47 | 50,44 / 18,48 | 50,44 / 18,49 | — | — |
| attack (8) | 48,42 / 23,48 | 47,41 / 22,47 | 46,40 / 22,47 | 45,39 / 21,46 | 44,38 / 21,46 | 45,39 / 21,46 | 47,42 / 22,48 | 49,43 / 22,48 |
| cast (7) | 50,42 / 21,51 | 50,40 / 20,50 | 49,39 / 20,49 | 48,36 / 19,47 | 48,36 / 19,47 | 48,37 / 19,47 | 49,38 / 20,49 | — |
| hit (4) | 42,50 / 13,51 | 40,51 / 12,52 | 41,51 / 12,52 | 43,50 / 13,51 | — | — | — | — |
| guard (3) | 49,42 / 20,45 | 49,43 / 20,46 | 49,43 / 20,46 | — | — | — | — | — |
| downed (2) | 45,55 / 21,55 | 44,63 / 20,63 | — | — | — | — | — | — |
| victory (6) | 50,36 / 20,47 | 50,36 / 20,46 | 50,36 / 20,45 | 50,36 / 20,45 | 50,36 / 20,46 | 50,36 / 20,47 | — | — |

`battle_side` — weapon hand / off-hand:

| Stance | f0 | f1 | f2 | f3 | f4 | f5 | f6 | f7 |
|---|---|---|---|---|---|---|---|---|
| idle (6) | 48,44 / 24,49 | 48,43 / 24,48 | 48,43 / 24,48 | 48,43 / 24,47 | 48,44 / 24,48 | 48,44 / 24,49 | — | — |
| attack (8) | 52,43 / 26,48 | 53,42 / 26,48 | 54,41 / 27,47 | 55,40 / 27,47 | 56,39 / 27,47 | 55,40 / 27,47 | 53,43 / 26,49 | 49,44 / 25,49 |
| cast (7) | 51,43 / 27,49 | 51,41 / 26,48 | 50,40 / 26,47 | 50,37 / 26,45 | 50,37 / 26,45 | 50,38 / 26,46 | 50,39 / 26,47 | — |
| hit (4) | 40,50 / 20,51 | 38,51 / 19,52 | 39,51 / 19,52 | 41,50 / 20,51 | — | — | — | — |

The stance `lean` (§10.2.2) drives the armour rect of every frame of that stance
(`cx − 12, 30 + ly`, 24 × 22) and the emblem row (`ly + ap[1]`).

#### 10.2.5 The ceiling rule (a hard canvas limit, not a style note)

The tallest gear silhouette is the **rod / censer cage: 36 px above a battle hand anchor, 32 px
above a world anchor** (`drawBattleWeaponGrid`, `drawWorldWeaponGrid`). So:

- **no battle frame may put a weapon-hand anchor above y 36** — that is exactly why the cast apex
  *holds* at `(48, 36)` for two frames instead of floating higher, and why the victory fist pump
  rises in the **off-hand** while the weapon hand stays at y 36;
- **no world frame may put a hand above y 32** (`world_right` f3 at (32, 34) is as low as the
  swing goes; its rod tip lands on row 2).

A frame that breaks the ceiling clips its own overlay — the converter should reject it (§11).

### 10.3 The layer stack — outfit, hood, hair and the 18 gear overlays

**What a layer is:** a transparent PNG on the **same canvas and in the same coordinate space as
the body frame** (48×60 world, 66×78 battle), at the body frame's own origin — **never cropped,
re-centred or feet-lined on its own**. The game composites the stack at one origin, so a layer
lands where its pixels are and a frame's `world_left` mirror needs nothing extra (D114, §1.2).

**Stack, bottom → top** (every frame):

| # | Layer | Source | Sets |
|---|---|---|---|
| 1 | **body** | the two mannequins (§3 / §4) | `body_a` · `body_b` |
| 2 | **hair** | layer asset (D114) | `hair_short_a` · `hair_short_b` · `hair_long_b` |
| 3 | **outfit** | layer asset (D114) | `outfit_a` · `outfit_b` |
| 4 | **hood** | layer asset (D114) | `hood_a` · `hood_b` (kael · soren · vesper — replaces the hair) |
| 5 | **armor** | gear overlay | the 4 `armor` layers (§10.3.1) |
| 6 | **accessory** | gear overlay | the 4 `accessory` layers |
| 7 | **shield** | gear overlay | `shield_kite` |
| 8 | **weapon** | gear overlay | the 9 `weapon` layers |

- **One shared outfit set per body, tinted per hero** — not six per-hero sets: `outfit_a` serves
  kael · torin · soren · bram, `outfit_b` serves lyra · vesper. The converter tints a layer from
  the hero's palette (`cloak` `accent` `hair` `hairHi`), so the same pixels read crimson on Kael,
  plum-silver on Lyra, green-brown on Torin (§10.4.2).
- **Layers land one at a time:** when `<layer>_<view>_<stance>_<n>.png` is loaded the renderer
  blits it; when it is not, the code-drawn equivalent (the `heroSprites.js` wardrobe for outfit ·
  hair · hood, `gearLayers.js` for gear) draws instead. Nothing has to ship in one drop.
- `world_up`: the outfit cloak covers the back, so **armour, shield and weapon overlays are empty
  frames** there; hair / hood still show (back of the head) and the accessory emblem rides the
  mantle.
- The **portrait** is the shared body bust (`body_<b>_bust.png`) with the hair or hood layer on
  top — one portrait recipe for all six heroes.
- The **code wardrobe is mandatory** while the base body is naked: the mannequin is `unclothed`
  (D113), so an outfit-less frame would show bare skin in game. `heroSprites.js` drops its own
  anatomy and draws the outfit / hair / hood from the palette at the D102 grid until a layer PNG
  replaces it.
- The wardrobe layer sets are **spec only** (D114, §10.4.2): the 18 gear overlays (§10.3.1) come
  first, the outfit · hood · hair sets follow in the order of §10.6.

#### 10.3.1 The 18 gear overlay layers

Files: `assets/sprites/overlays/<layer>_<view>_<stance>_<n>.png` — 18 layers × 103 frames =
**1,854 PNGs**.

| # | Layer | Slot · family | Key colours (locked, `DESCRIPTORS`) |
|---|---|---|---|
| 1 | `flame_brand` | weapon · sword | blade `#fb923c` · edge `#fdba74` · grip `#7c2d12` · guard `#f59e0b` |
| 2 | `glacier_blade` | weapon · sword (big) | blade `#bae6fd` · edge `#e0f2fe` · grip `#1e3a5f` · guard `#94a3b8` |
| 3 | `viper_dagger` | weapon · dagger | blade `#4ade80` · edge `#bbf7d0` · grip `#14532d` · guard `#166534` |
| 4 | `storm_staff` | weapon · rod | orb `#a78bfa` · glow `#e9d5ff` · shaft `#6b4f35` · cage `#334155` |
| 5 | `hunters_bow` | weapon · bow | limb `#8c6239` · string `#cbd5e1` · arrow `#bef264` |
| 6 | `sunlit_spear` | weapon · spear | blade `#fcd34d` · edge `#fef3c7` · shaft `#78573a` |
| 7 | `alchemist_flask` | weapon · censer | orb `#5eead4` · glow `#ccfbf1` · shaft `#6b4f35` · cage `#334155` |
| 8 | `valkyrie_halberd` | weapon · halberd | blade `#e0f2fe` · edge `#93c5fd` · shaft `#78573a` |
| 9 | `eclipse_katana` | weapon · katana | blade `#4c1d95` · edge `#c4b5fd` · grip `#1e1b4b` · guard `#7c3aed` |
| 10 | `knights_plate` | armor · plate | base `#94a3b8` · light `#e2e8f0` · dark `#475569` · trim `#c9a25e` |
| 11 | `crimson_robe` | armor · robe | base `#991b1b` · light `#dc2626` · dark `#450a0a` · trim `#f59e0b` |
| 12 | `ranger_vest` | armor · vest | base `#7c5a3a` · light `#a8845c` · dark `#3f2d1e` · trim `#c9a25e` |
| 13 | `glacial_mail` | armor · mail | base `#7d93a8` · light `#bae6fd` · dark `#334155` · trim `#e0f2fe` |
| 14 | `silver_charm` | accessory · harp | base `#e5e7eb` · glow `#f8fafc` |
| 15 | `volt_ring` | accessory · ring | base `#fde047` · glow `#f1f5f9` (code says `#ffffff` — pure white is keyed out, §11.3) |
| 16 | `lion_crest` | accessory · crest | base `#f59e0b` · glow `#fde68a` |
| 17 | `sinistral_sigil` | accessory · sigil | base `#a855f7` · glow `#e9d5ff` |
| 18 | `shield_kite` | off-hand · kite shield | rim `#c8d2e0` · hi `#f1f5f9` · shade `#8996a8` · dark `#475569` · field `#7f1d1d` · fieldHi `#991b1b` · boss `#c9a25e` · bossHi `#fde68a` |

**Pin rules** — these are the coordinates the live `gearLayers.js` paints at, so an overlay pixel
lands exactly where the code-drawn piece lands today:

| Layer kind | Pins to | World front view | World side view | Battle |
|---|---|---|---|---|
| weapon | the grip pixel onto the frame's **weapon-hand** anchor | `(hand)` | `(hand)` | `(hand)` |
| `shield_kite` | the kite's top-centre onto the **off-hand** anchor | `drawKite(off−1, off−12, 21 rows, half 6, taper 7)` | edge-on sliver at `off` | `drawKite(off, off−13, 25 rows, half 7, taper 9)` — `sword_shield` archetype only |
| armour | collar-centre onto the chest rect | `(cx − 8, 26 + bob, 16 × 16)` | `(cx − 6, 26 + bob, 12 × 16)` | `(cx − 12, 30 + ly, 24 × 22)` |
| accessory | the medallion centre onto the **emblem anchor** | `(cx + ap[0], bob + ap[1])`, cell 2 | same, side table, cell 2 | `(cx + ap[0], ly + ap[1])`, cell 3 |

Other pin rules:

- `world_up`: **armour, shield and weapon overlays are empty frames** (transparent, 48×60);
  the emblem overlay is drawn on the mantle.
- `world_left` overlays are **mirrors of `world_right`** (`x' = 47 − x`) — derived, never authored.
- Every overlay carries its own 1 px ink outline `#090b10` — added by the converter, not by
  Comfy; interior lines use the material's deep tone.
- No armour overlay may exceed its chest rect, and no weapon overlay may break the ceiling rule
  (§10.2.5).
- `viper_dagger` in the off-hand too, when the archetype is dual-wield (Vesper): the second blade
  pins to the **off-hand** anchor; `hunters_bow` puts the limb in the leading hand and the string
  hand on the **off-hand** anchor.

### 10.4 ComfyUI prompts — the 103 body frames

Full positive prompt = **§2.2 prefix** + `, ` + the **body line** of §3.4 (Body A) or §4.2
(Body B) + `, ` + the **stance tail** + `, ` + the **frame modifier**. Negative = §2.3 core
negative + the §2.3 mannequin add. Size **896×1152** (§2.5 — the same as Rounds 1–2, so the
accepted frame 0 stays the reference), one generation per frame.

**Lock the set:** one **seed per body** for all 103 frames, plus the accepted
`body_<b>_world_down_idle_0.png` attached as the reference (IP-Adapter / pose ControlNet) so the
skeleton, the proportions and the skin ramp do not drift. Re-roll only the individual frame that
fails — never the whole set. **The frames are naked mannequins** (D113): no garment words at
all — clothes, hair and the hood are layer assets (§10.4.2).

**Comfy must NOT draw here:** clothing, hair, a hood, gear of any kind, the ground shadow, the
ink outline, glow or spell specks, **motion blur, afterimages, speed lines or a swing arc** — the
motion reads through limb positions alone.

| View · stance | Stance tail |
|---|---|
| `world_down_idle` | facing the viewer, standing idle, arms hanging relaxed with a small gap from the torso, level shoulders, empty open hands, smooth featureless torso, minimal neutral face with two small dark eyes |
| `world_down_walk` | facing the viewer, walking straight toward the viewer, arms swinging naturally at the sides, empty open hands |
| `world_up_idle` | seen from behind, back view, standing idle, smooth bare back, arms relaxed at the sides, empty hands |
| `world_up_walk` | seen from behind, back view, walking away from the viewer, arms swinging naturally, empty hands |
| `world_right_idle` | side profile facing right, standing idle, smooth bald head, arms relaxed at the sides, empty hands |
| `world_right_walk` | side profile facing right, mid-walk, leading arm swinging forward with an empty hand, trailing arm back |
| `battle_rear_idle` | seen from behind, rear view, standing idle, arms relaxed at the sides, empty hands |
| `battle_rear_attack` | seen from behind, rear view, forward lunge, torso twisted to the left, weapon arm reaching out and up to the upper left, empty fist, feet planted |
| `battle_rear_cast` | seen from behind, rear view, both arms raised high, hands empty |
| `battle_rear_hit` | seen from behind, rear view, recoil, torso leaning back, arms flung wide, empty hands |
| `battle_rear_guard` | seen from behind, rear view, braced crouch, off arm across the chest, weapon arm forward and low, empty hands |
| `battle_rear_downed` | seen from behind, rear view, collapsed onto one knee, head bowed, both empty hands on the ground |
| `battle_rear_victory` | seen from behind, rear view, standing tall, off arm rising, empty fist raised |
| `battle_side_*` | side profile facing right, rear-quarter battle stance — the `battle_rear_*` tail of that stance, re-aimed to the right (attack: lunge to the right, weapon arm swinging from behind to the upper right) |

**Frame modifiers** — appended as the last clause:

| Stance | f0 | f1 | f2 | f3 | f4 | f5 | f6 | f7 |
|---|---|---|---|---|---|---|---|---|
| idle (6) | rest pose | inhale, chest 1 px higher, shoulders shift 1 px left | chest high, weight onto the other leg | weight held, shoulders easing back | exhale, chest 1 px lower | settle back to rest | — | — |
| walk (8) | contact — left foot forward | down — weight onto the left foot, body 1 px lower | passing — right knee rising | push — right foot planted, left heel lifting | contact — right foot forward | down — weight onto the right foot, body 1 px lower | passing — left knee rising | push — left foot planted, right heel lifting |
| attack (8) | wind-up, torso twisted left, weapon arm back and low | coil deeper, shoulder dropped, weight on the back foot | rising swing | apex — arm reaching out and up | full extension | follow-through — arm past the apex, torso carried forward | recoil | recover toward the stance |
| cast (7) | gathering, both arms low | hands rising to the waist, elbows out | arms rising | apex — both arms raised high | hold at the apex | hold easing — arms 1 px lower | settle | — |
| hit (4) | impact — torso leaning back | pushed further back, arms flung | peak — head snapped back, weight on the back foot | recover | — | — | — | — |
| guard (3) | brace | settle 1 px down | hold, braced | — | — | — | — | — |
| downed (2) | knee dropping, torso falling | collapsed onto one knee, head bowed | — | — | — | — | — | — |
| victory (6) | off-fist rising | off-fist at shoulder height | off-fist raised high | hold — fist raised, chest out | off-fist lowering | settle back to rest | — | — |

World-idle/world-walk modifiers are the same leg and arm beats seen from the front, back or
profile of that view; the weapon hand always stays the viewer's-right hand in `down` / `up` /
`battle_rear` and the leading hand in `right` / `battle_side`.

#### 10.4.1 ComfyUI prompts — the 18 overlay layers (~108 raw item generations)

An overlay is generated as **the item alone**, once per **angle family** — the 103 frame files of
a layer are then *derived* by the converter, which pins the same angle image at each frame's
anchor row (§10.3). That is what keeps Round 8 tractable.

- Tail: the Round 5 gear-icon description of that piece (§7.1 — the silhouette + hex block of
  `gear_<id>`) + `, ` + the angle clause + `, single object, isolated on plain pure white
  background, no hands, no figure, no shadow, no frame, no text` (the Round 5 tail).
- Negative: §2.3 core negative — nothing new.
- Size **512×512**, one **seed per layer**.
- **Angle families** — weapons 8: `world_front` · `world_side` · `battle_rear_idle` ·
  `battle_rear_windup` · `battle_rear_strike` · `battle_side_idle` · `battle_side_windup` ·
  `battle_side_strike`; armour, accessories and the shield 4: `world_front` · `world_side` ·
  `battle_rear` · `battle_side`. **9 × 8 + 4 × 4 + 4 × 4 + 4 = 108 generations → 1,854 files.**

| Angle clause | Meaning |
|---|---|
| `world_front` / `battle_rear_idle` | upright, grip at the bottom, blade / head at the top |
| `world_side` / `battle_side_idle` | the same piece seen from the side, grip at the bottom |
| `…_windup` | the same piece tilted about 30° back to the left, grip at the bottom |
| `…_strike` | the same piece tilted about 30° forward to the right, grip at the bottom |
| armour / accessory / shield | one front view and one side view for the world, one rear and one side view for battle — no angles, the pin rule places them |

The converter writes the 103 files of a layer from its 4–8 angle PNGs; a frame whose stance uses an
angle family the layer does not have falls back to the stance's `idle` angle.

#### 10.4.2 ComfyUI prompts — the outfit, hood and hair layer sets (D114, spec only)

The wardrobe layers **wrap the body**, so they are not generated as a free-standing object: each
layer is generated **on the body frame it must fit**, then isolated.

**Recipe (one layer, one frame):**

1. Load the accepted **body frame** (`body_<b>_<view>_<stance>_<n>.png`, or the 896×1152 raw PNG
   it was converted from) as the img2img / ControlNet source — the same OpenPose / Depth guide as
   that frame, so the pose cannot move.
2. Positive = §2.2 prefix + `, ` + the **layer line** below + `, ` + the pose tail of that stance
   (§10.4) + `, ` + the frame modifier. **Denoise 0.45–0.6** (never 1.0): the body stays where it
   is, only clothes / hair appear on it.
3. Negative = §2.3 core negative + the §2.3 BACK / PROFILE view negative of that pose class.
4. **Isolate the layer** = the dressed frame **minus** the body frame (every pixel the body
   already owned stays transparent), then quantise to that layer's palette. The converter does
   this in its **layer mode** (`-Pose layer -Base body_a_down` — ✅ landed 2026-12-17, §11.4 gap 9;
   `-Tint <hero>` pre-tints to one hero's ramp, `-Tint neutral` — the default — writes the neutral
   cloth / hair ramp so the per-hero tint can happen at draw time, an open question for S3/S4):
   - no background flood fill, **no crop, no re-centre, no feet line, no ground shadow**,
   - no `MakeWalk1`, no bust, no mirror of its own (`world_left` is mirrored afterwards),
   - the body frame's exact canvas and origin are kept,
   - tint from the hero palette (`cloak` · `accent` · `hair` · `hairHi`, §10.3),
   - write `assets/sprites/overlays/<layer>_<view>_<stance>_<n>.png`.
5. Pieces that do **not** wrap the body (a shield, a bow limb, a staff) keep the
   item-alone-on-white path of §10.4.1 — the wrapper recipe is for clothes and hair.

**Layer lines (constant per layer — swap the pose tail per frame):**

| Layer | Positive line | Tint from |
|---|---|---|
| `outfit_a` | `plain medieval tunic, leather belt, trousers, leather boots, short shoulder cloak, simple flat shapes, no armour, no emblem` | `cloak` (cloak + tunic body) · `accent` (buckle, trim) |
| `outfit_b` | `long plain tunic with a skirted hem, leather belt, leggings, leather boots, short shoulder cloak, simple flat shapes, no armour, no emblem` | `cloak` · `accent` |
| `hair_short_a` | `short cropped hair, flat colour blocks, hair only` | `hair` · `hairHi` |
| `hair_short_b` | `short hair pulled back, flat colour blocks, hair only` | `hair` · `hairHi` |
| `hair_long_b` | `long straight hair falling to the mid back, flat colour blocks, hair only` | `hair` · `hairHi` |
| `hood_a` | `raised cloth hood covering the head and casting the face into shadow, two small dark eye pixels only, flat shapes` | `cloak` · `accent` (edge trim) |
| `hood_b` | `raised cloth hood covering the head and casting the face into shadow, two small dark eye pixels only, flat shapes` | `cloak` · `accent` (edge trim) |

**Which hero wears what** (spec — the `heroSprites.js` code wardrobe is the fallback until the
layer PNG lands):

| Hero | Body | Outfit | Hair / hood |
|---|---|---|---|
| Kael | `a` | `outfit_a` | `hood_a` |
| Torin | `a` | `outfit_a` | `hair_short_a` |
| Soren | `a` | `outfit_a` | `hood_a` |
| Bram | `a` | `outfit_a` | `hair_short_a` |
| Lyra | `b` | `outfit_b` | `hair_long_b` |
| Vesper | `b` | `outfit_b` | `hood_b` |

**Cost:** 7 layer sets × 103 frames = **721 layer PNGs**, one generation per wrapped frame — the
reason the wardrobe lands in stages: `world_down_idle` + `battle_rear_idle` per set first, signed
off (D89 style sheet) before the remaining frames.

### 10.5 Round 8 checklist (per body, then per layer)

- [ ] **103 body files** present per body (`body_a`, `body_b`), names exact (§10.1), 48×60 world / 66×78 battle, PNG-32, transparent
- [ ] every frame's weapon-hand and off-hand fist centre on its §10.2 anchor pixel (±1 px)
- [ ] `world_left` frames are exact mirrors of `world_right` — derived, never authored
- [ ] still a BARE MANNEQUIN: no hair, no hood, no cloak, no tunic, no belt, no boots, no weapon, no shield, no plate, no emblem, no glow, no spell specks
- [ ] no motion blur, no afterimage, no speed line, no swing arc
- [ ] the same skeleton and skin ramp in all 103 frames (one seed + the accepted reference frame)
- [ ] the ceiling rule holds (§10.2.5) — nothing above y 36 (battle) / y 32 (world)
- [ ] the loop closes: `idle_5 → idle_0` and `walk_7 → walk_0` read as one motion
- [ ] no pure white, no pure black, palette = the one shared skin ramp (§3.1)
- [ ] **overlay**: transparent everywhere except the piece; 1 px ink outline `#090b10`; no shadow,
      no glow halo, no hand, no body part, no text
- [ ] overlay pinned per §10.3 (grip / boss / chest rect / emblem anchor), colours from the
      `DESCRIPTORS` row of that layer
- [ ] overlay `world_up` frames empty for weapon / armour / shield; the emblem rides the mantle
- [ ] `shield_kite` only on `sword_shield` heroes; `viper_dagger` second blade + `hunters_bow`
      string hand on the off-hand anchor
- [ ] `world_left` overlays are mirrors of `world_right`
- [ ] **wardrobe layer (D114)**: isolated from the body frame (the body's own pixels are
      transparent), same canvas and origin, tinted from the hero palette, no shadow, no glow, no
      text, 1 px ink outline `#090b10`

### 10.6 Delivery order for Round 8

1. **Body A `world_down` set** — 14 frames + the derived `world_left` mirrors.
2. **Style sheet first (D89):** a sample page renders the real frames at 1× and 4× beside the
   shipped art, with the anchor crosshairs drawn on — wait for the OK before anything is wired
   into the game.
3. Body A `world_up` 14 → `world_right` 14 → `battle_rear` 36 → `battle_side` 25.
4. **Body B** — the same order (§4), authored against the accepted Body A frames (one skeleton).
5. **The 18 gear overlay layers:** the four Kael ships with first (`flame_brand`,
   `knights_plate`, `lion_crest`, `shield_kite`) → sign-off the pin rules → then the rest.
6. **The wardrobe layers** (§10.4.2): `outfit_a` → `hood_a` → `hair_short_a` → `outfit_b` →
   `hair_long_b` → `hood_b` → `hair_short_b` — `world_down_idle` + `battle_rear_idle` first per
   set, signed off before the remaining frames.
7. **Keep the 13 Round 1–2 body files** until `spriteAssets.js` maps the new frame paths (§11 gap
   5) — then the legacy names can be retired in one commit.

---

## 11. THE CONVERTER — commands, coverage, gaps

`scripts/convert-comfy-sprite.ps1` converts a raw ComfyUI PNG into the exact spec file(s):

```
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw ComfyUI output>.png" -Target <target> -Pose <pose>
```

| Parameter | Meaning |
|---|---|
| `-InputFile` | the raw PNG (mandatory) |
| `-Target` | **ValidateSet** (landed 2026-12-17, §11.4 gap 8): `body_a` `body_b` · the 6 monsters · the 7 wardrobe layers (`outfit_a` `outfit_b` `hood_a` `hood_b` `hair_short_a` `hair_short_b` `hair_long_b`) — the six per-hero ids are gone (D113) |
| `-Pose` | ValidateSet: `down` `up` `right` `idle` `attack` `cast` `hit` `back` **`layer`** (§11.4 gap 9, landed) |
| `-Base` | layer mode only — the body frame the dressed frame was generated on: `body_<a\|b>_<pose>` (`down` `up` `right` `left` `idle` `attack` `cast` `hit`) |
| `-Tint` | layer mode only — ValidateSet `neutral` (default) or a hero id (`kael` `lyra` `torin` `vesper` `soren` `bram`): the ramp the isolated layer is quantised to (cloth `cloak` + `accent`, `hair_*` → `hair` + `hairHi`) |
| `-ProjectRoot` | defaults to the repo root; every output lands under `assets/sprites/…` |

### 11.1 What each pose does today (all seven rounds)

| Pose | Target | Canvas · crop | Files written |
|---|---|---|---|
| `down` / `up` / `right` | a **body** id (`body_a` `body_b`) — the six hero ids are retired (D113) | 48×60, art 46 px tall, feet row 55, cx 24 | `assets/sprites/bases/<body>/dir_body_<b>_<pose>_0.png` + `_1.png` (`MakeWalk1`: 1 px bob + leg stride) · `right` also `dir_body_<b>_left_0/_1.png` (mirror) · `down` also `body_<b>_bust.png` (90×90 = cols 9–38, rows 0–29 ×3) · shadow (25.5, 55.5) r 10.5 × 2.5 |
| `idle` / `attack` / `cast` / `hit` | a body id | 66×78, art 58 px, feet row 71, cx 33 | `assets/sprites/bases/<body>/body_<b>.png` (idle) or `body_<b>_<pose>.png` · shadow (35, 71.5) r 16.5 × 3 |
| `layer` *(gap 9 ✅ 2026-12-17)* | a layer id (`outfit_a` `outfit_b` `hood_a` `hood_b` `hair_short_a` `hair_short_b` `hair_long_b`) with `-Base body_<b>_<pose>` | the base frame's own canvas — **no flood fill, no crop, no re-centre, no shadow** (an input already on the base canvas is read as-is; a raw Comfy generation is first run through the body geometry, no shadow, no quantise) | `assets/sprites/overlays/<layer>_<tail>.png` — the dressed frame **minus** the base frame, quantised to the `-Tint` ramp (§10.4.2). A cell the base frame already owns (ink outline included — Σ\|Δrgb\| ≤ 48) stays **transparent**; a changed cell is the layer (1 px ink outline added). `<tail>` = the §10.1 legacy-map tail: `down` → `world_down_idle_0` · `up` → `world_up_idle_0` · `right` → `world_right_idle_0` · `left` → `world_left_idle_0` · `idle` → `battle_rear_idle_0` · `attack` / `cast` / `hit` → `battle_rear_<pose>_0` |
| `idle` / `attack` / `cast` / `hit` / `back` | a monster (`enemy_slime` `enemy_goblin` `enemy_drake` `enemy_golem` `enemy_sinistral` `mon_wayay`) | 84×90 (boss `enemy_sinistral` 102×108) | `monsters/<target>[_<pose>].png` · shadow (cx+3, feet+1) r 24 (boss 32) × 4 · `idle` also writes the 48×51 roam `dir_<target>_down_0.png` |
| `gate` | `gate_village` `gate_woods` `gate_peak` | 100×96 / 104×88 / 104×80, anchor-aware crop (cx 50/52/52, feet 75/68/62) | `entrances/<target>_0.png` + `_1.png` — frame 1 = every warm pixel (R>190, G>140, B<180) +16/+18/+24, nothing moves · gate shadow (50,86,44,9) / (52,69,50,15) / (52,63,48,13) |
| `exit` | `exit_village` `exit_woods` `exit_dungeon` | 60×60 **opaque** | `entrances/<target>_0.png` — centre aspect crop, nearest-neighbour, no flood fill |
| `icon` | any icon target (`item_*`, `gear_*`) | 32×32, object scaled to 24 px, vertically centred | `icons/<target>.png` — **no shadow** |
| `backdrop` | `battle_meadow` `battle_cavern` `battle_shrine` | 576×294 **opaque** | `backdrops/<target>.png` — centre aspect crop then nearest-neighbour (generate at 1152×640 for detail) |
| `prop` | `node_oak` `node_copper` `node_crystal` `node_fishing` `chest_closed` `chest_open` | 64×72, feet row 58, cx 32; art 54 px tall (oak) else 34 | `props/<target>.png` · shadow (34, 59) r 16 × 4 — except `node_fishing` (no shadow, water keyed out to transparent) |

Shared machinery: flood-fill background removal from the border (near-white ≥ 225, plus the
corner colour when the corner is a uniform light grey ≥ 165), interior white ≥ 244 keyed out,
per-cell majority **quantise** to the target palette (skin / bright-accent pixels are protected
for heroes and monsters), `ApplyOutline` (1 px `#090b10`, 4-neighbour, only on transparent
pixels), `BakeShadow` (only paints on transparent pixels — under the outline).

Palettes are chosen by **`-Target`**: one block per body (2 — the shared skin ramp of §3.1),
monster (6), gate (3), exit tile (3), and a **shared gothic `default` block** that serves every
Round 5 icon, Round 6 backdrop and Round 7 prop. A **layer** is quantised to the hero palette it
is tinted from (§10.4.2).

### 11.2 Command per round

```powershell
# Round 1 — Body A (7 generations -> 13 files)
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>`body_a_down.png`"   -Target body_a -Pose down
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\body_a_up.png"     -Target body_a -Pose up
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\body_a_right.png"  -Target body_a -Pose right
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\body_a_idle.png"   -Target body_a -Pose idle
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\body_a_attack.png" -Target body_a -Pose attack
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\body_a_cast.png"   -Target body_a -Pose cast
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\body_a_hit.png"    -Target body_a -Pose hit
# Round 2 — Body B: the same 7 poses, -Target body_b
# Round 8 layers — -Pose layer -Base <body frame>  (gap 9)
# Round 3 — monsters: -Target enemy_slime -Pose idle | attack ( | cast | hit | back )
# Round 4 — entrances
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\gate_village.png" -Target gate_village -Pose gate
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\exit_village.png" -Target exit_village -Pose exit
# Round 5 — icons
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\item_healing_herb.png" -Target item_healing_herb -Pose icon
# Round 6 — backdrops
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\battle_meadow.png" -Target battle_meadow -Pose backdrop
# Round 7 — props
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\node_oak.png" -Target node_oak -Pose prop
```

### 11.3 Pitfalls worth knowing

- **`-Target` is a ValidateSet since 2026-12-17** (it used to be a free string — a typo silently
  wrote nothing or used the wrong palette). A target the script does not know is now rejected by
  PowerShell before anything runs; the icon / prop / backdrop / gate / exit poses are not in this
  script today (their ids are not in the ValidateSet). A `-Pose layer` call without a valid
  `-Base body_<b>_<pose>` throws with the expected shape. Read the `Saved: …` lines.
- Interior white ≥ 244 is keyed out — keep pure white out of the art (use `#f1f5f9`).
- The subject must not touch the canvas edge: the flood fill starts at the border.
- Everything is nearest-neighbour + per-cell majority: hard blocks survive, gradients become a
  4-tone band (that is the point), thin sub-pixel detail does not.

### 11.4 Gaps — what Round 8 still needs

| # | Gap | Missing |
|---|---|---|
| 1 | frame vocabulary | `-Pose` has no frame/stance axis — Round 8 needs `-View` (`world_down` `world_up` `world_right` `battle_rear` `battle_side`) + `-Stance` (`idle` `walk` `attack` `cast` `hit` `guard` `downed` `victory`) + `-Frame <n>` |
| 2 | frame naming + mirrors | `body_<id>_<view>_<stance>_<n>.png`, plus one pass that writes the 10 `world_left` mirrors per hero |
| 3 | per-frame anchors | the §10.2 offsets are not in code: `gearLayers.js` still uses stance-level `GEOM` + a `frame ? −1 : 0` bob |
| 4 | overlay compositor | `-Overlay <layer>`: place an isolated item by its pin rule (§10.3) and write `assets/sprites/overlays/<layer>_<view>_<stance>_<n>.png`, including the empty `world_up` frames and the `world_left` mirrors |
| 5 | `spriteAssets.js` | still maps the 13 legacy paths per hero (`dir_hero_<id>_<dir>_0/_1` × 4, `hero_<id>` + `_attack`/`_cast`/`_hit`, `hero_<id>_bust`) → add the two base bodies (`assets/sprites/bases/body_a|body_b/`), the `hero.baseBody` field (`a` / `b`, in `paletteHash`) and the per-layer map (`assets/sprites/overlays/<layer>_…` with a per-layer fallback to the code wardrobe / gear); only then retire the legacy files |
| 6 | ceiling check | reject a frame whose anchor breaks §10.2.5 |
| 7 | parity test | a smoke-test block that composites body + overlay at frame 0 and matches `gearLayers.drawWorld` / `drawBattle` pixel-for-pixel — the guard that the pin rules never drift |
| 8 | **body targets (D113)** — ✅ landed 2026-12-17 | `-Target` ValidateSet (`body_a` `body_b` + monsters + wardrobe layers), the shared skin-ramp palette, `assets/sprites/bases/<body>/dir_body_<b>_*` / `body_<b>_*` / `body_<b>_bust.png`; the six per-hero palette branches dropped |
| 9 | **layer mode (D114)** — ✅ landed 2026-12-17 | `-Pose layer -Base body_<b>_<pose> [-Tint neutral\|<hero>]`: dressed frame **minus** the base frame → `assets/sprites/overlays/<layer>_<tail>.png`; no flood fill, no crop, no re-centre, no shadow, no `MakeWalk1`, no bust; the base canvas and origin kept; quantised to the `-Tint` ramp (§10.4.2). Traced end-to-end on a synthetic frame: 320 garment px + 72 ink px, the unchanged mannequin transparent |

---

## 12. DELIVERY ORDER, SCALE FALLBACK & MASTER CHECKLIST

Send ONE round per message; paste the ROLE + §1.1 in front of it and attach the
reference screenshots. Wait for approval after each round:
  Round 1  Body A (male) ........ 13 files   (the style proof — STOP here until approved)
  Round 2  Body B (female) ...... 13 files   (one skeleton, 7 generations)
  Round 3  monsters ............. per species: battle idle + attack + roam down = 3
                                  (x 6 = 18), + cast/hit optional (+12), + back views
                                  optional (+4: the 3 catchable species + Wayay)
  Round 4  instance entrances ... 6 gate frames + 3 exit tiles = 9 files
  Round 5  item icons ............ 10 bag items + 17 gear pieces = 27 files
  Round 6  battle backdrops ...... 3 theme plates = 3 files   (opaque, 576 x 294)
  Round 7  world props ........... 4 gathering nodes + 2 chest states = 6 files
Everything when approved: 13 + 13 + 18 + 9 + 27 + 3 + 6 = 89 files.

PLANNED 2D ROUNDS (2026-12-18 inbox — NOT in the 89 above, 2D paused under D121; chapters in
parentheses, every one carries the ⏸ banner):
  Round 1.5  bust portraits ......... 8 files   (§4A — Astrid reroll + 7 NPCs; stays 2D, D132)
  Round 3.2  12 planned monsters .... 28 files  (§5A — 24 cutouts + 4 `-Pose back`; D129 cutouts)
  Round 4.2  gates & landmarks ...... 4 files   (§9A)
  Round 5.2  planned icons .......... 33 files  (§7A — stays 2D, D133)
  Round 6.2  new battle backdrops .... 3 files   (§8A — D134 backdrop layer)
  Round 7.2  station props .......... 7 files   (§9A)
  = 83 planned files, outside the 89 and outside Round 8's 2,781.

SCALE FALLBACK: if your image tool cannot output the exact small canvases, output at an
exact INTEGER multiple (x4 shown here) with hard pixels and NO smoothing, and state the
scale factor. Never deliver a non-integer scale.
  world hero 48x60 -> 192x240      battle hero 66x78 -> 264x312    bust 90x90 -> 360x360
  monster battle 84x90 -> 336x360  boss 102x108 -> 408x432         roam 48x51 -> 192x204
  gate V 100x96 -> 400x384         gate G 104x88 -> 416x352        gate D 104x80 -> 416x320
  exit tile 60x60 -> 240x240       item icon 32x32 -> 128x128
  world prop 64x72 -> 256x288      battle backdrop 576x294 -> 2304x1176 (opaque)

MASTER CHECKLIST (every round, on top of that round's own checklist)
- [ ] file names and canvases exactly as listed for the round
- [ ] PNG-32 with transparency (the only opaque, edge-to-edge exceptions: round 4 exit tiles
      and round 6 battle backdrops)
- [ ] 1 px ink outline #090b10 around the outer silhouette, never around a cast shadow
- [ ] 4 stepped tones per material; top-left ~45° light; rim on lit edges; AO creases
- [ ] baked ground shadow to the lower-right, flat alpha, under the outline (not item icons)
- [ ] no anti-aliasing, no gradients, no blur, no noise texture, no text, no signature
- [ ] no pure #ffffff (use #f1f5f9 where a palette asks for white), no pure black
- [ ] palette only from the hex block of that hero / creature / landmark / item
- [ ] world / animation frames are the SAME drawing (only the listed difference)
- [ ] rounds 1 and 2 are BARE MANNEQUINS (D113): bald, featureless, unclothed, hands empty on
      the §1.2 anchor pixels — no hair, no hood, no cloak, no tunic, no belt, no boots, no
      shield, no armour piece, no emblem, no glow, no specks, no swing arc
- [ ] item icons (round 5): 32 x 32, 24 x 24 safe box, NO ground shadow, NO frame — a flat
      inventory object in that item's own palette
- [ ] battle backdrops (round 6): the ONLY full-bleed scene plates — 576 x 294, opaque, the
      visible frame inside the bleed, no figures, no text, no UI, no vignette/rays/motes
- [ ] world props (round 7): 64 x 72, anchor (32, 58), baked shadow — except node_fishing.png

**Round 8 (added 2026-12-17, §10 — spec only; re-cut the same day for D113):** on top of the 89
files above, the animation round adds **2 × 103 = 206 authored body frames** (+ 28 derived
`world_left` mirrors), 18 × 103 = **1,854 gear overlay PNGs** (~108 raw item generations) and the
**7 wardrobe layer sets** = 7 × 103 = **721 PNGs** (§10.4.2, spec only). It supersedes the 13 body
files per mannequin over time (§10.1) — the totals above stay true until the first body set is
accepted.

---

## 13. DECISIONS & HISTORY

### 13.1 Decisions this book records

| Decision | What it fixed |
|---|---|
| **D89** — style sheet first | no visual change is wired into the game before a sample page shows the real module at 1× and 4× beside the current art and gets the OK |
| **D102** — base body + anchors *(amended by D113)* | a hero PNG is the **body only**; the game layers gear at fixed anchor pixels; the first accepted `body_a` `world_down_0` PNG locks the real anchor table (`§1.2`, `docs/GENERAL_BIBLE.md §11.2.1`); `gearLayers.js` re-fits to it |
| **D108** — Round 8 world set *(amended by D116)* | 3 facings × (idle 6 + walk 8) = 42 authored frames per body + 14 derived `world_left` mirrors; the shipped `_1` frames become `walk_0` |
| **D109** — Round 8 battle set *(amended by D116)* | `battle_rear` 36 (idle 6 · attack 8 · cast 7 · hit 4 · guard 3 · downed 2 · victory 6) + `battle_side` 25 (idle 6 · attack 8 · cast 7 · hit 4) per body — 103 authored frames per body |
| **D110** — per-frame anchors | an anchor belongs to the frame, not the stance: `frame anchor = locked frame-0 anchor + motion offset` (§10.2); plus the ceiling rule (§10.2.5) |
| **D111** — gear overlays | 18 overlay layers (17 gear + `shield_kite`) × 103 frames = 1,854 PNGs, shared by the six heroes, pinned by the live `gearLayers.js` rules; the code-drawn gear becomes the fallback |
| **D112** — new asset instructions | every future asset requirement is specced **in this book** (§0.7) — a new round chapter or a sub-section of its round — never a new asset doc, prompt file or scratch spec |
| **D113** — two shared base bodies | the six painted per-hero bodies are replaced by **two featureless naked mannequins** — **Body A** (male: kael · torin · soren · bram) and **Body B** (female: lyra · vesper) — one shared skin ramp (`#d8b499` · light `#f2dcc4` · shade `#a98268` · deep `#7d5f4a`), **one skeleton** locked by the first accepted `body_a world_down_0`, the wardrobe never baked into the body; Rounds 1–2 shrink 6 × 7 → **2 × 7** generations (78 → 26 files), Round 8 438 → **146** body frames (206 after D116) (`§3`, `§4`, `§10.0`) |
| **D114** — layer assets | everything a hero wears is a **separate per-frame layer PNG on the body frame's own canvas and origin** (48×60 / 66×78), authored **against** the body frame (img2img + the same guide, denoise ≤ 0.5–0.6; layer = dressed frame **minus** body frame); stack `body → hair → outfit → hood → armor → accessory → shield → weapon`; **two shared outfit sets** (`outfit_a` / `outfit_b`) + 5 hair / hood sets, tinted per hero from `cloak` · `accent` · `hair` · `hairHi`; converter **layer mode** `-Pose layer -Base`; **per-layer fallback** to the code wardrobe / `gearLayers`; the portrait = body bust + hair / hood layer (`§1.2`, `§10.3`, `§10.4.2`, `§11.4` gaps 8–9) |
| **D115** — inventory icon slot rule | a bag / gear / shop icon is **ONE object, dead centre, ~80 % of a square slot** — the slot is drawn by the UI, never in the art, and the stack count sits in the slot's bottom-right corner so the art keeps that 8 x 8 px corner quiet; the Melvor Idle bank grid is the reference (§7.0). Delivered 27 icons measured: 26 px longest axis (two rings 28-29), 3 px margin, centre x 15-16 / y 15-15.5; §7.1 safe box corrected 24 px / 4 px to 26 px / 3 px |
| **D116** — Round 8 goes fluid (103 frames per body) | the animation set is re-cut for fluidity (user decision 2026-12-17): **world idle 6 · walk 8** (4 frames per 0.15 s tile step → ~27 fps) · **battle idle 6 · attack 8 · cast 7 · hit 4 · guard 3 · downed 2 · victory 6** — **103 authored frames per body** (was 73); two bodies = 206 body PNGs + 28 derived mirrors, 18 × 103 = 1,854 overlay PNGs (still 108 item generations), 7 × 103 = 721 wardrobe PNGs (~1,035 Comfy generations, +35 %); anchors re-proposed per frame (§10.2.3·4), the modifier table is now f0…f7 (+ a `downed` row) |
| **D121** — full 3D pivot, locked camera | the game renders from live 3D meshes through a locked orthographic camera; **supersedes D113 / D114**, pauses Round 8 (§10) and the 2D rounds — the shipped PNGs stay as the fallback |
| **D124** — tooling = Blender | the user models, rigs, animates and exports every `.glb`; the assistant writes the converter, renderer and scene code — never a mesh |
| **D125** — model delivery = embedded `.js` | `scripts/convert-3d-model.js` turns each `.glb` into `assets/models/<name>.js` (base64 → classic `<script>` → `atob()` → `GLTFLoader.parse()`); no server, no fetch |
| **D126–D128** — the 3D rig (retires D113 / D114) | **one universal hero rig** for all six heroes, identity by palette tint (D126) · **weapon-family gear meshes** parented to bones, colour per item from data (D127) · socket bones exactly `hand_r · hand_l · spine · head · hip` (D128) — §14.2 / §14.3 |
| **D129** — per-asset cutout fallback | the 3D scene draws the shipped PNG as a standing cutout wherever no mesh exists yet; each `.glb` upgrades its own asset |
| **D130–D131** — no switch, r147 | no `?renderer=2d` flag — battle flips once (L3), the world once (L4) · three.js pinned at **r147** (the last classic `three.min.js` + `examples/js/GLTFLoader.js`), 2 vendor files + MIT licence |
| **D132–D135** — what stays 2D, what becomes 3D | the 90×90 busts stay PNG (D132) · the 27 icons + UI glyphs stay PNG (D133) · the 3 battle backdrops become a parallax layer (D134) · all 6 monster species become rigged meshes (D135 · D215) — §14.4 / §14.5 |

### 13.2 Lineage

- **2026-12-18 — the inbox round (Antigravity, all `[APPROVED]`): 5 planned 2D chapters added.**
  §4A Round 1.5 (8 busts — the Astrid reroll + 7 NPCs) · §5A Round 3.2 (the 12 planned monsters,
  24 cutouts + 4 `-Pose back`) · §7A Round 5.2 (33 planned icons) · §8A Round 6.2 (3 new battle
  backdrops) · §9A Round 4.2 & 7.2 (4 gates/landmarks + 7 station props). Bookkeeping: the §0.3
  round map gained 5 *planned* rows + the 3M / 3F roster note (`bram` → Body B), the whole-book
  ownership line was corrected from the **reversed D124** to **D140**, §12 gained the 83-file
  planned list, §14.2 promoted `downed` to the 6th required clip and §14.3 gained `wp_greatsword`.
  Every 2D round wears the ⏸ PAUSED (D121) banner; the 89-file total is unchanged.

- **2026-12-17 (the last edit of the day)** — **§14 added: the 3D pipeline (E35 · D126–D135).**
  One universal hero rig, the socket bones, the clip names, weapon-family gear meshes, the 7
  monster meshes, the export + convert + checklist; Rounds 1–8 marked paused / retired under
  D121 · D126. Decisions D121 · D124 · D125 · D126–D128 · D129 · D131 · D132–D135 added to §13.1.

- **2026-12-17 (last of the day)** — **D116: Round 8 goes fluid, 73 → 103 frames per body.** The frame counts were re-cut against the live timings (tile step 0.15 s → walk 8 = 4 frames per step; the 0.48 s attack pose window → attack 8; cast 7 in 0.56 s) and the cost model (per added frame: 2 body generations + 7 wardrobe generations + 18 derived overlay PNGs + 1 anchor row): world idle 6 · walk 8 per facing, battle idle 6 · attack 8 · cast 7 · hit 4 · guard 3 · downed 2 · victory 6. §0.3 round map, §3.4.1, §10.0, §10.1, §10.2.3·4, §10.3.1, §10.4, §10.5, §10.6, §12 and the D108 / D109 rows updated.

- **2026-12-17 (later still)** — **the Melvor slot rule (§7.0) + the paste-ready `body_a_down` block (§3.4.1).** The Melvor Idle bank grid (identical dark square slots, one object dead centre, the count in the slot's bottom-right corner) was analysed into the inventory-icon rule set; `body_a_down.png` is now one assembled positive + negative pair, so the bible is the only hand-off to ComfyUI.

- **2026-12-17 (later the same day)** — **D113 / D114: shared base bodies + layer assets.** The six
  painted per-hero base bodies were replaced by **two featureless mannequins** (Rounds 1–2 re-cut
  to Body A / Body B) and the whole wardrobe became **layer assets**; the per-hero Round 1–2
  chapters (Kael + the other five prompt blocks) were removed with their bodies, and the Round 8
  counts re-cut (438 → 146 frames, + 7 wardrobe layer sets).
- **2026-12-17** — `Asset Generation Prompt - Pixel Edition.txt` (spec sheet, plain text) and
  `Comfy Workflow Prompt - Pixel Edition.md` (ComfyUI companion) merged into this one document;
  **both files deleted**. Nothing was dropped: each round's sheet and its prompt block are now
  one chapter, the shared front matter sits in §0–§2, the converter in §11, the delivery order
  and master checklist in §12, Round 8 is new in §10.
- Old numbers → this book: spec §1 characters → §3.1 / §4.1 · §2 style rules → §1.1 · §2B hand
  anchors → §1.2 · §3–§4 Round 1 → §3 · §5 Round 2 → §4 · §6 Round 3 → §5 · §7 Round 4 → §6 ·
  §8 Round 5 → §7 · §9 Round 6 → §8 · §10 Round 7 → §9 · §11 delivery → §12.
  Comfy §0–§4 → §2.1–§2.5 · §5–§11 prompts → the `ComfyUI prompts` block of each round chapter ·
  §12 converter gaps → §11.4 (now Round 8 only — Rounds 4–7 convert today, §11.1) ·
  §13 master check → §2.6.
- The old "Rounds 4–7 have no converter yet" notes are obsolete and were rewritten (§2.1).
- Docs that pointed at the two old files now point here: `README.md`, `docs/ROADMAP.md`,
  `docs/GENERAL_BIBLE.md` §11 (formerly `docs/STYLE_GUIDE.md`, now deleted),
  `assets/sprites/HANDOFF_FOR_CODING_AI.md`,
  `scripts/convert-comfy-sprite.ps1` header, `.clinerules`.

---

## 14. THE 3D PIPELINE — the Blender model rounds (E35 · D121–D144)

> **Status: conventions locked 2026-12-17 (D126–D140); the per-model sheets are written here as
> each E35 layer lands.** This chapter replaces Rounds 1–8 (§3–§10, paused / retired under D121).
> Who does what (**D140 — supersedes D124**): the **assistant** authors every mesh with **Blender
> Python (bpy) scripts** — `scripts/blender/<name>.py`, run headless with the installed Blender
> 5.3 (`"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python
> scripts/blender/<name>.py`) → `assets/models/<name>.glb` → `scripts/convert-3d-model.js` (D125)
> → `assets/models/<name>.js`. Scripted modelling only, never hand-sculpted; the assistant also
> writes `src/render3d/**`, the palette + ink-outline shader and the fallback cutout layer, and
> still **never edits a PNG** under `assets/sprites/**` (the 2D Comfy ownership rule stands).
> **You (the artist)** set the direction and sign off the look on the style sheet (D89) before a
> mesh is wired. ComfyUI image-to-3D may later supply **unrigged** props / landmarks only.

### 14.1 Scene units and axes (locked)

- **1 tile = 1.0 unit** — the world grid from `worldMaps.js` is laid out in these units. A hero is
  ~**1.5 units** tall; a monster ~1–2 units depending on species.
- **+Y up, origin at the feet, front = +Z** (toward the locked camera); a prop's origin is its
  ground-contact point, a weapon mesh's origin is its **grip**.
- 1 Blender unit = 1 three.js unit — **apply all transforms** (scale 1, rotation 0) before export.
- **No lights, no cameras, no Draco / mesh compression** in the `.glb` (the loader is plain
  `GLTFLoader.parse()`).
- One `.glb` per asset; its embedded twin is `assets/models/<name>.js` (D125) — never hand-edited.

### 14.2 The universal hero rig (D126)

- **One rig for all six heroes** — kael · torin · soren · bram · lyra · vesper — replacing the
  D113 two-body split (retired).
- **Hero identity = palette tint** on the material slots: `hair` · `skin` · `cloak` · `accent`
  (the hexes `heroes.js` / `Avatar.getHeroVisual` already resolve today). Optional small hair
  pieces parented to `head` later; the body mesh stays neutral.
- **Socket bones — exact names (D128):** `hand_r` (weapon hand — the model's right hand) ·
  `hand_l` (off-hand: shield / focus) · `spine` (torso: armour / cloak) · `head` (hood / hair /
  helm) · `hip` (belt / accessory). No other names, no `.001` suffixes in the exported bone list.
- **Animation clips — exact names:** `idle` · `walk` · `attack` · `cast` · `hit` (`idle` / `walk`
  loop; `attack` / `cast` / `hit` one-shot). **`downed` is the 6th required clip (F-14, 2026-12-18
  — promoted from optional):** `0.64 s`, 32 frames @ 50 FPS, four beats (recoil `root` −0.08 u →
  both knees −0.48 u → side-prone on the left hip −0.74 u → settle), `LoopOnce` +
  `clampWhenFinished`; `units.js` keeps it **out of** `LOOP_CLIPS`, and the rigid plank tilt in
  `battle3d.js` is deleted (tint ×0.58, ring hidden, blob widened — `GENERAL_BIBLE.md` §7.3).
  Sign off on the style sheet (D89) before wiring. Optional later: `guard` · `victory`.
- Step the keys (hold poses 2–3 frames, 12 fps feel) — the look is pixel art, not smooth modern
  animation.
- **Tri budget:** body ≤ 1.5 k tris · gear mesh ≤ 2 k tris · a full battle scene ≤ 60 k tris
  (phone budget, E33).

### 14.3 Gear meshes (D127)

- **Weapon families**, one mesh each, parented to `hand_r`, origin at the grip: `wp_wand` ·
  `wp_sword` · `wp_greatsword` · `wp_axe` · `wp_bow` · `wp_staff` · `wp_dagger` · `wp_mace` ·
  `wp_spear` (≈ 6–8; the exact family list is locked in the L5 table beside the 17 gear items).
  **`wp_greatsword` added 2026-12-18 (A-02 · E55):** today `hero_rig.py` builds only `weapon_sword`
  + `shield_round`, so Mirabel (Rod), Halvard (Greatsword), Vesper (Dagger), Gideon (Bow) and
  Astrid (Spear) all carry the same sword — the next five scripted props are `wp_staff` ·
  `wp_greatsword` · `wp_dagger` · `wp_spear` · `wp_bow`, chosen by the equipped item's weapon family
  in `gear.js` (`GENERAL_BIBLE.md` §7.3 `A-02`).
- **Armour / accessories:** material tint on the body's armour slot, or one small mesh on
  `spine` / `hip` / `head` / `hand_l`.
- **Author in neutral light values** — the per-item colour comes from **data** (the
  `gearLayers.js` `DESCRIPTORS` hexes, kept as data when the 2D compositor retires).
- Tri budget ≤ 2 k per gear mesh; one material per tint slot where possible.

### 14.4 Monsters (D135)

- **One rigged mesh per species** — **6 species** in `monsters.js` (`wayay` + the five enemies — **D215** corrects the old “7” roster count): `mon_carrion` · `mon_revenant` · `mon_wraith` · `mon_behemoth` · `mon_wayay` · `mon_sovereign` (D216, two Blender batches); clips `idle` · `attack` · `cast` · `hit`; ≤ 2 k tris. The same six meshes stand in the **world / instances** as the roaming-monster actors and the companion (**E76 — spec §14.12**). Until a mesh lands the
  **code-built placeholder** stands in the scene (`src/render3d/monsterPlaceholders.js` — six unique
  shapes: ooze · bone soldier · winged wraith · quadruped brute · floating spirit · crowned boss,
  D215), the shipped PNG cutout stays the last-resort fallback (D129). Spawn order: **hero mesh →
  real `mon_*` mesh → placeholder → PNG cutout**.

### 14.5 World meshes

- **Ground comes from the tile grid** (code-built from `worldMaps.js` glyphs) — no ground model.
- **Structures / buildings / landmarks:** `.glb` meshes when they land (E30 re-targeted); until
  then the shipped PNG is a cutout.
- **Props / nodes / chests / gates:** the shipped PNG stays a cutout until a mesh exists; a prop
  mesh's origin is its ground-contact point. **Resource POIs (D219, 2026-12-18):** `node_oak` ·
  `node_copper` · `node_crystal` · `node_fishing` · `chest_closed` / `chest_open` get code-built
  placeholder shapes (`src/render3d/propPlaceholders.js`) — spawn order **mesh → placeholder → PNG
  cutout**. The oak node mounts the shipped `tree_oak` mesh as a **choppable variant** (×0.92,
  `leaf → groveLeaf` + `bark → ochre` tint override, plus a pale axe-cut notch — the interactability
  tell; user pick 2026-12-18) with its placeholder as the fallback.
- **Shipped prop meshes (E35-L4 layer B, `v0.8.8-alpha.001` "First Growth", D140):**

  | model | Blender script | tris (budget) | tint slots | size (u) | where it spawns |
  |---|---|---|---|---|---|
  | `tree_oak` | `scripts/blender/tree_oak.py` | 140 (300) | `bark` · `leaf` · `leaf_dark` | 1.6 w × 2.5 h | every overworld `w` woods tile — the canopy prop in `sceneWorld.js`, hashed `meshScale` 0.78–1.08 · `rotY` |
  | `rock_boulder` | `scripts/blender/rock_boulder.py` | 80 (150) | `rock` · `rock_light` | 0.9 w × 0.5 h | a sparse deterministic scatter on the overworld `s` highland tiles (+0.30 u), `meshScale` 0.70–1.05 |
  | `pillar_stone` | `scripts/blender/pillar_stone.py` | 132 (200) | `stone` · `stone_dark` | 0.52 w × 1.70 h | the six `P` pillars of Sinistral Peak 1F (`instance_tower`), `rotY` hashed |

  Every one: origin at the ground contact, +Z up in Blender (→ +Y up in the glTF), flat-shaded
  chunky parts, neutral grey slot materials tinted in code by `world3d.js` `PROP_TINT_KEYS`
  (`bark → grip` · `leaf → moss` · `leaf_dark → mossDark` · `rock → highland` · `rock_light → stone` ·
  `stone → stone` · `stone_dark → stoneDark`), a blob shadow (D138), and the D129 placeholder box
  kept as the fallback when the mesh does not load. Still placeholders: the grass tufts (`g`) and
  the village inn.

- **Landmark meshes (E35-L4 "Gatekeepers", `v0.8.13-alpha.001` "Halls and Hollows", D217 — reworked
  2026-12-18 after the user's note "I dont really want gates": the three overworld doorways are
  landmarks, not gate arches):**

  | model | Blender script | tris (budget) | tint slots | size (u) | where it spawns |
  |---|---|---|---|---|---|
  | `town_elcid` | `scripts/blender/town_elcid.py` | 420 (2000) | `stone` · `stone_dark` · `wood` · `ember` | 2.20 w × 2.38 h | the Elcid Village portal (`V`) — a walled citadel: curtain wall + merlons, two towers with pyramid roofs + ember windows, a gatehouse with a wood door |
  | `grove_woods` | `scripts/blender/grove_woods.py` | 292 (2000) | `bark` · `grove_leaf` · `grove_leaf_dark` · `hollow` · `wisp` | 2.23 w × 2.40 h | the Whispering Woods portal (`G`) — a special grove: one elder tree in the cool grove greens with a dark hollow + three wisps, two younger trees flanking it |
  | `dungeon_peak` | `scripts/blender/dungeon_peak.py` | 252 (2000) | `stone` · `stone_dark` · `ember` · `hollow` | 2.12 w × 2.10 h | the Sinistral Peak portal (`D`) — a dungeon mouth: rock shoulders + ridge, a stone arch with keystone, a dark mouth, three steps down, two braziers |
  | `rift_gate` | `scripts/blender/rift_gate.py` | 224 (2000) | `stone` · `stone_dark` · `rift` | 1.86 w × 1.99 h | the Phenomenon Gate (`kind: "rift"`) — the broken stone ring (9 of 10 segments) + the cold glow plate |

  The new tint keys in `world3d.js` `PROP_TINT_KEYS`: `wood → timberBridge` · `metal → steel` ·
  `moss → moss` · `ember → ember` · `rift → rift` · `grove_leaf → groveLeaf` ·
  `grove_leaf_dark → groveLeafDark` · `hollow → night` · `wisp → rift`; new palette tones in
  `palette.js` — `ember` `#f97316` · `rift` `#3f8ea8` · `groveLeaf` `#2f5a4c` ·
  `groveLeafDark` `#1c3a33`. A landmark prop keeps its shipped PNG as the D129 cutout fallback (a
  failed mesh load draws the PNG). **D218:** the PNG also floats as a small always-visible icon
  (36 logical px, 4 px above the plate, bob 3 px / 2.4 s — `world3dRenderer.js` `GATE_ICON` ·
  `_drawGateIcons`, drawn on the 2D overlay pass right after `_drawNamePlate` so the plate stays
  underneath) — crisp pixel art, not palette-quantised, never tilt-shifted.

### 14.6 Export + convert (D124 / D125)

1. Blender ▸ File ▸ Export ▸ glTF 2.0, format **glb**, +Y up, apply modifiers, no Draco — in the
   scripted route (D140) the same export call sits at the end of each `scripts/blender/<name>.py`.
2. Keep the `.glb` source at `assets/models/<name>.glb` (committed).
3. `node scripts/convert-3d-model.js assets/models/<name>.glb` → `assets/models/<name>.js`
   (base64 bytes + an `RPG.Models.register("<name>", …)` call — classic `<script>`, no fetch).
4. The model loads lazily on first need; a missing model falls back to its cutout (D129).

### 14.7 Checklist for every model

- [ ] origin at the feet (props: ground contact; weapons: the grip), +Y up, transforms applied
- [ ] socket bones exactly `hand_r` · `hand_l` · `spine` · `head` · `hip`
- [ ] clip names exactly `idle` · `walk` · `attack` · `cast` · `hit` (whatever the asset uses)
- [ ] no lights, no cameras, no Draco; neutral light material values (tinted in code)
- [ ] tri budget respected (body 1.5 k · gear 2 k · monster 2 k · scene 60 k)
- [ ] the `.glb` at `assets/models/<name>.glb` + its generated `assets/models/<name>.js`
- [ ] 1 tile = 1 unit — the hero stands ~1.5 units tall beside a 1-unit tile patch
- [ ] the mesh was authored by a committed `scripts/blender/<name>.py` (D140) — no hand-sculpted mesh

### 14.8 The locked cameras, the shadow and the cutout (D136–D139)

- **Both cameras are strictly orthographic and never orbit** (D121 · D137 · *amended for the battle
  screen by D141 / D144 — see §14.9, and now front-on under D212 — see §14.10: the shipped battle
  lens is the 3/4 perspective `battleDiorama`, pending the user's sign-off*): battle = side diorama,
  yaw 0, **22°** down-tilt, `viewHeight` 8.8 u; **world = 55° down-tilt** (D136 — was the 2D map's
  73°), yaw 0, `viewHeight` **10.65 u**. The 3D world reads flatter than today's perspective 2D
  camera (fov 28°, zoom 1.08) — signed off on the style sheet.
- **World zoom derivation:** 2D instance map = `tileSize` 40 × zoom 1.08 = **43.2 logical px per
  tile** = 21.6 buffer px → `viewHeight` = 230 / 21.6 ≈ **10.65 u** → **22 × 13 tiles visible**
  (the 2D view shows ~22 × 11).
- **Hero scale in the world (D136):** the rig stays ~1.55 u (§14.1); the **world scene scales it
  ×1.3** (`Projection.WORLD_HERO_SCALE`) → 2.015 u → ~25 buffer px = **~50 logical px** tall
  beside the shipped 48×60 world PNG. Battle size unchanged (hero ~40 buffer px = ~80 logical px
  vs the 66×78 PNG).
- **Ground shadow = blob disc (D138):** a flat dark ellipse on the ground plane under every unit
  and prop, offset **lower-right** (the 2D art's cast direction, D97 / D98), **colour pass only**
  — no depth write, so the depth-based ink pass adds no ring around it; unlit palette hex
  (`Materials.makeBlobShadow()`).
- **Cutout fallback = in-scene billboard quad (D129 · D139):** where the registry has no mesh, the
  shipped PNG is drawn as a **camera-facing quad inside the 3D scene** — depth-sorted with the
  meshes, **skipped by the ink pass** (no depth write → the PNG keeps its own baked outline).
  Module: `src/render3d/billboards.js` (`makeCutout` · `faceCamera`).
- **Backdrop plates (D134):** the 3 shipped `backdrops/battle_*.png` plates fill the background
  behind the ground slab and the units (a camera-facing plane behind the scene, nearest filter).
- **Authoring route (D140):** every mesh comes from a committed **Blender Python script** in
  `scripts/blender/` (headless run → `.glb` → `scripts/convert-3d-model.js` → embedded `.js`);
  the first one is the universal hero rig, `scripts/blender/hero_rig.py` (E35-L2).

### 14.9 The battle renderer as built (D141–D148 · E35-L3, `v0.7.15-alpha.001` → `alpha.004`)

- **The locked 3/4 `diorama` lens (D141 · D145 · D146):** the battle scene is seen through one fixed
  **perspective** preset — `Projection.CAMERAS.battleDiorama` = the D146 **low shoulder lens**: yaw
  **-18°** (the lens sits behind the hero line) · pitch **17°** · **fov 38°** · distance 16 ·
  target `[1.80, 0.19, 0.68]` (D145 ran yaw -30° · pitch 29° · fov 30° · distance 18 · `[0, 0.3, 0.25]`;
  shipped at yaw 30° · target `[0, 0.85, 0]`); `worldDiorama` = yaw 30° · pitch 52° ·
  fov 30° · distance 20 · target `[0, 0.4, 0]` (for L4). A preset **with** `fovDeg` is
  perspective, without it orthographic; the ortho `battle` (yaw 0 · 22° · `viewHeight` 8.8) and
  `world` (yaw 0 · 55° · `viewHeight` 10.65) presets stay in the table as the fallback. Never an orbit.
  **Amended by D212 (§14.10, `v0.8.12-alpha.001`):** the battle lens is **front-on** now — `yaw 0° ·
  pitch 23° · fov 36° · distance 16 · target [0, 0.45, 0]` — and the slot tables + the backdrop plate
  below describe the D146 lens; §14.10 has the current numbers.
- **D144 is open:** the user signs off (or rejects) `battleDiorama` — now the D146 low shoulder
  lens — on the first `F5` of the 3D battle screen; `worldDiorama` is asked again at L4.
  Rejected → flip the battle `_preset` to the ortho lock. Accepting amends D121 / D136 / D137's
  "strictly orthographic" wording for that screen.
- **Crisp 960 × 460 stage, rendered at 2× (D142 + D145):** `Projection.STAGE` 960 × 460 — the
  game's own logical stage size — WebGL renderer `pixelRatio 1`, `antialias: false`; since D145 the
  WebGL canvas **and** its ink target render at `GL_SCALE` = **2** (1920 × 920, a true double
  resolution, not an upscale) and `_blit3D` maps it onto the logical 960 × 460 rect (smoothing on;
  1 : 1 when the backing store is 2×). `createOutlinePass({ sampleScale })` steps `uTexel` by
  `sampleScale` device texels so the ink ring keeps its 1-logical-px weight. The 2D stage backing
  store follows the on-screen width (`CanvasScale.stageScale` = max(DPR scale, ceil(cssWidth × DPR
  scale / 960)), capped at 3 — `main.js._syncStageScale()`). The pixel charm comes from the palette ramps, the
  6-tone toon bands and the 1 px ink outline, not from an upscaled 480 × 230 buffer (`BUFFER` stays
  as the 2D stage reference).
- **Toon surface + 3-light rig + hard shadows (D143 · D145):** `materials.js` — `makeToonMaterial`
  (6-tone ladder over the D122 palette), `makeLightRig` (key with a real shadow map at
  `BasicShadowMap` — hard-edged, no PCF blur · fill · rim; `yawDeg` turns the whole rig about Y so
  the key light stays **screen-top-left** when the lens yaws — the battle rig runs at
  `yaw - LIGHT_BASE_YAW` = -48°), `createRenderer` (no AA, pixel ratio 1, shadow map on); the blob
  disc (D138) stays under every unit — its lower-right offset is expressed in the camera's own
  right / ground-up axes (`battle3d.js` `blobOffsetFor`) so it still reads lower-right at any yaw.
- **Spotlight pre-tint (D143):** the 2D pass lays a **46 %** veil over the whole frame, so the 3D
  pass pre-tints its materials (`battle3d.js` `_spotTint`): the acting pair **× (1 + 0.75 · spot)**,
  everyone else **× (1 − 0.22 · spot)** — after the veil the actors stay bright while the table dims.
- **The battle layout (pure, headless-asserted):** `SLAB` **24 × 20** tiles with **`centerZ: 2`** (D148 —
  grown 4 tiles forward so the meadow runs past the bottom of the frame: world x −12 … 12, **z −8 … 12**;
  D145 was 24 × 16, D141 16 × 10 — `thickness` 0.2, `top` 0.004, the checker indexed from world
  coordinates) · `HERO_SLOTS` `[-4.0, 4.6] · [-2.8, 5.0] · [-1.6, 5.4] · [-0.4, 5.8] ·
  [0.8, 6.2]` (5, front-left, D146) · `ENEMY_SLOTS` `[1.8, -4.4] · [3.0, -4.8] · [4.2, -5.2] ·
  [5.4, -5.6] · [6.6, -6.0]` (5, back-right, 1.2 / 0.4 steps, D146) · `BOSS_SLOT` `[4.0, -4.0]` ·
  `FOE_FOCUS` `[4.2, -5.2]` (the point the hero meshes face — `facingFor` returns `atan2(dx, dz)` to
  it, so every hero turns AWAY from the lens; companions + foes keep 0) · `GL_SCALE` 2 ·
  `LIGHT_BASE_YAW` 30 · `PLATE_BACK` 15 (the backdrop plate sits behind the far slab corner, which
  lies 10.96 u along the D146 ray) · `blobOffsetFor` · `BODY` heights (hero 1.55 · companion 1.5 ·
  enemy 1.55 · recruitable 1.66 · boss 1.9) · `POSE_CLIP` (idle · walk · attack · cast · hit) ·
  `slotFor` · `bodyHeight` · `facingFor` · `cutoutKeys` · `heroIdentity` (the D128 piece per hero) ·
  `heroGear` (weapon / shield per archetype) · `stageGeo`. The D146 cast: **heroes** ~91 px tall,
  feet y 341–342, x **213–527** (clear of the left hero-card column, which ends ~x 148); **foes**
  44–50 px, feet y 170–190, x **429–551** (clear of the right log column); boss 61 px.
- **Battle HUD — bottom-centre commands, log on the right (D146, CSS only):** `#bottom-dock` is a
  pass-through layer (`inset: 0`, `pointer-events: none`) so the field keeps its taps; its **1st**
  `.panel` (Command) sits bottom-centre in `min(560px, 52%)` as a **3 × 2** `.cmd-grid`
  (`repeat(3, minmax(0, 1fr))`, CATCH / RECRUIT `grid-column: auto`), its **2nd** `.panel` (Combat
  Log) stays on the right edge at `clamp(228px, 25%, 300px)` with `.log-list` 190 px; ≤ 1150 px hides
  `.cmd-btn small`. `#party-strip` (hero cards, left) and `#turn-bar` (top-left) are untouched.
- **The action banner (D147):** painted by `battleCanvas.js` `_drawBanner` (the 3D pass and the 2D
  fallback share it) — **12 px** Georgia 700 in a **≥ 320 px wide, 30 px tall** box (was 17 px /
  560 / 42), `y` 10, text padding +36.
- **The ground is attached to the bottom of the frame (D148):** at the D146 lens the old z +8 near
  edge crossed the stage bottom-right (x 242 → y 330 at screen x 959) over a dark void, so the table
  read as a floating island. The slab now runs to **z +12** — `_buildSlab()` translates the plane and
  its skirt by `centerZ`, the checker row index is `floor(z + 8)` (world-anchored, every old tile
  keeps its colour); the bottom stage row unprojects to **z 10.56** (10.91 at the widest sway) and the
  near edge projects to **y 591** at screen x 959 (556 swayed) — off the 460 px stage. The far edge
  stays z −8 (`PLATE_BACK` 15), the slab's **right edge (x 12)** is still visible above the log until
  the backdrop pass.
- **The renderer contract:** `RPG.Render3D.Battle3D.create(canvas)` / `.Renderer` **extends**
  `RPG.Render.BattleCanvasRenderer`; the 3D pass draws first (slab · backdrop plate · units · ink
  pass), blits 1 : 1, then `Base` draws every 2D HUD layer on top (the 2D that stays: busts D132,
  icons D133). No THREE / no WebGL → one **"staying on the 2D battle canvas"** warning and every
  gated method delegates to the base.
- **Not yet built (→ L5):** the monster meshes (D135) — every monster is its PNG cutout; the other
  weapon-family gear meshes (D127 — `hero_rig` carries `weapon_sword` + `shield_round` today);
  backdrop props / parallax.

### 14.10 Straight Horizon — the front-on battle lens, the far edge and the timelapse (D212–D214, `v0.8.12-alpha.001`)

**Background context.** At the D146 lens (yaw −18°) the table was seen from a shoulder, so the slab's
far edge (z −8, x ±12) projected to y **196.9** on one side and **151.9** on the other — the horizon
was a diagonal that read as a tilted table rather than a world. The user asked for a straight far
edge with something behind it (D212 · D213) and for the work to be captured as screenshots for a
timelapse (D214).

- **The lens (D212) — supersedes D146's yaw:** `Projection.CAMERAS.battleDiorama` = `yaw 0° ·
  pitch 23° · fov 36° · distance 16 · target [0, 0.45, 0]`. The slab's far edge sits at **y 148.46 at
  both corners** (x 119…841, pixel-identical left and right); heroes ≈ 84–93 px tall at y 374–439,
  foes ≈ 49–52 px at y 163–179, boss ≈ 65 px, hero / foe ratio 1.62, every slot on the slab. The
  ortho `battle` preset (yaw 0 · 22° · `viewHeight` 8.8) stays as the fallback.
- **The re-flattened cast (`battle3d.js`):** `HERO_SLOTS [-4.8, 4.9] · [-2.6, 5.2] · [-0.4, 5.5] ·
  [1.8, 5.8] · [4.0, 6.1]` (a level row low in the frame, clear of the left hero-card column ending
  ~x 148) · `ENEMY_SLOTS [0.4, -4.6] · [1.7, -5.0] · [3.0, -5.4] · [4.3, -5.8] · [5.6, -6.2]` (1.3 /
  0.4 steps) · `BOSS_SLOT [2.4, -4.2]` · `FOE_FOCUS [3.0, -5.4]` (the mean of the enemy row — the
  point `facingFor` turns each hero mesh to; under yaw 0 the last hero slot wraps to −3.0549 rad, so
  the facing check is a monotonic fan off straight-away, not `facing4 > facing0`).
- **The horizon group (D213) — nothing black above the line:** `HORIZON` config + pure helpers
  `horizonSky()` · `horizonBands()` · `horizonWall(cam)` · `frameAtZ(cam, zW)`, built as one
  `noInk` group in `battle3d.js` `_buildHorizon`:
  - **4 haze bands** — nested rectangles around the slab, `stepOut` 3 tiles larger each, `stepDown`
    0.02 lower each, `Pal.mix(moss → slate)` at `steps: [0.20, 0.40, 0.58, 0.72]`
    (`#35422f · #2e3b2f · #283430 · #242f30`, z −11 / −14 / −17 / −20) — the D210 sea-band convention,
    stepped, never a smooth fog (D122).
  - **the far wall** — a single quad at **z −16.10**, **41.52** wide, **5.00** tall (foot `wallFoot`
    0.5 sunk below the ground, head `wallHead` 0.5 above the frame's top row at that plane), carrying
    the **top 23.6 %** of the 576 × 294 arena backdrop (`repeat.y` 0.236, `offset.y` 0.764 — sky,
    trees, the cavern roof; `picAspect` 576 / 294) so the picture runs off the top of the frame.
  - `scene.background` = `horizonSky()` — `Pal.mix(moss → slate, 0.80)` = `#212c30`, the same tone as
    the wall's base, so there is never a black sky gap at any pitch or sway.
  - **Depth + ink:** the bands and the wall are unlit `MeshBasicMaterial` in the `noInk` group; the
    **wall writes depth** so the outer bands (out to z −20) can never paint over the picture, and the
    wall foot meets the ground at the same world z the apron starts, so the depth field stays
    continuous across the seam and the ink pass fires no ring along it.
- **The timelapse rule (D214):** `scripts/capture-shot.js <url> [name] [--size=WxH]` — headless Edge
  (Chrome fallback) `--screenshot` into `docs/timelapse/<date>-<session>-<nn>.png`; the rule lives in
  the `.clinerules` **file** (`## Timelapse (D214)`): one shot after every verified step, at minimum
  the style sheet / sample page and the live game screen.
- **D89 style sheet:** `docs/samples/e35-straight-horizon.html` (+ `docs/samples/sheet.js`) — the
  before / after lens, the far edge at 4×, the three arena pictures on the wall, the numbers. The
  page must list the 5 embedded texture data files (`assets/textures/battle_meadow|battle_shrine|
  battle_cavern|enemy_goblin|enemy_slime.js`) **before** `sheet.js`, because over `file://` the
  TextureStore's lazy script inject resolves relative to the page and would otherwise miss them.
- **Links:** `src/render3d/projection.js` (`CAMERAS.battleDiorama`) · `src/render3d/battle3d.js`
  (`HORIZON` · `HERO_SLOTS` · `ENEMY_SLOTS` · `BOSS_SLOT` · `FOE_FOCUS` · `_buildHorizon`) ·
  `scripts/smoke-test.js` block **G3** · `scripts/validate-art.js` lens table · `docs/f5-checklist.html`.
- **Open questions for development:** `worldDiorama`'s pitch (D158) is still signed off only on the
  world sheet · the horizon bands are a fixed moss → slate ramp — an instance (`slate` → `night`) or
  a future arena biome needs its own `HORIZON.base` / `.haze` pair · nothing parallaxes yet (a
  later pass may let the wall track the 2D camera sway).

### 14.11 Faction architecture & props — the Blender modelling guide (Gemini Doc "IMPROVEMENTS_GEMINI — Redraft", Cycle Patch #2, item 11 — 2026-12-18)

**Background context.** Gemini's companion block to `GENERAL_BIBLE.md` §3.10 turns the cultural matrix into a
**modelling** guide: modular box-modelling with silhouette-first geometry and **material slots mapped to the
world palette**, matching the 1 × 1 u grid and the low-poly mobile / web budget (`bridge_span.py` → `.glb` →
`.js`, ~144 tris, D140 / D125). Nothing here is built yet — it is the sheet the faction kits are authored
against when an epic asks for them (E71's four NPCs, E72's silhouette / beacon props, E64's faction buildings).

**Decision-making context — the shared setup (match the overworld pipeline, §14.2 / §14.4):**
- **Scale & units:** metric, **1.0 unit = 1 tile (1 × 1 u)**, origin at **bottom-centre** (Z 0 = ground level,
  or −0.32 u sunk into water, the `STEP.WATER` depth).
- **Shading:** **flat shading** so crisp planes catch the directional light and the `dot(normal, up)`
  edge-readability read (D224).
- **Material slots — no UV textures:** named slots (`stone` · `stone_dark` · `wood` · `iron` · `brass` ·
  `parchment` …) that the loader maps to world palette colours (`world3d.js` `PROP_TINT_KEYS`, D122 stepped palette).
- **Triangle budget:** **100–250 tris** per modular tile / building facade, **20–60 tris** per prop (post, crate, jar, weight).

**The four kits (one silhouette each, readable before any dialogue loads):**

| Faction | Silhouette & material | How to build it in Blender (box modelling) |
|---|---|---|
| **Foundry / Audit-Minded** | stepped brick / stone gables, iron tie-rods, numbered lintels, narrow ledger windows | **Gable:** Cube 1.0 × 0.25 × 1.2, four vertical loop cuts along the gable edge, extrude alternate strips up in crisp 0.15 u stair-steps · **window:** tall narrow 0.12 u rectangle, inset (I), extrude inward −Y 0.06 u, proud (+0.02 u) horizontal lintel box · **tie-rod:** thin rotated plane / flat cube 0.08 × 0.02 × 0.08 as an X or S anchor plate (`iron` / `stone_dark`) · **props (20–40 tris):** stacked flat boxes with a chamfered top bar for the ledger desk, a 6-sided cylinder for brass weights |
| **Choir / Archival-Liturgical** | thick ashlar walls, acoustic vaults, recessed niches, wax-sealed plaques | **niche:** thick wall block 1.0 × 0.35 × 1.4, vertical loop cut down the centre, bevel the top opening (Ctrl+B, 2–3 segments) or raise the centre vertex for an arch, extrude inward 0.15 u · **vault:** 6-sided cylinder, delete the bottom half, scale slightly in Z, bridge the open front faces or solidify 0.05 u · **plaque:** thin flat cube 0.25 × 0.02 × 0.35 (`parchment`) flush on the wall + flattened 6-sided cylinder at the bottom corner for the wax seal |
| **Wardens / Frontier-Watch** | batter-walled stone, storm shutters, tarred oak, signal brackets | **tower:** cube 1.0 × 1.0 × 1.6, select the top 4 vertices and scale inward to 0.82 for the wind-scoured batter · **parapet:** inset the top face (I, 0.12), extrude the outer ring up 0.18 u, 2–3 loop cuts per side, alternate the teeth for chunky crenellations · **shutter / bracket:** thin angled cube flaps rotated 30–45° outward (`wood` = tarred oak); an L-shaped bracket (2 joined boxes) off the parapet corner for hanging beacons / lanterns |
| **Canopy / Refiners & Salvagers** | terraced courtyards, louvered vents, glazed cisterns, reed screens | **terrace:** platform 1.0 × 1.0 × 0.3, duplicate, shrink to 0.7, raise 0.25 u, carve a 0.08 u-wide / 0.04 u-deep groove along the edge for the moss-trapped drainage channel · **louver:** 3–4 thin horizontal slats tilted 35° on X inside an Array modifier (applied before export) instead of cutting holes · **cistern / screen:** 8-sided cylinder tapered inward at the top with an inset top face and a tiny lid knob; a thin angled plane / box framed by 2 timber poles (~12–24 tris) |

**Export checklist (every script, D140):** apply transforms (`Ctrl+A` → all transforms, rotation 0,0,0 ·
scale 1,1,1) · keep quads / tris clean (the glTF exporter triangulates) · **recalculate normals outside**
(`Shift+N`) so the `dot(normal, up)` read and backface culling never invert a wall · export **glTF 2.0
(.glb)** with apply-modifiers and selected objects only (no cameras, no lights) — scriptable with `bpy`, as
`scripts/blender/bridge_span.py` already is → `node scripts/convert-3d-model.js` → `assets/models/<name>.js`.

**System / lore links.** `GENERAL_BIBLE.md` **§3.10** (the cultural DNA this kit set models) · §14.2 / §14.4
(the rig and mesh conventions, D126–D148) · §14.5 (world props) · §14.8 (`bridge_span` and the `=` bridge tiles) ·
`src/render3d/palette.js` + `world3d.js` `PROP_TINT_KEYS` (the material-slot → palette map) · D140 (Blender
Python only, D157 keeps it) · D112 (a new kit is written into this bible before it is built).

**Open questions for development.** (1) Which kit is built first — recommend the **Foundry** kit for E71's
Clerk Bramwell (one gable facade + ledger desk + weights, the cheapest read on the world lens). (2) Whether
a kit ships as **one building mesh per faction plus prop models** (recommended) or a tileable facade set.
(3) Whether the six material slots stay fixed or gain `brass` / `parchment` variants per kit — the palette map
reads `PROP_TINT_KEYS`, so a new slot needs a token there first. (4) Whether any of this is 2D-paused under
D121 — no: meshes are the live path, the busts are the paused part.

### 14.12 The roaming monster meshes in the world (E76 — filed 2026-12-19)

**Status: planned (no mesh yet).** The world / instance pass still draws every roaming monster
and the companion as a flat PNG cutout billboard (`world3dRenderer.js` `_spawnBillboard`, D129);
this sheet is what the six `mon_*` scripts are authored against (D135 · D216, two batches) and
what the world renderer spawns once they land — the same **real mesh → D215 placeholder → PNG
cutout** order battle already uses (`battle3d.js` `_spawnMonster`). The D215 shapes
(`src/render3d/monsterPlaceholders.js` — `BY_SPECIES` · `SPRITE` · `speciesOf` · `make` ·
`makeMesh`) already map every sprite key to a species; Part A (placeholders in the world) needs
no new art and no style sheet.

**Shared conventions (all six — §14.1 / §14.2 apply):** 1 tile = 1.0 u · origin at the feet,
front = +Z · flat-shaded chunky parts · **flat-shaded slot materials** (no UV textures) named
`bone` · `blight` · `spectre` · `body` · `dark` · `crown` — the map `MonsterPlaceholders.meshTint()`
already applies (`bone → bone` · `blight → blight` · `spectre → spectre` · `body → bone` ·
`dark → night` · `crown → brass`); a blob shadow (D138) is added in code, never baked; clips
`idle` · `walk` · `attack` · `cast` · `hit` (D128 names — `walk` optional for the roaming glide,
the world uses `idle`); **≤ 2 k tris** per mesh (world-scale budgets: aim 300–600).

| mesh (D216) | species · display name | batch | silhouette (D215 shape) | world height (`SIZE`) | where it roams |
|---|---|---|---|---|---|
| `mon_carrion` | `blighted_carrion` · Severed Husk | 1 | **ooze** — a low sagging heap: stacked blobs sunk into a puddle base, one bone shard poking out; `blight` + `bone` + `dark` | 1.4 u (`monster`) | Whispering Woods (`woods_slime_1`) |
| `mon_revenant` | `skeletal_revenant` · Unclaimed Frame | 1 | **soldier** — a gaunt upright bone-frame: ribcage slab, thin limb boxes, a ragged shoulder plate; `bone` + `dark` | 1.4 u (`monster`) | Whispering Woods (`woods_goblin_1`) |
| `mon_wraith` | `blightwing_wraith` · Torn Cherub | 1 | **wraith** — a floating torso with two ragged wing planes, no legs, tail taper; `spectre` + `dark` | 1.4 u (`monster`) | Woods + Sinistral Peak (`woods_drake_1` · `tower_drake_1`) |
| `mon_behemoth` | `ossuary_behemoth` · Calcified Choir | 2 | **brute** — a wide quadruped/hunch of stacked ossuary slabs, heavy shoulders, short legs; `bone` + `blight` | 1.4 u (`monster`) | Sinistral Peak (`tower_golem_1`) |
| `mon_wayay` | `wayay` · Wayay | 2 | **spirit** — the floating crescent spirit: core orb, two trailing fins, a halo ring; the `wayay` palette tones already in `monsters.js` (`body` · `bodyHi` · `bodyShade` · `core` · `aura` · `eye`) | 1.05 u (`companion`, the player's side) | the companion — every area |
| `mon_sovereign` | `hollow_sovereign` · The False Demiurge | 2 | **sovereign** — the tall crowned dread-lord: long cloak block, crown spikes, one raised arm; `dark` + `crown` + `blight` | 2.35 u (`boss`; crimson `BOSS_LIGHT` pool in code) | Sinistral Peak boss (`tower_boss_1`) |

**Per-model checklist (every script, D140):** `scripts/blender/mon_<name>.py` → headless Blender
5.3 → `assets/models/mon_<name>.glb` → `node scripts/convert-3d-model.js` →
`assets/models/mon_<name>.js` (lazily injected, D125 — no `?v=` change) · origin at the ground
contact, scale applied, no cameras / lights / Draco · recalculate normals outside · material slot
names exactly the six above · clips present under the D128 names · a failed load falls back to the
D215 placeholder, then the PNG cutout (D129) · a world actor keeps its face from `mon.facing`
(`_placeActor`), the blob shadow, and the boss keeps its crimson pool.

**Open questions for development.** (1) Whether the roaming glide needs a real `walk` clip on the
six (recommended: yes for the three batch-1 walkers — the carrion, revenant and wraith slide/step
across `stepInterval` 0.65–0.72 s — and `idle` only for the others). (2) Whether the placeholder
Part A ships alone first (recommended — it needs no style sheet, D215 is signed). (3) Whether
`mon_wayay`'s `companion` size (1.05 u) is also right for the wild Wayay cutout never seen in
the world (yes — only the companion shows). (4) The 12 planned species (Round 3.2, §5A) reuse
this sheet's rows when their art lands (E58 F-09) — no new sheet needed.

### 14.13 Faction Looks — the four palettes and the unclaimed guardrail (E77 — notes filed 2026-12-19, sheet waits on D252)

**Status: notes + the shared D89 sheet built 2026-12-19 (D252 answered — one shared sheet; `docs/samples/e77-faction-looks-sample.html`), awaiting sign-off; nothing wired.** Gemini Doc "(4)" (2026-12-19, 18:04–18:09 CET) filed four faction
art-direction specs for **E77 "Faction Looks"** (Patrick Review list item 24) — each a narrow material + architectural
era, deliberately avoiding the generic trope of its kind — plus one **guardrail** note listing the palettes left
unclaimed for future factions. They are the colour / prop-cue half of the §14.11 faction kits: §14.11 says **how**
a faction's kit is modelled (box modelling, flat shading, slot → palette), this section says **what it looks
like**. The shared D89 sheet that swatches them side by side is **`docs/samples/e77-faction-looks-sample.html`**
(built 2026-12-19 — D252 answered: one shared sheet); nothing is built or wired before that sheet is signed.

**Shared rules (all four — §14.1 / §14.11 apply):**
- **Palette → tokens first.** A faction tone only becomes a mesh/sprite colour once it has a token in
  `src/render3d/palette.js` (`Pal.COLORS`) and, for a Blender slot, an entry in `world3d.js` `PROP_TINT_KEYS`
  (the §14.11 open question 3: a new slot needs a token there first).
- **Mobile budgets (D244):** vertex-coloured limestone / soot / AO tint beats extra materials; **one instanced kit**
  per faction (arch · pillar · stair block · candelabra, or the faction's equivalent); light pools and candle halos
  are **sprites + the existing glow texture** (`world3d.glowTexture`) — **no bloom, no real particle systems**;
  fog / AO tints pull toward the faction's shadow tone (never flat black).
- **Anti-trope is part of the spec:** each faction names what it must **not** look like — the trope is the easy read,
  and the spec is the refusal of it.
- **Territory only.** A faction's kit is wired when its block or interior lands: the **Foundry block** top-left of
  the 3 × 3 grid (E74), **E45 Factions** (E45 → E49), the **E50** POIs, the Elcid interiors.

| Faction (data id) | Era / reference | Walls & floors | Accents | Light over shadow | Prop cues | Landmarks | Mobile notes | **Not** |
|---|---|---|---|---|---|---|---|---|
| **Covenant Choir** (`choir`) | gold & Byzantine purple | polished marble `#E5DAC3`–`#C6B79B` | burnished gold `#C9A24B` / `#D4AF37` · Byzantine purple `#4A1F5C` / `#321542` | amber candle pools `#FFB84D` over plum-indigo shadows `#160E1F` | processional gilded staircases · gilded arches · floor candelabras | Covenant Chapel (Elcid) · Cloister of the Seven Forks · Redaction Scriptorium | candle-halo **sprites** (no bloom) · vertex AO pulled to purple · one instanced kit (arch · pillar · stair block · candelabra) | — |
| **Ashbound Foundry** (`foundry`) | soot-clinker, stamped brass & sodium gaslight — Hanseatic / Ruhr industrial bureaucracy | umber-charcoal brick `#2A2623`–`#3E3834` · iron grating `#1E2022` | muted brass `#B08D57` · ledger-parchment `#D8D0BE` | sodium yellow-ochre `#E5A93B` over soot-grey `#121417` | stepped-gable facades · iron tie-rods · hanging scales · punched-card sorters | Klockhaven · Quota Viaduct (Weigh-Gate) · Punched-Card Vault · Debt-Writ Foundry · Elcid Foundry Annex | soot **baked into vertex colours** · instanced grating, gable caps, gas-lamp cages | molten lava · red-and-black factory tropes |
| **Lantern Wardens** (`warden`) | salt-crusted basalt, tarred timber & sea-fret teal — North Sea beacon architecture | wet basalt `#3A4147`–`#535C63` · tarred driftwood `#231F1D` | worn brass `#9E824C` · raw hemp `#C2BCA8` | tallow / oil amber `#F29F3D` against sea-fret teal fog `#2A3F47` / `#4D666E` | batter-walled towers · iron storm-shutters · gimbaled lanterns | The Uncounted Lighthouse (Beacon Zero) · Maren's Cistern Outpost · Torg's Wick · The Deprecation Bell | AO toward muted **sea-teal** (not black) · instanced batter-wall wedges, bracing, lantern rigs | bright-blue ice / frost tropes |
| **Verdant Canopy** (`verdant` — id renamed from `wildgrove` 2026-12-19, D265) | sun-baked limestone, glazed verdigris & amber resin — Levantine / Mediterranean apothecary terraces | travertine `#D4C3A3`–`#B89F7D` · aged cedar `#7A5238` | glazed verdigris `#3B7A6F` / `#28544D` · spore-chartreuse `#C8D94E` · amber `#E09F3E` | over terracotta-umber `#261B18` | stepped stone cisterns · cedar louvre screens · glass distillation flasks | Salt-Cask Reach · The Fermenting Cellars · The Moss-Trapped Dyke · Paracels' Apothecary Cellar (Elcid) | vertex-coloured limestone + **one shared glaze trim sheet** · unlit liquid planes · spore-mote **billboards** | bright emerald druid-forest tropes |

**Unclaimed design territories (the guardrail — [REFERENCE], reserved for future factions; none of the four above
uses them):** crimson / lacquer / obsidian · alabaster / cobalt / silver · bleached bone / terracotta / sun-scorched
sand · lush deep emerald / primal timber · iridescent / monochrome / void-chalk.

**System / lore links.** `GENERAL_BIBLE.md` §3.3 (the faction list) · §14.11 (the shared box-modelling + slot
rules) · E74 (the 3 × 3 block grid — the Foundry block top-left) · E45 Factions · E50 POIs · `src/data/worldMaps.js`
(`RPG.Data.WORLD_NAMES` keys `foundry` · `choir` · `warden` · `verdant` — the faction-specific world names, E51 /
D249) · D112 (a new style is written into this bible before it is built) · D244 (mobile budgets) · D89 (style sheet
first).

**Open questions for development.** (1) **D252 ✅ answered 2026-12-19** — one shared sheet for all four; the sheet is
built (`docs/samples/e77-faction-looks-sample.html`) and awaits its sign-off. (2) Whether the four palettes land as new
`Pal.COLORS` tokens now or only when each kit is built (recommended: at build time, so the palette does not carry
unused tones). (3) Whether a faction's kit reuses the §14.11 material slots or adds a per-faction tone set
(recommended: reuse the slots; the faction colour comes from the swatch, not a new slot). (4) Whether the four
landmark names above are display names only for now (yes — ids and save keys unchanged).

### 14.14 Diegetic Motion — the batch-1 motion spec (E72, D236 · shipped `v0.8.19-alpha.001`)

E72 "Diegetic Motion" batch 1 (autopilot 2026-12-19) ships **no new art files**: everything is code-built in
`src/render3d/worldMotion.js` (`RPG.Render3D.WorldMotion`) with the §14.4 / §14.5 budget rule (D220 — a time value, a
handful of quads, three tiny meshes; no particle systems, no new lights, no extra shadow casters, no PNG). This block is
the record of what is on screen so a later pass (batch 2 framing · a private mesh batch) has the numbers.

| item | where | what it is | the clock | parameter |
|---|---|---|---|---|
| **Beacon breath** | Elcid Village square `(12, 6)` | one additive ground decal — 64 px canvas radial gradient (`rgba(255,255,255,1)` → 0), tinted `[245, 172, 72]` | opacity `0.22 × (1 ± 0.16 · sin(t / 3.6 · 2π))` | `beaconRadius` (default **2.6 u** — the later Brass Lamp Oil / Tether or Mirror-Tax wipe-count hook) |
| **Chimney smoke** | Elcid inn roof (`building` prop, 3 columns at `±0.31 · w`) | 3 camera-facing quads, canvas puff gradient (`rgba(226,224,218,0.9)` → 0), `noInk`, `depthWrite: false`, `alphaTest` off | 4.6 s loop: rises `2.2 u`, grows ×1.9 from `0.46 u`, fades to 0; `drift` +0.18 u in X | — |
| **Lantern sway** | every surviving bridge post (the sceneWorld `rails` mask: 4 north bridge · 4 south bridge · 4 east causeway = **12**, `LANTERN.max`) | pivot group at the post top (`y + 0.34`): a `0.075 × 0.10 × 0.075` toon box in `Pal.COLORS.ember` + a `0.42 u` additive halo quad (`[245, 172, 72]`, opacity 0.5); `castShadow: false`, `noInk` | pendulum `rotation.z = ±9°`, period 2.4 s, phase `i · 1.7` | — |
| **Spore / dust motes** | Whispering Woods (theme `woods`, walkable tiles) + the overworld's `w` / `g` tiles — **18** (`MOTES.count`) | additive quads `0.11 u`, glow gradient tinted `[207, 230, 164]`, opacity 0.42, `noInk` | X / Z sine drift (`0.45` / `0.30 u`), upward loop `0.30 u` over 7.5 s, per-mote speed 0.7–1.3 | — |
| **Moored boats** | the Elcid river by the two fishing spots — water tiles `(5,2)` · `(5,9)` · `(4,3)` · `(4,8)` (ordered candidates) | low-poly group: hull box `0.24 × 0.10 × 0.50` (`timberBridge`), 4-sided bow cone `r 0.12 × 0.22` at `+Z 0.35`, thwart `0.20 × 0.03 × 0.08` (`ochre`); `castShadow: false`, **no blob** (rides the water — the node_fishing rule) | bob `±0.03 u` (2.6 s) · roll `±4.5°` · yaw ±4° | `boats` (default **3**, `max` 4 — Mirror-Tax Tier 1 flips it to 4) |

**Rules kept:** D122 (stepped palette / 1 px ink — the boats are toon material, the glows are additive and `noInk`);
D129 / D139 (a missing texture never blanks — a null canvas skips the glow / puff elements, the rest still build);
D141 (the lens never orbits, so the camera-facing quads are faced once at build); `world3d.js` adds nothing for a map
with no anchors (the dungeon frame costs nothing). **Not in batch 1 (batch 2):** silhouette ridges / dead pines, road
caps + signposts, the Elcid anchor + Whispering Woods skyline, the scrolling weather overlay — a D89 sheet first (D236).

### 14.15 Diegetic Motion — batch 2: framing & drift (E72, D236 · D264 ✅ signed off 2026-12-19 · sheet built 2026-12-19)

E72 "Diegetic Motion" batch 2 (the **framing + drift** half of D236 — batch 1 shipped `v0.8.19-alpha.001`) ships **no new art
files** either: like batch 1 everything is code-built under the D220 budget (a time value, a handful of quads, no particle
systems, no new lights, no extra shadow casters, no PNG). **The D89 gate for this batch is
`docs/samples/e72-diegetic-motion-sample.html`** — every frame rendered live from the real `OVERWORLD_MAP` through
`sceneWorld.js` + `world3d.js` at the shipped D253 lens (pitch 40° · distance 32 · fov 30° · AHEAD 1.5 u · the soft
ocean-edge clamp). **D264 ✅ signed off 2026-12-19 — all four as drawn** (silhouette ridges + dead pines · road caps/shoulders/signposts · skyline anchors · the streak overlay). **The wiring is the next ▶ build.**

| item | where (the shipped 36 × 28 grid) | what it is | parameters |
|---|---|---|---|
| **Silhouette ridges** | just OUTSIDE the north border — the **24** north-rim columns (first land row ≤ 3): 16 mountain · 2 highland · 6 plain | extra dark ground columns behind the rim, **2** deep: the near band `mountain` → `night` **40 %**, the far band **68 %**; the height steps off the rim tile's own kind — `1.30 u` behind `^` · `1.10 u` behind `s` · `0.82 u` behind a plain gap, `−0.42 u` per step, ± `0.11 u` hash (`WorldMotion.hash`) — **48** columns | `RIDGE { depth: 2, rimRow: 3, near: 0.40, far: 0.68, step: 0.42, lift: 0.22 }` |
| **Dead pines** | one per third rim column on the near ridge column — **8** (`RIDGE.pines`) | a camera-facing silhouette quad (code-drawn canvas, `Palette.INK` `#090b10` at 0.88 — no PNG), 16–34 px tall at the frame's own scale, leans by hash | `RIDGE.pines` |
| **Road caps** | the **7** road tiles that meet a bridge `=` or a gate `V` / `G` / `D` — the Elcid door `(13–14, 8)` · the north bridge `(13–14, 5)` · the east causeway elbow `(28, 10)` · the south bridge `(13–14, 16)` | the tile's own vertex colour blended **50 %** toward the neighbour it meets (`Palette.bridge` `#4d5561` at a bridge, `Palette.meadow` `#2d3b2d` at the village door) — no mesh, the existing ground boxes | `CAPS.mix = 0.5` |
| **Worn shoulders** | the **67** ground tiles touching a road (35 plain · 19 tall grass · 9 woods · 4 highland) | each tile's colour blended **30 %** toward `Palette.road` (`#4b4946`) — the taper that reads the road into the grass | `CAPS.shoulder = 0.30` |
| **Signposts** | the two forks on the shipped road — the east road's elbow **`(29, 10)`** and the south T **`(14, 20)`** | a dark post (`grip` `#4a3423`) + an `ochre` (`#8a6a3c`) board with a 2 px ink arrow — two tiny toon props, no shadow caster | `SIGNPOSTS = [[29, 10], [14, 20]]` |
| **Elcid anchor** | behind the village gate `(13–14, 9)` | a faint vertical tower silhouette — the sheet's box stand-in `0.62 × 3.5 u` in `night` `#0d1016`, `0.85 u` back; the real silhouette would be a mesh (D140) or a vertex-coloured shape | `ANCHORS.tower` |
| **Whispering Woods arch** | behind the grove gate `(22–23, 5)` | two `0.34 × 2.6 u` posts at ± `1.22 u` + a `0.95 × 0.5 u` crown in `hazeDeep` `#101520`, `0.35 u` back — the skyline rises a storey at the grove | `ANCHORS.arch` |
| **Streak overlay (👉)** | the 2D overlay pass over the whole 960 × 460 frame | **26** pale dashes (`rgb 200,214,224` · α `0.12` · `46 px` · `10.6°` lean · `9 s` loop) scrolling on one code-drawn canvas texture — **0 WebGL cost, never fogged (D218)** | `DRIFT` |
| **Fog tint drift (alt)** | the E69 fog uniforms (per zone — Elcid vs the Woods) | the far bands one step deeper: fog colour `hazeNight` `#0b0e17` · amt `0.10 / 0.20 / 0.34 / 0.50` · edges `32 / 38 / 44 / 50 u` · height `2` (the shipped E69 values: `hazeDeep` `#101520` · `0.08 / 0.16 / 0.28 / 0.42`) | `FOG_DRIFT` |

**Rules kept:** D220 (budget — the ridges are toon ground boxes, the pines / overlay are additive-free 2D or `noInk` quads,
no new light, no shadow caster); D218 (a floating overlay is drawn on the 2D pass, never fogged); D122 (stepped palette /
1 px ink — every tone is a `Palette.COLORS` entry, the signpost board carries the 1 px ink ring); D140 (a ship-able
silhouette mesh comes from a `scripts/blender/*.py` script); D129 (a missing picture never blanks the frame);
`world3d.js` adds nothing for a map with no anchors. **Not in batch 2:** the full five-state weather — **E80 "Skies of
Alefia"** (its own D89 sheet, D255–D257 ✅) · the stepped mountain kit — **E78 "Stepped Ridge"** · the island expansion /
further lens change — **E79** (D254) · the E74 Watchtower is a separate building, the Elcid anchor here is the far
backdrop only. **D264 ✅ signed off 2026-12-19** — the wiring lands as one patch on
`worldMotion.js` (or a small new sibling module) + `sceneWorld.js` / `world3d.js` + the 2D overlay pass, with smoke block
**G31** + a new F5 block.




### 14.16 The 2026-12-20 Elcid redesign & monster inbox (E81 · D266–D275)

**Status: reference concepts — filed, nothing generated.** Eleven artworks the user added on 2026-12-20 live in the **untracked** folder `assets/Sinistral Chronicles — Visual Concepts & Style Sheets/` (leave it untracked — the user's asset drop). They are painted concept art, not the pixel / 1 px-outline cutout style of §1 / §5: treat them as design canon for the Blender meshes (§14.2 · §14.12) and the D129 cutouts, never as shipping sprites. Palette check: every sheet lands on the E77 Faction Looks palettes (§14.13) — Foundry soot/brass, Choir gold/purple, Canopy chartreuse/amber, Wardens sea-teal/amber — no new quadrant claimed.

**The town anchor map (E81).** `Elcid_Village_Expanded_TopDown_Grid.jpg` — the 64 × 60 tile sheet; the anchor table, districts and doorway pairing live in `GENERAL_BIBLE.md` §5.13 (shipped in code as `instance_elcid`). Its companion night-street plate `Elcid_Village_3D_Street_Scene_Concept.jpg` is the village night look (D273): cold slate shadows, warm brass lamps, purple-gold Choir banner, the north gatehouse + the chapel spire — and the user's after-note: **later the nights go darker and more uncomfortable**. `Phenomenon_Gate_Approach_Grimdark_Exploration_Mockup.jpg` (gibbets, hanging cages, ruined arches, floating shards) is **reference art only** (D274) — not a named zone and no battle backdrop.

**Character assets & props — `Sinistral_Chronicles_3D_Asset_Style_Sheet.jpg` (D275).**
- **Characters (the design look for five canon faces):** *Rugged Swordsman* = **Kael** · *Storm-Rod Mage* = **Mirabel** · *Hooded Dagger Rogue* = **Vesper** · *Lantern Warden* = **Virgil the Unlit** · *Foundry Blacksmith* = **Master Tubal** (bare-headed, leather apron, hammer, ember light).
- **Environment & props (the E77 faction props, now drawn):** *Covenant Choir Arch* (white marble + gold trim + purple-gold banner — the Chapel precinct) · *Ashbound Foundry Wall* (dark brick + hanging brass scales — the foundry, and a natural Sera shop sign) · *Lantern Warden Beacon Post* (stone post, brass lantern — the **target look** for the E81 brass-lamp streetlamps, D268) · *Verdant Canopy Apothecary Bench* (travertine + verdigris glassware — Selina's Apothecary & Gardens).

**The monster style sheet — `Sinistral_Chronicles_Monster_Boss_Style_Sheet_PoE.jpg` (D275).** Five monsters, all on octagonal plinths against slate:
- **Severed Husk** — a **re-skin**: a standing flayed husk (exposed ribs, stitches, spikes) instead of the shipped mire-slime. The 3D placeholder shape `ooze` (§14.12 `mon_carrion`) and the title "Rotting Mire-Slime" need the update when the mesh is authored; the sprite key `enemy_slime` stays until then.
- **Unclaimed Frame** — consistent with `skeletal_revenant`; adds a spiked shoulder plate, chains and a saw-blade arm (`mon_revenant`, the `soldier` shape).
- **Foundry Riveted Brute** — *new planned species* (Ashbound Foundry): a hulking brute in riveted brass boiler-armour, furnace chimney + smoke, hook left arm, sledge right; suggested `fire` / `ballistic`; mesh id `mon_brute` (batch 3, `brute` shape). Kept beside the planned Slag Behemoth.
- **Choir Gilded Zealot** — *new planned species* (Covenant Choir): gaunt undead zealot, gilded lantern-cage helm, purple-gold tabard, nails through the torso, spear + kris; suggested `holy` / `physical`; mesh id `mon_zealot` (batch 3, `soldier` shape). The first Choir enemy.
- **Canopy Spore Abomination** — *new planned species* (Verdant Canopy / blight): bloated spore hulk, chartreuse-gold pustules, roots at the ankles; suggested `blight` / `earth`; mesh id `mon_spore` (batch 3, `brute` / `ooze` hybrid shape). The first Canopy-toned enemy.

**The five canon planned bosses (concepts, D275).** Not cutouts yet — `768x768` boss canvas (§2.5) / D140 meshes when built:
1. **The Splint-Mother** (*Whispering Woods*) — a colossal stitched corpse-giant: spiked iron crown, wooden splints and beams racked across the back, chest cavity glowing gold, branch-club in hand.
2. **Surveyor-Rig Zero — "The Uncounted — Boss Anomaly"** (*Ashbound Foundry*) — a brass boiler-automaton, furnace chest, a giant balance scale across its shoulders: one pan of green-glowing ore, one of severed hands; one arm mechanical, one a huge bare hand.
3. **Cantor of the Redacted Verse — "Boss · Covenant Choir"** — the Gilded Zealot's boss: gilded cage-helm, purple-gold vestments, nails through the ribs, chain-censer + long fork-blade.
4. **The Dredge-Bell Sovereign** (*Southern Coast / Misty Pier* — fishers' "The Pier-Tide", the Wardens' "Bleed-Hulk") — a bloated, multi-limbed coastal horror tangled in rotting seine nets, a rusty gaff hook, a cracked barnacle-encrusted diving bell over the torso with drowned faces at the viewport around a dim amber lamp.
5. **The First Watchman** (*corrupted former Lantern Warden* — "The Frayed Zero") — a gaunt hooded figure in a shredded oilskin coat and iron cage-mask, the torso sheared cleanly apart with floating basalt shards in teal mist between exposed ribs, dragging a cracked watchtower oil-beacon flail.

**The battle mock — `Sinistral_Chronicles_3D_Battle_Scene_Mockup.jpg`.** Reference only: a boss-sized Lv. 10 Unclaimed Frame over two Lv. 2 Severed Husks in the ruined-arch graveyard; the party cards use the pre-E51 names (VESPER · KAEL · **LYRA** · **TORIN**) — ignored, canon is Kael · Mirabel · Halvard · Vesper · Gideon (§4.1).

**Wiring rule.** Docs only for the monsters/bosses (D275) — a mesh batch would need its own D89 sheet + D140 Blender scripts (§14.12 rows extend: `mon_brute` · `mon_zealot` · `mon_spore`).
