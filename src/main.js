(function (RPG) {
  function GameApp() {
    this.partyState = RPG.Engine.Party.createInitialPartyState();
    this.currentEncounterId = RPG.Data.ENCOUNTERS[0].id;
    this.activeBattleMeta = null;

    this.mode = "world"; // "world" (Overworld + Instances) | "battle" (Manual Combat)
    this.renderMode = "diorama"; // "diorama" (SNES World / 2.5D Diorama Battle) | "debug" (Clean Flat Grid)

    this.world = new RPG.Engine.TileWorldEngine(this.partyState);
    this.engine = null;
    this.isAnimating = false;
    this._lastFrame = 0;
    this._timeouts = [];

    // JRPG encounter transition state
    this.transitioning = false;
    this.transitionTimer = 0;
    this.transitionDuration = 0.44;
    this.pendingBattleEvent = null;

    // Strict 4-directional held input keys
    this.keys = { up: false, down: false, left: false, right: false };

    var canvas = document.getElementById("battle-canvas");
    this.canvas = canvas;
    this.battleRenderer = new RPG.Render.BattleCanvasRenderer(canvas);
    this.worldRenderer = new RPG.Render.TileWorldCanvasRenderer(canvas);
    this.renderer = this.battleRenderer;

    this.ui = new RPG.UI.BattleUI(this);

    this._bindCanvasInput(canvas);
    this._bindWorldKeys();
    this.ui.renderAll();
    this._startLoop();
  }

  GameApp.prototype.toggleRenderMode = function () {
    this.renderMode = this.renderMode === "diorama" ? "debug" : "diorama";
    this.battleRenderer.setRenderMode(this.renderMode);
    this.worldRenderer.setRenderMode(this.renderMode);
    this.ui.renderAll();
  };

  GameApp.prototype._bindWorldKeys = function () {
    var self = this;
    function setKey(e, isDown) {
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") self.keys.up = isDown;
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") self.keys.down = isDown;
      else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") self.keys.left = isDown;
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") self.keys.right = isDown;
    }
    window.addEventListener("keydown", function (e) {
      if (self.mode === "world" && !self.ui.isAnyModalOpen() &&
          ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.key) !== -1) {
        e.preventDefault();
      }
      setKey(e, true);
    });
    window.addEventListener("keyup", function (e) {
      setKey(e, false);
    });
    window.addEventListener("blur", function () {
      self.keys.up = false;
      self.keys.down = false;
      self.keys.left = false;
      self.keys.right = false;
    });
  };

  GameApp.prototype._bindCanvasInput = function (canvas) {
    var self = this;

    canvas.addEventListener("pointerdown", function (e) {
      if (self.ui.isAnyModalOpen()) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      if (e.pointerType === "touch") {
        e.preventDefault();
      }

      var rect = canvas.getBoundingClientRect();
      var scaleX = canvas.width / rect.width;
      var scaleY = canvas.height / rect.height;
      var cx = (e.clientX - rect.left) * scaleX;
      var cy = (e.clientY - rect.top) * scaleY;

      if (self.mode === "world") {
        if (self.transitioning) return;
        if (self.world.activeDialog) {
          self.world.clearDialog();
          self.ui.renderAll();
          return;
        }
        var tile = self.worldRenderer.getTileAtPoint(cx, cy, self.world);
        if (tile) {
          self.world.setTileWalkTarget(tile.tx, tile.ty);
          self.ui.renderAll();
        }
        return;
      }

      var unitId = self.battleRenderer.getUnitAtPoint(cx, cy);
      if (unitId) {
        self.ui.handleUnitClick(unitId);
      }
    });

    canvas.addEventListener("mousemove", function (e) {
      var rect = canvas.getBoundingClientRect();
      var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      var ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      self.battleRenderer.setPointerNormalized(nx, ny);

      var scaleX = canvas.width / rect.width;
      var scaleY = canvas.height / rect.height;
      var cx = (e.clientX - rect.left) * scaleX;
      var cy = (e.clientY - rect.top) * scaleY;

      if (self.mode === "world") {
        canvas.style.cursor = "pointer";
      } else {
        var unitId = self.battleRenderer.getUnitAtPoint(cx, cy);
        canvas.style.cursor = unitId ? "pointer" : "default";
      }
    });

    canvas.addEventListener("mouseleave", function () {
      self.battleRenderer.setPointerNormalized(0, 0);
    });
  };

  GameApp.prototype._clearTimeouts = function () {
    this._timeouts.forEach(function (id) { clearTimeout(id); });
    this._timeouts = [];
  };

  GameApp.prototype._later = function (fn, ms) {
    var self = this;
    var id = setTimeout(function () {
      self._timeouts = self._timeouts.filter(function (t) { return t !== id; });
      fn();
    }, ms);
    this._timeouts.push(id);
  };

  GameApp.prototype.triggerWorldBattle = function (battleEvent) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.transitionTimer = 0;
    this.pendingBattleEvent = battleEvent;
    this.world.autoPath = [];
    this.ui.renderAll();
  };

  GameApp.prototype.returnToWorld = function (wasVictory) {
    this._clearTimeouts();
    this.isAnimating = false;
    this.transitioning = false;
    this.transitionTimer = 0;
    this.pendingBattleEvent = null;

    if (wasVictory && this.activeBattleMeta && this.activeBattleMeta.monsterId) {
      this.world.markMonsterDefeated(this.activeBattleMeta.monsterId);
    }
    this.activeBattleMeta = null;
    this.mode = "world";
    this.world.safeSteps = 4;
    this.ui.renderAll();
  };

  GameApp.prototype.fleeBattle = function () {
    if (this.mode !== "battle" || !this.engine) return false;
    var check = this.engine.canFlee();
    if (!check.allowed) {
      this.engine._addLog(check.reason || "Cannot flee from this battle!", "ko");
      this.ui.renderAll();
      return false;
    }
    this.engine._syncBackToParty();
    this.world._addLog("Fled safely from battle.", "status");
    this.ui.setCombatBarPinned(false);
    this.returnToWorld(false);
    return true;
  };

  GameApp.prototype.startEncounter = function (encounterId, healBeforeStart, battleMeta) {
    this._clearTimeouts();
    this.isAnimating = false;
    this.transitioning = false;
    this.transitionTimer = 0;
    this.pendingBattleEvent = null;
    this.mode = "battle";
    this.currentEncounterId = encounterId;
    this.activeBattleMeta = battleMeta || null;

    var encounter = RPG.Data.ENCOUNTERS[0];
    for (var i = 0; i < RPG.Data.ENCOUNTERS.length; i++) {
      if (RPG.Data.ENCOUNTERS[i].id === encounterId) {
        encounter = RPG.Data.ENCOUNTERS[i];
        break;
      }
    }

    if (healBeforeStart) {
      RPG.Engine.Party.restParty(this.partyState);
    }

    this.battleRenderer.resetEffects();
    this.engine = new RPG.Engine.BattleEngine(this.partyState, encounter);
    this.ui.setCombatBarPinned(false);
    this.ui.resetForTurn();
    this._checkAutoTurn();
  };

  GameApp.prototype.submitPlayerAction = function (action) {
    if (this.mode !== "battle" || this.isAnimating || !this.engine || this.engine.phase !== "player_input") return;
    this._runTurn(action);
  };

  GameApp.prototype._checkAutoTurn = function () {
    var self = this;
    if (!this.engine || this.engine.phase === "victory" || this.engine.phase === "defeat") {
      this.isAnimating = false;
      this.ui.renderAll();
      return;
    }

    if (this.engine.phase === "enemy_turn" || this.engine.isActiveUnitStunned()) {
      this.isAnimating = true;
      this.ui.renderAll();
      this._later(function () {
        self._runTurn(null);
      }, 460);
    } else {
      this.isAnimating = false;
      this.ui.resetForTurn();
    }
  };

  GameApp.prototype._runTurn = function (action) {
    var self = this;
    this.isAnimating = true;
    var events = this.engine.executeTurn(action);

    var delay = 0;
    events.forEach(function (ev) {
      var stepDelay = 0;
      if (ev.type === "announce") stepDelay = 120;
      else if (ev.type === "lunge") stepDelay = 130;
      else if (ev.type === "vfx") stepDelay = 190;
      else if (ev.type === "damage" || ev.type === "float_text") stepDelay = 150;
      else if (ev.type === "ko") stepDelay = 200;

      self._later(function () {
        self.battleRenderer.triggerEvent(ev, self.engine);
        self.ui.renderAll();
      }, delay);

      delay += stepDelay;
    });

    this._later(function () {
      if (self.engine.phase !== "victory" && self.engine.phase !== "defeat") {
        self.engine.advanceTurn();
      }
      self._checkAutoTurn();
    }, Math.max(520, delay + 260));
  };

  GameApp.prototype._startLoop = function () {
    var self = this;
    function frame(ts) {
      if (!self._lastFrame) self._lastFrame = ts;
      var dt = Math.min(0.05, (ts - self._lastFrame) / 1000);
      self._lastFrame = ts;

      if (self.mode === "world") {
        self.worldRenderer.update(dt);
        if (self.transitioning) {
          self.transitionTimer += dt;
          var progress = Math.min(1, self.transitionTimer / self.transitionDuration);
          self.worldRenderer.render(self.world, progress);
          if (self.transitionTimer >= self.transitionDuration && self.pendingBattleEvent) {
            var ev = self.pendingBattleEvent;
            self.startEncounter(ev.encounterId, false, ev);
          }
        } else {
          var modalOpen = self.ui.isAnyModalOpen();
          var prevTileKey = self.world.getLeader().tx + "," + self.world.getLeader().ty + ":" + self.world.areaType + ":" + self.world.currentInstanceId;
          var worldEvent = self.world.update(dt, modalOpen ? null : self.keys);
          self.worldRenderer.render(self.world, 0);

          var nextTileKey = self.world.getLeader().tx + "," + self.world.getLeader().ty + ":" + self.world.areaType + ":" + self.world.currentInstanceId;
          if (worldEvent && worldEvent.type === "battle") {
            self.triggerWorldBattle(worldEvent);
          } else if (worldEvent || prevTileKey !== nextTileKey) {
            self.ui.renderAll();
          }
        }
      } else if (self.engine) {
        self.battleRenderer.update(dt);
        self.battleRenderer.render(self.engine);
      }

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };

  window.addEventListener("DOMContentLoaded", function () {
    RPG.app = new GameApp();
  });
})((window.RPG = window.RPG || {}));
