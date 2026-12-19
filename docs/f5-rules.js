// docs/f5-rules.js — the F5 checklist PICTURE RULES (user instruction 2026-12-19).
//
// One screenshot per line ONLY when the change is actually visible in the frame:
//   1. Skip non-visual lines — never attach a screenshot to code-only, schema,
//      cache-bust (?v=) or "Everything else unchanged" lines. The image slot
//      stays empty for those.
//   2. No duplicate thumbnails per build — the exact same picture ("shot" or
//      "shot@x,y,w,h" crop) is never attached to two lines of one build.
//   3. Several visual lines about the same view (e.g. the Wide Floor horizon and
//      slab width) — the picture sits on the PRIMARY line only (the first listed
//      visual line that uses it); the others get none.
//   4. A distinct state (a hover, a specific menu, a close-up) needs its own
//      capture; with no dedicated shot the line stays blank (null).
//   5. Relevance check before attaching — a shot key with no entry in the
//      `shots` table means NO picture (never a fallback to a generic capture).
//
// Loaded by docs/f5-checklist.html as a classic <script> (window.F5_RULES) and
// required by scripts/f5-shots.js (its `--audit` mode checks docs/f5-latest.js
// against these rules). No DOM, no fetch — works over file://.
(function (root, factory) {
  var api = factory();
  root.F5_RULES = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : global, function () {
  "use strict";

  // rule 1 — the text signals of a non-visual line (HTML stripped first)
  var NON_VISUAL = [
    /everything else/i,          // "Everything else unchanged ..."
    /everywhere else/i,          // "Everywhere else ... looks exactly as before"
    /nothing on screen changed/i,
    /should look unchanged/i,
    /looks exactly as before/i,
    /\?v\s*=/,                   // cache-bust notes
    /cache-buster/i,
    /SAVE_SCHEMA/,               // schema notes
    /RPG\.(Engine|Data)\./,      // code-API checks (the Dev Tools console lines)
    /\bexists with\b/i,
    /no new achievement/i
  ];

  function plain(html) {
    return String(html == null ? "" : html).replace(/<[^>]*>/g, " ");
  }

  // rule 1 — true = the line is about code / data / cache-bust / "unchanged"
  function isNonVisual(html) {
    var t = plain(html);
    for (var i = 0; i < NON_VISUAL.length; i++) {
      if (NON_VISUAL[i].test(t)) return true;
    }
    return false;
  }

  // the thumbnail identity of a picture spec: "shot" or "shot@x,y,w,h"
  function thumbOf(spec) {
    return spec == null ? "" : String(spec);
  }

  // rules 1–3 + 5 — the per-line picture plan for one build: an array parallel to
  // build.items, each entry the spec to show or null. `shots` is the shots table
  // (a spec whose shot key is missing from it gets null — no generic fallback).
  function plan(build, shots) {
    var used = {};
    var out = [];
    var items = (build && build.items) || [];
    for (var i = 0; i < items.length; i++) {
      var row = items[i] || [];
      var spec = row[3] || null;
      var keep = null;
      if (spec && !isNonVisual(row[2])) {
        var id = thumbOf(spec);
        var key = id.split("@")[0];
        if (!shots || !shots[key]) keep = null;          // rule 5 — no fallback
        else if (!used[id]) { used[id] = true; keep = spec; }   // rules 2 / 3 — primary keeps it
      }
      out.push(keep);
    }
    return out;
  }

  return {
    NON_VISUAL: NON_VISUAL,
    isNonVisual: isNonVisual,
    thumbOf: thumbOf,
    plan: plan
  };
});
