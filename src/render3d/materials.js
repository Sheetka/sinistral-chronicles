(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};
  var Pal = RPG.Render3D.Palette;

  // =========================================================================
  // RENDER3D · MATERIALS (E35, D122/D131) — the THIN THREE layer: the stepped
  // ramp material, the low-res WebGL renderer and the 1 px ink outline pass.
  //
  // Everything here needs window.THREE (vendor/three.min.js, pinned r147 —
  // D131). The module itself loads headless: THREE is only touched INSIDE the
  // functions, so Node can require the file (validate-art) without a browser.
  //
  //  - makeSteppedMaterial({ color })  a ShaderMaterial that lights with a
  //      4-tone HARD ladder (deep / lo / base / hi) from Palette.ramp() — no
  //      smooth shading, so every lit face lands on a palette hex (D122).
  //      The light is fixed in WORLD space, top-left ~45 deg — the same rule
  //      the 2D art follows (E29 style-sheet lock), so a hero reads the same
  //      whichever way it faces.
  //  - makeBlobShadow({ radius, x, z, ... })  the ground shadow (D138): a flat
  //      dark ellipse under a unit / prop, offset to the LOWER-RIGHT (the 2D
  //      art's cast direction). Colour pass ONLY — no depth write, so the
  //      depth-based ink pass never sees it and draws no ring around it.
  //  - createRenderer(canvas, { width, height })  the low-res buffer renderer
  //      (480 x 230, D122): no antialias, pixel ratio 1 — the CSS upscale is
  //      nearest-neighbour (the page sets image-rendering: pixelated).
  //  - createOutlinePass({ width, height })  renders the scene into a render
  //      target, then draws a full-screen quad over it: pixels on the FAR side
  //      of a depth step become Palette.INK — a 1 px ink ring hugged around
  //      the outside of every shape. The metric is the second difference of
  //      depth, so a flat plane at ANY slope (the tilted floor) stays clean
  //      and only real silhouette / occlusion steps ink. Because the camera
  //      is ORTHOGRAPHIC the depth buffer is linear — no perspective maths.
  // =========================================================================

  // Top-left-front light, the 2D art's rule (E29: "light top-left ~45 deg").
  var LIGHT_DIR = [-0.55, 0.78, 0.45];

  // World units of depth step that draw ink. On the battle camera the floor's
  // own depth gradient is ~0.10 units per buffer px, but the second difference
  // cancels any linear gradient — this only has to beat noise, not the slope.
  var EDGE_DEPTH_WORLD = 0.035;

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

  // --- the low-res buffer renderer (D122) -----------------------------------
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
    // (480 x 230); the page owns the CSS size (nearest upscale).
    r.setSize(o.width || 480, o.height || 230, false);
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
    "uniform float uStep;",
    "varying vec2 vUv;",
    "float depthAt(vec2 uv) { return texture2D(tDepth, uv).x; }",
    "void main() {",
    "  vec3 col = texture2D(tColor, vUv).rgb;",
    "  float c = depthAt(vUv);",
    // second difference along x and y: zero on a flat plane (any slope), big at a step
    "  float lx = depthAt(vUv - vec2(uTexel.x, 0.0)) + depthAt(vUv + vec2(uTexel.x, 0.0)) - 2.0 * c;",
    "  float ly = depthAt(vUv - vec2(0.0, uTexel.y)) + depthAt(vUv + vec2(0.0, uTexel.y)) - 2.0 * c;",
    // the centre is the FAR side of the step when the second difference is negative
    "  float edge = step(uStep, max(max(-lx, -ly), 0.0));",
    "  gl_FragColor = vec4(mix(col, uInk, edge), 1.0);",
    "}"
  ].join("\n");

  function createOutlinePass(opts) {
    var T = three();
    var Pj = RPG.Render3D.Projection;
    var o = opts || {};
    var w = o.width || 480, h = o.height || 230;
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
        uTexel: { value: new T.Vector2(1 / w, 1 / h) },
        uInk: { value: new T.Color(Pal.INK) },
        uStep: { value: (o.depthWorld !== undefined ? o.depthWorld : EDGE_DEPTH_WORLD) / (far - near) }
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

    return {
      target: rt,
      depthTexture: depthTex,
      scene: quadScene,
      camera: quadCamera,
      material: material,
      // scene -> render target -> ink quad -> canvas
      render: function (renderer, worldScene, worldCamera) {
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(worldScene, worldCamera);
        renderer.setRenderTarget(null);
        renderer.render(quadScene, quadCamera);
      },
      dispose: function () {
        rt.dispose();
        depthTex.dispose();
        material.dispose();
        quad.geometry.dispose();
      }
    };
  }

  RPG.Render3D.Materials = {
    LIGHT_DIR: LIGHT_DIR,
    EDGE_DEPTH_WORLD: EDGE_DEPTH_WORLD,
    BLOB_OFFSET: BLOB_OFFSET,
    makeSteppedMaterial: makeSteppedMaterial,
    makeBlobShadow: makeBlobShadow,
    createRenderer: createRenderer,
    createOutlinePass: createOutlinePass
  };
})((window.RPG = window.RPG || {}));

