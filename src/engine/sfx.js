(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E19 S1 — Audio / SFX v2 ("Gothic Resonance"). Zero-dependency WebAudio synthesis, no
  // fetch(): every sound is layered from oscillators + filtered noise and
  // — plus the artist's sampled library (assets/sfx/*.ogg, SFX_BIBLE §0.8), played through
  // plain <audio> elements when the files are there (see "sampled library" below):
  // routed through a four-bus gothic mix with a synthesized crypt-hall reverb. Design brief:
  // docs/SFX_BIBLE.md §13 (merged from the old docs/AUDIO_SPEC.md) -- layered combat foley per
  // weapon class, gothic UI materials, 3-4 variations + ±4 % pitch jitter,
  // master -> ui / combat / jingle / bgm buses, ducking. Per-sound sheets: docs/SFX_BIBLE.md.
  //
  // Everything here is a silent no-op when there is no window / AudioContext / localStorage
  // (the smoke test runs inside a bare vm sandbox). Nothing in this module ever throws.
  //
  // Mute + volume persist under their own key so a save-schema wipe of sinistral.save.v1
  // (SAVE_POLICY "reset-on-schema-change" since v0.7.0) never resets a sound preference.
  //
  // RECIPE SHAPE: { bus: "ui" | "combat" | "jingle", throttle: ms, variants?: 3|4,
  //                layers: [ { k, at, dur, gain, ... } ] }
  // Layer kinds: "whoosh" (bandpass-swept noise) · "metal" (inharmonic partials) ·
  // "thump" (low sine drop) · "burst" (filtered noise) · "tone" (swept oscillator).
  // The E1 names (ui_click, hit_physical, crit, ko, ...) are all still valid keys — the old
  // ones are retargeted to the new layered recipes, so main.js / worldEngine.js / block 9
  // of the smoke test keep working unchanged.

  var STORAGE_KEY = "sinistral.settings.v1";

  // --- mix graph -------------------------------------------------------------
  var BUS_NAMES = ["ui", "combat", "jingle", "bgm"];
  var BUS_LEVEL = { ui: 0.85, combat: 1.0, jingle: 1.0, bgm: 0.8 };   // per-bus gain (bus -> master)
  var BUS_SEND = { ui: 0.10, combat: 0.20, jingle: 0.28, bgm: 0.12 }; // per-bus reverb send

  var VARIANT_COUNT = 4;      // 3-4 variations per recipe, picked at random per play()
  var PITCH_JITTER = 0.04;    // ±4 % pitch randomness (anti-fatigue, spec §2)
  var IMPULSE_SECONDS = 1.8;  // synthesized crypt-hall tail
  var NOISE_SECONDS = 0.75;   // cached white-noise buffer for whooshes / bursts
  var DUCK_ATTACK = 0.04;     // 40 ms duck attack, 300 ms release (spec §2)
  var DUCK_RELEASE = 0.30;

  // Deterministic per-variant offsets: f = pitch, g = level, d = duration.
  // Variant 0 is the authored reference; 1-3 are the "micro-variations".
  var VARIATION = [
    { f: 1.00, g: 1.00, d: 1.00 },
    { f: 0.94, g: 0.88, d: 1.07 },
    { f: 1.00, g: 1.08, d: 0.94 },
    { f: 1.07, g: 0.92, d: 1.03 }
  ];

  // --- weapon awareness ------------------------------------------------------
  // gear id -> weapon family. Same 9 families as src/render/gearLayers.js DESCRIPTORS, but a
  // local table on purpose: sfx.js loads BEFORE gearLayers.js in index.html, so there is no
  // cross-module read and no load-order dependency (glacier_blade is the greatsword family —
  // gearLayers marks it family "sword" + big: true).
  var GEAR_FAMILY = {
    flame_brand: "sword",
    glacier_blade: "greatsword",
    viper_dagger: "dagger",
    storm_staff: "rod",
    hunters_bow: "bow",
    sunlit_spear: "spear",
    alchemist_flask: "censer",
    valkyrie_halberd: "halberd",
    eclipse_katana: "katana",
    wick_cleaver: "sword",
    gate_ditch_heater_shield: "sword",
    ashbound_ledger_blade: "greatsword",
    censer_mace: "censer",
    veil_shearer: "dagger",
    crowned_spire_staff: "rod",
    canopy_snare_spear: "spear",
    rime_reaver_halberd: "halberd",
    blight_yew_recurve: "bow",
    oath_breakers_rapier: "sword",
    wraithwing_recurve: "bow"
  };

  // Family -> acoustic class + pitch/duration scale. cls: "bladed" | "blunt" | "ranged".
  // "default" covers unarmed heroes, monsters and enemies (no palette.gearWeapon).
  var FAMILY_PROFILE = {
    sword:      { cls: "bladed", pitch: 1.00, dur: 1.00 },
    greatsword: { cls: "bladed", pitch: 0.78, dur: 1.28 },
    dagger:     { cls: "bladed", pitch: 1.30, dur: 0.80 },
    katana:     { cls: "bladed", pitch: 1.12, dur: 0.94 },
    spear:      { cls: "bladed", pitch: 1.06, dur: 1.04 },
    halberd:    { cls: "bladed", pitch: 0.86, dur: 1.18 },
    bow:        { cls: "ranged", pitch: 1.00, dur: 1.00 },
    rod:        { cls: "blunt",  pitch: 1.12, dur: 0.92 },
    censer:     { cls: "blunt",  pitch: 0.95, dur: 1.06 },
    "default":  { cls: "blunt",  pitch: 1.00, dur: 1.00 }
  };

  // The recipe table. Every entry is layered; `gain` is the peak of that layer only.
  var RECIPES = {
    // --- COMBAT · BLADED (swords, daggers, greatswords, katanas, polearms) ---
    swing_bladed: {
      bus: "combat", throttle: 45,
      layers: [
        { k: "whoosh", at: 0, dur: 0.26, f0: 2200, f1: 520, q: 1.4, gain: 0.24 },
        { k: "metal", at: 0.06, dur: 0.20, base: 2400, partials: [1, 2.4], gain: 0.05 }
      ]
    },
    hit_flesh_bladed: {
      bus: "combat", throttle: 40,
      layers: [
        { k: "metal", at: 0, dur: 0.14, base: 1900, partials: [1, 2.6, 5.1], gain: 0.10 },
        { k: "burst", at: 0.01, dur: 0.22, hp: 420, lp: 5200, gain: 0.26, attack: 0.25 },
        { k: "thump", at: 0.02, dur: 0.20, f0: 150, f1: 70, gain: 0.22 }
      ]
    },
    hit_armor_bladed: {
      bus: "combat", throttle: 40,
      layers: [
        { k: "metal", at: 0, dur: 0.34, base: 1250, partials: [1, 2.03, 3.9, 6.2], gain: 0.20 },
        { k: "burst", at: 0, dur: 0.10, hp: 3600, gain: 0.18, attack: 0.15 },
        { k: "thump", at: 0.01, dur: 0.16, f0: 170, f1: 90, gain: 0.14 }
      ]
    },

    // --- COMBAT · BLUNT (maces, hammers, staves, claws) ---
    swing_blunt: {
      bus: "combat", throttle: 50,
      layers: [
        { k: "whoosh", at: 0, dur: 0.32, f0: 420, f1: 130, q: 0.9, gain: 0.30 },
        { k: "metal", at: 0.02, dur: 0.12, base: 620, partials: [1, 2.9], gain: 0.05 }
      ]
    },
    hit_flesh_blunt: {
      bus: "combat", throttle: 45,
      layers: [
        { k: "thump", at: 0, dur: 0.38, f0: 145, f1: 58, gain: 0.55 },
        { k: "burst", at: 0.01, dur: 0.26, hp: 200, lp: 2600, gain: 0.24, attack: 0.2 },
        { k: "metal", at: 0.02, dur: 0.10, base: 460, partials: [1, 1.9], gain: 0.08 }
      ]
    },
    hit_armor_blunt: {
      bus: "combat", throttle: 45,
      layers: [
        { k: "thump", at: 0, dur: 0.32, f0: 110, f1: 52, gain: 0.45 },
        { k: "metal", at: 0, dur: 0.30, base: 320, partials: [1, 1.6, 2.7], gain: 0.16 },
        { k: "burst", at: 0.02, dur: 0.12, lp: 1800, gain: 0.14 }
      ]
    },

    // --- COMBAT · RANGED (bow string, shaft thud) ---
    bow_release: {
      bus: "combat", throttle: 60,
      layers: [
        { k: "tone", at: 0, dur: 0.16, wave: "triangle", f0: 420, f1: 150, gain: 0.18 },
        { k: "burst", at: 0.01, dur: 0.08, hp: 2800, gain: 0.16, attack: 0.1 },
        { k: "whoosh", at: 0.05, dur: 0.18, f0: 3000, f1: 1500, q: 2.4, gain: 0.12 }
      ]
    },
    projectile_thud: {
      bus: "combat", throttle: 50,
      layers: [
        { k: "thump", at: 0, dur: 0.22, f0: 160, f1: 78, gain: 0.34 },
        { k: "burst", at: 0, dur: 0.16, hp: 500, lp: 3200, gain: 0.20 },
        { k: "metal", at: 0.04, dur: 0.12, base: 900, partials: [1, 2.2], gain: 0.05 }
      ]
    },

    // --- COMBAT · SIGNATURE MOMENTS ---
    // Critical gore finisher: heavy impact + tearing flesh + sub drop (~0.7 s).
    crit_gore: {
      bus: "combat", throttle: 90, variants: 3,
      layers: [
        { k: "thump", at: 0, dur: 0.60, f0: 120, f1: 38, gain: 0.60 },
        { k: "metal", at: 0.01, dur: 0.40, base: 1500, partials: [1, 2.3, 4.1, 6.8], gain: 0.20 },
        { k: "burst", at: 0.03, dur: 0.52, hp: 260, lp: 4200, gain: 0.28, attack: 0.15 },
        { k: "whoosh", at: 0.12, dur: 0.42, f0: 900, f1: 180, q: 0.8, gain: 0.22 }
      ]
    },
    // Enemy collapse: body thud + dissolving groan + armour clatter (~0.6 s).
    enemy_death: {
      bus: "combat", throttle: 120, variants: 3,
      layers: [
        { k: "thump", at: 0, dur: 0.55, f0: 150, f1: 44, gain: 0.44 },
        { k: "burst", at: 0.04, dur: 0.50, hp: 180, lp: 1800, gain: 0.22, attack: 0.2 },
        { k: "tone", at: 0.05, dur: 0.45, wave: "sawtooth", f0: 190, f1: 62, gain: 0.14 },
        { k: "metal", at: 0.10, dur: 0.30, base: 520, partials: [1, 2.7, 4.4], gain: 0.08 }
      ]
    },

    // --- COMBAT · E1 NAMES (retargeted from the old single-oscillator recipes) ---
    hit_magic: {
      bus: "combat", throttle: 50,
      layers: [
        { k: "tone", at: 0, dur: 0.26, wave: "triangle", f0: 700, f1: 210, gain: 0.20 },
        { k: "whoosh", at: 0, dur: 0.22, f0: 2600, f1: 600, q: 0.9, gain: 0.16 },
        { k: "metal", at: 0.04, dur: 0.30, base: 880, partials: [1, 1.5, 2.4], gain: 0.10 }
      ]
    },
    heal: {
      bus: "combat", throttle: 70,
      layers: [
        { k: "tone", at: 0, dur: 0.34, wave: "sine", f0: 523, f1: 659, gain: 0.14 },
        { k: "tone", at: 0.07, dur: 0.34, wave: "sine", f0: 659, f1: 784, gain: 0.12 },
        { k: "tone", at: 0.14, dur: 0.40, wave: "sine", f0: 784, f1: 1046, gain: 0.11 },
        { k: "metal", at: 0.16, dur: 0.34, base: 1568, partials: [1, 2.0], gain: 0.05 }
      ]
    },
    guard: {
      bus: "combat", throttle: 70,
      layers: [
        { k: "metal", at: 0, dur: 0.26, base: 240, partials: [1, 1.7, 2.9], gain: 0.20 },
        { k: "thump", at: 0, dur: 0.20, f0: 120, f1: 70, gain: 0.26 },
        { k: "burst", at: 0, dur: 0.10, lp: 1400, gain: 0.12 }
      ]
    },
    status_apply: {
      bus: "combat", throttle: 70,
      layers: [
        { k: "tone", at: 0, dur: 0.30, wave: "sawtooth", f0: 440, f1: 190, gain: 0.14 },
        { k: "whoosh", at: 0.02, dur: 0.26, f0: 500, f1: 1500, q: 1.8, gain: 0.12 },
        { k: "burst", at: 0.06, dur: 0.20, hp: 900, lp: 3000, gain: 0.10 }
      ]
    },
    ko: {
      bus: "combat", throttle: 120,
      layers: [
        { k: "tone", at: 0, dur: 0.44, wave: "sawtooth", f0: 300, f1: 52, gain: 0.20 },
        { k: "thump", at: 0.06, dur: 0.40, f0: 110, f1: 40, gain: 0.34 },
        { k: "burst", at: 0.10, dur: 0.28, lp: 1600, gain: 0.12 }
      ]
    },
    catch_throw: {
      bus: "combat", throttle: 70,
      layers: [
        { k: "whoosh", at: 0, dur: 0.22, f0: 600, f1: 2600, q: 2.0, gain: 0.16 },
        { k: "metal", at: 0.04, dur: 0.18, base: 980, partials: [1, 2.6], gain: 0.06 }
      ]
    },
    catch_fail: {
      bus: "combat", throttle: 90,
      layers: [
        { k: "tone", at: 0, dur: 0.24, wave: "square", f0: 300, f1: 150, gain: 0.14 },
        { k: "thump", at: 0.04, dur: 0.22, f0: 120, f1: 60, gain: 0.20 }
      ]
    },

    // --- JINGLE (stingers / fanfares — the bus duckBgm() will silence in E19 S2) ---
    catch_success: {
      bus: "jingle", throttle: 100,
      layers: [
        { k: "tone", at: 0, dur: 0.30, wave: "sine", f0: 659, f1: 659, gain: 0.14 },
        { k: "tone", at: 0.10, dur: 0.30, wave: "sine", f0: 880, f1: 880, gain: 0.13 },
        { k: "tone", at: 0.20, dur: 0.42, wave: "sine", f0: 1319, f1: 1319, gain: 0.12 },
        { k: "metal", at: 0.22, dur: 0.44, base: 1319, partials: [1, 2.0, 3.0], gain: 0.07 }
      ]
    },
    recruit: {
      bus: "jingle", throttle: 100,
      layers: [
        { k: "tone", at: 0, dur: 0.60, wave: "triangle", f0: 220, f1: 220, gain: 0.12 },
        { k: "tone", at: 0, dur: 0.60, wave: "triangle", f0: 330, f1: 330, gain: 0.09 },
        { k: "tone", at: 0.18, dur: 0.60, wave: "triangle", f0: 440, f1: 440, gain: 0.11 },
        { k: "tone", at: 0.36, dur: 0.66, wave: "sine", f0: 587, f1: 587, gain: 0.10 },
        { k: "thump", at: 0, dur: 0.30, f0: 90, f1: 55, gain: 0.18 }
      ]
    },
    level_up: {
      bus: "jingle", throttle: 120,
      layers: [
        { k: "tone", at: 0, dur: 0.30, wave: "sine", f0: 523, f1: 523, gain: 0.13 },
        { k: "tone", at: 0.09, dur: 0.30, wave: "sine", f0: 659, f1: 659, gain: 0.13 },
        { k: "tone", at: 0.18, dur: 0.34, wave: "sine", f0: 784, f1: 784, gain: 0.13 },
        { k: "tone", at: 0.27, dur: 0.56, wave: "sine", f0: 1568, f1: 1568, gain: 0.12 },
        { k: "metal", at: 0.27, dur: 0.56, base: 1046, partials: [1, 2.0, 3.0], gain: 0.08 }
      ]
    },
    encounter: {
      bus: "jingle", throttle: 220,
      layers: [
        { k: "whoosh", at: 0, dur: 0.42, f0: 180, f1: 1900, q: 1.1, gain: 0.24 },
        { k: "tone", at: 0, dur: 0.44, wave: "sawtooth", f0: 110, f1: 330, gain: 0.16 },
        { k: "thump", at: 0.28, dur: 0.30, f0: 130, f1: 50, gain: 0.34 }
      ]
    },
    victory: {
      bus: "jingle", throttle: 240,
      layers: [
        { k: "thump", at: 0, dur: 0.26, f0: 110, f1: 60, gain: 0.26 },
        { k: "tone", at: 0.04, dur: 0.34, wave: "triangle", f0: 262, f1: 262, gain: 0.13 },
        { k: "tone", at: 0.04, dur: 0.34, wave: "triangle", f0: 330, f1: 330, gain: 0.11 },
        { k: "tone", at: 0.18, dur: 0.44, wave: "triangle", f0: 392, f1: 392, gain: 0.13 },
        { k: "tone", at: 0.32, dur: 0.66, wave: "triangle", f0: 523, f1: 523, gain: 0.14 },
        { k: "metal", at: 0.32, dur: 0.60, base: 523, partials: [1, 2.0, 3.0, 4.0], gain: 0.09 }
      ]
    },
    defeat: {
      bus: "jingle", throttle: 260,
      layers: [
        { k: "tone", at: 0, dur: 0.80, wave: "sawtooth", f0: 262, f1: 92, gain: 0.16 },
        { k: "tone", at: 0.05, dur: 0.80, wave: "sine", f0: 196, f1: 62, gain: 0.12 },
        { k: "thump", at: 0.30, dur: 0.60, f0: 110, f1: 36, gain: 0.34 },
        { k: "burst", at: 0.40, dur: 0.44, lp: 900, gain: 0.10 }
      ]
    },

    // --- UI (gothic materials: bone tap, iron latch, stone) ---
    ui_cursor: {
      bus: "ui", throttle: 45,
      layers: [
        { k: "burst", at: 0, dur: 0.045, hp: 1800, lp: 6000, gain: 0.10, attack: 0.1 },
        { k: "metal", at: 0, dur: 0.06, base: 1650, partials: [1, 2.4], gain: 0.05 }
      ]
    },
    ui_click: {   // E1 legacy + main.js global button tick
      bus: "ui", throttle: 45,
      layers: [
        { k: "burst", at: 0, dur: 0.05, hp: 1500, lp: 5000, gain: 0.12, attack: 0.1 },
        { k: "metal", at: 0, dur: 0.10, base: 880, partials: [1, 2.3, 3.6], gain: 0.08 },
        { k: "thump", at: 0, dur: 0.07, f0: 220, f1: 140, gain: 0.10 }
      ]
    },
    ui_confirm: {
      bus: "ui", throttle: 60,
      layers: [
        { k: "metal", at: 0, dur: 0.16, base: 520, partials: [1, 2.1, 3.4], gain: 0.14 },
        { k: "tone", at: 0.02, dur: 0.22, wave: "sine", f0: 392, f1: 392, gain: 0.10 },
        { k: "burst", at: 0, dur: 0.06, hp: 1400, gain: 0.10 }
      ]
    },
    ui_cancel: {
      bus: "ui", throttle: 60,
      layers: [
        { k: "burst", at: 0, dur: 0.14, hp: 300, lp: 1800, gain: 0.16, attack: 0.3 },
        { k: "thump", at: 0.01, dur: 0.12, f0: 160, f1: 100, gain: 0.14 }
      ]
    },
    ui_open: {  // E1 legacy — panel open + worldEngine instance enter/exit
      bus: "ui", throttle: 80,
      layers: [
        { k: "whoosh", at: 0, dur: 0.16, f0: 420, f1: 900, q: 1.2, gain: 0.12 },
        { k: "metal", at: 0.03, dur: 0.22, base: 660, partials: [1, 2.0], gain: 0.08 },
        { k: "tone", at: 0.05, dur: 0.20, wave: "triangle", f0: 440, f1: 660, gain: 0.08 }
      ]
    },
    ui_error: {
      bus: "ui", throttle: 90,
      layers: [
        { k: "thump", at: 0, dur: 0.30, f0: 120, f1: 70, gain: 0.30 },
        { k: "thump", at: 0.13, dur: 0.30, f0: 100, f1: 58, gain: 0.24 },
        { k: "burst", at: 0, dur: 0.08, lp: 1000, gain: 0.10 }
      ]
    },

    // --- WORLD (grid footsteps + gothic dungeon props) ---
    step: {   // E1 legacy — worldEngine._onStepComplete (T0193: 70 ms throttle so jog steps land)
      bus: "ui", throttle: 70,
      layers: [
        { k: "burst", at: 0, dur: 0.06, lp: 1200, gain: 0.09, attack: 0.2 },
        { k: "thump", at: 0, dur: 0.06, f0: 140, f1: 90, gain: 0.08 }
      ]
    },
    stone_push: {
      bus: "ui", throttle: 140,
      layers: [
        { k: "whoosh", at: 0, dur: 0.40, f0: 260, f1: 420, q: 0.7, gain: 0.20 },
        { k: "burst", at: 0, dur: 0.38, hp: 180, lp: 1500, gain: 0.14, attack: 0.4 },
        { k: "thump", at: 0.30, dur: 0.22, f0: 120, f1: 60, gain: 0.28 }
      ]
    },
    mechanism_unlock: {
      bus: "ui", throttle: 140,
      layers: [
        { k: "metal", at: 0, dur: 0.30, base: 700, partials: [1, 1.7, 2.6, 4.2], gain: 0.14 },
        { k: "burst", at: 0.04, dur: 0.22, hp: 1200, lp: 4200, gain: 0.12, attack: 0.25 },
        { k: "thump", at: 0.20, dur: 0.24, f0: 150, f1: 70, gain: 0.26 },
        { k: "metal", at: 0.22, dur: 0.18, base: 420, partials: [1, 2.2], gain: 0.10 }
      ]
    },
    chest_open: {
      bus: "ui", throttle: 140,
      layers: [
        { k: "metal", at: 0, dur: 0.14, base: 1100, partials: [1, 2.4, 4.0], gain: 0.12 },
        { k: "whoosh", at: 0.06, dur: 0.40, f0: 300, f1: 620, q: 0.8, gain: 0.14 },
        { k: "burst", at: 0.10, dur: 0.36, hp: 300, lp: 1400, gain: 0.10, attack: 0.4 },
        { k: "tone", at: 0.30, dur: 0.30, wave: "sine", f0: 330, f1: 262, gain: 0.07 }
      ]
    }
  };

  // E1 keys kept alive as aliases of the new layered recipes (main.js + smoke block 9).
  RECIPES.hit_physical = RECIPES.hit_flesh_blunt;
  RECIPES.crit = RECIPES.crit_gore;

  // --- sampled library (artist-delivered Ogg files · SFX_BIBLE §0.8) -----------
  // assets/sfx/<key>.ogg for single files and <key>_v1..v3.ogg for variant sets — the
  // artist's 69 delivered files. They are played through plain <audio> elements (D29 /
  // D32) — no fetch(), no XHR, no decodeAudioData — so the game still opens straight
  // from file://. A key with no playable file (missing folder, blocked autoplay, a load
  // error) falls back to its synth recipe, so the synth stays the safety net and the
  // headless smoke test stays a silent no-op.
  var FILE_DIR = "assets/sfx/";
  var FILE_JITTER = 0.03;          // ±3 % pitch jitter on top of the delivered takes
  // key -> file count (3 = the _v1.._v3 set, 1 = a single file). 18 sets + 15 singles
  // = 33 live keys / 69 files (docs/SFX_BIBLE.md §0.3 · §1 · §10).
  var CLIP_COUNT = {
    swing_bladed: 3, hit_flesh_bladed: 3, hit_armor_bladed: 3,
    swing_blunt: 3, hit_flesh_blunt: 3, hit_armor_blunt: 3,
    bow_release: 3, projectile_thud: 3,
    crit_gore: 3, enemy_death: 3, ko: 3, catch_throw: 3, catch_fail: 3,
    hit_magic: 3, guard: 3, status_apply: 3, step: 3, stone_push: 3,
    heal: 1, catch_success: 1, recruit: 1, level_up: 1, encounter: 1, victory: 1, defeat: 1,
    ui_cursor: 1, ui_click: 1, ui_confirm: 1, ui_cancel: 1, ui_open: 1, ui_error: 1,
    mechanism_unlock: 1, chest_open: 1
  };
  // The E1 aliases share their target's files (the same pairs as the RECIPES aliases above).
  var CLIP_ALIAS = { hit_physical: "hit_flesh_blunt", crit: "crit_gore" };

  function clipUrls(key) {
    var base = CLIP_ALIAS[key] || key;
    var n = CLIP_COUNT[base];
    if (!n) return [];
    var urls = [];
    for (var i = 1; i <= n; i++) urls.push(FILE_DIR + base + (n > 1 ? "_v" + i : "") + ".ogg");
    return urls;
  }

  // Dev Tools "Test Sound" walks this list so every new family can be auditioned by ear.
  var DEMO_SEQUENCE = [
    { label: "swing bladed", name: "swing_bladed", opts: { pitch: 1.00, durScale: 1.00 } },
    { label: "swing greatsword", name: "swing_bladed", opts: { pitch: 0.78, durScale: 1.28 } },
    { label: "hit flesh bladed", name: "hit_flesh_bladed", opts: {} },
    { label: "hit armor bladed", name: "hit_armor_bladed", opts: {} },
    { label: "hit flesh blunt", name: "hit_flesh_blunt", opts: {} },
    { label: "bow release", name: "bow_release", opts: {} },
    { label: "crit gore", name: "crit_gore", opts: {} },
    { label: "enemy death", name: "enemy_death", opts: {} },
    { label: "ui confirm", name: "ui_confirm", opts: {} },
    { label: "chest open", name: "chest_open", opts: {} }
  ];

  // --- state -----------------------------------------------------------------
  var ctx = null;
  var master = null;
  var buses = null;          // { ui, combat, jingle, bgm } gain nodes
  var convolver = null;      // shared crypt-hall reverb (null when createConvolver is missing)
  var impulseBuffer = null;
  var noiseBuffer = null;
  var lastPlayed = {};       // recipe name -> ms timestamp (throttle)

  var settings = { volume: 0.7, enabled: true };

  function clamp01(v) {
    if (typeof v !== "number" || isNaN(v)) return 0;
    if (v < 0) return 0;
    if (v > 1) return 1;
    return v;
  }

  function storageGet() {
    if (typeof localStorage === "undefined" || !localStorage) return null;
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function storageSet(value) {
    if (typeof localStorage === "undefined" || !localStorage) return false;
    try { localStorage.setItem(STORAGE_KEY, value); return true; } catch (e) { return false; }
  }

  // Boot-time load: a missing key / broken JSON / junk value must never throw.
  function loadSettings() {
    var raw = storageGet();
    if (!raw) return;
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      if (parsed.volume !== undefined) settings.volume = clamp01(parsed.volume);
      if (parsed.enabled !== undefined) settings.enabled = parsed.enabled !== false;
    } catch (e) { /* keep the defaults */ }
  }

  // D67 (E20a): sinistral.settings.v1 is shared with RPG.UI.ViewMode (displayMode) —
  // merge into the stored object instead of replacing it, so a volume change never
  // wipes the display mode (and ViewMode never wipes volume/enabled).
  function saveSettings() {
    var store = {};
    var raw = storageGet();
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") store = parsed;
      } catch (e) { /* start clean */ }
    }
    store.volume = settings.volume;
    store.enabled = settings.enabled !== false;
    storageSet(JSON.stringify(store));
  }

  // B0001 — the live BGM must follow the shared master switch / slider
  // instantly: the top-bar glyph + slider AND the Dev Tools Audio row all
  // write through Sfx.setEnabled/setVolume, so this is the one choke point
  // that pings Music.refresh() (guarded — music.js may not be loaded yet).
  function notifyMusic() {
    var M = RPG.Engine && RPG.Engine.Music;
    if (M && typeof M.refresh === "function") {
      try { M.refresh(); } catch (e) { /* never block a volume change */ }
    }
  }

  // B0001 — a mute silences any one-shot clip element still playing (the
  // pool sets el.volume once at play time); unmute restores the play-time
  // level (playClip re-writes it on the next play anyway).
  function syncClipMute() {
    for (var key in clipPool) {
      var list = clipPool[key];
      if (!list || !list.length) continue;
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        if (!el || el.__dead) continue;
        try {
          if (!settings.enabled) el.volume = 0;
          else if (typeof el.__clipVol === "number") el.volume = el.__clipVol;
        } catch (e) { /* ignore */ }
      }
    }
  }

  function isEnabled() {
    return settings.enabled !== false;
  }

  function setEnabled(flag) {
    settings.enabled = !!flag;
    if (master) {
      try { master.gain.value = settings.enabled ? settings.volume : 0; } catch (e) { /* ignore */ }
    }
    if (settings.enabled) unlock();   // un-muting resumes the context
    syncClipMute();                    // B0001 — silence/restore still-playing one-shot clips
    saveSettings();
    notifyMusic();                     // B0001 — the live BGM follows the master switch instantly
    return settings.enabled;
  }

  function getVolume() {
    return settings.volume;
  }

  function setVolume(value) {
    var vol = Number(value);
    if (!isFinite(vol)) return settings.volume;
    settings.volume = clamp01(vol);
    if (master) {
      try { master.gain.value = settings.enabled ? settings.volume : 0; } catch (e) { /* ignore */ }
    }
    saveSettings();
    notifyMusic();                     // B0001 — the live BGM follows the slider instantly
    return settings.volume;
  }

  // --- boot / mix graph ------------------------------------------------------
  function unlock() {
    if (!isEnabled()) return false;
    warmClips();                     // preload the delivered Ogg library (no-op headless)
    if (!ctx) {
      if (typeof window === "undefined" || (!window.AudioContext && !window.webkitAudioContext)) return false;
      var Ctor = window.AudioContext || window.webkitAudioContext;
      try {
        ctx = new Ctor();
        master = ctx.createGain();
        master.gain.value = settings.volume;
        master.connect(ctx.destination);
        buildGraph();
      } catch (e) {
        ctx = null; master = null; buses = null; convolver = null; impulseBuffer = null; noiseBuffer = null;
        return false;
      }
    }
    try {
      if (ctx.state === "suspended" && typeof ctx.resume === "function") ctx.resume();
    } catch (e2) { /* resume() can reject when the user gesture already expired — harmless */ }
    return true;
  }

  // master <- bus (dry) and master <- convolver <- send <- bus (wet).
  function buildGraph() {
    buses = {};
    var i, name, node, send;
    for (i = 0; i < BUS_NAMES.length; i++) {
      name = BUS_NAMES[i];
      node = ctx.createGain();
      node.gain.value = BUS_LEVEL[name] == null ? 1 : BUS_LEVEL[name];
      node.connect(master);
      buses[name] = node;
    }
    if (typeof ctx.createConvolver !== "function") return;   // dry-only fallback
    var impulse = getImpulse();
    if (!impulse) return;
    convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    convolver.connect(master);
    for (i = 0; i < BUS_NAMES.length; i++) {
      name = BUS_NAMES[i];
      send = ctx.createGain();
      send.gain.value = BUS_SEND[name] == null ? 0.12 : BUS_SEND[name];
      buses[name].connect(send);
      send.connect(convolver);
    }
  }

  // Synthesized crypt-hall impulse: decaying stereo white noise (no asset, no fetch).
  function getImpulse() {
    if (impulseBuffer) return impulseBuffer;
    if (!ctx || typeof ctx.createBuffer !== "function") return null;
    try {
      var len = Math.max(1, Math.floor(ctx.sampleRate * IMPULSE_SECONDS));
      var buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (var ch = 0; ch < 2; ch++) {
        var data = buf.getChannelData(ch);
        for (var i = 0; i < len; i++) {
          var t = i / len;
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * 0.6;
        }
      }
      impulseBuffer = buf;
      return buf;
    } catch (e) {
      return null;
    }
  }

  function getNoiseBuffer() {
    if (noiseBuffer) return noiseBuffer;
    var len = Math.max(1, Math.floor(ctx.sampleRate * NOISE_SECONDS));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buf;
    return buf;
  }

  // Shared ADSR-ish envelope: quick attack to `peak`, exponential decay to silence at `at + dur`.
  function envGain(at, dur, peak, attackFrac) {
    var g = ctx.createGain();
    var attack = Math.max(0.004, Math.min(dur * 0.5, dur * (attackFrac == null ? 0.2 : attackFrac)));
    var top = Math.max(0.0002, peak);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(top, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    return g;
  }

  // --- layer renderers -------------------------------------------------------
  // Every layer is a short-lived voice: source -> (optional filter) -> envelope -> bus.
  function layerWhoosh(layer, at, dur, gain, pitch, bus) {
    var src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer();
    src.loop = true;
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = layer.q || 1.1;
    var f0 = Math.max(40, (layer.f0 || 1200) * pitch);
    var f1 = Math.max(40, (layer.f1 || 380) * pitch);
    try {
      bp.frequency.setValueAtTime(f0, at);
      bp.frequency.exponentialRampToValueAtTime(f1, at + dur);
    } catch (e) { bp.frequency.value = f0; }
    var env = envGain(at, dur, gain, 0.35);
    src.connect(bp); bp.connect(env); env.connect(bus);
    src.start(at); src.stop(at + dur + 0.02);
  }

  // Inharmonic sine partials -> struck iron / biting edge.
  function layerMetal(layer, at, dur, gain, pitch, bus) {
    var base = Math.max(30, (layer.base || 420) * pitch);
    var ratios = layer.partials || [1, 2.76, 5.4];
    for (var i = 0; i < ratios.length; i++) {
      var osc = ctx.createOscillator();
      osc.type = layer.wave || "sine";
      osc.frequency.setValueAtTime(base * ratios[i], at);
      var len = dur * (1 - i * 0.18);
      var env = envGain(at, len, gain / (i + 1), 0.01);
      osc.connect(env); env.connect(bus);
      osc.start(at); osc.stop(at + len + 0.02);
    }
  }

  // Low sine drop -> body weight.
  function layerThump(layer, at, dur, gain, pitch, bus) {
    var osc = ctx.createOscillator();
    osc.type = "sine";
    var f0 = Math.max(20, (layer.f0 || 130) * pitch);
    var f1 = Math.max(20, (layer.f1 || 55) * pitch);
    try {
      osc.frequency.setValueAtTime(f0, at);
      osc.frequency.exponentialRampToValueAtTime(f1, at + dur);
    } catch (e) { osc.frequency.value = f0; }
    var env = envGain(at, dur, gain, 0.05);
    osc.connect(env); env.connect(bus);
    osc.start(at); osc.stop(at + dur + 0.02);
  }

  // Filtered noise burst -> flesh, cloth, dust, grinding stone.
  function layerBurst(layer, at, dur, gain, pitch, bus) {
    var src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer();
    src.loop = true;
    var node = src;
    if (layer.hp) {
      var hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = layer.hp * pitch;
      node.connect(hp);
      node = hp;
    }
    if (layer.lp) {
      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = layer.lp * pitch;
      node.connect(lp);
      node = lp;
    }
    var env = envGain(at, dur, gain, layer.attack);
    node.connect(env); env.connect(bus);
    src.start(at); src.stop(at + dur + 0.02);
  }

  // Swept oscillator -> voice of bells, horns, strings, magic.
  function layerTone(layer, at, dur, gain, pitch, bus) {
    var osc = ctx.createOscillator();
    osc.type = layer.wave || "triangle";
    var f0 = Math.max(20, (layer.f0 || 440) * pitch);
    var f1 = Math.max(20, (layer.f1 || f0) * pitch);
    osc.frequency.setValueAtTime(f0, at);
    if (f1 !== f0) {
      try { osc.frequency.exponentialRampToValueAtTime(f1, at + dur); } catch (e) { /* keep f0 */ }
    }
    var env = envGain(at, dur, gain, 0.02);
    osc.connect(env); env.connect(bus);
    osc.start(at); osc.stop(at + dur + 0.02);
  }

  function renderLayer(layer, t0, pitch, variant, durScale, bus) {
    var at = t0 + (layer.at || 0) * durScale;
    var dur = Math.max(0.02, (layer.dur || 0.15) * durScale);
    var gain = (layer.gain == null ? 0.2 : layer.gain) * variant.g;
    if (layer.k === "whoosh") layerWhoosh(layer, at, dur, gain, pitch, bus);
    else if (layer.k === "metal") layerMetal(layer, at, dur, gain, pitch, bus);
    else if (layer.k === "thump") layerThump(layer, at, dur, gain, pitch, bus);
    else if (layer.k === "burst") layerBurst(layer, at, dur, gain, pitch, bus);
    else if (layer.k === "tone") layerTone(layer, at, dur, gain, pitch, bus);
  }

  // --- play ------------------------------------------------------------------
  // Picks a variation + ±4 % pitch jitter, then stacks every layer of the recipe.
  function renderRecipe(recipe, options) {
    var count = recipe.variants || VARIANT_COUNT;
    var v = Math.floor(Math.random() * count);
    if (v < 0 || v >= VARIATION.length) v = 0;
    var variant = VARIATION[v];
    var pitch = (options.pitch || 1) * variant.f * (1 + (Math.random() * 2 - 1) * PITCH_JITTER);
    var durScale = (options.durScale || 1) * variant.d;
    var bus = buses[recipe.bus] || buses.combat || master;
    var t0 = ctx.currentTime + 0.005;
    var layers = recipe.layers || [];
    for (var i = 0; i < layers.length; i++) {
      renderLayer(layers[i], t0, pitch, variant, durScale, bus);
    }
  }

  // One <audio> element per delivered file, built lazily and kept for the session.
  var clipPool = {};        // key -> [ HTMLAudioElement ] | null (null = no files for this key)
  var clipsWarmed = false;

  function clipCtor() {
    if (typeof document === "undefined" || typeof window === "undefined") return null;
    return window.Audio || null;
  }

  function onClipError() { try { this.__dead = true; } catch (e) { /* ignore */ } }

  function poolFor(key) {
    if (clipPool[key] !== undefined) return clipPool[key];
    var A = clipCtor();
    var urls = clipUrls(key);
    if (!A || !urls.length) { clipPool[key] = null; return null; }
    var list = [];
    for (var i = 0; i < urls.length; i++) {
      var el;
      try { el = new A(urls[i]); } catch (e) { clipPool[key] = null; return null; }
      try { el.preload = "auto"; } catch (e2) { /* auto is the default */ }
      try { el.addEventListener("error", onClipError, false); } catch (e3) { /* ignore */ }
      list.push(el);
    }
    clipPool[key] = list;
    return list;
  }

  // Preloads every delivered file once (the first gesture calls unlock() -> warmClips()).
  function warmClips() {
    if (clipsWarmed) return true;
    if (!clipCtor()) return false;
    clipsWarmed = true;
    for (var key in CLIP_COUNT) {
      if (Object.prototype.hasOwnProperty.call(CLIP_COUNT, key)) poolFor(key);
    }
    return true;
  }

  // Plays one delivered take: a random variation of the set, bus level x master volume,
  // the weapon-family pitch on playbackRate. True when an element took the sound.
  function playClip(key, recipe, options) {
    var list = poolFor(key);
    if (!list || !list.length) return false;
    var live = [];
    for (var i = 0; i < list.length; i++) if (!list[i].__dead) live.push(list[i]);
    if (!live.length) { clipPool[key] = null; return false; }
    var el = live[Math.floor(Math.random() * live.length)];
    var bus = BUS_LEVEL[recipe.bus] == null ? 1 : BUS_LEVEL[recipe.bus];
    var pitch = (options.pitch || 1) * (1 + (Math.random() * 2 - 1) * FILE_JITTER);
    try {
      el.volume = clamp01(settings.volume * bus);
      el.__clipVol = el.volume;        // B0001 — remembered so a mid-clip mute can restore it
      el.playbackRate = Math.max(0.5, Math.min(2, pitch));
      el.currentTime = 0;
    } catch (e) { /* browser defaults are fine */ }
    var p = null;
    try { p = el.play(); } catch (e2) { return false; }
    if (p && typeof p.then === "function") p.then(null, function () { /* autoplay blocked — the next gesture retries */ });
    return true;
  }

  function start(key, recipe, options) {
    if (!isEnabled()) return false;
    var nowMs = Date.now();
    if (recipe.throttle && lastPlayed[key] && (nowMs - lastPlayed[key]) < recipe.throttle) return false;
    var opts = options || {};
    // 1) the artist's delivered Ogg takes (assets/sfx/) when the browser can play them
    if (playClip(key, recipe, opts)) {
      lastPlayed[key] = nowMs;
      return true;
    }
    // 2) synth fallback — the safety net when a file is missing or audio is blocked
    if (!ctx && !unlock()) return false;
    if (!ctx || !master || !buses) return false;
    lastPlayed[key] = nowMs;
    try {
      renderRecipe(recipe, opts);
      return true;
    } catch (e) {
      return false;
    }
  }

  function play(name, options) {
    var recipe = name && RECIPES[name];
    if (!recipe) return false;
    return start(name, recipe, options);
  }

  // --- weapon-aware combat foley --------------------------------------------
  // The battle engine hands us the event + itself (main.js passes self.engine), so the
  // attacker's equipped weapon picks the recipe. Missing engine / unit / gear -> "default".
  function unitById(id, engine) {
    if (!engine || !id) return null;
    if (typeof engine.getUnit !== "function") return null;
    try { return engine.getUnit(id) || null; } catch (e) { return null; }
  }

  function weaponProfile(unitId, engine) {
    var unit = unitById(unitId, engine);
    var gearId = unit && unit.palette && unit.palette.gearWeapon;
    var family = (gearId && GEAR_FAMILY[gearId]) || "";
    var prof = FAMILY_PROFILE[family] || FAMILY_PROFILE["default"];
    return { family: family || "default", cls: prof.cls, pitch: prof.pitch, dur: prof.dur };
  }

  // kind: "swing" (whoosh) or "hit" (impact; `armor` = victim is guarding / armoured).
  function playWeapon(kind, unitId, engine, armor) {
    var prof = weaponProfile(unitId, engine);
    var name;
    if (kind === "swing") {
      name = prof.cls === "ranged" ? "bow_release" : (prof.cls === "bladed" ? "swing_bladed" : "swing_blunt");
    } else if (prof.cls === "ranged") {
      name = "projectile_thud";
    } else if (prof.cls === "bladed") {
      name = armor ? "hit_armor_bladed" : "hit_flesh_bladed";
    } else {
      name = armor ? "hit_armor_blunt" : "hit_flesh_blunt";
    }
    var recipe = RECIPES[name];
    if (!recipe) return false;
    // Family scaling (dagger = fast + high, greatsword = slow + deep) rides the play options,
    // so the throttle stays keyed on the recipe name.
    return start(name, recipe, { pitch: prof.pitch, durScale: prof.dur });
  }

  // --- event mapping ---------------------------------------------------------
  // Maps one battleEngine event (the `events` array consumed in main.js) to a sound.
  // Shape reference: vfx {effect, casterId, isMagic}, damage {attackerId, targetId, element,
  // isCrit, label}, float_text {text}, ko {targetId, isCatch}, victory, defeat.
  // `engine` is optional: without it every weapon-voiced event falls back to the "default"
  // (blunt) profile and nothing throws.
  function battleEvent(ev, engine) {
    if (!ev || !ev.type) return false;

    if (ev.type === "vfx") {
      if (ev.effect === "physical") return playWeapon("swing", ev.casterId, engine, false);
      if (ev.effect === "guard" || ev.effect === "buff") return play("guard");
      if (ev.effect === "catch") return play("catch_throw");
      if (ev.effect === "catch_success") return play("catch_success");
      if (ev.effect === "recruit") return play("catch_throw");
      if (ev.effect === "recruit_success") return play("recruit");
      return play(ev.isMagic === false ? "hit_physical" : "hit_magic"); // element VFX (holy, water, ...)
    }

    if (ev.type === "damage") {
      if (ev.label === "PSN") return play("status_apply");
      // Elemental hits are already voiced by their vfx event — don't stack a flesh hit on top.
      if (ev.element && ev.element !== "physical") return false;
      if (ev.isCrit) return play("crit_gore");
      if (!ev.attackerId) return false;
      var victim = unitById(ev.targetId, engine);
      return playWeapon("hit", ev.attackerId, engine, !!(victim && victim.guarding));
    }

    if (ev.type === "float_text") {
      var t = ev.text || "";
      if (t.charAt(0) === "+" || t === "CURED") return play("heal");
      if (t === "GUARD +12 IP") return play("guard");
      if (t === "STUNNED" || t === "PHASED") return play("status_apply");
      if (t === "BROKE FREE" || t === "RESISTED" || t === "UNCATCHABLE" || t === "STABLE FULL") return play("catch_fail");
      if (t.indexOf("LEVEL") === 0) return play("level_up");
      return false;
    }

    if (ev.type === "ko") {
      if (ev.isCatch) return false;
      var fallen = unitById(ev.targetId, engine);
      if (fallen && fallen.side === "enemy") return play("enemy_death");
      return play("ko");
    }
    if (ev.type === "victory") return play("victory");
    if (ev.type === "defeat") return play("defeat");
    return false;
  }

  // Maps one worldEngine step event to a sound.
  function worldEvent(ev) {
    if (!ev || !ev.type) return false;
    if (ev.type === "battle") return play("encounter");
    if (ev.type === "enter_instance" || ev.type === "exit_instance") return play("ui_open");
    return false;
  }

  // --- bgm ducking hook (E19 S2) ---------------------------------------------
  // Jingle-bus moments will call this so a fanfare sits on top of the music instead of
  // fighting it: 40 ms attack / 300 ms release. Safe no-op without an AudioContext (false).
  function duckBgm(amount, ms) {
    if (!ctx || !buses || !buses.bgm) return false;
    var depth = (typeof amount === "number" && isFinite(amount)) ? Math.max(0, Math.min(1, amount)) : 0.5;
    var hold = ((typeof ms === "number" && isFinite(ms)) ? Math.max(100, ms) : 600) / 1000;
    try {
      var level = BUS_LEVEL.bgm == null ? 1 : BUS_LEVEL.bgm;
      var floor = Math.max(0.0001, level * (1 - depth));
      var node = buses.bgm.gain;
      var now = ctx.currentTime;
      node.cancelScheduledValues(now);
      node.setValueAtTime(node.value, now);
      node.linearRampToValueAtTime(floor, now + DUCK_ATTACK);
      node.setValueAtTime(floor, now + DUCK_ATTACK + hold);
      node.linearRampToValueAtTime(level, now + DUCK_ATTACK + hold + DUCK_RELEASE);
      return true;
    } catch (e) {
      return false;
    }
  }

  var SAMPLES = {
    dir: FILE_DIR,
    variants: CLIP_COUNT,
    alias: CLIP_ALIAS,
    urls: clipUrls,
    warm: warmClips
  };

  loadSettings();

  RPG.Engine.Sfx = {
    STORAGE_KEY: STORAGE_KEY,
    RECIPES: RECIPES,
    DEMO_SEQUENCE: DEMO_SEQUENCE,
    SAMPLES: SAMPLES,
    BUS_NAMES: BUS_NAMES,
    GEAR_FAMILY: GEAR_FAMILY,
    FAMILY_PROFILE: FAMILY_PROFILE,
    unlock: unlock,
    play: play,
    battleEvent: battleEvent,
    worldEvent: worldEvent,
    duckBgm: duckBgm,
    isEnabled: isEnabled,
    setEnabled: setEnabled,
    getVolume: getVolume,
    setVolume: setVolume
  };
})((window.RPG = window.RPG || {}));
