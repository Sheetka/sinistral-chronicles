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

  // E11: equipped gear ids per slot (null when empty). hero.equipment holds
  // gear INSTANCE uids ("g_3"), so the real gear id is looked up in the
  // party inventory (same path Party.computeHeroStats uses).
  function resolveGearIds(hero, partyState) {
    var out = { weapon: null, armor: null, accessory: null };
    if (!hero || !hero.equipment || !partyState || !partyState.inventory) return out;
    ["weapon", "armor", "accessory"].forEach(function (slot) {
      var uid = hero.equipment[slot];
      if (!uid) return;
      for (var i = 0; i < partyState.inventory.length; i++) {
        var inst = partyState.inventory[i];
        if (inst && inst.uid === uid) {
          out[slot] = inst.gearId || null;
          return;
        }
      }
    });
    return out;
  }

  // Single place that answers "how does this hero look?".
  // E10a: archetype/skin merge. E11: equipped gear ids ride on the palette
  // (gearWeapon / gearArmor / gearAccessory) so the sprite cache keys on them
  // and both renderers can draw the layers with no extra plumbing.
  function getHeroVisual(hero, partyState) {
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
    // E11: equipped gear (needs the party for the instance -> gear id lookup).
    var gear = resolveGearIds(hero, partyState);
    // D113 (base bodies): the mannequin a hero is built on — "a" male / "b" female.
    // Rides on the palette like archetype / gear so the sprite cache keys on it.
    if (!palette.baseBody) {
      palette.baseBody = (tmpl && tmpl.baseBody) || (hero && hero.template && hero.template.baseBody) || "a";
    }
    if (gear.weapon) palette.gearWeapon = gear.weapon;
    if (gear.armor) palette.gearArmor = gear.armor;
    if (gear.accessory) palette.gearAccessory = gear.accessory;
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

  // E10b — collision-safe avatar id: "custom_<n>", skipping every id already in use
  // (takenIds = the roster keys in play; the module counter resets on reload, so a
  // saved custom_1 must never be handed out twice).
  function freshAvatarId(takenIds) {
    var taken = Array.isArray(takenIds) ? takenIds : [];
    var n = avatarCounter;
    var id = "custom_" + n;
    while (taken.indexOf(id) !== -1) {
      n += 1;
      id = "custom_" + n;
    }
    avatarCounter = n + 1;
    return id;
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

    var id = o.id || freshAvatarId(o.takenIds);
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
      // E10b (D-E10b-2): the archetype's starter kit (the mirror hero's gear) travels on the
      // template so Party.joinCreatedHero() can grant + equip it after a reload too.
      defaultGear: arch.defaultGear
        ? {
            weapon: arch.defaultGear.weapon || null,
            armor: arch.defaultGear.armor || null,
            accessory: arch.defaultGear.accessory || null
          }
        : { weapon: null, armor: null, accessory: null }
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
    freshAvatarId: freshAvatarId,
    randomName: randomName
  };
})((window.RPG = window.RPG || {}));
