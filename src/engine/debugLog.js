(function () {
  "use strict";
  var RPG = (typeof window !== "undefined" ? (window.RPG = window.RPG || {}) : {});
  var MAX_ENTRIES = 200;
  var CATS = ["world", "battle", "assets", "perf", "error"];
  var _buf = [];
  var _listeners = [];
  var _consoleEnabled = { world: false, battle: false, assets: false, perf: false, error: true };
  var _lastSpikeAt = 0;

  function _push(level, cat, msg, data) {
    var entry = {
      ts: new Date().toISOString().slice(11, 23),
      level: level || "info",
      cat: CATS.indexOf(cat) >= 0 ? cat : "world",
      msg: String(msg == null ? "" : msg)
    };
    if (data !== undefined) entry.data = data;
    _buf.push(entry);
    if (_buf.length > MAX_ENTRIES) _buf.shift();

    if (entry.level === "error" || entry.level === "warn" || _consoleEnabled[entry.cat]) {
      if (typeof console !== "undefined") {
        var fn = entry.level === "error" ? console.error : (entry.level === "warn" ? console.warn : console.log);
        if (typeof fn === "function") {
          if (data !== undefined) fn.call(console, "[" + entry.cat + "] " + entry.msg, data);
          else fn.call(console, "[" + entry.cat + "] " + entry.msg);
        }
      }
    }
    for (var i = 0; i < _listeners.length; i++) {
      try { _listeners[i](entry); } catch (_) {}
    }
    return entry;
  }

  function formatAll() {
    var ver = (RPG.VERSION || (RPG.Meta && RPG.Meta.version) || "unknown");
    var out = ["Sinistral Chronicles Debug Log (" + ver + ") — " + _buf.length + " entries"];
    for (var i = 0; i < _buf.length; i++) {
      var e = _buf[i];
      var line = e.ts + " [" + e.level.toUpperCase() + "] [" + e.cat + "] " + e.msg;
      if (e.data !== undefined) {
        try { line += " " + JSON.stringify(e.data); } catch (_) {}
      }
      out.push(line);
    }
    return out.join("\n");
  }

  function installErrorHooks() {
    if (typeof window === "undefined" || !window.addEventListener) return;
    if (window._rpgDebugHooksInstalled) return;
    window._rpgDebugHooksInstalled = true;
    window.addEventListener("error", function (ev) {
      _push("error", "error", (ev && ev.message) || "Uncaught error", {
        src: ev && ev.filename, line: ev && ev.lineno, col: ev && ev.colno
      });
    });
    window.addEventListener("unhandledrejection", function (ev) {
      var r = ev && ev.reason;
      _push("error", "error", "Unhandled rejection: " + (r && r.message ? r.message : String(r)));
    });
  }

  var DebugLog = {
    MAX_ENTRIES: MAX_ENTRIES,
    CATEGORIES: CATS,
    log: function (cat, msg, data) { return _push("info", cat, msg, data); },
    warn: function (cat, msg, data) { return _push("warn", cat, msg, data); },
    error: function (cat, msg, data) { return _push("error", cat, msg, data); },
    frameDelta: function (dtMs) {
      if (dtMs > 100) {
        var now = Date.now();
        if (now - _lastSpikeAt >= 1500) {
          _lastSpikeAt = now;
          _push("warn", "perf", "Frame spike: " + Math.round(dtMs) + " ms");
        }
      }
    },
    getEntries: function (cat) {
      if (!cat) return _buf.slice();
      return _buf.filter(function (e) { return e.cat === cat; });
    },
    clear: function () { _buf.length = 0; },
    setConsoleCategory: function (cat, on) {
      if (CATS.indexOf(cat) >= 0) _consoleEnabled[cat] = !!on;
    },
    getConsoleCategories: function () {
      var copy = {};
      for (var i = 0; i < CATS.length; i++) copy[CATS[i]] = _consoleEnabled[CATS[i]];
      return copy;
    },
    formatAll: formatAll,
    subscribe: function (fn) {
      if (typeof fn === "function") _listeners.push(fn);
      return function () {
        var idx = _listeners.indexOf(fn);
        if (idx >= 0) _listeners.splice(idx, 1);
      };
    },
    installErrorHooks: installErrorHooks
  };

  RPG.DebugLog = DebugLog;
  installErrorHooks();
})();
