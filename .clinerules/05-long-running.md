# .clinerules/05-long-running.md — Always ON

- **New-Chat Handoff:** Suggest a fresh chat with a 3-line handoff prompt (identity, branch, exact next ticket/step) when: (1) a manual ticket finishes, (2) a `sync all tickets` Plan pass finishes, (3) context hits the `01-core.md` cap (`~120k` tokens / `~35` messages / `~55%`), or (4) switching to an unrelated domain.
- **Wrap-Up:** Finish the current atomic edit, delete temp scripts (`scripts/tmp-*.js`, root `_*.js`), commit explicit paths, and update `docs/QUEUE.md` + `SESSION_STATE.md`.
