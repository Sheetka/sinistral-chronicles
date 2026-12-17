(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // PIXEL KIT (E29 / D90) — the one pixel-art toolbox of the Pixel Edition.
  // Every art module (landmarkSprites · heroSprites · monsterSprites ·
  // structureSprites) draws on a fixed INTEGER pixel grid through this kit and
  // ends with `outlined()`, so every sprite carries the same 1 px ink line.
  //   - px / poly / ell  : crisp, integer, no anti-aliased arcs or strokes
  //   - shade / rgba     : 3-step ramps off one hex + soft glow colours
  //   - outlined()       : silhouette pass (composite only, no getImageData)
  //   - flipped / scaled / crop : nearest-neighbour helpers for dirs, zooms, busts
  // Headless-safe: the only DOM touch is makeCanvas(); nothing runs at load.
  // =========================================================================
  var INK = "#090b10";

  function makeCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d");
    if (ctx) ctx.imageSmoothingEnabled = false;
    return { c: c, ctx: ctx };
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Filled polygon on the pixel grid (no stroke: the outline pass owns the line).
  function poly(ctx, pts, fill) {
    ctx.beginPath();
    ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
    for (var i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // Scan-line pixel ellipse — stepped edge, no anti-aliasing at any radius.
  function ell(ctx, cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    for (var y = -ry; y <= ry; y++) {
      var t = ry === 0 ? 0 : (y * y) / (ry * ry);
      var span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - t)));
      ctx.fillRect(Math.round(cx - span), Math.round(cy + y), span * 2 + 1, 1);
    }
  }

  function disc(ctx, cx, cy, r, color) {
    ell(ctx, cx, cy, r, r, color);
  }

  // Same maths as sprites.js shadeHex (kept local: this file loads first).
  function shade(hex, factor) {
    if (!hex || hex[0] !== "#" || hex.length !== 7) return hex || "#475569";
    var r = Math.min(255, Math.max(0, Math.round(parseInt(hex.slice(1, 3), 16) * factor)));
    var g = Math.min(255, Math.max(0, Math.round(parseInt(hex.slice(3, 5), 16) * factor)));
    var b = Math.min(255, Math.max(0, Math.round(parseInt(hex.slice(5, 7), 16) * factor)));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function rgba(hex, alpha) {
    if (!hex || hex[0] !== "#" || hex.length !== 7) return hex || "rgba(0,0,0,0)";
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  // Deterministic LCG — art speckles must be identical on every run (smoke tests).
  function rng(seed) {
    var s = (seed || 1) >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Scatter `count` single pixels inside a rect (stone grit, moss, grass flecks).
  function speckle(ctx, x, y, w, h, color, count, seed) {
    var rnd = rng(seed || 7);
    ctx.fillStyle = color;
    for (var i = 0; i < count; i++) {
      ctx.fillRect(Math.round(x + rnd() * (w - 1)), Math.round(y + rnd() * (h - 1)), 1, 1);
    }
  }

  // Silhouette of a canvas in one flat colour (source-in composite: no pixel reads).
  function silhouette(canvas, ink) {
    var w = canvas.width, h = canvas.height;
    var t = makeCanvas(w, h);
    t.ctx.drawImage(canvas, 0, 0);
    t.ctx.globalCompositeOperation = "source-in";
    t.ctx.fillStyle = ink || INK;
    t.ctx.fillRect(0, 0, w, h);
    t.ctx.globalCompositeOperation = "source-over";
    return t.c;
  }

  // 1 px ink outline around every opaque pixel, same canvas size. Draw with a
  // 1-2 px transparent margin so the outline is not clipped at the edge.
  function outlined(canvas, ink) {
    var w = canvas.width, h = canvas.height;
    var sil = silhouette(canvas, ink);
    var out = makeCanvas(w, h);
    out.ctx.drawImage(sil, -1, 0);
    out.ctx.drawImage(sil, 1, 0);
    out.ctx.drawImage(sil, 0, -1);
    out.ctx.drawImage(sil, 0, 1);
    out.ctx.drawImage(canvas, 0, 0);
    return out.c;
  }

  function flipped(canvas) {
    var w = canvas.width, h = canvas.height;
    var out = makeCanvas(w, h);
    out.ctx.save();
    out.ctx.translate(w, 0);
    out.ctx.scale(-1, 1);
    out.ctx.drawImage(canvas, 0, 0);
    out.ctx.restore();
    return out.c;
  }

  // Nearest-neighbour upscale by an integer factor.
  function scaled(canvas, k) {
    var out = makeCanvas(canvas.width * k, canvas.height * k);
    out.ctx.drawImage(canvas, 0, 0, canvas.width * k, canvas.height * k);
    return out.c;
  }

  // Crop a rect out of a canvas and upscale it by an integer factor (bust crop).
  function crop(canvas, x, y, w, h, k) {
    var out = makeCanvas(w * k, h * k);
    out.ctx.drawImage(canvas, x, y, w, h, 0, 0, w * k, h * k);
    return out.c;
  }

  // =========================================================================
  // DEPTH GROUP (E29 / D97 · D98) — the 2.5D illusion toolkit.
  // Balanced depth on the high-angle look (73° instance / 78° overworld cam):
  // tops dominate, fronts are ~0.29x tall. Light comes from the top-left at
  // ~45°: every surface runs 4 stepped tones (hi / base / lo / deep), edges
  // facing the light get a rim, creases get an AO line, shadows fall to the
  // lower-right. No gradients, no blur — stepped pixel bands only.
  // =========================================================================

  // 4-tone ramp off one hex: hi / base / lo / deep (base is the hex itself).
  function ramp(hex) {
    var base = (hex && hex[0] === "#" && hex.length === 7) ? hex : "#475569";
    return { base: base, hi: shade(base, 1.32), lo: shade(base, 0.72), deep: shade(base, 0.5) };
  }

  // Canvas bounds for the clipped helpers (real ctx.canvas; generous headless).
  function boundsOf(ctx) {
    var c = ctx && ctx.canvas;
    return { w: (c && c.width) || 100000, h: (c && c.height) || 100000 };
  }

  // Pixel ellipse that clips each scan-line to the canvas (shadow-safe).
  function ellClip(ctx, cx, cy, rx, ry, color) {
    var b = boundsOf(ctx);
    ctx.fillStyle = color;
    for (var y = -ry; y <= ry; y++) {
      var yy = Math.round(cy + y);
      if (yy < 0 || yy >= b.h) continue;
      var t = ry === 0 ? 0 : (y * y) / (ry * ry);
      var span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - t)));
      var xa = Math.round(cx - span);
      var x0 = Math.max(0, xa);
      var x1 = Math.min(b.w, xa + span * 2 + 1);
      if (x1 > x0) ctx.fillRect(x0, yy, x1 - x0, 1);
    }
  }

  // Vertical cylinder / pillar face: lit flank -> base -> shaded flank -> deep
  // edge. opts.light = "right" mirrors the ramp (default light from the left).
  function cyl(ctx, x, y, w, h, hex, opts) {
    var R = ramp(hex);
    var right = opts && opts.light === "right";
    var hiW = Math.max(1, Math.round(w * 0.18));
    var loW = Math.max(2, Math.round(w * 0.3));
    var deepW = Math.max(1, Math.round(w * 0.1));
    px(ctx, x, y, w, h, R.base);
    if (right) {
      px(ctx, x + w - hiW, y, hiW, h, R.hi);
      px(ctx, x, y, loW, h, R.lo);
      px(ctx, x, y, deepW, h, R.deep);
    } else {
      px(ctx, x, y, hiW, h, R.hi);
      px(ctx, x + hiW, y, 1, h, shade(hex, 1.5));
      px(ctx, x + w - loW, y, loW, h, R.lo);
      px(ctx, x + w - deepW, y, deepW, h, R.deep);
    }
  }

  // Stepped sphere: base disc -> lower-right shadow crescent -> restored mid
  // -> lit core -> specular dot. Stays inside the given rx / ry.
  function sphere(ctx, cx, cy, rx, ry, hex, opts) {
    var R = ramp(hex);
    var lit = opts && opts.light === "right" ? -1 : 1;
    ell(ctx, cx, cy, rx, ry, R.base);
    ell(ctx, cx + lit * Math.round(rx * 0.2), cy + Math.round(ry * 0.26),
      Math.round(rx * 0.82), Math.round(ry * 0.8), R.lo);
    ell(ctx, cx - lit * Math.round(rx * 0.08), cy - Math.round(ry * 0.1),
      Math.round(rx * 0.66), Math.round(ry * 0.66), R.base);
    ell(ctx, cx - lit * Math.round(rx * 0.3), cy - Math.round(ry * 0.34),
      Math.max(1, Math.round(rx * 0.44)), Math.max(1, Math.round(ry * 0.44)), R.hi);
    ell(ctx, cx - lit * Math.round(rx * 0.4), cy - Math.round(ry * 0.46),
      Math.max(1, Math.round(rx * 0.18)), Math.max(1, Math.round(ry * 0.18)), shade(hex, 1.55));
  }

  // Ground shadow: a flattened two-step ellipse falling to the lower-right,
  // always clipped to the canvas. Draw it on the shadow layer of a depthPass
  // so it sits *under* the ink-outlined art and never gets an outline ring.
  function castShadow(ctx, cx, cy, rx, ry, alpha) {
    var a = alpha === undefined ? 0.3 : alpha;
    ellClip(ctx, cx, cy, rx, ry, rgba(INK, a));
    ellClip(ctx, cx - Math.round(rx * 0.12), cy - Math.round(ry * 0.1),
      Math.round(rx * 0.66), Math.max(1, Math.round(ry * 0.6)),
      rgba(INK, Math.min(0.6, a + 0.14)));
  }

  // Raised slab: lit top face + left rim, shaded bottom + right side, deep
  // corner. `depth` = bevel width in px (default 2).
  function bevel(ctx, x, y, w, h, hex, depth) {
    var R = ramp(hex);
    var d = Math.max(1, depth || 2);
    px(ctx, x, y, w, h, R.base);
    px(ctx, x, y, w, d, R.hi);
    px(ctx, x, y, d, h, R.hi);
    px(ctx, x, y + h - d, w, d, R.lo);
    px(ctx, x + w - d, y, d, h, R.lo);
    px(ctx, x + w - d, y + h - d, d, d, R.deep);
  }

  // Ambient-occlusion strip: flat translucent ink over a crease (clipped).
  function ao(ctx, x, y, w, h, alpha) {
    var b = boundsOf(ctx);
    var x0 = Math.max(0, Math.round(x));
    var y0 = Math.max(0, Math.round(y));
    var x1 = Math.min(b.w, Math.round(x + w));
    var y1 = Math.min(b.h, Math.round(y + h));
    if (x1 <= x0 || y1 <= y0) return;
    ctx.fillStyle = rgba(INK, alpha === undefined ? 0.22 : alpha);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }

  // Foreshortened horizontal rows on a flat surface receding upward: rows are
  // packed towards the far (top) edge and open up towards the near (bottom).
  // `band` optionally alternates a second colour between rows.
  function perspRows(ctx, x, y, w, h, rows, color, band) {
    var n = Math.max(2, rows || 4);
    for (var i = 0; i <= n; i++) {
      var yy = y + Math.round(h * Math.pow(i / n, 1.5));
      if (band && i < n && i % 2 === 1) {
        var yn = y + Math.round(h * Math.pow((i + 1) / n, 1.5));
        var bh = Math.max(1, yn - yy - 1);
        px(ctx, x, Math.min(y + h - bh, yy), w, bh, band);
      }
      px(ctx, x, Math.min(y + h - 1, yy), w, 1, color);
    }
  }

  // Final composite of a depth-passed sprite: the baked shadow layer first,
  // then the ink-outlined art over it — the outline wraps the art only.
  function depthPass(artCanvas, shadowCanvas, ink) {
    var w = artCanvas.width, h = artCanvas.height;
    var out = makeCanvas(w, h);
    if (shadowCanvas) out.ctx.drawImage(shadowCanvas, 0, 0);
    out.ctx.drawImage(outlined(artCanvas, ink || INK), 0, 0);
    return out.c;
  }

  RPG.Render.PixelKit = {
    INK: INK,
    makeCanvas: makeCanvas,
    px: px,
    poly: poly,
    ell: ell,
    disc: disc,
    shade: shade,
    rgba: rgba,
    rng: rng,
    speckle: speckle,
    silhouette: silhouette,
    outlined: outlined,
    flipped: flipped,
    scaled: scaled,
    crop: crop,
    ramp: ramp,
    cyl: cyl,
    sphere: sphere,
    castShadow: castShadow,
    bevel: bevel,
    ao: ao,
    perspRows: perspRows,
    depthPass: depthPass
  };
})((window.RPG = window.RPG || {}));
