#!/usr/bin/env node
"use strict";

// =========================================================================
// WIKI GENERATOR (E12, D18) — loads RPG.Data.* via vm sandbox and writes
// docs/WIKI.md + docs/USER_MANUAL.md. Node-only, zero deps.
// Run: node scripts/generate-wiki.js [--check]
// =========================================================================

var fs = require("fs");
var path = require("path");
var vm = require("vm");

var ROOT = path.join(__dirname, "..");
var DOCS_DIR = path.join(ROOT, "docs");

var DATA_SCRIPTS = [
  "src/data/elements.js",
  "src/data/statuses.js",
  "src/data/skills.js",
  "src/data/items.js",
  "src/data/recipes.js",
  "src/data/gear.js",
  "src/data/heroes.js",
  "src/data/monsters.js",
  "src/data/worldMaps.js",
  "src/data/lore.js",
  "src/data/characterParts.js",
  "src/data/talentTree.js",
  "src/data/achievements.js",
  "src/data/quests.js",
  "src/data/vendors.js",
  "src/data/lifeSkills.js",
  "src/data/campfire.js",
  "src/data/caveTables.js"
];

function createSandbox() {
  var sandbox = {
    window: {}, console: console,
    Math: Object.create(Math), Object: Object, Array: Array,
    String: String, Number: Number, Boolean: Boolean,
    parseInt: parseInt, parseFloat: parseFloat, isNaN: isNaN
  };
  sandbox.window = sandbox;
  sandbox.RPG = {};
  vm.createContext(sandbox);
  return sandbox;
}

function loadScript(sandbox, relPath) {
  var code = fs.readFileSync(path.join(ROOT, relPath), "utf8");
  vm.runInContext(code, sandbox, { filename: relPath });
}

function loadData() {
  var sandbox = createSandbox();
  DATA_SCRIPTS.forEach(function (relPath) { loadScript(sandbox, relPath); });
  return sandbox.RPG.Data;
}

function mdTable(headers, rows) {
  var lines = ["| " + headers.join(" | ") + " |",
               "|" + headers.map(function () { return "---"; }).join("|") + "|"];
  rows.forEach(function (row) { lines.push("| " + row.join(" | ") + " |"); });
  lines.push("");
  return lines.join("\n");
}

function esc(t) {
  if (!t) return "";
  return String(t).replace(/\|/g, "\\|").replace(/\n/g, " ").replace(/\r/g, "");
}

function genElements(data) {
  var lines = ["## Elements", ""];
  lines.push("The 10-element affinity chart (E57).", "");
  lines.push(mdTable(["ID","Name","Short","Color","BG"], Object.values(data.ELEMENTS).map(function (e) { return [e.id,e.name,e.short,e.color,e.bg]; })));
  return lines.join("\n");
}

function genStatuses(data) {
  var lines = ["## Status Effects", ""];
  lines.push(mdTable(["ID","Name","Short","Type","Turns","Color","BG","Description"], Object.values(data.STATUSES).map(function (s) { return [s.id,s.name,s.short,s.type,s.defaultTurns,s.color,s.bg,esc(s.description)]; })));
  return lines.join("\n");
}

function genSkills(data) {
  var lines = ["## Skills", ""];
  lines.push(mdTable(["ID","Name","Kind","MP","IP","Element","Category","Stat","Power","Target","Description"], Object.values(data.SKILLS).map(function (sk) { return [sk.id,sk.name,sk.kind,sk.mpCost,sk.ipCost,sk.element||"-",sk.category||"-",sk.stat||"-",sk.power!==undefined?sk.power:"-",sk.targetType||"-",esc(sk.description||"")]; })));
  return lines.join("\n");
}

function genItems(data) {
  var lines = ["## Items", ""];
  lines.push(mdTable(["ID","Name","Price","Category","Color","Details","Description"], Object.values(data.ITEMS).map(function (it) { var ds = []; if (it.healHp) ds.push("HP +"+it.healHp); if (it.healMp) ds.push("MP +"+it.healMp); if (it.fieldKit) ds.push("Field-Kit"); if (it.cures) ds.push("Cures "+it.cures); if (it.revivePct) ds.push("Revive "+Math.round(it.revivePct*100)+"%"); if (it.damage) ds.push("Dmg "+it.damage); if (it.damageAll) ds.push("AoE "+it.damageAll); if (it.ignoresPhased) ds.push("Ignores Phased"); return [it.id,it.name,it.price,it.category,it.color||"-",ds.join("; ")||"-",esc(it.description||"")]; })));
  return lines.join("\n");
}

