// docs/samples/sheet.js — the "Straight Horizon" style sheet (D89 · D212 · D213)
// Renders the real battle scene (slab + horizon + heroes + cutouts + arena wall)
// at the pre-D212 lens and at the D212 lens, 1x and 4x.
(function () {
  "use strict";
  var R3 = window.RPG && window.RPG.Render3D;
  var host = document.getElementById("bands");
  var status = document.getElementById("status");
  function fail(msg) { status.className = "status err"; status.textContent = msg; }
  if (!window.THREE || !R3 || !R3.Battle3D || !R3.Palette || !R3.Projection || !R3.Materials ||
      !R3.Billboards || !R3.Units || !window.RPG.Data || !window.RPG.Data.HEROES ||
      !window.RPG.Render || !window.RPG.Render.SpriteAssets || !window.RPG.Render.BattleCanvasRenderer) {
    fail("three.js r147 or the render3d modules failed to load — check the vendor/, src/render/, src/render3d/, src/data/ and assets/models/ script paths.");
    return;
  }
  var T = window.THREE, Pal = R3.Palette, Pj = R3.Projection, Mat = R3.Materials, BB = R3.Billboards;
  var Units = R3.Units, HEROES = window.RPG.Data.HEROES, SA = window.RPG.Render.SpriteAssets;
  var B3 = R3.Battle3D, L = B3.layout, Proto = B3.Renderer.prototype;
  var STAGE = Pj.STAGE, DEG = Math.PI / 180;

  // the shipped lens today (D212) and the one it replaces
  var NEW = Pj.CAMERAS.battleDiorama;
  var OLD = { yawDeg: -18, pitchDeg: 17, fovDeg: 38, distance: 16, target: [1.80, 0.19, 0.68] };
  var HERO_IDS = Object.keys(HEROES).slice(0, 5);

  // ---- page helpers ---------------------------------------------------------
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function figure(kind, caption, canvas) {
    var fig = el("figure", "item " + kind);
    var art = el("span", "art");
    art.appendChild(canvas);
    fig.appendChild(art);
    fig.appendChild(el("figcaption", "", caption));
    return fig;
  }
  function bandOf(title, note) {
    var s = el("section", "band");
    s.appendChild(el("h2", "", title));
    var p = el("p", "note");
    p.innerHTML = note;
    s.appendChild(p);
    var row = el("div", "row");
    s.appendChild(row);
    host.appendChild(s);
    return row;
  }
  // a 2D canvas holding source pixels at k x (nearest) — the whole frame or a crop
  function copy(src, sx, sy, sw, sh, k) {
    var c = document.createElement("canvas");
    c.width = Math.round(sw * k);
    c.height = Math.round(sh * k);
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c;
  }
  // a k x crop of the 960x460 frame centred on a world point
  function crop(src, preset, centre, k, cw, ch) {
    cw = cw || 220; ch = ch || 168;
    var p = Pj.project(centre, preset, STAGE);
    var sx = Math.max(0, Math.min(STAGE.width - cw, Math.round(p.x - cw / 2)));
    var sy = Math.max(0, Math.min(STAGE.height - ch, Math.round(p.y - ch / 2)));
    return copy(src, sx, sy, cw, ch, k);
  }
  // run promise-returning steps one after the other (keeps the figure order)
  function series(steps) {
    return steps.reduce(function (p, fn) { return p.then(fn); }, Promise.resolve());
  }

  // ---- the studio: ONE WebGL context for the whole page ---------------------
  var glCanvas = document.createElement("canvas");
  var renderer = Mat.createRenderer(glCanvas, {
    width: STAGE.width, height: STAGE.height, preserveDrawingBuffer: true
  });

  function makeCamera(preset) {
    var cam = new T.PerspectiveCamera(preset.fovDeg, STAGE.width / STAGE.height, Pj.NEAR, Pj.FAR);
    var pos = Pj.cameraPosition(preset);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.lookAt(preset.target[0], preset.target[1], preset.target[2]);
    return cam;
  }

  // ---- one real battle scene ------------------------------------------------
  // the slab and the horizon group are the SHIPPED builders, called on a stub
  // (both only read the module constants; _buildHorizon parks its wall on this._plate)
  function buildShot(preset, o) {
    o = o || {};
    var scene = new T.Scene();
    scene.background = new T.Color(o.horizon ? L.horizonSky() : Pal.COLORS.slate);
    var camera = makeCamera(preset);
    scene.add(Mat.makeLightRig({
      target: preset.target, extent: 12, shadowMapSize: 1024, castShadow: true,
      yawDeg: preset.yawDeg - L.LIGHT_BASE_YAW
    }));
    scene.add(Proto._buildSlab.call({}));
    var wall = null;
    if (o.horizon) {
      var stub = {};
      scene.add(Proto._buildHorizon.call(stub));
      wall = stub._plate;
    }

    var steps = [];

    // the arena picture — on the wall (after) or on the old billboard plate (before)
    if (o.theme) {
      steps.push(function () {
        return BB.loadTexture(SA.backdropUrl(o.theme)).then(function (t) {
          if (wall) {
            var w = L.horizonWall(preset);
            t.repeat.set(1, w.repeatY);              // only the picture's top slice shows
            t.offset.set(0, 1 - w.repeatY);
            t.needsUpdate = true;
            wall.material.map = t;
            wall.material.color.set(0xffffff);
            wall.material.needsUpdate = true;
          } else {
            var bs = Pj.basis(preset), back = L.PLATE_BACK;
            var hgt = 2 * (preset.distance + back) * Math.tan(preset.fovDeg * DEG * 0.5) * 1.16;
            var wid = hgt * (STAGE.width / STAGE.height);
            var plate = new T.Mesh(new T.PlaneGeometry(wid, hgt),
              new T.MeshBasicMaterial({ map: t, depthWrite: false }));
            plate.userData.noInk = true;
            plate.quaternion.copy(camera.quaternion);   // square to the lens
            plate.position.set(
              preset.target[0] + bs.forward[0] * back,
              preset.target[1] + bs.forward[1] * back,
              preset.target[2] + bs.forward[2] * back);
            scene.add(plate);
          }
        });
      });
    }

    // the real rig at the shipped slots, turned away from the lens
    (o.heroIds || HERO_IDS).forEach(function (id, i) {
      steps.push(function () {
        return Units.makeHero(HEROES[id], {
          identity: L.heroIdentity(id), gear: L.heroGear(id), castShadow: true
        }).then(function (u) {
          var s = L.HERO_SLOTS[i];
          u.root.position.set(s[0], 0, s[1]);
          u.root.rotation.y = L.facingFor({ side: "hero", slotIndex: i });
          u.play("idle", { at: 0.3 + i * 0.07 });
          scene.add(u.root);
        });
      });
    });

    // two shipped monster PNGs on the foe line (D129 / D139 cutouts) + blobs (D138)
    (o.monsters || ["enemy_goblin", "enemy_slime"]).forEach(function (key, i) {
      var url = SA.monsterUrl(key);
      if (!url) return;
      steps.push(function () {
        return BB.loadTexture(url).then(function (t) {
          var img = t.image || {};
          var aspect = (img.width && img.height) ? img.width / img.height : 0.8;
          var h = L.BODY.enemy, w = h * aspect;
          var cut = BB.makeCutout(t, { width: w, height: h });
          var s = L.ENEMY_SLOTS[i];
          BB.faceCamera(cut, camera);
          cut.position.set(s[0], h * 0.5, s[1]);
          scene.add(cut);
          scene.add(Mat.makeBlobShadow({ radius: w * 0.42, x: s[0], z: s[1] }));
        });
      });
    });

    return series(steps).then(function () {
      return { scene: scene, camera: camera, preset: preset };
    });
  }

  // one frame with the 1 px ink pass -> a fresh 960x460 2D canvas
  function shoot(built) {
    var pass = Mat.createOutlinePass({
      width: STAGE.width, height: STAGE.height,
      perspective: true, near: Pj.NEAR, far: Pj.FAR
    });
    pass.render(renderer, built.scene, built.camera);
    var snap = copy(glCanvas, 0, 0, STAGE.width, STAGE.height, 1);
    pass.dispose();
    return snap;
  }

  // ---- the page -------------------------------------------------------------
  var row1 = bandOf("1 · The lens — before / after",
    "The <b>before</b> frame is the pre-D212 lens (yaw -18° · pitch 17° · fov 38° · target [1.80, 0.19, 0.68]) with the " +
    "old camera-facing plate and a plain slate clear. The <b>after</b> frame is the shipped D212 lens (yaw 0° · pitch 23° · " +
    "fov 36° · target [0, 0.45, 0]) with the D213 horizon group and the frame cleared to the horizon tone. Heroes and foes " +
    "stand on today's slots in both.");
  var row2 = bandOf("2 · The far edge at 4×",
    "220 × 168 source pixels blown up 4× (nearest). Left: the old diagonal far edge over slate. Middle: the straight far edge " +
    "(y 148.46 at both corners), the four haze bands and the wall's foot. Right: the top of the frame — the wall rises past it, " +
    "so nothing black or empty can show above the picture.");
  var row3 = bandOf("3 · The three arenas on the wall",
    "The same D213 wall with the three shipped backdrops (D134 · D156). The wall is far wider than the 576 × 294 picture, so only " +
    "the picture's <b>top slice</b> shows (sky · trees · the cavern roof) — the rest hides behind the strip. A missing PNG keeps " +
    "the haze tone, never black.");
  var row4 = bandOf("4 · The numbers (from the real module)",
    "Read straight off <code>Battle3D.layout.horizonWall()</code> / <code>frameAtZ()</code> / <code>horizonBands()</code> at " +
    "the D212 lens, in world units (1 tile = 1 unit).");
  var pre = el("pre", "nums");
  var preWrap = document.createElement("div");
  preWrap.appendChild(pre);

  var cOld = null, cNew = null;

  series([
    function () {
      return buildShot(OLD, { theme: "meadow" }).then(function (b) { cOld = shoot(b); });
    },
    function () {
      row1.appendChild(figure("old", "BEFORE — pre-D212 lens: the slab's far edge runs diagonally, the plate floats free, the frame is plain slate.",
        copy(cOld, 0, 0, STAGE.width, STAGE.height, 1)));
    },
    function () {
      return buildShot(NEW, { horizon: true, theme: "meadow" }).then(function (b) { cNew = shoot(b); });
    },
    function () {
      row1.appendChild(figure("new", "AFTER — D212 lens + D213 horizon: dead-straight far edge at y 148, four haze bands, the arena picture on the far wall.",
        copy(cNew, 0, 0, STAGE.width, STAGE.height, 1)));
      row2.appendChild(figure("old", "BEFORE · 4× — the far edge (z -8) and the slate beyond it.", crop(cOld, OLD, [0, 0, -12], 4)));
      row2.appendChild(figure("new", "AFTER · 4× — straight far edge → hazy strip → the wall's foot.", crop(cNew, NEW, [0, 0, -12], 4)));
      row2.appendChild(figure("new", "AFTER · 4× — the top of the frame: the picture runs off the top edge.", crop(cNew, NEW, [0, 3.2, -16.1], 4)));
    },
    function () {
      return buildShot(NEW, { horizon: true, theme: "shrine" }).then(function (b) {
        row3.appendChild(figure("new", "shrine — the shrine backdrop's top slice on the wall.", shoot(b)));
      });
    },
    function () {
      return buildShot(NEW, { horizon: true, theme: "cavern" }).then(function (b) {
        row3.appendChild(figure("new", "cavern — the roof of the cave on the wall.", shoot(b)));
      });
    },
    function () {
      var w = L.horizonWall(NEW);
      var f8 = L.frameAtZ(NEW, -8);
      // Palette.mix hands back a #rrggbb string; a raw number still formats
      var hex = function (v) {
        return typeof v === "number" ? "#" + v.toString(16).padStart(6, "0") : String(v);
      };
      var lines = [
        "lens          yaw " + NEW.yawDeg + "° · pitch " + NEW.pitchDeg + "° · fov " + NEW.fovDeg + "° · distance " + NEW.distance +
          " · target [" + NEW.target.join(", ") + "]",
        "frame @ z -8   x " + f8.x0.toFixed(2) + " … " + f8.x1.toFixed(2) + "   (the slab's far edge)",
        "wall          z " + w.z.toFixed(2) + " · x " + w.x.toFixed(2) + " · width " + w.width.toFixed(2) +
          " · y " + w.bottomY.toFixed(2) + " … " + w.topY.toFixed(2) + " (height " + w.height.toFixed(2) + ")",
        "wall picture  576 × 294 → natural height " + (w.width / L.HORIZON.picAspect).toFixed(2) +
          " → repeat.y " + w.repeatY.toFixed(3) + " (only the top " + (w.repeatY * 100).toFixed(1) + " % shows)",
        "haze bands    " + L.horizonBands().map(function (b) {
          return "band " + (b.band + 1) + " x " + b.x0.toFixed(0) + "…" + b.x1.toFixed(0) + " z " + b.z0.toFixed(0) +
            "…" + b.z1.toFixed(0) + " y " + b.y.toFixed(2) + " " + hex(b.color);
        }).join("\n              "),
        "sky tone      " + hex(L.horizonSky()) + "  (moss → slate, " + Math.round(L.HORIZON.sky * 100) + " %)"
      ];
      pre.textContent = lines.join("\n");
      row4.appendChild(preWrap);
      status.textContent = "Frames built — the shipped battle scene at both lenses.";
    }
  ]).then(null, function (err) {
    fail("Could not build the sheet: " + (err && err.message ? err.message : err));
  });
})();
