(function (RPG) {
  RPG.Engine = RPG.Engine || {};

  // =========================================================================
  // AVATAR MODEL (E10a) — one lookup path for hero templates + hero visuals.
  // Lore heroes resolve through RPG.Data.HEROES; created avatars carry their
  // own hero.template (see createAvatar()), so both work everywhere.
  // =========================================================================
  var avatarCounter = 1;

  function parts() {
    return (RPG.Data && RPG.Data.CHARACTER_PARTS) || {};
  }

  // Single place that answers "which template describes this hero?".
  function getHeroTemplate(hero) {
    if (!hero) return null;
    if (RPG.Data && RPG.Data.HEROES && RPG.Data.HEROES[hero.id]) return RPG.Data.HEROES[hero.id];
    return hero.template || null;
  }

  // Single place that answers "how does this hero look?".
  // E11 extends the merge here (gear layers, body silhouettes, ...).
  function getHeroVisual(hero) {
    var tmpl = getHeroTemplate(hero);
    var palette = {};
    var base = (tmpl && tmpl.palette) || {};
    Object.keys(base).forEach(function (key) { palette[key] = base[key]; });
    if (hero && hero.palette && typeof hero.palette === "object") {
      Object.keys(hero.palette).forEach(function (key) { palette[key] = hero.palette[key]; });
    }
    // E10a: the template's archetype is authoritative — hand it to the sprite
    // layer (sprites.js reads palette.archetype before falling back to inferArchetype).
    if (!palette.archetype) {
      var archId = (tmpl && tmpl.archetype) || (hero && hero.template && hero.template.archetype) || null;
      if (archId) palette.archetype = archId;
    }
    return {
      spriteKey: (hero && hero.spriteKey) || (tmpl && tmpl.spriteKey) || "hero_kael",
      palette: palette
    };
  }

  function pickPart(groupId, wantedId) {
    var list = parts()[groupId] || [];
    if (list.length === 0) return null;
    if (wantedId && RPG.Data.getCharacterPart) {
      var chosen = RPG.Data.getCharacterPart(groupId, wantedId);
      if (chosen) return chosen;
    }
    return list[Math.floor(Math.random() * list.length)];
  }

  function randomName() {
    var names = parts().names || [];
    if (names.length === 0) return "Wanderer";
    return names[Math.floor(Math.random() * names.length)];
  }

  // Creates a complete roster-ready hero. Every part is optional: anything not
  // supplied is picked at random (so createAvatar() alone = a random character).
  function createAvatar(opts) {
    var o = opts || {};
    var arch = pickPart("archetypes", o.archetype);
    if (!arch) return null;
    var body = pickPart("bodies", o.body);
    var skin = pickPart("skins", o.skin);
    var hair = pickPart("hairs", o.hair);
    var cloak = pickPart("cloaks", o.cloak);
    var armor = pickPart("armors", o.armor);
    var accent = pickPart("accents", o.accent);

    var id = o.id || ("custom_" + (avatarCounter++));
    var name = o.name || randomName();
    var level = Math.max(1, o.level || 1);

    var palette = {
      hair: hair.hair,
      hairHi: hair.hairHi,
      cloak: cloak.hex,
      armor: armor.hex,
      armorShade: armor.shade,
      accent: accent.hex,
      hood: o.hood === undefined ? !!arch.hood : !!o.hood,
      archetype: arch.id,
      body: body.id,
      skin: skin.skin,
      skinShade: skin.skinShade
    };

    var template = {
      id: id,
      name: name,
      role: arch.role,
      spriteKey: "hero_avatar",
      archetype: arch.id,
      palette: palette,
      baseStats: JSON.parse(JSON.stringify(arch.baseStats)),
      growth: JSON.parse(JSON.stringify(arch.growth)),
      weaknesses: (arch.weaknesses || []).slice(),
      resistances: (arch.resistances || []).slice(),
      learnset: JSON.parse(JSON.stringify(arch.learnset || [])),
      defaultGear: null // starting kit comes from E9 / E10b
    };

    var lvlOffset = level - 1;
    var hero = {
      id: id,
      name: name,
      role: arch.role,
      level: level,
      exp: 0,
      equipment: { weapon: null, armor: null, accessory: null },
      hp: template.baseStats.maxHp + template.growth.maxHp * lvlOffset,
      mp: template.baseStats.maxMp + template.growth.maxMp * lvlOffset,
      template: template
    };
    return hero;
  }

  RPG.Engine.Avatar = {
    getHeroTemplate: getHeroTemplate,
    getHeroVisual: getHeroVisual,
    createAvatar: createAvatar,
    randomName: randomName
  };
})((window.RPG = window.RPG || {}));
