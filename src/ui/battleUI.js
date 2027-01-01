(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E56 (U-01): touch long-press on a hero card opens the inspect window (same gesture
  // family as the battle-field long-press in main.js).
  var HERO_CARD_LONG_PRESS_MS = 550;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Element chips for a monster species (dual-element aware: Water / Phantom).
  function elementChipsHtml(species) {
    if (!species || !RPG.Data || !RPG.Data.ELEMENTS) return "";
    var ids = RPG.Data.getMonsterElementIds ? RPG.Data.getMonsterElementIds(species) : [species.element || "physical"];
    return ids.map(function (id) {
      var el = RPG.Data.ELEMENTS[id] || RPG.Data.ELEMENTS.physical;
      return '<span class="el-chip" style="color:' + el.color + ";background:" + el.bg + '">' + el.short + "</span>";
    }).join(" ");
  }

  // E14 (D58): monster portraits moved into the shared portrait module
  // (src/render/portraits.js — one copy for hero busts + monster portraits).
  // This thin forwarder keeps the three call sites in this file unchanged.
  function monsterPortraitHtml(species, view) {
    return RPG.Render && RPG.Render.Portraits ? RPG.Render.Portraits.monsterPortraitHtml(species, view) : "";
  }

  // E22 (D73): the 20 x 20 command icon lives in src/ui/commandIcons.js — one
  // module, inline SVG strings, no asset files. A missing script tag simply
  // renders the command buttons without an icon.
  function cmdIcon(id) {
    return RPG.UI && RPG.UI.CommandIcons ? RPG.UI.CommandIcons.get(id) : "";
  }

  // E52 (F-04): the scope chip beside a Field-Kit item in the battle command list.
  function itemScopeLabel(item) {
    if (!item) return "";
    if (item.targetType === "enemy_all") return "All Foes";
    if (item.targetType === "enemy_single") return "1 Foe";
    if (item.revivePct) return "Fallen Ally";
    if (item.cures) return "1 Ally";
    return "Party";
  }

  function BattleUI(app) {
    this.app = app;
    this.menuMode = "root"; // "root" | "magic" | "ip" | "item" | "target"
    this.pendingAction = null;
    this.selectedRosterHeroId = "kael";
    this.combatBarPinned = false;

    this.els = {
      appShell: document.getElementById("app-shell"),
      mainBarShell: document.getElementById("main-bar-shell"),
      combatBarHandle: document.getElementById("combat-bar-handle"),
      locationPill: document.getElementById("location-pill"),
      versionTag: document.getElementById("version-tag"),
      bagBtn: document.getElementById("btn-bag"),
      partyBtn: document.getElementById("btn-party"),
      monstersBtn: document.getElementById("btn-monsters"),
      skillsBtn: document.getElementById("btn-skills"),
      mapBtn: document.getElementById("btn-map"),
      achievementsBtn: document.getElementById("btn-achievements"),
      // E39 — the Lantern Warden Ledger (the Journal)
      journalBtn: document.getElementById("btn-journal"),
      fleeBtn: document.getElementById("btn-flee"),
      devBtn: document.getElementById("btn-dev"),

      // Touch slide-out nav drawer (phone layout only; absent/no-op on desktop)
      mobileMenuBtn: document.getElementById("btn-mobile-menu"),
      gameNav: document.getElementById("game-nav"),
      navBackdrop: document.getElementById("nav-drawer-backdrop"),

      terrainBadge: document.getElementById("terrain-badge"),
      worldLastLog: document.getElementById("world-last-log"),

      turnStrip: document.getElementById("turn-strip"),
      roundBadge: document.getElementById("round-badge"),
      partyStrip: document.getElementById("party-strip"),
      commandTitle: document.getElementById("command-title"),
      commandBody: document.getElementById("command-body"),
      logList: document.getElementById("log-list"),
      overlay: document.getElementById("battle-overlay"),
      overlayContent: document.getElementById("overlay-content"),

      partyModal: document.getElementById("party-modal"),
      partyModalBody: document.getElementById("party-modal-body"),
      partyModalClose: document.getElementById("btn-close-party"),
      partyModalApply: document.getElementById("btn-apply-party"),
      bagModal: document.getElementById("bag-modal"),
      bagModalBody: document.getElementById("bag-modal-body"),
      skillsModal: document.getElementById("skills-modal"),
      skillsModalBody: document.getElementById("skills-modal-body"),
      mapModal: document.getElementById("map-modal"),
      mapModalBody: document.getElementById("map-modal-body"),
      achievementsModal: document.getElementById("achievements-modal"),
      achievementsModalBody: document.getElementById("achievements-modal-body"),
      // E39 — the Lantern Warden Ledger (Journal) modal
      journalModal: document.getElementById("journal-modal"),
      journalModalBody: document.getElementById("journal-modal-body"),
      // E10b — the Character Creator (endgame hero creation)
      creatorModal: document.getElementById("creator-modal"),
      creatorModalBody: document.getElementById("creator-modal-body"),
      devModal: document.getElementById("dev-modal"),
      devModalBody: document.getElementById("dev-modal-body"),
      monstersModal: document.getElementById("monsters-modal"),
      monstersModalBody: document.getElementById("monsters-modal-body"),
      shopModal: document.getElementById("shop-modal"),
      shopModalBody: document.getElementById("shop-modal-body"),
      // E38 — the Forge (crafting + tempering)
      forgeModal: document.getElementById("forge-modal"),
      forgeModalBody: document.getElementById("forge-modal-body"),
      // E5 — the Phenomenon end-of-run summary card
      runSummaryModal: document.getElementById("run-summary-modal"),
      runSummaryBody: document.getElementById("run-summary-body"),
      // E52 — the campfire interlude card (floors 3 · 6 · 9)
      campfireModal: document.getElementById("campfire-modal")
    };

    if (this.els.versionTag && RPG.VERSION) {
      this.els.versionTag.textContent = RPG.VERSION.tag;
    }

    this._bindStaticEvents();
  }

  BattleUI.prototype.isAnyModalOpen = function () {
    return (
      !this.els.partyModal.classList.contains("hidden") ||
      !this.els.bagModal.classList.contains("hidden") ||
      !this.els.skillsModal.classList.contains("hidden") ||
      !this.els.mapModal.classList.contains("hidden") ||
      !!(this.els.achievementsModal && !this.els.achievementsModal.classList.contains("hidden")) ||
      !!(this.els.journalModal && !this.els.journalModal.classList.contains("hidden")) ||
      !!(this.els.creatorModal && !this.els.creatorModal.classList.contains("hidden")) ||
      !this.els.devModal.classList.contains("hidden") ||
      !!(this.els.monstersModal && !this.els.monstersModal.classList.contains("hidden")) ||
      !!(this.els.shopModal && !this.els.shopModal.classList.contains("hidden")) ||
      !!(this.els.forgeModal && !this.els.forgeModal.classList.contains("hidden")) ||
      !!(this.els.runSummaryModal && !this.els.runSummaryModal.classList.contains("hidden")) ||
      !!(this.els.campfireModal && !this.els.campfireModal.classList.contains("hidden")) ||
      this.isUnitInfoOpen() ||
      this.isBootOverlayOpen()
    );
  };

  // --- Boot save overlay (Task A): Continue / New Game prompt or reset notice ---
  BattleUI.prototype._ensureBootOverlay = function () {
    if (this._bootOverlay) return this._bootOverlay;
    var el = document.createElement("div");
    el.id = "boot-overlay";
    el.className = "modal-backdrop";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML =
      '<div class="modal-window modal-sm">' +
        '<div class="modal-header"><h2 id="boot-overlay-title"></h2></div>' +
        '<div id="boot-overlay-body" class="modal-body"></div>' +
        '<div id="boot-overlay-footer" class="modal-footer"></div>' +
      "</div>";
    document.body.appendChild(el);
    this._bootOverlay = el;
    return el;
  };

  BattleUI.prototype.isBootOverlayOpen = function () {
    return !!(this._bootOverlay && !this._bootOverlay.classList.contains("hidden"));
  };

  BattleUI.prototype.hideBootOverlay = function () {
    if (this._bootOverlay) this._bootOverlay.classList.add("hidden");
  };

  BattleUI.prototype._showBootOverlay = function (title, bodyHtml, buttons) {
    var el = this._ensureBootOverlay();
    el.querySelector("#boot-overlay-title").textContent = title;
    el.querySelector("#boot-overlay-body").innerHTML = bodyHtml;
    var footer = el.querySelector("#boot-overlay-footer");
    footer.innerHTML = "";
    (buttons || []).forEach(function (def) {
      var btn = document.createElement("button");
      btn.className = def.primary ? "primary-btn" : "secondary-btn";
      btn.textContent = def.label;
      btn.addEventListener("click", function () { def.onClick(); });
      footer.appendChild(btn);
    });
    el.classList.remove("hidden");
  };

  BattleUI.prototype.showBootPrompt = function (envelope, onChoice) {
    var savedAt = envelope && envelope.savedAt ? new Date(envelope.savedAt).toLocaleString() : "unknown time";
    var rev = envelope && envelope.revision ? " · save #" + envelope.revision : "";
    this._showBootOverlay(
      "Continue your journey?",
      "<p>A save from <code>" + escapeHtml(String((envelope && envelope.gameVersion) || "?")) + "</code> was found (" +
        escapeHtml(savedAt) + escapeHtml(rev) + ").</p>" +
        '<p class="overlay-sub">Continue restores your party, bag and world position. New Game erases the save.</p>',
      [
        { label: "Continue", primary: true, onClick: function () { onChoice("continue"); } },
        { label: "New Game", onClick: function () { onChoice("new"); } }
      ]
    );
  };

  BattleUI.prototype.showBootNotice = function (message) {
    this._showBootOverlay("Save Reset", "<p>" + escapeHtml(message) + "</p>", [
      { label: "OK", primary: true, onClick: this.hideBootOverlay.bind(this) }
    ]);
  };

  // --- E32 "Welcome Back" (D99–D101): the offline idle payout as a real screen ---------
  // Reuses the boot dialog (same overlay element + one Continue button) and existing modal
  // classes only — no CSS change, no new script tag. The world stays paused while it is up
  // because isAnyModalOpen() already counts the boot overlay.
  function welcomeBackDuration(minutes) {
    var mins = Math.max(1, Math.round(Number(minutes) || 0));
    if (mins < 60) return mins + " min";
    var hours = Math.floor(mins / 60);
    var rest = mins % 60;
    return hours + " h" + (rest ? " " + rest + " min" : "");
  }

  BattleUI.prototype.showWelcomeBack = function (summary) {
    if (!summary || typeof summary !== "object") return false;
    var ratePct = Math.round((typeof summary.rate === "number" ? summary.rate : 0.25) * 100);
    var capHours = summary.capHours || 8;
    var html = '<p class="overlay-sub">The party kept gathering while the tab was closed — ' +
      ratePct + " % rate for up to " + capHours + " h.</p>";
    html += '<div class="planned-list">';

    // Away time · node + skill · cap note · resumed or ended
    html += '<div class="planned-card">' +
      "<strong>" + escapeHtml(summary.skillName || "") + " · " + escapeHtml(summary.nodeName || "") + "</strong>" +
      '<div class="roster-sub">Away for ' + escapeHtml(welcomeBackDuration(summary.minutes)) +
        " · " + (summary.cycles || 0) + " offline cycles</div>" +
      (summary.capped
        ? '<div class="roster-sub">Capped at ' + capHours + " h — only the first " + capHours + " hours earned.</div>"
        : "") +
      '<div class="roster-sub">' + (summary.resumed
        ? "Gathering resumed at the " + escapeHtml(summary.nodeName || "node") + "."
        : "Gathering ended — the party is no longer next to that node.") + "</div>" +
      "</div>";

    // Items + XP + level-ups
    html += '<div class="planned-card"><strong>Gained</strong>';
    (summary.items || []).forEach(function (it) {
      html += '<div class="roster-sub">+' + (it.qty || 0) + " " + escapeHtml(it.name || it.itemId) +
        (it.rare ? " (rare)" : "") + "</div>";
    });
    html += '<div class="roster-sub">+' + (summary.xp || 0) + " " + escapeHtml(summary.skillName || "") + " XP</div>";
    (summary.levelUps || []).forEach(function (lu) {
      html += '<div class="roster-sub">LEVEL UP — ' + escapeHtml(lu.name || lu.heroId) + " · " +
        escapeHtml(lu.skillName || summary.skillName || "") + " Lv " + lu.to + "</div>";
    });
    html += "</div>";

    // Per-hero progress toward the next level in that skill
    html += '<div class="planned-card"><strong>Heroes</strong>';
    (summary.heroes || []).forEach(function (h) {
      html += '<div class="roster-sub">' + escapeHtml(h.name || h.id) + " — Lv " + h.level +
          (h.leveled ? " (up from " + h.from + ")" : "") + "</div>" +
        '<div class="bar-row">' +
          '<span class="bar-label">XP</span>' +
          '<div class="bar-track"><div class="bar-fill ip' + (h.maxed ? " ready" : "") +
            '" style="width:' + h.pct + '%"></div></div>' +
          '<span class="bar-val">' + (h.maxed ? "MAX" : h.xp + "/" + h.need) + "</span>" +
        "</div>";
    });
    html += "</div>";
    html += "</div>";

    this._showBootOverlay("While you were gone…", html, [
      { label: "Continue", primary: true, onClick: this.hideBootOverlay.bind(this) }
    ]);
    return true;
  };

  BattleUI.prototype.closeAllModals = function () {
    this.els.partyModal.classList.add("hidden");
    this.els.bagModal.classList.add("hidden");
    this.els.skillsModal.classList.add("hidden");
    this.els.mapModal.classList.add("hidden");
    if (this.els.achievementsModal) this.els.achievementsModal.classList.add("hidden");
    if (this.els.journalModal) this.els.journalModal.classList.add("hidden");
    if (this.els.creatorModal) this.els.creatorModal.classList.add("hidden");
    this.els.devModal.classList.add("hidden");
    if (this.els.monstersModal) this.els.monstersModal.classList.add("hidden");
    if (this.els.shopModal) this.els.shopModal.classList.add("hidden");
    if (this.els.forgeModal) this.els.forgeModal.classList.add("hidden");
    if (this.els.runSummaryModal) this.els.runSummaryModal.classList.add("hidden");
    if (this._unitInfoEl) this._unitInfoEl.classList.add("hidden");
    // T0105: any floating bag slot menu closes with the modals.
    if (RPG.UI && RPG.UI.BagUI && RPG.UI.BagUI.closeMenu) RPG.UI.BagUI.closeMenu();
    // T0112: the paper-doll gear picker closes with the modals too.
    this._partyPickerSlot = null;
    this.setNavDrawerOpen(false);
  };

  // --- HUD pass (v0.7.15-alpha.005) — monster info window (item 11) -------------
  // Reuses the bestiary data (element chips + species title + ability) beside the
  // detail card's shape: name / level / HP, weaknesses, strengths, abilities.
  // Opened by right-click or long-press on a battle unit (a plain click stays the
  // quick attack). Registered in isAnyModalOpen() so the world pauses and the canvas
  // ignores taps while it is up; X (top-right), Close (bottom) and Esc all close it.
  BattleUI.prototype._ensureUnitInfo = function () {
    if (this._unitInfoEl) return this._unitInfoEl;
    var el = document.createElement("div");
    el.id = "unit-info-overlay";
    el.className = "modal-backdrop hidden";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML =
      '<div class="modal-window modal-sm unit-info-window">' +
        '<button type="button" class="unit-info-x" id="btn-unit-info-x" aria-label="Close monster info">×</button>' +
        '<div class="modal-header"><h2 id="unit-info-title">Monster</h2></div>' +
        '<div id="unit-info-body" class="modal-body"></div>' +
        '<div class="modal-footer"><button type="button" class="primary-btn" id="btn-unit-info-close">Close</button></div>' +
      "</div>";
    el.addEventListener("click", function (ev) { if (ev.target === el) el.classList.add("hidden"); });
    document.body.appendChild(el);
    var self = this;
    var x = el.querySelector("#btn-unit-info-x");
    if (x) x.addEventListener("click", function () { self.closeUnitInfo(); });
    var c = el.querySelector("#btn-unit-info-close");
    if (c) c.addEventListener("click", function () { self.closeUnitInfo(); });
    this._unitInfoEl = el;

    // Close on click outside the overlay
    document.addEventListener("mousedown", function (e) {
      var t = e.target;
      if (el && !el.classList.contains("hidden") && t !== el && !el.contains(t)) el.classList.add("hidden");
    });

    return el;
  };

  BattleUI.prototype.isUnitInfoOpen = function () {
    return !!(this._unitInfoEl && !this._unitInfoEl.classList.contains("hidden"));
  };

  BattleUI.prototype.closeUnitInfo = function () {
    if (this._unitInfoEl) this._unitInfoEl.classList.add("hidden");
    return true;
  };

  // Element short labels joined ("FIR · ICE"), an em dash when the list is empty.
  function elementListLabel(ids) {
    if (!ids || !ids.length) return "—";
    return ids.map(function (id) {
      var el = (RPG.Data.ELEMENTS || {})[id];
      return el ? el.short : String(id);
    }).join(" · ");
  }

  // Card for one battle unit: name / level / HP, element(s), weaknesses, strengths
  // and abilities (its moves + the species passive ability, when it has one).
  BattleUI.prototype._unitInfoHtml = function (unit, partyLevel) {
    if (!unit) return "";
    var species = (unit.monsterId && RPG.Data.MONSTERS) ? RPG.Data.MONSTERS[unit.monsterId] : null;
    // Bug #3 (v0.8.14-alpha.005): the Lv span gets the same threat tint as the nameplate chip.
    var BC = RPG.Render && RPG.Render.BattleBaseRenderer;
    var lvHex = (BC && typeof BC.enemyLevelTint === "function")
      ? BC.enemyLevelTint(unit, partyLevel) : null;
    var lvStyle = lvHex ? ' style="color:' + lvHex + '"' : "";
    var hpPct = Math.max(0, Math.min(100, Math.round((unit.hp / Math.max(1, unit.maxHp)) * 100)));
    var moves = (unit.skills || []).map(function (id) { return (RPG.Data.SKILLS || {})[id]; }).filter(Boolean);
    // E56 (U-01): a hero's own card lists its spells + gear IP skills instead of "No abilities."
    if (!moves.length && unit.side === "hero" && !unit.isMonster && unit.heroId && this.app && this.app.partyState && RPG.Engine.Party) {
      var PartyU = RPG.Engine.Party;
      var infoHero = (this.app.partyState.roster || {})[unit.heroId] || null;
      if (infoHero && PartyU.getHeroMagicSkills) moves = (PartyU.getHeroMagicSkills(infoHero) || []).slice();
      if (infoHero && PartyU.getHeroIpSkills) {
        (PartyU.getHeroIpSkills(infoHero, this.app.partyState) || []).forEach(function (entry) {
          if (!entry || !entry.skill) return;
          var ipSk = entry.skill;
          moves.push({ name: ipSk.name + " (IP " + ipSk.ipCost + ")", description: ipSk.description, element: ipSk.element });
        });
      }
    }
    var movesHtml = moves.map(function (sk) {
      var el = (RPG.Data.ELEMENTS || {})[sk.element] || (RPG.Data.ELEMENTS || {}).physical;
      return (
        '<div class="mini-skill">' +
          (el ? '<span class="el-chip" style="color:' + el.color + ";background:" + el.bg + '">' + el.short + "</span> " : "") +
          "<strong>" + escapeHtml(sk.name) + "</strong> — " + escapeHtml(sk.description) +
        "</div>"
      );
    }).join("");
    var abilityHtml = species && species.ability
      ? '<div class="monster-ability"><strong>' + escapeHtml(species.ability.name) + "</strong> — " + escapeHtml(species.ability.description) + "</div>"
      : "";
    // Ticket 02 (D286, 2026-12-20): the Examine line — the ENEMIES entry's `examine` blurb
    // (the anomaly roster's field notes), shown in the monster info window for enemy units.
    var tmplExamine = (unit.side === "enemy" && unit.enemyId && RPG.Data.ENEMIES && RPG.Data.ENEMIES[unit.enemyId])
      ? (RPG.Data.ENEMIES[unit.enemyId].examine || "") : "";
    var examineHtml = tmplExamine
      ? '<div class="unit-info-line unit-info-examine"><span class="unit-info-k">Examine</span> ' + escapeHtml(tmplExamine) + "</div>"
      : "";
    // E56 (S-03): enemy affinities read ??? until earned (a hit, Examine, or Wayay's scan).
    var weakLabel = elementListLabel(unit.weaknesses);
    var resistLabel = elementListLabel(unit.resistances);
    var BestU = RPG.Engine.Bestiary;
    var psU = this.app && this.app.partyState;
    if (BestU && psU && unit.side === "enemy" && unit.monsterId && RPG.Data.MONSTERS && RPG.Data.MONSTERS[unit.monsterId]) {
      weakLabel = BestU.listLabel(psU, unit.monsterId, "weak", false);
      resistLabel = BestU.listLabel(psU, unit.monsterId, "resist", false);
    }
    return (
      '<div class="unit-info-card">' +
        '<div class="unit-info-head">' +
          '<div class="unit-info-name">' + escapeHtml(unit.name) +
            ' <span class="roster-sub"' + lvStyle + ">Lv " + (unit.level != null ? unit.level : 1) + "</span></div>" +
          (species ? '<div class="monster-detail-title">' + escapeHtml(species.title || species.role || "") + "</div>" : "") +
          (species ? '<div class="monster-row-els">' + elementChipsHtml(species) + "</div>" : "") +
        "</div>" +
        '<div class="bar-row">' +
          '<span class="bar-label">HP</span>' +
          '<div class="bar-track"><div class="bar-fill hp" style="width:' + hpPct + '%"></div></div>' +
          '<span class="bar-val">' + unit.hp + "/" + unit.maxHp + "</span>" +
        "</div>" +
        '<div class="unit-info-line"><span class="unit-info-k">Elements</span> ' +
          (species ? elementListLabel(species.elements || [species.element]) : "—") + "</div>" +
        '<div class="unit-info-line"><span class="unit-info-k">Weak to</span> ' + weakLabel + "</div>" +
        '<div class="unit-info-line"><span class="unit-info-k">Strong vs</span> ' + resistLabel + "</div>" +
        examineHtml +
        abilityHtml +
        '<div class="section-label">Abilities</div>' +
        (movesHtml || '<div class="empty-hint">No abilities.</div>') +
        '<div class="roster-sub unit-info-hint">Tap / click the monster to attack it. Right-click or long-press for this window.</div>' +
      "</div>"
    );
  };

  BattleUI.prototype.openUnitInfo = function (unitId) {
    var engine = this.app.engine;
    if (!engine || this.app.mode !== "battle" || typeof engine.getUnit !== "function") return false;
    var unit = engine.getUnit(unitId);
    if (!unit) return false;
    var el = this._ensureUnitInfo();
    var title = el.querySelector("#unit-info-title");
    var body = el.querySelector("#unit-info-body");
    if (title) title.textContent = unit.name || "Monster";
    // E56 (S-03): examining a foe in battle is the Examine scout — it earns its affinities.
    var BestEx = RPG.Engine.Bestiary;
    if (BestEx && unit.side === "enemy" && unit.monsterId && this.app && this.app.partyState) {
      var learnedFacts = BestEx.reveal(this.app.partyState, unit.monsterId, false);
      if (learnedFacts > 0 && RPG.Engine.Achievements) RPG.Engine.Achievements.bump(this.app.partyState, "weakRevealed", 1);
    }
    var BCu = RPG.Render && RPG.Render.BattleBaseRenderer;
    var partyLv = (BCu && typeof BCu.enemyPartyLevel === "function") ? BCu.enemyPartyLevel(engine) : 0;
    if (body) body.innerHTML = this._unitInfoHtml(unit, partyLv);
    el.classList.remove("hidden");
    return true;
  };

  BattleUI.prototype.setCombatBarPinned = function (pinned) {
    this.combatBarPinned = !!pinned;
    if (this.els.mainBarShell) {
      this.els.mainBarShell.classList.toggle("is-expanded", this.combatBarPinned);
    }
    if (this.combatBarPinned) this.setNavDrawerOpen(false);
  };

  // -------------------------------------------------------------------------
  // Touch nav drawer (phone layout only; the hamburger button is display:none on desktop)
  // -------------------------------------------------------------------------
  BattleUI.prototype.isNavDrawerOpen = function () {
    return !!(this.els.gameNav && this.els.gameNav.classList.contains("is-open"));
  };

  BattleUI.prototype.setNavDrawerOpen = function (open) {
    var isOpen = !!open;
    if (this.els.gameNav) this.els.gameNav.classList.toggle("is-open", isOpen);
    if (this.els.navBackdrop) this.els.navBackdrop.classList.toggle("hidden", !isOpen);
    if (this.els.mobileMenuBtn) {
      this.els.mobileMenuBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      this.els.mobileMenuBtn.classList.toggle("is-open", isOpen);
    }
  };

  BattleUI.prototype.toggleNavDrawer = function () {
    this.setNavDrawerOpen(!this.isNavDrawerOpen());
  };

  BattleUI.prototype._bindStaticEvents = function () {
    var self = this;

    this.els.bagBtn.addEventListener("click", function () { self.openBagModal(); });
    this.els.partyBtn.addEventListener("click", function () { self.openPartyModal(); });
    if (this.els.monstersBtn) {
      this.els.monstersBtn.addEventListener("click", function () { self.openMonstersModal(); });
    }
    this.els.skillsBtn.addEventListener("click", function () { self.openSkillsModal(); });
    this.els.mapBtn.addEventListener("click", function () { self.openMapModal(); });
    if (this.els.achievementsBtn) {
      this.els.achievementsBtn.addEventListener("click", function () { self.openAchievementsModal(); });
    }
    if (this.els.journalBtn) {
      this.els.journalBtn.addEventListener("click", function () { self.openJournalModal(); });
    }
    this.els.devBtn.addEventListener("click", function () { self.openDevModal(); });

    // ---- Touch nav drawer ----
    if (this.els.mobileMenuBtn) {
      this.els.mobileMenuBtn.addEventListener("click", function () {
        self.toggleNavDrawer();
      });
    }
    if (this.els.navBackdrop) {
      this.els.navBackdrop.addEventListener("click", function () {
        self.setNavDrawerOpen(false);
      });
    }
    if (this.els.gameNav) {
      // Any nav button closes the drawer; its own click handler still opens the modal.
      this.els.gameNav.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest(".nav-btn") : null;
        if (btn) self.setNavDrawerOpen(false);
      });
    }

    // Ticket 15 (2026-12-22): the top-bar FLEE button is retired - Flee stays in the
    // battle command dock (FLEE [5]). Guarded so the old markup still works.
    if (this.els.fleeBtn) {
      this.els.fleeBtn.addEventListener("click", function () {
        if (self.app.mode === "battle") {
          self.app.fleeBattle();
        }
      });
    }

    this.els.combatBarHandle.addEventListener("click", function () {
      self.setCombatBarPinned(!self.combatBarPinned);
    });

    this.els.partyModalClose.addEventListener("click", function () { self.closeAllModals(); });
    this.els.partyModalApply.addEventListener("click", function () {
      self.closeAllModals();
      self.renderAll();
    });

    // T0112: a click anywhere outside the paper-doll board / picker closes the gear picker.
    this.els.partyModalBody.addEventListener("click", function (ev) {
      if (!self._partyPickerSlot) return;
      var t = ev.target;
      if (t && t.closest && (t.closest(".gear-picker") || t.closest(".doll-slot"))) return;
      self._partyPickerSlot = null;
      self._renderPartyModal();
    });

    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-close-modal");
        var el = document.getElementById(id);
        if (el) el.classList.add("hidden");
      });
    });

    // Click backdrop to close centered modals
    [this.els.partyModal, this.els.bagModal, this.els.skillsModal, this.els.mapModal, this.els.devModal, this.els.monstersModal, this.els.shopModal, this.els.forgeModal, this.els.achievementsModal, this.els.journalModal, this.els.creatorModal, this.els.runSummaryModal].filter(Boolean).forEach(function (backdrop) {
      backdrop.addEventListener("click", function (ev) {
        if (ev.target === backdrop) {
          backdrop.classList.add("hidden");
        }
      });
    });

    document.addEventListener("keydown", function (e) {
      // Escape closes the touch nav drawer before anything else
      if (e.key === "Escape" && self.isNavDrawerOpen()) {
        e.preventDefault();
        self.setNavDrawerOpen(false);
        return;
      }

      // Escape closes any open modal first
      if (self.isAnyModalOpen()) {
        if (e.key === "Escape") {
          e.preventDefault();
          // T0112: an open gear picker closes on the first Escape (modal stays up).
          if (self._partyPickerSlot) {
            self._partyPickerSlot = null;
            self._renderPartyModal();
            return;
          }
          self.closeAllModals();
        }
        return;
      }

      // Tab toggles the expandable Main Bar during Combat
      if (e.key === "Tab" && self.app.mode === "battle") {
        e.preventDefault();
        self.setCombatBarPinned(!self.combatBarPinned);
        return;
      }

      // Global shortcuts for Main Bar & Dev Tools
      if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        self.openBagModal();
        return;
      }
      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        self.openPartyModal();
        return;
      }
      if (e.key === "k" || e.key === "K") {
        e.preventDefault();
        self.openSkillsModal();
        return;
      }
      if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        self.openMapModal();
        return;
      }
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        self.openMonstersModal();
        return;
      }
      // E36 (D152): T opens the Trophies of Alefia window.
      if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        self.openAchievementsModal();
        return;
      }
      // E39 (D172): J opens the Lantern Warden Ledger (the Journal).
      if (e.key === "j" || e.key === "J") {
        e.preventDefault();
        self.openJournalModal();
        return;
      }
      if (e.key === "`" || e.key === "F2") {
        e.preventDefault();
        self.openDevModal();
        return;
      }
      if (self.app.mode === "world") {
        if (e.key === "e" || e.key === "E" || e.key === " " || e.key === "Enter") {
          var res = self.app.world.interact();
          if (res) {
            e.preventDefault();
            // E26 (D45) + E28/D88 — the same sink the frame loop and the canvas tap use: a
            // vendor opens the shop modal, a portal plays the area veil, a monster starts a battle.
            self.app.handleWorldEvent(res);
          }
        }
        return;
      }

      self._handleBattleKeydown(e);
    });

      // Mouse hold fast-forward: holding the mouse button immediately reveals all remaining
      // victory reward rows (Space/Enter/Z/L/Esc already finish+return via _handleBattleKeydown).
      document.addEventListener("mousedown", function (e) {
        // Only act when a victory reveal is actually running
        if (RPG.UI && RPG.UI.VictoryReveal && RPG.UI.VictoryReveal.isRunning()) {
          RPG.UI.VictoryReveal.finish();
        }
      }, true);

  };

  BattleUI.prototype.resetForTurn = function () {
    this.menuMode = "root";
    this.pendingAction = null;
    this.app.battleRenderer.setTargetState([], []);
    this.renderAll();
  };

  // T0079 — Dev Tools "Fill Test Bag": stocks the global bag with one of each of the
  // 12 consumables (items.js) and drops the 9 weapons (gear.js) into the inventory,
  // so the bag / shop slot grids can be icon-checked in one press. F2 opens this panel.
  BattleUI.prototype.fillTestBag = function () {
    var party = RPG.Engine.Party;
    var state = this.app.partyState;
    if (!party || !state) return null;
    var itemIds = [
      "healing_herb", "mana_tonic", "camp_ration",
      "viper_gall_antidote", "smelling_salts", "brass_lamp_oil",
      "silver_tipped_cartridge", "crystal_powder_charge",
      "smoked_trout", "salted_ration", "bitter_draught", "ether_tincture"
    ];
    var weaponIds = [
      "flame_brand", "glacier_blade", "viper_dagger", "storm_staff", "hunters_bow",
      "sunlit_spear", "alchemist_flask", "valkyrie_halberd", "eclipse_katana"
    ];
    // T0081 / F0005 — the Bronze (tier 1), Iron (tier 2) and Steel (tier 3) per-slot sets
    var armorIds = [
      "plate_t1_head", "plate_t1_chest", "plate_t1_legs",
      "plate_t1_boots", "plate_t1_hands", "plate_t1_cloak",
      "plate_t2_head", "plate_t2_chest", "plate_t2_legs",
      "plate_t2_boots", "plate_t2_hands", "plate_t2_cloak",
      "plate_t3_head", "plate_t3_chest", "plate_t3_legs",
      "plate_t3_boots", "plate_t3_hands", "plate_t3_cloak"
    ];
    itemIds.forEach(function (id) { party.addBagItem(state, id, 1); });
    weaponIds.forEach(function (id) { party.addGearToInventory(state, id); });
    armorIds.forEach(function (id) { party.addGearToInventory(state, id); });
    this.app.world._addLog("[Dev] Test bag filled — 12 consumables + 9 weapons + 18 armor pieces.", "status");
    this.renderAll();
    this._renderDevModal();
    return { items: itemIds.length, weapons: weaponIds.length, armor: armorIds.length };
  };

  BattleUI.prototype.renderAll = function () {
    var isBattle = this.app.mode === "battle";
    this.els.appShell.classList.toggle("mode-battle", isBattle);
    this.els.appShell.classList.toggle("mode-world", !isBattle);
    if (this.els.fleeBtn) this.els.fleeBtn.classList.toggle("hidden", !isBattle);
    this.els.devBtn.classList.remove("is-debug-on"); // E35-L4 / D130: the Debug Flat toy is gone

    if (!isBattle) {
      this.setCombatBarPinned(false);
      this.els.overlay.classList.add("hidden");
      this._resetOverlayReveal(); // E27: leaving combat drops any running reward reveal
      this._renderWorldStatus();
    } else {
      this.setNavDrawerOpen(false); // never leave the drawer over a battle
      var engine = this.app.engine;
      if (!engine) return;
      this.els.locationPill.textContent = engine.encounter ? engine.encounter.name : "Battle";
      this._renderTurnStrip(engine);
      this._renderBattlePartyStrip(engine);
      this._renderCommandPanel(engine);
      this._renderCombatLog(engine);
      this._renderOverlay(engine);
    }
  };

  BattleUI.prototype._renderWorldStatus = function () {
    var world = this.app.world;
    var terrain = world.getCurrentTerrainInfo();
    this.els.locationPill.textContent = world.currentMap.name;
    this.els.terrainBadge.textContent = terrain.label;
    this.els.terrainBadge.classList.toggle("is-wild", !!terrain.isWild);
    this.els.terrainBadge.classList.toggle("is-safe", !terrain.isWild);

    var latest = world.log && world.log.length > 0 ? world.log[0].text : "";
    this.els.worldLastLog.textContent = latest;
  };

  // --- COMBAT UI (SEPARATE FROM OVERWORLD) ---
  BattleUI.prototype._renderTurnStrip = function (engine) {
    this.els.roundBadge.textContent = "ROUND " + engine.round;
    var order = engine.getUpcomingTurnOrder();
    // E56 (U-05): a crisp R+1 pill marks where next round's preview begins.
    var boundary = (typeof engine.getTurnPreviewBoundary === "function") ? engine.getTurnPreviewBoundary() : 0;
    var html = "";
    order.forEach(function (u, idx) {
      if (boundary > 0 && idx === boundary) html += '<span class="turn-round-break" aria-hidden="true">R+1</span>';
      var cls = "turn-pill " + (u.side === "hero" ? "is-hero" : "is-enemy") + (idx === 0 ? " is-active" : (boundary > 0 && idx >= boundary ? " is-next" : ""));
      var stunMark = u.statuses && u.statuses.stun ? " [STN]" : "";
      html += '<span class="' + cls + '">' + escapeHtml(u.name) + stunMark + "</span>";
    });
    this.els.turnStrip.innerHTML = html;
    // B0002: the canvas action banner must clear the DOM strip. The strip is
    // real screen px while the banner lives in the 960-logical canvas, so
    // convert the strip's bottom (relative to the battle canvas) into logical
    // units and hand the renderer the banner's top offset.
    this._syncBannerTop();
  };

  // B0002 — measure-and-hand-off (the achievementsUI/journalUI toast pattern):
  // pushes bannerTop = max(30, stripBottom-in-logical-px + 6) onto the live
  // battle renderer every strip render; every DOM read is guarded so the
  // headless smoke run keeps the 30 px constructor default.
  BattleUI.prototype._syncBannerTop = function () {
    var app = this.app;
    var renderer = app && (app.battleRenderer || app.renderer);
    if (!renderer || typeof renderer.bannerTop === "undefined") return;
    try {
      if (typeof document === "undefined" || !document || typeof document.getElementById !== "function") return;
      var strip = document.getElementById("turn-bar");
      var canvas = document.getElementById("battle-canvas");
      if (!strip || !canvas ||
          typeof strip.getBoundingClientRect !== "function" ||
          typeof canvas.getBoundingClientRect !== "function") return;
      var sr = strip.getBoundingClientRect();
      var cr = canvas.getBoundingClientRect();
      if (!(cr.width > 0) || !(sr.bottom > cr.top)) return;
      renderer.bannerTop = Math.max(30, Math.ceil((sr.bottom - cr.top) * 960 / cr.width) + 6);
    } catch (e) { /* headless / no DOM: keep the 30 px default */ }
  };

  // E56 (U-03) — classless hero cards: the equipped weapon's name ("Flame Brand"), or the
  // archetype's weapon-family label ("Sword & Shield") when the slot is empty. Monsters
  // (the Companion, caught beasts) keep their species role ("Phantom").
  BattleUI.prototype._heroCardMeta = function (unit, engine) {
    if (!unit) return "";
    if (unit.isMonster) return unit.role || "";
    var ps = (engine && engine.partyState) || (this.app && this.app.partyState) || null;
    var hero = (ps && unit.heroId) ? (ps.roster || {})[unit.heroId] : null;
    var weaponName = this._equippedWeaponName(hero, ps);
    if (weaponName) return weaponName;
    if (unit.familyLabel) return unit.familyLabel;
    return unit.role || "";
  };

  BattleUI.prototype._equippedWeaponName = function (hero, ps) {
    if (!hero || !ps || !hero.equipment || !hero.equipment.weapon) return null;
    var uid = hero.equipment.weapon;
    var inv = ps.inventory || [];
    for (var i = 0; i < inv.length; i++) {
      if (inv[i] && inv[i].uid === uid) {
        var def = RPG.Data.GEAR && RPG.Data.GEAR[inv[i].gearId];
        return def ? def.name : null;
      }
    }
    return null;
  };

  // E15 (D22): one read-only pill that tells the player what the Companion will do.
  BattleUI.prototype._companionIntentPill = function (engine, unit) {
    if (!engine || !unit || !unit.alive || !engine.getCompanionIntent) return "";
    var intent = engine.getCompanionIntent();
    if (!intent) return "";
    var label = "Defend";
    var suffix = "";
    if (intent.type === "attack") {
      label = "Attack";
      var atkTarget = intent.targetId ? engine.getUnit(intent.targetId) : null;
      suffix = atkTarget ? " → " + atkTarget.name : "";
    } else if (intent.type === "skill") {
      var sk = RPG.Data.SKILLS[intent.skillId];
      label = sk ? sk.name : "Move";
      if (sk && sk.targetType === "enemy_all") suffix = " (all foes)";
      else if (sk && sk.targetType === "ally_all") suffix = sk.category === "heal" ? " (party heal)" : " (party)";
      else if (sk && sk.targetType !== "self") {
        var skTarget = intent.targetId ? engine.getUnit(intent.targetId) : null;
        suffix = skTarget ? " → " + skTarget.name : "";
      }
    }
    return '<span class="status-tag intent-tag" style="--tag-accent:#d4af63" data-tip="Companion plans ' + escapeHtml(label) + (suffix ? ' ' + escapeHtml(suffix) : '') + '">NEXT · ' +
      escapeHtml(label) + escapeHtml(suffix) + '</span>';
  };

  BattleUI.prototype._renderBattlePartyStrip = function (engine) {
    var self = this;
    var heroes = engine.getHeroes();
    var activeId = engine.activeUnitId;
    var isTargetAlly = this.menuMode === "target" && this.pendingAction && this.pendingAction.targetSide === "hero";
    var selectedIds = this.app.battleRenderer.selectedTargetIds || [];

    var html = "";
    heroes.forEach(function (u) {
      var isActive = u.id === activeId && engine.phase === "player_input";
      var isTargeted = selectedIds.indexOf(u.id) !== -1;
      var cls = "hero-card";
      if (isActive) cls += " is-active";
      if (!u.alive) cls += " is-ko";
      if (isTargetAlly && (u.alive || (self.pendingAction && self.pendingAction.allowKo))) cls += " is-targetable";
      if (isTargeted) cls += " is-targeted";

      var speciesMeta = "";
      if (u.isMonster) {
        var mSpecies = RPG.Data.MONSTERS && RPG.Data.MONSTERS[u.monsterId];
        speciesMeta = mSpecies && RPG.Data.getMonsterElementLabel ? RPG.Data.getMonsterElementLabel(mSpecies) : "";
      }
      var hpPct = Math.round((u.hp / u.maxHp) * 100);
      var mpPct = u.maxMp > 0 ? Math.round((u.mp / u.maxMp) * 100) : 0;
      var ipPct = Math.round((u.ip / u.maxIp) * 100);
      var hpCls = hpPct <= 25 ? "low" : hpPct <= 50 ? "mid" : "";

      var badges = "";
      if (u.guarding) {
        badges += '<span class="status-tag" style="--tag-accent:#7d9bc4" data-tip="Guarding — reduced incoming damage this round">GRD</span>';
      }
      Object.keys(u.statuses || {}).forEach(function (stId) {
        var def = RPG.Data.STATUSES[stId];
        if (!def) return;
        var stRaw = u.statuses[stId];
        if (!stRaw) return;
        // E56 (U-04): the engine stores plain turns; older fixtures use { turns: n }.
        var stTurns = (typeof stRaw === "number") ? stRaw : (typeof stRaw.turns === "number" ? stRaw.turns : 0);
        var stLabel = def.short + (stTurns > 0 ? " " + stTurns : "");
        var stTip =
          escapeHtml(def.name) + ": " + escapeHtml(def.description || "") +
          (stTurns > 0 ? " · " + stTurns + " turn" + (stTurns === 1 ? "" : "s") + " left" : "");
        badges += '<span class="status-tag" style="--tag-accent:' + def.color +
          '" data-tip="' + stTip + '">' + stLabel + "</span>";
      });
      // E15 (D22): the Companion's planned action, telegraphed on its own unit card.
      if (u.isMonster) badges += self._companionIntentPill(engine, u);

      html +=
        '<div class="' + cls + '" data-unit-id="' + u.id + '">' +
          '<div class="hero-card-head">' +
            '<span class="hero-name">' + escapeHtml(u.name) + "</span>" +
            '<span class="hero-meta">Lv ' + u.level + " · " + escapeHtml(self._heroCardMeta(u, engine)) + "</span>" +
          "</div>" +
          '<div class="bar-row">' +
            '<span class="bar-label">HP</span>' +
            '<div class="bar-track"><div class="bar-fill hp ' + hpCls + '" style="width:' + hpPct + '%"></div></div>' +
            '<span class="bar-val">' + u.hp + "/" + u.maxHp + "</span>" +
          "</div>" +
          '<div class="bar-row">' +
            '<span class="bar-label">MP</span>' +
            '<div class="bar-track"><div class="bar-fill mp" style="width:' + mpPct + '%"></div></div>' +
            '<span class="bar-val">' + u.mp + "/" + u.maxMp + "</span>" +
          "</div>" +
          (u.isMonster
            ? '<div class="bar-row">' +
                '<span class="bar-label ip-lbl">ELM</span>' +
                '<span class="bar-val" style="flex:1;text-align:left">' + escapeHtml(speciesMeta) + "</span>" +
              "</div>"
            : '<div class="bar-row">' +
                '<span class="bar-label ip-lbl">IP</span>' +
                '<div class="bar-track"><div class="bar-fill ip ' + (ipPct >= 35 ? "ready" : "") + '" style="width:' + ipPct + '%"></div></div>' +
                '<span class="bar-val">' + u.ip + "%</span>" +
              "</div>") +
          '<div class="hero-statuses">' + badges + "</div>" +
        "</div>";
    });

    this.els.partyStrip.innerHTML = html;

    this.els.partyStrip.querySelectorAll(".hero-card").forEach(function (card) {
      var lpFired = false;
      var lpTimer = null;
      card.addEventListener("click", function () {
        if (lpFired) { lpFired = false; return; }
        self.handleUnitClick(card.getAttribute("data-unit-id"));
      });
      // E56 (U-01): right-click (desktop) or long-press (touch) on a hero card inspects it.
      card.addEventListener("contextmenu", function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        self.openUnitInfo(card.getAttribute("data-unit-id"));
      });
      card.addEventListener("pointerdown", function (ev) {
        if (!ev || ev.pointerType === "mouse") return;
        var uid = card.getAttribute("data-unit-id");
        lpFired = false;
        lpTimer = setTimeout(function () {
          lpFired = true;
          self.openUnitInfo(uid);
        }, HERO_CARD_LONG_PRESS_MS);
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach(function (evName) {
        card.addEventListener(evName, function () {
          if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
        });
      });
    });
  };

  BattleUI.prototype._renderCommandPanel = function (engine) {
    var self = this;
    var active = engine.getActiveUnit();

    if (engine.phase === "victory" || engine.phase === "defeat") {
      this.els.commandTitle.textContent = engine.phase === "victory" ? "Battle Won" : "Defeated";
      this.els.commandBody.innerHTML = '<div class="empty-hint">Use the dialog above to continue.</div>';
      return;
    }

    // E15 (D21): the Companion plays itself — say so instead of an empty "resolving" panel.
    if (engine.phase === "companion_turn" && active && active.isMonster) {
      var stanceLabel = "";
      (RPG.Data.COMPANION_STANCES || []).forEach(function (st) { if (st.id === active.stance) stanceLabel = st.label; });
      this.els.commandTitle.textContent = active.name + " — Companion (auto)";
      this.els.commandBody.innerHTML = '<div class="empty-hint">' + escapeHtml(stanceLabel || "Aggressive") + " stance · " +
        this._companionIntentPill(engine, active) + "</div>";
      return;
    }

    if (this.app.isAnimating || engine.phase !== "player_input" || !active || active.side !== "hero") {
      this.els.commandTitle.textContent = active ? active.name + "'s Turn" : "Resolving...";
      this.els.commandBody.innerHTML = '<div class="empty-hint">Resolving combat actions...</div>';
      return;
    }

    var isMonsterTurn = !!active.isMonster;
    var hero = isMonsterTurn ? null : this.app.partyState.roster[active.heroId];
    var ipSkills = isMonsterTurn ? [] : RPG.Engine.Party.getHeroIpSkills(hero, this.app.partyState);
    var magicSkills = isMonsterTurn
      ? (active.skills || []).map(function (id) { return RPG.Data.SKILLS[id]; }).filter(Boolean)
      : RPG.Engine.Party.getHeroMagicSkills(hero);

    if (this.menuMode === "root") {
      var hasReadyIp = ipSkills.some(function (entry) { return active.ip >= entry.skill.ipCost; });
      var fleeCheck = engine.canFlee();
      // E52 (F-04): the Field-Kit command — the battle-only consumables in the Global Bag.
      var kitEntries = isMonsterTurn ? [] : engine.getFieldKitEntries(active);
      var kitUsable = kitEntries.filter(function (entry) { return entry.usable; }).length;
      // Stage Left (v0.8.15-alpha.008): the grid is 3 x 2 only (Attack · Magic · Catch /
      // Defend · IP · Flee). The Field-Kit leaves the grid and becomes a small chip on
      // the command-title row; the 6 key still opens it.
      var kitChipHtml = isMonsterTurn ? "" :
        '<button class="cmd-kit-chip" data-cmd="item" type="button" data-tip="Field-Kit — battle items in the Global Bag (6)">' +
          cmdIcon("item") + '<span class="kit-key">6</span><strong>Field-Kit</strong>' +
          "<small>" + (kitEntries.length ? kitEntries.length + " · " + kitUsable + " ready" : "empty") + "</small>" +
        "</button>";
      this.els.commandTitle.innerHTML =
        '<span class="cmd-title-text">' + escapeHtml(active.name + " — Choose Command" + (isMonsterTurn ? " (Companion)" : "")) + "</span>" + kitChipHtml;
      this.els.commandBody.innerHTML =
        '<div class="cmd-grid">' +
          '<button class="cmd-btn" data-cmd="attack">' + cmdIcon("attack") + '<span class="kbd">1</span><strong>Attack</strong><small>' + (isMonsterTurn ? "Physical strike" : "Physical strike (+8 IP)") + "</small></button>" +
          '<button class="cmd-btn" data-cmd="defend">' + cmdIcon("defend") + '<span class="kbd">2</span><strong>Defend</strong><small>' + (isMonsterTurn ? "-45% dmg taken" : "-45% dmg taken, +12 IP") + "</small></button>" +
          '<button class="cmd-btn" data-cmd="magic">' + cmdIcon("magic") + '<span class="kbd">3</span><strong>' + (isMonsterTurn ? "Moves" : "Magick") + '</strong><small>' + magicSkills.length + (isMonsterTurn ? " monster moves (MP)" : " spells (MP)") + "</small></button>" +
          (isMonsterTurn ? "" : '<button class="cmd-btn ' + (hasReadyIp ? "is-ip-ready" : "") + '" data-cmd="ip">' + cmdIcon("ip") + '<span class="kbd">4</span><strong>IP Skill</strong><small>' + ipSkills.length + " gear skills (IP)</small></button>") +
          (isMonsterTurn ? "" : '<button class="cmd-btn" data-cmd="item">' + cmdIcon("item") + '<span class="kbd">5</span><strong>Combat Items</strong><small>Field-Kit / Catch</small></button>') +
          '<button class="cmd-btn is-flee-btn" data-cmd="flee"' + (fleeCheck.allowed ? "" : " disabled") + '>' + cmdIcon("flee") + '<span class="kbd">6</span><strong>Flee</strong><small>' + (fleeCheck.allowed ? "Instantly escape back to map" : escapeHtml(fleeCheck.reason || "Cannot flee")) + "</small></button>" +
        "</div>";

      this.els.commandBody.querySelectorAll(".cmd-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          self._selectRootCommand(btn.getAttribute("data-cmd"));
        });
      });
      var kitChip = this.els.commandTitle.querySelector(".cmd-kit-chip");
      if (kitChip) {
        kitChip.addEventListener("click", function () {
          self._selectRootCommand("item");
        });
      }
    } else if (this.menuMode === "magic") {
      this.els.commandTitle.textContent = active.name + (isMonsterTurn ? " — Moves" : " — Magic Spells");
      var mHtml = '<div class="skill-list">';
      magicSkills.forEach(function (sk) {
        var canAfford = active.mp >= sk.mpCost;
        var el = RPG.Data.ELEMENTS[sk.element] || RPG.Data.ELEMENTS.physical;
        mHtml +=
          '<button class="skill-row" data-skill-id="' + sk.id + '"' + (canAfford ? "" : " disabled") + ">" +
            '<div class="skill-main">' +
              '<span class="el-chip" style="color:' + el.color + ";background:" + el.bg + '">' + el.short + "</span>" +
              '<span class="skill-name">' + escapeHtml(sk.name) + "</span>" +
              '<span class="skill-scope">' + self._scopeLabel(sk.targetType) + "</span>" +
            "</div>" +
            '<div class="skill-sub">' + escapeHtml(sk.description) + "</div>" +
            '<span class="skill-cost mp">' + sk.mpCost + " MP</span>" +
          "</button>";
      });
      mHtml += '</div><div class="sub-actions"><button class="link-btn" data-back="1">Back [Esc]</button></div>';
      this.els.commandBody.innerHTML = mHtml;
      this._bindSkillButtons();
    } else if (this.menuMode === "ip") {
      this.els.commandTitle.textContent = active.name + " — Gear-Linked IP Skills (" + active.ip + "% IP)";
      var ipHtml = '<div class="skill-list">';
      if (ipSkills.length === 0) {
        ipHtml += '<div class="empty-hint">No gear equipped. Equip gear in Party Setup to unlock IP skills.</div>';
      } else {
        ipSkills.forEach(function (entry) {
          var sk = entry.skill;
          var canAfford = active.ip >= sk.ipCost;
          var el = RPG.Data.ELEMENTS[sk.element] || RPG.Data.ELEMENTS.physical;
          ipHtml +=
            '<button class="skill-row ip-row" data-skill-id="' + sk.id + '"' + (canAfford ? "" : " disabled") + ">" +
              '<div class="skill-main">' +
                '<span class="el-chip" style="color:' + el.color + ";background:" + el.bg + '">' + el.short + "</span>" +
                '<span class="skill-name">' + escapeHtml(sk.name) + "</span>" +
                '<span class="gear-origin">' + escapeHtml(entry.gearName) + "</span>" +
              "</div>" +
              '<div class="skill-sub">' + escapeHtml(sk.description) + "</div>" +
              '<span class="skill-cost ip">' + sk.ipCost + " IP</span>" +
            "</button>";
        });
      }
      ipHtml += '</div><div class="sub-actions"><button class="link-btn" data-back="1">Back [Esc]</button></div>';
      this.els.commandBody.innerHTML = ipHtml;
      this._bindSkillButtons();
    } else if (this.menuMode === "item") {
      // E52 (F-04 · D182–D183): the Field-Kit — battle-only bag items, one per hero turn.
      this.els.commandTitle.textContent = active.name + " — Field-Kit";
      var kitList = engine.getFieldKitEntries(active);
      var kHtml = '<div class="skill-list">';
      if (kitList.length === 0) {
        kHtml += '<div class="empty-hint">No Field-Kit items in the bag — Sera of the Scales in Elcid sells Antidote, Smelling Salts, Brass Lamp Oil and Foundry ordnance.</div>';
      } else {
        kitList.forEach(function (entry) {
          kHtml +=
            '<button class="skill-row kit-row" data-item-id="' + entry.id + '"' + (entry.usable ? "" : " disabled") + ">" +
              '<div class="skill-main">' +
                '<span class="el-chip" style="color:' + (entry.item.color || "#e2e8f0") + ';background:#1e293b">' + escapeHtml(itemScopeLabel(entry.item)) + "</span>" +
                '<span class="skill-name">' + escapeHtml(entry.item.name) + "</span>" +
                '<span class="skill-scope">x' + entry.qty + "</span>" +
              "</div>" +
              '<div class="skill-sub">' + escapeHtml(entry.item.description) + "</div>" +
              '<span class="skill-cost">' + (entry.usable ? "Use" : "No target") + "</span>" +
            "</button>";
        });
      }
      kHtml += '</div><div class="sub-actions"><button class="link-btn" data-back="1">Back [Esc]</button></div>';
      this.els.commandBody.innerHTML = kHtml;
      this.els.commandBody.querySelectorAll("[data-item-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          self._selectFieldKitItem(btn.getAttribute("data-item-id"));
        });
      });
      var kitBack = this.els.commandBody.querySelector("[data-back]");
      if (kitBack) {
        kitBack.addEventListener("click", function () { self._cancelSubmenu(); });
      }
    } else if (this.menuMode === "target" && this.pendingAction) {
      var pa = this.pendingAction;
      var targetUnit = engine.getUnit(pa.candidates[pa.selectedIndex]);
      this.els.commandTitle.textContent = "Select Target — " + pa.label;
      var tHtml = '<div class="target-bar">';
      pa.candidates.forEach(function (cid, idx) {
        var u = engine.getUnit(cid);
        if (!u) return;
        var activeCls = idx === pa.selectedIndex ? " is-chosen" : "";
        var weakInfo = "";
        if (u.side === "enemy" && pa.element) {
          var aff = RPG.Engine.Formulas.getElementAffinity(u, pa.element);
          if (aff.type === "weak") weakInfo = ' <span class="aff-weak">WEAK</span>';
          else if (aff.type === "resist") weakInfo = ' <span class="aff-resist">RESIST</span>';
        } else if (u.side === "enemy" && pa.type === "catch") {
          var catchPreview = RPG.Engine.Formulas.calculateCaptureChance(engine.getActiveUnit(), u);
          weakInfo = ' <span class="aff-weak">' + catchPreview.percent + "%</span>";
        }
        tHtml +=
          '<button class="target-chip' + activeCls + '" data-target-idx="' + idx + '">' +
            escapeHtml(u.name) + " (" + u.hp + "/" + u.maxHp + ")" + weakInfo +
          "</button>";
      });
      tHtml +=
        "</div>" +
        '<div class="sub-actions">' +
          '<button class="primary-btn" id="btn-confirm-target">Confirm' + (targetUnit ? " (" + escapeHtml(targetUnit.name) + ")" : "") + " [Enter]</button>" +
          '<button class="link-btn" data-back="1">Cancel [Esc]</button>' +
        "</div>";
      this.els.commandBody.innerHTML = tHtml;

      this.els.commandBody.querySelectorAll(".target-chip").forEach(function (chip) {
        chip.addEventListener("click", function () {
          var idx = parseInt(chip.getAttribute("data-target-idx"), 10);
          if (idx === self.pendingAction.selectedIndex) {
            self._confirmPendingTarget();
          } else {
            self.pendingAction.selectedIndex = idx;
            self._syncTargetHighlight();
            self._renderCommandPanel(self.app.engine);
            self._renderBattlePartyStrip(self.app.engine);
          }
        });
      });

      var confirmBtn = document.getElementById("btn-confirm-target");
      if (confirmBtn) {
        confirmBtn.addEventListener("click", function () { self._confirmPendingTarget(); });
      }
      var backBtn = this.els.commandBody.querySelector("[data-back]");
      if (backBtn) {
        backBtn.addEventListener("click", function () { self._cancelSubmenu(); });
      }
    }
  };

  BattleUI.prototype._bindSkillButtons = function () {
    var self = this;
    this.els.commandBody.querySelectorAll(".skill-row").forEach(function (btn) {
      btn.addEventListener("click", function () {
        self._selectSkill(btn.getAttribute("data-skill-id"));
      });
    });
    var backBtn = this.els.commandBody.querySelector("[data-back]");
    if (backBtn) {
      backBtn.addEventListener("click", function () { self._cancelSubmenu(); });
    }
  };

  BattleUI.prototype._scopeLabel = function (targetType) {
    if (targetType === "enemy_all") return "All Foes";
    if (targetType === "ally_all") return "All Allies";
    if (targetType === "ally_single") return "1 Ally";
    if (targetType === "self") return "Self";
    return "1 Foe";
  };

  BattleUI.prototype._selectRootCommand = function (cmd) {
    var engine = this.app.engine;
    if (!engine || engine.phase !== "player_input" || this.app.isAnimating) return;

    if (cmd === "flee") {
      this.app.fleeBattle();
      return;
    }
    if (cmd === "defend") {
      this.app.submitPlayerAction({ type: "defend" });
      return;
    }
    if (cmd === "magic") {
      this.menuMode = "magic";
      this._renderCommandPanel(engine);
      return;
    }
    if (cmd === "ip") {
      this.menuMode = "ip";
      this._renderCommandPanel(engine);
      return;
    }
    if (cmd === "item") {
      // E52 (F-04): the Field-Kit submenu.
      this.menuMode = "item";
      this._renderCommandPanel(engine);
      return;
    }
    if (cmd === "attack") {
      var enemies = engine.getAliveBySide("enemy").map(function (u) { return u.id; });
      if (enemies.length === 0) return;
      this.menuMode = "target";
      this.pendingAction = {
        type: "attack",
        label: "Attack",
        element: "physical",
        targetSide: "enemy",
        candidates: enemies,
        selectedIndex: 0
      };
      this._syncTargetHighlight();
      this._renderCommandPanel(engine);
      this._renderBattlePartyStrip(engine);
      return;
    }
    if (cmd === "catch") {
      var catchables = engine.getCatchableEnemies ? engine.getCatchableEnemies() : [];
      if (catchables.length === 0) return;
      var catchActor = engine.getActiveUnit();
      var bestIdx = 0;
      var bestChance = -1;
      catchables.forEach(function (u, idx) {
        var info = RPG.Engine.Formulas.calculateCaptureChance(catchActor, u);
        if (info.chance > bestChance) {
          bestChance = info.chance;
          bestIdx = idx;
        }
      });
      this.menuMode = "target";
      this.pendingAction = {
        type: "catch",
        label: "Catch Monster",
        element: null,
        targetSide: "enemy",
        candidates: catchables.map(function (u) { return u.id; }),
        selectedIndex: bestIdx
      };
      this._syncTargetHighlight();
      this._renderCommandPanel(engine);
      this._renderBattlePartyStrip(engine);
    }
  };

  BattleUI.prototype._selectSkill = function (skillId) {
    var engine = this.app.engine;
    var skill = RPG.Data.SKILLS[skillId];
    if (!engine || !skill) return;

    if (skill.targetType === "enemy_all" || skill.targetType === "ally_all" || skill.targetType === "self") {
      this.app.submitPlayerAction({ type: "skill", skillId: skill.id });
      return;
    }

    var targetSide = skill.targetType === "ally_single" ? "hero" : "enemy";
    var candidates = engine.getAliveBySide(targetSide).map(function (u) { return u.id; });
    if (candidates.length === 0) return;

    var defaultIdx = 0;
    if (targetSide === "hero" && skill.category === "heal") {
      var lowestRatio = 2;
      candidates.forEach(function (cid, idx) {
        var u = engine.getUnit(cid);
        var ratio = u.hp / u.maxHp;
        if (ratio < lowestRatio) {
          lowestRatio = ratio;
          defaultIdx = idx;
        }
      });
    }

    this.menuMode = "target";
    this.pendingAction = {
      type: "skill",
      skillId: skill.id,
      label: skill.name,
      element: skill.element,
      targetSide: targetSide,
      candidates: candidates,
      selectedIndex: defaultIdx
    };
    this._syncTargetHighlight();
    this._renderCommandPanel(engine);
    this._renderBattlePartyStrip(engine);
  };

  // E52 (F-04 · M-01) — a Field-Kit item picked in the submenu: an enemy-wide charge fires
  // at once, everything else opens the target picker over its legal candidates (a fallen
  // ally for Tether Pull, a poisoned / stunned ally for a cure, a foe for a cartridge).
  BattleUI.prototype._selectFieldKitItem = function (itemId) {
    var engine = this.app.engine;
    var def = RPG.Data.ITEMS && RPG.Data.ITEMS[itemId];
    if (!engine || !def || !def.fieldKit) return;
    if (def.targetType === "enemy_all") {
      this.app.submitPlayerAction({ type: "item", itemId: itemId });
      return;
    }
    var side = def.targetType === "enemy_single" ? "enemy" : "hero";
    var candidates = side === "enemy"
      ? engine.getAliveBySide("enemy").map(function (u) { return u.id; })
      : engine.getHeroes().filter(function (u) {
          if (def.revivePct) return !u.alive;
          if (!u.alive) return false;
          return def.cures ? !!u.statuses[def.cures] : true;
        }).map(function (u) { return u.id; });
    if (candidates.length === 0) return;

    this.menuMode = "target";
    this.pendingAction = {
      type: "item",
      itemId: itemId,
      label: def.name,
      element: null,
      targetSide: side,
      allowKo: !!def.revivePct,
      candidates: candidates,
      selectedIndex: 0
    };
    this._syncTargetHighlight();
    this._renderCommandPanel(engine);
    this._renderBattlePartyStrip(engine);
  };

  BattleUI.prototype._syncTargetHighlight = function () {
    if (!this.pendingAction) {
      this.app.battleRenderer.setTargetState([], []);
      return;
    }
    var selId = this.pendingAction.candidates[this.pendingAction.selectedIndex];
    this.app.battleRenderer.setTargetState(this.pendingAction.candidates, selId ? [selId] : []);
  };

  BattleUI.prototype._confirmPendingTarget = function () {
    if (!this.pendingAction) return;
    var targetId = this.pendingAction.candidates[this.pendingAction.selectedIndex];
    var payload = { type: this.pendingAction.type, targetId: targetId };
    if (this.pendingAction.skillId) payload.skillId = this.pendingAction.skillId;
    if (this.pendingAction.itemId) payload.itemId = this.pendingAction.itemId;
    this.pendingAction = null;
    this.menuMode = "root";
    this.app.battleRenderer.setTargetState([], []);
    this.app.submitPlayerAction(payload);
  };

  BattleUI.prototype._cancelSubmenu = function () {
    this.menuMode = "root";
    this.pendingAction = null;
    this.app.battleRenderer.setTargetState([], []);
    this._renderCommandPanel(this.app.engine);
    this._renderBattlePartyStrip(this.app.engine);
  };

  BattleUI.prototype.handleUnitClick = function (unitId) {
    var engine = this.app.engine;
    if (!engine || engine.phase !== "player_input" || this.app.isAnimating) return;

    if (this.menuMode === "target" && this.pendingAction) {
      var idx = this.pendingAction.candidates.indexOf(unitId);
      if (idx !== -1) {
        this.pendingAction.selectedIndex = idx;
        this._confirmPendingTarget();
      }
      return;
    }

    var unit = engine.getUnit(unitId);
    if (this.menuMode === "root" && unit && unit.side === "enemy" && unit.alive) {
      this.app.submitPlayerAction({ type: "attack", targetId: unit.id });
    }
  };

  BattleUI.prototype._handleBattleKeydown = function (e) {
    var engine = this.app.engine;
    if (!engine) return;

    // E27 (D49): the victory overlay is keyboard-drivable — Continue/Leave in the
    // existing document handler (never a second listener). Escape closes modals earlier
    // in that handler, so it only reaches here when the overlay is really on top.
    if (engine.phase === "victory") {
      // Follow-up 2026-12-16 (user): the card has a single option (Continue), so every
      // Continue key leaves at once — returnToWorld() cancels a running EXP count-up.
      if (e.key === "Enter" || e.key === " " || e.key === "z" || e.key === "Z" ||
          e.key === "l" || e.key === "L" || e.key === "Escape") {
        e.preventDefault();
        this.app.returnToWorld(true);
      }
      return;
    }

    if (engine.phase !== "player_input" || this.app.isAnimating) return;

    if (e.key === "Escape" || e.key === "x" || e.key === "X") {
      if (this.menuMode !== "root") {
        e.preventDefault();
        this._cancelSubmenu();
      }
      return;
    }

    if (this.menuMode === "root") {
      if (e.key === "1") { e.preventDefault(); this._selectRootCommand("attack"); }
      else if (e.key === "2") { e.preventDefault(); this._selectRootCommand("magic"); }
      else if (e.key === "3") { e.preventDefault(); this._selectRootCommand("ip"); }
      else if (e.key === "4") { e.preventDefault(); this._selectRootCommand("defend"); }
      else if (e.key === "5") { e.preventDefault(); this._selectRootCommand("flee"); }
      else if (e.key === "6") { e.preventDefault(); this._selectRootCommand("item"); }
      else if (e.key === "c" || e.key === "C") { e.preventDefault(); this._selectRootCommand("catch"); }
    } else if (this.menuMode === "target" && this.pendingAction) {
      var len = this.pendingAction.candidates.length;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        this.pendingAction.selectedIndex = (this.pendingAction.selectedIndex - 1 + len) % len;
        this._syncTargetHighlight();
        this._renderCommandPanel(engine);
        this._renderBattlePartyStrip(engine);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        this.pendingAction.selectedIndex = (this.pendingAction.selectedIndex + 1) % len;
        this._syncTargetHighlight();
        this._renderCommandPanel(engine);
        this._renderBattlePartyStrip(engine);
      } else if (e.key === "Enter" || e.key === "z" || e.key === "Z" || e.key === " ") {
        e.preventDefault();
        this._confirmPendingTarget();
      }
    }
  };

  BattleUI.prototype._renderCombatLog = function (engine) {
    var html = "";
    engine.log.slice(0, 14).forEach(function (entry) {
      html += '<div class="log-entry tone-' + entry.tone + '">' + escapeHtml(entry.text) + "</div>";
    });
    this.els.logList.innerHTML = html;
  };

  // E27: cancel a running reward reveal + forget the last rendered overlay state.
  BattleUI.prototype._resetOverlayReveal = function () {
    if (RPG.UI && RPG.UI.VictoryReveal) RPG.UI.VictoryReveal.cancel();
    this._overlayKey = null;
    this._overlayPhase = null;
  };

  BattleUI.prototype._renderOverlay = function (engine) {
    var self = this;
    if (engine.phase !== "victory" && engine.phase !== "defeat") {
      this.els.overlay.classList.add("hidden");
      this._resetOverlayReveal();
      return;
    }

    // E27: rebuild the card only when the overlay really changed (a new victory/defeat).
    // renderAll() runs many times while a battle resolves; without this guard every call
    // would re-write the innerHTML and restart the staggered reveal (D51).
    var overlayHidden = this.els.overlay.classList.contains("hidden");
    var overlayKey = engine.phase === "victory" ? engine.rewards : engine;
    if (!overlayHidden && this._overlayKey === overlayKey && this._overlayPhase === engine.phase) return;
    this._resetOverlayReveal();
    this._overlayKey = overlayKey;
    this._overlayPhase = engine.phase;

    this.els.overlay.classList.remove("hidden");

    if (engine.phase === "victory") {
      // Play the victory fanfare/jingle when the Victory screen opens (uses the existing audio/SFX system and respects mute/volume settings)
      if (RPG.Engine && RPG.Engine.Sfx) RPG.Engine.Sfx.play("victory");
      var r = engine.rewards;
      var expRows = "";
      r.expResults.forEach(function (er) {
        var levelled = er.newLevel > er.oldLevel;
        var lvlUp = levelled
          ? ' <span class="lvl-up">LEVEL UP! Lv ' + er.oldLevel + " -> " + er.newLevel + "</span>"
          : " (Lv " + er.newLevel + ")";
        var learned = er.learnedSkills.length > 0
          ? ' <span class="learned-tag">Learned: ' + escapeHtml(er.learnedSkills.join(", ")) + "</span>"
          : "";
        // E27 (D51): data-reveal-row = staggered reveal, data-count-to = EXP count-up,
        // data-level-up = the level_up sound fires the moment this row appears.
        expRows +=
          '<div class="reward-row" data-reveal-row data-count-to="' + er.gainedExp + '"' + (levelled ? ' data-level-up="1"' : "") + ">" +
            "<span>" + escapeHtml(er.name) + (er.isActive ? "" : " <small>(Reserve)</small>") + "</span>" +
            '<span>+<span class="exp-num" data-exp-count>' + er.gainedExp + "</span> EXP" + lvlUp + learned + "</span>" +
          "</div>";
      });

      // Companion monster EXP (separate stream) + caught monster summary
      var monsterRows = "";
      ((r.expResults && r.expResults.monsterResults) || []).forEach(function (mr) {
        var mLevelled = mr.newLevel > mr.oldLevel;
        var mLvlUp = mLevelled
          ? ' <span class="lvl-up">LEVEL UP! Lv ' + mr.oldLevel + " -> " + mr.newLevel + "</span>"
          : " (Lv " + mr.newLevel + ")";
        var mLearned = mr.learnedSkills.length > 0
          ? ' <span class="learned-tag">Learned: ' + escapeHtml(mr.learnedSkills.join(", ")) + "</span>"
          : "";
        monsterRows +=
          '<div class="reward-row monster-row" data-reveal-row data-count-to="' + mr.gainedExp + '"' + (mLevelled ? ' data-level-up="1"' : "") + ">" +
            "<span>" + escapeHtml(mr.name) + " <small>(Companion)</small></span>" +
            '<span>+<span class="exp-num" data-exp-count>' + mr.gainedExp + "</span> EXP" + mLvlUp + mLearned + "</span>" +
          "</div>";
      });

      var caughtHtml = "";
      if (r.caughtMonsters && r.caughtMonsters.length > 0) {
        caughtHtml =
          '<div class="catch-reward-box" data-reveal-row>' +
            "<strong>Monsters Caught:</strong> " +
            r.caughtMonsters.map(function (cm) {
              return escapeHtml(cm.name) + " (Lv " + cm.level + ")";
            }).join(", ") +
            ' <span class="roster-sub">— manage them in the Monsters modal [N].</span>' +
          "</div>";
      }

      // E26 (D86/D51): the gold row rides the same staggered reveal + count-up as EXP.
      var goldRow = "";
      if (r.gold && r.gold > 0) {
        goldRow =
          '<div class="reward-row gold-row" data-reveal-row data-count-to="' + r.gold + '">' +
            "<span>Gold</span>" +
            '<span>+<span class="exp-num" data-exp-count>' + r.gold + "</span> G</span>" +
          "</div>";
      }

      // Ticket 02 (D285, 2026-12-20): the resource haul rides the same staggered reveal as
      // gold (no count-up — it is a list of materials, not one number).
      var materialsRow = "";
      if (r.resourceDrops && r.resourceDrops.length > 0) {
        materialsRow =
          '<div class="reward-row materials-row" data-reveal-row>' +
            "<span>Materials</span>" +
            "<span>" + r.resourceDrops.map(function (d) {
              return escapeHtml(d.name || d.id) + " ×" + d.qty;
            }).join(" · ") + "</span>" +
          "</div>";
      }

      var lootHtml = "";
      if (r.loot) {
        var ipSk = RPG.Data.SKILLS[r.loot.ipSkillId];
        lootHtml =
          '<div class="loot-box" data-reveal-row>' +
            "<strong>Gear Obtained:</strong> " + escapeHtml(r.loot.name) + " (" + r.loot.slot + ")" +
            (ipSk ? " — Grants IP Skill <strong>" + escapeHtml(ipSk.name) + "</strong>" : "") +
          "</div>";
      }

      this.els.overlayContent.innerHTML =
        "<h2>Victory</h2>" +
        '<p class="overlay-sub">Encounter cleared. Active heroes gained ' + r.totalExp + " EXP (Reserve heroes gained 50%).</p>" +
        '<div class="reward-list">' + expRows + monsterRows + goldRow + materialsRow + "</div>" +
        caughtHtml +
        lootHtml +
        // E27 (D49): sticky footer — the reward list scrolls, the button never leaves the screen.
        // Follow-up 2026-12-16 (user): the victory card offers a single option — Continue
        // (the mid-card Fight Again and the second Leave Combat button are both gone).
        '<div class="overlay-footer">' +
          '<button class="primary-btn" id="btn-return-world">Continue</button>' +
        "</div>";

      document.getElementById("btn-return-world").addEventListener("click", function () {
        self.app.returnToWorld(true); // returnToWorld() cancels a running EXP count-up
      });

      // Follow-up 2026-12-16: every reward row is visible at once; only the EXP count-up
      // (~400 ms) and the level_up sound (one per LEVEL UP row) are still animated.
      if (RPG.UI && RPG.UI.VictoryReveal) RPG.UI.VictoryReveal.start(this.els.overlayContent);
    } else {
      this.els.overlayContent.innerHTML =
        "<h2>Party Defeated</h2>" +
        '<p class="overlay-sub">Rest at Elcid Village Inn, refine your gear IP skills, and challenge the path again.</p>' +
        // E27 (D49): same card structure as victory — scrollable body + sticky footer.
        '<div class="overlay-footer">' +
          '<button class="primary-btn" id="btn-wake-inn">Wake at Elcid Inn</button>' +
          '<button class="secondary-btn" id="btn-retry-defeat">Heal &amp; Retry</button>' +
        "</div>";

      document.getElementById("btn-wake-inn").addEventListener("click", function () {
        self._resetOverlayReveal();
        self.app.world.recoverAtVillageInn();
        self.app.returnToWorld(false);
      });
      document.getElementById("btn-retry-defeat").addEventListener("click", function () {
        self._resetOverlayReveal();
        self.app.startEncounter(self.app.currentEncounterId, true, self.app.activeBattleMeta);
      });
    }
  };

  // --- T0112: PAPER-DOLL GEAR BOARD (11 tiles, mock layout) -----------------
  // Three slots are live (the only ones the game has): Main -> weapon,
  // Chest -> armor, Ring -> accessory. The other eight are reserved placeholder
  // tiles (disabled, data-slot-locked) and never accept items.
  var DOLL_TILES = [
    { key: "head", label: "Head", slot: null },
    { key: "back", label: "Back", slot: null },
    { key: "neck", label: "Neck", slot: null },
    { key: "wrists", label: "Wrists", slot: null },
    { key: "main", label: "Main", slot: "weapon" },
    { key: "chest", label: "Chest", slot: "armor" },
    { key: "offhand", label: "Off-hand", slot: null },
    { key: "legs", label: "Legs", slot: null },
    { key: "hands", label: "Hands", slot: null },
    { key: "feet", label: "Feet", slot: null },
    { key: "ring", label: "Ring", slot: "accessory" }
  ];

  // Inline silhouettes for the empty / reserved tiles (no bitmap art).
  var DOLL_SILHOUETTES = {
    head: '<path d="M5 13a7 7 0 0 1 14 0v4H5z"/><path d="M12 6v11"/>',
    back: '<path d="M8 6h8l3 14H5z"/>',
    neck: '<circle cx="12" cy="14" r="4"/><path d="M8 5l4 4 4-4"/>',
    wrists: '<rect x="4" y="9" width="6" height="6" rx="1"/><rect x="14" y="9" width="6" height="6" rx="1"/>',
    main: '<path d="M12 3v14"/><path d="M8 12h8"/><path d="M9 21h6"/>',
    chest: '<path d="M6 5h12v6c0 4-3 7-6 7s-6-3-6-7z"/>',
    offhand: '<path d="M12 4l7 3v6c0 4-3 6-7 8-4-2-7-4-7-8V7z"/>',
    legs: '<path d="M7 4h4v10l-1 6H6l1-6z"/><path d="M13 4h4v10l1 6h-4l-1-6z"/>',
    hands: '<path d="M8 9h8v5a4 4 0 0 1-8 0z"/><path d="M8 9V5m4 4V4m4 5V6"/>',
    feet: '<path d="M8 5h4v8l3 2v4H6v-6z"/>',
    ring: '<circle cx="12" cy="14" r="5"/><path d="M10 6h4l1 3-3 2-3-2z"/>'
  };

  function dollSilhouetteHtml(key) {
    return '<svg class="doll-slot-sil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (DOLL_SILHOUETTES[key] || "") + "</svg>";
  }

  function findGearInstance(ps, uid) {
    if (!uid) return null;
    var inv = (ps && Array.isArray(ps.inventory)) ? ps.inventory : [];
    for (var i = 0; i < inv.length; i++) {
      if (inv[i] && inv[i].uid === uid) return inv[i];
    }
    return null;
  }

  // T0113 — gear attribute text ("+12 STR · +3% Crit") for the picker rows and
  // the bag examine strip.
  var STAT_LABEL = {
    str: "STR", dex: "DEX", int: "INT", armour: "Armour", crit: "Crit", res: "Res",
    block: "Block", dodge: "Dodge", parry: "Parry", maxHp: "HP", maxMp: "MP"
  };
  var STAT_PCT = { crit: 1, res: 1, block: 1, dodge: 1, parry: 1 };
  function gearStatsText(statsObj) {
    if (!statsObj) return "";
    return Object.keys(statsObj).map(function (k) {
      var label = STAT_LABEL[k] || k;
      return "+" + statsObj[k] + (STAT_PCT[k] ? "% " : " ") + label;
    }).join(" · ");
  }

  // T0113 — the PRIMARY (STR · DEX · INT) + SECONDARY (Critical Strike · Armour ·
  // Resistance · Block · Dodge · Parry) blocks shared by the hero sheet and the
  // monster detail card. Monsters carry no secondary stats: crit defaults to the
  // legacy 8 %, the rest read 0.
  function primarySecondaryHtml(stats) {
    stats = stats || {};
    function n(v) { return (typeof v === "number" && isFinite(v)) ? Math.round(v) : 0; }
    function pct(v) { return n(v) + "%"; }
    var crit = (typeof stats.crit === "number" && isFinite(stats.crit)) ? stats.crit : 8;
    return '<div class="section-label">Primary</div>' +
      '<div class="stat-grid stat-grid-primary">' +
        "<div><span>STR</span><strong>" + n(stats.str) + "</strong></div>" +
        "<div><span>DEX</span><strong>" + n(stats.dex) + "</strong></div>" +
        "<div><span>INT</span><strong>" + n(stats.int) + "</strong></div>" +
      "</div>" +
      '<div class="section-label">Secondary</div>' +
      '<div class="stat-grid stat-grid-secondary">' +
        "<div><span>Critical Strike</span><strong>" + pct(crit) + "</strong></div>" +
        "<div><span>Armour</span><strong>" + n(stats.armour) + "</strong></div>" +
        "<div><span>Resistance</span><strong>" + pct(stats.res) + "</strong></div>" +
        "<div><span>Block</span><strong>" + pct(stats.block) + "</strong></div>" +
        "<div><span>Dodge</span><strong>" + pct(stats.dodge) + "</strong></div>" +
        "<div><span>Parry</span><strong>" + pct(stats.parry) + "</strong></div>" +
      "</div>";
  }

  // The board itself: 11 <button class="doll-slot"> tiles. Live slots carry
  // data-slot (weapon/armor/accessory); reserved tiles carry data-slot-locked.
  function dollBoardHtml(selHero, ps, opts) {
    opts = opts || {};
    var inCombat = !!opts.inCombat;
    var activeSlot = opts.activeSlot || null;
    var html = '<div class="doll-board">';
    DOLL_TILES.forEach(function (t) {
      if (!t.slot) {
        html +=
          '<button type="button" class="doll-slot is-locked" data-doll="' + t.key + '" data-slot-locked="' + t.key + '"' +
            ' disabled data-tip="' + t.label + " — no gear yet\">" +
            dollSilhouetteHtml(t.key) +
          "</button>";
        return;
      }
      var uid = selHero.equipment[t.slot];
      var inst = findGearInstance(ps, uid);
      var g = inst ? RPG.Data.GEAR[inst.gearId] : null;
      var tip, inner;
      if (inst && g) {
        var sk = RPG.Data.SKILLS[g.ipSkillId];
        var lvl = Number(inst.level) || 0;
        tip = g.name + (sk ? " — " + sk.name + " (" + sk.ipCost + " IP)" : "") + (lvl > 0 ? " · +" + lvl : "");
        inner = (g.icon ? '<img class="doll-slot-icon" src="' + g.icon + '" alt="" />' : dollSilhouetteHtml(t.key)) +
          (lvl > 0 ? '<span class="doll-slot-temper">+' + lvl + "</span>" : "");
      } else {
        tip = t.label + " — empty";
        inner = dollSilhouetteHtml(t.key);
      }
      html +=
        '<button type="button" class="doll-slot' + (activeSlot === t.slot ? " is-active-slot" : "") + (inCombat ? " is-readonly" : "") + '"' +
          ' data-doll="' + t.key + '" data-slot="' + t.slot + '"' + (inCombat ? " disabled" : "") +
          ' data-tip="' + escapeHtml(tip) + '">' +
          inner +
        "</button>";
    });
    html += "</div>";
    return html;
  }

  // Compact gear picker anchored under the board (replaces the <select>).
  function gearPickerHtml(selHero, ps, slot) {
    var equippedUid = selHero.equipment[slot];
    var rows = "";
    if (equippedUid) {
      rows +=
        '<button type="button" class="gear-picker-row is-unequip" data-unequip-slot="' + slot + '">— Unequip —</button>';
    }
    var count = 0;
    (ps.inventory || []).forEach(function (inst) {
      var g = RPG.Data.GEAR[inst.gearId];
      if (!g || g.slot !== slot) return;
      count += 1;
      var sk = RPG.Data.SKILLS[g.ipSkillId];
      var isEq = inst.uid === equippedUid;
      var holder = inst.equippedBy && inst.equippedBy !== selHero.id && ps.roster[inst.equippedBy]
        ? " (on " + ps.roster[inst.equippedBy].name + ")"
        : "";
      var statLine = gearStatsText(g.stats);
      rows +=
        '<button type="button" class="gear-picker-row' + (isEq ? " is-equipped" : "") + '" data-pick-gear="' + inst.uid + '">' +
          (g.icon ? '<img class="gear-picker-icon" src="' + g.icon + '" alt="" />' : "") +
          '<span class="gear-picker-name">' + escapeHtml(g.name) +
            (sk ? " [" + escapeHtml(sk.name) + " · " + sk.ipCost + " IP]" : "") +
            (statLine ? " · " + escapeHtml(statLine) : "") + escapeHtml(holder) + "</span>" +
          (isEq ? '<span class="gear-picker-check">✓</span>' : "") +
        "</button>";
    });
    if (!count && !equippedUid) {
      rows = '<div class="empty-hint">No ' + slot + " gear in the pack.</div>";
    }
    return '<div class="gear-picker" data-picker-slot="' + slot + '">' +
      '<div class="gear-picker-head"><strong>Choose ' + slot.toUpperCase() + " gear</strong>" +
        '<button type="button" class="link-btn gear-picker-close" data-close-picker="1">Close</button></div>' +
      '<div class="gear-picker-rows">' + rows + "</div>" +
    "</div>";
  }

  // --- CENTERED MODAL 1: PARTY & GEAR (READ-ONLY DURING COMBAT) ---
  BattleUI.prototype.openPartyModal = function () {
    this.closeAllModals();
    this._partyPickerSlot = null;
    this.els.partyModal.classList.remove("hidden");
    this._renderPartyModal();
  };

  BattleUI.prototype._renderPartyModal = function () {
    var self = this;
    var ps = this.app.partyState;
    var inCombat = this.app.mode === "battle";
    var heroIds = Object.keys(ps.roster);

    var rosterHtml = "";
    var leaderId = RPG.Engine.Party.getLeaderId(ps);
    var leaderLocked = RPG.Engine.Party.isLeaderLocked(ps);
    heroIds.forEach(function (hid) {
      var h = ps.roster[hid];
      var isActive = ps.activeIds.indexOf(hid) !== -1;
      var isLeader = isActive && leaderId === hid; // D15: Character 1 = leader = activeIds[0]
      var leaderBadge = isLeader
        ? ' <span class="leader-badge" data-tip="' + (leaderLocked ? "Campaign leader — locked to Character 1" : "Party leader — Character 1 (reassignable)") + '">★ Leader</span>'
        : "";
      var toggleDisabled = inCombat || (isLeader && leaderLocked); // a locked leader cannot leave slot 1
      var isSel = self.selectedRosterHeroId === hid;
      // E10b: endgame parties are unlocked, so any active hero can take the
      // Character 1 slot (Party.setLeader moves them to activeIds[0]).
      var makeLeaderHtml = (!inCombat && !leaderLocked && isActive && !isLeader)
        ? '<button class="toggle-party-btn make-leader-btn" data-set-leader="' + hid + '" data-tip="Make this hero Character 1 (the party leader)">★ Make Leader</button>'
        : "";
      // E14 (D55/D56): the bust portrait heads every roster row (20x20 crop, x4).
      var bustHtml = RPG.Render && RPG.Render.Portraits ? RPG.Render.Portraits.heroPortraitHtml(h, ps) : "";
      rosterHtml +=
        '<div class="roster-item ' + (isSel ? "is-selected" : "") + '" data-select-hero="' + hid + '">' +
          '<div class="roster-main">' +
            (bustHtml ? '<div class="portrait-frame">' + bustHtml + "</div>" : "") +
            "<div>" +
              "<strong>" + escapeHtml(h.name) + "</strong>" + leaderBadge +
              '<div class="roster-sub">Lv ' + h.level + " · " + escapeHtml(h.role) + " · HP " + h.hp + "</div>" +
            "</div>" +
          "</div>" +
          '<div class="roster-actions">' +
            makeLeaderHtml +
            '<button class="toggle-party-btn ' + (isActive ? "active" : "") + '" data-toggle-hero="' + hid + '"' + (toggleDisabled ? " disabled" : "") + ">" +
              (isActive ? "Active" : "Reserve") +
            "</button>" +
          "</div>" +
        "</div>";
    });

    var selHero = ps.roster[this.selectedRosterHeroId] || ps.roster[heroIds[0]];
    var stats = RPG.Engine.Party.computeHeroStats(selHero, ps);
    var ipSkills = RPG.Engine.Party.getHeroIpSkills(selHero, ps);
    var magicSkills = RPG.Engine.Party.getHeroMagicSkills(selHero);

    // T0112: the paper-doll gear board replaces the three legacy gear dropdowns.
    // Clicking a live slot opens the compact picker under the board.
    var openSlot = this._partyPickerSlot || null;
    var boardHtml = dollBoardHtml(selHero, ps, { inCombat: inCombat, activeSlot: openSlot });
    var pickerHtml = (!inCombat && openSlot) ? gearPickerHtml(selHero, ps, openSlot) : "";

    var ipSummary = ipSkills.length > 0
      ? ipSkills.map(function (entry) {
          return '<div class="mini-skill"><strong>' + escapeHtml(entry.skill.name) + "</strong> (" + entry.skill.ipCost + " IP) — " + escapeHtml(entry.skill.description) + "</div>";
        }).join("")
      : '<div class="empty-hint">Equip gear above to unlock IP skills.</div>';

    var magicSummary = magicSkills.map(function (sk) {
      return '<span class="mini-pill">' + escapeHtml(sk.name) + " (" + sk.mpCost + " MP)</span>";
    }).join(" ");

    // Companion monster summary card (5th slot)
    var companion = ps.companionMonster;
    var stableCount = (ps.monsterStable || []).length;
    var monsterSlotHtml = "";
    if (companion) {
      var cSpecies = RPG.Engine.Party.getMonsterSpecies(companion);
      var cStats = RPG.Engine.Party.computeMonsterStats(companion);
      var cStanceId = RPG.Engine.Party.getCompanionStance(companion);
      var cStanceLabel = cStanceId.charAt(0).toUpperCase() + cStanceId.slice(1);
      // E14 (D58): the companion card carries a FRONT-view monster portrait
      // through the same shared module (an inspect card, facing the player).
      var companionPortrait = monsterPortraitHtml(cSpecies, "front");
      monsterSlotHtml =
        '<div class="monster-slot-card is-filled">' +
          "<strong>5th Slot: Companion</strong>" +
          '<div class="companion-card-row">' +
            (companionPortrait ? '<div class="portrait-frame is-monster">' + companionPortrait + "</div>" : "") +
            '<div class="companion-card-info">' +
              '<div class="monster-slot-main">' +
                '<span class="monster-slot-name">' + escapeHtml(companion.name) + "</span>" +
                '<span class="monster-slot-meta">Lv ' + companion.level + (cSpecies ? " · " + escapeHtml(cSpecies.role) : "") + "</span>" +
              "</div>" +
              '<div class="monster-slot-els">' + elementChipsHtml(cSpecies) + "</div>" +
              '<div class="monster-slot-bars">HP ' + companion.hp + "/" + cStats.maxHp + " · MP " + companion.mp + "/" + cStats.maxMp + "</div>" +
            "</div>" +
          "</div>" +
          '<div class="monster-slot-foot">Stance ' + escapeHtml(cStanceLabel) + " · Stable " + stableCount + "/" + RPG.Engine.Party.getStableCap() +
            ' · <button class="link-btn" data-open-monsters="1">Manage in Monsters [N]</button></div>' +
        "</div>";
    } else {
      monsterSlotHtml =
        '<div class="monster-slot-card">' +
          "<strong>5th Slot: Companion</strong><br/>" +
          "Empty — weaken a wild monster in battle and use ★ Catch." +
        "</div>";
    }

    var readOnlyBanner = inCombat
      ? '<div class="combat-readonly-banner"><strong>Read-Only During Combat:</strong> Inspect your party stats and IP skills here. Swap formation or gear outside battle.</div>'
      : "";

    // E10b — the Character Creator entry: endgame parties only (a locked party = the campaign,
    // or a Phenomenon run party) and never mid-battle.
    var creatorHtml = (!inCombat && RPG.Engine.Party.isLeaderLocked && !RPG.Engine.Party.isLeaderLocked(ps))
      ? '<button type="button" class="secondary-btn creator-open-btn" data-open-creator="1">Create Hero…</button>'
      : "";

    // T0112 — hero sheet: big painterly bust beside the name / HP-MP bars, then
    // the stat grid, the paper-doll gear board (+ picker), IP skills and spells.
    var sheetPortrait = RPG.Render && RPG.Render.Portraits ? RPG.Render.Portraits.heroPortraitHtml(selHero, ps) : "";
    var hpPct = Math.max(0, Math.min(100, Math.round((selHero.hp / Math.max(1, stats.maxHp)) * 100)));
    var mpPct = Math.max(0, Math.min(100, Math.round((selHero.mp / Math.max(1, stats.maxMp)) * 100)));

    this.els.partyModalBody.innerHTML =
      readOnlyBanner +
      '<div class="party-sheet">' +
        '<div class="party-sheet-left">' +
          creatorHtml +
          '<div class="section-label">Heroes (' + ps.activeIds.length + "/4 Active)</div>" +
          '<div class="roster-list">' + rosterHtml + "</div>" +
          monsterSlotHtml +
        "</div>" +
        '<div class="party-sheet-right">' +
          '<div class="hero-sheet-head">' +
            (sheetPortrait ? '<div class="hero-sheet-portrait">' + sheetPortrait + "</div>" : "") +
            '<div class="hero-sheet-id">' +
              "<h3>" + escapeHtml(selHero.name) + " <span>Lv " + selHero.level + " · " + escapeHtml(selHero.role) + "</span></h3>" +
              '<div class="hero-sheet-bar"><span>HP</span><div class="bar-track"><div class="bar-fill" style="width:' + hpPct + '%"></div></div><span>' + selHero.hp + "/" + stats.maxHp + "</span></div>" +
              '<div class="hero-sheet-bar is-mp"><span>MP</span><div class="bar-track"><div class="bar-fill" style="width:' + mpPct + '%"></div></div><span>' + selHero.mp + "/" + stats.maxMp + "</span></div>" +
            "</div>" +
          "</div>" +
          primarySecondaryHtml(stats) +
          '<div class="section-label">Equipment (Each piece grants an IP Skill)</div>' +
          boardHtml +
          pickerHtml +
          '<div class="section-label">Active IP Skills</div>' +
          ipSummary +
          '<div class="section-label">Learned Spells</div>' +
          '<div class="mini-pills">' + (magicSummary || '<span class="empty-hint">None</span>') + "</div>" +
        "</div>" +
      "</div>";

    this.els.partyModalBody.querySelectorAll("[data-select-hero]").forEach(function (el) {
      el.addEventListener("click", function (ev) {
        if (ev.target && ev.target.hasAttribute("data-toggle-hero")) return;
        self.selectedRosterHeroId = el.getAttribute("data-select-hero");
        self._partyPickerSlot = null;
        self._renderPartyModal();
      });
    });

    if (!inCombat) {
      this.els.partyModalBody.querySelectorAll("[data-toggle-hero]").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          RPG.Engine.Party.toggleActiveParty(ps, btn.getAttribute("data-toggle-hero"));
          self._partyPickerSlot = null;
          self._renderPartyModal();
        });
      });

      // E10b — "★ Make Leader": reassigns Character 1 in an unlocked (endgame) party.
      this.els.partyModalBody.querySelectorAll("[data-set-leader]").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var heroId = btn.getAttribute("data-set-leader");
          if (RPG.Engine.Party.setLeader(ps, heroId)) self.selectedRosterHeroId = heroId;
          self._partyPickerSlot = null;
          self._renderPartyModal();
        });
      });

      // T0112 — clicking a live paper-doll slot opens / closes the gear picker.
      this.els.partyModalBody.querySelectorAll(".doll-slot[data-slot]").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var slot = btn.getAttribute("data-slot");
          self._partyPickerSlot = (self._partyPickerSlot === slot) ? null : slot;
          self._renderPartyModal();
        });
      });

      // T0112 — picker rows equip / unequip, then close the picker.
      this.els.partyModalBody.querySelectorAll("[data-pick-gear]").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          RPG.Engine.Party.equipGear(ps, selHero.id, btn.getAttribute("data-pick-gear"));
          self._partyPickerSlot = null;
          self._renderPartyModal();
        });
      });
      this.els.partyModalBody.querySelectorAll("[data-unequip-slot]").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          RPG.Engine.Party.unequipSlot(ps, selHero.id, btn.getAttribute("data-unequip-slot"));
          self._partyPickerSlot = null;
          self._renderPartyModal();
        });
      });
      this.els.partyModalBody.querySelectorAll("[data-close-picker]").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          self._partyPickerSlot = null;
          self._renderPartyModal();
        });
      });
    }

    this.els.partyModalBody.querySelectorAll("[data-open-monsters]").forEach(function (btn) {
      btn.addEventListener("click", function () { self.openMonstersModal(); });
    });

    this.els.partyModalBody.querySelectorAll("[data-open-creator]").forEach(function (btn) {
      btn.addEventListener("click", function () { self.openCreatorModal(); });
    });
  };

  // --- CENTERED MODAL: MONSTERS (COMPANION, STABLE & BESTIARY) ---
  BattleUI.prototype.openMonstersModal = function () {
    this.closeAllModals();
    if (!this.els.monstersModal) return;
    this.els.monstersModal.classList.remove("hidden");
    this._renderMonstersModal();
  };

  BattleUI.prototype._renderMonstersModal = function () {
    var self = this;
    var ps = this.app.partyState;
    var inCombat = this.app.mode === "battle";
    var companion = ps.companionMonster;
    var stable = ps.monsterStable || [];
    var cap = RPG.Engine.Party.getStableCap();

    // T0125: 2-column Companion & Stable manager (zero-scroll); Bestiary now lives in JOURNAL.
    this.els.monstersModalBody.innerHTML =
      (inCombat ? '<div class="combat-readonly-banner"><strong>Read-Only During Combat:</strong> Companion swaps unlock when you leave battle.</div>' : "") +
      '<div class="monsters-2col">' +
        '<div class="monsters-left">' +
          '<div class="section-label">Active Companion (5th Battle Slot)</div>' +
          this._monstersCompanionHtml(companion, inCombat) +
        "</div>" +
        '<div class="monsters-right">' +
          '<div class="section-label">Stable (' + stable.length + "/" + cap + ")</div>" +
          this._monstersStableGridHtml(stable, inCombat) +
        "</div>" +
      "</div>";

    this.els.monstersModalBody.querySelectorAll("[data-set-companion]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (inCombat) return;
        if (RPG.Engine.Party.setCompanionMonster(ps, btn.getAttribute("data-set-companion"))) {
          self._renderMonstersModal();
          self.renderAll();
        }
      });
    });

    // T0125: Release a caught stable monster back to the wild.
    this.els.monstersModalBody.querySelectorAll("[data-release-stable]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (inCombat) return;
        if (RPG.Engine.Party.releaseMonster(ps, btn.getAttribute("data-release-stable"))) {
          self._renderMonstersModal();
          self.renderAll();
        }
      });
    });

    // T0125: "View in Bestiary" deep-links into the JOURNAL Bestiary tab focused on that species.
    this.els.monstersModalBody.querySelectorAll("[data-view-bestiary]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        self.openJournalModal({ tab: "bestiary", focus: btn.getAttribute("data-view-bestiary") });
      });
    });

    // E15 (D21): stance is a pre-battle decision — locked while a battle is running.
    this.els.monstersModalBody.querySelectorAll("[data-set-stance]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (inCombat) return;
        if (RPG.Engine.Party.setCompanionStance(ps.companionMonster, btn.getAttribute("data-set-stance"))) {
          self._renderMonstersModal();
          self.renderAll();
        }
      });
    });
  };

  BattleUI.prototype._discoveredMonsterIds = function (ps) {
    var map = {};
    if (ps.companionMonster) map[ps.companionMonster.monsterId] = true;
    (ps.monsterStable || []).forEach(function (m) { map[m.monsterId] = true; });
    return map;
  };

  BattleUI.prototype._monstersCompanionHtml = function (companion, inCombat) {
    if (!companion) {
      return '<div class="empty-hint">No companion in the 5th battle slot. Weaken a wild monster in battle and use ★ Catch, then promote it here.</div>';
    }
    return this._monsterDetailCard(companion) +
      '<div class="section-label">Quick links</div>' +
      '<div class="mini-pills"><button class="link-btn" data-view-bestiary="'+escapeHtml(companion.monsterId)+'"'+(inCombat ? " disabled" : "")+'>View in Bestiary</button></div>';
  };

  BattleUI.prototype._monstersStableHtml = function (stable, inCombat) {
    if (stable.length === 0) {
      return '<div class="empty-hint">Your stable is empty. Weaken a wild monster in battle and use ★ Catch to fill it.</div>';
    }
    var html = "";
    stable.forEach(function (monster) {
      var species = RPG.Engine.Party.getMonsterSpecies(monster);
      var stats = RPG.Engine.Party.computeMonsterStats(monster);
      var hpPct = Math.round((monster.hp / stats.maxHp) * 100);
      html +=
        '<div class="monster-row-card">' +
          '<div class="monster-row-portrait">' + monsterPortraitHtml(species, "back") + "</div>" +
          '<div class="monster-row-info">' +
            '<div class="monster-row-head"><strong>' + escapeHtml(monster.name) + "</strong>" +
              ' <span class="roster-sub">Lv ' + monster.level + "</span></div>" +
            '<div class="monster-row-els">' + elementChipsHtml(species) + "</div>" +
            '<div class="bar-row">' +
              '<span class="bar-label">HP</span>' +
              '<div class="bar-track"><div class="bar-fill hp" style="width:' + hpPct + '%"></div></div>' +
              '<span class="bar-val">' + monster.hp + "/" + stats.maxHp + "</span>" +
            "</div>" +
          "</div>" +
          '<button class="secondary-btn" data-set-companion="' + monster.uid + '"' + (inCombat ? " disabled" : "") + ">Set Companion</button>" +
        "</div>";
    });
    return '<div class="monster-stable-list">' + html + "</div>";
  };

  // T0125: 12-slot Stable grid (zero-scroll right column of the Monsters screen).
  // Every stable cap slot renders — a caught monster as a compact card with Set Active /
  // Release actions, an empty bay as a faint frame.
  BattleUI.prototype._monstersStableGridHtml = function (stable, inCombat) {
    var cap = RPG.Engine.Party.getStableCap();
    var html = '<div class="stable-grid">';
    for (var i = 0; i < cap; i++) {
      var monster = stable[i];
      if (!monster) {
        html += '<div class="stable-slot stable-slot-empty" data-slot="' + i + '"></div>';
        continue;
      }
      var species = RPG.Engine.Party.getMonsterSpecies(monster);
      var stats = RPG.Engine.Party.computeMonsterStats(monster);
      var hpPct = Math.round((monster.hp / stats.maxHp) * 100);
      html += '<div class="stable-slot stable-slot-filled" data-uid="' + monster.uid + '">' +
        '<div class="stable-portrait">' + monsterPortraitHtml(species, "back") + "</div>" +
        '<div class="stable-info">' +
          '<div class="stable-name"><strong>' + escapeHtml(monster.name) + '</strong> <span class="roster-sub">Lv ' + monster.level + "</span></div>" +
          '<div class="monster-row-els">' + elementChipsHtml(species) + "</div>" +
          '<div class="bar-row"><span class="bar-label">HP</span><div class="bar-track"><div class="bar-fill hp" style="width:' + hpPct + '%"></div></div><span class="bar-val">' + monster.hp + "/" + stats.maxHp + "</span></div>" +
        "</div>" +
        '<div class="stable-actions">' +
          '<button class="secondary-btn" data-set-companion="' + monster.uid + '"' + (inCombat ? " disabled" : "") + '>Set Active</button>' +
          '<button class="link-btn" data-release-stable="' + monster.uid + '"' + (inCombat ? " disabled" : "") + '>Release</button>' +
        "</div>" +
      "</div>";
    }
    return html + "</div>";
  };

  BattleUI.prototype._monstersBestiaryHtml = function (discovered) {
    var order = RPG.Data.MONSTER_ORDER || Object.keys(RPG.Data.MONSTERS || {});
    var html = '<div class="bestiary-grid">';
    // E56 (S-03): the bestiary's Weak-to line reads ??? until the party earns each element.
    var BestB = RPG.Engine.Bestiary;
    var bestPs = this.app && this.app.partyState;
    order.forEach(function (speciesId) {
      var species = RPG.Data.MONSTERS[speciesId];
      if (!species) return;
      if (discovered[speciesId]) {
        var weakLine = (BestB && bestPs)
          ? BestB.listLabel(bestPs, speciesId, "weak", false)
          : elementListLabel(species.weaknesses);
        html +=
          '<div class="bestiary-card is-known">' +
            '<div class="bestiary-portrait">' + monsterPortraitHtml(species, "front") + "</div>" +
            '<div class="bestiary-name">' + escapeHtml(species.name) + "</div>" +
            '<div class="bestiary-sub">' + escapeHtml(species.title || species.role || "") + "</div>" +
            '<div class="monster-row-els">' + elementChipsHtml(species) + "</div>" +
            '<div class="bestiary-weak">Weak to ' + escapeHtml(weakLine) + "</div>" +
            '<div class="bestiary-lore">' + escapeHtml(species.lore || "") + "</div>" +
          "</div>";
      } else {
        var uncatchable = species.catchable === false;
        html +=
          '<div class="bestiary-card is-unknown">' +
            '<div class="bestiary-portrait is-unknown">?</div>' +
            '<div class="bestiary-name">???</div>' +
            '<div class="bestiary-sub">' + (uncatchable ? "Not capturable" : "Undiscovered") + "</div>" +
            '<div class="bestiary-lore">' + (uncatchable ? escapeHtml(species.uncatchableReason || "") : "Encounter and catch it to fill this entry.") + "</div>" +
          "</div>";
      }
    });
    return html + "</div>";
  };

  // Detailed card for a single monster: portrait, bars, stats, ability and moves.
  BattleUI.prototype._monsterDetailCard = function (monster) {
    var species = RPG.Engine.Party.getMonsterSpecies(monster);
    var stats = RPG.Engine.Party.computeMonsterStats(monster);
    var skills = RPG.Engine.Party.getMonsterSkills(monster);
    var hpPct = Math.round((monster.hp / stats.maxHp) * 100);
    var mpPct = stats.maxMp > 0 ? Math.round((monster.mp / stats.maxMp) * 100) : 0;
    var nextLevelExp = RPG.Engine.Formulas.expForNextLevel(monster.level);

    var movesHtml = skills.map(function (sk) {
      var el = RPG.Data.ELEMENTS[sk.element] || RPG.Data.ELEMENTS.physical;
      return (
        '<div class="mini-skill">' +
          '<span class="el-chip" style="color:' + el.color + ";background:" + el.bg + '">' + el.short + "</span> " +
          "<strong>" + escapeHtml(sk.name) + "</strong> (" + sk.mpCost + " MP) — " + escapeHtml(sk.description) +
        "</div>"
      );
    }).join("");

    var abilityHtml = species && species.ability
      ? '<div class="monster-ability"><strong>' + escapeHtml(species.ability.name) + "</strong> — " + escapeHtml(species.ability.description) + "</div>"
      : "";
    var stanceHtml = this._companionStanceHtml(monster);

    return (
      '<div class="monster-detail-card">' +
        '<div class="monster-detail-top">' +
          '<div class="monster-detail-portrait">' + monsterPortraitHtml(species, "back") + "</div>" +
          '<div class="monster-detail-head">' +
            '<div class="monster-detail-name">' + escapeHtml(monster.name) +
              " <span>Lv " + monster.level + (species ? " " + escapeHtml(species.role) : "") + "</span></div>" +
            '<div class="monster-detail-title">' + escapeHtml(species && species.title ? species.title : "") + "</div>" +
            '<div class="monster-row-els">' + elementChipsHtml(species) + "</div>" +
          "</div>" +
        "</div>" +
        '<div class="bar-row">' +
          '<span class="bar-label">HP</span>' +
          '<div class="bar-track"><div class="bar-fill hp" style="width:' + hpPct + '%"></div></div>' +
          '<span class="bar-val">' + monster.hp + "/" + stats.maxHp + "</span>" +
        "</div>" +
        '<div class="bar-row">' +
          '<span class="bar-label">MP</span>' +
          '<div class="bar-track"><div class="bar-fill mp" style="width:' + mpPct + '%"></div></div>' +
          '<span class="bar-val">' + monster.mp + "/" + stats.maxMp + "</span>" +
        "</div>" +
        '<div class="roster-sub">EXP ' + monster.exp + "/" + nextLevelExp + " to next level" +
          (monster.caughtLevel ? " · Caught at Lv " + monster.caughtLevel : "") + "</div>" +
        primarySecondaryHtml(stats) +
        abilityHtml +
        stanceHtml +
        '<div class="section-label">Moves</div>' +
        (movesHtml || '<div class="empty-hint">No moves learned yet.</div>') +
      "</div>"
    );
  };



  // E15 (D21): pre-battle stance picker for the active Companion. Read-only during combat.
  BattleUI.prototype._companionStanceHtml = function (monster) {
    var stances = RPG.Data.COMPANION_STANCES || [];
    if (stances.length === 0) return "";
    var current = RPG.Engine.Party.getCompanionStance(monster);
    var inCombat = this.app.mode === "battle";
    var active = null;
    var buttons = stances.map(function (st) {
      if (st.id === current) active = st;
      return '<button class="toggle-party-btn' + (st.id === current ? " active" : "") + '"' +
        ' data-set-stance="' + escapeHtml(st.id) + '"' + (inCombat ? " disabled" : "") +
        ' data-tip="' + escapeHtml(st.desc) + '">' + escapeHtml(st.label) + "</button>";
    }).join("");
    return '<div class="section-label">Battle Stance (auto-battle)</div>' +
      '<div class="mini-pills">' + buttons + "</div>" +
      '<div class="roster-sub">' + escapeHtml(active ? active.desc : "") + (inCombat ? " Locked during combat." : "") + "</div>";
  };

  // --- CENTERED MODAL 2: GLOBAL BAG (ACCESSIBLE EVERYWHERE) ---
  BattleUI.prototype.openBagModal = function () {
    this.closeAllModals();
    this.els.bagModal.classList.remove("hidden");
    this._renderBagModal();
  };

  BattleUI.prototype._renderBagModal = function () {
    var self = this;
    var entries = RPG.Engine.Party.getBagEntries(this.app.partyState);
    var inCombat = this.app.mode === "battle";
    self._bagFilter = self._bagFilter || "all";
    self._bagSel = self._bagSel || null;
    var foundSel = false;
    for (var ie = 0; ie < entries.length; ie++) {
      if (entries[ie].item && entries[ie].item.id === self._bagSel) { foundSel = true; break; }
    }
    if (!foundSel) self._bagSel = null;

    var html = '<p class="overlay-sub">Your Global Bag is accessible everywhere. Gathered resources (logs, ore, crystal, fish) flow straight into this bag.</p>';
    // E26 (D61) + T0123: header gold counter + CLOSE [ESC] button.
    html += '<div class="bag-head"><span class="gold-amt">Gold: <strong class="gold-amt-val">' +
      RPG.Engine.Party.getGold(this.app.partyState) + ' G</strong></span><button class="link-btn close-btn" data-close-modal="bag-modal" type="button">CLOSE [ESC]</button></div>';
    // T0123: category filter tabs.
    html += '<div class="bag-tabs">' +
      '<button class="bag-tab' + (self._bagFilter === "all" ? " active" : "") + '" data-filter="all">All</button>' +
      '<button class="bag-tab' + (self._bagFilter === "consumable" ? " active" : "") + '" data-filter="consumable">Consumables</button>' +
      '<button class="bag-tab' + (self._bagFilter === "resource" ? " active" : "") + '" data-filter="resource">Resources</button>' +
      '<button class="bag-tab' + (self._bagFilter === "key" ? " active" : "") + '" data-filter="key">Chests/Key</button>' +
      '</div>';
    // T0123: two-column body — item grid left, item inspector right.
    html += '<div class="bag-body"><div class="bag-grid-wrap"><div class="bag-grid"></div></div><div class="bag-inspector"></div></div>';

    self.els.bagModalBody.innerHTML = html;
    if (entries.length > 0) {
      var BagUI = RPG.UI.BagUI;
      if (BagUI && BagUI.renderGrid) {
        var gridHost = self.els.bagModalBody.querySelector(".bag-grid");
        var slots = BagUI.bagSlotsFromEntries(entries);
        var filtered = self._bagFilter === "all" ? slots : slots.filter(function (s) { return /consumable|resource|key/i.test(s.category || ""); });
        var menuArmDrop = false;
        var selId = self._bagSel;

        var useItem = function (slot) {
          if (!slot.usable || inCombat) return;
          var used = RPG.Engine.Party.useBagItem(self.app.partyState, slot.id);
          if (used) {
            self.app.world._addLog("Used " + escapeHtml(used.name) + " from Global Bag.", "heal");
            var l = self.app.world.getLeader();
            self.app.world.pushToast(l.tx, l.ty, used.name + "!", "#4ade80");
            self._bagSel = null;
            self._renderBagModal();
            self.renderAll();
            if (self.app._autosave) self.app._autosave("bag");
          }
        };

        var renderInspector = function (slot) {
          var panel = self.els.bagModalBody.querySelector(".bag-inspector");
          if (!slot) { panel.innerHTML = ""; return; }
          var price = RPG.Data.ITEMS && RPG.Data.ITEMS[slot.id] && RPG.Data.ITEMS[slot.id].price;
          var gearDef = RPG.Data.GEAR && RPG.Data.GEAR[slot.id];
          var gearLine = gearDef ? gearStatsText(gearDef.stats) : "";
          var sell = price ? " · sell " + RPG.Engine.Party.sellValue(price) + " G" : "";
          var canUse = slot.usable && !inCombat;
          panel.innerHTML =
            '<div class="bag-item-name">' + escapeHtml(slot.name) + '</div>' +
            '<div class="bag-item-line"><span class="cat-badge">' + escapeHtml(slot.category || "uncategorized") + '</span>' + (slot.qty > 1 ? '<span class="qty-badge">x' + slot.qty + '</span>' : "") + '</div>' +
            (slot.desc ? '<div class="bag-item-desc">' + escapeHtml(slot.desc) + '</div>' : "") +
            (gearLine ? '<div class="bag-item-gear">' + escapeHtml(gearLine) + '</div>' : "") +
            (price ? '<div class="bag-item-sell">' + escapeHtml(sell) + '</div>' : "") +
            '<button class="use-btn"' + (canUse ? "" : ' disabled') + '>' + (canUse ? "Use" : inCombat ? "Use — field-kit" : "Not usable") + '</button>';
          var useBtn = panel.querySelector(".use-btn");
          if (useBtn) useBtn.addEventListener("click", function () { useItem(slot); });
        };

        if (selId) {
          for (var is = 0; is < slots.length; is++) {
            if (slots[is].id === selId) { renderInspector(slots[is]); break; }
          }
        }

        var tabEls = self.els.bagModalBody.querySelectorAll(".bag-tab");
        for (var it = 0; it < tabEls.length; it++) {
          (function (tab) {
            tab.addEventListener("click", function () {
              self._bagFilter = tab.getAttribute("data-filter");
              self._bagSel = null;
              self._renderBagModal();
            });
          })(tabEls[it]);
        }

        BagUI.renderGrid(gridHost, filtered, function (idx) {
          if (idx == null || idx < 0 || idx >= filtered.length) return true;
          self._bagSel = filtered[idx].id;
          renderInspector(filtered[idx]);
          return true;
        }, {
          // T0123: bigger icons (~55-65% of the 64 px slot)
          iconSize: 40,
          selectedId: selId,
          // T0123: fixed 5-column grid with empty frames
          emptySlots: Math.max(0, 10 - filtered.length),
          // T0105: drag-to-reorder (swap entries)
          onReorder: function (fromIdx, toIdx) {
            var a = slots[fromIdx], b = slots[toIdx];
            if (!a || !b || !a.id || !b.id || a.id === b.id) return;
            RPG.Engine.Party.swapBagEntries(self.app.partyState, a.id, b.id);
            self._bagSel = null;
            self._renderBagModal();
            self.renderAll();
            if (self.app._autosave) self.app._autosave("bag");
          },
          // T0105: right-click / long-press slot menu — Use / Examine / Drop
          onMenu: function (idx, x, y) {
            var slot = slots[idx];
            if (!slot) return;
            var actions = [];
            var usable = slot.usable && !inCombat;
            actions.push({ label: usable ? "Use" : "Use — " + (inCombat ? "In battle — Field-Kit" : "Not usable out of battle"),
                           disabled: !usable, reason: usable ? "" : (inCombat ? "In battle — Field-Kit" : "Not usable out of battle"),
                           onPick: function () { useItem(slot); }});
            actions.push({ label: "Examine", disabled: false,
                           onPick: function () { renderInspector(slot); }});
            actions.push({ label: menuArmDrop ? "Drop 1 — sure?" : "Drop 1", disabled: false,
                           onPick: function () {
                             if (!menuArmDrop) { menuArmDrop = true; onMenu(idx, x, y); return; }
                             menuArmDrop = false;
                             RPG.Engine.Party.dropBagItem(self.app.partyState, slot.id, 1);
                             self._bagSel = null;
                             self._renderBagModal();
                             self.renderAll();
                             if (self.app._autosave) self.app._autosave("bag");
                           }});
            BagUI.openMenu(x, y, slot, actions);
          }
        });
        // gridHost already lives in the DOM via innerHTML above — no appendChild
      }
    }
  };

  // --- CENTERED MODAL 3: LIFE SKILLS & IDLE GATHERING (E8) ---
  // The body lives in src/ui/skillsUI.js so this file stays out of the growth path.
  BattleUI.prototype.openSkillsModal = function () {
    this.closeAllModals();
    this.els.skillsModal.classList.remove("hidden");
    if (RPG.UI && RPG.UI.SkillsUI) {
      RPG.UI.SkillsUI.render(this.els.skillsModalBody, { app: this.app });
    }
  };

  // --- CENTERED MODAL 4: WORLD MAP (E23) ---
  // The body lives in src/ui/mapUI.js so this file stays out of the growth path.
  BattleUI.prototype.openMapModal = function () {
    this.closeAllModals();
    this.els.mapModal.classList.remove("hidden");
    if (RPG.UI && RPG.UI.MapUI) {
      RPG.UI.MapUI.render(this.els.mapModalBody, { app: this.app });
    }
  };

  // --- CENTERED MODAL 4b: TROPHIES OF ALEFIA (E36, D152) ---
  // The body lives in src/ui/achievementsUI.js so this file stays out of the growth path.
  BattleUI.prototype.openAchievementsModal = function () {
    this.closeAllModals();
    if (!this.els.achievementsModal) return;
    this.els.achievementsModal.classList.remove("hidden");
    if (RPG.UI && RPG.UI.AchievementsUI) {
      RPG.UI.AchievementsUI.render(this.els.achievementsModalBody, { app: this.app });
    }
  };

  // --- CENTERED MODAL 4b2: LANTERN WARDEN LEDGER (E39, D170–D172) ---
  // The body lives in src/ui/journalUI.js (the Trophies pattern): the 8 authored entries,
  // their progress off the durable counters, and the north Phenomenon Gate's state.
  BattleUI.prototype.openJournalModal = function (opts) {
    this.closeAllModals();
    if (!this.els.journalModal) return;
    this.els.journalModal.classList.remove("hidden");
    if (RPG.UI && RPG.UI.JournalUI) {
      RPG.UI.JournalUI.render(this.els.journalModalBody, {
        app: this.app,
        tab: (opts && opts.tab) || "journal",
        focus: (opts && opts.focus) || null
      });
    }
  };

  // --- CENTERED MODAL 4c: CHARACTER CREATOR (E10b) ---
  // The body lives in src/ui/creatorUI.js so this file stays out of the growth path.
  // Endgame party only — a locked party (campaign, Phenomenon run) keeps its Character 1.
  BattleUI.prototype.openCreatorModal = function () {
    if (this.app.mode !== "world") return;
    if (!this.els.creatorModal) return;
    if (!RPG.Engine.Party || !RPG.Engine.Party.isLeaderLocked) return;
    if (RPG.Engine.Party.isLeaderLocked(this.app.partyState)) return;
    this.closeAllModals();
    this.els.creatorModal.classList.remove("hidden");
    this._renderCreatorModal();
  };

  BattleUI.prototype._renderCreatorModal = function () {
    if (!(RPG.UI && RPG.UI.CreatorUI)) return;
    var self = this;
    RPG.UI.CreatorUI.render(this.els.creatorModalBody, {
      app: this.app,
      rerender: function () { self._renderCreatorModal(); },
      // The commit goes through the ONE app entry point (E10b): it replaces Character 1,
      // grants the starter kit, checks the trophies, autosaves and re-renders the HUD.
      commit: function (selection) {
        var joined = self.app.createEndgameHero(selection);
        if (!joined) return null;
        self.closeAllModals();
        self.renderAll();
        return joined;
      }
    });
  };

  // --- CENTERED MODAL 4b: VENDOR SHOP (E26 / D45) ---
  // The body lives in src/ui/shopUI.js so this file stays out of the growth path.
  BattleUI.prototype.openShopModal = function (vendorId, greeting) {
    this.closeAllModals();
    this.els.shopModal.classList.remove("hidden");
    this._renderShopModal(vendorId, greeting);
  };

  // D60: the greeting is passed in on the first visit only — a re-render after a
  // transaction drops it, so the shop opens straight to the shelves.
  BattleUI.prototype._renderShopModal = function (vendorId, greeting) {
    if (!(RPG.UI && RPG.UI.ShopUI)) return;
    var self = this;
    RPG.UI.ShopUI.render(this.els.shopModalBody, {
      app: this.app,
      vendorId: vendorId,
      greeting: greeting,
      rerender: function () {
        self._renderShopModal(vendorId);
        self.renderAll();
      }
    });
  };

  // --- CENTERED MODAL 4c: THE FORGE (E38 / D168) ---
  // The body lives in src/ui/craftUI.js (the shop pattern). The forge NPC answers with a
  // `forge` world event → main.js handleWorldEvent() → openForgeModal().
  BattleUI.prototype.openForgeModal = function (npcName, greeting) {
    this.closeAllModals();
    if (!this.els.forgeModal) return;
    this.els.forgeModal.classList.remove("hidden");
    this._renderForgeModal(npcName, greeting);
  };

  // The greeting is passed in on the first visit only (the D60 shop rule) — a re-render
  // after a craft / temper drops it, so the forge opens straight to the recipe book.
  BattleUI.prototype._renderForgeModal = function (npcName, greeting) {
    if (!(RPG.UI && RPG.UI.CraftUI)) return;
    var self = this;
    RPG.UI.CraftUI.render(this.els.forgeModalBody, {
      app: this.app,
      npcName: npcName,
      greeting: greeting,
      rerender: function () {
        self._renderForgeModal(npcName);
        // E38 / D151 — a craft or temper can complete a Mark on the spot; autosave the
        // durable change (D169: the temper level rides on the gear instance).
        if (self.app._checkAchievements) self.app._checkAchievements();
        if (self.app._autosave) self.app._autosave("forge");
        self.renderAll();
      }
    });
  };

  // --- CENTERED MODAL 5: DEVELOPER TOOLS (VISIBLY SEPARATE) ---
  BattleUI.prototype.openDevModal = function () {
    this.closeAllModals();
    this.els.devModal.classList.remove("hidden");
    this._renderDevModal();
  };

  BattleUI.prototype._renderDevModal = function () {
    var self = this;
    var _devTab = self._devTab || "stats";
    var gameMode = this.app.getGameMode ? this.app.getGameMode() : "campaign";
    var riftOpen = this.app.getRiftOpen ? this.app.getRiftOpen() : false; // E3 layer B (D16)
    var easyCatch = !!(RPG.DebugFlags && RPG.DebugFlags.easyCatch);
    var noWild = !!(RPG.DebugFlags && RPG.DebugFlags.noWildEncounters);
    var noInstFights = !!(RPG.DebugFlags && RPG.DebugFlags.noMonsterBattles);
    var showComp = !!(RPG.DebugFlags && RPG.DebugFlags.showCompanionFollower);   // T0174 DEV mode flag (set true to re-enable companion follower on overworld/instances)
    var devStarterGear = !!(RPG.DebugFlags && RPG.DebugFlags.devStarterGear);    // T0178 DEV mode flag (set true to roll random starter gear on a new game)

    var showBars = !!(RPG.DebugFlags && RPG.DebugFlags.showFactionBars);   // E64 (D248 · D204 canon)
    var sfxOn = RPG.Engine.Sfx ? RPG.Engine.Sfx.isEnabled() : false;
    var sfxVolPct = RPG.Engine.Sfx ? Math.round(RPG.Engine.Sfx.getVolume() * 100) : 0;
    // E19 S1: the Test Sound button walks Sfx.DEMO_SEQUENCE so every new foley family can be
    // auditioned by ear — the label always shows the sound the next click will play.
    var sfxDemo = (RPG.Engine.Sfx && RPG.Engine.Sfx.DEMO_SEQUENCE) || [];
    var sfxDemoLabel = sfxDemo.length ? sfxDemo[(this._devSfxDemoIndex || 0) % sfxDemo.length].label : "Sound";
    var vmSmall = !!(RPG.UI && RPG.UI.ViewMode && RPG.UI.ViewMode.isSmall && RPG.UI.ViewMode.isSmall());
    var ver = RPG.VERSION ? RPG.VERSION.tag + " — " + RPG.VERSION.codename : "dev";

    var encBtns = RPG.Data.ENCOUNTERS.map(function (enc) {
      return '<button class="secondary-btn" data-dev-enc="' + enc.id + '">' + escapeHtml(enc.name) + "</button>";
    }).join("");

    // F5 world-look helpers (dev-only, session-only; user instruction 2026-12-18):
    // camera snaps, the fog / foam-dither / terrain-steps toggles, the live-tune
    // sliders + Copy JSON. The state lives on the world renderer (world3dRenderer.js).
    var wr = self.app.worldRenderer;
    var WDevL = (RPG.Render3D && RPG.Render3D.World3DRenderer && RPG.Render3D.World3DRenderer.layout) || null;
    var devLive = !!(wr && typeof wr.devState === "function" && WDevL && WDevL.parseDevQuery);
    var wdev = devLive ? wr.devState() : null;
    var camLabels = (WDevL && WDevL.DEV_CAM_LABELS) || {};
    var camOrder = (WDevL && WDevL.DEV_CAM_ORDER) || ["default"];
    var devFmtTune = function (key, v) {
      if (key === "fogEdges") return String(v);
      if (key === "fogAmt") return Number(v).toFixed(2);
      if (key === "fogDither") return Number(v).toFixed(1);
      if (key === "foamDither") return Number(v).toFixed(3);
      if (key === "shadowBias") return Number(v).toFixed(4);
      return String(v);
    };
    var tuneRow = function (label, key, idx, min, max, step, val) {
      var outKey = key + (idx === null ? "" : ":" + idx);
      return '<label class="dev-tune-row"><span class="dev-tune-name">' + label + "</span>" +
        '<input type="range" data-dev-tune="' + key + '"' +
        (idx === null ? "" : ' data-dev-index="' + idx + '"') +
        ' min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" />' +
        '<output data-dev-out="' + outKey + '">' + devFmtTune(key, val) + "</output></label>";
    };
    var tuneHtml = "";
    if (devLive) {
      var edgeNames = ["Fog band 1 edge", "Fog band 2 edge", "Fog band 3 edge", "Fog band 4 edge"];
      var amtNames = ["Fog band 1 amount", "Fog band 2 amount", "Fog band 3 amount", "Fog band 4 amount"];
      for (var ei = 0; ei < 4; ei++) tuneHtml += tuneRow(edgeNames[ei], "fogEdges", ei, 8, 60, 0.5, wdev.fogEdges[ei]);
      for (var ai = 0; ai < 4; ai++) tuneHtml += tuneRow(amtNames[ai], "fogAmt", ai, 0, 1, 0.02, wdev.fogAmt[ai]);
      tuneHtml += tuneRow("Fog edge dither", "fogDither", null, 0, 8, 0.1, wdev.fogDither);
      tuneHtml += tuneRow("Foam dither", "foamDither", null, 0, 0.4, 0.005, wdev.foamDither);
      tuneHtml += tuneRow("Shadow bias", "shadowBias", null, -0.005, 0, 0.0001, wdev.shadowBias);
    }
    var camBtns = camOrder.map(function (key) {
      return '<button class="' + (wdev && wdev.cam === key ? "primary-btn" : "secondary-btn") +
        '" data-dev-cam="' + key + '">' + escapeHtml(camLabels[key] || key) + "</button>";
    }).join("");
    var worldHtml =
      '<div class="dev-section" id="dev-world-section" data-dev-panel="performance">' +
        '<div class="section-label">World Look (F5 checks) — dev-only, session-only</div>' +
        (devLive
          ? '<div class="dev-btn-grid">' + camBtns + "</div>" +
            '<div class="dev-btn-grid dev-gap">' +
              '<button class="secondary-btn" id="dev-toggle-fog">Fog: ' + (wdev.fog ? "ON" : "OFF") + "</button>" +
              '<button class="secondary-btn" id="dev-toggle-foam">Foam / dither: ' + (wdev.foam ? "ON" : "OFF") + "</button>" +
              '<button class="secondary-btn" id="dev-toggle-steps">Terrain steps: ' + (wdev.steps ? "ON" : "OFF") + "</button>" +
            "</div>" +
            tuneHtml +
            '<div class="dev-btn-grid dev-gap">' +
              '<button class="secondary-btn" id="dev-look-copy">Copy JSON</button>' +
              '<button class="secondary-btn" id="dev-look-reset">Reset look</button>' +
              '<span id="dev-look-meta" class="dev-save-meta"></span>' +
            "</div>" +
            '<textarea id="dev-look-json" rows="3" readonly placeholder="Tuned look JSON — Copy JSON fills this box and the clipboard" ' +
              'style="width:100%;min-height:52px;margin-top:6px;font-family:monospace;font-size:11px;"></textarea>' +
            '<div class="roster-sub">Bookmarkable: <code>?cam=westbridge&amp;fog=off&amp;foam=off&amp;steps=false&amp;stamp=1</code> ' +
              '· <code>fogEdges=32,38,44,50</code> · <code>fogAmt=0.08,0.16,0.28,0.42</code> · ' +
              '<code>fogDither=2.5</code> · <code>foamDither=0</code> · <code>shadowBias=-0.0008</code>. ' +
              "The corner status line shows the active states + tris / calls.</div>"
          : '<div class="roster-sub">3D world renderer not active — the world look helpers need the 3D pass.</div>') +
      "</div>";

    this.els.devModalBody.innerHTML =
      '<p class="overlay-sub">Build: <code>' + escapeHtml(ver) + "</code></p>" +
      '<div class="dev-tabs">' +
        '<button class="dev-tab" data-dev-tab="bag">Bag</button>' +
        '<button class="dev-tab" data-dev-tab="shop">Shop</button>' +
        '<button class="dev-tab" data-dev-tab="warp">Warp</button>' +
        '<button class="dev-tab" data-dev-tab="npc">NPC</button>' +
        '<button class="dev-tab" data-dev-tab="stats">Stats</button>' +
        '<button class="dev-tab" data-dev-tab="performance">Performance</button>' +
      '</div>' +
      worldHtml +
      '<div class="dev-section" data-dev-panel="stats">' +
        '<div class="section-label">Game Mode (dev) — both parties stay saved</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="primary-btn" id="dev-toggle-mode">Current: ' + (gameMode === "endgame" ? "Endgame (Switch to Campaign)" : "Campaign (Switch to Endgame)") + "</button>" +
          '<button class="secondary-btn" id="dev-toggle-rift">Rift: ' + (riftOpen ? "Open (Seal the Rift)" : "Sealed (Open the Rift)") + "</button>" +
        "</div>" +
      "</div>" +
      '<div class="dev-section" data-dev-panel="stats">' +
        '<div class="section-label">Encounters (dev) — session only</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="secondary-btn" id="dev-toggle-wild">Overworld wild encounters: ' + (noWild ? "OFF — no ambush battles" : "ON — normal wild rolls") + "</button>" +
          '<button class="secondary-btn" id="dev-toggle-instance-fights">Instance monsters: ' + (noInstFights ? "OFF — they leave you alone" : "ON — normal monster battles") + "</button>" +
        "</div>" +
        '<div class="roster-sub">Off: the wild grass / woods / highland / plains tiles never roll a fight, and the roaming monsters in Whispering Woods, Sinistral Peak and the Phenomenon floors never start one — you simply walk past them (they stay visible and keep roaming). Manual test battles above still launch.</div>' +
      "</div>" +
      '<div class="dev-section" data-dev-panel="stats">' +
        '<div class="section-label">Ideological Weight (dev) — session only</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="secondary-btn" id="dev-toggle-faction-bars">Faction bars: ' + (showBars ? "ON — showing the four meters" : "OFF — hidden") + "</button>" +
        "</div>" +
        '<div class="roster-sub">On: the four Ideological Weight bars (Lantern Wardens · Ashbound Foundry · Covenant Choir · Verdant Canopy) show at the bottom of the screen — numeric 0–100 meters, tier marks at 10 / 25 / 50 (D204 canon). Off by default; never saved.</div>' +
      "</div>" +
      '<div class="dev-section" data-dev-panel="warp">' +
        '<div class="section-label">Teleport to Area</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="secondary-btn" data-dev-jump="overworld">The Vestibule Overworld</button>' +
          '<button class="secondary-btn" data-dev-jump="instance_elcid">Elcid Village</button>' +
          '<button class="secondary-btn" data-dev-jump="instance_woods">Whispering Woods</button>' +
          '<button class="secondary-btn" data-dev-jump="instance_tower">Sinistral Peak (1F)</button>' +
          '<button class="secondary-btn" data-dev-jump="gallery_overworld">Prop Gallery (Overworld)</button>' +
          '<button class="secondary-btn" data-dev-jump="gallery_instance">Prop Gallery (Instance)</button>' +
        "</div>" +
      "</div>" +
      '<div class="dev-section" data-dev-panel="stats">' +
        '<div class="section-label">Launch Manual Test Battle</div>' +
        '<div class="dev-btn-grid">' + encBtns + "</div>" +
      "</div>" +
      '<div class="dev-section" data-dev-panel="npc">' +
        '<div class="section-label">Companion Tuning (session only)</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="secondary-btn" id="dev-toggle-easy-catch">Easy Catch: ' + (easyCatch ? "ON — every Catch succeeds" : "OFF — normal tension-first odds") + "</button>" +
          '<button class="secondary-btn" id="dev-toggle-companion-follower">Show Companion Follower: ' + (showComp ? "ON — companion follows on overworld/instances" : "OFF — companion hidden") + "</button>" +
          '<button class="secondary-btn" id="dev-toggle-random-starter-gear">Random Starter Gear (dev): ' + (devStarterGear ? "ON — next new game rolls plate sets" : "OFF — normal starter kit") + "</button>" +
        "</div>" +
      "</div>" +
      '<div class="dev-section" data-dev-panel="performance">' +
        '<div class="section-label">Audio / SFX — saved in sinistral.settings.v1</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="secondary-btn" id="dev-toggle-sfx">Sound: ' + (sfxOn ? "ON" : "MUTED") + "</button>" +
          '<button class="secondary-btn" id="dev-sfx-test">Test Sound: ' + sfxDemoLabel + "</button>" +
        "</div>" +
        '<div class="dev-pitch-row">' +
          '<input type="range" id="dev-sfx-volume" min="0" max="100" step="5" value="' + sfxVolPct + '" />' +
        "</div>" +
      "</div>" +
      '<div class="dev-section" data-dev-panel="performance">' +
        '<div class="section-label">Graphics — saved in sinistral.settings.v1</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="secondary-btn" id="dev-toggle-game-size">Game size: ' + (vmSmall ? "Small (frame 85%)" : "Normal") + "</button>" +
        "</div>" +
        '<div class="roster-sub">Small shrinks the whole frame to 85% (handy on small laptops). Fullscreen: F11 for now — a real toggle is on the roadmap.</div>' +
      "</div>" +
      '<div class="dev-section" data-dev-panel="performance">' +
        '<div class="section-label">Save Data <span id="dev-save-meta" class="dev-save-meta">— checking…</span></div>' +
        '<div class="dev-btn-grid">' +
          '<button class="secondary-btn" id="dev-save-now">Save Now</button>' +
          '<button class="secondary-btn" id="dev-save-copy">Copy Save Code</button>' +
          '<button class="secondary-btn" id="dev-save-import">Import Code Below</button>' +
          '<button class="secondary-btn" id="dev-save-delete">Delete Save</button>' +
        "</div>" +
        '<textarea id="dev-save-code" rows="3" placeholder="Save Code (SC1:...) — copy out or paste in here" ' +
          'style="width:100%;min-height:62px;margin-top:8px;font-family:monospace;font-size:11px;"></textarea>' +
      "</div>" +
      '<div class="dev-section" data-dev-panel="bag">' +
        '<div class="section-label">Utilities</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="secondary-btn" id="dev-heal">Full Heal Party</button>' +
          '<button class="secondary-btn" id="dev-fill-test-bag">Fill Test Bag</button>' +
          '<button class="secondary-btn" id="dev-respawn">Respawn Instance Monsters</button>' +
          (this.app.mode === "battle" ? '<button class="secondary-btn" id="dev-restart-fight">Restart Current Battle</button>' : "") +
        "</div>" +
      "</div>" +
      '<div class="dev-section" data-dev-panel="shop">' +
        '<div class="section-label">Shop (dev)</div>' +
        '<div class="roster-sub">No shop-specific dev tools yet — use the Shop modal in town for testing.</div>' +
      "</div>";

    // --- Dev Tools tab switching (T0110): click a tab → session-only _devTab ---
    this.els.devModalBody.querySelectorAll(".dev-tab").forEach(function (btn) {
      btn.addEventListener("click", function () {
        self._devTab = btn.getAttribute("data-dev-tab");
        self._renderDevModal();
      });
    });
    this.els.devModalBody.querySelectorAll(".dev-tab").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-dev-tab") === _devTab);
    });

    // T0110: only the active dev-panel section stays visible.
    this.els.devModalBody.querySelectorAll("[data-dev-panel]").forEach(function (sec) {
      sec.classList.toggle("is-active", sec.getAttribute("data-dev-panel") === _devTab);
    });

    // E10a — dev-only game mode switch: campaign party goes into the save drawer,
    // a fresh endgame party (one random avatar) starts; switching back restores it.
    var modeBtn = document.getElementById("dev-toggle-mode");
    if (modeBtn) {
      modeBtn.addEventListener("click", function () {
        var next = self.app.getGameMode() === "endgame" ? "campaign" : "endgame";
        if (!self.app.setGameMode(next)) {
          self.app.world._addLog("[Dev] Cannot switch game mode right now (mid-battle?).", "status");
          return;
        }
        var leaderId = RPG.Engine.Party.getLeaderId(self.app.partyState);
        var leader = leaderId ? self.app.partyState.roster[leaderId] : null;
        self.app.world._addLog(
          "[Dev] Game mode: " + (next === "endgame" ? "Endgame — campaign party stored in the save" : "Campaign — party restored") +
          (leader ? " · Character 1: " + leader.name + " Lv " + leader.level : ""),
          "status"
        );
        self.renderAll();
        self._renderDevModal();
        // E10b — a fresh endgame party starts you in the Character Creator.
        if (next === "endgame") self.openCreatorModal();
      });
    }

    // E3 layer B (D16) — dev-only rift gate flag: meta.campaignComplete decides whether
    // the north Phenomenon Gate answers sealed or open on foot. Nothing in the campaign
    // writes it yet (E39 questline, D171), so this is the test switch.
    var riftBtn = document.getElementById("dev-toggle-rift");
    if (riftBtn) {
      riftBtn.addEventListener("click", function () {
        var next = !(self.app.getRiftOpen ? self.app.getRiftOpen() : false);
        self.app.setRiftOpen(next);
        self.app.world._addLog(
          "[Dev] Phenomenon Gate: " + (next ? "open — the north rift answers." : "sealed — the north rift sleeps."),
          "status"
        );
        self.renderAll();
        self._renderDevModal();
      });
    }

    // User request 2026-12-19 — dev-only encounter switches (session-only, like Easy Catch):
    // stop the overworld wild rolls / the instance roaming-monster battles while testing.
    var wildBtn = document.getElementById("dev-toggle-wild");
    if (wildBtn) {
      wildBtn.addEventListener("click", function () {
        RPG.DebugFlags.noWildEncounters = !RPG.DebugFlags.noWildEncounters;
        self.app.world._addLog(
          "[Dev] Overworld wild encounters " + (RPG.DebugFlags.noWildEncounters ? "OFF — no ambush battles." : "ON — normal wild rolls."),
          "status"
        );
        self._renderDevModal();
      });
    }
    var monFightBtn = document.getElementById("dev-toggle-instance-fights");
    if (monFightBtn) {
      monFightBtn.addEventListener("click", function () {
        RPG.DebugFlags.noMonsterBattles = !RPG.DebugFlags.noMonsterBattles;
        self.app.world._addLog(
          "[Dev] Instance monster battles " + (RPG.DebugFlags.noMonsterBattles ? "OFF — the roaming monsters leave you alone." : "ON — normal monster battles."),
          "status"
        );
        self._renderDevModal();
      });
    }
    // E64 (D248 ✅ · D204 canon · D265) — the Ideological Weight bars toggle. Off by default,
    // session-only; the panel itself is src/ui/factionUI.js (hidden until this switch is on).
    var barsBtn = document.getElementById("dev-toggle-faction-bars");
    if (barsBtn) {
      barsBtn.addEventListener("click", function () {
        RPG.DebugFlags.showFactionBars = !RPG.DebugFlags.showFactionBars;
        var fui = self.app.factionUI;
        if (fui) {
          if (RPG.DebugFlags.showFactionBars) fui.show(); else fui.hide();
        }
        if (self.app._updateFactionBars) self.app._updateFactionBars();
        self.app.world._addLog(
          "[Dev] Faction bars " + (RPG.DebugFlags.showFactionBars ? "ON — the four meters are showing." : "OFF — hidden."),
          "status"
        );
        self._renderDevModal();
      });
    }

    this.els.devModalBody.querySelectorAll("[data-dev-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.getAttribute("data-dev-jump");
        self.closeAllModals();
        if (target === "overworld") {
          self.app.world.enterOverworld(RPG.Data.OVERWORLD_MAP.spawn);
        } else if (target === "gallery_overworld") {
          var map = RPG.Render3D.PropGallery.buildMap("overworld");
          self.app.world.registerMap(map);
          self.app.world.enterInstance(map.id);
        } else if (target === "gallery_instance") {
          var map = RPG.Render3D.PropGallery.buildMap("instance");
          self.app.world.registerMap(map);
          self.app.world.enterInstance(map.id);
        } else {
          self.app.world.enterInstance(target);
        }
        self.app.returnToWorld(false);
      });
    });

    this.els.devModalBody.querySelectorAll("[data-dev-enc]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var encId = btn.getAttribute("data-dev-enc");
        self.closeAllModals();
        self.app.startEncounter(encId, false, { source: "dev" });
      });
    });

    var healBtn = document.getElementById("dev-heal");
    if (healBtn) {
      healBtn.addEventListener("click", function () {
        RPG.Engine.Party.restParty(self.app.partyState);
        self.app.world._addLog("[Dev] Party fully healed.", "heal");
        self.renderAll();
        self._renderDevModal();
      });
    }

    var fillBagBtn = document.getElementById("dev-fill-test-bag");
    if (fillBagBtn) {
      fillBagBtn.addEventListener("click", function () {
        self.fillTestBag();
      });
    }

    var respawnBtn = document.getElementById("dev-respawn");
    if (respawnBtn) {
      respawnBtn.addEventListener("click", function () {
        self.app.world.respawnInstanceMonsters();
        self.renderAll();
      });
    }

    var restartFightBtn = document.getElementById("dev-restart-fight");
    if (restartFightBtn) {
      restartFightBtn.addEventListener("click", function () {
        self.closeAllModals();
        self.app.startEncounter(self.app.currentEncounterId, true, self.app.activeBattleMeta);
      });
    }

    var easyCatchBtn = document.getElementById("dev-toggle-easy-catch");
    if (easyCatchBtn) {
      easyCatchBtn.addEventListener("click", function () {
        RPG.DebugFlags.easyCatch = !RPG.DebugFlags.easyCatch;
        self.app.world._addLog("[Dev] Easy Catch " + (RPG.DebugFlags.easyCatch ? "enabled — catches always succeed." : "disabled — normal catch odds."), "status");
        self._renderDevModal();
        self.renderAll();
      });
    }