function genGear(data) {
  var lines = ["## Gear", ""];
  lines.push(mdTable(["ID","Name","Price","Slot","Stats","IP Skill","Description","Lore"], Object.values(data.GEAR).map(function (g) { var stats = Object.entries(g.stats).map(function (kv) { return kv[0].toUpperCase() + " " + kv[1]; }).join(", "); return [g.id,g.name,g.price,g.slot,stats,g.ipSkillId,esc(g.description||""),g.lore||"-"]; })));
  return lines.join("\n");
}

function genHeroes(data) {
  var lines = ["## Heroes", ""];
  lines.push(mdTable(["ID","Name","Role","Archetype","BaseBody","Weaknesses","Resistances","Default Gear","Learnset"], Object.values(data.HEROES).map(function (h) { var g = h.defaultGear || {}; var gs = [g.weapon||"-",g.armor||"-",g.accessory||"-"].join(" / "); var learn = (h.learnset||[]).map(function (l) { return "Lv"+l.level+" "+l.skillId; }).join(", "); return [h.id,h.name,h.role,h.archetype,h.baseBody,(h.weaknesses||[]).join(", "),(h.resistances||[]).join(", "),gs,learn]; })));
  return lines.join("\n");
}

function genMonsters(data) {
  var lines = ["## Monsters (Companion Species)", ""];
  lines.push(mdTable(["ID","Name","Role","Title","Element(s)","Weaknesses","Resistances","Immunities","Absorbs","Catchable","Catch Rate","Learnset","Ability","Lore"], (data.MONSTER_ORDER||Object.keys(data.MONSTERS||{})).map(function (id) { var m = data.MONSTERS[id]; if (!m) return []; var els = (m.elements||[m.element]).join("/"); var learn = (m.learnset||[]).map(function (l) { return "Lv"+l.level+" "+l.skillId; }).join(", "); var ability = m.ability ? m.ability.name + ": " + m.ability.description : "-"; return [m.id,m.name,m.role,m.title||"-",els,(m.weaknesses||[]).join(", "),(m.resistances||[]).join(", "),(m.immunities||[]).join(", ")||"-",(m.absorbs||[]).join(", ")||"-",m.catchable?"Yes":"No",m.catchRate!==undefined?m.catchRate:"-",learn,ability,esc(m.lore||"")]; }).filter(function (r) { return r.length > 0; })));
  return lines.join("\n");
}

function genMaps(data) {
  var lines = ["## Maps", ""];
  var ow = data.OVERWORLD_MAP;
  if (ow) {
    lines.push("### Overworld (" + ow.name + ")", "");
    lines.push("- **Size**: "+ow.cols+"×"+ow.rows+" tiles", "");
    lines.push("- **Spawn**: ("+ow.spawn.tx+", "+ow.spawn.ty+")", "");
    lines.push("- **Region**: "+ow.region+" ("+ow.name+")", "");
    lines.push("- **Tile Legend**: `.` plains · `d` road · `g` tall grass (wild) · `w` dark woods (wild)", "");
    lines.push("  · `s` highland (wild) · `^` ridge (blocked) · `=` bridge · `~` water", "");
    lines.push("  · `V` Elcid · `G` Whispering Woods · `D` Sinistral Peak", "");
    lines.push("  · `O` Oak · `C` Copper · `X` Crystal · `F` Fishing", "");
    lines.push("");
    lines.push("### Portals", "");
    lines.push(mdTable(["Glyph","Label","Type","Target","Position","Size"], (ow.portals||[]).map(function (p) { return [p.tileChar||"rift",p.label,p.typeLabel||"-",p.targetInstanceId||"generated","("+p.tx+","+p.ty+")",p.w+"×"+p.h]; })));
  }
  lines.push("");
  lines.push("### Instances", "");
  Object.values(data.INSTANCES||{}).forEach(function (inst) {
    lines.push("#### "+inst.name+" ("+inst.id+")", "");
    lines.push("- **Kind**: "+inst.kind+" ("+(inst.typeLabel||"-")+")", "");
    lines.push("- **Theme**: "+inst.theme, "");
    lines.push("- **Size**: "+inst.cols+"×"+inst.rows+" @ "+inst.tileSize+"px", "");
    lines.push("- **Spawn**: ("+inst.spawn.tx+", "+inst.spawn.ty+")", "");
    lines.push("- **Return**: "+(inst.returnOverworldPos?"("+inst.returnOverworldPos.tx+", "+inst.returnOverworldPos.ty+")":"-"), "");
    lines.push("- **NPCs**: "+(inst.npcs||[]).map(function (n) { return n.name+" ("+n.kind+")"; }).join(", "), "");
    lines.push("- **Monsters**: "+(inst.monsters||[]).map(function (m) { return m.label; }).join(", "), "");
    lines.push("- **Objects**: "+(inst.objects||[]).map(function (o) { return o.kind+" @("+o.tx+","+o.ty+")"; }).join(", "), "");
    lines.push("- **Buildings**: "+(inst.buildings||[]).map(function (b) { return b.sign+" "+b.w+"×"+b.h; }).join(", "), "");
  });
  lines.push("");
  lines.push("### Objects Shared Tables", "");
  var obj = data.OBJECTS||{};
  if (obj.chestLootTable) lines.push("- **Chest Loot Table**: "+obj.chestLootTable.join(", "));
  if (obj.trapDamagePercent !== undefined) lines.push("- **Trap Damage**: "+obj.trapDamagePercent+"% max HP (min "+(obj.trapMinHp||1)+")");
  if (obj.trapRevealTiles !== undefined) lines.push("- **Trap Reveal Range**: "+obj.trapRevealTiles+" tiles");
  return lines.join("\n");
}

