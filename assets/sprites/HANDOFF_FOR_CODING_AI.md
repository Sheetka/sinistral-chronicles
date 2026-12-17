# Pixel Edition Sprite Assets: Integration Handoff

All **105 core PNGs** plus **4 optional companion back views** (**109 PNG-32 files total**) matching `docs/ASSET_BIBLE.md` are stored under `assets/sprites/`. No `.js`, `.html`, or `.css` files were modified by the asset pass.

## 1. Folder Structure and Art Status

| Folder | Files | Status | Notes |
|---|---|---|---|
| `assets/sprites/kael/` | 13 | Final (Round 1 style proof) | AI-generated concept art converted to exact palette, 1 px `#090b10` outline, baked ground shadow, exact walk frames, mirror, and 3x bust crop. Keep these. |
| `assets/sprites/lyra/` | 13 | Placeholder (Round 2) | Spec-compliant code-drawn PNGs. Overwrite in place when final art is ready. |
| `assets/sprites/torin/` | 13 | Placeholder (Round 2) | Spec-compliant code-drawn PNGs. Overwrite in place when final art is ready. |
| `assets/sprites/vesper/` | 13 | Placeholder (Round 2) | Spec-compliant code-drawn PNGs. Overwrite in place when final art is ready. |
| `assets/sprites/soren/` | 13 | Placeholder (Round 2) | Spec-compliant code-drawn PNGs. Overwrite in place when final art is ready. |
| `assets/sprites/bram/` | 13 | Placeholder (Round 2) | Spec-compliant code-drawn PNGs. Overwrite in place when final art is ready. |
| `assets/sprites/monsters/` | 22 | Placeholder (Round 3) | 18 core files (idle, attack, roam) + 4 companion `_back.png` views (`enemy_slime`, `enemy_goblin`, `enemy_drake`, `mon_wayay`). |
| `assets/sprites/entrances/` | 9 | Upgraded pixel art (Round 4) | 3 gates x 2 flicker frames (transparent) + 3 opaque `60x60` exit tiles. Exact anchors and clear live-overlay emitter spots preserved. |

Every single PNG was automatically verified for exact dimensions, PNG-32 alpha (transparent alpha-0 background on all sprites/gates; 100% opaque edge-to-edge on all 3 exit tiles), zero pure `#ffffff` pixels (brightest `#f1f5f9`), zero pure `#000000` pixels (darkest `#090b10`), and exact pixel-count mirroring on `left` vs `right`.

Visual contact sheets were saved in the user's Downloads folder (`C:\Users\patri\Downloads`):
- `kael_round1_contact_sheet.png`
- `round2_heroes_contact_sheet.png`
- `round3_monsters_contact_sheet.png`
- `round4_entrances_contact_sheet.png`

## 2. Exact File Listing and Canvas Sizes

### Heroes (13 files per hero in `assets/sprites/<id>/`)
For each `<id>` in `kael`, `lyra`, `torin`, `vesper`, `soren`, `bram`:
- World (`48x60`, centre `x = 24`, boots on `y = 56`):
  - `dir_hero_<id>_down_0.png`, `dir_hero_<id>_down_1.png`
  - `dir_hero_<id>_up_0.png`, `dir_hero_<id>_up_1.png`
  - `dir_hero_<id>_right_0.png`, `dir_hero_<id>_right_1.png`
  - `dir_hero_<id>_left_0.png`, `dir_hero_<id>_left_1.png` (exact horizontal mirror of `right`)
- Battle (`66x78`, rear view, centre `x = 33`, boots on `y = 72`):
  - `hero_<id>.png` (idle)
  - `hero_<id>_attack.png`
  - `hero_<id>_cast.png`
  - `hero_<id>_hit.png`
- Bust (`90x90`, exact `30x30` crop of `down_0` cols `9..38`, rows `0..29` scaled x3 nearest-neighbour):
  - `hero_<id>_bust.png`

Note: `lyra` uses a 2 px robe hem sway in world frame 1 instead of a leg stride.

