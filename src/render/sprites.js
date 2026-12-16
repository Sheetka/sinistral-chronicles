(function (RPG) {
  RPG.Render = RPG.Render || {};

  // To redesign sprites later with custom PNG artwork, add entries here:
  // e.g. RPG.Render.SPRITE_OVERRIDES.hero_maxim = "assets/sprites/maxim.png";
  // or directional keys: RPG.Render.SPRITE_OVERRIDES["dir_hero_maxim_down_0"] = "...";
  RPG.Render.SPRITE_OVERRIDES = {};

  var spriteCache = {};
  var customImages = {};

  function buildPixelCanvas(grid, palette, flipX) {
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
        var drawX = flipX ? (w - 1 - x) : x;
        ctx.fillRect(drawX, y, 1, 1);
      }
    }
    return c;
  }

  // --- BATTLE REAR-VIEW HERO SPRITE (16x18) ---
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

  function createBattleHeroSprite(palette) {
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

  // --- 4-DIRECTIONAL OVERWORLD / INSTANCE HERO & NPC SPRITES (14x16) ---
  // Front (down), Back (up), and Side (right; left mirrors right), each with 2 walk frames.
  var HERO_DIR_GRIDS = {
    down: [
      [
        "....oooooo....",
        "...ohhhhhho...",
        "..ohhhhhhhho..",
        "..ohssssssho..",
        "..ohsesessho..",
        "...osssssso...",
        "..oaaaccaaao..",
        ".oaacxcccxaao.",
        ".os.cccccc.so.",
        "....cccccc....",
        "....ccxxcc....",
        "....cc..cc....",
        "....bb..bb....",
        "...ddd..ddd...",
        "..............",
        ".............."
      ],
      [
        "....oooooo....",
        "...ohhhhhho...",
        "..ohhhhhhhho..",
        "..ohssssssho..",
        "..ohsesessho..",
        "...osssssso...",
        "..oaaaccaaao..",
        ".oaacxcccxaao.",
        "..o.cccccc.o..",
        "....cccccc....",
        "....ccxxcc....",
        "...cc....cc...",
        "...bb....bb...",
        "..ddd....ddd..",
        "..............",
        ".............."
      ]
    ],
    up: [
      [
        "....oooooo....",
        "...ohhhhhho...",
        "..ohhhhhhhho..",
        "..ohhhhhhhho..",
        "..ohhhhhhhho..",
        "...ohhhhhho...",
        "..oaaaccaaao..",
        ".oaaccccccaao.",
        ".os.cccccc.so.",
        "....cccccc....",
        "....cccccc....",
        "....cc..cc....",
        "....bb..bb....",
        "...ddd..ddd...",
        "..............",
        ".............."
      ],
      [
        "....oooooo....",
        "...ohhhhhho...",
        "..ohhhhhhhho..",
        "..ohhhhhhhho..",
        "..ohhhhhhhho..",
        "...ohhhhhho...",
        "..oaaaccaaao..",
        ".oaaccccccaao.",
        "..o.cccccc.o..",
        "....cccccc....",
        "....cccccc....",
        "...cc....cc...",
        "...bb....bb...",
        "..ddd....ddd..",
        "..............",
        ".............."
      ]
    ],
    right: [
      [
        "....oooooo....",
        "...ohhhhhho...",
        "..ohhhhhhhho..",
        "..ohhhhsssho..",
        "..ohhhhsseso..",
        "...ohhhssso...",
        "...oaacccao...",
        "...oaccccxo...",
        "...occcccso...",
        "....cccccc....",
        "....ccxxcc....",
        "....cc..cc....",
        "....bb..bb....",
        "....ddd.ddd...",
        "..............",
        ".............."
      ],
      [
        "....oooooo....",
        "...ohhhhhho...",
        "..ohhhhhhhho..",
        "..ohhhhsssho..",
        "..ohhhhsseso..",
        "...ohhhssso...",
        "...oaacccao...",
        "..ooaccccxoo..",
        "..s.cccccc.s..",
        "....cccccc....",
        "....ccxxcc....",
        "...cc....cc...",
        "..bbb....bb...",
        "..ddd....ddd..",
        "..............",
        ".............."
      ]
    ]
  };

  // --- 4-DIRECTIONAL MONSTER SPRITES (Front / Back / Side, 16x12) ---
  // Battle renderer uses the "down" (front) frame 0 directly.
  var ENEMY_DIR_SPECS = {
    enemy_slime: {
      palette: { o: "#064e3b", g: "#10b981", l: "#6ee7b7", w: "#f8fafc", e: "#0f172a", p: "#a855f7" },
      down: [
        [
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
        ],
        [
          "................",
          "................",
          ".....oooooo.....",
          "...oogllgggoo...",
          "..ogllgggggggo..",
          ".oggggwgggwgggo.",
          ".oggggweggwegoo.",
          ".oggggggggggggo.",
          ".ogggppgggppggo.",
          "..oooooooooooo..",
          "................",
          "................"
        ]
      ],
      up: [
        [
          "................",
          "......oooo......",
          "....ooggggoo....",
          "...ogllgggggo...",
          "..ogllgggggggo..",
          "..oggggggggggo..",
          ".ogggppgggggggo.",
          ".oggggggggppggo.",
          ".oggggggggggggo.",
          ".oggggggggggggo.",
          "..oooooooooooo..",
          "................"
        ],
        [
          "................",
          "................",
          ".....oooooo.....",
          "...oogllgggoo...",
          "..ogllgggggggo..",
          ".oggggggggggggo.",
          ".ogggppgggggggo.",
          ".oggggggggppggo.",
          ".oggggggggggggo.",
          "..oooooooooooo..",
          "................",
          "................"
        ]
      ],
      right: [
        [
          "................",
          ".....ooooo......",
          "...oogggggoo....",
          "..ogllggggggo...",
          "..ogllggggwggo..",
          ".oggggggggwego..",
          ".ogggppgggggggo.",
          ".oggggggggggggo.",
          ".oggggggppggggo.",
          "..oooooooooooo..",
          "................",
          "................"
        ],
        [
          "................",
          "................",
          "....oooooo......",
          "..oogllggggoo...",
          ".ogllgggggwggo..",
          ".oggggggggwego..",
          ".ogggppgggggggo.",
          ".oggggggppggggo.",
          "..oooooooooooo..",
          "................",
          "................",
          "................"
        ]
      ]
    },

    enemy_goblin: {
      palette: { o: "#14532d", g: "#4ade80", e: "#facc15", b: "#78350f", r: "#b91c1c", s: "#cbd5e1", d: "#1e293b" },
      down: [
        [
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
        ],
        [
          ".....oooooo.....",
          ".oo.oggggggo.oo.",
          "..ooggggggggoo..",
          "....ogeggego....",
          "....oggggggo....",
          ".....oobboo.....",
          "...bbbrrrrbbb.s.",
          "..g..brrrrbb.ss.",
          ".....brrrrbbss..",
          "....bbbbbbbb....",
          "....dd....dd....",
          "...ddd....ddd..."
        ]
      ],
      up: [
        [
          ".....oooooo.....",
          ".oo.oggggggo.oo.",
          "..ooggggggggoo..",
          "....oggggggo....",
          "....oggggggo....",
          ".....oobboo.....",
          "...bbbbbbbbbb...",
          "..bb.brrrrbbb...",
          "..g..brrrrbb.g..",
          ".....bbbbbb.....",
          ".....dd..dd.....",
          "....ddd..ddd...."
        ],
        [
          ".....oooooo.....",
          ".oo.oggggggo.oo.",
          "..ooggggggggoo..",
          "....oggggggo....",
          "....oggggggo....",
          ".....oobboo.....",
          "...bbbbbbbbbb...",
          "..g..brrrrbb.g..",
          ".....brrrrbb....",
          "....bbbbbbbb....",
          "....dd....dd....",
          "...ddd....ddd..."
        ]
      ],
      right: [
        [
          ".....ooooo......",
          "...oogggggoo....",
          "..oogggggggo....",
          "....oggggego....",
          "....oggggggo....",
          ".....oobboo...s.",
          "....bbrrrrb..ss.",
          "....bbrrrrbsss..",
          "....bbrrrrbg....",
          ".....bbbbb......",
          ".....dd..dd.....",
          "....ddd..ddd...."
        ],
        [
          ".....ooooo......",
          "...oogggggoo....",
          "..oogggggggo....",
          "....oggggego....",
          "....oggggggo....",
          ".....oobboo..s..",
          "....bbrrrrb.ss..",
          "....bbrrrrbss...",
          "....bbrrrrbg....",
          "....bbbbbbb.....",
          "...dd....dd.....",
          "...ddd...ddd...."
        ]
      ]
    },

    enemy_golem: {
      palette: { o: "#0c4a6e", i: "#38bdf8", l: "#bae6fd", d: "#1e3a8a", c: "#f0f9ff", e: "#facc15" },
      down: [
        [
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
        ],
        [
          ".....oooooo.....",
          "....oillllio....",
          "...oillllllio...",
          "...oileiielio...",
          ".oooiiiiiiiiiooo",
          "oilliddddddillio",
          "oiiiddddddddiiio",
          ".oo.iiddddii.oo.",
          "....iid..dii....",
          "...idd....ddi...",
          "..oood....dooo..",
          "................"
        ]
      ],
      up: [
        [
          ".....oooooo.....",
          "....oillllio....",
          "...oillllllio...",
          "...oiiiiiiiiio..",
          ".oooiiiiiiiiiooo",
          "oilliddddddillio",
          "oillidllllidllio",
          "oiiiddddddddiiio",
          ".oo.iiddddii.oo.",
          "....iid..dii....",
          "....idd..ddi....",
          "...oood..dooo..."
        ],
        [
          ".....oooooo.....",
          "....oillllio....",
          "...oillllllio...",
          "...oiiiiiiiiio..",
          ".oooiiiiiiiiiooo",
          "oillidllllidllio",
          "oiiiddddddddiiio",
          ".oo.iiddddii.oo.",
          "....iid..dii....",
          "...idd....ddi...",
          "..oood....dooo..",
          "................"
        ]
      ],
      right: [
        [
          ".....oooooo.....",
          "....oillllio....",
          "...oillllllio...",
          "...oiiiiielio...",
          "..ooiiiiiiiiio..",
          "..oillddddllio..",
          "..oillddddllio..",
          "..oiiiddddiiio..",
          "...o.iidddii.o..",
          "....iid..dii....",
          "....idd..ddi....",
          "...oood..dooo..."
        ],
        [
          ".....oooooo.....",
          "....oillllio....",
          "...oillllllio...",
          "...oiiiiielio...",
          "..ooiiiiiiiiio..",
          "..oillddddllio..",
          "..oiiiddddiiio..",
          "...o.iidddii.o..",
          "...iid....dii...",
          "...idd....ddi...",
          "..oood....dooo..",
          "................"
        ]
      ]
    },

    enemy_drake: {
      palette: { o: "#312e81", b: "#6366f1", y: "#facc15", l: "#a5b4fc", w: "#f8fafc", e: "#ef4444" },
      down: [
        [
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
        ],
        [
          "................",
          ".oo...oooo...oo.",
          "obbo.obbbbo.obbo",
          "obllobyeeybollb.",
          ".obllobbbbollb..",
          "..ooybbllbbbyo..",
          "...oobbbbbboo...",
          ".....ob..bo.....",
          "....obb..bbo....",
          "....oy....yo....",
          "................",
          "................"
        ]
      ],
      up: [
        [
          ".oo..........oo.",
          "obbo...oo...obbo",
          "obllo.obbo.ollbo",
          ".obllobbbbollb..",
          "..oobbbllbbboo..",
          "...oobbbbbboo...",
          "..oyybbbbbbbyo..",
          "...oobbbbbboo...",
          ".....ob..bo.....",
          "....obb..bbo....",
          "....oy....yo....",
          "................"
        ],
        [
          "................",
          ".oo...oooo...oo.",
          "obbo.obbbbo.obbo",
          "obllobbllbbbollb",
          ".obllobbbbollb..",
          "..ooybbbbbbbyo..",
          "...oobbbbbboo...",
          ".....ob..bo.....",
          "....obb..bbo....",
          "....oy....yo....",
          "................",
          "................"
        ]
      ],
      right: [
        [
          "...ooo..........",
          "..obllo...ooo...",
          "..obllbo.obbbo..",
          "...obbbbobbbbeo.",
          ".oo.obbbbbbbbyo.",
          "obbo.obbbllbo...",
          "..oo..obbbbo....",
          "......ob..bo....",
          ".....obb..bbo...",
          ".....oy....yo...",
          "................",
          "................"
        ],
        [
          "................",
          "..oooo....ooo...",
          ".obllbo..obbbo..",
          "..obbbbobbbbeo..",
          ".oo.obbbbbbbbyo.",
          "obbo.obbbllbo...",
          "..oo..obbbbo....",
          ".....ob....bo...",
          "....obb....bbo..",
          "....oy......yo..",
          "................",
          "................"
        ]
      ]
    },

    enemy_sinistral: {
      palette: { o: "#18181b", r: "#dc2626", k: "#450a0a", g: "#facc15", s: "#e2e8f0", e: "#fef08a", p: "#7e22ce" },
      down: [
        [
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
        ],
        [
          "......oooo......",
          ".....oggggo.....",
          "....osssssso....",
          "...osseeeesso...",
          "..oookkkkkkooo..",
          ".orrrkggggkrrro.",
          "orrrrkrrrrkrrrro",
          "o..rrkrrrrkrr..o",
          "...rrkggggkrr...",
          "...ppkrrrrkpp...",
          "..pp..kkkk..pp..",
          "..ooo......ooo.."
        ]
      ],
      up: [
        [
          "......oooo......",
          ".....oggggo.....",
          "....okkkkkko....",
          "...okkkkkkkko...",
          "..oookkkkkkooo..",
          ".orrrkrrrrkrrro.",
          "orrrrkrrrrkrrrro",
          "orrrrkrrrrkrrrro",
          "o.rrrkrrrrkrrr.o",
          "...rrkrrrrkrr...",
          "...pp.kkkk.pp...",
          "..ooo......ooo.."
        ],
        [
          "......oooo......",
          ".....oggggo.....",
          "....okkkkkko....",
          "...okkkkkkkko...",
          "..oookkkkkkooo..",
          ".orrrkrrrrkrrro.",
          "orrrrkrrrrkrrrro",
          "o.rrrkrrrrkrrr.o",
          "..rrrkrrrrkrrr..",
          "...ppkrrrrkpp...",
          "..pp..kkkk..pp..",
          "..ooo......ooo.."
        ]
      ],
      right: [
        [
          ".....ooooo......",
          "....oggggo......",
          "....osssseo.....",
          "....ossssso.....",
          "...ookkkkko.....",
          "..orrrkggkko....",
          ".orrrrkrrkko....",
          ".orrrrkrrkko....",
          "..orrrkggkko....",
          "...ppkrrrrkp....",
          "...pp.kkkk.p....",
          "...oo......oo..."
        ],
        [
          ".....ooooo......",
          "....oggggo......",
          "....osssseo.....",
          "....ossssso.....",
          "...ookkkkko.....",
          "..orrrkggkko....",
          ".orrrrkrrkko....",
          "..orrrkrrkko....",
          "...rrrkggkko....",
          "...ppkrrrrkp....",
          "..pp..kkkk..p...",
          "..oo........oo.."
        ]
      ]
    }
  };

  function getCustomOverride(key) {
    var overrideUrl = RPG.Render.SPRITE_OVERRIDES[key];
    if (!overrideUrl) return null;
    if (!customImages[key]) {
      var img = new Image();
      img.src = overrideUrl;
      customImages[key] = img;
    }
    if (customImages[key].complete && customImages[key].naturalWidth > 0) {
      return customImages[key];
    }
    return null;
  }

  // Battle sprite getter (rear-view heroes, front-view enemies)
  function getSprite(spriteKey, palette) {
    var custom = getCustomOverride(spriteKey);
    if (custom) return custom;

    if (spriteCache[spriteKey]) return spriteCache[spriteKey];

    if (spriteKey.indexOf("hero_") === 0 && palette) {
      spriteCache[spriteKey] = createBattleHeroSprite(palette);
      return spriteCache[spriteKey];
    }

    var enemySpec = ENEMY_DIR_SPECS[spriteKey];
    if (enemySpec) {
      spriteCache[spriteKey] = buildPixelCanvas(enemySpec.down[0], enemySpec.palette, false);
      return spriteCache[spriteKey];
    }

    return null;
  }

  // 4-directional sprite getter for Heroes and NPCs (dir: "down" | "up" | "left" | "right", frame: 0 | 1)
  function getDirectionalHeroSprite(spriteKey, palette, dir, frame) {
    var d = dir || "down";
    var f = frame ? 1 : 0;
    var cacheKey = "dir_" + spriteKey + "_" + d + "_" + f;
    var custom = getCustomOverride(cacheKey);
    if (custom) return custom;
    if (spriteCache[cacheKey]) return spriteCache[cacheKey];

    var gridDir = d === "left" ? "right" : d;
    var flipX = d === "left";
    var grid = (HERO_DIR_GRIDS[gridDir] || HERO_DIR_GRIDS.down)[f];
    var pal = {
      o: "#0f172a",
      h: palette.hair,
      s: "#f3c6a5",
      e: "#0f172a",
      c: palette.cloak,
      a: palette.armor,
      x: palette.accent,
      b: "#334155",
      d: "#0f172a"
    };
    spriteCache[cacheKey] = buildPixelCanvas(grid, pal, flipX);
    return spriteCache[cacheKey];
  }

  // 4-directional sprite getter for roaming Instance Monsters (dir: "down" | "up" | "left" | "right", frame: 0 | 1)
  function getDirectionalEnemySprite(spriteKey, dir, frame) {
    var d = dir || "down";
    var f = frame ? 1 : 0;
    var cacheKey = "dir_" + spriteKey + "_" + d + "_" + f;
    var custom = getCustomOverride(cacheKey);
    if (custom) return custom;
    if (spriteCache[cacheKey]) return spriteCache[cacheKey];

    var spec = ENEMY_DIR_SPECS[spriteKey];
    if (!spec) return null;

    var gridDir = d === "left" ? "right" : d;
    var flipX = d === "left";
    var grid = (spec[gridDir] || spec.down)[f];
    spriteCache[cacheKey] = buildPixelCanvas(grid, spec.palette, flipX);
    return spriteCache[cacheKey];
  }

  RPG.Render.Sprites = {
    getSprite: getSprite,
    getDirectionalHeroSprite: getDirectionalHeroSprite,
    getDirectionalEnemySprite: getDirectionalEnemySprite
  };
})((window.RPG = window.RPG || {}));
