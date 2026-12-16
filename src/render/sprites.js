(function (RPG) {
  RPG.Render = RPG.Render || {};

  // To redesign sprites later with your own PNG artwork, add entries here:
  // e.g. RPG.Render.SPRITE_OVERRIDES.hero_maxim = "assets/sprites/maxim.png";
  RPG.Render.SPRITE_OVERRIDES = {};

  var spriteCache = {};
  var customImages = {};

  function buildPixelCanvas(grid, palette) {
    var h = grid.length;
    var w = grid[0].length;
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d");
    for (var y = 0; y < h; y++) {
      var row = grid[y];
      for (var x = 0; x < w; x++) {
        var ch = row[x];
        if (ch === "." || ch === " ") continue;
        var color = palette[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  // Classic Lufia II rear-view hero silhouette (16x18 pixel placeholder)
  var HERO_BACK_GRID = [
    ".....hhhhhh.....",
    "....hhhhhhhh....",
    "...hhhhhhhhhh...",
    "...hhhhhhhhhh...",
    "....hhsssshh....",
    "...aaaccccaaa...",
    "..aaaccccccaaa..",
    "..a.cccccccc.a..",
    "..a.ccxcccxc.a..",
    "..s.cccccccc.s..",
    "....cccccccc....",
    "....cccccccc....",
    "....cc.cc.cc....",
    "....bb....bb....",
    "....bb....bb....",
    "...bbb....bbb...",
    "...ddd....ddd...",
    "................"
  ];

  // Weapon overlay on right hand for visual distinction
  var HERO_SWORD_GRID = [
    "..............w.",
    ".............ww.",
    "............ww..",
    "...........ww...",
    "..........ww....",
    ".........ww.....",
    "........xx......",
    ".......xx......."
  ];

  function createHeroSprite(palette) {
    var base = buildPixelCanvas(HERO_BACK_GRID, {
      h: palette.hair,
      s: "#f3c6a5",
      c: palette.cloak,
      a: palette.armor,
      x: palette.accent,
      b: "#334155",
      d: "#0f172a"
    });
    var ctx = base.getContext("2d");
    var sword = buildPixelCanvas(HERO_SWORD_GRID, {
      w: "#e2e8f0",
      x: palette.accent
    });
    ctx.drawImage(sword, 0, 2);
    return base;
  }

  var ENEMY_GRIDS = {
    enemy_slime: {
      palette: { o: "#064e3b", g: "#10b981", l: "#6ee7b7", w: "#f8fafc", e: "#0f172a", p: "#a855f7" },
      grid: [
        "................",
        "......oooo......",
        "....ooggggoo....",
        "...ogllgggggo...",
        "..ogllgggggggo..",
        "..ogggwgggwggo..",
        ".oggggweggwego..",
        ".oggggggggggggo.",
        ".ogggppgggppggo.",
        ".oggggggggggggo.",
        "..oooooooooooo..",
        "................"
      ]
    },
    enemy_goblin: {
      palette: { o: "#14532d", g: "#4ade80", e: "#facc15", b: "#78350f", r: "#b91c1c", s: "#cbd5e1", d: "#1e293b" },
      grid: [
        ".....oooooo.....",
        ".oo.oggggggo.oo.",
        "..ooggggggggoo..",
        "....ogeggego....",
        "....oggggggo....",
        ".....oobboo.....",
        "...bbbrrrrbbb.s.",
        "..bb.brrrrbb.ss.",
        "..g..brrrrbbss..",
        ".....bbbbbb.....",
        ".....dd..dd.....",
        "....ddd..ddd...."
      ]
    },
    enemy_golem: {
      palette: { o: "#0c4a6e", i: "#38bdf8", l: "#bae6fd", d: "#1e3a8a", c: "#f0f9ff", e: "#facc15" },
      grid: [
        ".....oooooo.....",
        "....oillllio....",
        "...oillllllio...",
        "...oileiielio...",
        ".oooiiiiiiiiiooo",
        "oilliddddddillio",
        "oilliddddddillio",
        "oiiiddddddddiiio",
        ".oo.iiddddii.oo.",
        "....iid..dii....",
        "....idd..ddi....",
        "...oood..dooo..."
      ]
    },
    enemy_drake: {
      palette: { o: "#312e81", b: "#6366f1", y: "#facc15", l: "#a5b4fc", w: "#f8fafc", e: "#ef4444" },
      grid: [
        ".oo..........oo.",
        "obbo...oo...obbo",
        "obllo.obbo.ollbo",
        ".obllobbbbollb..",
        "..oobbyeeybboo..",
        "...oobbbbbboo...",
        "..oyybbllbbbyo..",
        "...oobbbbbboo...",
        ".....ob..bo.....",
        "....obb..bbo....",
        "....oy....yo....",
        "................"
      ]
    },
    enemy_sinistral: {
      palette: { o: "#18181b", r: "#dc2626", k: "#450a0a", g: "#facc15", s: "#e2e8f0", e: "#fef08a", p: "#7e22ce" },
      grid: [
        "......oooo......",
        ".....oggggo.....",
        "....osssssso....",
        "...osseeeesso...",
        "..oookkkkkkooo..",
        ".orrrkggggkrrro.",
        "orrrrkrrrrkrrrro",
        "or.rrkrrrrkrr.ro",
        "o..rrkggggkrr..o",
        "...ppkrrrrkpp...",
        "...pp.kkkk.pp...",
        "..ooo......ooo.."
      ]
    }
  };

  // Front-facing pixel sprite for recruitable wandering heroes on the enemy side (16x18)
  var RIVAL_FRONT_GRID = [
    ".....hhhhhh.....",
    "....hhhhhhhh....",
    "...hhhhhhhhhh...",
    "...hhsssssshh...",
    "...hhsesseshh...",
    "....hssssssh....",
    "...aaaccccaaa...",
    "..aaacxcccxcaa..",
    "..s.cccccccc.s..",
    "..w.ccxcccxc.s..",
    ".ww.cccccccc....",
    ".w..cccccccc....",
    "....cc.cc.cc....",
    "....bb....bb....",
    "....bb....bb....",
    "...ddd....ddd...",
    "................",
    "................"
  ];

  // Compact top-down RPG overworld hero sprite (12x14)
  var OW_HERO_GRID = [
    "...hhhhhh...",
    "..hhhhhhhh..",
    "..hhsssshh..",
    "..hseshesh..",
    "...hssssh...",
    "..aaccccaa..",
    ".aaccxxccaa.",
    ".s.cccccc.s.",
    "...cccccc...",
    "...cc..cc...",
    "...bb..bb...",
    "..ddd..ddd..",
    "............",
    "............"
  ];

  function createRivalSprite(palette) {
    return buildPixelCanvas(RIVAL_FRONT_GRID, {
      h: palette.hair,
      s: "#f3c6a5",
      e: "#0f172a",
      c: palette.cloak,
      a: palette.armor,
      x: palette.accent,
      w: "#facc15",
      b: "#334155",
      d: "#0f172a"
    });
  }

  function createOverworldHeroSprite(palette) {
    return buildPixelCanvas(OW_HERO_GRID, {
      h: palette.hair,
      s: "#f3c6a5",
      e: "#0f172a",
      c: palette.cloak,
      a: palette.armor,
      x: palette.accent,
      b: "#334155",
      d: "#0f172a"
    });
  }

  function getSprite(spriteKey, palette) {
    // Allow user PNG override
    var overrideUrl = RPG.Render.SPRITE_OVERRIDES[spriteKey];
    if (overrideUrl) {
      if (!customImages[spriteKey]) {
        var img = new Image();
        img.src = overrideUrl;
        customImages[spriteKey] = img;
      }
      if (customImages[spriteKey].complete && customImages[spriteKey].naturalWidth > 0) {
        return customImages[spriteKey];
      }
    }

    if (spriteCache[spriteKey]) return spriteCache[spriteKey];

    if (spriteKey.indexOf("hero_") === 0 && palette) {
      spriteCache[spriteKey] = createHeroSprite(palette);
      return spriteCache[spriteKey];
    }

    if (spriteKey.indexOf("rival_") === 0 && palette) {
      spriteCache[spriteKey] = createRivalSprite(palette);
      return spriteCache[spriteKey];
    }

    if (spriteKey.indexOf("ow_hero_") === 0 && palette) {
      spriteCache[spriteKey] = createOverworldHeroSprite(palette);
      return spriteCache[spriteKey];
    }

    var enemySpec = ENEMY_GRIDS[spriteKey];
    if (enemySpec) {
      spriteCache[spriteKey] = buildPixelCanvas(enemySpec.grid, enemySpec.palette);
      return spriteCache[spriteKey];
    }

    return null;
  }

  RPG.Render.Sprites = {
    getSprite: getSprite
  };
})((window.RPG = window.RPG || {}));
