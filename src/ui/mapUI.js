(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E23 — World Map modal body (rendered into #map-modal-body).
  // battleUI.openMapModal() only opens the modal and delegates here.
  // D75: the area you are standing in, drawn as a snapshot when the modal opens
  //      (no live redraw, no monster dots — hero input is off while a modal is up).
  // D76: display only — no click handlers, no fast travel, no auto-walk.
  // D77: this module owns its own flat glyph -> colour palette; worldCanvas.js is untouched.

  var MAP_TILE = 12; // px per tile cell on the map canvas

  // One flat colour per glyph of the tile-glyph contract (docs/GENERAL_BIBLE.md §11.6).
  // Marker glyphs (gather nodes, instance exits, overworld portals) sit on the
  // plains floor — the marker dot is drawn on top of that cell.
  var PALETTE = {
    "~": "#17293f", // ocean / river
    ".": "#2b3a2b", // plains / grass
    ",": "#3a3a40", // cobblestone village lane
    "d": "#4a3c2b", // dirt road
    "=": "#6a5335", // bridge
    "w": "#1e2b23", // wild grass
    "g": "#33452f", // dark turf
    "s": "#3d444d", // slate highland
    "^": "#2a3140", // mountain peak
    "T": "#15241b", // dense canopy
    "#": "#6b6354", // wall / fence
    "H": "#7d5a3c", // building
    "P": "#8b8676", // pillar
    "_": "#232a33", // instance / dungeon floor
    "f": "#35502f", // wildflowers
    "E": "#2b3a2b", // instance exit tile   (marker on top)
    "O": "#2b3a2b", // Oak Tree node        (marker on top)
    "C": "#2b3a2b", // Copper Vein node     (marker on top)
    "X": "#2b3a2b", // Sinistral Crystal    (marker on top)
    "F": "#17293f", // Fishing Spot node    (in the river — marker on top)
    "V": "#2b3a2b", // overworld portal     (marker on top)
    "G": "#2b3a2b",
    "D": "#2b3a2b"
  };
  var FALLBACK = "#2a2f38"; // unknown glyph -> neutral slate, never throws

  var NODE_GLYPHS = { O: "Oak Tree", C: "Copper Vein", X: "Sinistral Crystal Vein", F: "Fishing Spot" };

  // Marker + legend colours (same value drives canvas dot and legend swatch).
  var MARKER_COLORS = {
    player: "#f2d27a",
    exit: "#6fd4e8",
    npc: "#e0913f",
    building: "#d8cdb4",
    node: "#7bd67f"
  };

  var MARKER_LABELS = {
    player: "You are here",
    exit: "Exit",
    npc: "NPC",
    building: "Building",
    node: "Gathering node"
  };

  var LEGEND_ORDER = ["player", "exit", "npc", "building", "node"];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function paletteFor(glyph) {
    return Object.prototype.hasOwnProperty.call(PALETTE, glyph) ? PALETTE[glyph] : FALLBACK;
  }

  // "Tutorial Island" + "Alefia — Subcontinent" (D7: Alefia is the map modal's context).
  function areaInfo(map) {
    var isOverworld = map.kind === "overworld";
    var sub = isOverworld
      ? (map.region ? map.region + " — Subcontinent" : "Overworld")
      : (map.typeLabel || "Instance");
    return { id: map.id || "", name: map.name || "Unknown Area", sub: sub, isOverworld: isOverworld };
  }

  // Pure: map data + leader position -> everything the canvas and the HTML need.
  function buildModel(map, leader, opts) {
    if (!map || !map.grid) return null;
    opts = opts || {};
    var grid = map.grid;
    var cols = map.cols || (grid[0] ? grid[0].length : 0);
    var rows = map.rows || grid.length;
    var markers = [];
    var exits = [];
    var counts = { player: 0, exit: 0, npc: 0, building: 0, node: 0 };
    var isOverworld = map.kind === "overworld";

    function add(m) {
      markers.push(m);
      if (m.kind === "exit") exits.push(m);
      counts[m.kind] = (counts[m.kind] || 0) + 1;
    }

    var pos = (leader && leader.tx !== undefined && leader.ty !== undefined) ? leader : (map.spawn || null);
    if (pos) add({ kind: "player", tx: pos.tx, ty: pos.ty, label: MARKER_LABELS.player });

    // Overworld exits are authored portals (they carry the label + typeLabel).
    (map.portals || []).forEach(function (p) {
      add({ kind: "exit", tx: p.tx, ty: p.ty, label: p.label || "Exit", sub: p.typeLabel || "" });
    });

    // Glyph-driven markers: instance exit tiles (E) and the E8 gathering nodes.
    for (var ty = 0; ty < grid.length; ty++) {
      var row = grid[ty] || "";
      for (var tx = 0; tx < row.length; tx++) {
        var ch = row.charAt(tx);
        if (ch === "E" && !isOverworld) {
          add({
            kind: "exit", tx: tx, ty: ty,
            label: "Exit to " + (opts.overworldName || "the overworld"),
            sub: "Overworld"
          });
        } else if (NODE_GLYPHS[ch]) {
          add({ kind: "node", tx: tx, ty: ty, label: NODE_GLYPHS[ch] });
        }
      }
    }

    (map.npcs || []).forEach(function (n) {
      add({ kind: "npc", tx: n.tx, ty: n.ty, label: n.name || "NPC", sub: n.kind || "" });
    });

    (map.buildings || []).forEach(function (b) {
      add({ kind: "building", tx: b.tx, ty: b.ty, label: b.sign || b.name || "Building" });
    });

    var legend = [];
    LEGEND_ORDER.forEach(function (kind) {
      if (!counts[kind]) return;
      legend.push({ kind: kind, label: MARKER_LABELS[kind], color: MARKER_COLORS[kind], count: counts[kind] });
    });

    return {
      area: areaInfo(map),
      cols: cols,
      rows: rows,
      grid: grid,
      markers: markers,
      exits: exits,
      counts: counts,
      legend: legend
    };
  }

  function drawMarker(g, m) {
    var t = MAP_TILE;
    var cx = Math.round(m.tx * t + t / 2);
    var cy = Math.round(m.ty * t + t / 2);
    g.lineWidth = 1;

    if (m.kind === "player") {
      // Brass diamond, drawn last so it always sits on top.
      g.beginPath();
      g.moveTo(cx, cy - 6);
      g.lineTo(cx + 6, cy);
      g.lineTo(cx, cy + 6);
      g.lineTo(cx - 6, cy);
      g.closePath();
      g.fillStyle = MARKER_COLORS.player;
      g.fill();
      g.strokeStyle = "rgba(8, 10, 13, 0.9)";
      g.lineWidth = 2;
      g.stroke();
      return;
    }

    var half = (m.kind === "exit" || m.kind === "building") ? 4 : 3;
    g.fillStyle = MARKER_COLORS[m.kind] || FALLBACK;
    g.fillRect(cx - half, cy - half, half * 2, half * 2);
    g.strokeStyle = "rgba(8, 10, 13, 0.9)";
    g.strokeRect(cx - half + 0.5, cy - half + 0.5, half * 2 - 1, half * 2 - 1);
  }

  function drawMap(g, model) {
    if (!g || !model) return;
    var t = MAP_TILE;
    g.imageSmoothingEnabled = false;
    g.fillStyle = FALLBACK;
    g.fillRect(0, 0, model.cols * t, model.rows * t);

    for (var ty = 0; ty < model.rows; ty++) {
      var row = model.grid[ty] || "";
      for (var tx = 0; tx < model.cols; tx++) {
        g.fillStyle = paletteFor(row.charAt(tx));
        g.fillRect(tx * t, ty * t, t, t);
      }
    }

    // Every marker except the player first — the player diamond goes on top.
    model.markers.forEach(function (m) { if (m.kind !== "player") drawMarker(g, m); });
    model.markers.forEach(function (m) { if (m.kind === "player") drawMarker(g, m); });
  }

  // Deduped exit rows: the three `E` tiles of an instance collapse into one line.
  function exitRows(model) {
    var order = [];
    var byLabel = {};
    model.exits.forEach(function (e) {
      if (!byLabel[e.label]) {
        byLabel[e.label] = { label: e.label, sub: e.sub || "", count: 0 };
        order.push(byLabel[e.label]);
      }
      byLabel[e.label].count += 1;
    });
    return order;
  }

  function render(bodyEl, ctx) {
    if (!bodyEl || !ctx || !ctx.app) return;
    var world = ctx.app.world;
    if (!world || !world.currentMap) return;
    var map = world.currentMap;
    var leader = world.getLeader ? world.getLeader() : null;
    var OW = RPG.Data && RPG.Data.OVERWORLD_MAP;
    var model = buildModel(map, leader, { overworldName: OW && OW.name });
    if (!model) return;

    var terrain = world.getCurrentTerrainInfo ? world.getCurrentTerrainInfo() : null;

    var html = '<p class="map-meta">' +
      "<strong>" + escapeHtml(model.area.name) + "</strong>" +
      '<span class="roster-sub">' + escapeHtml(model.area.sub) + "</span>" +
      "</p>";

    if (terrain && terrain.label) {
      html += '<p class="overlay-sub map-where">You are at <strong>' + escapeHtml(terrain.label) + "</strong>" +
        (leader ? " · tile " + leader.tx + ", " + leader.ty : "") + "</p>";
    }

    html += '<div class="map-frame">' +
      '<canvas class="map-canvas" width="' + (model.cols * MAP_TILE) + '" height="' + (model.rows * MAP_TILE) + '"></canvas>' +
      "</div>";

    html += '<div class="map-legend">' + model.legend.map(function (item) {
      return '<span class="map-legend-item">' +
        '<span class="map-swatch" style="background:' + item.color + '"></span>' +
        escapeHtml(item.label) +
        (item.count > 1 ? ' <span class="map-legend-count">×' + item.count + "</span>" : "") +
        "</span>";
    }).join("") + "</div>";

    html += '<div class="map-exits"><div class="section-label">Exits</div>';
    if (model.exits.length) {
      html += exitRows(model).map(function (e) {
        return '<div class="map-exit-row">' +
          '<span class="map-swatch" style="background:' + MARKER_COLORS.exit + '"></span>' +
          "<strong>" + escapeHtml(e.label) + "</strong>" +
          (e.count > 1 ? '<span class="map-legend-count">×' + e.count + "</span>" : "") +
          (e.sub ? '<span class="roster-sub">' + escapeHtml(e.sub) + "</span>" : "") +
          "</div>";
      }).join("");
    } else {
      html += '<div class="roster-sub">No exit tile in this area.</div>';
    }
    html += "</div>";

    bodyEl.innerHTML = html;

    var canvas = bodyEl.querySelector ? bodyEl.querySelector("canvas.map-canvas") : null;
    var g = canvas && canvas.getContext ? canvas.getContext("2d") : null;
    if (g) drawMap(g, model);
    return model;
  }

  RPG.UI.MapUI = {
    MAP_TILE: MAP_TILE,
    PALETTE: PALETTE,
    FALLBACK: FALLBACK,
    NODE_GLYPHS: NODE_GLYPHS,
    MARKER_COLORS: MARKER_COLORS,
    paletteFor: paletteFor,
    areaInfo: areaInfo,
    buildModel: buildModel,
    drawMap: drawMap,
    exitRows: exitRows,
    render: render
  };
})(window.RPG = window.RPG || {});
