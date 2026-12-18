# F5 Checks — one short list per build, newest first

Open `index.html` in the browser and press **F5**. Tick the lines.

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

## Older builds (v0.8.0 – v0.8.7) — one line each
- **v0.8.7 Canonical Clock (E68)** — reload after being away: offline payout pays once at boot, a fresh reload pays nothing twice, a clock set back pays 0 and never wipes the save.
- **v0.8.6 Bleak Grammar (E54)** — `K` modal has **Labors | Scars** tabs, names read Disciplines · Labors · Scars · Marks, Tier-5 Scars cost 6 Marks.
- **v0.8.5 Read the Tell (E53)** — enemies show an amber `NEXT · <skill>` tell; the Hollow Sovereign cycles 3 postures; Stagger pushes the turn back.
- **v0.8.4 Affinity Code (E57)** — elemental hits show 0.0x (immune) and absorb (−0.5x) results; the 3 new statuses (tether_fray · rot · audited) can land.
- **v0.8.3 Tether & Campfire (E52)** — Sheol Field-Kit consumables work, Tether Pull revives at 25 % HP, a campfire card appears after floors 3 / 6 / 9.
- **v0.8.2 Forge a Hero (E10b)** — endgame only: Party modal → **Create Hero…** builds Character 1, **★ Make Leader** reassigns the lead, 2 new trophies.
- **v0.8.1 Talents of Alefia (E13)** — a 3-branch × 4-node talent tree spends achievement points; gold respec works.
- **v0.8.0 The First Descent (E4 + E5)** — the 10-floor Phenomenon dungeon runs start → floors → boss → loot, Red/Blue chests open, 4 new trophies.

Older than v0.8.0: see `docs/archive/SHIPPED_EPICS_ARCHIVE.md` and the README changelog.
