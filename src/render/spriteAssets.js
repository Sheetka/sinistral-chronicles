(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // PIXEL EDITION SPRITE ASSETS (asset pass, docs/ASSET_BIBLE.md +
  // assets/sprites/HANDOFF_FOR_CODING_AI.md) — the ONE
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
  var HEROES = ["kael", "mirabel", "halvard", "vesper", "gideon", "astrid"];
  var DIRS = ["down", "up", "right", "left"];
  var MONSTER_KEYS = ["enemy_slime", "enemy_goblin", "enemy_drake", "enemy_golem", "enemy_sinistral", "mon_wayay"];
  // Only these four shipped a companion back view; the others keep the
  // procedural back art (mirrored + back-lit shadow, sprites.js:945).
  var MONSTER_BACKS = ["enemy_slime", "enemy_goblin", "enemy_drake", "mon_wayay"];
  var GATES = { V: "gate_village", G: "gate_woods", D: "gate_peak" };
  // Gate v2 (0-AH / ASSET-GATE-ICONS): the three painted 128x128 medallion PNGs
  // (assets/sprites/icons/gate_icon_<x>.png, flood-fill keyed, white bg) drawn by
  // the D218 floating gate-icon slot in world3dRenderer._drawGateIcons.
  var GATE_ICONS = { V: "gate_icon_village", G: "gate_icon_woods", D: "gate_icon_peak" };
  // T0146 mount: round overworld POI landmark icons (landmark_village/woods/peak)
  // 128×128 RGBA, circular alpha mask, same disc diameter/rim family.
  // Old gate_icon_*.png left untouched until Dev 1 swaps wiring on merge.
  var LANDMARK_ICONS = { V: "landmark_village", G: "landmark_woods", D: "landmark_peak" };
  function landmarkIconUrl(glyph) {
    var file = LANDMARK_ICONS[glyph];
    return file ? BASE + "icons/" + file + ".png" : null;
  }
  var EXITS = { village: "exit_village", woods: "exit_woods", dungeon: "exit_dungeon" };

  // --- asset pass 2 (Rounds 5-7): icons, battle backdrops, world props ------
  // Round 7 props: 64x72 PNGs, transparent, ground anchor at art px (32, 58),
  // drawn at the round-4 density (D90: art px = sc units x 1.5, so a renderer
  // blits at sc / PROP_K). The shadow is BAKED into every prop except
  // node_fishing (no shadow, water keyed transparent) — no extra ellipse.
  var NODE_PROPS = { O: "node_oak", C: "node_copper", X: "node_crystal", F: "node_fishing" };
  var CHEST_PROPS = { closed: "chest_closed", opened: "chest_open" };
  var PROP_FILES = ["node_oak", "node_copper", "node_crystal", "node_fishing", "chest_closed", "chest_open"];
  var PROP_K = 1.5;
  var PROP_ANCHOR = { x: 32, y: 58 };
  var PROP_SIZE = { w: 64, h: 72 };

  // Round 5 icons: 32x32 PNGs, `icons/gear_<id>.png` + `icons/item_<id>.png`.
  // ids are the GEAR / ITEMS keys in src/data (17 gear + 10 items).
  var GEAR_ICONS = ["alchemist_flask", "crimson_robe", "eclipse_katana", "flame_brand", "glacial_mail", "glacier_blade", "hunters_bow", "knights_plate", "lion_crest", "ranger_vest", "silver_charm", "sinistral_sigil", "storm_staff", "sunlit_spear", "valkyrie_halberd", "viper_dagger", "volt_ring"];
  var ITEM_ICONS = ["amber_resin", "camp_ration", "copper_ore", "healing_herb", "mana_tonic", "oak_log", "pale_carp", "river_trout", "rough_gem", "sinistral_crystal"];

  // Round 6 battle backdrops: 576x294 opaque plates, one per diorama theme.
  // T0136 "Biome Plates" adds the 3 biome plates (woods clearing · mountain pass ·
  // Elcid canal dusk) to the original Ticket 33 trio.
  var BACKDROPS = {
    meadow: "battle_meadow",
    cavern: "battle_cavern",
    shrine: "battle_shrine",
    woods: "battle_woods",
    peak: "battle_peak",
    elcid: "battle_elcid"
  };

var SURFACES = {
  grass_moss: "assets/surfaces/tex_grass_moss.png",
  forest_leaflet: "assets/surfaces/tex_forest_leaflet.png",
  quay_wetstone: "assets/surfaces/tex_quay_wetstone.png",
  plaza_slab: "assets/surfaces/tex_plaza_slab.png"
};

  function has(list, value) { return list.indexOf(value) !== -1; }

  function heroId(spriteKey) {
    if (!spriteKey || spriteKey.indexOf("hero_") !== 0) return null;
    var id = spriteKey.slice(5);
    return has(HEROES, id) ? id : null; // "hero_avatar" (created avatars) -> null
  }

  // T0138 mount: NPC dialogue bust family (13 painterly plates).
  function npcBustUrl(name) {
    return name ? BASE + "npc/" + name + "_bust.png" : null;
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

  // Gate v2: the painted medallion icon per gate glyph (V village · G woods · D peak).
  function gateIconUrl(glyph) {
    var file = GATE_ICONS[glyph];
    return file ? BASE + "icons/" + file + ".png" : null;
  }

  function exitUrl(surface) {
    var file = EXITS[surface];
    return file ? BASE + "entrances/" + file + "_0.png" : null;
  }

  // --- asset pass 2 URL helpers ---------------------------------------------
  // Surface texture helper: assets/textures/<name>.js (embedded base64 pack).
  function surfaceUrl(name) {
    return BASE + "textures/" + name + ".js";
  }

  function propUrl(name) {
    return has(PROP_FILES, name) ? BASE + "props/" + name + ".png" : null;
  }
  // E8 gathering-node glyph (O / C / X / F) -> its prop file.
  function nodePropUrl(glyph) {
    var name = NODE_PROPS[glyph];
    return name ? propUrl(name) : null;
  }
  function chestPropUrl(opened) {
    return propUrl(CHEST_PROPS[opened ? "opened" : "closed"]);
  }
  function iconUrl(kind, id) {
    var list = kind === "gear" ? GEAR_ICONS : kind === "item" ? ITEM_ICONS : null;
    return list && has(list, id) ? BASE + "icons/" + kind + "_" + id + ".png" : null;
  }
  function backdropUrl(theme) {
    var file = BACKDROPS[theme];
    return file ? BASE + "backdrops/" + file + ".png" : null;
  }

  // E35-L4 (D156 route): the pictures the 3D WORLD pass draws — the 3 overworld
  // gates (both flicker frames) + the 6 instance props (the 4 gathering nodes
  // and the 2 chest states). Same embedded-base64 packing as the battle set,
  // derived from the tables above so the pack set can never drift.
  function worldTextures() {
    var out = [];
    Object.keys(GATES).sort().forEach(function (glyph) {
      out.push({ name: GATES[glyph] + "_0", png: gateUrl(glyph, 0) });
      out.push({ name: GATES[glyph] + "_1", png: gateUrl(glyph, 1) });
    });
    PROP_FILES.slice().sort().forEach(function (name) {
      out.push({ name: name, png: propUrl(name) });
    });
    // Gate v2 (0-AH): the three painted medallion icons ride the same embedded
    // pack — over file:// _drawGateIcons reads them from the TextureStore data:
    // URL instead of a plain <img> that taints nothing but may lag on boot.
    Object.keys(GATE_ICONS).sort().forEach(function (glyph) {
      out.push({ name: GATE_ICONS[glyph], png: gateIconUrl(glyph) });
    });
    // T0146 mount: the three round overworld POI landmark icons ride the same
    // embedded pack (landmark_village / landmark_woods / landmark_peak). The
    // old gate_icon_* files keep their GATE_ICONS slot until Dev 1 swaps
    // _drawGateIcons to landmarkIconUrl + width 36 -> 28 on merge.
    Object.keys(LANDMARK_ICONS).sort().forEach(function (glyph) {
      out.push({ name: LANDMARK_ICONS[glyph], png: landmarkIconUrl(glyph) });
    });
    return out;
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

  // Gate v2: the loaded medallion PNG, or null while not ready (the renderer
  // keeps the LandmarkSprites procedural gate sprite as the fallback). Prefers
  // the embedded-pack data: URL once TextureStore has registered the bytes —
  // the same D156 route the world gate textures use over file://.
  function gateIconImage(glyph) {
    var name = GATE_ICONS[glyph];
    if (!name) return null;
    var TS = RPG.Render3D && RPG.Render3D.TextureStore;
    if (TS && typeof TS.has === "function" && TS.has(name)) {
      var du = TS.dataUrl(name);
      if (du) {
        var packed = image(du);
        if (packed) return packed;
      }
    }
    return image(gateIconUrl(glyph));
  }

  // Gate v2: ensure the three medallion packs are registered (lazy classic
  // script inject) so the data: URL path is live before the first icon draw.
  function preloadGateIcons() {
    var TS = RPG.Render3D && RPG.Render3D.TextureStore;
    if (!TS || typeof TS.load !== "function") return;
    Object.keys(GATE_ICONS).forEach(function (glyph) {
      TS.load(gateIconUrl(glyph)).then(function (du) { if (du) image(du); }, function () {});
    });
  }

  // Loaded prop / icon / backdrop PNGs, or null while not ready (every renderer
  // keeps its vector art / flat bg as the fallback until the PNG is loaded).
  function propImage(name) { return image(propUrl(name)); }
  function nodePropImage(glyph) { return image(nodePropUrl(glyph)); }
  function chestPropImage(opened) { return image(chestPropUrl(opened)); }
  function iconImage(kind, id) { return image(iconUrl(kind, id)); }
  function backdropImage(theme) { return image(backdropUrl(theme)); }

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
    GATE_ICONS: GATE_ICONS,
    EXITS: EXITS,
    NODE_PROPS: NODE_PROPS,
    CHEST_PROPS: CHEST_PROPS,
    PROP_FILES: PROP_FILES.slice(),
    PROP_K: PROP_K,
    PROP_ANCHOR: PROP_ANCHOR,
    PROP_SIZE: PROP_SIZE,
    GEAR_ICONS: GEAR_ICONS.slice(),
    ITEM_ICONS: ITEM_ICONS.slice(),
    BACKDROPS: BACKDROPS,
    SURFACES: SURFACES,
    heroBustUrl: heroBustUrl,
    npcBustUrl: npcBustUrl,
    monsterUrl: monsterUrl,
    gateUrl: gateUrl,
    gateIconUrl: gateIconUrl,
    exitUrl: exitUrl,
    propUrl: propUrl,
    nodePropUrl: nodePropUrl,
    chestPropUrl: chestPropUrl,
    iconUrl: iconUrl,
    backdropUrl: backdropUrl,
    worldTextures: worldTextures,
    image: image,
    gateImage: gateImage,
    gateIconImage: gateIconImage,
    preloadGateIcons: preloadGateIcons,
    exitImage: exitImage,
    propImage: propImage,
    nodePropImage: nodePropImage,
    chestPropImage: chestPropImage,
    iconImage: iconImage,
    backdropImage: backdropImage
  };
})((window.RPG = window.RPG || {}));
