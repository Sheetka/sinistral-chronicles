(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · MODEL REGISTRY (E35, D125) — the embedded-model loader.
  //
  // Every mesh ships as assets/models/<name>.glb (Blender source, D140) PLUS
  // assets/models/<name>.js (the same bytes as base64 + one register() call,
  // written by scripts/convert-3d-model.js). `file://` blocks fetch(), so the
  // page NEVER fetches: it injects the embedded file as a classic <script>
  // on first need (the lazy loader below), and this registry decodes the
  // base64 back to an ArrayBuffer for vendor/GLTFLoader.js (r147) parse().
  //
  // Headless-safe like materials.js / billboards.js: THREE is only touched
  // INSIDE load(), and the base64 decoder has its own table, so Node can run
  // this file (validate-art / smoke-test) without a browser or window.THREE.
  //
  //  - register(name, entry)  store the embedded bytes + stats (called by the
  //      generated assets/models/<name>.js; a script that runs BEFORE this
  //      module queues into __pending and is drained here at load time)
  //  - has(name) / names()    is the embedded file loaded / which ones are
  //  - info(name)             the stats: bytes, tris, joints, meshes,
  //      materials, clips [{ name, duration, interpolation }] (+ data)
  //  - url(name)              assets/models/<name>.js?v=<version tag>
  //  - decode(b64)            base64 -> Uint8Array (atob in the page, a local
  //      table headless — the pure function the tests assert)
  //  - loaded(name)           the parsed { name, root, animations } or null
  //  - load(name)             Promise: ensure registered (inject the classic
  //      script if not) -> decode -> GLTFLoader.parse() -> cached result.
  //      Rejects with a clear message without window.THREE + THREE.GLTFLoader.
  //  - reset()                test helper: forget everything registered.
  // =========================================================================

  var MODEL_DIR = "assets/models/";

  var R = RPG.Render3D.ModelRegistry = RPG.Render3D.ModelRegistry || {};
  var queued = R.__pending || [];

  var entries = {};   // name -> the registered entry (data = base64 string)
  var parsed = {};    // name -> { name, root, animations }
  var pending = {};   // name -> the in-flight inject promise

  // --- base64 -> bytes (pure; atob when the page has it) --------------------
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var LOOKUP = null;
  function lookup() {
    if (LOOKUP) return LOOKUP;
    LOOKUP = [];
    for (var i = 0; i < 128; i++) LOOKUP[i] = -1;
    for (var j = 0; j < B64.length; j++) LOOKUP[B64.charCodeAt(j)] = j;
    return LOOKUP;
  }

  function decode(b64) {
    var s = String(b64 || "").replace(/[^A-Za-z0-9+/]/g, "");
    var out = new Uint8Array(Math.floor(s.length * 3 / 4));
    if (typeof atob === "function") {
      var bin = atob(s);
      if (bin.length === out.length) {
        for (var k = 0; k < bin.length; k++) out[k] = bin.charCodeAt(k);
        return out;
      }
    }
    var look = lookup(), o = 0, i = 0, n = s.length;
    while (i < n) {
      var c0 = look[s.charCodeAt(i++)], c1 = look[s.charCodeAt(i++)];
      var c2 = i < n ? look[s.charCodeAt(i++)] : -1;
      var c3 = i < n ? look[s.charCodeAt(i++)] : -1;
      out[o++] = (c0 << 2) | (c1 >> 4);
      if (c2 >= 0) out[o++] = ((c1 & 15) << 4) | (c2 >> 2);
      if (c3 >= 0) out[o++] = ((c2 & 3) << 6) | c3;
    }
    return o === out.length ? out : out.slice(0, o);
  }

  // --- the registry ----------------------------------------------------------
  function register(name, entry) {
    if (!name || !entry || typeof entry.data !== "string" || !entry.data.length) {
      throw new Error("Render3D.ModelRegistry.register(name, entry) needs a name + an embedded data string");
    }
    entries[name] = entry;
    return entries[name];
  }

  function has(name) { return !!entries[name]; }

  function names() { return Object.keys(entries); }

  function info(name) {
    var e = entries[name];
    if (!e) return null;
    return {
      name: e.name || name,
      source: e.source || "",
      bytes: e.bytes || 0,
      tris: e.tris || 0,
      joints: e.joints || 0,
      meshes: (e.meshes || []).slice(),
      materials: (e.materials || []).slice(),
      clips: (e.clips || []).map(function (c) { return { name: c.name, duration: c.duration, interpolation: c.interpolation }; }),
      data: e.data
    };
  }

  // assets/models/<name>.js?v=<tag> — same cache-buster rule as index.html
  function url(name) {
    var tag = RPG.VERSION && RPG.VERSION.tag ? String(RPG.VERSION.tag).replace(/^v/, "") : "";
    return MODEL_DIR + name + ".js" + (tag ? "?v=" + tag : "");
  }

  function loaded(name) { return parsed[name] || null; }

  // --- the lazy classic-script loader (D125) ---------------------------------
  function three() {
    if (typeof window === "undefined" || !window.THREE || !window.THREE.GLTFLoader) {
      throw new Error("Render3D.ModelRegistry needs window.THREE + THREE.GLTFLoader (vendor/three.min.js + vendor/GLTFLoader.js r147)");
    }
    return window.THREE;
  }

  function inject(name) {
    if (typeof document === "undefined" || !document.createElement) {
      return Promise.reject(new Error("Render3D.ModelRegistry cannot lazy-load " + name + " without a DOM"));
    }
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = url(name); // a classic <script> tag: the only route over file:// (D125)
      s.async = true;
      s.onload = function () {
        if (has(name)) resolve(entries[name]);
        else reject(new Error("Render3D.ModelRegistry loaded " + s.src + " but it registered no \"" + name + "\" entry"));
      };
      s.onerror = function () {
        reject(new Error("Render3D.ModelRegistry could not load " + s.src));
      };
      var host = document.head || document.body || document.documentElement;
      if (!host || !host.appendChild) { reject(new Error("Render3D.ModelRegistry found no element to append the script to")); return; }
      host.appendChild(s);
    });
  }

  function ensure(name) {
    if (entries[name]) return Promise.resolve(entries[name]);
    if (!pending[name]) pending[name] = inject(name);
    return pending[name];
  }

  function load(name) {
    if (parsed[name]) return Promise.resolve(parsed[name]);
    return ensure(name).then(function (entry) {
      var T = three();
      var bytes = decode(entry.data);
      var loader = new T.GLTFLoader();
      return new Promise(function (resolve, reject) {
        loader.parse(bytes.buffer, "", function (gltf) {
          parsed[name] = { name: name, root: gltf.scene, animations: gltf.animations || [] };
          resolve(parsed[name]);
        }, function (err) {
          reject(new Error("Render3D.ModelRegistry: GLTFLoader could not parse " +
            (entry.source || name) + ": " + (err && err.message ? err.message : err)));
        });
      });
    });
  }

  function reset() {
    entries = {};
    parsed = {};
    pending = {};
  }

  // the module surface (mutates the object a not-yet-loaded model script may
  // have created for its queue), then drains anything queued before us.
  R.MODEL_DIR = MODEL_DIR;
  R.register = register;
  R.has = has;
  R.names = names;
  R.info = info;
  R.url = url;
  R.decode = decode;
  R.loaded = loaded;
  R.load = load;
  R.reset = reset;
  R.__pending = null;
  queued.forEach(function (p) { register(p[0], p[1]); });
})((window.RPG = window.RPG || {}));
