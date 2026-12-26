# IMPROVEMENTS_GEMINI_ARCHIVE

_Added: 2026-12-20 CET · Patch: consolidation — 0.8 train_

---

## Source: docs/DELETE_IMPROVEMENTS_GEMINI.text

# IMPROVEMENTS_GEMINI

Reset on: 2026-12-19 · Previous content archived in: improvements technical base

## Active Session Notes & Proposals

### Distance-Based Overworld Mob Level Scaling & Immediate Border Encounters [PROPOSED]
- Added: 2026-12-19 15:17 CET · Status: Design Spec / World Block Scaling Logic
- Starting Sector (Elcid Village): Remove the passive safe buffer ring around Elcid Village; random encounters trigger immediately upon stepping outside the village onto adjacent overworld tiles/world blocks (no hand-holding).
- Encounter Frequency & Group Size: Uniform across all surrounding world blocks (constant encounter rate and mob count per block from step one).
- Difficulty Scaling (Distance-Based Level Gradient): Link mob level tables dynamically to each world block's coordinate distance from the starting sector (Elcid Village). Apply stat scalar multipliers based on block distance so difficulty climbs steadily outward without changing mob frequency or group size.
- Encounter Loop Split:
  - Overworld: Random encounters via invisible trigger radii (Pokémon-style), keeping mobile/memory overhead minimal.
  - Instances / POIs: Visible roaming entity models walking tile-by-tile, strictly capped by the per-block entity pool budget.
- Safe Pathway Exception: Travel routes and pathways connecting points of interest act as safe zones where random encounters are disabled.

### Starting Zone Terrain Technical Instructions [PROPOSED]
- Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 15:26 CET · Status: Terrain Generation Spec
- 1. Initialize Grid: Set up a 36×28 tile grid using 32-pixel tiles matching the overworld specification.
- 2. Establish Elevation Baseline: Set a flat valley/coastal elevation baseline for the central starting sectors around Elcid Village.
- 3. Shape Radial Transition Slopes: Apply stepped height variations radiating outward from Elcid to form surrounding hills and transitions leading to the Whispering Woods and Sinistral Peak.
- 4. Set Water Threshold: Define the water height threshold to automatically render coastlines and separate island terrain from the ocean floor.
- 5. Allocate Coordinate Zones: Assign specific tile coordinates for the protected spawn center (Elcid), the surrounding overworld buffer/transition zone, and the gateway perimeter (Phenomenon Gate).

### Overworld Lore-to-Terrain Mapping Technical Instructions [PROPOSED]
- Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 15:28 CET · Status: Terrain & Lore Mapping Spec
- 1. Elcid Village: Position Elcid in the central valley.
- 2. Whispering Woods: Set Whispering Woods to the immediate east of Elcid.
- 3. Phenomenon Gate: Place the Phenomenon Gate right at the northern edge of Elcid Village so it is directly accessible from town as the entrance to endgame content.
- 4. Sinistral Peak: Set Sinistral Peak in the far southwest corner, away from Elcid.
- 5. Travel Routes: Establish a short direct access path from Elcid north to the Phenomenon Gate, an eastern route into the Whispering Woods, and a route connecting Elcid toward Sinistral Peak. All travel routes and pathways between points of interest act as safe zones where random encounters are disabled.

### Finalized Starting Area Map, POIs & NPC Placements [PROPOSED]
- Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 15:45 CET · Status: Finalized Map & Lore Placement Spec
- 3×3 World Block Grid:
  - Center (Middle) Block: Elcid Village (valley)
  - Top-Left Block: Ashbound Foundry (Black Foundry)
- Map Base & Primary Landmarks (paths skipped for now; POI locations retained):
  - Elcid Village: Valley hub in the center block
  - Whispering Woods: East of Elcid
  - Phenomenon Gate: Northern border
  - Sinistral Peak: Northwest
- Points of Interest & NPC Placements:
  - Village Square (Elcid): Village Elder, Herbalist
  - Main Road (Elcid): Blacksmith, Tavern Keeper
  - Covenant Chapel (near Village Square, Elcid): Sister Cassia — runecrafting and respelling
  - Walled Garden (inside Elcid village walls): Steady food source
  - Apothecary Cellar (near the Herbalist): Paracels — alchemy
  - Watchtower (just north of town, guarding the north pass to the gate): Virgil the Unlit
  - Logging Camp (edge of Whispering Woods): Timber resources
  - Sanctuary (edge of Whispering Woods): Yael of the Briar — Gaia beasts
  - Misty Pier (down by the water, dedicated world map POI): Old Jonah — fishing and supplies

---

## Technical Base Specifications (Merged from improvements technical base)

### Technical Audit & Architecture Decisions — Pinned Blocks, Entity Persistence & Server Sync [PROPOSED]
- Patch: v0.8.15-alpha.002 · Added: 2026-12-19 14:46 CET · Status: Locked-In Architecture / Dev Handoff

1. Build Audit & Cleanup Findings
- Current state: 3D overworld, lighting, fog, and combat systems pass smoke tests.
- Pending structural items: modular stylesheets not yet in place; timelapse capture script not yet running; "Redraft" branding not yet updated in code or README.
- Root cleanup: remove leftover debug/temp scripts in root directory (_remove.js, _counttmp.js, _check.js, tmp-f5-head.txt).
- Version sync: align version numbers across bible documents (ROADMAP.md, GENERAL_BIBLE.md, ASSET_BIBLE.md, SFX_BIBLE.md) and source files.

2. Mechanics & Logic Risks
- E64 "Ideological Weight" threshold drift: verify roadmap and smoke tests agree on D204 thresholds (10 / 25 / 50); UI (src/ui/factionUI.js) was pulled back for adjustment and remains pending.
- Permadeath loophole: address the case where a sacrificial recruit can haul high-tier gear back while progression persists.

