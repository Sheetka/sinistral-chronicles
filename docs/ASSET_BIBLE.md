# THE ASSET BIBLE — Sinistral Chronicles · Pixel Edition

**One book for every pixel asset of the game.** Each round is one chapter that holds both halves
that used to be in two separate files: the **asset sheet** (files, canvases, hex palettes,
checklists) and the **ComfyUI prompts** for that round. It replaces
`Asset Generation Prompt - Pixel Edition.txt` and `Comfy Workflow Prompt - Pixel Edition.md` —
both merged into this book on 2026-12-17 and deleted (§13.2).

- **Art ownership:** *you* generate every PNG in local ComfyUI · `scripts/convert-comfy-sprite.ps1`
  converts it · the game draws anchors, glow and UI on top. The coding assistant writes code,
  never art (`.clinerules` → Art Ownership).
- **Live code numbers:** `docs/STYLE_GUIDE.md` (what the game actually draws today) ·
  `docs/ROADMAP.md` (decisions D102, D108–D111).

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

| Round | Subject | Files | Authored generations | Chapter |
|---|---|---|---|---|
| 1 | **Kael** — the base-body style proof | 13 | 7 | §3 |
| 2 | the other five base bodies | 5 × 13 = 65 | 5 × 7 = 35 | §4 |
| 3 | monsters — 6 species | 18 required (+16 optional) | 2 per species | §5 |
| 4 | instance entrances — 3 gates + 3 exits | 9 | 9 | §6 |
| 5 | item icons — 10 bag items + 17 gear pieces | 27 | 27 | §7 |
| 6 | battle backdrops — 3 theme plates | 3 | 3 | §8 |
| 7 | world props — 4 nodes + 2 chest states | 6 | 6 | §9 |
| 8 | **hero animation set** — 73 frames per hero + 18 gear overlay layers | 438 bodies (+60 mirrors) + 1,314 overlays | 73 per hero + ~108 item angles | §10 |
| — | the converter: real commands, coverage, gaps | — | — | §11 |
| — | delivery order, scale fallback, master checklist | — | — | §12 |
| — | decisions, lineage, history | — | — | §13 |

Rounds 1–7 total **141 files** (§12). Round 8 is the animation upgrade of Rounds 1–2: every
shipped hero file becomes frame 0 of its stance (§10.1 — legacy map), so nothing already
delivered is thrown away.

### 0.4 The order of work

