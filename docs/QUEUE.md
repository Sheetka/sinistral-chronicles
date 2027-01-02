# docs/QUEUE.md — Sinistral Chronicles Nightrun Queue
*Rebuilt via `sync all tickets` 2027-01-01 from top-level tickets in `G:\My Drive\Tickets\`; merged `dev2-media` 05d3525 (T0203 export fix, 36 priority props re-export). Dev 1 on `main` owns `[code]`/`[lore]` rows (sole `bump-version.js` runner) · Dev 2 on `dev2-media` owns `[3d-blender]`/`[asset-creation]` rows (Blender 5.3, ComfyUI; never `src/` edits, never Soundbox unless audio session explicitly requested).
*Nightrun*: each developer takes their own lane's ready (`▶`) rows top-down, one after another, without stopping. In Parallel mode Dev 1 never touches `media-autopilot/` or Dev 2's lane; Dev 2 never touches `src/` or runs `bump-version.js`. Ask zero questions; take the `Recommended` pick on any minor choice.
*Rule — never queue archived tickets*: only queue tickets that exist at the top level of `G:\My Drive\Tickets\`; prune queue rows whose ticket is gone (archived tickets are never queued). Bugfixes (`B####`) go first when dependencies allow.

| Order | Ticket | Tags | State | Depends On | Notes / Locked Decisions |
|------:|--------|------|-------|------------|--------------------------|
| 0-1 | **B0008** | [bug] [code] | ✅ | T0182 ✅ | Fixed: B0008 is obsolete — hero_cc0 has no built-in weapon meshes (only 5 body meshes); legacy weapon overlap/misalign bug was scoped to retired hero_rig/equipment-v2 rig (F0004). Weapon gear mounts deferred to F0036 socket attachment. T0182 confirmed; smoke PASS; SAVE_SCHEMA stays 4.
| 0-2 | **B0024** | [bug] [code] | ✅ | — | Prop Island / Prop Gallery DEV warp — fix DEV warp buttons so Prop Gallery loads with zero console errors; large flat square island surrounded by water. **SHIPPED**: propGallery.js manifest + 44×68 island + returnOverworldPos + generated flag; sceneWorld gallery_prop honours meshScale/rotY/labelTop + skips WorldMotion.dress for generated; battleUI Warp tab buttons + gallery branch wired; smoke PASS; SAVE_SCHEMA 4. |
| 0-3 | **B0025** | [bug] [code] | ✅ | — | Overworld north mountain rim missing + hard water cutoff — continuous mountain ridge across north edge; water fades into endless horizon fog. Ridge props added in sceneWorld.js (peak_a/b/c/rock_boulder/bg_ridge, SEA.REACH 400 → horizon fog). Smoke PASS |
| 0-4 | **B0026** | [bug] [code] | ✅ | — | Elcid low brick wall + outer grasslands — weathered brick/stone wall along west/north/east perimeter (south edge removed); outer grasslands ~300 tiles with grass/bush/fence/ruin branches; ground-skirt tiles outside desc.tiles; T0091 pin preserved. Smoke PASS; SAVE_SCHEMA stays 4.
| 0-5 | **B0027** | [bug] [code] | ✅ | — | Lantern pole bases to outer road curb + weld floating arm gap — pole bases on curb, arm connects solidly to pole top, PointLight pools aligned |
| 0-6 | **B0028** | [bug] [code] | ✅ | — | 3D world view unavailable regression (T0200) — materials.js never exported prepBuildingGeometry / textureBuildingRoot, so world3d.js prop mounts threw and buildScene rejected, parking the player on the notice. SHIPPED: both exports added; a throwing prop mount now degrades to its placeholder box instead of killing the 3D world; the fallback notice says WHY (3D engine files did not load / WebGL unavailable / scene failed to build) plus the clipped raw error; new B0028 smoke block pins every Mat.* call site in world3d.js to an exported Materials function; smoke PASS; v0.8.169-alpha.001 "Build Restored"; SAVE_SCHEMA stays 4. |
| 0-7 | **T0196** | [code] | ✅ | — | Floating Texturina hover nameplates — shipped: _drawPlaque (shared _drawActorTag/_drawNamePlate) rewritten to subtle Texturina floating labels (no box/border/brass), fixed screen-pixel text size (NPC 11.5 / place 11), NPC #f1ece1 vs place #d6cfc0 color hierarchy, ink halo + dark drop shadow, full-model hover hitbox (_hoverNpcHit feet→head), 180 ms fade-in via _labelFadeAlpha + _pruneLabelFade; new T0196 smoke block in 10-latest-tickets.js; smoke PASS; SAVE_SCHEMA stays 4. |
| 0-8 | **F0045** | [code] | ✅ | — | Battle HUD per-hero floating unit cards (3D-projected under each hero's feet), wider hero formation to the left, clean bottom command bar; zero card overlap. SHIPPED: battle3d HERO_SLOTS widened + _drawHeroCard floating cards under feet + footScreenFor; 2×3 grid (Attack/Defend/Magick · IP Skill/Combat Items/Flee), CATCH removed; CSS #party-strip hidden; smoke PASS; SAVE_SCHEMA stays 4. |
| 0-9 | **T0201** | [code] | ✅ | — | Enlarge trees in instances & Elcid to ~1.8×–2.4× scale; keep trunk hitboxes aligned; canopies clear doorways/bridge entrances. SHIPPED: sceneWorld.js INSTANCE_OAK_SCALE_MIN 1.8 / _MAX 2.4 band with per-tree hash(tx,ty,211) variation, oakOpeningNear() Chebyshev-2 clamp to floor near H/=/E glyphs + building doorways + portal rects; world3d.js notch rides scale (PP.notch scale: p.meshScale); outer grassland trees 0.7–1.2 → 1.4–2.2; overworld canopy band untouched; smoke 08 G11 re-pinned to band check; full smoke PASS; SAVE_SCHEMA stays 4. |
| 0-10 | **T0200** | [code] [3d-blender] | ✅ | — | Elcid building textures & AO pass — shingle/slate roofs + weathered stone/brick walls on bld_* buildings via embedded textures |
| 0-11 | **T0199** | [code] | ✅ | — | Organic party follow & village cluster formation — loose staggered cluster behind leader when stopped, wider spacing + separation while moved; smoke PASS (v0.8.168-alpha.001 Loose Party Follow) |
| 0-12 | **T0197** | [3d-blender] [code] | ✅ | T0188 ✅, T0182 ✅ | Upgrade Elcid NPCs to Quaternius CC0 models (body_a / body_b) via world3dRenderer.js _spawnNpc; hero_cc0→body_a rename complete, NPC spawning wired to body_a/body_b; per-NPC outfit/tint/idle variety live (outfit_peasant/outfit_ranger, idle_lantern, guard spear+shield, skin-suffix strip, ambient 0.20); docs/Game-Overview.md updated; version bump via bump-version.js v0.8.171-alpha.001 "Elcid NPC Looks" completed; F5 visual review pending |
| 0-13 | **T0173** | [code] | ✅ | — | Through the Hollow battle music + randomize combat tracks |
| 0-14 | **T0174** | [code] | ✅ | — | Hide companion follower overworld/instances + DEV toggle — SHIPPED: `src/engine/formulas.js` adds `RPG.DebugFlags.showCompanionFollower` (default false), `worldEngine.js shouldRenderCompanionFollower()` now returns false unless the flag is on (dungeon/tower still skip), so the cosmetic follower no longer follows the party on the overworld / village instances by default; battle untouched (companion still fights normally); Dev panel gains "Show Companion Follower" toggle in the Companion Tuning section (battleUI.js `dev-toggle-companion-follower` + handler). Smoke 02-data-ui re-pinned (default false, flag ON -> overworld/village true, tower false) + full smoke PASS; SAVE_SCHEMA stays 4. |
| 0-15 | **T0176** | [3d-blender] [code] | ✅ | Severed Husk PBR battle wiring + procedural idle/attack/hit/death — SHIPPED: monsterPlaceholders.js maps blighted_carrion → mon_severed_husk PBR showcase mesh (rig-less, preserves PBR materials, skips palette tint), returns MonsterProcedural.createController() with idle breathing/sway, attack pull-back→lunge, hit knockback, death tip/sink/fade states; smoke assertion updated to expect mon_severed_husk in the six-mesh set. Smoke PASS; SAVE_SCHEMA stays 4. |
| 0-16 | **T0178** | [code] | ✅ | — | DEV random starter hero gear sets — SHIPPED: `RPG.DebugFlags.devStarterGear` (session-only, undefined-coalesce default false) toggled from Dev Tools (battleUI.js `dev-toggle-random-starter-gear` + handler); when on, each starter hero rolls a random plate tier + matching full plate chest (`plate_t<n>_chest`) + one random weapon, other 5 plate pieces go to inventory; `units.js` adds `armorSetEquipment(gearId)` (lights all six eq_* nodes per tier for plate pieces) wired through world3d.js/battle3d.js `heroEquipment()` only when the flag is on; normal kit unchanged when off; smoke PASS; SAVE_SCHEMA stays 4. |
| 0-17a | **B0031** | [bug] [code] | ✅ | — | Clean up random placeholder props & black square in Elcid Wellmarket plaza — removed prop_notice_board (46,55), prop_brazier_stand (53,55), prop_statue (50,47); stalls face inward; lamps seated on curbs (B0027). SHIPPED v0.8.172-alpha.001 "Plaza Cleanup"; smoke PASS |
| 0-17b | **B0032** | [bug] [code] | ✅ | — | Character stuck in walk/jog animation when standing still after running — _placeActor now uses rec.idleClip seeded at spawn instead of the stuck rec.clip; _sliding clears once settled (distG <= 0.06); smoke PASS |
| 0-17c | **B0029** | [bug] [code] | ⏸ | — | Overworld north mountain ridge blocky & water grid/edge seams — smoke PASS; ⏸ pending F5 visual sign-off (north rim land + 40 merged peaks, rimPeakLandAt clip fix) |
| 0-17d | **B0030** | [bug] [code] | ⏸ pending F5 | — | Center battle hero row & widen enemy nameplate spacing — HERO_SLOTS centred at x=0 (dx 1.8 u, stage mid ~480), ENEMY_SLOTS widened to 6 slots at 4.0u spacing, FOE_FOCUS [2.8,-5.0], HERO_FOCUS [0,4.72], BOSS_SLOT [1.5,-6.6]; D263 smoke pins re-cut in 06-render3d-core.js, new B0030 card-overlap guard in 10-latest-tickets.js, stale D263 header comments refreshed in battle3d.js; smoke PASS; SAVE_SCHEMA stays 4. Code done — awaiting your in-game F5 battle review (centered hero row above the 2×3 command bar, clean enemy nameplate gaps). |
| 0-17e | **T0210** | [code] | ✅ | — | Wire Wick-Cleaver 3D weapon & amber wick glow — SHIPPED: gear.js +wick_cleaver, skills.js +ip_wick_glow, gearLayers.js +descriptor, sfx.js +GEAR_FAMILY entry, units.js GEAR_MESHES registered (wick_cleaver); icon path assets/icons/weapons/wick_cleaver.png; smoke PASS; F5 visual review pending |
| 0-17f | **T0211** | [code] | ✅ | — | Wire Gate-Ditch Heater Shield 3D model & icon — SHIPPED: gear.js +gate_ditch_heater_shield, skills.js +ip_heater_shield, gearLayers.js +descriptor, sfx.js +GEAR_FAMILY entry, units.js GEAR_MESHES registered; icon assets/icons/weapons/gate_ditch_heater_shield.png; smoke PASS; F5 visual review pending |
| 0-17g | **T0212** | [code] | ✅ | — | Wire Ashbound Ledger-Blade 2H greatsword & icon — SHIPPED: gear.js +ashbound_ledger_blade, skills.js +ip_ledger_blade, gearLayers.js +descriptor, sfx.js +GEAR_FAMILY (greatsword), units.js GEAR_MESHES registered; smoke PASS; F5 visual review pending |
| 0-17h | **T0213** | [code] | ✅ | — | Wire Censer Mace 1H mace & icon — SHIPPED: gear.js +censer_mace, skills.js +ip_censer_mace, gearLayers.js +descriptor, sfx.js +GEAR_FAMILY (censer), units.js GEAR_MESHES registered; smoke PASS; F5 visual review pending |
| 0-17i | **T0215** | [code] | ✅ | — | Wire Veil Shearer 3D weapon, icon & icy glow — SHIPPED: gear.js +veil_shearer (lore ancient_cave), skills.js +ip_icy_glow, gearLayers.js +descriptor, sfx.js +GEAR_FAMILY (dagger), units.js GEAR_MESHES registered; smoke PASS; F5 visual review pending |
| 0-17j | **T0216** | [code] | ✅ | — | Wire Crowned Spire Staff 3D weapon, icon & crystal glow — SHIPPED: gear.js +crowned_spire_staff, skills.js +ip_crown_staff, gearLayers.js +descriptor, sfx.js +GEAR_FAMILY (rod), units.js GEAR_MESHES registered; smoke PASS; F5 visual review pending |
| 0-17k | **T0217** | [code] | ✅ | — | Wire Canopy Snare Spear 3D weapon & icon — SHIPPED: gear.js +canopy_snare_spear, skills.js +ip_canopy_snare, gearLayers.js +descriptor, sfx.js +GEAR_FAMILY (spear), units.js GEAR_MESHES registered; smoke PASS; F5 visual review pending |
| 0-17l | **T0218** | [code] | ✅ | — | Wire Rime Reaver Halberd 3D weapon & icon — SHIPPED: gear.js +rime_reaver_halberd, skills.js +ip_rime_reever, gearLayers.js +descriptor, sfx.js +GEAR_FAMILY (halberd), units.js GEAR_MESHES registered; smoke PASS; F5 visual review pending |
| 0-17m | **T0219** | [code] | ✅ | — | Wire Blight Yew Recurve 3D weapon & icon — SHIPPED: gear.js +blight_yew_recurve, skills.js +ip_blight_recurve, gearLayers.js +descriptor, sfx.js +GEAR_FAMILY (bow), units.js GEAR_MESHES registered; smoke PASS; F5 visual review pending |
| 0-17n | **T0220** | [code] | ✅ | — | Wire Oath Breaker's Rapier 3D weapon & icon — SHIPPED: gear.js +oath_breakers_rapier, skills.js +ip_oath_breaker, gearLayers.js +descriptor, sfx.js +GEAR_FAMILY (sword), units.js GEAR_MESHES registered; smoke PASS; F5 visual review pending |
| 0-17o | **T0214** | [code] | ✅ | T0182 ✅ | Darker overcast world tone, hero skin grounding & default starter outfits — SHIPPED: heroOutfit() default starter outfits (plate→outfit_plate, medium→outfit_ranger, light/none→outfit_peasant) in world3d.js + battle3d.js, CC0 skin albedo darkened + roughness 0.75 (units.js heroOutfit/_spawnHero), materials.js skin grounding, POLISH keyIntensity 0.55/rimIntensity 0.15 darker overcast tone, sceneWorld.js meadow/turf/cobble nudged darker + desaturated; smoke PASS (v0.8.174-alpha.001); F5 visual sign-off pending |
| 0-17p | **F0047** (Running Stamina) | [code] | ▶ | — | Limited running stamina & tiny world stamina bar; pairs with B0032 |
| 0-17q | **T0224** | [code] | ▶ | — | Rainy weather lighting & storm atmosphere pass |
| 0-17r | **T0222** | [code] | ▶ | — | In-game debug logger (ring buffer + Dev console + copy button) — **dev0:** core `src/engine/debugLog.js` wired in `index.html` (UI panel left) |
| 0-17s | **T0221** | [code] | ▶ | — | Automatic cached 3D hero bust portraits (transparent, slight 3/4 angle) |
| 0-17t | **T0208** | [code] | ▶ | — | Standalone 2D top-down world & instance map editor |
| 0-17u | **T0209** | [code] | ▶ | — | Overworld load from SME template & remove floating north ridge |
| 0-17v | **F0049** (Battle Unit Frames) | [code] | ▶ | B0030 | Frameless minimalistic battle unit frames (heroes & enemies); pair with B0030 |
| 0-17w | **F0046** (Ranching) | [code] | ▶ | — | Ranching & farming skills (real-time idle timers) |
| 0-17x | **F0047** (Critters) | [code] | ⛔ | F0046 (Ranching) | Critters category & ranching catch flow — blocked until F0046 (Ranching) lands |
| 0-17y | **F0048** | [code] | ⛔ | F0046 (Ranching), F0047 (Critters) | West-of-Elcid farm & ranch instance — blocked until dependencies land |
| 0-17z | **T0223** | [asset-creation] | ▶ | — | (Dev 2) CC0 road & grass texture variety (Elcid, Whispering Woods & Overworld) |
| 0-17aa | **B0016** (SFX) | [sound-creation] | ▶ | — | (Dev 2, reused ID) Replace weird combat-entry SFX (3 war-drum options); audio lane paused unless requested |
| 0-17 | **T0181** | [code] | ▶ | — | Repo cleanup — session archive & Obsidian links |
| 0-18 | **T0186** | [code] | ▶ | — | Swap UI fonts to Texturina + Alegreya (vendored) |
| 0-19 | **T0189** | [code] | ▶ | — | Progress dashboard --working flag + validate-art rig checks |
| 0-20 | **T0187** | [code] | ▶ | — | Equipment DB: Heavy/Medium/Light Armour + Bronze–Steel weapons/shields |
| 0-21 | **T0191** | [lore] [code] | ▶ | — | Lore pillar: Magick as Will & Lantern Wardens illusion + magic→Magick sweep |
| 0-22 | **T0023** | [code] [lore] | ▶ | — | Named NPC Lara the Ember-Wick + swappable brass lantern wicks |
| 0-23 | **T0029** | [code] [lore] | ▶ | — | New anomalies, pacing pool, mundane human encounters |
| 0-24 | **T0030** | [code] [lore] | ▶ | — | Elcid Valley starter fauna (CC0 easy_enemies) |
| 0-25 | **T0035** | [code] | ▶ | — | Turning sky, day/night & lantern weather (incl. snow) |
| 0-26 | **T0194** | [code] | ▶ | — | Refresh game SFX from Kenney CC0 packs |
| 0-27 | **T0195** | [code] | ▶ | T0173 | Wire battle & Elcid Village music + Now Playing popup; crossfading |
| 0-28 | **T0083** | [code] | ▶ | — | Armor grafting mechanic |
| 0-29 | **F0007** | [3d-blender] [code] | ▶ | mesh ✅ | Dev 1 placement: Elcid grass-lawn dressing (prop_hedge) |
| 0-30 | **F0008** | [3d-blender] [code] | ▶ | mesh ✅ | Dev 1 placement: Elcid canal/quay dressing (prop_bollard) |
| 0-31 | **F0032** | [code] | ▶ | — | Expand Labors framework & window |
| 0-32 | **F0042** | [code] | ▶ | — | Affinities disciplines tab placeholder |
| 0-33 | **F0043** | [code] | ▶ | — | Crafting workbench UI placeholder |
| 0-34 | **T0016** | [lore] [bosses] [combat] | ▶ | — | Human boss roster & lore update (26 human bosses audited vs battleEngine/formulas) |
| 0-35 | **T0202** | [3d-blender] [code] | ✅ | T0182 ✅ | (Dev 2 mesh → Dev 1 scale) Upgrade & enlarge Elcid canal riverboats prop_riverboat.glb (~1.8×–2.2×) — Dev 2 enlarged mesh shipped; Dev 1 split BOATS.scale → scaleGlide 1.60 / scaleMoored 1.55, waterline +0.05, smoke re-pinned; F5 visual review pending |
| 0-36 | **T0203** | [3d-blender] [code] | ▶ | T0182 ✅ | (Dev 2 export → Dev 1 mount) Replace blocky Elcid props with Quaternius fantasy_props models |
| 0-37 | **T0038** | [code] [lore] | ⛔ | T0004, T0005 | Yesods faction activation & golem crafting — blocked until T0004/T0005 land |
| 0-38 | **T0192** | [lore] [code] | ⛔ | T0191 | Verdant Canopy sympathetic curse questline — blocked until T0191 lands |
| 0-39 | **T0204** | [code] | ⛔ | B0026 | Elcid v2 layout: palisade walls + residential shells (102×96→118×108) — blocked until B0026 lands |
| 0-40 | **T0205** | [code] | ⛔ | T0200, T0204 | Modular roofs, overhangs & chimneys — blocked until T0200/T0204 land |
| 0-41 | **T0206** | [code] | ⛔ | T0203, T0204, T0205 | Elcid v2 district prop dressing — blocked until T0203/T0204/T0205 land |
| 0-42 | **T0207** | [code] | ⛔ | B0027, T0202, T0204 | Elcid v2 lanterns, docks & ground polish — blocked until B0027/T0202/T0204 land |
| 0-43 | **F0036** | [3d-blender] | ⛔ | T0182 ✅ | (Dev 2) Bronze/Iron gear 3D models — needs Dev 1 units.js GEAR_MESHES registration (T0182 shipped) |
| 0-44 | **T0037** | [code] [3d-blender] | ✋ | — | Faction looks/palettes/architecture kits; Slice A waiting on user |
| 0-45 | **T0003** | [code] [3d-blender] | ⏸ | — | Tactical combat counterplay, resonance, ballistics (big legacy epic; needs reslicing) |
| 0-46 | **T0004** | [code] | ⏸ | — | Activity Mode & 12 life skills (big legacy epic) |
| 0-47 | **T0005** | [code] | ⏸ | — | Factions/conviction/world lenses/Loom of Voices (big legacy epic) |
| 0-48 | **T0006** | [code] | ⏸ | — | Sheol descent/tether dial/permadeath/leaderboard (big legacy epic) |
| 0-49 | **T0007** | [code] [3d-blender] | ⏸ | — | Codex/banter/gamepad/humour/Babel's Spine/madness/seeds/ridge/weather/continent |
| 0-50 | **T0026** | [code] | ⏸ | — | Elcid orange cat routine; re-scope after T0190 clip change |
| 0-51 | **T0028** | [code] [lore] | ⏸ | — | Seasonal cosmic audit reset (future-season system) |
| 0-52 | **T010** | [code] | ⏸ | — | Crossfading music engine + Android wrapper (Android parked per D244) |
| 0-53 | **T0099** | [code] | ⏸ | — | Upgrade SVG icons gradients + angles (held for dedicated art pass) |
| 0-54 | **T0183** | [asset-creation] | ⏸ | — | (Dev 2) ComfyUI multiview item pipeline (paused; CC0-first preferred) |
| 0-55 | **T0198** | [code] | ✅ | — | Dark-gothic lighting, fog & battle polish (v0.8.158-alpha.001) |
| 0-56 | **F0044** | [code] | ✅ | — | Lower canal water + arched stone bridges (smoke PASS) |
| 0-57 | **T0193** | [3d-blender] [code] | ✅ | — | hero_cc0 jog clip + footstep cadence (walk=33 / jog=23 keys) |
| 0-58 | **T0190** | [3d-blender] [code] | ✅ | — | Replace cat orange with Somali cat (Dev 2 merged; CC-BY 4.0 credit in Open-Source-Credits.md) |
| 0-59 | **T0171** | [asset-creation] | ✅ | — | Armor icons Phase 2: 12 ink-outline 256×256 icons; Dev 1 mount point live (merged d9bdaac) |
| 0-60 | **T0185** | [3d-blender] [code] | ✅ | — | Quaternius CC0 male hero + animations live (v0.8.147) |
| 0-61 | **B0020** | [bug] [3d-blender] [code] | ✅ | — | hero_cc0 T-pose & black square fix (v0.8.154-alpha.001) |
| 0-62 | **B0016** | [bug] [code] | ✅ | — | 3D world view unavailable notice regression (v0.8.138) |
| 0-63 | **B0019** | [bug] [code] | ✅ | — | Scale Elcid Village layout to fit enlarged buildings |
| 0-64 | **T0159** | [3d-blender] | ✅ | — | Elcid lighting & atmosphere pass (v0.8.132-alpha.001) |
| 0-65 | **F0037** | [code] | ✅ | — | Scale up instanced worlds & buildings (v0.8.150-alpha.001) |
| 0-66 | **F0038** | [code] | ✅ | — | Elcid village brick wall & outer grasslands |
| 0-67 | **F0039** | [code] | ✅ | — | Battle status tags tooltip & action banner restyle (v0.8.152-alpha.001) |
| 0-68 | **F0040** | [code] | ✅ | — | Redesign enemy nameplate & inspect dismiss (v0.8.153-alpha.001) |
| 0-69 | **T0182** | [3d-blender] [code] | ✅ | — | (Dev 2 merged d9bdaac) Quaternius CC0 base outfits complete — peasant (Light), ranger (Medium), plate (Heavy); preview F5 owed |
| 0-70 | **T0188** | [3d-blender] [code] | ✅ | — | (Dev 2 merged d9bdaac) female hero hero_cc0_female (65 joints, 13 clips, sockets OK) |
| 0-71 | **B0021** | [bug] [code] | ✅ | — | Battle HUD .bottom-hud layout restored (v0.8.156-alpha.001) |
| 0-72 | **B0022** | [bug] [code] | ✅ | — | Rearrange Elcid plaza props (markets inward, lantern poles curb) |
| 0-73 | **B0023** | [bug] [3d-blender] | ✅ | — | (Dev 2 merged d9bdaac) cat preview silhouette auto-fit + pixel gates; 12 armor icons re-rendered |