function genLore(data) {
  var lines = ["## Lore Glossary", ""];
  var lore = data.LORE||{};
  Object.keys(lore).forEach(function (id) {
    var e = lore[id];
    lines.push("### "+(e.name||id)+" ("+id+")", "");
    if (e.kind) lines.push("*"+e.kind+"*", "");
    lines.push(esc(e.blurb||""), "");
    if (e.parent) lines.push("*Parent: "+e.parent+"*", "");
  });
  return lines.join("\n");
}

function genTalents(data) {
  var lines = ["## Talent Tree (Scars)", ""];
  var tt = data.TALENT_TREE||{};
  if (tt.NODE_COST !== undefined) lines.push("- **Node Cost**: "+tt.NODE_COST+" Mark per node (Tier 5 deep Scars cost 6)");
  if (tt.RESPEC_COST !== undefined) lines.push("- **Respec Cost**: "+tt.RESPEC_COST+" gold (Lethean Absolution)");
  lines.push("- **Currency**: Achievement Marks (1 per unlocked Mark of Malkuth)", "");
  if (tt.BRANCHES) {
    var branches = Array.isArray(tt.BRANCHES) ? tt.BRANCHES : Object.values(tt.BRANCHES);
    branches.forEach(function (branch) {
      lines.push("#### "+branch.name+" ("+branch.id+")", "");
      if (branch.blurb) lines.push(esc(branch.blurb), "");
      lines.push(mdTable(["ID","Name","Tier","Kind","Cost","Effect"], (branch.nodes||[]).map(function (n) {
        var cost = n.cost !== undefined ? n.cost : (tt.NODE_COST !== undefined ? tt.NODE_COST : 1);
        return [n.id, n.name, n.tier !== undefined ? n.tier : "-", n.kind||"-", cost, esc(n.description||"")];
      })));
    });
  }
  return lines.join("\n");
}

function genAchievements(data) {
  var lines = ["## Achievements (Marks of Malkuth)", ""];
  var list = Array.isArray(data.ACHIEVEMENTS) ? data.ACHIEVEMENTS : Object.values(data.ACHIEVEMENTS||{});
  lines.push(mdTable(["ID","Name","Stat","Target","Secret","Description"], list.map(function (m) {
    return [m.id, m.name, m.statKey||"-", m.target!==undefined?m.target:"-", m.secret?"Yes":"No", esc(m.description||"")];
  })));
  return lines.join("\n");
}

