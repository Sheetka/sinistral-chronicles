(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · MONSTER PLACEHOLDERS (E35-L3 extension, D215 · D216) — the
  // code-built stand-ins for the 6 monster species while no `mon_*` Blender
  // mesh exists yet (D216 batches 1-2 replace them one by one).
  //
  // Six UNIQUE shapes, composite boxes / cylinders / spheres in palette tones
  // (`bone` · `blight` · `spectre` + existing entries), origin at the feet
  // (+Y up, 1 tile = 1 unit), authored facing +Z (the foe line looks at the
  // camera, yaw 0). Headless-safe: THREE is only touched inside make() /
  // makeMesh(), so Node can load this file (smoke-test / validate-art).
  //
  //  - BY_SPECIES   monsterId -> { shape, model } (the D216 mesh name)
  //  - SPRITE       a spriteKey -> monsterId fallback (fixtures without one)
  //  - SHAPES       the 6 shape names, in species order
  //  - forSpecies(id) / speciesOf(unit)   pure lookups
  //  - make(id, opts)      THREE.Group placeholder (synchronous; null if unknown)
  //  - makeMesh(id, opts)  Promise<{ root, mixer, actions, play, update }> —
  //                       the real `mon_*` mesh when ModelRegistry has it
  //                       (same contract as Units.makeHero, clips per D128)
  //
  // Ticket 43 (2026-12-22): `wayay` and `skeletal_revenant` were reverted to
  // these procedural placeholders (T43); T0137 dev2 drop re-enables their
  // rigged `mon_wayay` / `mon_revenant` v2 meshes (17-bone rig, clips per D128).
  // `assets/models/mon_wayay.js` / `mon_revenant.js` stay on disk either way.
  // =========================================================================

  var BY_SPECIES = Object.freeze({
    blighted_carrion: { shape: "ooze", model: "mon_severed_husk" },
    skeletal_revenant: { shape: "soldier", model: "mon_revenant" },   // T0137: re-enabled rigged mesh
    blightwing_wraith: { shape: "wraith", model: "mon_wraith" },
    ossuary_behemoth: { shape: "brute", model: "mon_behemoth" },
    wayay: { shape: "spirit", model: "mon_wayay" },                   // T0137: re-enabled rigged mesh
    hollow_sovereign: { shape: "sovereign", model: "mon_sovereign" }
  });
  var SPRITE = Object.freeze({
    enemy_slime: "blighted_carrion",
    enemy_goblin: "skeletal_revenant",
    enemy_drake: "blightwing_wraith",
    enemy_golem: "ossuary_behemoth",
    enemy_sinistral: "hollow_sovereign",
    mon_wayay: "wayay"
  });
  var SHAPES = ["ooze", "soldier", "wraith", "brute", "spirit", "sovereign"];

  function three() {
    if (typeof window === "undefined" || !window.THREE) {
      throw new Error("Render3D.MonsterPlaceholders needs window.THREE (vendor/three.min.js r147)");
    }
    return window.THREE;
  }

  function forSpecies(id) { return (id && BY_SPECIES[id]) || null; }

  // the species of a battle unit: monsterId first, else the spriteKey map
  function speciesOf(unit) {
    if (!unit) return "";
    if (unit.monsterId && BY_SPECIES[unit.monsterId]) return unit.monsterId;
    var sk = String(unit.spriteKey || "");
    if (SPRITE[sk]) return SPRITE[sk];
    if (sk.indexOf("_back") !== -1 && SPRITE[sk.replace("_back", "")]) return SPRITE[sk.replace("_back", "")];
    return unit.monsterId || "";
  }

  // ---- the build helpers ----------------------------------------------------
  // one material per palette key per placeholder (tintRoot multiplies every
  // material of the unit the same way, so sharing within one unit is safe)
  function painter() {
    var Pal = RPG.Render3D.Palette, Mat = RPG.Render3D.Materials, C = Pal.COLORS;
    var cache = {};
    function hexOf(key) {
      if (!key) return C.clay;
      if (C[key]) return C[key];
      if (key === "boneDark") return Pal.mix(C.bone, C.night, 0.34);
      if (key === "blightDark") return Pal.mix(C.blight, C.night, 0.5);
      if (key === "spectreDark") return Pal.mix(C.spectre, C.night, 0.42);
      if (key === "spectreRift") return Pal.mix(C.spectre, C.rift, 0.45);
      return C.clay;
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

  // ---- the six unique shapes (origin at the feet, +Z = facing) --------------
  var BUILD = {
    // blighted_carrion — a squat blight ooze with blisters
    ooze: function (T, g, m) {
      var base = put(T, g, m, ball(T, 0.46, 10, 6), "blight", 0, 0.34, 0);
      base.scale.set(1.22, 0.8, 1.08);
      var skirt = put(T, g, m, ball(T, 0.42, 8, 5), "blightDark", 0, 0.2, 0);
      skirt.scale.set(1.3, 0.46, 1.16);
      put(T, g, m, ball(T, 0.2, 7, 5), "blightDark", 0.04, 0.76, -0.06);
      put(T, g, m, ball(T, 0.12, 6, 4), "blight", -0.26, 0.62, -0.18);
      put(T, g, m, ball(T, 0.1, 6, 4), "blight", 0.3, 0.56, -0.22);
      put(T, g, m, ball(T, 0.07, 6, 4), "night", -0.15, 0.5, 0.41);
      put(T, g, m, ball(T, 0.07, 6, 4), "night", 0.17, 0.5, 0.39);
    },
    // skeletal_revenant — a bone soldier with a rusted blade
    soldier: function (T, g, m) {
      put(T, g, m, box(T, 0.09, 0.42, 0.09), "boneDark", -0.11, 0.21, 0);
      put(T, g, m, box(T, 0.09, 0.42, 0.09), "boneDark", 0.11, 0.21, 0);
      put(T, g, m, box(T, 0.3, 0.1, 0.16), "bone", 0, 0.46, 0);
      put(T, g, m, box(T, 0.07, 0.22, 0.07), "night", 0, 0.63, 0);
      put(T, g, m, box(T, 0.36, 0.26, 0.2), "bone", 0, 0.84, 0);
      put(T, g, m, box(T, 0.1, 0.1, 0.02), "blight", 0.08, 0.86, 0.105);
      put(T, g, m, box(T, 0.52, 0.07, 0.14), "boneDark", 0, 0.98, 0);
      put(T, g, m, box(T, 0.07, 0.42, 0.07), "bone", -0.27, 0.74, 0);
      put(T, g, m, box(T, 0.07, 0.42, 0.07), "bone", 0.27, 0.74, 0);
      put(T, g, m, ball(T, 0.14, 8, 6), "bone", 0, 1.19, 0);
      put(T, g, m, box(T, 0.12, 0.05, 0.09), "boneDark", 0, 1.1, 0.03);
      put(T, g, m, ball(T, 0.035, 5, 4), "night", -0.05, 1.21, 0.115);
      put(T, g, m, ball(T, 0.035, 5, 4), "night", 0.05, 1.21, 0.115);
      put(T, g, m, box(T, 0.05, 0.58, 0.1), "blade", 0.34, 0.66, 0.12, 0.18, 0, 0.08);
    },
    // blightwing_wraith — a hovering hooded wraith with spread wings
    wraith: function (T, g, m) {
      put(T, g, m, cyl(T, 0.16, 0.34, 0.8, 6), "spectre", 0, 0.95, 0);
      put(T, g, m, cone(T, 0.13, 0.32, 5), "spectreDark", 0, 0.44, 0);
      put(T, g, m, ball(T, 0.17, 8, 6), "spectreDark", 0, 1.45, 0);
      put(T, g, m, ball(T, 0.04, 5, 4), "rift", -0.06, 1.47, 0.15);
      put(T, g, m, ball(T, 0.04, 5, 4), "rift", 0.06, 1.47, 0.15);
      put(T, g, m, box(T, 0.62, 0.05, 0.3), "spectre", -0.48, 1.16, -0.04, 0, 0.18, 0.5);
      put(T, g, m, box(T, 0.62, 0.05, 0.3), "spectre", 0.48, 1.16, -0.04, 0, -0.18, -0.5);
      put(T, g, m, box(T, 0.34, 0.04, 0.22), "blight", -0.8, 1.34, -0.1, 0, 0.24, 0.72);
      put(T, g, m, box(T, 0.34, 0.04, 0.22), "blight", 0.8, 1.34, -0.1, 0, -0.24, -0.72);
      put(T, g, m, box(T, 0.07, 0.36, 0.07), "spectreDark", -0.24, 1.0, 0.14, 0.4, 0, 0.16);
      put(T, g, m, box(T, 0.07, 0.36, 0.07), "spectreDark", 0.24, 1.0, 0.14, 0.4, 0, -0.16);
    },
    // ossuary_behemoth — a hunched quadruped brute, bone and blight
    brute: function (T, g, m) {
      put(T, g, m, box(T, 0.74, 0.56, 1.16), "bone", 0, 0.8, -0.05);
      put(T, g, m, box(T, 0.24, 0.56, 0.24), "boneDark", -0.32, 0.28, 0.38);
      put(T, g, m, box(T, 0.24, 0.56, 0.24), "boneDark", 0.32, 0.28, 0.38);
      put(T, g, m, box(T, 0.24, 0.56, 0.24), "boneDark", -0.32, 0.28, -0.46);
      put(T, g, m, box(T, 0.24, 0.56, 0.24), "boneDark", 0.32, 0.28, -0.46);
      put(T, g, m, box(T, 0.46, 0.36, 0.44), "bone", 0, 1.0, 0.66, 0.12, 0, 0);
      put(T, g, m, box(T, 0.36, 0.14, 0.3), "blightDark", 0, 0.8, 0.82);
      put(T, g, m, cone(T, 0.05, 0.16, 5), "bone", -0.1, 0.8, 0.97, Math.PI, 0, 0);
      put(T, g, m, cone(T, 0.05, 0.16, 5), "bone", 0.1, 0.8, 0.97, Math.PI, 0, 0);
      put(T, g, m, cone(T, 0.07, 0.36, 6), "parchment", -0.22, 1.32, 0.56, -0.55, 0, -0.25);
      put(T, g, m, cone(T, 0.07, 0.36, 6), "parchment", 0.22, 1.32, 0.56, -0.55, 0, 0.25);
      put(T, g, m, box(T, 0.16, 0.18, 0.18), "blight", 0, 1.16, -0.44);
      put(T, g, m, box(T, 0.16, 0.14, 0.18), "blight", 0, 1.13, -0.14);
      put(T, g, m, box(T, 0.16, 0.1, 0.18), "blight", 0, 1.1, 0.16);
      put(T, g, m, box(T, 0.03, 0.26, 0.3), "blight", -0.385, 0.86, -0.16);
      put(T, g, m, box(T, 0.03, 0.22, 0.26), "blight", 0.385, 0.86, 0.02);
    },
    // wayay — the hovering water-spirit companion (spectre / rift)
    spirit: function (T, g, m) {
      var core = put(T, g, m, ball(T, 0.29, 10, 7), "spectreRift", 0, 0.88, 0);
      core.scale.set(1, 1.05, 1);
      put(T, g, m, new T.TorusGeometry(0.34, 0.045, 6, 12), "rift", 0, 0.9, 0, Math.PI / 2, 0, 0);
      put(T, g, m, cyl(T, 0.1, 0.02, 0.44, 6), "spectre", 0, 0.46, 0);
      put(T, g, m, cone(T, 0.09, 0.28, 5), "spectreDark", -0.17, 1.2, 0, 0, 0, 0.34);
      put(T, g, m, cone(T, 0.09, 0.28, 5), "spectreDark", 0.17, 1.2, 0, 0, 0, -0.34);
      put(T, g, m, box(T, 0.05, 0.18, 0.2), "rift", 0, 1.17, 0.01);
      put(T, g, m, ball(T, 0.055, 6, 4), "night", -0.1, 0.92, 0.25);
      put(T, g, m, ball(T, 0.055, 6, 4), "night", 0.1, 0.92, 0.25);
    },
    // hollow_sovereign — the crowned boss: a tall robed spectre, brass crown
    sovereign: function (T, g, m) {
      put(T, g, m, cyl(T, 0.26, 0.48, 1.16, 7), "spectreDark", 0, 0.58, 0);
      put(T, g, m, box(T, 0.44, 0.34, 0.28), "spectre", 0, 1.31, 0);
      put(T, g, m, box(T, 0.66, 0.12, 0.34), "spectreDark", 0, 1.44, 0);
      put(T, g, m, box(T, 0.1, 0.5, 0.1), "spectre", -0.36, 1.2, 0.02, 0, 0, -0.12);
      put(T, g, m, box(T, 0.1, 0.5, 0.1), "spectre", 0.36, 1.2, 0.02, 0, 0, 0.12);
      put(T, g, m, ball(T, 0.16, 8, 6), "bone", 0, 1.66, 0);
      put(T, g, m, ball(T, 0.04, 5, 4), "night", -0.06, 1.68, 0.14);
      put(T, g, m, ball(T, 0.04, 5, 4), "night", 0.06, 1.68, 0.14);
      put(T, g, m, cone(T, 0.22, 0.3, 6), "spectre", 0, 1.82, -0.03);
      put(T, g, m, cyl(T, 0.2, 0.21, 0.1, 7), "brass", 0, 1.86, 0, 0, 0, 0);
      put(T, g, m, cone(T, 0.04, 0.17, 5), "brass", 0, 2.0, 0);
      put(T, g, m, cone(T, 0.035, 0.14, 5), "brass", -0.15, 1.96, 0.09);
      put(T, g, m, cone(T, 0.035, 0.14, 5), "brass", 0.15, 1.96, 0.09);
      put(T, g, m, cone(T, 0.035, 0.14, 5), "brass", -0.15, 1.96, -0.09);
      put(T, g, m, cone(T, 0.035, 0.14, 5), "brass", 0.15, 1.96, -0.09);
      put(T, g, m, cyl(T, 0.03, 0.03, 1.5, 5), "brass", 0.46, 0.78, 0.18);
    }
  };
  // ---- make: the synchronous placeholder group ------------------------------
  function make(speciesId, opts) {
    var o = opts || {};
    var info = forSpecies(speciesId) || (BUILD[speciesId] ? { shape: speciesId } : null);
    if (!info) return null;
    var T = three();
    var g = new T.Group();
    g.name = "placeholder_" + info.shape;
    g.userData.placeholder = true;
    g.userData.shape = info.shape;
    BUILD[info.shape](T, g, painter());
    if (o.scale) g.scale.setScalar(o.scale);
    g.traverse(function (n) {
      if (!n.isMesh) return;
      n.castShadow = o.castShadow !== false;
      n.receiveShadow = o.receiveShadow === true;
    });
    return g;
  }

  // ---- makeMesh: the real `mon_*` mesh, when ModelRegistry has it -----------
  // D216 scripts use the same slot convention as the placeholder painter:
  // `bone` · `blight` · `spectre` · `body` (bone) · `dark` (night) · `crown`
  // (brass). Clips: idle / walk / attack / cast / hit (D128 — Units.CLIPS).
  function meshTint() {
    var C = RPG.Render3D.Palette.COLORS;
    return { bone: C.bone, blight: C.blight, spectre: C.spectre, body: C.bone, dark: C.night, crown: C.brass };
  }
  function makeMesh(speciesId, opts) {
    var info = forSpecies(speciesId);
    var MR = RPG.Render3D.ModelRegistry, Units = RPG.Render3D.Units;
    if (!info || !MR || typeof MR.load !== "function" || !Units) {
      return Promise.reject(new Error("MonsterPlaceholders.makeMesh needs a species + ModelRegistry"));
    }
    if (!info.model) {
      // T0137 (Ticket 43 revert): wayay + skeletal_revenant now carry their
      // rigged mon_* meshes; every remaining species without a mapping keeps
      // its procedural placeholder (the renderers keep it on rejection).
      return Promise.reject(new Error("MonsterPlaceholders.makeMesh: no mon_* mesh for " + speciesId));
    }
    var o = opts || {};
    return MR.load(info.model).then(function (gltf) {
      var T = three();
      var root = Units.cloneRig(gltf.root);
    // T0176: rig‑less PBR showcase mesh has no clips → preserve original PBR materials
    if ((gltf.animations || []).length === 0) {
      // Skip palette tint; the mesh already carries correct PBR material settings
      return RPG.Render3D.MonsterProcedural.createController(root, T);
    }
    Units.applyTint(root, meshTint(), o);
    var mixer = new T.AnimationMixer(root);
    var actions = {};
    (gltf.animations || []).forEach(function (clip) { actions[clip.name] = mixer.clipAction(clip); });
    var active = null;
    function play(name, playOpts) {
      var a = actions[name];
      if (!a) return null;
      if (active && active !== a) active.stop();
      a.reset();
      var loop = Units.LOOP_CLIPS && Units.LOOP_CLIPS[name];
      a.setLoop(loop ? T.LoopRepeat : T.LoopOnce, Infinity);
      a.clampWhenFinished = !loop;
      a.time = playOpts && playOpts.at !== undefined ? playOpts.at : 0;
      a.play();
      active = a;
      mixer.update(0);
      return a;
    }
    return {
      root: root, mixer: mixer, actions: actions, play: play,
      update: function (dt) { mixer.update(dt); }
    };
    });
  }

  RPG.Render3D.MonsterPlaceholders = {
    BY_SPECIES: BY_SPECIES,
    SPRITE: SPRITE,
    SHAPES: SHAPES,
    forSpecies: forSpecies,
    speciesOf: speciesOf,
    make: make,
    makeMesh: makeMesh
  };

  // ---- T0176: reusable procedural animations for rig-less PBR showcase meshes
  // (no skeleton / clips in the GLB → drive transforms in code). States:
  // idle breathing + sway · attack pull-back → lunge → return · hit knockback +
  // tilt + flash · death tip + sink + fade. Same contract as the mixer player
  // ({ root, play, update }) so the renderers drive it unchanged.
  RPG.Render3D.MonsterProcedural = {
    createController: function (root, T) {
      var c = {
        root: root,
        time: 0,
        state: "idle",
        phases: [],
        phaseTimer: 0,
        T: T,
        play: function (stateName) {
          this.state = stateName;
          this.time = 0;
          this.phaseTimer = 0;
          switch (stateName) {
            case "idle":
              this.root.position.set(0, 0, 0);
              this.root.rotation.set(0, 0, 0);
              this.root.scale.set(1, 1, 1);
              break;
            case "attack":
              // one-shot: pull-back → lunge → return over ~0.45 s
              this.phases = [
                { name: "pullBack", duration: 0.12, translateX: -0.14 },
                { name: "lunge",    duration: 0.25, translateX: 0.75 },
                { name: "return",   duration: 0.10, translateX: 0.14 }
              ];
              this.phaseTimer = 0;
              break;
            case "hit":
              // instant knockback + tilt; damp over 0.25 s
              this.root.position.y += 0.35;
              this.root.rotation.x -= 0.35;
              this.time = 0;
              break;
            case "death":
              // tip backward/sideways, sink, gradual fade
              this.root.rotation.x += 0.6;
              this.root.rotation.y += 0.3;
              this.root.position.z -= 0.15;
              this.root.scale.y *= 0.95;
              break;
            default:
              this.state = "idle";
          }
        },
        update: function (dt) {
          if (this.state === "idle") {
            // gentle breathing pulse + subtle sway
            this.root.scale.y = 1 + 0.025 * Math.sin(this.time * 2.5);
            this.root.rotation.z = 0.008 * Math.sin(this.time * 3.0);
            this.time += dt;
          } else if (this.state === "attack" && this.phases.length > 0) {
            var phase = this.phases[0];
            if (!phase) { this.state = "idle"; return; }
            this.phaseTimer += dt;
            if (this.phaseTimer >= phase.duration) {
              this.root.position.x += phase.translateX;
              this.phases.shift();
              this.phaseTimer = 0;
              if (this.phases.length === 0) {
                this.state = "idle";
              }
            }
          } else if (this.state === "hit") {
            // slowly damp the knockback over 0.25 s
            this.root.position.y = Math.max(0, this.root.position.y - dt * 1.4);
            this.time += dt;
            if (this.time > 0.25) {
              this.root.position.set(0, 0, 0);
              this.root.rotation.set(0, 0, 0);
              this.root.scale.set(1, 1, 1);
              this.state = "idle";
              this.time = 0;
            }
          } else if (this.state === "death") {
            // death already applied; keep final state
            this.time += dt;
          }
        }
      };
      return c;
    }
  };
})((window.RPG = window.RPG || {}));
