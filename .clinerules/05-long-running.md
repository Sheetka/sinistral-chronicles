# .clinerules/05-long-running.md — Always ON

## Fast Lane Startup & Context Conservation
- **Fast Lane Startup:** Always start by checking your workspace path (`sinistral-chronicles` / `main` = Developer 1 / Dev Queue 1 [Code, UI & Lore], or Full Queue when the user says Dev 1 is working alone; `sinistral-chronicles-dev2` / `dev2-media` = Developer 2 / Dev Queue 2 [3D Models, Audio & Backdrops]) and opening `docs/QUEUE.md` directly (plus `media-autopilot` status for Dev 2). Never waste startup turns scanning unrelated folders or `docs/ROADMAP.md`.
- **Conserve tokens:** Read `docs/AI_CHEATSHEET.md` and targeted line ranges only, keep test/terminal logs concise, and persist state in `docs/QUEUE.md` and `SESSION_STATE.md` (never write session updates into `docs/ROADMAP.md`).

## When to Suggest a New Chat (Interactive vs. Nightrun)
- **Outside Nightrun (Interactive / Manual / Plan Chats) — Always Tell the User When a New Chat Is Smart:**
  Proactively tell the user it is a smart time to open a fresh chat whenever any of these happen:
  1. A manual ticket or slice is finished and verified.
  2. A `sync all tickets` Plan pass finishes (fresh chat before running Act mode saves input tokens).
  3. Context grows heavy (~65–75%+ full) or recall starts slipping.
  4. The user pivots to an unrelated system or domain.
  Provide a compact 3–5 line handoff prompt (developer identity, branch, state file, exact next ticket, key files).
- **During Nightrun (`start nightrun` / `start autopilot`) — Take Recommended Answer & Continue:**
  Do **not** pause to suggest a new chat mid-Nightrun or between ready (`▶`) queue rows. If any minor question, choice, or decision arises while in Nightrun, **automatically pick the `👉 Recommended:` answer (or safest reversible default), log it briefly in `SESSION_STATE.md`, and keep going uninterrupted**.
  Only end a Nightrun and suggest a new chat on a hard ceiling:
  1. Context reaches the hard limit (~80–85%+ full).
  2. All ready (`▶`) items in your active scope in `docs/QUEUE.md` are finished and verified.
  3. Smoke test fails twice on the same block.
  When a Nightrun ends: finish the current atomic edit cleanly, push your branch (`01-core.md`), update `SESSION_STATE.md`, and output a 3–5 line handoff prompt.

## Post-Task Cleanup & Session Wrap-Up (Every Session)
- Before committing each item, delete session temp scripts (`scripts/tmp-*.js`, stray root `_*.js`) and scratch files created during the task.
- **Finish properly every session:** Before ending any session, finish your current atomic task cleanly (verify, commit with explicit paths, update `docs/QUEUE.md` and `SESSION_STATE.md` honestly if anything remains partial) so the next session starts clean. Always end by recommending whether now is a good time to start a new chat (and include a compact 3–5 line handoff prompt when recommending one).