// Companion Follower (T0174): dev-only toggle to show/hide companion on overworld/instances
    var companionFollowerBtn = document.getElementById("dev-toggle-companion-follower");
    if (companionFollowerBtn) {
      companionFollowerBtn.addEventListener("click", function () {
        RPG.DebugFlags.showCompanionFollower = !RPG.DebugFlags.showCompanionFollower;
        self.app.world._addLog(
          "[Dev] Companion Follower: " + (RPG.DebugFlags.showCompanionFollower ? "ON — companion follows on overworld/instances" : "OFF — companion hidden"), "status"
        );
        self._renderDevModal();
        self.renderAll();
      });
    }

// Random Starter Gear (T0178): dev-only toggle — next new game rolls random matching plate sets
    var devStarterGearBtn = document.getElementById("dev-toggle-random-starter-gear");
    if (devStarterGearBtn) {
      devStarterGearBtn.addEventListener("click", function () {
        RPG.DebugFlags.devStarterGear = !RPG.DebugFlags.devStarterGear;
        self.app.world._addLog(
          "[Dev] Random Starter Gear: " + (RPG.DebugFlags.devStarterGear ? "ON — next new game rolls random plate sets + weapons" : "OFF — normal starter kit"), "status"
        );
        self._renderDevModal();
        self.renderAll();
      });
    }

    // Audio / SFX (E1): mute toggle + volume slider, persisted in sinistral.settings.v1
    var sfxCtl = RPG.Engine.Sfx;
    var sfxToggleBtn = document.getElementById("dev-toggle-sfx");
    if (sfxCtl && sfxToggleBtn) {
      sfxToggleBtn.addEventListener("click", function () {
        sfxCtl.setEnabled(!sfxCtl.isEnabled());
        // keep the top-bar mute glyph / slider in step with the Dev Tools row
        if (RPG.UI && RPG.UI.AudioUI && typeof RPG.UI.AudioUI.sync === "function") RPG.UI.AudioUI.sync();
        self._renderDevModal();
      });
    }
    var sfxVolSlider = document.getElementById("dev-sfx-volume");
    if (sfxCtl && sfxVolSlider) {
      sfxVolSlider.addEventListener("input", function () {
        sfxCtl.setVolume(parseInt(sfxVolSlider.value, 10) / 100);
        if (RPG.UI && RPG.UI.AudioUI && typeof RPG.UI.AudioUI.sync === "function") RPG.UI.AudioUI.sync();
      });
    }
    var sfxTestBtn = document.getElementById("dev-sfx-test");
    if (sfxCtl && sfxTestBtn) {
      sfxTestBtn.addEventListener("click", function () {
        sfxCtl.unlock();
        var demo = sfxCtl.DEMO_SEQUENCE || [];
        if (!demo.length) { sfxCtl.play("level_up"); return; }
        var idx = (self._devSfxDemoIndex || 0) % demo.length;
        var entry = demo[idx];
        sfxCtl.play(entry.name, entry.opts || {});
        self._devSfxDemoIndex = (idx + 1) % demo.length;
        self._renderDevModal();
      });
    }

    // Graphics (HUD pass item 3): game size — frame x 0.85 — persisted in sinistral.settings.v1
    var vmCtl = RPG.UI && RPG.UI.ViewMode;
    var sizeBtn = document.getElementById("dev-toggle-game-size");
    if (vmCtl && sizeBtn) {
      sizeBtn.addEventListener("click", function () {
        vmCtl.toggleGameSize();
        if (typeof self.app._syncStageScale === "function") self.app._syncStageScale();
        self._renderDevModal();
      });
    }

    // --- World Look helpers (dev-only): camera snaps, toggles, tune sliders ---
    if (devLive) {
      var lookMeta = document.getElementById("dev-look-meta");
      var lookBox = document.getElementById("dev-look-json");
      var setLookMeta = function (text) { if (lookMeta) lookMeta.textContent = text; };
      var lookJsonText = function () { return JSON.stringify(WDevL.devJsonOf(wr.devState()), null, 2); };
      self.els.devModalBody.querySelectorAll("[data-dev-cam]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-dev-cam");
          wr.setDevCam(key);
          if (self.app.world && self.app.world._addLog) {
            self.app.world._addLog("[Dev] Camera snap: " + (camLabels[key] || key) + ".", "status");
          }
          self._renderDevModal();
          self.renderAll();
        });
      });
      [["dev-toggle-fog", "fog"], ["dev-toggle-foam", "foam"], ["dev-toggle-steps", "steps"]].forEach(function (pair) {
        var btn = document.getElementById(pair[0]);
        if (!btn) return;
        btn.addEventListener("click", function () {
          wr.setDevToggle(pair[1], !wr.devState()[pair[1]]);
          self._renderDevModal();
          self.renderAll();
        });
      });
      self.els.devModalBody.querySelectorAll("[data-dev-tune]").forEach(function (sl) {
        sl.addEventListener("input", function () {
          var key = sl.getAttribute("data-dev-tune");
          var idx = sl.getAttribute("data-dev-index");
          var val = parseFloat(sl.value);
          var ok = (idx === null || idx === undefined)
            ? wr.setDevTune(key, val) : wr.setDevTune(key, val, parseInt(idx, 10));
          if (!ok) return;
          var out = self.els.devModalBody.querySelector(
            '[data-dev-out="' + key + (idx === null || idx === undefined ? "" : ":" + idx) + '"]');
          if (out) out.textContent = devFmtTune(key, val);
          if (lookBox) lookBox.value = lookJsonText();
        });
      });
      var lookCopyBtn = document.getElementById("dev-look-copy");
      if (lookCopyBtn) {
        lookCopyBtn.addEventListener("click", function () {
          var text = lookJsonText();
          if (lookBox) { lookBox.value = text; lookBox.select(); }
          var copied = false;
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(text);
              copied = true;
            }
          } catch (e) { copied = false; }
          if (!copied) {
            try { copied = document.execCommand("copy"); } catch (e2) { copied = false; }
          }
          setLookMeta(copied ? "— JSON copied" : "— JSON in box (select & copy)");
        });
      }
      var lookResetBtn = document.getElementById("dev-look-reset");
      if (lookResetBtn) {
        lookResetBtn.addEventListener("click", function () {
          wr.resetDev();
          self._renderDevModal();
          self.renderAll();
        });
      }
    }

    // Save Data (Task A): Save Now / Copy Save Code / Import Code / Delete Save
    var saves = RPG.Engine.SaveManager;
    var saveMeta = document.getElementById("dev-save-meta");
    var saveCodeBox = document.getElementById("dev-save-code");
    var setSaveMeta = function (text) { if (saveMeta) saveMeta.textContent = text; };

    if (saves) {
      saves.peek().then(function (info) {
        if (!info.exists) { setSaveMeta("— no save yet"); return; }
        var env = info.envelope || {};
        var when = env.savedAt ? new Date(env.savedAt).toLocaleTimeString() : "?";
        setSaveMeta("— " + (env.gameVersion || "?") + " · save #" + (env.revision || 1) + " · " + when +
          (info.compatible ? "" : " (stale — resets on boot)"));
      });
    }

    var saveNowBtn = document.getElementById("dev-save-now");
    if (saveNowBtn) {
      saveNowBtn.addEventListener("click", function () {
        if (self.app.mode !== "world") { setSaveMeta("— locked during battle"); return; }
        setSaveMeta("— saving…");
        saves.save(self.app._snapshot()).then(function (res) {
          if (!res || !res.ok) { setSaveMeta("— save failed"); return; }
          self._renderDevModal();
        });
      });
    }

    var saveCopyBtn = document.getElementById("dev-save-copy");
    if (saveCopyBtn) {
      saveCopyBtn.addEventListener("click", function () {
        saves.exportCode().then(function (code) {
          if (!code) { setSaveMeta("— nothing to copy"); return; }
          if (saveCodeBox) { saveCodeBox.value = code; saveCodeBox.select(); }
          var copied = false;
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(code);
              copied = true;
            }
          } catch (e) { copied = false; }
          if (!copied) {
            try { copied = document.execCommand("copy"); } catch (e2) { copied = false; }
          }
          setSaveMeta(copied ? "— code copied" : "— code in box (select & copy)");
        });
      });
    }

    var saveImportBtn = document.getElementById("dev-save-import");
    if (saveImportBtn) {
      saveImportBtn.addEventListener("click", function () {
        var code = saveCodeBox ? saveCodeBox.value : "";
        saves.importCode(code).then(function (res) {
          if (!res.ok) { setSaveMeta("— import failed (" + (res.reason || "error") + ")"); return; }
          self.closeAllModals();
          self.app.persistenceResolved = true;
          self.app._applySave(res.envelope);
          self.renderAll();
        });
      });
    }

    var saveDeleteBtn = document.getElementById("dev-save-delete");
    if (saveDeleteBtn) {
      saveDeleteBtn.addEventListener("click", function () {
        saves.clear().then(function () { self._renderDevModal(); });
      });
    }
  };

  RPG.UI.BattleUI = BattleUI;
})((window.RPG = window.RPG || {}));
