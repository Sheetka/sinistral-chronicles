(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E36 (D151–D154) — "Trophies of Alefia": the goal table (16 shipped with E36, +4 with
  // E4/E5's Phenomenon, +2 with E10b's character creator, +3 with E52's Field-Kit/campfire,
  // +2 with E57's affinity chart, +3 with E53's Read the Tell, +1 with E68's canonical
  // clock, +2 with E64's conviction ladders, +2 with E56's Earned Clarity, +4 with E38's
  // Forge & Hearth, +2 with E39's Lantern Warden Ledger → 41 goals).
  // Pure data: no DOM, no canvas, no timers.
  //
  // Durable state (party snapshot, SAVE_SCHEMA 3):
  //   partyState.stats        { kills, catches, steps, playtime, goldEarned, chestsOpened,
  //                             heroesCreated, revives, campfires, flawlessFloors,
  //                             weakHits, absorbSeen, staggers, heaviesBroken, companionWeakHits,
  //                             weakDiscovered, weakRevealed, crafted, gearUpgrades,
  //                             speciesKilled: { [monsterId]: true }, areasVisited: [areaKey],
  //                             recipesCrafted: [recipeId] }
  //   partyState.achievements [achievementId]  — one entry per unlocked trophy
  //
  // Row shape:
  //   id           stable key stored in partyState.achievements
  //   name         title in the Trophies window (a secret row shows "???" until unlocked)
  //   description  one-line goal text
  //   glyph        text glyph only — no PNG art is generated for trophies (D153)
  //   statKey      which value the engine reads (see src/engine/achievements.js valueFor)
  //   target       the value that unlocks it (targetKey overrides when data-driven)
  //   label        short progress wording beside the bar
  //   scale        optional display divisor (playtime is stored in seconds, shown in minutes)
  //   secret       true -> shown as ??? until unlocked (D152)
  // Every trophy is worth exactly 1 skill-tree point (E13, D150).
  var ACHIEVEMENTS = [
    {
      id: "first_blood",
      name: "First Blood",
      description: "Defeat your first monster.",
      glyph: "⚔",
      statKey: "kills",
      target: 1,
      label: "Monsters defeated"
    },
    {
      id: "slayers_oath",
      name: "Slayer's Oath",
      description: "Defeat 50 monsters.",
      glyph: "☠",
      statKey: "kills",
      target: 50,
      label: "Monsters defeated"
    },
    {
      id: "wanderer",
      name: "Wanderer",
      description: "Take 1,000 steps across Malkuth.",
      glyph: "➤",
      statKey: "steps",
      target: 1000,
      label: "Steps taken"
    },
    {
      id: "pathfinder",
      name: "Pathfinder",
      description: "Take 5,000 steps across Malkuth.",
      glyph: "✦",
      statKey: "steps",
      target: 5000,
      label: "Steps taken"
    },
    {
      id: "new_friend",
      name: "New Friend",
      description: "Catch your first monster.",
      glyph: "♥",
      statKey: "catches",
      target: 1,
      label: "Monsters caught"
    },
    {
      id: "stable_keeper",
      name: "Stable Keeper",
      description: "Catch 5 monsters.",
      glyph: "✿",
      statKey: "catches",
      target: 5,
      label: "Monsters caught"
    },
    {
      id: "coin_purse",
      name: "Coin Purse",
      description: "Earn 1,000 gold.",
      glyph: "◈",
      statKey: "goldEarned",
      target: 1000,
      label: "Gold earned"
    },
    {
      id: "merchants_favourite",
      name: "Merchant's Favourite",
      description: "Earn 10,000 gold.",
      glyph: "♦",
      statKey: "goldEarned",
      target: 10000,
      label: "Gold earned"
    },
    {
      id: "curious_fingers",
      name: "Curious Fingers",
      description: "Open your first chest.",
      glyph: "▣",
      statKey: "chestsOpened",
      target: 1,
      label: "Chests opened"
    },
    {
      id: "treasure_hunter",
      name: "Treasure Hunter",
      description: "Open 10 chests.",
      glyph: "✹",
      statKey: "chestsOpened",
      target: 10,
      label: "Chests opened"
    },
    {
      id: "seasoned",
      name: "Seasoned",
      description: "Raise a hero to level 10.",
      glyph: "★",
      statKey: "heroLevel",
      target: 10,
      label: "Highest hero level"
    },
    {
      id: "well_equipped",
      name: "Well Equipped",
      // The party starts with a full 17-piece loadout (party.js), so the collector goal sits
      // above the starting kit — Maren the Provisioner in Elcid restocks gear for repeat buys.
      description: "Own 25 pieces of gear.",
      glyph: "◆",
      statKey: "gearOwned",
      target: 25,
      label: "Gear pieces owned"
    },
    {
      id: "alefia_explorer",
      // E51 (D249) — display name only: the id `alefia_explorer` is the save key and stays.
      name: "Malkuth Explorer",
      description: "Visit every area of Malkuth.",
      glyph: "❖",
      statKey: "areas",
      target: 4,
      targetKey: "areasTotal",
      label: "Areas visited"
    },
    {
      id: "master_gatherer",
      name: "Master Gatherer",
      description: "Reach level 5 in any life skill.",
      glyph: "⚒",
      statKey: "skillMax",
      target: 5,
      label: "Highest life-skill level"
    },
    {
      id: "bestiary_keeper",
      name: "Bestiary Keeper",
      description: "Win battles against 5 different monster species.",
      glyph: "☼",
      statKey: "species",
      target: 5,
      label: "Monster species faced",
      secret: true
    },
    {
      id: "dedicated",
      name: "Dedicated",
      description: "Play for one hour in total.",
      glyph: "☾",
      statKey: "playtime",
      target: 3600,
      scale: 60,
      label: "Minutes played",
      secret: true
    },
    // E4/E5 (D151 scan): the Phenomenon — the rift's repeatable descent. Their progress lives
    // in meta.phenomenon (totalFloorsCleared / bestFloor / blueFound / bestScore).
    {
      id: "rift_walker",
      name: "Rift Walker",
      description: "Clear your first Phenomenon floor.",
      glyph: "⛩",
      statKey: "phenomenonFloors",
      target: 1,
      label: "Phenomenon floors cleared"
    },
    {
      id: "deep_descent",
      name: "Deep Descent",
      description: "Reach floor 10 of the Phenomenon.",
      glyph: "⇓",
      statKey: "phenomenonFloor",
      target: 10,
      label: "Deepest Phenomenon floor"
    },
    {
      id: "azure_hoard",
      name: "Azure Hoard",
      description: "Carry a Blue-chest treasure out of the Phenomenon.",
      glyph: "✵",
      statKey: "phenomenonBlue",
      target: 1,
      label: "Blue treasures found",
      secret: true
    },
    {
      id: "phenomenon_champion",
      name: "Phenomenon Champion",
      description: "Bank a Phenomenon run score of 1,000.",
      glyph: "♛",
      statKey: "phenomenonBest",
      target: 1000,
      label: "Best run score",
      secret: true
    },
    // E10b (D151 scan): the endgame character creator — a hero forged in the Creator UI.
    {
      id: "forged_hero",
      name: "Forge a Hero",
      description: "Create your own hero in the Character Creator.",
      glyph: "✧",
      statKey: "heroesCreated",
      target: 1,
      label: "Heroes created"
    },
    {
      id: "hero_maker",
      name: "Hero Maker",
      description: "Create 6 heroes of your own.",
      glyph: "❂",
      statKey: "heroesCreated",
      target: 6,
      label: "Heroes created"
    },
    // E52 (D151 scan): the Sheol Field-Kit, Tether Pull and the campfire pauses.
    {
      id: "tether_mended",
      name: "Tether Mended",
      description: "Revive a fallen hero with Brass Lamp Oil.",
      glyph: "✚",
      statKey: "revives",
      target: 1,
      label: "Heroes revived in battle"
    },
    {
      id: "campfire_embers",
      name: "Embers in the Dark",
      description: "Rest at a campfire inside the Phenomenon.",
      glyph: "♨",
      statKey: "campfires",
      target: 1,
      label: "Campfire rests taken",
      secret: true
    },
    {
      id: "unbroken_floor",
      name: "Not One Down",
      description: "Clear 3 Phenomenon floors without losing a hero.",
      glyph: "⬢",
      statKey: "flawlessFloors",
      target: 3,
      label: "Floors cleared with no hero down"
    },
    // E57 (D151 scan): the 10-element affinity chart — the first weakness hit and the
    // first time a foe swallows an element whole (the absorb tier).
    {
      id: "weak_point",
      name: "Weak Point",
      description: "Strike an enemy's elemental weakness in battle.",
      glyph: "⚡",
      statKey: "weakHits",
      target: 1,
      label: "Weakness hits"
    },
    {
      id: "the_devourer",
      name: "The Devourer",
      description: "Watch an enemy absorb an element it was fed.",
      glyph: "◉",
      statKey: "absorbSeen",
      target: 1,
      label: "Absorbs witnessed",
      secret: true
    },
    // E53 (D151 scan) — Read the Tell: the first Stagger landed, the first telegraphed heavy
    // broken, the first Companion weakness hit. One skill-tree point each (D150).
    {
      id: "off_balance",
      name: "Off Balance",
      description: "Knock an enemy back in the turn order with a weakness hit.",
      glyph: "⇥",
      statKey: "staggers",
      target: 1,
      label: "Staggers landed"
    },
    {
      id: "broke_the_tell",
      name: "Broke the Tell",
      description: "Break a boss's telegraphed heavy attack before it lands.",
      glyph: "✂",
      statKey: "heaviesBroken",
      target: 1,
      label: "Telegraphed heavies broken",
      secret: true
    },
    {
      id: "wayays_angle",
      name: "Wayay's Angle",
      description: "Have your Companion strike an enemy's elemental weakness.",
      glyph: "✧",
      statKey: "companionWeakHits",
      target: 1,
      label: "Companion weakness hits"
    },
    // E68 (D151 scan): the canonical clock — the first idle payout the contract accepted
    // (header verified, every delta inside its bound).
    {
      id: "steady_hand",
      name: "Steady Hand",
      description: "Claim your first verified idle payout.",
      glyph: "⌛",
      statKey: "idlePayouts",
      target: 1,
      label: "Verified idle payouts"
    },
    {
      id: "zealot_mark",
      name: "Zealot's Mark",
      description: "Reach Tier 3 in any faction conviction.",
      glyph: "⚔",
      statKey: "factionTierMax",
      target: 3,
      label: "Max faction tier"
    },
    {
      id: "equilibrium",
      name: "Equilibrium",
      description: "All four faction conviction meters at the same tier.",
      glyph: "⚖",
      statKey: "factionTiersEqual",
      target: 1,
      label: "Faction tiers"
    },
    // E56 (D151 scan) — Earned Clarity: the first weakness learned by hitting a foe, and
    // the first time Examine (the Monster Info window) reads a foe's affinities.
    {
      id: "field_notes",
      name: "Field Notes",
      description: "Learn an enemy's weakness by striking it in battle.",
      glyph: "✎",
      statKey: "weakDiscovered",
      target: 1,
      label: "Weaknesses learned by hitting"
    },
    {
      id: "sharp_eye",
      name: "Sharp Eye",
      description: "Examine a foe to reveal its elemental affinities.",
      glyph: "◎",
      statKey: "weakRevealed",
      target: 1,
      label: "Affinities read with Examine"
    },
    // E38 (D151 scan) — Forge & Hearth: the first craft, the first temper, a piece taken
    // to +2, and the whole recipe book (every recipe crafted at least once).
    {
      id: "first_spark",
      name: "First Spark",
      description: "Craft your first item at the forge.",
      glyph: "⚒",
      statKey: "crafted",
      target: 1,
      label: "Items crafted"
    },
    {
      id: "tempered",
      name: "Tempered",
      description: "Temper a piece of gear to +1.",
      glyph: "⛭",
      statKey: "gearUpgrades",
      target: 1,
      label: "Gear temperings"
    },
    {
      id: "whetted_twice",
      name: "Whetted Twice",
      description: "Temper a piece of gear to +2.",
      glyph: "⟡",
      statKey: "gearMaxLevel",
      target: 2,
      label: "Highest gear temper"
    },
    {
      id: "hearthkeeper",
      name: "Hearthkeeper",
      description: "Craft every recipe at the forge.",
      glyph: "⚗",
      statKey: "recipesCrafted",
      target: 1,
      targetKey: "recipesTotal",
      label: "Recipes crafted"
    },
    // E39 (D151 scan) — the Lantern Warden Ledger: the first entry closed and the whole
    // Ledger (all 8 authored entries — targetKey: "questsTotal"). questsDone is derived
    // from the durable counters (src/engine/quests.js) — no new save field.
    {
      id: "ledger_opened",
      name: "The Ledger Opens",
      description: "Close your first entry of the Lantern Warden Ledger.",
      glyph: "▤",
      statKey: "questsDone",
      target: 1,
      label: "Ledger entries closed"
    },
    {
      id: "ledger_closed",
      name: "The Ledger Closed",
      description: "Close every entry of the Lantern Warden Ledger.",
      glyph: "✒",
      statKey: "questsDone",
      target: 1,
      targetKey: "questsTotal",
      label: "Ledger entries closed"
    }
  ];

  function getAchievement(id) {
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      if (ACHIEVEMENTS[i].id === id) return ACHIEVEMENTS[i];
    }
    return null;
  }

  RPG.Data.ACHIEVEMENTS = ACHIEVEMENTS;
  RPG.Data.getAchievement = getAchievement;
})((window.RPG = window.RPG || {}));
