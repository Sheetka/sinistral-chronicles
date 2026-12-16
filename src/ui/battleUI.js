(function (RPG) {
  RPG.UI = RPG.UI || {};

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function BattleUI(app) {
    this.app = app;
    this.menuMode = "root"; // "root" | "magic" | "ip" | "target"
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
      skillsBtn: document.getElementById("btn-skills"),
      mapBtn: document.getElementById("btn-map"),
      fleeBtn: document.getElementById("btn-flee"),
      devBtn: document.getElementById("btn-dev"),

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
      devModal: document.getElementById("dev-modal"),
      devModalBody: document.getElementById("dev-modal-body")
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
      !this.els.devModal.classList.contains("hidden")
    );
  };

  BattleUI.prototype.closeAllModals = function () {
    this.els.partyModal.classList.add("hidden");
    this.els.bagModal.classList.add("hidden");
    this.els.skillsModal.classList.add("hidden");
    this.els.mapModal.classList.add("hidden");
    this.els.devModal.classList.add("hidden");
  };

  BattleUI.prototype.setCombatBarPinned = function (pinned) {
    this.combatBarPinned = !!pinned;
    if (this.els.mainBarShell) {
      this.els.mainBarShell.classList.toggle("is-expanded", this.combatBarPinned);
    }
  };

  BattleUI.prototype._bindStaticEvents = function () {
    var self = this;

    this.els.bagBtn.addEventListener("click", function () { self.openBagModal(); });
    this.els.partyBtn.addEventListener("click", function () { self.openPartyModal(); });
    this.els.skillsBtn.addEventListener("click", function () { self.openSkillsModal(); });
    this.els.mapBtn.addEventListener("click", function () { self.openMapModal(); });
    this.els.devBtn.addEventListener("click", function () { self.openDevModal(); });

    this.els.fleeBtn.addEventListener("click", function () {
      if (self.app.mode === "battle") {
        self.app.fleeBattle();
      }
    });

    this.els.combatBarHandle.addEventListener("click", function () {
      self.setCombatBarPinned(!self.combatBarPinned);
    });

    this.els.partyModalClose.addEventListener("click", function () { self.closeAllModals(); });
    this.els.partyModalApply.addEventListener("click", function () {
      self.closeAllModals();
      self.renderAll();
    });

    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-close-modal");
        var el = document.getElementById(id);
        if (el) el.classList.add("hidden");
      });
    });

    // Click backdrop to close centered modals
    [this.els.partyModal, this.els.bagModal, this.els.skillsModal, this.els.mapModal, this.els.devModal].forEach(function (backdrop) {
      backdrop.addEventListener("click", function (ev) {
        if (ev.target === backdrop) {
          backdrop.classList.add("hidden");
        }
      });
    });

    document.addEventListener("keydown", function (e) {
      // Escape closes any open modal first
      if (self.isAnyModalOpen()) {
        if (e.key === "Escape") {
          e.preventDefault();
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
      if (e.key === "`" || e.key === "F2") {
        e.preventDefault();
        self.openDevModal();
        return;
      }
      if (e.key === "v" || e.key === "V") {
        e.preventDefault();
        self.app.toggleRenderMode();
        return;
      }

      if (self.app.mode === "world") {
        if (e.key === "e" || e.key === "E" || e.key === " " || e.key === "Enter") {
          var res = self.app.world.interact();
          if (res) {
            e.preventDefault();
            if (res.type === "battle") {
              self.app.triggerWorldBattle(res);
            } else {
              self.renderAll();
            }
          }
        }
        return;
      }

      self._handleBattleKeydown(e);
    });
  };

  BattleUI.prototype.resetForTurn = function () {
    this.menuMode = "root";
    this.pendingAction = null;
    this.app.battleRenderer.setTargetState([], []);
    this.renderAll();
  };

  BattleUI.prototype.renderAll = function () {
    var isBattle = this.app.mode === "battle";
    this.els.appShell.classList.toggle("mode-battle", isBattle);
    this.els.appShell.classList.toggle("mode-world", !isBattle);
    this.els.fleeBtn.classList.toggle("hidden", !isBattle);
    this.els.devBtn.classList.toggle("is-debug-on", this.app.renderMode === "debug");

    if (!isBattle) {
      this.setCombatBarPinned(false);
      this.els.overlay.classList.add("hidden");
      this._renderWorldStatus();
    } else {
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
    var html = "";
    order.forEach(function (u, idx) {
      var cls = "turn-pill " + (u.side === "hero" ? "is-hero" : "is-enemy") + (idx === 0 ? " is-active" : "");
      var stunMark = u.statuses && u.statuses.stun ? " [STN]" : "";
      html += '<span class="' + cls + '">' + escapeHtml(u.name) + stunMark + "</span>";
    });
    this.els.turnStrip.innerHTML = html;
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
      if (isTargetAlly && u.alive) cls += " is-targetable";
      if (isTargeted) cls += " is-targeted";

      var hpPct = Math.round((u.hp / u.maxHp) * 100);
      var mpPct = u.maxMp > 0 ? Math.round((u.mp / u.maxMp) * 100) : 0;
      var ipPct = Math.round((u.ip / u.maxIp) * 100);
      var hpCls = hpPct <= 25 ? "low" : hpPct <= 50 ? "mid" : "";

      var badges = "";
      if (u.guarding) {
        badges += '<span class="status-tag" style="color:#93c5fd;border-color:#3b82f6;background:#1e3a8a">GRD</span>';
      }
      Object.keys(u.statuses || {}).forEach(function (stId) {
        var def = RPG.Data.STATUSES[stId];
        if (!def) return;
        badges += '<span class="status-tag" style="color:' + def.color + ";border-color:" + def.color + ";background:" + def.bg + '">' + def.short + "</span>";
      });

      html +=
        '<div class="' + cls + '" data-unit-id="' + u.id + '">' +
          '<div class="hero-card-head">' +
            '<span class="hero-name">' + escapeHtml(u.name) + "</span>" +
            '<span class="hero-meta">Lv ' + u.level + " · " + escapeHtml(u.role) + "</span>" +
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
          '<div class="bar-row">' +
            '<span class="bar-label ip-lbl">IP</span>' +
            '<div class="bar-track"><div class="bar-fill ip ' + (ipPct >= 35 ? "ready" : "") + '" style="width:' + ipPct + '%"></div></div>' +
            '<span class="bar-val">' + u.ip + "%</span>" +
          "</div>" +
          '<div class="hero-statuses">' + badges + "</div>" +
        "</div>";
    });

    this.els.partyStrip.innerHTML = html;

    this.els.partyStrip.querySelectorAll(".hero-card").forEach(function (card) {
      card.addEventListener("click", function () {
        self.handleUnitClick(card.getAttribute("data-unit-id"));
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

    if (this.app.isAnimating || engine.phase !== "player_input" || !active || active.side !== "hero") {
      this.els.commandTitle.textContent = active ? active.name + "'s Turn" : "Resolving...";
      this.els.commandBody.innerHTML = '<div class="empty-hint">Resolving combat actions...</div>';
      return;
    }

    var hero = this.app.partyState.roster[active.heroId];
    var ipSkills = RPG.Engine.Party.getHeroIpSkills(hero, this.app.partyState);
    var magicSkills = RPG.Engine.Party.getHeroMagicSkills(hero);

    if (this.menuMode === "root") {
      this.els.commandTitle.textContent = active.name + " — Choose Command";
      var hasReadyIp = ipSkills.some(function (entry) { return active.ip >= entry.skill.ipCost; });
      var fleeCheck = engine.canFlee();
      this.els.commandBody.innerHTML =
        '<div class="cmd-grid">' +
          '<button class="cmd-btn" data-cmd="attack"><span class="kbd">1</span><strong>Attack</strong><small>Physical strike (+8 IP)</small></button>' +
          '<button class="cmd-btn" data-cmd="magic"><span class="kbd">2</span><strong>Magic</strong><small>' + magicSkills.length + " spells (MP)</small></button>" +
          '<button class="cmd-btn ' + (hasReadyIp ? "is-ip-ready" : "") + '" data-cmd="ip"><span class="kbd">3</span><strong>IP Skill</strong><small>' + ipSkills.length + " gear skills (IP)</small></button>" +
          '<button class="cmd-btn" data-cmd="defend"><span class="kbd">4</span><strong>Defend</strong><small>-45% dmg taken, +12 IP</small></button>' +
          '<button class="cmd-btn is-flee-btn" data-cmd="flee"' + (fleeCheck.allowed ? "" : " disabled") + '><span class="kbd">5</span><strong>FLEE</strong><small>' + (fleeCheck.allowed ? "Instantly escape back to map" : escapeHtml(fleeCheck.reason || "Cannot flee")) + "</small></button>" +
        "</div>";

      this.els.commandBody.querySelectorAll(".cmd-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          self._selectRootCommand(btn.getAttribute("data-cmd"));
        });
      });
    } else if (this.menuMode === "magic") {
      this.els.commandTitle.textContent = active.name + " — Magic Spells";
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
    if (!engine || engine.phase !== "player_input" || this.app.isAnimating) return;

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

  BattleUI.prototype._renderOverlay = function (engine) {
    var self = this;
    if (engine.phase !== "victory" && engine.phase !== "defeat") {
      this.els.overlay.classList.add("hidden");
      return;
    }

    this.els.overlay.classList.remove("hidden");
    if (engine.phase === "victory") {
      var r = engine.rewards;
      var expRows = "";
      r.expResults.forEach(function (er) {
        var lvlUp = er.newLevel > er.oldLevel
          ? ' <span class="lvl-up">LEVEL UP! Lv ' + er.oldLevel + " -> " + er.newLevel + "</span>"
          : " (Lv " + er.newLevel + ")";
        var learned = er.learnedSkills.length > 0
          ? ' <span class="learned-tag">Learned: ' + escapeHtml(er.learnedSkills.join(", ")) + "</span>"
          : "";
        expRows +=
          '<div class="reward-row">' +
            "<span>" + escapeHtml(er.name) + (er.isActive ? "" : " <small>(Reserve)</small>") + "</span>" +
            "<span>+" + er.gainedExp + " EXP" + lvlUp + learned + "</span>" +
          "</div>";
      });

      var lootHtml = "";
      if (r.loot) {
        var ipSk = RPG.Data.SKILLS[r.loot.ipSkillId];
        lootHtml =
          '<div class="loot-box">' +
            "<strong>Gear Obtained:</strong> " + escapeHtml(r.loot.name) + " (" + r.loot.slot + ")" +
            (ipSk ? " — Grants IP Skill <strong>" + escapeHtml(ipSk.name) + "</strong>" : "") +
          "</div>";
      }

      var returnLabel = this.app.world.areaType === "instance"
        ? "Return to " + this.app.world.currentMap.name
        : "Return to Overworld";

      this.els.overlayContent.innerHTML =
        "<h2>Victory</h2>" +
        '<p class="overlay-sub">Encounter cleared. Active heroes gained ' + r.totalExp + " EXP (Reserve heroes gained 50%).</p>" +
        '<div class="reward-list">' + expRows + "</div>" +
        lootHtml +
        '<div class="overlay-actions">' +
          '<button class="primary-btn" id="btn-return-world">' + escapeHtml(returnLabel) + "</button>" +
          '<button class="secondary-btn" id="btn-replay-enc">Fight Again</button>' +
        "</div>";

      document.getElementById("btn-return-world").addEventListener("click", function () {
        self.app.returnToWorld(true);
      });
      document.getElementById("btn-replay-enc").addEventListener("click", function () {
        self.app.startEncounter(self.app.currentEncounterId, true, self.app.activeBattleMeta);
      });
    } else {
      this.els.overlayContent.innerHTML =
        "<h2>Party Defeated</h2>" +
        '<p class="overlay-sub">Rest at Elcid Village Inn, refine your gear IP skills, and challenge the path again.</p>' +
        '<div class="overlay-actions">' +
          '<button class="primary-btn" id="btn-wake-inn">Wake at Elcid Inn</button>' +
          '<button class="secondary-btn" id="btn-retry-defeat">Heal &amp; Retry</button>' +
        "</div>";

      document.getElementById("btn-wake-inn").addEventListener("click", function () {
        self.app.world.recoverAtVillageInn();
        self.app.returnToWorld(false);
      });
      document.getElementById("btn-retry-defeat").addEventListener("click", function () {
        self.app.startEncounter(self.app.currentEncounterId, true, self.app.activeBattleMeta);
      });
    }
  };

  // --- CENTERED MODAL 1: PARTY & GEAR (READ-ONLY DURING COMBAT) ---
  BattleUI.prototype.openPartyModal = function () {
    this.closeAllModals();
    this.els.partyModal.classList.remove("hidden");
    this._renderPartyModal();
  };

  BattleUI.prototype._renderPartyModal = function () {
    var self = this;
    var ps = this.app.partyState;
    var inCombat = this.app.mode === "battle";
    var heroIds = Object.keys(ps.roster);

    var rosterHtml = "";
    heroIds.forEach(function (hid) {
      var h = ps.roster[hid];
      var isActive = ps.activeIds.indexOf(hid) !== -1;
      var isSel = self.selectedRosterHeroId === hid;
      rosterHtml +=
        '<div class="roster-item ' + (isSel ? "is-selected" : "") + '" data-select-hero="' + hid + '">' +
          '<div>' +
            '<strong>' + escapeHtml(h.name) + "</strong>" +
            '<div class="roster-sub">Lv ' + h.level + " · " + escapeHtml(h.role) + " · HP " + h.hp + "</div>" +
          "</div>" +
          '<button class="toggle-party-btn ' + (isActive ? "active" : "") + '" data-toggle-hero="' + hid + '"' + (inCombat ? " disabled" : "") + ">" +
            (isActive ? "Active" : "Reserve") +
          "</button>" +
        "</div>";
    });

    var selHero = ps.roster[this.selectedRosterHeroId] || ps.roster[heroIds[0]];
    var stats = RPG.Engine.Party.computeHeroStats(selHero, ps);
    var ipSkills = RPG.Engine.Party.getHeroIpSkills(selHero, ps);
    var magicSkills = RPG.Engine.Party.getHeroMagicSkills(selHero);

    var slotHtml = "";
    ["weapon", "armor", "accessory"].forEach(function (slot) {
      var equippedUid = selHero.equipment[slot];
      var options = '<option value="">— Unequipped —</option>';
      ps.inventory.forEach(function (inst) {
        var g = RPG.Data.GEAR[inst.gearId];
        if (!g || g.slot !== slot) return;
        var sk = RPG.Data.SKILLS[g.ipSkillId];
        var holder = inst.equippedBy && inst.equippedBy !== selHero.id
          ? " (on " + ps.roster[inst.equippedBy].name + ")"
          : "";
        var selectedAttr = inst.uid === equippedUid ? " selected" : "";
        options +=
          '<option value="' + inst.uid + '"' + selectedAttr + ">" +
            escapeHtml(g.name) + (sk ? " [" + escapeHtml(sk.name) + " · " + sk.ipCost + " IP]" : "") + escapeHtml(holder) +
          "</option>";
      });

      slotHtml +=
        '<div class="gear-slot-row">' +
          '<label>' + slot.toUpperCase() + "</label>" +
          '<select class="gear-select" data-slot="' + slot + '"' + (inCombat ? " disabled" : "") + ">" + options + "</select>" +
        "</div>";
    });

    var ipSummary = ipSkills.length > 0
      ? ipSkills.map(function (entry) {
          return '<div class="mini-skill"><strong>' + escapeHtml(entry.skill.name) + "</strong> (" + entry.skill.ipCost + " IP) — " + escapeHtml(entry.skill.description) + "</div>";
        }).join("")
      : '<div class="empty-hint">Equip gear above to unlock IP skills.</div>';

    var magicSummary = magicSkills.map(function (sk) {
      return '<span class="mini-pill">' + escapeHtml(sk.name) + " (" + sk.mpCost + " MP)</span>";
    }).join(" ");

    var readOnlyBanner = inCombat
      ? '<div class="combat-readonly-banner"><strong>Read-Only During Combat:</strong> Inspect your party stats and IP skills here. Swap formation or gear outside battle.</div>'
      : "";

    this.els.partyModalBody.innerHTML =
      readOnlyBanner +
      '<div class="modal-grid">' +
        '<div class="modal-col">' +
          '<div class="section-label">Heroes (' + ps.activeIds.length + "/4 Active)</div>" +
          '<div class="roster-list">' + rosterHtml + "</div>" +
          '<div class="monster-slot-card">' +
            '<strong>5th Slot: Companion Monster</strong><br/>' +
            "Empty — Monster Catching unlocks as a dedicated skill in the next patch." +
          "</div>" +
        "</div>" +
        '<div class="modal-col detail-col">' +
          '<div class="detail-header">' +
            "<h3>" + escapeHtml(selHero.name) + " <span>Lv " + selHero.level + " " + escapeHtml(selHero.role) + "</span></h3>" +
          "</div>" +
          '<div class="stat-grid">' +
            "<div><span>HP</span><strong>" + selHero.hp + "/" + stats.maxHp + "</strong></div>" +
            "<div><span>MP</span><strong>" + selHero.mp + "/" + stats.maxMp + "</strong></div>" +
            "<div><span>ATK</span><strong>" + stats.atk + "</strong></div>" +
            "<div><span>DEF</span><strong>" + stats.def + "</strong></div>" +
            "<div><span>MAG</span><strong>" + stats.mag + "</strong></div>" +
            "<div><span>AGI</span><strong>" + stats.agi + "</strong></div>" +
          "</div>" +
          '<div class="section-label">Equipment (Each piece grants an IP Skill)</div>' +
          slotHtml +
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
        self._renderPartyModal();
      });
    });

    if (!inCombat) {
      this.els.partyModalBody.querySelectorAll("[data-toggle-hero]").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          RPG.Engine.Party.toggleActiveParty(ps, btn.getAttribute("data-toggle-hero"));
          self._renderPartyModal();
        });
      });

      this.els.partyModalBody.querySelectorAll(".gear-select").forEach(function (sel) {
        sel.addEventListener("change", function () {
          var slot = sel.getAttribute("data-slot");
          var uid = sel.value;
          if (uid) RPG.Engine.Party.equipGear(ps, selHero.id, uid);
          else RPG.Engine.Party.unequipSlot(ps, selHero.id, slot);
          self._renderPartyModal();
        });
      });
    }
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

    var html = '<p class="overlay-sub">Your Global Bag is accessible everywhere. Future gathered resources from Instances will flow straight into this bag.</p>';
    if (entries.length === 0) {
      html += '<div class="empty-hint">Your bag is currently empty.</div>';
    } else {
      html += '<div class="bag-grid">';
      entries.forEach(function (entry) {
        var canUse = !inCombat && (entry.item.healHp || entry.item.healMp);
        html +=
          '<div class="bag-row">' +
            '<div class="bag-item-meta">' +
              '<div><strong style="color:' + entry.item.color + '">' + escapeHtml(entry.item.name) + '</strong><span class="bag-qty">x' + entry.qty + "</span></div>" +
              '<div class="bag-desc">' + escapeHtml(entry.item.description) + "</div>" +
            "</div>" +
            (canUse
              ? '<button class="secondary-btn" data-use-item="' + entry.item.id + '">Use on Party</button>'
              : '<span class="roster-sub">' + (inCombat ? "Out of battle only" : entry.item.category) + "</span>") +
          "</div>";
      });
      html += "</div>";
    }

    this.els.bagModalBody.innerHTML = html;

    this.els.bagModalBody.querySelectorAll("[data-use-item]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var used = RPG.Engine.Party.useBagItem(self.app.partyState, btn.getAttribute("data-use-item"));
        if (used) {
          self.app.world._addLog("Used " + used.name + " from Global Bag.", "heal");
          var l = self.app.world.getLeader();
          self.app.world.pushToast(l.tx, l.ty, used.name + "!", "#4ade80");
          self._renderBagModal();
          self.renderAll();
        }
      });
    });
  };

  // --- CENTERED MODAL 3: SKILLS (PLANNED NEXT PATCH) ---
  BattleUI.prototype.openSkillsModal = function () {
    this.closeAllModals();
    this.els.skillsModal.classList.remove("hidden");
    this.els.skillsModalBody.innerHTML =
      '<p class="overlay-sub">RuneScape-inspired skill progression &amp; Melvor-style offline idle gathering at Instance nodes are scheduled for the next patch.</p>' +
      '<div class="planned-list">' +
        '<div class="planned-card"><strong>Woodcutting</strong><small>Walk to trees in Whispering Woods or Elcid Village and chop offline.</small></div>' +
        '<div class="planned-card"><strong>Mining</strong><small>Extract Copper &amp; Sinistral Crystal veins inside Instances.</small></div>' +
        '<div class="planned-card"><strong>Fishing</strong><small>Fish rivers in village &amp; woodland instances straight into your Bag.</small></div>' +
        '<div class="planned-card"><strong>Monster Catching</strong><small>Catch wild monsters during manual battles for your 5th party slot.</small></div>' +
      "</div>";
  };

  // --- CENTERED MODAL 4: WORLD MAP (PLANNED LATER) ---
  BattleUI.prototype.openMapModal = function () {
    this.closeAllModals();
    this.els.mapModal.classList.remove("hidden");
    this.els.mapModalBody.innerHTML =
      '<p class="overlay-sub">Interactive World Map &amp; fast-travel markers will be implemented later.</p>' +
      '<div class="reward-list">' +
        '<div class="reward-row"><span><strong>Alefia Continent</strong></span><span>Overworld (Wild Areas)</span></div>' +
        '<div class="reward-row"><span><strong>Elcid Village</strong></span><span>2-Tile Coastal Village</span></div>' +
        '<div class="reward-row"><span><strong>Whispering Woods</strong></span><span>Overworld Instance</span></div>' +
        '<div class="reward-row"><span><strong>Sinistral Peak</strong></span><span>Dungeon Instance</span></div>' +
      "</div>";
  };

  // --- CENTERED MODAL 5: DEVELOPER TOOLS (VISIBLY SEPARATE) ---
  BattleUI.prototype.openDevModal = function () {
    this.closeAllModals();
    this.els.devModal.classList.remove("hidden");
    this._renderDevModal();
  };

  BattleUI.prototype._renderDevModal = function () {
    var self = this;
    var isDebug = this.app.renderMode === "debug";
    var ver = RPG.VERSION ? RPG.VERSION.tag + " — " + RPG.VERSION.codename : "dev";

    var encBtns = RPG.Data.ENCOUNTERS.map(function (enc) {
      return '<button class="secondary-btn" data-dev-enc="' + enc.id + '">' + escapeHtml(enc.name) + "</button>";
    }).join("");

    var wr = this.app.worldRenderer;
    var curPitch = wr ? Math.round(wr.getEffectivePitch(this.app.world)) : 78;
    var isPitchLocked = !wr || wr.cameraPitchOverride === null;

    this.els.devModalBody.innerHTML =
      '<p class="overlay-sub">Build: <code>' + escapeHtml(ver) + "</code></p>" +
      '<div class="dev-section">' +
        '<div class="section-label">Render Mode (Shortcut: V)</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="primary-btn" id="dev-toggle-view">Current: ' + (isDebug ? "Debug Flat (Switch to Gothic 2.5D)" : "Gothic 2.5D (Switch to Debug Flat)") + "</button>" +
        "</div>" +
      "</div>" +
      '<div class="dev-section">' +
        '<div class="section-label">2.5D Camera Tilt Preview — ' + (isPitchLocked ? "Locked Default (" + curPitch + "°)" : "Custom Tilt (" + curPitch + "°)") + '</div>' +
        '<div class="dev-pitch-row">' +
          '<input type="range" id="dev-pitch-slider" min="48" max="88" step="1" value="' + curPitch + '" />' +
          '<button class="secondary-btn" id="dev-pitch-reset">Reset Locked</button>' +
        "</div>" +
      "</div>" +
      '<div class="dev-section">' +
        '<div class="section-label">Teleport to Area</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="secondary-btn" data-dev-jump="overworld">Alefia Overworld</button>' +
          '<button class="secondary-btn" data-dev-jump="instance_elcid">Elcid Village</button>' +
          '<button class="secondary-btn" data-dev-jump="instance_woods">Whispering Woods</button>' +
          '<button class="secondary-btn" data-dev-jump="instance_tower">Sinistral Peak (1F)</button>' +
        "</div>" +
      "</div>" +
      '<div class="dev-section">' +
        '<div class="section-label">Launch Manual Test Battle</div>' +
        '<div class="dev-btn-grid">' + encBtns + "</div>" +
      "</div>" +
      '<div class="dev-section">' +
        '<div class="section-label">Utilities</div>' +
        '<div class="dev-btn-grid">' +
          '<button class="secondary-btn" id="dev-heal">Full Heal Party</button>' +
          '<button class="secondary-btn" id="dev-respawn">Respawn Instance Monsters</button>' +
          (this.app.mode === "battle" ? '<button class="secondary-btn" id="dev-restart-fight">Restart Current Battle</button>' : "") +
        "</div>" +
      "</div>";

    document.getElementById("dev-toggle-view").addEventListener("click", function () {
      self.app.toggleRenderMode();
      self._renderDevModal();
    });

    var pitchSlider = document.getElementById("dev-pitch-slider");
    if (pitchSlider && wr) {
      pitchSlider.addEventListener("input", function () {
        wr.setCameraPitchOverride(Number(pitchSlider.value));
        var lbl = pitchSlider.parentNode.previousElementSibling;
        if (lbl) lbl.textContent = "2.5D Camera Tilt Preview — Custom Tilt (" + Math.round(Number(pitchSlider.value)) + "°)";
      });
    }
    var pitchReset = document.getElementById("dev-pitch-reset");
    if (pitchReset && wr) {
      pitchReset.addEventListener("click", function () {
        wr.setCameraPitchOverride(null);
        self._renderDevModal();
      });
    }

    this.els.devModalBody.querySelectorAll("[data-dev-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.getAttribute("data-dev-jump");
        self.closeAllModals();
        if (target === "overworld") {
          self.app.world.enterOverworld(RPG.Data.OVERWORLD_MAP.spawn);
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

    document.getElementById("dev-heal").addEventListener("click", function () {
      RPG.Engine.Party.restParty(self.app.partyState);
      self.app.world._addLog("[Dev] Party fully healed.", "heal");
      self.renderAll();
      self._renderDevModal();
    });

    document.getElementById("dev-respawn").addEventListener("click", function () {
      self.app.world.respawnInstanceMonsters();
      self.renderAll();
    });

    var restartFightBtn = document.getElementById("dev-restart-fight");
    if (restartFightBtn) {
      restartFightBtn.addEventListener("click", function () {
        self.closeAllModals();
        self.app.startEncounter(self.app.currentEncounterId, true, self.app.activeBattleMeta);
      });
    }
  };

  RPG.UI.BattleUI = BattleUI;
})((window.RPG = window.RPG || {}));
