(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // E39 "Lantern Warden Ledger" (D170–D172) — quest engine (pure: no DOM, no canvas, no timers).
  // The 8 entries live in src/data/quests.js. Every entry reads a DURABLE counter the save
  // already keeps, so nothing new is persisted: evaluation is derived (SAVE_SCHEMA stays 4).
  //   rows / rowById                 — the table
  //   valueFor(row, partyState, meta) — what the entry's counter reads right now
  //   targetFor(row)                 — how much closes it
  //   progressFor(row, partyState, meta) — { value, target, shownValue, shownTarget, pct, met }
  //   evaluate(partyState, meta)     — the chain: entries close IN ORDER; the first open one
  //                                    is active, everything after it is sealed (locked)
  //   snapshot(partyState, meta)     — the Journal view model
  //   doneIds / doneCount / mainDone — the counters src/engine/achievements.js reads
  //                                    (statKey "questsDone", targetKey "questsTotal")
  // D171: mainDone is the closing entry (The False Demiurge slain) — main.js _checkQuests()
  // flips meta.campaignComplete through setRiftOpen(true) the moment it closes.

  function rows() {
    var t = RPG.Data && RPG.Data.QUESTS;
    return (t && t.length) ? t : [];
  }

  function rowById(id) {
    var list = rows();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function nonNeg(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) return 0;
    return n;
  }

  // What the entry's counter reads right now. areaVisited / speciesSlain are quest-local
  // keys over the same durable stats the Trophies read; everything else delegates to
  // RPG.Engine.Achievements.valueFor so the two systems can never disagree on a number.
  function valueFor(row, partyState, meta) {
    if (!row) return 0;
    var stats = (partyState && partyState.stats) || {};
    if (row.statKey === "areaVisited") {
      var visited = Array.isArray(stats.areasVisited) ? stats.areasVisited : [];
      return (row.areaKey && visited.indexOf(String(row.areaKey)) !== -1) ? 1 : 0;
    }
    if (row.statKey === "speciesSlain") {
      var killed = (stats.speciesKilled && typeof stats.speciesKilled === "object") ? stats.speciesKilled : {};
      return (row.speciesId && killed[row.speciesId]) ? 1 : 0;
    }
    var A = RPG.Engine && RPG.Engine.Achievements;
    if (A && A.valueFor) return A.valueFor(row.statKey, partyState, meta);
    return 0;
  }

  function targetFor(row) {
    if (!row) return 0;
    if (row.targetKey === "questsTotal") return rows().length;
    return nonNeg(row.target);
  }

  function progressFor(row, partyState, meta) {
    var value = nonNeg(valueFor(row, partyState, meta));
    var target = targetFor(row);
    var pct = target > 0 ? Math.max(0, Math.min(100, Math.round((value / target) * 100))) : 0;
    return {
      value: value,
      target: target,
      shownValue: Math.floor(Math.min(value, target)),
      shownTarget: Math.floor(target),
      pct: pct,
      met: target > 0 && value >= target
    };
  }

  // The chain: walk the entries in order. While every entry above is closed, a met counter
  // closes this one; the first unmet entry is the active one and everything after it is
  // sealed — even when its own counter is already met (it closes on the next check).
  function evaluate(partyState, meta) {
    var list = rows().slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var entries = [];
    var doneIds = [];
    var activeId = null;
    var chainOpen = true;
    list.forEach(function (row) {
      var p = progressFor(row, partyState, meta);
      var state;
      if (chainOpen && p.met) {
        state = "done";
        doneIds.push(row.id);
      } else if (chainOpen) {
        state = "active";
        activeId = row.id;
        chainOpen = false;
      } else {
        state = "locked";
      }
      entries.push({
        id: row.id,
        order: row.order,
        chapter: row.chapter,
        name: row.name,
        giver: row.giver || "",
        description: row.description,
        glyph: row.glyph,
        label: row.label || "",
        statKey: row.statKey,
        main: !!row.main,
        value: p.value,
        target: p.target,
        shownValue: p.shownValue,
        shownTarget: p.shownTarget,
        pct: p.pct,
        met: p.met,
        done: state === "done",
        state: state
      });
    });
    var mainRow = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].main) { mainRow = list[i]; break; }
    }
    if (!mainRow) mainRow = list.length ? list[list.length - 1] : null;
    var mainDone = !!(mainRow && doneIds.indexOf(mainRow.id) !== -1);
    // The durable flag behind the north Phenomenon Gate (E3 layer B, D16): true when the
    // closing entry is closed or when Dev Tools / an older save already set it.
    var campaignComplete = !!(mainDone || (meta && meta.campaignComplete === true));
    return {
      total: entries.length,
      done: doneIds.length,
      entries: entries,
      doneIds: doneIds,
      activeId: activeId,
      mainId: mainRow ? mainRow.id : null,
      mainDone: mainDone,
      campaignComplete: campaignComplete
    };
  }

  function snapshot(partyState, meta) {
    return evaluate(partyState, meta);
  }

  function doneIds(partyState, meta) {
    return evaluate(partyState, meta).doneIds;
  }

  function doneCount(partyState, meta) {
    return evaluate(partyState, meta).done;
  }

  function mainDone(partyState, meta) {
    return evaluate(partyState, meta).mainDone;
  }

  RPG.Engine.Quests = {
    rows: rows,
    rowById: rowById,
    valueFor: valueFor,
    targetFor: targetFor,
    progressFor: progressFor,
    evaluate: evaluate,
    snapshot: snapshot,
    doneIds: doneIds,
    doneCount: doneCount,
    mainDone: mainDone
  };
})((window.RPG = window.RPG || {}));
