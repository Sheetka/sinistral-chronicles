# .clinerules/03-afk-release.md — Always ON (Nightrun Execution & Release Protocol)

## Unified Nightrun / Autopilot Protocol (`main` = Dev 1, `dev2-media` = Dev 2)
- **`start nightrun` and `start autopilot` are synonyms.** Both execute your developer lane's prepared queue autonomously with zero questions.
- **First Step (Every Nightrun — Instant Lane Check):**
  1. Check your workspace folder & git branch per `01-core.md` Step 0:
     - **`C:\Users\patri\sinistral-chronicles` (`main`) → Developer 1 (Dev Queue 1: Code, UI & Lore, or Full Queue when Solo).** In **Parallel Mode** (default when Dev 2 is active or unspecified), read `docs/QUEUE.md` directly for ready `[code]`/`[lore]`/`[bosses]`/`[combat]` rows and do not touch `media-autopilot/`, ComfyUI, Soundbox, `scripts/blender/`, or `assets/models/`. In **Solo Mode** (when the user says Dev 1 is working alone / Dev 2 is not running), pick up **all** ready (`▶`) rows in `docs/QUEUE.md` (including Dev 2's `[3d-blender]` rows) plus `media-autopilot`.
     - **`C:\Users\patri\sinistral-chronicles-dev2` (`dev2-media`) → Developer 2 (Dev Queue 2: 3D Models, Audio & Backdrops).** Read `docs/QUEUE.md` for ready `[3d-blender]` rows and check `C:\Users\patri\.cline\data\workspaces\chat\media-autopilot\queue.json` (`node worker.js --status` / `node sound-worker.js --status`). Never touch `src/`, `styles.css`, `index.html`, or run `bump-version.js`.
  2. State your developer identity + mode on line 1 and immediately pick the top ready (`▶`) item in your active scope — do **not** run broad repo scans or re-scan `G:\My Drive\Tickets\` during Act mode.
- **Phase 1 — Sync & Queue (Plan Mode → `sync all tickets`):**
  - Read new/unsynced `.md` tickets at the top level of `G:\My Drive\Tickets\` (**never look inside `G:\My Drive\Tickets\archive\`**).
  - Ask every needed question upfront (plain language, `👉 Recommended:` pick) so no queued item has open ambiguity.
  - Place approved code/3D/lore tickets into **`docs/QUEUE.md`** marked `▶` (ready) with clear lane tags (`[code]`/`[lore]` for Dev 1; `[3d-blender]` for Dev 2), and place approved backdrop/bust/audio jobs into **`media-autopilot/queue.json`** with `autopilot: "queued"` (identical to `"eligible"`).
  - Never add new queues to `docs/ROADMAP.md` (`ROADMAP.md` is archived historical reference only).
- **Phase 2 — Autonomous Execution (Act Mode → `start nightrun` / `start autopilot`):**
  - Walk ready (`▶`) rows **in your active scope** top-down unattended with **zero questions**.
  - Do **not** stop for `D89` visual preview sign-offs — implement and wire visuals, 3D models, and UI directly into the live game so the user checks them later in-game (F5).
  - **If any question, choice, or minor ambiguity arises mid-Nightrun:** do **not** stop or ask — automatically take the **`👉 Recommended:`** answer (or safest reversible default), record it briefly in `SESSION_STATE.md` / `docs/QUEUE.md`, and continue uninterrupted. Do not pause to suggest a new chat mid-Nightrun.
  - For Developer 2 (or Dev 1 Solo Mode): run queued media batches strictly obeying the **one-pipeline rule** (never run ComfyUI and Soundbox at the same time; finish or pause one before starting the other).
- **Queue State Legend (`docs/QUEUE.md`):**
  - **`▶`** ready to run autonomously during Nightrun (all Plan-mode questions answered, dependencies `✅`).
  - **`✋`** held in Plan mode waiting on an unresolved non-visual user decision (do not execute in Nightrun).
  - **`⛔`** blocked on an unfinished dependency — skip and continue to the next `▶` row in your lane.
  - **`⏸`** explicitly parked — skip until Patrick unparks it.
  - **`✅`** shipped and committed.

### Loop per `▶` Item in Your Active Scope (`docs/QUEUE.md`)
1. Read only the single ticket file in `G:\My Drive\Tickets\`, plus `docs/AI_CHEATSHEET.md` (if needed) and the exact target files/Bible lines cited by the ticket.
2. Implement the ticket strictly within your developer lane's file ownership (verify new `<script>` tags, `coreScripts`, and UI/event callers for Dev 1; verify `.glb` → `.js` conversion and `convert-3d-model.js --check` for Dev 2).
3. Run `node scripts/smoke-test.js` PASS (Dev 1).
4. **Version bumps (Dev 1 only):** If the change is visible in-game, run `node scripts/bump-version.js <tag> ["Codename"]`. Dev 2 never runs `bump-version.js` (avoids tag merge conflicts).
5. If visible (Dev 1): add a brand-new unique shot key in `scripts/f5-shots.js` (never overwrite existing PNGs), capture via `node scripts/f5-shots.js <newKey>`, prepend `{ tag, code, name, items: [[id, screen, simpleTitle, shot, details]] }` to `docs/f5-latest.js`, and run `node scripts/f5-shots.js --audit` PASS.
6. Update **`docs/QUEUE.md`** (mark your row `✅` with tag/commit), **`SESSION_STATE.md`**, and (Dev 1) **`README.md`** top changelog only (do **not** edit `docs/ROADMAP.md`).
7. Remove any temporary session scripts/logs, then run local `git commit` on your own branch (`main` for Dev 1, `dev2-media` for Dev 2) using explicit paths only (`git add <exact-paths>`, never `git add -A`).
8. Continue directly to the next `▶` row in your active scope until empty or context reaches ~80–85%.

### Hard Stops & End-of-Run Sync
Never stop a Nightrun for minor design/scope questions or to suggest a fresh chat early (pick the `👉 Recommended:` option, log it briefly in `SESSION_STATE.md`, and continue). Stop ONLY on:
- smoke test failing twice on the same block;
- context reaching the hard ~80–85% ceiling;
- a never-touch path or (in Parallel Mode) a file owned by the other developer's lane;
- or no ready `▶` rows left in your active scope (and no active media batch for Dev 2 / Solo Dev 1).

At end of run: stay on your own branch (`main` for Dev 1, `dev2-media` for Dev 2), push your branch (`git push -u origin <branch>`), update `SESSION_STATE.md`, and send one concise hand-off (developer identity, branch, shipped tags/commits, why the run stopped, pending F5 checks, and the next ready ticket). Merge `dev2-media` into `main` only when the user asks, at milestone close-out, **or when Dev 2's progress status sets `mergeRecommended: true`** (abort + report on conflict; never `--force`).

## Versioning & Releases
- **Dev 1 owns versions:** `patch + 1` per shipped visible ticket, `minor` on train change, build stays `001` unless same-patch hotfix. No bump for docs-only, queue/hygiene, or asset-only drops until wired.
- `node scripts/bump-version.js <tag> ["Codename"]` updates `src/version.js`, all `?v=` query strings in `index.html`, and `#version-tag`. Never bundle a `SAVE_SCHEMA` wipe into a version bump without explicit user approval.
- Run `node scripts/build-standalone.js` or timelapse captures (`node scripts/capture-shot.js`) **only** on explicit user request.