### Monsters (22 files in `assets/sprites/monsters/`)
- Standard battle (`84x90`, base `y = 84`, centre `x = 42`): `enemy_slime`, `enemy_goblin`, `enemy_drake`, `enemy_golem`, `mon_wayay`
- Boss battle (`102x108`, base `y = 100`, centre `x = 51`): `enemy_sinistral`
- Roam (`48x51`, single front-facing frame): `dir_<key>_down_0.png` for all 6 keys
- Files per `<key>`: `<key>.png`, `<key>_attack.png`, `dir_<key>_down_0.png`
- Optional companion back views included (`84x90`):
  - `enemy_slime_back.png`
  - `enemy_goblin_back.png`
  - `enemy_drake_back.png`
  - `mon_wayay_back.png`

### Instance Entrances (9 files in `assets/sprites/entrances/`)
- Gates (transparent background, 2 flicker frames, existing `LandmarkSprites.SIZES` / `EMITTERS` unchanged):
  - `gate_village_0.png`, `gate_village_1.png` (`100x96`, anchor `(50, 68)`, shadow `(50, 86)` rx `44` ry `9`, smoke emitter `(57, 10)` clear)
  - `gate_woods_0.png`, `gate_woods_1.png` (`104x88`, anchor `(52, 62)`, shadow `(52, 69)` rx `50` ry `15`, wisp emitters `(28, 53)` and `(75, 48)` clear)
  - `gate_peak_0.png`, `gate_peak_1.png` (`104x80`, anchor `(52, 56)`, shadow `(52, 63)` rx `48` ry `13`, brazier bowls `(24, 50)` and `(80, 50)` empty)
- Exit tiles (`60x60`, full-bleed opaque ground tiles):
  - `exit_village_0.png`
  - `exit_woods_0.png`
  - `exit_dungeon_0.png`

## 3. Wiring Instructions for the Codebase

### A. Heroes and Monsters (`src/render/sprites.js`)
`RPG.Render.Sprites.getSprite` and `getDirectionalSprite` already read `RPG.Render.SPRITE_OVERRIDES` (`src/render/sprites.js:7`, `:1001-1073`) using the filename without `.png` as the key. Register them at startup (after `sprites.js` loads):

```js
(function () {
  var O = window.RPG.Render.SPRITE_OVERRIDES;
  var heroes = ["kael", "lyra", "torin", "vesper", "soren", "bram"];
  var dirs = ["down", "up", "right", "left"];

  heroes.forEach(function (id) {
    var base = "assets/sprites/" + id + "/";
    dirs.forEach(function (d) {
      O["dir_hero_" + id + "_" + d + "_0"] = base + "dir_hero_" + id + "_" + d + "_0.png";
      O["dir_hero_" + id + "_" + d + "_1"] = base + "dir_hero_" + id + "_" + d + "_1.png";
    });
    O["hero_" + id] = base + "hero_" + id + ".png";
    O["hero_" + id + "_attack"] = base + "hero_" + id + "_attack.png";
    O["hero_" + id + "_cast"] = base + "hero_" + id + "_cast.png";
    O["hero_" + id + "_hit"] = base + "hero_" + id + "_hit.png";
  });

  var monsters = ["enemy_slime", "enemy_goblin", "enemy_drake", "enemy_golem", "enemy_sinistral", "mon_wayay"];
  monsters.forEach(function (key) {
    var base = "assets/sprites/monsters/";
    O[key] = base + key + ".png";
    O[key + "_attack"] = base + key + "_attack.png";
    O["dir_" + key + "_down_0"] = base + "dir_" + key + "_down_0.png";
  });

  ["enemy_slime", "enemy_goblin", "enemy_drake", "mon_wayay"].forEach(function (key) {
    O[key + "_back"] = "assets/sprites/monsters/" + key + "_back.png";
  });
})();
```

Note on async loading: `getOverrideImage()` falls back to the procedural canvas until `img.complete && img.naturalWidth > 0`. Trigger a re-render once images finish loading if the scene is static on startup.

Note on scaling in `worldCanvas.js` / `battleCanvas.js`: these are Pixel Edition sizes (`48x60`, `66x78`, `84x90`, `102x108`, `48x51`, matching `1.5x` of the legacy `32x40` / `44x52` / `56x60` units). Ensure the draw call scales them by destination rectangle rather than raw `img.width / img.height`, and keeps `imageSmoothingEnabled = false`.