Kael first, and **stop** — his `down_0` PNG is the style proof and locks the real anchor table
(§1.2, D102). Only after approval: Round 2 (five bodies), Round 3 (monsters), Round 4
(entrances), Round 5 (icons), Round 6 (backdrops), Round 7 (props), then Round 8 (hero
animation, starting with Kael's world set). The full order, the stop points and the master
checklist are in §12.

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

This delivery starts with a STYLE PROOF for ONE character: Kael, the Vanguard (hooded
sword-and-shield knight) — delivered as an EMPTY-HANDED BASE BODY: hood, cloak, tunic, belt,
boots; no weapon, no shield, no armour pieces. The game puts the equipped sword, plate,
shield and emblem on top of your body at fixed anchor pixels (§1.2), so the body must
leave those two hand spots clear and empty.
If the look is approved the same rules roll out to the other five heroes (§4), then the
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
  32 x 32 canvas — no ground shadow, no floor, no frame (§7). A world prop is one
  small terrain object on a transparent 64 x 72 canvas (§9). A battle backdrop is
  the ONE exception to the transparency rule: a full-bleed opaque scene plate (§8).
- Background fully transparent (alpha 0) — battle backdrops excepted (opaque plate). No
  ground plane, no scenery, no frame, no border, no fake checkerboard, no text, no labels,
  no signature, no watermark. ONE subject per file — a backdrop is one whole scene.
- HERO ROUNDS (1 and 2) ARE BASE BODIES — see §1.2: hands empty, nothing held, no
  weapon, no shield, no armour piece, no emblem, no glow, no spell specks, no swing arc.
  The game layers the equipped gear on top of your body, so never bake it in.
- ROUND 1 (Kael) only: no invented extras — no wings, no extra capes, no glowing eyes.
  The face under the hood is a shadowed opening with two eye pixels only. The figure fills
  the height described below — do not shrink or upscale it to fill the canvas.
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

These numbers are the same for ALL SIX heroes — the party shares one body skeleton.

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
   - hero: **7** generations → 13 files (down, up, right, idle, attack, cast, hit)
   - monster: **2** generations → 3 files (idle, which also yields the roam, + attack),
     optional `cast`, `hit`, and a `back` view
   - **Rounds 4–7 convert too** — gates, exit tiles, icons, backdrops and props each have a `-Pose` path (§11.1).
5. **Anchor rule:** the §1.2 anchor pixels are **layout guidance only** — "arms hang relaxed
   at the sides, fists clear of the torso, at hip height". The converter re-centres the
   body, so the **first accepted Kael `down_0` PNG locks the real anchor table** and
   `gearLayers.js` re-fits to it in D102 Session 2.
6. **Output naming:** save each Comfy image as `<target>_<pose>.png` (e.g. `kael_down.png`,
   `enemy_slime_attack.png`) so the commands in §3.4–§5.1 are a straight copy-paste.
7. **Wiring:** nothing to register by hand. `src/render/spriteAssets.js` maps the delivered
   files under `assets/sprites/<id>/…` (heroes), `assets/sprites/monsters/…` and
   `assets/sprites/entrances/…` by **path** to sprite keys → `SPRITE_OVERRIDES`. A file that
   is missing or not yet loaded simply falls back to the procedural sprite, so you can
   convert heroes one by one and refresh the page to see each one land.

#### 2.1.1 What Comfy must not draw (owned by the pipeline or the game)

| Never in the Comfy image | Who owns it |
|---|---|
| the 1 px ink outline | converter `ApplyOutline` |
| the 4 stepped tones / exact hex palette / quantise | converter `BuildPalette` |
| the ground-shadow ellipse | converter `BakeShadow` |
| world frame 1 (1 px bob, leg stride, lyra hem sway) | converter `MakeWalk1` |
| every mirrored `left` file | converter `MirrorX` |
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

**Add for Rounds 1–2 (base bodies — empty hands):**

```
sword, shield, armour, breastplate, pauldrons, weapon, staff, rod, bow, quiver, emblem, crest, magic sparkles, glow, swing arc, held object, pointing finger, crossed arms
```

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
| Seed | **fixed per character** — the same seed for all 7 poses of one hero / both poses of one monster; note it next to the files |
| Pose + Identity Lock (heroes) | **OpenPose ControlNet** (`controlnet-openpose-sdxl-1.0.safetensors`, `strength 0.95`, `0.0 → 0.85`) using `pose_up` / `pose_right` / `pose_ne_*` (no face dots on rear views) + **IP-Adapter** from approved `down_0` (`weight_type: "style transfer"`, `weight 0.55`, **`start_at 0.35`**, `end_at 0.85` — delaying to `0.35` prevents the front face from overriding back/side angles) |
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
| hero world (down / up / right) | 48×60 | **896×1152** | SDXL portrait |
| hero battle (idle / attack / cast / hit) | 66×78 | **896×1152** | SDXL portrait (3/4 rear facing north-east) |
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
world frame `_1` (from frame 0) · every `left` file (mirror of `right`) · `hero_<id>_bust.png`
(crop of `down_0`) · monster roam `dir_<key>_down_0.png` (from monster `idle`).

### 2.6 Master check before converting (every round)

- [ ] one subject, centred, full length, white (or matching) margin on all four sides — nothing cropped
- [ ] Rounds 1–2: hands empty, nothing held · Round 3: monsters keep their weapons
- [ ] no ground shadow, no frame, no text, no signature, no second figure
- [ ] **view gate (§2.2.1):** `up` and the 4 battle poses show the BACK of the head / body — no face, no eyes; `right` is a true profile — one eye, one arm, one leg, nothing symmetrical. Any face on a rear frame, or a front-facing `right` = reroll that seed before converting
- [ ] hard flat colour blocks — no soft gradient, no dither, no halo
- [ ] the figure still reads at target size (≈ 60 px tall for a hero, 32 px for an icon)
- [ ] same seed kept for every pose of one character
- [ ] after converting: open `index.html`, check the World and the Battle screen, and run
      `node scripts/smoke-test.js` if anything in `src/` was touched

---

## 3. ROUND 1 — KAEL, the base-body style proof (7 generations → 13 files)

### 3.1 The character — Kael, the Vassal ("Vanguard") — the prompt block

Archetype: hooded sword-and-shield knight. Human adult, lean build, hood up,
crimson cloak over a plain quilted gambeson, leather belt, boots.

Use EXACTLY these colours. Derive every highlight/shade by multiplying the base hex
(e.g. x1.3 highlight, x0.55 shade) — never introduce a new hue:
  hood + cloak (crimson) .......... #7f1d1d   (highlight ~x1.3, shade ~x0.56)
  hair (under the hood edge) ....... #4a2c24   highlight #7c4a3a
  skin ............................. #d8b499   shade #a98268
  brass accent (trim, buckles) ..... #c9a25e
  BASE OUTFIT — quilted gambeson, the chest:
    base #94a3b8   light #e2e8f0   dark #475569
  leather belt + straps ............ #3a2920   highlight #5c4234
  boots ............................ #241812
  steel (buckles, boot caps) ....... #c8d2e0   highlight #f1f5f9  shade #8996a8
  INK OUTLINE ...................... #090b10

GEAR REFERENCE — DO NOT DRAW ANY OF THIS (the game layers it on top of your body):
  weapon "Flame Brand" ..... ember blade #fb923c · edge #fdba74 · grip #7c2d12 · guard #f59e0b
  armor  "Aegis Plate" ..... base #94a3b8 · light #e2e8f0 · dark #475569 · trim #c9a25e
  accessory "Lion Crest" ... brass lion emblem #f59e0b · glow #fde68a
  shield ................... Kael's off-hand kite shield: rim #c8d2e0, shade #8996a8,
                             cloak-red field #7f1d1d, brass boss #c9a25e

Because the weapon, the plate and the crest are added later, the base body carries NO
warm-bright element: the brightest things on the figure are the brass trim (#c9a25e) and
the gambeson highlight (#e2e8f0). Everything else stays cold steel / crimson / leather.

### 3.2 Files to deliver — Kael (13 files, PNG-32 with alpha, exact pixel sizes)

A) WORLD SPRITE — canvas 48 x 60 per frame. Character centre x = 24, boots rest on
   y = 56 (4 px of empty floor below the feet), figure ~44-48 px tall from hood top
   to sole. 8 files: four facings x two walk frames.
     dir_hero_kael_down_0.png    dir_hero_kael_down_1.png     (facing the viewer)
     dir_hero_kael_up_0.png      dir_hero_kael_up_1.png       (back view, cloak covers the torso)
     dir_hero_kael_right_0.png   dir_hero_kael_right_1.png    (profile, facing RIGHT)
     dir_hero_kael_left_0.png    dir_hero_kael_left_1.png     (= the two right files mirrored
                                                                horizontally, pixel-exact)
   Rules:
   - Frame 0 and frame 1 are the SAME drawing: frame 1 differs only by a 1 px vertical bob
     and a 2-3 px leg stride. Never redesign between frames.
   - Hooded head, front view: a 16 px wide hood with a shadowed face opening.
   - BASE BODY, hands empty on the §1.2 anchors — nothing held, no shield, no plate:
   - down : both arms hang relaxed at the sides, empty fists on (35, 40) and (13, 39).
   - right: the leading arm swings forward, empty fist on (34, 34); the off arm trails back.
   - up   : the cloak covers the torso; both empty fists hang at the sides on (35, 40)/(13, 39).

B) BATTLE SPRITE (REAR view — the hero seen from behind, facing the enemies) —
   canvas 66 x 78 per pose. Centre x = 33, boots rest on y = 72. 4 files:
     hero_kael.png          idle  : standing, cloak hanging, arms relaxed, empty fists on
                                    (50, 44) and (18, 49)
     hero_kael_attack.png   attack: a forward lunge with the torso twisted to the left, the
                                    weapon arm reaching out and up, empty fist on (45, 39),
                                    cloak billowing — the BODY action only: no weapon, no
                                    swing arc, no trail
     hero_kael_cast.png     cast  : both arms raised, the weapon hand high on (48, 36), the
                                    free hand open on (19, 47) — no specks, no glow
                                    (the game adds the light)
     hero_kael_hit.png      hit   : recoil, torso leaning back, cloak flared, arms flung wide,
                                    empty fists on (42, 50) and (13, 51)
   All four poses are the same person, same proportions, same colours as the world sprite.

C) BUST / PORTRAIT — canvas 90 x 90:
     hero_kael_bust.png
   Do NOT draw new art: this is the 30 x 30 top-centre block of dir_hero_kael_down_0.png
   (source columns 9-38, rows 0-29) scaled x3 with nearest-neighbour. It is the base body —
   hood, shoulders and cloak; nothing held appears in this crop.
   If your tool cannot crop, deliver down_0 and say so — we will crop it.

### 3.3 Scale fallback (applies to every round)

SCALE FALLBACK: if your image tool cannot output the exact small canvases, output at an exact
INTEGER multiple (x4: world 192 x 240, battle 264 x 312, bust 360 x 360) with hard pixels and
NO smoothing, and state the scale factor. Never deliver a non-integer scale.

### 3.4 ComfyUI prompts — Kael's 7 generations

**Character line (constant for all 7 poses):**

```
hooded knight, lean adult, deep crimson hood and cloak, quilted slate-grey gambeson, brown leather belt, dark leather boots, brass buckles, pale skin
```

**Pose tails** — the full positive prompt is `§2.2 prefix` + `, ` + the character line + `, ` + the tail. **View rule (§2.2.1):** rows 2 and 4–7 are BACK poses — prefix the tail with the BACK view lead and add the BACK view negative; row 3 (`right`) is a PROFILE — prefix with the PROFILE lead and add the PROFILE negative; row 1 (`down`) stays FRONT:

| # | Save as | Pose tail |
|---|---|---|
| 1 | `kael_down.png` | `facing the viewer, standing straight, hood up, face opening in shadow with two small eye highlights, both arms hanging relaxed at the sides, empty open hands` |
| 2 | `kael_up.png` | `seen from behind, back view, crimson cloak covering the whole back, back of the hood, arms hanging relaxed at the sides, empty hands` |
| 3 | `kael_right.png` | `side profile facing right, mid-walk, hood up, shadowed face opening, leading arm swinging forward with an empty hand, trailing arm back` |
| 4 | `kael_idle.png` | `seen from behind, rear view, standing idle, crimson cloak hanging down the back, arms relaxed at the sides, empty hands` |
| 5 | `kael_attack.png` | `seen from behind, rear view, forward lunge, torso twisted to the left, weapon arm reaching out and up to the upper left, empty fist, crimson cloak billowing, boots planted` |
| 6 | `kael_cast.png` | `seen from behind, rear view, both arms raised high, hands empty, crimson cloak falling down the back` |
| 7 | `kael_hit.png` | `seen from behind, rear view, recoil, torso leaning back, cloak flared, arms flung wide, empty hands` |

**Commands** — `-Pose down` also writes `down_1` + the 90×90 bust; `-Pose right` also writes
`left_0` / `left_1`:

```
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\kael_down.png"   -Target kael -Pose down
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\kael_up.png"     -Target kael -Pose up
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\kael_right.png"  -Target kael -Pose right
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\kael_idle.png"   -Target kael -Pose idle
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\kael_attack.png" -Target kael -Pose attack
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\kael_cast.png"   -Target kael -Pose cast
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\kael_hit.png"    -Target kael -Pose hit
```

**Look at the raw PNG before converting:** one figure · centred · full length with white
margin on all four sides · nothing cropped · hands empty, nothing held · no shield, no
breastplate, no pauldrons · no ground shadow · no frame, no text · hard flat colour blocks
(not a soft gradient). If a hand grips something, re-roll that seed — the converter cannot
separate a baked weapon from the body.

### 3.5 Round 1 delivery checklist (self-check before handing over Kael)

- [ ] 13 files, names exactly as listed, PNG with transparent background
- [ ] every canvas exactly the size above (or a clearly stated integer multiple)
- [ ] 1 px ink outline #090b10 around the whole silhouette on every frame
- [ ] no anti-aliasing, no gradients, no blur, no baked checkerboard, no text
- [ ] only the hexes from §3.1 (plus their multiplied shades/highlights)
- [ ] top-left light: rim on upper-left edges, shade lower-right, ground shadow baked
      lower-right under the feet
- [ ] world frame 0 and frame 1 identical except the 1 px bob / leg stride
- [ ] at 100% zoom the sprite reads immediately as: hooded knight, crimson cloak,
      steel gambeson, brass trim, EMPTY HANDS — and nothing held
- [ ] BASE BODY: no weapon, no shield, no breastplate, no pauldrons, no gorget, no emblem,
      no glow, no specks, no swing arc anywhere in the 13 files
- [ ] the weapon-hand fist centre sits on its §1.2 anchor pixel (+-1 px) in every
      frame; the off-hand fist sits on the off-hand anchor; frame 1 anchors are 1 px higher
- [ ] bust is the exact x3 crop of the down frame, not a redraw

---

## 4. ROUND 2 — THE OTHER FIVE BASE BODIES (35 generations → 65 files)

### 4.1 The five heroes — shared rules, prompt blocks and checklist

Send this section only AFTER Kael is approved. Same canvases, same file pattern and same
rules as Kael — replace <id> with the hero's id (lyra · torin · vesper · soren · bram):
  dir_hero_<id>_down_0.png  dir_hero_<id>_down_1.png     (48 x 60, facing the viewer)
  dir_hero_<id>_up_0.png    dir_hero_<id>_up_1.png       (48 x 60, back view)
  dir_hero_<id>_right_0.png dir_hero_<id>_right_1.png    (48 x 60, profile facing RIGHT)
  dir_hero_<id>_left_0.png  dir_hero_<id>_left_1.png     (= the two right files mirrored)
  hero_<id>.png  hero_<id>_attack.png  hero_<id>_cast.png  hero_<id>_hit.png  (66 x 78, REAR view)
  hero_<id>_bust.png                                      (90 x 90 = the x3 crop of the down frame)
Shared rules (all five, and Kael):
- BASE BODY ONLY — the same contract as Kael: empty hands, nothing held, no weapon, no
  shield, no armour pieces, no emblem, no glow, no specks. Each hero block lists their gear
  under "gear reference — DO NOT DRAW (the game layers it)".
- Same skin as Kael: #d8b499, shade #a98268. Same proportions, same foot line (boots on
  y 56 of the world canvas, y 72 of the battle canvas, centre x 24 / x 33) and the SAME
  §1.2 anchor pixels for the two empty fists — all six heroes share one skeleton.
- hood UP   (Kael, Vesper, Soren): a 16 px wide hood, face opening in shadow, two eye pixels
  only; the hair hex is a 1-2 px sliver under the hood edge.
- hood DOWN (Lyra, Torin, Bram): bare head, hair drawn in the hair hex + highlight.
- Base outfit = the class silhouette in the hero's own tunic + cloak hexes: a long robe for
  Lyra, the ragged shoulder mantle for Torin, the half-cloak for Vesper, the long back cloak
  for Bram. No invented extras (no wings, no pets, no glow).
- A long robe hides the legs: frame 1 of the world sprite then differs by the 1 px bob plus a
  2-3 px HEM SWAY instead of a leg stride.
- The chest stays a plain flat surface — the game lays the equipped armour over it.