// E39 "Lantern Warden Ledger" — the 8 authored quest entries (every one reads a durable counter).
function genQuests(data) {
  var lines = ["## Quests — The Lantern Warden Ledger (E39)", ""];
  var list = Array.isArray(data.QUESTS) ? data.QUESTS : Object.values(data.QUESTS || {});
  lines.push(mdTable(["#", "ID", "Name", "Giver", "Counter", "Target", "Main", "Description"], list.map(function (q) {
    var counter = q.statKey === "areaVisited" ? "visit " + q.areaKey
      : q.statKey === "speciesSlain" ? "slay " + q.speciesId
      : (q.statKey || "-");
    return [q.chapter, q.id, q.name, q.giver || "-", counter, q.target !== undefined ? q.target : "-",
      q.main ? "Yes" : "No", esc(q.description || "")];
  })));
  return lines.join("\n");
}

function genVendors(data) {
  var lines = ["## Vendors", ""];
  Object.keys(data.VENDORS||{}).forEach(function (id) {
    var v = data.VENDORS[id];
    lines.push("### "+v.name+" ("+id+")", "");
    if (v.title) lines.push("- **Title**: "+esc(v.title), "");
    lines.push("- **Location**: "+(v.areaId||"-")+(v.npcId?" · NPC `"+v.npcId+"`":""), "");
    lines.push("- **Stock**: "+(v.stock||[]).join(", "), "");
    lines.push("- **Sell Price**: floor(price / 2)", "");
    lines.push("- **Greeting**: "+esc(v.greeting||"-"), "");
  });
  return lines.join("\n");
}

function genRecipes(data) {
  var lines = ["## The Forge — Recipes (E38)", ""];
  var all = data.RECIPES || {};
  var tiers = data.RECIPE_TIERS || {};
  lines.push(mdTable(["ID", "Name", "Tier", "Inputs", "Output", "Gold Fee", "Description"],
    Object.keys(all).map(function (id) {
      var r = all[id];
      var ins = (r.inputs || []).map(function (i) {
        var def = (data.ITEMS || {})[i.id];
        return (def ? def.name : i.id) + " ×" + i.qty;
      }).join(" + ");
      var out = (r.output && r.output.id) ? ((data.ITEMS || {})[r.output.id] ? data.ITEMS[r.output.id].name : r.output.id) + " ×" + r.output.qty : "-";
      return [id, r.name, (r.tier || 1) + (tiers[r.tier] ? " " + tiers[r.tier] : ""), ins, out, r.gold || 0, esc(r.description || "")];
    })));
  var rules = data.CRAFT_RULES || {};
  var cost = (rules.UPGRADE_TIERS || []).map(function (t, i) {
    if (!t) return null;
    var ins2 = (t.inputs || []).map(function (x) { return x.id + " ×" + x.qty; }).join(" + ");
    return "+" + i + " = " + ins2 + " + " + Math.round((t.goldPct || 0) * 100) + " % of the piece's price";
  }).filter(Boolean).join(" · ");
  lines.push("- **Temper (D169)**: max +" + (rules.MAX_UPGRADE || 2) + " · +" +
    Math.round((rules.UPGRADE_PCT || 0.2) * 100) + " % of each base stat per level (rounded, min +1) · " + cost, "");
  return lines.join("\n");
}

function genLifeSkills(data) {
  var lines = ["## Life Skills", ""];
  var ls = data.LIFE_SKILLS||{};
  if (ls.MAX_LEVEL !== undefined) lines.push("- **Max Level**: "+ls.MAX_LEVEL, "");
  if (ls.OFFLINE) {
    lines.push("- **Offline Rate**: "+Math.round((ls.OFFLINE.rate||0)*100)+"% of live accrual", "");
    lines.push("- **Offline Cap**: "+Math.round((ls.OFFLINE.capSeconds||0)/3600)+" hours", "");
  }
  lines.push("");
  lines.push("### Skills", "");
  lines.push(mdTable(["ID","Name","Where","Primary Item","Rare Item","Lore"], Object.values(ls.SKILLS||{}).map(function (s) {
    return [s.id, s.name, esc(s.where||"-"), s.itemId||"-", s.rareItemId||"-", s.lore||"-"];
  })));
  lines.push("### Nodes", "");
  lines.push(mdTable(["Glyph","Node","Skill","Action","Cycle (s)","XP","Rare %","Item","Rare Item"], Object.keys(ls.NODES||{}).map(function (g) {
    var n = ls.NODES[g];
    return [g, n.name, n.skillId||"-", n.action||"-", n.cycle, n.xp, Math.round((n.rareChance||0)*100), n.itemId||"-", n.rareItemId||"-"];
  })));
  return lines.join("\n");
}

