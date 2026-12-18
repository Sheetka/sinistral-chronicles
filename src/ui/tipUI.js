(function (RPG) {
  // Gothic tooltips (user instruction 2026-12-18) — replaces the browser's native
  // `title` popup (system sans font + light square backdrop) with one floating,
  // boxless inscription in the gothic display face (styles.css -> .game-tip).
  //
  // Rule: every tooltip text lives on its element as `data-tip="…"` — never a
  // `title` attribute, or the native popup would come back. This module owns the
  // single #game-tip node in index.html and delegates on `document`, so markup
  // rendered later (battle UI, creator swatches, shop rows) is covered for free.
  //
  // No box, no border, no background: the text sits straight on the canvas with a
  // hard ink shadow. DOM-optional: the headless smoke sandbox has no document, so
  // init() / showFor() / hide() are silent no-ops there.
  var TIP_ATTR = "data-tip";
  var TIP_ID = "game-tip";
  var SHOW_CLASS = "is-on";
  var GAP = 8;        // px between the trigger and the inscription
  var EDGE = 6;       // px kept clear of the viewport edge

  var tipEl = null;
  var shownEl = null;
  var bound = false;

  function byId(id) {
    try {
      return (typeof document !== "undefined" && document.getElementById)
        ? document.getElementById(id)
        : null;
    } catch (e) {
      return null;
    }
  }

  function setClass(el, name, on) {
    if (el && el.classList) el.classList[on ? "add" : "remove"](name);
  }

  // Pure: the text an element carries, trimmed, or "" when there is none.
  function textFor(el) {
    if (!el || typeof el.getAttribute !== "function") return "";
    var raw = el.getAttribute(TIP_ATTR);
    return typeof raw === "string" ? raw.trim() : "";
  }

  // Pure: where the inscription sits relative to its trigger. Centred under the
  // element, clamped inside the viewport, flipped above when the bottom would
  // overflow (and pinned to the bottom edge when neither side fits).
  function positionFor(rect, tipW, tipH, vw, vh) {
    var r = rect || {};
    var w = (typeof tipW === "number" && tipW > 0) ? tipW : 0;
    var h = (typeof tipH === "number" && tipH > 0) ? tipH : 0;
    var viewW = (typeof vw === "number" && vw > 0) ? vw : 0;
    var viewH = (typeof vh === "number" && vh > 0) ? vh : 0;
    var rw = (typeof r.width === "number") ? r.width : ((r.right || 0) - (r.left || 0));
    var rh = (typeof r.height === "number") ? r.height : ((r.bottom || 0) - (r.top || 0));
    var left = (typeof r.left === "number") ? r.left : 0;
    var top = (typeof r.top === "number") ? r.top : 0;
    var bottom = (typeof r.bottom === "number") ? r.bottom : (top + rh);
    var cx = left + rw / 2;
    var half = w / 2;
    if (viewW > 0) {
      cx = Math.max(EDGE + half, Math.min(cx, viewW - EDGE - half));
    }
    var y = bottom + GAP;
    var flipped = false;
    if (viewH > 0 && y + h > viewH - EDGE) {
      var above = top - GAP - h;
      if (above >= EDGE) {
        y = above;
        flipped = true;
      } else {
        y = Math.max(EDGE, viewH - EDGE - h);
      }
    }
    return { left: Math.round(cx), top: Math.round(y), flipped: flipped };
  }

  // Walks up from an event target to the nearest element carrying a tip text.
  function closestTip(node) {
    var n = node;
    while (n && n !== document) {
      if (n.getAttribute && textFor(n)) return n;
      n = n.parentNode;
    }
    return null;
  }

  function hide() {
    setClass(tipEl, SHOW_CLASS, false);
    if (tipEl && tipEl.setAttribute) tipEl.setAttribute("aria-hidden", "true");
    shownEl = null;
  }

  function showFor(el) {
    var text = textFor(el);
    if (!text) { hide(); return false; }
    tipEl = tipEl || byId(TIP_ID);
    if (!tipEl) return false;
    if (tipEl.textContent !== text) tipEl.textContent = text;
    if (tipEl.setAttribute) tipEl.setAttribute("aria-hidden", "false");
    setClass(tipEl, SHOW_CLASS, true);
    shownEl = el;
    var view = (typeof window !== "undefined") ? window : null;
    var rect = el.getBoundingClientRect
      ? el.getBoundingClientRect()
      : { left: 0, top: 0, width: 0, height: 0, bottom: 0 };
    var pos = positionFor(rect, tipEl.offsetWidth, tipEl.offsetHeight,
      view ? view.innerWidth : 0, view ? view.innerHeight : 0);
    if (tipEl.style) {
      tipEl.style.left = pos.left + "px";
      tipEl.style.top = pos.top + "px";
    }
    return true;
  }

  function onPointerOver(e) {
    var el = closestTip(e && e.target);
    if (!el) { if (shownEl) hide(); return; }
    if (el !== shownEl) showFor(el);
  }

  function onPointerOut(e) {
    if (!shownEl) return;
    var to = e && e.relatedTarget;
    if (to && shownEl.contains && shownEl.contains(to)) return;
    hide();
  }

  function onFocusIn(e) {
    var el = closestTip(e && e.target);
    if (!el) return;
    // Keyboard focus only: a mouse/touch click focuses the button too, and the
    // tip should not pop up under a pointer that is already on its way out.
    var keyboard = true;
    try {
      keyboard = !el.matches || el.matches(":focus-visible");
    } catch (err) {
      keyboard = true;
    }
    if (keyboard) showFor(el);
  }

  function onFocusOut() { hide(); }

  function init() {
    tipEl = tipEl || byId(TIP_ID);
    if (bound) return true;
    if (typeof document === "undefined" || !document.addEventListener) return false;
    document.addEventListener("pointerover", onPointerOver, true);
    document.addEventListener("pointerout", onPointerOut, true);
    document.addEventListener("focusin", onFocusIn, true);
    document.addEventListener("focusout", onFocusOut, true);
    document.addEventListener("pointerdown", hide, true);
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("scroll", hide, true);
      window.addEventListener("resize", hide);
      window.addEventListener("blur", hide);
    }
    bound = true;
    return true;
  }

  function isShown() { return !!shownEl; }

  RPG.UI = RPG.UI || {};
  RPG.UI.TipUI = {
    TIP_ATTR: TIP_ATTR,
    TIP_ID: TIP_ID,
    SHOW_CLASS: SHOW_CLASS,
    GAP: GAP,
    EDGE: EDGE,
    textFor: textFor,
    positionFor: positionFor,
    showFor: showFor,
    hide: hide,
    init: init,
    isShown: isShown
  };

  // index.html parses #game-tip before the script tags, so the module can bind
  // itself on load; main.js never has to call init().
  if (typeof document !== "undefined") init();
})((window.RPG = window.RPG || {}));
