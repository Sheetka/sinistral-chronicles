(function (RPG) {
  RPG.Data = RPG.Data || {};

  // Strict SNES tile-grid maps inspired by Lufia II:
  // 1) Tutorial Island (Base Overworld, a subcontinent of Alefia) — multi-tile landmarks (2-tile Elcid Village!),
  //    Pokémon-style wild areas (tall grass, dark woods, rocky highlands) for random manual battles.
  // 2) Instances (Village, Overworld Instance, Dungeon) — visible 2D monsters walking tile-by-tile on the grid.
  //
  // Overworld tile legend:
  //   '~' Deep ocean / inland bay water (blocked)
  //   '.' Safe grass plains (walkable, safe)
  //   'd' Dirt clearing / road (walkable, safe)
  //   'g' Tall light-green wild grass (walkable, WILD random battle zone: meadow_patrol)
  //   'w' Dense dark-green wild woods (walkable, WILD random battle zone: meadow_patrol)
  //   's' Rocky highland pass (walkable, WILD random battle zone: frost_cavern)
  //   '^' Rocky mountain ridge (blocked)
  //   '=' Stone bridge (walkable, safe)
  //   'V' 2-tile Village portal -> Elcid Village (stepping on either tile enters!)
  //   'G' 2-tile Overworld Instance portal -> Whispering Woods
  //   'D' 2-tile Dungeon Mountain/Tower portal -> Sinistral Tower
  //   Instances also carry E8 gathering nodes (blocked tiles, interact to gather):
  //   'O' Oak Tree (Woodcutting) · 'C' Copper Vein (Mining) · 'X' Sinistral Crystal Vein (Mining) · 'F' Fishing Spot (Fishing)

  RPG.Data.OVERWORLD_MAP = {
    id: "overworld_main",
    name: "Tutorial Island",
    region: "Alefia",
    kind: "overworld",
    tileSize: 32,
    cols: 28,
    rows: 16,
    spawn: { tx: 13, ty: 8 },
    wildTiles: {
      g: { encounterId: "meadow_patrol", rate: 0.16, zoneName: "Tall Grass (Wild)" },
      w: { encounterId: "meadow_patrol", rate: 0.18, zoneName: "Dark Woods (Wild)" },
      s: { encounterId: "frost_cavern", rate: 0.18, zoneName: "Highland Pass (Wild)" }
    },
    grid: [
      "~~~~^^^^^^...ss...^^^^^^~~~~",
      "~~~^^^DD^^..ssss..^^^^^^^~~~",
      "~~^^^^..^^..ssss..^^..^^^^~~",
      "~~^^^...~~..ssss..~~...^^^~~",
      "~^^^....~~~..==..~~~....^^^~",
      "~^^^....~~~..dd..~~~..GG^^^~",
      "~^^^...~~~~..dd..gg...^^^^^~",
      "~^^^..wwwww..dd..gggg..^^^^~",
      "~^^^.wwwwww..dd..ggggg..^^^~",
      "~^^^.wwwwww..VV..gggg...~~~~",
      "~~^^.wwwwww.....~~~~....~~~~",
      "~~^^.wwwwwww...~~~~~~..~~~~~",
      "~~~^.wwwwwww...~~~~~~~~~~~~~",
      "~~~^^^^^^^^^...~~~~~~~~~~~~~",
      "~~~~^^^^^^^~~~~~~~~~~~~~~~~~",
      "~~~~~~~~~~~~~~~~~~~~~~~~~~~~"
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
      }
    ]
  };

  RPG.Data.INSTANCES = {
    instance_elcid: {
      id: "instance_elcid",
      name: "Elcid Village",
      kind: "village",
      typeLabel: "Village Instance",
      theme: "village",
      tileSize: 40,
      cols: 20,
      rows: 12,
      spawn: { tx: 10, ty: 10 },
      returnOverworldPos: { tx: 13, ty: 8 },
      grid: [
        "###~~~~#HHHHHH######",
        "###~~~~#HHHHHH#..O.#",
        "#..F~~~#HH,HHH#....#",
        "#..~~~~#,,,,,,#..ff#",
        "#..~~~~#,,,,,,#....#",
        "#,,,,,====,,,,,,...#",
        "#,,,,,====,,,,,,...#",
        "#..~~~~#,,,,,,,,...#",
        "#..~~~~##,,,,####..#",
        "#..F~~~#,,,,,,#....#",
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
          dialogue: "Keep your lanterns lit beyond Elcid's walls. The dead stir in the Dark Woods and along Highland Pass."
        },
        {
          id: "npc_innkeeper",
          name: "Shop & Innkeeper",
          tx: 10,
          ty: 3,
          facing: "down",
          palette: { hair: "#6b4c3b", cloak: "#2c3e55", armor: "#94a3b8", accent: "#c9a25e" },
          kind: "inn",
          dialogue: "Warm yourselves by the hearth at Elcid Inn. Your party's HP and MP have been fully restored."
        },
        {
          id: "npc_scout",
          name: "Town Scout",
          tx: 2,
          ty: 8,
          facing: "down",
          palette: { hair: "#475569", cloak: "#3b2c4a", armor: "#78828e", accent: "#b89052" },
          kind: "dialog",
          dialogue: "Cross the stone bridge north toward Whispering Woods or the crypts of Sinistral Peak. Watch the shadows inside."
        }
      ],
      monsters: []
    },

    instance_woods: {
      id: "instance_woods",
      name: "Whispering Woods",
      kind: "overworld_instance",
      typeLabel: "Overworld Instance",
      theme: "woods",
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
          dialogue: "Risen dead prowl beneath these boughs. Engage them carefully — fire and lightning scatter their cursed bones."
        }
      ],
      monsters: [
        {
          id: "woods_slime_1",
          encounterId: "meadow_patrol",
          label: "Blighted Carrion",
          spriteKey: "enemy_slime",
          tx: 14,
          ty: 7,
          facing: "left",
          stepInterval: 0.72
        },
        {
          id: "woods_goblin_1",
          encounterId: "meadow_patrol",
          label: "Skeletal Revenants",
          spriteKey: "enemy_goblin",
          tx: 4,
          ty: 5,
          facing: "right",
          stepInterval: 0.65
        },
        {
          id: "woods_drake_1",
          encounterId: "frost_cavern",
          label: "Blightwing Wraith",
          spriteKey: "enemy_drake",
          tx: 15,
          ty: 2,
          facing: "down",
          stepInterval: 0.68
        }
      ]
    },

    instance_tower: {
      id: "instance_tower",
      name: "Sinistral Peak (1F)",
      kind: "dungeon",
      typeLabel: "Dungeon Instance",
      theme: "dungeon",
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
          label: "Ossuary Behemoth",
          spriteKey: "enemy_golem",
          tx: 7,
          ty: 6,
          facing: "right",
          stepInterval: 0.82
        },
        {
          id: "tower_drake_1",
          encounterId: "frost_cavern",
          label: "Blightwing Wraith",
          spriteKey: "enemy_drake",
          tx: 13,
          ty: 6,
          facing: "left",
          stepInterval: 0.7
        },
        {
          id: "tower_boss_1",
          encounterId: "sinistral_throne",
          label: "Hollow Sovereign (Boss)",
          spriteKey: "enemy_sinistral",
          tx: 10,
          ty: 2,
          facing: "down",
          stationary: true,
          stepInterval: 1.0
        }
      ]
    }
  };
})((window.RPG = window.RPG || {}));
