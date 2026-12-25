// E84 — Melvor-style shared slot grid model (classic <script> tag, no ES modules).
// One slot per bag entry / shop inventory slot; square slots with centred icon,
// stack count bottom‑right, coloured glyph fallback for missing icons.
// Used by both the Bag window and the shop Buy/sell shelves.

(function (RPG) {
  RPG.UI = RPG.UI || {};

  // T078: readable 2‑3 character abbreviation for icon‑less slots (never a □ box).
  function slotAbbrev(slot) {
    var name = slot && slot.name ? String(slot.name) : "(item)";
    var m = name.match(/\b\w/g);
    var abbr = m ? m.join("") : name;
    return abbr.slice(0, 3).toUpperCase();
  }

  /** Render a grid of square slots inside the given container element.
   *  @param {HTMLElement} container - element to receive the grid
   *  @param {Array<Object>} slots - array of slot data objects
   *  @param {Function} onSelect - called(slotIndex) on tap; returns true if handled
   *  @param {Object} [opts]
   *  @param {number} [opts.iconSize=32] - pixel size for displayed icons
   *  @param {string} [opts.fallbackColor='#57534a'] - colour for glyph fallback tiles
   */
  function renderGrid(container, slots, onSelect, opts) {
    var iconSize = opts && opts.iconSize !== undefined ? Math.max(16, Math.min(64, opts.iconSize)) : 32;
    var fallbackColor = opts && opts.fallbackColor !== undefined ? opts.fallbackColor : "#57534a";

    container.innerHTML = "";

    if (!slots || slots.length === 0) {
      container.className = "empty-grid";
      return;
    }

    container.className = "slot-grid";

    var cols = Math.floor(Math.sqrt(slots.length));
    var rows = Math.ceil(slots.length / cols);

    var gutter = 4;
    // removed T072 (per T078): CSS grid drives geometry; no inline height override

    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var slotEl = document.createElement("div");
      slotEl.className = "slot";

      slotEl.addEventListener("click", (function (idx) {
        return function () {
          if (onSelect) {
            return onSelect(idx);
          }
        };
      })(i));

      var iconArea = document.createElement("div");
      iconArea.className = "slot-icon";
      iconArea.style.width = iconSize + "px";
      iconArea.style.height = iconSize + "px";

      if (slot.icon) {
        iconArea.style.backgroundImage = "url('" + slot.icon + "')";
        iconArea.style.backgroundSize = iconSize + "px " + iconSize + "px";
        iconArea.style.backgroundRepeat = "no-repeat";
        iconArea.style.backgroundPosition = "center";
      } else {
        iconArea.style.background = fallbackColor;
        iconArea.style.display = "flex";
        iconArea.style.alignItems = "center";
        iconArea.style.justifyContent = "center";
        iconArea.style.color = "#fff";
        iconArea.style.fontSize = Math.round(iconSize * 0.34) + "px";
        iconArea.style.fontFamily = "sans-serif";
        iconArea.textContent = slotAbbrev(slot);
      }

      if (slot.qty && slot.qty > 1) {
        var stackEl = document.createElement("div");
        stackEl.className = "slot-qty";
        stackEl.textContent = "x" + slot.qty;
        stackEl.style.position = "absolute";
        stackEl.style.bottom = "2px";
        stackEl.style.right = "2px";
        stackEl.style.fontSize = Math.round(iconSize * 0.25) + "px";
        stackEl.style.color = "#fafafa";
        stackEl.style.textShadow = "0 0 2px rgba(0,0,0,0.8)";
        slotEl.appendChild(stackEl);
      }

      var tipText = (slot && slot.name ? slot.name : "(item)") + (slot && slot.desc ? " — " + slot.desc : "");
      slotEl.setAttribute("data-tip", tipText);
      slotEl.appendChild(iconArea);
      container.appendChild(slotEl);
    }
  }

  /** Build slot data objects for a Bag window from Party.getBagEntries().
   *  Each slot: id, name, desc, qty, icon, usable, category, fieldKit, price (0 for bag).
   */
  function bagSlotsFromEntries(entries) {
    var out = [];
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      var def = entry && entry.item;
      var qty = entry.qty > 0 ? entry.qty : 1;
      out.push({
        index: i,
        id: def && def.id,
        name: def ? def.name : "(item)",
        desc: def ? def.description : "",
        qty: qty,
        icon: def ? def.icon : null,
        usable: !!(def && (def.healHp || def.healMp)),
        category: def ? def.category : "",
        fieldKit: !!(def && def.fieldKit),
        price: 0
      });
    }
    return out;
  }

  RPG.UI.BagUI = {
    renderGrid: renderGrid,
    bagSlotsFromEntries: bagSlotsFromEntries
  };
})((window.RPG = window.RPG || {}));

