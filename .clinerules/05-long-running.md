# .clinerules/05-long-running.md — Always ON

## Rule: Long-Running Autonomous Coding & Context Management

Prioritize **long, uninterrupted autonomous coding sessions**. Do NOT pause to recommend a new chat mid-feature, after a few tool calls, or between closely related tasks. Keep working through the approved roadmap/task list continuously.

### Context Conservation (Stay Lean While Running Long)
To stretch a single session as long as possible without degrading quality:
- Read only the specific files or line ranges needed instead of dumping entire large files repeatedly.
- Keep terminal output and test logs concise (e.g., run targeted tests or tail errors rather than printing massive logs).
- Periodically update a lightweight progress checklist (e.g., in the roadmap or a `SESSION_STATE.md` file) as you finish each subtask so state is persisted on disk, not just in chat history.

### When to Recommend a New Task (Hard Triggers Only)
ONLY recommend starting a new Cline task when one of these hard boundaries is reached:
1. **Critical context limit (~80–85%+ full):** Context is nearly exhausted, auto-compaction is imminent, or you notice repeated errors / degraded recall.
2. **Full milestone/sprint complete:** All approved tasks in the current work block are finished, verified, and committed/logged.
3. **Major domain switch:** The user explicitly pivots to an unrelated system that requires a completely different set of files.

### Handoff Format (Only When Triggered)
When a hard trigger is hit, finish the current atomic edit cleanly so the repo is left in a working state, then append a short **Context Check**:
- State why the hard limit/milestone was reached.
- Provide a compact **3–5 line Handoff Prompt** (pointing to the updated roadmap/state file, exact next task, and any key files) so the next long session can pick up immediately.

## Model-Neutral Clause
Editorial changes are model-neutral: they do not assume any specific render pipeline, API version, or AI-provider output format. They stay inside the vanilla-HTML/CSS/JS contract and respect the vendored-library rule (classic scripts only, no `import`/`export`, no `fetch`).

## Two-List Procedure (per D279)
The roadmap queue lives in two lists only — **`## Patrick Review list`** (✋ needs user sign-off, an `F5`, or an at-the-keyboard pick) and **`## Autopilot list`** (▶ runs unattended once every decision is answered and `Depends on` is ✅). Filing passes keep at least two ▶ rows ahead of the first ✋ gate.

## Post-Task Cleanup Mandate
After each verified step (`node scripts/smoke-test.js` PASS) and before committing, remove temp scripts created this session (`scripts/tmp-*.js`) and any scratch markdown from `docs/`. Stage only explicitly touched files — never the user’s untracked asset folders or `dist/`.
