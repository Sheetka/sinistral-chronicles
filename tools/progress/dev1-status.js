window.F5_STATUS_DEV1 = {
  updated: '2026-12-26',
  mode: 'solo',
  next: [ 'T0090', 'T0077' ],
  titles: {},
  working: { ticket: 'T0107', title: 'Alpine Foothills — Jagged Crowns (v0.8.76-alpha.001)', note: 'shipped: raised rocky ranges (median ~1.6 u) + sharp wedge-faceted multi-summit peaks; verify in-game via F5', since: '2026-12-26' },
  shipped: [
    { ticket: 'T0107', title: 'Alpine Foothills (v0.8.74-alpha.001): peak heights now vary by mountain density (5×5 density count + low-frequency regional wave → ~0.35–4.8 u; tall ≥3.0 u summits only in dense cluster centres) and peakGeometry gains a colour tier (peakTier: ≥3.0 u snow, ≥1.5 u rocky, else green foothills); vertex colour ramp grassy (moss → meadowLight) → rock → rockLight, snow/snowShade only on tier 2; main mesh uses peakTier(p.height), flanks peakTier(fh)', note: 'smoke passes to pre-existing G27; bump-version v0.8.74-alpha.001 "Alpine Foothills"' },
    { ticket: 'T0107', title: 'Wide Range → Broad Massifs (v0.8.73-alpha.001): peakGeometry rebuilt as 8×8 heightfield multi-summit massifs (2–3 rounded summits + saddle, flat-shaded), main footprint ~3–4 tiles wide & ~1.8–3.0 u tall, flanks as low wide shoulders, extra second spire removed', note: 'smoke passes to pre-existing G27; bump-version v0.8.73-alpha.001 "Broad Massifs"' },
    { ticket: 'T0103', title: 'Spires Return → Snowline (v0.8.71-alpha.001): Spires Return out; faceted 8×3 jagged horns with ridged jitter, per-vertex rock→snow colour layer capped by snow/snowShade/rockLight palette tones, white vertex-coloured toon material; Snowline smoke asserts added', note: 'smoke + validate-art pass (G27 pre-existing excluded); bump-version v0.8.71-alpha.001 "Snowline"' },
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