### B. Portraits and `file://` Compatibility (`src/render/portraits.js`)
`portraits.js:25-33` currently crops `20x20` from `(6, 0)` and calls `canvas.toDataURL()`. With the new `48x60` PNGs:
- Over `file://`, drawing a local PNG onto a canvas and calling `toDataURL()` will throw a SecurityError (tainted canvas) and return `""`.
- Over HTTP, the crop constants would also need updating from `20x20 @ (6, 0)` to `30x30 @ (9, 0)` for `48x60` inputs.
- Recommended fix: for lore heroes with a bust file, use `<img src="assets/sprites/<id>/hero_<id>_bust.png" />` directly (or inline the PNGs as base64 data URIs in `scripts/build-standalone.js` so `file://` and standalone builds stay self-contained).

### C. Instance Entrances (`src/render/landmarkSprites.js`)
`LandmarkSprites.gate(glyph, frame)` and `LandmarkSprites.exitTile(surface, frame)` currently return procedural canvases without checking `SPRITE_OVERRIDES`. To load the Round 4 PNGs:
- Map `"V"` -> `gate_village_<0|1>.png`, `"G"` -> `gate_woods_<0|1>.png`, `"D"` -> `gate_peak_<0|1>.png`.
- Map `"village"` -> `exit_village_0.png`, `"woods"` -> `exit_woods_0.png`, `"dungeon"` -> `exit_dungeon_0.png`.
- Keep existing `SIZES`, `ART_TOP`, `LABEL_TOPS`, and `EMITTERS` unchanged so live smoke, wisps, and brazier flames stay aligned with the PNG art.

### D. Replacing Placeholders Later
When final AI art is ready for Round 2 heroes or Round 3 monsters, simply overwrite the matching `.png` files in place. No code, filename, or size changes will be required.


---

## 4. Rounds 5, 6, and 7 (Added via Local ComfyUI + `convert-comfy-sprite.ps1`)

All 36 additional assets are now exported and verified (`0` pure `#ffffff` / `0` pure `#000000` pixels):

- **Round 5 — Item & Gear Icons (`assets/sprites/icons/`, 27 PNGs at `32x32`, transparent, NO ground shadow):**
  - Bag items (`10`): `item_healing_herb.png`, `item_mana_tonic.png`, `item_camp_ration.png`, `item_oak_log.png`, `item_amber_resin.png`, `item_copper_ore.png`, `item_rough_gem.png`, `item_sinistral_crystal.png`, `item_river_trout.png`, `item_pale_carp.png`
  - Gear (`17`): `gear_flame_brand.png`, `gear_glacier_blade.png`, `gear_viper_dagger.png`, `gear_storm_staff.png`, `gear_hunters_bow.png`, `gear_sunlit_spear.png`, `gear_alchemist_flask.png`, `gear_valkyrie_halberd.png`, `gear_eclipse_katana.png`, `gear_knights_plate.png`, `gear_crimson_robe.png`, `gear_ranger_vest.png`, `gear_glacial_mail.png`, `gear_silver_charm.png`, `gear_volt_ring.png`, `gear_lion_crest.png`, `gear_sinistral_sigil.png`
- **Round 6 — Battle Backdrops (`assets/sprites/backdrops/`, 3 PNGs at `576x294`, full-bleed opaque):**
  - `battle_meadow.png`, `battle_cavern.png`, `battle_shrine.png`
- **Round 7 — World Props (`assets/sprites/props/`, 6 PNGs at `64x72`, transparent, anchor `(32, 58)`):**
  - `node_oak.png`, `node_copper.png`, `node_crystal.png`, `node_fishing.png` (no shadow, water keyed transparent), `chest_closed.png`, `chest_open.png`

Note for `src/render/spriteAssets.js`: Rounds 1–4 are already wired; add lookup/override helpers for `assets/sprites/icons/`, `assets/sprites/backdrops/`, and `assets/sprites/props/` to complete Round 5–7 integration.
