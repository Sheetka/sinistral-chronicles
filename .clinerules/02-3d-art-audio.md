# .clinerules/02-3d-art-audio.md — Always ON (Developer 2 Lane Ownership)

## Lane Ownership (Ticket 41)
- **Developer 2 (`C:\Users\patri\sinistral-chronicles-dev2`, branch `dev2-media`) is an optional second programmer** who handles ComfyUI, Soundbox, and Blender 3D work when running in parallel.
- **Developer 1 (`C:\Users\patri\sinistral-chronicles`, branch `main`) is the primary developer** (Code, UI, Gameplay, Lore, Smoke Tests, and the ONLY developer allowed to run `bump-version.js`). In **Parallel Mode**, Dev 1 must NEVER run ComfyUI, Soundbox, or Blender, and must NEVER touch `media-autopilot/`, `scripts/blender/`, `assets/models/`, `assets/sfx/`, `assets/audio/`, or `assets/backdrops/`. When Dev 2 is not running (or the user asks Dev 1 to take up Dev 2's work), Dev 1 picks up both lanes.

## Local Media Worker APIs & Mutual Exclusion (Hard Rule — Dev 2 Only, or Dev 1 Solo Mode)
*(3D/Blender tasks live in `docs/QUEUE.md` tagged `[3d-blender]`; ComfyUI/Soundbox tasks live in `C:\Users\patri\.cline\data\workspaces\chat\media-autopilot\queue.json`.)*
- **ComfyUI:** `http://127.0.0.1:8188` (`POST /prompt`) — trigger **`start asset creation`** runs ComfyUI (`worker.js`) and halts/pauses Soundbox.
- **Soundbox:** `http://127.0.0.1:17494` (`POST /api/generate`) — trigger **`start audio creation`** runs Soundbox (`sound-worker.js`) and halts/pauses ComfyUI.
- **Never run ComfyUI and Soundbox simultaneously.** Tag media tickets `[asset-creation]` or `[sound-creation]`.
- **Queue readiness (`queued` = `eligible`):** In `media-autopilot/queue.json`, `queued` and `eligible` mean the exact same thing (**ready to run automatically**, including during a Nightrun — both `worker.js` and `sound-worker.js` accept `"eligible"`, `"queue"`, `"queued"`, or `true`). Use `"manual"` or `"paused"` only to hold an item back pending Plan-mode questions. Never leave an approved item waiting on a second promotion step.

## Locked Asset & Audio Direction (Updated per Ticket 40)
- **Monsters are 3D only (Blender — NO 2D ComfyUI monster cutouts):** Do not generate 2D monster/enemy cutout sprites in ComfyUI (`ASSET-ENEMIES-T29`, `ASSET-FAUNA-T30`, `ASSET-ENEMIES-T08B` are cancelled). All monsters (both overworld/instances and battle) are 3D Blender `mon_*` meshes.
- **2D ComfyUI is for Battle Backdrops, Surface Textures & Dialogue Busts only:**
  - *Battle backdrops & tileable surfaces* (`ASSET-BACKDROPS-AND-SURFACES`, Ticket 33): painted 3D-diorama style (`1344x768` backdrops with a clean lower third for the 3D floor seam + `512x512` tileable surfaces).
  - *Dialogue busts* (`ASSET-NPC-LARA-BUST`, Ticket 23, matching `Bust_Hero_01_Kael.png`–`Bust_Hero_06_Astrid.png`): 3D dark-fantasy/gothic (*Darkest Dungeon 2* vibe), bold heavy black ink outlines, muted cel-painterly shading, gritty ink crosshatching, weathered charcoal wash shadows, cleanly cut out on pure solid white/transparent backgrounds (1024×1024 PNG; IP-Adapter style transfer from `Bust_Hero_01_Kael.png`). **No pixel art** (`sinistral_pixel_art_w...` and `pixel-art-xl.safetensors` are deprecated).
- **Audio (`docs/SFX_BIBLE.md` §12.7–12.8 & Ticket 27):**
  - *Combat (`_alice` style):* loopable, percussion-first metallic/industrial dark gothic prompts (115–130 BPM war drums, scraping chains, ominous string drones, dissonant brass stabs).
  - *Exploration & melodic themes (`_lufia` style):* modern orchestral dark-fantasy RPG instrumentation inspired by *Lufia II* structure (no 16-bit chiptune).
  - *Hybrid (`_hybrid` style):* blends both profiles when generating 3-variant audition sets per Ticket 27.
  - *Soundbox model split:* always use `model: "audiocpp-stable-audio-3-small-music"` for music (`bgm` / `bgm_intro`) and `model: "audiocpp-stable-audio-3-sfx"` for sound effects (`sfx` / `jingle`). Do not use `audiocpp-ace-step` or `audiocpp-minimax-music3` (both hit Soundbox's 5-minute CPU timeout).
  - *Soundbox BGM generation rules:* use `cfg: 1.5–2.0`, `steps >= 12`, and audition 2–3 seeds per track; write single-mood prompts with explicit BPM + key, no internal track IDs or conflicting escalation cues, and include `"RPG underscore, steady groove, balanced midrange, room for dialogue and sound effects"` for exploration/town/dungeon BGM (reserve `"memorable lead melody"` for title/boss/cutscenes); always set `negative_prompt` (`harsh high frequencies, static, distortion, muddy mix, sudden tempo change, chaotic noise, dissonance, vocals`).
  - *Single-take longer BGMs + sliced intro (DEFAULT in `sound-worker.js`):* prefer **single-take `60–96s` `Stable Audio 3.0`** (or 2-part with `2.5s` crossfade if a track drifts past `40s`). When `intro: { duration_s: 3.5 }` is set alongside `parts` (or a single take), slice `0..3.5s` as `<name>_intro.ogg` and `3.5s..end` as `<name>.ogg` so the intro matches the track with zero gap. Vary BPM freely across tracks, and wire the audio player to play `<name>_intro.ogg` once (`loop = false`) → `<name>.ogg` (`loop = true`).
  - *Track naming in Soundbox (OST Album Titles + Category Brackets):* always give every new music track (and each candidate/take) a **unique, memorable 2–4 word OST album title followed by category/mood keywords in brackets**—format: `"<Album Title> [<Area/Role> · <Mood/Style>]"` (e.g. `"Lanterns of Elcid [Elcid Village · Solemn Adagio]"`, `"Iron Litany [Elite Boss · Gothic Battle]"`, `"Ashen Horizon [Overworld · Gothic March]"`). Never use raw IDs (`"overworld"`, `"bt_final"`) or raw prompt sentences. Set `title` on `sound-worker.js` jobs (which auto-renames via `PATCH /api/sounds/:id`), and if calling Soundbox's `POST /api/generate` directly, immediately follow with `PATCH /api/sounds/:id` `{ "name": "<Album Title> [<Category>]" }`.
  - *Always confirm with the user before creating/queuing music:* whenever the user asks to make, change, or queue BGM (in interactive chat or `sync all tickets` Plan mode), **always ask the user to confirm before queuing or generating**—checking structure (4-part A→B→C→D loop + one-time intro vs. shorter loop), climax placement (Part 3 or 4 for battle/high-energy), BPM/key, and mood/instrumentation, with a one-line `👉 Recommended:` pick—so nothing is generated until they approve. (Once approved and marked `queued`, `start audio creation` / Nightruns execute it automatically.)

## 3D & Texture Pipeline (D126–D156, Ticket 40)
- Blender scripts `scripts/blender/*.py` → `.glb` → embedded `.js` (`node scripts/convert-3d-model.js`). Blender 5.3.1 is installed at `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"` (use this full path if bare `blender` is not in the current terminal's PATH). Universal hero rig sockets: `hand_r`, `hand_l`, `spine`, `head`, `hip`; 1 tile = 1 unit, origin at feet, +Y up.
- Monster meshes (`scripts/blender/mon_*.py` → `assets/models/mon_*.js`): ≤2,000 tris each, origin at feet, front `+Z`, clips `idle`, `walk`, `attack`, `cast`, `hit`, material slots `bone`/`blight`/`spectre`/`body`/`dark`/`crown`.
- NPCs use 3D Blender models in world/town (replacing `npcPlaceholders.js`) and 2D painted busts in dialogue.
- **No `D89` preview pauses during Nightrun:** Wire 3D models, textures, and visual upgrades directly into the live game during Nightruns so the user reviews them in-game via F5 (build standalone `docs/samples/` comparison pages only when explicitly requested).
- Battle and surface textures: embedded base64 classic scripts (`node scripts/embed-textures.js`) under `assets/textures/<name>.js` (never a `<script>` tag in `index.html`, never `fetch()`).

## Ownership & Verification
- New art/ComfyUI specs → `docs/ASSET_BIBLE.md`; new Blender/3D specs → `docs/3D_BIBLE.md`; new SFX/BGM specs → `docs/SFX_BIBLE.md` (keep `sfx.js` synth fallback until `.ogg` files land).
- **Auto-fill media queue (Dev 2, or Dev 1 Solo Mode):** Whenever a queued ticket adds missing backdrops, busts, or SFX/BGM (never 2D monster cutouts), append a ready entry to `C:\Users\patri\.cline\data\workspaces\chat\media-autopilot\queue.json` (`status: "queued"`, `autopilot: "queued"` — equivalent to `"eligible"` — no pixel art).
- UI interactions ship with smoke-test asserts proving the effect; all world events route through `GameApp.handleWorldEvent()` in `src/main.js`.

## Asset-registration wiring (Dev 2 Tier 1 mount points)

Dev 2 may edit the following asset-registration points in `src/` **only** when its own asset is ready to be mounted and it holds the claim in `tools/progress/dev2-status.js` `claims`:

| File | Editable entries (registration/mapping only) | Never editable |
|---|---|---|
| `src/render3d/monsterPlaceholders.js` | species → model-name map (`BY_SPECIES` / `speciesOf`) | `SPRITE`, shape geometry, `make`/`makeMesh` logic |
| `src/render3d/units.js` | mesh-name tables: `EQ_SLOTS`, `EQ_NODES`, `ARMOR_EQ`, `armorEquipment()`, `GEAR_MESHES` | rig/scale/animation logic |
| `src/render3d/sceneWorld.js` | `model:` name fields on existing prop/building records (mount a shipped mesh by name) | positions, sizes, `rotY`, anchor math, lighting, fog, camera |
| `src/render3d/world3d.js` | `model:` name fields on existing prop/building records | positions, sizes, `rotY`, anchor math, lighting, fog, camera |
| `src/render/spriteAssets.js` | manifest tables: `SURFACES`, `BACKDROPS`, `GATE_ICONS`, landmark/icon/bust/prop path tables + `worldTextures()` list | draw/layout helpers |
| `src/render/portraits.js` | bust path resolution (`hero_*_bust.png` / `npc_*_bust.png` + painterly hook) | avatar crop, monster-portrait logic |

**File-claim protocol:**
1. **Identify** the exact mount-point file that will host the new asset.
2. **Open** that file on the `dev2-media` branch and add a comment at the top indicating the ticket it serves, e.g. `// T0146 – landmark icon mount (dev2-media)`.
3. **Edit only** the registration lines needed for the mount (no unrelated changes).
4. **Commit** with `git commit -m "<ticket> mount-point edit (dev2-media)"` and push `git push origin dev2-media`, staging exact paths (`git add <file>`, never `git add -A`).
5. **Update** `tools/progress/dev2-status.js`: set `working: null`, `mergeRecommended: true`, and a note like `T0146 landmark icon mount completed – ready for Dev 1 merge`; commit and push with explicit path.
6. **Dev 1** reviews the commit, merges `dev2-media` into `main`, runs `bump-version.js`, and sets `mergeRecommended: false`.

**Safety guard:** This does **not** allow Dev 2 to edit any other `src/` file, nor to run `bump-version.js` or `git push origin main` directly. All changes flow through the merge-recommended workflow. No Dev 2 edits on `src/` files currently being edited by Dev 1; Dev 2 must wait for Dev 1 to finish that row or for the merge to be completed.

## Dev 2 Progress Contract (tools/progress/dev2-status.js)

- **Dev 2 must update `tools/progress/dev2-status.js` on `dev2-media` whenever starting any ticket/activity** (setting `working` to the active task) **as well as at the end of every session** and after each shipped ticket, committed and pushed there with explicit path `git add tools/progress/dev2-status.js`.
- Template:

```js
window.F5_STATUS_DEV2 = {
  updated: '2026-12-24',
  mode: 'parallel',
  working: { ticket: 'T54', title: 'NPC silhouette meshes', note: 'npc_*.py → npc_*.js for 5 distinct NPC bodies (villager/hooded/robed/apron/choir)', since: '2026-12-24' },
  next: ['T54', 'T32'],
  titles: {},
  shipped: [{ ticket: 'T58', title: 'Hero walk rebuild' }],
  mergeRecommended: false,
  claims: [],
  mergeNote: ''
};
```

- Dev 1 reads it via `git show origin/dev2-media:tools/progress/dev2-status.js` (or local `tools/progress/dev2-status.js`) at every Act-mode start; until Dev 2 posts one, the generator (`scripts/gen-progress.js`) falls back to the newest `origin/dev2-media:SESSION_STATE.md` entry + recent commits.
- Set `mergeRecommended: true` in the Dev 2 status when `dev2-media` holds finished, smoke-ready work that Dev 1 should merge into `main` (e.g. a rebuilt `hero_rig.js` needing Dev 1 smoke-assert updates first).

## Canonical 3D Pipeline (Local & Commercial-Safe)

- **Player (`Body A` + Gear):** Keep MPFB2 `Body A` on the canonical **17-bone `CharRig`** (do not swap to unrigged AI meshes for players). Use baked AO/cavity creases + subtle painterly grain (no comic/ink outline) and a toggleable 3-step toon ramp in Three.js.
- **Animations (`CharRig`):** Prefer **CC0 Quaternius** (stylized, includes `Chop`/`Mine`/`Interact` & zombie clips) + selected Mixamo clips via `scripts/blender/retarget_mixamo.py`. Keep action clips punchy (`~20 fps`, `1.3x` speed on long attacks, `2`-frame peak-swing hold, dampened head/hip mocap jitter).
- **Monsters & Bosses (ComfyUI → TRELLIS.2, MIT License):**
  - Generate 2D concepts full-body front view on a **pure white background** (`#FFFFFF`, **no stone plinth/base**), using **SDXL + IP-Adapter** with refs in `ComfyUI-Shared/input/monster-style/`.
  - Pad inputs to **square (`1:1`)** with white margin above head and below feet before running the saved **`trellis2_pbr_image_to_3d`** workflow (never use non-commercial `FLUX`/UltraTex for shippable game assets).
  - Optimize via headless Blender: decimate to **`8k–12k` tris**, downscale PBR textures to **`1024 x 1024`**, ground feet at `Z=0`, export `.glb` + `.js` + LODs, and run `convert-3d-model.js --check`.
  - **Monster animation:** Default to **Three.js procedural combat motion** (breathing idle, lunge attack, hit flash/knockback, death tilt/fade). For humanoid monsters/bosses needing limb motion, auto-rig to the same 17-bone `CharRig` and reuse Quaternius CC0 clips.
- **File Hygiene:** Always name generated 3D/audio/image outputs descriptively (never leave `ComfyUI_00001_.glb`).
