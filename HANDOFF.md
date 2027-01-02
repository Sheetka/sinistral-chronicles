## Handoff: Dev 2 Act Mode Progress

**Identity:** Dev 2 (@ `c:\Users\patri\sinistral-chronicles-dev2`, `dev2-media` lane `[3d-blender]`)

**What I did:**
- Discarded broken F0036 experiment (armor_plate_helm_lean.glb, f0036 previews, cc0_armor_fit.py)
- Modified `scripts/blender/build_body_b.py` to add `jog` clip support (4 edits: ren, strip list, NLA tracks, keep set)
- Ran headless Blender 5.3.1 export; `convert-3d-model.js --check` passes (13 clips, 65 joints, sockets hand_r/hand_l/head intact)
- Noted: `jog` clip missing from exported GLB despite correct script mods — requires Blender pipeline debug

**What's pending:**
- **T0227**: Debug why `Jog_Fwd_Loop` → `jog` rename isn't exporting the clip in body_b/hero_cc0_female. Likely action name/import format difference for female body. Acceptance criteria: 14 clips incl. `jog`.
- **T0226**: Identify calm/relaxed `Idle_*` action from UAL1/UAL2, swap to `idle` in `build_body_a.py` and `build_body_b.py`. Re-export both bodies, verify pixel gates, set up random idle variety notes for Dev 1.

**Next step:** Run a Blender session to (a) inspect UAL1/UAL2 actions for calm idle variants (T0226) and (b) debug the `jog` clip export (T0227). Then re-export and verify.

**Merge status:** `origin/dev2-media` is up to date. `mergeRecommended: true` in `dev2-status.js` — Dev 1 will merge `origin/dev2-media` into `main` unconditionally.