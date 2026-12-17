(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // MONSTER SPRITES (E29-L5 / D93 · D97 · D98) — 1.5x pixel-art monsters.
  //   battle : 84 x 90   (old 56x60 x 1.5)   poses idle / attack
  //   boss   : 102 x 108 (old 68x72 x 1.5)
  //   roam   : 48 x 51   (42x45 art + 3 px pad, integer — old 32x34)
  // DEPTH PASS (D97/D98): the creature stays FRONT-FACING; light from the
  // top-left — lit goo crown + wet rim glints, belly and right flank in shade,
  // ribs that wrap the flanks (lit top edge, deep under-edge), the skull dome
  // shaded lower-right with its brow overhanging the sockets, the near claw
  // big and lit with its shadow on the body, the far claw smaller + cooler,
  // and a baked ground shadow to the lower-right under the ink-outlined art.
  // Session A carries ONE sample species: Blighted Carrion (enemy_slime) — the
  // rest follow in layer L5. Keys accept either the spriteKey ("enemy_slime")
  // or the monster id ("blighted_carrion"); anything unknown returns null.
  // =========================================================================
  function kit() { return RPG.Render.PixelKit || null; }

  var SIZES = {
    battle: { w: 84, h: 90 },
    boss: { w: 102, h: 108 },
    roam: { w: 48, h: 51, art: 42, pad: 3 }
  };

  var SPECIES = { enemy_slime: "blighted_carrion", blighted_carrion: "blighted_carrion" };

  // Blighted Carrion palette (kept from the 1x sprite so the creature reads the same)
  var BONE_MID = "#bfb397";
  var BONE_HI = "#e6dec8";
  var BONE_SHADE = "#7b715c";
  var BONE_FAR = "#5c5443";

  var cache = {};

  // --- BLIGHTED CARRION — writhing corpse-ooze, ribcage + weeping skull -----
  // Mass centred on x 42 and fixed; the skull / claw lunge with `atk`.
  function drawCarrion(ctx, o) {
    var K = kit();
    var px = K.px, poly = K.poly, ell = K.ell, ao = K.ao;
    var atk = o.atk ? 1 : 0;
    var M = 42;
    var cx = 42 - atk * 4;
    var rib = K.ramp(BONE_MID);

    // gooey mass: deepest tone first, then the mid body rolls to the top-left
    ell(ctx, M, 54, 36, 26, "#253022");
    ell(ctx, M, 40, 26, 20, "#253022");
    ell(ctx, M, 70, 34, 12, "#253022");
    ell(ctx, M, 56, 31, 22, "#3b4a2f");
    ell(ctx, M, 42, 21, 16, "#3b4a2f");
    ell(ctx, M, 70, 29, 9, "#3b4a2f");
    // D98 stepped depth: right flank + belly turn away from the top-left sun
    ell(ctx, M + 18, 64, 18, 16, K.rgba("#090b10", 0.20));
    ell(ctx, M + 2, 78, 30, 6, K.rgba("#090b10", 0.24));
    // wet rot highlights on the sunlit crown + a rim glint on the silhouette
    ell(ctx, M - 12, 38, 9, 5, "#55683d");
    ell(ctx, M - 20, 44, 6, 4, "#55683d");
    px(ctx, M - 18, 34, 5, 3, "#6f8a50");
    px(ctx, M - 21, 40, 3, 2, "#6f8a50");
    px(ctx, M - 25, 36, 2, 2, "#8aa862");
    // dark crevices
    ell(ctx, M + 5, 58, 14, 11, "#1a2218");
    px(ctx, M - 22, 66, 44, 6, "#1d261a");
    ell(ctx, M, 76, 26, 5, "#1d261a");
    // drips around the base
    ell(ctx, M - 34, 76, 4, 3, "#253022");
    ell(ctx, M + 33, 75, 4, 3, "#253022");
    ell(ctx, M + 20, 81, 3, 2, "#1d261a");

    // protruding ribs — curved bones WRAPPING the flanks: three per side, the
    // left pair catches the sun (lit top edge), the right pair cooler + darker
    for (var r = 0; r < 3; r++) {
      var ry0 = 48 + r * 7;
      poly(ctx, [[cx - 14, ry0 + 3], [cx - 24, ry0 - 1], [cx - 31, ry0 - 2],
        [cx - 31, ry0 + 2], [cx - 24, ry0 + 4], [cx - 14, ry0 + 7]], rib.base);
      px(ctx, cx - 30, ry0 - 1, 14, 1, BONE_HI);            // sunlit ridge
      px(ctx, cx - 28, ry0 + 3, 13, 1, BONE_SHADE);         // under-edge
      px(ctx, cx - 32, ry0, 2, 3, BONE_HI);                 // wrapping tip
      poly(ctx, [[cx + 14, ry0 + 4], [cx + 24, ry0 + 1], [cx + 30, ry0],
        [cx + 30, ry0 + 3], [cx + 24, ry0 + 5], [cx + 14, ry0 + 8]], BONE_SHADE);
      px(ctx, cx + 16, ry0 + 3, 12, 1, rib.lo);
      px(ctx, cx + 28, ry0 + 1, 2, 2, BONE_FAR);            // far tip in shade
    }

    // embedded cracked skull — dome lit top-left, shaded lower-right, the brow
    // overhanging the sockets, a wet highlight on the crown
    var top = 15 - atk * 3;
    ell(ctx, cx, top + 12, 13, 13, BONE_MID);
    ell(ctx, cx + 3, top + 15, 11, 10, BONE_SHADE);
    ell(ctx, cx - 1, top + 11, 11, 11, BONE_MID);
    ell(ctx, cx - 5, top + 8, 7, 6, BONE_HI);
    px(ctx, cx - 9, top + 5, 4, 2, BONE_HI);
    px(ctx, cx + 4, top + 2, 1, 5, BONE_SHADE);
    px(ctx, cx + 5, top + 7, 1, 3, BONE_SHADE);
    px(ctx, cx - 8, top + 22, 16, 9, BONE_MID);
    px(ctx, cx + 3, top + 22, 5, 9, BONE_SHADE);            // jaw in shade
    px(ctx, cx - 6, top + 29, 12, 3, BONE_MID);
    px(ctx, cx - 9, top + 11, 19, 2, K.rgba("#090b10", 0.34));  // brow overhang
    // hollow weeping eye sockets with a necrotic glow, rot tears down the cheek
    px(ctx, cx - 8, top + 13, 7, 7, "#090b10");
    px(ctx, cx + 2, top + 13, 7, 7, "#090b10");
    px(ctx, cx - 6, top + 15, 3, 3, "#a3e635");
    px(ctx, cx + 4, top + 15, 3, 3, "#a3e635");
    px(ctx, cx - 5, top + 16, 1, 1, "#d9f99d");
    px(ctx, cx + 5, top + 16, 1, 1, "#d9f99d");
    px(ctx, cx - 7, top + 20, 2, 5, "#2b3a1c");
    // nasal cavity + jagged teeth
    px(ctx, cx - 1, top + 21, 3, 3, "#090b10");
    px(ctx, cx - 6, top + 25, 13, 4, "#090b10");
    for (var t = -5; t < 6; t += 3) px(ctx, cx + t, top + 25, 2, 4, BONE_HI);
    ao(ctx, cx - 8, top + 32, 16, 4, 0.28);                  // jaw shadow on the mass

    // far claw (right): smaller, darker, cooler — sits behind the pustules
    poly(ctx, [[cx + 26, 54], [cx + 33, 48], [cx + 35, 42], [cx + 30, 48], [cx + 24, 50]], BONE_FAR);
    px(ctx, cx + 30, 44, 2, 8, BONE_SHADE);
    ao(ctx, cx + 25, 48, 10, 6, 0.22);

    // near claw (left): big, lit, three talons, its shadow cast on the body
    var claw = cx - 22 - atk * 4;
    poly(ctx, [[claw + 6, 52], [claw - 2, 44], [claw - 8, 36], [claw - 4, 33],
      [claw + 3, 40], [claw + 10, 46]], BONE_MID);
    poly(ctx, [[claw - 8, 35], [claw - 8, 26], [claw - 4, 31]], BONE_HI);
    poly(ctx, [[claw - 3, 32], [claw - 1, 21], [claw + 2, 29]], BONE_HI);
    poly(ctx, [[claw + 3, 37], [claw + 8, 29], [claw + 9, 36]], BONE_MID);
    px(ctx, claw - 7, 36, 5, 2, BONE_HI);
    px(ctx, claw - 6, 40, 9, 2, BONE_SHADE);
    ao(ctx, claw - 1, 46, 14, 8, 0.30);

    // glowing plague pustules — lit core + a shade ring on the right
    px(ctx, cx + 6, 62, 7, 7, "#65a30d");
    px(ctx, cx + 10, 62, 3, 7, "#4d7c0f");
    px(ctx, cx + 8, 64, 3, 3, "#d9f99d");
    px(ctx, cx + 26, 68, 6, 6, "#65a30d");
    px(ctx, cx + 28, 70, 2, 2, "#d9f99d");
    px(ctx, cx - 2, 70, 5, 5, "#65a30d");
    px(ctx, cx + 1, 70, 2, 5, "#4d7c0f");
    px(ctx, cx, 72, 2, 2, "#d9f99d");
  }

  // Baked ground shadow (D98) for the Carrion: a wide two-step oval thrown to
  // the lower-right from the base, clipped to the canvas.
  function carrionShadow(ctx) {
    var K = kit();
    K.castShadow(ctx, 47, 80, 36, 7, 0.28);
    K.castShadow(ctx, 58, 86, 24, 4, 0.20);
  }

  // Cached battle sprite. species: spriteKey or monster id; pose: idle | attack.
  function battle(species, pose) {
    var K = kit();
    if (!K) return null;
    var id = SPECIES[species];
    if (!id) return null;
    var p = pose === "attack" ? "attack" : "idle";
    var key = "b:" + id + ":" + p;
    if (cache[key]) return cache[key];
    var s = SIZES.battle;
    var art = K.makeCanvas(s.w, s.h);
    drawCarrion(art.ctx, { atk: p === "attack" ? 1 : 0 });
    var sh = K.makeCanvas(s.w, s.h);
    carrionShadow(sh.ctx);
    cache[key] = K.depthPass(art.c, sh.c, K.INK);
    return cache[key];
  }

  // Roaming / instance small sprite (48 x 51): the battle art at x0.5 inside a
  // 3 px pad (integer 42x45), mirrored for "right", washed dark for "up",
  // 1 px bob on frame 1 — the old 32x34 directional derivation, scaled 1.5x.
  function roam(species, dir, frame) {
    var K = kit();
    if (!K) return null;
    var base = battle(species, "idle");
    if (!base) return null;
    var d = (dir === "up" || dir === "left" || dir === "right") ? dir : "down";
    var f = frame ? 1 : 0;
    var key = "r:" + species + ":" + d + ":" + f;
    if (cache[key]) return cache[key];
    var S = SIZES.roam;
    var out = K.makeCanvas(S.w, S.h);
    var ctx = out.ctx;
    var bob = f ? -1 : 0;
    ctx.save();
    if (d === "right") {
      ctx.translate(S.w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(base, 0, 0, base.width, base.height, S.pad, S.pad + bob, S.art, S.art + 3);
    ctx.restore();
    if (d === "up") {
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "rgba(8, 10, 16, 0.34)";
      ctx.fillRect(0, 0, S.w, S.h);
      ctx.globalCompositeOperation = "source-over";
    }
    cache[key] = out.c;
    return out.c;
  }

  RPG.Render.MonsterSprites = {
    SIZES: SIZES,
    SPECIES: SPECIES,
    battle: battle,
    roam: roam
  };
})((window.RPG = window.RPG || {}));
