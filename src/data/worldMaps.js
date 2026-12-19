(function (RPG) {
  RPG.Data = RPG.Data || {};

  // Strict SNES tile-grid maps inspired by Lufia II:
  // 1) Tutorial Island (Base Overworld, a subcontinent of Alefia) — multi-tile landmarks (2-tile Elcid Village!),
  //    Pokémon-style wild areas (tall grass, dark woods, rocky highlands) for random manual battles.
  // 2) Instances (Village, Overworld Instance, Dungeon) — visible 2D monsters walking tile-by-tile on the grid.
  //
  // Overworld tile legend:
  //   '~' Deep ocean / inland bay water (blocked)
  //   '.' Open grass plains (walkable, WILD since E73 / D239 — meadow_patrol at rate 0.12)
  //   'd' Dirt clearing / road (walkable, safe)
  //   'g' Tall light-green wild grass (walkable, WILD random battle zone: meadow_patrol)
  //   'w' Dense dark-green wild woods (walkable, WILD random battle zone: meadow_patrol)
  //   's' Rocky highland pass (walkable, WILD random battle zone: frost_cavern)
  //   '^' Rocky mountain ridge (blocked)
  //   '=' Stone bridge (walkable, safe)
  //   'V' 2-tile Village portal -> Elcid Village (stepping on either tile enters!)
  //   'G' 2-tile Overworld Instance portal -> Whispering Woods
  //   'D' 2-tile Dungeon Mountain/Tower portal -> Sinistral Tower
  //   E3 layer B (D16): the overworld `portals` array also carries the Phenomenon Gate —
  //   { tx: 13, ty: 6, w: 2, h: 1, kind: "rift" }, NO targetInstanceId.
  //   E74 "The Nine Blocks" (D242, 2026-12-19): the gate moved from the north edge (13, 0)
  //   down against Elcid's northern edge — on the road pair (13-14, 6), gate tile B of the
  //   D89 sheet; the road above it (row 5) reverted to plain, so the road north is a short
  //   stub (rows 6-8); the Watchtower stands on the east flank (cols 15-16, row 6). The freed
  //   highland pair (13-14, 0) is the north ridge socket (src/data/worldBlocks.js).
  //   Instances also carry E8 gathering nodes (blocked tiles, interact to gather):
  //   'O' Oak Tree (Woodcutting) · 'C' Copper Vein (Mining) · 'X' Sinistral Crystal Vein (Mining) · 'F' Fishing Spot (Fishing)
  //   And E24 objects (not glyphs — each instance lists them in `objects[]`):
  //   { id, kind: "chest", tx, ty, loot?: [itemId...] }  authored loot wins, else one roll on RPG.Data.OBJECTS.chestLootTable
  //   { id, kind: "trap", tx, ty }                       hidden walk-on snare, 10 % max HP, re-arms on re-enter (D27)

  RPG.Data.OVERWORLD_MAP = {
    id: "overworld_main",
    // E51 (D249) — display names only: The Vestibule (id/region ids unchanged); the world is Malkuth.
    name: "The Vestibule",
    region: "Malkuth",
    lore: "tutorial_island", // E25 — site canon lives in RPG.Data.LORE
    kind: "overworld",
    tileSize: 32,
    // 2026-12-18 — the bigger island (user: "increase the height of the starting
    // island", 36 x 28): the original 28 x 16 block is kept cell-for-cell in the
    // top-left (rows 0-15, cols 0-27); the land is appended east (cols 28-35)
    // and south (rows 16-27). The two landmasses are joined by the stone
    // bridge south of the Elcid road (rows 14-15, cols 13-14) and the east
    // causeway out of the tall grass (row 10, cols 24-27). Spawn, gates and
    // the rift keep their tile coordinates — only the world-space centre
    // (worldX / worldZ) shifts.
    cols: 36,
    rows: 28,
    spawn: { tx: 13, ty: 8 },
    wildTiles: {
      // E73 "Outward Pressure" (D239 · D241) — the open plains outside Elcid are no longer a
      // safe buffer: every '.' tile rolls at 0.12 per step. Only 'd' roads, the '=' stone
      // bridge and the portal tiles (V / G / D) stay safe. Data only — no glyph changed (D242).
      ".": { encounterId: "meadow_patrol", rate: 0.12, zoneName: "Open Plain (Wild)" },
      g: { encounterId: "meadow_patrol", rate: 0.16, zoneName: "Tall Grass (Wild)" },
      w: { encounterId: "meadow_patrol", rate: 0.18, zoneName: "Dark Woods (Wild)" },
      s: { encounterId: "frost_cavern", rate: 0.18, zoneName: "Highland Pass (Wild)" }
    },
    grid: [
      "~~~~^^^^^^...ss...^^^^^^~~~~~~~~~~~~",
      "~~~^^^DD^^..ssss..^^^^^^^~~~~~~~~~~~",
      "~~^^^^..^^..ssss..^^..^^^^~~~~~~~~~~",
      "~~^^^...~~..ssss..~~...^^^~~~~~~~~~~",
      "~^^^....~~~..==..~~~....^^^~~~~~..~~",
      "~^^^....~~~......~~~..GG^^^~~~~.ss.~", // E74: cols 13-14 reverted dd -> .. (the road north is a short stub, rows 6-8)
      "~^^^...~~~~..dd..gg...^^^^^~~~.sss.~",
      "~^^^..wwwww..dd..gggg..^^^^~~~.sss.~",
      "~^^^.wwwwww..dd..ggggg..^^^~~~..ss.~",
      "~^^^.wwwwww..VV..gggg...~~~~~.gggg.~",
      "~~^^.wwwwww.....~~~~....====dd.ggg.~",
      "~~^^.wwwwwww...~~~~~~..~~~~~.dgggg.~",
      "~~~^.wwwwwww...~~~~~~~~~~~~~.dgggg.~",
      "~~~^^^^^^^^^...~~~~~~~~~~~~~.dwww..~",
      "~~~~^^^^^^^~~==~~~~~~~~~~~~~.dwwww.~",
      "~~~~~~~~~~~~~==~~~~~~~~~~~~~.dwwww.~",
      "~~~~~~.......dd..............d....~~",
      "~~~~~~~......dd..............d....~~",
      "~~~~~~~wwwwwwdd.....gggggggggdwwww~~",
      "~~~~~~~~wwwwwdd.....gggggggggdwwww~~",
      "~~~~~~~~~wwwwdddddddddddddddddwwww~~",
      "~~~~~~~~~wwww......gggggggsssss...~~",
      "~~~~~~~~~~www......gggggggssssss..~~",
      "~~~~~~~~~~~..........ssssss......~~~",
      "~~~~~~~~~~~~.........sssssss.....~~~",
      "~~~~~~~~~~~~~^^^^^^^^^........~~~~~~",
      "~~~~~~~~~~~~~~~^^^^^^^......~~~~~~~~",
      "~~~~~~~~~~~~~~~~~~~~^^~~~~~~~~~~~~~~"
    ],
    portals: [
      {
        tx: 13,
        ty: 9,
        w: 2,
        h: 1,
        tileChar: "V",
        targetInstanceId: "instance_elcid",
        label: "Elcid Village",
        typeLabel: "Village Instance"
      },
      {
        tx: 22,
        ty: 5,
        w: 2,
        h: 1,
        tileChar: "G",
        targetInstanceId: "instance_woods",
        label: "Whispering Woods",
        typeLabel: "Overworld Instance"
      },
      {
        tx: 6,
        ty: 1,
        w: 2,
        h: 1,
        tileChar: "D",
        targetInstanceId: "instance_tower",
        label: "Sinistral Peak",
        typeLabel: "Dungeon Instance"
      },
      {
        // E3 layer B (D16) — the Phenomenon Gate: a `kind: "rift"` portal. It has NO
        // targetInstanceId (the generated floors are E4/E5) and no tileChar (its art is the
        // D217 `rift_gate` mesh in 3D; the 2D fallback draws nothing on it and registers no
        // name plate). E74 (D242 — gate tile B of the D89 sheet): the gate left the north
        // edge `ss` pair (13, 0) and now stands on the road pair (13-14, 6) against Elcid's
        // northern edge — the grid glyphs under it stay road (`d`).
        tx: 13,
        ty: 6,
        w: 2,
        h: 1,
        kind: "rift",
        label: "Phenomenon Gate",
        typeLabel: "Rift Gate"
      }
    ],
    // E74 (D242 · the D89 sheet's Watchtower east flank pick): the Watchtower POI stands on
    // the east flank beside the gate — cols 15-16, row 6. The grid tiles stay plain: the
    // building footprint is the tower (a 3D building prop via sceneWorld.build, a drawn
    // stone tower in the 2D fallback) and it blocks walking in worldEngine.isTileWalkable.
    // `height` / `color` / `roof` are the optional per-building look keys sceneWorld reads
    // (the defaults — 1.5 u, stoneDark, crimson — keep Elcid's inn exactly as it was).
    buildings: [
      {
        tx: 15,
        ty: 6,
        w: 2,
        h: 1,
        sign: "Watchtower",
        height: 2.4,
        color: "stone",
        roof: "slate"
      }
    ],
    objects: []
  };

  RPG.Data.INSTANCES = {
    instance_elcid: {
      id: "instance_elcid",
      name: "Elcid Village",
      kind: "village",
      typeLabel: "Village Instance",
      theme: "village",
      lore: "elcid_village",
      tileSize: 40,
      cols: 20,
      rows: 12,
      spawn: { tx: 10, ty: 10 },
      returnOverworldPos: { tx: 13, ty: 8 },
      grid: [
        "###~~~~#HHHHHH######",
        "###~~~~#HHHHHH#..O.#",
        "#...F~~#HH,HHH#....#",
        "#..~~~~#,,,,,,#..ff#",
        "#..~~~~#,,,,,,#....#",
        "#,,,,,====,,,,,,...#",
        "#,,,,,====,,,,,,...#",
        "#..~~~~#,,,,,,,,...#",
        "#..~~~~##,,,,####..#",
        "#...F~~#,,,,,,#....#",
        "#..~~~~#.,,,,,,....#",
        "########..EE..######"
      ],
      buildings: [
        { tx: 8, ty: 0, w: 6, h: 3, doorTx: 10, doorTy: 2, sign: "Shop" }
      ],
      npcs: [
        {
          id: "npc_selina",
          name: "Selina",
          tx: 14,
          ty: 5,
          facing: "down",
          palette: { hair: "#8b6d4b", cloak: "#3f4d3b", armor: "#78716c", accent: "#c9a25e" },
          kind: "dialog",
          dialogue: "Keep your lanterns lit past the walls. The dead stir in the Dark Woods and along Highland Pass — and they do not care how tired you are."
        },
        {
          id: "npc_innkeeper",
          name: "Shop & Innkeeper",
          tx: 10,
          ty: 3,
          facing: "down",
          palette: { hair: "#6b4c3b", cloak: "#2c3e55", armor: "#94a3b8", accent: "#c9a25e" },
          kind: "inn",
          dialogue: "Warm yourselves, then. Your party's HP and MP have been fully restored. The road will not care how you slept."
        },
        {
          // E26 (D45/D47) — the one and only vendor: stands beside the Elcid shop door.
          id: "npc_merchant",
          name: "Sera of the Scales",
          tx: 12,
          ty: 4,
          facing: "down",
          palette: { hair: "#3f3f46", cloak: "#7c2d12", armor: "#a16207", accent: "#fbbf24" },
          kind: "vendor",
          vendorId: "elcid_merchant"
        },
        {
          id: "npc_scout",
          name: "Town Scout",
          tx: 2,
          ty: 8,
          facing: "down",
          palette: { hair: "#475569", cloak: "#3b2c4a", armor: "#78828e", accent: "#b89052" },
          kind: "dialog",
          dialogue: "Stone bridge north — Whispering Woods, or the crypts under Sinistral Peak. Watch the shadows. The ones that move are the honest ones."
        },
        {
          // E38 (D168) — the forge: Master Tubal works the village hearth east of the market
          // rows. Tapping him (or pressing E beside him) opens The Forge — Craft & Temper.
          id: "npc_smith",
          name: "Master Tubal",
          tx: 16,
          ty: 5,
          facing: "left",
          palette: { hair: "#2f2a26", cloak: "#3b2f26", armor: "#57534e", accent: "#f59e0b" },
          kind: "forge",
          dialogue: "Bring me ore and a steady hand. I don't warm a fire for free — and I don't forge anything I'd be ashamed to be buried with."
        }
      ],
      monsters: [],
      objects: []
    },

    instance_woods: {
      id: "instance_woods",
      name: "Whispering Woods",
      kind: "overworld_instance",
      typeLabel: "Overworld Instance",
      theme: "woods",
      lore: "whispering_woods",
      tileSize: 40,
      cols: 20,
      rows: 12,
      spawn: { tx: 10, ty: 10 },
      returnOverworldPos: { tx: 21, ty: 5 },
      grid: [
        "########~~~~########",
        "#..O...#~~~~#..C...#",
        "#......#~~~~#......#",
        "#..O...#~~F~#..C...#",
        "#...,,,,====,,,,...#",
        "#...,,,,====,,,,...#",
        "#...,,,,~F~~#,,,...#",
        "#..f,,,,~~~~#,,,.O.#",
        "#......,,,,,,......#",
        "#...f..,,,,,,..f...#",
        "#.......,,,,.......#",
        "########.EE.########"
      ],
      buildings: [],
      npcs: [
        {
          id: "npc_ranger",
          name: "Woods Ranger",
          tx: 6,
          ty: 8,
          facing: "right",
          palette: { hair: "#4b5563", cloak: "#2a3c32", armor: "#7c8591", accent: "#c9a25e" },
          kind: "dialog",
          dialogue: "Risen dead prowl beneath these boughs. Fire and lightning scatter their cursed bones; nothing else does. Engage them carefully — or not at all."
        }
      ],
      monsters: [
        {
          id: "woods_slime_1",
          encounterId: "meadow_patrol",
          label: "Severed Husk",
          spriteKey: "enemy_slime",
          tx: 14,
          ty: 7,
          facing: "left",
          stepInterval: 0.72
        },
        {
          id: "woods_goblin_1",
          encounterId: "meadow_patrol",
          label: "Unclaimed Frames",
          spriteKey: "enemy_goblin",
          tx: 4,
          ty: 5,
          facing: "right",
          stepInterval: 0.65
        },
        {
          id: "woods_drake_1",
          encounterId: "frost_cavern",
          label: "Torn Cherub",
          spriteKey: "enemy_drake",
          tx: 15,
          ty: 2,
          facing: "down",
          stepInterval: 0.68
        }
      ],
      // E24 — two chests (one authored loot, one shared-table roll) + two traps, all just off the path.
      objects: [
        { id: "chest_woods_west", kind: "chest", tx: 2, ty: 2, loot: ["healing_herb", "oak_log"] },
        { id: "chest_woods_east", kind: "chest", tx: 17, ty: 4 },
        { id: "trap_woods_bridge", kind: "trap", tx: 9, ty: 5 },
        { id: "trap_woods_road", kind: "trap", tx: 8, ty: 9 }
      ]
    },

    instance_tower: {
      id: "instance_tower",
      name: "Sinistral Peak (1F)",
      kind: "dungeon",
      typeLabel: "Dungeon Instance",
      theme: "dungeon",
      lore: "sinistral_peak",
      tileSize: 40,
      cols: 20,
      rows: 12,
      spawn: { tx: 10, ty: 10 },
      returnOverworldPos: { tx: 6, ty: 2 },
      grid: [
        "####################",
        "#__________________#",
        "#__P____________P__#",
        "#__C____________C__#",
        "#__________________#",
        "#____P________P____#",
        "#__________________#",
        "#____X____X____X___#",
        "#__P____________P__#",
        "#__________________#",
        "#__________________#",
        "########.EE.########"
      ],
      buildings: [],
      npcs: [],
      monsters: [
        {
          id: "tower_golem_1",
          encounterId: "frost_cavern",
          label: "Calcified Choir",
          spriteKey: "enemy_golem",
          tx: 7,
          ty: 6,
          facing: "right",
          stepInterval: 0.82
        },
        {
          id: "tower_drake_1",
          encounterId: "frost_cavern",
          label: "Torn Cherub",
          spriteKey: "enemy_drake",
          tx: 13,
          ty: 6,
          facing: "left",
          stepInterval: 0.7
        },
        {
          id: "tower_boss_1",
          encounterId: "sinistral_throne",
          label: "The False Demiurge (Boss)",
          spriteKey: "enemy_sinistral",
          tx: 10,
          ty: 2,
          facing: "down",
          stationary: true,
          stepInterval: 1.0
        }
      ],
      // E24 — one chest off the boss approach + two traps on the way in.
      objects: [
        { id: "chest_tower_hall", kind: "chest", tx: 17, ty: 6, loot: ["mana_tonic"] },
        { id: "trap_tower_gate", kind: "trap", tx: 10, ty: 8 },
        { id: "trap_tower_hall", kind: "trap", tx: 7, ty: 5 }
      ]
    }
  };

  // E24 — Objects layer shared tables (D78 / D83 / D84). One item per un-authored
  // chest roll, drawn through RPG.Rand (never Math.random) so a seeded run replays it.
  RPG.Data.OBJECTS = {
    chestLootTable: ["healing_herb", "mana_tonic", "camp_ration", "copper_ore", "oak_log", "river_trout"],
    trapDamagePercent: 10, // each active hero loses 10 % of its own max HP
    trapMinHp: 1, // traps are never lethal
    trapRevealTiles: 2 // trap art is drawn only when the leader is within this many tiles (D83)
  };
})((window.RPG = window.RPG || {}));
