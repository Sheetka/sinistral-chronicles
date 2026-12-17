(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · BILLBOARDS (E35, D129 / D139) — the per-asset cutout fallback.
  //
  // Where the model registry has no mesh yet, the scene draws the shipped Comfy
  // PNG as a CAMERA-FACING QUAD inside the 3D scene (D139): depth-sorted with
  // the meshes, never tilted into the ground plane, and SKIPPED BY THE INK
  // PASS — it writes no depth, so the depth-based outline pass never sees it
  // and the PNG keeps its own baked outline with no ring added around it.
  //
  // Thin THREE layer like materials.js: THREE is only touched INSIDE the
  // functions, so Node can require the file (validate-art) without a browser.
  //
  //  - textureFromUrl(url, callback)  load a PNG through a plain Image (never
  //      THREE's Loader: it sets crossOrigin="anonymous", which makes file://
  //      pages fail) and return a nearest-filtered THREE.Texture.
  //  - loadTexture(url)  Promise wrapper for awaiters. D156: a battle picture
  //      (a monster / Wayay cutout, an arena backdrop) is first asked of
  //      RPG.Render3D.TextureStore, which hands back the embedded base64 data
  //      URL (assets/textures/<name>.js, injected as a classic <script>) —
  //      over file:// a plain <img> taints the WebGL texture upload. Anything
  //      the store does not pack keeps the plain-Image path, and a picture
  //      that is packed but cannot be loaded falls back to its PNG url too.
  //  - makeCutout(url, { width, height })  a quad whose ORIGIN IS AT ITS FEET
  //      (the quad's centre sits height / 2 above its position — bible §14.1):
  //      nearest-filtered, alpha-tested so only the sprite draws, no depth
  //      write (D139). `width` defaults to height * 0.9.
  //  - faceCamera(object, camera)  copy the camera's orientation onto the quad.
  //      The locked ortho camera never moves (D121), so L3 / L4 call this once
  //      when the scene is built; a per-frame call is harmless too.
  // =========================================================================

  function three() {
    if (typeof window === "undefined" || !window.THREE) {
      throw new Error("Render3D.Billboards needs window.THREE (vendor/three.min.js r147)");
    }
    return window.THREE;
  }

  function textureFromUrl(url, callback) {
    var T = three();
    var tex = new T.Texture();
    tex.magFilter = T.NearestFilter;
    tex.minFilter = T.NearestFilter;
    tex.generateMipmaps = false;
    var img = new Image();
    img.onload = function () {
      tex.image = img;
      tex.needsUpdate = true;
      if (typeof callback === "function") callback(tex);
    };
    img.onerror = function () {
      if (typeof callback === "function") callback(null, new Error("could not load " + url));
    };
    img.src = url;
    return tex;
  }

  function loadTexture(url) {
    // D156: the embedded base64 data URL (file://-safe) wins; null = not packed
    var TS = RPG.Render3D && RPG.Render3D.TextureStore;
    var packed = TS && typeof TS.load === "function" ? TS.load(url) : null;
    return Promise.resolve(packed).then(function (dataUrl) {
      var src = dataUrl || url; // the packed data first, the plain PNG as fallback
      return new Promise(function (resolve, reject) {
        textureFromUrl(src, function (tex, err) {
          if (err || !tex) reject(err || new Error("could not load " + url));
          else resolve(tex);
        });
      });
    });
  }

  function makeCutout(url, opts) {
    var T = three();
    var o = opts || {};
    var h = o.height || 1.5;
    var w = o.width || h * 0.9;
    // url OR an already-loaded THREE.Texture (the style sheet awaits every PNG
    // before its first render, so no frame is ever drawn with a blank texture)
    var tex = url && url.isTexture ? url : textureFromUrl(url);
    var mat = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.5,
      depthWrite: false, // D139: the ink pass reads depth — a cutout must not ink
      side: T.DoubleSide
    });
    var mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    mesh.position.set(o.x || 0, h * 0.5, o.z || 0);
    mesh.userData.noInk = true;
    mesh.userData.cutout = true;
    mesh.userData.cutoutSize = { width: w, height: h };
    return mesh;
  }

  function faceCamera(object, camera) {
    if (object && camera) object.quaternion.copy(camera.quaternion);
    return object;
  }

  RPG.Render3D.Billboards = {
    textureFromUrl: textureFromUrl,
    loadTexture: loadTexture,
    makeCutout: makeCutout,
    faceCamera: faceCamera
  };
})((window.RPG = window.RPG || {}));
