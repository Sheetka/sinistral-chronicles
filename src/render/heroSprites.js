(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // HERO SPRITES (E29-L2 / L3 / D91 · D92 · D94 · D97 · D98) — 1.5x pixel-art.
  // DEPTH PASS (D97/D98, the "reference rendering"): light from the top-left
  // at ~45° — a 1 px rim light (`pal.rim` / `pal.cloakRim`) on the sun-facing
  // edges, AO creases under the chin, pauldrons, gorget and belt, and a baked
  // ground shadow on its own layer (PixelKit.depthPass) falling to the lower
  // right so the ink outline wraps the hero only. Canvas sizes unchanged.
  //   world  : 48 x 60  (old 32x40  x 1.5)   dirs down/up/left/right, 2 frames
  //   battle : 66 x 78  (old 44x52  x 1.5)   poses idle/attack/cast/hit
  //   bust   : 90 x 90  (30x30 crop of the world down frame, x3)
  // One shared body routine per canvas size, driven by { armPose, leanPx, ... }
  // so the attack animation (L4) only has to feed it frame numbers later.
  // Palette = the hero visual from Avatar.getHeroVisual (cloak / armor / accent
  // / skin / hood / gearArmor), the same object sprites.js already receives.
  // =========================================================================
  function kit() { return RPG.Render.PixelKit || null; }

  var SIZES = {
    world: { w: 48, h: 60 },
    battle: { w: 66, h: 78 },
    bust: { src: 30, crop: 30, offX: 9, offY: 0, scale: 3, out: 90 }
  };

  var cache = {};

  function resolve(palette) {
    var PK = kit();
    var p = palette || {};
    var cloak = p.cloak || "#7f1d1d";
    var accent = p.accent || "#c9a25e";
    var pal = {
      cloak: cloak,
      cloakHi: PK.shade(cloak, 1.3),
      cloakLo: PK.shade(cloak, 0.56),
      armor: p.armor || "#9aa4b2",
      armorHi: PK.shade(p.armor || "#9aa4b2", 1.32),
      armorShade: PK.shade(p.armor || "#9aa4b2", 0.66),
      armorDark: PK.shade(p.armor || "#9aa4b2", 0.4),
      trim: accent,
      trimHi: PK.shade(accent, 1.32),
      steel: "#c8d2e0",
      steelHi: "#f1f5f9",
      steelShade: "#8996a8",
      leather: "#3a2920",
      leatherHi: "#5c4234",
      boot: "#241812",
      skin: p.skin || "#d8b499",
      skinShade: p.skinShade || "#a98268",
      hair: p.hair || "#4a2c24",
      hood: p.hood === undefined ? true : !!p.hood,
      archetype: p.archetype || "sword_shield"
    };
    // E11: an equipped armor piece drives the plate colours (knights_plate ...).
    var G = RPG.Render.GearLayers;
    if (p.gearArmor && G && G.getDescriptor) {
      var d = G.getDescriptor(p.gearArmor, "armor");
      if (d) {
        pal.armor = d.base;
        pal.armorHi = d.light;
        pal.armorShade = d.dark;
        pal.armorDark = PK.shade(d.dark, 0.6);
        if (d.trim) pal.trim = d.trim;
      }
    }
    // D97 rim lights — 1 px edges facing the top-left sun
    pal.rim = PK.shade(pal.armor, 1.6);
    pal.cloakRim = PK.shade(pal.cloak, 1.55);
    return pal;
  }

  function signature(p) {
    if (!p) return "";
    return [p.cloak, p.armor, p.accent, p.hair, p.skin, p.skinShade, p.hood ? "1" : "0",
      p.archetype, p.gearArmor, p.gearWeapon, p.gearAccessory].join("|");
  }

  // --- stepped blade along a direction, with crossguard, grip and pommel ----
  // (hx, hy) = the hand; (dx, dy) = unit direction; len = blade length in px.
  function sword(ctx, pal, hx, hy, dx, dy, len, th) {
    var px = kit().px;
    var nx = -dy, ny = dx;
    for (var i = 4; i <= len; i++) {
      for (var t = 0; t < th; t++) {
        px(ctx, hx + dx * i + nx * t, hy + dy * i + ny * t, 1, 1,
          t === 0 ? pal.steelHi : t === th - 1 ? pal.steelShade : pal.steel);
      }
    }
    // crossguard (across the blade) + brass quillons
    for (var g = -4; g <= 4; g++) {
      px(ctx, hx + dx * 3 + nx * g, hy + dy * 3 + ny * g, 2, 2, pal.trim);
    }
    px(ctx, hx + dx * 3 + nx * -4, hy + dy * 3 + ny * -4, 2, 2, pal.trimHi);
    // grip + pommel
    for (var k = 0; k <= 3; k++) {
      px(ctx, hx - dx * (k + 1), hy - dy * (k + 1), 2, 2, pal.leather);
    }
    px(ctx, hx - dx * 5 - 1, hy - dy * 5 - 1, 3, 3, pal.trim);
  }

  // --- hooded head, front view (down): 16 wide, hood + shadowed face --------
  function headDown(ctx, pal, cx, top) {
    var px = kit().px;
    for (var y = 0; y < 16; y++) {
      var half = Math.min(8, 5 + Math.floor(y * 0.75));
      px(ctx, cx - half, top + y, half * 2, 1, y < 3 ? pal.cloakHi : pal.cloakLo);
    }
    if (pal.hood) {
      // hood peak highlight + shadowed face opening
      px(ctx, cx - 5, top + 1, 4, 2, pal.cloakHi);
      px(ctx, cx - 4, top + 6, 9, 10, "#1a1216");
      px(ctx, cx - 3, top + 7, 7, 8, pal.skin);
      px(ctx, cx - 3, top + 7, 7, 1, pal.skinShade);   // brow shade under the hood
      px(ctx, cx - 3, top + 13, 7, 2, pal.skinShade);
      px(ctx, cx - 3, top + 9, 2, 2, "#141a22");
      px(ctx, cx + 2, top + 9, 2, 2, "#141a22");
      px(ctx, cx - 1, top + 11, 1, 2, pal.skinShade);
      px(ctx, cx - 2, top + 14, 4, 1, "#6b4a3a");
      px(ctx, cx - 5, top + 5, 10, 1, pal.cloakHi);
    } else {
      px(ctx, cx - 4, top + 5, 9, 9, pal.skin);
      px(ctx, cx - 5, top + 5, 10, 3, pal.hair);
      px(ctx, cx - 4, top + 12, 9, 2, pal.skinShade);
      px(ctx, cx - 3, top + 8, 2, 2, "#141a22");
      px(ctx, cx + 2, top + 8, 2, 2, "#141a22");
    }
  }

  // =========================================================================
  // WORLD BODY (48 x 60) — feet on y 56, centre x 24.
  // =========================================================================
  function worldBody(ctx, pal, o) {
    var K = kit();
    var px = K.px, poly = K.poly, ao = K.ao;
    var cx = 24, footY = 56;
    var step = o.frame ? 1 : 0;
    var bob = step ? -1 : 0;
    var up = o.dir === "up";
    var arm = pal.archetype === "sword_shield" || pal.archetype === "heavy_blade";

    // legs: greaves + boots, the step frame shifts the feet
    var lf = footY - 4 + (step ? -2 : 1);
    var rf = footY - 4 + (step ? 1 : -2);
    px(ctx, cx - 7, lf - 10, 6, 10, pal.armorShade);
    px(ctx, cx - 7, lf - 10, 2, 7, pal.armor);
    px(ctx, cx - 7, lf - 3, 6, 5, pal.boot);
    px(ctx, cx - 7, lf - 3, 6, 1, pal.leatherHi);
    px(ctx, cx + 1, rf - 10, 6, 10, pal.armorShade);
    px(ctx, cx + 1, rf - 10, 2, 7, pal.armor);
    px(ctx, cx + 1, rf - 3, 6, 5, pal.boot);
    px(ctx, cx + 1, rf - 3, 6, 1, pal.leatherHi);

    // cloak: dark mantle behind everything, ragged hem above the boots
    poly(ctx, [
      [cx - 10, 27 + bob], [cx + 10, 27 + bob],
      [cx + 13 + (step ? 1 : 0), footY - 6], [cx + 6, footY - 4],
      [cx - 6, footY - 4], [cx - 13 - (step ? 1 : 0), footY - 6]
    ], pal.cloakLo);
    px(ctx, cx - 9, 29 + bob, 4, 17, pal.cloak);
    px(ctx, cx + 5, 31 + bob, 4, 15, pal.cloak);
    px(ctx, cx - 1, 33 + bob, 1, 15, pal.cloakLo);

    // torso — the back view is covered by the cloak
    if (up) {
      px(ctx, cx - 8, 26 + bob, 16, 16, pal.cloak);
      px(ctx, cx - 7, 27 + bob, 6, 14, pal.cloakHi);
      px(ctx, cx + 3, 28 + bob, 4, 13, pal.cloakLo);
      px(ctx, cx - 6, 30 + bob, 12, 2, pal.leather);
      px(ctx, cx - 1, 30 + bob, 2, 2, pal.trim);
    } else {
      px(ctx, cx - 8, 26 + bob, 16, 16, pal.armor);
      px(ctx, cx - 8, 26 + bob, 6, 12, pal.armorHi);
      px(ctx, cx + 3, 26 + bob, 5, 16, pal.armorShade);
      px(ctx, cx - 2, 28 + bob, 4, 14, pal.cloak);
      px(ctx, cx - 1, 32 + bob, 2, 4, pal.trim);
      px(ctx, cx - 8, 38 + bob, 16, 3, pal.leather);
      px(ctx, cx - 2, 38 + bob, 4, 3, pal.trim);
      px(ctx, cx - 6, 25 + bob, 12, 2, pal.trim);
    }

    // pauldrons + arms
    poly(ctx, [[cx - 12, 27 + bob], [cx - 6, 24 + bob], [cx - 5, 32 + bob], [cx - 11, 32 + bob]], pal.armor);
    px(ctx, cx - 10, 27 + bob, 4, 2, pal.armorHi);
    poly(ctx, [[cx + 6, 24 + bob], [cx + 12, 27 + bob], [cx + 11, 32 + bob], [cx + 5, 32 + bob]], pal.armor);
    px(ctx, cx + 7, 27 + bob, 4, 2, pal.armorHi);
    px(ctx, cx - 13, 33 + bob, 4, 8, pal.armorShade);
    px(ctx, cx - 13, 38 + bob, 4, 3, pal.leather);

    // head
    if (up) {
      for (var hy = 0; hy < 16; hy++) {
        var hh = Math.min(8, 5 + Math.floor(hy * 0.75));
        px(ctx, cx - hh, 8 + bob + hy, hh * 2, 1, hy < 4 ? pal.cloakHi : pal.cloakLo);
      }
      px(ctx, cx - 4, 12 + bob, 8, 3, pal.cloak);
      px(ctx, cx - 8, 22 + bob, 16, 2, pal.cloakLo);
    } else {
      headDown(ctx, pal, cx, 8 + bob);
    }

    // shield on the off hand
    if (arm) {
      var sy = 27 + bob;
      for (var i = 0; i < 20; i++) {
        var half = i < 13 ? 6 : Math.max(1, Math.round(6 * (20 - i) / 7));
        px(ctx, cx - 12 - half, sy + i, half * 2, 1, pal.armorShade);
        px(ctx, cx - 12 - half, sy + i, 2, 1, pal.armor);
        px(ctx, cx + 12 - half - 2, sy + i, 2, 1, pal.armorDark);
      }
      px(ctx, cx - 13, sy + 4, 2, 11, pal.cloak);
      px(ctx, cx - 15, sy + 8, 5, 5, pal.trim);
      px(ctx, cx - 15, sy + 8, 2, 2, pal.trimHi);
    }

    // depth pass (D97): rim light on the sun-facing top-left edges, AO creases
    // under the chin, the pauldrons and the belt, and the shield's shade on
    // the breastplate
    px(ctx, cx - 12, 27 + bob, 1, 5, pal.rim);          // near pauldron rim
    px(ctx, cx - 13, 33 + bob, 1, 8, pal.rim);          // arm rim
    if (!up) {
      px(ctx, cx - 8, 26 + bob, 1, 12, pal.rim);        // breastplate rim
      ao(ctx, cx - 6, 24 + bob, 12, 3, 0.30);           // chin shadow
      ao(ctx, cx - 2, 41 + bob, 4, 2, 0.22);            // belt crease
    } else {
      px(ctx, cx - 8, 27 + bob, 1, 13, pal.cloakRim);   // mantle ridge rim
      ao(ctx, cx - 6, 24 + bob, 12, 3, 0.26);
    }
    ao(ctx, cx - 11, 32 + bob, 6, 2, 0.26);             // pauldron -> arm
    ao(ctx, cx + 5, 32 + bob, 6, 2, 0.22);
    if (arm) {
      px(ctx, cx - 18, 27 + bob, 1, 13, pal.rim);       // shield edge rim
      ao(ctx, cx - 7, 29 + bob, 4, 16, 0.24);           // shield shade on the body
    }

    // sword (skipped for the portrait crop — the blade would fill the bust)
    if (!up && !o.noSword) sword(ctx, pal, cx + 11, 40 + bob, 0, -1, 30, 3);
  }

  // Side view (facing right — `left` is this canvas mirrored).
  function worldSide(ctx, pal, o) {
    var K = kit();
    var px = K.px, poly = K.poly, ao = K.ao;
    var cx = 24;
    var step = o.frame ? 1 : 0;
    var bob = step ? -1 : 0;

    // back leg trails, front leg leads
    px(ctx, cx - 7, 42, 5, 10, pal.armorShade);
    px(ctx, cx - 7, 49, 5, 5, pal.boot);
    px(ctx, cx + 1, 42 - (step ? 1 : 0), 5, 11, pal.armorShade);
    px(ctx, cx + 1, 42 - (step ? 1 : 0), 2, 7, pal.armor);
    px(ctx, cx + 1, 50 - (step ? 1 : 0), 7, 4, pal.boot);
    px(ctx, cx + 1, 50 - (step ? 1 : 0), 7, 1, pal.leatherHi);

    // cloak trailing behind
    poly(ctx, [[cx - 8, 26 + bob], [cx + 2, 26 + bob], [cx + 1, 48], [cx - 6, 52], [cx - 13, 50]], pal.cloakLo);
    px(ctx, cx - 7, 29 + bob, 4, 17, pal.cloak);

    // torso
    px(ctx, cx - 6, 26 + bob, 12, 16, pal.armor);
    px(ctx, cx - 6, 26 + bob, 3, 13, pal.armorHi);
    px(ctx, cx + 3, 28 + bob, 3, 14, pal.armorShade);
    px(ctx, cx - 2, 28 + bob, 3, 13, pal.cloak);
    px(ctx, cx - 6, 38 + bob, 12, 3, pal.leather);
    px(ctx, cx - 1, 38 + bob, 3, 3, pal.trim);
    px(ctx, cx - 5, 25 + bob, 10, 2, pal.trim);

    // near pauldron + forward arm
    poly(ctx, [[cx - 8, 27 + bob], [cx - 1, 24 + bob], [cx + 1, 32 + bob], [cx - 7, 32 + bob]], pal.armor);
    px(ctx, cx - 6, 27 + bob, 4, 2, pal.armorHi);
    px(ctx, cx + 2, 31 + bob, 6, 5, pal.armorShade);
    px(ctx, cx + 6, 33 + bob, 4, 4, pal.leather);

    // hooded head in profile, hood peak to the right
    for (var y = 0; y < 16; y++) {
      var hl = y < 3 ? cx - 5 : cx - 7;
      var hr = (y >= 3 && y <= 10) ? cx + 6 : cx + 4;
      px(ctx, hl, 8 + bob + y, hr - hl, 1, y < 4 ? pal.cloakHi : pal.cloakLo);
    }
    px(ctx, cx + 1, 14 + bob, 5, 8, pal.skin);
    px(ctx, cx + 1, 20 + bob, 5, 2, pal.skinShade);
    px(ctx, cx + 3, 15 + bob, 2, 2, "#141a22");
    px(ctx, cx + 5, 17 + bob, 2, 2, pal.skinShade);
    px(ctx, cx - 5, 13 + bob, 6, 1, pal.cloakHi);

    // sword held forward, blade upright
    sword(ctx, pal, cx + 10, 34 + bob, 0, -1, 28, 3);
    // shield slung on the near arm (profile sliver)
    px(ctx, cx - 10, 30 + bob, 4, 16, pal.armorShade);
    px(ctx, cx - 10, 30 + bob, 1, 16, pal.armor);
    px(ctx, cx - 9, 34 + bob, 2, 8, pal.cloak);
    px(ctx, cx - 10, 38 + bob, 4, 2, pal.trim);

    // depth pass (D97): sun-side rim on the leading edges, AO under the hood
    // and the slung shield, boot contact crease
    px(ctx, cx - 6, 26 + bob, 1, 12, pal.rim);          // breastplate rim
    px(ctx, cx - 5, 25 + bob, 10, 1, pal.trimHi);       // collar top light
    px(ctx, cx - 7, 11 + bob, 1, 12, pal.cloakRim);     // hood back rim
    px(ctx, cx - 8, 27 + bob, 1, 4, pal.rim);           // pauldron rim
    ao(ctx, cx - 4, 23 + bob, 9, 3, 0.28);              // hood shadow on the chest
    ao(ctx, cx - 10, 46 + bob, 4, 2, 0.24);             // sling crease
    ao(ctx, cx - 7, 48, 5, 2, 0.22);                    // back leg in the cloak shade
  }

  // Baked ground shadow (D98) for the world hero: a flattened two-step oval
  // falling to the lower-right (it mirrors with the sprite for `left`). Feet
  // sit on y 56, leaving 4 px of floor room below them.
  function worldShadow(ctx, dir) {
    var side = dir === "right" || dir === "left";
    kit().castShadow(ctx, side ? 27 : 25, 57, side ? 12 : 13, 3, 0.30);
  }

  // Cached world sprite. dir: down | up | left | right (left = mirrored right).
  function world(palette, dir, frame) {
    var K = kit();
    if (!K) return null;
    var d = (dir === "up" || dir === "left" || dir === "right") ? dir : "down";
    var f = frame ? 1 : 0;
    var key = "w:" + d + ":" + f + ":" + signature(palette);
    if (cache[key]) return cache[key];
    var pal = resolve(palette);
    var art = K.makeCanvas(SIZES.world.w, SIZES.world.h);
    if (d === "right" || d === "left") worldSide(art.ctx, pal, { frame: f });
    else worldBody(art.ctx, pal, { dir: d, frame: f });
    var sh = K.makeCanvas(SIZES.world.w, SIZES.world.h);
    worldShadow(sh.ctx, d);
    var out = K.depthPass(art.c, sh.c, K.INK);
    cache[key] = d === "left" ? K.flipped(out) : out;
    return cache[key];
  }

  // Portrait source (D91): the 30x30 top-centre crop of the world down frame,
  // scaled x3 -> 90 x 90. Replaces the old 20x20 crop x4 = 80 x 80.
  function bust(palette) {
    var K = kit();
    if (!K) return null;
    var key = "b:" + signature(palette);
    if (cache[key]) return cache[key];
    // head crop drawn without the sword: the 30 px crop now reaches the blade column
    var art = K.makeCanvas(SIZES.world.w, SIZES.world.h);
    worldBody(art.ctx, resolve(palette), { dir: "down", frame: 0, noSword: true });
    var out = K.outlined(art.c, K.INK);
    var B = SIZES.bust;
    cache[key] = K.crop(out, B.offX, B.offY, B.crop, B.crop, B.scale);
    return cache[key];
  }

  // @@BATTLE@@

  // =========================================================================
  // BATTLE BODY (66 x 78) — feet on y 72, centre x 33. Poses idle/attack/cast/hit.
  // =========================================================================
  var POSE = {
    //            leanX leanY billow  sword: [dxFromCx, hy, dirX, dirY, len]
    idle:   { leanX: 0,  leanY: 0,  billow: 0,   sw: [17, 44, 0, -1, 34] },
    attack: { leanX: 3,  leanY: -3, billow: -10, sw: [9, 42, 0.55, -0.835, 29] },
    cast:   { leanX: 1,  leanY: -2, billow: -6,  sw: [14, 38, 0.2, -0.98, 30] },
    hit:    { leanX: -5, leanY: 2,  billow: 0,   sw: [14, 48, 0.86, 0.5, 22] }
  };

  function headBattle(ctx, pal, cx, top) {
    var px = kit().px;
    for (var y = 0; y < 20; y++) {
      var half = Math.min(10, 6 + Math.floor(y * 0.62));
      px(ctx, cx - half, top + y, half * 2, 1, y < 4 ? pal.cloakHi : pal.cloakLo);
    }
    if (pal.hood) {
      px(ctx, cx - 6, top + 7, 13, 13, "#1a1216");
      px(ctx, cx - 5, top + 8, 11, 11, pal.skin);
      px(ctx, cx - 5, top + 8, 11, 1, pal.skinShade);   // brow shade under the hood
      px(ctx, cx - 5, top + 16, 11, 3, pal.skinShade);
      px(ctx, cx - 4, top + 11, 3, 3, "#141a22");
      px(ctx, cx + 2, top + 11, 3, 3, "#141a22");
      px(ctx, cx - 1, top + 14, 2, 3, pal.skinShade);
      px(ctx, cx - 3, top + 18, 6, 1, "#6b4a3a");
      px(ctx, cx - 7, top + 6, 14, 1, pal.cloakHi);
      px(ctx, cx - 6, top + 1, 5, 3, pal.cloakHi);
    } else {
      px(ctx, cx - 6, top + 7, 13, 12, pal.skin);
      px(ctx, cx - 7, top + 6, 14, 4, pal.hair);
      px(ctx, cx - 5, top + 15, 11, 4, pal.skinShade);
      px(ctx, cx - 4, top + 11, 3, 3, "#141a22");
      px(ctx, cx + 2, top + 11, 3, 3, "#141a22");
    }
  }

  function battleBody(ctx, pal, o) {
    var K = kit();
    var px = K.px, poly = K.poly, ell = K.ell, ao = K.ao;
    var P = POSE[o.pose] || POSE.idle;
    var cx = 33 + P.leanX;
    var leanY = P.leanY;
    var billow = P.billow;
    var sw = P.sw;

    // legs + boots
    px(ctx, cx - 13, 51 + leanY, 9, 14, pal.armorShade);
    px(ctx, cx - 13, 51 + leanY, 3, 10, pal.armor);
    px(ctx, cx - 14, 63 + leanY, 11, 9, pal.boot);
    px(ctx, cx - 14, 63 + leanY, 11, 2, pal.leatherHi);
    px(ctx, cx + 4, 51 + leanY, 9, 14, pal.armorShade);
    px(ctx, cx + 4, 51 + leanY, 3, 10, pal.armor);
    px(ctx, cx + 3, 64 + leanY, 11, 8, pal.boot);
    px(ctx, cx + 3, 64 + leanY, 11, 2, pal.leatherHi);

    // sweeping cloak — billows away from the swing
    poly(ctx, [
      [cx - 14, 32 + leanY], [cx + 13, 32 + leanY],
      [cx + 16, 62 + leanY], [cx + 8, 70 + leanY],
      [cx - 16 + billow, 66 + leanY], [cx - 20 + billow * 0.5, 46 + leanY]
    ], pal.cloakLo);
    poly(ctx, [
      [cx - 12, 33 + leanY], [cx + 10, 33 + leanY],
      [cx + 12, 60 + leanY], [cx - 12 + billow * 0.6, 62 + leanY]
    ], pal.cloak);
    px(ctx, cx - 12, 36 + leanY, 4, 22, pal.cloakHi);
    px(ctx, cx + 4, 38 + leanY, 4, 22, pal.cloakLo);

    // armored torso: breastplate, tabard, belt, buckle
    px(ctx, cx - 12, 30 + leanY, 24, 24, pal.armor);
    px(ctx, cx - 12, 30 + leanY, 9, 18, pal.armorHi);
    px(ctx, cx + 5, 32 + leanY, 7, 22, pal.armorShade);
    px(ctx, cx - 4, 33 + leanY, 8, 21, pal.cloak);
    px(ctx, cx - 2, 40 + leanY, 4, 6, pal.trim);
    px(ctx, cx - 1, 41 + leanY, 2, 3, pal.trimHi);
    px(ctx, cx - 12, 47 + leanY, 24, 5, pal.leather);
    px(ctx, cx - 4, 47 + leanY, 8, 5, pal.trim);
    px(ctx, cx - 2, 48 + leanY, 4, 3, "#2b1d16");

    // sculpted pauldrons
    poly(ctx, [[cx - 19, 33 + leanY], [cx - 9, 29 + leanY], [cx - 7, 42 + leanY], [cx - 17, 42 + leanY]], pal.armor);
    px(ctx, cx - 16, 33 + leanY, 6, 3, pal.armorHi);
    poly(ctx, [[cx + 9, 29 + leanY], [cx + 19, 33 + leanY], [cx + 17, 42 + leanY], [cx + 7, 42 + leanY]], pal.armor);
    px(ctx, cx + 10, 33 + leanY, 6, 3, pal.armorHi);

    // kite shield on the off hand
    var sx0 = cx - 21, sy0 = 38 + leanY;
    for (var i = 0; i < 23; i++) {
      var half = i < 15 ? 6 : Math.max(1, Math.round(6 * (23 - i) / 8));
      px(ctx, sx0 + 6 - half, sy0 + i, half * 2, 1, pal.armorShade);
      px(ctx, sx0 + 6 - half, sy0 + i, 3, 1, pal.armor);
      px(ctx, sx0 + 6 + half - 3, sy0 + i, 3, 1, pal.armorDark);
    }
    px(ctx, sx0 + 4, sy0 + 5, 5, 14, pal.cloak);
    px(ctx, sx0 + 3, sy0 + 9, 7, 7, pal.trim);
    px(ctx, sx0 + 4, sy0 + 10, 3, 3, pal.trimHi);

    // sword arm
    px(ctx, cx + 12, 36 + leanY, 6, 14, pal.armorShade);
    px(ctx, cx + 12, 36 + leanY, 2, 12, pal.armor);
    px(ctx, cx + 11, 46 + leanY, 8, 6, pal.leather);

    // head + gorget
    headBattle(ctx, pal, cx, 9 + leanY);
    px(ctx, cx - 9, 28 + leanY, 18, 3, pal.trim);
    px(ctx, cx - 9, 28 + leanY, 18, 1, pal.trimHi);

    // depth pass (D97): rim light on the sun-facing top-left edges, AO creases
    // under the gorget, the belt and the pauldrons, and the shield's shade
    px(ctx, cx - 18, 34 + leanY, 1, 8, pal.rim);          // shield-side pauldron rim
    px(ctx, cx - 12, 30 + leanY, 1, 4, pal.rim);          // breastplate rim
    px(ctx, cx + 9, 29 + leanY, 1, 3, pal.rim);           // far pauldron rim
    px(ctx, sx0, sy0, 1, 15, pal.rim);                    // kite shield edge rim
    ao(ctx, cx - 7, 31 + leanY, 14, 2, 0.28);             // gorget crease
    ao(ctx, cx - 12, 52 + leanY, 24, 3, 0.26);            // belt shadow on the tassets
    ao(ctx, cx + 8, 34 + leanY, 6, 2, 0.22);              // far pauldron -> chest
    ao(ctx, cx - 9, sy0 + 2, 3, 20, 0.24);                // shield shade on the tabard

    // cast: a small warm sparkle at the blade tip
    var hx = cx + sw[0], hy = sw[1] + leanY;
    if (o.pose === "cast") {
      var tipX = hx + sw[2] * sw[4], tipY = hy + sw[3] * sw[4];
      ell(ctx, tipX, tipY, 4, 4, K.rgba("#fff7d6", 0.45));
      ell(ctx, tipX, tipY, 2, 2, "#fffbe8");
    }
    sword(ctx, pal, hx, hy, sw[2], sw[3], sw[4], 4);
  }

  // Baked ground shadow (D98) for the battle hero: feet sit on y 72 with 6 px
  // of floor room below; the shadow leans with the pose.
  function battleShadow(ctx, pose) {
    var P = POSE[pose] || POSE.idle;
    kit().castShadow(ctx, 35 + P.leanX, 73, 18, 3, 0.32);
  }

  // Cached battle sprite. pose: idle | attack | cast | hit.
  function battle(palette, pose) {
    var K = kit();
    if (!K) return null;
    var p = POSE[pose] ? pose : "idle";
    var key = "battle:" + p + ":" + signature(palette);
    if (cache[key]) return cache[key];
    var art = K.makeCanvas(SIZES.battle.w, SIZES.battle.h);
    battleBody(art.ctx, resolve(palette), { pose: p });
    var sh = K.makeCanvas(SIZES.battle.w, SIZES.battle.h);
    battleShadow(sh.ctx, p);
    cache[key] = K.depthPass(art.c, sh.c, K.INK);
    return cache[key];
  }

  RPG.Render.HeroSprites = {
    SIZES: SIZES,
    POSES: ["idle", "attack", "cast", "hit"],
    world: world,
    battle: battle,
    bust: bust
  };
})((window.RPG = window.RPG || {}));
