(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · UNITS (E35-L1 pass 2 → L3, D126–D128 · D140) — the rig → unit.
  //
  // The renderer-side bridge between the embedded hero_rig model
  // (assets/models/hero_rig.js, scripted by scripts/blender/hero_rig.py) and
  // a live, tinted, animated hero in a scene. Headless-safe like the other
  // render3d modules: THREE is only touched INSIDE the functions, so Node can
  // load this file (validate-art) without a browser.
  //
  //  - heroTint(palette)  heroes.js palette (hair · cloak · armor · accent) →
  //      the rig's 9 material slots (skin · hair · cloak · armor · accent ·
  //      blade · grip · guard · shield). D126: one universal body, identity by
  //      palette tint — skin, blade and grip are shared by every hero.
  //  - cloneRig(source)  a bone-by-bone glTF skin clone (SkeletonUtils is not
  //      vendored — the vendor holds the three.js pair + the Cinzel face, D228): the hierarchy is
  //      cloned, then every cloned SkinnedMesh is rebound to a fresh Skeleton
  //      over the CLONED bones, so each hero animates on its own mixer while
  //      geometry + clips stay shared.
  //  - applyTint(root, tint, { materialFor })  swaps the rig's grey slot
  //      materials for the hero's palette surfaces (default: the 6-step toon
  //      material, D143) and sets cast/receive shadow flags.
  //  - pickIdentity(root, piece)  shows exactly ONE of the 6 `id_*` head
  //      pieces (D128); setGear(root, { weapon, shield }) toggles the
  //      weapon_sword / shield_round props.
  //  - makeHero(heroDef, { identity, gear, model, materialFor, castShadow })
  //      Promise<{ id, root, mixer, actions, tint, play(name, { at }),
  //      update(dt) }> — `play` starts one of the 8 smooth clips (idle · walk ·
  //      attack · cast · hit · chop · mine · fish); idle / walk / gathering
  //      clips loop, attack / cast / hit hold on their last key. Clip switches
  //      cross-fade instead of hard-stopping.
  // =========================================================================

  var SLOTS = ["skin", "hair", "cloak", "armor", "accent", "blade", "grip", "guard", "shield"];
  var IDENTITY_PIECES = ["id_hood", "id_helm", "id_horned", "id_hair_short", "id_hair_long", "id_circlet"];
  var GEAR_MESHES = ["weapon_sword", "wp_staff", "wp_greatsword", "wp_dagger", "wp_spear", "wp_bow", "shield_round"];
  var CLIPS = ["idle", "walk", "attack", "cast", "hit", "chop", "mine", "fish", "downed", "dodge", "parry"];
  var LOOP_CLIPS = { idle: true, walk: true, chop: true, mine: true, fish: true, downed: false, dodge: true, parry: true };
  // Ticket 58 — hero_rig.py rebuilt walk/chop/mine/fish clips with clean
  // LINEAR tangents; frame 0 is a neutral rest pose, so no warm-start needed:
  // continuous walking swings both arms smoothly forward/back at the sides,
  // single-step idle↔walk transitions are seamless (clip seeks from its own
  // frame-0 rest pose, not an extreme stride keyframe). No warm-start needed.
  function three() {
    if (typeof window === "undefined" || !window.THREE) {
      throw new Error("Render3D.Units needs window.THREE (vendor/three.min.js r147)");
    }
    return window.THREE;
  }

  // heroes.js palette → the rig's 9 material slots (see header).
  function heroTint(palette) {
    var Pal = RPG.Render3D.Palette;
    var p = palette || {};
    var C = Pal.COLORS;
    return {
      skin: C.skin,
      hair: p.hair || C.hair,
      cloak: p.cloak || C.crimson,
      armor: p.armor || C.steel,
      accent: p.accent || C.brass,
      blade: C.blade,
      grip: C.grip,
      guard: p.accent || C.brass,
      shield: p.cloak || C.crimson
    };
  }

  // A glTF skin clone, bone by bone (see header).
  function cloneRig(source) {
    var T = three();
    var clone = source.clone(true);
    var srcBones = [], dstBones = [], srcSkinned = [], dstSkinned = [];
    source.traverse(function (o) { if (o.isBone) srcBones.push(o); });
    clone.traverse(function (o) { if (o.isBone) dstBones.push(o); });
    var boneMap = {};
    for (var i = 0; i < srcBones.length; i++) boneMap[srcBones[i].name] = dstBones[i];
    source.traverse(function (o) { if (o.isSkinnedMesh) srcSkinned.push(o); });
    clone.traverse(function (o) { if (o.isSkinnedMesh) dstSkinned.push(o); });
    for (var j = 0; j < dstSkinned.length; j++) {
      var sm = srcSkinned[j], dm = dstSkinned[j];
      var bones = sm.skeleton.bones.map(function (b) { return boneMap[b.name] || b; });
      dm.bind(new T.Skeleton(bones, sm.skeleton.boneInverses), sm.bindMatrix);
    }
    return clone;
  }

  // Swap every mesh's grey slot material for the tinted palette surface.
  function applyTint(root, tint, opts) {
    var Pal = RPG.Render3D.Palette;
    var Mat = RPG.Render3D.Materials;
    var o = opts || {};
    var make = o.materialFor || function (hex) { return Mat.makeToonMaterial({ color: hex }); };
    var cache = {};
    root.traverse(function (m) {
      if (!m.isMesh) return;
      var list = Array.isArray(m.material) ? m.material : [m.material];
      var mapped = list.map(function (src) {
        var name = src && src.name ? src.name : "";
        var hex = tint[name] || Pal.COLORS.clay;
        if (!cache[name]) cache[name] = make(hex);
        return cache[name];
      });
      m.material = Array.isArray(m.material) ? mapped : mapped[0];
      m.castShadow = o.castShadow !== false;
      m.receiveShadow = o.receiveShadow === true; // heroes cast; the ground receives
    });
    return root;
  }
  function pickIdentity(root, piece) {
    var seen = false;
    root.traverse(function (o) {
      if (IDENTITY_PIECES.indexOf(o.name) >= 0) {
        o.visible = (o.name === piece);
        if (o.name === piece) seen = true;
      }
    });
    return seen;
  }

  function setGear(root, gear) {
    var g = gear || {};
    // Which weapon mesh is shown: false hides all weapons; a mesh-name string
    // shows exactly that one; `true` (legacy) defaults to weapon_sword.
    var weaponMesh = null;
    if (g.weapon === false) {
      weaponMesh = null;
    } else if (g.weapon === true) {
      weaponMesh = "weapon_sword";
    } else if (typeof g.weapon === "string" && GEAR_MESHES.indexOf(g.weapon) >= 0) {
      weaponMesh = g.weapon;
    }
    root.traverse(function (o) {
      if (GEAR_MESHES.indexOf(o.name) >= 0) {
        if (o.name === "wp_spear" && typeof window !== "undefined" && window.THREE) {
          o.scale.set(0.72, 0.72, 0.72);
        }
        if (o.name === "shield_round") {
          o.visible = g.shield !== false;
          return;
        }
        o.visible = (weaponMesh !== null) ? (o.name === weaponMesh) : false;
      }
    });
  }

  function makeHero(heroDef, opts) {
    var T = three();
    var o = opts || {};
    var MR = RPG.Render3D.ModelRegistry;
    if (!MR || typeof MR.load !== "function") {
      return Promise.reject(new Error("Render3D.Units.makeHero needs Render3D.ModelRegistry"));
    }
    var model = o.model || "hero_rig";
    return MR.load(model).then(function (gltf) {
      var root = cloneRig(gltf.root);
      var def = heroDef || {};
      var tint = heroTint(def.palette);
      applyTint(root, tint, o);
      pickIdentity(root, o.identity || "id_hair_short");
      setGear(root, o.gear);
      var mixer = new T.AnimationMixer(root);
      var actions = {};
      (gltf.animations || []).forEach(function (clip) {
        actions[clip.name] = mixer.clipAction(clip);
      });
      var active = null;
      var activeName = "";
      // Walk ticket — cross-fade durations (seconds) between clips: combat
      // clips stay snappy, idle-variation crossfades are gentle, and the
      // idle <-> walk / gathering switches blend over 0.15 s.
      function crossFadeFor(from, to) {
        if (to === "attack" || to === "hit") return 0.06;   // hits start snappy
        if (from === "attack" || from === "hit") return 0.08; // recover smoothly
        if (from === "cast" || to === "cast") return 0.1;
        if (/^idle_/.test(from) || /^idle_/.test(to)) return 0.22; // idle fidgets
        // Ticket 53 — idle <-> walk / gathering blend a touch softer (0.18 s) so a
        // single step's arm swing reads as a gentle bob, never a hard pop.
        return 0.18;
      }
      function configureAction(a, name, playOpts) {
        a.reset();
        a.setLoop(LOOP_CLIPS[name] ? T.LoopRepeat : T.LoopOnce, Infinity);
        a.clampWhenFinished = !LOOP_CLIPS[name];
        // Ticket 53 — a bare `walk` ENTRY warms up at the near-rest keyframe instead
        // of the extreme frame-0 pose (no hand/arm flick on a single short step).
        a.time = (playOpts && playOpts.at !== undefined ? playOpts.at : 0);
      }
      function play(name, playOpts) {
        var a = actions[name];
        if (!a) return null;
        if (active === a) {
          // same clip: an explicit `at` retimes it; a deliberate re-trigger
          // (non-looping combat clips) restarts it from the beginning.
          if (playOpts && playOpts.at !== undefined || !LOOP_CLIPS[name]) {
            configureAction(a, name, playOpts);
            a.play();
            mixer.update(0);
          }
          return a;
        }
        if (active) {
          // smooth cross-fade: the outgoing action fades out while the
          // incoming action fades in — no hard frame-0 snap (Walk ticket)
          var d = crossFadeFor(activeName, name);
          configureAction(a, name, playOpts);
          a.crossFadeFrom(active, d);
          a.play();
          active = a;
          activeName = name;
          mixer.update(0);
          return a;
        }
        configureAction(a, name, playOpts);
        a.play();
        active = a;
        activeName = name;
        mixer.update(0);
        return a;
      }
      return {
        id: def.id || o.id || "",
        root: root,
        mixer: mixer,
        actions: actions,
        tint: tint,
        play: play,
        update: function (dt) { mixer.update(dt); }
      };
    });
  }

  RPG.Render3D.Units = {
    SLOTS: SLOTS,
    IDENTITY_PIECES: IDENTITY_PIECES,
    GEAR_MESHES: GEAR_MESHES,
    CLIPS: CLIPS,
    LOOP_CLIPS: LOOP_CLIPS,
    heroTint: heroTint,
    cloneRig: cloneRig,
    applyTint: applyTint,
    pickIdentity: pickIdentity,
    setGear: setGear,
    makeHero: makeHero
  };
})((window.RPG = window.RPG || {}));
