# THE SFX BIBLE — Sinistral Chronicles

> **Local Soundbox Model Recommendations (saved 2026-12-31):**
> - **`audiocpp-stable-audio-3-sfx`** (`max 120 s`): Best for **short SFX, foley, impacts, ambience, and chimes** (not melodies).
> - **`audiocpp-stable-audio-3-small-music`** (`max 120 s`): **Fastest** — best for **minimalist 2–3 instrument loops & drones** (`45–48 s`, `steps: 24`, `cfg: 1.5`, explicit negatives for `warbling/detuned/metallic`). Avoid asking it for full symphonies or complex melodies (instruments sound off).
> - **`audiocpp-ace-step`** (`max 60 s`): **Best local musicality** for acoustic/orchestral melodies and structured tracks — slower on CPU.
> - **`audiocpp-minimax-music3`** (`max 120 s`): Largest/heaviest (`~10 GB VRAM`), slowest locally.
> - **Dark-gothic SFX pass (`T0194`):** Prefer **Kenney CC0 `.ogg`s** (`assets/cc0/kenney_audio/`) darkened via `ffmpeg` (`-10%` to `-15%` pitch, `6–7 kHz` low-pass, trim to `0 ms`, `-9` to `-11 LUFS`).
> - **Avoid goofy/cheerful drift in `ACE-Step`:** Skip words like `harpsichord`, `flute`, `heroic`, `soaring`, `nostalgic`, `hopeful`, `RPG`. Anchor on `somber`, `bleak`, `funeral`, `oppressive`, `weeping solo cello`, `bowed contrabass drone`, `cold sub-bass`, `Phrygian`, `sparse`, `slow`.
> - **Proven Battle Music Winners (2027-01-01, user-approved):** **`audiocpp-stable-audio-3-small-music`** beat `ACE-Step` and `MiniMax Music 3` (which timed out at `1800 s`) for gritty dark-medieval combat. Approved tracks (5/5 hit rate):
>   1. **Ash & Steel Dread Battle** (`124 BPM, C minor`): *"Dark gritty industrial medieval battle music, metallic anvil clangs, pounding low taiko and tom drums, raspy aggressive solo cello and viola riffs, tense sub-bass pulse. Heavy, cold, atmospheric film score production, strictly instrumental, no vocals, no bells, no upbeat hooks."*
>   2. **Iron Crucible Duel** (`128 BPM, E minor`, normalize `-1 dB` via `ffmpeg`): *"Heavy brutal dark medieval combat music, hammered iron anvil strikes, pounding war toms, gritty tremolo low strings, aggressive dark cello bassline, oppressive tension. Cinematic studio production, strictly instrumental, no vocals, no bells, no cheerful hooks."*
>   3. **Vorpal Blade A** (`130 BPM, D harmonic minor`): *"Dark gritty gothic industrial combat music, frantic jagged staccato cello and violin riffs, sharp blade-like metallic percussion scrapes, tight relentless military snare and low tom drums, menacing sub-bass. Twisted dark fairy-tale dread, strictly instrumental, no vocals, no bells, no happy melody."*
>   4. **Severed Husk Dread** (`112 BPM, A minor`, normalize `-1 dB` via `ffmpeg`): *"Slow heavy dark gritty medieval boss combat music, crushing low war drums, metallic scraping percussion, aggressive sawing low cello bassline, dissonant dark viola stabs, cold subterranean dread. Atmospheric film score production, strictly instrumental, no vocals, no bells, no upbeat hooks."*
>   5. **Iron Foundry Ambush** (`120 BPM, C Phrygian`, normalize `-1 dB` via `ffmpeg`): *"Dark gritty industrial medieval combat score, clanging chains and distant blacksmith anvil hits, heavy muffled bass drums, scraping sul ponticello cello and viola riffs, tense sub-bass drone. Bleak oppressive mix, strictly instrumental, no vocals, no bells, no cheerful melody."*
> - **Open-source credits:** Log every external CC0/CC-BY pack in `docs/references/Open-Source-Credits.md`.

**One book for every sound asset of the game.** It mirrors `docs/ASSET_BIBLE.md`: one chapter per
production round, each holding the **sheet** (game key · file name · duration · layers · sonic
profile) and a **paste-ready generation prompt** (positive + negative) for that round.

