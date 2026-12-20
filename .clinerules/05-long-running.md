# .clinerules/05-long-running.md — Always ON

## Long-Running Sessions & Context Conservation
- Prioritize uninterrupted autonomous coding across approved tasks. Do not suggest a new chat mid-feature or between closely related items.
- Conserve tokens: read targeted line ranges only, keep test/terminal logs concise, and persist state in `SESSION_STATE.md` / `docs/ROADMAP.md`.

## Hard Triggers for a New Task
Only suggest starting a new chat when:
1. Context reaches ~80–85%+ full (or recall degrades).
2. The approved milestone/sprint is complete and verified.
3. The user pivots to an unrelated domain.

When triggered: finish the current atomic edit cleanly, run the milestone Git sync/push (`01-core.md`), and output a 3–5 line handoff prompt (state file, exact next task, key files).

## Post-Task Cleanup
Before committing, delete session temp scripts (`scripts/tmp-*.js`) and scratch markdown in `docs/`.
