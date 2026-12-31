# docs/QUEUE.md — Sinistral Chronicles Nightrun Queue
*Rebuilt via `sync all tickets` 2026-12-31 from top-level tickets in `G:\My Drive\Tickets\`; merged `dev2-media` 4bca089 (T0190 Somali cat + T0171 Phase 2 armor icons + T0176 Severed Husk mesh). Dev 1 on `main` owns `[code]`/`[lore]` rows (sole `bump-version.js` runner) · Dev 2 on `dev2-media` owns `[3d-blender]`/`[asset-creation]` rows (Blender 5.3, ComfyUI; never `src/` edits, never Soundbox unless audio session explicitly requested).
*Nightrun*: each developer takes their own lane's ready (`▶`) rows top-down, one after another, without stopping. Dev 1 merges `dev2-media` when `dev2-status.js` sets `mergeRecommended: true` (done — 4bca089). In Parallel mode Dev 1 never touches `media-autopilot/` or Dev 2's lane; Dev 2 never touches `src/` or runs `bump-version.js`. Ask zero questions; take the `Recommended` pick on any minor choice.
*Rule — never queue archived tickets*: only queue tickets that exist at the top level of `G:\My Drive\Tickets\`; prune queue rows whose ticket is gone (archived tickets are never queued). Bugfixes (`B####`) go first when dependencies allow.

| Order | Ticket | Tags | State | Depends On | Notes / Locked Decisions |
|------:|--------|------|-------|------------|--------------------------|
| | 0-1 | **T0198** | [code] | ✅ | — | Dark-gothic lighting, fog & battle polish (Elcid visual upgrade) — AA/DPR/PCF 2048 soft shadows, aniso ground textures, floor UV repeat 12×9, no-overlap enemy nameplates; v0.8.158-alpha.001 |
| | 0-2 | **F0044** | [code] | ✅ | — | Lower canal water + arched stone bridges (Elcid visual upgrade) — STEP.WATER -0.35→-0.55, decks re-seated, boats + motes track new waterline; smoke PASS |
| | 0-3 | **T0196** | [code] | ▶ | — | Floating Texturina hover nameplates (Elcid visual upgrade) |

