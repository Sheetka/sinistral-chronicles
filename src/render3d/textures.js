(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · TEXTURE STORE (E35-L3 bug 2, D156) — the embedded-picture loader.
  //
  // Over file:// an <img src="assets/sprites/…png"> cannot be uploaded as a
  // WebGL texture (the upload throws SecurityError — the image taints the
  // texture), so every picture the 3D battle pass draws — the monster / Wayay
  // cutouts and the 3 arena backdrops — ships as assets/textures/<name>.js:
  // the same PNG bytes as base64 + one register() call, written by
  // scripts/embed-textures.js. This is the D125 route, one data file per
  // picture: the page never fetches, it injects the file as a classic <script>
  // on first need (loaded lazily — no <script> tag in index.html) and hands
  // the plain-Image path a data: URL, which never taints the texture.
  //
  // The plain-Image path stays as the fallback (a dev server / http://): a url
  // that is not a packed picture resolves to null and the caller loads the PNG
  // as before. Headless-safe like modelRegistry.js — no DOM is touched until
  // load() needs to inject a file, so Node (smoke test) can run this module.
  //
  //  - register(name, entry)  store the embedded bytes + stats (called by the
  //      generated assets/textures/<name>.js; a file that runs BEFORE this
  //      module queues into __pending and is drained here at load time)
  //  - has(name) / names()    is the embedded file loaded / which ones are
  //  - info(name)             the stats: source, bytes, width, height (+ data)
  //  - keyOf(url)             "assets/sprites/monsters/enemy_slime.png" →
  //      "enemy_slime" (the basename without its extension)
  //  - packedNames()          the names a data file exists for — derived from
  //      SpriteAssets (MONSTER_KEYS · their _back views · BACKDROPS), the same
  //      lists scripts/embed-textures.js packs
  //  - isPacked(name)
  //  - dataUrl(name)          "data:image/png;base64,…" or null
  //  - url(name)              assets/textures/<name>.js?v=<version tag>
  //  - load(url)              Promise<data-url | null>: ensure the picture is
  //      registered (inject the classic script if not) and resolve its data
  //      URL, or null when the url is not a packed picture / cannot be loaded
  //      — never rejects (the caller keeps the plain-Image path)
  //  - reset()                test helper: forget everything registered.
  // =========================================================================

  var TEXTURE_DIR = "assets/textures/";

  var R = RPG.Render3D.TextureStore = RPG.Render3D.TextureStore || {};
  var queued = R.__pending || [];

  var entries = {};   // name -> the registered entry (data = base64 string)
  var pending = {};   // name -> the in-flight inject promise

  // --- the registry ----------------------------------------------------------
  function register(name, entry) {
    if (!name || !entry || typeof entry.data !== "string" || !entry.data.length) {
      throw new Error("Render3D.TextureStore.register(name, entry) needs a name + an embedded data string");
    }
    entries[name] = entry;
    return entries[name];
  }

  function has(name) { return !!entries[name]; }

  function names() { return Object.keys(entries); }

  function info(name) {
    var e = entries[name];
    if (!e) return null;
    return { name: e.name || name, source: e.source || "", bytes: e.bytes || 0, width: e.width || 0, height: e.height || 0, data: e.data };
  }

  // "assets/sprites/monsters/enemy_slime.png" -> "enemy_slime"
  function keyOf(url) {
    if (!url || typeof url !== "string" || url.indexOf("data:") === 0) return null;
    var clean = url.split("?")[0].split("#")[0];
    var base = clean.substring(clean.lastIndexOf("/") + 1);
    var key = base.replace(/\.[A-Za-z0-9]+$/, "");
    return key || null;
  }

  // the names scripts/embed-textures.js packs — read from SpriteAssets so the
  // pack set can never drift from the shipped sprites (D156)
  function packedNames() {
    var SA = RPG.Render && RPG.Render.SpriteAssets;
    var out = {};
    if (!SA) return out;
    (SA.MONSTER_KEYS || []).forEach(function (k) { out[k] = true; });
    (SA.MONSTER_BACKS || []).forEach(function (k) { out[k + "_back"] = true; });
    var bd = SA.BACKDROPS || {};
    Object.keys(bd).forEach(function (theme) { out[bd[theme]] = true; });
    // E35-L4: the world pass's pictures — the 3 gates (2 frames) + the 6 props
    (typeof SA.worldTextures === "function" ? SA.worldTextures() : []).forEach(function (e) { out[e.name] = true; });
    // Ticket 33 Batch 2: the 4 seamless tileable surface textures (512x512)
    var surf = SA.SURFACES || {};
    Object.keys(surf).forEach(function (k) {
      // name = file stem without .png
      var nm = surf[k].split("/").pop().replace(/\.png$/i, "");
      out[nm] = true;
    });
    return out;
  }

  function isPacked(name) { return !!name && packedNames()[name] === true; }

  function dataUrl(name) {
    var e = entries[name];
    return e && e.data ? "data:image/png;base64," + e.data : null;
  }

  // assets/textures/<name>.js?v=<tag> — same cache-buster rule as index.html
  function url(name) {
    var tag = RPG.VERSION && RPG.VERSION.tag ? String(RPG.VERSION.tag).replace(/^v/, "") : "";
    return TEXTURE_DIR + name + ".js" + (tag ? "?v=" + tag : "");
  }

  // --- the lazy classic-script loader (D125 / D156) --------------------------
  function inject(name) {
    if (typeof document === "undefined" || !document.createElement) {
      return Promise.reject(new Error("Render3D.TextureStore cannot lazy-load " + name + " without a DOM"));
    }
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = url(name); // a classic <script> tag: the only route over file:// (D125)
      s.async = true;
      s.onload = function () {
        if (has(name)) resolve(entries[name]);
        else reject(new Error("Render3D.TextureStore loaded " + s.src + " but it registered no \"" + name + "\" entry"));
      };
      s.onerror = function () {
        reject(new Error("Render3D.TextureStore could not load " + s.src));
      };
      var host = document.head || document.body || document.documentElement;
      if (!host || !host.appendChild) { reject(new Error("Render3D.TextureStore found no element to append the script to")); return; }
      host.appendChild(s);
    });
  }

  function ensure(name) {
    if (entries[name]) return Promise.resolve(entries[name]);
    if (!pending[name]) pending[name] = inject(name);
    return pending[name];
  }

  // the one call the renderer makes: a packed picture → its data: URL, anything
  // else (a hero PNG, a scratch page image) → null so the plain Image loads it
  function load(uri) {
    var key = keyOf(uri);
    if (!key || !isPacked(key)) return Promise.resolve(null);
    if (entries[key]) return Promise.resolve(dataUrl(key));
    return ensure(key).then(function () { return dataUrl(key); }, function () { return null; });
  }

  function reset() {
    entries = {};
    pending = {};
  }

  // the module surface (mutates the object a not-yet-loaded texture script may
  // have created for its queue), then drains anything queued before us.
  R.TEXTURE_DIR = TEXTURE_DIR;
  R.register = register;
  R.has = has;
  R.names = names;
  R.info = info;
  R.keyOf = keyOf;
  R.packedNames = packedNames;
  R.isPacked = isPacked;
  R.dataUrl = dataUrl;
  R.url = url;
  R.load = load;
  R.reset = reset;
  R.__pending = null;
  queued.forEach(function (p) { register(p[0], p[1]); });
})((window.RPG = window.RPG || {}));
