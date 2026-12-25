window.F5_STATUS_DEV1 = {
  updated: '2026-12-25',
  mode: 'solo',
  next: [ 'T0082', 'T0090', 'T0077' ],
  titles: {},
  working: { ticket: 'T0103', title: 'Snowline — snow-capped jagged peaks', note: 'procedural horn geometry (8x3 facets, stronger jitter), snow vertex colours at the top, rock strata below — closer to the reference photo; hybrid option C (code now + Blender peak kit ticket)', since: '2026-12-25' },
  shipped: [
    { ticket: 'T0103', title: 'Spires Return (v0.8.70-alpha.001): blocky peak_a/b/c cubes out, faceted spires in water; mountain tiles at STEP.WATER, waterMesh covers mountain tiles, foam along the real bank; second smaller spire on ~40% of interior massifs', note: 'smoke + validate-art pins re-cut to STEP.WATER; source asserts: no peak model, no mountPeakDressing, waterMesh includes mountain' },
    { ticket: 'T0102', title: 'Peak kit mount fallback fix', note: 'mountPeakDressing + peak height scaling' },
    { ticket: 'T0097', title: 'Overworld environmental props: forest-edge taper (edge_tree near woods), open-plain bush (tree_oak 0.32-0.45 sunk), plain stone (rock_boulder), roadside mile markers (pillar_stone), highland ruin pillars' },
    { ticket: 'T0098', title: 'Instance environmental props: woods + peak', note: 'Whispering Woods: perimeter trees on # border tiles, low tree_oak bushes (0.30-0.42) and rock_boulder stones (0.25-0.42) on walkable tiles; Sinistral Peak/dungeon: rubble + ruin pillar_stone near walls; clearance on , = ~ E O/C/X/F P spawn objects npcs monsters' },
    { ticket: 'T0091', title: 'Elcid distant valley skyline ring: peak kit (peak_a/b/c, ≤600 tris each, peak/peak_light/rock slots) generated via peak.py Blender pipeline + JS embeds; peak props mount model: peak_a|peak_b|peak_c' },
    { ticket: 'T0100', title: 'Smooth Surfaces — Linear filtering for surface textures (LinearMipmapLinearFilter + mipmaps; toon gradient stays NearestFilter)' },
    { ticket: 'T0099', title: 'Polished Icons (partial): palette migration + stroke-width 3.5 + gradient defs on 52 SVGs; inner-stroke removal + 45° weapon angles pending manual art' },
    { ticket: 'T0079', title: 'Starter Items + Weapons Icon Paths + Fill Test Bag Button' },
    { ticket: 'T0078', title: 'Quiet Bags: framed bag/shop slots, short labels, data-tip tooltips' },
    { ticket: 'T102b', title: 'Stone Spires: neighbour-aware faceted peak massifs' },
    { ticket: 'T102', title: 'Mountain Massif Rebuild: per-tile peak silhouettes, height hash' },
    { ticket: 'T074', title: 'Wire Unique Weapon Models for All 6 Party Heroes & Shrink Spear (wp_spear)' },
    { ticket: 'T073', title: 'F5 status automation: gen-f5-status fix + bump-version hook' },
    { ticket: 'T069', title: 'Surface texture preload + meadow checkerboard removal' },
    { ticket: 'T070', title: 'Mountain wetstone texture + height variation + crag scatter' },
    { ticket: 'T071', title: 'Battle turn bar and toast stack inside the stage frame' },
    { ticket: 'T072', title: 'Bag and shop square slot grid' },
    { ticket: 'T55-B', title: 'Ground rendering (surface textures)' }
  ]
};
