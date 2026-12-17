# ComfyUI Workflow Prompt — Pixel Edition

_Companion to `docs/Asset Generation Prompt - Pixel Edition.txt` (the spec sheet).
That file defines WHAT the art is; this file defines HOW to get it out of a local
ComfyUI install and into `assets/sprites/` through `scripts/convert-comfy-sprite.ps1`._

_Decisions locked 2026-12-17: the white-background Comfy roundtrip, "Comfy never draws
post-processing", the anchor rule (the first accepted Kael `down_0` PNG locks the §2B
anchor table, STYLE_GUIDE §2.1), and this doc covers all 7 rounds with Rounds 4–7
marked "generate only — needs a converter extension"._

---

## 0. THE ROUNDTRIP (read this first)

1. **ComfyUI generates ONE pose image per file** — a flat-shaded, full-body figure on a
   **plain pure-white (`#ffffff`) background**. Nothing else: no outline pass, no palette
   lock, no ground shadow, no frame, no second figure.
2. **`scripts/convert-comfy-sprite.ps1` does the rest** (Rounds 1–3 only):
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
   "no anti-aliasing / 1 px ink / baked shadow / anchor (35, 40)" rule in the spec sheet is
   a **post-processing rule**: it lives in the converter, not in the prompt.
4. **Generations per asset** (not the file count):
   - hero: **7** generations → 13 files (down, up, right, idle, attack, cast, hit)
   - monster: **2** generations → 3 files (idle, which also yields the roam, + attack),
     optional `cast`, `hit`, and a `back` view
   - **Rounds 4–7: generate only** — no converter path exists yet (see §12).
5. **Anchor rule:** the §2B anchor pixels are **layout guidance only** — "arms hang relaxed
   at the sides, fists clear of the torso, at hip height". The converter re-centres the
   body, so the **first accepted Kael `down_0` PNG locks the real anchor table** and
   `gearLayers.js` re-fits to it in D102 Session 2.
6. **Output naming:** save each Comfy image as `<target>_<pose>.png` (e.g. `kael_down.png`,
   `enemy_slime_attack.png`) so the commands in §5–§7 are a straight copy-paste.
7. **Wiring:** nothing to register by hand. `src/render/spriteAssets.js` maps the delivered
   files under `assets/sprites/<id>/…` (heroes), `assets/sprites/monsters/…` and
   `assets/sprites/entrances/…` by **path** to sprite keys → `SPRITE_OVERRIDES`. A file that
   is missing or not yet loaded simply falls back to the procedural sprite, so you can
   convert heroes one by one and refresh the page to see each one land.

### 0.1 WHAT COMFY MUST NOT DRAW (it is owned by the pipeline or the game)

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

---

## 1. FIXED STYLE PREFIX — paste at the start of EVERY positive prompt

```
pixel art sprite, 16-bit SNES JRPG, dark gothic night palette, flat shading, hard edges, 1px dark outline, limited palette, 4 tones per material, top-left lighting, single subject, full body, plain pure white background
```

- Always **prefix + character line + pose tail**, comma-separated tags, one line. No prose,
  no hex codes (CLIP ignores `#7f1d1d` — write "deep crimson"), no pixel coordinates
  (CLIP cannot put a fist on `(35, 40)`).
- **Never write "no …" in the positive prompt.** Every prohibition is a negative-prompt
  term (§2) — diffusion models draw what the positive text names.