function genCampfire(data) {
  var lines = ["## Campfire", ""];
  var cf = data.CAMPFIRE||{};
  lines.push("- **Floors**: "+(cf.FLOORS||[]).join(", "), "");
  var r = cf.RATIONS||{};
  lines.push("- **Ration**: `"+(r.itemId||"camp_ration")+"` — restores "+Math.round((r.hpPct||0)*100)+"% HP / "+Math.round((r.mpPct||0)*100)+"% MP", "");
  if (cf.rationNote) lines.push("- **Note**: "+esc(cf.rationNote), "");
  lines.push("");
  lines.push("### Banter", "");
  (cf.BANTER||[]).forEach(function (b) {
    lines.push("#### Floor "+b.floor, "");
    (b.lines||[]).forEach(function (l) { lines.push("- **"+l.speaker+":** "+esc(l.text)); });
    lines.push("");
  });
  return lines.join("\n");
}

function genCaveTables(data) {
  var lines = ["## Phenomenon Cave Tables", ""];
  var ct = data.CAVE_TABLES||{};
  lines.push("- **Depth**: "+(ct.depthName||"The Phenomenon")+" — "+(ct.blockFloors||0)+" floors", "");
  if (ct.cols !== undefined) lines.push("- **Grid**: "+ct.cols+"×"+ct.rows+" tiles @ "+ct.tileSize+" px"+(ct.roomCount?" · "+ct.roomCount.min+"–"+ct.roomCount.max+" rooms":""), "");
  if (ct.floorNames) lines.push("- **Floor Names**: "+ct.floorNames.join(", "), "");
  if (ct.score) lines.push("- **Score**: floor "+ct.score.floor+" · chest "+ct.score.chest+" · battle "+ct.score.battle, "");
  if (ct.redChests !== undefined) lines.push("- **Red Chests**: "+ct.redChests+" · **Blue Chest Floors**: "+(ct.blueChestFloors||[]).join(", "), "");
  if (ct.redLootPool) lines.push("- **Red Loot Pool**: "+ct.redLootPool.join(", "), "");
  if (ct.blueLoot) lines.push("- **Blue Loot**: "+ct.blueLoot.join(", "), "");
  lines.push("");
  var enc = ct.encounters||{};
  var floors = Object.keys(enc);
  if (floors.length) {
    lines.push("### Encounters", "");
    lines.push(mdTable(["Floor","Encounter","Monsters","Boss"], floors.map(function (f) {
      var e = enc[f];
      return [f, e.encounterId||"-", e.monsters!==undefined?e.monsters:"-", e.boss||"-"];
    })));
  }
  return lines.join("\n");
}

function generateWiki() {
  var data = loadData();
  var sections = [
    "# WIKI — Sinistral Chronicles", "",
    "*Auto-generated from source data. Do not edit by hand (run `node scripts/generate-wiki.js`).*", "",
    "---", "",
    genElements(data),
    "---", "",
    genStatuses(data),
    "---", "",
    genSkills(data),
    "---", "",
    genItems(data),
    "---", "",
    genGear(data),
    "---", "",
    genHeroes(data),
    "---", "",
    genMonsters(data),
    "---", "",
    genMaps(data),
    "---", "",
    genLore(data),
    "---", "",
    genTalents(data),
    "---", "",
    genAchievements(data),
    "---", "",
    genQuests(data),
    "---", "",
    genVendors(data),
    "---", "",
    genRecipes(data),
    "---", "",
    genLifeSkills(data),
    "---", "",
    genCampfire(data),
    "---", "",
    genCaveTables(data)
  ];
  return sections.join("\n");
}

