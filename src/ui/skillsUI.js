(function (RPG) {
  RPG.UI = RPG.UI || {};

  // E8 — Life Skills & Idle Gathering modal body (rendered into #skills-modal-body).
  // battleUI.openSkillsModal() only opens the modal and delegates here.
  // Reuses existing classes (.mini-pills / .toggle-party-btn / .planned-list / .planned-card /
  // .bar-row / .roster-sub / .section-label / .empty-hint) -> no styles.css changes.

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

    // 3 skill cards + the "coming later" card.
    html += '<div class="planned-list">';
    table.SKILLS.forEach(function (def) {
      html += skillCardHtml(def, heroSkills[def.id]);
    });
    html += '<div class="planned-card"><strong>Coming later</strong>' +
      '<div class="roster-sub">Talent tree that spends life-skill levels · crafting &amp; more gathering skills</div></div>';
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
  }

  RPG.UI.SkillsUI = { render: render };
})((window.RPG = window.RPG || {}));
