(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E8 — Life Skills & Idle Gathering modal body (rendered into #skills-modal-body).
  // E13 (D149 / D150) — the talent tree lives here too: it replaced the "Coming later" card.
  // E54 (D179 / D180) — the K modal is split into two tabs: Labors (life skills + gathering)
  // and Scars (the tree, now with a Tier 5 priced in Marks), with a 1-line live status bar
  // replacing the old 3-line tutorial paragraph. Display copy only — ids + save keys unchanged.
  // battleUI.openSkillsModal() only opens the modal and delegates here.
  // Reuses existing classes (.mini-pills / .toggle-party-btn / .planned-list / .planned-card /
  // .bar-row / .roster-sub / .section-label / .empty-hint), the .talent-* block (E13) and a
  // small .disc-* block in styles.css (E54).

  var selectedHeroId = null;
  var selectedSkillId = null; // T0124 — the selected skill in the Labors grid (drives the detail panel).
  var activeTab = "labors"; // "labors" | "scars" — the two Disciplines tabs (E54)
  var TABS = [
    { id: "labors", label: "Labors" },
    { id: "scars", label: "Scars" }
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // E54 — the active tab (headless-testable, D88): only the two known tabs stick.
  function setTab(tab) {
    activeTab = tab === "scars" ? "scars" : "labors";
    return activeTab;
  }

  function getTab() { return activeTab; }

  // E54 — the 1-line live status bar view model:
  //   { active: "Idle" | "Gathering", node: "Oak Tree" | "—" }
  function statusLine(app) {
    var g = app && app.world && app.world.gathering;
    if (!g) return { active: "Idle", node: "—" };
    var LS = RPG.Engine && RPG.Engine.LifeSkills;
    var node = (LS && LS.getNode) ? LS.getNode(g.glyph) : null;
    return { active: "Gathering", node: (node && node.name) || g.glyph || "—" };
  }

  function statusLineHtml(app) {
    var st = statusLine(app);
    return '<div class="disc-status"><span>Active: <strong>' + escapeHtml(st.active) +
      "</strong></span><span>Node: <strong>" + escapeHtml(st.node) + "</strong></span></div>";
  }

  // T0124 — visual branch accent class for the Scars tree (iron / ether / hand).
  function branchAccentClass(br) {
    var key = String(br.id || br.name || "").toLowerCase();
    if (key.indexOf("iron") !== -1) return "talent-branch--iron";
    if (key.indexOf("ether") !== -1) return "talent-branch--ether";
    if (key.indexOf("hand") !== -1) return "talent-branch--hand";
    return "";
  }
  function tabBarHtml() {
    return '<div class="mini-pills disc-tabs">' + TABS.map(function (t) {
      return '<button class="toggle-party-btn disc-tab' + (t.id === activeTab ? " active" : "") +
        '" data-disc-tab="' + t.id + '">' + t.label + "</button>";
    }).join("") + "</div>";
  }

  function heroName(app, heroId) {
    var roster = app.partyState && app.partyState.roster;
    var hero = roster && roster[heroId];
    if (hero && hero.name) return hero.name;
    var tmpl = RPG.Data.HEROES && RPG.Data.HEROES[heroId];
    return (tmpl && tmpl.name) || heroId;
  }

  function activeHeroIds(app) {
    var ids = (app.partyState && app.partyState.activeIds) || [];
    return ids.slice(0, 4);
  }

  // "Oak Tree 3.0s · 10 XP" — the nodes that train a skill (data-driven, no hardcoding here).
  function nodeSummary(skillId) {
    var nodes = RPG.Data.LIFE_SKILLS.NODES || {};
    var parts = [];
    Object.keys(nodes).forEach(function (glyph) {
      var node = nodes[glyph];
      if (node.skillId !== skillId) return;
      parts.push(node.name + " " + node.cycle.toFixed(1) + "s · " + node.xp + " XP");
    });
    return parts.join(" · ");
  }

  function skillCardHtml(def, skillState) {
    var LS = RPG.Engine.LifeSkills;
    var cap = RPG.Data.LIFE_SKILLS.MAX_LEVEL;
    var s = skillState || { level: 1, xp: 0 };
    var maxed = s.level >= cap;
    var need = LS.xpToNext(s.level);
    var pct = maxed ? 100 : Math.max(0, Math.min(100, Math.round((s.xp / need) * 100)));
    // T0124 — placeholder skill tile (dim dashed "Coming Soon").
    if (def.placeholder) {
      return '<div class="planned-card skill-tile coming-soon" data-skill-id="' + escapeHtml(def.id) + '">' +
        '<strong class="skill-name">' + escapeHtml(def.name || "Coming Soon") + "</strong>" +
        '<div class="roster-sub coming-soon">Locked / Coming Soon</div>' +
      "</div>";
    }
    return '<div class="planned-card">' +
      "<strong>" + escapeHtml(def.name) + " <span>Lv " + s.level + (maxed ? " (MAX)" : "") + "</span></strong>" +
      '<div class="bar-row">' +
        '<span class="bar-label">XP</span>' +
        '<div class="bar-track"><div class="bar-fill ip' + (maxed ? " ready" : "") + '" style="width:' + pct + '%"></div></div>' +
        '<span class="bar-val">' + (maxed ? "MAX" : s.xp + "/" + need) + "</span>" +
      "</div>" +
      '<div class="roster-sub">Yield ' + LS.yieldFor(s.level) + " per harvest · " + escapeHtml(nodeSummary(def.id)) + "</div>" +
      '<div class="roster-sub">' + escapeHtml(def.where) + "</div>" +
    "</div>";
  }

  // E13 (D149 / D150) · E54 (D179 / D180) — the Scars tab: 3 branches x 5 nodes
  // (Iron / Ether / Hand), paid with the Marks the Marks of Alefia goals earn (1 per goal;
  // the three Tier 5 deep Scars cost 6 each). Pure markup here; the rules live in
  // RPG.Engine.TalentTree.
  function scarsHtml(app) {
    var TT = RPG.Engine && RPG.Engine.TalentTree;
    if (!TT) return "";
    var snap = TT.snapshot(app.partyState);
    var free = snap.available;
    var html = '<div class="section-label">Scars — ' + free + " of " + snap.points +
      " Mark" + (snap.points === 1 ? "" : "s") + " free</div>";
    html += '<div class="roster-sub">Each goal in Marks of Malkuth pays 1 Mark (open T) — one Mark etches ' +
      "one Scar. Scars apply to the whole party. Lethean Absolution clears the tree and returns every Mark for " +
      snap.respecCost + " gold.</div>";
    html += '<div class="talent-branches">';
    snap.branches.forEach(function (br) {
      var owned = 0;
      br.nodes.forEach(function (nd) { if (nd.taken) owned += 1; });
      html += '<div class="planned-card talent-branch ' + branchAccentClass(br) + '">' +
        '<strong class="talent-branch-name">' + escapeHtml(br.name) +
          ' <span class="roster-sub">' + owned + " / " + br.nodes.length + "</span></strong>" +
        '<div class="roster-sub">' + escapeHtml(br.blurb || "") + "</div>";
      br.nodes.forEach(function (nd) {
        var cost = nd.cost;
        var unit = " Mark" + (cost === 1 ? "" : "s");
        var state = nd.taken ? "is-taken" : (nd.unlocked ? "is-open" : "is-locked");
        var tag = nd.taken ? "✓ Etched"
          : !nd.unlocked ? "🔒"
          : free >= cost ? "Learn · " + cost + unit
          : "Need " + cost + unit;
        var disabled = nd.taken || !nd.unlocked || free < cost;
        html += '<button class="toggle-party-btn talent-node ' + state + '" data-talent-buy="' +
            escapeHtml(nd.id) + '"' + (disabled ? " disabled" : "") + ">" +
          '<span class="talent-head"><strong>T' + nd.tier + " · " + escapeHtml(nd.name) + "</strong>" +
            '<span class="talent-tag">' + escapeHtml(tag) + "</span></span>" +
          '<span class="talent-desc">' + escapeHtml(nd.description) + "</span>" +
        "</button>";
      });
      html += "</div>";
    });
    html += "</div>";
    var canRespec = snap.spent > 0 && snap.gold >= snap.respecCost;
    html += '<div class="mini-pills"><button class="toggle-party-btn talent-respec" data-talent-respec="1"' +
      (canRespec ? "" : " disabled") + ">Lethean Absolution — " + snap.respecCost + " gold (returns " +
      snap.spent + " Mark" + (snap.spent === 1 ? "" : "s") + " · you carry " + snap.gold + " gold)</button></div>";
    // Dev Tools — grant one still-locked Mark so the tree can be tested without playing
    // the goal out (the E8 Dev Tools row pattern).
    var A = RPG.Engine.Achievements;
    if (A && RPG.Data.ACHIEVEMENTS) {
      var taken = A.normalizeUnlocked(app.partyState.achievements);
      var nextLocked = null;
      RPG.Data.ACHIEVEMENTS.forEach(function (row) {
        if (!nextLocked && taken.indexOf(row.id) === -1) nextLocked = row;
      });
      if (nextLocked) {
        html += '<div class="mini-pills"><button class="toggle-party-btn" data-dev-trophy="' +
          escapeHtml(nextLocked.id) + '">Dev — Grant 1 Mark (' + escapeHtml(nextLocked.name) + ")</button></div>";
      }
    }
    return html;
  }

  // E8 · E54 — the Labors tab: hero tabs, the 3 labour cards, the live gathering session
  // and the Dev Tools XP/level row.
  function laborsHtml(app, state) {
    var LS = RPG.Engine.LifeSkills;
    var table = RPG.Data.LIFE_SKILLS;
    var heroIds = activeHeroIds(app);
    if (!selectedHeroId || heroIds.indexOf(selectedHeroId) === -1) {
      selectedHeroId = heroIds[0] || null;
    }
    var heroSkills = (selectedHeroId && state[selectedHeroId]) || {};

    // Hero tabs (the 4 active heroes — all of them earn the same life-skill XP).
    var html = '<div class="mini-pills">' + heroIds.map(function (heroId) {
      return '<button class="toggle-party-btn' + (heroId === selectedHeroId ? " active" : "") +
        '" data-skill-hero="' + escapeHtml(heroId) + '">' + escapeHtml(heroName(app, heroId)) + "</button>";
    }).join("") + "</div>";

    // T0124 — Labors 2-column layout: compact skill grid (left, scales to 10+ skills with
    // dim dashed "Coming Soon" placeholder tiles) + selected-skill detail panel (right).
    if (!selectedSkillId) selectedSkillId = table.SKILLS[0] && table.SKILLS[0].id;
    var cap = RPG.Data.LIFE_SKILLS.MAX_LEVEL;
    html += '<div class="labors-grid">';
    html += '<div class="skill-grid">';
    table.SKILLS.forEach(function (def) {
      if (def.placeholder) {
        html += '<div class="skill-tile coming-soon" data-skill-id="' + escapeHtml(def.id) + '">' +
          '<span class="skill-tile-name">' + escapeHtml(def.name || "Coming Soon") + "</span>" +
          '<span class="skill-tile-sub">Coming Soon</span></div>';
        return;
      }
      var s = heroSkills[def.id] || { level: 1, xp: 0 };
      var maxed = s.level >= cap;
      var need = LS.xpToNext(s.level);
      var pct = maxed ? 100 : Math.max(0, Math.min(100, Math.round((s.xp / need) * 100)));
      html += '<button class="skill-tile' + (def.id === selectedSkillId ? " active" : "") +
        '" data-skill-id="' + escapeHtml(def.id) + '">' +
        '<span class="skill-tile-name">' + escapeHtml(def.name) + " <span>Lv " + s.level + (maxed ? " MAX" : "") + "</span></span>" +
        '<span class="bar-track"><span class="bar-fill ip' + (maxed ? " ready" : "") + '" style="width:' + pct + '%"></span></span>' +
      "</button>";
    });
    html += "</div>";
    // Right: the selected skill's detail panel (nodes, yield, XP curve, locations).
    var selDef = null;
    table.SKILLS.forEach(function (def) { if (def.id === selectedSkillId) selDef = def; });
    html += '<div class="labors-detail">';
    if (selDef) {
      html += skillCardHtml(selDef, heroSkills[selDef.id]);
    } else {
      html += '<div class="empty-hint">Pick a skill on the left.</div>';
    }
    html += "</div>";
    html += "</div>";

    // Live session line + Stop (the timer is paused while this modal is open).
    var g = app.world && app.world.gathering;
    html += '<div class="section-label">Gathering</div>';
    if (g) {
      var node = LS.getNode(g.glyph);
      html += '<div class="roster-sub">' + escapeHtml(node ? node.action + " " + node.name : g.glyph) +
        " — paused while this window is open. Close it to keep the cycle running.</div>" +
        '<div class="mini-pills"><button class="toggle-party-btn" data-gather-stop="1">Stop Gathering</button></div>';
    } else {
      html += '<div class="empty-hint">Not gathering. Walk up to a tree, vein or fishing spot in an instance and interact (E, or tap the node).</div>';
    }

    // Dev Tools row — grant XP / +1 level for the selected hero.
    html += '<div class="section-label">Dev Tools — ' + escapeHtml(selectedHeroId ? heroName(app, selectedHeroId) : "no hero") + "</div>";
    html += '<div class="mini-pills">' + table.SKILLS.map(function (def) {
      return '<button class="toggle-party-btn" data-dev-skill="' + escapeHtml(def.id) + '" data-dev-mode="xp">' +
          escapeHtml(def.name) + " +50 XP</button>" +
        '<button class="toggle-party-btn" data-dev-skill="' + escapeHtml(def.id) + '" data-dev-mode="level">' +
          escapeHtml(def.name) + " +1 Lv</button>";
    }).join("") + "</div>";

    return html;
  }

  function render(bodyEl, ctx) {
    if (!bodyEl || !ctx || !ctx.app) return;
    var app = ctx.app;
    var LS = RPG.Engine.LifeSkills;
    var table = RPG.Data.LIFE_SKILLS;
    if (!LS || !table) return;
    if (!app.gameMeta.lifeSkills) app.gameMeta.lifeSkills = table.createInitial(app.partyState);
    var state = app.gameMeta.lifeSkills;

    // E54 — tab bar + 1-line live status bar, then only the active tab's body.
    var html = tabBarHtml();
    if (activeTab === "labors") html += statusLineHtml(app);
    html += activeTab === "scars" ? scarsHtml(app) : laborsHtml(app, state);

    bodyEl.innerHTML = html;

    bodyEl.querySelectorAll("[data-disc-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTab(btn.getAttribute("data-disc-tab"));
        render(bodyEl, ctx);
      });
    });

    bodyEl.querySelectorAll("[data-skill-hero]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedHeroId = btn.getAttribute("data-skill-hero");
        render(bodyEl, ctx);
      });
    });

    // T0124 — clicking a Labors skill tile switches the right-hand detail panel.
    bodyEl.querySelectorAll("[data-skill-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedSkillId = btn.getAttribute("data-skill-id");
        render(bodyEl, ctx);
      });
    });

    bodyEl.querySelectorAll("[data-gather-stop]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (app.stopGathering) app.stopGathering("stop");
        render(bodyEl, ctx);
      });
    });

    bodyEl.querySelectorAll("[data-dev-skill]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!selectedHeroId) return;
        var skillId = btn.getAttribute("data-dev-skill");
        var mode = btn.getAttribute("data-dev-mode");
        if (mode === "xp") {
          LS.addXpForHero(app.gameMeta.lifeSkills, selectedHeroId, skillId, 50);
        } else if (mode === "level") {
          var cur = LS.getLevel(app.gameMeta.lifeSkills, [selectedHeroId], skillId);
          LS.setLevel(app.gameMeta.lifeSkills, selectedHeroId, skillId, cur + 1);
        }
        if (app.world && app.world._addLog) {
          app.world._addLog("[Dev] " + heroName(app, selectedHeroId) + " — " + LS.skillName(skillId) +
            (mode === "xp" ? " +50 XP." : " level bumped."), "status");
        }
        render(bodyEl, ctx);
        if (app.ui && app.ui.renderAll) app.ui.renderAll();
      });
    });

    // E13 · E54 — the Scars tab: etch a Scar (1 Mark, Tier 5 = 6) · Lethean Absolution for gold ·
    // dev Mark grant.
    bodyEl.querySelectorAll("[data-talent-buy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var TT = RPG.Engine.TalentTree;
        if (!TT) return;
        var res = TT.buy(app.partyState, btn.getAttribute("data-talent-buy"));
        if (res.ok && res.node) {
          if (app.world && app.world._addLog) app.world._addLog("Scar etched — " + res.node.name + ".", "victory");
          if (app._autosave) app._autosave("talent");
        }
        render(bodyEl, ctx);
        if (app.ui && app.ui.renderAll) app.ui.renderAll();
      });
    });

    bodyEl.querySelectorAll("[data-talent-respec]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var TT = RPG.Engine.TalentTree;
        if (!TT) return;
        var res = TT.respec(app.partyState);
        if (res.ok) {
          if (app.world && app.world._addLog) {
            app.world._addLog("Lethean Absolution — " + res.refunded + " Mark" + (res.refunded === 1 ? "" : "s") +
              " back for " + res.cost + " gold.", "status");
          }
          if (app._autosave) app._autosave("talent_respec");
        }
        render(bodyEl, ctx);
        if (app.ui && app.ui.renderAll) app.ui.renderAll();
      });
    });

    bodyEl.querySelectorAll("[data-dev-trophy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var A = RPG.Engine && RPG.Engine.Achievements;
        if (!A) return;
        var id = btn.getAttribute("data-dev-trophy");
        var owned = A.normalizeUnlocked(app.partyState.achievements);
        if (owned.indexOf(id) === -1) owned.push(id);
        app.partyState.achievements = owned;
        var row = null;
        (RPG.Data.ACHIEVEMENTS || []).forEach(function (r) { if (r.id === id) row = r; });
        if (app.world && app.world._addLog) {
          app.world._addLog("[Dev] Mark earned — " + (row ? row.name : id) + ".", "victory");
        }
        if (app._autosave) app._autosave("dev_trophy");
        render(bodyEl, ctx);
        if (app.ui && app.ui.renderAll) app.ui.renderAll();
      });
    });
  }

  RPG.UI.SkillsUI = {
    render: render,
    setTab: setTab,
    getTab: getTab,
    statusLine: statusLine
  };
})((window.RPG = window.RPG || {}));
