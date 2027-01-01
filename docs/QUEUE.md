# docs/QUEUE.md — Sinistral Chronicles Nightrun Queue
*Rebuilt via `sync all tickets` 2026-12-31 from top-level tickets in `G:\My Drive\Tickets\`; merged `dev2-media` 4bca089 (T0190 Somali cat + T0171 Phase 2 armor icons + T0176 Severed Husk mesh). Dev 1 on `main` owns `[code]`/`[lore]` rows (sole `bump-version.js` runner) · Dev 2 on `dev2-media` owns `[3d-blender]`/`[asset-creation]` rows (Blender 5.3, ComfyUI; never `src/` edits, never Soundbox unless audio session explicitly requested).
*Nightrun*: each developer takes their own lane's ready (`▶`) rows top-down, one after another, without stopping. Dev 1 merges `dev2-media` when `dev2-status.js` sets `mergeRecommended: true` (done — 4bca089). In Parallel mode Dev 1 never touches `media-autopilot/` or Dev 2's lane; Dev 2 never touches `src/` or runs `bump-version.js`. Ask zero questions; take the `Recommended` pick on any minor choice.
*Rule — never queue archived tickets*: only queue tickets that exist at the top level of `G:\My Drive\Tickets\`; prune queue rows whose ticket is gone (archived tickets are never queued). Bugfixes (`B####`) go first when dependencies allow.

