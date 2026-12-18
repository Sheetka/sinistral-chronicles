(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};
  var Pal = RPG.Render3D.Palette;

  // =========================================================================
  // RENDER3D · MATERIALS (E35, D122 · D131 · D141–D143) — the THIN THREE
  // layer: the surface materials, the light rig, the WebGL renderer and the
  // 1 px ink outline pass.
  //
  // Everything here needs window.THREE (vendor/three.min.js, pinned r147 —
  // D131). The module itself loads headless: THREE is only touched INSIDE the
  // functions, so Node can require the file (validate-art) without a browser.
  //
  //  - makeToonMaterial({ color })  THE diorama surface (D143): a
  //      MeshToonMaterial lit by a 6-step HARD gradient map built from the
  //      palette ladder (deep · lo · low-mid · base · hi-mid · hi), so every
  //      lit face still lands on a palette band — but 6 tones instead of 4,
  //      and it RECEIVES real cast shadows (shadow map) for free.
  //  - makeLightRig({ target, extent, yawDeg })  the 3-light rig (D143): a
  //      shadow-casting key from LIGHT_DIR (world-fixed top-left ~45 deg, the
  //      2D art's rule), a cool ambient fill and a dim back-right rim; yawDeg
  //      turns the whole rig about Y so the light stays screen-top-left when
  //      the camera yaws (D145, the battle lens at -30).
  //  - makeSteppedMaterial({ color })  the ORIGINAL 4-tone ShaderMaterial
  //      (D122) — kept for the A/B comparison on the style sheet.
  //  - makeBlobShadow({ radius, x, z, ... })  the ground shadow (D138): a flat
  //      dark ellipse under a unit / prop, offset to the LOWER-RIGHT (the 2D
  //      art's cast direction). Colour pass ONLY — no depth write, so the
  //      depth-based ink pass never sees it and draws no ring around it.
  //      It now sits under the PNG cutout billboards (D129); real meshes cast
  //      a real shadow through the key light (D143).
  //  - createRenderer(canvas, { width, height })  the crisp 960 x 460 stage
  //      renderer (D142): no antialias, pixel ratio 1, shadow map on.
  //  - createOutlinePass({ width, height, perspective, sampleScale })  renders
  //      the scene into a render target, then draws a full-screen quad over
  //      it: pixels on the FAR side of a depth step become Palette.INK — a
  //      1 px ink ring hugged around the outside of every shape. sampleScale
  //      (D145, default 1) is the render target's multiple of the logical
  //      stage: the step stays one LOGICAL px (sampleScale device texels).
  //      The metric is the second
  //      difference of depth, so a flat plane at ANY slope (the tilted floor)
  //      stays clean and only real silhouette / occlusion steps ink. The
  //      depth buffer is linearised to WORLD distance first, so the same
  //      threshold works for the ortho cameras AND the diorama perspective
  //      lens (D141).
  //      `tiltShift: { top, bottom, radius }` (D159, E35-L4) adds the world
  //      screen's tilt-shift DOF blur — an optional second pass that blurs the
  //      top / bottom bands (uv fractions) and leaves the sharp middle alone.
  //      Omitted = the unchanged battle pipeline (battle3d never passes it).
  // =========================================================================

  // Top-left-front light, the 2D art's rule (E29: "light top-left ~45 deg").
  var LIGHT_DIR = [-0.55, 0.78, 0.45];
  // The rim: from behind-right, low — it catches the silhouette edges the key
  // leaves in its darkest band (D143).
  var RIM_DIR = [0.6, 0.4, -0.7];

  // World units of depth step that draw ink. On the battle camera the floor's
  // own depth gradient is ~0.10 units per buffer px, but the second difference
  // cancels any linear gradient — this only has to beat noise, not the slope
  // (on the perspective floor the residual second difference at the bottom of
  // the frame is ~0.00004 world units, ~900x below this threshold).
  var EDGE_DEPTH_WORLD = 0.035;

  // The 6-tone toon ladder (D143).
  var TOON_STEPS = 6;

  function three() {
    if (typeof window === "undefined" || !window.THREE) {
      throw new Error("Render3D.Materials needs window.THREE (vendor/three.min.js r147)");
    }
    return window.THREE;
  }

  // --- the stepped ramp material --------------------------------------------
  var STEP_VERT = [
    "varying vec3 vWorldNormal;",
    "void main() {",
    "  vWorldNormal = normalize(mat3(modelMatrix) * normal);",
    "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
    "}"
  ].join("\n");

  // The ladder on an axis-aligned box, light = LIGHT_DIR (top-left-front):
  //   top (+Y) 0.739 -> hi · left (-X) 0.521 -> base · front (+Z) 0.426 -> lo ·
  //   right (+X) -0.521 -> deep · back (-Z) -0.426 -> deep.
  var STEP_FRAG = [
    "uniform vec3 uHi;",
    "uniform vec3 uBase;",
    "uniform vec3 uLo;",
    "uniform vec3 uDeep;",
    "uniform vec3 uLightDir;",
    "varying vec3 vWorldNormal;",
    "void main() {",
    "  float d = dot(normalize(vWorldNormal), uLightDir);",
    "  vec3 c = uDeep;",
    "  if (d > 0.62) c = uHi;",
    "  else if (d > 0.47) c = uBase;",
    "  else if (d > 0.0) c = uLo;",
    "  gl_FragColor = vec4(c, 1.0);",
    "}"
  ].join("\n");

  function makeSteppedMaterial(opts) {
    var T = three();
    var o = opts || {};
    var r = Pal.rampVec3(o.color || Pal.COLORS.clay);
    function col(v) { return new T.Color(v[0], v[1], v[2]); }
    return new T.ShaderMaterial({
      uniforms: {
        uHi: { value: col(r.hi) },
        uBase: { value: col(r.base) },
        uLo: { value: col(r.lo) },
        uDeep: { value: col(r.deep) },
        uLightDir: { value: new T.Vector3(LIGHT_DIR[0], LIGHT_DIR[1], LIGHT_DIR[2]).normalize() }
      },
      vertexShader: STEP_VERT,
      fragmentShader: STEP_FRAG,
      side: o.doubleSided ? T.DoubleSide : T.FrontSide
    });
  }

  // --- the 6-step toon material (D143) ---------------------------------------
  // The palette ramp, widened to 6 tones: deep · lo · lo→base · base ·
  // base→hi · hi. Pure hexes — the sheet's gradient map is built from these.
  function toonRamp(hex) {
    var r = Pal.ramp(hex);
    return [
      r.deep,
      r.lo,
      Pal.mix(r.lo, r.base, 0.5),
      r.base,
      Pal.mix(r.base, r.hi, 0.55),
      r.hi
    ];
  }

  function lumOf(hex) {
    var c = Pal.parse(hex);
    return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  }

  // The gradient map MeshToonMaterial samples on dot(N, L) * 0.5 + 0.5: one
  // texel per band (6), NearestFilter, values = the band's luminance RELATIVE
  // to the top band — so the material colour (the ramp's `hi` hex) darkens
  // band by band onto the palette ladder.
  function toonGradient(hex) {
    var T = three();
    var stops = toonRamp(hex);
    var top = lumOf(stops[stops.length - 1]) || 1;
    var data = new Uint8Array(TOON_STEPS * 4);
    for (var i = 0; i < TOON_STEPS; i++) {
      var m = Math.round(Math.min(1, lumOf(stops[i]) / top) * 255);
      data[i * 4] = m; data[i * 4 + 1] = m; data[i * 4 + 2] = m; data[i * 4 + 3] = 255;
    }
    var tex = new T.DataTexture(data, TOON_STEPS, 1, T.RGBAFormat);
    tex.magFilter = T.NearestFilter;
    tex.minFilter = T.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  function makeToonMaterial(opts) {
    var T = three();
    var o = opts || {};
    var hex = o.color || Pal.COLORS.clay;
    return new T.MeshToonMaterial({
      color: new T.Color(Pal.ramp(hex).hi),  // the top band = the palette hi
      gradientMap: o.gradientMap || toonGradient(hex),
      // a per-tile tint baked into a colour attribute (the battle slab checker,
      // L3): vertex colours MULTIPLY the hi colour, so the gradient (built from
      // `color`) still steps the shading
      vertexColors: !!o.vertexColors,
      side: o.doubleSided ? T.DoubleSide : T.FrontSide
    });
  }

  // --- the light rig (D143) --------------------------------------------------
  // key (shadow-casting, LIGHT_DIR) + ambient fill + back-right rim. Built as a
  // Group so a scene adds one object; read the lights off `userData`.
  function normalizeDir(d) {
    var len = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 1;
    return [d[0] / len, d[1] / len, d[2] / len];
  }

  // `yawDeg` (D145): turn the whole rig about the world Y axis. The rig is
  // authored for a camera at yaw 0 (+30 on the battle diorama); when the lens
  // yaws the other way the rig turns with it, so the light stays TOP-LEFT ON
  // SCREEN (the 2D art's rule) whatever the camera does. Omitted = 0 = unchanged.
  function yawDir(d, yawDeg) {
    if (!yawDeg) return d;
    var a = (yawDeg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c];
  }

  function makeLightRig(opts) {
    var T = three();
    var o = opts || {};
    var t = o.target || [0, 0, 0];
    var extent = o.extent || 7;
    var yawDeg = o.yawDeg || 0;
    var g = new T.Group();
    g.name = "LightRig";

    var key = new T.DirectionalLight(0xffffff, o.keyIntensity === undefined ? 0.95 : o.keyIntensity);
    var kd = normalizeDir(yawDir(LIGHT_DIR, yawDeg));
    key.position.set(t[0] + kd[0] * 14, t[1] + kd[1] * 14, t[2] + kd[2] * 14);
    key.target.position.set(t[0], t[1], t[2]);
    key.castShadow = o.castShadow !== false;
    var size = o.shadowMapSize || 1024;
    key.shadow.mapSize.set(size, size);
    key.shadow.camera.left = -extent;
    key.shadow.camera.right = extent;
    key.shadow.camera.top = extent;
    key.shadow.camera.bottom = -extent;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 32;
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.03;
    g.add(key);
    g.add(key.target);

    var ambient = new T.AmbientLight(0xdfe7f2, o.ambientIntensity === undefined ? 0.24 : o.ambientIntensity);
    g.add(ambient);

    var rim = new T.DirectionalLight(0x9fb6d8, o.rimIntensity === undefined ? 0.28 : o.rimIntensity);
    var rd = normalizeDir(yawDir(RIM_DIR, yawDeg));
    rim.position.set(t[0] + rd[0] * 12, t[1] + rd[1] * 12, t[2] + rd[2] * 12);
    rim.target.position.set(t[0], t[1], t[2]);
    g.add(rim);
    g.add(rim.target);

    g.userData.key = key;
    g.userData.ambient = ambient;
    g.userData.rim = rim;
    return g;
  }

  // --- the blob shadow (D138) -----------------------------------------------
  // Screen right = +X, screen down = +Z on the world camera (yaw 0), so the
  // lower-right offset of the 2D art (D97/D98) is (+X, +Z).
  var BLOB_OFFSET = Object.freeze({ x: 0.16, z: 0.11 });

  function makeBlobShadow(opts) {
    var T = three();
    var o = opts || {};
    var radius = o.radius || 0.34;
    var mesh = new T.Mesh(
      new T.CircleGeometry(radius, 12),
      new T.MeshBasicMaterial({ color: o.color || Pal.COLORS.night, depthWrite: false })
    );
    // lay the disc flat on the ground; after the -90 deg X turn its local Y is
    // world Z, so the Y scale squashes it into an ellipse along the depth axis
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.set(1, o.squash || 0.72, 1);
    mesh.position.set(
      (o.x || 0) + (o.offsetX === undefined ? BLOB_OFFSET.x : o.offsetX),
      o.y === undefined ? 0.006 : o.y,
      (o.z || 0) + (o.offsetZ === undefined ? BLOB_OFFSET.z : o.offsetZ)
    );
    mesh.userData.noInk = true;
    mesh.renderOrder = 1; // after the ground, before nothing in particular: no depth write
    return mesh;
  }

  // --- the crisp stage renderer (D142) --------------------------------------
  function createRenderer(canvas, opts) {
    var T = three();
    var o = opts || {};
    var r = new T.WebGLRenderer({
      canvas: canvas,
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: !!o.preserveDrawingBuffer
    });
    r.setPixelRatio(1);
    // updateStyle = false: canvas.width / height become the drawing buffer
    // (960 x 460 by default); the page owns the CSS size.
    r.setSize(o.width || 960, o.height || 460, false);
    // D143: real cast shadows, hard-edged (BasicShadowMap = no PCF blur, the
    // shadow keeps the stepped look).
    r.shadowMap.enabled = o.shadows !== false;
    r.shadowMap.type = T.BasicShadowMap;
    return r;
  }

  // --- the 1 px ink outline pass --------------------------------------------
  var QUAD_VERT = [
    "varying vec2 vUv;",
    "void main() {",
    "  vUv = uv;",
    "  gl_Position = vec4(position.xy, 0.0, 1.0);",
    "}"
  ].join("\n");

  var OUTLINE_FRAG = [
    "uniform sampler2D tColor;",
    "uniform sampler2D tDepth;",
    "uniform vec2 uTexel;",
    "uniform vec3 uInk;",
    "uniform float uStep;",     // world units of depth step that inks
    "uniform float uPersp;",    // 1 = perspective depth buffer (non-linear)
    "uniform float uNear;",
    "uniform float uFar;",
    "varying vec2 vUv;",
    // distance from the camera in WORLD units, whatever the lens (D141): ortho
    // depth is already linear, a perspective depth buffer is linearised here.
    "float distAt(vec2 uv) {",
    "  float d = texture2D(tDepth, uv).x;",
    "  if (uPersp > 0.5) return (uNear * uFar) / (uFar - (uFar - uNear) * d);",
    "  return uNear + d * (uFar - uNear);",
    "}",
    "void main() {",
    "  vec3 col = texture2D(tColor, vUv).rgb;",
    "  float c = distAt(vUv);",
    // second difference along x and y: zero on a flat plane (any slope), big at a step
    "  float lx = distAt(vUv - vec2(uTexel.x, 0.0)) + distAt(vUv + vec2(uTexel.x, 0.0)) - 2.0 * c;",
    "  float ly = distAt(vUv - vec2(0.0, uTexel.y)) + distAt(vUv + vec2(0.0, uTexel.y)) - 2.0 * c;",
    // the centre is the FAR side of the step when the second difference is negative
    "  float edge = step(uStep, max(max(-lx, -ly), 0.0));",
    "  gl_FragColor = vec4(mix(col, uInk, edge), 1.0);",
    "}"
  ].join("\n");

  // D159 (E35-L4): the tilt-shift DOF blur — an optional second pass over the
  // inked frame. The top / bottom bands (uv fractions) are blurred with an
  // 8-tap + centre disc; the sharp middle pays for ONE colour fetch (the `if`
  // skips every tap when band == 0). World screen only — the battle pass never
  // passes `tiltShift`, so its pipeline is unchanged.
  var TILT_FRAG = [
    "uniform sampler2D tColor;",
    "uniform vec2 uTexel;",
    "uniform float uTop;",      // top band height as a uv fraction (0 = off)
    "uniform float uBottom;",   // bottom band height (0 = off)
    "uniform float uRadius;",   // blur radius in render-target texels
    "varying vec2 vUv;",
    "vec3 tap(float x, float y) { return texture2D(tColor, vUv + vec2(x, y) * uTexel * uRadius).rgb; }",
    "void main() {",
    "  vec3 c = texture2D(tColor, vUv).rgb;",
    "  float band = 0.0;",
    "  if (uTop > 0.0) band = max(band, smoothstep(1.0 - uTop, 1.0, vUv.y));",
    "  if (uBottom > 0.0) band = max(band, 1.0 - smoothstep(0.0, uBottom, vUv.y));",
    "  if (band > 0.0) {",
    "    vec3 s = c * 0.2",
    "      + (tap(-1.0, 0.0) + tap(1.0, 0.0) + tap(0.0, -1.0) + tap(0.0, 1.0)) * 0.15",
    "      + (tap(-0.7, -0.7) + tap(0.7, -0.7) + tap(-0.7, 0.7) + tap(0.7, 0.7)) * 0.05;",
    "    c = mix(c, s, band);",
    "  }",
    "  gl_FragColor = vec4(c, 1.0);",
    "}"
  ].join("\n");

  // `sampleScale` (D145): when the scene is rendered at N x the logical stage
  // (the battle renderer's GL_SCALE), the second difference must still step ONE
  // LOGICAL pixel — N device texels — or the ink ring reads thinner and picks
  // up sub-pixel noise. Default 1 = the shipped 1:1 pass, untouched.
  function createOutlinePass(opts) {
    var T = three();
    var Pj = RPG.Render3D.Projection;
    var o = opts || {};
    var w = o.width || 960, h = o.height || 460;
    var sample = (typeof o.sampleScale === "number" && o.sampleScale > 0) ? o.sampleScale : 1;
    var near = o.near !== undefined ? o.near : (Pj ? Pj.NEAR : 0.5);
    var far = o.far !== undefined ? o.far : (Pj ? Pj.FAR : 40);

    var rt = new T.WebGLRenderTarget(w, h, {
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
      format: T.RGBAFormat,
      type: T.UnsignedByteType,
      depthBuffer: true,
      stencilBuffer: false
    });
    rt.texture.generateMipmaps = false;
    // UnsignedIntType → DEPTH_COMPONENT24 (r147 warns + downgrades if the
    // default UnsignedByteType is left in place).
    var depthTex = new T.DepthTexture(w, h, T.UnsignedIntType);
    depthTex.minFilter = T.NearestFilter;
    depthTex.magFilter = T.NearestFilter;
    rt.depthTexture = depthTex;

    var material = new T.ShaderMaterial({
      uniforms: {
        tColor: { value: rt.texture },
        tDepth: { value: depthTex },
        uTexel: { value: new T.Vector2(sample / w, sample / h) },
        uInk: { value: new T.Color(Pal.INK) },
        uStep: { value: o.depthWorld !== undefined ? o.depthWorld : EDGE_DEPTH_WORLD },
        uPersp: { value: o.perspective ? 1 : 0 },
        uNear: { value: near },
        uFar: { value: far }
      },
      vertexShader: QUAD_VERT,
      fragmentShader: OUTLINE_FRAG,
      depthTest: false,
      depthWrite: false
    });

    var quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    var quadScene = new T.Scene();
    quadScene.add(quad);
    var quadCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // D159: the optional tilt-shift pass (world screen only) — the ink quad
    // renders into rt2, then the tilt quad blits rt2 to the canvas
    var tilt = o.tiltShift && ((o.tiltShift.top || 0) > 0 || (o.tiltShift.bottom || 0) > 0) ? o.tiltShift : null;
    var rt2 = null, tiltScene = null, tiltMat = null, tiltQuad = null;
    if (tilt) {
      rt2 = new T.WebGLRenderTarget(w, h, {
        minFilter: T.NearestFilter, magFilter: T.NearestFilter,
        format: T.RGBAFormat, type: T.UnsignedByteType,
        depthBuffer: false, stencilBuffer: false
      });
      rt2.texture.generateMipmaps = false;
      tiltMat = new T.ShaderMaterial({
        uniforms: {
          tColor: { value: rt.texture },
          uTexel: { value: new T.Vector2(1 / w, 1 / h) },
          uTop: { value: tilt.top || 0 },
          uBottom: { value: tilt.bottom || 0 },
          uRadius: { value: tilt.radius || 4 }
        },
        vertexShader: QUAD_VERT,
        fragmentShader: TILT_FRAG,
        depthTest: false,
        depthWrite: false
      });
      tiltQuad = new T.Mesh(new T.PlaneGeometry(2, 2), tiltMat);
      tiltQuad.frustumCulled = false;
      tiltScene = new T.Scene();
      tiltScene.add(tiltQuad);
    }

    return {
      target: rt,
      depthTexture: depthTex,
      scene: quadScene,
      camera: quadCamera,
      material: material,
      tiltShift: !!tilt,
      // scene -> render target -> ink quad -> (tilt quad) -> canvas
      render: function (renderer, worldScene, worldCamera) {
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(worldScene, worldCamera);
        if (!tilt) {
          renderer.setRenderTarget(null);
          renderer.render(quadScene, quadCamera);
          return;
        }
        renderer.setRenderTarget(rt2);
        renderer.clear();
        renderer.render(quadScene, quadCamera);
        renderer.setRenderTarget(null);
        renderer.render(tiltScene, quadCamera);
      },
      dispose: function () {
        rt.dispose();
        depthTex.dispose();
        material.dispose();
        quad.geometry.dispose();
        if (rt2) rt2.dispose();
        if (tiltMat) tiltMat.dispose();
        if (tiltQuad) tiltQuad.geometry.dispose();
      }
    };
  }

  RPG.Render3D.Materials = {
    LIGHT_DIR: LIGHT_DIR,
    RIM_DIR: RIM_DIR,
    EDGE_DEPTH_WORLD: EDGE_DEPTH_WORLD,
    TOON_STEPS: TOON_STEPS,
    BLOB_OFFSET: BLOB_OFFSET,
    toonRamp: toonRamp,
    toonGradient: toonGradient,
    makeToonMaterial: makeToonMaterial,
    makeLightRig: makeLightRig,
    makeSteppedMaterial: makeSteppedMaterial,
    makeBlobShadow: makeBlobShadow,
    createRenderer: createRenderer,
    createOutlinePass: createOutlinePass
  };
})((window.RPG = window.RPG || {}));

