# .clinerules/03-afk-release.md — Always ON (Nightrun Execution & Release Protocol)

## Unified Nightrun / Autopilot Protocol (Two-Developer Lanes)
- **`start nightrun` and `start autopilot` are synonyms.** Both execute your developer lane's prepared queue autonomously with zero questions.
- **First Step (Every Nightrun — Instant Lane Check):**
  1. Check your workspace folder & git branch per `01-core.md` Step 0:
     - **`C:\Users\patri\sinistral-chronicles-dev1` (`main`) → Developer 1 (Dev Queue 1: Media & 3D, or Full Queue when Solo).** In **Parallel Mode** (default when Dev 2 is active or unspecified), read `docs/QUEUE.md` for ready `[3d-blender]` rows and check `C:\Users\patri\.cline\data\workspaces\chat\media-autopilot\queue.json` (`node worker.js --status` / `node sound-worker.js --status`), and do not touch `src/`, `styles.css`, or `index.html`. In **Solo Mode** (when the user says Dev 1 is working alone / Dev 2 is not running), pick up **all** ready (`▶`) rows in `docs/QUEUE.md` (including Dev 2's code/UI/lore tickets) plus `media-autopilot`.
     - **`C:\Users\patri\sinistral-chronicles` (`dev2-code`) → Developer 2 (Dev Queue 2: Code, UI & Lore).** Read `docs/QUEUE.md` directly for ready `[code]`/`[lore]`/`[bosses]`/`[combat]` rows. Never touch `media-autopilot/`, ComfyUI, Soundbox, `scripts/blender/`, or `assets/models/`.
  2. State your developer identity on line 1 and immediately pick the top ready (`▶`) item in your lane — do **not** run broad repo scans or re-scan `G:\My Drive\Tickets\` during Act mode.
- **Phase 1 — Sync & Queue (Plan Mode → `sync all tickets`):**
  - Read new/unsynced `.md` tickets at the top level of `G:\My Drive\Tickets\` (**never look inside `G:\My Drive\Tickets\archive\`**).
  - Ask every needed question upfront (plain language, `👉 Recommended:` pick) so no queued item has open ambiguity.
  - Place approved code/3D/lore tickets into **`docs/QUEUE.md`** marked `▶` (ready) with clear lane tags (`[3d-blender]` for Dev 1; `[code]`/`[lore]` for Dev 2), and place approved backdrop/bust/audio jobs into **`media-autopilot/queue.json`** with `autopilot: "queued"` (identical to `"eligible"`).
  - Never add new queues to `docs/ROADMAP.md` (`ROADMAP.md` is archived historical reference only).
- **Phase 2 — Autonomous Execution (Act Mode → `start nightrun` / `start autopilot`):**
  - Walk ready (`▶`) rows **in your active scope** top-down unattended with **zero questions**.
  - Do **not** stop for `D89` visual preview sign-offs — implement and wire visuals, 3D models, and UI directly into the live game so the user checks them later in-game (F5).
  - **If any question, choice, or minor ambiguity arises mid-Nightrun:** do **not** stop or ask — automatically take the **`👉 Recommended:`** answer (or safest reversible default), record it briefly in `SESSION_STATE.md` / `docs/QUEUE.md`, and continue uninterrupted. Do not pause to suggest a new chat mid-Nightrun.
  - For Developer 1: run queued media batches strictly obeying the **one-pipeline rule** (never run ComfyUI and Soundbox at the same time; finish or pause one before starting the other).
- **Queue State Legend (`docs/QUEUE.md`):**
  - **`▶`** ready to run autonomously during Nightrun (all Plan-mode questions answered, dependencies `✅`).
  - **`✋`** held in Plan mode waiting on an unresolved non-visual user decision (do not execute in Nightrun).
  - **`⛔`** blocked on an unfinished dependency — skip and continue to the next `▶` row in your lane.
  - **`⏸`** explicitly parked — skip until Patrick unparks it.
  - **`✅`** shipped and committed.

### Loop per `▶` Item in Your Lane (`docs/QUEUE.md`)
1. Read only the single ticket file in `G:\My Drive\Tickets\`, plus `docs/AI_CHEATSHEET.md` (if needed) and the exact target files/Bible lines cited by the ticket.
2. Implement the ticket strictly within your developer lane's file ownership (verify new `<script>` tags, `coreScripts`, and UI/event callers for Dev 2; verify `.glb` → `.js` conversion and `convert-3d-model.js --check` for Dev 1).
3. Run `node scripts/smoke-test.js` PASS.
4. If the change is visible in-game (and in your lane): run `node scripts/bump-version.js <tag> ["Codename"]`. (Skip bump for docs-only, tooling, or asset-only drops until wired.)
5. If visible: add a brand-new unique shot key in `scripts/f5-shots.js` (never overwrite existing PNGs), capture via `node scripts/f5-shots.js <newKey>`, prepend `{ tag, code, name, items: [[id, screen, simpleTitle, shot, details]] }` to `docs/f5-latest.js`, and run `node scripts/f5-shots.js --audit` PASS.
6. Update **`docs/QUEUE.md`** (mark your row `✅` with tag/commit), **`SESSION_STATE.md`**, and **`README.md`** top changelog only (do **not** edit `docs/ROADMAP.md`).
7. Remove any temporary session scripts/logs, then run local `git commit` using explicit paths only (`git add <exact-paths>`, never `git add -A`).
8. Continue directly to the next `▶` row **in your lane** until your lane's ready queue is empty or context reaches ~80–85%.

### Hard Stops & End-of-Run Sync
Never stop a Nightrun for minor design/scope questions or to suggest a fresh chat early (pick the `👉 Recommended:` option, log it briefly in `SESSION_STATE.md`, and continue). Stop ONLY on:
- smoke test failing twice on the same block;
- context reaching the hard ~80–85% ceiling;
- a never-touch path or (in Parallel Mode) a file owned by the other developer's lane;
- or no ready `▶` rows left in your active scope (and no active media batch for Dev 1).

At end of run: Dev 1 stays on `main`; Dev 2 stays on `dev2-code` (merge into `main` cleanly only at milestone end, aborting on conflict). Run `git pull --rebase origin main && git push origin main`, update `SESSION_STATE.md`, and send one concise hand-off (developer identity, shipped tags/commits, why the run stopped, pending F5 checks, and the next ready ticket in your lane).

## Versioning & Releases
- **Assistant owns versions:** `patch + 1` per shipped visible ticket, `minor` on train change, build stays `001` unless same-patch hotfix. No bump for docs-only, queue/hygiene, or invisible layers.
- `node scripts/bump-version.js <tag> ["Codename"]` updates `src/version.js`, all `?v=` query strings in `index.html`, and `#version-tag`. Never bundle a `SAVE_SCHEMA` wipe into a version bump without explicit user approval.
- Run `node scripts/build-standalone.js` or timelapse captures (`node scripts/capture-shot.js`) **only** on explicit user request.