| Order | Ticket | Tags | State | Depends On | Notes / Locked Decisions |
|------:|--------|------|-------|------------|--------------------------|
| | | 0-1 | **T0196** | [code] | ▶ | — | Floating Texturina hover nameplates (Elcid visual upgrade) — WIP committed 150fbc3 (_drawActorTag label-fade alpha); mid-ticket state |
| | | 0-2 | **B0024** | [bug] [code] | ▶ | — | Prop Island / Prop Gallery DEV warp — fix DEV warp menu so Prop Gallery loads with zero console errors; large flat square island surrounded by water |
| | | 0-3 | **B0025** | [bug] [code] | ▶ | — | Overworld north mountain rim missing + hard water cutoff — continuous mountain ridge across north edge; water fades into endless horizon fog |
| | | 0-4 | **B0026** | [bug] [code] | ▶ | — | Elcid low brick wall + outer grasslands — weathered brick/stone wall along west/north/east perimeter; road exits & bridges stay open |
| | | 0-5 | **B0027** | [bug] [code] | ▶ | — | Lantern pole bases to outer road curb + weld floating arm gap — pole bases on curb, arm connects solidly to pole top, PointLight pools aligned |
| | | 0-6 | **F0045** | [code] | ▶ | — | Battle HUD per-hero floating unit cards (3D-projected under each hero's feet), wider hero formation to the left, clean bottom command bar; zero card overlap |
| | | 0-7 | **T0201** | [code] | ▶ | — | Enlarge trees in instances & Elcid to ~1.8×–2.4× scale; keep trunk hitboxes aligned; canopies clear doorways/bridge entrances |
| | | 0-8 | **T0200** | [code] [3d-blender] | ▶ | — | Elcid building textures & AO pass — shingle/slate roofs + weathered stone/brick walls on bld_* buildings via embedded textures |
| | | 0-9 | **T0199** | [code] | ▶ | — | Organic party follow & village cluster formation — loose staggered cluster behind leader when stopped, wider spacing + separation while moving |
| | | 0-10 | **T0197** | [3d-blender] [code] | ▶ | T0188 ✅, T0182 ✅ | Upgrade Elcid NPCs to Quaternius CC0 models (hero_cc0 / hero_cc0_female) via world3dRenderer.js _spawnNpc; grounded at feet, varied idle animations |
| | | 0-11 | **T0173** | [code] | ▶ | — | Through the Hollow battle music + randomize combat tracks |
| | | 0-12 | **T0174** | [code] | ▶ | — | Hide companion follower overworld/instances + DEV toggle |
| | | 0-13 | **T0176** | [code] | ▶ | T0176 mesh ✅ | Severed Husk PBR battle wiring; Dev 2 mesh merged in d9bdaac |
| | | 0-14 | **T0178** | [code] | ▶ | — | DEV random starter hero gear sets |
| | | 0-15 | **T0181** | [code] | ▶ | — | Repo cleanup — session archive & Obsidian links |
| | | 0-16 | **T0186** | [code] | ▶ | — | Swap UI fonts to Texturina + Alegreya (vendored) |
| | | 0-17 | **T0189** | [code] | ▶ | — | Progress dashboard --working flag + validate-art rig checks |
| | | 0-18 | **T0187** | [code] | ▶ | — | Equipment DB: Heavy/Medium/Light Armour + Bronze–Steel weapons/shields |
| | | 0-19 | **T0191** | [lore] [code] | ▶ | — | Lore pillar: Magick as Will & Lantern Wardens illusion + magic→Magick sweep |
| | | 0-20 | **T0023** | [code] [lore] | ▶ | — | Named NPC Lara the Ember-Wick + swappable brass lantern wicks |
| | | 0-21 | **T0029** | [code] [lore] | ▶ | — | New anomalies, pacing pool, mundane human encounters |
| | | 0-22 | **T0030** | [code] [lore] | ▶ | — | Elcid Valley starter fauna (CC0 easy_enemies) |
| | | 0-23 | **T0035** | [code] | ▶ | — | Turning sky, day/night & lantern weather (incl. snow) |
| | | 0-24 | **T0194** | [code] | ▶ | — | Refresh game SFX from Kenney CC0 packs |
| | | 0-25 | **T0195** | [code] | ▶ | T0173 | Wire battle & Elcid Village music + Now Playing popup; crossfading |
| | | 0-26 | **T0083** | [code] | ▶ | Ticket 0081 ✅ | Armor grafting unblocked (T0081/T0082 shipped) |
| | | 0-27 | **T0171** | [asset-creation] | ▶ | T0171 Phase 2 ✅ | Dev 1 mount point: armor icons in spriteAssets.js + embed pack; 12 icons in assets/icons/armor/ (merged d9bdaac) |
| | | 0-28 | **F0007** | [3d-blender] [code] | ▶ | Dev-2 mesh ✅ | Dev 1 placement: Elcid grass-lawn dressing (prop_hedge shipped on dev2-media) |
| | | 0-29 | **F0008** | [3d-blender] [code] | ▶ | Dev-2 mesh ✅ | Dev 1 placement: Elcid canal/quay dressing (prop_bollard shipped on dev2-media) |
| | | 0-30 | **F0032** | [code] | ▶ | — | Expand Labors framework & window |
| | | 0-31 | **F0042** | [code] | ▶ | — | Affinities disciplines tab placeholder |
| | | 0-32 | **F0043** | [code] | ▶ | — | Crafting workbench UI placeholder |
| | | 0-33 | **T0016** | [lore] [bosses] [combat] | ▶ | — | Human boss roster & lore update (26 human bosses audited vs battleEngine/formulas) |
| | | 0-S1 | **T0190** | [3d-blender] [code] | ✅ | — | (Dev 2 merged d9bdaac) Replace cat orange with Somali cat; CC-BY 4.0 credit in docs/references/Open-Source-Credits.md |
| 0-E | **T0171** | [asset-creation] | ✅ | — | (Dev 2 merged 4bca089) Armor icons Phase 2: 12 ink-outline 256×256 icons; Dev 1 mount point row 0-20. |
| 0-F | **T0176** | [3d-blender] | ✅ | — | (Dev 2 merged 4bca089) Severed Husk PBR monster mesh; converted 10k tris, 1024px PBR, --check PASS. |
| 0-G | **T0185** | [3d-blender] [code] | ✅ | — | Quaternius CC0 male hero + animations live (v0.8.147 Ranger Stance + B0020 fix v0.8.154). |
| 0-H | **B0020** | [bug] [3d-blender] [code] | ✅ | — | Fix hero_cc0 frozen 2-keyframe T-pose & black square under feet (v0.8.154-alpha.001; smoke + validate-art PASS; SAVE_SCHEMA 4). |
| 0-I | **B0016** | [bug] [code] | ✅ | — | 3D world view unavailable notice regression (worldMotion F0013 boat-wake block outside boats.forEach; shipped v0.8.138) |
| 0-J | **B0019** | [bug] [code] | ✅ | — | Scale Elcid Village layout to fit enlarged buildings (a4a4e9b HEAD; zero overlap with F0037; smoke pins re-pinned). |
| 0-K | **T0159** | [3d-blender] | ✅ | — | Elcid lighting & atmosphere pass (v0.8.132-alpha.001; lane exception claim completed). |
| 0-L | **F0037** | [code] | ✅ | — | Scale up instanced worlds & buildings (v0.8.150-alpha.001 “Bottom Block”). |
| 0-M | **F0038** | [code] | ✅ | — | Elcid village brick wall & outer grasslands. |
| 0-N | **F0039** | [code] | ✅ | — | Battle status tags tooltip & action banner restyle (v0.8.152-alpha.001 “Dark Ink Battle”). |
| 0-O | **F0040** | [code] | ✅ | — | Redesign enemy nameplate & inspect dismiss (v0.8.153-alpha.001 “Overhead Plates”; smoke PASS). |
| 0-P | **T0171** | [asset-creation] | ❌ | T0171 Phase 2 ✅ | Dev 1 mount point: armor icons in spriteAssets.js + embed pack; 12 icons in assets/icons/armor/ (merged 4bca089) |
| 0-Q | **T0038** | [code] [lore] | ⛔ | T0004, T0005 | Yesods blocked until T0004/T0005 land |
| 0-R | **T0182** | [3d-blender] [code] | ⛔ | T0185 ✅, B0020 ✅ | (Dev 2) Plate/Leather/Cloth base outfits — headless Blender export killed repeatedly (environment blocker; needs modeling work). |
| 0-S | **T0188** | [3d-blender] [code] | ⛔ | B0020 ✅ | (Dev 2) Swap female hero to Quaternius CC0 Female.glb — headless Blender export killed repeatedly (environment blocker). |
| 0-T | **F0036** | [3d-blender] | ⛔ | T0182 | (Dev 2) Bronze/Iron gear 3D models (blocked until T0182 lands) |
| 0-U | **B0008** | [bug] [code] | ⛔ | T0182 | Fix F0004 weapon attachment/rig regression until T0182 ships |
| 0-V | **T0003** | [code] [3d-blender] | ⏸ | — | Tactical combat counterplay, resonance, ballistics (big legacy epic; needs reslicing) |
| 0-W | **T0004** | [code] | ⏸ | — | Activity Mode & 12 life skills (big legacy epic) |
| 0-X | **T0005** | [code] | ⏸ | — | Factions/conviction/world lenses/Loom of Voices (big legacy epic) |
| 0-Y | **T0006** | [code] | ⏸ | — | Sheol descent/tether dial/permadeath/leaderboard (big legacy epic) |
| 0-Z | **T0007** | [code] [3d-blender] | ⏸ | — | Codex/banter/gamepad/humour/Babel's Spine/madness/seeds/ridge/weather/continent (E78/E80 need D89) |
| 0-AA | **T0026** | [code] | ⏸ | — | Elcid orange cat routine; re-scope after T0190 clip change |
| 0-AB | **T0028** | [code] [lore] | ⏸ | — | Seasonal cosmic audit reset (future-season system) |
| 0-AC | **T010** | [code] | ⏸ | — | Crossfading music engine + Android wrapper (Android parked per D244) |
| 0-AD | **T0099** | [code] | ⏸ | — | Upgrade SVG icons gradients + angles (held for dedicated art pass) |
| 0-AE | **T0183** | [asset-creation] | ⏸ | — | (Dev 2) ComfyUI multiview item pipeline (paused; CC0-first preferred) |
| 0-AF | **T0037** | [code] [3d-blender] | ✋ | — | Faction looks/palettes/architecture kits; Slice A waiting on user |
| 0-AG | **T0172** | `[code] [3d-blender]` | ▶ | T0170 ✅ | Player model + Gear First: wire base_hero meshes into creator/party paper-doll; wp_crossbow/wp_wand/wp_warhammer/shield_kite/shield_tower + plate_t1_<slot> icon wiring. |
| 0-AH | **F0032** | [code] | ▶ | — | Expand Labors framework & window |
| 0-AI | **B0015** | `[bug] [code]` | ▶ | F0020 ✅ | Fix VictoryReveal row-by-row animation; each loot row staggers in sequentially; mouse-hold fast-forward works across all rows. Ticket B0015. |
| 0-AJ | **F0033** | `[code]` | ▶ | — | Per-weapon stance/attack clip switching (crossbow/wand/warhammer, clips from T0170). |
| 0-AK | **F0034** | `[code]` | ▶ | — | shield_kite / shield_tower equip visuals + block animation wiring. |
| 0-AL | **F0035** | `[code]` | ▶ | — | Iron plate t2 visual distinctness (darker metal tint, engraved trim) vs Bronze t1. |
| 0-AM | **F0041** | `[code]` | ▶ | F0041 (mesh) ✅ | Dev 1 code wiring for F0041 weapon/shield variant meshes: eqModel mapping + setGear toggles. |
| 0-AN | **T0173** | [code] | ▶ | — | Through the Hollow battle music + randomize combat tracks |
| 0-AO | **T0174** | [code] | ▶ | — | Hide companion follower overworld/instances + DEV toggle |
| 0-AP | **T0176** | [code] | ▶ | T0176 mesh ✅ | Severed Husk PBR battle wiring; Dev 2 mesh merged in 4bca089 |
| 0-AQ | **T0178** | [code] | ▶ | — | DEV random starter hero gear sets |
| 0-AR | **T0181** | [code] | ▶ | — | Repo cleanup — session archive & Obsidian links |
| 0-AS | **T0186** | [code] | ▶ | — | Swap UI fonts to Texturina + Alegreya (vendored) |
| 0-AT | **T0189** | [code] | ▶ | — | Progress dashboard --working flag + validate-art rig checks |
| 0-AU | **T0187** | [code] | ▶ | — | Equipment DB: Heavy/Medium/Light Armour + Bronze–Steel weapons/shields |
| 0-AV | **T0191** | [lore] [code] | ▶ | — | Lore pillar: Magick as Will & Lantern Wardens illusion + magic→Magick sweep |
| 0-AW | **T0023** | [code] [lore] | ▶ | — | Named NPC Lara the Ember-Wick + swappable brass lantern wicks |
| 0-AX | **T0029** | [code] [lore] | ▶ | — | New anomalies, pacing pool, mundane human encounters |
| 0-AY | **T0030** | [code] [lore] | ▶ | — | Elcid Valley starter fauna (CC0 easy_enemies) |
| 0-AZ | **T0035** | [code] | ▶ | — | Turning sky, day/night & lantern weather (incl. snow) |
| 0-BA | **T0194** | [code] | ▶ | — | Refresh game SFX from Kenney CC0 packs |
| 0-BB | **T0195** | [code] | ▶ | T0173 | Wire battle & Elcid Village music + Now Playing popup; crossfading |
| 0-BC | **T0083** | [code] | ▶ | Ticket 0081 ✅ | Armor grafting unblocked (T0081/T0082 shipped) |
| 0-BD | **F0007** | [3d-blender] [code] | ▶ | Dev-2 mesh ✅ | Dev 1 placement: Elcid grass-lawn dressing (prop_hedge shipped on dev2-media) |
| 0-BE | **F0008** | [3d-blender] [code] | ▶ | Dev-2 mesh ✅ | Dev 1 placement: Elcid canal/quay dressing (prop_bollard shipped on dev2-media) |
| 0-BF | **F0042** | [code] | ▶ | — | Affinities disciplines tab placeholder |
| 0-BG | **F0043** | [code] | ▶ | — | Crafting workbench UI placeholder |
| 0-BH | **T0016** | [lore] [bosses] [combat] | ▶ | — | Human boss roster & lore update (26 human bosses audited vs battleEngine/formulas) |
| 0-BI | 0-1 | **T0198** | [code] | ✅ | — |
| 0-BJ | 0-2 | **F0044** | [code] | ✅ | — |
| 0-BK | 0-3 | **T0196** | [code] | ▶ | — |
