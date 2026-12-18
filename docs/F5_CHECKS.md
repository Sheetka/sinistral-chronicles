# F5 Checks — one short list per build, newest first

Open `index.html` in the browser and press **F5**. Tick the lines.

## v0.8.14-alpha.003 — The Carved Word (the bundled gothic lettering)
**World · Top bar**
- Everything with a carved-inscription heading now uses the bundled gothic face — the nav buttons (Tutorial Island · Bag · Party · Monsters · Disciplines · Map · Marks · Dev) read in spaced gothic capitals, no font install needed.
- The "Sinistral Chronicles" brand title and every hover tooltip now use the same bundled face (before this build they only did if you happened to have the font installed).
- The area title card that fades in when you change area (name + small region line) is in the gothic face.
- The world picture and its labels on the map are unchanged.
**Battle**
- The turn pill, round badge, the enemy info name and the victory / defeat card headings are in the gothic face.
- Everything else in battle (HP numbers, damage numbers, nameplates drawn on the canvas) should look unchanged.
**Modals**
- Modal titles ("Dev Tools", "Party", …), hero names in the Party list, the campfire speaker name and the discipline tabs (Blade / Ember / Ward) are in the gothic face.
- Body text, descriptions, numbers and the little key chips keep the normal sans face — if any paragraph looks gothic, say so.
- Note: the face's lowercase letters are **small capitals**, so a name like "Kael" reads as **K**AEL — that is the font's own design, not a bug.
**Top bar**
- The version tag reads `v0.8.14-alpha.003`.
- The Dev Tools → **Save Now / Copy Save Code / Import Code** tooltips are unchanged (boxless gothic text).


## v0.8.14-alpha.002 — Gothic Inscriptions (tooltip hotfix: gothic font, no square box)
**Top bar**
- Hover Bag / Party / Monsters / Disciplines / Map / Marks / Dev → the tooltip is now in the gothic serif (the same face as the "Sinistral Chronicles" title), small spaced capitals, parchment gold with a dark ink shadow.
- The grey/white browser box behind the tooltip is gone — the words sit straight on the screen with no frame at all.
- The tooltip appears just under the button and stays inside the window (it flips above near the bottom edge, slides inward at the left/right edges).
- Move the mouse away or click → it disappears at once; no native browser tooltip shows anywhere any more.
- The "…" gathering pill and the run HUD Escape button use the same gothic tooltip.
**Modals**
- Party modal → hover the ★ Leader badge and ★ Make Leader → same gothic tooltip, no box.
- Monsters modal → Active Companion → hover the three stance buttons → same gothic tooltip (the stance description in spaced capitals).
- Endgame creator swatches and the shop's greyed **Buy** button ("Not enough gold") → same gothic tooltip.
**World · Battle**
- Should look unchanged (the brand title in the top bar looks exactly the same as before).
- The version tag in the top bar reads `v0.8.14-alpha.002`.

## v0.8.14-alpha.001 — Grounded Stone (overworld polish pass 1: water, bridges, haze, grade, camera)
**World**
- Walk the whole starting island → the sea is no longer flat blue squares: it gets darker away from the shore, with small stepped ripples sliding across it and a thin light foam line where the water touches the land.
- The open sea beyond the island's edge is now one smooth stepped sheet running to the horizon (no seams, no gaps, no dark void).
- Every stone bridge span (the east causeway out of the tall grass and the crossings on the south land) is now a carved stone slab bridge with a low rail — you can see it sitting on the water.
- Shadows are cooler and a touch bluer (the whole overworld reads cooler and calmer; the battle screen is unchanged).
- Far away land and water fade into a soft blue-grey haze — the distance now steps back in a few soft bands instead of a hard cut, and it lifts slightly with height.
- The picture has a faint cool-shadow / warm-highlight grade over it — dark areas lean blue, the brightest bits lean parchment; no visible film grain.
- Walk around for a few seconds and stop → the ground and tree edges no longer shimmer / crawl while the camera settles; the image sits still.
- Walk onto each landmark → it still opens its area exactly as before (unchanged: Elcid Village castle, Whispering Woods grove, Sinistral Peak mouth, the Phenomenon Gate ring).
- Walk into tall grass / onto a road → the same tiles trigger the same things as before; the camera is the same lens (nothing zoomed or turned).
**Style sheet**
- Open `docs/samples/e69-world-polish.html` → the before / after bands at 1× and ×3 (water, apron, bridges, haze bands, grade, camera snap).
**Battle · Modals · Top bar**
- Battle should look unchanged (the battle lighting keeps its own rig; smoke tests pass).
- Modals should look unchanged.
- The version tag in the top bar reads `v0.8.14-alpha.001`.

