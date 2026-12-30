(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E10b — "Create Your Hero": the Character Creator modal body (rendered into
  // #creator-modal-body) + the selection model behind it.
  // battleUI.openCreatorModal() only opens the modal and delegates here; the commit goes
  // through ctx.commit(selection) -> GameApp.createEndgameHero() -> Party.joinCreatedHero(),
  // which replaces Character 1 (D-E10b-1) and equips the archetype's starter kit (D-E10b-2).
  // Every option comes straight from RPG.Data.CHARACTER_PARTS; the live bust preview runs
  // through the SAME Avatar / Portraits path the party cards use (gear layers included).

  var state = null; // the live selection — survives closing + reopening the modal

  var PART_GROUPS = [
    { id: "body", label: "Build" },
    { id: "bodyModel", label: "Body Model" },
    { id: "skin", label: "Skin" },
    { id: "hair", label: "Hair" },
    { id: "cloak", label: "Cloak" },
    { id: "armor", label: "Armor colour" },
    { id: "accent", label: "Trim" }
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function partsData() {
    return (RPG.Data && RPG.Data.CHARACTER_PARTS) || null;
  }

  function pick(list, rng) {
    if (!list || !list.length) return null;
    return list[Math.floor(rng() * list.length)];
  }

  // A fresh random look (rng is injectable so the smoke test can pin the result).
  function newSelection(rng) {
    var rand = typeof rng === "function" ? rng : Math.random;
    var P = partsData() || {};
    var arch = pick(P.archetypes, rand);
    var body = pick(P.bodies, rand);
    var skin = pick(P.skins, rand);
    var hair = pick(P.hairs, rand);
    var cloak = pick(P.cloaks, rand);
    var armor = pick(P.armors, rand);
    var accent = pick(P.accents, rand);
    var name = (P.names && P.names.length) ? P.names[Math.floor(rand() * P.names.length)] : "Wanderer";
    return {
      name: name,
      archetype: arch ? arch.id : null,
      body: body ? body.id : null,
      skin: skin ? skin.id : null,
      hair: hair ? hair.id : null,
      cloak: cloak ? cloak.id : null,
      armor: armor ? armor.id : null,
      accent: accent ? accent.id : null,
      hood: arch ? !!arch.hood : false,
      bodyModel: "a"
    };
  }

  function selection() {
    return state;
  }

  function resetSelection() {
    state = null;
    return state;
  }

  // The bust preview: a throwaway avatar carrying the chosen look AND the archetype's
  // starter kit, so the player sees the hero they are about to forge (gear layers on).
  function previewUrl(sel) {
    if (!sel || !RPG.Engine.Avatar || !RPG.Engine.Avatar.createAvatar) return "";
    if (!RPG.Render.Portraits || !RPG.Render.Portraits.heroPortraitUrl) return "";
    var tmp = RPG.Engine.Avatar.createAvatar({
      id: "creator_preview",
      name: sel.name,
      archetype: sel.archetype,
      body: sel.body,
      skin: sel.skin,
      hair: sel.hair,
      cloak: sel.cloak,
      armor: sel.armor,
      accent: sel.accent,
      hood: sel.hood
    });
    if (!tmp) return "";
    var starter = (tmp.template && tmp.template.defaultGear) || {};
    var inv = [];
    ["weapon", "armor", "accessory"].forEach(function (slot) {
      var gearId = starter[slot];
      if (!gearId) return;
      var uid = "creator_preview_" + slot;
      inv.push({ uid: uid, gearId: gearId, equippedBy: tmp.id });
      tmp.equipment[slot] = uid;
    });
    try {
      return RPG.Render.Portraits.heroPortraitUrl(tmp, { roster: {}, inventory: inv });
    } catch (err) {
      return "";
    }
  }

  // Swatch fill per group (a chip shows the colour, a shade bar makes hair / armor read).
  function swatchStyle(groupId, option) {
    if (!option) return "";
    if (groupId === "skin") {
      return "background:" + option.skin + ";box-shadow:inset 0 -4px 0 " + option.skinShade;
    }
    if (groupId === "hair") {
      return "background:" + option.hair + ";box-shadow:inset 0 -3px 0 " + option.hairHi;
    }
    if (groupId === "armor") {
      return "background:" + option.hex + ";box-shadow:inset 0 -4px 0 " + option.shade;
    }
    return "background:" + (option.hex || "#222");
  }

  function optionsFor(groupId) {
    var P = partsData() || {};
    if (groupId === "body") return P.bodies || [];
    if (groupId === "skin") return P.skins || [];
    if (groupId === "hair") return P.hairs || [];
    if (groupId === "cloak") return P.cloaks || [];
    if (groupId === "armor") return P.armors || [];
    if (groupId === "accent") return P.accents || [];
    if (groupId === "bodyModel") return [{ id: "a", label: "Body A" }, { id: "b", label: "Body B — COMING SOON", locked: true }];
    return [];
  }

  function groupRowHtml(groupId, label, current) {
    var html = '<div class="creator-group">' +
      '<span class="section-label">' + escapeHtml(label) + "</span>" +
      '<div class="creator-swatches">';
    optionsFor(groupId).forEach(function (opt) {
      var on = current === opt.id;
      html += '<button type="button" class="creator-swatch' + (on ? " is-on" : "") + '"' +
        ' data-creator-part="' + escapeHtml(groupId) + '" data-creator-id="' + escapeHtml(opt.id) + '"' +
        ' data-tip="' + escapeHtml(opt.label || opt.id) + '" aria-label="' + escapeHtml(opt.label || opt.id) + '"' +
        (on ? ' aria-pressed="true"' : ' aria-pressed="false"') +
        (opt.locked ? ' disabled aria-disabled="true"' : '') +
        ' style="' + swatchStyle(groupId, opt) + '"></button>';
    });
    return html + "</div></div>";
  }

  function archetypeCardsHtml(current) {
    var P = partsData() || {};
    var html = '<div class="creator-arches">';
    (P.archetypes || []).forEach(function (arch) {
      var on = current === arch.id;
      html += '<button type="button" class="creator-arch' + (on ? " is-on" : "") + '"' +
        ' data-creator-archetype="' + escapeHtml(arch.id) + '"' +
        (on ? ' aria-pressed="true"' : ' aria-pressed="false"') + ">" +
        "<strong>" + escapeHtml(arch.label) + "</strong>" +
        '<span class="roster-sub">' + escapeHtml(arch.role) + "</span>" +
      "</button>";
    });
    return html + "</div>";
  }

  function starterKitNames(arch) {
    var gear = (arch && arch.defaultGear) || {};
    var names = [];
    ["weapon", "armor", "accessory"].forEach(function (slot) {
      var gearId = gear[slot];
      if (gearId && RPG.Data && RPG.Data.GEAR && RPG.Data.GEAR[gearId]) names.push(RPG.Data.GEAR[gearId].name);
    });
    return names;
  }

  function render(bodyEl, ctx) {
    if (!bodyEl || !ctx || !ctx.app) return null;
    var P = partsData();
    if (!P) {
      bodyEl.innerHTML = '<div class="roster-sub">The character tables are not loaded.</div>';
      return null;
    }
    if (!state) state = newSelection();

    var arch = P.archetypes ? P.archetypes.filter(function (a) { return a.id === state.archetype; })[0] : null;
    var kitNames = starterKitNames(arch);
    var bust = previewUrl(state);
    var role = arch ? arch.role : "";
    var archLabel = arch ? arch.label : "";

    var html = '<div class="creator-wrap">' +
      '<div class="creator-preview">' +
        (bust
          ? '<div class="portrait-frame creator-portrait"><img class="hero-portrait" src="' + bust + '" alt="' + escapeHtml(state.name || "Hero") + '" /></div>'
          : '<div class="portrait-frame creator-portrait"></div>') +
        "<strong>" + escapeHtml(state.name || "Unnamed") + "</strong>" +
        '<div class="roster-sub">' + escapeHtml(archLabel + (role ? " · " + role : "")) + "</div>" +
        '<div class="roster-sub creator-kit">Starter kit: ' + (kitNames.length ? escapeHtml(kitNames.join(", ")) : "none") + "</div>" +
        '<div class="roster-sub creator-note">Your new hero takes the place of Character 1 in the party.</div>' +
      "</div>" +
      '<div class="creator-form">' +
        '<div class="creator-group">' +
          '<span class="section-label">Name</span>' +
          '<input id="creator-name" class="creator-name" type="text" maxlength="18" autocomplete="off" value="' + escapeHtml(state.name || "") + '" />' +
        "</div>" +
        '<div class="creator-group">' +
          '<span class="section-label">Archetype</span>' +
        "</div>" +
        archetypeCardsHtml(state.archetype) +
        PART_GROUPS.map(function (g) { return groupRowHtml(g.id, g.label, state[g.id]); }).join("") +
        '<div class="creator-group">' +
          '<span class="section-label">Hood</span>' +
          '<label class="creator-hood"><input type="checkbox" data-creator-hood' + (state.hood ? " checked" : "") + " /> Hooded look</label>" +
        "</div>" +
        '<div class="creator-actions">' +
          '<button type="button" class="secondary-btn" data-creator-random>Randomize</button>' +
          '<button type="button" class="primary-btn" data-creator-forge>Forge Hero</button>' +
        "</div>" +
        '<div class="roster-sub creator-feedback" id="creator-feedback"></div>' +
      "</div>" +
    "</div>";

    bodyEl.innerHTML = html;

    if (!bodyEl.querySelectorAll) return { selection: state, components: { arch: arch, kitNames: kitNames, bust: bust } };

    var nameInput = bodyEl.querySelector ? bodyEl.querySelector("#creator-name") : null;
    if (nameInput && nameInput.addEventListener) {
      nameInput.addEventListener("input", function () {
        state.name = String(nameInput.value || "").slice(0, 18);
      });
    }

    bodyEl.querySelectorAll("[data-creator-part]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.hasAttribute("disabled")) return;
        state[btn.getAttribute("data-creator-part")] = btn.getAttribute("data-creator-id");
        if (typeof ctx.rerender === "function") ctx.rerender();
      });
    });

    bodyEl.querySelectorAll("[data-creator-archetype]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-creator-archetype");
        state.archetype = id;
        var picked = RPG.Data.getCharacterPart ? RPG.Data.getCharacterPart("archetypes", id) : null;
        if (picked) state.hood = !!picked.hood; // a fresh archetype brings its own silhouette
        if (typeof ctx.rerender === "function") ctx.rerender();
      });
    });

    var hoodBox = bodyEl.querySelector ? bodyEl.querySelector("[data-creator-hood]") : null;
    if (hoodBox && hoodBox.addEventListener) {
      hoodBox.addEventListener("change", function () {
        state.hood = !!hoodBox.checked;
        if (typeof ctx.rerender === "function") ctx.rerender();
      });
    }

    var randomBtn = bodyEl.querySelector ? bodyEl.querySelector("[data-creator-random]") : null;
    if (randomBtn && randomBtn.addEventListener) {
      randomBtn.addEventListener("click", function () {
        state = newSelection();
        if (typeof ctx.rerender === "function") ctx.rerender();
      });
    }

    var forgeBtn = bodyEl.querySelector ? bodyEl.querySelector("[data-creator-forge]") : null;
    if (forgeBtn && forgeBtn.addEventListener) {
      forgeBtn.addEventListener("click", function () {
        if (typeof ctx.commit !== "function") return;
        var joined = ctx.commit(state);
        if (!joined) {
          var fb = bodyEl.querySelector ? bodyEl.querySelector("#creator-feedback") : null;
          if (fb) fb.textContent = "Cannot forge a hero right now.";
        }
      });
    }

    return { selection: state, components: { arch: arch, kitNames: kitNames, bust: bust } };
  }

  RPG.UI.CreatorUI = {
    PART_GROUPS: PART_GROUPS,
    newSelection: newSelection,
    selection: selection,
    resetSelection: resetSelection,
    previewUrl: previewUrl,
    starterKitNames: starterKitNames,
    render: render
  };
})((window.RPG = window.RPG || {}));
