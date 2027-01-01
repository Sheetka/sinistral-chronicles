# Queue Sync Terminology

- **"Refresh queue" / "Refresh the queue" / "Sync queue" / "Update queue" / "Sync all tickets" (exact synonyms):**
  - **Dev 1 (`main`):** Do all of the following in order:
  1. `git fetch origin` and merge all finished `origin/dev2-media` work into `main` unconditionally (on conflict: `git merge --abort`, report, never `--force`).
  2. Commit and push any pending Dev 1 changes (including `.clinerules/` and `docs/QUEUE.md`, explicit paths only).
  3. Scan **every** top-level `.md` ticket in `G:\My Drive\Tickets\` (never `archive\`) — regardless of 3-digit vs 4-digit ID or filename format — and rebuild a clean `docs/QUEUE.md` for **both Dev 1 and Dev 2** so **zero top-level tickets are left unqueued** (bugfixes `B####` first; park blocked/future ones as `⛔`/`⏸` rather than omitting them).
  4. Run `node scripts/smoke-test.js` and `node scripts/gen-progress.js`, commit & push `docs/QUEUE.md`, and print the next 10 ready items.
- **"Refresh queue" / "Refresh the queue" (Dev 2 — `dev2-media`):** Simply run `git fetch origin` and merge `origin/main` into `dev2-media` to pull the exact `docs/QUEUE.md` and `.clinerules/` that Dev 1 just built (do **not** rebuild the queue), then print the next 10 ready Dev 2 items.
- **Show Next 10 Queue Items:** Whenever `Dev 1` or `Dev 2` refreshes the queue, output a clean list of the **next 10 ready items** in their respective queue.
- **Handover Prompt (Ultra-Simple, Plain English):** At the end of every completed task or session, include a **2–4 line max**, copy-paste-ready **Handover Prompt** for the next chat. Oversimplify: plain words only (what just finished, what's broken/skipped if anything, and the one exact next step). No long recaps, no commit-by-commit dumps, and no unnecessary jargon or file paths.
- **Prioritize Bugfixes First:** When generating or syncing `docs/QUEUE.md`, try to place ready bugfix tickets (`B####`) first in the lane queue whenever dependencies allow.
- **Prioritize Wiring Finished Assets First:** Right after bugfixes (`B####`), always place **in-game wiring tickets for already-built assets** (e.g. `hero_cc0_female`, `wick_cleaver`, `gate_ditch_heater_shield`, outfits, completed `.glb`s/icons/audio) at the top of Dev 1's queue before new features or polish. **A ticket is NOT done until it is wired live in-game** (generating a `.glb`/icon/audio file alone only moves it to Dev 1 for wiring).
- **Flag Status Clearly:** Use `✅` for steps/tasks that succeeded, and visibly flag any blocked, incomplete, or failed step/header with `⚠️` or `⛔` (never present a partially completed run simply as `Completed`).
- **Important Notes at the End (Short & Simple):** Always end every message with a short **Important Notes** section (1–3 brief plain-English bullets max) highlighting only critical blockers, caveats, skipped steps, or decisions needed.
