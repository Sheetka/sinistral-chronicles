window.F5_STATUS_DEV2 = {
  updated: '2026-12-24',
  mode: 'parallel',
  working: { ticket: '—', title: null, note: 'Dev 2 lane clear — T03 dodge/parry clips committed in this push; no active Dev 2 ticket' },
  next: [],
  titles: {},
  shipped: [
    { ticket: 'T58', title: 'Hero walk rebuild (LINEAR tangents, symmetric arm swing)' },
    { ticket: 'T54', title: 'NPC silhouette meshes (npc_hooded, npc_villager, npc_selina, npc_innkeeper, npc_smith, npc_paracels)' },
    { ticket: 'T01', title: 'Weapon meshes (wp_staff/greatsword/dagger/spear/bow) + downed KO clip' },
    { ticket: 'T03', title: 'E70 Counterplay dodge/parry clips (Dev 2 half, 11-clip hero_rig)' }
  ],
  mergeRecommended: true,
  mergeNote: 'dev2-media holds Ticket 03 Dev 2 half (dodge + parry clips) + T01 downed clip — hero_rig.glb regenerated to 11 clips / 1066 tris / 17 joints with 5 wp_* meshes. Dev 1 must (1) widen smoke-test.js:3434 and :3475 clip asserts to "attack,cast,chop,dodge,downed,fish,hit,idle,mine,parry,walk" (optional duration pins: downed 0.64s, dodge ~0.20s, parry ~0.16s at 50 fps), (2) widen scripts/validate-art.js:615-618 (8 clips -> 11), (3) wire setGear weapon-family visibility (wp_*), downed on KO in battle3d.js, dodge/parry in formulas.js/battleEngine.js (E70), (4) version bump + F5 shot on main merge. Media queue empty (15 completed, 3 cancelled). Next Dev 2 candidate: Ticket 07/E78 Stepped Ridge mountain kit, gated on D89 preview sheet.'
};