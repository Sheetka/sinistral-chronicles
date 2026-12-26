(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E13 (D17 amended by D150, D149) — the party-wide talent tree. E54 (D179 / D180) renames the
  // display copy only ("Scars", branches Iron · Ether · Hand, currency Mark) and adds a Tier 5
  // deep Scar under each branch so the full 30-Mark total can be spent.
  // Pure table. 3 branches x 5 nodes = 15 nodes, one linear path per branch:
  //   Iron  (fighter)  — three hero stat boosts, the Sunder ability (IP skill), then Iron Blood.
  //   Ether (mystic)   — three hero stat boosts, the Aether Font ability (IP skill), then Still Well.
  //   Hand  (gatherer) — three gathering boosts, Harvest Feast (+1 yield), then Old Roots.
  // Every node costs NODE_COST Marks (1 Mark per unlocked goal, E36 / D150); a node may carry its
  // own `cost` — the three Tier 5 Scars cost 6 Marks each (12 + 3 x 6 = 30).
  // Respec ("Lethean Absolution", E54) clears the whole tree and refunds every Mark for RESPEC_COST gold (D149).
  // Durable state: partyState.talents = [nodeId, ...] (defensive default [], no schema bump).
  var NODE_COST = 1;
  var RESPEC_COST = 250;

  var BRANCHES = [
    {
      id: "fighter",
      name: "Iron",
      color: "#f97316",
      blurb: "The body remembers every blow — the whole party stands longer and hits harder.",
      nodes: [
        {
          id: "f_iron_skin",
          name: "Iron Skin",
          tier: 1,
          kind: "stat",
          stat: "maxHp",
          pct: 0.10,
          description: "Every hero gains +10 % maximum HP."
        },
        {
          id: "f_keen_edge",
          name: "Keen Edge",
          tier: 2,
          kind: "stat",
          stat: "str",
          pct: 0.08,
          description: "Every hero gains +8 % STR."
        },
        {
          id: "f_bulwark",
          name: "Bulwark",
          tier: 3,
          kind: "stat",
          stat: "armour",
          pct: 0.12,
          description: "Every hero gains +12 % Armour."
        },
        {
          id: "f_sunder",
          name: "Sunder",
          tier: 4,
          kind: "ability",
          skillId: "tree_sunder",
          description: "Ability — Sunder (35 IP): a sweeping blow that strikes every enemy."
        },
        {
          // E54 (D180) — the Tier 5 deep Scar of Iron.
          id: "f_iron_blood",
          name: "Iron Blood",
          tier: 5,
          cost: 6,
          kind: "stat",
          stat: "maxHp",
          pct: 0.20,
          description: "Deep Scar — every hero gains +20 % maximum HP. Stacks with Iron Skin."
        }
      ]
    },
    {
      id: "mystic",
      name: "Ether",
      color: "#818cf8",
      blurb: "What the mind keeps — mana, spells and speed for the whole party.",
      nodes: [
        {
          id: "m_deep_well",
          name: "Deep Well",
          tier: 1,
          kind: "stat",
          stat: "maxMp",
          pct: 0.15,
          description: "Every hero gains +15 % maximum MP."
        },
        {
          id: "m_arcane_focus",
          name: "Arcane Focus",
          tier: 2,
          kind: "stat",
          stat: "int",
          pct: 0.08,
          description: "Every hero gains +8 % INT."
        },
        {
          id: "m_swift_mind",
          name: "Swift Mind",
          tier: 3,
          kind: "stat",
          stat: "dex",
          pct: 0.08,
          description: "Every hero gains +8 % DEX."
        },
        {
          id: "m_aether_font",
          name: "Aether Font",
          tier: 4,
          kind: "ability",
          skillId: "tree_aether_font",
          description: "Ability — Aether Font (35 IP): mends the whole party and cures Poison and Stun."
        },
        {
          // E54 (D180) — the Tier 5 deep Scar of Ether.
          id: "m_still_well",
          name: "Still Well",
          tier: 5,
          cost: 6,
          kind: "stat",
          stat: "maxMp",
          pct: 0.20,
          description: "Deep Scar — every hero gains +20 % maximum MP. Stacks with Deep Well."
        }
      ]
    },
    {
      id: "gatherer",
      name: "Hand",
      color: "#4ade80",
      blurb: "What the hands forget — patience at the node, faster cycles and richer harvests.",
      nodes: [
        {
          id: "g_steady_hands",
          name: "Steady Hands",
          tier: 1,
          kind: "gather",
          xpPct: 0.20,
          description: "Gathering awards +20 % XP."
        },
        {
          id: "g_swift_rhythm",
          name: "Swift Rhythm",
          tier: 2,
          kind: "gather",
          cyclePct: 0.15,
          description: "Gather cycles run 15 % faster (live and offline)."
        },
        {
          id: "g_lucky_find",
          name: "Lucky Find",
          tier: 3,
          kind: "gather",
          rareAdd: 0.05,
          description: "Rare drops from nodes are 5 % more likely."
        },
        {
          id: "g_harvest_feast",
          name: "Harvest Feast",
          tier: 4,
          kind: "ability",
          yieldAdd: 1,
          description: "Ability — every harvest yields +1 extra item."
        },
        {
          // E54 (D180) — the Tier 5 deep Scar of the Hand.
          id: "g_old_roots",
          name: "Old Roots",
          tier: 5,
          cost: 6,
          kind: "gather",
          cyclePct: 0.15,
          description: "Deep Scar — gather cycles run another 15 % faster. Stacks with Swift Rhythm (live and offline)."
        }
      ]
    }
  ];

  RPG.Data.TALENT_TREE = {
    NODE_COST: NODE_COST,
    RESPEC_COST: RESPEC_COST,
    BRANCHES: BRANCHES
  };
})((window.RPG = window.RPG || {}));
