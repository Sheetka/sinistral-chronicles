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
      if (container.className.indexOf("empty-grid") === -1) container.className += (container.className ? " " : "") + "empty-grid";
      return;
    }
    container.className = container.className.replace(/\s*empty-grid/g, "");
    if (container.className.indexOf("slot-grid") === -1) container.className += (container.className ? " " : "") + "slot-grid";

    var cols = Math.floor(Math.sqrt(slots.length));
    var rows = Math.ceil(slots.length / cols);

    var gutter = 4;
    // removed T072 (per T078): CSS grid drives geometry; no inline height override

    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var slotEl = document.createElement("div");
      slotEl.className = "slot";
      // T0123 — selected highlight + category tint class
      if (opts && opts.selectedId && slot.id === opts.selectedId) slotEl.classList.add("selected");
      if (slot.category) slotEl.classList.add("slot-cat-" + String(slot.category).replace(/[^a-z0-9]/gi, "").toLowerCase());

      // Bag item slots: data attributes, button role/tabindex.
      slotEl.dataset.itemId = slot.id || "";
      slotEl.dataset.idx = i;
      slotEl.setAttribute("role", "button");
      slotEl.setAttribute("tabindex", "0");

      slotEl.addEventListener("click", (function (idx) {
        return function () {
          if (suppressClick) { suppressClick = false; return true; }
          if (onSelect) { return onSelect(idx); }
        };
      })(i));

      // T0105: right-click opens the slot menu (desktop).
      slotEl.addEventListener("contextmenu", (function (idx) {
        return function (ev) {
          ev.preventDefault();
          if (opts && opts.onMenu) opts.onMenu(idx, ev.clientX, ev.clientY);
        };
      })(i));

      // T0105: pointer drag to reorder + long-press menu (touch parity, 550 ms).
      slotEl.addEventListener("pointerdown", (function (idx, s) {
        return function (ev) {
          if (ev.button !== 0) return;
          var startX = ev.clientX, startY = ev.clientY;
          var dragging = false, ghost = null, target = null;
          var pressTimer = null;
          if (ev.pointerType === "touch" && opts && opts.onMenu) {
            pressTimer = window.setTimeout(function () {
              opts.onMenu(idx, startX, startY);
            }, 550);
          }
          function onMove(e) {
            if (pressTimer && (Math.abs(e.clientX - startX) > 4 || Math.abs(e.clientY - startY) > 4)) {
              window.clearTimeout(pressTimer);
              pressTimer = null;
            }
            var dx = e.clientX - startX, dy = e.clientY - startY;
            if (!dragging && Math.sqrt(dx * dx + dy * dy) > 6) {
              dragging = true;
              slotEl.classList.add("dragging");
              ghost = document.createElement("div");
              ghost.className = "slot-ghost";
              ghost.textContent = s && s.name ? s.name : "";
              document.body.appendChild(ghost);
            }
            if (dragging) {
              ghost.style.left = (e.clientX + 10) + "px";
              ghost.style.top = (e.clientY + 10) + "px";
              var under = closestSlot(document.elementFromPoint(e.clientX, e.clientY));
              if (under && under !== slotEl) {
                if (target && target !== under) target.classList.remove("drop-target");
                target = under;
                target.classList.add("drop-target");
              } else if (target) {
                target.classList.remove("drop-target");
                target = null;
              }
            }
          }
          function onUp(e) {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("pointercancel", onUp);
            if (pressTimer) { window.clearTimeout(pressTimer); pressTimer = null; }
            if (dragging) {
              suppressClick = true;
              slotEl.classList.remove("dragging");
              if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
              if (target) target.classList.remove("drop-target");
              if (target && opts && opts.onReorder) {
                var toIdx = parseInt(target.dataset.idx, 10);
                if (!isNaN(toIdx) && toIdx !== idx) opts.onReorder(idx, toIdx);
              }
              dragging = false;
            }
          }
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
          window.addEventListener("pointercancel", onUp);
        };
      })(i, slot));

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

    // T0123 — optional empty placeholder frames to keep the grid visually anchored
    if (opts && opts.emptySlots) {
      for (var e = 0; e < opts.emptySlots; e++) {
        var emptyEl = document.createElement("div");
        emptyEl.className = "slot empty";
        container.appendChild(emptyEl);
      }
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

  // --- T0105: floating slot menu ----------------------------------------------
  var menuEl = null;
  var menuSlotIdx = -1;
  var dropArmed = false;
  var suppressClick = false;

  function closeMenu() {
    if (menuEl && menuEl.parentNode) menuEl.parentNode.removeChild(menuEl);
    menuEl = null;
    menuSlotIdx = -1;
    dropArmed = false;
  }

  function openMenu(x, y, slot, actions) {
    closeMenu();
    menuSlotIdx = slot.index;
    menuEl = document.createElement("div");
    menuEl.className = "slot-menu";
    menuEl.style.position = "fixed";
    menuEl.style.zIndex = 60;
    var vw = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
    var vh = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0);
    var menuW = 160;
    var menuH = actions.length * 36 + 8;
    var left = Math.min(Math.max(0, x - 4), vw - menuW - 8);
    var top = Math.min(Math.max(0, y - 4), vh - menuH - 8);
    menuEl.style.left = left + "px";
    menuEl.style.top = top + "px";
    var html = "";
    for (var i = 0; i < actions.length; i++) {
      var a = actions[i];
      html += '<button type="button" class="slot-menu-btn' + (a.disabled ? " disabled" : "") + '"' +
        (a.disabled ? ' title="' + (a.reason || "") + '"' : "") + ">" + a.label + "</button>";
    }
    menuEl.innerHTML = html;
    menuEl.addEventListener("click", function (ev) {
      var btn = ev.target;
      if (!btn || btn.tagName !== "BUTTON") return;
      var idx = Array.prototype.indexOf.call(menuEl.querySelectorAll("button"), btn);
      var a = actions[idx];
      if (!a) return;
      closeMenu();
      if (a.onPick) a.onPick();
    });
    document.body.appendChild(menuEl);
    dropArmed = false;
    // Close on outside pointerdown (capture phase) or Escape.
    document.addEventListener("pointerdown", function closeOutside(ev) {
      if (menuEl && menuEl.contains(ev.target)) return;
      closeMenu();
      document.removeEventListener("pointerdown", closeOutside, true);
    }, true);
    document.addEventListener("keydown", function closeEsc(ev) {
      if (ev.key === "Escape") {
        closeMenu();
        document.removeEventListener("keydown", closeEsc);
      }
    });
  }

  // --- T0105: drag to reorder ------------------------------------------------
  var dragFrom = null;
  var dragGhost = null;
  var dragSlots = null;
  var dragOpts = null;

  function closestSlot(el) {
    while (el && el !== document.body) {
      if (el.classList && el.classList.contains("slot")) return el;
      el = el.parentNode;
    }
    return null;
  }

  RPG.UI.BagUI = {
    renderGrid: renderGrid,
    bagSlotsFromEntries: bagSlotsFromEntries,
    openMenu: openMenu,
    closeMenu: closeMenu
  };
})((window.RPG = window.RPG || {}));

