(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // Engine-agnostic walkable overworld clearing simulation (zero DOM/Canvas deps).
  // Supports WASD/Arrows and click-to-walk, caterpillar party followers,
  // interactive campfire/waystone landmarks, and roaming encounter packs.
  function OverworldEngine(partyState) {
    this.partyState = partyState;
    this.width = 960;
    this.height = 460;
    this.zoneName = "Whispering Clearing";
    this.time = 0;

    this.player = {
      x: 224,
      y: 266,
      vx: 0,
      vy: 0,
      radius: 14,
      speed: 176,
      facing: "right",
      walkCycle: 0,
      moveTarget: null
    };

    // Breadcrumb trail for trailing active party members
    this.trail = [];
    this._seedTrail();

    // Soft obstacles (boulders, pond, ruined pillar) inside the clearing
    this.obstacles = [
      { id: "pond", kind: "pond", x: 432, y: 364, rx: 64, ry: 34 },
      { id: "ruin_nw", kind: "stone", x: 356, y: 108, rx: 22, ry: 18 },
      { id: "rock_mid", kind: "boulder", x: 546, y: 204, rx: 24, ry: 16 },
      { id: "tree_sw", kind: "tree", x: 112, y: 368, rx: 26, ry: 20 },
      { id: "tree_nw", kind: "tree", x: 120, y: 122, rx: 26, ry: 20 }
    ];

    this.landmarks = [
      {
        id: "campfire",
        name: "Campfire",
        actionLabel: "Rest & Full Heal",
        x: 158,
        y: 266,
        radius: 52,
        kind: "rest"
      },
      {
        id: "waystone",
        name: "Ancient Waystone",
        actionLabel: "Inspect Waystone",
        x: 356,
        y: 138,
        radius: 48,
        kind: "lore"
      }
    ];

    this.packs = this._createInitialPacks();
    this.log = [];
    this.toasts = []; // Floating world feedback messages
    this.graceTimer = 0; // Brief spawn invulnerability after returning from battle

    this._addLog("Entered the Whispering Clearing. Walk with WASD/Arrows or click to explore.", "round");
    this._addLog("Approach roaming foes to enter battle, or rest at the Campfire [E].", "normal");
  }

  OverworldEngine.prototype._seedTrail = function () {
    this.trail = [];
    for (var i = 0; i < 60; i++) {
      this.trail.push({ x: this.player.x - i * 0.8, y: this.player.y });
    }
  };

  OverworldEngine.prototype._createInitialPacks = function () {
    return [
      {
        id: "pack_meadow",
        encounterId: "meadow_patrol",
        label: "Meadow Patrol",
        theme: "meadow",
        spriteKey: "enemy_slime",
        recruitHeroId: "lexis",
        homeX: 522,
        homeY: 296,
        x: 522,
        y: 296,
        patrolRx: 44,
        patrolRy: 26,
        patrolSpeed: 0.9,
        phase: 0.4,
        aggroRadius: 112,
        triggerRadius: 30,
        chaseSpeed: 64,
        alerted: false,
        defeated: false
      },
      {
        id: "pack_cavern",
        encounterId: "frost_cavern",
        label: "Frost Cavern Gate",
        theme: "cavern",
        spriteKey: "enemy_golem",
        recruitHeroId: "rhea",
        homeX: 678,
        homeY: 146,
        x: 678,
        y: 146,
        patrolRx: 40,
        patrolRy: 20,
        patrolSpeed: 0.72,
        phase: 2.1,
        aggroRadius: 112,
        triggerRadius: 32,
        chaseSpeed: 56,
        alerted: false,
        defeated: false
      },
      {
        id: "pack_shrine",
        encounterId: "sinistral_throne",
        label: "Sinistral Altar",
        theme: "shrine",
        spriteKey: "enemy_sinistral",
        recruitHeroId: "kael",
        homeX: 794,
        homeY: 318,
        x: 794,
        y: 318,
        patrolRx: 34,
        patrolRy: 24,
        patrolSpeed: 0.65,
        phase: 4.0,
        aggroRadius: 118,
        triggerRadius: 34,
        chaseSpeed: 58,
        alerted: false,
        defeated: false
      }
    ];
  };

  OverworldEngine.prototype._addLog = function (text, tone) {
    this.log.unshift({ text: text, tone: tone || "normal" });
    if (this.log.length > 30) this.log.pop();
  };

  OverworldEngine.prototype.pushToast = function (x, y, text, color) {
    this.toasts.push({
      x: x,
      y: y,
      text: text,
      color: color || "#fde047",
      age: 0,
      duration: 1.5
    });
  };

  OverworldEngine.prototype.setMoveTarget = function (x, y) {
    this.player.moveTarget = {
      x: RPG.Engine.Formulas.clamp(x, 62, this.width - 62),
      y: RPG.Engine.Formulas.clamp(y, 76, this.height - 54)
    };
  };

  OverworldEngine.prototype.clearMoveTarget = function () {
    this.player.moveTarget = null;
  };

  OverworldEngine.prototype.getPackByPoint = function (x, y) {
    for (var i = 0; i < this.packs.length; i++) {
      var pk = this.packs[i];
      if (pk.defeated) continue;
      var dx = x - pk.x;
      var dy = y - pk.y;
      if (dx * dx + dy * dy <= 34 * 34) return pk;
    }
    return null;
  };

  OverworldEngine.prototype.getLandmarkByPoint = function (x, y) {
    for (var i = 0; i < this.landmarks.length; i++) {
      var lm = this.landmarks[i];
      var dx = x - lm.x;
      var dy = y - lm.y;
      if (dx * dx + dy * dy <= 38 * 38) return lm;
    }
    return null;
  };

  OverworldEngine.prototype.getNearbyLandmark = function () {
    for (var i = 0; i < this.landmarks.length; i++) {
      var lm = this.landmarks[i];
      var dx = this.player.x - lm.x;
      var dy = this.player.y - lm.y;
      if (dx * dx + dy * dy <= lm.radius * lm.radius) {
        return lm;
      }
    }
    return null;
  };

  OverworldEngine.prototype.interact = function (explicitLandmark) {
    var lm = explicitLandmark || this.getNearbyLandmark();
    if (!lm) return null;

    if (lm.kind === "rest") {
      RPG.Engine.Party.restParty(this.partyState);
      this._addLog("Rested by the Campfire. Entire party's HP & MP restored!", "heal");
      this.pushToast(lm.x, lm.y - 26, "HP & MP RESTORED!", "#4ade80");
      return { type: "rest", landmark: lm };
    }

    if (lm.kind === "lore") {
      var prog = RPG.Engine.Party.getRecruitProgress(this.partyState);
      var msg =
        "Waystone Inscription: " +
        prog.recruited + "/" + prog.total +
        " Wandering Heroes recruited. Weaken rivals in battle and press [5] Recruit!";
      this._addLog(msg, "recruit");
      this.pushToast(lm.x, lm.y - 28, "Recruited: " + prog.recruited + "/" + prog.total + " Heroes", "#fde047");
      return { type: "lore", landmark: lm };
    }

    return null;
  };

  OverworldEngine.prototype.markPackDefeated = function (packId) {
    for (var i = 0; i < this.packs.length; i++) {
      if (this.packs[i].id === packId) {
        this.packs[i].defeated = true;
        this.packs[i].alerted = false;
        this._addLog("Cleared " + this.packs[i].label + " in the Whispering Clearing!", "victory");
        break;
      }
    }
    this.player.moveTarget = null;
    this.graceTimer = 1.2;
  };

  OverworldEngine.prototype.respawnAllPacks = function () {
    this.packs = this._createInitialPacks();
    this.graceTimer = 1.0;
    this._addLog("Fresh monster patrols emerged across the clearing.", "round");
    this.pushToast(this.player.x, this.player.y - 28, "Clearing Respawned", "#38bdf8");
  };

  OverworldEngine.prototype.resetPlayerToCampfire = function () {
    RPG.Engine.Party.restParty(this.partyState);
    this.player.x = 224;
    this.player.y = 266;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.moveTarget = null;
    this._seedTrail();
    this.graceTimer = 1.5;
    this._addLog("Awoke safely by the Campfire with full HP & MP.", "heal");
  };

  OverworldEngine.prototype.getFollowerPositions = function () {
    var activeIds = this.partyState.activeIds || [];
    var followers = [];
    for (var i = 1; i < activeIds.length; i++) {
      var idx = Math.min(this.trail.length - 1, i * 13);
      var pt = this.trail[idx] || { x: this.player.x, y: this.player.y };
      followers.push({
        heroId: activeIds[i],
        x: pt.x,
        y: pt.y
      });
    }
    return followers;
  };

  OverworldEngine.prototype._collidesObstacle = function (x, y) {
    var r = this.player.radius;
    if (x < 60 || x > this.width - 60 || y < 74 || y > this.height - 50) {
      return true;
    }
    for (var i = 0; i < this.obstacles.length; i++) {
      var ob = this.obstacles[i];
      var dx = (x - ob.x) / (ob.rx + r);
      var dy = (y - ob.y) / (ob.ry + r);
      if (dx * dx + dy * dy < 1) {
        return true;
      }
    }
    return false;
  };

  OverworldEngine.prototype.update = function (dt, inputKeys) {
    this.time += dt;
    if (this.graceTimer > 0) {
      this.graceTimer = Math.max(0, this.graceTimer - dt);
    }

    // Update floating toasts
    this.toasts = this.toasts.filter(function (t) {
      t.age += dt;
      t.y -= dt * 22;
      return t.age < t.duration;
    });

    var dx = 0;
    var dy = 0;
    if (inputKeys) {
      if (inputKeys.left) dx -= 1;
      if (inputKeys.right) dx += 1;
      if (inputKeys.up) dy -= 1;
      if (inputKeys.down) dy += 1;
    }

    if (dx !== 0 || dy !== 0) {
      // Manual keyboard overrides click-to-walk target
      this.player.moveTarget = null;
      var len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    } else if (this.player.moveTarget) {
      var tx = this.player.moveTarget.x - this.player.x;
      var ty = this.player.moveTarget.y - this.player.y;
      var dist = Math.hypot(tx, ty);
      if (dist <= 6) {
        this.player.moveTarget = null;
      } else {
        dx = tx / dist;
        dy = ty / dist;
      }
    }

    this.player.vx = dx * this.player.speed;
    this.player.vy = dy * this.player.speed;

    var moved = false;
    if (dx !== 0 || dy !== 0) {
      var nextX = this.player.x + this.player.vx * dt;
      var nextY = this.player.y + this.player.vy * dt;

      if (!this._collidesObstacle(nextX, this.player.y)) {
        this.player.x = nextX;
        moved = true;
      }
      if (!this._collidesObstacle(this.player.x, nextY)) {
        this.player.y = nextY;
        moved = true;
      }

      if (Math.abs(dx) >= Math.abs(dy)) {
        this.player.facing = dx < 0 ? "left" : "right";
      } else {
        this.player.facing = dy < 0 ? "up" : "down";
      }

      if (moved) {
        this.player.walkCycle += dt * 9.5;
        var head = this.trail[0];
        if (!head || Math.hypot(this.player.x - head.x, this.player.y - head.y) >= 2.2) {
          this.trail.unshift({ x: this.player.x, y: this.player.y });
          if (this.trail.length > 64) this.trail.pop();
        }
      } else {
        // Blocked while click-walking
        this.player.moveTarget = null;
      }
    }

    // Update roaming encounter packs & check collision triggers
    var triggeredPack = null;
    for (var i = 0; i < this.packs.length; i++) {
      var pk = this.packs[i];
      if (pk.defeated) continue;

      var pdx = this.player.x - pk.x;
      var pdy = this.player.y - pk.y;
      var pDist = Math.hypot(pdx, pdy);

      if (this.graceTimer <= 0 && pDist <= pk.triggerRadius + this.player.radius * 0.65) {
        triggeredPack = pk;
        pk.alerted = true;
        break;
      }

      if (this.graceTimer <= 0 && pDist <= pk.aggroRadius) {
        pk.alerted = true;
        // Gently stalk toward player while staying near home territory
        var nx = pk.x + (pdx / Math.max(1, pDist)) * pk.chaseSpeed * dt;
        var ny = pk.y + (pdy / Math.max(1, pDist)) * pk.chaseSpeed * dt;
        if (Math.hypot(nx - pk.homeX, ny - pk.homeY) < 95) {
          pk.x = nx;
          pk.y = ny;
        }
      } else {
        pk.alerted = false;
        var targetX = pk.homeX + Math.cos(this.time * pk.patrolSpeed + pk.phase) * pk.patrolRx;
        var targetY = pk.homeY + Math.sin(this.time * pk.patrolSpeed * 1.3 + pk.phase) * pk.patrolRy;
        pk.x += (targetX - pk.x) * Math.min(1, dt * 2.5);
        pk.y += (targetY - pk.y) * Math.min(1, dt * 2.5);
      }
    }

    return { triggeredPack: triggeredPack };
  };

  RPG.Engine.OverworldEngine = OverworldEngine;
})((window.RPG = window.RPG || {}));
