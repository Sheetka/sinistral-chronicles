(function (RPG) {
  RPG.Data = RPG.Data || {};

  // E26 — Vendors. A vendor is a fixed catalogue: id -> { id, name, title, areaId, npcId, greeting, stock[] }.
  // - D44: the catalogue lives here (data only), stock is unlimited and nothing about it is persisted.
  // - D46: any entry carrying a `price` can be stocked (gear, consumables, resources) — the list decides.
  // - D47: one vendor, in Elcid Village only.
  // - D42: prices live on the entry itself (gear.js / items.js); a stock id is an ITEM_CATALOG id.
  RPG.Data.VENDORS = {
    elcid_merchant: {
      id: "elcid_merchant",
      name: "Sera of the Scales",
      title: "Elcid Provisioner",
      areaId: "instance_elcid",
      npcId: "npc_merchant",
      // D60 — shown on the first visit only (the transient flag lives in the world engine, D62).
      greeting: "Everything on the shelf has a price, and none of it is charity. I buy what you drag out of the dark — if it still has a shape. Coin first.",
      stock: [
        // consumables
        "healing_herb",
        "mana_tonic",
        "camp_ration",
        // E52 (D183) — the Sheol Field-Kit shelf: all five battle consumables
        "viper_gall_antidote",
        "smelling_salts",
        "brass_lamp_oil",
        "silver_tipped_cartridge",
        "crystal_powder_charge",
        // entry-tier gear
        "viper_dagger",
        "hunters_bow",
        "flame_brand",
        "ranger_vest",
        "crimson_robe",
        "silver_charm",
        "volt_ring",
        // T0081 — the Bronze Plate tier-1 per-slot set (one piece per eq_* node)
        "plate_t1_head",
        "plate_t1_chest",
        "plate_t1_legs",
        "plate_t1_boots",
        "plate_t1_hands",
        "plate_t1_cloak",
        // F0005 — the Iron Plate tier-2 + Steel Plate tier-3 per-slot sets
        "plate_t2_head",
        "plate_t2_chest",
        "plate_t2_legs",
        "plate_t2_boots",
        "plate_t2_hands",
        "plate_t2_cloak",
        "plate_t3_head",
        "plate_t3_chest",
        "plate_t3_legs",
        "plate_t3_boots",
        "plate_t3_hands",
        "plate_t3_cloak"
      ]
    }
  };

  // D86 — E26 gold income: won battles pay round(totalExp x battleGoldPerExp).
  // (The other income source is selling to a vendor at 50 %, D43.)
  RPG.Data.VENDOR_ECONOMY = {
    battleGoldPerExp: 0.5
  };
})((window.RPG = window.RPG || {}));
