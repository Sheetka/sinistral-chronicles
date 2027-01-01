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
  //   E74 "The Nine Blocks" (D242, 2026-12-19) first moved the Phenomenon Gate down against
  //   Elcid's northern edge; T0093 then lifted it onto the top highland plateau, and T0103
  //   (2026-12-26) finished the job on the exact 2x map: the plateau is ONE clean 6x6 square
  //   (cols 25-30 x rows 0-5) with the rift portal { tx: 26, ty: 2, w: 4, h: 2 } centred on it
  //   and the ridge socket pair (26-27, 0) kept (src/data/worldBlocks.js); the leftover north
  //   bridge stub (rows 8-9) is deleted (it sat in meadow, not over water); the north road
  //   (rows 12-17) is 2 tiles wide (cols 27-28), matching the 2-tile south road (T096); the
  //   Watchtower (cols 30-33, rows 12-13) lights its door pools ON the tower (doorTx/doorTy).
  //   Instances also carry E8 gathering nodes (blocked tiles, interact to gather):
  //   'O' Oak Tree (Woodcutting) · 'C' Copper Vein (Mining) · 'X' Sinistral Crystal Vein (Mining) · 'F' Fishing Spot (Fishing)
  //   And E24 objects (not glyphs — each instance lists them in `objects[]`):
  //   { id, kind: "chest", tx, ty, loot?: [itemId...] }  authored loot wins, else one roll on RPG.Data.OBJECTS.chestLootTable
  //   { id, kind: "trap", tx, ty }                       hidden walk-on snare, 10 % max HP, re-arms on re-enter (D27)

  // =========================================================================
  // Ticket 52 (2026-12-22) — the EXACT 2× scale-up of the original 36 × 28
  // organic island, verbatim from git show 5add334:src/data/worldMaps.js.
  // Every single original tile becomes an exact 2 × 2 block of the same glyph,
  // so the 72 × 56 grid replays the 5add334 island tile-for-tile (0 / 4,032
  // drift). This supersedes Ticket 42's hand-authored 72 × 56 organic island
  // wholesale. Shared objects keep their geometry:
  //   spawn  (13, 8)  -> (26, 16)   — the north road (T0103: now the 2-tile road, cols 27-28)
  //   VV Elcid (13,9) -> portal (26, 18, w4 h2)   · GG Woods (22,5) -> (44, 10, w4 h2)
  //   DD Peak (6,1)   -> portal (12, 2,  w4 h2)   · rift (13,6) -> (26, 12, w4 h2) — T0093 moved
  //   it to (26, 2, w4 h2) on the highland plateau (T0103: one 6x6 square, cols 25-30 x rows 0-5)
  //   Watchtower (15,6,2x1) -> building (30, 12, w4 h2)
  //   vestibule_north ridge socket (13-14, 0) -> ss pair at (26-27, 0)
  //   Ticket 47 (2026-12-22): the 8 ridge tiles directly in FRONT of the
  //   Whispering Woods gate (rows 6, cols 22-23 -> rows 12-13, cols 44-47) were
  //   opened to plain grass — the gate stays at (44, 10) and its south approach
  //   is now a clear front-edge gap (the arch + label read against open ground).
  function buildOverworld() {
    // the original 36 × 28 OVERWORLD_MAP grid, cell-for-cell from 5add334
    var ORIG = [
      "~~~~^^^^^^...ss...^^^^^^~~~~~~~~~~~~",
      "~~~^^^DD^^..ssss..^^^^^^^~~~~~~~~~~~",
      "~~^^^^..^^..ssss..^^..^^^^~~~~~~~~~~",
      "~~^^^...~~..ssss..~~...^^^~~~~~~~~~~",
      "~^^^....~~~..==..~~~....^^^~~~~~..~~",
      "~^^^....~~~......~~~..GG^^^~~~~.ss.~",
      "~^^^...~~~~..dd..gg.....^^^~~~.sss.~",   // T47: (22-23, 6) ^^ -> .. — the Whispering Woods front-edge gap
      "~^^^..wwwww..dd..gggg..^^^^~~~.sss.~",
      "~^^^.wwwwww..dd..ggggg..^^^~~~..ss.~",
      "~^^^.wwwwww..VV..gggg...~~~~~.gggg.~",
      "~~^^.wwwwww..dd.~~~~....====dd.ggg.~",
      "~~^^.wwwwwww.dd~~~~~~..~~~~~.dgggg.~",
      "~~~^.wwwwwww.dd~~~~~~~~~~~~~.dgggg.~",
      "~~~^^^^^^^^^.dd~~~~~~~~~~~~~.dwww..~",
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
    ];
    var grid = [];
    for (var r = 0; r < ORIG.length; r++) {
      var row = ORIG[r], a = "", b = "";
      for (var c = 0; c < row.length; c++) {
        a += row.charAt(c) + row.charAt(c);
        b += row.charAt(c) + row.charAt(c);
      }
      grid.push(a);
      grid.push(b);
    }
    // South road: rows 20‑27 and 32‑41 (scaled) – keep cols 27‑28 as road ‘d’, revert 26 & 29 to grass ‘.’
  var roadRows = [20,21,22,23,24,25,26,27, 32,33,34,35,36,37,38,39,40,41];
  for (var ri = 0; ri < roadRows.length; ri++) {
    var r = roadRows[ri];
    grid[r] = grid[r].slice(0, 26) + '.dd.' + grid[r].slice(30);
  }
  // South stone bridge: rows 28‑31 (scaled) – keep cols 27‑28 as bridge ‘=’, revert 26 & 29 to water ‘~’
  var bridgeRows = [28,29,30,31];
  for (var bi = 0; bi < bridgeRows.length; bi++) {
    var r = bridgeRows[bi];
    grid[r] = grid[r].slice(0, 26) + '~==~' + grid[r].slice(30);
  }
  return { grid: grid, COLS: 72, ROWS: 56 };
  }

  var overworld = buildOverworld();

  // T0103 — one clean 6x6 highland plateau above Elcid (cols 25-30 x rows 0-5):
  // clear stray 's' on rows 0-7 cols 24-31, then fill the plateau.
  for (var pR = 0; pR <= 7; pR++) {
    if (!overworld.grid[pR]) continue;
    var rowP = overworld.grid[pR];
    overworld.grid[pR] = rowP.substring(0, 24) + rowP.substring(24, 32).replace(/s/g, '.') + rowP.substring(32);
  }
  for (var fR = 0; fR <= 5; fR++) {
    if (!overworld.grid[fR]) continue;
    var rowF = overworld.grid[fR];
    overworld.grid[fR] = rowF.substring(0, 25) + 'ssssss' + rowF.substring(31);
  }
  // T0103 — delete the north bridge stub entirely: rows 8-9 cols 26-29 '=' -> '.'
  // (the retired T0093 post-pass used to narrow it to cols 27-28; with that pass gone
  // the raw 2x block is the full 4-wide stub, so all four columns revert to meadow).
  for (var bR = 8; bR <= 9; bR++) {
    if (!overworld.grid[bR]) continue;
    var rowB = overworld.grid[bR];
    overworld.grid[bR] = rowB.substring(0, 26) + '....' + rowB.substring(30);
  }
  // T0103 — narrow the north road rows 12-17 to cols 27-28 (mirror T096 south road)
  for (var nR = 12; nR <= 17; nR++) {
    if (!overworld.grid[nR]) continue;
    var rowN = overworld.grid[nR];
    overworld.grid[nR] = rowN.substring(0, 26) + '.' + rowN.substring(27, 29) + '.' + rowN.substring(30);
  }

  // T0109 — 1-tile paths, no overworld bridges, natural-land isthmuses, 3x2 Elcid block.
  // Supersedes the T096 / T0103 2-tile roads and the two `=` crossings: every `d` road is
  // ONE tile wide, the south bridge (rows 28-31) and the east causeway (rows 20-21) become
  // natural meadow isthmuses (the water `~` stays wherever it already was), and the Elcid
  // `V` block shrinks to cols 26-28 x rows 18-19 (6 tiles) under the 3 u x 2 u town_elcid.
  function paintRow(r, c0, glyphs) {
    var row = overworld.grid[r];
    if (!row) return;
    overworld.grid[r] = row.substring(0, c0) + glyphs + row.substring(c0 + glyphs.length);
  }
  var tR;
  for (tR = 12; tR <= 17; tR++) paintRow(tR, 26, '.d..');      // north road -> col 27
  for (tR = 20; tR <= 27; tR++) paintRow(tR, 26, '.d..');      // south road -> col 27
  for (tR = 32; tR <= 39; tR++) paintRow(tR, 26, '.d..');
  paintRow(18, 29, '.');                                       // V block 4 -> 3 wide (cols 26-28)
  paintRow(19, 29, '.');
  // south crossing: flared natural isthmus (waist 4 wide), road on col 27
  paintRow(28, 25, '..d...');
  paintRow(29, 26, '.d...');
  paintRow(30, 26, '.d..');
  paintRow(31, 25, '..d...');
  // east causeway: diamond natural isthmus, the road row is row 20
  paintRow(19, 50, '....');
  paintRow(20, 48, 'dddddddddd');
  paintRow(21, 48, '..........');
  paintRow(22, 48, '.......');
  paintRow(23, 49, '.....');
  // east road: col 58 rows 20-39 `d`, col 59 rows 20-41 plain land
  for (tR = 20; tR <= 41; tR++) paintRow(tR, 58, tR <= 39 ? 'd.' : '..');
  // east-west road: row 40 cols 27-58 `d` (closes the old 1-tile gap at (29,40)), row 41 plain
  paintRow(40, 27, 'dddddddddddddddddddddddddddddddd');         // cols 27-58 (32 tiles)
  paintRow(41, 27, '.................................');       // cols 27-59 (33 tiles)
  // F0001 — Elcid east road across the hero's meadow: one continuous 1-tile 'd' road
  // east from Elcid (col 28, row 19) across the meadow, stepping down into the
  // existing east causeway (row 20 cols 48-57) and the east road (col 58).
  paintRow(19, 29, "ddddddddddddddddddd");   // cols 29-47, row 19 (row 19 col 29 was '.', col 47 steps down)
  paintRow(20, 47, "d");                   // col 47, row 20 steps down into the causeway

  // B0025 — north mountain rim + endless water horizon: the 3D ridge is added in
  // sceneWorld.js (peak_a/b/c, rock_boulder, bg_ridge) behind the north edge.
  // The SEA apron reach is extended in sceneWorld.js SEA.REACH to 400+ and fog
  // density tuned in world3d.js so water dissolves into horizon with zero square
  // corners visible. No grid tile changes needed — the existing north mountain
  // tiles frame the island.

  RPG.Data.OVERWORLD_MAP = {
    id: "overworld_main",
    // E51 (D249) — display names only: The Vestibule (id/region ids unchanged); the world is Malkuth.
    name: "The Vestibule",
    region: "Malkuth",
    lore: "tutorial_island", // E25 — site canon lives in RPG.Data.LORE
    kind: "overworld",
    tileSize: 32,
    // Ticket 52 (2026-12-22) — the exact 2× scale-up of the original 36 × 28
    // island shipped at 5add334 (built in buildOverworld above): every original
    // tile is an exact 2 × 2 block, so spawn / gates / the rift / the Watchtower
    // keep their tile coordinates scaled ×2 and the world-space centre
    // (worldX / worldZ) is simply twice the 36 × 28 centre.
    cols: 72,
    rows: 56,
    spawn: { tx: 27, ty: 20 },   // T0109: the surviving 1-tile road column, directly below the town gate
    wildTiles: {
      // E73 "Outward Pressure" (D239 · D241) — the open plains outside Elcid are no longer a
      // safe buffer: every '.' tile rolls at 0.12 per step. Only 'd' roads, the '=' stone
      // bridge and the portal tiles (V / G / D) stay safe. Data only — no glyph changed (D242).
      ".": { encounterId: "meadow_patrol", rate: 0.12, zoneName: "Open Plain (Wild)" },
      g: { encounterId: "meadow_patrol", rate: 0.16, zoneName: "Tall Grass (Wild)" },
      // T0136 "Biome Plates": the wild row's explicit `theme` overrides the encounter's
      // own theme so the battle backdrop matches the biome fought in (w → the woods
      // clearing plate, s → the mountain-pass plate; main.js resolves it).
      w: { encounterId: "meadow_patrol", rate: 0.18, zoneName: "Dark Woods (Wild)", theme: "woods" },
      s: { encounterId: "frost_cavern", rate: 0.18, zoneName: "Highland Pass (Wild)", theme: "peak" }
    },

    grid: overworld.grid,

    portals: [
      {
        id: "vestibule_elcid_south",
        nodeId: "vestibule_elcid_south",
        tx: 26,
        ty: 18,
        w: 3,
        h: 2,
        // T0109: the 3 x 2 town_elcid mesh (3.0 u x 2.0 u, door on its +Z face) is centred
        // EXACTLY on the cols 26-28 x rows 18-19 block — u 27 = the centre of tile 27, v 18.5 =
        // the seam between rows 18 and 19 (sceneWorld.build reads `mount`; G / D keep their anchors)
        mount: { u: 27, v: 18.5 },
        tileChar: "V",
        targetInstanceId: "instance_elcid",
        targetRef: { mapId: "instance_elcid", nodeId: "elcid_south_gate" },
        arriveAt: { tx: 50, ty: 85 },   // B0019: the 1.6x town (102 x 96) — just inside the South Gate, matches the town spawn
        label: "Elcid Village",
        typeLabel: "Village Instance"
      },
      {
        id: "vestibule_elcid_north",
        nodeId: "vestibule_elcid_north",
        // the silent north door: ONE tile on the 1-wide road column (T0109) — like the
        // original 1 x 1 door, the tile below stays free so a walk down the road reaches the
        // V door (Elcid South) without an early entry.
        tx: 27,
        ty: 16,
        w: 1,
        h: 1,
        targetInstanceId: "instance_elcid",
        targetRef: { mapId: "instance_elcid", nodeId: "elcid_north_gate" },
        arriveAt: { tx: 50, ty: 9 },   // B0019: the 1.6x town (102 x 96) — one tile inside the North Gate (portal rows 7-8)
        label: "Elcid North Gate",
        typeLabel: "Village Instance"
      },
      {
        id: "vestibule_woods",
        nodeId: "vestibule_woods",
        tx: 44,
        ty: 10,
        w: 4,
        h: 2,
        // Gate v2 (0-AH): the grove_woods mesh is 2.90 w x 1.84 d — at the default
        // 0.65-row cutout anchor (v 10.8) the 2-deep body overhangs the rows 10-11
        // block by ~0.3 tile south. `mount` pins it to the block centre (the same
        // fix the Elcid V block got in T0109): u 45.5 = centre of cols 44-47,
        // v 10.5 = the rows 10-11 seam.
        mount: { u: 45.5, v: 10.5 },
        tileChar: "G",
        targetInstanceId: "instance_woods",
        targetRef: { mapId: "instance_woods", nodeId: "woods_south_door" },
        arriveAt: { tx: 10, ty: 10 },
        label: "Whispering Woods",
        typeLabel: "Overworld Instance"
      },
      {
        tx: 12,
        ty: 2,
        w: 4,
        h: 2,
        // Gate v2 (0-AH): dungeon_peak is 2.96 w x 1.98 d — same 0.65-anchor
        // overhang fix as the G gate: u 13.5 = centre of cols 12-15, v 2.5 = the
        // rows 2-3 seam, so the 2-deep crag sits flush on its 4x2 block.
        mount: { u: 13.5, v: 2.5 },
        tileChar: "D",
        targetInstanceId: "instance_tower",
        label: "Sinistral Peak",
        typeLabel: "Dungeon Instance"
      },
      {
        tx: 26,
        ty: 2,
        w: 4,
        h: 2,
        kind: "rift",
        label: "Phenomenon Gate",
        typeLabel: "Rift Gate"
      }
    ],
    // E74 (D242 · the D89 sheet's Watchtower east flank pick, scaled ×2 by Ticket 52):
    // the Watchtower POI stands on the east flank beside the gate — the 2× block of the
    // original (15,6,2x1) is cols 30-33, rows 12-13. The grid tiles stay plain: the
    // building footprint is the tower (a 3D building prop via sceneWorld.build, a drawn
    // stone tower in the 2D fallback) and it blocks walking in worldEngine.isTileWalkable.
    // `height` / `color` / `roof` are the optional per-building look keys sceneWorld reads
    // (the defaults — 1.5 u, stoneDark, crimson — keep Elcid's inn exactly as it was).
    buildings: [
      {
        tx: 30,
        ty: 12,
        w: 4,
        h: 2,
        doorTx: 31,
        doorTy: 12,
        sign: "Watchtower",
        model: "bld_watchtower",
        height: 2.4,
        color: "stone",
        roof: "slate"
      }
    ],
    objects: []
  };

  // =========================================================================
  // E81 "Elcid — The Crossroads" (2026-12-20 redesign sheet — the 64 x 60 town).
  //
  // The expanded village is built from clean rectangles: the layout follows the
  // 64 x 60 sheet (cols 0-63 west -> east, rows 0-59 north -> south), small decor
  // stays approximate. NO new tile glyph — the existing instance contract only:
  //   '.'  grass / open ground        ','  cobblestone lane + plaza
  //   '~'  river / canal              '='  bridge / dock pier
  //   '#'  town wall (stone)          'H'  building footprint (blocks walking)
  //   'f'  garden / croft rows        'O'  oak tree (Woodcutting node)
  //   'F'  fishing spot (in water)    'E'  not used — the three gates are doorway portals
  //
  // The districts are the quiet on-screen label when the leader walks in; the
  // three gates are doorway records paired with the overworld's south / north
  // village doors and the Whispering Woods' west door (one doorway rule, E81).
  // =========================================================================
  function buildElcidTown() {
    // B0019 — the 1.6x town: 102 x 96 (every rect scaled from the 64 x 60 sheet by 1.6, rounded)
    var COLS = 102, ROWS = 96;
    var cells = [];
    for (var y0 = 0; y0 < ROWS; y0++) {
      var line = [];
      for (var x0 = 0; x0 < COLS; x0++) line.push(".");
      cells.push(line);
    }
    function fill(x0, y0, w, h, ch) {
      for (var yy = y0; yy < y0 + h; yy++) {
        for (var xx = x0; xx < x0 + w; xx++) {
          if (yy < 0 || yy >= ROWS || xx < 0 || xx >= COLS) continue;
          cells[yy][xx] = ch;
        }
      }
    }
    function outline(x0, y0, w, h, ch) {
      fill(x0, y0, w, 1, ch);
      fill(x0, y0 + h - 1, w, 1, ch);
      fill(x0, y0, 1, h, ch);
      fill(x0 + w - 1, y0, 1, h, ch);
    }

    // --- water: the north river, the canal (west -> east), the south outlet ---
    // T0089 — the ONE connected waterway: the canal (cols 16-69, rows 64-71) spills
    // into the south outlet (cols 66-70, rows 72-95) with a true 4-connected seam
    // at (66,71)/(66,72) — before, the canal and the outlet were two separate ponds.
    fill(27, 0, 10, 67, "~");        // north river: cols 27-36, rows 0-66 (scaled 1.6× from orig)
    fill(16, 64, 54, 8, "~");       // canal + west basin: cols 16-69, rows 64-71 (scaled 1.6× from orig)
    fill(66, 72, 5, 24, "~");       // outlet: cols 66-70, rows 72-95 (scaled 1.6× from orig)
    fill(70, 72, 1, 1, "=");       // B0019: one dock edge tile east of the outlet spot (69,72)

    // --- bridges + dock piers ---
    fill(27, 46, 10, 5, "=");        // the river bridge on the east-west road (scaled 1.6×)
    fill(27, 19, 3, 3, "=");        // the Foundry Annex pier (scaled 1.6×)
    fill(62, 64, 3, 2, "=");        // the Canal Docks pier (scaled 1.6×)

    // --- cobbled lanes: the main avenue, the market plaza, the east-west road ---
    fill(48, 6, 5, 82, ",");        // N-S avenue: cols 48-52, rows 6-88 (scaled 1.6× from orig)
    fill(37, 43, 27, 14, ",");      // Central Market plaza: cols 37-63, rows 43-56 (scaled 1.6× from orig)
    fill(64, 46, 32, 5, ",");       // E-W road (east of the plaza): cols 64-95, rows 46-50 (scaled 1.6× from orig)
    fill(5, 8, 22, 42, ",");        // Foundry Ward yard: cols 5-26, rows 8-49 (scaled 1.6× from orig)
    fill(37, 11, 11, 10, ",");      // Watchpost yard: cols 37-37, rows 11-20 (shifted east 1 col for river)
    fill(37, 34, 11, 8, ",");      // Scalehouse market yard: cols 37-37, rows 34-41 (shifted east 1 col for river)
    fill(53, 35, 13, 6, ",");        // Walled Lamp Inn front: cols 53-65, rows 35-40 (scaled 1.6× from orig)
    fill(77, 27, 3, 8, ",");        // Chapel Close inner walk: cols 77-79, rows 27-34 (scaled 1.6× from orig)
    fill(77, 37, 3, 10, ",");        // chapel gate path: cols 77-79, rows 37-46 (scaled 1.6× from orig)
    fill(54, 59, 18, 5, ",");       // Canal Docks walk: cols 54-71, rows 59-63 (scaled 1.6× from orig)
    fill(48, 64, 5, 8, "=");        // the avenue's bridge over the canal (scaled 1.6× from orig)

    return finishElcidTown(cells, fill, outline);
  }

  function finishElcidTown(cells, fill, outline) {
    // B0019 — the 1.6x town: 102 x 96
    var COLS = 102, ROWS = 96;

    // --- the town walls (gaps = the three gates + the canal outlet) ---
    fill(34, 3, 13, 2, "#");         // north wall: cols 34-46
    fill(54, 3, 48, 2, "#");        // north wall: cols 54-101
    fill(96, 3, 2, 43, "#");        // east wall: rows 3-45
    fill(96, 51, 2, 42, "#");       // east wall: rows 51-92
    fill(34, 91, 32, 2, "#");       // south wall: cols 34-65
    fill(70, 91, 32, 2, "#");       // south wall: cols 70-101
    outline(67, 6, 22, 30, "#");    // Covenant Chapel precinct: cols 67-88, rows 6-35
    fill(77, 35, 3, 2, ",");        // the precinct's south gate

    // --- gardens, crofts, trees ---
    fill(70, 53, 11, 19, "f");       // Physic Gardens rows: cols 70-80, rows 53-71
    fill(3, 74, 11, 11, "f");         // The Crofts: west field, cols 3-13, rows 74-84
    fill(18, 77, 13, 13, "f");        // The Crofts: south field, cols 18-30, rows 77-89
    fill(35, 72, 11, 16, "f");       // the croft field inside the south wall
    [[99, 8], [99, 19], [98, 32], [99, 48], [99, 64], [99, 80], [8, 70], [24, 72]].forEach(function (p) {
      cells[p[1]][p[0]] = "O";      // 8 oak trees: 6 on the woods edge + 2 in the crofts
    });
    [[38, 88], [43, 88], [56, 88], [61, 88],
     [98, 56], [98, 72], [98, 88],
     [72, 27], [85, 29],
     [83, 61],
     [37, 22], [26, 56], [37, 26], [37, 42],
     [16, 74], [30, 75]
    ].forEach(function (p) {
      cells[p[1]][p[0]] = "O";
    });

    // --- fishing spots (in the water) ---
    [[30, 19], [16, 66], [59, 64], [69, 72]].forEach(function (p) {
      cells[p[1]][p[0]] = "F";      // river dock · west canal · mill race · canal outlet
    });

    // --- the ten landmark buildings (footprints are `H` — they block walking) ---
    // B0019: all positions ×1.6 rounded; footprints derived from mesh dims ×1.6 rounded
    var buildings = [
      // the inn is FIRST: the chimney smoke + door pools read the first building prop
      // T0089 — tintVariant keys the world3d PROP_TINT_VARIANTS roof pass: the inn +
      // scalehouse get the warm terracotta-red roofs, the apothecary a muted green.
      { tx: 54, ty: 27, w: 10, h: 8, doorTx: 58, doorTy: 34, sign: "Walled Lamp Inn", model: "bld_inn", tintVariant: "roofTerracotta" },
      { tx: 37, ty: 27, w: 10, h: 6, doorTx: 40, doorTy: 32, sign: "Scalehouse", model: "bld_scalehouse", tintVariant: "roofTerracotta" },
      { tx: 75, ty: 14, w: 10, h: 13, doorTx: 78, doorTy: 26, sign: "Covenant Chapel", model: "bld_chapel", height: 2.4, color: "stone", roof: "slate" },
      { tx: 5, ty: 10, w: 11, h: 15, doorTx: 10, doorTy: 22, sign: "Foundry Annex", model: "bld_foundry", height: 1.9, color: "stoneDark", roof: "slate" },
      { tx: 85, ty: 59, w: 8, h: 8, doorTx: 88, doorTy: 66, sign: "Apothecary", model: "bld_apothecary", tintVariant: "roofGreen" },
      { tx: 56, ty: 58, w: 5, h: 5, doorTx: 58, doorTy: 61, sign: "Watermill", model: "bld_watermill" },
      { tx: 38, ty: 6, w: 8, h: 5, doorTx: 42, doorTy: 10, sign: "Watchpost", model: "bld_watchpost", height: 1.9, color: "stone", roof: "slate" },
      { tx: 46, ty: 3, w: 8, h: 3, doorTx: 50, doorTy: 5, sign: "North Gate", model: "bld_gatehouse", height: 2.2, color: "stone", roof: "slate" },
      { tx: 46, ty: 88, w: 8, h: 3, doorTx: 50, doorTy: 90, sign: "South Gate", model: "bld_gatehouse", height: 2.2, color: "stone", roof: "slate" },
      { tx: 91, ty: 43, w: 5, h: 3, doorTx: 93, doorTy: 45, sign: "Whispering Woods Gate", model: "bld_woods_gate", height: 2.2, color: "stone", roof: "slate" }
    ];
    buildings.forEach(function (b) { fill(b.tx, b.ty, b.w, b.h, "H"); });

    return elcidTownRecord(cells, buildings, COLS, ROWS);
  }

  // The town's record: districts, doorway records, the eight townsfolk, the 2D fixtures.
  function elcidTownRecord(cells, buildings, COLS, ROWS) {
    // T0089 — the two true canal crossings: `=` groups that span water and carry
    // the arched prop_canal_bridge deck (sceneWorld marks their tiles overWater:
    // water flows beneath, the ground box gives way to the arch). `walk` is the
    // crossing's walking axis — "ew" lays the deck east-west (river bridge over
    // the north-south river), "ns" north-south (the avenue over the canal). The
    // two dock piers (Foundry 2x2 + Canal Docks 2x3) are NOT crossings: they keep
    // their solid flush decks.
    var CANAL_BRIDGES = [
      { tx: 27, ty: 46, w: 10, h: 5, walk: "ew" },
      { tx: 48, ty: 64, w: 5, h: 8, walk: "ns" }
    ];
    // T0089 — the village dressing: the T0090/T0092 Blender props mounted by the
    // sceneWorld instance lane. Every spot is clear of building footprints, door
    // tiles, the three portals, lamps, gathering nodes and the walk lanes' centres
    // (props are visual only — the tile grid's walkability never changes, except
    // B0012: the six market stalls are taller 1.6× and carry blocks:true, which
    // elcidTownRecord derives into the map's blocked-tile list below).
    var PROPS = [
      // the Central Market: six striped stalls around the Wellmarket plaza,
      // pulled clear of the canal bridge opening and all building doorways,
      // arranged cleanly around the plaza perimeter with rotY facing inward.
      // B0012: scaled up 1.6× (~1.28 u → ~2.05 u tall) + solid walk-blocked tiles
      // B0019: stalls scaled 1.6x (ty 48 north row / ty 51 south row)
      // B0022: repositioned clear of canal bridge & doorways, rotY faces inward.
      { model: "prop_market_stall", tx: 37, ty: 45, meshScale: 1.6, blocks: true, rotY: 0 },             // west side, faces east
      { model: "prop_market_stall", tx: 43, ty: 45, meshScale: 1.6, blocks: true, rotY: 0 },             // west side, faces east
      { model: "prop_market_stall", tx: 61, ty: 45, meshScale: 1.6, blocks: true, rotY: -Math.PI / 2 },   // east side, faces west
      { model: "prop_market_stall", tx: 61, ty: 51, meshScale: 1.6, blocks: true, rotY: -Math.PI / 2 },   // south side east, faces west
      { model: "prop_market_stall", tx: 43, ty: 51, meshScale: 1.6, blocks: true, rotY: Math.PI },         // south side west, faces north
      { model: "prop_market_stall", tx: 37, ty: 51, meshScale: 1.6, blocks: true, rotY: Math.PI },         // west side south, faces north
      // barrels + crates + sacks: the market corners, the docks walk, the foundry yard
      { model: "prop_crates", tx: 37, ty: 53 }, { model: "prop_crates", tx: 62, ty: 48 },
      { model: "prop_crates", tx: 64, ty: 61 }, { model: "prop_crates", tx: 8, ty: 26 },
      { model: "prop_crates", tx: 14, ty: 26 },
      // benches: the plaza, the chapel close
      { model: "prop_bench", tx: 38, ty: 50 }, { model: "prop_bench", tx: 59, ty: 46 },
      { model: "prop_bench", tx: 78, ty: 32 },
      // planters: the chapel gate path + the apothecary step
      { model: "prop_planter", tx: 80, ty: 40 }, { model: "prop_planter", tx: 74, ty: 40 },
      { model: "prop_planter", tx: 85, ty: 69 },
      // fenced plots: the two croft fields + the herb plot by the apothecary
      { model: "prop_fence", tx: 5, ty: 72 }, { model: "prop_fence", tx: 6, ty: 72 },
      { model: "prop_fence", tx: 8, ty: 72 }, { model: "prop_fence", tx: 10, ty: 72 },
      { model: "prop_fence", tx: 11, ty: 72 },
      { model: "prop_fence", tx: 19, ty: 75 }, { model: "prop_fence", tx: 21, ty: 75 },
      { model: "prop_fence", tx: 22, ty: 75 }, { model: "prop_fence", tx: 24, ty: 75 },
      { model: "prop_fence", tx: 26, ty: 75 }, { model: "prop_fence", tx: 27, ty: 75 },
      { model: "prop_fence", tx: 82, ty: 70 }, { model: "prop_fence", tx: 83, ty: 70 },
      { model: "prop_fence", tx: 85, ty: 70 }, { model: "prop_fence", tx: 86, ty: 70 },
      { model: "prop_fence", tx: 88, ty: 70 },
      // croft cottages in the south-west fields (B0022: scaled to F0037 building scale)
      { model: "prop_cottage", tx: 14, ty: 78, meshScale: 1.6 },
      { model: "prop_cottage", tx: 32, ty: 75, meshScale: 1.6 },
      { model: "prop_cottage", tx: 46, ty: 74, meshScale: 1.6 },
      // ore / coal piles in the Foundry Annex yard (boulder mesh, small + dark)
      { model: "rock_boulder", tx: 6, ty: 27, meshScale: 0.42, color: "stoneDark" },
      { model: "rock_boulder", tx: 13, ty: 24, meshScale: 0.38, color: "stoneDark" },
      { model: "rock_boulder", tx: 8, ty: 38, meshScale: 0.40, color: "stoneDark" },
      // the four hanging guild signs (T0092) at their doors
      { model: "prop_sign_inn", tx: 54, ty: 35 }, { model: "prop_sign_scales", tx: 38, ty: 34 },
      { model: "prop_sign_foundry", tx: 8, ty: 24 }, { model: "prop_sign_apothecary", tx: 86, ty: 67 },
      // banners flanking the avenue at both gates
      { model: "prop_banner", tx: 46, ty: 85 }, { model: "prop_banner", tx: 53, ty: 85 },
      { model: "prop_banner", tx: 46, ty: 8 }, { model: "prop_banner", tx: 53, ty: 8 },
      // B0022 — supporting props per district using existing prop_* meshes.
      // Foundry yard
      { model: "prop_anvil", tx: 7, ty: 27 },
      { model: "prop_ingot_stack", tx: 12, ty: 27 },
      { model: "prop_weapon_rack", tx: 10, ty: 26 },
      // Physic Gardens / Apothecary
      { model: "prop_glasshouse", tx: 74, ty: 65 },
      { model: "prop_herb_rack", tx: 76, ty: 62 },
      { model: "prop_hedge", tx: 78, ty: 58 },
      // Inn & plaza — notice board moved to the south‑west plaza edge
      { model: "prop_notice_board", tx: 46, ty: 55 },
      { model: "prop_brazier_stand", tx: 53, ty: 55 },
      { model: "prop_statue", tx: 50, ty: 47 },
      // Streets & canal curbs
      { model: "prop_bollard", tx: 48, ty: 72 },
      { model: "prop_bollard", tx: 52, ty: 72 },
      { model: "prop_wheelbarrow", tx: 44, ty: 73 },
      { model: "prop_hay_bale", tx: 64, ty: 52 }
    ];
    // B0012 — the walk-blocked tiles: every prop carrying `blocks: true` makes
    // its tile non-walkable (the market stalls — solid counters you cannot
    // walk through). Derived, so future blocking props only need `blocks: true`.
    var BLOCKED = PROPS.filter(function (p) { return p.blocks === true; })
      .map(function (p) { return p.tx + "," + p.ty; });
    return {
      cols: COLS,
      rows: ROWS,
      grid: cells.map(function (row) { return row.join(""); }),
      canalBridges: CANAL_BRIDGES,
      props: PROPS,
      blocked: BLOCKED,
      // E81 — the quiet district labels (first match wins; the rects never overlap)
      districts: [
        { id: "foundry", name: "Foundry Ward", tx: 3, ty: 6, w: 24, h: 43 },
        { id: "watch", name: "Watch Row", tx: 35, ty: 3, w: 19, h: 19 },
        { id: "scale", name: "Scale Row", tx: 35, ty: 27, w: 13, h: 14 },
        { id: "lamp", name: "Lamp Row", tx: 53, ty: 27, w: 13, h: 14 },
        { id: "wellmarket", name: "The Wellmarket", tx: 37, ty: 42, w: 27, h: 16 },
        { id: "chapel", name: "Chapel Close", tx: 67, ty: 6, w: 22, h: 30 },
        { id: "gardens", name: "Physic Gardens", tx: 70, ty: 50, w: 24, h: 26 },
        { id: "millrace", name: "The Millrace", tx: 54, ty: 59, w: 16, h: 21 },
        { id: "crofts", name: "The Crofts", tx: 0, ty: 69, w: 34, h: 27 }
      ],
      buildings: buildings,
      arch: { tx: 48, ty: 90 },   // the South Gate foreground arch (2D fixture)
      // E81 — the three gates: doorway records paired on BOTH sides
      portals: [
        {
          id: "elcid_south_gate",
          nodeId: "elcid_south_gate",
          tx: 48, ty: 86, w: 5, h: 2,
          targetRef: { mapId: "overworld_main", nodeId: "vestibule_elcid_south" },
          arriveAt: { tx: 27, ty: 20 },
          label: "South Gate",
          typeLabel: "To Grishard & Misty Pier"
        },
        {
          id: "elcid_north_gate",
          nodeId: "elcid_north_gate",
          tx: 48, ty: 7, w: 5, h: 2,
          targetRef: { mapId: "overworld_main", nodeId: "vestibule_elcid_north" },
          arriveAt: { tx: 27, ty: 14 },
          label: "North Gate",
          typeLabel: "To the Phenomenon Gate"
        },
        {
          id: "elcid_woods_gate",
          nodeId: "elcid_woods_gate",
          tx: 93, ty: 46, w: 2, h: 3,
          targetRef: { mapId: "overworld_main", nodeId: "vestibule_elcid_east_exit" },
          arriveAt: { tx: 30, ty: 19 },
          label: "East Gate",
          typeLabel: "To the Overworld"
        }
      ],
      npcs: [
        {
          // E81 — Selina stays FIRST (world.npcs[0]): she keeps the Apothecary & Gardens.
          id: "npc_selina",
          name: "Selina",
          tx: 88, ty: 71,
          facing: "left",
          palette: { hair: "#8b6d4b", cloak: "#3f4d3b", armor: "#78716c", accent: "#c9a25e" },
          kind: "dialog",
          dialogue: "Keep your lanterns lit past the walls. The dead stir in the Dark Woods and along Highland Pass — and they do not care how tired you are."
        },
        {
          id: "npc_innkeeper",
          name: "Shop & Innkeeper",
          tx: 58, ty: 37,
          facing: "down",
          palette: { hair: "#6b4c3b", cloak: "#2c3e55", armor: "#94a3b8", accent: "#c9a25e" },
          kind: "inn",
          dialogue: "Warm yourselves, then. Your party's HP and MP have been fully restored. The road will not care how you slept."
        },
        {
          // E26 (D45/D47) — the one and only vendor: stands outside the Scalehouse.
          id: "npc_merchant",
          name: "Sera of the Scales",
          tx: 42, ty: 35,
          facing: "down",
          palette: { hair: "#3f3f46", cloak: "#7c2d12", armor: "#a16207", accent: "#fbbf24" },
          kind: "vendor",
          vendorId: "elcid_merchant"
        },
        {
          id: "npc_scout",
          name: "Town Scout",
          tx: 53, ty: 83,
          facing: "left",
          palette: { hair: "#475569", cloak: "#3b2c4a", armor: "#78828e", accent: "#b89052" },
          kind: "dialog",
          dialogue: "Stone bridge north — Whispering Woods, or the crypts under Sinistral Peak. Watch the shadows. The ones that move are the honest ones."
        },
        {
          // E38 (D168) — the forge: Master Tubal works the Foundry Annex yard.
          id: "npc_smith",
          name: "Master Tubal",
          tx: 3, ty: 29,
          facing: "right",
          palette: { hair: "#2f2a26", cloak: "#3b2f26", armor: "#57534e", accent: "#f59e0b" },
          kind: "forge",
          dialogue: "Bring me ore and a steady hand. I don't warm a fire for free — and I don't forge anything I'd be ashamed to be buried with."
        },
        {
          // E81 — Virgil the Unlit keeps the in-town Watchpost (D267).
          id: "npc_virgil",
          name: "Virgil the Unlit",
          tx: 42, ty: 13,
          facing: "down",
          palette: { hair: "#5b6470", cloak: "#2a3f47", armor: "#535c63", accent: "#f29f3d" },
          kind: "dialog",
          dialogue: "The Watchpost keeps the lamp-book for every road out of Elcid. Sign it before you walk north — and never carry an unlit lantern past the walls."
        },
        {
          // E81 — Sister Cassia at the Covenant Chapel (talk-only; Runecrafting later).
          id: "npc_cassia",
          name: "Sister Cassia",
          tx: 78, ty: 29,
          facing: "down",
          palette: { hair: "#d8cbb0", cloak: "#4a1f5c", armor: "#c9a24b", accent: "#ffb84d" },
          kind: "dialog",
          dialogue: "The Chapel keeps the tuning forks and the ledgers. Some pages are best left closed — the ones you open, you will have to answer for."
        },
        {
          // E81 — Paracels keeps the cellar under Selina's Apothecary (Alchemy later).
          id: "npc_paracels",
          name: "Paracels",
          tx: 83, ty: 67,
          facing: "right",
          palette: { hair: "#b0a89c", cloak: "#2b2b2e", armor: "#4a4a4e", accent: "#88b06a" },
          kind: "dialog",
          dialogue: "Mind the cellar steps. Selina grows the simples up here; I take them apart down there. Do not ask what the stains are."
        }
      ]
    };
  }

  RPG.Data.INSTANCES = {
    // E81 "Elcid — The Crossroads" (the 2026-12-20 redesign, 64 x 60): built by
    // buildElcidTown() above — the grid, the nine districts, the ten landmark
    // buildings, the three gates (doorway records) and the eight townsfolk.
    instance_elcid: (function () {
      var t = buildElcidTown();
      return {
        id: "instance_elcid",
        name: "Elcid Village",
        kind: "village",
        typeLabel: "Village Instance",
        theme: "village",
        lore: "elcid_village",
        town: true,                 // 2D fallback: stone walls + the map's own well / arch
        tileSize: 40,
        cols: t.cols,
        rows: t.rows,
        spawn: { tx: 50, ty: 85 },  // just inside the South Gate (scaled 1.6×)
        returnOverworldPos: { tx: 27, ty: 20 },   // T0109: the road column below the 3x2 town gate
        grid: t.grid,
        districts: t.districts,
        buildings: t.buildings,
        canalBridges: t.canalBridges,   // T0089: the two arched crossings (water flows beneath)
        props: t.props,                 // T0089: the village dressing (stalls, signs, fences, ...)
        blocked: t.blocked,             // B0012: stall tiles are walk-blocked
        portals: t.portals,
        arch: t.arch,
        npcs: t.npcs,
        monsters: [],
        objects: []
      };
    })(),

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
      returnOverworldPos: { tx: 42, ty: 10 },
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
        ",...f..,,,,,,..f...#",
        ",.......,,,,.......#",
        "########.EE.########"
      ],
      buildings: [],
      // E81 — the west door: a 2-tile lane pair on the wood's west edge, paired with the
      // town's Whispering Woods Gate (the direct town <-> woods link, D272). The south `E`
      // pair still exits to the overworld (its returnOverworldPos, 42, 10).
      portals: [
        {
          id: "woods_west_gate",
          nodeId: "woods_west_gate",
          tx: 0,
          ty: 9,
          w: 1,
          h: 2,
          targetRef: { mapId: "overworld_main", nodeId: "vestibule_elcid_east_exit" },
          arriveAt: { tx: 45, ty: 12 },
          label: "To the Overworld",
          typeLabel: "The Vestibule"
        }
      ],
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
      returnOverworldPos: { tx: 12, ty: 4 },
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