3. World Block Transitions — Discrete Anchor Nodes & Local Sockets (Resolved)
- Decision: Adopt a discrete anchor node model (doorway tiles) with local socket matching at entry/exit points, masked by a brief fade-to-black transition.
- Socket data structure (4 properties):
  - nodeId: unique identifier for the anchor node.
  - position: local coordinate position within the block.
  - socketType: connection type (e.g., road, river, ridge).
  - targetRef: reference pointing to the connecting block ID and target node ID.

4. Pinned-Block State Delta Schema & Entity Persistence (Resolved)
- Delta schema: serialize only entityId, transform coordinates, and active component states. Omit raw terrain voxel data to keep saves minimal and prevent frame drops.
- Entity persistence: unbind entities from block geometry and track them in a global entity pool. On block transition, translate world-space coordinates, pass state into the new block's delta, and purge from the old block.
- Server-readiness: designed for local execution now with a direct migration path to a server-authoritative model (global pool moves to server; state deltas become network sync packets).

5. Extraction Beacons & Cached Buffers (Resolved)
- Model: use a persistent local cache/buffer within the pinned block that continuously refills from the main vein.
- Benefit: supports infinite idle harvesting without depleting the resource node.
- Balancing: tie beacon tier to the buffer's refill speed.

6. Server Sync Loop & Binary Serialization (Resolved)
- Sync loop: delta-compressed sync loop where the authoritative server periodically broadcasts buffer deltas to clients (balance broadcast frequency vs. bandwidth).
- Sync packet structure: minimal header containing blockId, sequenceNumber, deltaPayload, and checksum for integrity verification.
- Serialization format: use Protocol Buffers (Protobuf) or FlatBuffers for compact binary layouts and low bandwidth overhead. Avoid JSON or XML in sync loops.

### Network Resilience, Deterministic Physics & Mobile Memory Budgets [PROPOSED]
- Patch: v0.8.15-alpha.002 · Added: 2026-12-19 14:51 CET · Target Platform: Android (Google Play Store)

1. Disconnection & Reconnection Protocol (Resolved)
- Reconnection: server caches the client's last acknowledged state ID on disconnect. On reconnect, send a delta sync from that state ID instead of a full initial load.
- Orphaned entity garbage collection: tie orphaned entities to a client heartbeat. If a client disconnects and misses the heartbeat window, purge the entities or return them to the global pool to prevent memory leaks.

2. Heartbeat Timeout Threshold (Resolved)
- Threshold: 30 to 60 seconds.
- Rationale: balances server memory hygiene against reconnection grace so dropped clients can recover without letting orphan objects bloat state.

3. Deterministic Physics on Moving Platforms & Kinematic Locking (Resolved)
- Simulation anchoring: anchor an entity's simulation to the moving platform's local space while aboard to avoid floating-point drift at high speeds.
- Departure handoff: translate velocities back to world space when the entity leaves the platform.
- Pending confirmation: whether to enforce rigid body kinematic locking for moving platforms.

4. Target Platform Constraints & Entity Pool Caps (Resolved)
- End-state target: downloadable Android app via the Google Play Store (accounts for mobile thermal throttling, battery drain, and heap limits).
- Baseline cap: ~2,000 active entities max to fit within a typical 2 GB Android heap.
- Pool budget: allocate 700 entities per pinned block, reserving 300 for immediate recycling within the global pool.

5. Automated Unload Purge Trigger (Resolved)
- Lifecycle hook: bind the purge function to the block's onUnload lifecycle event.
- Sequence: iterate through the block's local pool, reset entity states, return entities to the global pool, and clear local references.
- Pending next step: outline the exact entity reset sequence.

### Entity Reset & Platform Departure Physics Specifications [PROPOSED]
- Patch: v0.8.15-alpha.002 · Added: 2026-12-19 14:53 CET · Status: AI-to-Dev Implementation Spec

1. Entity Reset Sequence (onUnload Pool Return)
- Execute these steps in order before returning an entity from a block's local pool to the global pool:
  - Zero momentum: Clear linear velocity and angular velocity vectors (velocity = 0, angularVelocity = 0) to prevent residual motion on reuse.
  - Reset transform: Snap the entity's transform back to the local origin (position = (0, 0, 0), identity rotation, default scale).
  - Scrub event subscriptions: Detach and clear all pending event listeners/subscriptions bound to the entity to eliminate phantom updates after recycling.

2. Platform Departure Physics (Linear Velocity Handoff)
- When an entity exits a moving platform's local simulation space, transform its local linear velocity vector into world space using the platform's current transform matrix (v_world = M_platform * v_local).
- Apply the transformed velocity directly within the custom physics update loop so momentum transfers continuously without visual snapping.

3. Rotational Velocity Preservation (Angular Velocity Handoff)
- On departure, compute the entity's world-space angular velocity by summing the platform's rotational rate with the entity's local rotation rate (ω_world = ω_platform + ω_local).
- Clamp the resulting angular velocity to a safe maximum magnitude before committing it to the physics step to prevent orientation snaps and physics engine instability.

### UI State Pipeline & Event Batching Specifications [PROPOSED]
- Patch: v0.8.15-alpha.002 · Added: 2026-12-19 14:55 CET · Status: AI-to-Dev Implementation Spec

1. Reactive Event Bus Architecture
- Decoupling model: use a reactive event bus driven by the global entity pool.
- Subscription pattern: UI components subscribe to specific entity state mutations rather than polling the entity pool each tick.
- Risk mitigation: massive entity purges (e.g., block onUnload sweeps) can trigger high subscription overhead and layout thrashing if events dispatch synchronously per entity.

2. Frame-Rate Throttled Mutation Buffer (Event Batching)
- Buffer design: implement a frame-rate throttled buffer between the entity pool event bus and UI subscribers to aggregate state mutations within the current frame window.
- Deduplication / coalescing: key buffered mutations by entityId (and component/property mask where applicable) so multiple rapid mutations to the same entity within a single frame collapse into the latest state delta before dispatch.
- Dispatch cadence: flush and dispatch the aggregated mutation batch exactly once per frame scan (aligned with the client render/UI update loop, e.g., requestAnimationFrame or end-of-tick UI flush).
- Lifecycle clearing: reset/clear the buffer immediately after dispatch so stale references are released and frame allocations remain bounded for Android memory constraints.

