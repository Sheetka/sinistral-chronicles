window.F5_STATUS_DEV1 = {
  updated: '2026-12-24',
  mode: 'parallel',
  working: { ticket: 'T55-B', title: 'Ground rendering (surface textures)', note: 'SHIPPED v0.8.53-alpha.001 "Ground Surface Color": colorMode "multiply" reaches groundMesh as the 2nd argument (src/render3d/world3d.js), groundMesh reads opts.colorMode with a desc fallback (src/render3d/groundMesh.js), makeToonMaterial uses a white base when a surface map is present (src/render3d/materials.js), generator PRNG normalises to 0..1 via / 16777216 (scripts/gen-surface-textures.js), 4 surface PNGs regenerated + repacked via embed-textures.js; smoke PASS v0.8.53-alpha.001; f5 audit PASS; t55b_ground2.png captured.', since: '2026-12-24' },
  next: [ 'T22', 'T34', 'T35', 'T01', 'T03', 'T04', 'T07' ],
  titles: { 'T55-B': 'Ground rendering (surface textures)' },
  shipped: [
    { ticket: 'T073', title: 'F5 status automation: gen-f5-status fix + bump-version hook' },
    { ticket: 'T069', title: 'Surface texture preload + meadow checkerboard removal' },
    { ticket: 'T070', title: 'Mountain wetstone texture + height variation + crag scatter' },
    { ticket: 'T071', title: 'Battle turn bar and toast stack inside the stage frame' },
    { ticket: 'T072', title: 'Bag and shop square slot grid' },
    { ticket: 'T55-B', title: 'Nameplate declutter (v0.8.50-alpha.001 Quiet Plates)' },
    { ticket: 'T55-B', title: 'Ground now shows grass/moss, plaza slab, forest leaf, wetstone (v0.8.52-alpha.001 Grounded Tint)' },
    { ticket: 'T55-B', title: 'Ground chain fix — multiply option + map albedo base + value-noise surface PNGs (v0.8.53-alpha.001 Ground Surface Color)' }
  ]
};
