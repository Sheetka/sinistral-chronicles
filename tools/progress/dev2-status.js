window.F5_STATUS_DEV2 = {
  updated: '2026-12-26',
  mode: 'parallel',
  working: { ticket: 'T0101', title: 'Bevel + smooth normals for characters & trees', note: 'scripts/blender/bevel.py + convert-3d-model.js; depends T0092 ✅', since: '2026-12-26' },
  next: ['T0101'],
  titles: {},
  shipped: [
    { ticket: 'T0092', title: 'prop_banner + 4 hanging signs (prop_sign_scales / inn / foundry / apothecary) — 84 / 48 / 60 / 36 / 48 tris; bld_kit flat-shaded slots; convert-3d-model.js --check PASS across all models', note: 'Dev 1 mounts via the T089/T0091 prop lanes; purple/gold Covenant banner for chapel + gatehouse walls' },
    { ticket: 'T0090', title: 'Riverboat + arched canal bridge + 6 village props (prop_*.py → .glb/.js)', note: 'prop_riverboat 216 tris (clears the 0.80 u arch), prop_canal_bridge 192 (0.55 u clearance spec met), prop_market_stall 192, prop_crates 232, prop_bench 84, prop_planter 120, prop_fence 72, prop_cottage 200; slots wood/stone/stone_dark/cloth/leaf; --check PASS (48 models); Dev 1 mounts via the T089/T0091 prop lanes' },
    { ticket: 'T0085', title: 'battle_idle clip on hero_rig.py (11→12 clips): battle_idle stance loop ported from char_kit.py _BI_A/_BI_B (bent knees, staggered feet, weapon arm ready, shield forward; 1.00 s loop, LINEAR tangents, frame 0 == last frame); hero_rig.glb + hero_rig.js regenerated via Blender 5.3.1 → convert-3d-model.js --check PASS (1066 tris, 17 joints, 12 clips)', note: 'T0085 complete on dev2-media; merging brings finished work — T0077/T0082 wiring + prop mounting are Dev 1 src/ lane' },
    { ticket: 'T0115', title: 'char_male + char_female modular rigs (char_kit.py): 17-bone CharRig + 12 LINEAR clips incl. battle_idle, 6 id_* pieces, 7 wp_*/shield meshes, 6 eq_* slot nodes with eq_slot extras; male 1,438 / female 1,426 tris; --check PASS (40 models)', note: 'Dev 1 merge to-dos: T0077 wires makeHero({model:"char_male"|"char_female"}) + eq_* toggling (hide eq by default), smoke asserts widen to the pair; materials use the 9 hero tint slots (recommended pick over npc_* outfit/trim)' },
    { ticket: 'T0108', title: 'Elcid 3×2 town model v2 — town_elcid walled town gate (user pick Option A): exact 3.0×2.0 u footprint, 544 tris, slots stone/stone_dark/wood/ember, --check PASS', note: 'v1 half-size bug (6×4 u mesh) fixed; T0109 map requirements (portal w:4→3 cols 26–28, 1-tile road col 27, 1-tile south bridge) written into the QUEUE row for Dev 1' },
    { ticket: 'T080', title: 'Melvor-Style SVG Icons for All 52 Items & Gear Pieces (assets/icons/*.svg)', note: '52 SVG icons generated — assets/icons/<id>.svg. Spec: viewBox 0 0 128 128, stroke #14110f width 5, transparent bg, 8+ inked shapes per icon, no frames/badges/text/generators. Dev 1 merge to-dos: point item/gear icon fields at assets/icons/<id>.svg, smoke-assert all 52 SVG files exist, run bump-version.js, update docs/f5-latest.js with t80_svg_icons.' },
    { ticket: 'T58', title: 'Hero walk rebuild (LINEAR tangents, symmetric arm swing)' },
    { ticket: 'T54', title: 'NPC silhouette meshes (npc_hooded, npc_villager, npc_selina, npc_innkeeper, npc_smith, npc_paracels)' },
    { ticket: 'T01', title: 'Weapon meshes (wp_staff/greatsword/dagger/spear/bow) + downed KO clip' },
    { ticket: 'T03', title: 'E70 Counterplay dodge/parry clips (Dev 2 half, 11-clip hero_rig)' }
  ],
  mergeRecommended: true,
  mergeNote: 'T0115 char_male/char_female rigs + char_kit.py, the T0090 prop set (8 meshes) AND the T0092 banner/sign set (5 meshes) shipped (complete, --check PASS); merging brings only finished work — T0077/T0082 wiring + prop mounting are Dev 1 src/ lane'
};