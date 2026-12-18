(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · PROP PLACEHOLDERS (D219, 2026-12-18) — the code-built stand-ins
  // for the instance resource POIs that are still flat PNG cutouts:
  //   node_oak · node_copper · node_crystal · node_fishing ·
  //   chest_closed · chest_open      (kept by texture name, sceneWorld's keys)
  //
  // Same rules as monsterPlaceholders.js: composite boxes / cylinders / cones
  // in palette tones, origin at the ground contact, +Y up, 1 tile = 1 unit,
  // HEADLESS-SAFE (THREE only inside make() / notch()). Spawn order everywhere
  // (world3d.js): Blender mesh (if any) → this placeholder → PNG cutout (D219).
  //
  // The oak node is the CHOPPABLE variant (user pick 2026-12-18): the game
  // mounts the shipped `tree_oak` mesh at 0.92 with a leaf / bark tint
  // override + `notch()` (two pale axe-cut wedges) — this placeholder
  // mirrors that look as its D129 fallback.
  //
  //  - NAMES      the 6 texture keys this module serves, in order
  //  - BLOBLESS   keys that draw no blob shadow (node_fishing rides the water)
  //  - shapeOf(name)  pure: the shape key for a texture name (null if none)
  //  - make(name, opts)  THREE.Group | null  (opts.open for chest_open)
  //  - notch(opts)       THREE.Group — the pale axe-cut wedges on their own,
  //                      added to the tree_oak mesh by world3d.js
  // =========================================================================

  var NAMES = ["node_oak", "node_copper", "node_crystal", "node_fishing", "chest_closed", "chest_open"];
  var SHAPE = Object.freeze({
    node_oak: "oak", node_copper: "copper", node_crystal: "crystal",
    node_fishing: "fishing", chest_closed: "chest", chest_open: "chest"
  });
  var BLOBLESS = Object.freeze({ node_fishing: true });

  function shapeOf(name) { return (name && SHAPE[name]) || null; }

  function three() {
    if (typeof window === "undefined" || !window.THREE) {
      throw new Error("Render3D.PropPlaceholders needs window.THREE (vendor/three.min.js r147)");
    }
    return window.THREE;
  }

  // one material per palette key per prop (same idea as the monster painter)
  function painter() {
    var Pal = RPG.Render3D.Palette, Mat = RPG.Render3D.Materials, C = Pal.COLORS;
    var cache = {};
    function hexOf(key) {
      if (!key) return C.stone;
      if (C[key]) return C[key];
      if (key === "bark") return C.grip;                                  // tree_oak's bark slot
      if (key === "crystalLight") return Pal.mix(C.rift, C.foam, 0.55);
      if (key === "rockDark") return Pal.mix(C.stone, C.night, 0.4);
      return C.stone;
    }
    return function (key) {
      if (!cache[key]) cache[key] = Mat.makeToonMaterial({ color: hexOf(key) });
      return cache[key];
    };
  }
  function put(T, group, m, geo, matKey, x, y, z, rx, ry, rz) {
    var mesh = new T.Mesh(geo, m(matKey));
    mesh.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    group.add(mesh);
    return mesh;
  }
  function box(T, w, h, d) { return new T.BoxGeometry(w, h, d); }
  function cyl(T, rt, rb, h, seg) { return new T.CylinderGeometry(rt, rb, h, seg || 6); }
  function cone(T, r, h, seg) { return new T.ConeGeometry(r, h, seg || 6); }
  function ball(T, r, ws, hs) { return new T.SphereGeometry(r, ws || 8, hs || 6); }

  // the axe-cut tell: two pale wedges in a "<" on the trunk's +Z face (D219)
  function notch(opts) {
    var T = three();
    var o = opts || {};
    var g = new T.Group();
    g.name = "axe_notch";
    g.userData.placeholder = true;
    g.userData.notch = true;
    var m = painter();
    put(T, g, m, box(T, 0.26, 0.1, 0.09), "parchment", 0.02, 0.5, 0.2, 0, 0, 0.55);
    put(T, g, m, box(T, 0.26, 0.1, 0.09), "parchment", 0.02, 0.66, 0.2, 0, 0, -0.55);
    if (o.scale) g.scale.setScalar(o.scale);
    g.traverse(function (n) {
      if (!n.isMesh) return;
      n.castShadow = o.castShadow !== false;
      n.receiveShadow = o.receiveShadow === true;
    });
    return g;
  }

  // ---- the six shapes (origin at the ground contact, +Z = the rotY face) -----
  var BUILD = {
    // node_oak — the choppable oak: trunk + canopy + the axe-cut notch
    oak: function (T, g, m) {
      put(T, g, m, cyl(T, 0.15, 0.21, 0.8, 6), "bark", 0, 0.4, 0);
      var crown = put(T, g, m, ball(T, 0.5, 9, 6), "moss", 0, 1.26, 0);
      crown.scale.set(1, 0.8, 1);
      put(T, g, m, ball(T, 0.34, 8, 5), "mossDark", 0.24, 1.6, -0.08);
      put(T, g, m, ball(T, 0.3, 8, 5), "mossDark", -0.26, 1.04, 0.12);
      put(T, g, m, ball(T, 0.22, 7, 5), "moss", 0.05, 0.86, 0.34);
      g.add(notch({ castShadow: true }));
    },
    // node_copper — a rock lump studded with copper facets
    copper: function (T, g, m) {
      var lump = put(T, g, m, ball(T, 0.42, 7, 5), "stone", 0, 0.3, 0);
      lump.scale.set(1.15, 0.74, 1.02);
      put(T, g, m, ball(T, 0.28, 7, 5), "rockDark", 0.3, 0.2, 0.14);
      put(T, g, m, box(T, 0.16, 0.14, 0.12), "ochre", 0.12, 0.5, 0.18, 0, 0.4, 0.2);
      put(T, g, m, box(T, 0.12, 0.1, 0.12), "brass", -0.2, 0.42, 0.22, 0.2, -0.3, 0);
      put(T, g, m, box(T, 0.2, 0.12, 0.1), "ochre", 0.02, 0.24, 0.38, 0.3, 0, 0);
      put(T, g, m, box(T, 0.1, 0.1, 0.1), "brass", -0.05, 0.62, -0.06, 0, 0.6, 0.3);
    },
    // node_crystal — a Sinistral Crystal vein: a spike cluster on dark rock
    crystal: function (T, g, m) {
      put(T, g, m, box(T, 0.58, 0.18, 0.52), "rockDark", 0, 0.09, 0);
      put(T, g, m, cone(T, 0.14, 1.05, 5), "rift", 0, 0.6, 0, 0.06, 0, 0.05);
      put(T, g, m, cone(T, 0.1, 0.68, 5), "crystalLight", 0.21, 0.44, 0.06, 0, 0, -0.28);
      put(T, g, m, cone(T, 0.1, 0.6, 5), "crystalLight", -0.2, 0.42, -0.04, 0, 0, 0.3);
      put(T, g, m, cone(T, 0.07, 0.4, 5), "rift", 0.06, 0.34, 0.25, 0.4, 0, 0);
      put(T, g, m, cone(T, 0.06, 0.32, 5), "rift", -0.28, 0.28, 0.16, 0.2, 0, 0.6);
    },
    // node_fishing — flat ripple rings on the water (no blob shadow)
    fishing: function (T, g, m) {
      function ring(rIn, rOut, hex, y) {
        var r = put(T, g, m, new T.RingGeometry(rIn, rOut, 14), hex, 0, y, 0);
        r.rotation.x = -Math.PI / 2;
        r.userData.noInk = true;
        return r;
      }
      ring(0.42, 0.50, "foam", 0.03);
      ring(0.27, 0.33, "waterShore", 0.03);
      ring(0.13, 0.18, "foam", 0.03);
      put(T, g, m, cyl(T, 0.05, 0.05, 0.12, 6), "brass", 0.42, 0.2, -0.34);
    },
    // chest_closed / chest_open — a banded timber chest, lid hinged at the back
    chest: function (T, g, m, opts) {
      var open = !!(opts && (opts.open || opts.opened));
      put(T, g, m, box(T, 0.62, 0.36, 0.42), "timberBridge", 0, 0.18, 0);
      put(T, g, m, box(T, 0.66, 0.05, 0.46), "brass", 0, 0.38, 0);
      put(T, g, m, box(T, 0.06, 0.38, 0.44), "brass", -0.2, 0.19, 0);
      put(T, g, m, box(T, 0.06, 0.38, 0.44), "brass", 0.2, 0.19, 0);
      put(T, g, m, box(T, 0.1, 0.13, 0.05), "brass", 0, 0.24, 0.225);
      if (open) put(T, g, m, box(T, 0.54, 0.04, 0.34), "night", 0, 0.37, 0);
      var lid = new T.Group();
      lid.position.set(0, 0.4, -0.21);
      lid.rotation.x = open ? -1.15 : 0;
      g.add(lid);
      put(T, lid, m, box(T, 0.66, 0.14, 0.46), "timberBridge", 0, 0.07, 0.23);
      put(T, lid, m, box(T, 0.06, 0.16, 0.48), "brass", -0.2, 0.08, 0.23);
      put(T, lid, m, box(T, 0.06, 0.16, 0.48), "brass", 0.2, 0.08, 0.23);
    }
  };

  // ---- make: the synchronous placeholder group ------------------------------
  function make(name, opts) {
    var o = opts || {};
    var shape = shapeOf(name);
    if (!shape) return null;
    var T = three();
    var g = new T.Group();
    g.name = "placeholder_" + shape + (name === "chest_open" ? "_open" : "");
    g.userData.placeholder = true;
    g.userData.shape = shape;
    g.userData.texture = name;
    BUILD[shape](T, g, painter(), { open: name === "chest_open" || o.open === true });
    // D219: the chest / copper lump read a little small at 1 : 1 next to the
    // 1.5 u nodes — a uniform lift of the whole group (caller `scale` wins)
    if (o.scale) g.scale.setScalar(o.scale);
    else if (shape === "chest") g.scale.setScalar(1.45);
    else if (shape === "copper") g.scale.setScalar(1.15);
    g.traverse(function (n) {
      if (!n.isMesh) return;
      n.castShadow = o.castShadow !== false;
      n.receiveShadow = o.receiveShadow === true;
    });
    return g;
  }

  RPG.Render3D.PropPlaceholders = {
    NAMES: NAMES,
    SHAPE: SHAPE,
    BLOBLESS: BLOBLESS,
    shapeOf: shapeOf,
    make: make,
    notch: notch
  };
})((window.RPG = window.RPG || {}));
