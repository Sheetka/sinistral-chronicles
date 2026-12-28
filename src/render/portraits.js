(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // E14 — HERO PORTRAITS (D55 / D56 / D58) — the ONE shared portrait module.
  // Contract: docs/GENERAL_BIBLE.md §11.3 (was STYLE_GUIDE.md §3).
  //  - (asset pass) Lore heroes: the delivered 90x90 bust PNG under
  //    assets/sprites/<id>/ is the portrait, referenced by URL (no canvas).
  //  - Crop, don't redraw (fallback): the 18x18 top-centre block of the hero's
  //    DOWN-facing 32x40 world sprite, x5 nearest-neighbour -> 90x90 CSS px.
  //  - The frame is CSS (.portrait-frame, styles.css) — the bitmap stays frame-less.
  //  - The look resolves ONLY through Avatar.getHeroVisual(hero, partyState), so
  //    created avatars (E10b) and equipped gear (E11) show up for free.
  //  - Taint-safe: toDataURL() throws on a tainted canvas -> try/catch, "".
  //    We cache the returned data-URL STRING, never the canvas.
  //  - monsterPortraitHtml moved here out of battleUI.js (D58: no second copy).
  // =========================================================================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // D55 constants — exported so the smoke test can pin the contract.
  // D91 (E29, 2026-12-17): the portrait box is 90x90 CSS px. The six lore
  // heroes get a delivered 90x90 bust PNG (<img src>, no canvas — works over
  // file://); created avatars (spriteKey "hero_avatar") keep this crop of the
  // procedural 32x40 world sprite: 18x18 top-centre block, x5 nearest -> 90.
  var BUST = {
    srcW: 32,                // buildHeroDirectionalCanvas width (sprites.js:102)
    srcH: 40,                // buildHeroDirectionalCanvas height
    crop: 18,                // 18x18 bust block
    offsetX: 7,              // top-CENTRE: (32 - 18) / 2 = 7 -> cols 7..24
    offsetY: 0,              // rows 0..17 (the bust)
    scale: 5,                // nearest-neighbour x5
    out: 90                  // 90 x 90 CSS px
  };

  var urlCache = {}; // data-URL strings only (never canvases)

  function toDataUrl(canvas) {
    if (!canvas || typeof canvas.toDataURL !== "function") return "";
    try {
      return canvas.toDataURL();
    } catch (err) {
      return ""; // tainted canvas (cross-origin SPRITE_OVERRIDES) -> no portrait
    }
  }

  // Mirrors Sprites' paletteHash (sprites.js:1013): the portrait cache key must
  // change whenever the drawn bust would change — hair / cloak / armor / accent /
  // hood / skin / archetype / body + the E11 gear fields. Add new look-affecting
  // palette fields to BOTH hashes.
  function lookSignature(palette) {
    if (!palette) return "";
    return [
      palette.hair || "",
      palette.cloak || "",
      palette.armor || "",
      palette.accent || "",
      palette.hood ? "1" : "0",
      palette.skin || "",
      palette.archetype || "",
      palette.body || "",
      palette.baseBody || "", // D113: the base body (a / b) changes the bust
      palette.gearWeapon || "",
      palette.gearArmor || "",
      palette.gearAccessory || ""
    ].join("|");
  }

  function makeCanvas(width, height) {
    if (typeof document === "undefined" || !document.createElement) return null;
    var canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  // -------------------------------------------------------------------------
  // HERO PORTRAIT (D55) — 18x18 bust crop of the down-facing world sprite, x5.
  // Returns a data-URL string, or "" when a canvas / sprite layer is missing.
  // -------------------------------------------------------------------------
  function heroPortraitUrl(hero, partyState) {
    if (!hero) return "";
    if (!RPG.Engine.Avatar || !RPG.Engine.Avatar.getHeroVisual) return "";

    var visual = RPG.Engine.Avatar.getHeroVisual(hero, partyState);
    // (asset pass) Lore heroes: the delivered 90x90 bust PNG is the portrait —
    // a plain relative URL, so no canvas, no sprite lookup and no file:// taint.
    // Created avatars ("hero_avatar") have no PNG and fall through to the D55
    // crop below (which needs the procedural sprite layer).
    var SA = RPG.Render.SpriteAssets;
    if (SA) {
      var bust = SA.heroBustUrl(visual.spriteKey);
      if (bust) return bust;
    }
    if (!RPG.Render.Sprites || !RPG.Render.Sprites.getDirectionalSprite) return "";
    var key = "hero:" + visual.spriteKey + ":" + lookSignature(visual.palette);
    if (Object.prototype.hasOwnProperty.call(urlCache, key)) return urlCache[key];

    var url = "";
    try {
      // getDirectionalSprite(spriteKey, dir, frame, palette) — sprites.js:1056.
      var sprite = RPG.Render.Sprites.getDirectionalSprite(visual.spriteKey, "down", 0, visual.palette);
      if (sprite && sprite.width >= BUST.offsetX + BUST.crop && sprite.height >= BUST.offsetY + BUST.crop) {
        var canvas = makeCanvas(BUST.out, BUST.out);
        var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            sprite,
            BUST.offsetX, BUST.offsetY, BUST.crop, BUST.crop,
            0, 0, BUST.out, BUST.out
          );
          url = toDataUrl(canvas);
        }
      }
    } catch (err) {
      url = "";
    }
    // Only cache successes: a late-loaded PNG override (SPRITE_OVERRIDES) can
    // still fill the portrait in on a later render.
    if (url) urlCache[key] = url;
    return url;
  }

  // <img> only — the brass frame is the caller's .portrait-frame wrapper (CSS).
  // T0112: the six delivered busts are 512x512 painterly PNGs, so they carry the
  // `is-painterly` modifier (image-rendering: auto); the created-avatar canvas
  // crop keeps the plain `hero-portrait` class (pixelated, crisp-edges).
  var PNG_BUST_RE = /^assets\/sprites\/[a-z]+\/hero_[a-z]+_bust\.png$/;
  function heroPortraitHtml(hero, partyState) {
    var src = heroPortraitUrl(hero, partyState);
    if (!src) return "";
    var cls = "hero-portrait" + (PNG_BUST_RE.test(src) ? " is-painterly" : "");
    return '<img class="' + cls + '" src="' + src + '" alt="' + escapeHtml((hero && hero.name) || "Hero") + '" />';
  }

  // -------------------------------------------------------------------------
  // NPC DIALOGUE BUST (T0138 mount) — the 13 painterly npc_*_bust.png plates
  // under assets/sprites/npc/ (villager · hooded · selina · innkeeper · smith ·
  // paracels · sera · virgil · cassia · tubal · yael · jonah · lara). Path
  // resolution lives in SpriteAssets.npcBustUrl; the dialogue-UI consumer is
  // Dev 1 wiring. 512x512 painterly PNGs -> the is-painterly class, same as
  // the hero busts.
  // -------------------------------------------------------------------------
  var NPC_BUST_RE = /^assets\/sprites\/npc\/npc_[a-z]+_bust\.png$/;
  function npcBustSrc(npc) {
    if (!npc) return "";
    var SA = RPG.Render.SpriteAssets;
    if (!SA || !SA.npcBustUrl) return "";
    return SA.npcBustUrl(typeof npc === "string" ? npc : (npc.id || npc.bust || "")) || "";
  }
  function npcPortraitHtml(npc) {
    var src = npcBustSrc(npc);
    if (!src) return "";
    var cls = "hero-portrait" + (NPC_BUST_RE.test(src) ? " is-painterly" : "");
    return '<img class="' + cls + '" src="' + src + '" alt="' + escapeHtml((npc && npc.name) || "NPC") + '" />';
  }

  // -------------------------------------------------------------------------
  // MONSTER PORTRAIT (moved out of battleUI.js:23-36 — D58). view: "front" | "back".
  // -------------------------------------------------------------------------
  function monsterPortraitUrl(species, view) {
    if (!species || !species.spriteKey) return "";

    var safeView = view === "back" ? "back" : "front";
    // (asset pass) Delivered monster PNGs (front, plus the four back views)
    // are shown by URL — a PNG-backed sprite canvas is tainted over file://,
    // so toDataURL() would blank every monster portrait. Species without a
    // PNG (golem / sinistral back view, custom keys) keep the canvas crop.
    var MA = RPG.Render.SpriteAssets;
    if (MA) {
      var png = MA.monsterUrl(species.spriteKey, safeView);
      if (png) return png;
    }
    if (!RPG.Render.Sprites || !RPG.Render.Sprites.getSprite) return "";
    var key = "mon:" + species.spriteKey + ":" + safeView;
    if (Object.prototype.hasOwnProperty.call(urlCache, key)) return urlCache[key];

    var url = "";
    try {
      var canvas = RPG.Render.Sprites.getSprite(species.spriteKey, species.palette, "idle", safeView);
      url = toDataUrl(canvas);
    } catch (err) {
      url = "";
    }
    if (url) urlCache[key] = url;
    return url;
  }

  function monsterPortraitHtml(species, view) {
    var src = monsterPortraitUrl(species, view);
    if (!src) return "";
    return '<img class="monster-portrait" src="' + src + '" alt="' + escapeHtml((species && species.name) || "Monster") + '" />';
  }

  RPG.Render.Portraits = {
    BUST: BUST,
    heroPortraitUrl: heroPortraitUrl,
    heroPortraitHtml: heroPortraitHtml,
    monsterPortraitUrl: monsterPortraitUrl,
    monsterPortraitHtml: monsterPortraitHtml,
    npcPortraitHtml: npcPortraitHtml,
    clearCache: function () {
      urlCache = {};
    }
  };
})((window.RPG = window.RPG || {}));
