(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // RENDER3D · WORLD RENDERER (E35-L4 layer B, D121 · D130 · D142 · D158 ·
  // D159 · D161 · D166) — the 3D world screen behind the world canvas.
  //
  // `TileWorld3DRenderer` EXTENDS `RPG.Render.TileWorldBaseRenderer` (T0129) — the
  // same drop-in contract battle3d.js has: the 3D pass draws first, is blitted
  // 1:1 over the logical 960 x 460 stage, and the Base then paints every 2D
  // overlay that stays (tap / breadcrumb ring, toasts, weather, dialogue, the
  // battle transition). The 2D ground atlas, water shimmer, props, drawables
  // and light pools are NOT painted — the 3D scene owns them.
  //
  //  - ready           true once THREE + the render3d modules + a WebGL context
  //                    are there. When `ready` is false EVERY override delegates
  //                    to Base (D130: no in-game 2D/3D switch; the fallback is
  //                    picked once at boot) — never a black screen.
  //  - the stage       1920 x 920 (D142 / D145 GL_SCALE 2): the ink ring stays
  //                    one LOGICAL px through `createOutlinePass({ sampleScale })`,
  //                    and the D159 tilt-shift blurs only the top / bottom 12 %.
  //  - the scene       `SceneWorld.build(map)` -> `World3D.buildScene(desc, …)`
  //                    (the D161 stepped ground, the gate / node / chest cutouts,
  //                    the light pools). `hero: false`: the rigs are spawned by
  //                    this renderer's own actor layer so the party can walk.
  //  - the actors      one THREE.Group added to the built scene: the lead hero
  //                    (+ the village caterpillar followers) as `Units.makeHero`
  //                    rigs at the D136 / D137 world scale x1.3, NPCs as the
  //                    procedural canvas cutout, monsters / the companion as the
  //                    D215 placeholder shape / `mon_*` mesh when one exists,
  //                    else the packed PNG cutout (D129 / D139) — E76 Part A —
  //                    + blob shadow (D138). Every actor carries a blob shadow
  //                    and the boss (and the phantom companion) its own pool.
  //  - the lens        `World3D.lens()` (D253 / E79: pitch 40 · distance 32 ·
  //                    fov 30 · yaw 0 straight on — was pitch 45 · distance 26),
  //                    the target follows the lead hero AHEAD (1.5 u) north so the
  //                    land pulls past the frame and the leader sits lower-centre,
  //                    and the soft ocean-edge clamp holds the frame near the
  //                    shore (`World3D.softClampTarget`). Never an orbit (D141).
  //  - hit-testing     `getTileAtPoint(cx, cy, world)` unprojects through the
  //                    same lens + map centring (`Projection.unprojectGround`),
  //                    so tap-to-walk lands on the tile the player tapped. While
  //                    the 2D fallback is on screen it delegates to Base.
  //  - rebuilds        on map / instance / opened-chest changes the scene is
  //                    rebuilt (async); the frames in between show the 2D pass.
  //
  // Headless-safe: THREE is only touched INSIDE the functions, so Node can
  // require this file (smoke-test) without a browser.
  // =========================================================================

  var Base = RPG.Render.TileWorldBaseRenderer;

  // -------------------------------------------------------------------------
  // E69 "Grounded Stone" (D221-D227) — THE ONE POLISH SWITCH.
  // false = the shipped D161 look. Signed off on the D89 style sheet
  // `docs/samples/e69-world-polish.html` (2026-12-18) and flipped ON in
  // v0.8.14-alpha.001: the merged water mesh + shader, the merged sea apron, the
  // Blender bridge spans, the cool ambient, the 4-band fog, the luma-split grade
  // and the pixel-snapped camera all come on together.
  // -------------------------------------------------------------------------
  var WORLD_POLISH = true;

  var GL_SCALE = 2;                          // D142 / D145: the 2x style-sheet default (1920 x 920)
  var GL_SCALE_MAX = 3;                      // D210: the ceiling = CanvasScale.MAX_SCALE
  var SHADOW_MAP = 2048;                     // T0198: bump from 1024 (T0104 frame-time freeze) to 2048 soft shadows
  var TARGET_LIFT = 0.4;                     // the locked worldDiorama target height

  // the rigs stand 1.55 u (D136) at world scale x1.3; the PNG actors are sized
  // in world units so they read a touch smaller than the lead hero
  var SIZE = Object.freeze({
    npc: 1.55,
    monster: 1.4,
    boss: 2.35,
    companion: 1.05
  });
  // Ticket 54 — the shared hero_rig body as the 3D NPC (the dedicated npc_*.js
  // silhouette meshes are the queued Blender follow-up): each NPC gets its own
  // identity piece off the palette so Sera, Virgil, Cassia & co read apart.
  var NPC_IDENTITY = Object.freeze({
    npc_merchant: "id_circlet", npc_virgil: "id_hood", npc_cassia: "id_hood",
    npc_scout: "id_hood", npc_ranger: "id_hood",
    npc_smith: "id_hair_long", npc_paracels: "id_hair_long"
  });
  var NPC_BODY = Object.freeze({
    npc_selina: "body_b", npc_merchant: "body_a", npc_cassia: "body_b", npc_paracels: "body_b",
    npc_virgil: "body_a", npc_scout: "body_a", npc_ranger: "body_a", npc_smith: "body_a"
  });
  var NPC_OUTFIT = Object.freeze({
    npc_selina: "outfit_peasant", npc_merchant: "outfit_peasant", npc_cassia: "outfit_peasant", npc_paracels: "outfit_peasant",
    npc_virgil: "outfit_ranger", npc_scout: "outfit_ranger", npc_ranger: "outfit_ranger", npc_smith: "outfit_ranger"
  });
  var NPC_IDLE = Object.freeze({
    npc_selina: "idle_lantern", npc_cassia: "idle_lantern",
    npc_merchant: "idle", npc_virgil: "idle", npc_scout: "idle", npc_ranger: "idle",
    npc_smith: "idle", npc_paracels: "idle"
  });
  var NPC_GEAR = Object.freeze({
    npc_virgil: { weapon: "wp_spear", shield: "shield_round" },
    npc_scout: { weapon: "wp_spear", shield: "shield_round" },
    npc_ranger: { weapon: "wp_spear", shield: "shield_round" },
    npc_selina: { weapon: false, shield: false },
    npc_merchant: { weapon: false, shield: false },
    npc_cassia: { weapon: false, shield: false },
    npc_paracels: { weapon: false, shield: false },
    npc_smith: { weapon: false, shield: false }
  });
  // T0077 — which NPCs ride the female body (everyone else char_male).
  var NPC_FEMALE = Object.freeze({
    npc_selina: true, npc_merchant: true, npc_cassia: true, npc_paracels: true
  });
  var NPC_SCALE = 1.15;                         // a touch smaller than the 1.3 party
  var BOSS_KEY = "enemy_sinistral";
  // Walk ticket (restored by Ticket 44 — File 45 / the dev2-media merge fallout):
  // node glyph -> the gathering clip the lead hero plays at the node.
  var GATHER_CLIP = Object.freeze({ O: "chop", C: "mine", X: "mine", F: "fish" });
  // the 2D pass's crimson boss pool (worldCanvas.js:1028): 98 px at ts 32 -> 3.06 u
  var BOSS_LIGHT = Object.freeze({ radius: 3.06, color: [220, 50, 50], intensity: 0.32 });
  // the 2D companion's violet halo (worldCanvas.js:2056)
  var COMPANION_LIGHT = Object.freeze({ radius: 0.85, color: [167, 139, 250], intensity: 0.22 });

  // D218 — the landmark icon: the shipped 2D PNG as a small, always-visible,
  // gently bobbing icon ABOVE the name plate (logical px — crisp pixel art, not
  // palette-quantised, never touched by the D159 tilt-shift: it is a 2D overlay)
  var GATE_ICON = Object.freeze({ width: 28, gap: 4, bob: 3, period: 2.4 });

  // facing -> rig rotation.y: the rig faces +Z (battle3d's atan2(dx, dz) rule)
  var FACE_ROT = Object.freeze({ down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 });

  // D210 ("crisp frame"): the 3D pass renders at the stage's REAL backing-store
  // scale (the canvas's own _stageScale, set by CanvasScale.apply) instead of a fixed
  // 2x — so the blit lands 1 : 1 on the device pixels on a big screen. 1 .. 3.
  function glScaleFor(canvas) {
    var cs = RPG.Render.CanvasScale;
    var s = (canvas && typeof canvas._stageScale === "number") ? canvas._stageScale :
      (cs && typeof cs.getScale === "function" ? cs.getScale() : 1);
    if (typeof s !== "number" || !isFinite(s) || s < 1) s = 1;
    return Math.max(1, Math.min(GL_SCALE_MAX, Math.round(s)));
  }

  // =========================================================================
  // F5 DEV LOOK HELPERS (dev-only, session-only — never saved, never persisted)
  // Driven by the Dev Tools panel (battleUI.js) and the bookmarkable
  // `?cam=westbridge&fog=off&foam=off&steps=false&stamp=1` URL presets (applied
  // on boot in main.js). A normal boot touches nothing: every toggle is ON and
  // every tuned value equals the shipped POLISH block.
  // =========================================================================
  // camera snap presets: the locked default follows the lead hero; the three
  // named snaps park the lens on a fixed tile (overworld coords — clamped into
  // bounds on any other map). Tile centres in continuous tiles: westbridge is
  // the south stone bridge (rows 26-30, cols 26-29), the east causeway is
  // rows 20-22, cols 48-55, the northern ridges sit between the two `^` ranges.
  var DEV_CAMS = Object.freeze({
    default: null,
    westbridge: Object.freeze({ tx: 27.5, ty: 28 }),
    eastcauseway: Object.freeze({ tx: 51.5, ty: 21 }),
    northridges: Object.freeze({ tx: 35.5, ty: 2 })
  });
  var DEV_CAM_ORDER = Object.freeze(["default", "westbridge", "eastcauseway", "northridges"]);
  var DEV_CAM_LABELS = Object.freeze({
    default: "Camera: Locked default",
    westbridge: "Camera: West bridge (2x2)",
    eastcauseway: "Camera: East causeway",
    northridges: "Camera: Northern ridges"
  });
  // the shipped values — the starting point of every tune slider (the copy
  // JSON compares against these: all equal = the shipped look, no overrides)
  var DEV_TUNE_DEFAULTS = Object.freeze({
    fogEdges: Object.freeze([32, 38, 44, 50]),
    fogAmt: Object.freeze([0.08, 0.16, 0.28, 0.42]),
    fogDither: 2.5,
    foamDither: 0,
    shadowBias: -0.0008
  });
  // read the live POLISH block when world3d.js is loaded (index.html order),
  // constants otherwise — the dev defaults can never drift from the look
  function devDefaults() {
    var R3 = RPG.Render3D || {};
    var W3 = R3.World3D, P = (W3 && W3.POLISH) || {}, f = P.fog || {};
    return {
      fogEdges: (f.edges && f.edges.length === 4 ? f.edges : DEV_TUNE_DEFAULTS.fogEdges).slice(),
      fogAmt: (f.amt && f.amt.length === 4 ? f.amt : DEV_TUNE_DEFAULTS.fogAmt).slice(),
      fogDither: typeof f.dither === "number" ? f.dither : DEV_TUNE_DEFAULTS.fogDither,
      foamDither: typeof P.foamDither === "number" ? P.foamDither : DEV_TUNE_DEFAULTS.foamDither,
      shadowBias: DEV_TUNE_DEFAULTS.shadowBias
    };
  }
  function devStateDefault() {
    var d = devDefaults();
    return {
      cam: "default", fog: true, foam: true, steps: true, stamp: false,
      fogEdges: d.fogEdges, fogAmt: d.fogAmt, fogDither: d.fogDither,
      foamDither: d.foamDither, shadowBias: d.shadowBias
    };
  }
  function devOnOff(v) {
    if (v === undefined || v === null) return null;
    var s = String(v).toLowerCase();
    if (s === "off" || s === "0" || s === "false" || s === "no") return false;
    if (s === "on" || s === "1" || s === "true" || s === "yes") return true;
    return null;
  }
  function devList(v, len) {
    if (typeof v !== "string") return null;
    var parts = v.split(",");
    if (parts.length !== len) return null;
    var out = [];
    for (var i = 0; i < len; i++) {
      var n = parseFloat(parts[i]);
      if (!isFinite(n)) return null;
      out.push(n);
    }
    return out;
  }
  function devCamName(v) {
    if (typeof v !== "string") return "";
    var key = v.replace(/[-_\s]+/g, "").toLowerCase();
    for (var k in DEV_CAMS) {
      if (k.toLowerCase() === key) return k;
    }
    return "";
  }
  // `?cam=westbridge&fog=off&foam=off&steps=false&stamp=1` (+ the numeric tune
  // params `fogEdges=32,38,44,50` · `fogAmt=…` · `fogDither=…` ·
  // `foamDither=…` · `shadowBias=…`) -> the dev-state keys the URL sets;
  // unknown or malformed params are ignored (never a throw).
  function parseDevQuery(search) {
    var out = {};
    if (typeof search !== "string" || !search) return out;
    var q = search.charAt(0) === "?" ? search.slice(1) : search;
    var pairs = q.split("&");
    for (var i = 0; i < pairs.length; i++) {
      if (!pairs[i]) continue;
      var eq = pairs[i].indexOf("=");
      var key = eq < 0 ? pairs[i] : pairs[i].slice(0, eq);
      var val = eq < 0 ? "" : pairs[i].slice(eq + 1);
      try {
        key = decodeURIComponent(key);
        val = decodeURIComponent(val.replace(/\+/g, " "));
      } catch (e) { /* keep the raw text */ }
      var k = key.toLowerCase();
      if (k === "cam") {
        var cam = devCamName(val);
        if (cam) out.cam = cam;
      } else if (k === "fog" || k === "foam" || k === "steps" || k === "stamp") {
        var b = devOnOff(val);
        if (b !== null) out[k] = b;
      } else if (k === "fogedges" || k === "fogamt") {
        var list = devList(val, 4);
        if (list) out[k === "fogedges" ? "fogEdges" : "fogAmt"] = list;
      } else if (k === "fogdither" || k === "foamdither" || k === "shadowbias") {
        var n = parseFloat(val);
        if (isFinite(n)) {
          out[k === "fogdither" ? "fogDither" : (k === "foamdither" ? "foamDither" : "shadowBias")] = n;
        }
      }
    }
    return out;
  }
  function devFmt(n, digits) {
    var v = Number(n);
    if (!isFinite(v)) return String(n);
    var s = v.toFixed(digits);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    return s;
  }
  // true while any dev look helper differs from the shipped look (the corner
  // status stamp shows only then — or while the Dev Tools panel is open)
  function devActive(dev) {
    if (!dev) return false;
    var d = devDefaults();
    if ((dev.cam || "default") !== "default") return true;
    if (dev.fog === false || dev.foam === false || dev.steps === false || dev.stamp) return true;
    for (var i = 0; i < 4; i++) {
      if (Math.abs(dev.fogEdges[i] - d.fogEdges[i]) > 1e-9) return true;
      if (Math.abs(dev.fogAmt[i] - d.fogAmt[i]) > 1e-9) return true;
    }
    if (Math.abs(dev.fogDither - d.fogDither) > 1e-9) return true;
    if (Math.abs(dev.foamDither - d.foamDither) > 1e-9) return true;
    if (Math.abs(dev.shadowBias - d.shadowBias) > 1e-9) return true;
    return false;
  }
  // the Copy JSON payload (paste it back in chat to bake the tuned numbers)
  function devJsonOf(dev) {
    var s = dev || devStateDefault();
    return {
      cam: s.cam || "default",
      fog: s.fog !== false,
      foam: s.foam !== false,
      steps: s.steps !== false,
      tune: {
        fogEdges: (s.fogEdges || []).slice(),
        fogAmt: (s.fogAmt || []).slice(),
        fogDither: s.fogDither,
        foamDither: s.foamDither,
        shadowBias: s.shadowBias
      }
    };
  }
  // the one-line corner stamp: the active dev states + the perf counters of the
  // last frame (triangles / draw calls, scene + ink pass summed)
  function devSummary(dev, stats) {
    var s = dev || devStateDefault();
    var p = stats || {};
    return "cam " + (s.cam || "default") +
      " · fog " + (s.fog === false ? "off" : "on") +
      " · foamDither " + devFmt(s.foamDither, 3) +
      " · steps " + (s.steps === false ? "off" : "on") +
      " · bias " + devFmt(s.shadowBias, 4) +
      " · " + Math.round(p.tris || 0) + " tris" +
      " · " + Math.round(p.calls || 0) + " calls";
  }

  // --- pure helpers (exported through layout for the smoke block) -----------
  // world px -> the 3D unit grid (1 tile = 1 unit, centred on the origin, the
  // same mapping SceneWorld / Projection.tileCenter use)
  function unitPos(wx, wy, ts, cols, rows) {
    return {
      x: wx / ts - 0.5 - (cols - 1) * 0.5,
      z: wy / ts - 0.5 - (rows - 1) * 0.5
    };
  }
  // the unit-grid point -> its tile (the exact inverse of unitPos on a centre)
  function unitTile(x, z, cols, rows) {
    return { tx: Math.floor(x + cols * 0.5), ty: Math.floor(z + rows * 0.5) };
  }
  function facingRot(facing) {
    return FACE_ROT[facing] === undefined ? 0 : FACE_ROT[facing];
  }
  function levelAt(desc, tx, ty) {
    if (!desc || !desc.tiles) return 0;
    var t = desc.tiles[ty * desc.cols + tx];
    return t ? t.height : 0;
  }
  function clonePreset(p) {
    var o = {};
    for (var k in p) o[k] = p[k];
    o.target = (p.target || [0, 0, 0]).slice();
    return o;
  }
  // the prop pictures the scene asks for (name -> PNG url); the D156 store
  // resolves the embedded data first, the plain PNG otherwise
  function propPictures(desc) {
    var map = {};
    ((desc && desc.props) || []).forEach(function (p) {
      if (p.texture && p.url) map[p.texture] = p.url;
    });
    return map;
  }
  // the scene identity: a new map, a new instance or an opened chest rebuilds it
  function mapKeyFor(world) {
    var m = world.currentMap || {};
    var opened = (world.openedChestsByInstance && world.currentInstanceId &&
      world.openedChestsByInstance[world.currentInstanceId]) || null;
    return [m.id || "", world.areaType || "", world.currentInstanceId || "",
      opened ? Object.keys(opened).sort().join(",") : ""].join("|");
  }
  function openedChestsFor(world) {
    return (world.openedChestsByInstance && world.currentInstanceId &&
      world.openedChestsByInstance[world.currentInstanceId]) || {};
  }
  // dispose only the meshes this renderer made (rig geometry is shared)
  function disposeOwned(node) {
    if (!node || !node.traverse) return;
    node.traverse(function (o) {
      if (!o.userData || !o.userData.own) return;
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var list = Array.isArray(o.material) ? o.material : [o.material];
        list.forEach(function (m) { if (m && m.dispose) m.dispose(); });
      }
    });
  }
  // dispose the whole built scene (the ground boxes + props + pools it made).
  // E35-L4 layer B (D140): a cloned Blender prop mesh carries `userData.registry`
  // — its geometry is the ModelRegistry's shared buffer, so it stays alive.
  function disposeBuilt(built) {
    if (!built || !built.scene) return;
    built.scene.traverse(function (o) {
      var shared = o.userData && o.userData.registry;
      if (o.geometry && o.geometry.dispose && !shared) o.geometry.dispose();
      if (o.material) {
        var list = Array.isArray(o.material) ? o.material : [o.material];
        list.forEach(function (m) { if (m && m.dispose) m.dispose(); });
      }
    });
  }

  // =========================================================================
  // THE RENDERER
  // =========================================================================
  function World3DRenderer(canvas) {
    Base.call(this, canvas);
    this.ready = false;
    this._player = null;        // { renderer, outline }
    this._gl = null;            // { canvas: 1920 x 920 }
    this._built = null;         // the World3D.buildScene result
    this._desc = null;          // the SceneWorld description it was built from
    this._map = null;
    this._mapKey = "";
    this._pendingKey = "";
    this._failedKey = "";
    this._gen = 0;
    this._actorGroup = null;
    this._actors = {};
    this._hoverPoint = null; // T095: {x, y} logical canvas px from mousemove, cleared on mouseleave
    this._camPreset = null;
    // 2026-12-28 — instance scroll-zoom + middle-mouse pan (per-area camera)
    this._camBaseDist = 0;      // the area's base distance (overworld 50 / instance 34)
    this._zoom = 1;             // zoom factor (1 = base; instances only, up to CAM_ZOOM_MAX)
    this._zoomCur = 1;          // the eased factor applied to the preset each frame
    this._pan = { x: 0, z: 0, tx: 0, tz: 0 }; // live + target drag/edge-peek offset (world units)
    this._edgePan = false;      // middle-mouse click toggle: pointer near a canvas edge peeks
    this._pointerNx = 0;        // normalized pointer x (-1..1) for edge-peek pan
    this._pointerNy = 0;        // normalized pointer y (-1..1) for edge-peek pan
    this._glFar = 0;            // the one shared far plane (camera + ink pass)
    this._3dLive = false;
    this._lastT = 0;
    this._warned = false;
    this._notice = null;        // B0028: the failure the Base notice explains
    this._partyState = null;
    this._bo = null;            // the lens's blob offset (W3.blobOffsetFor)
    this._glScaleNow = 0;       // D210: the scale the GL pass is built at
    this._dev = devStateDefault(); // F5 dev look helpers (session-only; never saved)

    // the 3D pass owns its own lens; while a 3D frame is on screen the Base
    // overlays (tap ring, toasts, name plates) read 3D positions through the
    // patched camera instead of the 2D Camera25D
    var self = this, cam = this.camera, proto = Object.getPrototypeOf(cam);
    this._baseProject = proto.project;
    this._baseUnproject = proto.unprojectGround;
    cam.project = function (wx, wy, wz) {
      return self._3dLive ? self._project3D(wx, wy, wz) : self._baseProject.call(cam, wx, wy, wz);
    };
    cam.unprojectGround = function (cx, cy) {
      return self._3dLive ? self._unproject3D(cx, cy) : self._baseUnproject.call(cam, cx, cy);
    };

    // D129 spirit (same contract as battle3d.js:214): a missing piece never
    // blanks the screen — `ready` stays false and every override delegates Base
    try {
      this._init3D();
    } catch (err) {
      this.ready = false;
      warnOnce(this, err);
    }
  }
  World3DRenderer.prototype = Object.create(Base.prototype);
  World3DRenderer.prototype.constructor = World3DRenderer;

  // --- boot: the GL stage, the outline pass, the warn-once failure path -----
  function warnOnce(self, err) {
    // B0028: always keep the LATEST failure on the renderer so the fallback
    // notice (worldBase.js `render`) can say WHY the 3D pass is not drawing.
    self._notice = err || new Error("the 3D world renderer failed to start");
    if (self._warned) return;
    self._warned = true;
    if (typeof console !== "undefined" && console.warn) {
      console.warn("[world3d] 3D world unavailable, keeping the 2D pass:", err && err.message ? err.message : err);
    }
  }
  World3DRenderer.prototype._init3D = function () {
    var T = typeof window !== "undefined" ? window.THREE : null;
    var R3 = RPG.Render3D;
    var Mat = R3.Materials, Pj = R3.Projection, W3 = R3.World3D, SW = R3.SceneWorld;
    if (!T || !Mat || !Pj || !W3 || !SW || !R3.Billboards || !R3.Units || !R3.ModelRegistry || !R3.TextureStore) {
      throw new Error("world3dRenderer needs window.THREE + the render3d modules");
    }
    var scale = glScaleFor(this.canvas);       // D210: the stage's real backing-store scale
    var width = Pj.STAGE.width * scale, height = Pj.STAGE.height * scale;
    var glCanvas = document.createElement("canvas");
    glCanvas.width = width;
    glCanvas.height = height;
    // T0198: antialias + device-pixel-ratio (capped 2) + PCF soft shadows
    // for the world stage; the outline pass sampleScale still tracks the
    // logical scale (D145) so the ink ring stays one LOGICAL px.
    var dpr = (typeof window !== "undefined" && typeof window.devicePixelRatio === "number")
      ? Math.min(window.devicePixelRatio, 2) : 1;
    var renderer = Mat.createRenderer(glCanvas, {
      width: width, height: height,
      antialias: true,
      pixelRatio: dpr,
      shadowMapType: T.PCFSoftShadowMap
    });
    // T0104: freeze the shadow map — no per-frame auto-updates; refreshed only when actors move
    renderer.shadowMap.autoUpdate = false;
    // the corner status stamp sums ONE frame across the scene + ink (+ tilt) passes
    renderer.info.autoReset = false;
    // one far plane for the camera + the ink pass: size it to the FARTHEST area
    // lens (overworld 50 u) so a pulled-back overworld never clips the far plane
    // and the ink depth linearisation always matches the camera's.
    var farLens = W3.lens(undefined, { distance: Math.max(W3.WORLD_CAM_DIST, W3.INSTANCE_CAM_DIST) });
    this._glFar = W3.farFor(farLens);
    var oo = W3.outlineOptions({ width: width, height: height, far: this._glFar });
    oo.sampleScale = scale;                    // D145: the ink ring stays 1 LOGICAL px
    if (WORLD_POLISH) oo.grade = W3.POLISH.grade;   // E69 (D227): the luma-split grade
    var outline = Mat.createOutlinePass(oo);
    this._gl = { canvas: glCanvas, scale: scale };
    this._player = { renderer: renderer, outline: outline };
    this._glScaleNow = scale;
    this.ready = true;
    this._lastShadowMoved = false;
  };

  // D210: the backing-store scale changed (window resized onto a bigger buffer) —
  // rebuild the render target + the ink pass at the new scale, then the scene once.
  World3DRenderer.prototype._syncGlScale = function () {
    if (!this.ready) return;
    var want = glScaleFor(this.canvas);
    if (!this._glScaleNow || want === this._glScaleNow) return;
    this._reinit3D();
  };

  World3DRenderer.prototype._reinit3D = function () {
    var pl = this._player;
    if (pl) {
      try { if (pl.outline && typeof pl.outline.dispose === "function") pl.outline.dispose(); } catch (e) { /* ignore */ }
      try { if (pl.renderer && typeof pl.renderer.dispose === "function") pl.renderer.dispose(); } catch (e2) { /* ignore */ }
    }
    this._player = null;
    this._gl = null;
    if (this._built) this._disposeBuilt(this._built);
    this._built = null;
    this._desc = null;
    this._map = null;
    this._mapKey = "";
    this._pendingKey = "";
    this._camPreset = null;
    this._actors = {};
    this._actorGroup = null;
    this._gen++;
    try { this._init3D(); } catch (err) { this.ready = false; warnOnce(this, err); }
  };

  // D130: each screen flips to 3D once. The old Dev Tools switches stay as
  // no-ops on this renderer (the Base still answers them for the smoke test).
  World3DRenderer.prototype.setRenderMode = function () { return this; };
  World3DRenderer.prototype.setCameraPitchOverride = function () { return this; };
  World3DRenderer.prototype.getEffectivePitch = function () {
    var W3 = RPG.Render3D.World3D;
    return this.ready && W3 ? W3.PITCH_DEG : Base.prototype.getEffectivePitch.call(this);
  };


  // --- the scene build (async, generation-guarded) --------------------------
  World3DRenderer.prototype._loadTextures = function (desc) {
    var BB = RPG.Render3D.Billboards;
    var T = RPG.Render3D.TextureStore;
    var pics = propPictures(desc), names = Object.keys(pics), out = {};
    // T069: preload every SpriteAssets.SURFACES pack via TextureStore.load before
    // W3.buildScene runs, so the ground materials resolve on the FIRST render.
    var SA = RPG.Render && RPG.Render.SpriteAssets;
    // Gate v2 (0-AH): make sure the three painted medallion packs are registered
    // so the D218 gate icons draw from the TextureStore data: URLs (file:// safe).
    if (SA && typeof SA.preloadGateIcons === "function") SA.preloadGateIcons();
    var surfKeys = SA && SA.SURFACES ? Object.keys(SA.SURFACES).map(function (k) {
      return SA.SURFACES[k].split("/").pop().replace(/\.png$/i, "");
    }) : [];
    var all = names.concat(surfKeys);
    return Promise.all(all.map(function (name) {
      return BB.loadTexture(pics[name] || (T ? T.url(name) : null)).then(function (tex) { out[name] = tex; },
        function () { out[name] = null; });
    })).then(function () { return out; });
  };

  World3DRenderer.prototype._disposeBuilt = function (built) {
    if (!built) return;
    disposeBuilt(built);
  };

  World3DRenderer.prototype._ensureBuilt = function (world, key) {
    if (!this.ready || !world || !world.currentMap) return;
    if (this._built && this._mapKey === key) return;      // already live
    if (this._pendingKey === key) return;                 // build in flight
    if (this._failedKey === key) return;                  // failed once: stay 2D
    this._buildWorld(world, key);
  };

  World3DRenderer.prototype._buildWorld = function (world, key) {
    var Pj = RPG.Render3D.Projection, W3 = RPG.Render3D.World3D;
    var SW = RPG.Render3D.SceneWorld, self = this;
    var m = world.currentMap;
    // E72 batch 2 (D264 ✅, 2026-12-19): `diegetic: true` dresses the overworld desc —
    // the silhouette ridge band, the road caps + worn shoulders, the skyline anchors
    var desc = SW.build(m, { areaType: world.areaType, openedChests: openedChestsFor(world), bridges: WORLD_POLISH, steps: this._dev.steps !== false, diegetic: true });
    var gen = ++this._gen;
    this._pendingKey = key;
    // per-area lens: D253 pitch 40 / fov 30 / yaw 0, distance 50 overworld / 34 instance
    var dist = (world.areaType === "overworld") ? W3.WORLD_CAM_DIST : W3.INSTANCE_CAM_DIST;
    var preset = W3.lens(undefined, { distance: dist });
    // one static key-light rig over the whole map (the shadow box has to hold
    // the furthest corner, so it grows with the map; the style sheet's 2048 map)
    var extent = Math.max(18, Math.max(desc.cols, desc.rows) * 0.5 + 5);
    this._loadTextures(desc).then(function (textures) {
      return W3.buildScene(desc, {
        preset: preset, hero: false, textures: textures, extent: extent,
        shadowMapSize: SHADOW_MAP, width: Pj.STAGE.width, height: Pj.STAGE.height,
        polish: WORLD_POLISH, far: self._glFar
      });
    }).then(function (built) {
      if (gen !== self._gen) { disposeBuilt(built); return; }
      self._disposeBuilt(self._built);
      var T = window.THREE;
      self._built = built;
      self._desc = desc;
      self._map = m;
      self._mapKey = key;
      self._pendingKey = "";
      self._camPreset = clonePreset(built.preset);
      self._camBaseDist = dist;
      self._zoom = 1;
      self._zoomCur = 1;
      self._pan = { x: 0, z: 0, tx: 0, tz: 0 };
      self._edgePan = false;
      self._actors = {};
      self._actorGroup = new T.Group();
      self._actorGroup.name = "Actors";
      built.scene.add(self._actorGroup);
      built.update(0);
      self._applyDevUniforms();   // fog / foam / shadow-bias dev overrides (no-op at defaults)
    }, function (err) {
      if (gen !== self._gen) return;
      self._pendingKey = "";
      self._failedKey = key;
      warnOnce(self, err);
    });
  };


  // --- the lens: the locked worldDiorama preset, target on the lead hero ----
  World3DRenderer.prototype._focusPoint = function (world) {
    var desc = this._desc, m = world.currentMap;
    if (!desc || !m) return { x: 0, y: 0, z: 0 };
    var snap = this._devCamPoint();          // F5 dev camera snap: locks the lens to a tile
    if (snap) return snap;
    var ts = m.tileSize;
    var node = world.getLeader ? world.getLeader() : null;
    if (!node) return { x: 0, y: 0, z: 0 };
    var p = world.stepProgress === undefined ? 1 : world.stepProgress;
    // the leader stands on the CENTRE of its own tile: (tx + 0.5, ty + 0.5) in tile units.
    // The 2D canvas's 0.74 feet anchor is a 2.5D projection trick; in the 3D pass it put
    // every actor 0.24 tile south of the tile it was on (user fix 2026-12-19 "standing on
    // the tile").
    var wx = (node.prevTx + (node.tx - node.prevTx) * p + 0.5) * ts;
    var wy = (node.prevTy + (node.ty - node.prevTy) * p + 0.5) * ts;
    var u = unitPos(wx, wy, ts, desc.cols, desc.rows);
    return { x: u.x, y: levelAt(desc, node.tx, node.ty), z: u.z };
  };

  World3DRenderer.prototype._syncCamera3D = function (world) {
    if (!this._built || !world || !world.currentMap) return;
    var Pj = RPG.Render3D.Projection;
    var W3 = RPG.Render3D.World3D;
    var preset = this._camPreset || (this._camPreset = clonePreset(this._built.preset));
    // ease the live zoom toward the target zoom (instances only)
    this._zoomCur += (this._zoom - this._zoomCur) * 0.2;
    // ease the live pan toward the target pan
    this._pan.x += (this._pan.tx - this._pan.x) * 0.2;
    this._pan.z += (this._pan.tz - this._pan.z) * 0.2;
    // middle-mouse edge peek: offset by the pointer position when enabled
    var pan = { x: 0, z: 0 };
    if (this._edgePan && W3 && typeof W3.edgePanOffset === "function") {
      pan = W3.edgePanOffset(this._pointerNx || 0, this._pointerNy || 0);
    }
    var f = this._focusPoint(world);
    // E79 (D253): the target aims AHEAD (1.5 u) north of the leader — the leader
    // reads lower-centre and the road north opens up
    var tgt = [f.x + this._pan.x + pan.x, f.y + TARGET_LIFT,
      f.z - ((W3 && typeof W3.AHEAD === "number") ? W3.AHEAD : 0) + this._pan.z + pan.z];
    preset.target = tgt;                                  // the clamp measures the frame at this target
    if (W3 && typeof W3.softClampTarget === "function") {
      tgt = W3.softClampTarget(tgt, preset, this._desc);  // E79 (D253): the soft ocean-edge clamp
    }
    if (WORLD_POLISH) tgt = Pj.snapTarget(tgt, preset);   // E69 (D227): whole-pixel steps
    preset.target = tgt;
    // the zoomed lens: the effective distance walks the base distance by the
    // eased zoom factor (zoom 1 = base; up to CAM_ZOOM_MAX pulls in)
    var bs = Pj.basis(preset);
    var t = preset.target;
    var d = (preset.distance || 0) / this._zoomCur;
    var pos = [t[0] + bs.toCam[0] * d, t[1] + bs.toCam[1] * d, t[2] + bs.toCam[2] * d];
    var cam = this._built.camera;
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.lookAt(t[0], t[1], t[2]);
    cam.updateMatrixWorld();
  };

  // zoomBy(delta) — wheel zoom: delta < 0 zooms in (the distance walks down
  // toward INSTANCE_CAM_MIN_DIST), delta > 0 zooms out. Clamped to
  // [1, CAM_ZOOM_MAX].
  World3DRenderer.prototype.zoomBy = function (delta) {
    var W3 = RPG.Render3D.World3D;
    if (!W3 || typeof W3.CAM_ZOOM_MAX !== "number") return this._zoom;
    var next = this._zoom + (delta || 0);
    if (next < 1) next = 1;
    if (next > W3.CAM_ZOOM_MAX) next = W3.CAM_ZOOM_MAX;
    this._zoom = next;
    return this._zoom;
  };
  // panByScreen(dx, dy) — middle-drag pan: the target follows the pointer drag
  // in screen px (scaled to world units).
  World3DRenderer.prototype.panByScreen = function (dx, dy) {
    var s = 0.004; // world units per screen px
    if (typeof dx === "number") this._pan.tx += dx * s;
    if (typeof dy === "number") this._pan.tz += dy * s;
  };
  // toggleEdgePan() — middle-mouse click toggle: pointer near a canvas edge peeks.
  World3DRenderer.prototype.toggleEdgePan = function () {
    this._edgePan = !this._edgePan;
    return this._edgePan;
  };
  // setPointerNormalized(nx, ny) — feed the normalized pointer for the edge-peek offset.
  World3DRenderer.prototype.setPointerNormalized = function (nx, ny) {
    this._pointerNx = (typeof nx === "number" && isFinite(nx)) ? Math.max(-1, Math.min(1, nx)) : 0;
    this._pointerNy = (typeof ny === "number" && isFinite(ny)) ? Math.max(-1, Math.min(1, ny)) : 0;
  };

  // =========================================================================
  // F5 DEV LOOK HELPERS — the renderer half (dev-only, session-only). The Dev
  // Tools panel + the URL presets drive these; nothing is persisted. Toggles and
  // sliders apply live (fog uniforms · foam dither · shadow bias) or rebuild the
  // scene once (the terrain-steps flag is a SceneWorld.build input).
  // =========================================================================
  // the snapped lens target: a named tile in unit-grid space (clamped to the map)
  World3DRenderer.prototype._devCamPoint = function () {
    var d = this._dev, desc = this._desc, m = this._map;
    if (!d || !d.cam || d.cam === "default" || !desc || !m) return null;
    var c = DEV_CAMS[d.cam];
    if (!c) return null;
    var ts = m.tileSize;
    var tx = Math.max(0, Math.min(desc.cols - 1, c.tx));
    var ty = Math.max(0, Math.min(desc.rows - 1, c.ty));
    var u = unitPos((tx + 0.5) * ts, (ty + 0.5) * ts, ts, desc.cols, desc.rows);
    return { x: u.x, y: levelAt(desc, Math.floor(tx), Math.floor(ty)), z: u.z };
  };
  // push the tuned values onto the live scene: the shared fog uniform slots
  // (ground · props · hero · water), the water material's foam slots and the
  // key light's shadow bias. Built once, edited many times — no rebuild.
  World3DRenderer.prototype._applyDevUniforms = function () {
    var built = this._built, d = this.devState();
    if (!built) return;
    if (built.fog) {
      var amt = d.fog === false ? [0, 0, 0, 0] : d.fogAmt;
      if (built.fog.uFogAmt && built.fog.uFogAmt.value && built.fog.uFogAmt.value.set) {
        built.fog.uFogAmt.value.set(amt[0], amt[1], amt[2], amt[3]);
      }
      if (built.fog.uFogEdge && built.fog.uFogEdge.value && built.fog.uFogEdge.value.set) {
        built.fog.uFogEdge.value.set(d.fogEdges[0], d.fogEdges[1], d.fogEdges[2], d.fogEdges[3]);
      }
      if (built.fog.uFogDither) built.fog.uFogDither.value = d.fogDither;
    }
    var W3 = RPG.Render3D.World3D;
    var foamAmt = (W3 && W3.POLISH && typeof W3.POLISH.foamAmt === "number") ? W3.POLISH.foamAmt : 0.55;
    if (built.scene && built.scene.traverse) {
      built.scene.traverse(function (o) {
        if (!o.userData || o.userData.polish !== "water" || !o.material || !o.material.uniforms) return;
        var u = o.material.uniforms;
        if (u.uFoamDither) u.uFoamDither.value = d.foam === false ? 0 : d.foamDither;
        if (u.uFoamAmt) u.uFoamAmt.value = d.foam === false ? 0 : foamAmt;
      });
    }
    var rig = built.scene && built.scene.getObjectByName ? built.scene.getObjectByName("LightRig") : null;
    var key = rig && rig.userData ? rig.userData.key : null;
    if (key && key.shadow) key.shadow.bias = d.shadowBias;
  };
  // the next frame rebuilds the scene (SceneWorld.build reads the steps flag)
  World3DRenderer.prototype._devInvalidate = function () {
    this._mapKey = "";
    this._pendingKey = "";
    this._failedKey = "";
  };

  World3DRenderer.prototype.devState = function () {
    if (!this._dev) this._dev = devStateDefault();
    return this._dev;
  };
  World3DRenderer.prototype.devActive = function () { return devActive(this.devState()); };
  World3DRenderer.prototype.setDevCam = function (name) {
    var key = devCamName(name === undefined || name === null ? "" : String(name));
    this.devState().cam = key || "default";
    return this._dev.cam;
  };
  World3DRenderer.prototype.setDevToggle = function (name, on) {
    var d = this.devState(), k = String(name || "").toLowerCase();
    if (k !== "fog" && k !== "foam" && k !== "steps" && k !== "stamp") return false;
    var next = !!on;
    var stepsChanged = (k === "steps" && d.steps !== next);
    d[k] = next;
    if (stepsChanged) this._devInvalidate();
    this._applyDevUniforms();
    return true;
  };
  // `setDevTune("fogEdges", 30, 1)` for one fog band · `setDevTune("foamDither", 0.12)` for a scalar
  World3DRenderer.prototype.setDevTune = function (key, value, index) {
    var d = this.devState(), v = Number(value);
    if (!isFinite(v)) return false;
    if (key === "fogEdges" || key === "fogAmt") {
      var arr = d[key], i = index === undefined ? -1 : (index | 0);
      if (!arr || i < 0 || i >= arr.length) return false;
      arr[i] = v;
    } else if (key === "fogDither" || key === "foamDither" || key === "shadowBias") {
      d[key] = v;
    } else {
      return false;
    }
    this._applyDevUniforms();
    return true;
  };
  World3DRenderer.prototype.resetDev = function () {
    var was = this.devState();
    var next = devStateDefault();
    next.stamp = was.stamp;                 // the stamp flag is not part of the look
    var stepsChanged = (was.steps !== next.steps);
    this._dev = next;
    if (stepsChanged) this._devInvalidate();
    this._applyDevUniforms();
    return next;
  };
  // the `?cam=…&fog=off&steps=false…` URL presets, applied on boot (main.js)
  World3DRenderer.prototype.applyDevQuery = function (search) {
    var q = parseDevQuery(search), d = this.devState(), changed = false, stepsChanged = false;
    if (q.cam) { d.cam = q.cam; changed = true; }
    ["fog", "foam", "steps", "stamp"].forEach(function (k) {
      if (q[k] === undefined) return;
      if (k === "steps" && d.steps !== q[k]) stepsChanged = true;
      d[k] = q[k];
      changed = true;
    });
    if (q.fogEdges) { d.fogEdges = q.fogEdges.slice(); changed = true; }
    if (q.fogAmt) { d.fogAmt = q.fogAmt.slice(); changed = true; }
    ["fogDither", "foamDither", "shadowBias"].forEach(function (k) {
      if (q[k] === undefined) return;
      d[k] = q[k];
      changed = true;
    });
    if (stepsChanged) this._devInvalidate();
    if (changed) this._applyDevUniforms();
    return q;
  };
  // the perf counters of the last rendered frame (scene + ink pass summed via
  // renderer.info.autoReset = false + the reset at the top of render())
  World3DRenderer.prototype.devStats = function () {
    var pl = this._player;
    var info = pl && pl.renderer && pl.renderer.info;
    var r = info && info.render;
    return { tris: r && r.triangles ? r.triangles : 0, calls: r && r.calls ? r.calls : 0 };
  };
  World3DRenderer.prototype.devSummary = function () {
    return devSummary(this.devState(), this.devStats());
  };

  // --- 2D world px <-> the 3D lens (the Base overlays' camera contract) -----
  World3DRenderer.prototype._project3D = function (wx, wy, wz) {
    var Pj = RPG.Render3D.Projection, desc = this._desc;
    if (!desc || !this._camPreset) return { x: 0, y: 0, scale: 1, camZ: 1 };
    var preset = this._camPreset;
    // apply the live eased zoom so overlays/raycasts match the camera lens
    var zoom = this._zoomCur || 1;
    var ts = this._map.tileSize;
    var u = unitPos(wx, wy, ts, desc.cols, desc.rows);
    var y = levelAt(desc, Math.floor(wx / ts), Math.floor(wy / ts)) + (wz || 0) / ts;
    // build a zoom-adjusted copy of the preset for projection
    var presetZ = Object.assign({}, preset);
    if (presetZ.distance) presetZ.distance = presetZ.distance / zoom;
    var p = Pj.project([u.x, y, u.z], presetZ, Pj.STAGE);
    // the 2D contract: pixels per WORLD px (stage px per unit / tile size)
    var bs = Pj.basis(presetZ), o = Pj.cameraPosition(presetZ);
    var w = [u.x - o[0], y - o[1], u.z - o[2]];
    var depth = Math.max(0.001, w[0] * bs.forward[0] + w[1] * bs.forward[1] + w[2] * bs.forward[2]);
    return { x: p.x, y: p.y, scale: Pj.focalPx(presetZ, Pj.STAGE) / depth / ts, camZ: depth };
  };

  // the buffer pixel -> the ground point the 3D ray hits: a flat cast, then one
  // re-cast on the stepped tile's own level (D161), so a tapped plateau lands
  // on the plateau tile
  World3DRenderer.prototype._groundHit3D = function (cx, cy) {
    var Pj = RPG.Render3D.Projection, desc = this._desc, preset = this._camPreset;
    if (!desc || !preset) return null;
    // apply the live eased zoom so taps / hovers raycast against the real lens
    var zoom = this._zoomCur || 1;
    var presetZ = Object.assign({}, preset);
    if (presetZ.distance) presetZ.distance = presetZ.distance / zoom;
    var hit = Pj.unprojectGround(cx, cy, presetZ, Pj.STAGE, 0);
    if (!hit) return null;
    var t = unitTile(hit[0], hit[2], desc.cols, desc.rows);
    var h = levelAt(desc, t.tx, t.ty);
    if (h) {
      hit = Pj.unprojectGround(cx, cy, presetZ, Pj.STAGE, h) || hit;
      t = unitTile(hit[0], hit[2], desc.cols, desc.rows);
    }
    return { tx: t.tx, ty: t.ty, x: hit[0], z: hit[2] };
  };

  World3DRenderer.prototype._unproject3D = function (cx, cy) {
    var hit = this._groundHit3D(cx, cy);
    if (!hit) return null;
    var ts = this._map.tileSize, desc = this._desc;
    return {
      wx: (hit.x + (desc.cols - 1) * 0.5 + 0.5) * ts,
      wy: (hit.z + (desc.rows - 1) * 0.5 + 0.5) * ts
    };
  };

  // D88: the tap -> tile contract, through the live 3D lens
  World3DRenderer.prototype.getTileAtPoint = function (cx, cy, world) {
    if (!this._3dLive || !this._built || !world || !world.currentMap) {
      return Base.prototype.getTileAtPoint.call(this, cx, cy, world);
    }
    this._syncCamera3D(world);
    var m = world.currentMap;
    var hit = this._groundHit3D(cx, cy);
    if (!hit) return null;
    if (hit.tx < 0 || hit.tx >= m.cols || hit.ty < 0 || hit.ty >= m.rows) return null;
    return { tx: hit.tx, ty: hit.ty };
  };
  // T095: the world-canvas hover point — set from main.js mousemove (logical
  // canvas px), cleared on mouseleave. _drawActorTags reads it so a distant
  // NPC reveals its full plaque when the pointer rests on its tile or within
  // HOVER_RADIUS px of its projected head/badge.
  World3DRenderer.prototype.setHoverPoint = function (x, y) {
    this._hoverPoint = (typeof x === "number" && typeof y === "number") ? { x: x, y: y } : null;
  };

  World3DRenderer.prototype.clearHoverPoint = function () {
    this._hoverPoint = null;
  };

  // T095: is the hover pointer resting on this NPC? Two forgiving tests:
  //   1) the pointer's ground tile is the NPC's tile (the tile hit through
  //      the live 3D lens, same as tap-to-walk), or
  //   2) the pointer is within HOVER_RADIUS logical px of the NPC's projected
  //      head/badge point (the same spot the brass dot is pinned to).
  // T0196: full-model hover hitbox — hovering ANYWHERE on the NPC's projected
  // model (feet to head) reveals the label, not just its tile or the head dot.
  World3DRenderer.prototype._hoverNpcHit = function (npc, nwx, nwy, ts) {
    var h = this._hoverPoint;
    if (!h) return false;
    var hit = this._groundHit3D(h.x, h.y);
    if (hit && hit.tx === npc.tx && hit.ty === npc.ty) return true;
    var base = this.camera.project(nwx, nwy, 0);
    var sc = base.scale || 1;
    var drawH = (SIZE.npc || 1) * ts * sc;
    var hy = base.y - drawH - 28 * sc;      // where the badge dot is pinned
    var dx = h.x - base.x, dy = h.y - hy;
    if (dx * dx + dy * dy <= 24 * 24) return true;    // HOVER_RADIUS: head/badge
    // T0196: the full projected body column — a generous box from the feet to
    // just above the head, so the torso/arms/legs have no dead zones.
    var halfW = Math.max(10, ts * sc * 0.55);
    return Math.abs(h.x - base.x) <= halfW &&
      h.y >= base.y - drawH - 10 * sc && h.y <= base.y + 4 * sc;
  };

  // F0002: is the hover pointer resting on this instance label? Two tests:
  //   1) the pointer's ground tile falls inside the label's portal rect, or
  //   2) the pointer is within HOVER_RADIUS (~24 px) of the projected
  //      medallion / plate centre.
  World3DRenderer.prototype._hoverGateHit = function (label, ts) {
    var h = this._hoverPoint;
    if (!h || !label) return false;
    // 1) pointer ground tile inside the portal block rect
    var hit = this._groundHit3D(h.x, h.y);
    if (hit && hit.tx >= (label.tx || 0) && hit.tx < (label.tx || 0) + (label.w || 1) &&
      hit.ty >= (label.ty || 0) && hit.ty < (label.ty || 0) + (label.h || 1)) return true;
    // 2) pointer within 24 px of the projected medallion/plate centre
    var base = this.camera.project(label.wx, label.wy, 0);
    var sc = base.scale || 1;
    var dx = h.x - base.x, dy = h.y - base.y;
    return dx * dx + dy * dy <= 24 * 24;    // HOVER_RADIUS
  };



  // =========================================================================
  // THE ACTOR LAYER — rigs (heroes), PNG cutouts (monsters / companion) and
  // the procedural canvas cutout (NPCs), each on its own anchor group
  // =========================================================================
  World3DRenderer.prototype._addBlob = function (anchor, radius, bo) {
    var Mat = RPG.Render3D.Materials;
    var blob = Mat.makeBlobShadow({
      radius: radius, x: 0, y: 0.012, z: 0, offsetX: bo.offsetX, offsetZ: bo.offsetZ
    });
    blob.userData.own = true;
    anchor.add(blob);
    return blob;
  };

  // the 2D additive pool (glowTexture) as a ground decal inside the actor
  World3DRenderer.prototype._addPool = function (anchor, spec) {
    var T = window.THREE, W3 = RPG.Render3D.World3D;
    var glow = W3 && W3.glowTexture ? W3.glowTexture(T) : null;
    if (!glow) return null;
    var c = spec.color || [245, 175, 72];
    var mat = new T.MeshBasicMaterial({
      map: glow, color: new T.Color(c[0] / 255, c[1] / 255, c[2] / 255),
      transparent: true, opacity: spec.intensity || 0.3,
      blending: T.AdditiveBlending, depthWrite: false
    });
    var mesh = new T.Mesh(new T.PlaneGeometry(spec.radius * 2, spec.radius * 2), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.04;
    mesh.userData.noInk = true;
    mesh.userData.own = true;
    mesh.userData.baseIntensity = spec.intensity || 0.3;
    mesh.userData.phase = Object.keys(this._actors).length * 1.7;
    mesh.renderOrder = 2;
    anchor.add(mesh);
    return mesh;
  };

  // a camera-facing quad: a loaded THREE texture, or the procedural sprite
  // canvas when no packed PNG exists (the D129 cutout fallback)
  World3DRenderer.prototype._addCutout = function (rec, tex, sprite, height) {
    var T = window.THREE, BB = RPG.Render3D.Billboards;
    var img = tex.image || {};
    var aspect = (img.width && img.height) ? img.width / img.height : 0.9;
    var cut = BB.makeCutout(tex, { width: height * aspect, height: height });
    cut.userData.own = true;
    BB.faceCamera(cut, this._built.camera);
    rec.anchor.add(cut);
    rec.body = cut;
    rec.kind = "cutout";
  };

  // a packed PNG actor (D156: the embedded data first, the plain PNG otherwise);
  // `spriteKey` falls back to the procedural canvas when no PNG is mapped
  World3DRenderer.prototype._spawnBillboard = function (rec, url, height, spriteKey, palette, facing) {
    var self = this, BB = RPG.Render3D.Billboards, S = RPG.Render.Sprites;
    var gen = this._gen;
    rec.kind = "pending";                       // one spawn per record, never two
    function alive() { return gen === self._gen && self._actors[rec.key] === rec && self._built; }
    function useCanvas() {
      if (!alive() || !S || typeof S.getDirectionalSprite !== "function") return;
      var sprite = S.getDirectionalSprite(spriteKey, facing || "down", 0, palette);
      if (!sprite || !sprite.width) return;
      var T = window.THREE;
      var tex = new T.CanvasTexture(sprite);
      tex.magFilter = T.NearestFilter;
      tex.minFilter = T.NearestFilter;
      tex.generateMipmaps = false;
      self._addCutout(rec, tex, sprite, height);
    }
    if (!url) { useCanvas(); return; }
    BB.loadTexture(url).then(function (tex) {
      if (!alive()) return;
      self._addCutout(rec, tex, null, height);
    }, function () { useCanvas(); });
  };

  // E76 Part A (D215 · D216) — the monster spawn order battle already uses
  // (battle3d.js `_spawnMonster`), now in the world pass: the real `mon_*` mesh
  // when ModelRegistry has it, else the signed code-built placeholder shape
  // (MonsterPlaceholders), else the shipped PNG cutout (D129). The placeholder
  // stands in at once so an actor is never missing; a `mon_*` mesh that resolves
  // later upgrades it (the world shows its `idle` clip). The companion (Wayay)
  // goes through the same path.
  World3DRenderer.prototype._spawnMonsterActor = function (rec, spriteKey, height, palette, facing) {
    var self = this;
    var MP = RPG.Render3D.MonsterPlaceholders;
    var SAm = RPG.Render.SpriteAssets;
    var species = (MP && typeof MP.speciesOf === "function") ? MP.speciesOf({ spriteKey: spriteKey }) : "";
    var ph = (species && typeof MP.make === "function") ? MP.make(species, { castShadow: true }) : null;
    if (!ph) {
      rec.kind = "none";
      this._spawnBillboard(rec, SAm && SAm.monsterUrl ? SAm.monsterUrl(spriteKey) : null,
        height, spriteKey, palette, facing);
      return;
    }
    var gen = this._gen;
    rec.kind = "mesh";
    rec.placeholder = true;
    rec.body = ph;
    rec.body.rotation.order = "YXZ";
    rec.body.rotation.y = facingRot(rec.facing || facing || "down");
    rec.anchor.add(ph);
    if (typeof MP.makeMesh !== "function") return;
    MP.makeMesh(species, { castShadow: true }).then(function (mon) {
      if (gen !== self._gen || self._actors[rec.key] !== rec || !self._built) return;
      if (rec.body && rec.body !== ph) return;
      if (rec.body) rec.anchor.remove(rec.body);
      rec.body = mon.root;
      rec.body.rotation.order = "YXZ";
      rec.body.rotation.y = facingRot(rec.facing || facing || "down");
      rec.anchor.add(rec.body);
      rec.hero = mon;
      rec.clip = "";
      mon.play("idle");
      rec.clip = "idle";
      rec.idleClip = "idle";
      rec.placeholder = false;
    }, function () { /* no mon_* mesh yet (D216): the placeholder stays */ });
  };

  // a hero rig: Units.makeHero at the D136 / D137 world scale x1.3; a missing
  // model falls back to the shipped PNG cutout (D129)
  World3DRenderer.prototype._spawnHero = function (rec, hero) {
    var self = this, W3 = RPG.Render3D.World3D, Units = RPG.Render3D.Units;
    var Pj = RPG.Render3D.Projection;
    var gen = this._gen;
    rec.kind = "pending";                       // one spawn per record, never two
    var heroId = hero && hero.id ? hero.id : "kael";
    var H = (RPG.Data && RPG.Data.HEROES) || {};
    var A = RPG.Engine && RPG.Engine.Avatar;
    var visual = (A && typeof A.getHeroVisual === "function")
      ? A.getHeroVisual(hero, this._partyState) : null;
    var palette = (visual && visual.palette) || (hero && hero.palette) || {};
    var def = H[heroId] || { id: heroId, palette: palette };
    var scale = (this._desc && this._desc.areaType === "overworld") ? Pj.WORLD_HERO_SCALE : (Pj.TOWN_HERO_SCALE || 1.15);
    Units.makeHero(def, {
      model: W3.heroModel(heroId, palette), // T0077: char_male / char_female
      identity: W3.heroIdentity(heroId),
      gear: W3.heroGear(heroId),
      outfit: W3.heroOutfit(heroId),
      equipment: W3.heroEquipment(hero, self._partyState), // T0077: eq_* toggles
      castShadow: true
    }).then(function (rig) {
      if (gen !== self._gen || self._actors[rec.key] !== rec || !self._built) return;
      rec.hero = rig;
      rec.body = rig.root;
      rec.equipKey = hero && hero.equipment ? (hero.equipment.armor || "") : ""; // T0077
      rig.root.rotation.order = "YXZ";
      rig.root.scale.setScalar(scale);
      rig.root.rotation.y = 0;
      rec.anchor.add(rig.root);
      rig.root.rotation.y = facingRot(rec.facing || "down");
      rig.play("idle");
      rec.clip = "idle";
      rec.idleClip = "idle";
      rec.kind = "rig";
    }, function () {
      if (gen !== self._gen || self._actors[rec.key] !== rec || !self._built) return;
      var key = (visual && visual.spriteKey) || ("hero_" + heroId);
      var O = RPG.Render.SPRITE_OVERRIDES || {};
      self._spawnBillboard(rec, O[key] || null, SIZE.npc, key, palette, "down");
    });
  };

  // T0077 — equipping / unequipping armor in the party sheet must reach the live
  // rig without a respawn: the equipped-armor uid is compared on every actor
  // sync and Units.setEquipment re-applies only when it actually changed.
  World3DRenderer.prototype._syncHeroEquipment = function (rec, hero) {
    if (!rec || rec.kind !== "rig" || !rec.hero) return;
    var uid = hero && hero.equipment ? (hero.equipment.armor || "") : "";
    if (rec.equipKey === uid) return;
    rec.equipKey = uid;
    var W3 = RPG.Render3D.World3D, Units = RPG.Render3D.Units;
    Units.setEquipment(rec.hero.root, W3.heroEquipment(hero, this._partyState));
  };


  // --- the actor anchors: world px -> the unit grid on the tile's own level --
  World3DRenderer.prototype._unitOf = function (wx, wy) {
    var desc = this._desc, ts = this._map.tileSize;
    var u = unitPos(wx, wy, ts, desc.cols, desc.rows);
    var tx = Math.floor(wx / ts), ty = Math.floor(wy / ts);
    if (tx < 0) tx = 0; else if (tx >= desc.cols) tx = desc.cols - 1;
    if (ty < 0) ty = 0; else if (ty >= desc.rows) ty = desc.rows - 1;
    return { x: u.x, y: levelAt(desc, tx, ty), z: u.z };
  };

  World3DRenderer.prototype._blobOffset = function () {
    if (!this._bo) {
      var W3 = RPG.Render3D.World3D;
      this._bo = W3.blobOffsetFor(this._camPreset || this._built.preset);
    }
    return this._bo;
  };

  // the warm iron-gold ring under the lead hero (worldCanvas.js:2006)
  World3DRenderer.prototype._addLeaderRing = function (anchor) {
    var T = window.THREE;
    var ring = new T.Mesh(
      new T.RingGeometry(0.52, 0.58, 24),
      new T.MeshBasicMaterial({ color: 0xc9a25e, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    ring.userData.noInk = true;
    ring.userData.own = true;
    ring.renderOrder = 2;
    anchor.add(ring);
    return ring;
  };

  // F0028 — the overworld-only occluded-player silhouette: a faint proxy
  // capsule riding the LEAD hero's anchor. `THREE.GreaterDepth` +
  // `depthWrite: false` mean it only paints where the depth buffer already
  // holds something NEARER than the hero (a trunk / canopy in front of him),
  // so the player's position stays readable inside the woods while the
  // proxy never draws a single pixel in the open. Instances get nothing.
  World3DRenderer.prototype._ensureLeadSilhouette = function (rec) {
    var T = window.THREE;
    if (!T || !rec || !rec.anchor) return;
    var overworld = !!(this._desc && this._desc.areaType === "overworld");
    if (rec.sil) { rec.sil.visible = overworld; return; }
    if (!overworld) return;
    var sil = new T.Mesh(
      new T.CapsuleGeometry(0.30, 0.92, 4, 10),
      new T.MeshBasicMaterial({
        color: 0xd9e8ff, transparent: true, opacity: 0.20,
        depthWrite: false, depthFunc: T.GreaterDepth, side: T.DoubleSide
      })
    );
    sil.position.y = 0.76;   // capsule centre = radius 0.30 + half length 0.46
    sil.name = "LeadSilhouette";
    sil.userData.noInk = true;   // D139: never an ink ring
    sil.userData.own = true;
    sil.renderOrder = 3;
    rec.anchor.add(sil);
    rec.sil = sil;
  };

  // the NPC: a low-poly 3D rig first (Ticket 54) — the char_male/char_female
  // body (T0077) in the NPC's own palette + role identity (gear off, slightly
  // smaller than the party), with the 2D canvas billboard kept as the fallback.
  // Dialogue busts stay 2D.
  World3DRenderer.prototype._spawnNpc = function (rec, npc) {
    rec.kind = "pending";
    var self = this, gen = this._gen;
    var Pj = RPG.Render3D.Projection;
    var S = RPG.Render && RPG.Render.Sprites;
    function fallback() {
      if (gen !== self._gen || self._actors[rec.key] !== rec || !self._built) return;
      var sprite = S && S.getDirectionalSprite
        ? S.getDirectionalSprite("npc_villager", rec.facing || "down", 0, npc.palette) : null;
      if (!sprite || !sprite.width) { rec.kind = "none"; return; }
      var T = window.THREE;
      var tex = new T.CanvasTexture(sprite);
      tex.magFilter = T.NearestFilter;
      tex.minFilter = T.NearestFilter;
      tex.generateMipmaps = false;
      self._addCutout(rec, tex, sprite, SIZE.npc);
    }
    var Units = RPG.Render3D.Units;
    if (!Units || typeof Units.makeHero !== "function") { fallback(); return; }
    // T0077 — NPCs ride the body_a/body_b pair (T0115's shared
    // pipeline; the T0114 hero_rig placeholder stays as makeHero's fallback).
    var model = NPC_FEMALE[npc.id] ? "body_b" : "body_a";
    var def = { id: npc.id || "npc", name: npc.name || "", palette: npc.palette || {} };
    Units.makeHero(def, {
      model: model,
      identity: (npc.id && NPC_IDENTITY[npc.id]) || "id_hair_short",
      gear: NPC_GEAR[npc.id] || { weapon: false, shield: false },
      outfit: NPC_OUTFIT[npc.id] || null,
      castShadow: true
    }).then(function (rig) {
      if (gen !== self._gen || self._actors[rec.key] !== rec || !self._built) return;
      rec.hero = rig;
      rec.body = rig.root;
      rig.root.rotation.order = "YXZ";
      // area‑aware scale: overworld uses the smaller WORLD_HERO_SCALE, instances
      // use the larger TOWN_HERO_SCALE
      var scale = (self._desc && self._desc.areaType === "overworld") ? Pj.WORLD_HERO_SCALE : (Pj.TOWN_HERO_SCALE || NPC_SCALE);
      rig.root.scale.setScalar(scale);
      rig.root.rotation.y = facingRot(rec.facing || "down");
      rec.anchor.add(rig.root);
      var startClip = (npc.id && NPC_IDLE[npc.id]) || "idle";
      rig.play(startClip);
      rec.clip = startClip;
      rec.idleClip = startClip;
      rec.kind = "rig";
    }, fallback);
  };

  // one record per actor key on the Actors group; a retired record is reused
  World3DRenderer.prototype._acquire = function (key) {
    var rec = this._actors[key];
    if (rec) { rec.anchor.visible = true; return rec; }
    var T = window.THREE;
    rec = {
      key: key, anchor: new T.Group(), body: null, hero: null, blob: null, pool: null,
      kind: "none", clip: "", facing: "down", baseY: 0, bob: false
    };
    rec.anchor.name = "actor:" + key;
    this._actorGroup.add(rec.anchor);
    this._actors[key] = rec;
    return rec;
  };

  World3DRenderer.prototype._placeActor = function (rec, wx, wy, moving, facing, gather, gait) {
    var u = this._unitOf(wx, wy);
    rec.baseY = u.y;
    rec.anchor.position.set(u.x, u.y, u.z);
    if (facing) rec.facing = facing;
    if (rec.kind === "rig" && rec.hero) {
      if (rec.body) this._turnTo(rec, facingRot(rec.facing));
      // Ticket 44 (restored from c8eb6c4): the gathering clip wins over idle/walk
      // T0197: standing NPCs keep their chosen idle clip (idle / idle_lantern)
      // instead of resetting to a plain idle every frame.
      var want = gather || (moving ? "walk" : (rec.idleClip || "idle"));
      // T0193: Shift-held jog swaps the walk clip for the jog clip while moving.
      if (moving && !gather && gait && gait !== "walk") want = gait;
      if (rec.clip !== want) {
        // desynced idle phase so rigs never breathe in lockstep (Walk ticket)
        var popts = (want === "idle") ? {
          at: (typeof rec._idlePhase === "number") ? rec._idlePhase :
            (rec._idlePhase = Math.random() * 1.0)
        } : undefined;
        rec.hero.play(want, popts);
        rec.clip = want;
      }
    } else if (rec.kind === "mesh" && rec.body) {
      this._turnTo(rec, facingRot(rec.facing));   // E76: placeholders / mon_* meshes face true (smooth turn)
    }
  };

  // Walk ticket (restored by Ticket 44): smooth shortest-angle turn toward `target`
  // instead of the 90-degree snap (dt is clamped so pauses never slingshot the rig).
  // Ticket 61: the lerp time is PER RECORD (rec._lastTurnT) so every actor —
  // leader + party followers + NPCs — turns smoothly instead of only the first
  // caller each frame (the rest get dt=0, i.e. followers stuck facing north).
  World3DRenderer.prototype._turnTo = function (rec, target) {
    if (rec.body) {
      var cur = rec.body.rotation.y;
      var d = target - cur;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      var dt = Math.max(0, Math.min(0.25, this.time - (rec._lastTurnT || this.time)));
      rec._lastTurnT = this.time;
      var k = 1 - Math.exp(-10 * dt);
      if (k <= 0) k = 0;
      rec.body.rotation.y = cur + d * k;
    }
  };

  // Ticket 61: a trailing party follower's rotation comes from the vector toward
  // the actor/tile directly ahead of it (its own last move step direction while
  // moving), falling back to the leader's facing when stacked on the same tile.
  World3DRenderer.prototype._followerFacing = function (node, ahead, leader) {
    if (node.prevTx !== node.tx || node.prevTy !== node.ty) {
      // own last move step: the direction this follower moved in
      var dx = node.tx - node.prevTx;
      var dy = node.ty - node.prevTy;
      return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down");
    }
    if (ahead && (ahead.tx !== node.tx || ahead.ty !== node.ty)) {
      // not moving, but the tile directly ahead is different: face it
      var ax = ahead.tx - node.tx;
      var ay = ahead.ty - node.ty;
      return Math.abs(ax) >= Math.abs(ay) ? (ax < 0 ? "left" : "right") : (ay < 0 ? "up" : "down");
    }
    if (leader) return leader.facing || "down";
    return node.facing || "down";
  };

  // Walk ticket (restored by Ticket 44): live gather state -> the matching clip for
  // the lead hero, only while the leader stands next to the active node.
  World3DRenderer.prototype._gatherClip = function (world) {
    if (!world || world.areaType !== "instance") return null;
    var g = world.gathering;
    if (!g || typeof g !== "object" || !g.glyph) return null;
    if (world.currentInstanceId !== g.instanceId) return null;
    var leader = world.getLeader ? world.getLeader() : null;
    if (!leader) return null;
    // only animate while the leader stands next to the target node
    if (Math.abs(leader.tx - g.tx) + Math.abs(leader.ty - g.ty) !== 1) return null;
    return GATHER_CLIP[g.glyph] || null;
  };

  // =========================================================================
  // THE FRAME'S ACTOR ROSTER — the same slots, positions and rules the 2D
  // pass draws (worldCanvas.js:996–1085): the lead hero (+ the village
  // caterpillar), the companion, the NPCs, the roaming monsters. Anything the
  // map no longer has (a defeated monster) is hidden, never destroyed
  // =========================================================================
  World3DRenderer.prototype._syncActors = function (world) {
    if (!this._actorGroup || !this._desc || !world || !world.currentMap) return;
    var self = this, ts = world.currentMap.tileSize;
    var seen = {};
    function take(key) { seen[key] = true; return self._acquire(key); }
    var bo = this._blobOffset();
    var p = world.stepProgress === undefined ? 1 : world.stepProgress;
    var moving = p < 1;

    // 1) the party: the lead hero, plus the village caterpillar followers
    //    Every actor below stands on the CENTRE of its own tile — (tx + 0.5, ty + 0.5) in
    //    tile units, the same convention as the scene's tiles / props / DEV_CAMS. (The 2D
    //    canvas's 0.74 feet anchor is a 2.5D projection trick; carried into the 3D pass it
    //    shifted every actor 0.24 tile south of the tile it was on — user fix 2026-12-19.)
    var ps = world.partyState || {};
    this._partyState = ps;
    var activeIds = ps.activeIds || [];
    var roster = ps.roster || {};
    var activeHeroes = activeIds.map(function (id) { return roster[id]; }).filter(Boolean);
    var showFollowers = world.shouldRenderPartyFollowers ? !!world.shouldRenderPartyFollowers() : false;
    var chain = world.partyChain || [];
    var maxSlots = showFollowers ? Math.min(chain.length, activeHeroes.length) : 1;
    for (var slot = 0; slot < maxSlots; slot++) {
      var node = chain[slot], hero = activeHeroes[slot];
      if (!node || !hero) continue;
      var rec = take("hero:" + slot);
      var wx = (node.prevTx + (node.tx - node.prevTx) * p + 0.5) * ts;
      var wy = (node.prevTy + (node.ty - node.prevTy) * p + 0.5) * ts;
// Ticket T0199: staggered per-slot lag for organic party follow
// Lag in seconds → step-progress fraction: p_i = clamp((p - lag_i) / (1 - lag_i))
// Slot 0 (leader) keeps original p; slots > 0 get staggered delay so followers
// ease out of single-file after the leader, never clip into each other's backs.
var lag = 0.08 + slot * 0.045; // 0.08, 0.125, 0.17, 0.215 for slots 0→3
var p_i = (p - lag) / (1 - lag);
if (p_i < 0) p_i = 0;
if (p_i > 1) p_i = 1;
var wx_i = slot === 0 ? wx : (node.prevTx + (node.tx - node.prevTx) * p_i + 0.5) * ts;
var wy_i = slot === 0 ? wy : (node.prevTy + (node.ty - node.prevTy) * p_i + 0.5) * ts;
// /Ticket T0199
      // Ticket 44 (restored from c8eb6c4): the lead hero gathers at the node — the
      // matching clip (chop / mine / fish) + facing the node with a smooth turn.
      var gFace = node.facing;
      var gather = (slot === 0 && !moving) ? self._gatherClip(world) : null;
      if (gather) {
        var g = world.gathering;
        var dx = g.tx - node.tx, dy = g.ty - node.ty;
        gFace = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down");
      } else if (slot > 0) {
        // Ticket 61: every trailing follower faces along the snake toward the
        // actor/tile ahead of it (own last move step, else the node ahead),
        // falling back to the leader's facing when stacked on the same tile.
        gFace = self._followerFacing(node, chain[slot - 1], chain[0]);
        node.facing = gFace;   // keep the 2D canvas (node.facing) in sync
      }
      this._placeActor(rec, wx_i, wy_i, moving || (slot > 0 && rec._sliding === true), gFace, gather, moving ? (world.jogging ? "jog" : "walk") : null);
// Ticket T0199: idle phase offset so followers don't breathe in lockstep
if (rec.hero && typeof rec._idlePhase !== "number") {
  rec._idlePhase = slot * 0.23; // 0, 0.23, 0.46, 0.69 for 4 heroes
}
// Ticket T0199: loose cluster when stopped / soft separation while moving
// All adjustments are render-only (rec.anchor.position), integer tiles unchanged.
if (slot > 0 && rec.anchor && rec.anchor.position) {
  var leadNode = chain[0];
  var basePos = this._unitOf(wx_i, wy_i);
  var goalX = basePos.x, goalY = basePos.y, goalZ = basePos.z;
  if (moving && leadNode) {
    // Match stopped wedge side-sign per facing so followers never cross paths
    var mFace = leadNode.facing || "down";
    var mSign = (mFace === "up" || mFace === "right") ? 1 : -1;
    var sideOff = slot === 1 ? 0.55 * mSign : (slot === 2 ? -0.55 * mSign : 0);
    if (mFace === "down" || mFace === "up") {
      goalX += sideOff;
    } else {
      goalZ += sideOff;
    }
  } else if (!moving && leadNode) {
    // leader stopped — ease followers into a loose wedge behind/beside leader
    var lt = leadNode.ty, ln = leadNode.tx;
    var face = leadNode.facing || "down";
    var wedge = {
      "down":  [[-0.9, -0.9], [0.9, -0.9], [0, -1.8]],
      "up":    [[0.9, 0.9], [-0.9, 0.9], [0, 1.8]],
      "right": [[-0.9, 0.9], [-0.9, -0.9], [-1.8, 0]],
      "left":  [[0.9, -0.9], [0.9, 0.9], [1.8, 0]]
    }[face] || [[-0.9, -0.9], [0.9, -0.9], [0, -1.8]];
    var idx = slot - 1;
    if (wedge[idx]) {
      var wtx = ln + wedge[idx][0];
      var wty = lt + wedge[idx][1];
      if (world.isTileWalkable && world.isTileWalkable(Math.round(wtx), Math.round(wty))) {
        var tu = this._unitOf((wtx + 0.5) * ts, (wty + 0.5) * ts);
        goalX = tu.x; goalY = tu.y; goalZ = tu.z;
      }
    }
  }
  // Smoothly damp from last rendered position so starting/stopping never teleports
  var dtF = Math.max(0.001, Math.min(0.1, this.time - (rec._lastFollowT || this.time)));
  rec._lastFollowT = this.time;
  if (typeof rec._fx !== "number") {
    rec._fx = goalX; rec._fy = goalY; rec._fz = goalZ;
  }
  var dxG = goalX - rec._fx, dzG = goalZ - rec._fz;
  var distG = Math.sqrt(dxG * dxG + dzG * dzG);
  // Move at a steady, slow walk speed (world units/sec) instead of exponential snap
  if (distG > 6.0) {
    rec._fx = goalX; rec._fy = goalY; rec._fz = goalZ;
    distG = 0;
  } else if (distG > 0.001) {
    var baseSlotSpeed = Math.max(3.4, 4.8 - (slot - 1) * 0.5);
    var catchUpBonus = distG > 1.2 ? Math.min(5.2, (distG - 1.2) * 1.4) : 0;
    var slotSpeed = moving ? (baseSlotSpeed + catchUpBonus) : 1.4;
    var maxStep = slotSpeed * dtF;
    var step = Math.min(distG, maxStep);
    var t = step / distG;
    rec._fx += dxG * t;
    rec._fy += (goalY - rec._fy) * t;
    rec._fz += dzG * t;
  }
  rec.anchor.position.set(rec._fx, rec._fy, rec._fz);
  // Soft separation while moving: nudge followers apart if < 0.55 tile
  if (moving) {
    for (var s2 = 1; s2 < slot; s2++) {
      var other = this._actors["hero:" + s2];
      if (other && other.anchor && other.anchor.position) {
        var dxS = rec.anchor.position.x - other.anchor.position.x;
        var dzS = rec.anchor.position.z - other.anchor.position.z;
        var distS = Math.sqrt(dxS * dxS + dzS * dzS);
        var minDist = 1.15;
        if (distS > 0 && distS < minDist) {
          var push = (minDist - distS) * 0.5;
          rec.anchor.position.x += (dxS / distS) * push;
          rec.anchor.position.z += (dzS / distS) * push;
          rec._fx = rec.anchor.position.x;
          rec._fz = rec.anchor.position.z;
        }
      }
    }
  }
  // Animate "walk" while sliding into the wedge, and face movement direction
  if (!moving && rec.kind === "rig" && rec.hero) {
    var isSliding = distG > 0.06;
    rec._sliding = isSliding;
    if (distG <= 0.06) rec._sliding = false;
    if (isSliding && rec.body) {
      this._turnTo(rec, Math.atan2(dxG, dzG));
    }
    var wantF = rec._sliding ? "walk" : "idle";
    if (rec.clip !== wantF) {
      var fopts = (wantF === "idle") ? {
        at: (typeof rec._idlePhase === "number") ? rec._idlePhase :
          (rec._idlePhase = Math.random() * 1.0)
      } : undefined;
      rec.hero.play(wantF, fopts);
      rec.clip = wantF;
    }
  }
}
      this._syncHeroEquipment(rec, hero); // T0077: live eq_* updates on equip change
      if (rec.kind === "none") {
        this._spawnHero(rec, hero);
        this._addBlob(rec.anchor, 0.5, bo);
        if (slot === 0) this._addLeaderRing(rec.anchor);
        if (slot === 0) this._ensureLeadSilhouette(rec); // F0028: occluded-player silhouette (overworld only)
      }
    }

    // 2) the companion follower (Overworld + Villages only, worldEngine.js:136)
    var comp = ps.companionMonster;
    if (comp && world.shouldRenderCompanionFollower && world.shouldRenderCompanionFollower()) {
      var species = (RPG.Data && RPG.Data.MONSTERS && RPG.Data.MONSTERS[comp.monsterId]) || null;
      var compKey = species ? species.spriteKey : "mon_wayay";
      var compIdx = showFollowers ? Math.min(activeHeroes.length, chain.length - 1) : 1;
      var cnode = chain[compIdx];
      if (cnode) {
        var crec = take("companion");
        var cwx = (cnode.prevTx + (cnode.tx - cnode.prevTx) * p + 0.5) * ts;
        var cwy = (cnode.prevTy + (cnode.ty - cnode.prevTy) * p + 0.5) * ts;
        crec.bob = true;
        this._placeActor(crec, cwx, cwy, moving, cnode.facing);
        if (crec.kind === "none") {
          // E76 Part A: the D215 placeholder / mon_* mesh first, the PNG cutout as fallback
          this._spawnMonsterActor(crec, compKey, SIZE.companion, null, cnode.facing);
          this._addBlob(crec.anchor, 0.3, bo);
          crec.pool = this._addPool(crec.anchor, COMPANION_LIGHT);
        }
      }
    }

    // 3) the NPCs (Elcid Village): static, named by the 2D tags above the head
    var npcs = world.npcs || [];
    for (var n = 0; n < npcs.length; n++) {
      var npc = npcs[n];
      var nrec = take("npc:" + (npc.id || n));
      this._placeActor(nrec, (npc.tx + 0.5) * ts, (npc.ty + 0.5) * ts, false, npc.facing);
      if (nrec.kind === "none") {
        this._spawnNpc(nrec, npc);
        this._addBlob(nrec.anchor, 0.4, bo);
      }
    }

    // 4) the roaming monsters (Whispering Woods / Sinistral Peak): the boss is
    //    taller and carries the crimson pool (worldCanvas.js:1028)
    var mons = world.monsters || [];
    for (var k = 0; k < mons.length; k++) {
      var mon = mons[k];
      if (mon.defeated) continue;
      var mrec = take("mon:" + (mon.id || k));
      var mp = mon.moveProgress === undefined ? 1 : mon.moveProgress;
      var mwx = (mon.prevTx + (mon.tx - mon.prevTx) * mp + 0.5) * ts;
      var mwy = (mon.prevTy + (mon.ty - mon.prevTy) * mp + 0.5) * ts;
      var isBoss = mon.spriteKey === BOSS_KEY;
      this._placeActor(mrec, mwx, mwy, false, mon.facing);
      if (mrec.kind === "none") {
        var mh = isBoss ? SIZE.boss : SIZE.monster;
        // E76 Part A: spawn order mesh -> D215 placeholder -> PNG cutout
        this._spawnMonsterActor(mrec, mon.spriteKey, mh, null, mon.facing);
        this._addBlob(mrec.anchor, mh * 0.32, bo);
        if (isBoss) mrec.pool = this._addPool(mrec.anchor, BOSS_LIGHT);
      }
    }

    // retire what this map no longer has
    for (var key in this._actors) {
      if (!seen[key]) this._actors[key].anchor.visible = false;
    }
  };

  // the per-frame clock of the actor layer: rig clips, the companion bob and
  // the additive pool flicker (the same 0.92 +- 0.08 rule world3d.js:311 uses)
  World3DRenderer.prototype._updateActors = function (dt) {
    var t = this.time;
    for (var key in this._actors) {
      var rec = this._actors[key];
      if (!rec.anchor.visible) continue;
      if (rec.hero) rec.hero.update(dt || 0);
      if (rec.bob) rec.anchor.position.y = rec.baseY + Math.sin(t * 3.4) * 0.1;
      if (rec.pool && rec.pool.material) {
        var base = rec.pool.userData.baseIntensity || 0.3;
        rec.pool.material.opacity = base * (0.92 + Math.sin(t * 7.5 + (rec.pool.userData.phase || 0)) * 0.08);
      }
    }
  };

  // --- D218: the 2D landmark PNG as a small always-visible icon ---------------
  // (the 2D overlay pass beside _drawNamePlate: the plate is UNDER, the icon
  //  floats above it with a gentle bob. LandmarkSprites.gate returns the shipped
  //  PNG once it is loaded — its own procedural sprite stands in until then.)
  World3DRenderer.prototype._drawGateIcons = function (ctx, labels, time, revealedLabels) {
    if (!labels || !labels.length) return;
    var LS = RPG.Render && RPG.Render.LandmarkSprites;
    if (!LS || typeof LS.gate !== "function") return;
    var gap = (Base && Base.LABEL_GAP) || 5;
    var bh = (Base && Base.LABEL_HEIGHT) || 16;
    var t = typeof time === "number" ? time : 0;
    var bob = Math.sin(t * (Math.PI * 2 / GATE_ICON.period)) * GATE_ICON.bob;
    var SA = RPG.Render && RPG.Render.SpriteAssets;
    var drew = false;
    ctx.save();
    for (var i = 0; i < labels.length; i++) {
      var l = labels[i];
      // Gate v2 (0-AH): the painted medallion PNG per glyph (village rides V,
      // woods G, peak D) replaces the old procedural gate sprite in the D218
      // icon slot; while it is not loaded the LandmarkSprites sprite stands in.
      var painted = SA && typeof SA.gateIconImage === "function" ? SA.gateIconImage(l.tileChar) : null;
      var art = painted || LS.gate(l.tileChar, 0);
      if (!art || !art.width || !art.height) continue;
      // the medallions are painted art — smooth them down to the 36 px slot;
      // the procedural pixel sprite keeps its nearest-neighbour crispness.
      ctx.imageSmoothingEnabled = !!painted;
      var base = this.camera.project(l.wx, l.wy, 0);
      var sc = base.scale;
      var plateTop = base.y - (l.topSc + gap) * sc - bh;   // where _drawNamePlate put the plate
      // F0002: crest overlap — a revealed (near/hovered) instance plate lets
      // the medallion dip ~6 px onto the plaque's top edge as its crest; the
      // far always-visible icon keeps the full D218 gap.
      var revealed = !!(revealedLabels && revealedLabels.indexOf(l) !== -1);
      var crestOverlap = revealed ? 6 : 0;
      var w = GATE_ICON.width;
      var h = Math.round(w * art.height / art.width);
      ctx.drawImage(art, Math.round(base.x - w * 0.5),
        Math.round(plateTop - GATE_ICON.gap - h + bob + crestOverlap), w, h);
      drew = true;
    }
    ctx.restore();
    return drew;
  };

  // --- E72 batch 2 (D264 ✅) / T0107 pass 4 — the 2D framing is retired ---------
  // The dead-pine silhouettes (and the two signposts, Ticket 45) are gone with
  // the north silhouette ridge band: the real north-rim `^` tiles now render as
  // T0107 merged mountains. The pure helpers (worldMotion.applyRidge / pineModels)
  // stay for the historical docs/samples/e72-diegetic-motion-sample.html.

  // the streak drift — DRIFT.count pale dashes scrolling on a DRIFT.period loop,
  // drawn ON the 2D pass over the live frame (no WebGL cost, never fogged — D218)
  World3DRenderer.prototype._drawDrift = function (ctx, time) {
    var R3 = RPG.Render3D, WM = R3.WorldMotion;
    if (!WM || !WM.DRIFT || typeof WM.hash !== "function") return;
    var D = WM.DRIFT, W = this.width || 960, H = this.height || 460;
    var tt = typeof time === "number" ? time : 0;
    ctx.save();
    ctx.lineCap = "round";
    for (var i = 0; i < D.count; i++) {
      var hx = WM.hash(i, 1, 7), hy = WM.hash(i, 2, 11);
      var u = (hx + tt / D.period) % 1;
      var x = u * (W + D.travel) - D.travel * 0.5;
      var y = hy * (H + 70) - 35 + x * D.slant;
      var a = D.alpha * Math.sin(Math.PI * u);
      if (a <= 0.01) continue;
      ctx.strokeStyle = "rgba(" + D.rgb + ", " + a.toFixed(3) + ")";
      ctx.lineWidth = D.width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + D.len, y + D.len * D.slant);
      ctx.stroke();
    }
    ctx.restore();
  };

  // --- the 2D name tags that stay over the 3D actors ------------------------
  // (the NPC plaque and the boss banner, worldCanvas.js:2021 / 2098: the 3D
  //  pass draws the bodies, these two overlays still ride the patched lens)
  World3DRenderer.prototype._drawActorTag = function (ctx, text, wx, wy, height, boss, alpha) {
    var base = this.camera.project(wx, wy, 0);
    var sc = base.scale, ts = this._map.tileSize;
    var drawH = height * ts * sc;
    if (boss) {
      // BOSS BANNER: current look and colours untouched (crimson).
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = "700 10px Georgia, serif";
      var pad = 12, bh = 15;
      var tw = Math.ceil(ctx.measureText(text).width) + pad;
      var bx = base.x - tw * 0.5, by = base.y - drawH - 13 * sc;
      ctx.fillStyle = "rgba(42, 10, 16, 0.9)";
      ctx.fillRect(bx, by, tw, bh);
      ctx.strokeStyle = "#b91c1c";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, tw, bh);
      ctx.fillStyle = "#fecaca";
      ctx.fillText(text, base.x, by + 11);
      ctx.restore();
      return;
    }
    // F0002 / B0033: anchor NPC plaque above actual scaled model height with a fixed
    // minimum screen-pixel gap so it never drops onto the chest when zoomed out.
    var Pj = RPG.Render3D.Projection;
    var modelScale = (this._desc && this._desc.areaType === "overworld") ? Pj.WORLD_HERO_SCALE : (Pj.TOWN_HERO_SCALE || 1.7);
    var headTopY = base.y - drawH * modelScale;
    var gap = Math.max(12, 28 * sc);
    var topSc = Math.round(headTopY - gap);
    this._drawPlaque(ctx, base.x, topSc, text, { scale: sc, tier: 'npc', alpha: alpha });
  };

  // T55-B: nameplate declutter — every NPC keeps an always-on badge; the full
  // name renders only for the nearest 1-2 NPCs (within 2 tiles of the leader).
  // T095: hovering an NPC's tile or its projected head/badge (~24 px radius)
  // always reveals the full plaque, even when farther than 2 tiles from the
  // leader; non-hovered distant NPCs keep the small brass dot.
  World3DRenderer.prototype._drawActorTags = function (ctx, world, ts) {
    if (!this._desc || !this._map) return;
    var npcs = world.npcs || [];
    var leader = (typeof world.getLeader === "function") ? world.getLeader() : null;
    var ltx = leader ? leader.tx : -999;
    var lty = leader ? leader.ty : -999;

    for (var n = 0; n < npcs.length; n++) {
      var npc = npcs[n];
      if (!npc.name) continue;
      var nwx = (npc.tx + 0.5) * ts;
      var nwy = (npc.ty + 0.5) * ts;
      var dist = Math.abs(ltx - (npc.tx + 0.5)) + Math.abs(lty - (npc.ty + 0.5));
      var hovered = this._hoverNpcHit(npc, nwx, nwy, ts);
      if (hovered || dist <= 2) {
        // nearest / adjacent, or hovered (T095): the full plaque
        this._drawActorTag(ctx, npc.name, nwx, nwy, SIZE.npc, false, this._labelFadeAlpha("npc:" + npc.name, true));
      } else {
        // far and not hovered: the always-on badge only — a small brass dot pinned over the head
        this._labelFadeAlpha("npc:" + npc.name, false);
        var base = this.camera.project(nwx, nwy, 0);
        var sc = base.scale || 1;
        var drawH = SIZE.npc * ts * sc;
        var Pj = RPG.Render3D.Projection;
        var badgeScale = (this._desc && this._desc.areaType === "overworld") ? Pj.WORLD_HERO_SCALE : (Pj.TOWN_HERO_SCALE || 1.7);
        var by = Math.round(base.y - drawH * badgeScale - Math.max(12, 28 * sc));
        ctx.save();
        ctx.fillStyle = "rgba(163, 131, 74, 0.9)";
        ctx.beginPath();
        ctx.arc(base.x, by - 3, Math.max(2, 2.5 * sc), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(23, 20, 12, 0.8)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
    }
    var mons = world.monsters || [];
    for (var k = 0; k < mons.length; k++) {
      var mon = mons[k];
      if (mon.defeated || mon.spriteKey !== BOSS_KEY || !mon.label) continue;
      var mp = mon.moveProgress === undefined ? 1 : mon.moveProgress;
      var mwx = (mon.prevTx + (mon.tx - mon.prevTx) * mp + 0.5) * ts;
      var mwy = (mon.prevTy + (mon.ty - mon.prevTy) * mp + 0.5) * ts;
      this._drawActorTag(ctx, mon.label, mwx, mwy, SIZE.boss, true, this._labelFadeAlpha("mon:" + mon.label, true));
    }
  };

  // --- the blit + the frame --------------------------------------------------
  // mirror of battle3d.js:455: the GL canvas is GL_SCALE x the logical stage
  // (1920 x 920); drawing it into the 960 x 460 logical rect is 1 : 1 on the
  // wide backing store and a clean half-size filter at DPR 1
  World3DRenderer.prototype._blit3D = function (ctx) {
    var w = this.width || 960, h = this.height || 460;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this._gl.canvas, 0, 0, w, h);
    ctx.restore();
  };

  // D130 / E35-L4: the 3D pass FIRST, then every 2D overlay that stays (tap
  // ring, name plates, actor tags, toasts, weather + vignette, dialogue, the
  // battle transition). While the scene builds — or when `ready` is false —
  // Base paints the whole 2D frame, so the screen is never blank.
  World3DRenderer.prototype.render = function (world, transitionProgress) {
    if (!this.ready || !world || !world.currentMap) {
      return Base.prototype.render.call(this, world, transitionProgress);
    }
    this._pruneLabelFade();
    this._syncGlScale();
    var key = mapKeyFor(world);
    if (!this.ready || !this._built || this._mapKey !== key) {
      this._3dLive = false;
      this._ensureBuilt(world, key);
      return Base.prototype.render.call(this, world, transitionProgress);
    }
    var ctx = this.ctx, m = world.currentMap, ts = m.tileSize;
    var built = this._built, pl = this._player;
    if (RPG.Render.CanvasScale) RPG.Render.CanvasScale.applyTransform(ctx);

    this._3dLive = true;
    this._syncCamera3D(world);
    this._syncActors(world);
    var dt = this.time - this._lastT;
    if (!(dt > 0) || dt > 0.25) dt = 1 / 60;
    this._lastT = this.time;
    built.update(dt);
    this._updateActors(dt);
    // T0104: shadow map frozen — refresh only when actors moved since last frame
    if (!pl.renderer.shadowMap.needsUpdate && this._lastShadowMoved) {
      this._lastShadowMoved = true;
      pl.renderer.shadowMap.needsUpdate = true;
    }
    pl.renderer.info.reset();   // the dev stamp sums this whole frame (scene + ink + tilt)
    pl.outline.render(pl.renderer, built.scene, built.camera);
    this._blit3D(ctx);

    // the 2D overlays, in the 2D pass's own order (worldCanvas.js:660–713)
    this._drawTapPathOverlay(ctx, world, ts);
    if (this.renderMode === "debug") this._drawDebugTileOverlay(ctx, world, m, ts);
    if (world.areaType === "overworld") {
      var wlabels = this._collectWorldLabels(m, ts);
      // F0002: instance plates reveal only near/hovered (T55-B/T095 mirror);
      // the D218 medallion icon stays always-visible via _drawGateIcons below.
      var leaderG = (typeof world.getLeader === "function") ? world.getLeader() : null;
      var gl = this;
      var visLabels = wlabels.filter(function (l) {
        if (!leaderG) return false;
        var ltx = leaderG.tx, lty = leaderG.ty;
        var dxr = Math.max(0, (l.tx || 0) - ltx) + Math.max(0, ltx - ((l.tx || 0) + (l.w || 1) - 1));
        var dyr = Math.max(0, (l.ty || 0) - lty) + Math.max(0, lty - ((l.ty || 0) + (l.h || 1) - 1));
        var near = (dxr + dyr) <= 2;
        var hovered = gl._hoverGateHit(l, ts);
        return near || hovered;
      });
      this._drawNamePlate(ctx, visLabels);
      // D218: the landmark PNG floats as a small icon ABOVE the plate
      this._drawGateIcons(ctx, wlabels, this.time, visLabels);
    }
    this._drawActorTags(ctx, world, ts);
    this._drawToasts(ctx, world, ts);
    this._drawWeatherAndAtmosphere(ctx, world);
    // E72 batch 2 (D264 ✅): the streak drift, over the frame, under any dialog
    if (world.areaType === "overworld") this._drawDrift(ctx, this.time);
    if (world.activeDialog) this._drawDialogBox(ctx, world.activeDialog);
    if (this.renderMode === "debug") this._drawDebugHud(ctx, world);
    if (transitionProgress > 0) this._drawBattleTransition(ctx, transitionProgress);
  };

  // ---- registration --------------------------------------------------------
  // (RPG.Render3D.World3D is world3d.js's scene module, so the renderer takes
  //  its own key: `RPG.Render3D.World3DRenderer.create(canvas)`)
  RPG.Render3D.World3DRenderer = {
    Renderer: World3DRenderer,
    create: function (canvas) { return new World3DRenderer(canvas); },
    // the pure layout, exposed for the smoke test (D88): no THREE, no DOM
    layout: {
      GL_SCALE: GL_SCALE, GL_SCALE_MAX: GL_SCALE_MAX, SHADOW_MAP: SHADOW_MAP, TARGET_LIFT: TARGET_LIFT,
      glScaleFor: glScaleFor,
      SIZE: SIZE, BOSS_KEY: BOSS_KEY, BOSS_LIGHT: BOSS_LIGHT,
      COMPANION_LIGHT: COMPANION_LIGHT, FACE_ROT: FACE_ROT, GATE_ICON: GATE_ICON,
      unitPos: unitPos, unitTile: unitTile, facingRot: facingRot, levelAt: levelAt,
      clonePreset: clonePreset, propPictures: propPictures, mapKeyFor: mapKeyFor,
      openedChestsFor: openedChestsFor,
      // F5 dev look helpers (pure half — the smoke block traces these)
      DEV_CAMS: DEV_CAMS, DEV_CAM_ORDER: DEV_CAM_ORDER, DEV_CAM_LABELS: DEV_CAM_LABELS,
      DEV_TUNE_DEFAULTS: DEV_TUNE_DEFAULTS,
      devStateDefault: devStateDefault, devActive: devActive, devJsonOf: devJsonOf,
      devFmt: devFmt, parseDevQuery: parseDevQuery, devSummary: devSummary
    }
  };
})((window.RPG = window.RPG || {}));

