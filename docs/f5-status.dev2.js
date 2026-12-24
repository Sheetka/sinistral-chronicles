window.F5_STATUS_DEV2 = {
  updated: '2026-12-24',
  mode: 'parallel',
  working: null,
  next: [],
  titles: {},
  shipped: [
    { ticket: 'T080', title: 'Melvor-Style SVG Icons for All 52 Items & Gear Pieces (assets/icons/*.svg)', note: '52 SVG icons generated — assets/icons/<id>.svg. Spec: viewBox 0 0 128 128, stroke #14110f width 5, transparent bg, 8+ inked shapes per icon, no frames/badges/text/generators. Dev 1 merge to-dos: point item/gear icon fields at assets/icons/<id>.svg, smoke-assert all 52 SVG files exist, run bump-version.js, update docs/f5-latest.js with t80_svg_icons.' },
    { ticket: 'T58', title: 'Hero walk rebuild (LINEAR tangents, symmetric arm swing)' },
    { ticket: 'T54', title: 'NPC silhouette meshes (npc_hooded, npc_villager, npc_selina, npc_innkeeper, npc_smith, npc_paracels)' },
    { ticket: 'T01', title: 'Weapon meshes (wp_staff/greatsword/dagger/spear/bow) + downed KO clip' },
    { ticket: 'T03', title: 'E70 Counterplay dodge/parry clips (Dev 2 half, 11-clip hero_rig)' }
  ],
  mergeRecommended: true,
  mergeNote: 'dev2-media holds Ticket 03 Dev 2 half (dodge + parry clips) + T01 downed clip — hero_rig.glb regenerated to 11 clips / 1066 tris / 17 joints with 5 wp_* meshes. Dev 1 must (1) widen smoke-test.js:3434 and :3475 clip asserts to \"attack,cast,chop,dodge,downed,fish,hit,idle,mine,parry,walk\" (optional duration pins: downed 0.64s, dodge ~0.20s, parry ~0.16s at 50 fps), (2) widen scripts/validate-art.js:615-618 (8 clips -> 11), (3) wire setGear weapon-family visibility (wp_*), downed on KO in battle3d.js, dodge/parry in formulas.js/battleEngine.js (E70), (4) version bump + F5 shot on main merge. Media queue empty (15 completed, 3 cancelled). Next Dev 2 candidate: Ticket 07/E78 Stepped Ridge mountain kit, gated on D89 preview sheet. T080 shipped: 52 SVG icons at assets/icons/*.svg, viewBox 128/stroke 5 (Melvor-compatible); Dev 1 merge to-dos listed in T080 shipped note.'
};