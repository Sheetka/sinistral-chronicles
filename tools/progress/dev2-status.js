window.F5_STATUS_DEV2 = {
  updated: '2026-12-26',
  mode: 'parallel',
  working: null,
  next: ['T0115'],
  titles: {},
  shipped: [
    { ticket: 'T0108', title: 'Elcid 3×2 town model v2 — town_elcid walled town gate (user pick Option A): exact 3.0×2.0 u footprint, 544 tris, slots stone/stone_dark/wood/ember, --check PASS', note: 'v1 half-size bug (6×4 u mesh) fixed; T0109 map requirements (portal w:4→3 cols 26–28, 1-tile road col 27, 1-tile south bridge) written into the QUEUE row for Dev 1' },
    { ticket: 'T080', title: 'Melvor-Style SVG Icons for All 52 Items & Gear Pieces (assets/icons/*.svg)', note: '52 SVG icons generated — assets/icons/<id>.svg. Spec: viewBox 0 0 128 128, stroke #14110f width 5, transparent bg, 8+ inked shapes per icon, no frames/badges/text/generators. Dev 1 merge to-dos: point item/gear icon fields at assets/icons/<id>.svg, smoke-assert all 52 SVG files exist, run bump-version.js, update docs/f5-latest.js with t80_svg_icons.' },
    { ticket: 'T58', title: 'Hero walk rebuild (LINEAR tangents, symmetric arm swing)' },
    { ticket: 'T54', title: 'NPC silhouette meshes (npc_hooded, npc_villager, npc_selina, npc_innkeeper, npc_smith, npc_paracels)' },
    { ticket: 'T01', title: 'Weapon meshes (wp_staff/greatsword/dagger/spear/bow) + downed KO clip' },
    { ticket: 'T03', title: 'E70 Counterplay dodge/parry clips (Dev 2 half, 11-clip hero_rig)' }
  ],
  mergeRecommended: true,
  mergeNote: 'T0108: town_elcid model delivered; T0109 mount awaiting integration on main'
};