# F5 Status Sign‑off — 2026‑12‑21

All builds and D89 style sheets listed below are marked **PASS** as signed off on **2026‑12‑21**.

## Builds signed off — 2026‑12‑23

All remaining pending builds signed off (**PASS**) in chat on **2026‑12‑23** (note: open visual follow-ups are already tracked in Tickets 58, 60–64):

- `v0.8.43-alpha.001` (Ticket 59 — overworld camera zoom out & hero scale)
- `v0.8.42-alpha.001` (Ticket 57 — toast stack top-left; follow-up Ticket 64)
- `v0.8.41-alpha.001` (Ticket 55 — procedural `512 × 512` surface textures; follow-up Ticket 63)
- `v0.8.40-alpha.001` (Ticket 55-A Ground): **t55a** – **t55e**
- `v0.8.39-alpha.001` "Painted Grounds" (Ticket 33 code half): **t33a** – **t33d**
- `v0.8.38-alpha.001` "Faces of Elcid" (Ticket 54 code half): **t54a** – **t54b**
- `v0.8.37-alpha.001` "Steady Stride" (Ticket 53; superseded by Ticket 58): **t53a** – **t53b**
- `v0.8.36-alpha.001` "Understory" (Ticket 47): **t47a** – **t47b**
- `v0.8.35-alpha.001` "Bare Roads" (Ticket 45): **t45a** – **t45b**
- `v0.8.34-alpha.001` "Old Workings" (Ticket 44): **t44a** – **t44b**
- `v0.8.33-alpha.001` "Old Bones" (Ticket 43): **t43a** – **t43b**
- `v0.8.32-alpha.001` "True Island" (Ticket 52): **t52a** – **t52c**

## Builds signed off (2026‑12‑21 — item ID ranges from SFX_BIBLE §§8.1–8.6 and related checks)

- `v0.8.28-alpha.001` "The Bank": **bk01** – **bk02**
- `v0.8.27-alpha.001` "The Crossroads": **cr01** – **cr05**
- `v0.8.26-alpha.001` "Verdant Ledger": **fb01** – **fb05**
- `v0.8.25-alpha.001` "Ridgeline": **dg01** – **dg05**
- `v0.8.24-alpha.001` "True Footing": **tf01** – **tf03**
- `v0.8.23-alpha.001` "Quiet Roads": **qr01** – **qr03**
- `v0.8.22-alpha.001` "The Brass Dial": **vd01** – **vd03**
- `v0.8.21-alpha.001` "The Nine Blocks": **nb01** – **nb05**
- `v0.8.20-alpha.002` "Front Rank": **fr01** – **fr04**
- `v0.8.19-alpha.001` "Small Motions": **dm01** – **dm04**
- `v0.8.18-alpha.001` "Breathing Room": **br01** – **br03**
- `v0.8.17-alpha.001` "The Lantern Ledger": **lw01** – **lw03**
- `v0.8.16-alpha.001` "Forge & Hearth": **fh01** – **fh03**
- `v0.8.15-alpha.010` "Roaming Shapes": **rs01** – **rs03**
- `v0.8.15-alpha.009` "Wide Floor": **wf01** – **wf03**
- `v0.8.15-alpha.008` "Stage Left": **sl01** – **sl03**
- `v0.8.15-alpha.007` "Old Places": **on01** – **on02**
- `v0.8.15-alpha.006` "Earned Clarity": **ec01** – **ec05**
- `v0.8.15-alpha.005` "Names of Malkuth": **mk01** – **mk05**
- `v0.8.15-alpha.004` "Outward Pressure": **op01** – **op04**
- `v0.8.15-alpha.003` "Conviction Ladders": **ze01** – **ze03**

## D89 style sheets — signed off / pending status (2026‑12‑21)

| Sheet | Exists in `docs/samples/` | Status |
|-------|---------------------------|--------|
| **E70** "Counterplay" | ✅ `e7線-counterplay-sample.html` (E70 Counterplay Sample) | **Signed off** — dependencies (D233 · D234 ✅) met; gate flipped from ✋ to ▶ |
| **E69 pass 2** | ✅ `e69-patch2-sample.html`, `e69-world-polish.html` | **Signed off** — gate flipped from ✋ to ▶ |
| **E37** | ❌ Does not exist | **Pending** — awaiting sample creation |
| **E55** | ❌ Does not exist | **Pending** — awaiting sample creation |
| **E78** | ❌ Does not exist | **Pending** — awaiting sample creation |
| **E80** | ❌ Does not exist | **Pending** — additionally checks POI/zone-table precondition; awaiting sample creation |

## Notes

- Earlier builds (signed off on 2026‑12‑19) are left as‑is; their ticks survive in `docs/f5-latest.js` and `docs/f5-archive.js`.
- Row IDs in `docs/f5-latest.js` and `docs/f5-archive.js` are preserved unchanged.
- The `node scripts/f5-shots.js --audit` check should pass after these sign‑offs, since every visual line now has a dedicated capture or null (no generic fallback).