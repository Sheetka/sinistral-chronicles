(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E39 "Lantern Warden Ledger" (D170–D172) — the authored quest table (8 entries).
  // Pure data: no DOM, no canvas, no timers.
  //
  // The Ledger is the Lantern Wardens' list of errands for a new watch-squad. Every entry
  // reads a DURABLE counter the save already keeps (partyState.stats / areasVisited /
  // speciesKilled — the E36 counters), so progress and completion are DERIVED, never
  // stored: no new save field, SAVE_SCHEMA stays 4 (D208 precedent — defensive defaults).
  // Entries close in order (order 1 → 8 — entry N only closes once 1..N-1 are closed) and
  // the closing entry (main: true) flips meta.campaignComplete = true (D171 → the north
  // Phenomenon Gate answers; the Dev Tools Rift switch stays for testing).
  //
  // Row shape:
  //   id           stable key ("q01".."q08")
  //   order        1..8 — the chain order
  //   chapter      roman numeral shown in the Journal
  //   name         the entry's title
  //   giver        who wrote it into the Ledger (display only)
  //   description  the charge, in the Wardens' dry register
  //   glyph        text glyph only — no PNG art
  //   statKey      which counter the engine reads (see src/engine/quests.js valueFor):
  //                a shared E36 stat key, or the quest-local areaVisited / speciesSlain
  //   areaKey      areaVisited only — "instance:<id>" the party must have entered
  //   speciesId    speciesSlain only — a monster species the party must have slain
  //   target       the value that closes the entry
  //   label        short progress wording beside the bar
  //   main         true on the closing entry — its completion flips meta.campaignComplete
  var QUESTS = [
    {
      id: "q01",
      order: 1,
      chapter: "I",
      name: "The Unlit Road",
      giver: "The Lantern Wardens",
      description: "Walk a hundred steps under Malkuth's sky. A lantern that never leaves the shelf never learns to gutter.",
      glyph: "➤",
      statKey: "steps",
      target: 100,
      label: "Steps walked"
    },
    {
      id: "q02",
      order: 2,
      chapter: "II",
      name: "The Walled Lamp",
      giver: "Selina, the Elcid watch",
      description: "Enter Elcid Village. Keep your lanterns lit past the walls — the watch wants to see who is carrying one.",
      glyph: "⌂",
      statKey: "areaVisited",
      areaKey: "instance:instance_elcid",
      target: 1,
      label: "Elcid Village visited"
    },
    {
      id: "q03",
      order: 3,
      chapter: "III",
      name: "Where the Boughs Whisper",
      giver: "The Woods Ranger",
      description: "Walk into Whispering Woods. Something beneath those boughs has learned to walk back — engage it carefully, or not at all.",
      glyph: "♣",
      statKey: "areaVisited",
      areaKey: "instance:instance_woods",
      target: 1,
      label: "Whispering Woods entered"
    },
    {
      id: "q04",
      order: 4,
      chapter: "IV",
      name: "Bones That Refuse",
      giver: "The Lantern Wardens",
      description: "Defeat 5 monsters of the Phenomena. They do not stay down on their own — that is the whole trouble.",
      glyph: "⚔",
      statKey: "kills",
      target: 5,
      label: "Monsters defeated"
    },
    {
      id: "q05",
      order: 5,
      chapter: "V",
      name: "What the Dead Left Behind",
      giver: "The Lantern Wardens",
      description: "Open 2 chests. What earlier Wardens carried, they carried no further.",
      glyph: "▣",
      statKey: "chestsOpened",
      target: 2,
      label: "Chests opened"
    },
    {
      id: "q06",
      order: 6,
      chapter: "VI",
      name: "A Steady Hand",
      giver: "Master Tubal",
      description: "Forge your first item at the Elcid hearth. Bring your own ore — the fire is not free, and neither is my patience.",
      glyph: "⚒",
      statKey: "crafted",
      target: 1,
      label: "Items forged"
    },
    {
      id: "q07",
      order: 7,
      chapter: "VII",
      name: "The Peak's Shadow",
      giver: "The Lantern Wardens",
      description: "Enter Sinistral Peak. The tower was found kneeling; whatever it kneels to is still inside.",
      glyph: "▲",
      statKey: "areaVisited",
      areaKey: "instance:instance_tower",
      target: 1,
      label: "Sinistral Peak entered"
    },
    {
      id: "q08",
      order: 8,
      chapter: "VIII",
      name: "The Ledger Closed",
      giver: "The Lantern Wardens",
      description: "Defeat The False Demiurge at Sinistral Peak. Close the Ledger, and the north Phenomenon Gate answers.",
      glyph: "♛",
      statKey: "speciesSlain",
      speciesId: "hollow_sovereign",
      target: 1,
      label: "The False Demiurge defeated",
      main: true
    }
  ];

  function getQuest(id) {
    for (var i = 0; i < QUESTS.length; i++) {
      if (QUESTS[i].id === id) return QUESTS[i];
    }
    return null;
  }

  RPG.Data.QUESTS = QUESTS;
  RPG.Data.getQuest = getQuest;
})((window.RPG = window.RPG || {}));
