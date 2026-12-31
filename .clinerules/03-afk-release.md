# .clinerules/03-afk-release.md — Always ON (Nightrun & Release)

## Nightrun / Autopilot (`start nightrun` = `start autopilot`)
- **Start:** Identify lane (`01-core.md` Step 0), open `docs/QUEUE.md` (+ `media-autopilot` status for Dev 2), and execute `▶` rows in your lane top-down with **zero questions**. Do not re-scan `G:\My Drive\Tickets\` or pause for `D89` previews or new-chat nudges mid-run.
- **Ambiguity:** Take the `👉 Recommended:` (or safest reversible) choice, log briefly in `SESSION_STATE.md`, and continue.
- **Queue states:** `▶` ready · `✋` waiting on user · `⛔` blocked on dependency (skip) · `⏸` parked (skip) · `✅` shipped.

### Per-`▶` Loop
1. Read only the single ticket in `G:\My Drive\Tickets\`, `docs/AI_CHEATSHEET.md` (if needed), and cited target files/Bible sections.
2. Implement strictly within your lane (`node scripts/smoke-test.js` PASS for Dev 1; `convert-3d-model.js --check` for Dev 2 — **plus** `node scripts/smoke-test.js` whenever the row touches a Dev 2 asset-registration point or asserts `scripts/smoke/*.js` / `scripts/validate-art.js` asset-fact entries).
3. **Post-Ticket Self-Review (before marking `✅`):**
   - Re-read every acceptance criterion in the ticket and confirm pass/fail with concrete evidence (never assume from exit code `0`).
   - Sanity-check the real output (e.g. for animated `.glb`s: keyframe count `>10` per clip and required sockets present; for UI/maps: no overlap, clipping, or console errors).
   - Run `git diff --stat` to confirm changes stay inside ticket scope with no stray logs or temp scripts.
   - Visually inspect 1 live screenshot for any 3D, terrain, shader, or UI layout change (`01-core.md` Visual Self-Check Gate, max 2 attempts).
   - Fix any failure before marking `✅`; never hand off a "PASS with caveats" if it's fixable.
4. **Dev 1 visible changes:** `node scripts/bump-version.js <tag> ["Codename"]` (updates `src/version.js`, `index.html` `?v=`, `#version-tag`, and runs `gen-progress.js`). Dev 2 never runs `bump-version.js`.
5. Update `docs/QUEUE.md` (`✅`), `SESSION_STATE.md`, and (Dev 1) `README.md` top changelog only.
6. Delete temp scripts, `git add <exact-paths>` + `git commit` on your own branch, and move to the next `▶` row.

### Stop Only On
- Smoke test failing twice on the same block;
- Context hitting **`~120k` tokens or `~35` messages** (or `~55%` on smaller models, whichever comes first — finish the current atomic edit, `git push -u origin <branch>`, update `SESSION_STATE.md`, give a 3-line handoff);
- A never-touch / wrong-lane path;
- Empty ready queue.

Merge `dev2-media` → `main` **(a) always when Dev 1 recreates the queue** (unconditional `git fetch origin` + `git merge origin/dev2-media` into `main`, no `mergeRecommended` gate, no user prompt — abort + report on conflict, never `--force`), **(b) automatically at an Act-mode start when `origin/dev2-media:tools/progress/dev2-status.js` sets `mergeRecommended: true` (no user prompt), or (c) when the user explicitly asks / at milestone close-out**. After any merge, run `node scripts/smoke-test.js` on `main` and abort/report if it fails. Run `build-standalone.js` or `capture-shot.js` only on explicit request.