| 0-1 | **B0021** | [bug] [code] | ✅ | — | CSS-only fix on the D145/D146 battle frame: .bottom-hud wrapper layout restored — command bar floats bottom-centre below the nav (clipping gone), unit cards back in the bottom HUD block as 5 equal columns (5th no longer clips), full smoke PASS (v0.8.156-alpha.001); SAVE_SCHEMA stays 4 |
| 0-2 | **B0022** | [bug] [code] | ✅ | — | Rearrange Elcid plaza props (markets inward, lantern poles curb); lantern poles taller with inward-overhanging arms; market stalls clear of bridge & doorways, facing inward |
| 0-3 | **T0173** | [code] | ▶ | — | Through the Hollow battle music + randomize combat tracks |
| 0-4 | **T0174** | [code] | ▶ | — | Hide companion follower overworld/instances + DEV toggle |
| 0-5 | **T0176** | [code] | ▶ | T0176 mesh ✅ | Severed Husk PBR battle wiring; Dev 2 mesh merged in 4bca089 |
| 0-6 | **T0178** | [code] | ▶ | — | DEV random starter hero gear sets |
| 0-7 | **T0181** | [code] | ▶ | — | Repo cleanup — session archive & Obsidian links |
| 0-8 | **T0186** | [code] | ▶ | — | Swap UI fonts to Texturina + Alegreya (vendored) |
| 0-9 | **T0189** | [code] | ▶ | — | Progress dashboard --working flag + validate-art rig checks |
| 0-10 | **T0187** | [code] | ▶ | — | Equipment DB: Heavy/Medium/Light Armour + Bronze–Steel weapons/shields |
| 0-11 | **T0191** | [lore] [code] | ▶ | — | Lore pillar: Magick as Will & Lantern Wardens illusion + magic→Magick sweep |
| 0-12 | **T0023** | [code] [lore] | ▶ | — | Named NPC Lara the Ember-Wick + swappable brass lantern wicks |
| 0-13 | **T0029** | [code] [lore] | ▶ | — | New anomalies, pacing pool, mundane human encounters |
| 0-14 | **T0030** | [code] [lore] | ▶ | — | Elcid Valley starter fauna (CC0 easy_enemies) |
| 0-15 | **T0035** | [code] | ▶ | — | Turning sky, day/night & lantern weather (incl. snow) |
| 0-16 | **T0193** | [3d-blender] [code] | ✅ | — | hero_cc0 Shift-to-jog clips + footstep cadence — hero_cc0.glb rebuilt via headless Blender 5.3.1 (Jog_Fwd_Loop→jog NLA strips), node convert-3d-model.js re-emitted hero_cc0.js; verified walk=33 keys / jog=23 keys (>10), sockets hand_r/hand_l/head present. Dev 1 follow-up: add "jog" to CLIPS/LOOP_CLIPS in units.js + Shift handler (src/ edit deferred per no-src lane rule). |
| 0-17 | **T0194** | [code] | ▶ | — | Refresh game SFX from Kenney CC0 packs |
| 0-18 | **T0195** | [code] | ▶ | T0173 | Wire battle & Elcid Village music + Now Playing popup; crossfading |
| 0-19 | **T0083** | [code] | ▶ | Ticket 0081 ✅ | Armor grafting unblocked (T0081/T0082 shipped) |
| 0-20 | **T0171** | [asset-creation] | ▶ | T0171 Phase 2 ✅ | Dev 1 mount point: armor icons in spriteAssets.js + embed pack; 12 icons in assets/icons/armor/ (merged 4bca089) |
| 0-21 | **F0007** | [3d-blender] [code] | ▶ | Dev-2 mesh ✅ | Dev 1 placement: Elcid grass-lawn dressing (prop_hedge shipped on dev2-media) |
| 0-22 | **F0008** | [3d-blender] [code] | ▶ | Dev-2 mesh ✅ | Dev 1 placement: Elcid canal/quay dressing (prop_bollard shipped on dev2-media) |
| 0-23 | **F0032** | [code] | ▶ | — | Expand Labors framework & window |
| 0-24 | **F0042** | [code] | ▶ | — | Affinities disciplines tab placeholder |
| 0-25 | **F0043** | [code] | ▶ | — | Crafting workbench UI placeholder |
| 0-26 | **T0016** | [lore] [bosses] [combat] | ▶ | — | Human boss roster & lore update (26 human bosses audited vs battleEngine/formulas) |
| 0-27 | **T0003** | [code] [3d-blender] | ⏸ | — | Tactical combat counterplay, resonance, ballistics (big legacy epic; needs reslicing) |
| 0-28 | **T0004** | [code] | ⏸ | — | Activity Mode & 12 life skills (big legacy epic) |
| 0-29 | **T0005** | [code] | ⏸ | — | Factions/conviction/world lenses/Loom of Voices (big legacy epic) |
| 0-30 | **T0006** | [code] | ⏸ | — | Sheol descent/tether dial/permadeath/leaderboard (big legacy epic) |
| 0-31 | **T0007** | [code] [3d-blender] | ⏸ | — | Codex/banter/gamepad/humour/Babel's Spine/madness/seeds/ridge/weather/continent (E78/E80 need D89) |
| 0-32 | **T0026** | [code] | ⏸ | — | Elcid orange cat routine; re-scope after T0190 clip change |
| 0-33 | **T0028** | [code] [lore] | ⏸ | — | Seasonal cosmic audit reset (future-season system) |
| 0-34 | **T010** | [code] | ⏸ | — | Crossfading music engine + Android wrapper (Android parked per D244) |
| 0-35 | **T0099** | [code] | ⏸ | — | Upgrade SVG icons gradients + angles (held for dedicated art pass) |
| 0-36 | **T0037** | [code] [3d-blender] | ✋ | — | Faction looks/palettes/architecture kits; Slice A waiting on user |
| 0-37 | **T0038** | [code] [lore] | ⛔ | T0004, T0005 | Yesods blocked until T0004/T0005 land |
| 0-38 | **T0182** | [3d-blender] [code] | ⛔ | T0185 ✅, B0020 ✅ | (Dev 2) Plate/Leather/Cloth base outfits — headless Blender export killed repeatedly (environment blocker; needs modeling work). |
| 0-39 | **T0188** | [3d-blender] [code] | ⛔ | B0020 ✅ | (Dev 2) Swap female hero to Quaternius CC0 Female.glb — headless Blender export killed repeatedly (environment blocker). |
| 0-40 | **F0036** | [3d-blender] | ⛔ | T0182 | (Dev 2) Bronze/Iron gear 3D models (blocked until T0182 lands) |
| 0-41 | **T0183** | [asset-creation] | ⏸ | — | (Dev 2) ComfyUI multiview item pipeline (paused; CC0-first preferred) |
| 0-42 | **B0008** | [bug] [code] | ⛔ | T0182 | Fix F0004 weapon attachment/rig regression until T0182 ships |
| 0-43 | **T0190** | [3d-blender] [code] | ✅ | — | (Dev 2 merged 4bca089) Replace cat orange with Somali cat; CC-BY 4.0 DreamNoms credit pending in Open-Source-Credits.md. Dev 1 follow-ups pending: re-pin smoke/validate-art asserts. |
| 0-44 | **T0171** | [asset-creation] | ✅ | — | (Dev 2 merged 4bca089) Armor icons Phase 2: 12 ink-outline 256×256 icons; Dev 1 mount point row 0-20. |
| 0-45 | **T0176** | [3d-blender] | ✅ | — | (Dev 2 merged 4bca089) Severed Husk PBR monster mesh; converted 10k tris, 1024px PBR, --check PASS. |
| 0-46 | **T0185** | [3d-blender] [code] | ✅ | — | Quaternius CC0 male hero + animations live (v0.8.147 Ranger Stance + B0020 fix v0.8.154). |
| 0-47 | **B0020** | [bug] [3d-blender] [code] | ✅ | — | Fix hero_cc0 frozen 2-keyframe T-pose & black square under feet (v0.8.154-alpha.001; smoke + validate-art PASS; SAVE_SCHEMA 4). |
| 0-48 | **B0016** | [bug] [code] | ✅ | — | 3D world view unavailable notice regression (worldMotion F0013 boat-wake block outside boats.forEach; shipped v0.8.138) |
| 0-49 | **B0019** | [bug] [code] | ✅ | — | Scale Elcid Village layout to fit enlarged buildings (a4a4e9b HEAD; zero overlap with F0037; smoke pins re-pinned). |
| 0-50 | **T0159** | [3d-blender] | ✅ | — | Elcid lighting & atmosphere pass (v0.8.132-alpha.001; lane exception claim completed). |
| 0-51 | **F0037** | [code] | ✅ | — | Scale up instanced worlds & buildings (v0.8.150-alpha.001 “Bottom Block”). |
| 0-52 | **F0038** | [code] | ✅ | — | Elcid village brick wall & outer grasslands. |
| 0-53 | **F0039** | [code] | ✅ | — | Battle status tags tooltip & action banner restyle (v0.8.152-alpha.001 “Dark Ink Battle”). |
| 0-54 | **F0040** | [code] | ✅ | — | Redesign enemy nameplate & inspect dismiss (v0.8.153-alpha.001 “Overhead Plates”; smoke PASS). |