- **The manifest is the live code.** Every key below already exists in `src/engine/sfx.js`
  (`RPG.Engine.Sfx.RECIPES`, 33 recipes + 2 legacy aliases — read straight from the source, not
  invented). **The 69 delivered files are live** — `Sfx.SAMPLES` in `src/engine/sfx.js`
  (`CLIP_COUNT`: 18 three-take sets + 15 singles) plays `assets/sfx/<key>[_v1..v3].ogg` through
  plain `<audio>` elements on every `play()` (file:// safe, D29/D32) and falls back to the
  WebAudio synth when a file is missing, errors or autoplay is blocked — the synth stays the
  safety net.
- **The design brief lives in §13 of this book** (merged from the old `docs/AUDIO_SPEC.md`) — the
  high-level gothic direction, the mix buses, the ducking rules, the BGM pacing bands (§13.4) and the
  long micro-jingle table (§13.3). **This book covers every sound the game needs:** the short sounds
  (< 2 s) and short jingles (§2–§9), the 10 BGM loops (§12), the 9 long-form micro-jingles (§12.6,
  planned) and the planned world / life-skill sounds (§8.1, planned).
- **Sound ownership:** *you* generate every sample with your audio generator of choice and drop
  the finished files into `assets/sfx/`; the coding assistant never generates audio files — it
  writes the code side (engine, mixing, mapping a delivered file to its key).
- **Live code numbers:** `src/engine/sfx.js` (`RECIPES`, `BUS_NAMES`, `GEAR_FAMILY`,
  `FAMILY_PROFILE`), smoke test block 9 (`scripts/smoke-test.js`).

## 0. HOW TO USE THIS BOOK

### 0.1 The pipeline in five lines

1. Pick a round (§2–§9). Read its **sheet** first: keys, files, durations, layers, sonic profile.
2. Build the prompt: the round's **positive prompt** for one sound + the **negative prompt**
   (§0.6 tone line + the round's negatives). One generation = one take of one sound.
3. **Listen before you keep it** — trim the dead air, keep the transient at 0 ms, remove any
   baked reverb tail past the listed duration (the engine adds its own crypt-hall reverb).
4. Normalise: **−9 … −11 LUFS** for combat foley and jingles (§13.2), true peak ≤ −1 dBFS,
   then export in the format from §0.8 under the exact file name from the sheet.
5. Drop the files into `assets/sfx/`. They play the moment they land — `Sfx.SAMPLES` maps every
   live key to its `<key>.ogg` / `<key>_v1..v3.ogg` files, and a key whose file is missing keeps
   its synthesized recipe. A delivered file must match its key name exactly (smoke block 9 asserts
   every listed file exists on disk and that no orphan `.ogg` sits in the folder).

### 0.2 Who makes what

| The step | Owns | Never ask the generator for it |
|---|---|---|
| **You (audio generator)** | one sound per file, dry and centred, the physical layers of the sheet | reverb tails, music beds, fade-outs, stereo width on foley, loudness limits |
| **Trim + normalise pass** (you, any editor) | dead-air trim, −9 … −11 LUFS, true peak ≤ −1 dBFS, format + file name | layered bus mixes, ducking |
| **The game** (`src/engine/sfx.js`) | the 4-bus mix (`ui` · `combat` · `jingle` · `bgm`), crypt-hall reverb send, 3–4 micro-variations + ±4 % pitch jitter, throttle, per-weapon-family pitch / duration scaling, BGM ducking, volume + mute in `sinistral.settings.v1` | the reverb, the variation jitter, the pitch scaling per weapon family |

### 0.3 The round map

| Round | Subject | Keys | Files | Chapter |
|---|---|---|---|---|
| R1 | **bladed** — swings + slash / parry impacts | 3 | 9 | §2 |
| R2 | **blunt** — heavy swings + crush / iron impacts | 3 | 9 | §3 |
| R3 | **ranged** — bow release + shaft thud | 2 | 6 | §4 |
| R4 | **magic + elements** — cast impact, heal, guard, status | 4 | 10 | §5 |
| R5 | **combat flow** — crit, enemy death, KO, catch / recruit | 7 | 17 | §6 |
| R6 | **UI** — gothic materials: bone, iron latch, stone | 6 | 6 | §7 |
| R7 | **world & life skills** — steps, stone push, mechanism, chest | 4 | 8 | §8 |
| R8 | **short jingles** — level up, encounter, victory, defeat | 4 | 4 | §9 |
| M1–M3 | **BGM loops** — 10 music tracks (separate folder — **not** in the 69) | 10 | 10 | §12 |
| M4 | **long-form micro-jingles** — 9 event cues (planned, `assets/audio/jingle/` — **not** in the 69) | 9 | 9 | §12.6 |
| — | totals + delivery checklist | 33 (+2 aliases) | **69** | §10 |
| — | pointers, lineage | — | — | §11 |

**Counts:** 33 live keys (the 2 legacy aliases `hit_physical` / `crit` reuse another key's files
— §1.2). Combat keys carry **3 variants each** (`_v1` … `_v3`, the sampled twin of the engine's
3–4 random variations); UI, world single-shots and jingles carry **1** file. 69 files total.

**Planned (E36 — D153, not a key in `src/engine/sfx.js` yet):** `achievement` — the
achievement-unlock jingle (R8 · §9 · `achievement.ogg`) → **+1 key / +1 file (70 total)** once E36
wires the key; until the file lands the engine plays the existing `level_up` synth. It stays out of
the 69 and out of §1 (the live manifest) until the code key exists — the smoke test G4 asserts both.

**Planned (E19 S2 — not keys in `src/engine/sfx.js` yet):** the 9 long-form micro-jingles (M4 ·
§12.6), the 10 BGM loops (§12) and the planned world / life-skill sounds in §8.1 (`thunder`,
`mine_strike`, `forage_pluck`, `fish_reel`). None of them is in the 69, in §1 or in smoke G4 until
the engine gains its key.

**Planned — 2026-12-18 inbox round (also not counted):** the 14 gathering / uncanny cues in
**§8.2**, the R3.1 ballistics set (**§4.1**, 5 keys), the 7 Sheol / combat / economy cues in
**§8.3**, the 2 E52 cues (`revive_chime`, `campfire_ignite` — **§8.4**) and 10 extra BGM loops
(**§12.7**). Every one of them is provisional, absent from §1 and absent from the 69-file total —
smoke G4 stays green.

**Slashing rule (binding):** every **slashing sound made by a weapon** ships as a **3-variation
set** — never a single file. That is `swing_bladed`, `hit_flesh_bladed` and `hit_armor_bladed`
(R1) plus the bladed finisher `crit_gore` (R5): each delivers `_v1` · `_v2` · `_v3` — three
separate, re-seeded takes of the same prompt (never one take stretched or re-pitched), all
recorded at the 1.00 pitch reference (§1.1). **Any slashing sound added to this book later gets
the same 3-variation set** — the bladed weapon families (sword · greatsword · dagger · katana ·
spear · halberd) lean on those three takes for every swing.

### 0.4 The order of work

**R1 first, and stop** — the bladed swing + flesh hit + parry are the style proof: the
"swing → bite → hit" three-layer feel locks the material palette (how much steel ring, how wet
the gore) for every later round. Only after that: R2 (blunt), R3 (ranged), R4 (magic), R5 (flow),
R6 (UI), R7 (world), R8 (jingles).

### 0.5 Practical tips when you send a round to a generator

- Layer language wins: describe the **stack**, not one adjective ("sharp air-slice whoosh, then a
  cold steel ring, then a wet tearing flesh hit").
- Ask for **"dry, mono, close-miked, no reverb"** on every combat foley file — the engine's reverb
  send (`combat` bus 20 %) adds the hall afterwards.
- Variations: re-roll the seed 3× for the same prompt (or cut 3 takes); never stretch one take in
  time — the engine already jitters pitch ±4 % and duration ±7 %.
- Durations are ±10 %; the transient must sit at **0 ms** (no leading silence), because the
  engine plays every key exactly on the beat.
- No 16-bit lo-fi character, no bright cartoon beeps, no orchestral music beds — this is a
  modern, dark, gothic, **visceral** mix (§13.1).

### 0.6 ROLE — the framing paragraph

Paste this in front of any round's prompt:

```text
You are a senior game sound designer producing short, dry, game-ready SFX for "Sinistral
Chronicles", a zero-dependency gothic dark-fantasy JRPG (SNES-era structure, modern dark
production). The sonic world is dark, gothic, visceral and gritty: heavy, sharp, consequential
combat foley; iron, bone and stone for UI; brooding low-end and cold metallic transients.
Deliver ONE sound per request, mono, close-miked, dry (no reverb, no music bed, no fade-out),
transient at 0 ms, true peak at or below -1 dBFS.
```

### 0.7 How this book grows — a new sound requirement, the bible only (D112)

Every future sound instruction lands **in this document** — never in a new sound doc, prompt file
or scratch spec. This book is edited directly; each new sound = a new block inside its round's
chapter (key · file · duration · layers · profile · prompts) plus its count in §10. A sound that
has no key in `src/engine/sfx.js` yet is written here as **planned** and only becomes a live key
when the engine gains its recipe.

### 0.8 Delivery rules — folders, naming, formats, loudness

| What | Rule |
|---|---|
| Folder | `assets/sfx/` (one flat folder, no sub-folders) |
| File name | `<key>.ogg` for single files · `<key>_v1.ogg`, `<key>_v2.ogg`, `<key>_v3.ogg` for variant sets — the key is the exact `RECIPES` name in `src/engine/sfx.js` |
| Short foley (R1–R5, R7) | mono Ogg Vorbis 96–112 kbps, **or** 16-bit / 44.1 kHz mono WAV when the steel / gore transient is the point; 15–75 KB per file |
| UI (R6) and jingles (R8) | mono Ogg Vorbis 128 kbps; UI 10–50 KB, jingles 50–350 KB |
| Loudness | **−9 … −11 LUFS**, true peak ≤ −1 dBFS (§13.2) |
| Reverb | **none baked** — the engine's crypt-hall send adds it per bus (ui 10 % · combat 20 % · jingle 28 %) |
| Duration | the sheet's duration, **±10 %**; transient at 0 ms, no tail past the end |
| BGM loops (M1–M3, §12) | `assets/audio/bgm/<key>.ogg` — stereo Ogg Vorbis 128–160 kbps, 60–105 s (the victory bed 24 s), **seamless loop** (no fade-out), −14 … −16 LUFS (§12.5) |

**Mastering note — loudness on very short clips (SFX master, 2026-12-18).** The `loudnorm`
meter works in 400 ms blocks, so a clip shorter than **0.45 s** cannot be read for LUFS
(its reading flips between `-inf` and a bogus low number). Those files are
**peak-normalised to their true-peak target** instead and the −9 … −11 LUFS band applies to
every clip the meter can read. Trim rule: the transient is anchored at 0 ms at the −20 dB
onset (`t10 − 5 ms`), or — when the take's peak lands later than the target duration
permits — 30 ms before the peak. File sizes come out at 5–18 KB for the 0.06–1.02 s takes,
under the size guidance above; bitrate and duration are the controlling specs there.

### 0.9 Soundbox / audio.cpp verified production standards (Part 7 inbox, `[APPROVED]`)

- **Always route through the Soundbox HTTP API** (`http://127.0.0.1:17494/api/render` or `/api/generate`) rather than invoking `audiocpp_cli.exe` with guessed parameters, so model defaults and `max_cfg` guards are enforced.
- **Distilled models run at their catalog defaults:** `audiocpp-stable-audio-3-sfx` and `audiocpp-ace-step` use **steps=8, cfg=1.0** (hard ceiling `max_cfg=3.0`). Higher CFG values (≥ 4.5) blow up latents into clipped buzzing noise.
- **SFX prompting + post-processing:** one concrete physical sentence (material, action, dry close mic) with **no duration or dBFS text in the prompt**. Trim by peak alignment around `t_peak` — `[max(0, t_peak − 0.03), t_peak + 0.42]`, 0.03 s fade-out, `loudnorm I=-12 TP=-1 LRA=7`, mono 44.1 kHz Vorbis 112k — instead of blind `silenceremove` + `atrim=0:0.24`.
- **BGM engine:** **ACE-Step 1.5 Turbo** (`audiocpp-ace-step`, MIT licence, commercial-safe, 48 kHz stereo, steps=8, cfg=1.0, omit lyrics for instrumental) instead of Stable Audio 3.0 Small Music.

## 1. LIVE CODE — the sound manifest

Every row is a recipe in `src/engine/sfx.js` `RECIPES`. **Duration** = the longest layer's
`at + dur` in the synth reference (the sampled file matches it ±10 %). **Vars** = how many
random variations the engine plays today (`variants` in the recipe, default 4 — the sampled
sets carry **3 files**, `_v1 … _v3`). **Throttle** is the minimum gap in ms between two plays of
the same key.

| Key | Round | Bus | Throttle | Vars | Duration | Where it plays today |
|---|---|---|---|---|---|---|
| `swing_bladed` | R1 | combat | 45 ms | 4 | 0.26 s | `vfx` physical → bladed weapon family swing (sword · greatsword · dagger · katana · spear · halberd — family pitch / duration scaling) |
| `hit_flesh_bladed` | R1 | combat | 40 ms | 4 | 0.23 s | `damage` physical, bladed attacker, target not guarding |
| `hit_armor_bladed` | R1 | combat | 40 ms | 4 | 0.34 s | `damage` physical, bladed attacker, `victim.guarding` |
| `swing_blunt` | R2 | combat | 50 ms | 4 | 0.32 s | `vfx` physical → rod · censer · default profile (unarmed hero, monster, enemy) |
| `hit_flesh_blunt` | R2 | combat | 45 ms | 4 | 0.38 s | `damage` physical, blunt attacker, not guarding — **also the `hit_physical` alias** |
| `hit_armor_blunt` | R2 | combat | 45 ms | 4 | 0.32 s | `damage` physical, blunt attacker, guarding target |
| `bow_release` | R3 | combat | 60 ms | 4 | 0.23 s | `vfx` physical → bow family swing |
| `projectile_thud` | R3 | combat | 50 ms | 4 | 0.22 s | `damage` physical, bow attacker |
| `hit_magic` | R4 | combat | 50 ms | 4 | 0.34 s | `vfx` element cast (`isMagic !== false`, not physical / guard / buff / catch) |
| `heal` | R4 | combat | 70 ms | 4 | 0.54 s | `float_text` starting with `+` or `CURED` |
| `guard` | R4 | combat | 70 ms | 4 | 0.26 s | `vfx` guard / buff; `float_text` "GUARD +12 IP" |
| `status_apply` | R4 | combat | 70 ms | 4 | 0.26 s | `damage` label "PSN"; `float_text` "STUNNED" / "PHASED" |
| `crit_gore` | R5 | combat | 90 ms | 3 | 0.60 s | `damage` isCrit — **also the `crit` alias** |
| `enemy_death` | R5 | combat | 120 ms | 3 | 0.54 s | `ko` event on an enemy-side unit (not a catch) |
| `ko` | R5 | combat | 120 ms | 4 | 0.46 s | `ko` event on a hero-side unit (hero or companion) |
| `catch_throw` | R5 | combat | 70 ms | 4 | 0.22 s | `vfx` catch / recruit throw |
| `catch_fail` | R5 | combat | 90 ms | 4 | 0.26 s | `float_text` BROKE FREE / RESISTED / UNCATCHABLE / STABLE FULL |
| `catch_success` | R5 | jingle | 100 ms | 4 | 0.66 s | `vfx` catch_success |
| `recruit` | R5 | jingle | 100 ms | 4 | 1.02 s | `vfx` recruit_success |
| `ui_cursor` | R6 | ui | 45 ms | 4 | 0.06 s | reserved — recipe + smoke-tested, no live caller yet |
| `ui_click` | R6 | ui | 45 ms | 4 | 0.10 s | global button tick (`main.js`) + E1 legacy click |
| `ui_confirm` | R6 | ui | 60 ms | 4 | 0.24 s | reserved — recipe + smoke-tested, no live caller yet |
| `ui_cancel` | R6 | ui | 60 ms | 4 | 0.14 s | reserved — recipe + smoke-tested, no live caller yet |
| `ui_open` | R6 | ui | 80 ms | 4 | 0.25 s | `worldEvent` enter / exit instance; E1 panel open |
| `ui_error` | R6 | ui | 90 ms | 4 | 0.43 s | reserved — recipe + smoke-tested, no live caller yet |
| `step` | R7 | ui | 150 ms | 4 | 0.06 s | `worldEngine._onStepComplete` (grid footsteps) |
| `stone_push` | R7 | ui | 140 ms | 4 | 0.52 s | world pushable stone (`Sfx.play("stone_push")`, `main.js`) |
| `mechanism_unlock` | R7 | ui | 140 ms | 4 | 0.44 s | reserved — recipe + smoke-tested, no live caller yet |
| `chest_open` | R7 | ui | 140 ms | 4 | 0.60 s | chest opened (`Sfx.play("chest_open")`, `main.js`) |
| `level_up` | R8 | jingle | 120 ms | 4 | 0.83 s | `float_text` starting with `LEVEL` |
| `encounter` | R8 | jingle | 220 ms | 4 | 0.58 s | `worldEvent` battle |
| `victory` | R8 | jingle | 240 ms | 4 | 0.98 s | `victory` event |
| `defeat` | R8 | jingle | 260 ms | 4 | 0.85 s | `defeat` event |

### 1.1 Weapon-family scaling (the sampled files are the base take)

`FAMILY_PROFILE` in `sfx.js` plays the bladed / blunt / ranged base with a pitch + duration
scale: dagger ×1.30 pitch / ×0.80 dur · katana ×1.12 / ×0.94 · spear ×1.06 / ×1.04 · greatsword
×0.78 / ×1.28 · halberd ×0.86 / ×1.18 · rod ×1.12 / ×0.92 · censer ×0.95 / ×1.06. **Record every
file at the 1.00 reference** — never pre-pitched for one weapon.

### 1.2 Aliases — no own files

`hit_physical` → the `hit_flesh_blunt` files; `crit` → the `crit_gore` files. Both names stay
valid callers (`main.js`, smoke block 9). A delivery for these rows is a delivery of the target key.

**Sampled playback (live since `v0.8.9-alpha.001`):** `RPG.Engine.Sfx.SAMPLES` holds the
`assets/sfx/` table — `dir`, `variants` (33 keys: 18 × `_v1.._v3` + 15 singles = **69 files**),
`alias`, `urls(key)`, `warm()`. Each play picks a random take of the set, sets
`volume = master volume × BUS_LEVEL[bus]` and `playbackRate` = the weapon-family pitch × ±3 %
jitter, then restarts the `<audio>` element. `warm()` preloads every file on the first gesture
(`unlock()`); a file that errors is marked dead and its key falls back to the synth recipe.

## 2. ROUND R1 — BLADED (the style proof)

> **3-variation rule (§0.3):** every slashing weapon sound — all three keys below — is delivered
> as a **3-variation set** (`_v1` · `_v2` · `_v3`): three separate, re-seeded takes of the same
> prompt. Never ship a slashing sound as one file.

**Round negatives (all R1 prompts):** `reverb, long room tail, music, melodic tones, bright cartoon
sounds, lo-fi 16-bit crunch, slow motion whoosh, stereo width, fade-out, leading silence`

| Key | Files | Duration | Layers (synth reference) |
|---|---|---|---|
| `swing_bladed` | `swing_bladed_v1.ogg` … `_v3.ogg` | 0.26 s | air whoosh 2200 → 520 Hz (bandpass Q 1.4) 0–0.26 · faint steel ring 2.4 kHz + 5.8 kHz partials at 0.06–0.26 |
| `hit_flesh_bladed` | `hit_flesh_bladed_v1.ogg` … `_v3.ogg` | 0.23 s | blade ring 1.9 kHz partials [1, 2.6, 5.1] · wet flesh burst (hp 420 · lp 5200) 0.01–0.23 · body thump 150 → 70 Hz 0.02–0.22 |
| `hit_armor_bladed` | `hit_armor_bladed_v1.ogg` … `_v3.ogg` | 0.34 s | steel clang 1.25 kHz partials [1, 2.03, 3.9, 6.2] 0–0.34 · spark burst (hp 3600) 0–0.10 · low steel thump 170 → 90 Hz 0.01–0.17 |

**`swing_bladed`** — sonic profile: sharp cutting air-slice paired with a subtle cold metallic
ring of drawn steel. Record at the 1.00 reference (the engine pitches daggers up and greatswords down).

- **Positive:** `A short sharp blade swing: a fast cutting air-slice whoosh sweeping from bright to dark, with a faint cold steel ring of drawn steel on the wind-up. Close-miked, dry, mono, 0.26 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `heavy impact, thud, flesh, gore, metallic clang, bells, melody`

**`hit_flesh_bladed`** — sonic profile: crisp metallic blade slice layered with a visceral wet
flesh-tearing transient and a subtle blood-splatter foley over a short heavy body thump.

- **Positive:** `A crisp sword slash biting into flesh: bright blade slice, then an immediate wet visceral flesh-tearing rip with a light blood splatter, over a short low body thump. Close-miked, dry, mono, 0.23 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `steel-on-steel clang, armour, bone snap, exaggerated comedy squelch, melody`

**`hit_armor_bladed`** — sonic profile: harsh resonant steel-on-steel clang with a high metallic
ring and a spark-like transient.

- **Positive:** `A brutal steel-on-steel parry: harsh resonant blade clang with a high inharmonic metallic ring and a bright spark transient over a short low steel thump. Close-miked, dry, mono, 0.34 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `flesh, gore, wet sound, glass shatter, church bell, melody`

## 3. ROUND R2 — BLUNT

**Round negatives (all R2 prompts):** `reverb, long room tail, music, melodic tones, bright
cartoon sounds, lo-fi 16-bit crunch, slow motion whoosh, stereo width, fade-out, leading silence`

| Key | Files | Duration | Layers (synth reference) |
|---|---|---|---|
| `swing_blunt` | `swing_blunt_v1.ogg` … `_v3.ogg` | 0.32 s | low air-displacement whoosh 420 → 130 Hz (Q 0.9) 0–0.32 · faint iron rattle 620 Hz partials at 0.02–0.14 |
| `hit_flesh_blunt` | `hit_flesh_blunt_v1.ogg` … `_v3.ogg` | 0.38 s | massive low thump 145 → 58 Hz 0–0.38 · dull wet crunch burst (hp 200 · lp 2600) 0.01–0.27 · small iron knock 460 Hz at 0.02 |
| `hit_armor_blunt` | `hit_armor_blunt_v1.ogg` … `_v3.ogg` | 0.32 s | deep thump 110 → 52 Hz 0–0.32 · dull metallic groan 320 Hz partials [1, 1.6, 2.7] 0–0.30 · short dust burst (lp 1800) at 0.02 |

**`swing_blunt`** — sonic profile: heavy low-end air displacement ("woomph") with a subtle
chain / iron rattle on the wind-up. No bright steel — it is weight, not edge.

- **Positive:** `A heavy blunt weapon swing: a low woomph of displaced air with a subtle iron chain rattle on the wind-up, weighty and slow-feeling but only 0.32 seconds long. Close-miked, dry, mono, 0.32 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `bright steel whoosh, blade ring, sharp slice, melody, bells`

**`hit_flesh_blunt`** — sonic profile: massive sub-bass thud (60–150 Hz punch), heavy leather /
iron impact, and a sickening wet bone-crunch / dull squelch. This is the `hit_physical` alias
sound — also the unarmed / monster default.

- **Positive:** `A devastating mace blow into a body: huge sub-bass thud with strong 60 to 150 Hz punch, dull heavy impact, and a sickening wet bone-crunch squelch. Close-miked, dry, mono, 0.38 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `sharp blade slice, steel ring, bright clang, gore spray, comedy boing, melody`

**`hit_armor_blunt`** — sonic profile: dull, heavy iron-on-plate denting thud with a low metallic
groan rather than a bright ring.

- **Positive:** `A warhammer denting plate armour: dull heavy iron-on-steel denting thud with a low metallic groan, no bright ring, a short puff of dust. Close-miked, dry, mono, 0.32 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `bright sword clang, high shimmering ring, flesh, glass, melody, bell`

## 4. ROUND R3 — RANGED

**Round negatives (all R3 prompts):** `reverb, long room tail, music, melodic tones, bright
cartoon sounds, lo-fi 16-bit crunch, stereo width, fade-out, leading silence`

| Key | Files | Duration | Layers (synth reference) |
|---|---|---|---|
| `bow_release` | `bow_release_v1.ogg` … `_v3.ogg` | 0.23 s | gut-string twang (triangle 420 → 150 Hz) 0–0.16 · wooden latch snap burst (hp 2800) at 0.01 · arrow whistle whoosh 3000 → 1500 Hz (Q 2.4) 0.05–0.23 |
| `projectile_thud` | `projectile_thud_v1.ogg` … `_v3.ogg` | 0.22 s | meat thump 160 → 78 Hz 0–0.22 · wet hit burst (hp 500 · lp 3200) 0–0.16 · faint shaft rattle 900 Hz at 0.04 |

**`bow_release`** — sonic profile: tight gut-string twang + mechanical wooden latch snap + sharp
arrow whistle.

- **Positive:** `A bow release: tight gut-string twang, a sharp wooden latch snap, and a thin arrow whistle flying away, all inside a quarter second. Close-miked, dry, mono, 0.23 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `gunshot, crossbow boom, long whistle, melody, reverb, bells`

**`projectile_thud`** — sonic profile: wet, punching meat-thud with a subtle shaft rattle.

- **Positive:** `An arrow striking flesh: a wet punching meat thud with a subtle wooden shaft rattle, dull and heavy, no crack. Close-miked, dry, mono, 0.22 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `steel clang, armour, ricochet, gore spray, melody, boing`

### 4.1 ROUND R3.1 — FOUNDRY BALLISTICS & ORDNANCE (planned, `E49` — outside the 69)

**Planned (§0.7):** sub-round of R3 for the Ashbound Foundry's firearms (`E49`). No code key yet, so **not** in §1, not in the 69 and not in smoke G4. The **R3 round negatives above apply**. Variants: the two gunshots and the flesh hit carry `_v1` … `_v3`; the bolt and the grenade are single files.

| Key (provisional) | Files | Duration | Bus | Where it plays |
|---|---|---|---|---|
| `gunshot_carbine` | `gunshot_carbine_v1.ogg` … `_v3.ogg` | 0.38 s | combat | bolt-action carbine shot |
| `gunshot_shotgun` | `gunshot_shotgun_v1.ogg` … `_v3.ogg` | 0.48 s | combat | trench-shotgun blast |
| `reload_bolt` | `reload_bolt.ogg` | 0.32 s | combat / ui | rifle bolt racked shut |
| `grenade_crystal` | `grenade_crystal.ogg` | 0.72 s | combat | *Crystal-Powder Charge* detonation |
| `hit_ballistic` | `hit_ballistic_v1.ogg` … `_v3.ogg` | 0.26 s | combat | `ballistic` damage landing |

**`gunshot_carbine`** — sonic profile: heavy black-powder bolt-action carbine crack — sharp breech snap, dense mid punch, short metallic chamber ring.

- **Positive:** `A heavy black-powder bolt-action carbine shot: sharp dry primer crack, dense mid-range powder punch and brief cold steel barrel ring, no echo tail, 0.38 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `modern automatic rifle, sci-fi laser, canyon echo tail, cinematic explosion, music, reverb`

**`gunshot_shotgun`** — sonic profile: heavy industrial trench-shotgun blast with a thick iron thump and a coarse lead-shot burst.

- **Positive:** `A heavy brass-cased trench shotgun blast: brutal low-mid iron thump, coarse black-powder concussion and short raw lead-shot burst, trimmed tight, 0.48 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `distant echo, reload pump, Hollywood sub boom, music, long reverb, stereo width`

**`reload_bolt`** — sonic profile: oiled steel bolt snapping back and a brass casing clicking home.

- **Positive:** `Racking a heavy iron rifle bolt shut: oily steel slide rasp followed by a crisp brass cartridge lock click, dry mechanical metal, 0.32 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `cocking plastic toy, sci-fi charge whine, music, reverb, stereo width`

**`grenade_crystal`** — sonic profile: *Crystal-Powder Charge* detonation — brass casing rupture, sharp shattering crystal hiss, deep sub thud.

- **Positive:** `An industrial brass crystal-powder grenade detonating: tight brass casing split, shrill shattering crystal hiss and a heavy compact sub-bass concussion cut clean, 0.72 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `long firework whistle, cartoonish bomb whistle, huge cinema rumble tail, music, long reverb`

**`hit_ballistic`** — sonic profile: heavy lead slug punching into armoured bone and damp flesh.

- **Positive:** `A heavy lead bullet punching hard into damp armor and bone: sharp supersonic slap, dense visceral flesh thud and brief bone crack, 0.26 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `ricochet western whistle, metallic bell ping, laser hit, music, long reverb`

## 5. ROUND R4 — MAGIC + ELEMENTS

**Round negatives (all R4 prompts):** `reverb, long room tail, cheerful sparkle, 8-bit chiptune,
bright cartoon sounds, stereo width, fade-out, leading silence`

| Key | Files | Duration | Layers (synth reference) |
|---|---|---|---|
| `hit_magic` | `hit_magic_v1.ogg` … `_v3.ogg` | 0.34 s | dark sweep (triangle 700 → 210 Hz) 0–0.26 · airy whoosh 2600 → 600 Hz 0–0.22 · cold shimmer (inharmonic 880 Hz partials [1, 1.5, 2.4]) 0.04–0.34 |
| `heal` | `heal.ogg` | 0.54 s | three rising sines C5 → E5 → G5 → C6 (0 · 0.07 · 0.14 · 0.14 s) · bright bell shimmer 1568 Hz at 0.16 |
| `guard` | `guard_v1.ogg` … `_v3.ogg` | 0.26 s | low iron brace clank 240 Hz partials [1, 1.7, 2.9] 0–0.26 · short thump 120 → 70 Hz 0–0.20 · dust burst (lp 1400) 0–0.10 |
| `status_apply` | `status_apply_v1.ogg` … `_v3.ogg` | 0.26 s | blight growl (sawtooth 440 → 190 Hz) 0–0.30 · reverse-suck whoosh 500 → 1500 Hz at 0.02 · gritty burst (hp 900 · lp 3000) at 0.06 |

**`hit_magic`** — sonic profile: a dark arcane burst — cold, hollow, slightly dissonant, with a
descending tonal sweep. (Every element VFX that is not physical / guard / catch plays this key
today; per-element casts are **planned** — they become new keys when the engine gets them.)

- **Positive:** `A dark magic impact: a cold hollow arcane burst with a falling tonal sweep, an airy rush and a dissonant metallic shimmer, ominous not sparkly. Close-miked, dry, mono, 0.34 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `cheerful sparkle, chimes melody, sci-fi laser, bright pop, reverb, choir`

**`heal`** — sonic profile: warm ascending three-note bloom (C5 → E5 → G5 → C6) with a soft bell
shimmer — the one bright sound in the set.

- **Positive:** `A healing spell blooming: three soft rising sine tones C5 to E5 to G5 up to C6 with a delicate high bell shimmer, warm and gothic-holy, 0.54 seconds. Dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `sparkly cartoon fairy, harp glissando, choir melody, reverb tail, arpeggio loop`

**`guard`** — sonic profile: a shield braced against a blow — low iron clank, short thump, puff
of dust. (Plays for guard and buff VFX, and the "GUARD +12 IP" float.)

- **Positive:** `A shield brace: a low dull iron clank as a shield slams into position, a short body thump and a small puff of dust. Close-miked, dry, mono, 0.26 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `bright sword ring, long clang, flesh hit, melody, bell`

**`status_apply`** — sonic profile: a blight / curse landing — descending saw growl with a
reverse-suck whoosh and a gritty tail.

- **Positive:** `A curse taking hold: a low descending sawtooth growl with a reverse-suck whoosh and a short gritty blight breath, sickening and dark. Dry, mono, 0.26 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `bubble pop, cartoon splat, bright ding, melody, long reverb`

## 6. ROUND R5 — COMBAT FLOW

**Round negatives (all R5 prompts):** `reverb, long room tail, cheerful, bright cartoon sounds,
8-bit chiptune, stereo width, fade-out, leading silence`

| Key | Files | Duration | Layers (synth reference) |
|---|---|---|---|
| `crit_gore` | `crit_gore_v1.ogg` … `_v3.ogg` | 0.60 s | huge thump 120 → 38 Hz 0–0.60 · harsh blade ring 1.5 kHz partials [1, 2.3, 4.1, 6.8] 0.01–0.41 · tearing flesh burst (hp 260 · lp 4200) 0.03–0.55 · falling whoosh 900 → 180 Hz 0.12–0.54 |
| `enemy_death` | `enemy_death_v1.ogg` … `_v3.ogg` | 0.54 s | body thud 150 → 44 Hz 0–0.55 · low dissolve burst (hp 180 · lp 1800) 0.04–0.54 · guttural rasp (sawtooth 190 → 62 Hz) 0.05–0.50 · armour clatter 520 Hz at 0.10 |
| `ko` | `ko_v1.ogg` … `_v3.ogg` | 0.46 s | falling groan (sawtooth 300 → 52 Hz) 0–0.44 · body thump 110 → 40 Hz 0.06–0.46 · dust burst (lp 1600) 0.10–0.38 |
| `catch_throw` | `catch_throw_v1.ogg` … `_v3.ogg` | 0.22 s | rising throw whoosh 600 → 2600 Hz (Q 2.0) 0–0.22 · light iron latch 980 Hz at 0.04 |
| `catch_fail` | `catch_fail_v1.ogg` … `_v3.ogg` | 0.26 s | dull failing tone (square 300 → 150 Hz) 0–0.24 · short thump 120 → 60 Hz 0.04–0.26 |
| `catch_success` | `catch_success.ogg` | 0.66 s | rising chime E5 → A5 → E6 (0 · 0.10 · 0.20 s) · bright metallic shimmer 1319 Hz at 0.22 — **jingle bus** |
| `recruit` | `recruit.ogg` | 1.02 s | warm triangle chord A3 + E4 (0–0.60) → A4 at 0.18 → D5 at 0.36 (sine) · soft low thump 90 → 55 Hz — **jingle bus** |

**`crit_gore`** — sonic profile: the critical-hit finisher — heavy impact, tearing flesh, blood
burst and a dramatic low sub-drop (~0.6 s). Also the `crit` alias.

- **Positive:** `A devastating critical blow: a massive heavy impact with a tearing flesh rip, a visceral blood burst and a dramatic low sub-bass drop, brutal and cinematic, 0.6 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `movie trailer braam, orchestral hit, melody, bright sparkle, comedy splat, reverb`

**`enemy_death`** — sonic profile: collapsing body thud + a dissolving guttural groan + armour
clatter (~0.5 s).

- **Positive:** `A monster collapsing dead: a heavy body thud, a low guttural dissolving groan falling in pitch, and a rattle of armour pieces settling. Close-miked, dry, mono, 0.54 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `cartoon wilhelm scream, voice line, music, reverb, splatter fountain`

**`ko`** — sonic profile: a hero falling — descending groan, body thump, small puff of dust.

- **Positive:** `A fighter dropping to the ground: a short falling growl of pain, a heavy body thump and a puff of dust. Close-miked, dry, mono, 0.46 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `victory chord, cartoon slide whistle, melody, long reverb`

**`catch_throw`** — sonic profile: the capture attempt's throw — fast rising whoosh with a light
iron latch tick (the catch / recruit trap).

- **Positive:** `A swift upward throw: a fast rising air whoosh with a light iron latch tick at the start, like casting a heavy iron catch-trap. Dry, mono, 0.22 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `ball bounce, magic sparkle, music, reverb, boomerang`

**`catch_fail`** — sonic profile: the trap is broken — a dull failing two-tone fall + thump.

- **Positive:** `A capture attempt failing: a dull low square-wave drop, like a heavy latch snapping back, with a short bump. Dry, mono, 0.26 seconds, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `buzzer game show, long descending tone, melody, reverb`

**`catch_success`** — sonic profile: a rising three-note chime with a bright metallic shimmer —
a gothic reward, not a cartoon ding. **Jingle bus** (28 % reverb send, ducks BGM).

- **Positive:** `A successful capture reward: three bright rising chimes E5 to A5 to E6 with a shimmering metallic ring, gothic and triumphant, 0.66 seconds. Dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `coin pickup, cartoon ding, arpeggio loop, reverb, choir`

**`recruit`** — sonic profile: a companion joins — a warm rising triangle chord (A3 + E4 → A4 →
D5) over a soft low thump, sober and noble. **Jingle bus**.

- **Positive:** `A new companion joins: a warm rising triangle-wave chord A3 and E4 opening to A4 then D5 over a soft low drum thump, noble and sombre, 1 second. Dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `cheerful fanfare, brass orchestra, melody hook, reverb, applause`

## 7. ROUND R6 — UI (gothic materials: bone · iron latch · stone)

One file per key (no variants — the engine's ±4 % jitter covers repetition). All on the **ui
bus** (10 % reverb send). `ui_cursor`, `ui_confirm`, `ui_cancel`, `ui_error` are built and
smoke-tested but have **no live caller yet** — they ship ready for the UI pass.

**Round negatives (all R6 prompts):** `digital beep, sci-fi blip, bright click, music, long
reverb, hi-fi sparkle, lo-fi 16-bit crunch, stereo width`

| Key | File | Duration | Layers (synth reference) |
|---|---|---|---|
| `ui_cursor` | `ui_cursor.ogg` | 0.06 s | dry bone tap burst (hp 1800 · lp 6000) 0–0.045 · faint wood / iron tick 1650 Hz |
| `ui_click` | `ui_click.ogg` | 0.10 s | dry bone-on-wood click (hp 1500 · lp 5000) 0–0.05 · short iron tick 880 Hz partials [1, 2.3, 3.6] · tiny low thump 220 → 140 Hz |
| `ui_confirm` | `ui_confirm.ogg` | 0.24 s | deep iron latch 520 Hz partials [1, 2.1, 3.4] 0–0.16 · resonant low sine G4 (392 Hz) at 0.02 · soft burst |
| `ui_cancel` | `ui_cancel.ogg` | 0.14 s | heavy stone scrape burst (hp 300 · lp 1800) 0–0.14 · dull low thud 160 → 100 Hz at 0.01 |
| `ui_open` | `ui_open.ogg` | 0.25 s | airy rising whoosh 420 → 900 Hz 0–0.16 · soft iron hinge 660 Hz at 0.03 · triangle rise A4 → E5 at 0.05 |
| `ui_error` | `ui_error.ogg` | 0.43 s | deep hollow double thud 120 → 70 Hz (0 s) and 100 → 58 Hz (0.13 s) · low dust burst — a locked crypt door |

**`ui_cursor`** — sonic profile: soft, dry bone tap (muted harpsichord / wood click).

- **Positive:** `A soft dry bone tap, like a knuckle touching an old wooden key, 0.06 seconds, very quiet and discreet. Close-miked, dry, mono, transient at 0 ms, true peak -3 dBFS.`
- **Negative:** `digital tick, bright click, metallic ping, melody`

**`ui_click`** — sonic profile: dry bone-on-wood click with a small iron tick and a tiny thump —
the global button press.

- **Positive:** `A crisp but dry button press: a short bone-on-wood click with a tiny iron tick underneath, 0.1 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `mouse click, digital beep, long reverb, music`

**`ui_confirm`** — sonic profile: deep iron latch click layered with a dark resonant bell / low
cello harmonic.

- **Positive:** `An iron latch clicking open with a dark resonant low bell ringing once behind it, a confirming heavy-metal sound, 0.24 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `bright chime, cheerful ding, melody, reverb tail`

**`ui_cancel`** — sonic profile: heavy stone scrape or a dull muted iron thud.

- **Positive:** `A heavy stone scrape ending in a dull muted thud, a refusing sound, 0.14 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `digital back blip, bright pop, melody, reverb`

**`ui_open`** — sonic profile: a panel / gate opening — soft iron hinge + short rising airy
whoosh with a muted triangle rise.

- **Positive:** `A dark panel opening: a soft iron hinge creak with a short rising air whoosh and a muted low tone lift, 0.25 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `wooden door slam, magic sparkle, menu swoosh, melody, reverb`

**`ui_error`** — sonic profile: two deep hollow thuds like knocking on a locked crypt door.

- **Positive:** `Two deep hollow thuds in a row, like a fist knocking on a locked crypt door, low and dead, 0.43 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `game buzzer, descending tone, alarm, melody, reverb`

## 8. ROUND R7 — WORLD & LIFE SKILLS

All on the **ui bus**. `mechanism_unlock` is built and smoke-tested with **no live caller yet**
(it lands with the puzzle / gate pass). Life-skill sounds (mining / foraging / fishing) and the
weather cue `thunder` are **planned** — their provisional keys and ready-made prompts sit in
**§8.1**.

**Round negatives (all R7 prompts):** `music, melodic tones, bright cartoon sounds, reverb,
stereo width, fade-out, leading silence, lo-fi 16-bit crunch`

| Key | Files | Duration | Layers (synth reference) |
|---|---|---|---|
| `step` | `step_v1.ogg` … `_v3.ogg` | 0.06 s | soft boot burst (lp 1200) 0–0.06 · tiny thump 140 → 90 Hz |
| `stone_push` | `stone_push_v1.ogg` … `_v3.ogg` | 0.52 s | grinding whoosh 260 → 420 Hz (Q 0.7) 0–0.40 · gritty stone scrape (hp 180 · lp 1500) 0–0.38 · heavy stone-on-stone thud 120 → 60 Hz at 0.30 |
| `mechanism_unlock` | `mechanism_unlock.ogg` | 0.44 s | iron gear / chain clank 700 Hz partials [1, 1.7, 2.6, 4.2] 0–0.30 · gritty burst 0.04–0.26 · deadbolt thump 150 → 70 Hz at 0.20 · small iron settle 420 Hz at 0.22 |
| `chest_open` | `chest_open.ogg` | 0.60 s | rusty iron latch 1100 Hz partials [1, 2.4, 4.0] 0–0.14 · creaking lid whoosh 300 → 620 Hz 0.06–0.46 · aged wood burst 0.10–0.46 · faint eerie sine draft 330 → 262 Hz at 0.30 |

**`step`** — sonic profile: a single soft boot on stone / dirt with a tiny bit of grit.

- **Positive:** `One soft boot step on a stone crypt floor, short and dry with a hint of grit, 0.06 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -3 dBFS.`
- **Negative:** `loud stomp, gravel crunch loop, music, reverb, echo`

**`stone_push`** — sonic profile: grinding gritty crypt-stone scrape ending in a heavy
stone-on-stone thud.

- **Positive:** `Heavy stone grinding across a floor: a gritty low scraping rumble that ends in a heavy stone-on-stone thud, 0.52 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `metal drag, squeaking, music, long reverb, cartoon rumble`

**`mechanism_unlock`** — sonic profile: heavy iron gears turning, chain clank and a solid
deadbolt release.

- **Positive:** `An ancient iron mechanism unlocking: gears grinding, a chain clank and a solid deadbolt slamming open, 0.44 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `laser, electronic lock beep, bright chime, music, reverb`

**`chest_open`** — sonic profile: rusty iron latch snap, creaking aged wood / stone lid and a
faint eerie draft.

- **Positive:** `An old iron-bound chest opening: a rusty latch snap, a creaking aged wooden lid lifting, and a faint hollow draft from inside, 0.6 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `coins spilling, magic sparkle, cartoon spring, music, long reverb`

### 8.1 Planned R7 keys — no code key yet (E31 · E50)

**Planned (§0.7):** the engine has no recipe for these yet, so they are **not** in the 69, not in §1
and not in smoke G4. The sheet + prompts are ready so the files can be made the day the code key
lands (E31 Weather & Light → `thunder`; E50 active life-skill gathering — `docs/GENERAL_BIBLE.md`
§5.6 → the three life-skill cues; the expanded 14-key set is **§8.2**). The keys are **provisional** until `src/engine/sfx.js` carries
them, and the **R7 round negatives above apply** to every prompt here.

| Key (provisional) | Files | Duration | Layers (reference) | Where it plays |
|---|---|---|---|---|
| `thunder` | `thunder.ogg` | 2.4–3.2 s | distant rumble roll (lp 180 Hz) swelling twice · soft mid crack 600–1500 Hz · long decaying low tail | a delayed roll after the sky flash (E31 weather) |
| `mine_strike` | `mine_strike_v1.ogg` … `_v3.ogg` | 0.22 s | steel pick ring on rock (partials 900 Hz [1, 2.1, 3.3]) 0–0.14 · gritty stone-chip burst 0–0.22 | active Mining cue (E50) — Copper Vein / Sinistral Crystal Vein |
| `forage_pluck` | `forage_pluck_v1.ogg` … `_v3.ogg` | 0.20 s | leafy rustle burst 0–0.16 · small crisp stem snap 600 → 300 Hz at 0.04 | active Foraging / Farming herb harvest cue (E50) — Wildgrove / Village plots |
| `fish_reel` | `fish_reel.ogg` | 0.55 s | ratchet clicks ×4 (20 ms apart, 900 Hz) 0–0.18 · thin line whirr 0.10–0.42 · small splash plip 0.34–0.55 | active Fishing reel-in cue (E50) — Fishing Spot |

**`thunder`** — sonic profile: a distant, rolling thunder that swells twice and decays — weather
scale, not a foley crack (a little longer than the ≤ 2 s foley sheet because it is a weather cue).

- **Positive:** `Distant rolling thunder: a deep sub-bass rumble that swells twice and decays slowly with one soft mid-range crack, no rain. Close, mostly dry, mono, 2.8 seconds, true peak -1 dBFS.`
- **Negative:** `rain loop, sharp gunshot crack, bright synth, music, stereo width, lo-fi crunch`

**`mine_strike`** — sonic profile: a steel pick biting a copper-ore vein — a bright steel ring on rock
followed by a short gritty chip burst.

- **Positive:** `A steel pickaxe striking a copper-ore vein: a bright steel ring on rock followed by a short gritty stone-chip burst, 0.22 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `metal pipe clang, large rock slide, music, reverb, cartoon bonk`

**`forage_pluck`** — sonic profile: a quick pull from the soil — a leafy rustle and one small stem snap
(not a tree fall).

- **Positive:** `Pulling a plant from the soil: a quick leafy rustle and one small crisp stem snap, 0.2 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -3 dBFS.`
- **Negative:** `large tree fall, bones crunching, music, reverb, cartoon boing`

**`fish_reel`** — sonic profile: a quick reel-in — ratchet clicks over a thin line whirr, ending in a
small splash plip.

- **Positive:** `Reeling in a fishing line: a quick run of ratchet clicks over a thin line whirr, ending in a small water splash plip, 0.55 seconds. Close-miked, dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `big whale splash, boat creak, music, reverb, cartoon bubble pop`

### 8.2 Planned gathering & uncanny cues — R7 expansion (`E50`, provisional)

**Planned (§0.7):** the expanded active-gathering set for `E50` — same rule as §8.1: no code key in `src/engine/sfx.js` yet, so **not** in the 69, not in §1 and not in smoke G4. The **R7 round negatives above apply** to every prompt here. The tool strikes with a `_v1 … _v3` set are three separate re-seeded takes (the §0.3 variation rule).

| Key (provisional) | Files | Duration | Bus | Where it plays |
|---|---|---|---|---|
| `wood_chop` | `wood_chop_v1.ogg` … `_v3.ogg` | 0.24 s | ui / world | active Woodcutting — oak timber nodes (`forage_pluck` only covers herbs) |
| `bobber_knock` | `bobber_knock.ogg` | 0.45 s | ui / world | uncanny Fishing cue — three slow knocks under the water at Old Jonah's pier |
| `vein_bleed` | `vein_bleed.ogg` | 0.38 s | ui / world | uncanny Mining tell — the *Crystal Crawler* mimic vein |
| `crystal_mine` | `crystal_mine_v1.ogg` … `_v3.ogg` | 0.30 s | ui / world | Mining `X` node — Sinistral Crystal Vein |
| `fish_cast` | `fish_cast.ogg` | 0.36 s | ui / world | Fishing cast |
| `fish_bite` | `fish_bite_v1.ogg` … `_v3.ogg` | 0.28 s | ui / world | active Fishing bite alert |
| `farm_till` | `farm_till_v1.ogg` … `_v3.ogg` | 0.28 s | ui / world | Farming soil prep (Yael's plots) |
| `smith_hammer` | `smith_hammer_v1.ogg` … `_v3.ogg` | 0.34 s | ui / world | Smithing / Foundry anvil |
| `smith_quench` | `smith_quench.ogg` | 0.65 s | ui / world | Smithing — quench trough |
| `alchemy_brew` | `alchemy_brew_v1.ogg` … `_v3.ogg` | 0.42 s | ui / world | Alchemy distillation (Paracels' cellar) |
| `cook_sizzle` | `cook_sizzle_v1.ogg` … `_v3.ogg` | 0.45 s | ui / world | Cooking — camp skillet / hearth |
| `rune_carve` | `rune_carve_v1.ogg` … `_v3.ogg` | 0.36 s | ui / world | Runecrafting — slate chisel (Cassia) |
| `lockpick_click` | `lockpick_click_v1.ogg` … `_v3.ogg` | 0.18 s | ui / world | Thieving — lockpick |
| `beast_feed` | `beast_feed.ogg` | 0.35 s | ui / world | Beast Mastery — feeding / bonding |

**`wood_chop`** — sonic profile: heavy iron hatchet biting deep into solid oak timber with a short resonant wood crack.

- **Positive:** `A heavy iron hatchet chopping deep into a solid oak trunk: crisp steel bite followed by a short dense wooden thunk and splinter crack, 0.24 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `tree falling crash, chainsaw, hollow log drum, music, reverb, stereo width, lo-fi crunch`

**`bobber_knock`** — sonic profile: three slow, deliberate wooden knuckle knocks rising from under still river water (an uncanny human rhythm on Old Jonah's pier).

- **Positive:** `Three slow hollow wooden knuckle knocks rising from just beneath still water, muted and uncanny underwater thud with subtle dark water ripple, 0.45 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `doorbell chime, cheerful splash, cartoon bubble, music, long reverb, stereo width`

**`vein_bleed`** — sonic profile: hairline mineral fracture then a soft wet visceral twitch inside a copper ore vein (*Crystal Crawler* mimic tell).

- **Positive:** `A sharp mineral vein crack immediately followed by a soft wet organic twitch and low sub-bass shudder inside stone, unsettling and subtle, 0.38 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `loud explosion, monster roar, gore splatter loop, music, reverb, stereo width`

**`crystal_mine`** — sonic profile: crisp steel pick striking crystalline rock with a sharp glassy fracture and a faint pale resonance hum.

- **Positive:** `A steel pickaxe striking a glowing crystalline vein in stone: sharp steel strike, crisp mineral glass shatter crack and a faint eerie hollow ring decay, 0.30 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `fairy wind chimes, bright magic sparkle, heavy boulder crash, music, long reverb`

**`fish_cast`** — sonic profile: taut wooden rod whip, thin line whirr, and the soft plop of a lead weight into still river water.

- **Positive:** `Casting a wooden fishing rod: quick airy whip whoosh, brief taut line whirr and a soft dull lead sinker plop into calm cold water, 0.36 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `big splash cannonball, reel crank loop, cheerful chime, music, reverb`

**`fish_bite`** — sonic profile: sudden wet tug and muffled water gulp as a line jerks under.

- **Positive:** `A fish biting a taut fishing line: abrupt hollow water-surface tug, small crisp splash snap and tight wooden rod creak, 0.28 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `cartoon alert ding, bell chime, big ocean wave, music, reverb`

**`farm_till`** — sonic profile: heavy iron spade biting into damp dark garden earth and turning peat clods.

- **Positive:** `An iron garden spade slicing into damp dark earth: dull steel edge bite followed by gritty peat soil crunch and clod turn, 0.28 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `shovel hitting concrete pipe, dry sand loop, music, reverb, stereo width`

**`smith_hammer`** — sonic profile: heavy blacksmith hammer ring on a hot steel bar over a solid cast-iron anvil.

- **Positive:** `A heavy blacksmith hammer striking red-hot iron on a massive steel anvil: dense solid metallic impact with a short controlled low ring, dark forge grit, 0.34 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `orchestral anvil chorus, bright sword clang, wind chime, music, long cathedral reverb`

**`smith_quench`** — sonic profile: glowing steel blade plunged into a dark oil trough with a fierce steam boil hiss.

- **Positive:** `Plunging red-hot forged steel into an oil quench trough: sharp initial liquid plunge followed by an aggressive turbulent steam sizzle and hiss fading tight, 0.65 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `firehose spray, kettle whistle, water fountain loop, music, reverb`

**`alchemy_brew`** — sonic profile: thick dark liquid bubbling inside thick apothecary glass with a subtle cork pop and chemical hiss.

- **Positive:** `Dark liquid brewing inside a thick glass apothecary flask: soft hollow cork pull, two thick viscous bubbles and a faint acrid steam hiss, 0.42 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `cartoon cauldron witch cackle, soda fizz, magic sparkle, music, reverb`

**`cook_sizzle`** — sonic profile: salted trout or meat hitting a scorching cast-iron pan over hearth embers.

- **Positive:** `Fresh fish hitting a hot cast-iron skillet over hearth embers: crisp fat sear sizzle and soft pan crackle fading clean, 0.45 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `deep fryer restaurant roar, sizzling applause, kitchen bell, music, reverb`

**`rune_carve`** — sonic profile: hardened steel chisel gouging cold slate stone then a low dark harmonic stone hum.

- **Positive:** `A sharp steel chisel carving a glyph into cold slate stone: crisp mineral scrape bite and a faint ominous low-pitched crystal hum decay, 0.36 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `laser engraving zap, fairy magic twinkle, hammer smash, music, long reverb`

**`lockpick_click`** — sonic profile: fine steel tension pick scraping a rusted iron ward and snapping a heavy brass tumbler.

- **Positive:** `Picking an old iron chest lock: subtle tense metal wire scrape followed by a dry solid brass tumbler pin click, quiet and close, 0.18 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `electronic keypad beep, rattling jail keys loop, door slam, music, reverb`

**`beast_feed`** — sonic profile: a cautious creature snuffle in the dark then quick dry herb crunch.

- **Positive:** `A wary nocturnal beast sniffing and eating dry herbs from a gloved hand: soft low breath snuffle and two crisp dry herb crunches, 0.35 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `happy puppy whine, cartoon chomp, loud dragon roar, music, reverb`

### 8.3 Planned Sheol, combat & economy cues (`R5.1`, provisional)

**Planned (§0.7):** the Sheol / combat / economy set — again **outside** the 69, §1 and smoke G4 until `src/engine/sfx.js` gains the key.

| Key (provisional) | Files | Duration | Bus | Where it plays |
|---|---|---|---|---|
| `trap_snap` | `trap_snap_v1.ogg` … `_v3.ogg` | 0.24 s | combat | instance floor snare triggers |
| `phase_shimmer` | `phase_shimmer.ogg` | 0.42 s | combat | `Phased` status entry (the `A-04` dither look, `GENERAL_BIBLE` §7.3) |
| `lantern_dim` | `lantern_dim.ogg` | 0.55 s | ui | Lantern Fuel tier drop (the Tether Dial, `GENERAL_BIBLE` §5.3) |
| `blight_rot` | `blight_rot.ogg` | 0.40 s | combat | `blight` / Poison turn tick |
| `false_intent_crack` | `false_intent_crack.ogg` | 0.32 s | combat | uncovering a *False Intent* (`GENERAL_BIBLE` §5.2) |
| `stamp_tax` | `stamp_tax.ogg` | 0.26 s | ui | Foundry customs stamp — the 50 % Salvage Tax haul check |
| `smuggle_drop` | `smuggle_drop.ogg` | 0.38 s | ui | Old Jonah / Paracels contraband stash |

**`trap_snap`** — sonic profile: rusted iron jaw-snare snapping shut underfoot on dungeon flagstone.

- **Positive:** `A rusted iron floor snare snapping shut violently: tight coil spring release and heavy toothed steel jaws clapping together on stone, 0.24 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `bear trap comedy spring boing, gun shot, chain rattle loop, music, reverb`

**`phase_shimmer`** — sonic profile: a cold hollow air-displacement warp as a husk slips halfway out of *The Noumena*.

- **Positive:** `A ghostly air warp as flesh phases half out of reality: hollow cold breath suck, subtle pitch-warped glass tremor and dead silence cut, 0.42 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `sci-fi teleport beam, bright anime chime, laser whoosh, music, long reverb`

**`lantern_dim`** — sonic profile: a brass streetlamp wick sputtering dry with a rising cold draft.

- **Positive:** `A brass oil lantern flame sputtering down toward empty: wet oil hiss, two dry wick crackles and a sudden faint cold wind draft, bleak and tense, 0.55 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `hearth campfire loop, cartoon blow-out whistle, dramatic horn, music, reverb`

**`blight_rot`** — sonic profile: dark acid-blight sizzling under skin with a low sickening pulse.

- **Positive:** `Dark blight poison biting through tissue: quick damp corrosive acid hiss over a tight low organic pulse, grim and dry, 0.40 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `bubbling swamp cauldron, comedy slime squish, bright zap, music, reverb`

**`false_intent_crack`** — sonic profile: a dry hairline mirror-glass fracture shattering an illusion.

- **Positive:** `A hairline crack snapping across cold dark glass: razor-sharp crystalline split followed by a low ominous sub drop, unsettling reveal, 0.32 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `shattering window crash, magic fairy reveal chime, music, long reverb`

**`stamp_tax`** — sonic profile: a heavy cast-brass customs seal slammed hard onto a parchment ledger.

- **Positive:** `A heavy solid brass customs seal slammed decisively onto thick ledger paper on an oak counter: dense wooden thump and brass clack, 0.26 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `cash register ka-ching, coin shower, bright confirmation ding, music, reverb`

**`smuggle_drop`** — sonic profile: a heavy wrapped parcel slipping quietly into a wet rope net or water.

- **Positive:** `Dropping a heavy oiled-canvas parcel into a wet rope smuggling net over dark water: muffled rope strain creak and quiet hollow water slap, 0.38 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `loud belly flop splash, coins clinking, cheerful loot chime, music, reverb`

### 8.4 Planned E52 cues — Tether Pull & the campfire (`R5.2` · `R6.1`, provisional)

**Planned (§0.7):** the two sounds **E52** asks for — again **outside** the 69, §1 and smoke G4 until `src/engine/sfx.js` gains the key. Until the files land the engine plays the existing synth: `revive_chime` → `heal`, `campfire_ignite` → `ui_confirm`.

| Key (provisional) | Files | Duration | Bus | Where it plays |
|---|---|---|---|---|
| `revive_chime` | `revive_chime.ogg` | 0.62 s | jingle | Brass Lamp Oil / Tether Pull brings a fallen hero back (25 % HP) |
| `campfire_ignite` | `campfire_ignite.ogg` | 0.78 s | ui | the campfire interlude card opens after floors 3 · 6 · 9 |

**`revive_chime`** — sonic profile: a breath returns to a body — a low inhale swell pulling up into a small warm bell, the oil catching behind a held note.

- **Positive:** `A fallen hero breathing back in: soft low inhale swell rising into one warm struck brass bell with a faint oil-flame catch behind it, gothic and restrained, 0.62 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `bright anime power-up, choir swell, harp glissando, cartoon wake-up ding, music, long reverb`

**`campfire_ignite`** — sonic profile: a small tinder fire catching — dry twig snap, low puff of kindling flame, sparse ember crackle settling into a quiet bed of heat.

- **Positive:** `A small campfire catching in a dark cave: one crisp dry twig snap, a low soft puff of kindling flame, three or four sparse ember crackles settling down, close and intimate, 0.78 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `roaring bonfire, fireplace loop, wind howl, cheerful tavern music, reverb tail`

### 8.5 Planned E53 cues — Read the Tell: Stagger & the boss posture (`R5.2` · `R6.1`, provisional)

**Planned (§0.7):** the two sounds **E53** asks for — again **outside** the 69, §1 and smoke G4 until `src/engine/sfx.js` gains the key. Until the files land the engine plays the existing synth: `stagger_push` → `hit_armor` (the turn-order shove), `boss_posture` → `ui_cursor` (the tell line / posture shift).

| Key (provisional) | Files | Duration | Bus | Where it plays |
|---|---|---|---|---|
| `stagger_push` | `stagger_push.ogg` | 0.34 s | combat | a weakness hit Staggers an enemy — its turn slides 1–2 slots back (or the telegraph breaks) |
| `boss_posture` | `boss_posture.ogg` | 0.52 s | combat | the boss's posture shifts — the log telegraphs the next move (the amber `NEXT · <skill>` tell) |

**`stagger_push`** — sonic profile: a body shoved off-balance — a short scuff of boot heel dragging back over stone into a dull armoured thud, no ring.

- **Positive:** `A foe knocked back a step: quick boot-heel scuff dragging over stone into a dull muffled armour thud, off-balance stumble, 0.34 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `bright sword clang, coin jingle, cartoon boing, long reverb, music`

**`boss_posture`** — sonic profile: a vast thing shifting its weight — a low cloth-and-iron rustle rising into one hollow distant bell-toll, dry and cold, gone as fast as it came.

- **Positive:** `A great armoured figure shifting its stance in a stone hall: low cloth and iron-plate rustle rising into one hollow distant bell toll, cold and ominous, 0.52 seconds. Close-miked, dry, mono, transient at 0 ms.`
- **Negative:** `jump-scare stinger, monster roar, brass fanfare, long organ chord, music bed`

### 8.6 Planned E70 cues — Counterplay: dodge & parry (`R5.2` · `R6.1`, provisional — Gemini Doc "IMPROVEMENTS_GEMINI — Redraft", Cycle Patch #2, item 5 — 2026-12-18)

**Planned (§0.7):** the three sounds **E70 "Counterplay"** asks for — **outside** the 69-file total, the §1 live manifest and smoke G4 until `src/engine/sfx.js` gains the keys. **E70 is not built yet** (it is outlined in `docs/ROADMAP.md`, blocked on D233 / D234) — these rows are the spec, not a claim that the keys exist. Until the files land the engine plays the existing synth: `parry_ring` → `hit_armor_bladed`, `dodge_whoosh` → `step`, `block_muted` → `guard`. All three are **combat-bus**, dry, mono, transient at 0 ms, diegetic (D153 — spec'd here, never asked for).

| Key (provisional) | Files | Duration | Bus | Where it plays |
|---|---|---|---|---|
| `parry_ring` | `parry_ring.ogg` | 0.42 s (perfect read 0.30 s, a fifth higher) | combat | a Parry answers the telegraphed heavy — the deflect read; a **perfect** read (the D188 tell-break) plays the shorter, higher variant |
| `dodge_whoosh` | `dodge_whoosh.ogg` | 0.26 s | combat | a Dodge sidesteps a fast / single-target strike — the evasive step |
| `block_muted` | `block_muted.ogg` | 0.22 s | combat | a late / wrong read — a Parry called on a False Intent, or the hit landing at full |

**`parry_ring`** — sonic profile: a sharp metallic ring off a small anvil — one struck brass-and-iron clink with a tight resonant tail, no reverb wash; the perfect-read variant is the same strike pitched up about a fifth and cut short.

- **Positive:** `A short blade striking a small brass anvil in a stone hall: one sharp metallic ring, tight resonant clink, dry and bright, 0.42 seconds. Close-miked, mono, transient at 0 ms.`
- **Negative:** `church bell, gong, coin jingle, sword clash loop, reverb wash, music bed`
- **Perfect read variant — Positive:** `The same narrow brass-anvil ring struck once, pitched a fifth higher and cut short, crisp and triumphant but restrained, 0.30 seconds. Close-miked, mono, transient at 0 ms.`
- **Perfect read variant — Negative:** `church bell, gong, sparkle chime, fanfare, long tail, music bed`

**`dodge_whoosh`** — sonic profile: a body slipping aside — a hollow airy whoosh with a soft cloth brush along its tail, quick and dry, no impact.

- **Positive:** `A quick evasive side-step in a stone hall: a short hollow air whoosh with a soft cloth-brush tail, dry and close, 0.26 seconds. Close-miked, mono, transient at 0 ms.`
- **Negative:** `jet engine, wind howl, whip crack, impact thud, cartoon whoosh, reverb tail, music`

**`block_muted`** — sonic profile: a blow turned aside too late — one dull muffled thud into padded leather, with a faint wooden knock and no ring.

- **Positive:** `A blow landing on a padded leather buckler: one dull muffled thud with a faint wooden knock, dead and anti-climactic, 0.22 seconds. Close-miked, mono, transient at 0 ms.`
- **Negative:** `bright clang, metallic ring, coin jingle, explosion, long reverb, music`

**System / lore links.** `docs/ROADMAP.md` **E70 "Counterplay"** (D233 the model · D234 the two rig clips) · `src/engine/sfx.js` (the fallback map and the future keys) · `src/engine/battleEngine.js` (the parry / dodge resolution) · §8.5 (`stagger_push` — the D188 tell-break companion) · D153 (spec'd, never asked) · D188 / D189 (the tell-break and the intent pill).

**Open questions for development.** (1) Whether the perfect-read variant is a second key (`parry_ring_hi`) or one key played at a raised playback rate — recommend the raised rate, one file. (2) Whether `block_muted` is reused for an ordinary blocked hit outside E70 — recommend keeping it E70-only until a key exists. (3) The final durations, tuned to the E70 animation length on the sheet.

## 9. ROUND R8 — SHORT JINGLES

The four live **≤ 1 s** stingers — plus the planned `achievement` (E36, §0.3) — the engine bus-duck and plays as stingers. The **longer** jingles
(3–25 s) have their own sheet in **§12.6** (M4, planned); the **BGM loops** are in **§12**.
One file per key, **jingle bus** (28 % reverb send, ducks BGM 40 ms attack / 300 ms release).

**Round negatives (all R8 prompts):** `cheerful major fanfare, pop drums, 8-bit chiptune, long
reverb, vocal, music bed, stereo width`

| Key | File | Duration | Layers (synth reference) |
|---|---|---|---|
| `level_up` | `level_up.ogg` | 0.83 s | rising sines C5 · E5 · G5 (0 · 0.09 · 0.18 s) → C6 hold at 0.27 (0.56 s) · bell shimmer 1046 Hz partials [1, 2, 3] at 0.27 |
| `encounter` | `encounter.ogg` | 0.58 s | rising dread whoosh 180 → 1900 Hz 0–0.42 · saw rise 110 → 330 Hz 0–0.44 · low impact thump 130 → 50 Hz at 0.28 |
| `victory` | `victory.ogg` | 0.98 s | war-drum thump 110 → 60 Hz at 0 · triangle motif C4 + E4 (0.04) → G4 (0.18) → C5 (0.32, 0.66 s) · metallic shimmer 523 Hz at 0.32 |
| `defeat` | `defeat.ogg` | 0.85 s | falling saw 262 → 92 Hz 0–0.80 · sine 196 → 62 Hz at 0.05 · sub thump 110 → 36 Hz at 0.30 · low dust burst at 0.40 |
| `achievement` | `achievement.ogg` | 0.70 s | ⚠ **planned (E36)** — triangle A4 + E5 (0 · 0.09) → A5 hold at 0.18 (0.48 s) · bell shimmer 880 Hz partials [1, 2, 3] at 0.18 · soft low thump 98 → 60 Hz at 0 |

**`level_up`** — sonic profile: a bright ascending four-note chime (C5 → E5 → G5 → C6) with a
bell shimmer — gothic blessing, not fanfare brass.

- **Positive:** `A level-up reward: a gothic ascending chime C5 to E5 to G5 to a high C6 with a shimmering bell, bright and triumphant but dark-fantasy, 0.83 seconds. Dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `cheerful fanfare, brass section, coin sound, arpeggio loop, reverb, choir`

**`encounter`** — sonic profile: a sudden dread sting — rising whoosh, rising saw, hard low
impact on the last third. The ambush.

- **Positive:** `A sudden battle-encounter sting: a fast rising air whoosh with a rising saw growl that slams into a hard low impact thump, menacing dread, 0.58 seconds. Dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `sword clash, melody hook, monster roar, long reverb, cheerful alarm`

**`victory`** — sonic profile: war-drum hit into a grave triangle motif (C4 · E4 · G4 · C5) with
a metallic shimmer — hard-won, not happy.

- **Positive:** `A grim victory stinger: one war-drum hit leading into a sombre four-note triangle motif C4 E4 G4 C5 with a metallic shimmer, hard-won and brooding, 1 second. Dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `major-key fanfare, orchestra, cheer, melody hook, long reverb, pop drums`

**`defeat`** — sonic profile: the fall — two sliding dark tones collapsing (saw 262 → 92 Hz,
sine 196 → 62 Hz), a deep sub thump and a low dust burst.

- **Positive:** `A defeat stinger: two dark tones sliding downward together into a deep sub-bass thump and a low dusty collapse, hopeless and heavy, 0.85 seconds. Dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `sad piano chord, orchestral string fade, melody, long reverb, comedic slide`

**`achievement`** — sonic profile: ⚠ **planned (E36, D153)** — a compact, noble three-note chime
(A4 → E5 → A5) with a bright bell shimmer over a soft low thump: a gothic reward, shorter and
softer than `level_up` so the two do not blur when they land together (an achievement and a level
can unlock on the same kill). Jingle bus, ≤ 1 s.

- **Positive:** `An achievement-unlocked stinger: a compact rising chime A4 to E5 to A5 with a bright metallic bell shimmer over a soft low thump, proud and rewarding but dark-fantasy, 0.7 seconds. Dry, mono, transient at 0 ms, true peak -1 dBFS.`
- **Negative:** `major fanfare, brass section, coin sound, slot-machine arpeggio, long reverb, choir`

## 10. TOTALS + DELIVERY CHECKLIST

| Round | Keys | Files (`assets/sfx/`) |
|---|---|---|
| R1 bladed | 3 | 9 |
| R2 blunt | 3 | 9 |
| R3 ranged | 2 | 6 |
| R4 magic + elements | 4 | 10 |
| R5 combat flow | 7 | 17 |
| R6 UI | 6 | 6 |
| R7 world & life skills | 4 | 8 |
| R8 short jingles | 4 | 4 |
| **Total** | **33 keys** (+ 2 aliases, no files) | **69 files** |

**Delivered 2026-12-18:** all **69 files** landed in `assets/sfx/` and are live through
`Sfx.SAMPLES` — the synth recipes stay as the fallback. Smoke block 9 asserts the manifest:
33 live keys, 69 files, every url resolves on disk, no orphan takes.

**Planned (E36):** `achievement` (R8, §9) → +1 key / +1 file — **70 files** once the key exists in
`src/engine/sfx.js` (not counted in the 69 above until then; §0.3).

**Planned — 2026-12-18 inbox round (not counted):** **§8.2** 14 gathering & uncanny cues · **§4.1**
R3.1 5 Foundry ballistics keys · **§8.3** 7 Sheol / combat / economy cues · **§12.7** 10 extra BGM
loops (separate `assets/audio/bgm/` folder, not foley). None of them is a code key yet, so the live
total above stays **33 keys / 69 files** and smoke G4 keeps passing.

**Per-file checklist (tick before a file counts as delivered):**

- [ ] file in `assets/sfx/` under the **exact key name** (`<key>.ogg` or `<key>_v1.ogg` … `_v3.ogg`)
- [ ] duration within **±10 %** of the sheet; transient at **0 ms**; no tail past the end
- [ ] **dry** (no baked reverb), mono, centred
- [ ] **−9 … −11 LUFS**, true peak ≤ −1 dBFS (the two quiet UI keys `ui_cursor` / `step`: −3 dBFS target peak, same loudness band)
- [ ] recorded at the **1.00 pitch reference** (the engine scales per weapon family — §1.1)
- [ ] variant takes are **re-seeded / separate takes**, never a time-stretched copy
- [ ] **slashing weapon sounds = 3 variations** — `swing_bladed`, `hit_flesh_bladed`,
      `hit_armor_bladed` (R1) and `crit_gore` (R5) each delivered as `_v1` · `_v2` · `_v3`
- [ ] no music bed, melody or vocal on any foley file

**The longer music lives in the same book:** the 9 long-form micro-jingles are **§12.6** (M4 —
planned, `assets/audio/jingle/`), the **BGM loops** are **§12** (10 tracks, `assets/audio/bgm/` —
counted separately, not part of the 69) and the mix / ducking architecture is **§13** — all merged
from the old `AUDIO_SPEC.md`. A sampled playback path (`assets/sfx/` → engine) is **not wired
yet**: `src/engine/sfx.js` still synthesizes every key, and wiring a delivered file to its key is
the sampled-engine pass (a new engine layer, same key names).

## 11. POINTERS + LINEAGE

- **§13** — the design brief (tone, formats, mixing, ducking · the BGM pacing bands §13.4 · the
  implementation checklist §13.5 — merged from the deleted `docs/AUDIO_SPEC.md`).
- `docs/ASSET_BIBLE.md` — the sibling book for art (2D rounds §3–§10, the Blender 3D pipeline §14).
- `src/engine/sfx.js` — the live manifest: `RECIPES` (33) + aliases, buses, reverb, variations,
  weapon-family scaling, `battleEvent` / `worldEvent` mapping; smoke test block 9 asserts it.
- `docs/ROADMAP.md` — E19 (audio: S1 SFX v2 shipped `v0.7.1-alpha.001`, S2 music pending).
- **§12** — the **BGM track sheet**: 10 music loops under `assets/audio/bgm/`, planned keys for
  the E19 S2 `src/engine/music.js` track map (pacing bands: §13.4). **§12.6** — the 9 long-form
  micro-jingles (M4, planned, `assets/audio/jingle/`).
- **Lineage:** created 2026-12-17 as the bible-style SFX sheet (D112 — one source per asset
  family); mirrors the `ASSET_BIBLE` layout (§0 how-to · rounds · totals · pointers). Read from
  the live `sfx.js` recipes, so every key, duration and layer list matches the build. §12 (BGM
  track sheet) added the same day; §0.3 slashing rule (3 variations per slashing weapon sound).
  **2026-12-18 inbox routing (Antigravity round, all `[APPROVED]`):** §8.1 `forage_pluck` scope fix
  (Foraging / Farming herbs, not the Oak Tree) + the `lo-fi crust` → `lo-fi crunch` typo fix; new
  **planned-only** blocks §4.1 (R3.1 ballistics), §8.2 (14 gathering & uncanny cues), §8.3 (7
  Sheol / combat / economy cues) and §12.7 (10 extra BGM loops) — all outside the 69, §1 and
  smoke G4.

## 12. BGM — MUSIC LOOPS (long-form, `assets/audio/bgm/`)

The 10 looping music tracks, one per game state — plus the nine one-shot **M4** long micro-jingles
(**§12.6**, in the sibling `assets/audio/jingle/` folder). Every tempo band, instrumentation list and
Lufia II reference is taken from the BGM pacing bands in **§13.4** (the old audio brief §6). The keys
below are **planned** — no `src/engine/music.js` exists yet (E19 S2): they become the exact `TRACKS`
keys of that module when it ships, and nothing loads `assets/audio/bgm/` yet.

> **Loop rule (all tracks):** a **seamless loop** — the render ends exactly where bar 1 starts
> again (no fade-out, no silence tail). Build a 4-bar intro that can also serve as the last 4
> bars. **60–105 s** per track (the victory bed 24 s), stereo, −14 … −16 LUFS, true peak ≤ −1 dBFS.

### 12.1 Music map

| Music round | Subject | Tracks | Chapter |
|---|---|---|---|
| M1 | **exploration & safe zones** — overworld · town / village · tavern | 3 | §12.2 |
| M2 | **dungeons & tension** — catacombs / crypts · cathedral / tower | 2 | §12.3 |
| M3 | **combat & aftermath** — battle tiers 1–4 · spoils bed | 5 | §12.4 |
| — | BGM delivery rules, totals, checklist | 10 | §12.5 |
| M4 | **long-form micro-jingles** — 9 one-shot event cues (`assets/audio/jingle/`, planned — separate from the 10 loops) | 9 | §12.6 |
| M5 | **planned extra loops** — biome, day/night, menu & Sheol depth (planned — separate from the 10 loops) | 10 | §12.7 |

### 12.2 ROUND M1 — EXPLORATION & SAFE ZONES

**Round negatives (all M1 prompts):** `cheerful major key, 16-bit chiptune, lo-fi, pop drums,
drum machine, electric guitar solo, lyrics, vocals, fade-out, silence at the end, copyright
theme, sudden loud hits`

| Key | File | Loop | Tempo | Key / mode | Where it plays |
|---|---|---|---|---|---|
| `bgm_overworld` | `bgm_overworld.ogg` | 96 s | 116 BPM | D minor | overworld / field maps, the world map |
| `bgm_town` | `bgm_town.ogg` | 90 s | 92 BPM | A minor | towns, keeps, sanctuaries, Elcid village |
| `bgm_tavern` | `bgm_tavern.ogg` | 72 s | 126 BPM (6/8) | D dorian | taverns, underground dens, camp interiors |

**`bgm_overworld`** — sonic profile: relentless, brooding dark march. Layers: driving cello
ostinato in eighth notes · heroic yet tragic French horn melody (4-bar call, 4-bar answer) ·
heavy war snare accenting 2 and 3 · atmospheric wind and low choir pad · low-mids held back so
combat foley cuts through.

- **Positive:** `Dark gothic fantasy overworld theme, 116 BPM, D minor, relentless brooding dark march. Driving cello ostinato in eighth notes, a heroic yet tragic French horn melody, heavy war snare accenting beats two and three, atmospheric wind and a low choir pad. Instrumental, seamless loop, modern dark production, 96 seconds.`
- **Negative:** `cheerful, happy adventure, major key fanfare, chiptune, pop drums, guitar solo, lyrics, fade-out`

**`bgm_town`** — sonic profile: somber, weary gothic baroque. Layers: fingerpicked classical
guitar / lute arpeggio · melancholic solo violin (or oboe) melody · soft harpsichord
accompaniment · sparse soft hand percussion and a distant bell.

- **Positive:** `Somber gothic baroque town theme, 92 BPM, A minor, weary and sad. Fingerpicked classical guitar arpeggio, a melancholic solo violin melody, soft harpsichord accompaniment, sparse soft hand percussion and a distant bell. Instrumental, seamless loop, modern dark production, 90 seconds.`
- **Negative:** `bright happy village music, accordion polka, celtic jig, pop beat, chiptune, vocals, fade-out`

**`bgm_tavern`** — sonic profile: rowdy dark gypsy-folk in 6/8 — a grim waltz-jig with a stomping
2-bar turnaround. Layers: scratchy fiddle lead · detuned upright piano · stomping boots
percussion · booming upright bass.

- **Positive:** `Rowdy dark gypsy-folk tavern tune, 126 BPM, 6/8, D dorian, a grim waltz-jig. Scratchy fiddle lead, detuned upright piano, stomping boots as percussion and a booming upright bass, with a two-bar stomping turnaround. Instrumental, seamless loop, modern dark production, 72 seconds.`
- **Negative:** `pirate shanty karaoke, cheerful jig, accordion comedy, crowd shouting, vocals, chiptune, fade-out`

### 12.3 ROUND M2 — DUNGEONS & TENSION

**Round negatives (all M2 prompts):** `cheerful, heroic fanfare, pop drums, chiptune, lo-fi,
electric guitar solo, lyrics, vocals, fade-out, silence at the end, sudden loud hits`

| Key | File | Loop | Tempo | Key / mode | Where it plays |
|---|---|---|---|---|---|
| `bgm_dungeon` | `bgm_dungeon.ogg` | 100 s | 88 BPM | E minor | catacombs, sewers, crypts, instance interiors |
| `bgm_cathedral` | `bgm_cathedral.ogg` | 84 s | 132 BPM | C minor | cathedrals, towers, fortresses |

**`bgm_dungeon`** — sonic profile: claustrophobic, dripping, tense groove. Layers: deep sub-bass
drone · echoing metallic hits (sparse) · eerie bowed contrabass · sparse haunting bell motif ·
dripping cave ambience.

- **Positive:** `Claustrophobic dark dungeon ambient groove, 88 BPM, E minor, tense and dripping. Deep sub-bass drone, sparse echoing metallic hits, an eerie bowed contrabass line, a sparse haunting bell motif and distant water drips. Instrumental, seamless loop, modern dark production, 100 seconds.`
- **Negative:** `heroic adventure, bright strings, pop beat, chiptune, monster roars, vocals, fade-out`

**`bgm_cathedral`** — sonic profile: urgent, grandiose gothic horror. Layers: dramatic pipe organ
arpeggios · pounding timpani · dark Latin-style choir · razor-sharp violin runs.

- **Positive:** `Urgent grandiose gothic horror cathedral theme, 132 BPM, C minor. Dramatic pipe organ arpeggios, pounding timpani, a dark Latin-style choir and razor-sharp violin runs. Instrumental, seamless loop, modern dark production, 84 seconds.`
- **Negative:** `cheerful church hymn, bright bells, pop drums, guitar solo, lyrics, chiptune, fade-out`

### 12.4 ROUND M3 — COMBAT & AFTERMATH (the 4-tier escalation)

**Round negatives (all M3 prompts):** `cheerful, upbeat pop, chiptune, lo-fi, lyrics, vocals,
fade-out, silence at the end, cartoon sound effects`

| Key | File | Loop | Tempo | Key / mode | Where it plays |
|---|---|---|---|---|---|
| `bgm_battle_1` | `bgm_battle_1.ogg` | 80 s | 150 BPM | D minor | **tier 1** — standard encounter |
| `bgm_battle_2` | `bgm_battle_2.ogg` | 84 s | 155 BPM | E phrygian | **tier 2** — abomination / mini-boss |
| `bgm_battle_3` | `bgm_battle_3.ogg` | 88 s | 163 BPM | G minor | **tier 3** — major villain / arc boss (the Sinistral theme) |
| `bgm_battle_4` | `bgm_battle_4.ogg` | 96 s | 170 BPM | C minor | **tier 4** — final eldritch / lord boss, two phases |
| `bgm_victory_bed` | `bgm_victory_bed.ogg` | 24 s | 100 BPM | D minor | battle won — the spoils-tallying bed (under the victory card) |

**`bgm_battle_1`** — sonic profile: aggressive, fast-paced, gritty. Layers: punchy heavy drums ·
distorted bass · aggressive staccato strings · sharp harpsichord / lead-synth riff hook.

- **Positive:** `Aggressive fast gothic combat theme, 150 BPM, D minor, gritty and driven. Punchy heavy drums, distorted bass, aggressive staccato strings and a sharp harpsichord lead-synth riff hook. Instrumental, seamless loop, modern dark production, 80 seconds.`
- **Negative:** `cheerful, upbeat pop punk, chiptune, orchestra only, lyrics, vocals, fade-out`

**`bgm_battle_2`** — sonic profile: brutal, heavy, oppressive low-end. Layers: chugging
low-tuned guitars / synths · thunderous war drums · growling low brass · tense chromatic string
trills.

- **Positive:** `Brutal oppressive gothic boss battle theme, 155 BPM, E phrygian, heavy low-end. Chugging low-tuned guitars and synths, thunderous war drums, growling low brass and tense chromatic string trills. Instrumental, seamless loop, modern dark production, 84 seconds.`
- **Negative:** `clean pop chorus, bright synths, chiptune, lyrics, vocals, fade-out`

**`bgm_battle_3`** — sonic profile: high-intensity gothic symphonic metal / rock hybrid — the
Sinistral theme (a recurring 8-bar motif that later tracks quote). Layers: virtuosic baroque pipe
organ and harpsichord runs battling heavy percussion · soaring tragic violin / guitar lead ·
choir.

- **Positive:** `High-intensity gothic symphonic metal boss theme, 163 BPM, G minor. Virtuosic baroque pipe organ and harpsichord runs battling heavy drums, a soaring tragic violin lead with overdriven guitar, and an ominous choir. Instrumental, seamless loop, modern dark production, 88 seconds.`
- **Negative:** `cheerful anime opening, pop rock, chiptune, clean ballad, lyrics, fade-out`

**`bgm_battle_4`** — sonic profile: apocalyptic, multi-phase gothic climax — full dark orchestra,
massive cathedral organ, roaring choir, industrial percussion, weaving the earlier motifs
(including the Sinistral theme) into an overwhelming finale. Two phases (bars 1–16 driving,
17–32 overwhelming) that still loop cleanly.

- **Positive:** `Apocalyptic final boss theme, 170 BPM, C minor, multi-phase gothic climax. Full dark orchestra, massive cathedral organ, roaring choir and industrial percussion, weaving earlier heroic and villain motifs into an overwhelming finale. Instrumental, seamless loop, modern dark production, 96 seconds.`
- **Negative:** `cheerful, pop, chiptune, clean piano only, lyrics, vocals, fade-out`

**`bgm_victory_bed`** — sonic profile: the brooding, loopable 12-second bed from `Jingle_Battle_Victory`
(§12.6), stretched to a 24 s loop for the reward tally. Layers: dark string bed · soft
war-drum pulse · low horn swell · **no lead melody** so `level_up` and the reward sfx cut through.

- **Positive:** `Brooding dark victory aftermath bed, 100 BPM, D minor, calm but grim. A low dark string bed, a soft war-drum pulse and a low horn swell, no lead melody, sitting low so reward sounds cut through. Instrumental, seamless loop, modern dark production, 24 seconds.`
- **Negative:** `triumphant fanfare, brass melody hook, cheerful, pop drums, chiptune, vocals, fade-out`

### 12.5 BGM delivery rules, totals, checklist

| What | Rule |
|---|---|
| Folder | `assets/audio/bgm/` (one flat folder; the M4 long jingles use the sibling `assets/audio/jingle/` — §12.6) |
| File name | `<key>.ogg` — exactly the track key above (`bgm_overworld.ogg` … `bgm_victory_bed.ogg`) |
| Format | stereo Ogg Vorbis 128–160 kbps, 44.1 kHz |
| Length | 60–105 s per loop (`bgm_victory_bed` 24 s); 1.0–1.8 MB per track |
| Loop | **seamless** — the last sample joins the first, no fade-out, no silence tail; play it twice in a row and listen at the join |
| Loudness | **−14 … −16 LUFS**, true peak ≤ −1 dBFS (§13.2) |
| Mix room | keep 200–800 Hz controlled so combat foley (combat bus) and jingles cut through the BGM bus |
| Reverb | the track's own mix reverb is fine (unlike the dry SFX) — just keep the tail inside the loop |
| Playback (planned) | `src/engine/music.js` (E19 S2): `<audio>`-element player (file://-safe), crossfade, `musicVolume` / `musicEnabled` in `sinistral.settings.v1`, `Sfx.duckBgm()` on every jingle-bus sound — the key names above are its `TRACKS` map |

| Music round | Tracks | Files (`assets/audio/bgm/`) |
|---|---|---|
| M1 exploration & safe zones | 3 | 3 |
| M2 dungeons & tension | 2 | 2 |
| M3 combat & aftermath | 5 | 5 |
| **Total** | **10 tracks** | **10 files** |

**BGM per-file checklist (tick before a track counts as delivered):**

- [ ] in `assets/audio/bgm/` as `<key>.ogg` — the exact track key from the sheet
- [ ] a **seamless loop** — no fade-out, no gap at the join (listen to two plays back to back)
- [ ] loop length inside the sheet's row (60–105 s; `bgm_victory_bed` 24 s)
- [ ] stereo, Ogg Vorbis 128–160 kbps 44.1 kHz, **−14 … −16 LUFS**, true peak ≤ −1 dBFS
- [ ] low-mids (200–800 Hz) controlled — the combat foley and jingles must still cut through
- [ ] tempo / key / mood match the sheet row and stay inside the §13.4 band

**Long-form micro-jingles:** the nine 3–25 s event cues (`Jingle_Puzzle_Solved`, `Jingle_Item_Standard`,
`Jingle_Item_Key_Relic`, `Jingle_Item_Skill_Ritual`, `Jingle_Companion_Evolution`,
`Jingle_Party_Recruit`, `Jingle_Sanctuary_Rest`, `Jingle_Dread_Shock`, `Jingle_Battle_Victory`) have
their own sheet — **§12.6 (M4, planned)**.

### 12.6 ROUND M4 — LONG-FORM MICRO-JINGLES (planned, `assets/audio/jingle/`)

The nine **3–25 s one-shot musical stingers** from the brief (**§13.3**). A melody, a harmony and a
real ending are wanted here — unlike the dry foley these ARE music, so a musical mix (reverb, stereo
space) is fine. Every key is **planned** (the E19 S2 `music.js` defines them): nothing plays
`assets/audio/jingle/` yet, and they are **not** in the 69, not in §1 and not in smoke G4 — the same
planned convention as `achievement` (§0.3) and the BGM loops (§12).

**Round negatives (all M4 prompts):** `cheerful major fanfare, upbeat pop, 16-bit chiptune, lo-fi,
pop drums, electric guitar solo, lyrics, vocals, fade-out, long silence tail, hard cut, clipping,
copyright theme, bright toy percussion`

| Cue | Key · file | Length | Where it plays |
|---|---|---|---|
| `Jingle_Puzzle_Solved` | `jingle_puzzle_solved.ogg` | 3–4 s | a crypt puzzle solved, a passage unsealed |
| `Jingle_Item_Standard` | `jingle_item_standard.ogg` | 4–5 s | standard loot, consumables, common weapons |
| `Jingle_Item_Key_Relic` | `jingle_item_key_relic.ogg` | 6 s | cursed artifacts, key quest relics, major progression items |
| `Jingle_Item_Skill_Ritual` | `jingle_item_skill_ritual.ogg` | 5–6 s | learning dark arts, blood magic, weapon techniques |
| `Jingle_Companion_Evolution` | `jingle_companion_evolution.ogg` | 10–14 s | a companion mutation / dark transformation |
| `Jingle_Party_Recruit` | `jingle_party_recruit.ogg` | 7 s | a new survivor / hunter joining the party |
| `Jingle_Sanctuary_Rest` | `jingle_sanctuary_rest.ogg` | 7–8 s | resting at a sanctuary, campfire or safe haven |
| `Jingle_Dread_Shock` | `jingle_dread_shock.ogg` | 3–4 s | ambush reveal, gruesome discovery, betrayal beat |
| `Jingle_Battle_Victory` | `jingle_battle_victory.ogg` | 18–24 s | battle won — cadence → fanfare → spoils bed |

**M4 delivery rules:**

| What | Rule |
|---|---|
| Folder | `assets/audio/jingle/` (one flat folder, sibling of `assets/audio/bgm/`) |
| File name | `<key>.ogg` — exactly the lowercase key in the table above (`jingle_puzzle_solved.ogg` … `jingle_battle_victory.ogg`) |
| Format | stereo Ogg Vorbis 128 kbps, 44.1 kHz (§13.2) |
| Length | the table row, ±10 %; 50–350 KB per cue |
| Ending | a **real musical ending** — the last chord rings out and decays inside the file (no hard cut, no dead air past the ring; the BGM returns under the jingle) |
| Loudness | **−9 … −11 LUFS**, true peak ≤ −1 dBFS (§13.2) — the jingle bus ducks the BGM 40 ms attack / 300 ms release (§13.2) |
| Bus | `jingle` (28 % crypt-hall send) — one file per key, **no** `_v1…_v3` set |
| Music pair | `jingle_battle_victory`'s 12 s spoils bed is the same bed as `bgm_victory_bed` (§12.4, stretched to a 24 s loop) — 100 BPM, D minor, no lead melody |

**`jingle_puzzle_solved`** — *Puzzle Solved* (3–4 s) — sonic profile: ominous yet rewarding: the seal
gives way, it does not celebrate. Layers: ascending harpsichord arpeggio (eighth-note run rising into
a rolled chord) · tubular bells doubling the top notes · low cello sustain · natural ring-out.

- **Positive:** `Ominous yet rewarding gothic puzzle-solved jingle, D minor add9: an ascending harpsichord arpeggio rising into a rolled minor-add9 chord, tubular bells doubling the top notes and a low cello sustain underneath. Dark baroque, instrumental, modern dark production, one-shot stinger with a natural ringing ending, 3.5 seconds.`
- **Negative:** `cheerful victory fanfare, bright major chord, sparkle magic, chiptune, pop drums, vocals, fade-out, long silence`

**`jingle_item_standard`** — *Item* (4–5 s) — sonic profile: crisp dark baroque, matter-of-fact — a
routine find heard hundreds of times, so it stays short and never gets annoying. Layers: 4-note
harpsichord motif · muted brass answer · plucked cello bass.

- **Positive:** `Crisp dark baroque four-note loot motif, harpsichord with muted brass and plucked cello bass, minor key, quick and matter-of-fact. Dark gothic fantasy, instrumental, modern dark production, one-shot stinger with a natural ending, 4 seconds.`
- **Negative:** `cheerful bright chime, jingle bells, magic sparkle, chiptune, pop drums, vocals, fade-out`

**`jingle_item_key_relic`** — *Scenario Item* (6 s) — sonic profile: dramatic, weighty, important.
Layers: pipe organ + low brass swell · one tolling cathedral bell · deep timpani strike.

- **Positive:** `Dramatic dark gothic relic jingle: a swelling pipe organ and low brass chord, a single tolling cathedral bell and a deep timpani strike, ominous and important. Dark gothic fantasy, instrumental, modern dark production, one-shot stinger with a natural ringing ending, 6 seconds.`
- **Negative:** `cheerful bright orchestra, ascending harp glissando magic sparkle, chiptune, pop drums, vocals, fade-out`

**`jingle_item_skill_ritual`** — *Skill Item* (5–6 s) — sonic profile: eerie, arcane, shimmering.
Layers: bowed glass + high tremolo strings · dark whisper-style choir swell · single celesta chime.

- **Positive:** `Eerie shimmering gothic jingle: bowed glass and high tremolo strings with a dark whispering choir swell and a single celesta chime, arcane and mysterious. Instrumental, modern dark production, one-shot stinger with a natural ending, 5.5 seconds.`
- **Negative:** `bright sparkle magic, fairy twinkle, cheerful major key, chiptune, pop drums, vocals, fade-out`

**`jingle_companion_evolution`** — *Growth! / Mutation* (10–14 s) — sonic profile: visceral, rising,
then the release. Layers: rising dark synth pulse · heartbeat percussion · ascending dissonant
strings → climax on a powerful pipe-organ + low brass chord.

- **Positive:** `Visceral gothic transformation jingle: a rising dark synth pulse and heartbeat-like percussion under ascending dissonant strings that climax and resolve into a powerful pipe organ and low brass chord. Instrumental, modern dark production, one-shot stinger with a natural ending, 12 seconds.`
- **Negative:** `cheerful ascending happy fanfare, anime transformation, chiptune, pop drums, vocals, fade-out`

**`jingle_party_recruit`** — *Comrade* (7 s) — sonic profile: somber, noble — grim resolve, never a
celebration. Layers: low strings (cello / double bass) · solo French horn oath motif · soft
war-drum accent.

- **Positive:** `Somber noble oath motif for a newly recruited companion: low strings and a solo French horn playing a slow grim four-bar melody, solemn and resolved, not cheerful. Instrumental, modern dark production, one-shot stinger with a natural ending, 7 seconds.`
- **Negative:** `cheerful celebratory fanfare, heroic major brass march, chiptune, pop drums, vocals, fade-out`

**`jingle_sanctuary_rest`** — *Light Slumber* (7–8 s) — sonic profile: melancholic, warm, weary — a
safe place, not a happy one. Layers: solo cello melody · soft music-box / harp lullaby figure ·
airy decay "into embers".

- **Positive:** `Melancholic safe-haven lullaby: a solo cello melody over a soft music-box and harp figure, slow and weary, gently decaying like fading embers. Instrumental, modern dark production, one-shot stinger with a natural ending, 8 seconds.`
- **Negative:** `cheerful lullaby, bright music box tune, church hymn, chiptune, pop drums, vocals, fade-out`

**`jingle_dread_shock`** — *Shock* (3–4 s) — sonic profile: a sudden terrifying stab that never
resolves. Layers: sharp dissonant high-string screech (psycho staccato stabs) · deep sub-bass drop.

- **Positive:** `Terrifying shock stinger: a sharp dissonant high string screech in staccato stabs over a deep sub-bass drop, abrupt and unsettling. Instrumental, modern dark production, one-shot stinger, 3.5 seconds.`
- **Negative:** `bright orchestral jump scare with choir, anime shock sound, comedic slide whistle, chiptune, pop drums, vocals, fade-out`

**`jingle_battle_victory`** — *Triumph* (18–24 s) — sonic profile: grim, victorious, then brooding —
three parts in one file. Layers: (1) heavy war-drum cadence, ~2 s · (2) gothic brass + pipe-organ
fanfare, ~6 s · (3) loopable 12 s dark string / soft war-percussion spoils bed with **no lead melody**
(the same bed as `bgm_victory_bed` §12.4 — 100 BPM, D minor).

- **Positive:** `Grim gothic victory theme, 20 seconds: a heavy war-drum cadence leading into a six-second dark brass and pipe-organ fanfare, then resolving into a brooding twelve-second bed of low strings and soft war percussion with no lead melody. Instrumental, modern dark production, ends on a clean sustained chord.`
- **Negative:** `cheerful triumphant fanfare, bright major brass march, chiptune, pop drums, electric guitar solo, vocals, fade-out, silence`

| Music round | Cues | Files (`assets/audio/jingle/`) |
|---|---|---|
| M4 long-form micro-jingles (planned) | 9 | 9 |

**M4 per-file checklist (tick before a cue counts as delivered):**

- [ ] in `assets/audio/jingle/` as `<key>.ogg` — the exact lowercase key from the table
- [ ] length inside the table row (±10 %), 50–350 KB
- [ ] a real musical ending: the last chord rings out, no hard cut, no dead air after it
- [ ] stereo, Ogg Vorbis 128 kbps 44.1 kHz, **−9 … −11 LUFS**, true peak ≤ −1 dBFS
- [ ] one-shot — **never** looped (only the 12 s tail of `jingle_battle_victory` doubles as `bgm_victory_bed`)
- [ ] no `_v1…_v3` variants (variants are a foley rule — §0.3)

### 12.7 ROUND M5 — PLANNED EXTRA BGM LOOPS (`planned`, `assets/audio/bgm/`)

**Planned:** ten more loops (the source list says "8 additional" but actually lists **10**) expanding biome, day/night and menu coverage on top of the 10 core tracks in §12.2–§12.4. They are **not** in the §12.5 count of 10 tracks, not in the 69, and are not `TRACKS` keys until `src/engine/music.js` ships (E19 S2). The **loop rule (§12 preamble) and the delivery rules in §12.5 apply**: seamless, stereo, −14 … −16 LUFS, true peak ≤ −1 dBFS.

| Key (planned) | File | Loop | Tempo | Key / mode | Where it plays |
|---|---|---|---|---|---|
| `bgm_sheol_deep` | `bgm_sheol_deep.ogg` | 96 s | 76 BPM | C# minor | Sheol Circles 7–9 (*Hollow Choir* / *The Long Descent*) — near-silent woodcut depth |
| `bgm_sheol_upper` | `bgm_sheol_upper.ogg` | 96 s | 86 BPM | E minor | Sheol Circles 1–6 (*The Threshold* / *Cistern of Echoes* / *Hall of Mirrors*) |
| `bgm_foundry` | `bgm_foundry.ogg` | 84 s | 112 BPM | F minor | *The Ashbound Foundry* and late quarry sectors |
| `bgm_title` | `bgm_title.ogg` | 80 s | 82 BPM | D minor | boot / Continue / New Game (*The Brass Lamp in the Dark*) |
| `bgm_town_night` | `bgm_town_night.ogg` | 90 s | 78 BPM | A minor | Elcid Village after curfew (`E34` day/night cycle) |
| `bgm_selva_oscura` | `bgm_selva_oscura.ogg` | 92 s | 94 BPM | F# minor | Whispering Woods / *The Wildgrove Sanctuary* |
| `bgm_highland_pass` | `bgm_highland_pass.ogg` | 88 s | 102 BPM | B minor | Highland Pass (*Purgatory Ridge*) |
| `bgm_misty_pier` | `bgm_misty_pier.ogg` | 84 s | 74 BPM (3/4) | G minor | Old Jonah's Misty Pier, boathouse, idle fishing |
| `bgm_chapel_choir` | `bgm_chapel_choir.ogg` | 88 s | 80 BPM | C minor | *The Covenant Chapel* — Crystal Chimes and Cassia's hymns |
| `bgm_idle_hearth` | `bgm_idle_hearth.ogg` | 80 s | 84 BPM | D dorian | Elcid Inn rest, Campfire Rations, idle gathering / crafting |

**`bgm_sheol_deep`** — sonic profile: near-silent oppressive woodcut depth atmosphere for Circles 7–9, leaving huge negative space.

- **Positive:** `Oppressive minimalist dark gothic dungeon ambience, 76 BPM, C-sharp minor, stark and hollow. Sub-bass bow scrapes on double bass, distant slow cathedral iron bell resonance and sparse lonely cello drone with wide silent space. Instrumental, seamless loop, modern dark production, 96 seconds.`
- **Negative:** `upbeat drums, heroic strings, cheerful melody, chiptune, vocals, lyrics, fade-out`

**`bgm_sheol_upper`** — sonic profile: dusty echoing underworld descent for Sheol Circles 1–6.

- **Positive:** `Dusty echoing subterranean descent theme, 86 BPM, E minor, hollow and dread-filled. Sparse prepared piano bass notes, soft echoing chamber percussion, tense muted string harmonics and eerie bowed glass. Instrumental, seamless loop, modern dark production, 96 seconds.`
- **Negative:** `action synthwave, heroic dungeon march, upbeat chiptune, rock guitar, vocals, fade-out`

**`bgm_foundry`** — sonic profile: grinding industrial weaponcraft for *The Ashbound Foundry* and the late quarry sectors.

- **Positive:** `Grim industrial gothic workshop theme, 112 BPM, F minor, metallic and relentless. Rhythmic heavy anvil clangs, churning low bellows bass pulse, tense muted cello ostinato and cold brass swells. Instrumental, seamless loop, modern dark production, 84 seconds.`
- **Negative:** `cheerful tavern lute, pop drums, sci-fi synthwave, chiptune, vocals, lyrics, fade-out`

**`bgm_title`** — sonic profile: cold, solitary, solemn opening (*The Brass Lamp in the Dark*) for the boot / Continue / New Game prompts.

- **Positive:** `Solemn dark gothic fantasy title theme, 82 BPM, D minor, cold and fragile. Lonely solo cello melody over sparse muted harpsichord chords, faint distant wind whistle and soft pipe organ sustain underneath. Instrumental, seamless loop, modern dark production, 80 seconds.`
- **Negative:** `epic trailer brass blast, cheerful adventure, pop drums, chiptune, vocals, lyrics, fade-out`

**`bgm_town_night`** — sonic profile: hushed curfew variant of Elcid Village after sundown (`E34`) when the brass lamps carry the town alone.

- **Positive:** `Hushed curfew gothic village night theme, 78 BPM, A minor, bleak and tense. Slow sparse fingerpicked acoustic lute, low muted viola drone, occasional soft night watchman wooden clapper and very faint wind. Instrumental, seamless loop, modern dark production, 90 seconds.`
- **Negative:** `happy tavern folk, bright harp, lullaby chimes, pop beat, chiptune, vocals, fade-out`

**`bgm_selva_oscura`** — sonic profile: damp ancient forest tension for Whispering Woods (*Selva Oscura*) and *The Wildgrove Sanctuary*.

- **Positive:** `Eerie dark woodland gothic theme, 94 BPM, F-sharp minor, damp and watchful. Hollow wooden flute sighs over plucked dark harp ostinato, muted low contrabass swells and subtle dry twig percussion. Instrumental, seamless loop, modern dark production, 92 seconds.`
- **Negative:** `cheerful elven forest, bright pan flute jig, fantasy tavern, chiptune, vocals, fade-out`

**`bgm_highland_pass`** — sonic profile: freezing mountain exposure for Highland Pass (*Purgatory Ridge*).

- **Positive:** `Bleak frostbitten mountain pass theme, 102 BPM, B minor, cold and relentless. Brittle high tremolo strings, icy bowed metal shimmer, stark low French horn calls and a slow cold highland wind pad. Instrumental, seamless loop, modern dark production, 88 seconds.`
- **Negative:** `warm heroic fanfare, triumphant marching band, cheerful celtic, chiptune, vocals, fade-out`

**`bgm_misty_pier`** — sonic profile: cold river fog and gallows calm for Old Jonah's Misty Pier, boathouse and idle fishing sessions.

- **Positive:** `Melancholic misty river pier theme, 74 BPM, three-four time, G minor, cold and swaying. Slow solo accordion and bowed cello in a weary river waltz over soft deep water swell and distant wooden rope creaks. Instrumental, seamless loop, modern dark production, 84 seconds.`
- **Negative:** `upbeat pirate shanty, jolly sea song, bright marimba, pop drums, chiptune, vocals, fade-out`

**`bgm_chapel_choir`** — sonic profile: cold liturgical control for *The Covenant Chapel*, where Crystal Chimes and Cassia's hymns mask her soul-engineering ledgers.

- **Positive:** `Cold austere gothic chapel theme, 80 BPM, C minor, sacred yet unsettling. Resonant cathedral pipe organ chords, distant ghostly wordless choir pad and slow metallic crystal tuning-fork chimes. Instrumental, seamless loop, modern dark production, 88 seconds.`
- **Negative:** `uplifting Sunday church hymn, joyful gospel choir, bright bells, chiptune, lyrics, fade-out`

**`bgm_idle_hearth`** — sonic profile: weary quiet respite for Elcid Inn resting, Campfire Rations (`GENERAL_BIBLE` §5.8), and idle gathering / crafting station management.

- **Positive:** `Weary candlelit hearth respite theme, 84 BPM, D dorian, understated and bittersweet. Warm muted acoustic guitar arpeggios, slow lonely oboe phrase and gentle low cello warmth without percussion. Instrumental, seamless loop, modern dark production, 80 seconds.`
- **Negative:** `cheerful cozy tavern, bright music box, loud drums, pop melody, chiptune, vocals, fade-out`

### 12.8 PLANNED MODERN-ORCHESTRAL BGM SCENE MAP (Part 7 inbox, `[APPROVED]` — outside the 10 live loops)

**Musical direction:** strong, memorable, **melody-forward classic JRPG compositions** inspired by *Yasunori Shiono*'s *Lufia II* structural and melodic writing, arranged in **warm modern orchestral studio quality** — solo oboe, French horn, wooden flute, solo violin / cello, concert harp, nylon acoustic guitar, symphonic strings, timpani. **No** sharp bit-like, chiptune or harsh retro synth textures; **strictly instrumental** (no singing or choir vocals). Every track is an **original composition** inspired by mood and structure only — never include copyrighted *Lufia II* rips in game builds. Generated with **ACE-Step 1.5 Turbo** (§0.9: steps=8, cfg=1.0, omit lyrics, 48 kHz stereo). **Planned** — no `sfx.js` / `music.js` key yet, so not in §1 and not in the totals.

| Key | Scene | *Lufia II* mood reference | Tempo | Direction |
|---|---|---|---|---|
| `bgm_overworld` | World Map / Overworld | "The Earth" | ~118 BPM | Heroic bittersweet solo oboe + French horn lead, harp & nylon guitar arpeggios, symphonic strings, melodic walking bass, natural orchestral snare + marching percussion. |
| `bgm_town` | Elcid Village | "204. The Lost World" (Narvick) | ~72 BPM | Solemn adagio — echoing celesta chimes and tubular bells, lonely wooden flute + oboe melody, spacious sustained chamber strings, sparse slow heartbeat timpani pulse, isolated mystical calm with quiet foreboding. |
| `bgm_dungeon_deep` | Late endgame dungeon floors | "The Savior of Those on Earth" | ~78 BPM | Solemn heartbeat timpani / contrabass pulse, soaring weeping heroic French horn + solo violin lead, shimmering harp arpeggios, sweeping tragic strings. |
| `bgm_boss_endgame` | Endgame final boss | "Final Battle" | ~152 BPM | Fierce dramatic brass, solo violin + dark pipe organ melody, relentless staccato string ostinato, thunderous timpani and battle percussion. |
| `bgm_lore_encounter` | Major lore figure / antagonist reveal | "Theme of Daos" | ~128 BPM | Commanding sharp flute, oboe + dark brass motif, booming ritualistic tubular bells and heavy timpani, urgent driving low string ostinato. |
| `bgm_sidequest_comedy` | Humorous / eccentric side stories (§1 tone pillar) | "The Greatest Thieves in the World" | ~126 BPM | Bouncy staccato brass + playful bassoon / clarinet melody, sneaky pizzicato strings, upright bass walk, snappy light snare and woodblock clicks. |
| `bgm_serious_enemy` | Confronting a serious enemy | "Shudder" | ~92 BPM | Asymmetrical 7/4 halting rhythm, minimalist creeping psychological dread, heavy uneven low contrabass + timpani stabs, stark chilling solo oboe and muted violin motif, sharp shivering high string accents, warm modern orchestral studio mix. |
| `bgm_theme_halvard` | Halvard personal theme | "The Strongest Man" (Dekar's Theme) | ~134 BPM | Upbeat bombastic heroic yet tongue-in-cheek orchestral brass fanfare, proud sweeping symphonic strings, brisk military marching snare + timpani, theatrical tubular bell accents, warm modern orchestral studio mix. |
| `bgm_tower_babel` | Babel's Spine / Seal Watchtower dungeon (`GENERAL_BIBLE` §3.7) | "Watchtowers of the Seal" | ~124 BPM | Brisk heroic yet solemn marching tempo, driving rhythmic string ostinato, soaring grand brass and woodwind lead melody, resonant timpani fifths + crisp marching orchestral snare, monumental ancient-duty dungeon scale, warm modern orchestral studio mix. |
| `bgm_boss_sinistral` | Endgame Sinistral / climax boss battle | "Battle 3" (Sinistral Battle Theme) | ~156 BPM | High-force modern symphonic rock and orchestral fusion — roaring soaring brass, virtuoso lead violin + punchy modern electric guitar melody, relentless fast string and harpsichord arpeggios, driving aggressive bassline, pounding full-force drums and orchestral timpani, apocalyptic urgency and heroic defiance, clean modern studio production. |

---

## 13. DESIGN BRIEF & MIX ARCHITECTURE (merged from `AUDIO_SPEC.md`)

Structural Inspiration: *Lufia II: Rise of the Sinistrals* (Melodic Pacing & Cues)
Sonic & Thematic Palette: Dark Gothic, Visceral, Gritty & Gory (Modern Production)

### 13.1 Core Philosophy

- **Structural DNA Meets Dark Gothic Tone:** Retain *Lufia II*'s memorable melodic hooks, escalating combat tiers, and distinct musical micro-jingles for gameplay state changes, transformed into a dark, gothic, visceral experience.
- **Modernized Dark Hybrid Production:** Do NOT use 16-bit lo-fi or bright, cheerful synth tones. Use brooding gothic instrumentation: pipe organs, harpsichords, dark cello/double-bass ensembles, haunting choirs, distorted low-end synths, and heavy industrial/war percussion.
- **Visceral Combat & Foley:** Combat audio must feel heavy, sharp, and consequential (razor-sharp steel ring + wet tear for blades; bone-crunching low thud for blunt weapons).
- **Frequency Separation:** Keep BGM low-mid frequencies controlled so sharp metallic transients, visceral impacts, and dark melodic cues cut cleanly through the mix.

### 13.2 Technical Budget, Formats & Mixing Rules

- **File Formats & Targets (Keep Total Audio Package ~15–25 MB):**
  - **BGM Loops (60–105s, ~1.0–1.8 MB/track):** Ogg Vorbis (`.ogg`) at 128–160 kbps (44.1 kHz, Stereo) with seamless loop markers (no MP3 silence gaps).
  - **Micro-Jingles (3–25s, 50–350 KB/cue):** Ogg Vorbis (`.ogg`) at 128 kbps (44.1 kHz, Stereo).
  - **Combat Foley & UI SFX (< 2s, 15–75 KB/sound):** Mono Ogg Vorbis (`.ogg`) at 96–112 kbps, or 16-bit / 44.1 kHz Mono WAV for crisp steel/gore transients.
- **Dynamic Mixing & Anti-Fatigue:**
  - Route audio through `Master -> [BGM Bus], [Jingle Bus], [Combat Foley Bus], [UI Bus]`.
  - **BGM Ducking:** Duck BGM by `-6 dB` to `-10 dB` (40 ms attack, 300 ms release) when Micro-Jingles trigger, plus `-2` to `-3 dB` sidechain ducking on heavy combat impacts.
  - **Loudness:** BGM at `-14` to `-16 LUFS`; Combat Foley & Micro-Jingles at `-9` to `-11 LUFS`.
  - **Variation:** 3–4 variations per weapon swing/impact with `+/- 4%` pitch and velocity randomization.

### 13.3 Long-Form Micro-Jingles (3–25s, Non-Foley Reference — prompts in §12.6)

| Cue | Length | Musical Direction & Purpose |
|---|---|---|
| `Jingle_Puzzle_Solved` | 3–4s | Ominous ascending arpeggio on harpsichord + tubular bells, minor-add9 resolution (unsealing passages). |
| `Jingle_Item_Standard` | 4–5s | Dark baroque 4-note motif on harpsichord, muted brass, plucked cello (standard loot). |
| `Jingle_Item_Key_Relic` | 6s | Dramatic pipe organ + low brass swell with cathedral bell and timpani strike (cursed artifacts / key relics). |
| `Jingle_Item_Skill_Ritual` | 5–6s | Shimmering bowed glass/strings layered with dark choir swell and celesta chime (learning dark arts/techniques). |
| `Jingle_Companion_Evolution` | 10–14s | Rising dark synth pulse, heartbeat percussion, dissonant strings resolving in organ/brass (companion mutation). |
| `Jingle_Party_Recruit` | 7s | Somber, noble low-string and French horn oath motif (new survivor/hunter joining). |
| `Jingle_Sanctuary_Rest` | 7–8s | Melancholic solo cello and soft music-box/harp lullaby fading into embers (inn/sanctuary rest). |
| `Jingle_Dread_Shock` | 3–4s | Sharp dissonant string screech paired with a deep sub-bass drop (ambushes, betrayals, gruesome reveals). |
| `Jingle_Battle_Victory` | 18–24s | Heavy war-drum cadence -> 6s gothic brass/organ fanfare -> loopable 12s dark string/percussion spoils bed. |

The per-cue sheets with layers, sonic profile and the paste-ready **positive + negative prompts**
live in **§12.6** (M4).

### 13.4 BGM pacing bands (the brief §6, as carried into §12)

| # | Zone / state | Reference | Tempo band | Instrumentation | Track |
|---|---|---|---|---|---|
| 1 | Overworld / Cursed Lands | "The Earth" | 112–120 BPM | driving cello ostinato, heroic yet tragic French horns, heavy war snare, atmospheric wind / choir pads | `bgm_overworld` (116) |
| 2 | Towns, Keeps & Sanctuaries | "Town" / "Village" | 85–100 BPM | classical guitar / lute, melancholic solo violin or oboe, soft harpsichord, sparse subtle percussion | `bgm_town` (92) |
| 3 | Tavern / Underground Den | "Forfeit Island Casino" | 120–130 BPM | scratchy fiddle, detuned upright piano, stomping boots, booming upright bass | `bgm_tavern` (126) |
| 4 | Catacombs, Sewers & Crypts | "Cave" / "Labyrinth" | 80–95 BPM | deep sub-bass drones, echoing metallic hits, eerie bowed contrabass, sparse haunting bell motifs | `bgm_dungeon` (88) |
| 5 | Cathedrals, Towers & Fortresses | "Tower" / "The Island in the Void" | 128–138 BPM | pipe organ arpeggios, pounding timpani, dark Latin-style choir, razor-sharp violin runs | `bgm_cathedral` (132) |
| 6 | Tier 1 — Standard Encounter | "Battle #1" | 145–155 BPM | punchy heavy drums, distorted bass, aggressive staccato strings, sharp harpsichord / lead synth riffs | `bgm_battle_1` (150) |
| 7 | Tier 2 — Abomination / Mini-Boss | "Battle #2" | 150–160 BPM | chugging low-tuned guitars / synths, thunderous war drums, growling low brass, tense chromatic string trills | `bgm_battle_2` (155) |
| 8 | Tier 3 — Major Villain / Arc Boss | "Battle #3" (Sinistral theme) | 158–168 BPM | virtuosic baroque pipe organ & harpsichord runs against heavy percussion, soaring tragic violin / guitar lead, choir | `bgm_battle_3` (163) |
| 9 | Tier 4 — Final Eldritch / Lord Boss | "Final Battle" | 165–175 BPM | full dark orchestra, massive cathedral organ, roaring choir, industrial percussion, earlier motifs woven in | `bgm_battle_4` (170) |
| — | Battle won — spoils tally | (new) | 100 BPM | dark string bed, soft war-drum pulse, low horn swell, no lead melody | `bgm_victory_bed` (24 s) |

A new music track stays inside its row's tempo band and names its reference; a track that leaves
the band is a new row in this table first (§0.7).

### 13.5 Implementation checklist (the brief §7, as it stands)

`[x]` = decided in this book / already true in the live synth · `[ ]` = waiting on the files or on
E19 S2.

- [x] **Layer every melee SFX from 3 components** — air whoosh + weapon-material transient + target
  impact (flesh / gore vs armour) → R1–R3 (§2–§4), synthesized per weapon family today.
- [x] **3–4 micro-variations per weapon hit / swing**, ±4 % pitch jitter → the `sfx.js` variation
  engine plus the `_v1…_v3` files of the slashing set (§0.3).
- [x] **Route through `Master → [BGM] [Jingle] [Combat Foley] [UI]`**, with automatic BGM ducking on
  jingles and heavy impacts → the four buses in `src/engine/sfx.js` (§0.2, §13.2).
- [x] **Loudness split written down:** BGM −14 … −16 LUFS; combat foley + micro-jingles −9 … −11 LUFS
  → §0.8, §12.5, §12.6 (applied by the normalise pass when the files are rendered).
- [ ] **BGM loops rendered with clean loop boundaries, no fade-outs** (§12) → `music.js` +
  `assets/audio/bgm/` (E19 S2).
- [ ] **Long micro-jingles rendered** (§12.6) → `assets/audio/jingle/` (after E19 S2 defines the keys).
- [ ] **Sampled playback wired** — a delivered file found under its key replaces the synth
  (§0.1 step 5).

## 14. AUDIO-AS-GAMEPLAY — DIEGETIC SOUNDSCAPE DESIGN (Gemini `G-18`, planned only)

> Source: `docs/IMPROVEMENTS_GEMINI.md` `G-18` (2026-12-18), roadmap **E67**. **Design note only — no keys are claimed here, nothing is added to §1 and nothing changes the 69-file total**; the per-sound sheets are written when E67 is picked up (D153: spec'd, never asked).

### 14.1 Dynamic BGM stems (reads §12's loops)

- The three faction themes bleed **faintly** under a Sheol floor to signal whose salvage, traps and monsters dominate it: **pipe organ = Covenant Choir** · **harpsichord / metallic anvil percussion = Ashbound Foundry** · **low bowed cello / double-bass drone = Wildgrove**.
- Rule: the stem never replaces the floor loop — it is a quiet bed mixed under it (§13.2 rules), changing only at a floor boundary (clean loop points, no fade-out — §12.5).

### 14.2 Uncanny foley tells (the audio twin of E55's outline flicker)

- ~200 ms after the intent sound of a **False Intent** enemy, play a subtle **reversed breath** or a **dry bone-click**.
- **Phased** melee hits run through a **high-pass filter + a hollow reverb tail** — they sound like they happen somewhere else.

### 14.3 Silence as a hazard warning

- On a Sheol floor with an active **Unlit Sentinel** or a **Mimic Vein**, cut the BGM entirely: only footsteps, lantern hiss and distant irregular knocking remain. The silence is the tell — no UI banner.
- Delivery: §14.3 needs **no new files** (it is a mix rule — mute the music bus); §14.1 / §14.2 name their stems / one-shots when E67's sheet is written.