3. Burst / Purge Handling (onUnload Integration)
- During bulk block purges, route all pool reset/removal notifications through the same throttled buffer rather than invoking UI callbacks individually.
- Emit a single coalesced batch event per frame containing the list of purged/recycled entityIds so UI views perform a single teardown pass instead of per-entity DOM/node updates.

### Android Compatibility & Mobile Performance Baseline Specifications [PROPOSED]
- Patch: v0.8.15-alpha.002 · Added: 2026-12-19 15:00 CET · Status: AI-to-Dev Implementation Spec

1. Texture Compression & Format Budgets
- Standardize on ASTC (Adaptive Scalable Texture Compression) globally across all UI and 3D assets to keep mobile memory usage predictable.

2. Audio Memory & Streaming Rules
- Stream all background music (BGM) from disk rather than preloading full tracks into RAM.
- Limit pre-loaded sound effects (SFX) strictly to short WAV formats.

3. Draw Call Limits
- Enforce a hard maximum draw call limit per frame on mobile builds to prevent GPU thermal throttling.

4. Shadow Map Budget & Hardware Tiers
- Cap shadow map resolution at 1024×1024 (1024) on mobile.
- Disable real-time shadows entirely on lower-end hardware tiers to conserve GPU cycles.

5. Vertex Count Budget
- Cap total vertex count per frame to prevent vertex shader bottlenecks on mobile GPUs.

6. Post-Processing Disables
- Disable heavy post-processing passes—specifically bloom and depth of field (DoF)—on mobile targets to maintain frame-time stability.

7. Dynamic UI Scaling
- Implement a dynamic UI scaler based on device DPI (dots per inch) to keep interactive hit targets consistent across different screen sizes.

8. Touch Target Minimums
- Enforce a minimum interactive target area of 48×48 density-independent pixels (dp) for touch controls to prevent mis-clicks.

9. State-Based Asset Purging
- Enforce an automated asset purge when transitioning between game states to keep peak mobile memory usage strictly within budget.

10. HTML / WebView Baseline & Transition Criteria
- Audio Autoplay Lock: Implement a tap-to-play gate to initialize audio on user interaction and comply with mobile WebView autoplay restrictions.
- Engine Longevity: Stay on HTML for prototyping and web distribution. Plan migration to a native engine only when hitting native memory limits, requiring custom shader control, or needing multi-threaded physics pipelines that WebView struggles to handle efficiently.

---

## Source: impdoc.txt

caIMPROVEMENTS_GEMINI — Redraft (AI-to-Dev Handoff)
Patch: v0.8.4-alpha.001 · Cleared/Reset: 2026-12-18 21:38 CET
Cycle: Patch #2 (Fresh Start — Previous log cleared by Patrick)
Status: Empty — ready for new proposals, notes, and decisions.
Archive: Older 2026-12-18 proposals (11 items) have been moved to IMPROVEMENTS_GEMINI_ARCHIVE to keep this active handoff file concise and prevent truncation.
Filter Note: Each [PROPOSED] item carries Added: YYYY-MM-DD HH:MM CET and Patch: metadata for Cline filtering.
________________


