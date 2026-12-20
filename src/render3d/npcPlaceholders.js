// RPG.Render3D.NPCPlaceholders — minimal headless-safe module
(function (RPG) {
  RPG.Render3D = RPG.Render3D || {};
  var BY_NPC = { merchant: 'villager', virgil: 'hooded', cassia: 'robed', smith: 'apron', paracels: 'choir' };
  var SPRITE = { merchant: 'npc_merchant', virgil: 'npc_virgil', cassia: 'npc_cassia', smith: 'npc_smith', paracels: 'npc_paracels' };
  var SHAPES = ['villager', 'hooded', 'robed', 'apron', 'choir'];
  function forSpecies(id) { return (id && BY_NPC[id]) || null; }
  function speciesOf(unit) {
    if (!unit) return '';
    if (unit.npcId && BY_NPC[unit.npcId]) return unit.npcId;
    var sk = String(unit.spriteKey || '');
    if (SPRITE[sk]) return SPRITE[sk];
    if (sk.indexOf('_back') !== -1 && SPRITE[sk.replace('_back', '')]) return SPRITE[sk.replace('_back', '')];
    return unit.npcId || '';
  }
  function make(npcId) { return null; }
  RPG.Render3D.NPCPlaceholders = { BY_NPC: BY_NPC, SPRITE: SPRITE, SHAPES: SHAPES, forSpecies: forSpecies, speciesOf: speciesOf, make: make };
})((window.RPG = window.RPG || {}));