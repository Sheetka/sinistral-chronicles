(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};

  // =========================================================================
  // RENDER3D · PALETTE (E35, D121–D135) — pure & headless-safe (no DOM, no
  // THREE): the stepped gothic palette + the 4-tone pixel-art ramps the 3D
  // look is built from (D122: "stepped gothic palette + 1 px ink outline").
  //
  //  - INK         the outline colour — the same ink every 2D sprite is drawn
  //                with (src/render/pixelKit.js INK, #090b10).
  //  - COLORS      the fixed palette: UI / night neutrals from styles.css
  //                :root, Kael's tint slots from the E29 style sheet, the goo
  //                greens of the monster sheets (bible §5) and the ground /
  //                blade tones the 3D scenes need. Every 3D material colour is
  //                a palette entry — never an ad-hoc hex in a scene module.
  //  - ramp(hex)   the 4-tone ladder hi / base / lo / deep (the 2D art's
  //                shade() ramp, re-expressed for lit 3D materials).
  //  - rampVec3()  the same ladder as 0..1 [r, g, b] triples (shader uniforms).
  //  - nearest()   snap any colour to the closest palette entry.
  // =========================================================================

  var INK = "#090b10";
  var LIGHT_TINT = "#e7dcc5"; // the warm parchment white highlights lean toward

  var COLORS = Object.freeze({
    // neutrals — the UI / night tones (styles.css :root)
    ink: "#090b10",
    night: "#0d1016",
    panel: "#141a23",
    line: "#2a323f",
    slate: "#1b2430", // the 3D backdrop: lighter than night so the ink outline reads
    dim: "#93a0b4",
    parchment: "#e7dcc5",
    brass: "#c9a25e",
    // the neutral mannequin clay (D126 — the body stays neutral; identity is a tint)
    clay: "#b9a894",
    // Kael's tint slots (E29 style-sheet lock; the heroes.js palette)
    crimson: "#7f1d1d",
    steel: "#9aa4b2",
    hair: "#3b2a22",
    skin: "#d8b499",
    // ground — the goo / moss greens of the monster sheets (bible §5)
    moss: "#3b4a2f",
    mossDark: "#253022",
    stone: "#5b6472",
    stoneDark: "#333b47",
    // T0103 (Snowline) — the high-mountain tones from the reference peak:
    // pale sunlit rock, snow caps, and the blue-grey shaded snow
    rockLight: "#7a8394",
    snow: "#d6e0ea",
    snowShade: "#8fa3b8",
    // D215 (2026-12-18) — the monster placeholder tones: pale bone, a sickly
    // blight green and the cold spectre blue-violet (code-built stand-ins only)
    bone: "#cdc3ab",
    blight: "#6d8a3c",
    spectre: "#7e8bb5",
    // world — the overworld / instance turf ramp (E35-L4 / D161). Every hex is
    // the 2D ground painter's own colour (worldCanvas.js:394 · 414–418 · 451 ·
    // 463 · 507–508 · 549 · 574 · 597), so the 3D ground reads as the same map.
    meadow: "#2d3b2d",
    meadowLight: "#334232",
    meadowDark: "#283529",
    tallGrass: "#344631",
    woodsFloor: "#1a251f",
    woodsTurf: "#243227",
    highland: "#3d444d",
    mountain: "#262d38",
    road: "#4b4946",
    bridge: "#4d5561",
    lane: "#3d4a5c",
    timberBridge: "#4b382a",
    waterShallow: "#1e374b",
    water: "#162b40",
    waterDeep: "#102035",
    // E69 (D222) — the lightest water tone: the rim where the shader blends
    // shallow water into the foam line, plus the cool foam itself
    waterShore: "#24425a",
    foam: "#c9d6e2",
    // E69 Patch #2 (D237, signed off 2026-12-19) — the muted foam rim tones:
    // `foamMuted` ≈ +28 % on waterShore in the same hue is the shipped rim
    // (`POLISH.foamTone`), `foamSlate` the greyer, desaturated alt the sheet
    // swatches (same luma, ~9 pp less chroma)
    foamMuted: "#2f5570",
    foamSlate: "#35546c",
    // E69 (D221) — the worn sepia road tone (biome tint, pass 2)
    ochre: "#8a6a3c",
    // E69 (D225 · D227) — the cool indigo shadow tint (blobs + the world light
    // rig's ambient) and the distance-haze tone the fog bands fade toward. The
    // haze sits near the apron's sky tone so terrain melts into the horizon.
    shadowIndigo: "#141a2b",
    haze: "#63768a",
    // E69 Patch #2 (D237, signed off 2026-12-19) — the deep haze tones: a cool
    // near-indigo that lets the far bands read as fogged LAND (not the pale
    // apron sky) — `hazeDeep` is the shipped fog colour (`POLISH.fog.color`) —
    // and `hazeNight`, a near-night variant one step darker still (the sheet's
    // alt candidate; the pass-1 `haze` above stays in the palette for history)
    hazeDeep: "#101520",
    hazeNight: "#0b0e17",
    dungeonFloor: "#2b3441",
    dungeonWall: "#171c24",
    // the gate light pools' own colours (worldCanvas gates — brazier / lantern
    // [249, 115, 22] and the rift's cold [96, 185, 210]): the `ember` and `rift`
    // tint slots of the D217 gate meshes (the rift plate is a shade under the
    // cold light pool so the toon ladder does not wash it out)
    ember: "#f97316",
    rift: "#3f8ea8",
    // the Whispering Woods grove's cool greens (D217 rework, 2026-12-18): a grove
    // tree reads apart from the moss-green `tree_oak` canopies
    groveLeaf: "#2f5a4c",
    groveLeafDark: "#1c3a33",
    // T0089 — the Elcid roof tints: warm terracotta-red tiles (the inn + the
    // scalehouse) and the apothecary's muted green slate. Keyed by the bld_*
    // records' tintVariant -> world3d PROP_TINT_VARIANTS (roof_slate slot).
    terracotta: "#9a4a30",
    roofGreen: "#3d5240",
    // steel / sword
    blade: "#c3ccd8",
    grip: "#4a3423"
  });

  // The ramp steps: how far hi / lo / deep lean off the base hex.
  var RAMP = Object.freeze({ hi: 0.30, lo: 0.34, deep: 0.64 });

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function parse(hex) {
    var h = String(hex === null || hex === undefined ? "" : hex).replace("#", "");
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    return {
      r: parseInt(h.slice(0, 2), 16) || 0,
      g: parseInt(h.slice(2, 4), 16) || 0,
      b: parseInt(h.slice(4, 6), 16) || 0
    };
  }

  function byteHex(v) {
    var s = Math.round(clamp01(v / 255) * 255).toString(16);
    return s.length < 2 ? "0" + s : s;
  }

  function toHex(r, g, b) { return "#" + byteHex(r) + byteHex(g) + byteHex(b); }

  // mix(a, b, t): a at t = 0 → b at t = 1.
  function mix(a, b, t) {
    var A = parse(a), B = parse(b), k = clamp01(typeof t === "number" ? t : 0);
    return toHex(A.r + (B.r - A.r) * k, A.g + (B.g - A.g) * k, A.b + (B.b - A.b) * k);
  }

  // shade(hex, t): t > 0 lightens toward the parchment white, t < 0 darkens toward ink.
  function shade(hex, t) {
    var k = typeof t === "number" ? t : 0;
    if (k === 0) { var c = parse(hex); return toHex(c.r, c.g, c.b); }
    return k > 0 ? mix(hex, LIGHT_TINT, k) : mix(hex, INK, -k);
  }

  // The 4-tone ladder every stepped material draws from: hi / base / lo / deep.
  function ramp(hex) {
    var c = parse(hex);
    return {
      hi: shade(hex, RAMP.hi),
      base: toHex(c.r, c.g, c.b),
      lo: shade(hex, -RAMP.lo),
      deep: shade(hex, -RAMP.deep)
    };
  }

  function vec3(hex) {
    var c = parse(hex);
    return [c.r / 255, c.g / 255, c.b / 255];
  }

  // The same ladder as 0..1 triples (THREE.Color / vec3 uniforms).
  function rampVec3(hex) {
    var r = ramp(hex);
    return { hi: vec3(r.hi), base: vec3(r.base), lo: vec3(r.lo), deep: vec3(r.deep) };
  }

  function names() { return Object.keys(COLORS); }

  // Closest palette entry to any hex — { name, hex, distance }.
  function nearest(hex) {
    var c = parse(hex), ns = names(), best = ns[0], bestD = Infinity;
    for (var i = 0; i < ns.length; i++) {
      var p = parse(COLORS[ns[i]]);
      var d = (p.r - c.r) * (p.r - c.r) + (p.g - c.g) * (p.g - c.g) + (p.b - c.b) * (p.b - c.b);
      if (d < bestD) { bestD = d; best = ns[i]; }
    }
    return { name: best, hex: COLORS[best], distance: Math.round(Math.sqrt(bestD)) };
  }

  RPG.Render3D.Palette = {
    INK: INK,
    COLORS: COLORS,
    RAMP: RAMP,
    parse: parse,
    toHex: toHex,
    mix: mix,
    shade: shade,
    ramp: ramp,
    vec3: vec3,
    rampVec3: rampVec3,
    names: names,
    nearest: nearest
  };
})((window.RPG = window.RPG || {}));
