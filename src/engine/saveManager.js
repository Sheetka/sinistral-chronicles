(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // Save persistence (Promise-based, zero dependencies, durable-only snapshots).
  // - Fixed storage key across releases; the envelope carries schema + gameVersion + revision.
  // - SAVE_POLICY decides when an old save is treated as stale:
  //     "reset-on-any-version"   -> full RPG.VERSION.tag must match
  //     "reset-on-schema-change" -> only the envelope schema must match (current since v0.7.0, schema 4)
  // - STALE_SAVE_POLICY decides what happens to a stale save: "delete" (current) | "keep".
  // --- Header comment contract (T0150) ---------------------------------------
  // any new persisted field must pick a lifecycle class and be added to SAVE_SECTIONS
  // (no SAVE_SCHEMA bump required for classification).
  //
  // Lifecycle classes:
  //   "core"     — Campaign Chunk / permanent player progress (never purged by frontier resets).
  //   "frontier" — Peripheral-zone state that resets each TTL epoch (8-week seasons, Q9); regenerates deterministically from (masterSeed, ttlEpoch, chunkX, chunkY) and must never be long-persisted.
  //   "instance" — Private-instance state keyed by instance id (the future solo-campaign hub copy; per-instance openedChestsByInstance / defeatedMonstersByInstance already follow this shape).

  var SAVE_KEY = "sinistral.save.v1";
  var SAVE_BACKUP_KEY = "sinistral.save.v1.backup";
  var SAVE_SCHEMA = 4; // E38 (D169): the gear temper level rides on the gear instance (+ the forge counters)
  var SAVE_POLICY = "reset-on-schema-change";
  var STALE_SAVE_POLICY = "delete";

  // --- Save lifecycle classification (T0150) -----------------------------------
  // Any new persisted field must pick a lifecycle class and be added to SAVE_SECTIONS
  // (no SAVE_SCHEMA bump required for classification). Classes:
  //   "core"     — Campaign Chunk / permanent player progress (never purged by frontier resets).
  //   "frontier" — Peripheral-zone state that resets each TTL epoch; regenerates from (masterSeed, ttlEpoch, chunkX, chunkY); never long-persisted.
  //   "instance" — Private-instance state keyed by instance id (openedChestsByInstance, defeatedMonstersByInstance shape).
  // The classification lives beside SAVE_SCHEMA and does not ride in the save envelope itself.
  var SAVE_SECTIONS = {
    // party (permanent campaign progress)
    "party.activeIds":        { cls: "core",    reason: "Active party slots — permanent campaign progress" },
    "party.roster":           { cls: "core",    reason: "Hero roster with levels/gear — permanent campaign progress" },
    "party.leaderId":         { cls: "core",    reason: "Leader hero id — permanent campaign progress" },
    "party.leaderLocked":     { cls: "core",    reason: "Leader lock flag — permanent campaign progress" },
    "party.companionMonster": { cls: "core",    reason: "Companion monster slot — permanent campaign progress" },
    "party.monsterStable":    { cls: "core",    reason: "Captured monster stable — permanent campaign progress" },
    "party.inventory":        { cls: "core",    reason: "Party inventory items — permanent campaign progress" },
    "party.bag":              { cls: "core",    reason: "Bag contents — permanent campaign progress" },
    "party.bagOrder":         { cls: "core",    reason: "Bag ordering — permanent campaign progress" },
    "party.gold":             { cls: "core",    reason: "Gold currency — permanent campaign progress" },
    "party.stats":            { cls: "core",    reason: "Party aggregate stats — permanent campaign progress" },
    "party.achievements":     { cls: "core",    reason: "Achievement unlocks — permanent campaign progress" },
    "party.talents":          { cls: "core",    reason: "Talent/Scar tree state — permanent campaign progress" },
    "party.bestiary":         { cls: "core",    reason: "Bestiary entries — permanent campaign progress" },

    // world (overworld/instance position + per-instance state)
    "world.areaType":            { cls: "core",    reason: "Current area type (overworld/instance) — session anchor" },
    "world.currentInstanceId":   { cls: "instance", reason: "Current instance id — per-instance context" },
    "world.leader":              { cls: "core",    reason: "Leader position/facing — session anchor" },
    "world.overworldReturnPos":  { cls: "core",    reason: "Overworld return position — permanent anchor" },
    "world.defeatedMonstersByInstance": { cls: "instance", reason: "Per-instance monster defeat flags — instance-scoped" },
    "world.openedChestsByInstance":     { cls: "instance", reason: "Per-instance chest open flags — instance-scoped" },

    // meta (game-level state)
    "meta.mode":              { cls: "core",    reason: "Campaign/endgame mode — permanent game mode" },
    "meta.campaignParty":     { cls: "core",    reason: "Campaign drawer party — permanent drawer state" },
    "meta.lifeSkills":        { cls: "core",    reason: "Life skill levels/XP — permanent character progression" },
    "meta.gathering":         { cls: "core",    reason: "Active gathering session — persists across sessions for offline accrual" },
    "meta.runState":          { cls: "core",    reason: "Phenomenon run state (seed/depth/floor) — campaign run progress" },
    "meta.campaignComplete":  { cls: "core",    reason: "Campaign completion flag — permanent campaign progress" },
    "meta.phenomenon":        { cls: "core",    reason: "Phenomenon records (best scores, personal bests, blue claims) — permanent" },
    "meta.idleSync":          { cls: "core",    reason: "Canonical clock ledger + faction deltas — permanent offline state" },
    "meta.factionWeight":     { cls: "core",    reason: "Four ideological weight meters — permanent campaign progress" }
  };

  var storageBackend = null;
  var memoryStorage = null;

  function memoryShim() {
    if (!memoryStorage) {
      var map = {};
      memoryStorage = {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
        setItem: function (k, v) { map[k] = String(v); },
        removeItem: function (k) { delete map[k]; }
      };
    }
    return memoryStorage;
  }

  function getStorage() {
    if (storageBackend) return storageBackend;
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem("sinistral.probe", "1");
        window.localStorage.removeItem("sinistral.probe");
        return window.localStorage;
      }
    } catch (e) {
      // Private mode / blocked storage -> silent in-memory fallback so the game still runs.
    }
    return memoryShim();
  }

  function setStorage(backend) {
    storageBackend = backend || null;
  }

  function readRaw(key) {
    try { return getStorage().getItem(key); } catch (e) { return null; }
  }

  function writeRaw(key, value) {
    try { getStorage().setItem(key, value); return true; } catch (e) { return false; }
  }

  function removeRaw(key) {
    try { getStorage().removeItem(key); return true; } catch (e) { return false; }
  }

  function currentVersionTag() {
    return (RPG.VERSION && RPG.VERSION.tag) || "dev";
  }

  function parseEnvelope(text) {
    if (!text) return null;
    try {
      var env = JSON.parse(text);
      if (!env || typeof env !== "object") return null;
      if (!env.party || typeof env.party !== "object") return null;
      if (!env.world || typeof env.world !== "object") return null;
      return env;
    } catch (e) {
      return null;
    }
  }

  function isCompatible(envelope) {
    if (!envelope) return false;
    if (envelope.schema !== SAVE_SCHEMA) return false;
    if (SAVE_POLICY === "reset-on-any-version") return envelope.gameVersion === currentVersionTag();
    return true;
  }

  // --- Save Code helpers (base64 of URI-encoded JSON, fully dependency free) ---
  var B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

  function toBase64(ascii) {
    var out = "";
    var bytes = [];
    var i;
    for (i = 0; i < ascii.length; i++) bytes.push(ascii.charCodeAt(i) & 0xff);
    for (i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i];
      var b1 = bytes[i + 1];
      var b2 = bytes[i + 2];
      out += B64_CHARS.charAt(b0 >> 2);
      out += B64_CHARS.charAt(((b0 & 3) << 4) | ((b1 === undefined ? 0 : b1) >> 4));
      out += b1 === undefined ? "=" : B64_CHARS.charAt(((b1 & 15) << 2) | ((b2 === undefined ? 0 : b2) >> 6));
      out += b2 === undefined ? "=" : B64_CHARS.charAt(b2 & 63);
    }
    return out;
  }

  function fromBase64(b64) {
    var clean = String(b64 || "").replace(/[^A-Za-z0-9+/]/g, "");
    var out = "";
    var buffer = 0;
    var bits = 0;
    for (var i = 0; i < clean.length; i++) {
      var idx = B64_CHARS.indexOf(clean.charAt(i));
      if (idx < 0) continue;
      buffer = (buffer << 6) | idx;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        out += String.fromCharCode((buffer >> bits) & 0xff);
      }
    }
    return out;
  }

  // --- Public API (always Promise-based) --------------------------------------
  // -> { exists, compatible, envelope, source: "primary"|"backup" }
  function peek() {
    return Promise.resolve().then(function () {
      var primary = parseEnvelope(readRaw(SAVE_KEY));
      if (primary) return { exists: true, compatible: isCompatible(primary), envelope: primary, source: "primary" };
      var backup = parseEnvelope(readRaw(SAVE_BACKUP_KEY));
      if (backup) return { exists: true, compatible: isCompatible(backup), envelope: backup, source: "backup" };
      return { exists: false, compatible: false, envelope: null, source: null };
    });
  }

  // snapshot: { party, world, meta } -> { ok, revision, savedAt }
  function save(snapshot) {
    return Promise.resolve().then(function () {
      if (!snapshot || !snapshot.party || !snapshot.world) return { ok: false, reason: "invalid_snapshot" };
      var prevRaw = readRaw(SAVE_KEY);
      var prev = parseEnvelope(prevRaw);
      var revision = prev && typeof prev.revision === "number" ? prev.revision + 1 : 1;
      var envelope = {
        schema: SAVE_SCHEMA,
        gameVersion: currentVersionTag(),
        savedAt: Date.now(),
        revision: revision,
        party: snapshot.party,
        world: snapshot.world,
        // E10a — game-level meta (mode + campaign drawer) sits beside the party,
        // never inside it: E3's run state must survive a party swap.
        // E8 adds meta.lifeSkills (per-hero skill state) + meta.gathering (idle session).
        meta: (snapshot.meta && typeof snapshot.meta === "object")
          ? snapshot.meta
          : { mode: "campaign", campaignParty: null, lifeSkills: null, gathering: null }
      };
      if (prev) writeRaw(SAVE_BACKUP_KEY, prevRaw);
      var ok = writeRaw(SAVE_KEY, JSON.stringify(envelope));
      return ok ? { ok: true, revision: revision, savedAt: envelope.savedAt } : { ok: false, reason: "write_failed" };
    });
  }

  // -> { ok, envelope, source } | { ok: false, reason: "no_save"|"stale_version" }
  function load() {
    return Promise.resolve().then(function () {
      var primary = parseEnvelope(readRaw(SAVE_KEY));
      if (primary && isCompatible(primary)) return { ok: true, envelope: primary, source: "primary" };
      var backup = parseEnvelope(readRaw(SAVE_BACKUP_KEY));
      if (backup && isCompatible(backup)) return { ok: true, envelope: backup, source: "backup" };
      if (primary || backup) return { ok: false, reason: "stale_version" };
      return { ok: false, reason: "no_save" };
    });
  }

  function clear() {
    return Promise.resolve().then(function () {
      removeRaw(SAVE_KEY);
      removeRaw(SAVE_BACKUP_KEY);
      return { ok: true };
    });
  }

  // -> "SC1:<base64>" ("" when there is nothing to export)
  function exportCode() {
    return Promise.resolve().then(function () {
      var envelope = parseEnvelope(readRaw(SAVE_KEY)) || parseEnvelope(readRaw(SAVE_BACKUP_KEY));
      if (!envelope) return "";
      return "SC1:" + toBase64(encodeURIComponent(JSON.stringify(envelope)));
    });
  }

  // -> { ok } | { ok: false, reason: "bad_code"|"schema_mismatch"|"stale_version"|"write_failed" }
  function importCode(code) {
    return Promise.resolve().then(function () {
      var raw = String(code || "").trim();
      if (raw.indexOf("SC1:") !== 0) return { ok: false, reason: "bad_code" };
      var json;
      try {
        json = decodeURIComponent(fromBase64(raw.slice(4)));
      } catch (e) {
        return { ok: false, reason: "bad_code" };
      }
      var envelope = parseEnvelope(json);
      if (!envelope) return { ok: false, reason: "bad_code" };
      if (envelope.schema !== SAVE_SCHEMA) return { ok: false, reason: "schema_mismatch" };
      if (!isCompatible(envelope)) return { ok: false, reason: "stale_version" };
      if (!writeRaw(SAVE_KEY, JSON.stringify(envelope))) return { ok: false, reason: "write_failed" };
      return { ok: true, envelope: envelope };
    });
  }

  RPG.Engine.SaveManager = {
    KEY: SAVE_KEY,
    BACKUP_KEY: SAVE_BACKUP_KEY,
    SCHEMA: SAVE_SCHEMA,
    SAVE_POLICY: SAVE_POLICY,
    STALE_SAVE_POLICY: STALE_SAVE_POLICY,
    SAVE_SECTIONS: SAVE_SECTIONS,
    sectionClassOf: function (key) {
      var entry = SAVE_SECTIONS[key];
      return entry ? entry.cls : null;
    },
    setStorage: setStorage,
    currentVersionTag: currentVersionTag,
    isCompatible: isCompatible,
    peek: peek,
    save: save,
    load: load,
    clear: clear,
    exportCode: exportCode,
    importCode: importCode
  };
})((window.RPG = window.RPG || {}));
