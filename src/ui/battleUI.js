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
    this.pendingAction = null; // { type, skillId, targetSide, candidates, selectedIndex }
    this.selectedRosterHeroId = "maxim";

    this.els = {
      versionBadge: document.getElementById("version-badge"),
      modeBtn: document.getElementById("btn-mode"),
      viewBtn: document.getElementById("btn-view"),
      encounterSelect: document.getElementById("encounter-select"),
      restartBtn: document.getElementById("btn-restart"),
      partyBtn: document.getElementById("btn-party"),
      turnStrip: document.getElementById("turn-strip"),
      roundBadge: document.getElementById("round-badge"),
      partyStrip: document.getElementById("party-strip"),
      commandTitle: document.getElementById("command-title"),
      commandBody: document.getElementById("command-body"),
      logTitle: document.getElementById("log-title"),
      logList: document.getElementById("log-list"),
      overlay: document.getElementById("battle-overlay"),
      overlayContent: document.getElementById("overlay-content"),
      partyModal: document.getElementById("party-modal"),
      partyModalBody: document.getElementById("party-modal-body"),
      partyModalClose: document.getElementById("btn-close-party"),
      partyModalApply: document.getElementById("btn-apply-party")
    };

    if (this.els.versionBadge && RPG.VERSION) {
      this.els.versionBadge.textContent = RPG.VERSION.label;
    }

    this._bindStaticEvents();
    this._populateEncounters();
  }

  BattleUI.prototype._bindStaticEvents = function () {
    var self = this;

    if (this.els.modeBtn) {
      this.els.modeBtn.addEventListener("click", function () {
        if (self.app.mode === "overworld") {
          self.app.startEncounter(self.els.encounterSelect.value, false, null);
        } else {
          self.app.enterOverworld();
        }
      });
    }

    if (this.els.viewBtn) {
      this.els.viewBtn.addEventListener("click", function () {
        self.app.toggleRenderMode();
      });
    }

    this.els.encounterSelect.addEventListener("change", function () {
      self.app.startEncounter(self.els.encounterSelect.value, false, null);
    });

    this.els.restartBtn.addEventListener("click", function () {
      if (self.app.mode === "overworld") {
        self.app.overworld.respawnAllPacks();
        self.renderAll();
      } else {
        self.app.startEncounter(self.app.currentEncounterId, true, self.app.activePackId);
      }
    });

    this.els.partyBtn.addEventListener("click", function () {
      self.openPartyModal();
    });

    this.els.partyModalClose.addEventListener("click", function () {
      self.closePartyModal(false);
    });

    this.els.partyModalApply.addEventListener("click", function () {
      self.closePartyModal(true);
    });

    document.addEventListener("keydown", function (e) {
      if (!self.els.partyModal.classList.contains("hidden")) {
        if (e.key === "Escape") self.closePartyModal(false);
        return;
      }

      if (e.key === "v" || e.key === "V") {
        if (document.activeElement && document.activeElement.tagName === "SELECT") return;
        e.preventDefault();
        self.app.toggleRenderMode();
        return;
      }

      if (e.key === "p" || e.key === "P") {
        if (document.activeElement && document.activeElement.tagName === "SELECT") return;
        e.preventDefault();
        self.openPartyModal();
        return;
      }

      if (self.app.mode === "overworld") {
        if (e.key === "e" || e.key === "E" || e.key === " ") {
          var res = self.app.overworld.interact();
          if (res) {
            e.preventDefault();
            self.renderAll();
          }
        }
        return;
      }

      self._handleBattleKeydown(e);
    });
  };

  BattleUI.prototype._populateEncounters = function () {
    var sel = this.els.encounterSelect;
    sel.innerHTML = "";
    RPG.Data.ENCOUNTERS.forEach(function (enc) {
      var opt = document.createElement("option");
      opt.value = enc.id;
      opt.textContent = enc.name;
      sel.appendChild(opt);
    });
  };

  BattleUI.prototype.resetForTurn = function () {
    this.menuMode = "root";
    this.pendingAction = null;
    this.app.battleRenderer.setTargetState([], []);
    this.renderAll();
  };

  BattleUI.prototype.renderAll = function () {
    this._renderTopBar();
    if (this.app.mode === "overworld") {
      this._renderOverworldHud();
    } else {
      var engine = this.app.engine;
      if (!engine) return;
      this.els.encounterSelect.value = this.app.currentEncounterId;
      this._renderTurnStrip(engine);
      this._renderBattlePartyStrip(engine);
      this._renderCommandPanel(engine);
      this._renderLog(engine.log, "Combat Log");
      this._renderOverlay(engine);
    }
  };

  BattleUI.prototype._renderTopBar = function () {
    if (this.els.modeBtn) {
      this.els.modeBtn.textContent = this.app.mode === "overworld" ? "Mode: Overworld" : "Mode: Battle";
    }
    if (this.els.viewBtn) {
      var isDebug = this.app.renderMode === "debug";
      this.els.viewBtn.textContent = isDebug ? "View: Debug Flat" : "View: 2.5D Diorama";
      this.els.viewBtn.classList.toggle("is-debug", isDebug);
    }
    this.els.restartBtn.textContent = this.app.mode === "overworld" ? "Respawn Clearing" : "Restart Fight";
  };

  // --- OVERWORLD CLEARING HUD ---
  BattleUI.prototype._renderOverworldHud = function () {
    var self = this;
    var ow = this.app.overworld;
    var ps = this.app.partyState;
    var prog = RPG.Engine.Party.getRecruitProgress(ps);
    var activePacks = ow.packs.filter(function (p) { return !p.defeated; }).length;

    this.els.overlay.classList.add("hidden");
    this.els.roundBadge.textContent = "CLEARING";
    this.els.turnStrip.innerHTML =
      '<span class="turn-pill is-zone">' + escapeHtml(ow.zoneName) + "</span>" +
      '<span class="turn-pill is-recruit-pill">★ Wandering Heroes: ' + prog.recruited + "/" + prog.total + "</span>" +
      '<span class="turn-pill is-hero">Active Patrols: ' + activePacks + "/" + ow.packs.length + "</span>" +
      '<span class="turn-pill">Campfire: Walk near &amp; [E] to Heal</span>';

    // Party status cards (reflecting current overworld HP/MP)
    var html = "";
    ps.activeIds.forEach(function (hid) {
      var h = ps.roster[hid];
      if (!h) return;
      var stats = RPG.Engine.Party.computeHeroStats(h, ps);
      var hpPct = Math.round((h.hp / stats.maxHp) * 100);
      var mpPct = stats.maxMp > 0 ? Math.round((h.mp / stats.maxMp) * 100) : 0;
      var hpCls = hpPct <= 25 ? "low" : hpPct <= 50 ? "mid" : "";

      html +=
        '<div class="hero-card">' +
          '<div class="hero-card-head">' +
            '<span class="hero-name">' + escapeHtml(h.name) + "</span>" +
            '<span class="hero-meta">Lv ' + h.level + " · " + escapeHtml(h.role) + "</span>" +
          "</div>" +
          '<div class="bar-row">' +
            '<span class="bar-label">HP</span>' +
            '<div class="bar-track"><div class="bar-fill hp ' + hpCls + '" style="width:' + hpPct + '%"></div></div>' +
            '<span class="bar-val">' + h.hp + "/" + stats.maxHp + "</span>" +
          "</div>" +
          '<div class="bar-row">' +
            '<span class="bar-label">MP</span>' +
            '<div class="bar-track"><div class="bar-fill mp" style="width:' + mpPct + '%"></div></div>' +
            '<span class="bar-val">' + h.mp + "/" + stats.maxMp + "</span>" +
          "</div>" +
          '<div class="hero-statuses"><span class="roster-sub">Roster: ' + Object.keys(ps.roster).length + " heroes</span></div>" +
        "</div>";
    });
    this.els.partyStrip.innerHTML = html;

    // Overworld command dock: quick actions & pack destinations
    this.els.commandTitle.textContent = "Whispering Clearing — Walk or Quick Engage";
    var btnsHtml = '<div class="ow-actions">';
    btnsHtml +=
      '<button class="ow-btn" data-ow-action="rest">' +
        '<strong>Rest at Campfire</strong>' +
        '<small>Restore full party HP &amp; MP</small>' +
      "</button>";

    ow.packs.forEach(function (pk) {
      var recruitPending = pk.recruitHeroId && !ps.roster[pk.recruitHeroId];
      var recruitTag = recruitPending ? " · ★ " + RPG.Data.HEROES[pk.recruitHeroId].name : "";
      btnsHtml +=
        '<button class="ow-btn' + (pk.defeated ? " is-cleared" : "") + '" data-ow-pack="' + pk.id + '">' +
          '<strong>' + escapeHtml(pk.label) + (pk.defeated ? " ✓" : "") + "</strong>" +
          '<small>' + (pk.defeated ? "Cleared (click to rematch)" : "Walk into pack or click to engage" + escapeHtml(recruitTag)) + "</small>" +
        "</button>";
    });
    btnsHtml += "</div>";
    this.els.commandBody.innerHTML = btnsHtml;

    var restBtn = this.els.commandBody.querySelector('[data-ow-action="rest"]');
    if (restBtn) {
      restBtn.addEventListener("click", function () {
        ow.interact(ow.landmarks[0]);
        self.renderAll();
      });
    }

    this.els.commandBody.querySelectorAll("[data-ow-pack]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var packId = btn.getAttribute("data-ow-pack");
        var pack = ow.packs.find(function (p) { return p.id === packId; });
        if (pack) {
          self.app.triggerOverworldEncounter(pack);
        }
      });
    });

    this._renderLog(ow.log, "Clearing Log");
  };

  // --- BATTLE HUD ---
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

    var cards = this.els.partyStrip.querySelectorAll(".hero-card");
    cards.forEach(function (card) {
      card.addEventListener("click", function () {
        var uid = card.getAttribute("data-unit-id");
        self.handleUnitClick(uid);
      });
    });
  };

  BattleUI.prototype._renderCommandPanel = function (engine) {
    var self = this;
    var active = engine.getActiveUnit();

    if (engine.phase === "victory" || engine.phase === "defeat") {
      this.els.commandTitle.textContent = engine.phase === "victory" ? "Battle Won" : "Defeated";
      this.els.commandBody.innerHTML = '<div class="empty-hint">Use the dialog above to return to the clearing or continue.</div>';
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
    var recruitables = engine.getRecruitableEnemies();

    if (this.menuMode === "root") {
      this.els.commandTitle.textContent = active.name + " — Choose Command";
      var hasReadyIp = ipSkills.some(function (entry) { return active.ip >= entry.skill.ipCost; });
      var recruitBtnHtml = "";
      if (recruitables.length > 0) {
        var firstRec = recruitables[0];
        var odds = RPG.Engine.Formulas.calculateRecruitChance(active, firstRec);
        recruitBtnHtml =
          '<button class="cmd-btn is-recruit-btn" data-cmd="recruit">' +
            '<span class="kbd">5</span>' +
            '<strong>★ Recruit ' + escapeHtml(firstRec.name) + " (" + odds.percent + "%)</strong>" +
            "<small>Weaken HP &amp; Stun/Poison to boost odds" + (odds.usesIpResonance ? " · +15% IP Resonance ready!" : " · >=50 IP adds +15%") + "</small>" +
          "</button>";
      }

      this.els.commandBody.innerHTML =
        '<div class="cmd-grid' + (recruitables.length > 0 ? " has-recruit" : "") + '">' +
          '<button class="cmd-btn" data-cmd="attack"><span class="kbd">1</span><strong>Attack</strong><small>Physical strike (+8 IP)</small></button>' +
          '<button class="cmd-btn" data-cmd="magic"><span class="kbd">2</span><strong>Magic</strong><small>' + magicSkills.length + " spells (MP)</small></button>" +
          '<button class="cmd-btn ' + (hasReadyIp ? "is-ip-ready" : "") + '" data-cmd="ip"><span class="kbd">3</span><strong>IP Skill</strong><small>' + ipSkills.length + " gear skills (IP)</small></button>" +
          '<button class="cmd-btn" data-cmd="defend"><span class="kbd">4</span><strong>Defend</strong><small>-45% dmg taken, +12 IP</small></button>' +
          recruitBtnHtml +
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
        ipHtml += '<div class="empty-hint">No gear equipped. Equip gear in Party &amp; Gear to unlock IP skills.</div>';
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
        var extraInfo = "";
        if (pa.type === "recruit") {
          var rc = RPG.Engine.Formulas.calculateRecruitChance(active, u);
          extraInfo = ' <span class="recruit-odds">★ ' + rc.percent + "%</span>";
        } else if (u.side === "enemy" && pa.element) {
          var aff = RPG.Engine.Formulas.getElementAffinity(u, pa.element);
          if (aff.type === "weak") extraInfo = ' <span class="aff-weak">WEAK</span>';
          else if (aff.type === "resist") extraInfo = ' <span class="aff-resist">RESIST</span>';
        }
        tHtml +=
          '<button class="target-chip' + activeCls + '" data-target-idx="' + idx + '">' +
            escapeHtml(u.name) + " (" + u.hp + "/" + u.maxHp + ")" + extraInfo +
          "</button>";
      });
      tHtml += "</div>";

      if (pa.type === "recruit" && targetUnit) {
        var detail = RPG.Engine.Formulas.calculateRecruitChance(active, targetUnit);
        tHtml +=
          '<div class="recruit-hint">' +
            "Odds: <strong>" + detail.percent + "%</strong> " +
            "(Base " + detail.breakdown.base + "%" +
            " + Low HP +" + detail.breakdown.hpBonus + "%" +
            (detail.breakdown.statusBonus > 0 ? " + Status +" + detail.breakdown.statusBonus + "%" : "") +
            (detail.breakdown.ipBonus > 0 ? " + IP Resonance +" + detail.breakdown.ipBonus + "% (-15 IP)" : "") +
            (detail.breakdown.pityBonus > 0 ? " + Resolve +" + detail.breakdown.pityBonus + "%" : "") +
            ")" +
            (targetUnit.recruitQuote ? ' — <em>"' + escapeHtml(targetUnit.recruitQuote) + '"</em>' : "") +
          "</div>";
      }

      tHtml +=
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
        confirmBtn.addEventListener("click", function () {
          self._confirmPendingTarget();
        });
      }
      var backBtn = this.els.commandBody.querySelector("[data-back]");
      if (backBtn) {
        backBtn.addEventListener("click", function () {
          self._cancelSubmenu();
        });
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
      backBtn.addEventListener("click", function () {
        self._cancelSubmenu();
      });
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
    if (cmd === "recruit") {
      var recs = engine.getRecruitableEnemies().map(function (u) { return u.id; });
      if (recs.length === 0) return;
      this.menuMode = "target";
      this.pendingAction = {
        type: "recruit",
        label: "Recruit Hero",
        element: null,
        targetSide: "enemy",
        candidates: recs,
        selectedIndex: 0
      };
      this._syncTargetHighlight();
      this._renderCommandPanel(engine);
      this._renderBattlePartyStrip(engine);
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
      else if (e.key === "5") { e.preventDefault(); this._selectRootCommand("recruit"); }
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

  BattleUI.prototype._renderLog = function (entries, title) {
    if (this.els.logTitle && title) {
      this.els.logTitle.textContent = title;
    }
    var html = "";
    (entries || []).slice(0, 14).forEach(function (entry) {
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

      var recruitHtml = "";
      if (r.recruitedHeroes && r.recruitedHeroes.length > 0) {
        r.recruitedHeroes.forEach(function (rec) {
          var ipNames = (rec.ipSkills || []).map(function (s) { return s.skill.name; }).join(", ");
          recruitHtml +=
            '<div class="recruit-box">' +
              "<strong>★ New Hero Recruited:</strong> " + escapeHtml(rec.hero.name) +
              " (Lv " + rec.hero.level + " " + escapeHtml(rec.hero.role) + ")" +
              (ipNames ? " — IP Skill: <strong>" + escapeHtml(ipNames) + "</strong>" : "") +
              " · " + (rec.addedToActive ? "Joined Active Party" : "Ready in Party & Gear") +
            "</div>";
        });
      }

      var lootHtml = "";
      if (r.loot) {
        var ipSk = RPG.Data.SKILLS[r.loot.ipSkillId];
        lootHtml =
          '<div class="loot-box">' +
            "<strong>Gear Obtained:</strong> " + escapeHtml(r.loot.name) + " (" + r.loot.slot + ")" +
            (ipSk ? " — Grants IP Skill <strong>" + escapeHtml(ipSk.name) + "</strong>" : "") +
          "</div>";
      }

      var encIndex = RPG.Data.ENCOUNTERS.findIndex(function (e) { return e.id === self.app.currentEncounterId; });
      var nextEnc = RPG.Data.ENCOUNTERS[encIndex + 1];

      this.els.overlayContent.innerHTML =
        "<h2>Victory</h2>" +
        '<p class="overlay-sub">Encounter cleared. Active heroes gained ' + r.totalExp + " EXP (Reserve heroes gained 50%).</p>" +
        recruitHtml +
        '<div class="reward-list">' + expRows + "</div>" +
        lootHtml +
        '<div class="overlay-actions">' +
          '<button class="primary-btn" id="btn-return-clearing">Return to Clearing</button>' +
          (nextEnc ? '<button class="secondary-btn" id="btn-next-enc">Next: ' + escapeHtml(nextEnc.name) + "</button>" : "") +
          '<button class="secondary-btn" id="btn-overlay-party">Party &amp; Gear</button>' +
          '<button class="secondary-btn" id="btn-replay-enc">Fight Again</button>' +
        "</div>";

      document.getElementById("btn-return-clearing").addEventListener("click", function () {
        self.app.enterOverworld();
      });
      var nextBtn = document.getElementById("btn-next-enc");
      if (nextBtn) {
        nextBtn.addEventListener("click", function () {
          self.app.startEncounter(nextEnc.id, true, null);
        });
      }
      document.getElementById("btn-overlay-party").addEventListener("click", function () {
        self.openPartyModal();
      });
      document.getElementById("btn-replay-enc").addEventListener("click", function () {
        self.app.startEncounter(self.app.currentEncounterId, true, self.app.activePackId);
      });
    } else {
      this.els.overlayContent.innerHTML =
        "<h2>Party Defeated</h2>" +
        '<p class="overlay-sub">Rest at the clearing campfire, adjust your party &amp; IP gear, and challenge them again.</p>' +
        '<div class="overlay-actions">' +
          '<button class="primary-btn" id="btn-wake-campfire">Wake at Campfire</button>' +
          '<button class="secondary-btn" id="btn-retry-defeat">Heal &amp; Retry</button>' +
          '<button class="secondary-btn" id="btn-defeat-party">Party &amp; Gear</button>' +
        "</div>";

      document.getElementById("btn-wake-campfire").addEventListener("click", function () {
        self.app.overworld.resetPlayerToCampfire();
        self.app.enterOverworld();
      });
      document.getElementById("btn-retry-defeat").addEventListener("click", function () {
        self.app.startEncounter(self.app.currentEncounterId, true, self.app.activePackId);
      });
      document.getElementById("btn-defeat-party").addEventListener("click", function () {
        self.openPartyModal();
      });
    }
  };

  // --- PARTY & GEAR MANAGEMENT MODAL ---
  BattleUI.prototype.openPartyModal = function () {
    this.els.partyModal.classList.remove("hidden");
    this.els.partyModalApply.textContent = this.app.mode === "overworld" ? "Apply & Return to Clearing" : "Apply & Restart Fight";
    this._renderPartyModal();
  };

  BattleUI.prototype.closePartyModal = function (applyChanges) {
    this.els.partyModal.classList.add("hidden");
    if (applyChanges) {
      if (this.app.mode === "overworld") {
        this.renderAll();
      } else {
        this.app.startEncounter(this.app.currentEncounterId, true, this.app.activePackId);
      }
    }
  };

  BattleUI.prototype._renderPartyModal = function () {
    var self = this;
    var ps = this.app.partyState;
    var heroIds = Object.keys(ps.roster);
    var prog = RPG.Engine.Party.getRecruitProgress(ps);

    var rosterHtml = "";
    heroIds.forEach(function (hid) {
      var h = ps.roster[hid];
      var tmpl = RPG.Data.HEROES[hid];
      var isActive = ps.activeIds.indexOf(hid) !== -1;
      var isSel = self.selectedRosterHeroId === hid;
      var star = tmpl && tmpl.starter === false ? "★ " : "";
      rosterHtml +=
        '<div class="roster-item ' + (isSel ? "is-selected" : "") + '" data-select-hero="' + hid + '">' +
          '<div>' +
            '<strong>' + star + escapeHtml(h.name) + "</strong>" +
            '<div class="roster-sub">Lv ' + h.level + " · " + escapeHtml(h.role) + "</div>" +
          "</div>" +
          '<button class="toggle-party-btn ' + (isActive ? "active" : "") + '" data-toggle-hero="' + hid + '">' +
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
          '<select class="gear-select" data-slot="' + slot + '">' + options + "</select>" +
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

    this.els.partyModalBody.innerHTML =
      '<div class="modal-grid">' +
        '<div class="modal-col">' +
          '<div class="section-label">Roster (' + ps.activeIds.length + "/4 Active · ★ " + prog.recruited + "/" + prog.total + " Recruited)</div>" +
          '<div class="roster-list">' + rosterHtml + "</div>" +
        "</div>" +
        '<div class="modal-col detail-col">' +
          '<div class="detail-header">' +
            "<h3>" + escapeHtml(selHero.name) + " <span>Lv " + selHero.level + " " + escapeHtml(selHero.role) + "</span></h3>" +
          "</div>" +
          '<div class="stat-grid">' +
            "<div><span>HP</span><strong>" + stats.maxHp + "</strong></div>" +
            "<div><span>MP</span><strong>" + stats.maxMp + "</strong></div>" +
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

    this.els.partyModalBody.querySelectorAll("[data-toggle-hero]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var hid = btn.getAttribute("data-toggle-hero");
        RPG.Engine.Party.toggleActiveParty(ps, hid);
        self._renderPartyModal();
      });
    });

    this.els.partyModalBody.querySelectorAll(".gear-select").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var slot = sel.getAttribute("data-slot");
        var uid = sel.value;
        if (uid) {
          RPG.Engine.Party.equipGear(ps, selHero.id, uid);
        } else {
          RPG.Engine.Party.unequipSlot(ps, selHero.id, slot);
        }
        self._renderPartyModal();
      });
    });
  };

  RPG.UI.BattleUI = BattleUI;
})((window.RPG = window.RPG || {}));
