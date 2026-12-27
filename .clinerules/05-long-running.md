# .clinerules/05-long-running.md — Always ON

- **When to Suggest a New Chat (Hard Ceiling — Interactive & Nightrun):** Recommend a fresh chat with a 3-line handoff prompt (identity, branch, exact next step/ticket) whenever: (1) a manual ticket finishes, (2) `sync all tickets` Plan pass finishes, (3) context hits **`~120k` tokens or `~35` messages** (or `~55%` on smaller models, whichever comes first), or (4) switching to an unrelated domain.
- **Session Wrap-Up:** Always finish the current atomic task cleanly, delete temp scripts (`scripts/tmp-*.js`, root `_*.js`), commit explicit paths, and update `docs/QUEUE.md` + `SESSION_STATE.md`.