function generateUserManual() {
  var data = loadData();
  var lines = [
    "# USER MANUAL — Sinistral Chronicles", "",
    "*Auto-generated from source data. Do not edit by hand (run `node scripts/generate-wiki.js`).*", "",
    "---", "",
    "## How to Play", "",
    "Sinistral Chronicles is a Lufia II-inspired roguelite RPG. You lead a party of 4 heroes (+ 1 companion monster) across The Vestibule, delving into instances, gathering resources, and descending through the Phenomenon (procedural floors).", "",
    "### Core Loop", "",
    "1. **Overworld**: Walk the 36×28 tile grid (WASD / arrows / click). Tall grass (`g`), dark woods (`w`), and highland passes (`s`) trigger wild battles. Step onto portals (`V`, `G`, `D`) to enter instances.", "",
    "2. **Instances**: Village (Elcid), Overworld Instance (Whispering Woods), Dungeon (Sinistral Peak). Visible monsters walk the grid — bump to fight. Gather at nodes (`O`, `C`, `X`, `F`). Open chests, avoid traps.", "",
    "3. **Battle**: Turn-based. Heroes act on their turn (Attack / Skill / Item / Flee). The Companion monster auto-fights per its stance (Aggressive / Guard / Support). Win for XP, gold, and catch chances.", "",
    "4. **Progression**: Heroes level up (learn spells). Talent Tree (K) spends achievement points for permanent stat boosts and Scar abilities. Gear grants IP skills (equip to swap). Companion monsters gain XP separately.", "",
    "5. **Phenomenon (E4/E5)**: Enter the north Phenomenon Gate (rift) for a 10-floor run. Seed = `phenomenon-<8 hex>`. Score = floors × enemies + gold. Personal bests tracked per seed.", "",
    "---", "",
    "## Controls", "",
    mdTable(
      ["Context", "Key / Action", "Description"],
      [
        ["Overworld", "WASD / Arrows", "Move (4-directional, tile-snapped)"],
        ["Overworld", "Click / Tap", "Set walk target (BFS pathfinding)"],
        ["Overworld", "Enter / Space", "Interact (NPC, node, chest, portal)"],
        ["Overworld", "M", "Open World Map modal"],
        ["Overworld", "K", "Open Disciplines (Talent Tree) modal"],
        ["Overworld", "T", "Open Marks (Achievements) modal"],
        ["Overworld", "I", "Open Inventory / Bag"],
        ["Overworld", "C", "Open Companions modal"],
        ["Overworld", "Escape", "Pause / Close modal"],
        ["Battle", "1–4 / Click", "Select hero action target"],
        ["Battle", "A", "Attack (default action)"],
        ["Battle", "S", "Open Skill submenu"],
        ["Battle", "I", "Open Item / Field-Kit submenu"],
        ["Battle", "F", "Flee"],
        ["Battle", "T", "Open Marks (Achievements)"],
        ["Battle", "Escape", "Cancel / Close submenu"],
        ["Modals", "Tab / Shift+Tab", "Cycle focus"],
        ["Modals", "Escape", "Close modal"],
        ["Menus", "Enter / Click", "Confirm"],
        ["Global", "F5", "Dev Tools (if enabled)"]
      ]
    ),
    "---", "",
    "## Systems Reference", "",
    "### Elements (10)", "",
    "Physical · Fire · Ice · Lightning · Holy · Ballistic · Water · Earth · Blight · Phantom. Weak 1.5×, Resist 0.5×, Immune 0.0×, Absorb -0.5× (heals). Holy is unresistable.", "",
    "### Status Effects", "",
    "Debuffs: Poison (10% max HP/turn), Stun (skip turn), Tether Fray (+25% phantom/holy taken, +30% IP gain), Rot (-50% healing), Audited (+25% ballistic/physical taken). Buffs: ATK Up (+35% dmg), DEF Up (-30% dmg taken), Phased (-50% direct dmg).", "",
    "### Life Skills", "",
    "Woodcutting (Oak Log / Amber Resin), Mining (Copper Ore / Rough Gem / Sinistral Crystal), Fishing (River Trout / Pale Carp). Gather at instance nodes → resources flow to Global Bag.", "",
    "### Talent Tree (Disciplines)", "",
    "3 branches: Iron (Fighter), Ether (Mystic), Hand (Gatherer). 5 nodes each — the Tier 5 deep Scar costs 6 Marks. Node cost = 1 Mark (a Mark of Malkuth). Respec (Lethean Absolution) = 250 gold. Abilities: Sunder (Iron) / Aether Font (Ether) / Harvest Feast (Hand).", "",
    "### Companion Monster", "",
    "5th slot, auto-battle. Stances: Aggressive (attack), Guard (heal/defend), Support (heal/buff party). Caught in battle (weakened + status = higher rate). 12-slot stable. Separate XP stream.", "",
    "### Field-Kit (Battle Items)", "",
    "Viper-Gall Antidote (cure Poison), Smelling Salts (cure Stun), Brass Lamp Oil (Tether Pull: revive 25%), Silver-Tipped Cartridge (60 fixed dmg, ignores Phased), Crystal-Powder Charge (45 AoE fire).", "",
    "### Campfire", "",
    "Floors 3, 6, 9 of Phenomenon. Eat Ration (HP+MP), banter, save. Carries IP to next floor (50%, floor 25).", "",
    "### The Forge (E38)", "",
    "Master Tubal in Elcid Village opens **The Forge — Craft & Temper**: 8 recipes — the metal path Charcoal → Bronze Ingot → Wrought Iron Bar → Crucible Steel Bar and the hearth kitchen Smoked Trout · Salted Ration · Bitter Draught · Ether Tincture — plus the +1 / +2 temper on any gear piece (+20 % of each base stat per level; +1 = Bronze Ingot + 25 % of the piece's price, +2 = Crucible Steel Bar + 50 %). Crafting spends gold and bag resources; it never pays gold out.", "",
    "### The Lantern Warden Ledger (E39)", "",
    "The Journal (J) lists the 8 authored Lantern Warden entries — walk 100 steps, enter Elcid Village and Whispering Woods, defeat 5 monsters, open 2 chests, forge your first item, enter Sinistral Peak, then defeat The False Demiurge. Entries close in order, every one reads a counter the save already keeps, and closing the last entry opens the north Phenomenon Gate.", "",
    "---", "",
    "## Quick Reference Tables", "",
    "### Elements", "",
    mdTable(["ID","Name","Short","Color"],
      Object.values(data.ELEMENTS).map(function (e) { return [e.id,e.name,e.short,e.color]; })),
    "### Status Effects", "",
    mdTable(["ID","Name","Short","Type","Turns","Description"],
      Object.values(data.STATUSES).map(function (s) { return [s.id,s.name,s.short,s.type,s.defaultTurns,esc(s.description)]; }))
  ];
  return lines.join("\n") + "\n";
}


