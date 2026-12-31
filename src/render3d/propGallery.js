(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · PROP GALLERY (F0026) — Dev-mode synthetic map builder.
  // Builds a small flat gallery map that lays out every registered prop/model
  // from ModelRegistry in a walkable grid with name labels. Two variants:
  //   - "overworld": areaType "overworld" (overworld lighting / fog / ground)
  //   - "instance":  areaType "instance" (instance / village lighting / fog / ground)
  // The objects list (model + tx + ty) is turned into mesh props + name labels
  // by Render3D.SceneWorld.build (the F0026 gallery_prop handling).
  // Headless-safe: no THREE, no DOM — pure data returned.
  // =========================================================================

  function buildMap(mode) {
    var areaType = mode === "overworld" ? "overworld" : "instance";
    var galleryId = mode === "overworld" ? "gallery_overworld" : "gallery_instance";
    var galleryName = mode === "overworld" ? "Prop Gallery (Overworld)" : "Prop Gallery (Instance)";
    var typeLabel = mode === "overworld" ? "Overworld" : "Instance";

    // Query the model registry for all registered names.
    var MR = RPG.Render3D.ModelRegistry;
    var names = (MR && typeof MR.names === "function") ? MR.names() : [];

    // Build a simple 16x16 flat map of walkable plains ('.' tiles).
    var cols = 16;
    var rows = 16;
    var tileSize = 1;
    var grid = [];
    for (var ty = 0; ty < rows; ty++) {
      var row = "";
      for (var tx = 0; tx < cols; tx++) {
        row += ".";
      }
      grid.push(row);
    }

    // Place each registered model at a grid position (a 4x4 grid inside the 16x16 map).
    var objects = [];
    var perRow = 4;
    var startTx = 2;
    var startTy = 2;
    names.forEach(function (name, idx) {
      var gx = startTx + (idx % perRow);
      var gy = startTy + Math.floor(idx / perRow);
      if (gx < cols && gy < rows) {
        objects.push({
          model: name,
          tx: gx,
          ty: gy
        });
      }
    });

    // Return a map object compatible with Render3D.SceneWorld.build().
    return {
      id: galleryId,
      name: galleryName,
      areaType: areaType,
      cols: cols,
      rows: rows,
      tileSize: tileSize,
      spawn: { tx: 8, ty: 8 },
      region: "Alefia",
      typeLabel: typeLabel,
      grid: grid,
      portals: [],
      objects: objects,
      buildings: []
    };
  }

  // Expose the module surface.
  RPG.Render3D.PropGallery = {
    buildMap: buildMap
  };
})((typeof window !== "undefined" ? window : globalThis).RPG = (typeof window !== "undefined" ? window : globalThis).RPG || {});