## v0.8.13-alpha.001 — Halls and Hollows (landmark models + the floating landmark icon)
**World**
- Elcid Village on the overworld map is now a small walled castle — wall with battlements, two towers with pointed roofs and lit windows, a gatehouse with a wooden door (it used to be the flat PNG gate picture).
- Whispering Woods is now a special grove — one big elder tree in cooler teal-green with a dark hollow at its base and small blue motes floating around it, flanked by two younger trees; it reads clearly different from the ordinary trees around it.
- Sinistral Peak is now a real dungeon mouth — a rocky crag with a dark opening, a stone arch, three steps down and two glowing braziers.
- The Phenomenon Gate up north is now the broken stone ring with the cold blue glow plate inside it (before it was only a cold pool of light).
- A small copy of the old landmark picture floats above each of the three name plates, always visible, gently bobbing up and down — the name plate stays underneath it.
- Walk onto each landmark → it still opens its area exactly as before.
**Style sheet**
- Open `docs/samples/e35-world-style-sample.html` → band 7 shows the four models at 1× and at ×3.
**Battle · Modals · Top bar**
- Should look unchanged; the version tag reads `v0.8.13-alpha.001`.

## v0.8.12-alpha.001 — Straight Horizon (front-on battle lens + far edge)
**Battle**
- Start any battle → the far edge of the arena is one dead-straight horizontal line across the frame (it used to tilt down to the right).
- Behind that line: a hazy green strip of distant ground stepping darker toward the back, then the arena picture's top slice (sky · trees · cavern roof) filling the rest of the frame to the top edge — nothing black above it.
- Heroes stand as a level row low in the frame, foes as a level row above them, both inside the middle of the screen (clear of the hero cards on the left and the log on the right).
- Tap an enemy / a hero card → the same unit is picked as before (hit-test unchanged).
- Nothing flickers or pops between frames; the picture stays crisp pixel art, no blur.
**Style sheet**
- Open `docs/samples/e35-straight-horizon.html` → before / after lens, the far edge at 4×, the three arena pictures on the wall, the numbers. This is the sign-off page for the look (D89).
**World · Modals · Top bar**
- Should look unchanged: the world screen, instanced areas, all modals and the top bar (version tag reads `v0.8.12-alpha.001`).

## v0.8.11-alpha.001 — Wider Shores (island 36 × 28)
**World**
- Walk south from the cliff path just below the Elcid road → new 2-wide stone bridge → whole southern landmass (woods west · tall grass centre · highland plateau south-east · rock ridge at the south coast).
- From the old tall-grass field, walk east over the stone causeway → east coast strip, road runs down it into the south land's road.
- Wild battles trigger on the new tall grass / woods / highland tiles.
**Modals**
- `M` → map modal shows the bigger island (432 × 336 canvas, scaled to fit).
**Battle · Top bar**
- Unchanged — version tag reads `v0.8.11-alpha.001`.
- Should look unchanged: the old 28 × 16 island (spawn, 3 gates, portals, rift, roads, labels).

