(function (RPG) {
  function GameApp() {
    this.partyState = RPG.Engine.Party.createInitialPartyState();
    this.currentEncounterId = RPG.Data.ENCOUNTERS[0].id;
    this.activeBattleMeta = null;

    // E10a — durable game-level meta, stored in the save envelope beside party/world
    // (never inside the party: E3's run state has to survive a party swap).
    // mode: "campaign" | "endgame"; campaignParty: drawer holding the campaign party while in endgame.
    this.gameMeta = { mode: "campaign", campaignParty: null };

    this.mode = "world"; // "world" (Overworld + Instances) | "battle" (Manual Combat)
    this.renderMode = "diorama"; // "diorama" (SNES World / 2.5D Diorama Battle) | "debug" (Clean Flat Grid)

    this.world = new RPG.Engine.TileWorldEngine(this.partyState);
    this.engine = null;
    this.persistenceResolved = false; // true once the boot save decision (continue/new/none) is done
    this._lastAreaKey = "";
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
    this._bindAudioUnlock();
    this.ui.renderAll();
    this._startLoop();
    this._initPersistence();
  }

  GameApp.prototype.toggleRenderMode = function () {
    this.renderMode = this.renderMode === "diorama" ? "debug" : "diorama";
    this.battleRenderer.setRenderMode(this.renderMode);
    this.worldRenderer.setRenderMode(this.renderMode);
    this.ui.renderAll();
  };

  // --- Game mode (E10a, dev-only switch) --------------------------------------
  // Dev convenience: it feels like playing two games in parallel because BOTH
  // parties live in the same save (campaign party in gameMeta.campaignParty,
  // endgame party in party). The shipping design is one active mode; then the
  // drawer is simply never written again. E3's run state reuses this exact
  // snapshot -> swap -> restore pattern for the north-edge gate.
  GameApp.prototype.getGameMode = function () {
    return (this.gameMeta && this.gameMeta.mode) || "campaign";
  };

  // campaign -> endgame: drawer the campaign party, start a fresh party with one
  // randomly created avatar as an unlocked Character 1.
  // endgame -> campaign: put the campaign party back exactly as it was (Kael in front, locked).
  GameApp.prototype.setGameMode = function (mode) {
    if (mode !== "endgame" && mode !== "campaign") return false;
    if (this.mode === "battle") return false; // never swap the party mid-battle
    if (this.getGameMode() === mode) return false;

    var meta = this.gameMeta || (this.gameMeta = { mode: "campaign", campaignParty: null });
    if (mode === "endgame") {
      var drawer = RPG.Engine.Party.serialize(this.partyState);
      var fresh = RPG.Engine.Party.createEndgameParty();
      if (!fresh) return false;
      meta.campaignParty = drawer;
      this.partyState = fresh;
    } else {
      var restored = meta.campaignParty ? RPG.Engine.Party.rehydrate(meta.campaignParty) : null;
      this.partyState = restored || RPG.Engine.Party.createInitialPartyState();
      meta.campaignParty = null;
    }

    meta.mode = mode;
    this.world.partyState = this.partyState; // worldEngine holds a reference to the live party
    this.ui.renderAll();
    this._autosave("mode");
    return true;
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

  // E1: browsers only start audio after a real user gesture. Capture-phase listeners on
  // document catch the first tap / key press anywhere (canvas or HUD) without touching the
  // existing per-button handlers. Button presses also get the generic UI tick sound.
  GameApp.prototype._bindAudioUnlock = function () {
    var sfx = RPG.Engine.Sfx;
    if (!sfx) return;
    var onGesture = function (e) {
      sfx.unlock();
      if (e && e.type === "pointerdown" && e.target && e.target.closest) {
        if (e.target.closest("button")) sfx.play("ui_click");
      }
    };
    document.addEventListener("pointerdown", onGesture, true);
    document.addEventListener("keydown", onGesture, true);
  };

  GameApp.prototype._bindCanvasInput = function (canvas) {
    var self = this;

    // Long-press on phones would otherwise pop the browser context menu mid-tap.
    canvas.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });

    // Tap-vs-drag guard: a touch becomes a walk / unit-select command only when it is
    // RELEASED as a tap (small movement, short duration). Swipes and drags are ignored so a
    // finger sliding across the canvas never moves the party.
    var TAP_MAX_MOVE_PX = 12;
    var TAP_MAX_MS = 400;
    var pendingTap = null;

    canvas.addEventListener("pointerdown", function (e) {
      if (self.ui.isAnyModalOpen()) return;
      if (e.isPrimary === false) return; // ignore secondary fingers
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      pendingTap = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        t: Date.now(),
        isTouch: e.pointerType === "touch" || e.pointerType === "pen"
      };
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!pendingTap || e.pointerId !== pendingTap.id) return;
      var dx = e.clientX - pendingTap.x;
      var dy = e.clientY - pendingTap.y;
      if (dx * dx + dy * dy > TAP_MAX_MOVE_PX * TAP_MAX_MOVE_PX) {
        pendingTap = null; // became a drag / scroll gesture -> never a command
      }
    });

    canvas.addEventListener("pointercancel", function (e) {
      if (pendingTap && e.pointerId === pendingTap.id) pendingTap = null;
    });

    canvas.addEventListener("pointerup", function (e) {
      if (!pendingTap || e.pointerId !== pendingTap.id) return;
      var tap = pendingTap;
      pendingTap = null;
      if (Date.now() - tap.t > TAP_MAX_MS) return;
      var upDx = e.clientX - tap.x;
      var upDy = e.clientY - tap.y;
      if (upDx * upDx + upDy * upDy > TAP_MAX_MOVE_PX * TAP_MAX_MOVE_PX) return;

      var isTouch = tap.isTouch;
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
      if (!unitId && isTouch) {
        // Fat-finger assist: a fingertip covers ~40 CSS px, so probe a ring around the tap.
        unitId = self._probeUnitNearPoint(cx, cy);
      }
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

  // Nearest battle unit within a forgiving radius (canvas pixels) around a touch point.
  GameApp.prototype._probeUnitNearPoint = function (cx, cy, radius) {
    var rects = (this.battleRenderer && this.battleRenderer._lastUnitRects) || {};
    var maxDist = radius || 70;
    var bestId = null;
    var bestDist = Infinity;
    Object.keys(rects).forEach(function (id) {
      var r = rects[id];
      var nearX = Math.max(r.x, Math.min(cx, r.x + r.w));
      var nearY = Math.max(r.y, Math.min(cy, r.y + r.h));
      var dx = nearX - cx;
      var dy = nearY - cy;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= maxDist && dist < bestDist) {
        bestDist = dist;
        bestId = id;
      }
    });
    return bestId;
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
    this._autosave("battle_end");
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

    if (this.engine.phase === "enemy_turn" || this.engine.phase === "companion_turn" || this.engine.isActiveUnitStunned()) {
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
        if (RPG.Engine.Sfx) RPG.Engine.Sfx.battleEvent(ev);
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

  // --- Save persistence (Task A) ---------------------------------------------
  GameApp.prototype._snapshot = function () {
    return {
      party: RPG.Engine.Party.serialize(this.partyState),
      world: this.world.serialize(),
      meta: this.gameMeta
    };
  };

  GameApp.prototype._areaKey = function () {
    return this.world.areaType + ":" + (this.world.currentInstanceId || "");
  };

  // Silent autosave. Never runs before the boot decision is made and never mid-battle.
  GameApp.prototype._autosave = function (reason) {
    if (!this.persistenceResolved || this.mode !== "world") return Promise.resolve(null);
    this._lastAreaKey = this._areaKey();
    return RPG.Engine.SaveManager.save(this._snapshot()).then(function (res) {
      return res;
    }, function () { return null; });
  };

  // Applies a compatible save envelope onto the live app (party + world).
  GameApp.prototype._applySave = function (envelope) {
    var party = RPG.Engine.Party.rehydrate(envelope.party);
    if (party) this.partyState = party;
    this.world.partyState = this.partyState;
    this.world.restore(envelope.world);
    // E10a — game-level meta (mode + campaign drawer); a save without it is a campaign save.
    var meta = envelope.meta && typeof envelope.meta === "object" ? envelope.meta : null;
    this.gameMeta = {
      mode: meta && meta.mode === "endgame" ? "endgame" : "campaign",
      campaignParty: (meta && meta.campaignParty && typeof meta.campaignParty === "object") ? meta.campaignParty : null
    };
    this.mode = "world";
    this._lastAreaKey = this._areaKey();
    this.ui.renderAll();
  };

  GameApp.prototype._initPersistence = function () {
    var self = this;
    var saves = RPG.Engine.SaveManager;

    // Autosave when the tab/app is hidden or closed (the reliable mobile moment before the page is killed).
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") self._autosave("visibility");
    });
    window.addEventListener("pagehide", function () { self._autosave("pagehide"); });
    window.addEventListener("beforeunload", function () { self._autosave("beforeunload"); });

    saves.peek().then(function (info) {
      if (!info.exists) {
        self.persistenceResolved = true;
        self._lastAreaKey = self._areaKey();
        return null;
      }

      if (!info.compatible) {
        var finishReset = function () {
          self.persistenceResolved = true;
          self._lastAreaKey = self._areaKey();
          self.ui.showBootNotice("A new version (" + RPG.VERSION.tag + ") was released — your progress has been reset.");
        };
        if (saves.STALE_SAVE_POLICY === "delete") return saves.clear().then(finishReset, finishReset);
        return finishReset();
      }

      self.ui.showBootPrompt(info.envelope, function (choice) {
        if (choice === "continue") {
          return saves.load().then(function (res) {
            if (res.ok) self._applySave(res.envelope);
            self.persistenceResolved = true;
            self._lastAreaKey = self._areaKey();
            self.ui.hideBootOverlay();
            self.ui.renderAll();
            return res;
          });
        }
        return saves.clear().then(function () {
          self.persistenceResolved = true;
          self._lastAreaKey = self._areaKey();
          self.ui.hideBootOverlay();
          return { ok: true };
        });
      });
      return null;
    }, function () {
      // Never let a storage glitch freeze the boot: fall through to a fresh game.
      self.persistenceResolved = true;
      self._lastAreaKey = self._areaKey();
    });
  };

  GameApp.prototype._startLoop = function () {
    var self = this;
    function frame(ts) {
      if (!self._lastFrame) self._lastFrame = ts;
      var dt = Math.min(0.05, (ts - self._lastFrame) / 1000);
      self._lastFrame = ts;

      if (self.mode === "world" && !self.persistenceResolved) {
        // Boot save decision pending (Continue / New Game): keep rendering, freeze simulation.
        self.worldRenderer.render(self.world, 0);
        requestAnimationFrame(frame);
        return;
      }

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

          var areaKey = self._areaKey();
          if (areaKey !== self._lastAreaKey) {
            self._lastAreaKey = areaKey;
            self._autosave("area_change");
          }

          var nextTileKey = self.world.getLeader().tx + "," + self.world.getLeader().ty + ":" + self.world.areaType + ":" + self.world.currentInstanceId;
          if (worldEvent && RPG.Engine.Sfx) RPG.Engine.Sfx.worldEvent(worldEvent);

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