- Per-round prefix tail swaps:
  - **Round 4 (gates):** `single building isolated on plain pure white background` (sky / ground plane are in that round's negative list, §2)
  - **Round 5 (icons):** `single inventory icon, centered, plain pure white background`
  - **Round 6 (backdrops):** do **not** use this prefix — it has a white background; use the dedicated backdrop prefix in §10
  - **Round 7 (props):** `single small terrain object on plain pure white background`

---

## 2. NEGATIVE PROMPTS — the negative `CLIPTextEncode` node

**Core negative (every asset):**

```
anti-aliasing, blurry, soft shading, smooth gradient, glow, bloom, dithering, noise, jpeg artifacts, 3d render, realistic, photo, anime, text, letters, watermark, signature, frame, border, ground shadow, drop shadow, checkerboard background, multiple characters, cropped, extra limbs, lowres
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

---

## 3. WORKFLOW PARAMETERS

| Node | Setting |
|---|---|
| Checkpoint | a pixel-art-capable SDXL checkpoint, **or** SD1.5 + a pixel-art LoRA through `LoraLoader` at weight **0.7–0.9** (base SDXL/SD1.5 alone will not draw pixel art) |
| `CLIPTextEncode` (positive) | style prefix (§1) + character line + pose tail from §5–§11 |
| `CLIPTextEncode` (negative) | core negative + the round add (§2) |
| `EmptyLatentImage` | the **generate at** size in §4 (always a multiple of 64) |
| `KSampler` | steps **30** · CFG **6.5** · sampler **dpmpp_2m** · scheduler **karras** · denoise **1.0** |
| Seed | **fixed per character** — the same seed for all 7 poses of one hero / both poses of one monster; note it next to the files |
| Reference (recommended) | IP-Adapter (~0.7) or `LoadImage` → img2img (denoise 0.5–0.6) from the **approved `down_0`** for `up`, `right` and the 4 battle poses, so the character stays the same person |
| Save | PNG · name it `<target>_<pose>.png` |
| Optional tidy | `ImageScale` (nearest-exact) to the ×4 target before saving — the converter resamples anyway, so this is a nicety, not a rule |

**Sampling policy:** render **2–4 seeds per pose** and keep the one with the cleanest
silhouette (hard shape, no stray floating pixels, nothing cropped at a canvas edge). Keep
that seed for the whole character and write it in the file name's notes if you like.

---

## 4. GENERATION SIZE TABLE

Comfy latents must be multiples of 8 (SDXL prefers 64) — almost none of the spec canvases
are, so Comfy always generates **big** and the converter shrinks to the exact canvas.

| Asset | Converter canvas | **Generate at** | Notes |
|---|---|---|---|
| hero world (down / up / right) | 48×60 | **512×640** | 4:5 portrait |
| hero battle (idle / attack / cast / hit) | 66×78 | **512×640** | portrait |
| monster battle | 84×90 | **512×512** | |
| boss `enemy_sinistral` | 102×108 | **768×768** | |
| gate V `gate_village` | 100×96 | **512×512** | |
| gate G `gate_woods` | 104×88 | **576×512** | |
| gate D `gate_peak` | 104×80 | **640×512** | |
| exit tile | 60×60 | **512×512** | top-down, opaque full-bleed |
| item / gear icon | 32×32 | **512×512** | one object, centred, generous margin |
| world prop | 64×72 | **512×576** | 8:9 |
| battle backdrop | 576×294 | **1152×640** | then centre-crop to **1152×588** (26 px off top and bottom) and downscale ×0.5 → 576×294 |

**Do NOT generate these — the converter derives them:**
world frame `_1` (from frame 0) · every `left` file (mirror of `right`) · `hero_<id>_bust.png`
(crop of `down_0`) · monster roam `dir_<key>_down_0.png` (from monster `idle`).

---

## 5. ROUND 1 — KAEL, the base-body style proof (7 generations → 13 files)

**Character line (constant for all 7 poses):**

```
hooded knight, lean adult, deep crimson hood and cloak, quilted slate-grey gambeson, brown leather belt, dark leather boots, brass buckles, pale skin
```

**Pose tails** — the full positive prompt is `§1 prefix` + `, ` + the character line + `, ` + the tail:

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

---

## 6. ROUND 2 — the other five base bodies (5 × 7 = 35 generations)

Same 7 pose tails as §5 (swap the garment words for the hero's own line). Full positive
prompt = `§1 prefix` + `, ` + that hero's character line + `, ` + the pose tail.

**Commands** — identical to §5, with the hero's own tag and the same pose list:

```
.\scripts\convert-comfy-sprite.ps1 -InputFile "<ComfyUI output>\<target>_<pose>.png" -Target <target> -Pose <pose>
```

Hero tags: `lyra` · `torin` · `vesper` · `soren` · `bram`
Poses: `down` · `up` · `right` · `idle` · `attack` · `cast` · `hit`

### 6.1 LYRA — `lyra`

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

### 6.2 TORIN — `torin`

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

### 6.3 VESPER — `vesper`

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

### 6.4 SOREN — `soren`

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

### 6.5 BRAM — `bram`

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

## 7. ROUND 3 — MONSTERS (2 generations each → 3 files; + optional cast / hit / back)

Unlike heroes, monsters **keep** their weapons and limbs — the converter keeps the whole
silhouette. Full positive = `§1 prefix` + `, ` + the prompt below. Save as
`<target>_idle.png` and `<target>_attack.png`.

Note the output names: `-Pose idle` writes `assets/sprites/monsters/<target>.png` **plus**
the 48×51 roam `dir_<target>_down_0.png`; `-Pose attack` writes
`monsters/<target>_attack.png`; `-Pose back` writes `monsters/<target>_back.png`.

### 7.1 `enemy_slime` — Blighted Carrion

```
sickly olive-green corpse-ooze mound, protruding bone ribcage, cracked human skull, one huge skeletal claw reaching forward on the left, a smaller skeletal claw on the right, glowing acid-green plague pustules, bone white highlights, front view facing the viewer
```

```
sickly olive-green corpse-ooze mound leaning forward, cracked skull and huge left skeletal claw lunging toward the upper left, brighter acid-green pustules, bone white ribs, front view
```

### 7.2 `enemy_goblin` — Skeletal Revenant

```
hunched skeletal revenant soldier, exposed spine and ribcage, grinning skull with ember-orange eye pinpricks, tattered dark burial rags, rusted spiked iron pauldron on the right shoulder, bony sword arm on the left holding a huge notched rusted iron cleaver, front view facing the viewer
```

```
hunched skeletal revenant soldier swinging a huge notched rusted iron cleaver high overhead toward the upper left, torso hunched low, ribcage and spine exposed, ember-orange eye pinpricks, rags whipping
```

### 7.3 `enemy_drake` — Blightwing Wraith

```
gaunt skeletal wyvern hovering, two tattered bat-bone wings spread wide, serpentine spine and ribcage, long whipping skeletal tail, elongated horned drake skull, ice-blue eyes, faint cyan lightning veins across the wing membranes, front view facing the viewer
```

```
gaunt skeletal wyvern diving forward, wings swept back and up, horned drake skull snapping forward, ice-blue eyes, a small cyan lightning arc between the horns, tail whipping
```

### 7.4 `enemy_golem` — Ossuary Behemoth

```
towering stitched-bone and frost-iron colossus, massive iron and bone legs, hunched ribcage torso with a glowing frost-blue soul core caged behind bone bars, jagged ice-bone shoulders, horned skull helmet sunk between the shoulders, colossal chained fists hanging at its sides, front view facing the viewer
```

```
towering stitched-bone and frost-iron colossus slamming its left chained fist forward toward the lower left, frost-blue soul core flaring bright, horned skull helmet lowered, ice-bone shoulders hunched
```

### 7.5 `enemy_sinistral` — Hollow Sovereign (boss, generate at **768×768**)

```
crowned dread-lich in blackened gothic plate under a ragged crimson mantle, cathedral-spire pauldrons, hollow crowned helmet with a pitch-black face void and two burning red eyes, ribbed cuirass over a glowing crimson core heart, colossal notched cursed greatsword held point-down, three pale miniature skulls orbiting behind the shoulders on a dotted brass ring, front view facing the viewer
```

```
crowned dread-lich swinging a colossal notched cursed greatsword in a wide arc across the left side, crimson mantle flaring, burning red eyes, glowing crimson core heart, pale miniature skulls trailing behind the shoulders
```

### 7.6 `mon_wayay` — Wayay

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

## 8. ROUND 4 — ENTRANCES: 3 gates + 3 exit tiles (generate only)

> **No convert command yet** — the converter has no gate target, no gate palette and no
> anchor-aware crop (see §12). Generate these, keep the PNGs, wait for the extension.

Round 4 prefix tail: `single building isolated on plain pure white background` (sky and ground
plane are in this round's negative add, §2).
Negative add for this round (§2). **Keep the doorway centred horizontally in the frame** —
the converter will later pin the portal's ground point to the gate anchor, so the arch must
be the middle of the picture, not off to one side.
**Leave the live spots plain** — the game animates chimney smoke, two drifting wisps inside
the woods arch and the flames in the brazier bowls: draw a plain chimney top, clear air in
the arch, empty brazier bowls.

### 8.1 `gate_village_0.png` — Elcid Village · generate 512×512

```
sleepy gothic hamlet behind a crenellated stone wall at night, three steep slate-roofed cottages, one tall spired house at the back behind two smaller cottages left and right, warm amber leaded windows, one plain chimney on the tall house, brass peak cap on the spire, oak beams on the walls, stone plinth, arched wooden door on the left cottage, a crenellated perimeter wall across the front with a centred iron gate arch, four vertical bars, two lantern-topped gateposts flanking the gate, front view, single building isolated on plain pure white background
```

### 8.2 `gate_woods_0.png` — Whispering Woods · generate 576×512

```
overgrown mossy gothic stone arch standing among gnarled oaks at night, two thick trunks behind the canopy, three overlapping dark green canopy clumps, moss flecks on the stonework, a semicircular arch head on two stone legs, a dark passage inside the arch, hanging vines from the arch head, front view, single structure isolated on plain pure white background
```

### 8.3 `gate_peak_0.png` — Sinistral Peak · generate 640×512

```
crypt gate carved into an obsidian cliff face at night, stepped dark basalt massif opening to the full width at the base, carved gothic facade with a gable apex and a pointed finial at the very top, pointed-arch gateway with a pitch-black opening and an iron portcullis of four bars, stone keystone above the arch, twin empty stone braziers on two legs flanking the gate, front view, single structure isolated on plain pure white background
```

### 8.4 Exit tiles (60×60 opaque, full-bleed top-down) · generate 512×512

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

## 9. ROUND 5 — ITEM + GEAR ICONS (27 icons, 512×512 each) · generate only

> **No convert command yet** — the converter has no icon palette and no no-shadow branch
> (every non-hero target gets a baked shadow; icons must have none). Generate and keep.

Prefix tail: `single inventory icon, centered, plain pure white background`.
One object per icon, centred, a wide white margin on every side, nothing touching the frame
edge. **No ground shadow, no frame, no slot border, no pile, no numbers.** Labels here are
the in-game names — the file name to save is the backticked one.

### 9.1 Bag items (10)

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

### 9.2 Gear (17) — weapons on the diagonal, armour front view, accessories a centred medallion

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

## 10. ROUND 6 — BATTLE BACKDROPS (3 plates, generate **1152×640**) · generate only

> **No convert command yet** — the converter has no opaque path and no backdrop palette. The
> 576×294 canvas is not a valid latent size, so generate 1152×640, centre-crop to 1152×588
> (26 px off top and bottom), downscale ×0.5 → 576×294.

**Backdrop prefix (replaces the §1 prefix — no white background here):**

```
pixel art scene plate, 16-bit SNES JRPG, dark gothic night palette, flat shading, hard edges, limited palette, 4 tones per material, flat horizontal colour bands, full-bleed background illustration, scenery only, empty calm foreground floor
```

Composition that keeps the stage usable: the horizon sits a bit **above** the middle of the
frame · everything above it is scenery (sky, moon/sun, far ridge, midground objects, the two
top corners) · everything below it is a calm, dark, empty floor with one flat light pool and
a few sparse marks · the plate fills the whole frame edge to edge (no border, no frame line,
no white margin) · no figures, no VFX, no UI, no text.

### 10.1 `battle_meadow.png` — Moonlit Meadow Clearing

```
night meadow clearing sunk between pine ridges under a cold moon, four flat horizontal bands of dark navy sky, a pale full moon high in the upper centre-right with two flat concentric rings behind it, a bare dark far ridge silhouette, a saw-tooth dark green pine line along the horizon, mossy tree clumps in the midground and one broken mossy stone arch left of centre, a flat dark green floor with a flat centred light pool of three nested ellipses, a few sparse mossy stepping stones on the floor, dark canopy masses hanging into the top corners, dark rock rims hugging the bottom corners, calm dark empty floor in the lower half
```

### 10.2 `battle_cavern.png` — Ice Crystal Cavern

```
vast frozen ice cavern interior, a vault of hanging stalactites across the ceiling, four flat horizontal bands of dark blue, a cold pale-blue glow high in the upper centre-left with three flat concentric rings, a bare dark far cavern wall silhouette, glowing blue crystal clusters rising along the distant floor line with faceted shards, dark blue boulders carrying cyan crystal veins, a flat dark blue floor with a flat centred pale-blue light pool of three nested ellipses, sparse flat ice sheen marks, near stalactite clusters hanging into the top corners, dark rock rims hugging the bottom corners, calm dark empty floor in the lower half
```

### 10.3 `battle_shrine.png` — Ruined Crimson Shrine

```
ruined crimson temple court at dusk under a blood-red sky, four flat horizontal bands of dark red sky, a low dying red sun in the upper centre with two flat concentric rings behind it, a bare silhouette of a broken colonnade skyline, seven broken shrine pillars with uneven snapped tops and one fallen column drum, two dark piers carrying a violet rune slit glow, a faint yellow rune circle drawn in thin arcs on the floor, a flat dark maroon floor with a flat centred warm light pool of three nested ellipses, dark drapery and cracked vault stone hanging into the top corners, obsidian rubble hugging the bottom corners, calm dark empty floor in the lower half
```

---

## 11. ROUND 7 — WORLD PROPS (6 props, generate **512×576**) · generate only

> **No convert command yet** — the converter has no prop palette and pins everything to the
> centre/feet line, while these must stand on the anchor row (32, 58). Generate and keep.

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

## 12. CONVERTER GAPS — what Rounds 4–7 still need

`scripts/convert-comfy-sprite.ps1` today covers **Rounds 1–3 only** (the 6 heroes and the 6
monster targets). Before Rounds 4–7 can be converted, the script needs:

| Gap | What is missing | Round |
|---|---|---|
| `-Target` ValidateSet | only the 6 hero + 6 monster keys — no gate, exit tile, icon or prop target | 4, 5, 7 |
| `-Pose` ValidateSet | only `down/up/right/idle/attack/cast/hit/back` — no `icon` / `gate` / `prop` / `backdrop` mode | 4, 5, 7 |
| `BuildPalette()` | palettes exist only for the 12 sprite targets; gates (V/G/D), the 3 exit tiles, the 27 icons, the 6 props and the 3 backdrops need their own blocks from the spec sheet | 4–7 |
| no-shadow branch | the non-hero branch always calls `BakeShadow`; icons must have **no** shadow and `node_fishing` must have none | 5, 7 |
| anchor-aware crop | gates (anchors (50,68)/(52,62)/(52,56)) and props ((32,58)) must pin the anchor pixel, not centre + feet line | 4, 7 |
| gate frame 1 | the two-frame flicker (frame 0 warm lights one tone brighter in frame 1, nothing else moved) has no generator | 4 |
| opaque output path | exit tiles (60×60) and backdrops (576×294) are full-bleed opaque — the flood fill must be skipped and the canvas must *not* be centred/feet-aligned | 4, 6 |
| backdrop resize | 576×294 cannot come from a plain downscale of a latent-friendly canvas: 1152×640 → centre-crop 1152×588 → ×0.5 nearest | 6 |
| transparent water | the water between the two ripple rings of `node_fishing` must be keyed out to transparent (the river tile shows through) | 7 |

**What Rounds 1–3 also need on top:** first the Kael `down_0` approval (that PNG locks the
anchor table), then the existing commands in §5–§7 work as written.

---

## 13. MASTER CHECK BEFORE CONVERTING (every round)

- [ ] one subject, centred, full length, white (or matching) margin on all four sides — nothing cropped
- [ ] Rounds 1–2: hands empty, nothing held · Round 3: monsters keep their weapons
- [ ] no ground shadow, no frame, no text, no signature, no second figure
- [ ] hard flat colour blocks — no soft gradient, no dither, no halo
- [ ] the figure still reads at target size (≈ 60 px tall for a hero, 32 px for an icon)
- [ ] same seed kept for every pose of one character
- [ ] after converting: open `index.html`, check the World and the Battle screen, and run
      `node scripts/smoke-test.js` if anything in `src/` was touched