function checkOutputs() {
  var wikiPath = path.join(DOCS_DIR, "WIKI.md");
  var manualPath = path.join(DOCS_DIR, "USER_MANUAL.md");
  var wikiContent = generateWiki();
  var manualContent = generateUserManual();
  var wikiCurrent = fs.existsSync(wikiPath) ? fs.readFileSync(wikiPath, "utf8") : "";
  var manualCurrent = fs.existsSync(manualPath) ? fs.readFileSync(manualPath, "utf8") : "";
  return [
    { name: "WIKI.md", out: wikiPath, upToDate: wikiCurrent === wikiContent },
    { name: "USER_MANUAL.md", out: manualPath, upToDate: manualCurrent === manualContent }
  ];
}

function writeOutputs() {
  var wikiPath = path.join(DOCS_DIR, "WIKI.md");
  var manualPath = path.join(DOCS_DIR, "USER_MANUAL.md");
  var wikiContent = generateWiki();
  var manualContent = generateUserManual();
  fs.writeFileSync(wikiPath, wikiContent, "utf8");
  fs.writeFileSync(manualPath, manualContent, "utf8");
  return [
    { name: "WIKI.md", out: wikiPath, bytes: wikiContent.length, upToDate: true },
    { name: "USER_MANUAL.md", out: manualPath, bytes: manualContent.length, upToDate: true }
  ];
}

module.exports = {
  generateWiki: generateWiki,
  generateUserManual: generateUserManual,
  checkOutputs: checkOutputs,
  writeOutputs: writeOutputs,
  loadData: loadData,
  DATA_SCRIPTS: DATA_SCRIPTS,
  ROOT: ROOT,
  DOCS_DIR: DOCS_DIR
};

if (require.main === module) {
  var args = process.argv.slice(2);
  var check = args.indexOf("--check") !== -1;
  args = args.filter(function (a) { return a !== "--check"; });
  try {
    var results = check ? checkOutputs() : writeOutputs();
    results.forEach(function (r) {
      console.log("[generate-wiki] " + r.name + " " + (r.bytes ? r.bytes + " bytes" : "") + " | " + (r.upToDate ? "up to date" : "STALE — rerun without --check") + ": " + path.relative(ROOT, r.out));
    });
    if (check && results.some(function (r) { return !r.upToDate; })) process.exit(1);
  } catch (e) {
    console.error("[generate-wiki] ERROR: " + (e && e.message ? e.message : e));
    process.exit(1);
  }
}