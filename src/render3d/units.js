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
  //  - makeHero(heroDef, { identity, gear, model, equipment, materialFor, castShadow })
  //      Promise<{ id, root, mixer, actions, tint, play(name, { at }),
  //      update(dt) }> — `model` mounts body_a/body_b (T0185/T0188, falling
  //      back to hero_rig) and `equipment` drives the eq_* armor toggles.
  //      `play` starts one of the 8 smooth clips (idle · walk ·
  //      attack · cast · hit · chop · mine · fish); idle / walk / gathering
  //      clips loop, attack / cast / hit hold on their last key. Clip switches
  //      cross-fade instead of hard-stopping.
  // =========================================================================

  var SLOTS = ["skin", "hair", "cloak", "armor", "accent", "blade", "grip", "guard", "shield"];
  var IDENTITY_PIECES = ["id_hood", "id_helm", "id_horned", "id_hair_short", "id_hair_long", "id_circlet"];
  var GEAR_MESHES = ["weapon_sword", "wp_staff", "wp_greatsword", "wp_dagger", "wp_spear", "wp_bow", "shield_round"];
  GEAR_MESHES.push("wick_cleaver", "gate_ditch_heater_shield", "ashbound_ledger_blade", "censer_mace", "veil_shearer", "crowned_spire_staff", "canopy_snare_spear", "rime_reaver_halberd", "blight_yew_recurve", "oath_breakers_rapier", "wraithwing_recurve");
  // T0193: "jog" rides the Quaternius Jog_Fwd_Loop (shift-held gait); aliased to walk
  // for rigs that ship no jog clip (see CLIP_ALIAS below).
  var CLIPS = ["idle", "walk", "jog", "attack", "cast", "hit", "chop", "mine", "fish", "downed", "dodge", "parry", "skill_woodcut", "skill_mine", "skill_forage", "skill_fish", "skill_craft", "idle_lantern"];
  var LOOP_CLIPS = { idle: true, walk: true, jog: true, chop: true, mine: true, fish: true, downed: false, dodge: true, parry: true, skill_woodcut: true, skill_mine: true, skill_forage: true, skill_fish: true, skill_craft: true, idle_lantern: true };
  // Missing-clip alias (T0175): body_a_rigged ships parry (no dodge), and the
  // life-skill clips (skill_woodcut / skill_mine / skill_forage / skill_fish /
  // skill_craft) only arrive with their gather counterparts — map them so
  // play() never silently returns null.
  var CLIP_ALIAS = { dodge: "parry", jog: "walk", skill_woodcut: "chop", skill_mine: "mine", skill_forage: "chop", skill_fish: "fish", skill_craft: "chop", idle_lantern: "idle" };
  // T0077 — the char_male/char_female modular bodies (T0115) ship 6 toggleable
  // eq_* armor slot nodes, each carrying an `eq_slot` glTF extra (head · chest ·
  // legs · boots · hands · cloak). They hide by default; only the equipped
  // piece per slot is visible.
  var EQ_SLOTS = ["head", "chest", "legs", "boots", "hands", "cloak"];
  var EQ_NODES = {
    head: "eq_head_helm",
    chest: "eq_chest_plate",
    legs: "eq_legs_greaves",
    boots: "eq_boots_plate",
    hands: "eq_hands_gauntlets",
    cloak: "eq_cloak_cape"
  };
  // T0077 — the equipped `armor` item id -> which eq_* slots light up. Plate reads
  // as the full defensive set, mail/vest drop pieces, the robe swaps the cloak in.
  // An unknown armor id still shows the chest; nothing equipped hides every eq_*.
  var ARMOR_EQ = {
    knights_plate: ["head", "chest", "legs", "boots", "hands"],
    glacial_mail: ["chest", "legs", "boots", "hands"],
    ranger_vest: ["chest", "legs", "boots"],
    crimson_robe: ["chest", "cloak"]
  };
  // F0036 Phase 2 mounting note: the new armor_plate_* GLBs (helm / chest /
  // gauntlets / greaves) seat on the eq_* slot nodes via the map below in
  // armorEquipment(). Tint for runtime Bronze/Iron/Steel tiers multiplies
  // MeshStandardMaterial.color via applyTint (heroTint armor slot) — no
  // baked tier variants. Socket attach (rig/armature binding) + DEV LOD
  // toggle stay Dev 1 scope.
  var PIECE_EQ = { helm: "head", chest: "chest", gauntlets: "hands", greaves: "legs" };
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
      dm.frustumCulled = false;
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
        var hex = tint[name.replace(/\.\d+$/, "")] || Pal.COLORS.clay;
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

  // T0077 ---------------------------------------------------------------------
  // eq_* node helpers: a node is an equipment piece when its name starts with
  // `eq_` (slot = the segment between the underscores) or it carries the glTF
  // `eq_slot` extra the char_kit export bakes in.
  function eqSlotOf(node) {
    if (node.userData && node.userData.eq_slot) return node.userData.eq_slot;
    var m = /^eq_([a-z]+)_/.exec(node.name || "");
    return m ? m[1] : null;
  }
  function isEqNode(node) {
    return /^eq_/.test(node.name || "") || !!(node.userData && node.userData.eq_slot);
  }
  function emptyEquipment() {
    var eq = {};
    for (var i = 0; i < EQ_SLOTS.length; i++) eq[EQ_SLOTS[i]] = false;
    return eq;
  }
  // The equipped armor item id -> the eq_* visibility map (see ARMOR_EQ).
  // T0082 wiring (2026-12-28): a piece carrying `armorClass` + `tier` (T0081
  // metadata) resolves the EXACT tier node per slot — `eqModel.<slot>` when
  // the piece names it, else the `eq_<slot>_<class>_t<n>` convention (the
  // char pair's 54 tier variants). The legacy ids keep the base-name map
  // (they predate the metadata) and an unknown armor still reads on the chest;
  // `true` would stack the 9 tier variants of a slot, so every value is a
  // mesh-name string.
  function armorEquipment(gearId) {
    var eq = emptyEquipment();
    var def = (RPG.Data && RPG.Data.GEAR && RPG.Data.GEAR[gearId]) || null;
    if (def && def.armorClass && def.tier) {
      var tier = Math.max(1, Math.min(3, Math.floor(Number(def.tier) || 1)));
      var cls = String(def.armorClass);
      var slots = [];
      if (def.eqModel) slots = Object.keys(def.eqModel);
      else if (def.eqSlot) slots = [def.eqSlot];
      var lit = 0;
      for (var t = 0; t < slots.length; t++) {
        var s = slots[t];
        if (EQ_SLOTS.indexOf(s) === -1) continue;
        eq[s] = (def.eqModel && def.eqModel[s]) || ("eq_" + s + "_" + cls + "_t" + tier);
        lit++;
      }
      if (lit === 0) eq.chest = "eq_chest_" + cls + "_t" + tier; // a class piece with no slot named
      return eq;
    }
    var legacy = ARMOR_EQ[gearId];
    if (legacy) {
      for (var i = 0; i < legacy.length; i++) eq[legacy[i]] = EQ_NODES[legacy[i]];
    } else if (gearId && PIECE_EQ[gearId]) {
      eq[PIECE_EQ[gearId]] = EQ_NODES[PIECE_EQ[gearId]];
    } else if (gearId) {
      eq.chest = EQ_NODES.chest; // an unknown armor piece at least reads on the chest
    }
    return eq;
  }
  // Hides every eq_* node by default and shows only the active piece per slot:
  // `true` shows the slot's piece; a mesh-name string (future T0082 tier
  // variants) shows exactly that mesh.
  function setEquipment(root, equipment) {
    var eq = equipment || emptyEquipment();
    root.traverse(function (o) {
      if (!isEqNode(o)) return;
      var v = eq[eqSlotOf(o)];
      o.visible = v === true || (typeof v === "string" && v === o.name);
    });
  }
  // T0077 / T0175 — which modular body a hero rides: heroes.js baseBody "b"
  // (female) -> body_b; "a" / default -> char_male. body_a_rigged stays
  // parked until its retargeted animation clips pass the pose sanity check
  // T0178 — DEV starter-set expansion: when devStarterGear is on and the
  // equipped piece is a plate tier (plate_t1/2/3_*), this returns a map that
  // lights ALL six body nodes (head/chest/legs/boots/hands/cloak) of the tier,
  // so the DEV random starter gear reads as a complete matching set in 3D.
  function armorSetEquipment(gearId) {
    var eq = emptyEquipment();
    var def = (RPG.Data && RPG.Data.GEAR && RPG.Data.GEAR[gearId]) || null;
    if (!def || !def.armorClass || !def.tier) return armorEquipment(gearId);
    var tier = Math.max(1, Math.min(3, Math.floor(Number(def.tier) || 1)));
    var cls = String(def.armorClass);
    for (var i = 0; i < EQ_SLOTS.length; i++) {
      var s = EQ_SLOTS[i];
      eq[s] = "eq_" + s + "_" + cls + "_t" + tier;
    }
    return eq;
  }
  // (hotfix: its inverted rig was breaking every hero and NPC on screen).
  // Created avatars carry their template's baseBody on the visual palette.
  function modelFor(def, palette) {
    var body = (def && def.baseBody) || (palette && palette.baseBody);
    if (!body) return "char_male";          // preserve null/undefined default
    if (body === "a") return "body_a";   // Quaternius CC0 male hero (T0185)
    if (body === "b") return "body_b";   // Quaternius CC0 female hero (T0188)
    return "char_male";
  }

  // T0170/T0175: some Mixamo-retargeted body_a_rigged clips bake root motion in
  // centimetres (idle hip.position.y ~76, walk z ~131). Playing idle would launch
  // the whole skinned rig out of frame, so drop any .position track whose values
  // exceed a sane character height. Rotations + the rest hip offset stay intact.
  var ROOT_POS_LIMIT = 5;
  function hasBadRootPos(clip) {
    var tracks = (clip && clip.tracks) || [];
    for (var i = 0; i < tracks.length; i++) {
      var t = tracks[i];
      if (!/\.position$/.test(t.name) || !t.values) continue;
      for (var j = 0; j < t.values.length; j++) {
        if (Math.abs(t.values[j]) > ROOT_POS_LIMIT) return true;
      }
    }
    return false;
  }
  function sanitizeClip(clip) {
    if (!clip || !hasBadRootPos(clip) || typeof clip.clone !== "function") return clip;
    var out = clip.clone();
    out.tracks = (out.tracks || []).filter(function (t) {
      if (!/\.position$/.test(t.name) || !t.values) return true;
      for (var k = 0; k < t.values.length; k++) {
        if (Math.abs(t.values[k]) > ROOT_POS_LIMIT) return false;
      }
      return true;
    });
    return out;
  }

  function makeHero(heroDef, opts) {
    var T = three();
    var o = opts || {};
    var MR = RPG.Render3D.ModelRegistry;
    if (!MR || typeof MR.load !== "function") {
      return Promise.reject(new Error("Render3D.Units.makeHero needs Render3D.ModelRegistry"));
    }
    var model = o.model || "hero_rig";
    // T0077 — a char_male/char_female that fails to load falls back to the
    // shipped hero_rig placeholder (the PNG cutout only if even hero_rig is gone).
    var loadPromise = MR.load(model);
    if (model !== "hero_rig") {
      loadPromise = loadPromise.catch(function () { return MR.load("hero_rig"); });
    }
    return loadPromise.then(function (gltf) {
      var root = cloneRig(gltf.root);
      var Mat = RPG.Render3D.Materials;
      var def = heroDef || {};
      var tint = heroTint(def.palette);
      // T0214: ground the CC0 hero skin tone — darker albedo + roughness 0.75
      // so the pale Quaternius skin does not blow out against overcast lighting.
      var isCC0 = (o.model === "body_a" || o.model === "body_b");
      var skinHex = tint.skin;
      var groundHex = RPG.Render3D.Palette.shade(skinHex, -0.30);
      var tintOpts = { castShadow: o.castShadow, receiveShadow: o.receiveShadow };
      if (!o.materialFor && isCC0) {
        var defaultMake = function (hex) { return Mat.makeToonMaterial({ color: hex }); };
        tintOpts.materialFor = function (hex) {
          var mat = defaultMake(hex);
          if (hex === skinHex) {
            mat.color.set(groundHex);
            if (typeof mat.roughness === "number") mat.roughness = 0.75;
          }
          return mat;
        };
      }
      applyTint(root, tint, tintOpts);
      // T0197: mount the NPC outfit overlay (outfit_peasant / outfit_ranger /
      // outfit_plate) onto the hero rig's skeleton, fading to bare body if
      // the outfit fails to load — never reject. The outfit meshes share the
      // same skeleton names as body_a / body_b, so each skinned mesh is
      // rebound to the hero's skeleton and follows the same mixer.
      // Disabled until outfit_*.glb rest-pose scale/axes match body_a/body_b (100x explosion).
      if (false && o.outfit) {
        MR.load(o.outfit).then(function (outfitGltf) {
          var outfitRoot = outfitGltf.root || outfitGltf.scene || outfitGltf;
          var boneByName = {};
          root.traverse(function (node) {
            if (node.isBone && node.name) boneByName[node.name] = node;
          });
          outfitRoot.traverse(function (om) {
            if (!om.isSkinnedMesh || !om.skeleton) return;
            var remapped = [];
            for (var bi = 0; bi < om.skeleton.bones.length; bi++) {
              var b = om.skeleton.bones[bi];
              var match = b && boneByName[b.name];
              if (!match) return; // skip safely if any bone doesn't match by name
              remapped.push(match);
            }
            var cloned = om.clone();
            var SkeletonCtor = om.skeleton.constructor;
            cloned.bind(new SkeletonCtor(remapped, om.skeleton.boneInverses), om.bindMatrix);
            cloned.castShadow = !!o.castShadow;
            cloned.receiveShadow = !!o.receiveShadow;
            root.add(cloned);
          });
        }).catch(function () { /* outfit unavailable — bare body */ });
      }
      pickIdentity(root, o.identity || "id_hair_short");
      setGear(root, o.gear);
      setEquipment(root, o.equipment); // T0077: eq_* hidden unless equipped
      var mixer = new T.AnimationMixer(root);
      var actions = {};
      (gltf.animations || []).forEach(function (clip) {
        actions[clip.name] = mixer.clipAction(sanitizeClip(clip));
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
        // B0032: match animation playback pace to grounded walk/jog movement
        a.setEffectiveTimeScale(name === "walk" ? 0.9 : (name === "jog" ? 1.05 : 1.0));
        a.setEffectiveWeight(1);
      }
      function play(name, playOpts) {
        var a = actions[name];
        // T0175: body_a_rigged ships parry (no dodge); life-skill clips only arrive
        // as gather counterparts — map them via CLIP_ALIAS so play() never silently
        // returns null.
        var alias = CLIP_ALIAS[name];
        if (!a && alias !== undefined) {
          a = actions[alias];
        }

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
    EQ_SLOTS: EQ_SLOTS,
    EQ_NODES: EQ_NODES,
    ARMOR_EQ: ARMOR_EQ,
    heroTint: heroTint,
    cloneRig: cloneRig,
    applyTint: applyTint,
    pickIdentity: pickIdentity,
    setGear: setGear,
    // T0077 — char_male/char_female mounting + eq_* armor toggles
    isEqNode: isEqNode,
    eqSlotOf: eqSlotOf,
    emptyEquipment: emptyEquipment,
    armorEquipment: armorEquipment,
    setEquipment: setEquipment,
    modelFor: modelFor,
    makeHero: makeHero,
    armorSetEquipment: armorSetEquipment
  };
})((window.RPG = window.RPG || {}));
