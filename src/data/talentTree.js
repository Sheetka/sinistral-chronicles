(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E13 (D17 amended by D150, D149) — the party-wide talent tree ("Talents of Alefia").
  // Pure table. 3 branches x 4 nodes = 12 nodes, one linear path per branch:
  //   Fighter  — three permanent hero stat boosts, then the Sunder ability (an IP skill).
  //   Mystic   — three permanent hero stat boosts, then the Aether Font ability (an IP skill).
  //   Gatherer — three gathering boosts, then Harvest Feast (an ability: +1 yield per harvest).
  // Every node costs NODE_COST achievement points (1 point per trophy, E36 / D150).
  // Respec clears the whole tree and refunds every point for RESPEC_COST gold (D149).
  // Durable state: partyState.talents = [nodeId, ...] (defensive default [], no schema bump).
  var NODE_COST = 1;
  var RESPEC_COST = 250;

  var BRANCHES = [
    {
      id: "fighter",
      name: "Fighter",
      color: "#f97316",
      blurb: "Steel and sinew — the whole party hits harder and stands longer.",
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
          stat: "atk",
          pct: 0.08,
          description: "Every hero gains +8 % ATK."
        },
        {
          id: "f_bulwark",
          name: "Bulwark",
          tier: 3,
          kind: "stat",
          stat: "def",
          pct: 0.12,
          description: "Every hero gains +12 % DEF."
        },
        {
          id: "f_sunder",
          name: "Sunder",
          tier: 4,
          kind: "ability",
          skillId: "tree_sunder",
          description: "Ability — Sunder (35 IP): a sweeping blow that strikes every enemy."
        }
      ]
    },
    {
      id: "mystic",
      name: "Mystic",
      color: "#818cf8",
      blurb: "Deep wells and quick minds — mana, spells and speed.",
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
          stat: "mag",
          pct: 0.08,
          description: "Every hero gains +8 % MAG."
        },
        {
          id: "m_swift_mind",
          name: "Swift Mind",
          tier: 3,
          kind: "stat",
          stat: "agi",
          pct: 0.08,
          description: "Every hero gains +8 % AGI."
        },
        {
          id: "m_aether_font",
          name: "Aether Font",
          tier: 4,
          kind: "ability",
          skillId: "tree_aether_font",
          description: "Ability — Aether Font (35 IP): mends the whole party and cures Poison and Stun."
        }
      ]
    },
    {
      id: "gatherer",
      name: "Gatherer",
      color: "#4ade80",
      blurb: "Patience at the node — faster hands, richer harvests.",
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