## v0.8.10-alpha.001 — One View
**Top bar**
- No `View: Standard / Compact` button.
**Modals**
- Dev Tools → Graphics → Game size (normal / small) still works.
- Should look unchanged: everything else; old saves load (a legacy Compact setting heals to Standard).

## v0.8.9-alpha.001 — Open Sea
**World**
- Walk off any map edge → open sea to the horizon, never black.
- World looks a bit wider (camera pulled back 20 → 26) and crisp (renders at full screen width).
**Battle**
- Hit / cast / UI sounds play from the `.ogg` files (no synth fallback needed).
- Should look unchanged: battle picture, modals, the island itself.

## v0.8.8-alpha.001 — First Growth (3D world screen)
**World**
- Overworld and instances draw in 3D: trees on woods tiles, boulders on the highlands, pillars on Sinistral Peak.
- Tap ring, name plates, toasts, dialogue and the battle transition still draw on top.
- Should look unchanged: battle, modals, top bar.

## Earlier builds — one line each (v0.8.7 → v0.1.0, newest first)
- **v0.8.7 Canonical Clock (E68)** — reload after being away: the offline payout pays once at boot, a second reload pays nothing, a clock set back pays 0 and never wipes the save.
- **v0.8.6 Bleak Grammar (E54)** — `K` modal has **Labors | Scars** tabs; names read Disciplines · Labors · Scars · Marks; Tier-5 Scars cost 6 Marks.
- **v0.8.5 Read the Tell (E53)** — enemies show an amber `NEXT · <skill>` tell; the Hollow Sovereign cycles 3 postures; Stagger pushes the turn back.
- **v0.8.4 Affinity Code (E57)** — elemental hits can show 0.0x (immune) and absorb (−0.5x); the 3 new statuses (tether_fray · rot · audited) can land.
- **v0.8.3 Tether & Campfire (E52)** — Sheol Field-Kit consumables work, Tether Pull revives at 25 % HP, a campfire card appears after floors 3 / 6 / 9.
- **v0.8.2 Forge a Hero (E10b)** — endgame only: Party modal → **Create Hero…** builds Character 1, **★ Make Leader** reassigns the lead, 2 new trophies.
- **v0.8.1 Talents of Alefia (E13)** — a 3-branch × 4-node talent tree spends trophy points; gold respec works.
- **v0.8.0 The First Descent (E4 + E5)** — the north Phenomenon Gate opens a 10-floor dungeon: floors, Red/Blue chests, boss, loot, 4 new trophies.
- **v0.7.18 The Sealed Gate (E3-LB)** — the north Phenomenon Gate shows its unlocked / sealed state; run state survives a reload.
- **v0.7.17 The Trophy Hall (E36)** — 16 goals; earning one pops a toast; each is worth 1 point.
- **v0.7.16 Painted Diorama (D156)** — over `file://` the monster / Wayay cutouts and the 3 battle backdrops draw again.
- **v0.7.15.005 Iron Ledger** — desktop battle frame: command menu never collapses; turn bar top-left, cards left, log + commands right.
- **v0.7.15.004 Attached Ground (D148)** — the battle slab runs past the bottom of the frame; no dark void under the table.
- **v0.7.15.003 Over the Shoulder (D146 · D147)** — deep-shoulder battle lens, bottom-centre command bar, smaller action banner.
- **v0.7.15.002 A Wider Field (D145)** — on a desktop screen (≥ 821 × 620) the battle fills the whole frame; hero cards down the left edge.
- **v0.7.15.001 The Third Dimension (E35-L3)** — the battle screen draws in 3D under the same HUD; a browser without WebGL falls back to 2D with one warning.
- **v0.7.14 Painted Props** — the Round 7 world props draw from the delivered PNGs.
- **v0.7.13.004 Battle hit-test hotfix** — clicking a monster lands on that monster (no offset from the zoom / pan camera).
- **v0.7.13.003 Pixel Edition, painted** — the 109 delivered PNGs draw the world + battle sprites and landmarks.
- **v0.7.13.002 Pixel Edition, first wire** — landmarks + exit tiles draw from the Pixel Edition art.
- **v0.7.13.001 Welcome Back (E32)** — closing the tab and reopening shows the idle-gathering "Welcome back" screen at boot.
- **v0.7.12.003 Veil hotfix** — the area title on entering an area is half-size.
- **v0.7.12.002 Veil re-cut** — area change fades to black 250 ms → back in 200 ms → area title fades in on top (walkable at once); tapping Maren while next to her opens the shop; headings use the display font.
- **v0.7.12.001 The Veil Between (E28)** — area changes fade through a black location name card; modals fade / scale in.
- **v0.7.11 Coin and Candle (E26)** — Maren the Provisioner (tile 12, 4 in Elcid Village) opens the shop modal; buy and sell work.
- **v0.7.10 Words of Alefia (E25)** — the glossary has 20 entries; the lore modal reads right.
- **v0.7.9 Coffers and Snares (E24)** — Whispering Woods + Sinistral Peak hold 3 chests and 4 traps; open a chest, step on a trap.
- **v0.7.8 Cartographer's Lantern (E23)** — the **Map** button opens a real map of the current area.
- **v0.7.7 Iron Sigils (E22)** — every battle command button draws its icon + key badge.
- **v0.7.6 Keen Edge (E20b)** — the stage canvas renders at device resolution (crisp on a HiDPI screen).
- **v0.7.5 Iron Margins (E20a)** — modals size to fit; the View toggle added here was later retired in v0.8.10.
- **v0.7.4 Names Above the Hills (E21)** — landmark banners (Elcid Village · Whispering Woods · Sinistral Peak) sit over the world.
- **v0.7.3 Spoils of the Slain (E27)** — the victory / defeat card is never clipped; Leave Combat is always visible.
- **v0.7.2 Gallery of Souls (E14)** — 80 × 80 hero busts show on the party cards and in battle.
- **v0.7.1 Gothic Resonance (E19 S1)** — the placeholder beeps are replaced by layered synth SFX.
- **v0.7.0 Alefia's Bounty (E8)** — `K` opens three life skills (Woodcutting · Mining · Fishing); gather nodes work and idle gathering pays at boot.
- **v0.6.6 Companion auto-battle (E15)** — the Companion acts on its own with an intent preview.
- **v0.6.5 Gear visible on sprites (E11)** — equipped gear draws on the hero sprites.
- **v0.6.4 Leader & avatar (E10a) + items (E9)** — Character 1 is the leader; the item catalog + Global Bag work.
- **v0.6.3 Audio / SFX (E1)** — battle / heal / catch / UI sounds play (first synth pass).
- **v0.6.2 Tutorial Island naming pass** — the area names read Tutorial Island / Alefia.
- **v0.6.1 Phone layout & touch pass** — phone width: compact top bar + nav drawer, wider phone camera.
- **v0.6.0** — companion monsters, grid instances, combat VFX, cross-release save / load.
- **v0.5.0 Wayay & the Companion Rift** — Wayay joins as the 5th party unit; the Catch command works.
- **v0.4.0 Gothic Dark Fantasy overhaul** — high-angle 2.5D camera, mountain ranges, cliff drop-offs.
- **v0.3.2** — the FLEE command is prominent and works.
- **v0.3.1** — Kael roster, tap / click tile walking, diagonal battle anchor, standalone HTML build.
- **v0.3.0** — SNES tile-grid overworld, grid instances, 4-direction sprites, Main Top Bar, Global Bag.
- **v0.2.0** — 2.5D diorama depth pass + flat Debug View.
- **v0.1.0** — battle system baseline.

Older than v0.1.0: see `docs/archive/SHIPPED_EPICS_ARCHIVE.md` and the README changelog. The one-line entries are rebuilt from the README changelog (the original F5 lists were only in chat before v0.8.11).
