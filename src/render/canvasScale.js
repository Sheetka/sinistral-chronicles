(function (RPG) {
  RPG.Render = RPG.Render || {};

  // =========================================================================
  // HiDPI CANVAS BACKING STORE (E20b — D48 / D69 / D70)
  //
  // The shared stage canvas is drawn by two renderers that both work in a fixed
  // 960 x 460 LOGICAL coordinate space. On a high-DPI screen we keep every line
  // of drawing code untouched: the backing store is multiplied by an integer
  // scale and the 2D context is pre-scaled once per frame with setTransform(),
  // so logical units map to real device pixels.
  // =========================================================================
  var CanvasScale = {};

  CanvasScale.LOGICAL_WIDTH = 960;
  CanvasScale.LOGICAL_HEIGHT = 460;
  CanvasScale.MAX_SCALE = 3;

  // D48: integer scale only - floor(devicePixelRatio), clamped to 1..3.
  // 1.25 / 1.5 -> 1x, 2 -> 2x, 3 -> 3x. No DPR / NaN / < 1 -> 1x (headless safe).
  CanvasScale.getScale = function (dpr) {
    var raw = dpr;
    if (typeof raw !== "number") {
      raw = (typeof window !== "undefined" && window) ? window.devicePixelRatio : 1;
    }
    if (typeof raw !== "number" || !isFinite(raw) || raw < 1) raw = 1;
    var s = Math.floor(raw);
    if (s < 1) s = 1;
    if (s > CanvasScale.MAX_SCALE) s = CanvasScale.MAX_SCALE;
    return s;
  };

  // Backing-store pixels for a logical w x h stage at the given DPR.
  CanvasScale.backing = function (w, h, dpr) {
    var s = CanvasScale.getScale(dpr);
    return { scale: s, width: Math.round(w * s), height: Math.round(h * s) };
  };

  // Size the canvas backing store. canvas.width/height are only assigned when
  // they really change: a re-apply at the same scale must not wipe the frame.
  // The logical stage size is remembered on the element for toLogicalPoint().
  CanvasScale.apply = function (canvas, w, h, dpr) {
    if (!canvas) return 1;
    var lw = (typeof w === "number" && w > 0) ? w : CanvasScale.LOGICAL_WIDTH;
    var lh = (typeof h === "number" && h > 0) ? h : CanvasScale.LOGICAL_HEIGHT;
    var b = CanvasScale.backing(lw, lh, dpr);
    if (canvas.width !== b.width) canvas.width = b.width;
    if (canvas.height !== b.height) canvas.height = b.height;
    canvas._logicalWidth = lw;
    canvas._logicalHeight = lh;
    return b.scale;
  };

  // Pre-scale the 2D context back into logical units - call at the top of every frame.
  CanvasScale.applyTransform = function (ctx, dpr) {
    var s = CanvasScale.getScale(dpr);
    if (ctx && typeof ctx.setTransform === "function") ctx.setTransform(s, 0, 0, s, 0, 0);
    return s;
  };

  // CSS-pixel client point -> logical canvas coordinates (independent of the
  // backing-store scale, so hit-testing keeps working in 960 x 460 units).
  CanvasScale.toLogicalPoint = function (clientX, clientY, rect, canvas) {
    if (!rect || !rect.width || !rect.height) return { x: 0, y: 0 };
    var lw = (canvas && canvas._logicalWidth) || CanvasScale.LOGICAL_WIDTH;
    var lh = (canvas && canvas._logicalHeight) || CanvasScale.LOGICAL_HEIGHT;
    return {
      x: (clientX - rect.left) * (lw / rect.width),
      y: (clientY - rect.top) * (lh / rect.height)
    };
  };

  // D70: the world ground atlas is the one cache that follows the DPR - 1.5x at
  // 1x, doubling at 2x and capped there (never above 1.5 * 2).
  CanvasScale.atlasScale = function (dpr) {
    return 1.5 * Math.min(CanvasScale.getScale(dpr), 2);
  };

  // Fire cb(newScale) when the integer scale changes (window resize, moving the
  // window to another monitor, browser zoom). Headless: inert unsubscribe fn.
  CanvasScale.watchDpr = function (cb) {
    if (typeof cb !== "function") return function () {};
    if (typeof window === "undefined" || !window || typeof window.addEventListener !== "function") {
      return function () {};
    }
    var last = CanvasScale.getScale();
    var mq = null;

    function onMq() {
      if (mq) {
        if (typeof mq.removeEventListener === "function") mq.removeEventListener("change", onMq);
        else if (typeof mq.removeListener === "function") mq.removeListener(onMq);
      }
      bindMq();
      notify();
    }

    function bindMq() {
      if (typeof window.matchMedia !== "function" || typeof window.devicePixelRatio !== "number") return;
      mq = window.matchMedia("(resolution: " + window.devicePixelRatio + "dppx)");
      if (!mq) return;
      if (typeof mq.addEventListener === "function") mq.addEventListener("change", onMq);
      else if (typeof mq.addListener === "function") mq.addListener(onMq);
    }

    function notify() {
      var s = CanvasScale.getScale();
      if (s === last) return;
      last = s;
      cb(s);
    }

    window.addEventListener("resize", notify);
    bindMq();

    return function unwatch() {
      window.removeEventListener("resize", notify);
      if (mq) {
        if (typeof mq.removeEventListener === "function") mq.removeEventListener("change", onMq);
        else if (typeof mq.removeListener === "function") mq.removeListener(onMq);
      }
      mq = null;
    };
  };

  RPG.Render.CanvasScale = CanvasScale;
})((window.RPG = window.RPG || {}));
