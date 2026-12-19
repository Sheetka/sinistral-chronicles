(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · WORLD MOTION (E72 "Diegetic Motion", batch 1 — D236, 2026-12-19)
  // The cheap overworld life (D220's budget — a time value, a handful of
  // billboard quads, three tiny boats, no particle systems, no new lights, no
  // extra shadow casters):
  //
  //   1. the Elcid beacon breath — ONE additive ground decal on the village
  //      square, its opacity on a slow sine. `beaconRadius` is the parameter a
  //      later Brass Lamp Oil / Tether or Mirror-Tax wipe count scales (D236).
  //   2. chimney smoke — one soft grey puff quad per column (3) rising and
  //      fading over the Elcid inn roof.
  //   3. lantern sway — a tiny ember box + an additive halo hanging from each
  //      survived bridge post (the sceneWorld `rails` mask picks the posts:
  //      4 on the north bridge, 4 on the south bridge, 4 on the east causeway
  //      = LANTERN.max — the village crossing is flat tiles in the 3D pass).
  //   4. spore / dust motes — MOTES.count additive specks drifting over
  //      Whispering Woods (the instance + the overworld `w` / `g` tiles).
  //   5. the moored boats — BOATS.count (default 3) low-poly boats bobbing on
  //      the Elcid village river by the fishing spots; `boats` is the count
  //      parameter (Mirror-Tax Tier 1 flips it to 4).
  //
  // Headless-safe: THREE + the canvas are only touched INSIDE build(), so Node
  // (smoke-test) runs the pure half — the layouts and the wave functions.
  //
  //  - BEACON · SMOKE · LANTERN · MOTES · BOATS   the frozen knobs
  //  - breath(t, period, amp)   the sine factor (1 +- amp)
  //  - sway(t, phase, period, deg) / bob(t, phase, period, amp)   radians / units
  //  - smokeOf(t, phase) -> { u, y, scale, alpha }
  //  - beaconOf(desc, opts)        the village-square beacon anchor | null
  //  - smokeAnchors(desc)          [{ x, y, z, phase }]  (Elcid only)
  //  - lanternAnchors(desc)        [{ x, y, z, phase }]  (every kept bridge post)
  //  - moteTiles(desc) / motesOf(desc)   the drift seeds
  //  - boatsOf(desc, count)        [{ x, y, z, rotY, phase }]
  //  - build(scene, desc, { camera, opts }) -> { group, update(time), counts } | null
  //      (adds ONE "Motion" group; nothing is added for a map with no anchors,
  //       e.g. the dungeon, so the frame costs nothing there)
  // =========================================================================

  var TAU = Math.PI * 2;

  var BEACON = Object.freeze({
    id: "instance_elcid",       // the village the Brass Lamp Beacon anchors
    tx: 12, ty: 6,              // the village square, between the bridge and the inn
    radius: 2.6,                // world units (diameter 5.2) — the later radius hook
    period: 3.6,                // seconds per breath (slow — apart from the 7.5 rad/s pool flicker)
    amp: 0.16,                  // +-16 % of intensity
    color: Object.freeze([245, 172, 72]),
    intensity: 0.22
  });

  var SMOKE = Object.freeze({
    columns: 3,
    rise: 2.2,                  // units a puff climbs in one cycle
    period: 4.6,                // seconds per cycle
    size: 0.46,                 // quad size (u) at the chimney mouth
    grow: 1.9,                  // the puff widens to size * grow by the top
    drift: 0.18,                // sideways drift over the cycle (u)
    opacity: 0.30
  });

  var LANTERN = Object.freeze({
    max: 12,                    // the kept post corners: 4 north + 4 south bridge + 4 east causeway
    hang: 0.34,                 // the pivot sits this high above the bridge deck
    drop: 0.16,                 // the ember box hangs this far below the pivot
    box: 0.075,                 // the ember box edge (u)
    glow: 0.42,                 // the additive halo quad (u)
    glowOpacity: 0.5,
    color: Object.freeze([245, 172, 72]),
    swayDeg: 9,                 // pendulum swing either side
    period: 2.4
  });

  var MOTES = Object.freeze({
    count: 18,
    size: 0.11,
    period: 7.5,
    driftX: 0.45,
    driftZ: 0.30,
    rise: 0.30,                 // the loop climbs this much, then wraps
    opacity: 0.42,
    color: Object.freeze([207, 230, 164])   // pale spore green
  });

  var BOATS = Object.freeze({
    count: 3,                   // D236: default 3 (Mirror-Tax Tier 1 flips it to 4)
    max: 4,
    period: 2.6,
    bob: 0.03,
    rollDeg: 4.5,
    // the village river by the two fishing spots — water tiles, west of the bridge
    spots: Object.freeze([
      Object.freeze({ tx: 5, ty: 2 }),
      Object.freeze({ tx: 5, ty: 9 }),
      Object.freeze({ tx: 4, ty: 3 }),
      Object.freeze({ tx: 4, ty: 8 })
    ]),
    hull: "timberBridge", thwart: "ochre"
  });

  // --- the pure wave functions (shared by build() and the smoke test) --------
  function frac(v) { return v - Math.floor(v); }
  function num(v) { return (typeof v === "number" && isFinite(v)) ? v : 0; }
  // deterministic 0..1 noise (same hash family as sceneWorld.js — reproducible)
  function hash(tx, ty, seed) {
    var n = Math.sin(tx * 127.1 + ty * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function breath(t, period, amp) {
    var p = period || 1, a = typeof amp === "number" ? amp : 0;
    return 1 + Math.sin((num(t) / p) * TAU) * a;
  }
  function sway(t, phase, period, deg) {
    var p = period || 1;
    return Math.sin((num(t) / p) * TAU + num(phase)) * (deg || 0) * Math.PI / 180;
  }
  function bob(t, phase, period, amp) {
    var p = period || 1;
    return Math.sin((num(t) / p) * TAU + num(phase)) * (amp || 0);
  }
  function smokeOf(t, phase) {
    var u = frac(num(t) / SMOKE.period + num(phase));
    return {
      u: u,
      y: u * SMOKE.rise,
      scale: 1 + u * (SMOKE.grow - 1),
      alpha: SMOKE.opacity * Math.min(1, u * 5) * (1 - u)
    };
  }

  // --- the layouts (pure: desc -> anchors) -----------------------------------
  function tileIndex(desc) {
    var by = {};
    (desc.tiles || []).forEach(function (t) { by[t.tx + "," + t.ty] = t; });
    return by;
  }
  function beaconOf(desc, opts) {
    if (!desc || desc.id !== BEACON.id) return null;
    var t = tileIndex(desc)[BEACON.tx + "," + BEACON.ty];
    if (!t) return null;
    var r = (opts && typeof opts.beaconRadius === "number" && isFinite(opts.beaconRadius))
      ? opts.beaconRadius : BEACON.radius;
    if (!(r > 0)) return null;
    return {
      x: t.x, y: t.height || 0, z: t.z, radius: r,
      color: BEACON.color, intensity: BEACON.intensity,
      period: BEACON.period, amp: BEACON.amp
    };
  }
  function smokeAnchors(desc) {
    if (!desc || desc.id !== BEACON.id) return [];
    var out = [];
    (desc.props || []).forEach(function (p) {
      if (p.kind !== "building") return;
      var w = p.width || 1, d = p.depth || 1;
      var top = (p.y || 0) + (p.height || 1.5);
      for (var i = 0; i < SMOKE.columns; i++) {
        var k = SMOKE.columns > 1 ? (i / (SMOKE.columns - 1)) - 0.5 : 0;
        out.push({
          x: p.x + k * w * 0.62,
          y: top + 0.04,
          z: p.z - d * 0.22,
          phase: i / SMOKE.columns
        });
      }
    });
    return out.slice(0, SMOKE.columns);
  }

  // the four post corners the sceneWorld `rails` mask keeps (world3d.js
  // BRIDGE_TRIMS: post_wn / post_ws / post_en / post_es). The bridge frame is
  // the sceneWorld one: rotY 0 -> local +X = +tx (east), local -Z = -ty (north);
  // rotY pi/2 -> local +X = -ty (north), local -Z = -tx (west).
  function lanternAnchors(desc) {
    if (!desc) return [];
    var out = [];
    (desc.props || []).forEach(function (p) {
      if (out.length >= LANTERN.max) return;
      if (p.kind !== "bridge" || !p.rails) return;
      var r = p.rails, rot = p.rotY ? 1 : 0, c = 0.42;
      var ax = rot ? [0, -1] : [1, 0];      // world step to the local +X side
      var az = rot ? [-1, 0] : [0, -1];     // world step to the local -Z end
      var corners = [
        { on: r.w && r.n, ox: -ax[0] * c + az[0] * c, oz: -ax[1] * c + az[1] * c },
        { on: r.w && r.s, ox: -ax[0] * c - az[0] * c, oz: -ax[1] * c - az[1] * c },
        { on: r.e && r.n, ox: ax[0] * c + az[0] * c, oz: ax[1] * c + az[1] * c },
        { on: r.e && r.s, ox: ax[0] * c - az[0] * c, oz: ax[1] * c - az[1] * c }
      ];
      for (var i = 0; i < corners.length; i++) {
        if (!corners[i].on || out.length >= LANTERN.max) continue;
        out.push({
          x: p.x + corners[i].ox,
          y: (p.y || 0) + LANTERN.hang,
          z: p.z + corners[i].oz,
          phase: out.length * 1.7
        });
      }
    });
    return out;
  }

  // the tiles the motes drift over: Whispering Woods (theme woods) walkable
  // ground, or the overworld's dark woods / tall grass (`w` / `g`)
  function moteTiles(desc) {
    var out = [];
    if (!desc) return out;
    var woods = desc.theme === "woods";
    var over = desc.areaType === "overworld";
    (desc.tiles || []).forEach(function (t) {
      if (woods) {
        if (t.kind === "water" || t.kind === "wall" || t.kind === "dungeonWall") return;
        out.push(t);
      } else if (over && (t.glyph === "w" || t.glyph === "g")) {
        out.push(t);
      }
    });
    return out;
  }
  function motesOf(desc) {
    var tiles = moteTiles(desc);
    if (!tiles.length) return [];
    var cands = tiles.map(function (t) { return { t: t, h: hash(t.tx, t.ty, 91) }; });
    cands.sort(function (a, b) { return a.h - b.h; });
    var n = Math.min(MOTES.count, cands.length), out = [];
    for (var i = 0; i < n; i++) {
      var t = cands[i].t;
      out.push({
        x: t.x + (hash(t.tx, t.ty, 92) - 0.5) * 0.7,
        y: (t.height || 0) + 0.35 + hash(t.tx, t.ty, 93) * 0.55,
        z: t.z + (hash(t.tx, t.ty, 94) - 0.5) * 0.7,
        phase: hash(t.tx, t.ty, 95) * TAU,
        speed: 0.7 + hash(t.tx, t.ty, 96) * 0.6
      });
    }
    return out;
  }
  function boatsOf(desc, count) {
    if (!desc || desc.id !== BEACON.id) return [];
    var want = (typeof count === "number" && isFinite(count))
      ? Math.max(0, Math.min(BOATS.max, Math.round(count))) : BOATS.count;
    var by = tileIndex(desc), out = [];
    for (var i = 0; i < BOATS.spots.length && out.length < want; i++) {
      var sp = BOATS.spots[i];
      var t = by[sp.tx + "," + sp.ty];
      if (!t || t.kind !== "water") continue;
      out.push({
        x: t.x + (hash(sp.tx, sp.ty, 71) - 0.5) * 0.16,
        y: t.height || 0,
        z: t.z + (hash(sp.tx, sp.ty, 72) - 0.5) * 0.16,
        rotY: (hash(sp.tx, sp.ty, 73) - 0.5) * 1.1,
        phase: out.length * 2.1
      });
    }
    return out;
  }

  // --- the THREE half ---------------------------------------------------------
  function three() {
    if (typeof window === "undefined" || !window.THREE) {
      throw new Error("Render3D.WorldMotion needs window.THREE (vendor/three.min.js r147)");
    }
    return window.THREE;
  }
  // a soft radial canvas texture (the same trick world3d.js glowTexture uses —
  // no PNG, no fetch): inner / mid / edge are CSS colour strings
  function radialTexture(T, inner, mid, edge) {
    var doc = (typeof document !== "undefined") ? document : null;
    if (!doc || !doc.createElement) return null;
    var c = doc.createElement("canvas");
    c.width = 64; c.height = 64;
    var ctx = c.getContext("2d");
    if (!ctx) return null;
    var g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, edge);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    var tex = new T.CanvasTexture(c);
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }
  function rgb(T, c) { return new T.Color(c[0] / 255, c[1] / 255, c[2] / 255); }

  // the tiny low-poly moored boat: a hull box, a 4-sided bow wedge and a pale
  // thwart — three meshes, no shadow casters (D220) and no blob (it rides the
  // water, the node_fishing rule)
  function boatMesh(T, Mat, Pal, name) {
    var C = (Pal && Pal.COLORS) || {};
    function mat(key, fb) { return Mat.makeToonMaterial({ color: C[key] || fb }); }
    var g = new T.Group();
    g.name = name || "Boat";
    var hull = new T.Mesh(new T.BoxGeometry(0.24, 0.10, 0.50), mat(BOATS.hull, "#4b382a"));
    hull.position.set(0, 0.05, 0);
    var bow = new T.Mesh(new T.ConeGeometry(0.12, 0.22, 4), mat(BOATS.hull, "#4b382a"));
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.position.set(0, 0.05, 0.35);
    var thwart = new T.Mesh(new T.BoxGeometry(0.20, 0.03, 0.08), mat(BOATS.thwart, "#8a6a3c"));
    thwart.position.set(0, 0.105, -0.06);
    [hull, bow, thwart].forEach(function (m) {
      m.castShadow = false;           // D220: no extra shadow casters
      m.receiveShadow = false;
      g.add(m);
    });
    return g;
  }

  // build(scene, desc, { camera, opts }) -> { group, update(time), counts } | null
  // `opts` carries the D236 parameters: { beaconRadius, boats }
  function build(scene, desc, o) {
    if (!scene || !desc) return null;
    var T = three();
    var opt = o || {};
    var prm = opt.opts || {};
    var Pal = RPG.Render3D.Palette, Mat = RPG.Render3D.Materials, BB = RPG.Render3D.Billboards;
    var camera = opt.camera || null;
    if (!Mat || typeof Mat.makeToonMaterial !== "function") return null;
    var group = new T.Group();
    group.name = "Motion";
    var ticks = [];
    var counts = { beacon: 0, smoke: 0, lanterns: 0, motes: 0, boats: 0 };
    var glow = radialTexture(T, "rgba(255,255,255,1)", "rgba(255,255,255,0.35)", "rgba(255,255,255,0)");
    var puff = radialTexture(T, "rgba(226,224,218,0.9)", "rgba(186,184,178,0.40)", "rgba(150,150,148,0)");

    // 1) the Elcid beacon — one breathing additive ground decal
    var bc = beaconOf(desc, prm);
    if (bc && glow) {
      var bmat = new T.MeshBasicMaterial({
        map: glow, color: rgb(T, bc.color), transparent: true, opacity: bc.intensity,
        blending: T.AdditiveBlending, depthWrite: false
      });
      var bmesh = new T.Mesh(new T.PlaneGeometry(bc.radius * 2, bc.radius * 2), bmat);
      bmesh.rotation.x = -Math.PI / 2;
      bmesh.position.set(bc.x, bc.y + 0.026, bc.z);
      bmesh.userData.noInk = true;
      bmesh.renderOrder = 2;
      bmesh.name = "Beacon";
      group.add(bmesh);
      ticks.push(function (t) {
        bmat.opacity = bc.intensity * breath(t, bc.period, bc.amp);
      });
      counts.beacon = 1;
    }

    // 2) the chimney smoke — one puff quad per column, camera-facing (the lens
    //    never orbits, D141 — faced once at build, then only moved / scaled)
    var smokes = puff ? smokeAnchors(desc) : [];
    smokes.forEach(function (a, i) {
      var smat = new T.MeshBasicMaterial({
        map: puff, transparent: true, depthWrite: false, opacity: 0, side: T.DoubleSide
      });
      var m = new T.Mesh(new T.PlaneGeometry(1, 1), smat);
      m.position.set(a.x, a.y, a.z);
      if (camera && BB) BB.faceCamera(m, camera);
      m.userData.noInk = true;
      m.name = "Smoke" + i;
      group.add(m);
      ticks.push(function (t) {
        var s = smokeOf(t, a.phase);
        m.position.set(a.x + s.u * SMOKE.drift, a.y + s.y, a.z);
        m.scale.setScalar(SMOKE.size * s.scale);
        smat.opacity = s.alpha;
      });
      counts.smoke++;
    });

    // 3) the lantern sway — an ember box + an additive halo on a pivot that
    //    swings like a pendulum from each kept bridge post
    var posts = lanternAnchors(desc);
    if (posts.length) {
      var lgeo = new T.BoxGeometry(LANTERN.box, LANTERN.box * 1.35, LANTERN.box);
      var C = (Pal && Pal.COLORS) || {};
      var lmat = Mat.makeToonMaterial({ color: C.ember || "#f97316" });
      var gmat = glow ? new T.MeshBasicMaterial({
        map: glow, color: rgb(T, LANTERN.color), transparent: true, opacity: LANTERN.glowOpacity,
        blending: T.AdditiveBlending, depthWrite: false
      }) : null;
      var ggeo = new T.PlaneGeometry(LANTERN.glow, LANTERN.glow);
      posts.forEach(function (a, i) {
        var pivot = new T.Group();
        pivot.name = "Lantern" + i;
        pivot.position.set(a.x, a.y, a.z);
        var body = new T.Mesh(lgeo, lmat);
        body.position.set(0, -LANTERN.drop, 0);
        body.castShadow = false;
        body.receiveShadow = false;
        body.userData.noInk = true;
        pivot.add(body);
        if (gmat) {
          var halo = new T.Mesh(ggeo, gmat);
          halo.position.set(0, -LANTERN.drop, 0);
          if (camera && BB) BB.faceCamera(halo, camera);
          halo.userData.noInk = true;
          pivot.add(halo);
        }
        group.add(pivot);
        ticks.push(function (t) {
          pivot.rotation.z = sway(t, a.phase, LANTERN.period, LANTERN.swayDeg);
        });
        counts.lanterns++;
      });
    }

    // 4) the spore / dust motes — additive specks drifting in a slow loop
    var motes = glow ? motesOf(desc) : [];
    if (motes.length) {
      var mmat = new T.MeshBasicMaterial({
        map: glow, color: rgb(T, MOTES.color), transparent: true, opacity: MOTES.opacity,
        blending: T.AdditiveBlending, depthWrite: false
      });
      var mgeo = new T.PlaneGeometry(MOTES.size, MOTES.size);
      var mgroup = new T.Group();
      mgroup.name = "Motes";
      motes.forEach(function (a) {
        var m = new T.Mesh(mgeo, mmat);
        m.position.set(a.x, a.y, a.z);
        if (camera && BB) BB.faceCamera(m, camera);
        m.userData.noInk = true;
        mgroup.add(m);
        ticks.push(function (t) {
          var w = num(t) * a.speed;
          var ux = Math.sin((w / MOTES.period) * TAU + a.phase);
          var uz = Math.cos((w / (MOTES.period * 0.8)) * TAU + a.phase * 1.7);
          var uy = frac(num(t) / MOTES.period + a.phase / TAU);
          m.position.set(a.x + ux * MOTES.driftX, a.y + uy * MOTES.rise, a.z + uz * MOTES.driftZ);
        });
        counts.motes++;
      });
      group.add(mgroup);
    }

    // 5) the moored boats — count parameter (default 3)
    var boats = boatsOf(desc, prm.boats);
    boats.forEach(function (b, i) {
      var boat = boatMesh(T, Mat, Pal, "Boat" + i);
      var baseY = b.y + 0.02;
      boat.position.set(b.x, baseY, b.z);
      boat.rotation.y = b.rotY;
      group.add(boat);
      ticks.push(function (t) {
        boat.position.y = baseY + bob(t, b.phase, BOATS.period, BOATS.bob);
        boat.rotation.z = sway(t, b.phase + 0.9, BOATS.period * 0.8, BOATS.rollDeg);
        boat.rotation.y = b.rotY + sway(t, b.phase * 0.5, BOATS.period * 2.6, 4);
      });
      counts.boats++;
    });

    if (!group.children.length) return null;
    scene.add(group);
    function update(t) {
      var tt = num(t);
      for (var i = 0; i < ticks.length; i++) ticks[i](tt);
    }
    update(0);
    return { group: group, update: update, counts: counts };
  }

  RPG.Render3D.WorldMotion = {
    BEACON: BEACON, SMOKE: SMOKE, LANTERN: LANTERN, MOTES: MOTES, BOATS: BOATS,
    breath: breath, sway: sway, bob: bob, smokeOf: smokeOf, hash: hash,
    beaconOf: beaconOf, smokeAnchors: smokeAnchors, lanternAnchors: lanternAnchors,
    moteTiles: moteTiles, motesOf: motesOf, boatsOf: boatsOf,
    build: build
  };
})((window.RPG = window.RPG || {}));