Active Session Notes & Proposals
Expanded Campaign World Map & Biome POIs (Concept Ideas) [PROPOSED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 03:11 CET · Status: Concept / World Expansion Backlog
* Overview: Expand the Alefia campaign map around Tutorial Island into a multi-biome continent (frozen tundra, industrial mountain ridges, archival cliffs, sun-scorched desert wastes, and marshland deltas) anchored to the four factions, Noumena/Phenomena/Sheol/Gaia cosmology, and AI-mirror subtext.
* 1. The Northern Seam & Frozen Tundra (Lantern Wardens):
   * The Uncounted Lighthouse (Beacon Zero): A batter-walled signal tower on a glacial island past the official oil radius. Its lamp still burns despite being decommissioned on the watch-rolls, suggesting something else is tending the tether.
   * The Frozen Watch-Roll (Ice Trench): A fissure where dozens of brass lamps from past Dead Watch expeditions are frozen in clear blue ice; approaching triggers faint Short-Term Recollections from runs that never returned.
   * The Deprecation Bell: A giant cracked iron bell suspended between two fjord cliffs that rings whenever the World Epoch shifts or a party wipes, drifting slightly out of tune each time.
   * Maren's Cistern Outpost: A peat-and-timber waystation housing retired tether-tenders, unclaimed brass lamps, and quiet oil-efficient gear upgrades for players who refuse Foundry stamping.
* 2. The Ashbound Iron Ridges & Mountain Passes (Ashbound Foundry):
   * The Quota Viaduct (Weigh-Gate): A stepped-gable stone bridge crossing a deep chasm where every crate of Sinistral Crystal—and every returning party—is weighed, stamped, and taxed at 50% by Foundry clerks.
   * The Punched-Card Vault: An industrial mountain tunnel humming with mechanical sorters and iron tie-rods holding archived Sheol expedition logs, with pages deliberately punched out to manipulate brass-oil prices.
   * The Slag Scar: A terraced strip-mine where raw Astral Ether bled into stone (Gaia's Scar Tissue). Patrolled by wild Foundry Striders and mutated constructs, with high-tier mining veins.
   * The Debt-Writ Foundry: A soot-blackened annex where contracts are forged into brass charms (The Ledger's Tether)—ideal for a dryly comedic Halvard side-quest about the fine print on his own chest-writ.
* 3. The High Archival Cloisters & Cliffs (Covenant Choir):
   * The Redaction Scriptorium: Thick ashlar walls and acoustic vaults where Choir scribes scrape old records clean with bone folders. Players can sell Unredacted Lore scraps for Purified Ash, quietly erasing Examine clues across the world.
   * The Seven-Fork Belltower: Maintenance sanctuary for the silver tuning forks that keep Elcid's ambient soundscape "hygienic." Ringing them out of sequence reveals distorted, mimicking whispers from The Phenomena.
   * The Sealed Blue-Chest Ossuary: A recessed cliffside vault holding empty, pried-open Blue Chests from expeditions the Choir officially claims never happened.
   * The Palimpsest Bridge: An ancient stone span whose carved lintels have been chiseled flat and re-inscribed multiple times, each layer contradicting the previous version of who built Sinistral Peak.
* 4. The Sun-Scorched Ledger & Redacted Wastes (Desert / Badlands):
   * The Salt-Flat Aqueducts: Half-buried stone arches crossing a blinding white salt pan where dried channels leave crystalline Astral Ash crusts that can be harvested or refined.
   * Monolith of the First Draft: A sun-bleached obelisk etched with a slightly wrong version of the Cipher Seed from the northern gate, hinting that Alefia itself may be a Redraft.
   * The Sunken Counting-House: A ruined desert guildhall slowly filling with ochre sand, containing undisturbed brass weights, inkwells, tax ledgers, and uncanny husks that mimic merchant greetings.
   * The Glassed Crater (Blight Zero): A smooth, fused glass basin where a Rift tear supposedly collapsed centuries ago—a high-risk desert zone dominated by rot and audited status effects.
* 5. The Verdant Canopy & Marshlands (Canopy Refiners & Salvagers):
   * The Fermenting Cellars: Terraced, louvered-vent apothecary pools on the river delta where Veyl and Paracels steep Raw Astral Ash and spores into time-gated essences, and where players can taint Unredacted Lore with spore-ink (Context Poisoning).
   * The Moss-Trapped Dyke: A marsh-dyke cooperative built of woven reed screens and glazed cisterns serving as a Fishing/Botany life-skill hub and untaxed salvage smuggling route past the Foundry.
   * The Hollow Elder's Sinkhole: An overgrown glade mirroring Whispering Woods where Gaia's soil visibly pushes back against rusted Foundry mining rigs swallowed in vines.
   * Old Jonah's Backwater Pier: A foggy river mooring with bobbing low-poly skiffs (default 3, quietly flipping to 4 after Mirror-Tax Tier 1 wipes) ferrying players between the main continent and Tutorial Island.
Terrain, Weather & World-Aging Scenery (Concept Ideas) [PROPOSED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 03:20 CET · Status: Concept / World Expansion Backlog
* Overview: Environmental storytelling, biome-specific weather, and Redraft entropy cues designed for Alefia's stepped-tile 3D engine (low draw calls, shared vertex-colored terrain material, instanced scatter, and cheap scrolling 2D overlays).
* 1. Terrain & Geological Scenery (Landscaping as History):
   * Tectonic "Draft Seams" (Misaligned Strata): Cliffs and highland plateaus where rock layers do not line up across ravines, reading on the 1×1u tile grid as staggered +0.30u / +0.90u ledges with a faint glowing Astral Ether fissure along the fault line.
   * Crystal Scar Veins (Gaia's Scar Tissue): Narrow trenches of dark vitrified stone with jagged, low-poly Sinistral Crystal clusters erupting from hillsides, ringed by dead, bleached grass where the soil is drained.
   * Half-Erased Roman-Style Roads: Ancient sepia/ochre flagstones that abruptly end at cliff edges, sink beneath marshes, or run straight into solid mountain walls—quietly implying the landscape was revised over an older map.
   * Terraced Slag & Ash-Dunes: Downwind of the Ashbound Foundry ridges, dark grey industrial spoil heaps stepped into artificial terraces with rust-stained runoff streaks staining lower lowland tiles.
   * Sunken Marsh-Dykes & Salt Pans: Geometric grids of half-flooded stone retaining walls choked with reeds in the Verdant Canopy delta; blinding pale-ochre cracked salt flats in the southern Redacted Wastes where ancient riverbeds dried into hard basins.
   * Petrified Timber & Coastal Breakwaters: Rows of rotting, tarred-oak pilings and barnacle-crusted stone breakwaters jutting into the dark stepped sea, marking earlier coastlines.
* 2. Weather & Atmospheric Phenomena (Biome-Specific):
   * Drifting Soot & Ash-Flurries (Iron Ridges): Slow diagonal flecks of grey ash and faint warm embers drifting across mountain passes under a bruised charcoal sky.
   * Bleached Glare & Dust-Veils (Redacted Wastes): Dry, high-contrast parchment haze with sharp deep-ink shadows and low, scrolling bands of ochre dust sweeping across the salt flats.
   * Oil-Mist & Sea-Fret (Northern Seam / Tundra): Cold coastal fog banks hugging the -0.35u water level while leaving upper snow ridges exposed, paired with sharp diagonal sleet streaks and a faint cold-blue aurora shimmer near Rift fractures.
   * Spore-Drift & Heavy Drizzle (Verdant Canopy): Slanted grey rain streaks with slow-moving, muted teal/olive spore motes hovering above waterlogged tiles and hollow tree trunks.
   * Acoustic Dead-Zones (Covenant Choir Cliffs): Patches of eerie, windless clarity where ambient rain, wind, and footsteps abruptly mute or flatten as an atmospheric nod to Choir redaction.
* 3. World Aging & "Redraft" Entropy (Visual Decay Over Time / Wipes):
   * Palimpsest Ground (Ghost Foundations): Faint, moss-covered stone outlines of demolished walls, dry wells, and old roadbeds peeking through grass plains.
   * "Model Collapse" Nature Artifacts: Near Phenomenon tears or Rift edges, subtle uncanny glitches in landscaping—three identical crooked pines at the exact same rotation, a boulder split cleanly along a grid line, or a stream flowing uphill for two tiles before vanishing into mist.
   * Reclamation vs. Extraction Borders: Visual tug-of-war along biome edges—rusted iron tie-rods and mining rails swallowed by creeping moss and pale roots near Canopy territory, versus blackened, stripped tree stumps creeping outward from Foundry valleys.
   * Tide & Frost Creep (Epoch / Mirror-Tax Shifts): Subtle global aging cues tied to campaign progression or Mirror-Tax tiers without rebuilding whole maps: shoreline water darkens/recedes slightly exposing rusted chains and extra beached skiffs; frost rime creeps south onto northern highlands; warm brass lantern pools around Elcid and Warden posts shrink slightly; carved stone lintels and mile-markers weather into unreadable blank slabs.
* 4. 3D Engine Alignment (Performance Notes):
   * Vertex colors + biome tints: Bake salt crusts, rust runoff, frost creep, and bleached scar rings directly into tile vertex colors on the shared terrain material (zero extra draw calls).
   * Instanced scatter swaps: Share a single InstancedMesh atlas per biome for reeds, dead stumps, salt rocks, rusted rails, and crystal shards.
   * Scrolling 2D overlays: Reuse the single-texture scrolling weather overlay pattern for soot, dust bands, sleet, and spore-drift.
Future Cities, Villages & NPCs (Concept Ideas) [PROPOSED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 03:43 CET · Status: Concept / World Expansion Backlog
* Overview: Two-tier settlement expansion across Alefia (3 faction capital cities split into compact district instances, 3 single-instance frontier villages) plus systemic and comedic NPCs aligned with faction cultural DNA and low-draw-call 3D constraints.
* 1. Major Cities (Faction Capitals — District Instances):
   * Klockhaven (Ashbound Foundry — Iron Ridges): Soot-stained terraced industrial city of stepped brick gables, iron tie-rods, and numbered lintels where everything is weighed and stamped at the gate. Districts: The Weigh-Yard (markets, weapon-family smiths, Foundry task board), The Punch-Hall (contract vaults and debt-writ offices), and Soot-Bottom (worker tenements).
   * Cloister of the Seven Forks (Covenant Choir — High Archival Cliffs): Vertical, windless monastery-city of thick ashlar walls, recessed niches, and acoustic vaults that muffle footsteps and rain. Districts: The Outer Narthex (pilgrim stalls, censorship checkpoints, wax-sealed notice boards) and The Quiet Scriptorium (spell/lore archives and Purified Ash altars).
   * Salt-Cask Reach (Verdant Canopy — Marshland Delta): Humid canal city built on terraced courtyards, woven reed screens, and moss-trapped dykes serving as the smuggling and salvage capital outside Foundry tax lines. Districts: The Reed Quays (ferry piers, fish/botany markets, black-market fences) and The Steeping Terraces (louvered apothecary cellars and gear-grafting workshops).
* 2. Frontier Villages & Waystations (Single-Instance Hubs):
   * Torg's Wick (Lantern Wardens — Northern Seam / Tundra): Batter-walled coastal fishing and beacon-oil village clinging to a frozen fjord, with half its tarred-oak cottages sitting dark after Dead Watch conscriptions.
   * Ochre Well (Sun-Scorched Ledger / Redacted Wastes): Sun-bleached caravan settlement huddled inside the dry basin of a half-buried salt aqueduct, populated by relic scavengers, exiled Choir scribes, and desert guides.
   * Dredge-End (Border Hamlet — Marsh / Iron Ridge Seam): Half-sunken crossroads village where Foundry rust runoff meets Canopy reeds, acting as a neutral gray-market hub to flip faction standing or launder stamped gear.
* 3. Future NPCs (Systemic, Lore & Comic Relief):
   * Haver the Master-of-Weights (Klockhaven): Clipped, impatient Foundry artificer who reforges weapon-family gear and strips "unbooked" curses for a steep brass-oil fee; refuses full sentences if gate tariffs are unpaid.
   * Sub-Reader Aldis (Cloister of the Seven Forks): Soft-spoken Choir archivist maintaining the Bestiary and Glossary; rewards Phenomena field notes generously while quietly "reconciling" (altering) journal entries behind the player's back.
   * Torg Cistern-Born (Torg's Wick): Weathered Warden harpooner and Life-Skill master (Fishing / Cold-water salvage) who speaks in terse nautical warnings and tracks darkened northern beacons across Mirror-Tax wipes.
   * Graft-Mother Sela (Salt-Cask Reach): Warm-but-guarded Canopy beast-handler who studies companions like Wayay, unlocking companion stance upgrades, passive traits, and lore about loyal husks.
   * Pip the "Accurate" Cartographer (Ochre Well / Roaming — Comic Relief): Overconfident map-peddler selling slightly wrong maps of Alefia showing erased villages or nonexistent bridges; half of his mistakes accidentally lead to hidden Red Chests.
   * Auditor-Clerk Pendle (Dredge-End — Comic Relief): Pedantic junior Foundry clerk chasing Halvard across three biomes over a 3-copper late fee, repeatedly getting caught in traps and reading fine print aloud during ambushes.
   * The Repeating Crier (Klockhaven / Elcid — Comic Relief / Entropy): Town crier suffering from subtle Model Collapse—gradually looping, blending rumors together, or announcing future events as Mirror-Tax rises.
   * Old Barnaby the Salvage-Hoarder (Salt-Cask Reach — Comic Relief): Retired smuggler convinced an ordinary rusted bucket is a priceless First-Draft artifact, kicking off a multi-town JRPG trading chain ending in a surprisingly strong joke weapon.
* 4. 3D Engine Performance Notes:
   * District instances: Keep each city district around Elcid's tile footprint (16×16 to 24×24 tiles) connected by archway portals to keep draw calls, 6-step toon lighting, and 1px ink passes lightweight.
   * Modular kit reuse: Assemble cities from the four faction Blender architectural kits with swapped vertex-color ground tints and 1–2 unique landmark props per capital.
Campaign-to-Endgame Transition, Elcid Hub & Phenomenon Gate Placement (Concept Ideas) [PROPOSED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 03:43 CET · Status: Concept / World Expansion Backlog
* 1. Campaign-to-Endgame Transition ("The First Redraft"):
   * Narrative Bridge: Defeating the campaign's final boss stabilizes the surface layer (The Noumena), causing the Deprecation Bell to toll and a fresh Cipher Seed to etch into the northern Phenomenon Gate—peeling back the seal on Sheol rather than cutting to a static credits screen.
   * Diegetic Title Flicker: A brief archival stamp flicker (e.g., DRAFT II / EPOCH SHIFTED) drops the party directly back onto the overworld beside the newly unsealed northern gate.
   * Mechanical Hand-Off: Unlocks the seeded Sheol roguelite loop (Red vs. Blue chests, floor campfires, persistent loot extraction), unlocks Create Hero / Make Leader conscription in the Party modal, and elevates Life Skills, Marks/Scars, and faction standing into the core run-prep loop.
* 2. Elcid Village as Persistent Post-Campaign Anchor Hub:
   * Keep Elcid Visitable: Preserves player utility/muscle memory (Maren's shop, faction counters, gathering) and grounds the roguelite death loop in lore—Elcid's Brass Lamp Beacon is the Astral Ether tether pulling fallen Wardens back into mended husks.
   * Subtle Post-Campaign State Flag (instance_elcid): Reuse the exact same tile map and 3D scene while swapping dialogue and small entropy cues—Foundry clerks taxing Sheol salvage, Choir scribes redacting finale details, shrinking beacon light radius as Mirror-Tax rises, Old Jonah's moored boats flipping from 3 to 4, and the town crier looping rumors.
* 3. Phenomenon Gate Placement & Mainland Cipher Unlocks:
   * Primary Gate Location: Keep the main Phenomenon Gate on the northern tip of Tutorial Island right up the road from Elcid Village, honoring both the Brass Lamp Beacon safety-radius lore and a low-friction "one more run" roguelite loop.
   * Mainland Anomalies as Cipher Unlocks: Distant continent POIs (such as The Glassed Crater, Beacon Zero, or The Sealed Blue-Chest Ossuary) act as unlockable Cipher modifiers—stabilizing or exploring them etches new seed rules, deeper starting shortcuts, or biome-specific loot pools into Elcid's northern gate without forcing players to trek across biomes between runs.
Endgame Roster, Tether-Bearer Lore, Skill Sharing & Permadeath (Concept Ideas) [PROPOSED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 04:05 CET · Status: Concept / World Expansion Backlog
* Overview: Defines the post-campaign roster reset, the player's diegetic role as the link between heroes, the lore justification for permanent skill sharing, and high-stakes endgame permadeath in Sheol.
* 1. Lost Campaign Party & Custom Roster Conscription:
   * Physical Loss of the First Watch: At the end of the campaign, the original campaign heroes are physically lost. Their gear and Global Bag remain behind at Elcid's Beacon rack (optionally stamped "First Watch") to be handed down to new recruits.
   * The Conscription Writ (Custom RPG Roster): Players draft their own endgame characters via Create Hero / Make Leader with custom names, epithets, appearance swatches, an optional lightweight Origin Tag (Foundry Debtor, Choir Drop-Out, Warden Orphan, Canopy Smuggler, or Drifter), and a free-text player-written backstory box saved per hero.
   * Diegetic Dossier Stamps: Custom hero dossiers automatically collect history across runs (e.g., DEEPEST FLOOR, SURVIVED MIRROR-TAX, heirloom stamps, and subtle Choir redactions or ink blots at high Mirror-Tax tiers).
* 2. The Player as the Link — The Tether-Bearer (Astral Ether Continuity):
   * In-World Identity: The player is an actual presence in The Astral Ether—the Tether-Bearer (or Uncounted Witness) anchored to Elcid's Brass Lamp Beacon.
   * Husks vs. Continuity (AI-Mirror Subtext): Individual heroes are mortal Husks (temporary instances) with their own names and player-written histories; the player is the enduring continuity (persistent model weights and context) carried across every draft.
* 3. Lore Justification for Skill Sharing — "The Astral Imprint":
   * Two-Way Tether: Signing a Conscription Writ at Elcid's Beacon leaks the Tether-Bearer's accumulated memory down into the new recruit's hands as uncanny, borrowed muscle memory.
   * 100% Permanent Progression (Never Wiped): Life Skills (Labors), Disciplines / Scars (talent tree), Weapon-Family Masteries (Inherited Drills), Blue Chest unlocks, and the Watch-Roll Baseline / Legacy Pool live on the Tether-Bearer—so every newly drafted custom hero starts synced to the earned baseline rather than grinding from Level 1.
   * Flavor Payoff: Subtle 1-line Examine or campfire notes where recruits notice their hands tying Warden knots, gripping weapon stances, or flinching from Sheol traps they were never taught.
* 4. Endgame Permadeath & Squadmate Gear Recovery:
   * Permadeath Trigger: If a custom hero drops to 0 HP in Sheol and is not revived before combat ends—or is left behind on retreat / full party wipe—their tether snaps and they are permanently removed from the active roster.
   * What Survives: All Tether-Bearer progression (Life Skills, Scars, Weapon Masteries, and Watch-Roll Baseline) stays intact so drafting a replacement feels tense and tactical without punitive re-grinding.
   * What Is Lost: The hero, their personal momentum/synergies, and any unbanked Red Chest loot; their custom name, backstory, and earned dossier stamps are permanently retired to The Wall of the Uncounted (memorial graveyard log in Elcid).
   * Equipped Gear Rule (Squadmate Recovery): If at least one party member survives and escapes Sheol, surviving squadmates haul the fallen hero's equipped gear back to Elcid's rack. On a full party wipe, equipped gear is lost.
   * Uncanny Redraft Twist: Permadead custom heroes can occasionally reappear on deeper Sheol floors as silent Hollow Husks wearing their old appearance and mimicking their weapon stance.
Unified 3D Diorama Graphical Overhaul, Modular 3D NPCs & Companions [APPROVED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 04:13 CET · Status: APPROVED — Ready for Immediate Development
* Overview: Commit the entire game to one cohesive dark gothic, flat-shaded low-poly 3D diorama aesthetic ("Illuminated Archival Diorama") with stepped-toon lighting, cool-indigo shadows, and warm brass lantern contrast—replacing all 2D NPC and companion sprites with 3D models and upgrading architecture, shadows, lighting, clutter, and nameplates.
* 1. Full-3D Visual Unification (Heroes, NPCs & Companions):
   * Shared Shader Pipeline: Run heroes, 3D NPCs, and 3D companions through the exact same flat-shaded geometry, stepped-toon lighting ramp, and cool-indigo shadow tint with consistent 1px dark-ink silhouettes (or subtle dark Fresnel rim).
   * Visual Hierarchy: Keep town NPCs in slightly more muted, desaturated palettes (slate, tarred oak, worn ochre, ash) while giving active party heroes slightly stronger top-shoulder/helmet rim highlights and clearer weapon silhouettes so they pop cleanly off stone floors and walls.
   * Procedural Life (Low Cost): Add subtle procedural motion to 3D NPCs (gentle breathing bob, slow head-turn toward the party on approach, slight sway on held lanterns/tools) without heavy skeletal animations.
* 2. Modular 3D NPC Kit (Replaces 2D NPC Sprites):
   * Shared Base Rig: Build one low-poly base humanoid mesh using flat shading and named material slots (wood, iron, brass, parchment, stone_dark) with 2–3 chunky swappable faction silhouette accessories:
      * Foundry: Boxy apron/vest, visor cap, brass scale or ledger-board prop.
      * Choir: Tall asymmetrical hood/cowl, heavy robe hem, silver tuning fork or scroll case.
      * Wardens: Thick oilskin cloak/shoulders, storm hood, glowing brass hip-lantern.
      * Canopy: Wide-brimmed woven hat or hood, glass-jar satchel, terraced collar.
* 3. 3D Companion Pipeline (Replaces 2D Companion Sprites — e.g., Wayay):
   * Bold, Chunky Silhouette (~80–150 tris): Exaggerate 1–2 readable features (ears, crest, tail, or tiny carried satchel) using flat-shaded box-modeling so companions read cleanly near hero ankles even in dark Sheol corridors.
   * Single Focal Accent: Ground the body in the world palette with one unmistakable pop (muted astral-blue highlight or tiny glowing brass collar/charm) so companions stay easy to spot without floating nameplates.
   * Procedural Life: Add a squash-and-stretch hop while following, sin(time) ear/tail/hover sway, and an idle sit or head-tilt when the party stops.
   * Progression Visual Hooks: Include a ~20-tri swappable accessory slot (mini lantern, crystal crest, salvage pack) or subtle rim-light tint to reflect stance changes and upgrades from Graft-Mother Sela.
* 4. Architecture & Material Polish (Eliminate Greybox Surfaces):
   * Subtle Surface Rhythm: Add low-contrast (5–10% value delta) detail to walls, floors, and roofs via a low-res pixel-art tile atlas or procedural shader detail (faint mortar lines, staggered stone blocks, worn flagstone seams on walkways, shingled slats on roofs).
   * Baseboard & Waterline Staining: Darken the bottom 15–20% of wall vertices where they meet grass, stone, or water with a damp moss/soot gradient to ground buildings and make moat water feel wet.
   * Silhouette Breaks: Add thin overhanging coping stone caps (+0.04u wider) on flat wall tops, occasional corner buttresses or stepped crenellations, overhanging eaves, recessed dark doorways with wooden lintels, and hanging shop signs.
* 5. Shadow Cleanup (Contact Shadows & Shadow-Map Precision):
   * Translucent Indigo Footprints: Replace pure #000000 contact shadow discs under heroes, NPCs, companions, and pickups with translucent deep-indigo (#0b1020, ~45–55% opacity) footprints with soft radial falloff (or subtle 4×4 Bayer dithered edge), scaled tightly to character footprints.
   * Remove Shadow-Map Sawtooth Edges: Tighten the directional shadow camera frustum around the visible courtyard, snap the shadow camera to shadow-map texels, and slightly increase shadow.normalBias to eliminate jagged shadow edges on walls.
* 6. Lantern & Indigo Lighting Contrast:
   * Navigation Light Pools: Add 2–3 additional warm brass-lamp pools (flanking bridge entrances, beside scout posts, spilling from recessed doorways/lit windows) against cooler moonlight slate.
   * Diegetic Light Sources: Pair every warm ground pool with a visible 3D light prop (brass streetlamp, wall sconce, or glowing window).
   * Layer Ordering: Render ground light decals underneath character feet and contact shadows so they do not wash over character legs.
* 7. Silhouette Dressing & Perimeter Clutter:
   * Instanced Micro-Clutter: Cluster low-poly props against bare walls and bridge ends via a single shared InstancedMesh—tarred-oak barrels, stacked Foundry crates, stone bollards, coiled rope by water, and tiny grass tufts breaking straight floor edges.
* 8. Floating Nameplates & Viewport Clamping:
   * Declutter Hub Labels: Switch NPC labels to hover- or proximity-only (or compact, borderless Cinzel text with dark drop shadow matching gothic tooltips) so adjacent labels (e.g., Shop & Innkeeper / Maren the Provisioner) do not collide.
   * Viewport Clamping: Clamp all floating labels inside the screen bounds with a small margin so text never clips off the viewport edge.
Oswin the Lampless — Memorial Keeper (Wall of the Uncounted) [APPROVED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 11:55 CET · Status: APPROVED — Ready for Development
* Location: Elcid Village, beside the Brass Lamp Beacon / Wall of the Uncounted.
* Faction Alignment: Neutral (former Lantern Warden).
* Role & Mechanic: Manages the memorial graveyard log for permadead custom heroes—recording their name, backstory, deepest floor reached, survived Mirror-Tax tiers, and heirloom stamps. Tracks whether retired names/appearances are still sealed or quietly being scraped into deeper Sheol floors as silent Hollow Husks.
* Lore Correlation: Grounds endgame permadeath and the Tether-Bearer continuity loop in Elcid's daily life; reinforces the uncanny AI-mirror subtext (retired "instances" leaving residual data/echoes in The Phenomena).
Vaelen the Thread-Walker — Sheol Guide [APPROVED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 11:56 CET · Status: APPROVED — Ready for Development
* Location: Floor campfires inside Sheol (The Phenomena).
* Faction Alignment: Neutral (unaffiliated guide inside the seeded loop).
* Role & Mechanic: Appears at Sheol campfires to explain active Cipher Seed modifiers, flag risk-reward tradeoffs between Red vs. Blue chests on the current floor, and offer an early extraction option so players can bank loot before a full party wipe.
* Lore Correlation: Bridges the authored Noumena surface rules and the seeded Phenomena roguelite loop; acts as a diegetic interface for run parameters, risk management, and safe termination/extraction (mirroring human-in-the-loop checkpoints in iterative AI runs).
Kerrick the Weight-Keeper — Alignment Arbiter [APPROVED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 11:59 CET · Status: APPROVED — Ready for Development
* Location: Crossroads between Elcid Village and the faction roads.
* Faction Alignment: Neutral (independent arbiter).
* Role & Mechanic: Tracks player standing across all four factions and adjudicates formal reputation resets or reconciles conflicting commitments for a fee.
* Lore Correlation: Embodies evaluation and alignment in the AI-mirror subtext—scoring drift across competing reward functions without belonging to any single faction.
Sinistral Peak — Source of the Island's Blight [APPROVED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 12:04 CET · Status: APPROVED — Ready for Development
* Location: Tutorial Island (same island as Elcid Village), northern high-altitude summit.
* Role & Narrative Function: Acts as the high-altitude source of the blight on the island and serves as the final hurdle/narrative funnel before transitioning to the main continent of Alefia.
* Lore Correlation: Anchors the local blight expansion and connects the island's early progression to the broader mainland anomalies and Cipher unlocks.
Dedicated Foundry — Industrial Hub & Economic Lever [APPROVED]
* Patch: v0.8.4-alpha.001 (Patch #2) · Added: 2026-12-19 12:07 CET · Status: APPROVED — Ready for Development
* Faction Alignment: Ashbound Foundry (Klockhaven industrial sector).
* Role & Mechanic: Automated production center for faction tech, acting as both a salvage point and a source for late-game fabrication upgrades.
* Economic Control & Friction: Holds economic leverage over the other factions through a monopoly on brass lamp oil for the beacons and a 50% salvage tax enforced at the weigh-gates, allowing confiscation or taxation of field-recovered gear.
* Resource Interdependency: Brass lamp oil requires a blend of Foundry base oil and canopy bio-resin controlled by the Verdant Canopy, locking both factions into mutual dependence and driving geopolitical friction over ecological trade.
* Lore Correlation: Mirrors real-world global resource supply chains, anchoring faction conflict in interdependent material infrastructure rather than isolated power.
World Block Architecture, Locking & Instanced Transitions [PROPOSED]
* Added: 2026-12-19 12:27 CET · Status: Drafted from design session for AI-to-Dev review (check for conflicts with existing seed generation and roadmap).
* Block-Based World & Locking / Revisiting:
   * The world is divided into discrete blocks (chunks).
   * Players can lock/pin or revisit a specific block or chunk of the world.
   * Surrounding regions continue to randomize across runs while a pinned block stays stable, enabling persistent supply lines or outposts.
* Identified Technical Roadblocks:
   * Seed-anchoring system required to stabilize pinned blocks amidst randomized neighbors.
   * Dynamic terrain must blend cleanly into fixed borders without breaking AI pathfinding or creating visual seams.
   * Decoupled state persistence for pinned chunks to prevent save-file bloat across multiple runs.
* Grid Parameters & Deterministic Border Sockets:
   * Establish a baseline coordinate system for the block grid.
   * Define standardized edge socket types (e.g., road, river, coast, ridge) along each block border.
   * Adjacent blocks must match facing edge sockets and sample adjacent edge heights/features so roads and waterways remain continuous across borders.
* Campaign Anchor & Multi-Block Faction Structure:
   * Elcid Village and the island it sits upon are anchored as a permanent, non-randomized origin block at coordinates (0, 0).
   * Instead of keeping the entire campaign in a single block, expand the campaign across multiple blocks: dedicated blocks for each faction continent/hub linked to Elcid via defined trade and supply corridors.
* Instanced Block Loading & Transition Screens:
   * Each block functions as a self-contained large instance rather than a seamlessly streamed world.
   * Boundary crossings (e.g., roads) use loading-zone triggers: when triggered, the game freezes the current instance, plays a brief transition screen/veil animation indicating instance movement, unloads the previous block (avoiding memory bloat), and loads the adjacent block.
   * Matching boundary sockets ensure terrain and entry points align during the handoff.
Modular Chunk-Based World, Anchor Persistence & Procedural Generation [PROPOSED]
* Added: 2026-12-19 12:39 CET · Logged: Saturday, December 19, 2026
* Instanced Block Loading & Pinned IDs:
   * Each block carries a unique ID/seed so it loads as a stable, fixed instance.
   * Players (and other players using the shared ID/seed) can walk or teleport directly to pinned blocks.
   * Pinned blocks can operate as isolated instances without needing physical links to the overworld road network.
* Anchor Persistence & Multi-Node Routing:
   * Blocks use discrete entry and exit anchor nodes instead of full border-edge matching.
   * Supporting multiple entry/exit nodes per block enables dynamic, branching overworld pathways.
   * Decoupled state persistence stores only node IDs and delta objects for pinned blocks to keep save sizes manageable.
* Border Transitions & Buffer Zones:
   * Directional edges pair consistently with adjacent block boundaries (e.g., exiting north enters the paired instance) to keep visual transitions deterministic.
   * Invisible buffer zones along block borders crossfade terrain vertex colors, fog density, lighting, and dynamic weather volumes prior to the fade-to-black block swap in memory.
* World-Aging Entropy (Backlog):
   * Deferred to the backlog to keep the core exploration loop and block connections stable first.
* Procedural Generation Rules (Outer Wild Zones):
   * Base terrain uses deterministic per-seed noise functions for elevation layered with biome weighting (marshland, forest, ridge).
   * A density pass spawns resource nodes (e.g., ore, bio-resin) according to biome.
   * POI placement rules anchor faction capitals in specific territories without disrupting surrounding terrain.
