// docs/f5-latest.js — the tick-list data behind docs/f5-checklist.html (classic <script>, so it works over file://).
//
//   shots  — one real screenshot per screen state: { src, w, h } (f5shots/*.png from `node scripts/f5-shots.js`,
//            the style-sheet ones from the timelapse/ folder).
//   builds — one section per build, NEWEST FIRST: the page reads top to bottom — newest build on top, oldest at the bottom.
//            Inside a build THE LAST CHANGE MADE IS THE TOP ITEM (user instruction 2026-12-19): the lines added last for that
//            build go FIRST; the older lines follow below in screen order — Top bar · World · Battle · Modals · Style sheet.
//            This file's order is the page's "newest first" order (its Order picker can re-sort a block: screen order · A–Z).
//            items = [[id, screen, text, picture], ...]; ids are stable, never renumber: a tick must survive new lines.
//            picture = "shot" or "shot@x,y,w,h" (a crop in the picture's own pixels; clicking it opens the full PNG).
//            PICTURE RULES (docs/f5-rules.js, user instruction 2026-12-19): a picture rides ONLY the line where the
//            change is visible. Never on code-only / schema / ?v= / "Everything else unchanged" lines. Never the same
//            thumbnail twice in one build — the primary (first listed) visual line keeps it. A distinct state (hover,
//            a specific menu, a close-up) needs its own capture, else no picture. No shot entry = no picture (never a
//            generic fallback). `node scripts/f5-shots.js --audit` checks this file against the rules.
//
// HOW TO ADD A BUILD'S CHECKS: add a NEW build section at the TOP of `builds` in THIS file (its tag + codename, then the rows — newest row first).
// A line added later to a build goes at the TOP of that build's `items`; ids stay as they are, never renumber.
// A build that shipped nothing visible (a dev-only change) still gets its own section, tag like 'dev tools'.
// Never edit docs/f5-checklist.html for new lines — it only renders whatever this file holds.
// A build whose lines are all ticked and retired moves to docs/f5-archive.js (keep the row ids, so ticks survive).
window.F5_LATEST = {
  shots: {
    world:       { src: 'f5shots/world.png',        w: 960,  h: 460 },
    area:        { src: 'f5shots/area.png',         w: 960,  h: 460 },
    tooltip:     { src: 'f5shots/tooltip.png',      w: 960,  h: 460 },
    battle:      { src: 'f5shots/battle.png',       w: 1400,  h: 900 },
    party:       { src: 'f5shots/party.png',        w: 1280,  h: 860 },
    monsters:    { src: 'f5shots/monsters.png',     w: 1280,  h: 860 },
    bag:         { src: 'f5shots/bag.png',          w: 1280,  h: 860 },
    t60_bag:     { src: 'f5shots/t60_bag.png',     w: 1280, h: 860 },
    disciplines: { src: 'f5shots/disciplines.png',  w: 1280,  h: 860 },
    map:         { src: 'f5shots/map.png',          w: 1280,  h: 860 },
    trophies:    { src: 'f5shots/trophies.png',     w: 1280,  h: 860 },
    dev:         { src: 'f5shots/dev.png',          w: 1280,  h: 860 },
    shop:        { src: 'f5shots/shop.png',         w: 1280,  h: 860 },
    run:         { src: 'f5shots/run.png',          w: 960,  h: 460 },
    elcid:       { src: 'f5shots/elcid.png',        w: 960,  h: 460 },
    elcidmap:    { src: 'f5shots/elcidmap.png',     w: 1280, h: 860 },
    woods:       { src: 'f5shots/woods.png',        w: 960,  h: 460 },
    northgate:   { src: 'f5shots/northgate.png',    w: 960,  h: 460 },
    volume:      { src: 'f5shots/volume.png',       w: 960,  h: 460 },
    encounters:  { src: 'f5shots/encounters.png',   w: 1280, h: 860 },
    footing:     { src: 'f5shots/footing.png',      w: 1400, h: 900 },
    diegetic:    { src: 'f5shots/diegetic.png',     w: 960,  h: 460 },
    signpost:    { src: 'f5shots/signpost.png',     w: 960,  h: 460 },
    factionbars: { src: 'f5shots/factionbars.png',  w: 960,  h: 460 },
    t44_gather: { src: 'f5shots/t44_gather.png', w: 1400, h: 900 },
    t54_npcs:   { src: 'f5shots/t54_npcs.png', w: 960, h: 460 },
    sheetE69:    { src: 'timelapse/2026-12-18-grounded-stone-02.png',w: 1500, h: 1400 },
    sheetWorld:  { src: 'timelapse/2026-12-18-landmarks-01.png',w: 1300, h: 5400 },
    sheetHorizon:{ src: 'timelapse/2026-12-18-straight-horizon-02.png',w: 1400, h: 2600 },
    sheetFont:   { src: 'timelapse/2026-12-18-cinzel-face-01.png',w: 1200, h: 1500 },
    t15_t17_battle: { src: 'f5shots/t15_t17_battle.png', w: 1400, h: 900 },
    t14a_world: { src: 'f5shots/t14a_world.png', w: 960, h: 460 },
    t14b_elcid: { src: 'f5shots/t14b_elcid.png', w: 960, h: 460 },
    t42_island: { src: 'f5shots/t42_island.png', w: 960, h: 460 },
    t52_island: { src: 'f5shots/t52_island.png', w: 960, h: 460 },
    t43_revert: { src: 'f5shots/t43_revert.png', w: 1400, h: 900 },
    t33_battle: { src: 'f5shots/t33_battle.png', w: 1400, h: 900 },
    t55a_village: { src: 'f5shots/t55a_village.png', w: 960, h: 460 },
    t55_tex:     { src: 'f5shots/t55_tex.png', w: 960, h: 460 },
    t55b_world:  { src: 'f5shots/t55b_world.png', w: 960, h: 460 },
     t55b_ground: { src: 'f5shots/t55b_ground.png', w: 960, h: 460 },
    t57_toasts:  { src: 'f5shots/t57_toasts.png', w: 960, h: 460 },
    t64_toasts:  { src: 'f5shots/t64_toasts.png', w: 960, h: 460 },
    t65_scale:   { src: 'f5shots/t65_scale.png', w: 960, h: 460 },
    t59_zoom:    { src: 'f5shots/t59_zoom.png', w: 960, h: 460 },
    t63_tex:    { src: 'f5shots/t63_tex.png', w: 960, h: 460 },
    t61_follow: { src: 'f5shots/t61_follow.png', w: 1280, h: 860 },
    t62_spawn:  { src: 'f5shots/t62_spawn.png',  w: 960,  h: 460 },
    t31b_coping: { src: 'f5shots/t31b_coping.png', w: 960, h: 460 },
    t58_walk: { src: 'f5shots/t58_walk.png', w: 960, h: 460 },
    t69_surfaces:  { src: 'f5shots/t69_surfaces.png',  w: 960,  h: 460 },
    t70_mountains: { src: 'f5shots/t70_mountains.png', w: 960,  h: 460 },
    t102_mountains: { src: 'f5shots/t102_mountains.png', w: 960,  h: 460 },
    t102b_massif: { src: 'f5shots/t102b_massif.png', w: 960, h: 460 },
    t71_hud_frame: { src: 'f5shots/t71_hud_frame.png', w: 1400, h: 900 },
    t72_bag:       { src: 'f5shots/t72_bag.png',       w: 1280, h: 860 },
    t55b_ground2:  { src: 'f5shots/t55b_ground2.png',  w: 960,  h: 460 },
    t74_weapons: { src: 'f5shots/t74_weapons.png', w: 1280, h: 860 },
  },
  builds: [
    {
      tag: 'v0.8.60-alpha.001', code: 'T102b', name: 'Stone Spires', items: [
        ['t102b_massif', 'World', 'Mountains now rise as faceted rock spires', 't102b_massif', 'Every mountain tile grew from a grey block into a faceted peak cluster: a tall main spire plus jagged flank shoulders, a low rock skirt covering the tile seam, and a pale cap on the tallest peaks.'],
        ['t102b_done', 'World', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before; smoke-test PASS.']
      ]
    },
    {
      tag: 'v0.8.59-alpha.001', code: 'T102', name: 'Mountain Massif Rebuild', items: [
        ['t102_mountains', 'World', 'Mountains stand taller with procedural peak silhouettes and height variation', 't102_mountains', 'Per‑tile height hash (hash(tx,ty,41)) makes every ^ tile a unique height; each ridge tile spawns a neighbour‑aware peak prop — tall interior, low shoulder edges; peak placeholder builds a painted box silhouette.'],
        ['t102_done', 'World', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before; smoke-test PASS with height/prop asserts.']
      ]
    },

    {
      tag: 'v0.8.58-alpha.001', code: 'T096', name: 'South Bridge Narrowing', items: [
      ['t96_narrow_south_road', 'World', 'South road and stone bridge narrowed to two tiles', null, 'The south road (rows 20-27 and 32-41) and the south stone bridge (rows 28-31) are now 2 tiles wide (cols 27-28), matching the other roads.'],
      ['t96_done', 'World', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before; smoke-test PASS with the updated road, bridge, cap and shoulder counts.']
    ] },
    {
      tag: 'v0.8.57-alpha.001', code: 'T088', name: 'South Road Narrowing', items: [
      ['t88_road', 'World', 'South road narrowed to two tiles', null, 'Road tiles count increased from 168 to 200, road caps 10 to 18, and worn shoulders 137 to 147.'],
      ['t88_done', 'World', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before; smoke-test PASS with the updated road counts.']
    ] },
    { tag: 'dev tools', code: 'T68', name: 'Master BGM loop-wrap & mastering CLI', items: [
      ['t68_loops', 'World', 'BGM loop-wrap and mastering tool', null, 'A command-line tool trims silence, wraps the tail into the head for seamless looping, scoops muddy mids, normalizes loudness, and encodes Ogg Vorbis music files.'],
      ['t68_done', 'World', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before; SAVE_SCHEMA stays 4.']
    ] },
    { tag: 'v0.8.56-alpha.001', code: 'T074', name: 'Wire Unique Weapon Models for All 6 Party Heroes & Shrink Spear (wp_spear)', items: [
      ['t74_weapons', 'World', 'Unique weapon models per hero', 't74_weapons', 'Each hero now carries only their own weapon — the mage a staff, the archer a bow, the heavy blade a greatsword, the dagger hero twin daggers, the spear knight a spear, the sword hero a sword and shield.'],
      ['t74_done', 'World', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before; smoke-test PASS.']
    ] },
    { tag: 'v0.8.53-alpha.001', code: 'T55-B', name: 'Ground Surface Color', items: [
      ['t55b_ground2', 'World', 'Ground shows grass, stone, leaf and wetstone textures', 't55b_ground2', 'The ground now paints its actual surface textures instead of reading black: meadow grass and moss, roads plaza slab, woods forest leaf, the shoreline wetstone — each tile carries real value-noise grain.'],
      ['t55b_groundfix', 'World', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before.']
    ] },
    { tag: 'v0.8.52-alpha.001', code: 'T55-B', name: 'Grounded Tint', items: [
      ['t55b_ground', 'World', 'Ground shows grass, stone, leaf and wetstone textures', 't55b_ground', 'The overworld ground now paints its surface textures instead of black: meadow reads grass and moss, roads plaza slab, woods forest leaf, the shoreline wetstone.'],
      ['t55b_fixdone', 'World', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before.']
    ] },
    { tag: 'v0.8.51-alpha.001', code: 'T069', name: 'Rig Eleven', items: [
      ['t69_surfaces', 'World', 'Ground now shows its painted surface textures', 't69_surfaces', 'Meadow reads as one continuous grass and moss sheet with no checkerboard; roads read as plaza slab, woods as forest leaf and the shoreline as wetstone.'],
      ['t69_done', 'World', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before.']
    ] },
    { tag: 'v0.8.51-alpha.001', code: 'T070', name: 'Rig Eleven', items: [
      ['t70_mountains', 'World', 'Mountains stand taller with rocky crags', 't70_mountains', 'Mountain and highland blocks use the rough wetstone texture, mountain tiles vary in height and carry scattered boulders and stone pillars instead of flat uniform blocks.'],
      ['t70_done', 'World', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before.']
    ] },
    { tag: 'v0.8.51-alpha.001', code: 'T071', name: 'Rig Eleven', items: [
      ['t71_hud_frame', 'Battle', 'Turn order and toasts stay inside the frame', 't71_hud_frame', 'In battle the turn-order strip and the achievement and ledger toasts sit inside the framed stage, so the top menu bar no longer clips them.'],
      ['t71_done', 'Battle', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before.']
    ] },
    { tag: 'v0.8.51-alpha.001', code: 'T072', name: 'Rig Eleven', items: [
      ['t72_bag', 'Modals', 'Bag and shop share one square slot grid', 't72_bag', 'The Global Bag and the shop now use the same compact square slots in rows, and stack counts sit inside the bottom-right corner of each slot.'],
      ['t72_done', 'Modals', 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before.']
    ] },
    { tag: 'v0.8.50-alpha.001', code: 'T55-B', name: 'Quiet Plates', items: [
      ['t55b_name', 'World', 'Nameplates are decluttered — only the NPCs nearest you (within 2 tiles) show their full name plaque; the rest carry a small always-on brass badge dot over their head, so clustered plates no longer stack over the village and overworld.', 't55b_world'],
      ['t55b_done', 'World', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before; smoke-test PASS.', null]
    ] },
    { tag: 'v0.8.49-alpha.001', code: 'T60', name: 'Square Bag', items: [
      ['t60', 'Modals', 'The Global Bag and the shop grids now show crisp compact square slots (64×64) arranged in horizontal rows, and each stack count badge (x2) sits in the bottom-right corner of its own slot instead of the modal corner.', 't60_bag'],
      ['t60_done', 'Modals', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before; smoke-test PASS.', null]
    ] },
    { tag: 'v0.8.49-alpha.001', code: 'T67', name: 'Melodic Resonance', items: [
      ['t67_engine', 'World', 'Music engine with seamless looping, _v1/_v2/_v3 variant picking, ~1 s equal-power crossfades, instant combat snap-in, and musicVolume/musicEnabled from sinistral.settings.v1 (no SAVE_SCHEMA bump).', null],
      ['t67_done', 'World', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before; smoke-test PASS with the new T67 music asserts.', null]
    ] },
    { tag: 'v0.8.48-alpha.001', code: 'T65', name: 'True Measure', items: [
      ['t65', 'World', 'The hero keeps the 1.7 world scale on the zoomed-out overworld but drops to 1.15 in towns and instances, and NPC and monster spawn scale matches the player, so the pulled-back camera no longer dwarfs actors; buildings, roads and bridges are untouched.', 't65_scale'],
      ['t65_done', 'World', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before; smoke-test PASS with the new T65 asserts.', null]
    ] },
    { tag: 'v0.8.47-alpha.001', code: 'T64', name: 'Toast Frame', items: [
      ['t64', 'World', 'The Mark / Ledger toast stack now mounts inside #app-shell instead of document.body: .banner-stack { position:absolute; top:68px; left:12px; } stays below the main bar in world mode and still drops below the turn-order strip in battle.', 't64_toasts'],
      ['t64_done', 'World', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before; smoke-test PASS with the new T64 asserts.', null]
    ] },
    { tag: 'v0.8.46-alpha.001', code: 'T58', name: 'Walk Smooth', items: [
      ['t58_walk', 'World', 'The hero walk clip now swings both arms smoothly forward and back at the sides as a seamless cycle — a single step no longer flicks the hand up, and continuous walking stays a smooth forward stride.', 't58_walk'],
      ['t58_done', 'World', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before; smoke-test PASS with the new T58 asserts.', null]
    ] },
    { tag: 'v0.8.45-alpha.001', name: 'Party Follower', items: [
      ['t61x', 'World', 'Party followers now rotate to face along the snake toward the leader or the tile ahead of them instead of staying stuck facing north; turns are smooth (no snap) and the gathering pose is untouched.', 't61_follow'],
      ['t61y', 'World', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before; smoke-test PASS with the new T61 asserts.', null]
    ] },
    { tag: 'v0.8.44-alpha.001', name: 'Surface Ground', items: [
      ['t62x', 'World', 'Elcid east exit and Whispering Woods west gate now open straight onto the overworld at (30,19) and (45,12); new-game spawn (26,20) faces north in front of Elcid South Gate.', 't62_spawn'],
      ['t62y', 'World', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before; smoke-test PASS with the new T62 asserts.', null],
      ['t63x', 'World', 'The overworld ground now shows its procedural surface textures — meadow reads grass/moss, road reads plaza slab, woods reads forest leaf and the shoreline ring reads wetstone, each unmixed by tile colour.', 't63_tex'],
      ['t63y', 'World', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before; smoke-test PASS with the new T63 asserts.', null]
    ] },
    { tag: 'v0.8.43-alpha.001', name: 'Ticket 59 Zoom', items: [
      ['t59x', 'World', 'The overworld camera pulls back (distance 32 → 42) and heroes grow bigger (scale 1.3 → 1.7) — the island reads as a more open diorama with breathing room around the party; the far plane rises to 60 so nothing is clipped. Pitch 40 / fov 30 / yaw 0 unchanged; battle & instance lenses untouched.', 't59_zoom'],
      ['t59y', 'World', 'Everything else unchanged: saves and controls work as before; smoke-test PASS with the new lens asserts.', null]
    ] },
    { tag: 'v0.8.42-alpha.001', name: 'Ticket 57 Toasts', items: [
      ['t57x', 'World', 'The Mark/Achievement + Ledger toast stack moves from top-right to <b>top-left</b> (.banner-stack left:16px, align-items:flex-start) so it never collides with the battle turn-order strip on the right side of the screen; floating in-world toasts stay where they are.', 't57_toasts'],
      ['t57y', 'World', 'Everything else unchanged: battle backdrops, saves, controls work as before; smoke-test PASS with the new toast position asserts.', null]
    ] },
    { tag: 'v0.8.41-alpha.001', code: 'T31b', name: 'Wall Coping', items: [
      ['t31b_coping', 'World', 'Stone walls now wear a chamfered cap (bld_coping) along the top edge so village, dungeon and woods walls read as built masonry instead of bare blocks.', 't31b_coping'],
      ['t31b_done', 'World', 'Everything else unchanged: existing saves load as before, no new sound, no new key; smoke-test PASS.', null]
    ] },
    { tag: 'v0.8.41-alpha.001', name: 'Ticket 55 Surfaces', items: [
      ['t55x', 'World', 'The four ground surface textures are now procedural 512x512 seamless tileables — grass/moss, forest leaf, plaza slab and wetstone replace the broken ComfyUI art, so meadow, woods, road and shoreline each show a consistent painted texture with no visible seams.', 't55_tex'],
      ['t55y', 'World', 'Everything else unchanged: battle backdrops, saves and controls work as before; smoke-test PASS with the new surface pack asserts (4 textures packed at 512x512).', null]
    ] },
    { tag: 'v0.8.40-alpha.001', name: 'Ticket 55-A Ground', items: [
      ['t55a', 'World', 'Ground surfaces follow the terrain — roads, meadow, woods and shoreline each show their own painted surface, with a wet-stone ring where land meets water.', 't55a_village'],
      ['t55b', 'World', 'Shoreline bevel — land cells touching water flip to the quay wetstone surface so the shore ring reads as wet stone.', null],
      ['t55c', 'World', 'Value split & UVs — per-tile vertex colour picks surface texture / lighting tone; top-quad UVs (0,0,1,0,1,1,0,1) and side quads map edge-to-top; side-cliff AO baked in.', null],
      ['t55d', 'World', 'Cache-keyed per-surface materials — surf() now takes map / repeatU / repeatV opts plus an optional surfaceName keyed by (hex|surfaceName) so shore vs plain tiles draw separate materials.', null],
      ['t55e', 'World', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before; smoke-test PASS.', null]
    ] },
    { tag: 'v0.8.39-alpha.001', name: 'Painted Grounds', items: [
      ['t33a', 'Battle', 'The three pixel-art battle backdrops (meadow, cavern, shrine) are replaced with <b>painted dark-fantasy plates</b> in the locked ink-heavy diorama style — the far wall of every arena now reads as a painted scene instead of a flat pixel band.', 't33_battle'],
      ['t33b', 'Battle', 'The battle arena floor now carries a subtle <b>weathered-earth surface</b> (a seamless 512-pixel painted tile, repeated 8 x 6) laid over the moss checker, so the diorama floor reads like trampled painted ground instead of flat colour.', null],
      ['t33c', 'World', 'The 4 seamless surface textures (Elcid cobblestone, cliff stone, dungeon flagstone, battle earth) are embedded and shipped over file:// — the Elcid streets, cliffs and dungeon walls pick up their maps on the next ground-sweep ticket.', null],
      ['t33d', 'World', 'Everything else unchanged: existing saves load as before (SAVE_SCHEMA stays 4), sounds and controls work as before, smoke-test PASS.', null]
    ] },
    { tag: 'v0.8.38-alpha.001', name: 'Faces of Elcid', items: [
      ['t54a', 'World', 'The townsfolk of Elcid Village — <b>Sera of the Scales</b>, the Innkeeper, Selina, Virgil, Sister Cassia, Master Tubal, Paracels and the Scout — are now <b>3D rigs</b> in their own palette and role look (Sera\'s circlet, Virgil\'s hood, the smith\'s long hair) instead of flat 2D cutouts: they stand on their tiles, face you, and breathe through the idle clip. The 2D painted busts still open in dialogue.', 't54_npcs'],
      ['t54b', 'World', 'The world NPC meshes reuse the shared hero rig with per-NPC tint + identity (the dedicated npc_*.js silhouette meshes are the queued Blender follow-up); SAVE_SCHEMA stays 4, no new script tag / sound; smoke-test PASS with the new T54 asserts.', null]
    ] },
    { tag: 'v0.8.37-alpha.001', name: 'Steady Stride', items: [
      ['t53a', 'World', 'Taking a single step forward no longer makes the hero\'s hand flick up for a split second: the walk clip now <b>warm-starts at its near-rest pose</b> (instead of the extreme stride keyframe) and the idle-to-walk blend is a touch softer, so the arms swing into stride gently. Continuous walking and gathering (chop/mine/fish) are unchanged.', null],
      ['t53b', 'World', 'Everything else unchanged: no script-file change, SAVE_SCHEMA stays 4, no new sound, no new key; smoke-test PASS with the new T53 asserts (no hero_rig rebuild taken).', null]
    ] },
    { tag: 'v0.8.36-alpha.001', name: 'Understory', items: [
      ['t47a', 'World', 'The overworld trees are scaled back down to crisp diorama proportion (canopy ~0.8–1.1, the choppable oaks ~0.9 — Ticket 14b\'s oversized canopies reverted) and the <b>Whispering Woods</b> gate at (44, 10) got a small front-edge clearing at its south approach, so the archway and its label read clearly over open ground. Boats + streetlamps (14b) stay as they were.', null],
      ['t47b', 'World', 'Everything else unchanged: the gate still enters the Whispering Woods instance, SAVE_SCHEMA stays 4, no new sound, no new key; smoke-test PASS with the new 2024-walkable-tile asserts.', null]
    ] },
    { tag: 'v0.8.35-alpha.001', name: 'Bare Roads', items: [
      ['t45a', 'World', 'The two brown <b>wooden signposts</b> are gone from the overworld roads (the E72 batch-2 decor) — their placement data and the 2D framing pass no longer draw them. The road caps, worn shoulders, mountain ridges, dead pines and streak drift stay exactly as they were.', null],
      ['t45b', 'World', 'Everything else unchanged: no new script file, SAVE_SCHEMA stays 4, no new sound, no new key; smoke-test PASS with the T45 signpost-removal asserts and the F5 shot audit PASS.', null]
    ] },
    { tag: 'v0.8.34-alpha.001', name: 'Old Workings', items: [
      ['t44a', 'World', 'The gathering animations are back in the 3D world view: when the leader chops an oak, swings a pick at a vein or works a fishing spot, the hero plays the matching <b>chop / mine / fish</b> rig clip, faces the node and turns to it with a smooth shortest-angle swing (restored after the merge dropped it).', null],
      ['t44b', 'World', 'Everything else unchanged: no new script file, SAVE_SCHEMA stays 4, no new sound, no new key; smoke-test PASS with the new T44 source asserts and the F5 shot audit PASS.', null]
    ] },
    { tag: 'v0.8.33-alpha.001', name: 'Old Bones', items: [
      ['t43a', 'Battle', 'Wayay and the Skeletal Revenant (the risen <b>Unclaimed Frame</b>) revert from their Ticket 36 rigged meshes back to the procedural 3D placeholder shapes — the floating water-spirit and the bone soldier with the rusted blade — in both battle and the overworld (never 2D cutouts). The other four monsters (Carrion, Wraith, Behemoth, Sovereign) keep their rigged meshes.', 't43_revert'],
      ['t43b', 'Battle', 'Everything else unchanged: the mon_wayay / mon_revenant model files stay on disk but are no longer wired; smoke-test PASS with the G11 real-mesh list narrowed to 4; SAVE_SCHEMA stays 4, no new sound.', null]
    ] },
    { tag: 'v0.8.32-alpha.001', name: 'True Island', items: [
      ['t52a', 'World', 'The starting island (<b>The Vestibule</b>) is the original 36 × 28 island scaled up an <b>exact 2×</b> — every tile doubled, so the coastlines, mountain ridges, roads, stone bridges, Elcid Village, the Phenomenon Gate, the Watchtower, Whispering Woods and Sinistral Peak now sit exactly where the original map put them, with zero drifted tiles. The party spawns back on the north road below the gate at (26, 16).', 't52_island'],
      ['t52b', 'World', 'The map data, spawn, all five portals (Elcid, the north door, Whispering Woods, Sinistral Peak, the Phenomenon Gate) and the Watchtower were re-scaled 2× from the original 5add334 snapshot; the north ridge seam socket sits at (26-27, 0) and the encounter ramp still adds +1 enemy level every 8 tiles out from the village door.', null],
      ['t52c', 'World', 'Everything else unchanged: no new script file, SAVE_SCHEMA stays 4, no new sound, no new key; smoke-test PASS with the exact-2× asserts and the F5 shot audit PASS.', null]
    ] },
    { tag: 'v0.8.31-alpha.001', name: 'Wild Coast', items: [
      ['t42a', 'World', 'The starting island (<b>The Vestibule</b>) is back to its true organic shape at double size — a roomy <b>72 × 56</b> island with curved coastlines and mountain ridges, an inland bay between the north and south landmasses, the stone bridge and east causeway across it, and Elcid Village, the Phenomenon Gate, the Watchtower, Whispering Woods and Sinistral Peak spread out with room to breathe.', 't42_island'],
      ['t42b', 'World', 'Encounters still get tougher the farther you roam from Elcid, but the ramp is gentler on the bigger map: one enemy level every 8 tiles out (was 4), same +6 cap and the same stat/exp bonus.', null],
      ['t42c', 'World', 'Everything else unchanged: no new script file, SAVE_SCHEMA stays 4, no new sound, no new key; smoke-test PASS with the new 72 × 56 asserts and the F5 shot audit PASS.', null]
    ] },
    { tag: 'v0.8.30-alpha.001', name: 'Brass and Timber', items: [
      ['t14b3', 'World', 'Elcid Village: the <b>ten brass streetlamps</b> now stand on the road curbs/edges instead of the middle of the lane — the Town Well lamp, the market corners, the avenue lamps (by the Scalehouse, the canal bridge, both gates), the chapel path and the east-west road lamps all sit on the edge with their warm ground pools intact.', 't14b_elcid'],
      ['t14b2', 'World', 'The <b>oak trees</b> stand clearly taller than the party — in Elcid Village, Whispering Woods and across the overworld woods — and the <b>moored riverboats</b> in Elcid’s canal are about 2.2x bigger so they read as wooden skiffs on the water.'],
      ['t14a1', 'World', 'The top island of <b>The Vestibule</b> is now a roomier <b>48 × 36</b> map: Elcid Village, the Phenomenon Gate, the Watchtower, Whispering Woods and Sinistral Peak have room to breathe, with the roads and bridges stretched out and the landmark plates no longer crowding each other.', 't14a_world'],
      ['t14c', 'World', 'Everything else unchanged: no new script file, SAVE_SCHEMA stays 4, no new sound, no new key; smoke-test PASS and the F5 shot audit PASS.']
    ] },
    { tag: 'v0.8.29-alpha.001', name: 'Bright Pills', items: [
      ['t17', 'Battle', 'The battle action banner (<b>Vesper attacks Calcified Choir.</b>) now sets in the bundled <b>Cinzel</b> gothic face - weight 600, 0.04em tracking and a soft ink drop shadow - instead of the plain Georgia serif. The D147 12 px type size and 30 px box are unchanged.', 't15_t17_battle'],
      ['t15', 'Battle', 'The top-left <b>turn-order strip</b> reads at a glance over any backdrop: solid slate-charcoal backing, brass hairline frame, bright labels, enemies tinted rose, the R+1 next-round preview turns muted and the acting unit on a bright gold pill.'],
      ['t15b', 'Top bar', 'The duplicate <b>Flee</b> button in the top navigation bar is gone. <b>FLEE [5]</b> in the battle command dock still works exactly as before.'],
      ['t15c', 'Battle', 'Everything else unchanged: no new script file, SAVE_SCHEMA stays 4, no new sound, no new key; smoke PASS with the re-cut D147 banner assert (the banner is now the Cinzel face), the @-prefixed is-next turn pill and the guarded FLEE-free top bar; no save field, no wipe.'],
    ] },
    { tag: 'v0.8.28-alpha.001', name: 'The Bank', items: [
      ['bk01', 'Modals', 'The Bank — Melvor-style bag & shop slot grid (`src/ui/bagUI.js`, pure model module `renderGrid` + `bagSlotsFromEntries`). The Bag window shows one slot per entry: square slot, centred delivered icon, stack count bottom-right, coloured glyph fallback for missing icons; open a slot → detail strip (name × qty, description; **Use on Party** only out-of-battle). Shop Buy shelf + Sell list share the same grid with a price chip per slot — tap a slot → detail strip with Buy / Sell button; same one-unit-per-click sell rule, same prices, pure helpers `stockFor / buy / sellBag / sellGear / sellEntries` untouched. Append-only `.slot-grid` / `.slot` / `.slot-icon` / `.slot-qty` CSS block; one new `<script>` tag (`?v=` 85 → 86). Smoke block **G34**; bank picture rides on the existing `bag` screenshot; **no save change, no new sound, 41 Marks unchanged**. Bumped → `v0.8.28-alpha.001` "The Bank". **Next:** user F5 block `bk01` + roadmap close-out → then **▶ E70 — "Counterplay"**, **▶ E58 — "Phenomenon Pools & Sinks"**, **✋ E80 — "Skies of Alefia"**.'],
      ['bk02', 'Modals', 'Everything else unchanged: the new `src/ui/bagUI.js` script tag only (`?v=` 85 → 86), SAVE_SCHEMA stays 4, no new save field / sound / key, 41 Marks unchanged; smoke **G34** asserts grid model, icon coverage, fallback tiles, shelf / sell prices, usable flag and delegation; `node scripts/f5-shots.js --audit` PASS, `docs/WIKI.md` regenerated.']
    ],
  },
    { tag: 'v0.8.27-alpha.001', name: 'The Crossroads', items: [
      ['cr05', 'Modals', 'Everything else unchanged: ?v= stays 85 (no new script file), SAVE_SCHEMA stays 4 (no new saved field), no new sound, no new key, 41 Marks unchanged; smoke PASS with the new G33 asserts and the re-pinned E8 / E23 / G11 / G12 / G15 / G25 blocks; validate-art PASS; the wiki regenerated.'],
      ['cr04', 'World', 'The old single glow on the village square is gone — <b>ten brass lamp streetlamps</b> now stand along the avenues (the Town Well, the market corners, the avenue, the chapel path, the east-west road), each with its own slow warm pool and a post; the moored boats moved to the canal; a defeat wakes you outside the Walled Lamp Inn.'],
      ['cr03', 'World', 'New people to talk to: <b>Virgil the Unlit</b> at the Watchpost, <b>Sister Cassia</b> in the Covenant Chapel and <b>Paracels</b> beside the Apothecary — Selina (Apothecary &amp; Gardens), the innkeeper (Walled Lamp Inn), Sera (Scalehouse), the Town Scout (South Gate road) and Master Tubal (Foundry Annex) have moved to their own buildings.'],
      ['cr02', 'World', 'The three gates work: the <b>South Gate</b> steps back out to the road, the <b>North Gate</b> comes out facing the Phenomenon Gate road (and walking in from the north road enters by the North Gate), the <b>Whispering Woods Gate</b> opens straight into the woods (walk out of the woods\' west edge to come back in).'],
      ['cr01', 'World', 'Elcid is now the full <b>64 × 60 town</b> from the sheet: the river and canal, the Central Market with the Town Well, the Foundry Annex, the Watchpost, the Scalehouse, the Walled Lamp Inn, the Covenant Chapel, the Apothecary &amp; Gardens and the Canal Docks &amp; Watermill — ten landmark buildings in 3D — and a small place-name caption fades in as you walk into each district (Foundry Ward · Watch Row · Scale Row · Lamp Row · The Wellmarket · Chapel Close · Physic Gardens · The Millrace · The Crofts).']
    ] },
    { tag: 'v0.8.26-alpha.001', name: 'Verdant Ledger', items: [
      ['fb05', 'Modals', 'Everything else unchanged: ?v= 85 (84 scripts + styles.css — the new src/ui/factionUI.js), SAVE_SCHEMA stays 4 (the meter rename reads the old key as an alias — no wipe), no new sound, no new key, 41 Marks unchanged; smoke PASS with the new G32 asserts (thresholds 10 / 25 / 50 in both modules, the verdant id + legacy wildgrove alias, the zeroFlags fix, meters rehydrating, the dev toggle) and the older E68 / E64 asserts re-cut to the canon; the wiki regenerated.'],
      ['fb04', 'Modals', 'The fourth meter now reads <b>Verdant Canopy</b> everywhere — the bars, the world names and the wiki — and the old Wildgrove name is gone. An old save that still carries the old key loads its meter into Verdant Canopy unchanged (no reset).'],
      ['fb03', 'Modals', 'Two fixes ride along: a reloaded save now <b>keeps its four faction meters</b> (they used to come back as 0s), and the idle-sync tier flags are now exactly <b>10 / 25 / 50</b> (the old flag set still read 25 / 50 / 75).'],
      ['fb02', 'Modals', 'Dev Tools (F2) now has an <b>Ideological Weight (dev) — session only</b> section: <b>Faction bars: ON / OFF</b> — off by default, resets on reload (like Easy Catch), and switching it logs a <code>[Dev]</code> line.'],
      ['fb01', 'Modals', 'The four <b>Ideological Weight bars</b> (Lantern Wardens · Ashbound Foundry · Covenant Choir · Verdant Canopy) now draw for real: numeric 0–100 meters along the bottom of the screen with tier marks at <b>10 / 25 / 50</b>, fed by your play — a wild fight weighs Wardens +1, a trade weighs Foundry +2, a blue treasure weighs Verdant Canopy +2.', 'factionbars']
    ] },
    { tag: 'v0.8.25-alpha.001', name: 'Ridgeline', items: [
      ['dg05', 'World', 'Everything else unchanged: ?v= 84 (83 scripts + styles.css — no new script file), SAVE_SCHEMA stays 4, no new sound, no new key, 41 Marks unchanged; everything is code-built under the D220 budget (no new PNG, no new light, no shadow caster); smoke PASS with the new G31 asserts (the signed knobs, the 48 ridge columns · 8 pines · 5 caps · 67 shoulders · 4 anchor props, the clean desc untouched without the flag, the land bounds unchanged).'],
      ['dg04', 'World', 'A thin <b>streak drift</b> crosses the overworld: 26 pale dashes sliding on a 9 s loop, drawn on the 2D overlay pass — it never fogs and costs nothing in WebGL (the fog-tint alternative was not taken).'],
      ['dg03', 'World', '<b>Skyline anchors</b>: a faint dark tower now rises behind the Elcid gate, and a two-post arch with a crown stands behind the Whispering Woods gate — box stand-ins that lift the skyline a storey at the two landmark gates.'],
      ['dg02', 'World', 'The <b>road</b> reads into the ground now: every road tile that meets a bridge or a gate gets a <b>cap</b> (blended 50 % toward the bridge stone or the village turf), every ground tile touching a road gets a <b>worn shoulder</b> (30 % toward the road), and <b>two signposts</b> stand at the road forks — the east causeway elbow (29, 10) and the south T (14, 20).', 'signpost'],
      ['dg01', 'World', 'A <b>dark silhouette ridge band</b> now frames the island’s north edge: 48 extra dark ground columns (2 deep behind the 24 north-rim columns — 40 % toward night near and 68 % far, taller behind mountains) with <b>8 dead-pine silhouettes</b> along the near column, closing the plain gaps in the north skyline.', 'diegetic']
    ] },
    { tag: 'v0.8.24-alpha.001', name: 'True Footing', items: [
      ['tf03', 'World', 'Everything else unchanged: ?v= 84 (83 scripts + styles.css — no new script tag), SAVE_SCHEMA stays 4, no new sound, no new key, 41 Marks unchanged; smoke PASS with the new G30 asserts (every 3D actor + the camera focus + the actor tags read (tx + 0.5, ty + 0.5), the hero on (13, 8) lands on the scene tile centre (-4.5, -5.5), no 0.74 / 0.72 anchor left in the 3D pass, the framing stays the same). The 2D fallback keeps its old feet anchor.'],
      ['tf02', 'World', 'The same centre now carries every 3D actor: the village party followers, the companion Wayay, the villagers (incl. Master Tubal), and the roaming monsters + the boss (with its name tag) all stand on the middle of their own tile instead of a quarter-tile south.'],
      ['tf01', 'World', 'The hero now stands <b>dead-centre on the tile he is actually on</b> in the 3D overworld / village view: the 2D canvas’s 0.74 feet anchor (a 2.5D trick) was carried into the 3D pass and put him about a quarter-tile south of his tile — his feet and the gold ring under them now sit on the tile’s centre (and clicking him picks the tile he stands on).', 'footing@590,350,225,150']
    ] },
    { tag: 'v0.8.23-alpha.001', name: 'Quiet Roads', items: [
      ['qr03', 'Modals', 'Everything else unchanged: ?v= 84 (83 scripts + styles.css — no new script tag), SAVE_SCHEMA stays 4 (both switches are session-only dev flags, never saved), no new sound, no new key, 41 Marks unchanged; smoke PASS with the new G29 asserts (both flags default OFF, the overworld wild roll stays quiet, the monster bump / contact / E all pass through, the manual test battles still launch).'],
      ['qr02', 'Modals', 'The same section has <b>Instance monsters: OFF</b> — the roaming monsters in Whispering Woods, Sinistral Peak and the Phenomenon floors never start a battle: you walk straight past them, they never step onto you, and pressing E beside one does nothing (they stay visible and keep roaming).'],
      ['qr01', 'Modals', 'Dev Tools now has an <b>Encounters (dev) — session only</b> section: <b>Overworld wild encounters: OFF</b> stops the wild grass / woods / highland / plains tiles from rolling a random fight — walk the whole island in peace. Both switches reset on reload (like Easy Catch) and the menu’s manual test battles still launch.', 'encounters']
    ] },
    { tag: 'v0.8.22-alpha.001', name: 'The Brass Dial', items: [
      ['vd03', 'World', 'Everything else unchanged: ?v= 84 (83 scripts + styles.css — the new src/ui/audioUI.js), SAVE_SCHEMA stays 4 (the volume lives in sinistral.settings.v1, not the save), no new sound, no new key, 41 Marks unchanged; smoke PASS with the new G28 asserts (the glyph + slider markup, the slider → Sfx volume trace, the mute flip, the settings blob, the Dev Tools sync).'],
      ['vd02', 'World', 'The <b>speaker glyph</b> beside the slider is the mute toggle: click it and the sound waves turn into an X — click again to unmute. Muting never changes the volume setting, and Dev Tools → Audio shows the same ON / MUTED state.'],
      ['vd01', 'World', 'A <b>volume slider</b> now sits at the right end of the bottom status strip on the world / village screens (beside the terrain badge line): drag it to set the sound volume in 5 % steps (0–100 %), and the setting is remembered between sessions — it is the same Sfx volume Dev Tools → Audio edits. In battle the Dev Tools slider is still the one.', 'volume']
    ] },
    { tag: 'v0.8.21-alpha.001', name: 'The Nine Blocks', items: [
      ['nb05', 'World', 'Everything else unchanged: ?v= 83 (82 scripts + styles.css — the new src/data/worldBlocks.js), SAVE_SCHEMA stays 4, no new sound, no new key, 41 Marks unchanged; smoke PASS with the new G27 asserts (the 3 × 3 block grid, the north ridge socket, the two-step walk to the gate, the Watchtower walls) and the older gate asserts (E3-B · G6 · G13 · G15 · G26 · E23) re-cut to the moved gate.'],
      ['nb04', 'World', 'The 3 × 3 world-block grid is data now: the shipped island is the centre block (<b>The Vestibule</b>), the <b>Ashbound Foundry</b> block sits top-left, and the seam contract sits on the highland pair the gate freed — the north <b>ridge socket</b> <code>vestibule_north</code> (socket types road · river · ridge; its target fills when that north block is authored).'],
      ['nb03', 'World', 'The road north of the gate is a short stub: the two road tiles above the gate revert to plain grass, so the road runs rows 6–8 only and the walk from the spawn to the gate is two safe road steps.'],
      ['nb02', 'World', 'A new <b>Watchtower</b> stands on the east flank beside the gate (tiles 15–16, row 6): a tall stone tower with a slate roof and two warm door lights — its tiles are solid, and the Map modal now shows a Watchtower building marker.'],
      ['nb01', 'World', 'The <b>Phenomenon Gate</b> has moved off the far north edge down to Elcid’s northern edge: it now stands on the road pair (13–14, 6), two steps north of the spawn — the broken stone ring and its cold glow sit right beside the village door, with the Watchtower beside it and the old highland walk north now open ridge.', 'northgate']
    ] },
    { tag: 'v0.8.20-alpha.002', name: 'Front Rank', items: [
      ['fr04', 'Battle', 'Everything else unchanged: ?v= 82 (81 scripts + styles.css), SAVE_SCHEMA stays 4, no new sound, no new key, 41 Marks unchanged; the battle lens (pitch 20° · fov 40° · distance 12.5), the Wide Floor slab, the camera sway, the party cards (top-left), the command dock + log (right), the turn bar and the 2D fallback are untouched; smoke PASS with the revised D263 asserts.'],
      ['fr03', 'Battle', 'The <b>foe rank sits a step to the right</b> and <b>turns toward the party</b>: three enemies stand L · C · R about their own centre at x 429 / 539 / 654 (111-115 px apart — nameplates never overlap), pulled a little forward off the far horizon line, the right-hand foes turning left at the party (up to ~32°) — and the <b>boss stands centre-back</b> on that line (x 536), its head clear of the turn strip.'],
      ['fr02', 'Battle', 'The <b>party row sits a step to the left</b> and <b>leans diagonally</b> at the foes: the horizontal row now runs x 256..589 (mid 422.5, ~57 px left of centre) with backs to the camera, the left-hand heroes turning the most toward the right-hand foe line (~29° down to ~0.6° across the row), the even slots the melee front row and the odd slots a step further back.'],
      ['fr01', 'Battle', 'The battle camera is <b>straight on, from behind the party</b> (yaw 0°): it sits lower and closer (pitch 20° · fov 40° · distance 12.5), so the horizon line sits in the upper third, the enemies read taller facing you, and the party reads large in the foreground.', 'battle']
    ] },
    { tag: 'v0.8.19-alpha.001', name: 'Small Motions', items: [
      ['dm04', 'World', 'Everything else unchanged: ?v= 82 (81 scripts + styles.css), SAVE_SCHEMA stays 4, no new sound, no new key, 41 Marks unchanged; smoke PASS with the new G25 asserts (the beacon / smoke / lantern / mote / boat anchors and the wave clock).'],
      ['dm03', 'World', 'A tiny <b>lantern</b> now hangs from each surviving bridge post — four on the north bridge, four on the south bridge, four on the east causeway — and sways gently like a pendulum, each at its own rhythm.'],
      ['dm02', 'World', 'In <b>Whispering Woods</b> (and over the dark woods and tall grass of the overworld) pale <b>spore motes</b> drift slowly around and rise, then loop — a soft green dust that never blocks the view.', 'woods'],
      ['dm01', 'World', 'Elcid Village breathes: a warm <b>beacon glow</b> pulses slowly on the village square (about one breath every 3.6 s), <b>three smoke puffs</b> climb off the inn roof and fade, and <b>three small boats</b> bob and roll on the river beside the two fishing spots.', 'elcid']
    ] },
    { tag: 'v0.8.18-alpha.001', name: 'Breathing Room', items: [
      ['br03', 'World', 'Everything else unchanged: ?v= 81 (80 scripts + styles.css), SAVE_SCHEMA stays 4, the battle lens is untouched (pitch 23 · fov 36 · distance 16, D212), no new sound, no new key, 41 Marks unchanged; smoke PASS with the new G24 asserts (the 40 / 32 / 30 lens, the 1.5 u look-ahead, the 6-tile reach + 35 % give shore clamp).'],
      ['br02', 'World', 'Near the shoreline the frame no longer swings far out over open sea: standing on a shore tile holds the camera inside the island’s land bounds (± 6 tiles of reach, beyond which the leader only drags it 35 %) — the west shore keeps the island in view instead of running out over water.'],
      ['br01', 'World', 'The overworld reads wider: the world camera pulls back and tips down a little (pitch 40°, distance 32, fov 30° unchanged) and aims 1.5 u north of the leader, so the leader sits <b>lower-centre</b> with more of the road ahead in view instead of the island edges crowding the frame.']
    ] },
    { tag: 'v0.8.17-alpha.001', name: 'The Lantern Ledger', items: [
      ['lw03', 'Modals', 'Everything else unchanged: ?v= 81 (80 scripts + styles.css), SAVE_SCHEMA stays 4 (the Ledger adds no save field), no new sound; smoke PASS with the new G23 asserts.'],
      ['lw02', 'Modals', 'The Ledger closes <b>in order</b> — entry I starts active and the rest read <b>Sealed — close entry … first</b>; a closed entry reads <b>✓ Closed</b> and the open one shows its progress bar (e.g. <b>Steps walked 0/100</b>). The header line reads <b>North Phenomenon Gate: sealed</b> and turns <b>open</b> when the closing entry (<b>VIII. The Ledger Closed ★</b> — defeat The False Demiurge at Sinistral Peak) closes.'],
      ['lw01', 'Top bar', 'A new <b>Journal</b> button sits beside <b>Marks</b> in the top bar (key <b>J</b>): it opens <b>Lantern Warden Ledger</b> — the 8 authored Warden entries (I. The Unlit Road · II. The Walled Lamp · III. Where the Boughs Whisper · IV. Bones That Refuse · V. What the Dead Left Behind · VI. A Steady Hand · VII. The Peak\'s Shadow · VIII. The Ledger Closed), each with its giver, charge and progress; closing an entry raises a banner + log line, and two new Marks (The Ledger Opens · The Ledger Closed) join Marks of Malkuth (41 goals).']
    ] },
    { tag: 'v0.8.16-alpha.001', name: 'Forge & Hearth', items: [
      ['fh03', 'Modals', 'Everything else unchanged: ?v= 78 (77 scripts + styles.css), SAVE_SCHEMA 3 → 4 (D169 — the gear temper level rides on the gear instance), no new sound, no new key.'],
      ['fh02', 'Modals', 'The same window <b>tempers gear</b>: every piece you own is listed with its stats now → next, a <b>Temper +1</b> / <b>Temper +2</b> button (disabled until you hold the Bronze Ingot / Crucible Steel Bar and the gold fee) and MAX at +2 — a tempered piece raises the hero\'s real stats.'],
      ['fh01', 'World', '<b>Master Tubal, the smith</b>, stands on the east side of Elcid Village (beside the road, tile 16,5) — talk to him (E / tap) and <b>The Forge — Craft &amp; Temper</b> opens: 8 recipes (Charcoal · Bronze Ingot · Wrought Iron Bar · Crucible Steel Bar · Smoked Trout · Salted Ration · Bitter Draught · Ether Tincture) with their inputs, gold fee and a Forge button.']
    ] },
    { tag: 'v0.8.15-alpha.010', name: 'Roaming Shapes', items: [
      ['rs03', 'World', 'Regression: the Wayay companion still bobs beside the party with its blue pool, the boss (Sinistral Peak) keeps its crimson pool, and a species without a placeholder still falls back to the PNG cutout. ?v= 75, SAVE_SCHEMA stays 3, no new achievement.'],
      ['rs02', 'World', 'The <b>companion Wayay</b> is a floating spirit shape (no longer a flat back-view PNG) and the <b>Sinistral Peak boss</b> is the tall crowned figure — still with its crimson ground pool.', 'world'],
      ['rs01', 'World', 'The <b>roaming monsters in Whispering Woods / Sinistral Peak</b> are now 3D placeholder shapes — Severed Husk = green ooze, Unclaimed Frames = bone soldier, Torn Cherub = winged wraith, Calcified Choir = quadruped brute — lit, blob-shadowed and turning to face the way they walk, instead of flat PNG cutouts.', 'woods']
    ] },
    { tag: 'v0.8.15-alpha.009', name: 'Wide Floor', items: [
      ['wf03', 'Battle', 'Everything else unchanged: ?v= 75 (74 scripts + styles.css), SAVE_SCHEMA stays 3, no new achievement; smoke PASS with the Wide Floor asserts (far edge past both stage edges at rest + sway, wall foot below the floor line, no apron bands).'],
      ['wf02', 'Battle', 'The horizon is now <b>one straight line</b>: the arena backdrop picture comes all the way down to the far edge of the checker floor — the stepped haze bands (D213 4-band apron) are parked, so no extra horizontal seams sit between the picture and the floor.', 'battle'],
      ['wf01', 'Battle', 'The battle floor runs <b>off both sides of the screen</b>: the checker slab is 40 tiles wide (was 24), so its far edge spans the full stage width and the stepped apron corners at the far-left / far-right are gone — no visible slab side edges.']
    ] },
    { tag: 'v0.8.15-alpha.008', name: 'Stage Left', items: [
      ['sl03', 'Battle', 'The command panel is two rows of smaller buttons (Attack · Magic · ★ CATCH / Defend · IP Skill · FLEE) and <b>Field-Kit</b> now sits as a small chip on the command title row (e.g. <b>Kael — Choose Command [Field-Kit 6]</b>); key 6 still opens the Field-Kit menu.', 'battle'],
      ['sl02', 'Battle', 'The hero unit frames (#party-strip) now sit in the <b>top-left</b> under the turn-order strip, and a two-row action dock sits bottom-centre — no cards left at the bottom-left.'],
      ['sl01', 'Battle', 'The heroes stand in the <b>bottom-left</b> of the battle field (all 4 heroes + the companion visible), the enemies stand in the <b>top-right</b> — a classic diagonal formation under the same front-on lens. Bosses stand in the enemy line at the top-right.']
    ] },
    { tag: 'v0.8.15-alpha.007', name: 'Old Places', items: [
      ['on02', 'Modals', 'Lore, item and life-skill text names <b>Whispering Woods</b> / <b>Sinistral Peak</b> / <b>Highland Pass</b> again; the rest of the E51 rename stays (world Malkuth, The Vestibule, Sera of the Scales, the monster names, Marks of Malkuth). ?v= 75, SAVE_SCHEMA stays 3; smoke G14 re-asserts the reverted names.'],
      ['on01', 'World', 'The three landmark name plates read their old names again — <b>Whispering Woods</b> (was Selva Oscura), <b>Sinistral Peak</b> (was Babel\'s Spine) and the highland wild zone <b>Highland Pass (Wild)</b>; the Map modal exits, the instance title cards and the Dev Tools jump buttons follow.', 'world']
    ] },
    { tag: 'v0.8.15-alpha.006', name: 'Earned Clarity', items: [
      ['ec05', 'Modals', 'Open Dev Tools (F2) → Engine tab: <b>RPG.Engine.Bestiary</b> exists with <code>recordHit</code> / <code>reveal</code> / <code>listLabel</code> / <code>plateMarks</code>; <code>partyState.bestiary</code> fills in as you fight (Wayay\'s passive scan learns one weakness per enemy species at battle start, the rest comes from hitting or Examine).'],
      ['ec04', 'Battle', 'The turn strip shows a <b>R+1</b> pill between this round\'s queue and next round\'s preview, and a small brass chevron floats above the hero whose command you are choosing; the hero card subtitle reads <b>Lv 1 · Flame Brand</b> (the equipped weapon, not Vanguard) and status badges show turns (<b>PSN 2</b>, <b>ATK+ 3</b>).', 'battle'],
      ['ec03', 'Battle', 'Enemy plates show tiny <b>W</b> (orange) / <b>R</b> (slate) marks under the HP bar only for affinities you have earned — hit a foe with its weakness to add W, resist one of its resistances to add R, right-click it (Examine) to reveal them all.'],
      ['ec02', 'Battle', 'Right-click (or long-press) a <b>hero card</b> in the party strip: its info card opens with its spells + gear IP skills, and the combat footer carries the <b>[RMB: Inspect]</b> hint. Right-click an enemy: its Monster Info card reads <b>???</b> for unearned weaknesses and the real short labels after Examine; the Bestiary (N) carries the same Weak-to line.'],
      ['ec01', 'Top bar', 'Everything else unchanged: ?v= 75 (74 scripts + styles.css), SAVE_SCHEMA stays 3, 35 Marks of Malkuth (two new: Field Notes, Sharp Eye); smoke PASS with the new G16 asserts.']
    ] },
    { tag: 'v0.8.15-alpha.005', name: 'Names of Malkuth', items: [
      ['mk01', 'Top bar', 'Everything else unchanged: this is a text-only display rename pass (E51 / D249) — no internal id or save key moved, ?v= 74 (73 scripts + styles.css), SAVE_SCHEMA stays 3, no new achievement; smoke PASS with the new G14 asserts.'],
      ['mk02', 'World', 'The top-bar location pill reads <b>The Vestibule</b> and the world is <b>Malkuth</b>; the landmark name plates read <b>Elcid Village</b>, <b>Selva Oscura</b> and <b>Babel\'s Spine</b>; the rocky highland wild zone reads <b>Purgatory Ridge (Wild)</b>.', 'world'],
      ['mk03', 'Battle', 'Enemy plates carry the new monster names — <b>Severed Husk</b>, <b>Unclaimed Frame</b>, <b>Torn Cherub</b>, <b>Calcified Choir</b> and the boss <b>The False Demiurge</b> (also the floor-10 Phenomena boss); Wayay is unchanged.', 'battle'],
      ['mk04', 'Modals', 'The T window heading and its top-bar tip read <b>Marks of Malkuth</b>; the Elcid vendor / merchant NPC read <b>Sera of the Scales</b>; the trophy formerly Alefia Explorer reads <b>Malkuth Explorer</b>; the lore, life-skill, item and campfire text uses the new place names (The Vestibule · Selva Oscura · Babel\'s Spine · Purgatory Ridge · Sheol (The Ninefold Pit)).', 'trophies'],
      ['mk05', 'Modals', 'Faction-specific world names (locked 2026-12-17): the Ashbound Foundry says <b>Malkuth</b>, the Covenant Choir says <b>Keteris</b>, the Lantern Wardens / Wildgrove say <b>Olam</b> — open Dev Tools (F2) → Engine tab: <code>RPG.Data.getWorldName(factionId)</code> and <code>RPG.Data.WORLD_NAMES</code> exist.']
    ] },
    { tag: 'v0.8.15-alpha.004', name: 'Outward Pressure', items: [
      ['op01', 'Top bar', 'Everything else unchanged: no map glyph moved (Phenomenon Gate still at the north edge (13,0), Elcid portal (13,9), spawn (13,8)), ?v= 74 (73 scripts + styles.css), SAVE_SCHEMA stays 3; smoke PASS with the G13 / G13b asserts.'],
      ['op02', 'World', 'The open plains outside Elcid are dangerous now: stepping onto plain grass can roll a wild encounter (0.12 per step). The dirt roads, the stone bridge and the portal tiles stay safe.', 'world'],
      ['op03', 'World', 'Walk 4+ tiles out from Elcid into the plains / grass and a wild encounter rolls: the enemy plate shows its <b>Lv n</b> raised by the distance bonus (+1 level at 4 tiles, +2 at 8, up to +6), its HP / stats are a little higher and the exp row is larger.', 'battle'],
      ['op04', 'Modals', 'Open Dev Tools (F2) → Engine tab: <b>RPG.Engine.EncounterScaling</b> exists with <code>levelBonus(tx, ty)</code> (+1 per 4 tiles from Elcid (13, 9), capped at +6), <code>statScale</code> (1.36 at +6) and <code>expScale</code> (1.48 at +6).']
    ] },
    { tag: 'v0.8.15-alpha.003', name: 'Conviction Ladders', items: [
      ['ze01', 'Modals', "Two new Trophies of Alefia: <b>Zealot's Mark</b> (reach Tier 3 in any faction conviction: Wardens / Foundry / Choir / Wildgrove) and <b>Equilibrium</b> (all four faction meters at the same tier, Tier 1 or higher).", 'trophies'],
      ['ze02', 'Modals', 'New <code>valueFor</code> stat keys <code>factionTierMax</code> / <code>factionTiersEqual</code> read <code>meta.factionWeight</code>: max tier across the four meters (Zealot\'s Mark target 3) and 1 only when all four share a tier above Tier 0 (Equilibrium target 1).'],
      ['ze03', 'Top bar', 'Everything else unchanged: 33 total goals (31 + Zealot\'s Mark + Equilibrium), ?v= 73 (72 scripts + styles.css), SAVE_SCHEMA stays 3; smoke PASS with the new valueFor/collect asserts.']
    ] },
    { tag: 'v0.8.15-alpha.001', name: 'Ideological Weight', items: [
      ['iw02', 'Modals', 'Open Dev Tools (F2) → Engine tab: <b>RPG.Engine.FactionWeight</b> exists with <code>adjustWeight</code>, <code>getTier</code>, <code>getAllTiers</code>, <code>normalize</code>. Four independent 0–100 meters (Wardens / Foundry / Choir / Wildgrove) start at <b>0</b> with Tier thresholds at <b>10 / 25 / 50</b>.'],
      ['iw03', 'Modals', 'Old saves load with defensive zeros for <code>meta.factionWeight</code> — no save reset (SAVE_SCHEMA stays 3).'],
      ['iw04', 'Top bar', 'The Layer 2 <code>factionUI.js</code> script tag is removed from <code>index.html</code> (Patrick Review gated). All 73 <code>?v=</code> cache-busters match <b>v0.8.15-alpha.001</b> (72 scripts + <code>styles.css</code>).'],
      ['iw05', 'Modals', 'Everything else should look unchanged: the world, battle, UI, and your existing saves.']
    ] },
    { tag: 'v0.8.14-alpha.006', name: 'Clear Sight', items: [

      ['cl02', 'World', 'The far north is no longer milky: the haze now starts further out (32 / 38 / 44 / 50 u) and uses a deep indigo tone, so the northern ridges, the Whispering Woods arch and the upper-left forest keep their green / stone colour.', 'world'],
      ['cl03', 'World', 'The three landmark doorways — Elcid Village, Whispering Woods, Sinistral Peak — stand crisp out of the distance haze (they no longer wash out).', 'world@100,40,760,372'],
      ['cl04', 'World', 'The shoreline foam is a muted cool grey-blue instead of bright white, and the white speckle dots over deep water (and on the road south of the bridge) are gone.', 'elcid'],
      ['cl05', 'World', 'The west bridge is clean: the 2 × 2 stone bridge keeps only its outer rails and four corner posts — no rails or posts through the middle of the crossing.', 'woods'],
      ['cl06', 'World', 'The east causeway keeps one rail pair along its sides with posts only at the two ends (no repeated posts every tile).'],
      ['cl07', 'World', 'The sea beyond the island is unchanged (same pale horizon band — far fogged land is meant to read a shade darker than the water).'],
      ['cl08', 'Style sheet', 'Open <a href="samples/e69-patch2-sample.html" target="_blank" rel="noopener">samples/e69-patch2-sample.html</a> — the sign-off sheet the tune came from (four bands: the northern fog, the water rim, the bridge, the old → new constants table).'],
      ['cl09', 'World', 'Everything else should look unchanged: the water depth tint, the ripple, the terrain steps, the lighting, the landmarks’ shapes, and your saves (no save reset).']
    ] },

    { tag: 'v0.8.14-alpha.005', name: 'Shoreline', items: [

      ['sh02', 'Battle', 'Enemy name plates now show a small <b>Lv 3</b> chip just left of the name (e.g. “Lv 3  Skeletal Revenant”): grey when the foe is at or below your party’s average level, amber when it is one level higher, red when two or more higher.', 'battle@200,150,1040,150'],
      ['sh03', 'Battle', 'Right-click (or long-press) a monster → the Monster Info window’s <b>Lv</b> number wears the same colour.'],
      ['sh04', 'World', 'Elcid Village: the two fishing spots now sit IN the river — a ripple on water, not on the grass. Stand on the bank beside it (the tile to the left of the ripple) and press E / tap the ripple to fish.', 'elcid'],
      ['sh05', 'World', 'The fishing spots beside the Whispering Woods bridge ride the water the same way (water under the ripple, no green square).', 'woods'],
      ['sh06', 'Modals', 'Map (M) in Elcid Village: the fishing spots show as blue river cells with the green node dot on top — no longer as land squares.', 'elcidmap'],
      ['sh07', 'World', 'Everything else should look unchanged: the other resources, the buildings, the river, the fishing start / yield timings and your existing saves (no save reset).']
    ] },

    { tag: 'v0.8.14-alpha.004', name: 'Rough Forms', items: [
      ['s05', 'Style sheet', 'Open <a href="samples/d215-placeholder-sample.html" target="_blank" rel="noopener">samples/d215-placeholder-sample.html</a> → every placeholder in the real battle and world views, each beside the shipped picture it replaces — sign this sheet off if the shapes and colours read right.'],

      ['w16', 'World', 'The oak tree in Elcid Village is now a small choppable tree: cooler teal-green leaves, a warmer brown trunk, and a pale axe-cut notch on one side of the trunk.', 'world'],
      ['w17', 'World', 'The copper vein is a grey rock lump with copper-brown facets; the crystal vein is a dark rock with a cluster of cold teal crystal spikes.'],
      ['w18', 'World', 'The fishing spot is a set of flat ripple rings on the water (no dark shadow under it); a chest is a banded wooden box — lid flat when closed, hinged open when already looted.'],
      ['w19', 'World', 'Everywhere else on the overworld looks exactly as before: the regular forest trees, the three landmarks, the bridges, the fog and the lighting are unchanged.'],
      ['b03', 'Battle', 'Monsters are no longer flat pictures: the Blighted Carrion is a squat green ooze, the Skeletal Revenant a pale bone soldier with a blade, the Blightwing Wraith a hovering hooded wraith with spread wings.', 'battle'],
      ['b04', 'Battle', 'The Ossuary Behemoth is a hunched bone quadruped with horns and green growths; the Hollow Sovereign is a tall robed figure with a brass crown; Wayay (your companion in the fifth slot) is a small hovering blue spirit with a ring.'],
      ['b05', 'Battle', 'Names, health bars, target rings and shadows sit where they did before, and the heroes, slab, backdrop and lighting are unchanged.', 'battle@200,150,1040,150'],
    ] },
    { tag: 'docs sync', name: 'Paperwork only — Gemini handoff filed (no bump)', items: [
      ['ds01', 'Modals', 'Nothing on screen changed in this build — it was paperwork only; the game looks exactly the same as <b>v0.8.14-alpha.003</b>.'],
      ['ds02', 'Modals', 'Gemini’s new handoff is filed in the plan: <b>Counterplay</b> (parry &amp; dodge) · <b>The Four Counters</b> (four hub NPCs, one per faction) · <b>Diegetic Motion</b> (world life &amp; framing) — none of it is built yet.'],
      ['ds03', 'Modals', 'Four small visual fixes are queued on top of the shipped world pass: northern fog, fog bands, foam dots, bridge rails.'],
      ['ds04', 'Modals', 'Two lore sheets gained a section: the factions’ building &amp; naming styles, and the modelling guide for four faction building kits. Three dodge / parry sounds are specced but not made — the live sound list is unchanged (33 keys / 69 files).'],
      ['ds05', 'Modals', 'Six picks wait on you (a recommendation sits next to each): the game’s name · when the small fixes land · how parry / dodge should work · two new hero animations · a name clash on “Maren” · how big the world-motion pass is.']
    ] },
    { tag: 'dev tools', name: 'World Look helpers (dev-only, no bump)', items: [
      ['m15', 'Modals', 'Dev Tools (Dev button, <code>`</code> or F2) has a new <b>World Look (F5 checks)</b> section at the top; on a desktop screen the panel now docks to the right edge so the world stage stays visible while you tune.', 'dev@350,52,580,200'],
      ['m16', 'Modals', 'The four camera snap buttons: Locked default · West bridge (2x2) · East causeway · Northern ridges — click one and the world lens parks on that spot; Locked default makes it follow your hero again.'],
      ['m17', 'Modals', 'The <b>Fog</b> · <b>Foam / dither</b> · <b>Terrain steps</b> toggles switch the look off and back on in one click: fog off → no haze bands; foam / dither off → no foam rim; terrain steps off → the flat map (the style sheet’s steps:false).', 'world@100,40,760,372'],
      ['m18', 'Modals', 'The sliders (4 fog band edges · 4 fog band amounts · fog edge dither · foam dither · shadow bias) change the picture live while you drag; <b>Copy JSON</b> copies the tuned values (paste them in chat); <b>Reset look</b> returns to the shipped look.'],
      ['m19', 'Modals', 'Bookmarkable links work on load: <code>index.html?cam=westbridge&amp;fog=off&amp;steps=false</code> (also <code>?foam=off</code> · <code>?stamp=1</code> · <code>?fogEdges=24,28.5,32.5,36.5</code> · <code>?fogAmt=0.3,0.5,0.66,0.8</code> · <code>?fogDither=2.5</code> · <code>?foamDither=0.05</code> · <code>?shadowBias=-0.0008</code>) — open them in several tabs and F5 them together.'],
      ['m20', 'Modals', 'With the Dev Tools panel open on the world screen a thin dark line sits bottom-left over the stage: <code>cam · fog · foamDither · steps · bias · tris · calls</code> (counters refresh about 4 times a second); it stays hidden on a normal boot.', 'world@0,410,520,50']
    ] },
    { tag: 'v0.8.14-alpha.003', name: 'The Carved Word', items: [

      ['tb02', 'Top bar', 'The nav buttons (Tutorial Island · Bag · Party · Monsters · Disciplines · Map · Marks · Dev) read in spaced gothic capitals — no font install needed.', 'world@158,0,478,42'],
      ['tb03', 'Top bar', 'The “Sinistral Chronicles” brand title and every hover tooltip use the same bundled face.', 'world@0,0,270,42'],
      ['tb04', 'Top bar', 'Dev Tools → Save Now / Copy Save Code / Import Code tooltips: boxless gothic text, unchanged.', 'dev@355,620,575,130'],
      ['w01', 'World', 'The area title card that fades in when you change area (name + small region line) is in the gothic face.', 'area@280,40,420,110'],
      ['b01', 'Battle', 'The turn pill, the round badge, the enemy info name and the victory / defeat card headings are in the gothic face (HP numbers, damage numbers and canvas nameplates unchanged).', 'battle@0,44,250,30'],
      ['m01', 'Modals', 'Modal titles (“Dev Tools”, “Party”, …), hero names in the Party list, the campfire speaker name and the discipline tabs (Blade / Ember / Ward) are in the gothic face.', 'party@250,50,780,110'],
      ['m02', 'Modals', 'Body text, descriptions, numbers and the little key chips keep the normal sans face — if any paragraph looks gothic, say so. (The face’s lowercase letters are small capitals, so “Kael” reads as <b>K</b>AEL — that is the font’s own design.)', 'dev@350,52,580,180'],
      ['s04', 'Style sheet', 'Open <a href="samples/d228-font-sample.html" target="_blank" rel="noopener">samples/d228-font-sample.html</a> → the bundled gothic face (Cinzel) on the headings.', 'sheetFont@55,640,1090,300']
    ] },
    { tag: 'v0.8.14-alpha.002', name: 'Gothic Inscriptions', items: [
      ['tb05', 'Top bar', 'Hover Bag / Party / Monsters / Disciplines / Map / Marks / Dev → the tooltip is gothic serif, parchment gold with a dark ink shadow, no grey browser box.', 'tooltip@90,0,220,80'],
      ['tb06', 'Top bar', 'The tooltip sits just under the button and stays in the window (flips above near the bottom edge, slides inward at the sides); mouse away or click → gone at once; no native browser tooltip anywhere.'],
      ['tb07', 'Top bar', 'The “…” gathering pill and the run HUD Escape button use the same gothic tooltip.', 'run@10,40,260,140'],
      ['m03', 'Modals', 'Party modal → hover the ★ Leader badge and ★ Make Leader → the same gothic tooltip, no box.', 'party@360,150,160,90'],
      ['m04', 'Modals', 'Monsters modal → Active Companion → hover the three stance buttons → the same gothic tooltip (the stance description in spaced capitals).', 'monsters@226,420,270,64'],
      ['m05', 'Modals', 'Endgame creator swatches and the shop’s greyed <b>Buy</b> button (“Not enough gold”) → the same gothic tooltip.', 'shop@790,195,140,60']
    ] },
    { tag: 'v0.8.14-alpha.001', name: 'Grounded Stone', items: [
      ['w02', 'World', 'Walk the whole starting island → the sea is no longer flat blue squares: it darkens away from the shore, small stepped ripples slide across it, and a thin light foam line touches the land.', 'world@480,230,380,180'],
      ['w03', 'World', 'The open sea beyond the island’s edge is one smooth stepped sheet to the horizon — no seams, gaps or dark void.', 'world@540,240,320,175'],
      ['w04', 'World', 'Every stone bridge span (the east causeway out of the tall grass and the crossings on the south land) is a carved stone slab bridge with a low rail, sitting on the water.', 'world@380,300,260,130'],
      ['w05', 'World', 'Shadows across the overworld are cooler and a touch bluer; the battle screen keeps its own lighting.', 'world@130,50,700,360'],
      ['w06', 'World', 'Far land and water fade into a soft blue-grey haze in a few soft bands, lifting slightly with height — no hard cut.', 'world@100,40,760,372'],
      ['w07', 'World', 'A faint cool-shadow / warm-highlight grade over the picture: dark areas lean blue, the brightest bits lean parchment; no visible film grain.'],
      ['w08', 'World', 'Walk a few seconds and stop → the ground and tree edges no longer shimmer / crawl; the picture sits still.'],
      ['w09', 'World', 'Walk onto each landmark → it still opens its area as before (Elcid Village castle, Whispering Woods grove, Sinistral Peak mouth, the Phenomenon Gate ring).', 'world@150,50,640,340'],
      ['w10', 'World', 'Tall grass and roads trigger the same things as before; the camera is the same lens (nothing zoomed or turned).', 'world@470,170,330,150'],
      ['s01', 'Style sheet', 'Open <a href="samples/e69-world-polish.html" target="_blank" rel="noopener">samples/e69-world-polish.html</a> → the before / after bands at 1× and ×3 (water, apron, bridges, haze bands, grade, camera snap).', 'sheetE69@60,320,1040,700']
    ] },
    { tag: 'v0.8.13-alpha.001', name: 'Halls and Hollows', items: [
      ['w11', 'World', 'Elcid Village on the overworld map is a small walled castle — wall with battlements, two towers with pointed roofs and lit windows, a gatehouse with a wooden door.', 'world@420,130,220,130'],
      ['w12', 'World', 'Whispering Woods is a special grove — one big elder tree in cooler teal-green with a dark hollow at its base and small blue motes, flanked by two younger trees.', 'world@620,80,200,130'],
      ['w13', 'World', 'Sinistral Peak is a dungeon mouth — a rocky crag with a dark opening, a stone arch, three steps down and two glowing braziers.', 'world@230,50,210,140'],
      ['w14', 'World', 'The Phenomenon Gate up north is the broken stone ring with the cold blue glow plate inside it.', 'world@400,40,220,130'],
      ['w15', 'World', 'A small copy of the old landmark picture floats above each of the three name plates, always visible, gently bobbing; the name plate stays underneath it.', 'world@270,70,540,160'],
      ['s02', 'Style sheet', 'Open <a href="samples/e35-world-style-sample.html" target="_blank" rel="noopener">samples/e35-world-style-sample.html</a> → band 7 shows the four landmark models at 1× and ×3.', 'sheetWorld@60,1930,1180,760']
    ] },
    { tag: 'v0.8.12-alpha.001', name: 'Straight Horizon', items: [
      ['b02', 'Battle', 'Start any battle → the far edge of the arena is one dead-straight horizontal line across the frame.', 'battle@200,150,1040,150'],
      ['b03', 'Battle', 'Behind that line: a hazy green strip of distant ground stepping darker toward the back, then the arena picture’s top slice (sky · trees · cavern roof) filling the frame to the top edge — nothing black above it.', 'battle@200,70,1040,170'],
      ['b04', 'Battle', 'Heroes stand as a level row low in the frame, foes as a level row above them, both inside the middle (clear of the hero cards on the left and the log on the right).', 'battle@200,230,1040,400'],
      ['b05', 'Battle', 'Tap an enemy / a hero card → the same unit is picked as before.', 'battle@600,240,440,130'],
      ['b06', 'Battle', 'Nothing flickers or pops between frames; the picture stays crisp pixel art, no blur.', 'battle@200,70,1040,520'],
      ['s03', 'Style sheet', 'Open <a href="samples/e35-straight-horizon.html" target="_blank" rel="noopener">samples/e35-straight-horizon.html</a> → before / after lens, the far edge at 4×, the three arena pictures on the wall, the numbers.', 'sheetHorizon@60,390,960,620']
    ] },
    { tag: 'v0.8.11-alpha.001', name: 'Wider Shores', items: [
      ['w16', 'World', 'Walk south from the cliff path just below the Elcid road → new 2-wide stone bridge → the whole southern landmass (woods west · tall grass centre · highland plateau south-east · rock ridge at the south coast).', 'world@100,240,560,200'],
      ['w17', 'World', 'From the old tall-grass field, walk east over the stone causeway → east coast strip, with a road running down it into the south land’s road.', 'world@620,180,260,200'],
      ['w18', 'World', 'Wild battles trigger on the new tall grass / woods / highland tiles.', 'world@560,180,300,120'],
      ['m06', 'Modals', 'Press <b>M</b> → the map modal shows the bigger island (432 × 336 canvas, scaled to fit).', 'map@365,222,548,355']
    ] },
    { tag: 'v0.8.10-alpha.001', name: 'One View', items: [
      ['tb08', 'Top bar', 'No “View: Standard / Compact” button.', 'world@158,0,478,42'],
      ['m07', 'Modals', 'Dev Tools → Graphics → Game size (normal / small) still works.', 'dev@355,530,575,110']
    ] },
    { tag: 'v0.8.9-alpha.001', name: 'Open Sea', items: [
      ['w19', 'World', 'Walk off any map edge → open sea to the horizon, never black.', 'world@540,240,320,175'],
      ['w20', 'World', 'The world looks a bit wider (camera pulled back) and crisp (renders at full screen width).', 'world@100,40,760,372'],
      ['b07', 'Battle', 'Hit / cast / UI sounds play from the .ogg files (no synth fallback needed).', 'dev@355,430,570,100']
    ] },
    { tag: 'v0.8.8-alpha.001', name: 'First Growth', items: [
      ['w21', 'World', 'Overworld and instances draw in 3D: trees on woods tiles, boulders on the highlands, pillars on Sinistral Peak — and the tap ring, name plates, toasts, dialogue and the battle transition still draw on top.', 'world@150,50,640,340']
    ] },
    { tag: 'v0.8.7-alpha.001', name: 'The Canonical Clock', items: [
      ['w22', 'World', 'Reload after being away: the offline payout pays once at boot, a second reload pays nothing, a clock set back pays 0 and never wipes the save.', 'world@100,40,760,372']
    ] },
    { tag: 'v0.8.6-alpha.001', name: 'Bleak Grammar', items: [
      ['tb09', 'Top bar', 'The nav reads <b>Disciplines [K]</b> and <b>Marks [T]</b> (the old labels are gone).', 'world@360,0,340,42'],
      ['m08', 'Modals', 'The <b>K</b> modal opens on the <b>Labors | Scars</b> tabs (with the 1-line status bar), and a Tier-5 Scar costs 6 Marks.', 'disciplines@348,140,582,210'],
      ['m09', 'Modals', 'Maren and the map scouts speak in the bleak register.', 'shop@350,52,580,190']
    ] },
    { tag: 'v0.8.5-alpha.001', name: 'Read the Tell', items: [
      ['b08', 'Battle', 'Enemies show an amber <b>NEXT · &lt;skill&gt;</b> tell; the Hollow Sovereign cycles 3 postures; Stagger pushes the turn back.', 'battle@0,600,215,116']
    ] },
    { tag: 'v0.8.4-alpha.001', name: 'Affinity Code', items: [
      ['b09', 'Battle', 'Elemental hits can show 0.0x (immune) and absorb (−0.5x); the 3 new statuses (tether_fray · rot · audited) can land.', 'battle@420,512,565,210']
    ] },
    { tag: 'v0.8.3-alpha.001', name: 'Tether & Campfire', items: [
      ['b10', 'Battle', 'Sheol Field-Kit consumables work, Tether Pull revives at 25 % HP, and a campfire card appears after floors 3 / 6 / 9.', 'battle@420,512,565,210']
    ] },
    { tag: 'v0.8.2-alpha.001', name: 'Forge a Hero', items: [
      ['m10', 'Modals', 'Endgame only: Party modal → <b>Create Hero…</b> builds Character 1, <b>★ Make Leader</b> reassigns the lead, 2 new trophies.', 'party@250,50,780,300']
    ] },
    { tag: 'v0.8.1-alpha.001', name: 'Talents of Alefia', items: [
      ['m11', 'Modals', 'A 3-branch × 4-node talent tree spends trophy points; gold respec works.', 'disciplines@348,205,582,320']
    ] },
    { tag: 'v0.8.0-alpha.001', name: 'The First Descent', items: [
      ['w23', 'World', 'The north Phenomenon Gate opens a 10-floor dungeon: floors, Red / Blue chests, a boss, loot and 4 new trophies.', 'run@0,0,960,200']
    ] },
    { tag: 'v0.7.18-alpha.001', name: 'The Sealed Gate', items: [
      ['w24', 'World', 'The north Phenomenon Gate shows its unlocked / sealed state, and the run state survives a reload.', 'world@400,40,220,130']
    ] },
    { tag: 'v0.7.17-alpha.001', name: 'The Trophy Hall', items: [
      ['tb10', 'Top bar', 'The <b>Trophies</b> button in the top bar opens the window, and the shortcut <b>T</b> works.', 'world@530,0,220,42'],
      ['b11', 'Battle', 'Win a battle → the <b>First Blood</b> banner + log line + the jingle play, and the Trophies button gets flagged.', 'trophies@350,130,578,110'],
      ['m12', 'Modals', 'The Trophies window: 16 rows with progress bars; the secret rows read <b>???</b> + <i>Progress hidden</i>.', 'trophies@350,130,578,330'],
      ['m13', 'Modals', 'Visit a new area / open a chest / buy gear at Maren → the matching row climbs and unlocks on the spot.', 'trophies@355,150,575,90'],
      ['m14', 'Modals', 'The Trophies list survives a reload; an old save wipes once (SAVE_SCHEMA 3).']
    ] },
    { tag: 'v0.7.16-alpha.001', name: 'Painted Diorama', items: [
      ['b12', 'Battle', 'Over file:// the monster / Wayay cutouts and the 3 battle backdrops draw (not blank).', 'battle@600,230,440,150'],
      ['b13', 'Battle', '<b>★ CATCH</b> clears its [C] badge (no clipped text).', 'battle@700,520,280,90'],
      ['b14', 'Battle', 'Is the slab’s right edge / far horizon still black? (the open recheck from that build)', 'battle@200,70,1040,300']
    ] },
    { tag: 'v0.7.15-alpha.005', name: 'Iron Ledger', items: [
      ['b15', 'Battle', 'On a desktop screen the battle fills the frame: the command menu never collapses, the turn bar sits top-left, the hero cards run down the left edge and the log + commands down the right.', 'battle@0,0,1400,745']
    ] },
    { tag: 'v0.7.15-alpha.004', name: 'Attached Ground', items: [
      ['b16', 'Battle', 'The battle slab runs past the bottom of the frame — no dark void under the table.', 'battle@200,560,700,180']
    ] },
    { tag: 'v0.7.9-alpha.001', name: 'Coffers and Snares', items: [
      ['w25', 'World', 'Whispering Woods + Sinistral Peak hold 3 chests and 4 traps; open a chest, step on a trap.', 'world@150,50,640,340']
    ] }
  ]
};
