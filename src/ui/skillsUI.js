(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E8 — Life Skills & Idle Gathering modal body (rendered into #skills-modal-body).
  // E13 (D149 / D150) — the talent tree lives here too: it replaced the "Coming later" card.
  // battleUI.openSkillsModal() only opens the modal and delegates here.
  // Reuses existing classes (.mini-pills / .toggle-party-btn / .planned-list / .planned-card /
  // .bar-row / .roster-sub / .section-label / .empty-hint) plus a small .talent-* block in
  // styles.css (E13).

  var selectedHeroId = null;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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

  // E13 (D149 / D150) — the party-wide talent tree: 3 branches x 4 nodes, paid with the
  // skill-tree points the Trophies earn (1 per trophy). Pure markup here; the rules live in
  // RPG.Engine.TalentTree.
  function talentTreeHtml(app) {
    var TT = RPG.Engine && RPG.Engine.TalentTree;
    if (!TT) return "";
    var snap = TT.snapshot(app.partyState);
    var free = snap.available;
    var html = '<div class="section-label">Talents — ' + free + " of " + snap.points +
      " point" + (snap.points === 1 ? "" : "s") + " free</div>";
    html += '<div class="roster-sub">Every Trophies of Alefia goal is worth 1 talent point (open T). ' +
      "Nodes apply to the whole party. A respec clears the tree and refunds every point for " +
      snap.respecCost + " gold.</div>";
    html += '<div class="talent-branches">';
    snap.branches.forEach(function (br) {
      var owned = 0;
      br.nodes.forEach(function (nd) { if (nd.taken) owned += 1; });
      html += '<div class="planned-card talent-branch">' +
        '<strong class="talent-branch-name">' + escapeHtml(br.name) +
          ' <span class="roster-sub">' + owned + " / " + br.nodes.length + "</span></strong>" +
        '<div class="roster-sub">' + escapeHtml(br.blurb || "") + "</div>";
      br.nodes.forEach(function (nd) {
        var state = nd.taken ? "is-taken" : (nd.unlocked ? "is-open" : "is-locked");
        var tag = nd.taken ? "✓ Owned"
          : !nd.unlocked ? "Locked — take the node above first"
          : free >= snap.nodeCost ? "Learn · " + snap.nodeCost + " pt"
          : "Need " + snap.nodeCost + " point";
        var disabled = nd.taken || !nd.unlocked || free < snap.nodeCost;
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
      (canRespec ? "" : " disabled") + ">Respec — " + snap.respecCost + " gold (refunds " + snap.spent +
      " point" + (snap.spent === 1 ? "" : "s") + " · you carry " + snap.gold + " gold)</button></div>";
    // Dev Tools — grant one still-locked trophy so the tree can be tested without playing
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
          escapeHtml(nextLocked.id) + '">Dev — Grant 1 trophy (' + escapeHtml(nextLocked.name) + ")</button></div>";
      }
    }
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

    var heroIds = activeHeroIds(app);
    if (!selectedHeroId || heroIds.indexOf(selectedHeroId) === -1) {
      selectedHeroId = heroIds[0] || null;
    }
    var heroSkills = (selectedHeroId && state[selectedHeroId]) || {};

    var html = '<p class="overlay-sub">Harvest nodes in the instances: interact once and the cycle repeats while you stand next to it. ' +
      "Every active hero gains the same XP. Close the tab while gathering and the node keeps producing at 25 % for up to 8 hours.</p>";

    // Hero tabs (the 4 active heroes — all of them earn the same life-skill XP).
    html += '<div class="mini-pills">' + heroIds.map(function (heroId) {
      return '<button class="toggle-party-btn' + (heroId === selectedHeroId ? " active" : "") +
        '" data-skill-hero="' + escapeHtml(heroId) + '">' + escapeHtml(heroName(app, heroId)) + "</button>";
    }).join("") + "</div>";

    // 3 skill cards.
    html += '<div class="planned-list">';
    table.SKILLS.forEach(function (def) {
      html += skillCardHtml(def, heroSkills[def.id]);
    });
    html += "</div>";

    // E13 (D149 / D150) — the talent tree (it replaced the "Coming later" card).
    html += talentTreeHtml(app);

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

    bodyEl.innerHTML = html;

    bodyEl.querySelectorAll("[data-skill-hero]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedHeroId = btn.getAttribute("data-skill-hero");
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

    // E13 — the talent tree: learn a node (1 trophy point) · respec for gold · dev trophy grant.
    bodyEl.querySelectorAll("[data-talent-buy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var TT = RPG.Engine.TalentTree;
        if (!TT) return;
        var res = TT.buy(app.partyState, btn.getAttribute("data-talent-buy"));
        if (res.ok && res.node) {
          if (app.world && app.world._addLog) app.world._addLog("Talent learned — " + res.node.name + ".", "victory");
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
            app.world._addLog("Talent tree reset — " + res.refunded + " point" + (res.refunded === 1 ? "" : "s") +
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
          app.world._addLog("[Dev] Trophy unlocked — " + (row ? row.name : id) + " (+1 talent point).", "victory");
        }
        if (app._autosave) app._autosave("dev_trophy");
        render(bodyEl, ctx);
        if (app.ui && app.ui.renderAll) app.ui.renderAll();
      });
    });
  }

  RPG.UI.SkillsUI = { render: render };
})((window.RPG = window.RPG || {}));
