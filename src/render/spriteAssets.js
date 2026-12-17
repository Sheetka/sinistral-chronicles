(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // PIXEL EDITION SPRITE ASSETS (asset pass, docs/Asset Generation Prompt -
  // Pixel Edition.txt + assets/sprites/HANDOFF_FOR_CODING_AI.md) — the ONE
  // place that maps the delivered PNGs under assets/sprites/ to sprite keys.
  //
  //  - Heroes   assets/sprites/<id>/...       13 files x 6 ids -> SPRITE_OVERRIDES
  //  - Monsters assets/sprites/monsters/...   22 files         -> SPRITE_OVERRIDES
  //  - Gates / exit tiles assets/sprites/entrances/ 9 files    -> gate/exit PNGs
  //  - Busts    assets/sprites/<id>/hero_<id>_bust.png         -> portrait <img>
  //
  // Override keys are the filename without ".png" — exactly what sprites.js
  // getOverrideImage() (sprites.js:1001) looks up. A missing or not-yet-loaded
  // PNG always falls back to the procedural art, so the Round 2/3 placeholders
  // can be overwritten IN PLACE (same name, same canvas size) with no code edit.
  //
  // Paths are RELATIVE ("assets/sprites/...") so the same string works over
  // file:// and http. Delivered PNGs are drawn at 1.5x the legacy canvas grid
  // (D90, 48x60 / 66x78 / 84x90 / 102x108 / 48x51): Sprites.pixelDensity() is
  // the 1.5 that a renderer sizing a dest rect from sprite.width must divide
  // by. worldCanvas.js sizes by the tile rect, so it needs nothing.
  // =========================================================================
  var BASE = "assets/sprites/";
  var HEROES = ["kael", "lyra", "torin", "vesper", "soren", "bram"];
  var DIRS = ["down", "up", "right", "left"];
  var MONSTER_KEYS = ["enemy_slime", "enemy_goblin", "enemy_drake", "enemy_golem", "enemy_sinistral", "mon_wayay"];
  // Only these four shipped a companion back view; the others keep the
  // procedural back art (mirrored + back-lit shadow, sprites.js:945).
  var MONSTER_BACKS = ["enemy_slime", "enemy_goblin", "enemy_drake", "mon_wayay"];
  var GATES = { V: "gate_village", G: "gate_woods", D: "gate_peak" };
  var EXITS = { village: "exit_village", woods: "exit_woods", dungeon: "exit_dungeon" };

  function has(list, value) { return list.indexOf(value) !== -1; }

  function heroId(spriteKey) {
    if (!spriteKey || spriteKey.indexOf("hero_") !== 0) return null;
    var id = spriteKey.slice(5);
    return has(HEROES, id) ? id : null; // "hero_avatar" (created avatars) -> null
  }

  // 90x90 bust PNG (30x30 crop of the down frame, x3) for the six lore heroes.
  function heroBustUrl(spriteKey) {
    var id = heroId(spriteKey);
    return id ? BASE + id + "/hero_" + id + "_bust.png" : null;
  }

  // Front battle / roaming art, or the companion back view when one shipped.
  function monsterUrl(spriteKey, view) {
    if (!has(MONSTER_KEYS, spriteKey)) return null;
    if (view === "back") return has(MONSTER_BACKS, spriteKey) ? BASE + "monsters/" + spriteKey + "_back.png" : null;
    return BASE + "monsters/" + spriteKey + ".png";
  }

  function gateUrl(glyph, frame) {
    var file = GATES[glyph];
    return file ? BASE + "entrances/" + file + "_" + (frame ? 1 : 0) + ".png" : null;
  }

  function exitUrl(surface) {
    var file = EXITS[surface];
    return file ? BASE + "entrances/" + file + "_0.png" : null;
  }

  // --- async image cache (same contract as sprites.js getOverrideImage) -----
  var images = {};

  function image(url) {
    if (!url) return null;
    if (typeof Image === "undefined") return null; // headless (node / smoke test)
    if (!images[url]) {
      var img = new Image();
      img.src = url;
      images[url] = img;
    }
    var loaded = images[url];
    return loaded.complete && loaded.naturalWidth > 0 ? loaded : null;
  }

  // Loaded gate / exit PNG, or null while it is not ready — landmarkSprites.js
  // then falls back to its procedural sprite (so the first frames never blank).
  function gateImage(glyph, frame) { return image(gateUrl(glyph, frame)); }
  function exitImage(surface) { return image(exitUrl(surface)); }

  // --- SPRITE_OVERRIDES registration ---------------------------------------
  // sprites.js owns the registry (sprites.js:7); create it when this module is
  // loaded on its own (headless tests).
  var overrides = RPG.Render.SPRITE_OVERRIDES = RPG.Render.SPRITE_OVERRIDES || {};

  HEROES.forEach(function (id) {
    var base = BASE + id + "/";
    DIRS.forEach(function (d) {
      overrides["dir_hero_" + id + "_" + d + "_0"] = base + "dir_hero_" + id + "_" + d + "_0.png";
      overrides["dir_hero_" + id + "_" + d + "_1"] = base + "dir_hero_" + id + "_" + d + "_1.png";
    });
    overrides["hero_" + id] = base + "hero_" + id + ".png";
    overrides["hero_" + id + "_attack"] = base + "hero_" + id + "_attack.png";
    overrides["hero_" + id + "_cast"] = base + "hero_" + id + "_cast.png";
    overrides["hero_" + id + "_hit"] = base + "hero_" + id + "_hit.png";
  });

  MONSTER_KEYS.forEach(function (key) {
    var base = BASE + "monsters/";
    overrides[key] = base + key + ".png";
    overrides[key + "_attack"] = base + key + "_attack.png";
    // Roam art ships as ONE front-facing frame (dir_<key>_down_0.png), but the
    // world walks monsters with 4-directional facing and a 2-frame bob
    // (worldEngine.js:987 / worldCanvas.js:2032). Alias that PNG to every
    // dir/frame key so the whole roam set is the same art instead of switching
    // to procedural sprites on the first left / up / frame-1 step.
    var roam = base + "dir_" + key + "_down_0.png";
    DIRS.forEach(function (d) {
      overrides["dir_" + key + "_" + d + "_0"] = roam;
      overrides["dir_" + key + "_" + d + "_1"] = roam;
    });
  });
  MONSTER_BACKS.forEach(function (key) {
    overrides[key + "_back"] = BASE + "monsters/" + key + "_back.png";
  });

  RPG.Render.SpriteAssets = {
    BASE: BASE,
    HEROES: HEROES.slice(),
    MONSTER_KEYS: MONSTER_KEYS.slice(),
    MONSTER_BACKS: MONSTER_BACKS.slice(),
    GATES: GATES,
    EXITS: EXITS,
    heroBustUrl: heroBustUrl,
    monsterUrl: monsterUrl,
    gateUrl: gateUrl,
    exitUrl: exitUrl,
    image: image,
    gateImage: gateImage,
    exitImage: exitImage
  };
})((window.RPG = window.RPG || {}));
