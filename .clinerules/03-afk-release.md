# .clinerules/03-afk-release.md — Toggle ON for AFK / night-shift / release sessions

## Roadmap-Autonomous Protocol (D155 → D279)
Walk `docs/ROADMAP.md` `## Autopilot list` (`▶`) top-down unattended. Queue lives in two lists only: `## Patrick Review list` (`✋`) and `## Autopilot list` (`▶`).
- **▶** runs unattended (decisions answered, `Depends on` ✅, no sign-off/F5 gate).
- **✋** needs user (decision, style-sheet sign-off, keyboard pick, `F5`) — **never run unattended**.
- **⛔** blocked on dependency — skip and note in hand-off.
- **Filing rule:** Keep at least 2 `▶` rows ahead of the first `✋` gate.

### Loop per ▶ Item
1. Implement the epic (verify script tags in `index.html` and UI callers are wired).
2. `node scripts/smoke-test.js` PASS.
3. `node scripts/bump-version.js <tag> ["Codename"]`.
4. Capture a new unique shot key without overwriting existing PNGs (`node scripts/f5-shots.js <newKey>`), prepend `{ tag, code, name, items: [[id, screen, simpleTitle, shot, details]] }` to `docs/f5-latest.js`, run `node scripts/f5-shots.js --audit` PASS.
5. Update `README.md` top changelog + `docs/ROADMAP.md` header/✅/log + `SESSION_STATE.md` (and append any newly introduced missing art/SFX to `C:\Users\patri\.cline\data\workspaces\chat\media-autopilot\queue.json`).
6. Local `git commit` (explicit paths only).
7. Next `▶` row.

### Hard Stops & End-of-Run Sync
Stop on: missing/ambiguous decision; smoke test failing twice on the same block; ~80–85% context full; never-touch item; or no `▶` rows above `✋`/`⛔`.
At end of run: merge to `main` if on a branch, run `git pull --rebase origin main && git push origin main`, and send one concise hand-off (shipped tags/commits, why the run stopped, pending F5 / D-sign-offs, next line).

## Versioning & Releases
- **Assistant owns versions:** `patch + 1` per shipped visible epic, `minor` on train change, build stays `001` unless same-patch hotfix. No bump for docs-only or invisible layers.
- `node scripts/bump-version.js <tag> ["Codename"]` updates `src/version.js`, all `?v=` query strings in `index.html` (count derived automatically), and `#version-tag`. Never bundle a `SAVE_SCHEMA` wipe into a version bump.
- Run `node scripts/build-standalone.js` or timelapse captures (`node scripts/capture-shot.js`) **only** on explicit user request.
