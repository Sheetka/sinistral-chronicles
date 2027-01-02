(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // GEAR LAYERS (E11) — equipped gear drawn ON the hero sprite.
  // Pure pixel drawing: sprites.js hands over the raw palette (which carries
  // gearWeapon / gearArmor / gearAccessory, resolved by Avatar.getHeroVisual)
  // and GearLayers paints one layer per equipped slot:
  //   weapon    -> replaces the archetype weapon (per-item silhouette + colours)
  //   armor     -> torso overlay
  //   accessory -> small emblem (harp / ring / crest / sigil)
  // No canvas/DOM access here (headless-safe for scripts/smoke-test.js).
  // =========================================================================
  var INK = "#090b10";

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

  // One descriptor per authored gear id (RPG.Data.GEAR). Keys MUST stay in
  // sync with the gear table — smoke-test block 11 asserts full coverage.
  var DESCRIPTORS = {
    // --- WEAPONS (family drives the silhouette, colours come from the item) ---
    flame_brand: { slot: "weapon", family: "sword", blade: "#fb923c", edge: "#fdba74", grip: "#7c2d12", guard: "#f59e0b" },
    glacier_blade: { slot: "weapon", family: "sword", big: true, blade: "#bae6fd", edge: "#e0f2fe", grip: "#1e3a5f", guard: "#94a3b8" },
    viper_dagger: { slot: "weapon", family: "dagger", blade: "#4ade80", edge: "#bbf7d0", grip: "#14532d", guard: "#166534" },
    storm_staff: { slot: "weapon", family: "rod", orb: "#a78bfa", glow: "#e9d5ff", shaft: "#6b4f35", cage: "#334155" },
    hunters_bow: { slot: "weapon", family: "bow", limb: "#8c6239", string: "#cbd5e1", arrow: "#bef264" },
    sunlit_spear: { slot: "weapon", family: "spear", blade: "#fcd34d", edge: "#fef3c7", shaft: "#78573a" },
    alchemist_flask: { slot: "weapon", family: "censer", orb: "#5eead4", glow: "#ccfbf1", shaft: "#6b4f35", cage: "#334155" },
    valkyrie_halberd: { slot: "weapon", family: "halberd", blade: "#e0f2fe", edge: "#93c5fd", shaft: "#78573a" },
    eclipse_katana: { slot: "weapon", family: "katana", blade: "#4c1d95", edge: "#c4b5fd", grip: "#1e1b4b", guard: "#7c3aed" },

    // T0210–T0220 — the newly data'd gear (lantern wardens / foundry / sheol /
    // covenant choir / canopy / highland / vow breakers) get one 2D layer each.
    wick_cleaver: { slot: "weapon", family: "sword", blade: "#fbbf24", edge: "#fde68a", grip: "#78350f", guard: "#f59e0b" },
    gate_ditch_heater_shield: { slot: "weapon", family: "sword", blade: "#fbbf24", edge: "#fde68a", grip: "#78350f", guard: "#f59e0b" },
    ashbound_ledger_blade: { slot: "weapon", family: "sword", blade: "#a16207", edge: "#eab308", grip: "#44403c", guard: "#a16207" },
    censer_mace: { slot: "weapon", family: "censer", orb: "#fbbf24", glow: "#fef3c7", shaft: "#44403c", cage: "#292524" },
    veil_shearer: { slot: "weapon", family: "dagger", blade: "#a5f3fc", edge: "#ecfeff", grip: "#0e7490", guard: "#67e8f9" },
    crowned_spire_staff: { slot: "weapon", family: "rod", orb: "#e9d5ff", glow: "#f5f3ff", shaft: "#78350f", cage: "#44403c" },
    canopy_snare_spear: { slot: "weapon", family: "spear", blade: "#fcd34d", edge: "#fef3c7", shaft: "#78350f" },
    rime_reaver_halberd: { slot: "weapon", family: "halberd", blade: "#e0f2fe", edge: "#93c5fd", shaft: "#78350f" },
    blight_yew_recurve: { slot: "weapon", family: "bow", limb: "#6b4a2e", string: "#cbd5e1", arrow: "#bef264" },
    oath_breakers_rapier: { slot: "weapon", family: "sword", blade: "#9ca3af", edge: "#e2e8f0", grip: "#44403c", guard: "#cbd5e1" },
    wraithwing_recurve: { slot: "weapon", family: "bow", limb: "#4b5563", string: "#e2e8f0", arrow: "#93c5fd" },

    // --- ARMOR (torso overlay: base / light / dark / trim) ---
    knights_plate: { slot: "armor", family: "plate", base: "#94a3b8", light: "#e2e8f0", dark: "#475569", trim: "#c9a25e" },
    crimson_robe: { slot: "armor", family: "robe", base: "#991b1b", light: "#dc2626", dark: "#450a0a", trim: "#f59e0b" },
    ranger_vest: { slot: "armor", family: "vest", base: "#7c5a3a", light: "#a8845c", dark: "#3f2d1e", trim: "#c9a25e" },
    glacial_mail: { slot: "armor", family: "mail", base: "#7d93a8", light: "#bae6fd", dark: "#334155", trim: "#e0f2fe" },

    // T0081 — the Bronze Plate tier-1 per-slot set: bronze tones on the plate
    // torso overlay (the 3D rig reads the exact eq_* node per piece instead).
    plate_t1_head: { slot: "armor", family: "plate", base: "#a97b50", light: "#d9a870", dark: "#6b4a2e", trim: "#c9a25e" },
    plate_t1_chest: { slot: "armor", family: "plate", base: "#a97b50", light: "#d9a870", dark: "#6b4a2e", trim: "#e0b97a" },
    plate_t1_legs: { slot: "armor", family: "plate", base: "#a97b50", light: "#d9a870", dark: "#6b4a2e", trim: "#c9a25e" },
    plate_t1_boots: { slot: "armor", family: "plate", base: "#9c7148", light: "#cf9d68", dark: "#634427", trim: "#c9a25e" },
    plate_t1_hands: { slot: "armor", family: "plate", base: "#9c7148", light: "#cf9d68", dark: "#634427", trim: "#c9a25e" },
    plate_t1_cloak: { slot: "armor", family: "plate", base: "#8a6540", light: "#bd8f5c", dark: "#573a20", trim: "#e0b97a" },

    // F0005 — Iron Plate tier-2 per-slot set: iron gray tones on the plate overlay
    plate_t2_head: { slot: "armor", family: "plate", base: "#7c8288", light: "#b7bdc2", dark: "#4a525a", trim: "#c9a25e" },
    plate_t2_chest: { slot: "armor", family: "plate", base: "#7c8288", light: "#b7bdc2", dark: "#4a525a", trim: "#c9a25e" },
    plate_t2_legs: { slot: "armor", family: "plate", base: "#7c8288", light: "#b7bdc2", dark: "#4a525a", trim: "#c9a25e" },
    plate_t2_boots: { slot: "armor", family: "plate", base: "#6e747a", light: "#a8adb3", dark: "#444b52", trim: "#c9a25e" },
    plate_t2_hands: { slot: "armor", family: "plate", base: "#6e747a", light: "#a8adb3", dark: "#444b52", trim: "#c9a25e" },
    plate_t2_cloak: { slot: "armor", family: "plate", base: "#646a70", light: "#9ca3ad", dark: "#3e444c", trim: "#c9a25e" },

    // F0005 — Steel Plate tier-3 per-slot set: polished steel blue-gray tones on the plate overlay
    plate_t3_head: { slot: "armor", family: "plate", base: "#93a1b2", light: "#dbe5ef", dark: "#4c5a6e", trim: "#c9a25e" },
    plate_t3_chest: { slot: "armor", family: "plate", base: "#93a1b2", light: "#dbe5ef", dark: "#4c5a6e", trim: "#c9a25e" },
    plate_t3_legs: { slot: "armor", family: "plate", base: "#93a1b2", light: "#dbe5ef", dark: "#4c5a6e", trim: "#c9a25e" },
    plate_t3_boots: { slot: "armor", family: "plate", base: "#8493a3", light: "#cbd5e1", dark: "#445266", trim: "#c9a25e" },
    plate_t3_hands: { slot: "armor", family: "plate", base: "#8493a3", light: "#cbd5e1", dark: "#445266", trim: "#c9a25e" },
    plate_t3_cloak: { slot: "armor", family: "plate", base: "#7a8798", light: "#bfcedd", dark: "#3e4a5e", trim: "#c9a25e" },

    // --- ACCESSORIES (belt/shoulder emblem) ---
    silver_charm: { slot: "accessory", family: "harp", base: "#e5e7eb", glow: "#f8fafc" },
    volt_ring: { slot: "accessory", family: "ring", base: "#fde047", glow: "#ffffff" },
    lion_crest: { slot: "accessory", family: "crest", base: "#f59e0b", glow: "#fde68a" },
    sinistral_sigil: { slot: "accessory", family: "sigil", base: "#a855f7", glow: "#e9d5ff" }
  };

  // Neutral fallback per slot so unknown/future gear ids never break a sprite.
  var FALLBACK = {
    weapon: { slot: "weapon", family: "sword", blade: "#cbd5e1", edge: "#f1f5f9", grip: "#4a2c24", guard: "#9aa4b2" },
    armor: { slot: "armor", family: "plate", base: "#9aa4b2", light: "#cbd5e1", dark: "#475569", trim: "#c9a25e" },
    accessory: { slot: "accessory", family: "crest", base: "#c9a25e", glow: "#fde68a" }
  };

  function getDescriptor(gearId, slot) {
    if (gearId && DESCRIPTORS[gearId]) return DESCRIPTORS[gearId];
    return (slot && FALLBACK[slot]) || null;
  }

  function hasDescriptor(gearId) {
    return !!DESCRIPTORS[gearId];
  }

  // --- ARMOR: one torso overlay, sized by the caller's box so the same four
  // shapes serve the 44x52 battle sprite and both 32x40 world views. ---
  function drawArmor(ctx, d, x, y, w, h) {
    var bodyH = Math.ceil(h * 0.82);
    if (d.family === "plate") {
      px(ctx, x, y, w, bodyH, d.base);
      px(ctx, x + 1, y + 1, w - 4, Math.ceil(h * 0.4), d.light);
      px(ctx, x + w - 2, y + 1, 2, bodyH - 2, d.dark);
      for (var i = 0; i < w - 2; i += 3) px(ctx, x + 1 + i, y + bodyH - 2, 1, 1, d.trim);
    } else if (d.family === "robe") {
      px(ctx, x, y, w, h, d.base);
      px(ctx, x, y, w, 1, d.light);
      px(ctx, x + Math.floor(w / 2) - 1, y, 2, h, d.trim);
      px(ctx, x + w - 2, y, 2, h, d.dark);
    } else if (d.family === "vest") {
      px(ctx, x, y, w, Math.ceil(h * 0.78), d.base);
      px(ctx, x + 1, y + 1, Math.floor(w * 0.45), 2, d.light);
      px(ctx, x, y + Math.floor(h * 0.45), w, 1, d.dark);
      px(ctx, x + Math.floor(w / 2) - 1, y + Math.floor(h * 0.45) - 1, 2, 3, d.trim);
    } else {
      // "mail" — frost-engraved chain
      px(ctx, x, y, w, h, d.base);
      px(ctx, x + 1, y + 2, w - 2, 1, d.light);
      px(ctx, x + 1, y + Math.ceil(h * 0.6), w - 2, 1, d.light);
      px(ctx, x + w - 2, y + 1, 1, h - 1, d.dark);
    }
  }

  // --- ACCESSORY emblem: four tiny cell glyphs, s = cell size (2 battle, 1 world) ---
  function drawAccessory(ctx, d, x, y, s) {
    if (d.family === "harp") {
      px(ctx, x, y, 2 * s, s, d.base);
      px(ctx, x, y + s, s, s, d.base);
      px(ctx, x + s, y + s, s, s, d.glow);
    } else if (d.family === "ring") {
      px(ctx, x + s, y, s, s, d.base);
      px(ctx, x, y + s, s, s, d.base);
      px(ctx, x + 2 * s, y + s, s, s, d.base);
      px(ctx, x + s, y + 2 * s, s, s, d.base);
      px(ctx, x + s, y + s, s, s, d.glow);
    } else if (d.family === "crest") {
      px(ctx, x, y + s, 3 * s, s, d.base);
      px(ctx, x, y, s, s, d.base);
      px(ctx, x + s, y, s, s, d.glow);
      px(ctx, x + 2 * s, y, s, s, d.base);
    } else {
      // "sigil"
      px(ctx, x + s, y, s, 3 * s, d.base);
      px(ctx, x, y + s, 3 * s, s, d.base);
      px(ctx, x + s, y + s, s, s, d.glow);
    }
  }

  // --- BATTLE WEAPON (44x52 sprite): drawn from the hand at (wx+9, wy+28)
  // upward, one silhouette per gear family. Replaces the archetype weapon. ---
  function drawBattleWeapon(ctx, d, wx, wy, pose) {
    if (d.family === "sword") {
      var big = !!d.big;
      var tipX = wx + (big ? 23 : 20);
      var tipY = wy + (big ? 0 : 4);
      poly(ctx, [[wx + 7, 26 + wy], [tipX, tipY], [tipX + 3, tipY + 3], [wx + 10, 28 + wy]], d.blade, INK);
      poly(ctx, [[wx + 8, 25 + wy], [tipX - 2, tipY + 1], [tipX, tipY], [wx + 9, 26 + wy]], d.edge);
      px(ctx, wx + 4, 26 + wy, 6, 2, d.guard);   // crossguard
      px(ctx, wx + 6, 28 + wy, 2, 5, d.grip);    // grip
      px(ctx, wx + 5, 32 + wy, 3, 2, d.guard);   // pommel
    } else if (d.family === "dagger") {
      poly(ctx, [[wx + 9, 27 + wy], [wx + 17, 15 + wy], [wx + 19, 17 + wy], [wx + 11, 29 + wy]], d.blade, INK);
      px(ctx, wx + 15, 18 + wy, 2, 2, d.edge);   // glint
      px(ctx, wx + 7, 27 + wy, 5, 2, d.guard);
      px(ctx, wx + 8, 29 + wy, 2, 4, d.grip);
      px(ctx, wx + 18, 20 + wy, 1, 2, d.edge);   // venom drip
    } else if (d.family === "rod") {
      px(ctx, wx + 11, 6 + wy, 3, 37, INK);
      px(ctx, wx + 12, 7 + wy, 1, 35, d.shaft);
      poly(ctx, [[wx + 9, 5 + wy], [wx + 13, 1 + wy], [wx + 17, 5 + wy], [wx + 16, 12 + wy], [wx + 10, 12 + wy]], d.cage, INK);
      px(ctx, wx + 11, 5 + wy, 4, 5, d.orb);
      px(ctx, wx + 12, 6 + wy, 2, 2, d.glow);
      px(ctx, wx + 19, 3 + wy, 1, 1, d.glow);
      px(ctx, wx + 8, 9 + wy, 1, 1, d.glow);
    } else if (d.family === "bow") {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(wx + 9, 22 + wy, 13, -1.35, 1.35);
      ctx.stroke();
      ctx.strokeStyle = d.limb;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = d.string;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(wx + 12) + 0.5, Math.round(10 + wy) + 0.5);
      ctx.lineTo(Math.round(wx + 12) + 0.5, Math.round(34 + wy) + 0.5);
      ctx.stroke();
      if (pose === "attack") {
        px(ctx, wx + 4, 21 + wy, 16, 2, d.arrow);
        px(ctx, wx + 20, 19 + wy, 2, 5, d.arrow);
      }
    } else if (d.family === "spear") {
      px(ctx, wx + 11, 5 + wy, 3, 39, INK);
      px(ctx, wx + 12, 6 + wy, 1, 37, d.shaft);
      poly(ctx, [[wx + 12, 1 + wy], [wx + 16, 10 + wy], [wx + 9, 10 + wy]], d.blade, INK);
      px(ctx, wx + 12, 4 + wy, 1, 5, d.edge);
    } else if (d.family === "halberd") {
      px(ctx, wx + 11, 4 + wy, 3, 40, INK);
      px(ctx, wx + 12, 5 + wy, 1, 38, d.shaft);
      poly(ctx, [[wx + 13, 6 + wy], [wx + 21, 4 + wy], [wx + 20, 13 + wy], [wx + 13, 12 + wy]], d.blade, INK);
      px(ctx, wx + 14, 8 + wy, 5, 1, d.edge);
      poly(ctx, [[wx + 12, 1 + wy], [wx + 15, 6 + wy], [wx + 10, 6 + wy]], d.blade, INK);
    } else if (d.family === "censer") {
      px(ctx, wx + 10, 18 + wy, 3, 26, INK);
      px(ctx, wx + 11, 19 + wy, 1, 24, d.shaft);
      poly(ctx, [[wx + 8, 12 + wy], [wx + 11, 6 + wy], [wx + 15, 6 + wy], [wx + 18, 12 + wy], [wx + 18, 19 + wy], [wx + 8, 19 + wy]], d.cage, INK);
      px(ctx, wx + 11, 10 + wy, 5, 6, d.orb);
      px(ctx, wx + 12, 11 + wy, 3, 3, d.glow);
    } else {
      // "katana"
      poly(ctx, [[wx + 7, 27 + wy], [wx + 21, 4 + wy], [wx + 24, 6 + wy], [wx + 10, 29 + wy]], d.blade, INK);
      poly(ctx, [[wx + 8, 26 + wy], [wx + 22, 3 + wy], [wx + 23, 4 + wy], [wx + 9, 27 + wy]], d.edge);
      px(ctx, wx + 5, 27 + wy, 5, 2, d.guard);
      px(ctx, wx + 7, 29 + wy, 2, 5, d.grip);
    }
  }

  // --- WORLD WEAPON (32x40 sprite): same families, tiny pixels. ax is the
  // weapon column (right of the body); `bob` is the walk bob already applied. ---
  function drawWorldWeapon(ctx, d, ax, bob, side) {
    if (d.family === "sword") {
      var lift = d.big ? 2 : 0;
      poly(ctx, [[ax - 2, 26 + bob], [ax + 5, 9 + bob - lift], [ax + 7, 10 + bob - lift], [ax, 27 + bob]], d.blade, INK);
      px(ctx, ax - 4, 26 + bob, 4, 2, d.guard);
      px(ctx, ax - 3, 28 + bob, 2, 3, d.grip);
    } else if (d.family === "dagger") {
      poly(ctx, [[ax - 1, 25 + bob], [ax + 6, 15 + bob], [ax + 8, 17 + bob], [ax + 1, 27 + bob]], d.blade, INK);
      px(ctx, ax - 2, 26 + bob, 3, 2, d.guard);
      px(ctx, ax - 1, 28 + bob, 2, 2, d.grip);
    } else if (d.family === "rod") {
      px(ctx, ax, 6 + bob, 3, 28, INK);
      px(ctx, ax + 1, 7 + bob, 1, 26, d.shaft);
      px(ctx, ax - 2, 3 + bob, 6, 5, INK);
      px(ctx, ax - 1, 4 + bob, 4, 3, d.orb);
      px(ctx, ax + 4, 2 + bob, 1, 1, d.glow);
    } else if (d.family === "bow") {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ax - 1, 20 + bob, 9, -1.2, 1.2);
      ctx.stroke();
      ctx.strokeStyle = d.limb;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = d.string;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(ax + 2) + 0.5, Math.round(12 + bob) + 0.5);
      ctx.lineTo(Math.round(ax + 2) + 0.5, Math.round(28 + bob) + 0.5);
      ctx.stroke();
    } else if (d.family === "spear") {
      px(ctx, ax + 1, 3 + bob, 3, 31, INK);
      px(ctx, ax + 2, 4 + bob, 1, 29, d.shaft);
      poly(ctx, [[ax + 2, 1 + bob], [ax + 5, 7 + bob], [ax - 1, 7 + bob]], d.blade, INK);
    } else if (d.family === "halberd") {
      px(ctx, ax + 1, 3 + bob, 3, 31, INK);
      px(ctx, ax + 2, 4 + bob, 1, 29, d.shaft);
      poly(ctx, [[ax + 3, 7 + bob], [ax + 8, 9 + bob], [ax + 3, 14 + bob]], d.blade, INK);
      px(ctx, ax + 2, 1 + bob, 1, 3, d.edge);
    } else if (d.family === "censer") {
      px(ctx, ax + 1, 17 + bob, 2, 18, INK);
      px(ctx, ax + 1, 18 + bob, 1, 16, d.shaft);
      px(ctx, ax - 1, 11 + bob, 5, 6, INK);
      px(ctx, ax, 12 + bob, 3, 4, d.orb);
      px(ctx, ax + 1, 13 + bob, 1, 2, d.glow);
    } else {
      // "katana"
      poly(ctx, [[ax - 2, 26 + bob], [ax + 6, 8 + bob], [ax + 8, 9 + bob], [ax, 27 + bob]], d.blade, INK);
      px(ctx, ax - 4, 26 + bob, 4, 2, d.guard);
      px(ctx, ax - 3, 28 + bob, 2, 3, d.grip);
    }
  }

  // Emblem anchors, relative to (cx, leanY / bob) per view.
  var BATTLE_EMBLEM = { harp: [2, 26], ring: [7, 16], crest: [-11, 15], sigil: [-2, 19] };
  var WORLD_EMBLEM = { harp: [2, 23], ring: [6, 22], crest: [-8, 15], sigil: [-1, 17] };
  var WORLD_EMBLEM_SIDE = { harp: [0, 23], ring: [1, 20], crest: [-3, 15], sigil: [-1, 17] };

  // Layer stack for the 44x52 battle sprite: armor -> accessory -> weapon on top.
  // geom: { cx, leanY, pose } from buildHeroBattleCanvas (sprites.js).
  function drawBattle(ctx, palette, geom) {
    if (!ctx || !palette) return;
    var g = geom || {};
    var cx = g.cx === undefined ? 21 : g.cx;
    var leanY = g.leanY || 0;
    var pose = g.pose || "idle";

    if (palette.gearArmor) {
      var armor = getDescriptor(palette.gearArmor, "armor");
      if (armor) drawArmor(ctx, armor, cx - 7, 17 + leanY, 14, 10);
    }
    if (palette.gearAccessory) {
      var acc = getDescriptor(palette.gearAccessory, "accessory");
      if (acc) {
        var ap = BATTLE_EMBLEM[acc.family] || BATTLE_EMBLEM.crest;
        drawAccessory(ctx, acc, cx + ap[0], leanY + ap[1], 2);
      }
    }
    if (palette.gearWeapon) {
      var wd = getDescriptor(palette.gearWeapon, "weapon");
      if (wd) {
        var ox = pose === "attack" ? 4 : 0;
        var oy = pose === "attack" ? -4 : pose === "cast" ? -5 : 0;
        drawBattleWeapon(ctx, wd, cx + ox, leanY + oy, pose);
      }
    }
  }

  // Layer stack for the 32x40 world sprite (all four facings; left/right are
  // pre-flipped by the caller). geom: { cx, dir, bob } from buildHeroDirectionalCanvas.
  function drawWorld(ctx, palette, geom) {
    if (!ctx || !palette) return;
    var g = geom || {};
    var cx = g.cx === undefined ? 16 : g.cx;
    var bob = g.bob || 0;
    var side = g.dir === "left" || g.dir === "right";

    if (palette.gearArmor) {
      var armor = getDescriptor(palette.gearArmor, "armor");
      if (armor) {
        if (side) drawArmor(ctx, armor, cx - 3, 15 + bob, 7, 11);
        else drawArmor(ctx, armor, cx - 5, 15 + bob, 10, 11);
      }
    }
    if (palette.gearAccessory) {
      var acc = getDescriptor(palette.gearAccessory, "accessory");
      if (acc) {
        var table = side ? WORLD_EMBLEM_SIDE : WORLD_EMBLEM;
        var ap = table[acc.family] || table.crest;
        drawAccessory(ctx, acc, cx + ap[0], bob + ap[1], 1);
      }
    }
    if (palette.gearWeapon) {
      var wd = getDescriptor(palette.gearWeapon, "weapon");
      if (wd) drawWorldWeapon(ctx, wd, side ? cx + 6 : cx + 8, bob, side);
    }
  }

  RPG.Render.GearLayers = {
    DESCRIPTORS: DESCRIPTORS,
    getDescriptor: getDescriptor,
    hasDescriptor: hasDescriptor,
    drawBattle: drawBattle,
    drawWorld: drawWorld
  };
})((window.RPG = window.RPG || {}));
