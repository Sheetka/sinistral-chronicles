(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E4 — the Phenomenon floor generator (pure: no DOM, no canvas, no timers).
  // One generated floor is a rooms-and-corridors dungeon on the EXISTING map object shape
  // (the same fields an authored instance in worldMaps.js carries), so worldEngine and the
  // renderer read it with no changes: { id, name, kind, theme, tileSize, cols, rows, spawn,
  // grid: [string...], portals, wildTiles, monsters[], objects[], returnOverworldPos }.
  //
  // Determinism: the generator never touches the global RPG.Rand stream. Each floor gets its
  // own mulberry32 seeded by FNV-1a(seed + ":d" + depth + ":f" + floor + ":try" + attempt), so
  // the same run seed always rebuilds the same floor no matter when it is asked for (a resumed
  // floor is regenerated from scratch — E5).
  //
  //   rngFor(seed, depth, floor, attempt)   the floor's private RNG
  //   buildMap({ seed, depth, floor, claimedBlue })   the map object (or null without tables)
  //   validate(map)                         { ok, errors } — shape, glyphs, exit reachable, chests usable
  //   reachableTiles(map)                   BFS over the map (chests block, like the game)
  //
  // Glyphs: '#' wall (blocked) · '_' floor · 'E' the floor's stairs (the run's exit tile,
  // walkable, never buried under a chest or a monster's home).

  var WALL = "#";
  var FLOOR = "_";
  var EXIT = "E";
  var GEN_RULES_VERSION = 1; // T0152 — bump whenever generation rules change

  function hashTag(tag) {
    var str = tag === null || tag === undefined ? "" : String(tag);
    var h = 2166136261; // FNV-1a 32-bit (the same hash RPG.Rand.seed uses)
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function subSeed(seed, depth, floor, attempt) {
    return hashTag(String(seed) + ":d" + depth + ":f" + floor + ":try" + attempt);
  }

  // Private mulberry32 (same step as RPG.Rand) — one closure per floor, so generating a floor
  // can never shift the global gameplay stream.
  function rngFor(seed, depth, floor, attempt) {
    var state = subSeed(seed, depth, floor, attempt || 0) || 0x9e3779b9;
    return function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function intAtLeast(value, min) {
    var n = Math.floor(Number(value));
    if (!isFinite(n) || n < min) return min;
    return n;
  }

  function findEncounter(id) {
    var list = (RPG.Data && RPG.Data.ENCOUNTERS) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function manhattan(a, b) {
    return Math.abs(a.tx - b.tx) + Math.abs(a.ty - b.ty);
  }

  // --- validation --------------------------------------------------------------

  function isWalkableGlyph(ch) {
    return ch === FLOOR || ch === EXIT;
  }

  // BFS from the spawn: walls block, chest tiles block (the game blocks them too, D82).
  // Returns { seen: {"x,y": true}, count } over the tiles the leader can stand on.
  function reachableTiles(map) {
    var seen = {};
    if (!map || !Array.isArray(map.grid) || !map.spawn) return { seen: seen, count: 0 };
    var chests = {};
    (map.objects || []).forEach(function (o) {
      if (o && o.kind === "chest") chests[o.tx + "," + o.ty] = true;
    });
    var cols = map.cols;
    var rows = map.rows;
    var grid = map.grid;
    var queue = [{ tx: map.spawn.tx, ty: map.spawn.ty }];
    var key = map.spawn.tx + "," + map.spawn.ty;
    if (map.spawn.ty < 0 || map.spawn.ty >= rows || map.spawn.tx < 0 || map.spawn.tx >= cols) return { seen: seen, count: 0 };
    if (!isWalkableGlyph(grid[map.spawn.ty].charAt(map.spawn.tx)) || chests[key]) return { seen: seen, count: 0 };
    seen[key] = true;
    var count = 1;
    var dirs = [{ dx: 0, dy: -1 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 1, dy: 0 }];
    while (queue.length) {
      var cur = queue.shift();
      for (var d = 0; d < dirs.length; d++) {
        var nx = cur.tx + dirs[d].dx;
        var ny = cur.ty + dirs[d].dy;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
        var k = nx + "," + ny;
        if (seen[k] || chests[k]) continue;
        if (!isWalkableGlyph(grid[ny].charAt(nx))) continue;
        seen[k] = true;
        count += 1;
        queue.push({ tx: nx, ty: ny });
      }
    }
    return { seen: seen, count: count };
  }

  // Shape + gameplay checks. buildMap() only returns a map that passes this, and the smoke
  // test asserts it on every generated floor.
  function validate(map) {
    var errors = [];
    if (!map || typeof map !== "object") return { ok: false, errors: ["no map object"] };
    if (!Array.isArray(map.grid)) return { ok: false, errors: ["grid is not an array"] };
    if (map.grid.length !== map.rows) errors.push("grid rows (" + map.grid.length + ") !== rows (" + map.rows + ")");
    var exitCount = 0;
    var allowed = WALL + FLOOR + EXIT;
    for (var y = 0; y < map.grid.length; y++) {
      var row = map.grid[y];
      if (typeof row !== "string" || row.length !== map.cols) {
        errors.push("row " + y + " length !== cols");
        continue;
      }
      for (var x = 0; x < row.length; x++) {
        var ch = row.charAt(x);
        if (allowed.indexOf(ch) === -1) { errors.push("row " + y + " holds an unknown glyph '" + ch + "'"); break; }
        if (ch === EXIT) exitCount += 1;
      }
    }
    if (exitCount !== 1) errors.push("expected exactly 1 exit tile, got " + exitCount);
    if (!map.spawn) errors.push("no spawn");
    else if (!map.grid[map.spawn.ty] || map.grid[map.spawn.ty].charAt(map.spawn.tx) !== FLOOR) errors.push("spawn is not on a floor tile");

    var reach = reachableTiles(map);
    if (map.exit) {
      if (!reach.seen[map.exit.tx + "," + map.exit.ty]) errors.push("exit tile is not reachable from the spawn");
    } else {
      errors.push("no exit coordinate");
    }
    (map.objects || []).forEach(function (o) {
      if (!o || o.kind !== "chest") return;
      var chAt = map.grid[o.ty] ? map.grid[o.ty].charAt(o.tx) : "";
      if (chAt !== FLOOR) errors.push("chest " + o.id + " is not on a floor tile");
      // interact from the side (D82): at least one adjacent tile must be reachable
      var adj = [[0, -1], [0, 1], [-1, 0], [1, 0]].some(function (d) {
        return !!reach.seen[(o.tx + d[0]) + "," + (o.ty + d[1])];
      });
      if (!adj) errors.push("chest " + o.id + " cannot be reached from any side");
      if (!o.loot || !o.loot.length) errors.push("chest " + o.id + " has no loot");
    });
    (map.monsters || []).forEach(function (m) {
      var chAt = map.grid[m.ty] ? map.grid[m.ty].charAt(m.tx) : "";
      if (chAt !== FLOOR) errors.push("monster " + m.id + " is not on a floor tile");
      if (!reach.seen[m.tx + "," + m.ty]) errors.push("monster " + m.id + " starts out of reach");
    });
    return { ok: errors.length === 0, errors: errors };
  }

  // --- one layout attempt ----------------------------------------------------------

  function layoutOnce(tables, rng, ctx) {
    var cols = tables.cols;
    var rows = tables.rows;
    var depth = ctx.depth;
    var floor = ctx.floor;
    var ri = function (n) { return n > 0 ? Math.floor(rng() * n) : 0; };
    var chance = function (p) { return rng() < p; };

    var grid = [];
    for (var gy = 0; gy < rows; gy++) {
      var line = [];
      for (var gx = 0; gx < cols; gx++) line.push(WALL);
      grid.push(line);
    }

    // 1. Rooms: rejection sampling with a 1-tile gap so rooms never merge.
    var rc = tables.roomCount || { min: 5, max: 6 };
    var rs = tables.roomSize || { minW: 4, maxW: 7, minH: 3, maxH: 5 };
    var wantMin = intAtLeast(rc.min, 2);
    var want = wantMin + ri(Math.max(0, intAtLeast(rc.max, 2) - wantMin + 1));
    var rooms = [];
    var tries = 0;
    while (rooms.length < want && tries < 240) {
      tries += 1;
      var minW = intAtLeast(rs.minW, 3);
      var minH = intAtLeast(rs.minH, 3);
      var rw = minW + ri(Math.max(0, intAtLeast(rs.maxW, 3) - minW + 1));
      var rh = minH + ri(Math.max(0, intAtLeast(rs.maxH, 3) - minH + 1));
      if (rw > cols - 2 || rh > rows - 2) continue;
      var rx = 1 + ri(cols - 1 - rw);   // 1 .. cols - rw - 1
      var ry = 1 + ri(rows - 1 - rh);
      if (rx < 1 || ry < 1 || rx + rw > cols - 1 || ry + rh > rows - 1) continue;
      var overlaps = false;
      for (var r = 0; r < rooms.length; r++) {
        var o = rooms[r];
        if (rx - 1 < o.x + o.w && rx + rw + 1 > o.x && ry - 1 < o.y + o.h && ry + rh + 1 > o.y) { overlaps = true; break; }
      }
      if (overlaps) continue;
      rooms.push({
        x: rx, y: ry, w: rw, h: rh,
        cx: rx + Math.floor(rw / 2),
        cy: ry + Math.floor(rh / 2)
      });
    }
    if (rooms.length < 2) return null;

    // 2. Carve rooms.
    rooms.forEach(function (room) {
      for (var yy = room.y; yy < room.y + room.h; yy++) {
        for (var xx = room.x; xx < room.x + room.w; xx++) grid[yy][xx] = FLOOR;
      }
    });

    // 3. Corridors: an L between two room centres (only ever carves wall -> floor, so a
    //    corridor can neither disconnect nor overwrite a room).
    function carveH(x0, x1, y) {
      var a = Math.min(x0, x1), b = Math.max(x0, x1);
      for (var x = a; x <= b; x++) if (grid[y][x] === WALL) grid[y][x] = FLOOR;
    }
    function carveV(y0, y1, x) {
      var a = Math.min(y0, y1), b = Math.max(y0, y1);
      for (var y = a; y <= b; y++) if (grid[y][x] === WALL) grid[y][x] = FLOOR;
    }
    function link(a, b) {
      if (chance(0.5)) { carveV(a.cy, b.cy, a.cx); carveH(a.cx, b.cx, b.cy); }
      else { carveH(a.cx, b.cx, a.cy); carveV(a.cy, b.cy, b.cx); }
    }
    for (var c = 0; c + 1 < rooms.length; c++) link(rooms[c], rooms[c + 1]);
    var extra = intAtLeast(tables.corridorDoors, 0);
    for (var e = 0; e < extra && rooms.length > 2; e++) {
      var ai = ri(rooms.length);
      var bi = ri(rooms.length);
      if (ai === bi) bi = (bi + 1) % rooms.length;
      link(rooms[ai], rooms[bi]);
    }

    // 4. Spawn = first room's centre. Exit 'E' = the centre of the room farthest from it.
    var spawn = { tx: rooms[0].cx, ty: rooms[0].cy };
    var farRoom = rooms[1];
    var farDist = -1;
    for (var k = 1; k < rooms.length; k++) {
      var d = manhattan(spawn, { tx: rooms[k].cx, ty: rooms[k].cy });
      if (d > farDist) { farDist = d; farRoom = rooms[k]; }
    }
    var exit = { tx: farRoom.cx, ty: farRoom.cy };
    grid[exit.ty][exit.tx] = EXIT;

    // 5. Tile census: chests live in room tiles, monsters anywhere, neither on the exit,
    //    the spawn or within `spawnSafeTiles` of it.
    var safe = intAtLeast(tables.spawnSafeTiles, 0);
    var roomOf = {};
    rooms.forEach(function (room, idx) {
      for (var yy = room.y; yy < room.y + room.h; yy++) {
        for (var xx = room.x; xx < room.x + room.w; xx++) roomOf[xx + "," + yy] = idx;
      }
    });
    var occupied = {};
    occupied[spawn.tx + "," + spawn.ty] = true;
    occupied[exit.tx + "," + exit.ty] = true;

    function tileOk(x, y, wantRoom) {
      if (grid[y][x] !== FLOOR) return false;
      var key = x + "," + y;
      if (occupied[key]) return false;
      if (manhattan(spawn, { tx: x, ty: y }) < safe) return false;
      if (wantRoom && roomOf[key] === undefined) return false;
      return true;
    }
    function allTiles(wantRoom) {
      var out = [];
      for (var y = 1; y < rows - 1; y++) {
        for (var x = 1; x < cols - 1; x++) {
          if (tileOk(x, y, wantRoom)) out.push({ tx: x, ty: y });
        }
      }
      return out;
    }
    function pickTile(candidates) {
      if (!candidates.length) return null;
      var t = candidates[ri(candidates.length)];
      occupied[t.tx + "," + t.ty] = true;
      return t;
    }

    // 6. Monsters from the floor's encounter (ENEMIES gives label + spriteKey, the same
    //    fields an authored instance monster carries). The floor-10 boss is stationary and
    //    stands in the exit room, away from the stairs.
    var spec = (tables.encounters && tables.encounters[floor]) || tables.defaultEncounter || { encounterId: "meadow_patrol", monsters: 2 };
    var enc = findEncounter(spec.encounterId) || ((RPG.Data && RPG.Data.ENCOUNTERS && RPG.Data.ENCOUNTERS[0]) || null);
    var enemies = (RPG.Data && RPG.Data.ENEMIES) || {};
    var monsters = [];
    var count = intAtLeast(spec.monsters, 0);
    var bossId = (typeof spec.boss === "string" && spec.boss) ? spec.boss : null;
    var rosterIds = (enc && enc.enemies && enc.enemies.length) ? enc.enemies : ["emerald_slime"];
    var exitRoom = roomOf[exit.tx + "," + exit.ty];
    for (var mi = 0; mi < count; mi++) {
      var isBoss = !!bossId && mi === count - 1; // the boss is the last monster placed
      var enemyId = isBoss ? bossId : rosterIds[mi % rosterIds.length];
      var enemy = enemies[enemyId];
      var candidates = allTiles(false).filter(function (t) {
        if (manhattan(exit, t) < 2) return false;
        if (isBoss) return roomOf[t.tx + "," + t.ty] === exitRoom;
        return true;
      });
      var spot = pickTile(candidates);
      if (!spot) return null;
      monsters.push({
        id: "phen_d" + depth + "f" + floor + "_m" + (mi + 1),
        encounterId: (isBoss && findEncounter("sinistral_throne")) ? "sinistral_throne" : (enc ? enc.id : spec.encounterId),
        label: (enemy && enemy.name) || (enc ? enc.name : "Phenomenon Shade"),
        spriteKey: (enemy && enemy.spriteKey) || "enemy_slime",
        tx: spot.tx,
        ty: spot.ty,
        facing: isBoss ? "down" : (chance(0.5) ? "left" : "right"),
        stationary: isBoss,
        stepInterval: isBoss ? 1.0 : 0.66 + rng() * 0.22
      });
    }

    // 7. Chests ride the existing E24 objects array (D78–D84). Red = run-only loot; Blue = one
    //    permanent treasure on the blueChestFloors, skipped when this seed already carried
    //    that floor's blue treasure home (meta.phenomenon.blueFound, E5).
    var objects = [];
    var redPool = tables.redLootPool || [];
    var redCount = intAtLeast(tables.redChests, 0);
    var chestSeq = 0;
    for (var rci = 0; rci < redCount && redPool.length; rci++) {
      var roomSpot = pickTile(allTiles(true));
      if (!roomSpot) return null;
      chestSeq += 1;
      objects.push({
        id: "phen_d" + depth + "f" + floor + "_chest" + chestSeq,
        kind: "chest",
        tier: "red",
        tx: roomSpot.tx,
        ty: roomSpot.ty,
        loot: [redPool[ri(redPool.length)]]
      });
    }
    if ((tables.blueChestFloors || []).indexOf(floor) !== -1) {
      var blueKey = "d" + depth + "f" + floor + "_blue";
      var bluePool = tables.blueLoot || [];
      var blueId = bluePool.length ? bluePool[Math.min(floor - 1, bluePool.length - 1)] : null;
      if (blueId && !(ctx.claimedBlue && ctx.claimedBlue[blueKey])) {
        var blueSpot = pickTile(allTiles(true));
        if (!blueSpot) return null;
        objects.push({
          id: "phen_d" + depth + "f" + floor + "_blue",
          kind: "chest",
          tier: "blue",
          blueKey: blueKey,
          tx: blueSpot.tx,
          ty: blueSpot.ty,
          loot: [blueId]
        });
      }
    }

    // 8. The map object — the authored instance shape, nothing new for the engine to learn.
    var floorName = (tables.floorNames && tables.floorNames[floor - 1]) || "The Dark";
    var block = intAtLeast(tables.blockFloors, 1);
    var back = tables.returnOverworldPos || { tx: 26, ty: 2 };  // Ticket 52: (13, 1) x2 on the exact 2× map
    return {
      id: "phenomenon_d" + depth + "_f" + floor,
      name: "Floor " + floor + ": " + floorName,
      kind: "dungeon",
      typeLabel: "Phenomenon Floor " + floor + "/" + block,
      theme: "dungeon",
      region: (tables.depthName || "The Phenomenon") + " · Depth " + depth,
      lore: null,
      generated: true,
      seed: ctx.seed,
      depth: depth,
      floor: floor,
      tileSize: intAtLeast(tables.tileSize, 16),
      cols: cols,
      rows: rows,
      spawn: spawn,
      exit: exit,
      returnOverworldPos: { tx: intAtLeast(back.tx, 0), ty: intAtLeast(back.ty, 0) },
      grid: grid.map(function (rowArr) { return rowArr.join(""); }),
      portals: [],
      wildTiles: null,
      buildings: [],
      npcs: [],
      monsters: monsters,
      objects: objects
    };
  }

  // buildMap({ seed, depth, floor, claimedBlue }) — deterministic for a seed/depth/floor.
  // Retries with the next sub-seed when an attempt fails validate() (rare: a chest can end
  // up sealing a 1-tile doorway).
  function buildMap(opts) {
    var tables = RPG.Data && RPG.Data.CAVE_TABLES;
    if (!tables) return null;
    var o = opts || {};
    var depth = intAtLeast(o.depth, 1);
    var block = intAtLeast(tables.blockFloors, 1);
    var floor = Math.min(block, intAtLeast(o.floor, 1));
    var seed = (typeof o.seed === "string" && o.seed) ? o.seed : "phenomenon-00000000";
    var ctx = {
      seed: seed,
      depth: depth,
      floor: floor,
      claimedBlue: (o.claimedBlue && typeof o.claimedBlue === "object") ? o.claimedBlue : null
    };
    var attempts = Math.max(1, intAtLeast(tables.maxAttempts, 1));
    var fallback = null;
    for (var attempt = 0; attempt < attempts; attempt++) {
      var map = layoutOnce(tables, rngFor(seed, depth, floor, attempt), ctx);
      if (!map) continue;
      if (!fallback) fallback = map;
      if (validate(map).ok) return map;
    }
    return fallback; // every attempt failed a check — still a playable shape (never null mid-run)
  }

  RPG.Engine.MapGen = {
    WALL: WALL,
    FLOOR: FLOOR,
    EXIT: EXIT,
    GEN_RULES_VERSION: GEN_RULES_VERSION,
    subSeed: subSeed,
    rngFor: rngFor,
    reachableTiles: reachableTiles,
    validate: validate,
    buildMap: buildMap
  };
})((window.RPG = window.RPG || {}));
