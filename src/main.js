(function (RPG) {
  function GameApp() {
    this.partyState = RPG.Engine.Party.createInitialPartyState();
    this.currentEncounterId = RPG.Data.ENCOUNTERS[0].id;
    this.engine = null;
    this.isAnimating = false;
    this._lastFrame = 0;
    this._timeouts = [];

    var canvas = document.getElementById("battle-canvas");
    this.renderer = new RPG.Render.BattleCanvasRenderer(canvas);
    this.ui = new RPG.UI.BattleUI(this);

    this._bindCanvasInput(canvas);
    this.startEncounter(this.currentEncounterId, true);
    this._startLoop();
  }

  GameApp.prototype._bindCanvasInput = function (canvas) {
    var self = this;
    canvas.addEventListener("click", function (e) {
      var rect = canvas.getBoundingClientRect();
      var scaleX = canvas.width / rect.width;
      var scaleY = canvas.height / rect.height;
      var cx = (e.clientX - rect.left) * scaleX;
      var cy = (e.clientY - rect.top) * scaleY;
      var unitId = self.renderer.getUnitAtPoint(cx, cy);
      if (unitId) {
        self.ui.handleUnitClick(unitId);
      }
    });

    canvas.addEventListener("mousemove", function (e) {
      var rect = canvas.getBoundingClientRect();
      var scaleX = canvas.width / rect.width;
      var scaleY = canvas.height / rect.height;
      var cx = (e.clientX - rect.left) * scaleX;
      var cy = (e.clientY - rect.top) * scaleY;
      var unitId = self.renderer.getUnitAtPoint(cx, cy);
      canvas.style.cursor = unitId ? "pointer" : "default";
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

  GameApp.prototype.startEncounter = function (encounterId, healBeforeStart) {
    this._clearTimeouts();
    this.isAnimating = false;
    this.currentEncounterId = encounterId;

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

    this.renderer.resetEffects();
    this.engine = new RPG.Engine.BattleEngine(this.partyState, encounter);
    this.ui.resetForTurn();
    this._checkAutoTurn();
  };

  GameApp.prototype.submitPlayerAction = function (action) {
    if (this.isAnimating || !this.engine || this.engine.phase !== "player_input") return;
    this._runTurn(action);
  };

  GameApp.prototype._checkAutoTurn = function () {
    var self = this;
    if (!this.engine || this.engine.phase === "victory" || this.engine.phase === "defeat") {
      this.isAnimating = false;
      this.ui.renderAll();
      return;
    }

    // Auto-resolve stunned heroes or enemy turns with clean pacing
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

    // Play presentation events sequentially for crisp readability
    var delay = 0;
    events.forEach(function (ev) {
      var stepDelay = 0;
      if (ev.type === "announce") stepDelay = 120;
      else if (ev.type === "lunge") stepDelay = 130;
      else if (ev.type === "vfx") stepDelay = 180;
      else if (ev.type === "damage" || ev.type === "float_text") stepDelay = 140;
      else if (ev.type === "ko") stepDelay = 200;

      self._later(function () {
        self.renderer.triggerEvent(ev, self.engine);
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

      if (self.engine) {
        self.renderer.update(dt);
        self.renderer.render(self.engine);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };

  window.addEventListener("DOMContentLoaded", function () {
    RPG.app = new GameApp();
  });
})((window.RPG = window.RPG || {}));
