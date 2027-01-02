(function (RPG) {
  function GameApp() {
    this.partyState = RPG.Engine.Party.createInitialPartyState();
    this.currentEncounterId = RPG.Data.ENCOUNTERS[0].id;
    this.activeBattleMeta = null;

    // E10a — durable game-level meta, stored in the save envelope beside party/world
    // (never inside the party: E3's run state has to survive a party swap).
    // mode: "campaign" | "endgame"; campaignParty: drawer holding the campaign party while in endgame.
    // E8 adds lifeSkills ({ [heroId]: { woodcutting|mining|fishing: { level, xp } } }) and
    // gathering (the persisted idle session, { glyph, skillId, tx, ty, instanceId, startedAt, lastTickAt }).
    // E3 layer B (D16) adds runState (the active Phenomenon run, RunState shape, or null)
    // and campaignComplete (the durable "the north rift opens" flag — Dev Tools flips it today).
    // E5 adds phenomenon (the durable run records: best score, personal bests per seed and
    // the blue treasure claims — RunState.defaultPhenomenon()).
    this.gameMeta = { mode: "campaign", campaignParty: null, lifeSkills: null, gathering: null, runState: null, campaignComplete: false, phenomenon: (RPG.Engine.RunState && RPG.Engine.RunState.defaultPhenomenon) ? RPG.Engine.RunState.defaultPhenomenon() : null, idleSync: null, factionWeight: (RPG.Engine.FactionWeight && RPG.Engine.FactionWeight.normalize) ? RPG.Engine.FactionWeight.normalize(null) : null };

    this.mode = "world"; // "world" (Overworld + Instances) | "battle" (Manual Combat)
    // E35-L4 (D130): each screen flips to 3D ONCE — there is no in-game 2D/3D render-mode
    // switch any more (the Dev Tools "Debug Flat" toy is gone). The Base renderers still
    // answer setRenderMode for the smoke test; the 3D renderers ignore it.

    this.world = new RPG.Engine.TileWorldEngine(this.partyState);
    // E8 — the world engine reads/writes this exact object for live harvests.
    this.gameMeta.lifeSkills = RPG.Data.LIFE_SKILLS.createInitial(this.partyState);
    this.world.lifeSkillsState = this.gameMeta.lifeSkills;
    // E3 layer B (D16) — the world engine reads meta.campaignComplete through this reference.
    this.world.campaignState = this.gameMeta;
    this.engine = null;
    this.persistenceResolved = false; // true once the boot save decision (continue/new/none) is done
    this._welcomeBack = null; // E32 — session-only "Welcome Back" summary (D101: never persisted)
    this._lastAreaKey = "";
    this._lastMusicKey = null; // T0128 — last area key the BGM was synced for (music sync left the rAF loop)
    this._lastModalRender = 0; // T0128 — timestamp of the last world render while a blocking modal was open
    this.isAnimating = false;
    this._lastFrame = 0;
    this._timeouts = [];

    // JRPG encounter transition state
    this.transitioning = false;
    this.transitionTimer = 0;
    this.transitionDuration = 0.44;
    this.pendingBattleEvent = null;

    // E36 (D151/D153): the achievements tick — a playtime accumulator (seconds) and the
    // throttle for the trophy check (world screen only, see the frame loop).
    this._playAcc = 0;
    this._achvClock = 0;

    // Strict 4-directional held input keys (+ T0193 sprint: Shift held = jog gait)
    this.keys = { up: false, down: false, left: false, right: false, sprint: false };

    // F0047 — limited running stamina & tiny world stamina bar
    // stamina depletes when sprinting (Shift held = jog), regenerates when idle
    this.stamina = { max: 100, current: 100, regenRate: 1.0 / 60.0, lastTick: 0 };

    var canvas = document.getElementById("battle-canvas");
    this.canvas = canvas;
    // E35-L3 (D121 / D130): the 3D diorama battle renderer drops in for the 2D one — same
    // Base contract, same 960 x 460 stage, the 2D HUD layers still drawn by the Base. T0129: the
    // base is the lightweight BattleBaseRenderer (battleCanvas.js is no longer booted); without
    // WebGL / three.js it shows one quiet notice instead of the retired 2D battle art.
    this.battleRenderer = (RPG.Render3D && RPG.Render3D.Battle3D)
      ? RPG.Render3D.Battle3D.create(canvas)
      : new RPG.Render.BattleBaseRenderer(canvas);
    // E35-L4 layer B (D121 / D130): the 3D world renderer drops in for the 2D world canvas the
    // same way — T0129: it extends the lightweight TileWorldBaseRenderer, so every caller keeps
    // the same contract; the 2D overlays (tap ring, name plates, toasts, weather, dialogue,
    // transition) still draw over the blitted 3D frame. Without WebGL / three.js it shows one
    // quiet notice instead of the retired 2D world pass.
    this.worldRenderer = (RPG.Render3D && RPG.Render3D.World3DRenderer)
      ? RPG.Render3D.World3DRenderer.create(canvas)
      : new RPG.Render.TileWorldBaseRenderer(canvas);
    this.renderer = this.battleRenderer;

    // F5 dev look presets (dev-only, session-only; user instruction 2026-12-18):
    // bookmarkable links like ?cam=westbridge&fog=off&steps=false apply on load so
    // several tabs can be refreshed together with F5. Unknown params are ignored.
    if (this.worldRenderer && typeof this.worldRenderer.applyDevQuery === "function" &&
        typeof window !== "undefined" && window.location && window.location.search) {
      this.worldRenderer.applyDevQuery(window.location.search);
    }

    // E20b: HiDPI backing store for the shared 960 x 460 stage (D48/D69). The battle
    // renderer already sized it; applying again is a no-op while the scale is unchanged.
    // When the device pixel ratio changes (other monitor / browser zoom) re-apply it and
    // drop the scale-keyed world ground atlas (D70).
    var canvasScale = RPG.Render.CanvasScale;
    if (canvasScale) {
      this._syncStageScale();
      var canvasOwner = this;
      canvasScale.watchDpr(function () {
        canvasOwner._syncStageScale();
        if (canvasOwner.worldRenderer) canvasOwner.worldRenderer._groundCache = {};
      });
      // D145: the battle frame fills the viewport — a window resize can change the
      // canvas's on-screen width, and with it the backing-store scale.
      if (typeof window !== "undefined" && window.addEventListener) {
        window.addEventListener("resize", function () { canvasOwner._syncStageScale(); });
      }
    }

    this.ui = new RPG.UI.BattleUI(this);
    // E64 (D204) — Ideological Weight faction bars (Dev Tools / Party modal integration)
    if (RPG.UI && RPG.UI.FactionUI) {
      this.factionUI = new RPG.UI.FactionUI();
      this.factionUI.init(document.getElementById("dev-cluster"));
      // E64 (D248 · D204 canon 2026-12-19): wired behind the Dev Tools toggle — hidden by
      // default, session-only (RPG.DebugFlags.showFactionBars, never saved)
      if (RPG.DebugFlags && RPG.DebugFlags.showFactionBars) this.factionUI.show();
      this._updateFactionBars();
    }
    // E28 (D52) — area-transition overlay (fade to black + location name card).
    this.transitionUI = RPG.UI.TransitionUI;

    this._bindCanvasInput(canvas);
    this._bindWorldKeys();
    this._bindAudioUnlock();
    this._bindGatherPill();
    this._bindViewMode();
    // Volume: the top-bar mute glyph + slider (src/ui/audioUI.js) — binds the Sfx settings
    // (the same volume / enabled Dev Tools -> Audio edits; sinistral.settings.v1, no save field)
    if (RPG.UI && RPG.UI.AudioUI && typeof RPG.UI.AudioUI.init === "function") RPG.UI.AudioUI.init();
    // T0111: first live BGM set — create the music player (no-op without audio).
    if (RPG.Engine.Music && typeof RPG.Engine.Music.init === "function") RPG.Engine.Music.init();
    this.ui.renderAll();
    this._startLoop();
    this._initPersistence();
  }

  // D145 ("A Wider Field"): the battle frame fills the viewport, so on a big screen
  // the shared 960 x 460 stage is SHOWN wider than 960 CSS px. Size the canvas
  // backing store to follow that on-screen width (CanvasScale.stageScale) while in
  // battle; on the world screen — or when the canvas cannot be measured — it stays
  // the shipped DPR-only scale. Called at boot, on resize / DPR change and on every
  // mode flip (startEncounter · returnToWorld · _applySave · the view-mode toggle).
  GameApp.prototype._syncStageScale = function () {
    var cs = RPG.Render.CanvasScale;
    if (!cs || !this.canvas) return 1;
    var cssW = 0;
    // D210: BOTH screens can be wider than 960 CSS px (D145's wider field; the
    // overworld shares the same frame width), so the backing store follows the
    // measured width on either one — the world frame was DPR-only and read as a
    // blurry upscale on a big screen.
    if (typeof this.canvas.getBoundingClientRect === "function") {
      var rect = this.canvas.getBoundingClientRect();
      if (rect && rect.width > 0) cssW = rect.width;
    }
    return cs.apply(this.canvas, 960, 460, undefined, cssW || undefined);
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
    // E5 — never swap the party under an active Phenomenon run (its campaign drawer is live).
    if (RPG.Engine.RunState && RPG.Engine.RunState.isRunActive(this.gameMeta)) return false;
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
    // E8 — the swapped-in party needs life-skill entries (the drawer's heroes are kept).
    meta.lifeSkills = RPG.Data.LIFE_SKILLS.normalize(meta.lifeSkills, this.partyState);
    this.world.lifeSkillsState = meta.lifeSkills;
    this.world.campaignState = this.gameMeta; // E3 layer B: the rift flag rides the meta object
    this.ui.renderAll();
    this._autosave("mode");
    return true;
  };

  // --- E10b — the Character Creator commit --------------------------------------
  // A hero forged in the Creator modal (RPG.UI.CreatorUI) joins the endgame party through
  // Party.joinCreatedHero(): it replaces Character 1 (D-E10b-1) and arrives with its
  // archetype's starter kit already in the inventory + equipped (D-E10b-2).
  // Refused mid-battle, during a Phenomenon run, and for a locked party (campaign keeps Kael).
  // The id is collision-safe against the live roster AND the drawer's campaign party, since
  // Avatar's own counter restarts on every page load.
  GameApp.prototype._takenHeroIds = function () {
    var ids = Object.keys((this.partyState && this.partyState.roster) || {});
    var drawer = this.gameMeta && this.gameMeta.campaignParty;
    if (drawer && drawer.roster) ids = ids.concat(Object.keys(drawer.roster));
    return ids;
  };

  GameApp.prototype.createEndgameHero = function (opts) {
    if (this.mode !== "world" || !this.partyState) return null;
    if (!RPG.Engine.Avatar || !RPG.Engine.Party || !RPG.Engine.Party.joinCreatedHero) return null;
    if (RPG.Engine.RunState && RPG.Engine.RunState.isRunActive(this.gameMeta)) return null;
    if (RPG.Engine.Party.isLeaderLocked(this.partyState)) return null;

    var o = {};
    if (opts) Object.keys(opts).forEach(function (k) { o[k] = opts[k]; });
    if (!o.id) o.id = RPG.Engine.Avatar.freshAvatarId(this._takenHeroIds());

    var hero = RPG.Engine.Avatar.createAvatar(o);
    if (!hero) return null;
    var joined = RPG.Engine.Party.joinCreatedHero(this.partyState, hero);
    if (!joined) return null;

    this.world.partyState = this.partyState; // worldEngine holds a reference to the live party
    if (this.world && this.world._addLog) {
      this.world._addLog(
        "Hero forged — " + hero.name + " (" + hero.role + ")" +
          (joined.newGearNames.length ? " joins with " + joined.newGearNames.join(", ") + "." : " joins the party."),
        "victory"
      );
    }
    this._checkAchievements(); // catches the Forge a Hero / Hero Maker trophies + re-renders
    this._autosave("creator");
    return joined;
  };

  // --- The Phenomenon Gate (E3 layer B, D16) -----------------------------------
  // meta.campaignComplete is the durable "the campaign is finished -> the north rift
  // opens" flag. The world engine only READS it (world.campaignState); E39's Ledger
  // flips it through _checkQuests() → setRiftOpen(true) when the closing entry closes
  // (D171), and the Dev Tools Rift switch stays for testing.
  GameApp.prototype.getRiftOpen = function () {
    return !!(this.gameMeta && this.gameMeta.campaignComplete);
  };

  GameApp.prototype.setRiftOpen = function (open) {
    var next = !!open;
    if (this.getRiftOpen() === next) return false;
    if (!this.gameMeta) {
      this.gameMeta = { mode: "campaign", campaignParty: null, lifeSkills: null, gathering: null, runState: null, campaignComplete: false };
    }
    this.gameMeta.campaignComplete = next;
    this.world.campaignState = this.gameMeta;
    this._autosave("rift");
    return true;
  };

  // --- E4 / E5: the Phenomenon run loop -----------------------------------------
  // The open north gate (rift_gate) starts a run: RunState.enter() drawers the campaign
  // party and swaps in the level-1 template, floor 1 is generated (RPG.Engine.MapGen) and
  // registered on the world engine. The floor's 'E' stairs descend one floor (run_stairs)
  // up to floor 10; the HUD's Escape button, a party wipe in battle or clearing floor 10
  // ends the run through the ONE _endRun() path. Score = floors cleared + chests + battles
  // won (RPG.Data.CAVE_TABLES.score); every banked score feeds the personal bests in
  // meta.phenomenon (E5 / D4). Blue treasures ride home, Red loot is wiped by exit().

  GameApp.prototype._runTables = function () {
    return (RPG.Data && RPG.Data.CAVE_TABLES) || null;
  };

  // Start a run at the gate (or with an explicit seed: Dev tooling / tests). Returns true
  // when the run started and floor 1 is live.
  GameApp.prototype.startRun = function (seed) {
    if (this.mode === "battle") return false;
    var RunState = RPG.Engine.RunState;
    if (!RunState || !RPG.Engine.MapGen || !this._runTables()) return false;
    if (RunState.isRunActive(this.gameMeta)) return false;
    // E13 (D150): the talent tree is party-wide — the fresh run party steps in with it.
    var inheritedTalents = (RPG.Engine.TalentTree && RPG.Engine.TalentTree.normalize)
      ? RPG.Engine.TalentTree.normalize(this.partyState.talents) : [];
    var runParty = RunState.enter(this.partyState, this.gameMeta, seed);
    if (!runParty) return false;
    if (RPG.Engine.TalentTree) runParty.talents = inheritedTalents.slice();
    this.partyState = runParty;
    this.world.partyState = runParty;
    // E8 — life skills are keyed by hero id; the run party has the same four heroes.
    this.gameMeta.lifeSkills = RPG.Data.LIFE_SKILLS.normalize(this.gameMeta.lifeSkills, this.partyState);
    this.world.lifeSkillsState = this.gameMeta.lifeSkills;
    var ph = RunState.normalizePhenomenon(this.gameMeta.phenomenon);
    ph.runs += 1;
    this.gameMeta.phenomenon = ph;
    var run = RunState.getRun(this.gameMeta);
    // The floor-boundary snapshot: a refresh on floor 1 resumes this exact party.
    RunState.saveFloor(runParty, this.gameMeta, { depth: run.depth, floor: run.floor, score: run.score });
    if (RPG.UI && RPG.UI.RunUI && RPG.UI.RunUI.hideSummary) RPG.UI.RunUI.hideSummary();
    return !!this._enterRunFloor(run.depth, run.floor);
  };

  // Generate + register + enter one floor of the active run (E4: the generated map plays
  // through the same enterInstance() path as an authored instance).
  GameApp.prototype._enterRunFloor = function (depth, floor) {
    var RunState = RPG.Engine.RunState;
    var run = RunState.getRun(this.gameMeta);
    if (!run) return null;
    var map = RPG.Engine.MapGen.buildMap({
      seed: run.seed,
      depth: depth,
      floor: floor,
      claimedBlue: (this.gameMeta.phenomenon && this.gameMeta.phenomenon.blueFound) || null
    });
    if (!map) return null;
    this.world.registerMap(map);
    this.world.enterInstance(map.id);
    // The deepest floor reached is a record the moment the party steps off the stairs.
    var ph = RunState.normalizePhenomenon(this.gameMeta.phenomenon);
    if (floor > ph.bestFloor) ph.bestFloor = floor;
    this.gameMeta.phenomenon = ph;
    // E52 — a fresh floor: any campfire pause is behind us and no hero has fallen here yet.
    this._campfireFloor = null;
    this._runFloorKo = false;
    if (this.transitionUI) this.transitionUI.begin({ name: map.name, region: map.region });
    this._syncRunHud();
    this._autosave("run_floor");
    this.ui.renderAll();
    return map;
  };

  // The floor's stairs ('E' → run_stairs): bank the floor, descend, or finish on floor 10.
  // E52: floors 3 · 6 · 9 pause at a campfire first — the bank + descent happen on Continue
  // (the `_campfireFloor` guard keeps a second tap on the same stairs from double-banking).
  GameApp.prototype._onRunStairs = function () {
    var RunState = RPG.Engine.RunState;
    var run = RunState.getRun(this.gameMeta);
    if (!run) return false;
    if (this._campfireFloor === run.floor) return this._openCampfire(run.floor);
    var tables = this._runTables();
    var block = (tables && tables.blockFloors) || 10;
    if (run.floor >= block) {
      // Floor 10's stairs finish the run: bank the last floor, then conquer (no campfire).
      RunState.addScore(this.gameMeta, (tables && tables.score && tables.score.floor) || 0);
      this._bankFlawlessFloor();
      this._checkAchievements();
      run = RunState.getRun(this.gameMeta);
      this._endRun("conquered", run.floor);
      return true;
    }
    var fire = RPG.Data.CAMPFIRE;
    if (fire && fire.isCampfireFloor && fire.isCampfireFloor(run.floor)) {
      return this._openCampfire(run.floor);
    }
    return this._descendRunFloor();
  };

  // E52 — bank the cleared floor (score + the flawless-floor counter), snapshot the party at
  // the next floor's boundary, drop the cross-fight IP carry (it never crosses floors) and
  // generate the next floor.
  GameApp.prototype._descendRunFloor = function () {
    var RunState = RPG.Engine.RunState;
    var run = RunState.getRun(this.gameMeta);
    if (!run) return false;
    var tables = this._runTables();
    RunState.addScore(this.gameMeta, (tables && tables.score && tables.score.floor) || 0);
    this._bankFlawlessFloor();
    this._checkAchievements();
    run = RunState.getRun(this.gameMeta);
    var nextFloor = run.floor + 1;
    RunState.saveFloor(this.partyState, this.gameMeta, { depth: run.depth, floor: nextFloor, score: run.score });
    if (RunState.clearCarryIp) RunState.clearCarryIp(this.gameMeta);
    return !!this._enterRunFloor(run.depth, nextFloor);
  };

  // E52 (D151 scan) — a floor cleared without a hero down feeds the Not One Down trophy.
  GameApp.prototype._bankFlawlessFloor = function () {
    if (this._runFloorKo) return;
    if (!RPG.Engine.Achievements) return;
    RPG.Engine.Achievements.bump(this.partyState, "flawlessFloors", 1);
  };

  // E52 (S-02) — the campfire interlude after floors 3 / 6 / 9: the descent waits behind a
  // one-screen rest (banter + an optional Traveler's Ration) until the player hits Continue.
  GameApp.prototype._openCampfire = function (floor) {
    var Fire = RPG.Data.CAMPFIRE;
    if (!Fire || !RPG.UI.RunUI || !RPG.UI.RunUI.showCampfire) return false;
    this._campfireFloor = floor;
    if (RPG.Engine.Achievements) RPG.Engine.Achievements.bump(this.partyState, "campfires", 1);
    this._checkAchievements();
    this._autosave("campfire");
    if (RPG.Engine.Sfx) RPG.Engine.Sfx.play("ui_confirm"); // the planned campfire_ignite fallback (SFX_BIBLE §8.4)
    RPG.UI.RunUI.showCampfire(this, floor);
    return true;
  };

  // The campfire's Continue button: close the card and take the stairs for real.
  GameApp.prototype.closeCampfire = function () {
    if (RPG.UI && RPG.UI.RunUI && RPG.UI.RunUI.hideCampfire) RPG.UI.RunUI.hideCampfire();
    this._campfireFloor = null;
    return this._descendRunFloor();
  };

  // Escape (the HUD button): bank the score and climb back out through the gate.
  GameApp.prototype.escapeRun = function () {
    if (this.mode !== "world") return false;
    if (!RPG.Engine.RunState || !RPG.Engine.RunState.isRunActive(this.gameMeta)) return false;
    return !!this._endRun("escaped", null);
  };

  // The ONE way a run ends: escape · party wipe ("fell") · floor 10 cleared ("conquered").
  // Banks the score + personal bests, carries every Blue treasure into the campaign
  // inventory (Red loot stays on the run party until RunState.exit wipes it), restores the
  // campaign party, returns through the north gate and shows the summary card.
  GameApp.prototype._endRun = function (outcome, floorsCleared) {
    var RunState = RPG.Engine.RunState;
    var run = RunState.getRun(this.gameMeta);
    if (!run) return null;
    if (RPG.UI && RPG.UI.RunUI && RPG.UI.RunUI.hideCampfire) RPG.UI.RunUI.hideCampfire();
    this._campfireFloor = null;
    var tables = this._runTables();
    var blueIds = (tables && tables.blueLoot) || [];
    var cleared = (typeof floorsCleared === "number") ? floorsCleared : Math.max(0, run.floor - 1);
    var haul = RunState.extractTreasures(this.partyState, blueIds);
    var result = RunState.recordResult(this.gameMeta, { outcome: outcome, floorsCleared: cleared, floor: run.floor });
    var restored = RunState.exit(this.partyState, this.gameMeta);
    if (restored) {
      RunState.grantTreasures(restored, haul);
      this.partyState = restored;
    }
    this.world.partyState = this.partyState;
    this.gameMeta.lifeSkills = RPG.Data.LIFE_SKILLS.normalize(this.gameMeta.lifeSkills, this.partyState);
    this.world.lifeSkillsState = this.gameMeta.lifeSkills;
    var back = (tables && tables.returnOverworldPos) || { tx: 26, ty: 2 };  // Ticket 52: (13, 1) x2 on the exact 2x map
    this.world.enterOverworld({ tx: back.tx, ty: back.ty });
    var head = outcome === "conquered" ? "The Phenomenon's first block is conquered"
      : outcome === "fell" ? "The Phenomenon claims the party" : "Escaped the Phenomenon";
    this.world._addLog(
      head + " — score " + result.score + " (best " + result.best + ")" + (result.newBest ? " — a new best!" : "") + ".",
      outcome === "fell" ? "weak" : "victory"
    );
    this._syncRunHud();
    if (RPG.UI && RPG.UI.RunUI && RPG.UI.RunUI.showSummary) RPG.UI.RunUI.showSummary(result, haul);
    if (RPG.Engine.Sfx) RPG.Engine.Sfx.play(outcome === "fell" ? "ui_cancel" : "level_up");
    this._autosave("run_end");
    this._checkAchievements();
    this.ui.renderAll();
    return result;
  };

  // A refresh / Continue mid-run: rebuild the run party from the floor snapshot, regenerate
  // the floor from the seed and step back onto it (the floor restarts at its boundary).
  GameApp.prototype._resumeRun = function () {
    var RunState = RPG.Engine.RunState;
    var resumed = RunState.resume(this.gameMeta);
    if (!resumed) return false;
    this.partyState = resumed.party;
    this.world.partyState = this.partyState;
    this.gameMeta.lifeSkills = RPG.Data.LIFE_SKILLS.normalize(this.gameMeta.lifeSkills, this.partyState);
    this.world.lifeSkillsState = this.gameMeta.lifeSkills;
    return !!this._enterRunFloor(resumed.run.depth, resumed.run.floor);
  };

  // The run HUD (E5, src/ui/runUI.js) mirrors the live run: seed, floor, score, best.
  GameApp.prototype._syncRunHud = function () {
    if (RPG.UI && RPG.UI.RunUI) RPG.UI.RunUI.sync(this);
  };


  // --- View tokens (E20a -> D211) ---------------------------------------------
  // RPG.UI.ViewMode owns the measured --combat-tab-h / --combat-bar-h tokens (D50)
  // and the persisted game size (sinistral.settings.v1, D67). The Standard view is
  // the one view since D211 — no display-mode toggle, no compact chrome.
  GameApp.prototype._bindViewMode = function () {
    var vm = RPG.UI && RPG.UI.ViewMode;
    if (!vm) return;
    vm.init();
  };

  // --- Life skills & idle gathering (E8) --------------------------------------
  // The world engine owns the live session; main persists it (meta.gathering), draws the
  // top-bar pill and resolves offline accrual on boot.
  GameApp.prototype._bindGatherPill = function () {
    var self = this;
    this._gatherPill = document.getElementById("gather-pill");
    this._lastGatherKey = "";
    this._lastGatherPillText = "";
    if (!this._gatherPill) return;
    this._gatherPill.addEventListener("click", function () {
      self.stopGathering("pill");
    });
  };

  GameApp.prototype.stopGathering = function (reason) {
    if (!this.world || !this.world.gathering) return false;
    this.world.cancelGathering(reason || "stop");
    this._updateGatherPill(true);
    this.ui.renderAll();
    this._autosave("gather_stop");
    return true;
  };

  GameApp.prototype._updateGatherPill = function (force) {
    var pill = this._gatherPill;
    if (!pill) return;
    var g = this.mode === "world" ? this.world.gathering : null;
    var node = g && RPG.Engine.LifeSkills ? RPG.Engine.LifeSkills.getNode(g.glyph) : null;
    var text = "";
    if (node) {
      if (this.ui.isAnyModalOpen()) {
        text = RPG.Engine.LifeSkills.skillName(node.skillId) + " · " + node.name + " · paused";
      } else {
        // E13 (D149): the countdown follows the effective cycle (Swift Rhythm).
        var pillCycle = (RPG.Engine.TalentTree && RPG.Engine.TalentTree.effectiveCycle)
          ? RPG.Engine.TalentTree.effectiveCycle(node, this.partyState)
          : node.cycle;
        var remaining = Math.max(0, pillCycle - this.world.gatherProgress);
        text = RPG.Engine.LifeSkills.skillName(node.skillId) + " · " + node.name + " · " + remaining.toFixed(1) + "s";
      }
    }
    if (!force && text === this._lastGatherPillText) return;
    this._lastGatherPillText = text;
    if (!text) {
      pill.classList.add("hidden");
      pill.textContent = "";
      return;
    }
    pill.textContent = text;
    pill.classList.remove("hidden");
  };

  // The persisted shape of the live session (lastTickAt tracks the partial cycle).
  GameApp.prototype._gatherSnapshot = function () {
    var g = this.world ? this.world.gathering : null;
    if (!g) return null;
    var progressMs = Math.round((this.world.gatherProgress || 0) * 1000);
    return {
      glyph: g.glyph,
      skillId: g.skillId,
      tx: g.tx,
      ty: g.ty,
      instanceId: g.instanceId || null,
      startedAt: g.startedAt,
      lastTickAt: Date.now() - progressMs
    };
  };

  // Boot: turn the time away into 25 %-rate yields (capped at 8 h) and resume the
  // session only when the restored hero still stands next to that node.
  // E32: the payout itself runs in RPG.Engine.LifeSkills.applyOfflineAtBoot() (pure, so the
  // smoke test traces the real boot path); this wrapper only wires the world resume, the
  // world-log line and the session-only summary the boot dialog shows (D101).
  GameApp.prototype._applyOfflineGathering = function () {
    this._welcomeBack = null;
    var g = this.gameMeta.gathering;
    if (!g || typeof g !== "object") return null;
    var LS = RPG.Engine.LifeSkills;
    var node = LS.getNode(g.glyph);
    if (!node) {
      this.gameMeta.gathering = null;
      return null;
    }
    var self = this;
    var out = LS.applyOfflineAtBoot({
      partyState: this.partyState,
      state: this.gameMeta.lifeSkills,
      heroIds: this.partyState.activeIds || [],
      gathering: g,
      now: Date.now(),
      rng: RPG.Rand.next,
      idleSync: this.gameMeta.idleSync, // E68 — the canonical-clock record (D208)
      resume: function (saved) { return self.world.resumeGathering(saved); }
    });
    if (out.idleSync) this.gameMeta.idleSync = out.idleSync;
    var res = out.result;
    if (res && res.cycles > 0) {
      // E68: the world poll picks the steady_hand Mark up on its next tick.
      if (this.world) this.world.achievementDirty = true;
      var rareText = res.rareItemId && res.rareQty > 0
        ? " + " + res.rareQty + " " + (RPG.Data.ITEMS[res.rareItemId] ? RPG.Data.ITEMS[res.rareItemId].name : res.rareItemId)
        : "";
      this.world._addLog("While you were away (" + Math.round(res.seconds / 60) + " min" +
        (res.capped ? ", capped at 8 h" : "") + "): +" + res.qty + " " +
        (RPG.Data.ITEMS[res.itemId] ? RPG.Data.ITEMS[res.itemId].name : res.itemId) + rareText +
        " — " + LS.skillName(node.skillId) + " +" + (out.xp || res.xp) + " XP.", "round");
    }
    this.gameMeta.gathering = out.resumed ? this._gatherSnapshot() : null;
    this._welcomeBack = out.summary || null;
    return res;
  };

  // Ticket 02 (D285, 2026-12-20): fold a won battle's resource haul into the IdleSync pool
  // ledger (gameMeta.idleSync). The math is IdleSync.deposit() (pure); this only stores the
  // next record. BattleEngine hands the drops over through its `onResourceDrops` sink
  // (wired in _startBattle below) because the ledger lives on gameMeta, not on partyState.
  GameApp.prototype._depositIdleResources = function (drops) {
    var IS = RPG.Engine && RPG.Engine.IdleSync;
    if (!IS || typeof IS.deposit !== "function" || !drops || !drops.length) return null;
    this.gameMeta = this.gameMeta || {};
    var delta = {};
    drops.forEach(function (d) {
      if (d && d.id) delta[d.id] = (delta[d.id] || 0) + (d.qty || 0);
    });
    var out = IS.deposit(this.gameMeta.idleSync, delta);
    this.gameMeta.idleSync = out.state;
    return out;
  };

  GameApp.prototype._bindWorldKeys = function () {
    var self = this;
    function setKey(e, isDown) {
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") self.keys.up = isDown;
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") self.keys.down = isDown;
      else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") self.keys.left = isDown;
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") self.keys.right = isDown;
      // T0193: Shift held = jog gait (worldEngine reads keys.sprint when a step starts).
      else if (e.key === "Shift") self.keys.sprint = isDown;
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
      self.keys.sprint = false;
    });
  };


/* F0047 — limited running stamina & tiny world stamina bar */
  GameApp.prototype._updateStamina = function (dt) {
    var app = this;
    var stamina = app.stamina;

    // Determine if player is trying to sprint (Shift held = jog gait from T0193)
    var isSprinting = app.keys.sprint;

    if (isSprinting && stamina.current > 0) {
      // Deplete stamina while sprinting (4x faster than regen rate)
      stamina.current = Math.max(0, stamina.current - dt * stamina.regenRate * 4);
      stamina.sprintingThisFrame = true;
    } else {
      // Regenerate stamina when not sprinting
      stamina.current = Math.min(stamina.max, stamina.current + dt * stamina.regenRate);
      stamina.sprintingThisFrame = false;
    }

    // If stamina is depleted, automatically stop sprinting
    if (stamina.current <= 0) {
      stamina.current = 0;
      app.keys.sprint = false;
    }

    // Update the tiny world stamina bar UI (if available)
    if (typeof document !== "undefined") {
      var staminaEl = document.getElementById("stamina-badge");
      if (staminaEl) {
        var pct = Math.round((stamina.current / stamina.max) * 100);
        staminaEl.textContent = "S: " + pct;
        // Update visual state
        staminaEl.classList.remove("low", "medium", "high");
        if (pct <= 30) staminaEl.classList.add("low");
        else if (pct <= 70) staminaEl.classList.add("medium");
        else staminaEl.classList.add("high");
      }
    }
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

    // E20b (D69): CSS pixels -> logical 960 x 460 canvas units, whatever the backing-store
    // scale is, so hit-testing keeps working in the renderers' own coordinate space.
    var canvasScale = RPG.Render.CanvasScale;
    function logicalPoint(e) {
      var rect = canvas.getBoundingClientRect();
      if (canvasScale && canvasScale.toLogicalPoint) {
        return canvasScale.toLogicalPoint(e.clientX, e.clientY, rect, canvas);
      }
      return {
        x: (e.clientX - rect.left) * (canvas.width / rect.width),
        y: (e.clientY - rect.top) * (canvas.height / rect.height)
      };
    }

    // Long-press on phones would otherwise pop the browser context menu mid-tap.
    // HUD pass (item 11): in battle a right-click on a unit opens the monster info window
    // (a plain left click stays the quick attack, see handleUnitClick).
    canvas.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      if (self.mode !== "battle" || self.ui.isAnyModalOpen()) return;
      var pt = logicalPoint(e);
      var uid = self.battleRenderer.getUnitAtPoint(pt.x, pt.y);
      if (uid) self.ui.openUnitInfo(uid);
    });

    // Tap-vs-drag guard: a touch becomes a walk / unit-select command only when it is
    // RELEASED as a tap (small movement, short duration). Swipes and drags are ignored so a
    // finger sliding across the canvas never moves the party.
    var TAP_MAX_MOVE_PX = 12;
    var TAP_MAX_MS = 400;
    var LONG_PRESS_MS = 550;   // touch long-press on a battle unit -> monster info window
    var pendingTap = null;
    var longPressTimer = null;
    var middleDrag = null; // middle-button drag / click state for camera pan
    function cancelLongPress() {
      if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
    }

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
      cancelLongPress();
      if (pendingTap.isTouch && self.mode === "battle") {
        var lpId = e.pointerId;
        longPressTimer = setTimeout(function () {
          longPressTimer = null;
          if (!pendingTap || pendingTap.id !== lpId) return;
          pendingTap = null;   // the release must not fire a quick attack
          if (self.ui.isAnyModalOpen()) return;
          var lp = logicalPoint(e);
          var luid = self.battleRenderer.getUnitAtPoint(lp.x, lp.y) || self._probeUnitNearPoint(lp.x, lp.y);
          if (luid) self.ui.openUnitInfo(luid);
        }, LONG_PRESS_MS);
      }
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!pendingTap || e.pointerId !== pendingTap.id) return;
      var dx = e.clientX - pendingTap.x;
      var dy = e.clientY - pendingTap.y;
      if (dx * dx + dy * dy > TAP_MAX_MOVE_PX * TAP_MAX_MOVE_PX) {
        pendingTap = null; // became a drag / scroll gesture -> never a command
        cancelLongPress();
      }
    });

    canvas.addEventListener("pointercancel", function (e) {
      cancelLongPress();
      if (pendingTap && e.pointerId === pendingTap.id) pendingTap = null;
    });

    canvas.addEventListener("pointerup", function (e) {
      cancelLongPress();
      if (!pendingTap || e.pointerId !== pendingTap.id) return;
      var tap = pendingTap;
      pendingTap = null;
      if (Date.now() - tap.t > TAP_MAX_MS) return;
      var upDx = e.clientX - tap.x;
      var upDy = e.clientY - tap.y;
      if (upDx * upDx + upDy * upDy > TAP_MAX_MOVE_PX * TAP_MAX_MOVE_PX) return;

      var isTouch = tap.isTouch;
      var tapPoint = logicalPoint(e);
      var cx = tapPoint.x;
      var cy = tapPoint.y;

      if (self.mode === "world") {
        if (self.transitioning) return;
        if (self.world.activeDialog) {
          self.world.clearDialog();
          self.ui.renderAll();
          return;
        }
        var tile = self.worldRenderer.getTileAtPoint(cx, cy, self.world);
        if (tile) {
          // E28/D88 — a tap while standing next to the target is an interaction, not a walk:
          // setTileWalkTarget() hands the interact event straight back, and it must go through
          // the same handler the loop and the E key use (a dropped vendor event = no shop).
          var tapEvent = self.world.setTileWalkTarget(tile.tx, tile.ty);
          self.handleWorldEvent(tapEvent);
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

    // middle-button: click toggles edge-peek, drag pans the camera target
    canvas.addEventListener("mousedown", function (e) {
      if (e.button !== 1) return;
      if (self.ui.isAnyModalOpen()) return;
      e.preventDefault();
      middleDrag = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener("mouseup", function (e) {
      if (e.button !== 1) return;
      if (middleDrag && Math.abs(e.clientX - middleDrag.x) < 4 && Math.abs(e.clientY - middleDrag.y) < 4) {
        if (self.worldRenderer && typeof self.worldRenderer.toggleEdgePan === "function") {
          self.worldRenderer.toggleEdgePan();
        }
      }
      middleDrag = null;
      e.preventDefault();
    });

    canvas.addEventListener("mousemove", function (e) {
      var rect = canvas.getBoundingClientRect();
      var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      var ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      self.battleRenderer.setPointerNormalized(nx, ny);

      var movePoint = logicalPoint(e);
      var cx = movePoint.x;
      var cy = movePoint.y;

      if (self.mode === "world") {
        canvas.style.cursor = "pointer";
        // T095: track the hover point so distant NPC plaques reveal on hover
        if (self.worldRenderer && typeof self.worldRenderer.setHoverPoint === "function") {
          self.worldRenderer.setHoverPoint(cx, cy);
        }
        // feed the normalized pointer so the edge-peek pan can read it
        if (self.worldRenderer && typeof self.worldRenderer.setPointerNormalized === "function") {
          self.worldRenderer.setPointerNormalized(nx, ny);
        }
        // middle-button drag pans the camera target
        if (middleDrag && self.worldRenderer && typeof self.worldRenderer.panByScreen === "function") {
          var pdx = e.clientX - middleDrag.x;
          var pdy = e.clientY - middleDrag.y;
          self.worldRenderer.panByScreen(pdx, pdy);
          middleDrag.x = e.clientX;
          middleDrag.y = e.clientY;
        }
      } else {
        var unitId = self.battleRenderer.getUnitAtPoint(cx, cy);
        canvas.style.cursor = unitId ? "pointer" : "default";
      }
    });

    canvas.addEventListener("mouseleave", function () {
      self.battleRenderer.setPointerNormalized(0, 0);
      // T095: clear the world hover point so plaques hide when the pointer leaves
      if (self.worldRenderer && typeof self.worldRenderer.clearHoverPoint === "function") {
        self.worldRenderer.clearHoverPoint();
      }
      if (self.worldRenderer && typeof self.worldRenderer.setPointerNormalized === "function") {
        self.worldRenderer.setPointerNormalized(0, 0);
      }
    });

    // wheel zoom on the world canvas: scroll up zooms in, scroll down zooms out
    canvas.addEventListener("wheel", function (e) {
      if (self.mode !== "world" || !self.worldRenderer) return;
      e.preventDefault();
      if (typeof self.worldRenderer.zoomBy === "function") {
        self.worldRenderer.zoomBy(-e.deltaY * 0.001);
      }
    }, { passive: false });
  };

  // Nearest battle unit within a forgiving radius (canvas pixels) around a touch point.
  GameApp.prototype._probeUnitNearPoint = function (cx, cy, radius) {
    var rects = (this.battleRenderer && this.battleRenderer._lastUnitRects) || {};
    // Battle hit-test hotfix (v0.7.13-alpha.004): probe in the same logical space as
    // getUnitAtPoint() — undo the frame's camera transform (zoom + focus pan + shake).
    var pt = (this.battleRenderer && this.battleRenderer.toLogicalPoint)
      ? this.battleRenderer.toLogicalPoint(cx, cy)
      : { x: cx, y: cy };
    cx = pt.x;
    cy = pt.y;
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

  // E64 (D204) — apply a faction weight delta to the live state (adjustWeight is pure; this
  // writes the clamped result back) and refresh the faction bars.
  GameApp.prototype._adjustFaction = function (factionId, delta) {
    if (!this.gameMeta || !this.gameMeta.factionWeight || !this.gameMeta.factionWeight.faction) return null;
    if (!RPG.Engine.FactionWeight || !RPG.Engine.FactionWeight.adjustWeight) return null;
    var res = RPG.Engine.FactionWeight.adjustWeight(this.gameMeta.factionWeight, factionId, delta);
    if (res && res.after !== res.before) {
      this.gameMeta.factionWeight.faction[factionId] = res.after;
    }
    this._updateFactionBars();
    return res;
  };

  GameApp.prototype._updateFactionBars = function () {
    if (this.factionUI && this.gameMeta && this.gameMeta.factionWeight && this.gameMeta.factionWeight.faction) {
      this.factionUI.update(this.gameMeta.factionWeight.faction);
    }
  };

  // E28 (revised) / D88 — the one sink every world event goes through: the frame loop, the
  // canvas tap handler and the E / Space / Enter key all end up here, so no path can log a
  // greeting without opening its window. Non-events (true / false / null) are ignored.
  GameApp.prototype.handleWorldEvent = function (worldEvent) {
    if (!worldEvent || typeof worldEvent !== "object" || !worldEvent.type) return;
    if (RPG.Engine.Sfx) RPG.Engine.Sfx.worldEvent(worldEvent);
    if (worldEvent.type === "battle") {
      // E64 (D204) — stepping into a Warden-guarded fight weighs Wardens.
      this._adjustFaction("warden", 1);
      this.triggerWorldBattle(worldEvent);
      return;
    }
    if (worldEvent.type === "run_stairs") {
      // E4/E5 — the floor's 'E' stairs: bank the floor, descend, or finish on floor 10.
      this._onRunStairs();
      return;
    }
    if (worldEvent.type === "chest_open" && RPG.Engine.RunState && RPG.Engine.RunState.isRunActive(this.gameMeta)) {
      // E5 — a chest opened in a run scores; a Blue chest is claimed forever (its key
      // stops the same seed from ever offering that treasure again).
      var runTablesEv = this._runTables();
      RPG.Engine.RunState.addScore(this.gameMeta, (runTablesEv && runTablesEv.score && runTablesEv.score.chest) || 0);
      if (worldEvent.blueKey && this.gameMeta.phenomenon) this.gameMeta.phenomenon.blueFound[worldEvent.blueKey] = true;
      this._syncRunHud();
      // E64 (D204) — blue-treasure claims weigh Verdant Canopy (restoration finds; id `verdant`, D265).
      this._adjustFaction("verdant", 2);
    }
    if (worldEvent.type === "vendor") {
      // E26 (D45): a vendor NPC opens the shop modal.
      // E64 (D204) — trading brass weighs Foundry.
      this._adjustFaction("foundry", 2);
      this.ui.renderAll();
      this.ui.openShopModal(worldEvent.vendorId, worldEvent.greeting);
      return;
    }
    if (worldEvent.type === "forge") {
      // E38 (D168): the Elcid forge NPC opens the crafting window (the Maren pattern).
      this.ui.renderAll();
      this.ui.openForgeModal(worldEvent.npcName, worldEvent.greeting);
      return;
    }
    if (worldEvent.type === "district_enter") {
      // E81 (D266) — the small, quiet district caption as the leader walks into a new quarter.
      if (RPG.UI.TransitionUI && RPG.UI.TransitionUI.showDistrict) {
        RPG.UI.TransitionUI.showDistrict(worldEvent.name);
      }
      return;
    }
    if ((worldEvent.type === "enter_instance" || worldEvent.type === "exit_instance") && this.transitionUI) {
      // E28 (D52): an area change starts the veil (no-op when reduced motion is set).
      this.transitionUI.begin({ name: this.world.currentMap.name, region: this.world.currentMap.region });
      // T0235: show "Entering <area name>..." loading pill during transition to mask shader compile hitch
      var lp = this.locationPill;
      if (lp) {
        lp.textContent = "Entering " + (this.world.currentMap.name || "Elcid Village") + "...";
        lp.classList.add("transitioning");
        // Remove transition class after transition completes (fadeOut at 2500ms)
        setTimeout(function () { if (lp) { lp.classList.remove("transitioning"); lp.textContent = "The " + (lp.getAttribute("data-last") || "Vestibule"); } }, 2950);
      }
    }
    if (worldEvent.type === "rift_sealed" || worldEvent.type === "rift_gate") {
      // E3 layer B (D16) + E4/E5: the north Phenomenon Gate answers on foot. Sealed, it
      // just stirs; open, it starts a run (level-1 template party, generated floor 1).
      var gateName = worldEvent.label || "Phenomenon Gate";
      if (worldEvent.type === "rift_gate" && worldEvent.open &&
          RPG.Engine.RunState && !RPG.Engine.RunState.isRunActive(this.gameMeta)) {
        this.world._addLog(gateName + ": the Phenomenon answers — the descent begins.", "round");
        if (this.startRun()) return;
      }
      this.world._addLog(
        worldEvent.type === "rift_gate"
          ? gateName + ": the Phenomenon already holds you."
          : gateName + ": the rift is sealed — the Phenomenon sleeps beyond it.",
        worldEvent.type === "rift_gate" ? "round" : "normal"
      );
      this._autosave("rift");
      this.ui.renderAll();
      return;
    }
    // E36 (D151/D153) — a world event (chest opened, area entered, vendor met) can complete a
    // goal on the spot instead of waiting for the 0.75 s world poll, which stays the safety net
    // for counts that tick on their own (life-skill XP, playtime).
    this._checkAchievements();
    this.ui.renderAll();
  };

  GameApp.prototype.triggerWorldBattle = function (battleEvent) {
    if (this.transitioning) return;
    // E28 (revised): a lingering area title never floats over the battle.
    if (this.transitionUI && this.transitionUI.isRunning()) this.transitionUI.cancel();
    this.transitioning = true;
    this.transitionTimer = 0;
    this.pendingBattleEvent = battleEvent;
    this.world.autoPath = [];
    if (this.world.cancelGathering) this.world.cancelGathering("battle"); // E8: battles end gathering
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
    // E5 — a party wipe inside a Phenomenon run ends the run; every won battle is one
    // "turn" of the descent and scores (caveTables.score.battle).
    var wipedOut = !!(this.engine && this.engine.phase === "defeat");
    var runActive = !!(RPG.Engine.RunState && RPG.Engine.RunState.isRunActive(this.gameMeta));
    if (wasVictory && runActive) {
      var runTablesRw = this._runTables();
      RPG.Engine.RunState.addScore(this.gameMeta, (runTablesRw && runTablesRw.score && runTablesRw.score.battle) || 0);
    }
    // E52 (M-04): the hero IP at the end of this fight carries into the next one on the
    // same floor (50 %, floor 25 — BattleEngine.carryIpFrom). A hero down voids the flawless floor.
    if (runActive && !wipedOut && this.engine && RPG.Engine.RunState.setCarryIp && this.engine.getEndingIp) {
      RPG.Engine.RunState.setCarryIp(this.gameMeta, this.engine.getEndingIp());
    }
    if (this.engine && this.engine.heroKos > 0) this._runFloorKo = true;
    this.activeBattleMeta = null;
    this.mode = "world";
    // T0111: battle end resumes the area's exploration track (frame sync also does).
    if (RPG.Engine.Music && typeof RPG.Engine.Music.playExploration === "function") this._syncMusicForArea();
    this.world.safeSteps = 4;
    this._updateGatherPill(true);
    this._syncRunHud();
    this.ui.renderAll();
    this._syncStageScale();   // D145: back to the DPR-only backing store on the world screen
    if (wipedOut && runActive) {
      this._endRun("fell", null);
      return;
    }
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
    if (this.transitionUI && this.transitionUI.isRunning()) this.transitionUI.cancel(); // E28: no title over combat
    if (this.world.cancelGathering) this.world.cancelGathering("battle"); // E8: battles end gathering
    this._updateGatherPill(true); // E8: the gather pill never shows during combat
    this.currentEncounterId = encounterId;
    this.activeBattleMeta = battleMeta || null;

    var encounter = RPG.Data.ENCOUNTERS[0];
    for (var i = 0; i < RPG.Data.ENCOUNTERS.length; i++) {
      if (RPG.Data.ENCOUNTERS[i].id === encounterId) {
        encounter = RPG.Data.ENCOUNTERS[i];
        break;
      }
    }
    // T0136 "Biome Plates" — the battle backdrop biome: an explicit `theme` on the battle
    // event wins (the wild-tile row: w → woods, s → peak), then the current area
    // (instance_woods / instance_elcid / instance_tower), else the encounter's own theme
    // (meadow / cavern / shrine). A shallow copy keeps RPG.Data.ENCOUNTERS untouched.
    var biomeTheme = (battleMeta && battleMeta.theme) || this._battleAreaTheme() || null;
    if (biomeTheme && biomeTheme !== encounter.theme) {
      var themedEnc = {};
      for (var tk in encounter) themedEnc[tk] = encounter[tk];
      themedEnc.theme = biomeTheme;
      encounter = themedEnc;
    }
    // T0111: instant combat snap-in music. T0173: randomized combat pool
    // (bgm_battle_1 / bgm_battle_2 / bgm_through_the_hollow) for every combat.
    if (RPG.Engine.Music && typeof RPG.Engine.Music.playCombat === "function") RPG.Engine.Music.playCombat(battleMeta || encounter);

    if (healBeforeStart) {
      RPG.Engine.Party.restParty(this.partyState);
    }

    this.battleRenderer.resetEffects();
    // E52 (M-04): inside a run the previous fight's closing IP seeds this one (start IP =
    // 50 % of the ending IP, floor 25); outside a run every hero starts on the flat 25.
    var carryOpts = null;
    var runForCarry = (RPG.Engine.RunState && this.gameMeta) ? RPG.Engine.RunState.getRun(this.gameMeta) : null;
    if (runForCarry && runForCarry.carryIp && RPG.Engine.BattleEngine.carryIpFrom) {
      carryOpts = { startIp: RPG.Engine.BattleEngine.carryIpFrom(runForCarry.carryIp) };
    }
    // E73 (D240) — Outward Pressure: a wild overworld encounter hands its distance bonus
    // (levels) to the engine on the same opts bag; instance fights never carry one.
    if (battleMeta && battleMeta.source === "wild" && typeof battleMeta.levelBonus === "number" && battleMeta.levelBonus > 0) {
      carryOpts = carryOpts || {};
      carryOpts.encounterBonus = battleMeta.levelBonus;
    }
    // Ticket 02 (D285): the victory resource haul folds into the IdleSync pool ledger.
    var appDrops = this;
    carryOpts = carryOpts || {};
    carryOpts.onResourceDrops = function (drops) { appDrops._depositIdleResources(drops); };
    this.engine = new RPG.Engine.BattleEngine(this.partyState, encounter, carryOpts);
    this.ui.setCombatBarPinned(false);
    this.ui.resetForTurn();
    this._syncStageScale();   // D145: renderAll just switched the shell to the battle frame — measure it
    this._checkAutoTurn();
  };

  // T0136 "Biome Plates" — the area fallback for the battle backdrop biome plate.
  // Returns the biome theme of the instance the party stands in (null on the overworld,
  // where the encounter's own theme decides), or null for an unknown instance.
  GameApp.prototype._battleAreaTheme = function () {
    if (!this.world || this.world.areaType !== "instance" || !this.world.currentInstanceId) return null;
    var id = this.world.currentInstanceId;
    if (id === "instance_woods") return "woods";    // battle_woods — the woods clearing
    if (id === "instance_elcid") return "elcid";    // battle_elcid — the canal dusk
    if (id === "instance_tower") return "peak";     // battle_peak — the mountain pass
    return null;
  };

  GameApp.prototype.submitPlayerAction = function (action) {
    if (this.mode !== "battle" || this.isAnimating || !this.engine || this.engine.phase !== "player_input") return;
    this._runTurn(action);
  };

  // E36 (D152/D153) — the trophy check: unlocks every goal that is met, then announces each
  // new row (world-log line + banner + the level_up jingle as the `achievement` fallback).
  // Returns the rows that just unlocked (empty = nothing new).
  GameApp.prototype._checkAchievements = function () {
    if (!this.partyState) return [];
    // E39: the Ledger is checked first so a freshly closed entry's Mark (ledger_opened /
    // ledger_closed) lands in the same pass.
    this._checkQuests();
    if (!RPG.Engine.Achievements) return [];
    var fresh = RPG.Engine.Achievements.collect(this.partyState, this.gameMeta);
    if (!fresh.length) return fresh;
    var self = this;
    var total = RPG.Engine.Achievements.total();
    fresh.forEach(function (row) {
      if (self.world && self.world._addLog) {
        self.world._addLog(
          "Mark earned — " + row.name + " (" + RPG.Engine.Achievements.points(self.partyState) + "/" + total + ").",
          "victory"
        );
      }
    });
    if (RPG.Engine.Sfx) RPG.Engine.Sfx.play("level_up");
    if (RPG.UI && RPG.UI.AchievementsUI && RPG.UI.AchievementsUI.showBanner) {
      RPG.UI.AchievementsUI.showBanner(fresh);
    }
    this.ui.renderAll();
    return fresh;
  };

  // E39 (D170–D172) — the Lantern Warden Ledger: the E36 poll (0.75 s + every world event)
  // reads the 8 entries off the durable counters (src/engine/quests.js is pure — no new save
  // field, SAVE_SCHEMA stays 4). A freshly closed entry gets a log line, a banner and the
  // level_up jingle; the closing entry (main) flips meta.campaignComplete through
  // setRiftOpen(true) (D171 — the Dev Tools Rift switch stays). `_questsSeen` is transient:
  // it is seeded from the live state on the first check / after a save load, so an old
  // completion never re-announces and the Dev Tools toggle is never fought.
  GameApp.prototype._checkQuests = function () {
    var Q = RPG.Engine && RPG.Engine.Quests;
    if (!Q || !this.partyState) return [];
    var model = Q.snapshot(this.partyState, this.gameMeta);
    if (!this._questsSeen) {
      this._questsSeen = model.doneIds.slice();
      return [];
    }
    var self = this;
    var fresh = model.entries.filter(function (e) {
      return e.done && self._questsSeen.indexOf(e.id) === -1;
    });
    if (!fresh.length) return fresh;
    fresh.forEach(function (e) {
      self._questsSeen.push(e.id);
      if (self.world && self.world._addLog) {
        self.world._addLog(
          "Ledger entry closed — " + e.chapter + ". " + e.name + " (" + model.done + "/" + model.total + ").",
          "victory"
        );
      }
    });
    if (RPG.Engine.Sfx) RPG.Engine.Sfx.play("level_up");
    if (RPG.UI && RPG.UI.JournalUI && RPG.UI.JournalUI.showBanner) {
      RPG.UI.JournalUI.showBanner(fresh);
    }
    var mainClosed = fresh.filter(function (e) { return e.main; })[0];
    if (mainClosed && !this.getRiftOpen()) {
      this.setRiftOpen(true); // persists meta.campaignComplete + autosaves ("rift")
      if (this.world && this.world._addLog) {
        this.world._addLog("The Ledger is closed — the north Phenomenon Gate answers. The descent is open.", "round");
      }
    }
    this.ui.renderAll();
    return fresh;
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
        if (RPG.Engine.Sfx) RPG.Engine.Sfx.battleEvent(ev, self.engine);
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
    // E8: meta.gathering always mirrors the live session (or null) at save time.
    this.gameMeta.gathering = this._gatherSnapshot();
    return {
      party: RPG.Engine.Party.serialize(this.partyState),
      world: this.world.serialize(),
      meta: this.gameMeta
    };
  };

  GameApp.prototype._areaKey = function () {
    return this.world.areaType + ":" + (this.world.currentInstanceId || "");
  };

  // T0111 — map the current area to its exploration BGM: instance_woods plays
  // the Whispering Woods pair (bgm_selva_oscura, v1/v2 picked at random),
  // instance_elcid plays bgm_town; the overworld has no track yet (stop).
  GameApp.prototype._syncMusicForArea = function () {
    var Music = RPG.Engine && RPG.Engine.Music;
    if (!Music || typeof Music.playExploration !== "function") return;
    var key = String(this._areaKey() || "");
    if (key.indexOf("instance_woods") !== -1) { Music.playExploration("bgm_selva_oscura"); return; }
    if (key.indexOf("instance_elcid") !== -1) { Music.playExploration("bgm_town"); return; }
    if (typeof Music.stopExploration === "function") Music.stopExploration();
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
    // E8 — lifeSkills / gathering always get a defensive default (schema 2, reset-on-schema-change).
    var meta = envelope.meta && typeof envelope.meta === "object" ? envelope.meta : null;
    this.gameMeta = {
      mode: meta && meta.mode === "endgame" ? "endgame" : "campaign",
      campaignParty: (meta && meta.campaignParty && typeof meta.campaignParty === "object") ? meta.campaignParty : null,
      lifeSkills: RPG.Data.LIFE_SKILLS.normalize(meta ? meta.lifeSkills : null, this.partyState),
      gathering: (meta && meta.gathering && typeof meta.gathering === "object") ? meta.gathering : null,
      // E3 layer B (D16): an old save has neither key -> no run, sealed gate (SAVE_SCHEMA stays 3).
      runState: (RPG.Engine.RunState && RPG.Engine.RunState.normalizeRun) ? RPG.Engine.RunState.normalizeRun(meta ? meta.runState : null) : null,
      campaignComplete: !!(meta && meta.campaignComplete === true),
      // E5 — the Phenomenon records (best score, personal bests per seed, blue claims):
      // an old or junk save comes back with the empty defaults (SAVE_SCHEMA stays 3).
      phenomenon: (RPG.Engine.RunState && RPG.Engine.RunState.normalizePhenomenon) ? RPG.Engine.RunState.normalizePhenomenon(meta ? meta.phenomenon : null) : null,
      // E68 (D207–D209) — the canonical-clock ledger: an old or junk save comes back as
      // defensive zeros (SAVE_SCHEMA stays 3).
      idleSync: (RPG.Engine.IdleSync && RPG.Engine.IdleSync.normalize) ? RPG.Engine.IdleSync.normalize(meta ? meta.idleSync : null) : null,
      // E64 (D204) — the four Ideological Weight meters: an old or junk save comes back as
      // defensive zeros (SAVE_SCHEMA stays 3).
      factionWeight: (RPG.Engine.FactionWeight && RPG.Engine.FactionWeight.normalize) ? RPG.Engine.FactionWeight.normalize(meta ? meta.factionWeight : null) : null
    };
    this.world.lifeSkillsState = this.gameMeta.lifeSkills;
    this.world.campaignState = this.gameMeta;
    // E5 — a refresh mid-run resumes the Phenomenon: rebuild the run party from the floor
    // snapshot and regenerate + enter the floor (world.restore() above fell back to the
    // overworld because the generated map was not registered yet — _resumeRun() does it).
    if (RPG.Engine.RunState && RPG.Engine.RunState.isRunActive(this.gameMeta)) this._resumeRun();
    this.mode = "world";
    this._lastAreaKey = this._areaKey();
    // E39 — a loaded save re-seeds the Ledger's seen list (no re-announce of old entries).
    this._questsSeen = null;
    this._applyOfflineGathering(); // E8 — idle accrual for the time the tab was closed
    this.ui.renderAll();
    this._syncStageScale();   // D145: a loaded save always starts on the world screen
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
            // E32 (D101): the idle payout card opens right after the Continue prompt closes.
            // Session-only — never on New Game / a reset notice / a fresh start.
            var welcome = self._welcomeBack;
            self._welcomeBack = null;
            if (res.ok && welcome && self.ui.showWelcomeBack) self.ui.showWelcomeBack(welcome);
            return res;
          });
        }
        return saves.clear().then(function () {
          self.persistenceResolved = true;
          self._lastAreaKey = self._areaKey();
          self._welcomeBack = null;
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

  // Dev-only F5 corner stamp (user instruction 2026-12-18): one line with the
  // active world-look helpers + the renderer's own perf counters (tris / calls).
  // Shown only on the world screen while a dev look helper is active, the Dev
  // Tools panel is open, or ?stamp=1 was passed — a normal boot never shows it.
  GameApp.prototype._syncDevStamp = function (dt) {
    if (typeof document === "undefined") return;
    var el = this._devStampEl || (this._devStampEl = document.getElementById("dev-stamp"));
    if (!el) return;
    var wr = this.worldRenderer;
    var dev = wr && typeof wr.devState === "function" ? wr.devState() : null;
    var devModal = !!(this.ui && this.ui.els && this.ui.els.devModal &&
      !this.ui.els.devModal.classList.contains("hidden"));
    var show = !!(dev && this.mode === "world" &&
      (dev.stamp || devModal || (typeof wr.devActive === "function" && wr.devActive())));
    if (!show) {
      this._devStampAcc = 0;
      if (!el.classList.contains("hidden")) el.classList.add("hidden");
      return;
    }
    if (el.classList.contains("hidden")) el.classList.remove("hidden");
    this._devStampAcc = (this._devStampAcc || 0) + (dt || 0);
    if (this._devStampAcc >= 0.25 || !el.textContent) {
      this._devStampAcc = 0;
      el.textContent = typeof wr.devSummary === "function" ? wr.devSummary() : "";
    }
  };

  GameApp.prototype._startLoop = function () {
    var self = this;
    var _maxLoopFps = 60;
    var _minLoopMs = 1000 / _maxLoopFps;
    // T0128: while a blocking modal covers the canvas the world scene still needs a
    // frame occasionally (the modal curtains / pills read the canvas beneath),
    // but <= 10 FPS instead of the full 60 FPS scene + post-processing passes.
    var MODAL_RENDER_MS = 100;
    function frame(ts) {
      // T0128: the tab is hidden — no render, no simulation, no playtime tick;
      // zero the frame clock so the first visible frame gets a clean dt (no spike).
      if (typeof document !== "undefined" && document.hidden) {
        self._lastFrame = 0;
        self._lastModalRender = 0;
        requestAnimationFrame(frame);
        return;
      }
      // T0104: cap the rAF loop to 60 FPS so frame-time/GPU load stays bounded
      if (self._lastFrame && ts - self._lastFrame < _minLoopMs && ts > self._lastFrame) {
        requestAnimationFrame(frame);
        return;
      }
      if (!self._lastFrame) {
        self._lastFrame = ts;
      }
      var dt = Math.min(0.05, (ts - self._lastFrame) / 1000);
      self._lastFrame = ts;

      if (self.mode === "world" && !self.persistenceResolved) {
        // Boot save decision pending (Continue / New Game): keep rendering, freeze simulation.
        self.worldRenderer.render(self.world, 0);
        requestAnimationFrame(frame);
        return;
      }

      // E36 (D151/D153) — playtime ticks in every mode; the trophy check runs on the world
      // screen (throttled to 0.75 s) so an unlock announces itself after the battle card.
      if (self.persistenceResolved && self.partyState && RPG.Engine.Achievements) {
        self._playAcc += dt;
        if (self._playAcc >= 1) {
          var wholeSec = Math.floor(self._playAcc);
          self._playAcc -= wholeSec;
          RPG.Engine.Achievements.bump(self.partyState, "playtime", wholeSec);
        }
        if (self.mode === "world") {
          self._achvClock += dt;
          if (self._achvClock >= 0.75 || (self.world && self.world.achievementDirty)) {
            self._achvClock = 0;
            if (self.world) self.world.achievementDirty = false;
            self._checkAchievements();
          }
        }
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
        } else if (self.transitionUI && self.transitionUI.isBlocking()) {
          // E28 (D52, revised) — the black curtain is up: the world is frozen and the canvas
          // keeps the last frame of the OLD area through the fade-out (no render here); from
          // the 200 ms fade-in on, the engine's new area is painted under the lifting black.
          var tPhase = self.transitionUI.tick(dt);
          if (tPhase === "fade_in") self.worldRenderer.render(self.world, 0);
        } else {
          // E28 (revised): the title phase is NOT blocking — you can walk while it lingers,
          // the machine just keeps its clock running until the CSS fade-out is done.
          if (self.transitionUI && self.transitionUI.isRunning()) self.transitionUI.tick(dt);
          var modalOpen = self.ui.isAnyModalOpen();
          var prevTileKey = self.world.getLeader().tx + "," + self.world.getLeader().ty + ":" + self.world.areaType + ":" + self.world.currentInstanceId;
          var worldEvent = self.world.update(dt, modalOpen ? null : self.keys, modalOpen ? { modalOpen: true } : null);
          // One sink for every event — battle, vendor, area veil (D88).
          self.handleWorldEvent(worldEvent);
          // E28 (D52) — an area change starts the fade; hold this frame's render so the
          // 250 ms fade-out plays over the area the player is leaving (instant when
          // prefers-reduced-motion is set: begin() returns false and we render as usual).
          if (!(self.transitionUI && self.transitionUI.isBlocking())) {
            // T0128: a blocking modal covers the canvas — keep the simulation alive
            // but throttle the WebGL world render to <= 10 FPS while it is open.
            if (modalOpen) {
              if (ts - self._lastModalRender >= MODAL_RENDER_MS) {
                self._lastModalRender = ts;
                self.worldRenderer.render(self.world, 0);
              }
            } else {
              self._lastModalRender = 0;
              self.worldRenderer.render(self.world, 0);
            }
          }

          // E8 — gathering: autosave when the session starts / stops, live pill countdown.
          var gather = self.world.gathering;
          var gatherKey = gather ? gather.glyph + "@" + gather.tx + "," + gather.ty + ":" + gather.instanceId : "";
          if (gatherKey !== self._lastGatherKey) {
            self._lastGatherKey = gatherKey;
            self._autosave("gather");
          }
          self._updateGatherPill();

      // F0047 — limited running stamina & tiny world stamina bar
      self._updateStamina(dt);

      if (worldEvent && worldEvent.type === "gather_yield") self._autosave("gather");

          var areaKey = self._areaKey();
          if (areaKey !== self._lastAreaKey) {
            self._lastAreaKey = areaKey;
            self._autosave("area_change");
          }
          // T0128: the area BGM sync left the per-frame rAF path — it runs on boot
          // (first resolved frame, _lastMusicKey starts null), on every area change
          // and on battle exit (returnToWorld's own call); _lastMusicKey is separate
          // from _lastAreaKey so _autosave()'s write can never suppress a switch.
          if (areaKey !== self._lastMusicKey) {
            self._lastMusicKey = areaKey;
            if (typeof self._syncMusicForArea === "function") self._syncMusicForArea();
          }

          var nextTileKey = self.world.getLeader().tx + "," + self.world.getLeader().ty + ":" + self.world.areaType + ":" + self.world.currentInstanceId;
          // handleWorldEvent() already re-rendered for events; a bare step still refreshes the HUD.
          if (!worldEvent && prevTileKey !== nextTileKey) self.ui.renderAll();
        }
      } else if (self.engine) {
        self.battleRenderer.update(dt);
        self.battleRenderer.render(self.engine);
      }

      self._syncDevStamp(dt);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };

  window.addEventListener("DOMContentLoaded", function () {
    RPG.app = new GameApp();
  });
})((window.RPG = window.RPG || {}));
