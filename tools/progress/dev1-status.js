window.F5_STATUS_DEV1 = {
  updated: '2026-12-26',
  mode: 'solo',
  next: [ 'T0110' ],
  titles: {},
  working: { ticket: 'T0110', title: 'Dev Tools tabs reorganize + F5 world-look full retirement', note: 'T0105 shipped (2ef1120); T0110 next; parked pending new chat', since: '2026-12-26' },
  shipped: [
    { ticket: 'T0105', title: 'Bag: fix duplicate rows on drag reorder + right-click context menu', note: 'SHIPPED (2ef1120 on main, 2026-12-26): _renderBagModal innerHTML duplication fix; Party bagOrder durable key + getBagOrder/swapBagEntries/dropBagItem (legacy fallback, SAVE_SCHEMA 4); drag-to-reorder (6px) + right-click/long-press slot menu (Use/Examine/Drop, two-tap drop confirm); CSS rules; smoke asserts pass except pre-existing G27' },

    { ticket: 'T0105', title: 'Bag: fix duplicate rows on drag reorder + right-click context menu', note: 'SHIPPED (2ef1120 on main, 2026-12-26): _renderBagModal innerHTML duplication fix; Party bagOrder durable key + getBagOrder/swapBagEntries/dropBagItem (legacy fallback, SAVE_SCHEMA 4); drag-to-reorder (6px) + right-click/long-press slot menu (Use/Examine/Drop, two-tap drop confirm); CSS rules; smoke asserts pass except pre-existing G27' },
    { ticket: 'T0087', title: 'Move battle turn bar to top right', note: 'T0087 Turn Strip Right shipped (v0.8.83-alpha.001 "Turn Strip Right") — #app-shell.mode-battle .turn-bar anchored top-right (top 12 / right 12 / left auto); .banner-stack realigned top-left 12 / 12; CSS comments updated; D145/Stage-Left messages corrected; smoke asserts added; SAVE_SCHEMA stays 4', since: '2026-12-26' },
    { ticket: 'T0108', title: 'Shore Melt (v0.8.82-alpha.001): fix Shore Clip peak artifacts — clipPeakGeometry wrote the clipped world point as LOCAL vertex coords (giant green wedges + black shadow streaks); now writes back in mesh-local space (inverse of position → rotation.y → scale) + over.length guard so inland massifs share cached geometry; T0108 smoke pins', note: 'smoke passes to pre-existing G27; bump-version v0.8.82-alpha.001 "Shore Melt"' },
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
    { ticket: 'T55-B', title: 'Ground rendering (surface textures)' },
    { ticket: 'T0107', title: 'Colossal Crowns (v0.8.77-alpha.001): aligned 2x2 mountain blocks merge into ONE peak prop each (115 merged massifs instead of 460 per-tile spires) - hero blocks tower 5.2-6.2 u snow-capped with 2 flanks, other blocks 0.95-3.95 u by block density + regional wave, shore blocks small crags; peak props block-centred (span 4) at STEP.WATER; smoke pins re-cut to 115', note: 'T0107 pass 3 shipped via bump-version v0.8.77-alpha.001 "Colossal Crowns"; pre-existing G27 smoke failure unrelated (T0093 rift portal move) noted; T0107 smoke asserts pass' },
    { ticket: 'T0107', title: 'Solid Ground (v0.8.78-alpha.001): land under mountains - ground columns under mountain tiles (except three offshore crag tips at STEP.WATER); E72 silhouette ridge band retired from live play; sea-crag tips stay at sea level so water quad still wraps them; grassy-meadow surface under mountain peaks; smoke pins updated to 115 land-mountain / 12 sea-crag counts', note: 'T0107 Solid Ground shipped via bump-version v0.8.78-alpha.001 "Solid Ground"; pre-existing G27 smoke failure unrelated (T0093 rift portal move) noted' },
    { ticket: 'T0107', title: 'Raised Crowns (v0.8.79-alpha.001): mountain heights raised for the solid land floor (hero 6.6–7.8 u, interior ×1.35 cap 5.2 u, shore 0.8–1.5 u; peak bases STEP.PLAIN); sea-crag exception removed — all mountain tiles are solid land, water mesh 1556 only water tiles; smoke/validate pins re-cut', note: 'T0107 Raised Crowns shipped via bump-version v0.8.79-alpha.001 "Raised Crowns"; pre-existing G27 smoke failure unrelated noted' }
    { ticket: 'T0075', title: 'Wire NPC silhouette meshes into _spawnNpc at v0.881-alpha.001 Wintersun', note: 'npc_*.js meshes keyed by npc id (villager/hooded/selina/innkeeper/smith/paracels), hero_rig fallback', since: '2026-12-26' }
  ]
};