----- LYRA — Arcanist (staff mage) — hood DOWN -----
Build: slender, long robe to the ankles (no visible legs), long silver hair.
  hair ................ #cbd5e1   highlight #e2e8f0
  cloak / mantle ...... #4c1d3d   (same multiply rule: hi ~x1.3, shade ~x0.56)
  robe (base outfit) .. #6b7280   shade #374151   — the long robe IS her base outfit
  accent .............. #d4af63   (clasp, belt buckle)
  gear reference — DO NOT DRAW: weapon "Storm Rod" (shaft #6b4f35, orb #a78bfa, glow
    #e9d5ff, slate cage #374151) · armor "Ember Vestment" (base #991b1b light #dc2626
    dark #450a0a trim #f59e0b) · accessory "Silver Harp charm" (#e5e7eb, glow #f8fafc)
  down : both arms relaxed at the sides, empty hands on (35, 40) and (13, 39); hem pooled.
  right: leading empty fist forward on (34, 34); hem trailing behind.
  up   : silver hair over the mantle, both empty fists at the sides on (35, 40)/(13, 39).
  battle: rear view, arms relaxed; attack = a forward lunge with the torso twisted left, the
          weapon arm reaching out and up, empty fist on (45, 39); cast = both arms raised,
          weapon hand high on (48, 36), free hand open on (19, 47) — no specks, no glow;
          hit = torso leaning back, hair and robe flaring, fists on (42, 50) / (13, 51).

----- TORIN — Bruiser (heavy blade) — hood DOWN -----
Build: broad and heavy — the widest shoulders of the six.
  hair ................ #785a3a   highlight #a37d52   (short cropped)
  cloak ............... #2d4034   (short ragged shoulder mantle)
  tunic (base outfit) . #8b949e   shade #464f5a
  accent .............. #b88940
  gear reference — DO NOT DRAW: weapon "Glacier Blade" greatsword (blade #bae6fd, edge
    #e0f2fe, grip #1e3a5f, guard #94a3b8) · armor "Glacial Mail" (base #7d93a8 light
    #bae6fd dark #334155 trim #e0f2fe) · no accessory in his kit (any hero can wear one —
    the game draws it)
  down : both arms relaxed at the sides, empty fists on (35, 40) and (13, 39).
  right: leading empty fist forward on (34, 34), off arm back at the hip.
  up   : the back of the mantle, both empty fists at the sides.
  battle: rear view, arms relaxed; attack = a wide body lunge with a torso twist, weapon fist
          on (45, 39) — the swing trail is drawn by the game, do NOT bake an arc;
          cast = the weapon fist raised high on (48, 36); hit = staggered back, fists on
          (42, 50) / (13, 51).

----- VESPER — Tactician (dual dagger) — hood UP -----
Build: lean and compact, short half-cloak.
  hair ................ #1f2430   highlight #3f495c   (a sliver under the hood edge)
  cloak ............... #1e3a42
  tunic (base outfit) . #5c6670   shade #2f3640
  accent .............. #94a3b8
  gear reference — DO NOT DRAW: weapon "Viper Dagger x2" (blade #4ade80, edge #bbf7d0,
    grip #14532d, guard #166534) · armor "Scout Brigandine" (base #7c5a3a light #a8845c
    dark #3f2d1e trim #c9a25e) · accessory "Volt Ring" (#fde047, spark #fef9c3)
  down : both arms low and relaxed, empty hands on (35, 40) and (13, 39); hood shadow, two
         eye pixels.
  right: leading empty fist forward on (34, 34), off hand at the hip.
  up   : the back of the hood, both empty fists at the sides.
  battle: rear view, arms relaxed; attack = a low body lunge, both fists forward, weapon fist
          on (45, 39); cast = both forearms lifted, fists on (48, 36) / (19, 47) — no spark;
          hit = side recoil, hood flared, fists on (42, 50) / (13, 51).

----- SOREN — Sage Archer (bow) — hood UP -----
Build: lean and tall.
  hair ................ #3d2f28   highlight #614c41   (a sliver under the hood edge)
  cloak ............... #273549
  tunic (base outfit) . #7a8694   shade #434c59
  accent .............. #c9a25e
  gear reference — DO NOT DRAW: weapon "Gale Bow" + nocked arrow (limb #8c6239, string
    #cbd5e1, arrow #cbd5e1, head / fletching #bef264) · no armor and no accessory in his kit
    (any hero can wear one — the game draws it)
  down : arms relaxed, empty hands on (35, 40) and (13, 39) — nothing held, no quiver.
  right: leading empty fist forward on (34, 34), off arm back.
  up   : the back of the hood and cloak, both empty fists at the sides — no quiver, no limb.
  battle: rear view, arms relaxed; attack = a body lunge with the torso twist, the leading
          arm reaching out, empty fist on (45, 39); cast = the weapon arm raised high on
          (48, 36), free hand open on (19, 47) — no specks; hit = arms flung down and wide,
          fists on (42, 50) / (13, 51).

----- BRAM — Sentinel (spear knight) — hood DOWN -----
Build: tall and broad — the biggest of the six.
  hair ................ #5b6470   highlight #8b95a3   (short cropped)
  cloak ............... #5c1d24   (long back cloak)
  tunic (base outfit) . #9aa3ad   shade #454d59
  accent .............. #c2934c
  gear reference — DO NOT DRAW: weapon "Sunlit Spear" (blade #fcd34d, edge #fef3c7, shaft
    #78573a) · no armor and no accessory in his kit (any hero can wear one — the game draws it)
  down : both arms relaxed at the sides, empty fists on (35, 40) and (13, 39).
  right: leading empty fist forward on (34, 34), both arms swinging with the stride.
  up   : the long back cloak, both empty fists at the sides.
  battle: rear view, arms relaxed; attack = a straight body thrust with the torso twist,
          weapon fist on (45, 39) — the motion is drawn by the game; cast = the free fist
          raised on (48, 36); hit = recoil, cloak flared, fists on (42, 50) / (13, 51).

ROUND 2 CHECKLIST (per hero — 13 files each, 65 files total)
- [ ] the 8 world + 4 battle + 1 bust file names exactly as above for <id>
- [ ] same proportions / foot line / skin / anchor pixels as Kael — the six read as ONE party
- [ ] every hex comes from that hero's own block (no other hero's colours, no new hue)
- [ ] BASE BODY: hands empty on the §1.2 anchors — no weapon, no shield, no armour
      piece, no emblem, no glow, no specks
- [ ] bust is the exact x3 crop of the down frame, not a redraw
- [ ] frame 0 and frame 1 identical except the 1 px bob + stride / hem sway

### 4.2 ComfyUI prompts — the five base bodies (35 generations)

Same 7 pose tails as §3.4 (swap the garment words for the hero's own line). Full positive
prompt = `§2.2 prefix` + `, ` + that hero's character line + `, ` + the pose tail — with the
§2.2.1 view lead + view negative on every `up` / `right` / battle-rear row.

**Commands** — identical to §3.4, with the hero's own tag and the same pose list:

```
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\<target>_<pose>.png" -Target <target> -Pose <pose>
```

Hero tags: `lyra` · `torin` · `vesper` · `soren` · `bram`
Poses: `down` · `up` · `right` · `idle` · `attack` · `cast` · `hit`

#### 4.2.1 LYRA — `lyra`

```
hooded mage, slender adult woman, long silver hair, hood down, long grey robe to the ankles, deep plum mantle and cloak over the robe, small brass clasp, pale skin
```

| Save as | Pose tail |
|---|---|
| `lyra_down.png` | `facing the viewer, standing straight, hood down, long silver hair, arms hanging relaxed at the sides, empty open hands, robe hem at the feet` |
| `lyra_up.png` | `seen from behind, back view, long silver hair over the plum mantle, arms hanging relaxed at the sides, empty hands` |
| `lyra_right.png` | `side profile facing right, mid-walk, long silver hair, robe hem trailing at the feet, leading arm swinging forward with an empty hand` |
| `lyra_idle.png` | `seen from behind, rear view, standing idle, long silver hair over the plum mantle, arms relaxed at the sides, empty hands` |
| `lyra_attack.png` | `seen from behind, rear view, forward lunge, torso twisted to the left, weapon arm reaching out and up to the upper left, empty fist, robe hem trailing` |
| `lyra_cast.png` | `seen from behind, rear view, both arms raised high, hands empty, sleeves falling back, robe hem at the feet` |
| `lyra_hit.png` | `seen from behind, rear view, recoil, torso leaning back, silver hair and robe hem flaring, arms flung wide, empty hands` |

#### 4.2.2 TORIN — `torin`

```
hooded ranger, broad heavy man, short brown hair, hood down, dark green ragged shoulder mantle, slate-grey tunic, leather belt, dark boots, brass buckle, weathered tan skin
```

| Save as | Pose tail |
|---|---|
| `torin_down.png` | `facing the viewer, standing straight, hood down, short brown hair, broad shoulders, arms hanging relaxed at the sides, empty open hands` |
| `torin_up.png` | `seen from behind, back view, dark green ragged shoulder mantle, short brown hair, arms hanging relaxed at the sides, empty hands` |
| `torin_right.png` | `side profile facing right, mid-walk, heavy build, hood down, leading arm swinging forward with an empty hand, trailing arm back` |
| `torin_idle.png` | `seen from behind, rear view, standing idle, dark green ragged shoulder mantle, arms relaxed at the sides, empty hands` |
| `torin_attack.png` | `seen from behind, rear view, forward lunge, torso twisted to the left, weapon arm reaching out and up to the upper left, empty fist, mantle flapping` |
| `torin_cast.png` | `seen from behind, rear view, both arms raised high, hands empty, mantle lifted` |
| `torin_hit.png` | `seen from behind, rear view, recoil, torso leaning back, mantle flaring, arms flung wide, empty hands` |

#### 4.2.3 VESPER — `vesper`

```
hooded rogue, lean compact woman, hood up, short dark teal half-cloak to the waist, charcoal grey tunic and leggings, dark boots, steel-grey buckles, pale skin
```

| Save as | Pose tail |
|---|---|
| `vesper_down.png` | `facing the viewer, standing straight, hood up, shadowed face opening with two small eye highlights, arms hanging relaxed at the sides, empty open hands` |
| `vesper_up.png` | `seen from behind, back view, short dark teal half-cloak, back of the hood, arms hanging relaxed at the sides, empty hands` |
| `vesper_right.png` | `side profile facing right, mid-walk, hood up, short half-cloak swinging, leading arm swinging forward with an empty hand, trailing arm back` |
| `vesper_idle.png` | `seen from behind, rear view, standing idle, short dark teal half-cloak, arms relaxed at the sides, empty hands` |
| `vesper_attack.png` | `seen from behind, rear view, forward lunge, torso twisted to the left, weapon arm reaching out and up to the upper left, empty fist, short half-cloak flaring` |
| `vesper_cast.png` | `seen from behind, rear view, both arms raised high, hands empty, short half-cloak lifted` |
| `vesper_hit.png` | `seen from behind, rear view, recoil, torso leaning back, short half-cloak flaring, arms flung wide, empty hands` |

#### 4.2.4 SOREN — `soren`

```
hooded scholar, tall lean man, hood up, navy blue cloak, grey-blue tunic, leather belt, dark boots, brass clasp, pale skin
```

| Save as | Pose tail |
|---|---|
| `soren_down.png` | `facing the viewer, standing straight, hood up, shadowed face opening with two small eye highlights, arms hanging relaxed at the sides, empty open hands` |
| `soren_up.png` | `seen from behind, back view, navy blue cloak covering the whole back, back of the hood, arms hanging relaxed at the sides, empty hands` |
| `soren_right.png` | `side profile facing right, mid-walk, hood up, navy cloak trailing, leading arm swinging forward with an empty hand, trailing arm back` |
| `soren_idle.png` | `seen from behind, rear view, standing idle, navy blue cloak hanging down the back, arms relaxed at the sides, empty hands` |
| `soren_attack.png` | `seen from behind, rear view, forward lunge, torso twisted to the left, weapon arm reaching out and up to the upper left, empty fist, navy cloak billowing` |
| `soren_cast.png` | `seen from behind, rear view, both arms raised high, hands empty, navy cloak falling down the back` |
| `soren_hit.png` | `seen from behind, rear view, recoil, torso leaning back, navy cloak flared, arms flung wide, empty hands` |

#### 4.2.5 BRAM — `bram`

```
hooded guardian, tall broad man, short grey hair, hood down, deep wine-red long cloak down the back, light steel-grey tunic, wide leather belt, dark boots, copper-brass buckle, weathered skin
```

| Save as | Pose tail |
|---|---|
| `bram_down.png` | `facing the viewer, standing straight, hood down, short grey hair, broad shoulders, arms hanging relaxed at the sides, empty open hands` |
| `bram_up.png` | `seen from behind, back view, deep wine-red long cloak covering the whole back, short grey hair, arms hanging relaxed at the sides, empty hands` |
| `bram_right.png` | `side profile facing right, mid-walk, hood down, wine-red cloak trailing behind, leading arm swinging forward with an empty hand, trailing arm back` |
| `bram_idle.png` | `seen from behind, rear view, standing idle, deep wine-red long cloak hanging down the back, arms relaxed at the sides, empty hands` |
| `bram_attack.png` | `seen from behind, rear view, forward lunge, torso twisted to the left, weapon arm reaching out and up to the upper left, empty fist, wine-red cloak billowing` |
| `bram_cast.png` | `seen from behind, rear view, both arms raised high, hands empty, wine-red cloak falling down the back` |
| `bram_hit.png` | `seen from behind, rear view, recoil, torso leaning back, wine-red cloak flared, arms flung wide, empty hands` |

---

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

### 7.1 The 27 icons — hex blocks, prompt block and checklist

The Global Bag lists every item as one row: the icon sits on the dark iron modal
panel (#14171d) beside the item's name, and the shop / party gear pickers reuse the
same icons. That dark panel is the background an icon must read against — the ink
outline melts into it, so every object needs a lit top-left rim and a brightest-tone
body that separates it from #14171d.

CANVAS — every icon is ONE file, 32 x 32, PNG-32, transparent background:
  - the object INCLUDING its 1 px ink outline sits inside a 24 x 24 safe box —
    columns 4-27, rows 4-27 — centred on (16, 16); at least 4 px of empty
    transparent margin on every side, nothing touches the canvas edge
  - NO ground shadow, NO floor, NO frame, NO backing plate, NO slot border —
    the bag row draws its own slot (item icons are the one exception to the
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
- [ ] the object + its 1 px ink outline sits inside x 4-27 / y 4-27, centred on
      (16, 16), 4 px clear margin all round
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

### 7.2 ComfyUI prompts — the 27 icons

> **Convert:** `-Pose icon` — the icon path bakes **no** shadow and uses the shared gothic palette (§11.1).

Prefix tail: `single inventory icon, centered, plain pure white background`.
One object per icon, centred, a wide white margin on every side, nothing touching the frame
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

## 10. ROUND 8 — THE HERO ANIMATION SET (73 frames per hero + 18 gear overlay layers)

> **Status: spec — nothing generated yet** (D108–D111, `docs/ROADMAP.md`).
> **Locked** numbers come from code that already ships (`GEOM`, `GRID_*_EMBLEM`, the `DESCRIPTORS`
> colours and the `draw*` pin rules in `src/render/gearLayers.js`) — they must not drift.
> *(proposed)* numbers are this spec's layout proposal for frames that have no shipped
> counterpart yet: they lock the moment the first accepted frame of that stance is converted,
> exactly the way §1.2 did for D102.

Why this round exists: a shipped hero is **13 static files** (2 world frames per facing, 4 battle
poses). Round 8 turns the hero into a real pixel actor — 73 authored frames per hero, each with
its own anchor row — and moves the gear off the canvas: **one PNG overlay layer per gear piece**,
so the game composites `body frame → gear overlay` and `gearLayers.js` (the code-drawn gear of
D102) becomes the fallback.

### 10.0 What one hero costs

| View | Canvas | Stances (frames) | Authored |
|---|---|---|---|
| `world_down` | 48×60 | idle 4 · walk 6 | 10 |
| `world_up` | 48×60 | idle 4 · walk 6 | 10 |
| `world_right` | 48×60 | idle 4 · walk 6 | 10 |
| `world_left` | 48×60 | **mirror of `world_right`** — derived, never authored | 0 (10 derived) |
| `battle_rear` | 66×78 | idle 4 · attack 6 · cast 5 · hit 3 · guard 2 · downed 1 · victory 4 | 25 |
| `battle_side` (facing right) | 66×78 | idle 4 · attack 6 · cast 5 · hit 3 | 18 |
| **per hero** | | | **73** (+10 derived mirrors) |

Six heroes → **438 authored body PNGs** + 60 derived `world_left` files.
Gear overlays: 18 layers × 73 frames = **1,314 PNGs**, derived from ~108 raw item generations
(§10.4).

The hero `world_up` frame keeps the D102 rule: the mantle covers the back, so **armour, shield
and weapon overlays for `world_up` are fully transparent frames** (they exist so the loader path
is uniform) — only the accessory emblem has pixels there.

### 10.1 File names, frame indices and the legacy map

Frames are 0-based (`0 … n−1`) and always loop. The folder is the hero's own folder
(`assets/sprites/<id>/`), the name is the contract:

```
body_<id>_world_down_idle_0.png     … _idle_3.png
body_<id>_world_down_walk_0.png     … _walk_5.png
body_<id>_world_up_*   ·  body_<id>_world_right_*   ·  body_<id>_world_left_*  (derived mirror)
body_<id>_battle_rear_idle_0.png    … _idle_3.png
body_<id>_battle_rear_attack_0.png  … _attack_5.png
body_<id>_battle_rear_cast_0.png    … _cast_4.png
body_<id>_battle_rear_hit_0.png     … _hit_2.png
body_<id>_battle_rear_guard_0.png   _guard_1.png · _downed_0.png · _victory_0..3.png
body_<id>_battle_side_idle_0..3.png · _attack_0..5.png · _cast_0..4.png · _hit_0..2.png
```

`<id>` = the hero tag: `kael` · `lyra` · `torin` · `vesper` · `soren` · `bram`.

**Legacy map — the 13 shipped files become frame 0 of their stance** (no file is orphaned):

| Shipped today | Becomes |
|---|---|
| `dir_hero_<id>_down_0.png` | `body_<id>_world_down_idle_0.png` |
| `dir_hero_<id>_down_1.png` | `body_<id>_world_down_walk_0.png` |
| `dir_hero_<id>_up_0.png` / `_up_1.png` | `world_up_idle_0` / `world_up_walk_0` |
| `dir_hero_<id>_right_0.png` / `_right_1.png` | `world_right_idle_0` / `world_right_walk_0` |
| `dir_hero_<id>_left_0.png` / `_left_1.png` | `world_left_idle_0` / `world_left_walk_0` (mirror) |
| `hero_<id>.png` | `battle_rear_idle_0.png` |
| `hero_<id>_attack.png` · `_cast.png` · `_hit.png` | `battle_rear_attack_0` · `_cast_0` · `_hit_0` |
| `hero_<id>_bust.png` | unchanged — 90×90, ×3 crop of `down_0` (cols 9–38, rows 0–29) |

The shipped `_1` frames (the converter's `MakeWalk1` — 1 px bob + leg stride / Lyra hem sway)
are the **first walk frame** of the new set; frames 1–5 of each walk and 1–3 of each idle are new.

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
| 3 | idle | 0 | (35, 40) | (13, 39) |
| 0 | walk | 0 | (35, 40) | (13, 39) |
| 1 | walk | −1 | (35, 39) | (13, 38) |
| 2 | walk | −1 + weapon swing | (35, 38) | (13, 38) |
| 3 | walk | 0 | (35, 40) | (13, 39) |
| 4 | walk | −1 | (35, 39) | (13, 38) |
| 5 | walk | −1 + off swing | (35, 39) | (13, 37) |

`world_right` (base (34,34) / (16,38); `world_left` = `47 − x`):

| Frame | Stance | Weapon hand | Off-hand |
|---|---|---|---|
| 0 | idle | (34, 34) | (16, 38) |
| 1 | idle | (34, 33) | (16, 37) |
| 2 | idle | (34, 33) | (16, 37) |
| 3 | idle | (34, 34) | (16, 38) |
| 0 | walk | (36, 34) | (15, 38) |
| 1 | walk | (35, 33) | (16, 37) |
| 2 | walk | (34, 33) | (17, 37) |
| 3 | walk | (32, 34) | (18, 38) |
| 4 | walk | (33, 33) | (17, 37) |
| 5 | walk | (34, 33) | (16, 37) |

The `bob` column is what the armour layer uses (`26 + bob`); an emblem rides the same bob
(`bob + ap[1]`, §10.2.1).

#### 10.2.4 BATTLE per-frame anchors *(proposed)* — 66×78

`battle_rear` — weapon hand / off-hand:

| Stance | f0 | f1 | f2 | f3 | f4 | f5 |
|---|---|---|---|---|---|---|
| idle (4) | 50,44 / 18,49 | 50,43 / 18,48 | 50,43 / 18,48 | 50,44 / 18,49 | — | — |
| attack (6) | 48,42 / 23,48 | 46,40 / 22,47 | 45,39 / 21,46 | 44,38 / 21,46 | 45,39 / 21,46 | 47,42 / 22,48 |
| cast (5) | 50,42 / 21,51 | 49,39 / 20,49 | 48,36 / 19,47 | 48,36 / 19,47 | 49,38 / 20,49 | — |
| hit (3) | 42,50 / 13,51 | 40,51 / 12,52 | 43,50 / 13,51 | — | — | — |
| guard (2) | 49,42 / 20,45 | 49,43 / 20,46 | — | — | — | — |
| downed (1) | 44,63 / 20,63 | — | — | — | — | — |
| victory (4) | 50,36 / 20,47 | 50,36 / 20,46 | 50,36 / 20,45 | 50,36 / 20,46 | — | — |

`battle_side` — weapon hand / off-hand:

| Stance | f0 | f1 | f2 | f3 | f4 | f5 |
|---|---|---|---|---|---|---|
| idle (4) | 48,44 / 24,49 | 48,43 / 24,48 | 48,43 / 24,48 | 48,44 / 24,49 | — | — |
| attack (6) | 52,43 / 26,48 | 54,41 / 27,47 | 55,40 / 27,47 | 56,39 / 27,47 | 55,40 / 27,47 | 53,43 / 26,49 |
| cast (5) | 51,43 / 27,49 | 50,40 / 26,47 | 50,37 / 26,45 | 50,37 / 26,45 | 50,39 / 26,47 | — |
| hit (3) | 40,50 / 20,51 | 38,51 / 19,52 | 41,50 / 20,51 | — | — | — |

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

### 10.3 The 18 gear overlay layers

**What an overlay is:** a transparent PNG on the **same canvas and in the same coordinate space as
the body frame** (48×60 world, 66×78 battle), so the game composites `body → overlay` at one
origin and the frame's `world_left` mirror needs nothing extra. One overlay set per gear piece,
**shared by all six heroes** — the skeleton and the anchor rows are the same, the body art is not.

Files: `assets/sprites/overlays/<layer>_<view>_<stance>_<n>.png` — 18 layers × 73 frames =
**1,314 PNGs**.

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

### 10.4 ComfyUI prompts — the 73 body frames

Full positive prompt = **§2.2 prefix** + `, ` + the hero's own character line (the Round 1–2 line,
unchanged) + `, ` + the **stance tail** + `, ` + the **frame modifier**. Negative = §2.3 core
negative + the Rounds 1–2 base-body add. Size **512×640** (§2.5), one generation per frame.

**Lock the set:** one **seed per hero** for all 73 frames, plus the approved
`body_<id>_world_down_idle_0.png` attached as the reference (IP-Adapter / pose ControlNet) so the
hood, cloak, palette and proportions do not drift. Re-roll only the individual frame that fails —
never the whole set.

**Comfy must NOT draw here:** gear of any kind (still a base body), the ground shadow, the ink
outline, glow or spell specks, **motion blur, afterimages, speed lines or a swing arc** — the
motion reads through limb positions alone.

Garment words in the table (*crimson cloak*, *hood*, *tunic*) are Kael's: swap them for the hero's
own character line (§4.1) exactly as Rounds 1–2 do.

| View · stance | Stance tail |
|---|---|
| `world_down_idle` | facing the viewer, standing idle, hood up, face opening in shadow with two small eye highlights, both arms hanging relaxed at the sides, empty open hands, plain flat tunic chest |
| `world_down_walk` | facing the viewer, walking straight toward the viewer, hood up, shadowed face opening, arms swinging naturally at the sides, empty open hands |
| `world_up_idle` | seen from behind, standing idle, crimson cloak covering the whole back, back of the hood, arms relaxed at the sides, empty hands |
| `world_up_walk` | seen from behind, walking away from the viewer, cloak swaying with the stride, arms swinging naturally, empty hands |
| `world_right_idle` | side profile facing right, standing idle, hood up, shadowed face opening, arms relaxed at the sides, empty hands |
| `world_right_walk` | side profile facing right, mid-walk, hood up, leading arm swinging forward with an empty hand, trailing arm back, cloak trailing |
| `battle_rear_idle` | seen from behind, rear view, standing idle, crimson cloak hanging down the back, arms relaxed at the sides, empty hands |
| `battle_rear_attack` | seen from behind, rear view, forward lunge, torso twisted to the left, weapon arm reaching out and up to the upper left, empty fist, crimson cloak billowing, boots planted |
| `battle_rear_cast` | seen from behind, rear view, both arms raised high, hands empty, crimson cloak falling down the back |
| `battle_rear_hit` | seen from behind, rear view, recoil, torso leaning back, cloak flared, arms flung wide, empty hands |
| `battle_rear_guard` | seen from behind, rear view, braced crouch, off arm across the chest, weapon arm forward and low, empty hands, cloak drawn in |
| `battle_rear_downed` | seen from behind, rear view, collapsed onto one knee, head bowed, cloak pooled on the ground, both empty hands on the ground |
| `battle_rear_victory` | seen from behind, rear view, standing tall, off arm rising, empty fist raised, hood tilted up, cloak settling |
| `battle_side_*` | side profile facing right, rear-quarter battle stance — the `battle_rear_*` tail of that stance, re-aimed to the right (attack: lunge to the right, weapon arm swinging from behind to the upper right) |

**Frame modifiers** — appended as the last clause:

| Stance | f0 | f1 | f2 | f3 | f4 | f5 |
|---|---|---|---|---|---|---|
| idle (4) | rest pose | inhale, chest 1 px higher, cloak hem sways left | chest high, cloak hem sways right | settle back to rest | — | — |
| walk (6) | contact — left foot forward | passing — right knee rising | push — right foot planted, left heel lifting | contact — right foot forward | passing — left knee rising | push — left foot planted, right heel lifting |
| attack (6) | wind-up, torso twisted left, weapon arm back and low | rising swing | apex — arm reaching out and up, cloak billowing | full extension, cloak flared | recoil | recover toward the stance |
| cast (5) | gathering, both arms low | arms rising | apex — both arms raised high | hold at the apex | settle | — |
| hit (3) | impact — torso leaning back, cloak flared | pushed further back | recover | — | — | — |
| guard (2) | brace | settle 1 px down | — | — | — | — |
| victory (4) | off-fist rising | off-fist at shoulder height | off-fist raised high | off-fist lowering | — | — |

World-idle/world-walk modifiers are the same leg and arm beats seen from the front, back or
profile of that view; the weapon hand always stays the viewer's-right hand in `down` / `up` /
`battle_rear` and the leading hand in `right` / `battle_side`.

#### 10.4.1 ComfyUI prompts — the 18 overlay layers (~108 raw item generations)

An overlay is generated as **the item alone**, once per **angle family** — the 73 frame files of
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
  `battle_rear` · `battle_side`. **9 × 8 + 4 × 4 + 4 × 4 + 4 = 108 generations → 1,314 files.**

| Angle clause | Meaning |
|---|---|
| `world_front` / `battle_rear_idle` | upright, grip at the bottom, blade / head at the top |
| `world_side` / `battle_side_idle` | the same piece seen from the side, grip at the bottom |
| `…_windup` | the same piece tilted about 30° back to the left, grip at the bottom |
| `…_strike` | the same piece tilted about 30° forward to the right, grip at the bottom |
| armour / accessory / shield | one front view and one side view for the world, one rear and one side view for battle — no angles, the pin rule places them |

The converter writes the 73 files of a layer from its 4–8 angle PNGs; a frame whose stance uses an
angle family the layer does not have falls back to the stance's `idle` angle.

### 10.5 Round 8 checklist (per hero, then per layer)

- [ ] **73 body files** present, names exact (§10.1), 48×60 world / 66×78 battle, PNG-32, transparent
- [ ] every frame's weapon-hand and off-hand fist centre on its §10.2 anchor pixel (±1 px)
- [ ] `world_left` frames are exact mirrors of `world_right` — derived, never authored
- [ ] still a BASE BODY: no weapon, no shield, no plate, no emblem, no glow, no spell specks
- [ ] no motion blur, no afterimage, no speed line, no swing arc
- [ ] the same hood / cloak / proportions in all 73 frames (one seed + the approved reference)
- [ ] the ceiling rule holds (§10.2.5) — nothing above y 36 (battle) / y 32 (world)
- [ ] the loop closes: `idle_3 → idle_0` and `walk_5 → walk_0` read as one motion
- [ ] no pure white, no pure black, palette from that hero's own hex block (§3.1 / §4.1)
- [ ] **overlay**: transparent everywhere except the piece; 1 px ink outline `#090b10`; no shadow,
      no glow halo, no hand, no body part, no text
- [ ] overlay pinned per §10.3 (grip / boss / chest rect / emblem anchor), colours from the
      `DESCRIPTORS` row of that layer
- [ ] overlay `world_up` frames empty for weapon / armour / shield; the emblem rides the mantle
- [ ] `shield_kite` only on `sword_shield` heroes; `viper_dagger` second blade + `hunters_bow`
      string hand on the off-hand anchor
- [ ] `world_left` overlays are mirrors of `world_right`

### 10.6 Delivery order for Round 8

1. **Kael world set** — 30 frames + 10 derived mirrors.
2. **Style sheet first (D89):** a sample page renders the real frames at 1× and 4× beside the
   shipped art, with the anchor crosshairs drawn on — wait for the OK before anything is wired
   into the game.
3. Kael `battle_rear` 25 → `battle_side` 18.
4. Kael's overlay layers for the gear he ships with (`flame_brand`, `knights_plate`, one
   accessory, `shield_kite`) → sign-off the pin rules → then the remaining layers.
5. The other five heroes in the §4 order: **Lyra → Torin → Vesper → Soren → Bram**.
6. **Keep the 13 legacy files** until `spriteAssets.js` maps the new frame paths (§11 gap 5) —
   then the legacy names can be retired in one commit.

---

## 11. THE CONVERTER — commands, coverage, gaps

`scripts/convert-comfy-sprite.ps1` converts a raw ComfyUI PNG into the exact spec file(s):

```
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw ComfyUI output>.png" -Target <target> -Pose <pose>
```

| Parameter | Meaning |
|---|---|
| `-InputFile` | the raw PNG (mandatory) |
| `-Target` | the asset id — **free string, no ValidateSet** (see §11.3) |
| `-Pose` | ValidateSet: `down` `up` `right` `idle` `attack` `cast` `hit` `back` `gate` `exit` `icon` `backdrop` `prop` |
| `-ProjectRoot` | defaults to the repo root; every output lands under `assets/sprites/…` |

### 11.1 What each pose does today (all seven rounds)

| Pose | Target | Canvas · crop | Files written |
|---|---|---|---|
| `down` / `up` / `right` | a hero id (`kael` `lyra` `torin` `vesper` `soren` `bram`) | 48×60, art 46 px tall, feet row 55, cx 24 | `assets/sprites/<id>/dir_hero_<id>_<pose>_0.png` + `_1.png` (`MakeWalk1`: 1 px bob + leg stride, Lyra = long-robe hem sway) · `right` also `dir_hero_<id>_left_0/_1.png` (mirror) · `down` also `hero_<id>_bust.png` (90×90 = cols 9–38, rows 0–29 ×3) · shadow (25.5, 55.5) r 10.5 × 2.5 |
| `idle` / `attack` / `cast` / `hit` | a hero id | 66×78, art 58 px, feet row 71, cx 33 | `hero_<id>.png` (idle) or `hero_<id>_<pose>.png` · shadow (35, 71.5) r 16.5 × 3 |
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

Palettes are chosen by **`-Target`**: one block per hero (6), monster (6), gate (3), exit tile (3),
and a **shared gothic `default` block** that serves every Round 5 icon, Round 6 backdrop and
Round 7 prop.

### 11.2 Command per round

```powershell
# Round 1 — Kael (7 generations -> 13 files)
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\kael_down.png"   -Target kael -Pose down
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\kael_up.png"     -Target kael -Pose up
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\kael_right.png"  -Target kael -Pose right
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\kael_idle.png"   -Target kael -Pose idle
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\kael_attack.png" -Target kael -Pose attack
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\kael_cast.png"   -Target kael -Pose cast
.\scripts\convert-comfy-sprite.ps1 -InputFile "<raw>\kael_hit.png"    -Target kael -Pose hit
# Round 2 — the other five: the same 7 poses, hero tag in -Target and -Pose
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

- **`-Target` has no ValidateSet.** A typo never errors: a mistyped hero id falls through every
  output branch and writes *nothing*; a mistyped icon / prop / backdrop id silently uses the
  shared `default` palette and saves under the wrong name. Read the `Saved: …` lines.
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
| 5 | `spriteAssets.js` | still maps the 13 legacy paths per hero (`dir_hero_<id>_<dir>_0/_1` × 4, `hero_<id>` + `_attack`/`_cast`/`_hit`, `hero_<id>_bust`) → add the frame map; only then retire the legacy files |
| 6 | ceiling check | reject a frame whose anchor breaks §10.2.5 |
| 7 | parity test | a smoke-test block that composites body + overlay at frame 0 and matches `gearLayers.drawWorld` / `drawBattle` pixel-for-pixel — the guard that the pin rules never drift |

---

## 12. DELIVERY ORDER, SCALE FALLBACK & MASTER CHECKLIST

Send ONE round per message; paste the ROLE + §1.1 in front of it and attach the
reference screenshots. Wait for approval after each round:
  Round 1  Kael (base body) ..... 13 files   (the style proof — STOP here until approved)
  Round 2  five base bodies ..... 65 files   (13 per hero)
  Round 3  monsters ............. per species: battle idle + attack + roam down = 3
                                  (x 6 = 18), + cast/hit optional (+12), + back views
                                  optional (+4: the 3 catchable species + Wayay)
  Round 4  instance entrances ... 6 gate frames + 3 exit tiles = 9 files
  Round 5  item icons ............ 10 bag items + 17 gear pieces = 27 files
  Round 6  battle backdrops ...... 3 theme plates = 3 files   (opaque, 576 x 294)
  Round 7  world props ........... 4 gathering nodes + 2 chest states = 6 files
Everything when approved: 13 + 65 + 18 + 9 + 27 + 3 + 6 = 141 files.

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
- [ ] heroes (rounds 1 and 2) are BASE BODIES: hands empty on the §1.2 anchor pixels,
      nothing held, no shield, no armour piece, no emblem, no glow, no specks, no swing arc
- [ ] item icons (round 5): 32 x 32, 24 x 24 safe box, NO ground shadow, NO frame — a flat
      inventory object in that item's own palette
- [ ] battle backdrops (round 6): the ONLY full-bleed scene plates — 576 x 294, opaque, the
      visible frame inside the bleed, no figures, no text, no UI, no vignette/rays/motes
- [ ] world props (round 7): 64 x 72, anchor (32, 58), baked shadow — except node_fishing.png

**Round 8 (added 2026-12-17, §10 — spec only):** on top of the 141 files above, the animation
round adds 6 × 73 = **438 authored body frames** (+ 60 derived `world_left` mirrors) and
18 × 73 = **1,314 overlay PNGs** (~108 raw item generations). It supersedes the 13 files per
hero over time (§10.1) — the totals above stay true until the first hero set is accepted.

---

## 13. DECISIONS & HISTORY

### 13.1 Decisions this book records

| Decision | What it fixed |
|---|---|
| **D89** — style sheet first | no visual change is wired into the game before a sample page shows the real module at 1× and 4× beside the current art and gets the OK |
| **D102** — base body + anchors | a hero PNG is the **body only**; the game layers gear at fixed anchor pixels; the first accepted Kael `down_0` PNG locks the real anchor table (`§1.2`, `docs/STYLE_GUIDE.md §2.1`); `gearLayers.js` re-fits to it |
| **D108** — Round 8 world set | 3 facings × (idle 4 + walk 6) = 30 authored frames per hero + 10 derived `world_left` mirrors; the shipped `_1` frames become `walk_0` |
| **D109** — Round 8 battle set | `battle_rear` 25 (idle 4 · attack 6 · cast 5 · hit 3 · guard 2 · downed 1 · victory 4) + `battle_side` 18 (idle 4 · attack 6 · cast 5 · hit 3) per hero — 73 authored frames per hero |
| **D110** — per-frame anchors | an anchor belongs to the frame, not the stance: `frame anchor = locked frame-0 anchor + motion offset` (§10.2); plus the ceiling rule (§10.2.5) |
| **D111** — gear overlays | 18 overlay layers (17 gear + `shield_kite`) × 73 frames = 1,314 PNGs, shared by the six heroes, pinned by the live `gearLayers.js` rules; the code-drawn gear becomes the fallback |
| **D112** — new asset instructions | every future asset requirement is specced **in this book** (§0.7) — a new round chapter or a sub-section of its round — never a new asset doc, prompt file or scratch spec |

### 13.2 Lineage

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
  `docs/STYLE_GUIDE.md`, `assets/sprites/HANDOFF_FOR_CODING_AI.md`,
  `scripts/convert-comfy-sprite.ps1` header, `.clinerules`.
