// ARCHIVED (T0129): legacy procedural pixel-sprite factory (the 3D path uses the shipped PNGs + Blender meshes).
// index.html no longer boots this file; the lightweight bases in src/render3d/
// (worldBase.js / battleBase.js) replaced it on the live 3D boot path. Kept on disk
// as the historical 2D renderer reference + for the legacy-art smoke coverage.
(function (RPG) {
  RPG.Render = RPG.Render || {};

  // Custom PNG sprite overrides hook (drop custom assets here anytime):
  // e.g. RPG.Render.SPRITE_OVERRIDES.hero_kael = "assets/sprites/kael.png";
  // or directional keys: RPG.Render.SPRITE_OVERRIDES["dir_hero_kael_down_0"] = "...";
  RPG.Render.SPRITE_OVERRIDES = {};

  var spriteCache = {};
  var customImages = {};

  var INK = "#090b10";
  var INK_SOFT = "#141821";
  var BONE_HI = "#e6dec8";
  var BONE_MID = "#bfb397";
  var BONE_SHADE = "#7b715c";
  var BONE_DARK = "#453e33";

  function makeCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    return { c: c, ctx: ctx };
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function poly(ctx, pts, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(Math.round(pts[0][0]) + 0.5, Math.round(pts[0][1]) + 0.5);
    for (var i = 1; i < pts.length; i++) {
      ctx.lineTo(Math.round(pts[i][0]) + 0.5, Math.round(pts[i][1]) + 0.5);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function shadeHex(hex, factor) {
    if (!hex || hex[0] !== "#" || hex.length !== 7) return hex || "#475569";
    var r = Math.min(255, Math.max(0, Math.round(parseInt(hex.slice(1, 3), 16) * factor)));
    var g = Math.min(255, Math.max(0, Math.round(parseInt(hex.slice(3, 5), 16) * factor)));
    var b = Math.min(255, Math.max(0, Math.round(parseInt(hex.slice(5, 7), 16) * factor)));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function resolveHeroPalette(palette) {
    var p = palette || {};
    var cloak = p.cloak || "#7f1d1d";
    var armor = p.armor || "#9aa4b2";
    var hair = p.hair || "#4a2c24";
    return {
      hair: hair,
      hairHi: p.hairHi || shadeHex(hair, 1.3),
      hairDark: shadeHex(hair, 0.62),
      cloak: cloak,
      cloakHi: shadeHex(cloak, 1.28),
      cloakDark: shadeHex(cloak, 0.56),
      armor: armor,
      armorHi: shadeHex(armor, 1.24),
      armorShade: p.armorShade || shadeHex(armor, 0.62),
      armorDark: shadeHex(armor, 0.38),
      // E10a: skin is no longer hardcoded — created avatars carry their own skin colors.
      skin: p.skin || "#d8b499",
      skinShade: p.skinShade || "#a98268",
      accent: p.accent || "#c9a25e",
      leather: "#3a2920",
      leatherHi: "#5c4234",
      hood: !!p.hood,
      archetype: p.archetype || null, // authoritative when present (getHeroVisual)
      body: p.body || null,
      baseBody: p.baseBody || "a" // D113: the shared mannequin (a male / b female)
    };
  }

  // Fallback only (E10a): palette.archetype is authoritative now. This keeps the
  // 6 lore sprite keys working for callers that pass no palette.
  function inferArchetype(spriteKey) {
    if (spriteKey === "hero_mirabel") return "staff_mage";
    if (spriteKey === "hero_halvard") return "heavy_blade";
    if (spriteKey === "hero_vesper") return "dual_dagger";
    if (spriteKey === "hero_gideon") return "archer";
    if (spriteKey === "hero_astrid") return "spear_knight";
    return "sword_shield";
  }

  // =========================================================================
  // HIGH-RES GOTHIC HERO WORLD SPRITES (32x40 — Grounded Non-Anime Proportions)
  // =========================================================================
  function buildHeroDirectionalCanvas(spriteKey, dir, frame, palette) {
    var w = 32;
    var h = 40;
    var pair = makeCanvas(w, h);
    var ctx = pair.ctx;
    var pal = resolveHeroPalette(palette);
    var arch = pal.archetype || inferArchetype(spriteKey);
    var isNpc = spriteKey === "npc_villager";

    var step = frame % 2;
    var bob = step === 1 ? -1 : 0;
    var legShift = step === 1 ? 2 : -1;

    var flip = dir === "left";
    if (flip) {
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    var cx = 16;

    if (dir === "down" || dir === "up") {
      var facingUp = dir === "up";
      var leftFootY = 33 + (step === 1 ? -2 : 1);
      var rightFootY = 33 + (step === 1 ? 1 : -2);

      // Boots & Greaves
      px(ctx, cx - 5, leftFootY - 4, 4, 8, INK);
      px(ctx, cx - 4, leftFootY - 3, 2, 6, pal.leather);
      px(ctx, cx - 4, leftFootY - 3, 2, 2, pal.armorShade);
      px(ctx, cx + 1, rightFootY - 4, 4, 8, INK);
      px(ctx, cx + 2, rightFootY - 3, 2, 6, pal.leather);
      px(ctx, cx + 2, rightFootY - 3, 2, 2, pal.armorShade);

      // Cloak back / lower mantle
      poly(ctx, [
        [cx - 8, 15 + bob],
        [cx + 8, 15 + bob],
        [cx + 9 + (step ? 1 : 0), 31 + bob],
        [cx + 4, 33 + bob],
        [cx - 4, 33 + bob],
        [cx - 9 - (step ? 1 : 0), 31 + bob]
      ], pal.cloakDark, INK);
      px(ctx, cx - 6, 17 + bob, 12, 13, pal.cloak);
      px(ctx, cx - 5, 18 + bob, 3, 11, pal.cloakHi);
      px(ctx, cx + 3, 18 + bob, 3, 12, pal.cloakDark);

      // Weapon slung / held (E11: an equipped weapon replaces the archetype one)
      if (!isNpc && !(palette && palette.gearWeapon)) {
        if (arch === "staff_mage") {
          px(ctx, cx + 8, 7 + bob, 3, 26, INK);
          px(ctx, cx + 9, 8 + bob, 1, 24, "#6b4f35");
          px(ctx, cx + 7, 5 + bob, 5, 5, INK);
          px(ctx, cx + 8, 6 + bob, 3, 3, "#7dd3fc");
          px(ctx, cx + 9, 6 + bob, 1, 1, "#e0f2fe");
        } else if (arch === "heavy_blade" || arch === "sword_shield") {
          // Broadsword angled behind back / side
          poly(ctx, [
            [cx - 10, 8 + bob],
            [cx - 7, 7 + bob],
            [cx + 7, 25 + bob],
            [cx + 5, 27 + bob]
          ], "#cbd5e1", INK);
          px(ctx, cx - 10, 8 + bob, 3, 2, pal.accent);
        } else if (arch === "spear_knight") {
          px(ctx, cx + 8, 4 + bob, 3, 30, INK);
          px(ctx, cx + 9, 5 + bob, 1, 28, "#78573a");
          poly(ctx, [[cx + 9, 2 + bob], [cx + 12, 8 + bob], [cx + 7, 8 + bob]], "#cbd5e1", INK);
        } else if (arch === "archer") {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx + 6, 20 + bob, 9, -1.2, 1.2);
          ctx.stroke();
          ctx.strokeStyle = "#8c6239";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // Armored torso / surcoat (front or back)
      px(ctx, cx - 6, 14 + bob, 12, 14, INK);
      if (facingUp) {
        px(ctx, cx - 5, 15 + bob, 10, 12, pal.cloak);
        px(ctx, cx - 4, 15 + bob, 3, 11, pal.cloakHi);
        px(ctx, cx + 2, 16 + bob, 3, 10, pal.cloakDark);
        // Back leather cross-strap
        px(ctx, cx - 4, 16 + bob, 8, 2, pal.leather);
        px(ctx, cx - 1, 16 + bob, 2, 2, pal.accent);
      } else {
        px(ctx, cx - 5, 15 + bob, 10, 11, pal.armorShade);
        px(ctx, cx - 4, 15 + bob, 7, 7, pal.armor);
        px(ctx, cx - 3, 16 + bob, 3, 4, pal.armorHi);
        // Tabard / sash & belt
        px(ctx, cx - 2, 20 + bob, 4, 9, pal.cloak);
        px(ctx, cx - 5, 23 + bob, 10, 2, pal.leather);
        px(ctx, cx - 1, 23 + bob, 2, 2, pal.accent);
      }

      // Pauldrons & arms
      px(ctx, cx - 8, 14 + bob, 4, 6, INK);
      px(ctx, cx - 7, 15 + bob, 2, 4, pal.armor);
      px(ctx, cx - 7, 15 + bob, 2, 1, pal.armorHi);
      px(ctx, cx + 4, 14 + bob, 4, 6, INK);
      px(ctx, cx + 5, 15 + bob, 2, 4, pal.armor);
      px(ctx, cx + 5, 15 + bob, 2, 1, pal.armorHi);

      // Gauntleted hands
      px(ctx, cx - 8, 20 + bob + (step ? 1 : 0), 3, 5, INK);
      px(ctx, cx - 7, 21 + bob + (step ? 1 : 0), 1, 3, pal.leatherHi);
      px(ctx, cx + 5, 20 + bob + (step ? 0 : 1), 3, 5, INK);
      px(ctx, cx + 6, 21 + bob + (step ? 0 : 1), 1, 3, pal.leatherHi);

      // Shield on off-hand for vanguard
      if (!isNpc && arch === "sword_shield" && !facingUp) {
        poly(ctx, [
          [cx - 10, 18 + bob],
          [cx - 4, 18 + bob],
          [cx - 4, 25 + bob],
          [cx - 7, 29 + bob],
          [cx - 10, 25 + bob]
        ], pal.armorShade, INK);
        px(ctx, cx - 8, 20 + bob, 2, 6, pal.accent);
      }

      // Grounded head & hood / hair (non-anime small crisp head!)
      if (pal.hood && !isNpc) {
        poly(ctx, [
          [cx - 5, 7 + bob],
          [cx, 4 + bob],
          [cx + 5, 7 + bob],
          [cx + 6, 14 + bob],
          [cx - 6, 14 + bob]
        ], pal.cloak, INK);
        px(ctx, cx - 4, 7 + bob, 3, 6, pal.cloakHi);
        if (!facingUp) {
          px(ctx, cx - 3, 8 + bob, 6, 5, INK_SOFT);
          px(ctx, cx - 2, 9 + bob, 4, 4, pal.skinShade);
          px(ctx, cx - 2, 10 + bob, 4, 2, pal.skin);
          px(ctx, cx - 2, 10 + bob, 1, 1, INK);
          px(ctx, cx + 1, 10 + bob, 1, 1, INK);
        } else {
          px(ctx, cx - 3, 8 + bob, 6, 5, pal.cloakDark);
        }
      } else {
        px(ctx, cx - 4, 6 + bob, 8, 9, INK);
        if (facingUp) {
          px(ctx, cx - 3, 7 + bob, 6, 7, pal.hair);
          px(ctx, cx - 2, 7 + bob, 3, 3, pal.hairHi);
          px(ctx, cx - 3, 12 + bob, 6, 2, pal.hairDark);
        } else {
          px(ctx, cx - 3, 7 + bob, 6, 3, pal.hair);
          px(ctx, cx - 2, 7 + bob, 3, 1, pal.hairHi);
          px(ctx, cx - 3, 10 + bob, 6, 4, pal.skin);
          px(ctx, cx - 3, 13 + bob, 6, 1, pal.skinShade);
          px(ctx, cx - 2, 11 + bob, 1, 1, INK);
          px(ctx, cx + 1, 11 + bob, 1, 1, INK);
        }
      }
    } else {
      // Side profile (facing RIGHT; flipped for LEFT)
      // Back & front legs striding
      px(ctx, cx - 2 - legShift, 28, 4, 9, INK);
      px(ctx, cx - 1 - legShift, 29, 2, 7, pal.leather);
      px(ctx, cx - 1 + legShift, 28, 4, 9, INK);
      px(ctx, cx + legShift, 29, 2, 7, pal.leatherHi);
      px(ctx, cx + legShift, 29, 2, 3, pal.armorShade);

      // Sweeping gothic cloak behind
      poly(ctx, [
        [cx - 4, 14 + bob],
        [cx + 3, 15 + bob],
        [cx + 1, 31 + bob],
        [cx - 9 - (step ? 2 : 0), 32 + bob],
        [cx - 8, 21 + bob]
      ], pal.cloak, INK);
      px(ctx, cx - 6, 17 + bob, 3, 12, pal.cloakDark);
      px(ctx, cx - 3, 16 + bob, 2, 11, pal.cloakHi);

      // Torso profile
      px(ctx, cx - 4, 14 + bob, 9, 14, INK);
      px(ctx, cx - 3, 15 + bob, 7, 11, pal.armorShade);
      px(ctx, cx - 1, 15 + bob, 5, 7, pal.armor);
      px(ctx, cx + 1, 16 + bob, 2, 4, pal.armorHi);
      px(ctx, cx - 3, 23 + bob, 7, 2, pal.leather);
      px(ctx, cx + 2, 23 + bob, 2, 2, pal.accent);

      // Shoulder pauldron & arm
      px(ctx, cx - 3, 14 + bob, 6, 5, INK);
      px(ctx, cx - 2, 15 + bob, 4, 3, pal.armor);
      px(ctx, cx - 1, 15 + bob, 2, 1, pal.armorHi);

      // Held weapon forward (E11: an equipped weapon replaces the archetype one)
      if (!isNpc && !(palette && palette.gearWeapon)) {
        if (arch === "staff_mage") {
          px(ctx, cx + 6, 7 + bob, 3, 26, INK);
          px(ctx, cx + 7, 8 + bob, 1, 24, "#6b4f35");
          px(ctx, cx + 5, 5 + bob, 5, 5, INK);
          px(ctx, cx + 6, 6 + bob, 3, 3, "#7dd3fc");
        } else if (arch === "spear_knight") {
          px(ctx, cx + 5, 4 + bob, 3, 29, INK);
          px(ctx, cx + 6, 5 + bob, 1, 27, "#78573a");
          poly(ctx, [[cx + 6, 2 + bob], [cx + 9, 8 + bob], [cx + 4, 8 + bob]], "#cbd5e1", INK);
        } else {
          poly(ctx, [
            [cx + 4, 21 + bob],
            [cx + 12, 14 + bob],
            [cx + 13, 16 + bob],
            [cx + 6, 23 + bob]
          ], "#cbd5e1", INK);
          px(ctx, cx + 3, 21 + bob, 3, 2, pal.accent);
        }
      }

      // Head profile (grounded realistic size)
      if (pal.hood && !isNpc) {
        poly(ctx, [
          [cx - 5, 7 + bob],
          [cx, 4 + bob],
          [cx + 5, 7 + bob],
          [cx + 5, 14 + bob],
          [cx - 5, 14 + bob]
        ], pal.cloak, INK);
        px(ctx, cx, 9 + bob, 4, 4, pal.skin);
        px(ctx, cx + 2, 10 + bob, 1, 1, INK);
      } else {
        px(ctx, cx - 4, 6 + bob, 8, 9, INK);
        px(ctx, cx - 3, 7 + bob, 6, 4, pal.hair);
        px(ctx, cx - 2, 7 + bob, 3, 1, pal.hairHi);
        px(ctx, cx - 1, 10 + bob, 4, 4, pal.skin);
        px(ctx, cx + 2, 11 + bob, 1, 1, INK);
      }
    }

    // E11: equipped armor / accessory / weapon drawn on top of the base sprite
    if (!isNpc && palette && (palette.gearWeapon || palette.gearArmor || palette.gearAccessory) && RPG.Render.GearLayers) {
      RPG.Render.GearLayers.drawWorld(ctx, palette, { cx: cx, dir: dir, bob: bob });
    }

    if (flip) ctx.restore();
    return pair.c;
  }

  // =========================================================================
  // HIGH-RES BATTLE HERO SPRITES (44x52) WITH DARKEST DUNGEON COMBAT POSES
  // pose: "idle" | "attack" | "cast" | "hit"
  // =========================================================================
  function buildHeroBattleCanvas(spriteKey, palette, pose) {
    var w = 44;
    var h = 52;
    var pair = makeCanvas(w, h);
    var ctx = pair.ctx;
    var pal = resolveHeroPalette(palette);
    var arch = pal.archetype || inferArchetype(spriteKey);
    var p = pose || "idle";

    var leanX = p === "attack" ? 6 : p === "hit" ? -5 : p === "cast" ? 2 : 0;
    var leanY = p === "attack" ? -3 : p === "hit" ? 2 : p === "cast" ? -2 : 0;
    var cx = 21 + leanX;
    var cy = 26 + leanY;

    // Wide boots stance
    var stance = p === "attack" ? 3 : 0;
    px(ctx, cx - 9 - stance, 38 + leanY, 6, 11, INK);
    px(ctx, cx - 8 - stance, 39 + leanY, 4, 9, pal.leather);
    px(ctx, cx - 8 - stance, 39 + leanY, 4, 4, pal.armorShade);
    px(ctx, cx + 3 + stance, 37 + leanY, 6, 12, INK);
    px(ctx, cx + 4 + stance, 38 + leanY, 4, 10, pal.leatherHi);
    px(ctx, cx + 4 + stance, 38 + leanY, 4, 4, pal.armor);

    // Sweeping dark-fantasy cloak (billows on attack/cast!)
    var billow = p === "attack" ? -8 : p === "cast" ? -6 : 0;
    poly(ctx, [
      [cx - 10, 17 + leanY],
      [cx + 9, 17 + leanY],
      [cx + 11, 39 + leanY],
      [cx + 2, 43 + leanY],
      [cx - 12 + billow, 41 + leanY],
      [cx - 13 + billow * 0.5, 27 + leanY]
    ], pal.cloakDark, INK);
    poly(ctx, [
      [cx - 8, 18 + leanY],
      [cx + 6, 18 + leanY],
      [cx + 8, 37 + leanY],
      [cx - 9 + billow * 0.6, 38 + leanY]
    ], pal.cloak, null);
    // Cloak highlight fold
    px(ctx, cx - 7, 19 + leanY, 3, 17, pal.cloakHi);
    px(ctx, cx + 2, 20 + leanY, 3, 17, pal.cloakDark);

    // Armored back/shoulder harness
    px(ctx, cx - 8, 15 + leanY, 16, 15, INK);
    px(ctx, cx - 7, 16 + leanY, 14, 13, pal.armorShade);
    px(ctx, cx - 6, 16 + leanY, 10, 8, pal.armor);
    px(ctx, cx - 5, 17 + leanY, 4, 4, pal.armorHi);
    // Gothic belt & brass clasp
    px(ctx, cx - 7, 27 + leanY, 14, 3, pal.leather);
    px(ctx, cx - 2, 27 + leanY, 4, 3, pal.accent);

    // Sculpted layered pauldrons
    poly(ctx, [
      [cx - 12, 16 + leanY],
      [cx - 6, 14 + leanY],
      [cx - 5, 22 + leanY],
      [cx - 11, 22 + leanY]
    ], pal.armor, INK);
    px(ctx, cx - 10, 16 + leanY, 4, 2, pal.armorHi);

    poly(ctx, [
      [cx + 6, 14 + leanY],
      [cx + 12, 16 + leanY],
      [cx + 11, 22 + leanY],
      [cx + 5, 22 + leanY]
    ], pal.armor, INK);
    px(ctx, cx + 7, 16 + leanY, 4, 2, pal.armorHi);

    // Off-hand shield or arcane channeling hand
    if (arch === "sword_shield") {
      var shX = cx - 15 + (p === "attack" ? 2 : 0);
      var shY = 20 + leanY;
      poly(ctx, [
        [shX, shY],
        [shX + 7, shY - 1],
        [shX + 7, shY + 12],
        [shX + 3, shY + 16],
        [shX, shY + 12]
      ], pal.armorShade, INK);
      px(ctx, shX + 2, shY + 2, 3, 10, pal.cloak);
      px(ctx, shX + 3, shY + 4, 1, 6, pal.accent);
    }

    // Class weapon (animated dramatically in attack/cast poses!)
    // E11: an equipped weapon replaces the archetype weapon — GearLayers draws
    // the real one at the end of this routine.
    if (palette && palette.gearWeapon) {
      // equipped weapon layer only
    } else if (arch === "staff_mage") {
      var stY = p === "cast" ? -6 : p === "attack" ? -3 : 0;
      px(ctx, cx + 11, 5 + leanY + stY, 4, 38, INK);
      px(ctx, cx + 12, 6 + leanY + stY, 2, 36, "#6b4f35");
      // Ornate gothic iron lantern cage & glowing arcane orb
      poly(ctx, [
        [cx + 9, 4 + leanY + stY],
        [cx + 13, 1 + leanY + stY],
        [cx + 17, 4 + leanY + stY],
        [cx + 16, 11 + leanY + stY],
        [cx + 10, 11 + leanY + stY]
      ], "#334155", INK);
      px(ctx, cx + 11, 4 + leanY + stY, 4, 5, p === "cast" ? "#fef08a" : "#38bdf8");
      px(ctx, cx + 12, 5 + leanY + stY, 2, 2, "#ffffff");
    } else if (arch === "heavy_blade") {
      if (p === "attack") {
        // Dramatic forward diagonal cleave!
        poly(ctx, [
          [cx + 7, 22 + leanY],
          [cx + 21, 3 + leanY],
          [cx + 23, 6 + leanY],
          [cx + 10, 25 + leanY]
        ], "#e2e8f0", INK);
        px(ctx, cx + 5, 22 + leanY, 6, 3, pal.accent);
      } else {
        poly(ctx, [
          [cx + 9, 25 + leanY],
          [cx + 17, 4 + leanY],
          [cx + 20, 6 + leanY],
          [cx + 12, 27 + leanY]
        ], "#cbd5e1", INK);
        px(ctx, cx + 7, 25 + leanY, 6, 3, pal.accent);
      }
    } else if (arch === "dual_dagger") {
      var dOff = p === "attack" ? 6 : 0;
      poly(ctx, [
        [cx + 9, 23 + leanY],
        [cx + 16 + dOff, 14 + leanY - dOff * 0.5],
        [cx + 18 + dOff, 16 + leanY - dOff * 0.5],
        [cx + 11, 25 + leanY]
      ], "#cbd5e1", INK);
      poly(ctx, [
        [cx - 10, 24 + leanY],
        [cx - 17, 17 + leanY],
        [cx - 15, 15 + leanY],
        [cx - 8, 22 + leanY]
      ], "#94a3b8", INK);
    } else if (arch === "archer") {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx + 9, 22 + leanY, 13, -1.35, 1.35);
      ctx.stroke();
      ctx.strokeStyle = "#8c6239";
      ctx.lineWidth = 2;
      ctx.stroke();
      if (p === "attack") {
        px(ctx, cx + 6, 20 + leanY, 15, 2, "#e2e8f0");
      }
    } else if (arch === "spear_knight") {
      var spShift = p === "attack" ? -8 : 0;
      px(ctx, cx + 11, 4 + leanY + spShift, 3, 40, INK);
      px(ctx, cx + 12, 5 + leanY + spShift, 1, 38, "#78573a");
      poly(ctx, [
        [cx + 12, 1 + leanY + spShift],
        [cx + 16, 10 + leanY + spShift],
        [cx + 9, 10 + leanY + spShift]
      ], "#e2e8f0", INK);
    } else {
      // Vanguard broadsword
      if (p === "attack") {
        poly(ctx, [
          [cx + 8, 21 + leanY],
          [cx + 21, 5 + leanY],
          [cx + 22, 8 + leanY],
          [cx + 10, 24 + leanY]
        ], "#f1f5f9", INK);
        px(ctx, cx + 6, 21 + leanY, 6, 3, pal.accent);
      } else if (p === "cast") {
        poly(ctx, [
          [cx + 10, 18 + leanY],
          [cx + 12, 2 + leanY],
          [cx + 15, 4 + leanY],
          [cx + 13, 19 + leanY]
        ], "#fef08a", INK);
        px(ctx, cx + 8, 18 + leanY, 7, 3, pal.accent);
      } else {
        poly(ctx, [
          [cx + 9, 24 + leanY],
          [cx + 18, 9 + leanY],
          [cx + 20, 11 + leanY],
          [cx + 11, 26 + leanY]
        ], "#cbd5e1", INK);
        px(ctx, cx + 7, 23 + leanY, 6, 3, pal.accent);
      }
    }

    // Head (rear 3/4 view — hooded or dark-fantasy helm/hair)
    if (pal.hood) {
      poly(ctx, [
        [cx - 6, 7 + leanY],
        [cx, 3 + leanY],
        [cx + 6, 7 + leanY],
        [cx + 7, 16 + leanY],
        [cx - 7, 16 + leanY]
      ], pal.cloak, INK);
      px(ctx, cx - 5, 7 + leanY, 4, 8, pal.cloakHi);
      px(ctx, cx + 2, 8 + leanY, 4, 7, pal.cloakDark);
    } else {
      px(ctx, cx - 6, 5 + leanY, 12, 11, INK);
      px(ctx, cx - 5, 6 + leanY, 10, 9, pal.hair);
      px(ctx, cx - 4, 6 + leanY, 4, 4, pal.hairHi);
      px(ctx, cx + 1, 9 + leanY, 4, 5, pal.hairDark);
      // Collar trim
      px(ctx, cx - 5, 14 + leanY, 10, 2, pal.accent);
    }

    // Cast aura glint on shoulders/hands
    if (p === "cast") {
      px(ctx, cx - 12, 13 + leanY, 2, 2, "#fef08a");
      px(ctx, cx + 11, 11 + leanY, 2, 2, "#7dd3fc");
    }

    // E11: equipped armor / accessory / weapon drawn on top of the base sprite
    if (palette && (palette.gearWeapon || palette.gearArmor || palette.gearAccessory) && RPG.Render.GearLayers) {
      RPG.Render.GearLayers.drawBattle(ctx, palette, { cx: cx, leanY: leanY, pose: p });
    }

    return pair.c;
  }

  // =========================================================================
  // SCARY DARKEST-DUNGEON INSPIRED UNDEAD / DARK FANTASY BATTLE MONSTERS
  // High-res 56x60 (68x72 for Boss), heavy dark ink outlines, exposed bone,
  // hollow glowing eye sockets, tattered burial shrouds, dynamic attack pose!
  // =========================================================================
  function buildEnemyBattleCanvas(spriteKey, pose) {
    var isBoss = spriteKey === "enemy_sinistral";
    var w = isBoss ? 68 : 56;
    var h = isBoss ? 72 : 60;
    var pair = makeCanvas(w, h);
    var ctx = pair.ctx;
    var p = pose || "idle";
    var atk = p === "attack" ? 1 : 0;
    var cast = p === "cast" ? 1 : 0;
    var cx = Math.floor(w / 2) + (atk ? -3 : 0);

    if (spriteKey === "enemy_slime") {
      // BLIGHTED CARRION — writhing corpse-ooze & protruding ribcage + embedded weeping skull
      poly(ctx, [
        [10, 50], [7, 41], [11, 30], [18, 21], [28, 17],
        [39, 21], [45, 31], [48, 43], [44, 51], [28, 53]
      ], "#253022", INK);
      poly(ctx, [
        [12, 48], [10, 38], [16, 26], [28, 21], [38, 26], [43, 39], [40, 49]
      ], "#3b4a2f", null);
      // Wet rot highlights & dark crevices
      px(ctx, 16, 30, 8, 6, "#55683d");
      px(ctx, 29, 34, 10, 9, "#1a2218");
      px(ctx, 15, 43, 24, 5, "#1d261a");

      // Embedded cracked human skull jutting out of the carrion mass
      poly(ctx, [
        [cx - 8, 18 - atk * 2], [cx, 13 - atk * 2], [cx + 8, 18 - atk * 2],
        [cx + 7, 29 - atk * 2], [cx + 4, 33 - atk * 2], [cx - 4, 33 - atk * 2], [cx - 7, 29 - atk * 2]
      ], BONE_MID, INK);
      px(ctx, cx - 5, 16 - atk * 2, 6, 5, BONE_HI);
      // Hollow weeping eye sockets with sickly necrotic glow
      px(ctx, cx - 5, 22 - atk * 2, 4, 4, INK);
      px(ctx, cx + 1, 22 - atk * 2, 4, 4, INK);
      px(ctx, cx - 4, 23 - atk * 2, 2, 2, "#a3e635");
      px(ctx, cx + 2, 23 - atk * 2, 2, 2, "#a3e635");
      // Nasal cavity & jagged teeth
      px(ctx, cx - 1, 26 - atk * 2, 2, 2, INK);
      px(ctx, cx - 4, 30 - atk * 2, 8, 2, INK);
      px(ctx, cx - 3, 30 - atk * 2, 1, 2, BONE_HI);
      px(ctx, cx - 1, 30 - atk * 2, 1, 2, BONE_HI);
      px(ctx, cx + 1, 30 - atk * 2, 1, 2, BONE_HI);
      px(ctx, cx + 3, 30 - atk * 2, 1, 2, BONE_HI);

      // Protruding curved rib bones & clutching skeletal hand
      poly(ctx, [[12, 34], [18, 32], [20, 35], [14, 38]], BONE_MID, INK);
      poly(ctx, [[11, 40], [18, 38], [19, 41], [12, 44]], BONE_SHADE, INK);
      poly(ctx, [[37, 33], [44, 30], [45, 33], [38, 36]], BONE_MID, INK);
      // Reaching skeletal claw arm on left (lunges forward on attack)
      poly(ctx, [
        [12 - atk * 5, 30], [4 - atk * 6, 25 - atk * 3], [6 - atk * 6, 22 - atk * 3],
        [14 - atk * 3, 27]
      ], BONE_HI, INK);
      // Glowing plague pustules
      px(ctx, 21, 39, 4, 4, "#65a30d");
      px(ctx, 22, 40, 2, 2, "#d9f99d");
      px(ctx, 35, 42, 3, 3, "#65a30d");
      px(ctx, 36, 42, 1, 1, "#d9f99d");
      return pair.c;
    }

    if (spriteKey === "enemy_goblin") {
      // SKELETAL REVENANT — hunched bone soldier in rusted iron & tattered burial rags with notched cleaver
      var hunch = atk ? 3 : 0;
      // Bony legs & rusted greaves
      px(ctx, cx - 8, 38, 4, 17, INK);
      px(ctx, cx - 7, 39, 2, 15, BONE_SHADE);
      px(ctx, cx + 4, 38, 4, 17, INK);
      px(ctx, cx + 5, 39, 2, 15, BONE_MID);
      px(ctx, cx - 9, 49, 6, 6, "#2c2a29");
      px(ctx, cx + 3, 49, 6, 6, "#2c2a29");

      // Tattered rotting burial shroud hanging behind
      poly(ctx, [
        [cx - 11, 20], [cx + 12, 19], [cx + 14, 46], [cx + 9, 42],
        [cx + 5, 48], [cx - 2, 43], [cx - 9, 47], [cx - 13, 38]
      ], "#2a2326", INK);
      px(ctx, cx - 9, 23, 5, 19, "#3d3035");

      // Exposed spine & ribcage
      px(ctx, cx - 6, 21, 12, 16, INK);
      px(ctx, cx - 1, 22, 2, 14, BONE_SHADE);
      for (var r = 0; r < 4; r++) {
        px(ctx, cx - 5, 22 + r * 3, 10, 2, r < 2 ? BONE_HI : BONE_MID);
        px(ctx, cx - 2, 23 + r * 3, 4, 1, INK);
      }

      // Rusted spiked iron pauldron on right shoulder
      poly(ctx, [
        [cx + 4, 17], [cx + 13, 18], [cx + 12, 26], [cx + 4, 24]
      ], "#4a3f3a", INK);
      poly(ctx, [[cx + 10, 17], [cx + 14, 11], [cx + 12, 19]], "#8a7568", INK);

      // Hunched grinning skull with deep hollow eye sockets & pale ember pinpricks
      poly(ctx, [
        [cx - 8 - hunch, 9], [cx - 1 - hunch, 5], [cx + 6 - hunch, 9],
        [cx + 6 - hunch, 18], [cx + 3 - hunch, 22], [cx - 5 - hunch, 22], [cx - 8 - hunch, 17]
      ], BONE_HI, INK);
      px(ctx, cx - 6 - hunch, 13, 4, 4, INK);
      px(ctx, cx + 1 - hunch, 13, 4, 4, INK);
      px(ctx, cx - 5 - hunch, 14, 2, 2, "#f59e0b");
      px(ctx, cx + 2 - hunch, 14, 2, 2, "#f59e0b");
      px(ctx, cx - 2 - hunch, 17, 2, 2, INK);
      // Snarling jaw
      px(ctx, cx - 5 - hunch, 19, 8, 3, INK);
      px(ctx, cx - 4 - hunch, 19, 1, 2, BONE_HI);
      px(ctx, cx - 2 - hunch, 19, 1, 2, BONE_HI);
      px(ctx, cx + 0 - hunch, 19, 1, 2, BONE_HI);
      px(ctx, cx + 2 - hunch, 19, 1, 2, BONE_HI);

      // Bony sword arm wielding huge notched bloodied iron cleaver
      if (atk) {
        poly(ctx, [[cx - 6, 24], [cx - 18, 28], [cx - 16, 32], [cx - 5, 27]], BONE_MID, INK);
        poly(ctx, [
          [cx - 16, 28], [cx - 26, 15], [cx - 22, 11], [cx - 12, 25]
        ], "#8a94a0", INK);
        px(ctx, cx - 23, 14, 4, 5, "#7f1d1d");
      } else {
        poly(ctx, [[cx - 6, 23], [cx - 15, 31], [cx - 12, 34], [cx - 4, 26]], BONE_MID, INK);
        poly(ctx, [
          [cx - 14, 30], [cx - 22, 16], [cx - 17, 13], [cx - 10, 29]
        ], "#7b8490", INK);
        px(ctx, cx - 19, 16, 3, 6, "#7f1d1d");
      }
      return pair.c;
    }

    if (spriteKey === "enemy_golem") {
      // OSSUARY BEHEMOTH — towering stitched-bone & frost-iron colossus with caged blue soul core
      // Massive frost-iron & bone legs
      poly(ctx, [[12, 42], [22, 42], [21, 56], [10, 56]], "#3b4757", INK);
      poly(ctx, [[34, 42], [44, 42], [46, 56], [35, 56]], "#3b4757", INK);
      px(ctx, 13, 45, 7, 4, BONE_SHADE);
      px(ctx, 36, 45, 7, 4, BONE_SHADE);

      // Colossal hunched ribcage torso
      poly(ctx, [
        [10, 16], [28, 10], [46, 16], [49, 36], [41, 45], [15, 45], [7, 36]
      ], "#25303f", INK);
      // Rib bars enclosing a glowing trapped frost-soul core
      px(ctx, 20, 22, 16, 15, "#0c1929");
      px(ctx, 23, 24, 10, 11, "#0284c7");
      px(ctx, 25, 26, 6, 7, "#7dd3fc");
      px(ctx, 27, 28, 2, 3, "#ffffff");
      for (var gr = 0; gr < 3; gr++) {
        poly(ctx, [[12, 23 + gr * 5], [24, 24 + gr * 5], [24, 26 + gr * 5], [12, 26 + gr * 5]], BONE_MID, INK);
        poly(ctx, [[44, 23 + gr * 5], [32, 24 + gr * 5], [32, 26 + gr * 5], [44, 26 + gr * 5]], BONE_MID, INK);
      }

      // Horned skull-helm sunken between massive jagged ice-bone shoulders
      poly(ctx, [[6, 15], [16, 9], [19, 20], [8, 23]], BONE_HI, INK);
      poly(ctx, [[50, 15], [40, 9], [37, 20], [48, 23]], BONE_HI, INK);
      poly(ctx, [[22, 10], [28, 6], [34, 10], [33, 20], [23, 20]], BONE_HI, INK);
      px(ctx, 24, 13, 3, 3, INK);
      px(ctx, 29, 13, 3, 3, INK);
      px(ctx, 25, 14, 2, 2, "#38bdf8");
      px(ctx, 30, 14, 2, 2, "#38bdf8");

      // Colossal chained fists (left fist slams forward on attack)
      var slam = atk ? 5 : 0;
      poly(ctx, [[3 - slam, 28 + slam], [12 - slam, 25], [13, 44], [4 - slam, 46]], "#4b5a6e", INK);
      px(ctx, 5 - slam, 39, 6, 5, BONE_MID);
      poly(ctx, [[44, 25], [53, 28], [52, 46], [43, 44]], "#4b5a6e", INK);
      px(ctx, 45, 39, 6, 5, BONE_MID);
      return pair.c;
    }

    if (spriteKey === "enemy_drake") {
      // BLIGHTWING WRAITH — gaunt skeletal wyvern/dread-fiend with tattered necrotic wings & storm arcs
      var flap = atk ? -4 : 0;
      // Left & right tattered bat-bone wings
      poly(ctx, [
        [24, 24], [6, 8 + flap], [3, 23 + flap], [11, 20 + flap],
        [9, 32], [17, 27], [22, 33]
      ], "#232638", INK);
      poly(ctx, [
        [32, 24], [50, 8 + flap], [53, 23 + flap], [45, 20 + flap],
        [47, 32], [39, 27], [34, 33]
      ], "#232638", INK);
      // Wing bone struts
      ctx.strokeStyle = BONE_MID;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(24, 24); ctx.lineTo(7, 10 + flap); ctx.lineTo(5, 22 + flap);
      ctx.moveTo(32, 24); ctx.lineTo(49, 10 + flap); ctx.lineTo(51, 22 + flap);
      ctx.stroke();

      // Skeletal serpentine spine & ribcage
      poly(ctx, [[24, 22], [32, 22], [30, 44], [26, 44]], "#1b1e2b", INK);
      for (var wr = 0; wr < 4; wr++) {
        px(ctx, 23, 24 + wr * 4, 10, 2, BONE_MID);
      }
      // Skeletal tail whipping below
      poly(ctx, [[27, 43], [31, 43], [38, 52], [30, 56], [24, 52]], BONE_SHADE, INK);

      // Elongated horned drake skull
      poly(ctx, [
        [cx - 7, 13], [cx - 11, 6], [cx - 3, 11], [cx + 3, 11], [cx + 11, 6], [cx + 7, 13],
        [cx + 5, 24], [cx, 28], [cx - 5, 24]
      ], BONE_HI, INK);
      px(ctx, cx - 4, 16, 3, 3, INK);
      px(ctx, cx + 1, 16, 3, 3, INK);
      px(ctx, cx - 3, 17, 2, 2, "#38bdf8");
      px(ctx, cx + 2, 17, 2, 2, "#38bdf8");
      // Crackling storm-lightning veins on wings
      px(ctx, 12, 16 + flap, 2, 2, "#a5f3fc");
      px(ctx, 43, 17 + flap, 2, 2, "#a5f3fc");
      if (cast || atk) {
        px(ctx, cx - 2, 25, 4, 3, "#7dd3fc");
      }
      return pair.c;
    }

    // HOLLOW SOVEREIGN (Boss) — Darkest Dungeon style crowned dread-lich/knight horror
    var bLift = cast ? -3 : 0;
    // Floating skull/sigil halo behind shoulders
    ctx.strokeStyle = "rgba(180, 120, 60, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, 24 + bLift, 20, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
    // 3 pale miniature skulls orbiting crown halo
    var haloPts = [[cx - 19, 17], [cx, 4], [cx + 19, 17]];
    for (var hs = 0; hs < haloPts.length; hs++) {
      px(ctx, haloPts[hs][0] - 2, haloPts[hs][1] - 2 + bLift, 5, 5, INK);
      px(ctx, haloPts[hs][0] - 1, haloPts[hs][1] - 1 + bLift, 3, 3, BONE_HI);
    }

    // Sweeping ragged crimson-and-black sovereign mantle
    poly(ctx, [
      [cx - 18, 22], [cx + 18, 22], [cx + 24, 64], [cx + 14, 59],
      [cx + 6, 67], [cx - 5, 61], [cx - 15, 67], [cx - 24, 62]
    ], "#290c14", INK);
    poly(ctx, [
      [cx - 13, 24], [cx + 13, 24], [cx + 16, 58], [cx - 16, 58]
    ], "#4c111e", null);

    // Blackened Gothic Plate & Exposed Rib-Cuirass
    poly(ctx, [
      [cx - 13, 23], [cx + 13, 23], [cx + 11, 52], [cx, 57], [cx - 11, 52]
    ], "#1e2430", INK);
    px(ctx, cx - 9, 27, 18, 12, "#0f131a");
    for (var br = 0; br < 4; br++) {
      px(ctx, cx - 8, 28 + br * 3, 16, 2, br === 0 ? "#c9a25e" : "#64748b");
    }
    // Glowing cursed core heart
    px(ctx, cx - 3, 31, 6, 6, "#991b1b");
    px(ctx, cx - 2, 32, 4, 4, "#f97316");
    px(ctx, cx - 1, 33, 2, 2, "#fef08a");

    // Cathedral-spire spiked pauldrons
    poly(ctx, [[cx - 23, 25], [cx - 15, 13], [cx - 9, 22], [cx - 12, 33], [cx - 21, 32]], "#333c4d", INK);
    poly(ctx, [[cx + 23, 25], [cx + 15, 13], [cx + 9, 22], [cx + 12, 33], [cx + 21, 32]], "#333c4d", INK);
    px(ctx, cx - 16, 16, 2, 8, "#c9a25e");
    px(ctx, cx + 15, 16, 2, 8, "#c9a25e");

    // Hollow Crowned Dread-Helm (deep abyssal face void with piercing burning eyes)
    poly(ctx, [
      [cx - 8, 12 + bLift], [cx - 7, 6 + bLift], [cx - 3, 10 + bLift],
      [cx, 4 + bLift], [cx + 3, 10 + bLift], [cx + 7, 6 + bLift],
      [cx + 8, 12 + bLift], [cx + 7, 24 + bLift], [cx, 27 + bLift], [cx - 7, 24 + bLift]
    ], "#272f3d", INK);
    px(ctx, cx - 5, 14 + bLift, 10, 9, "#050608");
    px(ctx, cx - 4, 17 + bLift, 3, 2, "#ef4444");
    px(ctx, cx + 1, 17 + bLift, 3, 2, "#ef4444");
    px(ctx, cx - 3, 17 + bLift, 1, 1, "#fef08a");
    px(ctx, cx + 2, 17 + bLift, 1, 1, "#fef08a");

    // Colossal Notched Cursed Greatsword
    if (atk) {
      poly(ctx, [
        [cx - 14, 34], [cx - 31, 12], [cx - 27, 8], [cx - 10, 31]
      ], "#94a3b8", INK);
      px(ctx, cx - 26, 13, 3, 10, "#ef4444");
      px(ctx, cx - 15, 31, 8, 3, "#c9a25e");
    } else {
      poly(ctx, [
        [cx - 16, 36], [cx - 26, 10], [cx - 22, 7], [cx - 12, 34]
      ], "#64748b", INK);
      px(ctx, cx - 22, 13, 2, 14, "#b91c1c");
      px(ctx, cx - 18, 34, 9, 3, "#c9a25e");
    }

    return pair.c;
  }

  // =========================================================================
  // WAYAY — STARTER COMPANION (water / phantom floating wisp, front + back)
  // =========================================================================
  function buildWayayBattleCanvas(pose, view) {
    var w = 56;
    var h = 60;
    var pair = makeCanvas(w, h);
    var ctx = pair.ctx;
    var p = pose || "idle";
    var back = view === "back";
    var atk = p === "attack" ? 1 : 0;
    var cast = p === "cast" ? 1 : 0;

    ctx.save();
    ctx.translate(atk ? 4 : 0, atk ? -3 : (cast ? -2 : 0));

    // Phantom aura (violet halo bleeding out of the noumenal)
    poly(ctx, [
      [28, 8], [41, 13], [49, 25], [50, 40], [43, 51], [30, 57],
      [18, 54], [8, 43], [6, 28], [14, 14]
    ], cast ? "rgba(192, 132, 252, 0.30)" : "rgba(167, 139, 250, 0.20)", null);

    // Drifting tail wisp
    poly(ctx, [[22, 45], [24, 52], [28, 59], [32, 52], [34, 45]], "#1d4ed8", INK);
    px(ctx, 26, 49, 4, 6, "#3b82f6");

    // Water body blob
    poly(ctx, [
      [28, 13], [38, 17], [45, 26], [46, 36], [42, 45], [35, 50],
      [28, 52], [21, 50], [14, 45], [10, 36], [11, 26], [18, 17]
    ], "#38bdf8", INK);

    // Shading + highlight
    poly(ctx, [[28, 13], [38, 17], [45, 26], [46, 36], [42, 45], [36, 48], [35, 36], [33, 22], [26, 15]], "#0284c7", null);
    poly(ctx, [[18, 21], [26, 16], [33, 18], [27, 24], [20, 27]], "#bae6fd", null);

    if (!back) {
      // Lighter belly + phantom core
      poly(ctx, [[21, 33], [33, 31], [36, 40], [30, 47], [21, 45], [18, 38]], "#7dd3fc", null);
      px(ctx, 25, 35, 6, 6, "#c084fc");
      px(ctx, 26, 36, 4, 4, "#e9d5ff");
      px(ctx, 27, 37, 2, 2, "#faf5ff");
      // Eyes
      px(ctx, 20, 26, 4, 6, INK);
      px(ctx, 32, 26, 4, 6, INK);
      px(ctx, 21, atk ? 27 : 28, 2, 3, atk ? "#f0abfc" : "#a5f3fc");
      px(ctx, 33, atk ? 27 : 28, 2, 3, atk ? "#f0abfc" : "#a5f3fc");
      // Droplet crest
      poly(ctx, [[28, 3], [32, 9], [28, 14], [24, 9]], "#e0f2fe", INK);
      px(ctx, 27, 7, 2, 4, "#7dd3fc");
    } else {
      // Back view: ridge, side fins and the core glowing through the body
      px(ctx, 27, 15, 2, 27, "#1d4ed8");
      px(ctx, 27, 18, 1, 20, "#3b82f6");
      poly(ctx, [[13, 31], [7, 26], [12, 38]], "#1e40af", INK);
      poly(ctx, [[43, 31], [49, 26], [44, 38]], "#1e40af", INK);
      px(ctx, 24, 34, 8, 8, "rgba(192, 132, 252, 0.45)");
      px(ctx, 26, 36, 4, 4, "rgba(233, 213, 255, 0.7)");
      // Back of the crest (a curled fin)
      poly(ctx, [[27, 5], [31, 11], [28, 14], [25, 11]], "#1e40af", INK);
      px(ctx, 27, 8, 2, 4, "#60a5fa");
    }

    // Floating motes
    px(ctx, 8, 18 + (atk ? -4 : 0), 2, 2, "#a5f3fc");
    px(ctx, 47, 44, 2, 2, "#c084fc");
    px(ctx, 12, 50, 2, 2, "#7dd3fc");

    // Attack: a needle of water stabs toward the enemy
    if (atk) {
      px(ctx, 44, 28, 9, 3, "#bae6fd");
      px(ctx, 51, 29, 4, 2, "#e0f2fe");
    }
    if (cast) {
      px(ctx, 15, 9, 2, 2, "#c084fc");
      px(ctx, 40, 12, 2, 2, "#c084fc");
    }

    ctx.restore();
    return pair.c;
  }

  // Back-view monsters: derived from the front battle art for now (mirrored + back-lit shadow)
  // so every current species has a usable back sprite in the companion slot.
  // Drop a hand-drawn PNG into SPRITE_OVERRIDES[spriteKey + "_back"] to replace any of them.
  function buildEnemyBackCanvas(spriteKey, pose) {
    var front = buildEnemyBattleCanvas(spriteKey, pose || "idle");
    var pair = makeCanvas(front.width, front.height);
    var ctx = pair.ctx;

    // Mirror the front art so the creature faces away from the camera.
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(front.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(front, 0, 0);
    ctx.restore();

    // Back-facing shadow wash (source-atop keeps the transparent background clean).
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "rgba(8, 10, 20, 0.42)";
    ctx.fillRect(0, 0, front.width, front.height);
    ctx.fillStyle = "rgba(148, 163, 184, 0.10)";
    ctx.fillRect(0, 0, front.width, Math.floor(front.height * 0.4));
    ctx.globalCompositeOperation = "source-over";
    return pair.c;
  }

  // =========================================================================
  // ROAMING INSTANCE MONSTER SPRITES (32x34, 4-Directional)
  // =========================================================================
  function buildEnemyDirectionalCanvas(spriteKey, dir, frame) {
    var w = 32;
    var h = 34;
    var pair = makeCanvas(w, h);
    var ctx = pair.ctx;
    var bob = frame % 2 === 1 ? -1 : 0;

    // Render scaled crisp miniature from the battle sprite + directional cues
    var base = spriteKey === "mon_wayay"
      ? buildWayayBattleCanvas("idle", "front")
      : buildEnemyBattleCanvas(spriteKey, "idle");
    ctx.save();
    if (dir === "right") {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.imageSmoothingEnabled = false;
    var padX = spriteKey === "enemy_sinistral" ? 0 : 2;
    var padY = spriteKey === "enemy_sinistral" ? 0 : 2;
    ctx.drawImage(base, padX, padY + bob, w - padX * 2, h - padY * 2);

    // Subtle back-view shroud darkening when facing away ('up')
    if (dir === "up") {
      ctx.fillStyle = "rgba(8, 10, 16, 0.42)";
      ctx.fillRect(6, 5 + bob, w - 12, 14);
    }
    ctx.restore();
    return pair.c;
  }

  function getOverrideImage(key) {
    var src = RPG.Render.SPRITE_OVERRIDES[key];
    if (!src) return null;
    if (typeof Image === "undefined") return null; // headless (node / smoke test)
    if (!customImages[key]) {
      var img = new Image();
      img.src = src;
      customImages[key] = img;
    }
    var loaded = customImages[key];
    return loaded.complete && loaded.naturalWidth > 0 ? loaded : null;
  }

  function paletteHash(palette) {
    if (!palette) return "";
    return (palette.hair || "") + "|" + (palette.cloak || "") + "|" + (palette.armor || "") + "|" + (palette.accent || "") + "|" + (palette.hood ? "1" : "0") +
      "|" + (palette.skin || "") + "|" + (palette.archetype || "") + "|" + (palette.body || "") +
      "|" + (palette.baseBody || "") + // D113: the base body (a / b) is part of the look
      // E11: equipped gear must key the cache or sprites go stale on equip/unequip.
      "|" + (palette.gearWeapon || "") + "|" + (palette.gearArmor || "") + "|" + (palette.gearAccessory || "");
  }

  // Main Battle Sprite Accessor
  // pose optional: "idle" | "attack" | "cast" | "hit"
  // view optional: "front" (default, enemy side) | "back" (hero-side companion monsters)
  // Back views look up SPRITE_OVERRIDES[spriteKey + "_back"] first, then fall back to generated art.
  function getSprite(spriteKey, palette, pose, view) {
    var p = pose || "idle";
    var isBack = view === "back";
    var baseKey = isBack ? spriteKey + "_back" : spriteKey;
    var overrideKey = p === "idle" ? baseKey : baseKey + "_" + p;
    var override = getOverrideImage(overrideKey) || (p === "idle" ? null : getOverrideImage(baseKey));
    if (!override && isBack && p !== "idle") {
      override = getOverrideImage(spriteKey + "_" + p);
    }
    if (override) return override;

    var isHero = spriteKey && spriteKey.indexOf("hero_") === 0;
    var cacheKey = baseKey + ":" + p + ":" + (isHero ? paletteHash(palette) : "mon") + (isBack ? ":back" : ":front");
    if (spriteCache[cacheKey]) return spriteCache[cacheKey];

    var canvas;
    if (spriteKey === "mon_wayay") {
      canvas = buildWayayBattleCanvas(p, isBack ? "back" : "front");
    } else if (isHero) {
      canvas = buildHeroBattleCanvas(spriteKey, palette, p);
    } else if (isBack) {
      canvas = buildEnemyBackCanvas(spriteKey, p);
    } else {
      canvas = buildEnemyBattleCanvas(spriteKey, p);
    }

    spriteCache[cacheKey] = canvas;
    return canvas;
  }

  // 4-Directional World/Instance Sprite Accessor
  function getDirectionalSprite(spriteKey, dir, frame, palette) {
    var safeDir = (dir === "up" || dir === "down" || dir === "left" || dir === "right") ? dir : "down";
    var safeFrame = frame ? 1 : 0;
    var overrideKey = "dir_" + spriteKey + "_" + safeDir + "_" + safeFrame;
    var override = getOverrideImage(overrideKey);
    if (override) return override;

    var isHumanoid = spriteKey && (spriteKey.indexOf("hero_") === 0 || spriteKey === "npc_villager");
    var cacheKey = "dir:" + spriteKey + ":" + safeDir + ":" + safeFrame + ":" + (isHumanoid ? paletteHash(palette) : "mon");
    if (spriteCache[cacheKey]) return spriteCache[cacheKey];

    var canvas = isHumanoid
      ? buildHeroDirectionalCanvas(spriteKey, safeDir, safeFrame, palette)
      : buildEnemyDirectionalCanvas(spriteKey, safeDir, safeFrame);

    spriteCache[cacheKey] = canvas;
    return canvas;
  }

  // (asset pass) Delivered PNG overrides are drawn at 1.5x the legacy canvas
  // grid (D90: 32x40 -> 48x60, 44x52 -> 66x78, 56x60 -> 84x90, 32x34 -> 48x51).
  // A renderer that sizes its dest rect from sprite.width / sprite.height must
  // divide by this; canvas art (no naturalWidth) keeps 1.
  var OVERRIDE_DENSITY = 1.5;
  function pixelDensity(sprite) {
    return sprite && sprite.naturalWidth ? OVERRIDE_DENSITY : 1;
  }

  RPG.Render.Sprites = {
    getSprite: getSprite,
    getDirectionalSprite: getDirectionalSprite,
    pixelDensity: pixelDensity,
    OVERRIDE_DENSITY: OVERRIDE_DENSITY
  };
})((window.RPG = window.RPG || {}));
