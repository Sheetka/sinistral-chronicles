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
  //  - createRenderer(canvas, { width, height, antialias, pixelRatio,
  //      shadowMapType })  the crisp stage renderer (D142): defaults are the
  //      D142 look (no antialias, pixel ratio 1, BasicShadowMap) — world and
  //      battle opt into T0198 polish via { antialias: true,
  //      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
  //      shadowMapType: THREE.PCFSoftShadowMap }).
  //  - Mat.getMaxAniso()  the renderer's anisotropy cap (set by createRenderer;
  //      surfaceTexture() locks ground/surface textures to it).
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
  // T0198: anisotropy cap for surface textures (set by createRenderer once the
  // GL context exists; 0 = anisotropy off)
  var MAX_ANISO = 0;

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

  // E69 (D224): dot(normal, up) step read — the ground material shades a top
  // face (normal near +Y) by stepping toward a lighter band, while side faces
  // keep their stepped tone. This keeps edge readability on flat tops without
  // smoothing any slope.
  function toonGradientStepRead(hex) {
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
    var useStepRead = !!o.stepRead;         // E69 D224: dot(normal, up) step
    var stepReadStrength = o.stepReadStrength !== undefined ? o.stepReadStrength : 0.6;
    // Ticket 55-B: when a surface map is present it carries the surface albedo,
    // so the toon base must be white — otherwise hi * map renders near black
    var mapBase = o.map ? (o.mapColor || "#ffffff") : new T.Color(Pal.ramp(hex).hi);
    var mat = new T.MeshToonMaterial({
      color: mapBase,
      gradientMap: o.gradientMap || (useStepRead ? toonGradientStepRead(hex) : toonGradient(hex)),
      // a per-tile tint baked into a colour attribute (the battle slab checker,
      // L3): vertex colours MULTIPLY the hi colour, so the gradient (built from
      // `color`) still steps the shading
      vertexColors: !!o.vertexColors,
      side: o.doubleSided ? T.DoubleSide : T.FrontSide
    });
    // an optional embedded surface map (Ticket 33 tileable tex_*), blended
    // subtly over the toon base so 6-step shading, shadows and fog still work
    if (o.map) {
      mat.map = o.map;
      mat.map.wrapS = T.RepeatWrapping;
      mat.map.wrapT = T.RepeatWrapping;
      mat.map.repeat.set(o.repeatU || 1, o.repeatV || 1);
      mat.map.magFilter = T.LinearFilter;
      mat.map.minFilter = T.LinearMipmapLinearFilter;
      mat.map.generateMipmaps = true;
      mat.map.needsUpdate = true;
    }
    // E69 D224: inject the dot(normal, up) step read into the fragment shader
    // so top faces read lighter while side faces keep the stepped tone.
    if (useStepRead) {
      mat.onBeforeCompile = function (shader) {
        if (!shader.fragmentShader || shader.userData.stepReadInjected) return;
        shader.uniforms.uStepReadStrength = { value: stepReadStrength };
        shader.uniforms.uSnow = { value: 0 };
        // Vertex: pass world-space normal.y (dot with up) as varying
        shader.vertexShader = shader.vertexShader.replace(
          "#include <beginnormal_vertex>",
          "#include <beginnormal_vertex>\n  vec3 worldNormal = normalize(mat3(modelMatrix) * objectNormal);\n  float vUpDot = worldNormal.y;"
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_pars_fragment>",
          "#include <normal_pars_fragment>\n  varying float vUpDot;"
        );
        // Fragment: after standard toon output, apply side-face step
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <output_fragment>",
          "#include <output_fragment>\n  float upStep = step(0.85, vUpDot);\n  gl_FragColor.rgb *= mix(0.86, 1.0, upStep) * uStepReadStrength + (1.0 - uStepReadStrength);"
        );
        // F0012 snow-cap: white blend on upward-facing normals (vUpDot > 0.65),
        // uSnow defaults to 0 = off until wired to a weather/snow state.
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_pars_fragment>",
          "#include <normal_pars_fragment>\n  uniform float uSnow;"
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <output_fragment>",
          "#include <output_fragment>\n  float snowMask = step(0.65, vUpDot);\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 1.0, 1.0) * 0.88, snowMask * uSnow);"
        );
        shader.userData.stepReadInjected = true;
      };
    }
    return mat;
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
    // E69 Patch #2 (D237): optional bias overrides — the world polish block passes
    // its own (POLISH.shadowBias / shadowNormalBias); omitted = the D143 values
    // above, so the battle rig is unchanged
    if (typeof o.shadowBias === "number") key.shadow.bias = o.shadowBias;
    if (typeof o.shadowNormalBias === "number") key.shadow.normalBias = o.shadowNormalBias;
    g.add(key);
    g.add(key.target);

    // E69 (D227): `ambientColor` — the world passes the cool shadowIndigo tone so
    // shadow faces read slate instead of near-black; omitted = the D143 default
    // (the battle rig passes nothing → unchanged)
    var ambient = new T.AmbientLight(o.ambientColor || 0xdfe7f2,
      o.ambientIntensity === undefined ? 0.24 : o.ambientIntensity);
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

  // T0140: the blob rides as a SOFT radial-gradient alpha disc. The old look —
  // an OPAQUE 12-gon in flat `night` (#0d1016, hard edge, zero falloff) — read
  // at map zoom as a stray ~1-tile flat dark SQUARE sitting at the lower-right
  // of every actor / prop (the D97/D98 BLOB_OFFSET peeks it out from under the
  // body), most glaring on the bright Wellmarket plaza. A white->transparent
  // falloff texture tinted `night` + 24 segments keeps it a shadow.
  var BLOB_GRADIENT = null;
  function blobGradientTexture(T) {
    if (BLOB_GRADIENT) return BLOB_GRADIENT;
    if (typeof document === "undefined" || !document.createElement) return null;  // headless (smoke)
    var c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    var g = c.getContext("2d");
    var grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.55, "rgba(255,255,255,0.85)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    BLOB_GRADIENT = new T.CanvasTexture(c);
    return BLOB_GRADIENT;
  }

  function makeBlobShadow(opts) {
    var T = three();
    var o = opts || {};
    var radius = o.radius || 0.34;
    var tex = blobGradientTexture(T);
    // T0140: always transparent — over the gradient texture the alpha falls off
    // to nothing at the rim; headless (no DOM) keeps the same material shape.
    var mat = new T.MeshBasicMaterial({
      map: tex || null, color: o.color || Pal.COLORS.night,
      transparent: true, opacity: 0.92, depthWrite: false
    });
    var mesh = new T.Mesh(new T.CircleGeometry(radius, 24), mat);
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

  // --- E69 (D227): the shared distance-haze chunk ----------------------------
  // 4 discrete bands toward ONE haze tone, each band edge cleaned by a 4 x 4
  // Bayer ordered dither (D164's pattern) — stepped, never a smooth gradient
  // (D122). One chunk: the water shader includes it, applyFog() injects the
  // same source into the toon material (ground · props · hero) so everything
  // recedes identically. Off = uFogAmt all zero (the shipped look).
  var FOG_BITS = [
    "uniform vec3 uFogColor;",
    "uniform vec4 uFogAmt;",     // how far each band mixes toward uFogColor
    "uniform vec4 uFogEdge;",    // view depth (world units) of each band edge
    "uniform float uFogDither;", // band-edge dither spread (world units)
    "uniform float uFogHeight;", // extra depth per unit of height (0 = off)
    "float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }",
    "float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }",
    "vec3 applyFog(vec3 col, float depth, float wy, vec2 fragCoord) {",
    "  float d = depth + clamp(wy, 0.0, 1.0) * uFogHeight + (bayer4(fragCoord) - 0.5) * uFogDither;",
    "  float amt = 0.0;",
    "  if (d > uFogEdge.x) amt = uFogAmt.x;",
    "  if (d > uFogEdge.y) amt = uFogAmt.y;",
    "  if (d > uFogEdge.z) amt = uFogAmt.z;",
    "  if (d > uFogEdge.w) amt = uFogAmt.w;",
    "  return mix(col, uFogColor, amt);",
    "}"
  ].join("\n");
  var FOG_VERT_PARS = "varying float vFogDepth;\nvarying float vFogY;";
  var FOG_FRAG_PARS = "varying float vFogDepth;\nvarying float vFogY;";

  // the 5 uniform slots, shared by reference across every material a scene
  // fogged — one place to tweak the bands
  function makeFogUniforms(opts) {
    var T = three();
    var o = opts || {};
    var hex = Pal.COLORS[o.color || "hazeDeep"] || o.color || Pal.COLORS.hazeDeep;
    var amt = o.amt || [0.08, 0.16, 0.28, 0.42];
    var edge = o.edges || [32, 38, 44, 50];
    return {
      uFogColor: { value: new T.Color(hex) },
      uFogAmt: { value: new T.Vector4(amt[0], amt[1], amt[2], amt[3]) },
      uFogEdge: { value: new T.Vector4(edge[0], edge[1], edge[2], edge[3]) },
      uFogDither: { value: o.dither === undefined ? 2.5 : o.dither },
      uFogHeight: { value: o.height === undefined ? 2 : o.height }
    };
  }

  // inject the fog chunk into every MeshToonMaterial under `root` (the ground,
  // the prop meshes, the hero rig). Guarded: if a three build lacks either
  // include the shader is left untouched (never a compile error).
  function applyFog(root, uniforms) {
    if (!root || !uniforms || typeof root.traverse !== "function") return root;
    root.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      // E69 Patch #2 (D237): a mesh flagged noFog (a landmark gate under
      // POLISH.noFogGates) stays crisp in the haze — its material is skipped
      if (o.userData && o.userData.noFog) return;
      // T0139 - a mesh may take only a FRACTION of the haze (userData.fogScale,
      // the overworld POI gates soften pick): the fogged colour mixes back
      // toward the un-fogged one by that scale.
      var fogScaleT39 = (o.userData && typeof o.userData.fogScale === 'number') ? o.userData.fogScale : null;
      var list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach(function (m) {
        if (!m.isMeshToonMaterial || m.userData.fogInjected) return;
        // E69 pass 2 (D224): chain any existing onBeforeCompile (the ground
        // material's step-read hook) so the fog injection never clobbers it
        var prevHook = m.onBeforeCompile || null;
        m.onBeforeCompile = function (shader) {
          if (prevHook) prevHook(shader);
          if (shader.vertexShader.indexOf("#include <project_vertex>") < 0 ||
              shader.fragmentShader.indexOf("#include <output_fragment>") < 0) return;
          shader.uniforms.uFogColor = uniforms.uFogColor;
          shader.uniforms.uFogAmt = uniforms.uFogAmt;
          shader.uniforms.uFogEdge = uniforms.uFogEdge;
          shader.uniforms.uFogDither = uniforms.uFogDither;
          shader.uniforms.uFogHeight = uniforms.uFogHeight;
          shader.vertexShader = FOG_VERT_PARS + "\n" + shader.vertexShader.replace(
            "#include <project_vertex>",
            "#include <project_vertex>\n  vFogDepth = -mvPosition.z;\n  vFogY = (modelMatrix * vec4(transformed, 1.0)).y;"
          );
          var fogCallT39 = "applyFog(gl_FragColor.rgb, vFogDepth, vFogY, gl_FragCoord.xy)";
          if (fogScaleT39 !== null) {
            var fogMixT39 = Math.max(0, Math.min(1, fogScaleT39)).toFixed(3);
            fogCallT39 = "mix(gl_FragColor.rgb, " + fogCallT39 + ", " + fogMixT39 + ")";
          }
          shader.fragmentShader = FOG_FRAG_PARS + "\n" + FOG_BITS + "\n" + shader.fragmentShader.replace(
            "#include <output_fragment>",
            "#include <output_fragment>\n  gl_FragColor.rgb = " + fogCallT39 + ";"
          );
        };
        m.userData.fogInjected = true;
        m.needsUpdate = true;
      });
    });
    return root;
  }

  // --- E69 (D222): the water surface shader ---------------------------------
  // One merged mesh, a handful of ALU a fragment, no texture, no transparent
  // pass:
  //   · depth tint   aShore 0 → 0.35 waterShore→water, 0.45 → 0.85 →waterDeep
  //   · ripple       two continuous overlapping sin layers (no floor/step
  //                  switch — B0016 fix: diagonal banding gone)
  //   · foam rim     1 − smoothstep(0, uFoamWidth, dithered aShore) → foam (shipped `foamMuted`)
  //   · glint        pow(clamp(max(0.0, sin×sin)), 10.0) × uGlint, folded into
  //                  the foam mix (float strength: overworld 0.08, instances
  //                  0.03; never unclamped → no white stripes)
  var WATER_VERT = [
    "attribute float aShore;",
    "varying float vShore;",
    "varying vec3 vWorld;",
    "varying float vFogDepth;",
    "varying float vFogY;",
    "void main() {",
    "  vec4 wp = modelMatrix * vec4(position, 1.0);",
    "  vWorld = wp.xyz;",
    "  vShore = aShore;",
    "  vFogDepth = -(viewMatrix * wp).z;",
    "  vFogY = wp.y;",
    "  gl_Position = projectionMatrix * viewMatrix * wp;",
    "}"
  ].join("\n");
  var WATER_FRAG = [
    FOG_FRAG_PARS,
    FOG_BITS,
    "uniform vec3 uShoreTone;",
    "uniform vec3 uWater;",
    "uniform vec3 uDeep;",
    "uniform vec3 uFoam;",
    "uniform float uTime;",
    "uniform float uRipple;",
    "uniform float uGlint;",
    "uniform float uFoamWidth;",
    "uniform float uFoamAmt;",
    "uniform float uFoamDither;",
    "varying float vShore;",
    "varying vec3 vWorld;",
    "void main() {",
    "  float d = vShore;",
    "  vec3 c = mix(uShoreTone, uWater, smoothstep(0.0, 0.35, d));",
    "  c = mix(c, uDeep, smoothstep(0.45, 0.85, d));",
    "  float w1 = sin(vWorld.x * 1.7 + vWorld.z * 2.3 + uTime * 1.1);",
    "  float w2 = sin(vWorld.x * 0.8 - vWorld.z * 1.6 + uTime * 0.55);",
    "  float w = max(w1, w2);",
    "  float step3 = floor(w * 1.5 + 0.5 + 1.5);",
    "  c = step3 > 1.5 ? mix(c, uShoreTone, uRipple) : (step3 > 0.5 ? c : mix(c, uDeep, uRipple));",
    "  // Animated shoreline foam / edge highlight where water meets land banks",
    "  float foamPulse = 0.75 + 0.25 * sin(uTime * 2.0);",
    "  float dr = d + (bayer4(gl_FragCoord.xy) - 0.5) * uFoamDither;",
    "  float rim = (1.0 - smoothstep(0.0, uFoamWidth, dr)) * foamPulse;",
    "  // Soft, slow‑moving specular glints (dark‑fantasy, subtle, no frame‑rate hit)",
    "  float g = pow(clamp(max(0.0, sin(w1 * 2.0 + uTime * 0.5) * sin(vWorld.z * 0.8 - uTime * 0.3)), 0.0, 1.0), 10.0);",
    "  c = mix(c, uFoam, min(1.0, rim * uFoamAmt + g * uGlint));",
    "  c = applyFog(c, vFogDepth, vFogY, gl_FragCoord.xy);",
    "  gl_FragColor = vec4(c, 1.0);",
    "}"
  ].join("\n");

  function makeWaterMaterial(opts) {
    var T = three();
    var o = opts || {};
    var C = Pal.COLORS;
    return new T.ShaderMaterial({
      uniforms: {
        uShoreTone: { value: new T.Color(o.shoreTone || C.waterShore) },
        uWater: { value: new T.Color(o.water || C.water) },
        uDeep: { value: new T.Color(o.deep || C.waterDeep) },
        uFoam: { value: new T.Color(o.foam || C.foamMuted) },
        uTime: { value: 0 },
        uRipple: { value: o.ripple === undefined ? 0.18 : o.ripple },
        uGlint: { value: o.glint === undefined ? 0.08 : o.glint },
        uFoamWidth: { value: o.foamWidth === undefined ? 0.09 : o.foamWidth },
        uFoamAmt: { value: o.foamAmt === undefined ? 0.55 : o.foamAmt },
        uFoamDither: { value: o.foamDither === undefined ? 0 : o.foamDither },
        uFogColor: { value: new T.Color(C.hazeDeep) },
        uFogAmt: { value: new T.Vector4(0, 0, 0, 0) },
        uFogEdge: { value: new T.Vector4(32, 38, 44, 50) },
        uFogDither: { value: 0 },
        uFogHeight: { value: 0 }
      },
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      side: T.FrontSide
    });
  }
  // share the scene's fog uniform slots with the water material (one source)
  function fogWater(material, uniforms) {
    if (!material || !uniforms || !material.uniforms) return material;
    ["uFogColor", "uFogAmt", "uFogEdge", "uFogDither", "uFogHeight"].forEach(function (k) {
      if (uniforms[k]) material.uniforms[k] = uniforms[k];
    });
    return material;
  }

  // E69 water shader validation — check for common water shader problems
  function waterShaderProblems() {
    var T = three();
    if (typeof window === "undefined" || !window.THREE) {
      return "Render3D.Materials needs window.THREE (vendor/three.min.js r147)";
    }
    var issues = [];
    // Check that water material uniforms have valid values
    var waterMat = RPG.Render3D && RPG.Render3D.Materials && RPG.Render3D.Materials.makeWaterMaterial
      ? RPG.Render3D.Materials.makeWaterMaterial()
      : null;
    if (waterMat) {
      if (!waterMat.uniforms) {
        issues.push('makeWaterMaterial has no uniforms');
      } else {
        var uniforms = ['uShoreTone', 'uWater', 'uDeep', 'uFoam', 'uFoamWidth', 'uFoamAmt', 'uFoamDither', 'uTime', 'uRipple', 'uGlint'];
        var shaderSrc = WATER_VERT + "\n" + WATER_FRAG;
        uniforms.forEach(function (name) {
          if (waterMat.uniforms[name] === undefined || waterMat.uniforms[name] === null) {
            issues.push('missing uniform: ' + name);
          }
          // B0017: a JS uniform slot is useless unless the GLSL also declares it
          // (an undeclared identifier fails compilation and the water mesh
          // draws nothing at all — v0.8.140 shipped uGlint exactly that way).
          var declRe = new RegExp("uniform\\s+(float|vec2|vec3|vec4)\\s+" + name + "\\s*;");
          if (!declRe.test(shaderSrc)) {
            issues.push('uniform not declared in shader: ' + name);
          }
        });
      }
    } else {
      issues.push('makeWaterMaterial function not found');
    }
    return issues.length > 0 ? issues.join(', ') : 'no problems';
  }

  // --- the crisp stage renderer (D142) --------------------------------------
  function createRenderer(canvas, opts) {
    var T = three();
    var o = opts || {};
    var r = new T.WebGLRenderer({
      canvas: canvas,
      antialias: o.antialias !== undefined ? o.antialias : false,
      alpha: false
    });
    r.setPixelRatio(typeof o.pixelRatio === "number" ? o.pixelRatio : 1);
    // updateStyle = false: canvas.width / height become the drawing buffer
    // (960 x 460 by default); the page owns the CSS size.
    r.setSize(o.width || 960, o.height || 460, false);
    r.shadowMap.enabled = o.shadows !== false;
    // T0198: soft shadows by request (PCFSoftShadowMap); the D142 default stays
    // BasicShadowMap for the style sheets, world/battle pass PCFSoftShadowMap
    r.shadowMap.type = o.shadowMapType || T.BasicShadowMap;
    // the device anisotropy cap, read once per renderer so surface textures can
    // lock to it (T0198 anisotropic filtering)
    if (r.capabilities && typeof r.capabilities.getMaxAnisotropy === "function") {
      MAX_ANISO = r.capabilities.getMaxAnisotropy();
    }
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
    "uniform float uGradeAmt;",   // E69 (D227): 0 = off (battle / shipped look)
    "uniform vec3 uGradeShadow;", // the shadow multiplier (pushes toward indigo)
    "uniform vec3 uGradeHi;",     // the highlight tone (parchment)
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
    "  vec3 c1 = mix(col, uInk, edge);",
    // E69 (D227): the luma-split grade — dark pixels pushed toward shadowIndigo,
    // bright ones kissed with parchment; tints the cutouts too (they bypass the
    // scene's toon materials). uGradeAmt 0 → c1 untouched.
    "  float l = dot(c1, vec3(0.2126, 0.7152, 0.0722));",
    "  float gt = smoothstep(0.35, 0.75, l);",
    "  vec3 c2 = mix(c1 * uGradeShadow, mix(c1, uGradeHi, 0.05), gt);",
    "  gl_FragColor = vec4(mix(c1, c2, uGradeAmt), 1.0);",
    "}"
  ].join("\n");

  // E69 (D227): the grade's shadow multiplier — a luma-normalised push toward
  // the indigo shade; the highlight tone is the palette's parchment. Tuned on
  // the E69 style sheet (docs/samples/e69-world-polish.html).
  var GRADE_SHADOW = Object.freeze([0.84, 0.90, 1.12]);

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
    // E69 (D227): the optional world grade — no `grade` option = uGradeAmt 0,
    // so the battle pass (which never passes one) is bit-for-bit unchanged
    var grade = o.grade || null;
    var gShadow = (grade && grade.shadow) || GRADE_SHADOW;
    var gAmt = grade ? (typeof grade.amount === "number" ? grade.amount : 1) : 0;
    // `hi` is a palette NAME ("parchment") or a hex — resolve the name first
    var gHiKey = (grade && grade.hi) || "";
    var gHi = gHiKey ? (Pal.COLORS[gHiKey] || gHiKey) : Pal.COLORS.parchment;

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
        uFar: { value: far },
        uGradeAmt: { value: gAmt },
        uGradeShadow: { value: new T.Vector3(gShadow[0], gShadow[1], gShadow[2]) },
        uGradeHi: { value: new T.Color(gHi) }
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
        // T0104 (trimmed post chain): the ink quad into rt2 was dead work —
        // tiltMat samples rt.texture (the raw scene render), never rt2, so its
        // output was discarded every frame. Skip it; the tilt quad alone blits.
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

  // Ticket 33: a shared helper — build a THREE.Texture from an embedded
  // surface tex_* entry (assets/textures/<name>.js registered in TextureStore).
  // Returns null when the entry has not been injected yet — callers keep the
  // plain toon material, so the surface is a pure visual upgrade (D156 route).
  function surfaceTexture(name) {
    var TS = RPG.Render3D && RPG.Render3D.TextureStore;
    if (!TS || !TS.has(name)) return null;
    var img = new Image();
    img.src = TS.dataUrl(name);
    var T = three();
    var tex = new T.Texture(img);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    // T0198: lock to the renderer's anisotropy cap (set by createRenderer);
    // 0 = off, >0 enables anisotropic filtering up to the device limit
    tex.anisotropy = MAX_ANISO;
    // the data: URL image decodes asynchronously — a texture whose image is not
    // loaded yet can upload blank, so re-mark it as changed once it lands
    img.onload = function () { tex.needsUpdate = true; };
    return tex;
  }

  // ---------------------------------------------------------------------------
  // T0200 - building surfaces: box-projection UVs, slot texture table,
  // contact AO and the building mount tint/texture pass.
  // ---------------------------------------------------------------------------

  // T0200: models that get the UV + tileable surface treatment.
  function isTexturedBuildingModel(model) {
    return typeof model === "string" &&
      (model.indexOf("bld_") === 0 || model === "prop_cottage");
  }

  // T0200: deterministic box-projection UVs (no UVs on the bld_* glTFs).
  // One texture tile spans ~1 world unit; the dominant axis picks the face.
  function boxProjectUVs(geometry, uvScale) {
    if (!geometry || !geometry.attributes) return false;
    if (geometry.userData.boxUV || geometry.attributes.uv) return false;
    var T = three();
    var pos = geometry.attributes.position;
    var nor = geometry.attributes.normal;
    if (!pos || !nor) return false;
    var n = pos.count;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity,
      minZ = Infinity, maxZ = -Infinity;
    var i, x, y, z;
    for (i = 0; i < n; i++) {
      x = pos.getX(i); y = pos.getY(i); z = pos.getZ(i);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    var dx = maxX - minX || 1, dy = maxY - minY || 1, dz = maxZ - minZ || 1;
    var s = typeof uvScale === "number" ? uvScale : 1;
    var uv = new Float32Array(n * 2);
    for (i = 0; i < n; i++) {
      var nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      x = pos.getX(i); y = pos.getY(i); z = pos.getZ(i);
      var tx = (x - minX) / dx, ty = (y - minY) / dy, tz = (z - minZ) / dz;
      if (ny >= nx && ny >= nz) { uv[i * 2] = tx * s; uv[i * 2 + 1] = tz * s; }
      else if (nx >= nz) { uv[i * 2] = tz * s; uv[i * 2 + 1] = ty * s; }
      else { uv[i * 2] = tx * s; uv[i * 2 + 1] = ty * s; }
    }
    geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
    geometry.userData.boxUV = true;
    return true;
  }

  // T0200: one-time geometry prep: UVs + a subtle contact-AO vertex colour
  // ramp (darker at wall bases, slightly shaded under the roof band).
  function prepBuildingGeometry(geometry) {
    if (!geometry || !geometry.attributes || !geometry.attributes.position) return false;
    if (geometry.userData.t0200) return false;
    var T = three();
    if (!geometry.attributes.uv) boxProjectUVs(geometry);
    var pos = geometry.attributes.position;
    var n = pos.count;
    var minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < n; i++) {
      var y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    var h = Math.max(0.01, maxY - minY);
    var baseSpan = Math.min(0.45, Math.max(0.05, h * 0.18));
    var roofSpan = Math.min(0.22, Math.max(0.04, h * 0.08));
    var col = new Float32Array(n * 3);
    for (var k = 0; k < n; k++) {
      var yv = pos.getY(k);
      var base = 1 - 0.42 * (1 - Math.min(1, Math.max(0, (yv - minY) / baseSpan)));
      var top = 1 - 0.16 * (1 - Math.min(1, Math.max(0, (maxY - yv) / roofSpan)));
      var c = Math.max(0.35, base * top);
      col[k * 3] = c; col[k * 3 + 1] = c; col[k * 3 + 2] = c;
    }
    geometry.setAttribute("color", new T.BufferAttribute(col, 3));
    geometry.userData.t0200 = true;
    return true;
  }

  // T0200: slot -> embedded texture fallbacks (first packed name wins).
  var BUILDING_SLOT_TEX = {
    roof_slate: ["tex_roof_slate", "tex_plaza_slab"],
    stone: ["tex_wall_stone", "tex_quay_wetstone"],
    stone_dark: ["tex_wall_stone_dark", "tex_quay_wetstone"],
    wood: ["tex_wood_timber", "tex_quay_wetstone"]
  };
  var BUILDING_SLOT_REPEAT = {
    roof_slate: [2, 1],
    stone: [1.5, 1.5],
    stone_dark: [1.5, 1.5],
    wood: [1, 2]
  };

  function buildingSlotTexture(slot) {
    var list = BUILDING_SLOT_TEX[slot];
    if (!list) return null;
    var TS = RPG.Render3D && RPG.Render3D.TextureStore;
    if (!TS || typeof TS.has !== "function") return null;
    for (var i = 0; i < list.length; i++) {
      if (TS.has(list[i])) return surfaceTexture(list[i]);
    }
    return null;
  }

  function buildingMaterialFor(slot, hex) {
    var tex = buildingSlotTexture(slot);
    if (tex) {
      var rep = BUILDING_SLOT_REPEAT[slot] || [1.5, 1.5];
      return makeToonMaterial({ color: hex, map: tex, repeatU: rep[0],
        repeatV: rep[1], vertexColors: true });
    }
    return makeToonMaterial({ color: hex, vertexColors: true });
  }

  // T0200: swap the tinted slot materials on a mounted building for the
  // textured versions (slot name recorded on the mesh before applyTint ran).
  function textureBuildingRoot(root, tint) {
    var cache = {};
    root.traverse(function (o) {
      if (!o.isMesh) return;
      var slot = o.userData.slotName;
      if (!slot || !BUILDING_SLOT_TEX[slot]) return;
      if (!cache[slot]) {
        cache[slot] = buildingMaterialFor(slot, (tint && tint[slot]) || Pal.COLORS.clay);
      }
      var m = cache[slot];
      var list = Array.isArray(o.material) ? o.material : [o.material];
      var out = [];
      for (var i = 0; i < list.length; i++) out.push(m);
      o.material = Array.isArray(o.material) ? out : out[0];
    });
    return root;
  }

  RPG.Render3D.Materials = {
    isTexturedBuildingModel: isTexturedBuildingModel,
    prepBuildingGeometry: prepBuildingGeometry,
    textureBuildingRoot: textureBuildingRoot,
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
    makeFogUniforms: makeFogUniforms,
    applyFog: applyFog,
    makeWaterMaterial: makeWaterMaterial,
    surfaceTexture: surfaceTexture,
    fogWater: fogWater,
    FOG_BITS: FOG_BITS,
    GRADE_SHADOW: GRADE_SHADOW,
    waterShaderProblems: waterShaderProblems,
    createRenderer: createRenderer,
    createOutlinePass: createOutlinePass
  };
})((window.RPG = window.RPG || {}));

