(function (RPG) {
  // E22 — Battle command icons + key badges ("Iron Sigils", 2026-12-16)
  //
  // D53: every root battle command button draws a 20 x 20 icon in its left
  // gutter and shows its keyboard shortcut as a badge chip in the top-right.
  // D73: the icons are inline SVG strings from this module — no asset files,
  // single-colour line art in currentColor so CSS decides the tint.
  //
  // Headless contract: pure string builders, no DOM access at load or call
  // time — the smoke sandbox loads this file with no document and asserts
  // the emitted markup.

  var SIZE = 20;

  // The six root commands (battleUI.js data-cmd values: 5 in the grid + Catch).
  var IDS = ["attack", "magic", "ip", "defend", "catch", "flee"];

  // Stroke-only fragments; the <svg> wrapper carries fill/stroke so each shape
  // is a bare path or primitive with no colour of its own.
  var SHAPES = {
    // Sword: tapered blade, crossguard, grip, pommel.
    attack: [
      "M10 2 L12.4 5.6 V12 H7.6 V5.6 Z",
      "M6 12 H14",
      "M10 12 V16.4",
      "M8.4 16.6 H11.6"
    ],
    // Four-point spark (also used for a Companion's "Moves").
    magic: [
      "M10 2.4 C10.8 7 13 9.2 17.6 10 C13 10.8 10.8 13 10 17.6 C9.2 13 7 10.8 2.4 10 C7 9.2 9.2 7 10 2.4 Z"
    ],
    // Sigil ring with an inner diamond — the IP gear-skill mark.
    ip: [
      '<circle cx="10" cy="10" r="6.4"/>',
      "M10 6.2 L13 10 L10 13.8 L7 10 Z"
    ],
    // Shield.
    defend: [
      "M10 2.6 L16.4 4.9 V10 C16.4 13.8 13.6 16.5 10 17.8 C6.4 16.5 3.6 13.8 3.6 10 V4.9 Z"
    ],
    // Paw print — catching a monster.
    catch: [
      '<circle cx="6.2" cy="8.2" r="1.5"/>',
      '<circle cx="8.7" cy="6.2" r="1.5"/>',
      '<circle cx="11.3" cy="6.2" r="1.5"/>',
      '<circle cx="13.8" cy="8.2" r="1.5"/>',
      "M10 11.2 C12.6 11.2 14 13 14 14.6 C14 16 12.6 16.8 10 16.8 C7.4 16.8 6 16 6 14.6 C6 13 7.4 11.2 10 11.2 Z"
    ],
    // Arrow leaving a doorway — flee.
    flee: [
      "M12.4 4.2 H5.6 V15.8 H12.4",
      "M9.2 10 H17",
      "M14.2 7.2 L17 10 L14.2 12.8"
    ]
  };

  // Unknown / missing id: a plain ring, never an exception.
  var FALLBACK = ['<circle cx="10" cy="10" r="6.4"/>'];

  function shapeFor(id) {
    var key = typeof id === "string" ? id.toLowerCase() : "";
    return SHAPES[key] || FALLBACK;
  }

  function has(id) {
    return typeof id === "string" && !!SHAPES[id.toLowerCase()];
  }

  function get(id) {
    var parts = shapeFor(id);
    var inner = "";
    for (var i = 0; i < parts.length; i++) inner += parts[i];
    return (
      '<svg class="cmd-icon" viewBox="0 0 ' + SIZE + " " + SIZE +
        '" width="' + SIZE + '" height="' + SIZE +
        '" aria-hidden="true" focusable="false"' +
        ' fill="none" stroke="currentColor" stroke-width="1.6"' +
        ' stroke-linecap="round" stroke-linejoin="round">' +
        inner +
      "</svg>"
    );
  }

  RPG.UI = RPG.UI || {};
  RPG.UI.CommandIcons = {
    SIZE: SIZE,
    IDS: IDS.slice(),
    get: get,
    has: has
  };
})(window.RPG = window.RPG || {});
