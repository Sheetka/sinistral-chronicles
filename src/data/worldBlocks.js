(function (RPG) {
  RPG.Data = RPG.Data || {};

  // =========================================================================
  // E74 "The Nine Blocks" (D238 · D242 · D243, 2026-12-19) — THE 3 x 3 WORLD-BLOCK GRID.
  //
  // The world is nine blocks of land laid out 3 x 3 (row 0 = the north row):
  //
  //        col 0              col 1                    col 2
  //   row 0  Ashbound Foundry   (later — the north block)   (later)
  //   row 1  (later)            THE VESTIBULE (shipped)     (later)
  //   row 2  (later)            (later)                     (later)
  //
  // The shipped island (RPG.Data.OVERWORLD_MAP, "The Vestibule") is the CENTRE block;
  // the Ashbound Foundry block is top-left; the other seven blocks come later.
  // A block is a map object (one map per block) — blocks are NOT one streamed world.
  //
  // BLOCK SEAMS (the adopted contract, D238): every shared crossing is a pair of ANCHOR
  // NODES (doorway tiles) joined by a socket record:
  //
  //   { nodeId, position: { tx, ty }, w, socketType, targetRef: { blockId, nodeId } }
  //
  //   socketType "road" | "river" | "ridge" — the same record is written on the paired
  //   node of the neighbour, so both sides agree before the block loads; stepping on the
  //   anchor runs the shipped D52 fade (TransitionUI — 250 ms out / 200 ms in), the
  //   neighbour block loads and the leader arrives on its paired node.
  //
  // The first socket: `vestibule_north` — the highland (`s`) tile pair (13-14, 0) the
  // Phenomenon Gate freed when it moved down against Elcid's northern edge (E74, D242).
  // Its targetRef stays empty until the north block (grid col 1, row 0) is authored.
  //
  // Pure data + lookups only (no DOM, no timers) — loads headless for the smoke test.
  //
  //   SOCKET_TYPES            every socket type the contract allows
  //   blockAt(col, row)       -> the block record in that grid cell, or null
  //   blockOfMap(mapId)       -> the block record whose map is `mapId`, or null
  //   socketsOf(mapId)        -> that block's socket records ([] when none)
  //   socketAt(mapId, tx, ty) -> the socket record whose anchor covers the tile, or null
  // =========================================================================

  var SOCKET_TYPES = ["road", "river", "ridge"];

  var BLOCKS = {
    // the centre block — the exact 2× scale-up of the 5add334 island (Ticket 52)
    overworld_main: {
      id: "overworld_main",
      name: "The Vestibule",
      col: 1,
      row: 1,
      mapId: "overworld_main",
      built: true,
      cols: 72,
      rows: 56,
      sockets: [
        {
          nodeId: "vestibule_north",
          position: { tx: 26, ty: 0 },
          w: 2,
          socketType: "ridge",
          // the north block (grid col 1, row 0) is one of the seven later blocks —
          // the target fills in when that block is authored
          targetRef: { blockId: null, nodeId: null }
        }
      ]
    },
    // the top-left block — filed, not authored (D238; one epic per block later)
    ashbound_foundry: {
      id: "ashbound_foundry",
      name: "Ashbound Foundry",
      col: 0,
      row: 0,
      mapId: null,
      built: false,
      sockets: []
    }
  };

  var WORLD_BLOCKS = RPG.Data.WORLD_BLOCKS = {
    cols: 3,
    rows: 3,
    SOCKET_TYPES: SOCKET_TYPES,
    // the 3 x 3 grid, row 0 = north; a cell is a block id or null (a later block)
    layout: [
      ["ashbound_foundry", null, null],
      [null, "overworld_main", null],
      [null, null, null]
    ],
    blocks: BLOCKS
  };

  var WB = WORLD_BLOCKS;

  function blockAt(col, row) {
    var g = WB.layout;
    if (!g || row < 0 || row >= g.length) return null;
    var r = g[row];
    if (!r || col < 0 || col >= r.length) return null;
    var id = r[col];
    return id ? (WB.blocks[id] || null) : null;
  }

  function blockOfMap(mapId) {
    if (!mapId) return null;
    var ids = Object.keys(WB.blocks);
    for (var i = 0; i < ids.length; i++) {
      if (WB.blocks[ids[i]].mapId === mapId) return WB.blocks[ids[i]];
    }
    return null;
  }

  function socketsOf(mapId) {
    var b = blockOfMap(mapId);
    return (b && b.sockets) || [];
  }

  function socketAt(mapId, tx, ty) {
    var list = socketsOf(mapId);
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var p = s.position || {};
      var w = s.w || 1;
      var h = s.h || 1;
      if (tx >= p.tx && tx < p.tx + w && ty >= p.ty && ty < p.ty + h) return s;
    }
    return null;
  }

  WB.blockAt = blockAt;
  WB.blockOfMap = blockOfMap;
  WB.socketsOf = socketsOf;
  WB.socketAt = socketAt;
})(window.RPG);
