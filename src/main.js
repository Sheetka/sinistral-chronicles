(function (RPG) {
  function GameApp() {
    this.partyState = RPG.Engine.Party.createInitialPartyState();
    this.currentEncounterId = RPG.Data.ENCOUNTERS[0].id;
    this.activePackId = null;

    this.mode = "overworld"; // "overworld" | "battle"
    this.renderMode = "diorama"; // "diorama" | "debug"

    this.engine = null;
    this.overworld = new RPG.Engine.OverworldEngine(this.partyState);
    this.isAnimating = false;
    this._lastFrame = 0;
    this._timeouts = [];

    // Battle transition state when stepping into an overworld encounter
    this.transitioning = false;
    this.transitionTimer = 0;
    this.transitionDuration = 0.45;
    this.pendingPack = null;

    // Held movement keys for overworld clearing
    this.keys = { up: false, down: false, left: false, right: false };

    var canvas = document.getElementById("battle-canvas");
    this.canvas = canvas;
    this.battleRenderer = new RPG.Render.BattleCanvasRenderer(canvas);
    this.overworldRenderer = new RPG.Render.OverworldCanvasRenderer(canvas);
    // Keep alias for compatibility
    this.renderer = this.battleRenderer;

    this.ui = new RPG.UI.BattleUI(this);

    this._bindCanvasInput(canvas);
    this._bindOverworldKeys();
    this.enterOverworld();
    this._startLoop();
  }

  GameApp.prototype.toggleRenderMode = function () {
    this.renderMode = this.renderMode === "diorama" ? "debug" : "diorama";
    this.battleRenderer.setRenderMode(this.renderMode);
    this.overworldRenderer.setRenderMode(this.renderMode);
    this.ui.renderAll();
  };

  GameApp.prototype._bindOverworldKeys = function () {
    var self = this;
    function setKey(e, isDown) {
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") self.keys.up = isDown;
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") self.keys.down = isDown;
      else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") self.keys.left = isDown;
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") self.keys.right = isDown;
    }
    window.addEventListener("keydown", function (e) {
      if (self.mode === "overworld" && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.key) !== -1) {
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

    canvas.addEventListener("click", function (e) {
      var rect = canvas.getBoundingClientRect();
      var scaleX = canvas.width / rect.width;
      var scaleY = canvas.height / rect.height;
      var cx = (e.clientX - rect.left) * scaleX;
      var cy = (e.clientY - rect.top) * scaleY;

      if (self.mode === "overworld") {
        if (self.transitioning) return;
        var clickedPack = self.overworld.getPackByPoint(cx, cy);
        if (clickedPack) {
          self.overworld.setMoveTarget(clickedPack.x, clickedPack.y);
          return;
        }
        var clickedLm = self.overworld.getLandmarkByPoint(cx, cy);
        if (clickedLm) {
          var dist = Math.hypot(self.overworld.player.x - clickedLm.x, self.overworld.player.y - clickedLm.y);
          if (dist <= clickedLm.radius + 18) {
            self.overworld.interact(clickedLm);
            self.ui.renderAll();
          } else {
            self.overworld.setMoveTarget(clickedLm.x + 28, clickedLm.y);
          }
          return;
        }
        self.overworld.setMoveTarget(cx, cy);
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
      self.overworldRenderer.setPointerNormalized(nx, ny);

      var scaleX = canvas.width / rect.width;
      var scaleY = canvas.height / rect.height;
      var cx = (e.clientX - rect.left) * scaleX;
      var cy = (e.clientY - rect.top) * scaleY;

      if (self.mode === "overworld") {
        var hoverable = self.overworld.getPackByPoint(cx, cy) || self.overworld.getLandmarkByPoint(cx, cy);
        canvas.style.cursor = hoverable ? "pointer" : "crosshair";
      } else {
        var unitId = self.battleRenderer.getUnitAtPoint(cx, cy);
        canvas.style.cursor = unitId ? "pointer" : "default";
      }
    });

    canvas.addEventListener("mouseleave", function () {
      self.battleRenderer.setPointerNormalized(0, 0);
      self.overworldRenderer.setPointerNormalized(0, 0);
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

  GameApp.prototype.enterOverworld = function () {
    this._clearTimeouts();
    this.isAnimating = false;
    this.transitioning = false;
    this.transitionTimer = 0;
    this.pendingPack = null;
    this.mode = "overworld";
    this.overworld.clearMoveTarget();
    this.overworld.graceTimer = 1.25;
    this.ui.renderAll();
  };

  GameApp.prototype.triggerOverworldEncounter = function (pack) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.transitionTimer = 0;
    this.pendingPack = pack;
    this.overworld.clearMoveTarget();
    this.overworld._addLog("Engaging " + pack.label + "!", "weak");
    this.ui.renderAll();
  };

  GameApp.prototype.startEncounter = function (encounterId, healBeforeStart, packId) {
    this._clearTimeouts();
    this.isAnimating = false;
    this.transitioning = false;
    this.transitionTimer = 0;
    this.pendingPack = null;
    this.mode = "battle";
    this.currentEncounterId = encounterId;
    this.activePackId = packId || null;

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
      if (this.engine && this.engine.phase === "victory" && this.activePackId) {
        this.overworld.markPackDefeated(this.activePackId);
      }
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

      if (self.mode === "overworld") {
        self.overworldRenderer.update(dt);
        if (self.transitioning) {
          self.transitionTimer += dt;
          var progress = Math.min(1, self.transitionTimer / self.transitionDuration);
          self.overworldRenderer.render(self.overworld, progress);
          if (self.transitionTimer >= self.transitionDuration && self.pendingPack) {
            var pack = self.pendingPack;
            self.startEncounter(pack.encounterId, false, pack.id);
          }
        } else {
          var modalOpen = !document.getElementById("party-modal").classList.contains("hidden");
          var res = self.overworld.update(dt, modalOpen ? null : self.keys);
          self.overworldRenderer.render(self.overworld, 0);
          if (res && res.triggeredPack) {
            self.triggerOverworldEncounter(res.triggeredPack);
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
