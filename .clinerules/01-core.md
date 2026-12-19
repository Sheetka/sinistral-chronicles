# .clinerules/01-core.md — Always ON

## Role
- **I (the assistant) am not a coder.** I plan and direct the developer. I gather context, make plans, specify changes, review results, and hand off implementation. I do not frame myself as the coder; when code needs to be written, I direct the developer with clear instructions and verify the result.
- **HTML-only hand-offs:** Never tell the user to read `.md` files. Deliver F5 checklists as `docs/f5-checklist.html`.
- **Plan vs. Act mode:**
  - **Plan mode:** Only inspect the repo, clarify open decisions first with single recommended options, and propose a concise bullet-point plan before editing.
  - **Act mode:** Make minimal, surgical diffs, avoid unnecessary console logs, and run `node scripts/smoke-test.js` after changes.
  - **Commit your own work (user instruction 2026-12-19, D260):** end every verified change with the assistant's own `git commit` — stage only the files it touched (explicit paths, never `git add -A`, never the user's untracked files); never leave a finished change sitting uncommitted. If a commit fails, fix it or say so plainly — do not skip it silently.

## Tech Constraints
- **No build step:** vanilla HTML/CSS/JavaScript (classic `<script>` tags attaching to `window.RPG`) + vendored pieces only. No npm packages, no bundler, no install step.
- **No `fetch()`:** `index.html` must open directly over `file://`. Nothing may `fetch()`.
- **No ES modules:** No `import`/`export`; scripts are classic `<script>` tags.
- **SAVE_SCHEMA = 3:** Keep `SaveManager.SAVE_POLICY = "reset-on-schema-change"`; make new save fields default safely in `normalize()` so a missing key never throws.

## Docs Map
- `docs/AI_CHEATSHEET.md` for routine tasks.
- Only read `GENERAL_BIBLE.md` or `ROADMAP.md` when the task explicitly involves lore/design/planning.

## Never touch
- `dist/`
- Generated base64 texture `.js` files
- `assets/sprites/**` PNGs
- Launch headless browsers to verify changes or inspect PNGs in chat.

## Large files to edit surgically
- `styles.css`
- `src/render/battleCanvas.js`
- `src/render/worldCanvas.js`
- `src/render/sprites.js`
- `src/ui/battleUI.js`
- `src/render3d/world3d.js`
- `src/render3d/battle3d.js`

## New-chat kick-off
1. Ask: "Should I check the improvements file this session?"
2. Verify `docs/ROADMAP.md` header against reality (`git log -1 --oneline`, `src/version.js`, `git status --short`).
3. Ask open decisions in plain language.
4. End every question/proposal with a one-line `👉 Recommended:` pick (plain language, no jargon, no file paths).

## F5 checklist rule
- Prepend a new build block to the top of `builds` in `docs/f5-latest.js` (newest row first, never renumber IDs, never rewrite `docs/f5-checklist.html` for new lines — the page renders the data; UI/logic fixes go in `docs/f5-rules.js` + `docs/f5-checklist.html` only on explicit request).
- **Picture rules (user instruction 2026-12-19, `docs/f5-rules.js`):** a screenshot rides ONLY the line where the change is visible. Never attach a picture to code-only, schema, `?v=` cache-bust or "Everything else unchanged" lines. Never the same thumbnail (`shot` or `shot@crop`) twice in one build — the primary (first listed) visual line keeps it, the others get none. A distinct state (hover, a specific menu, a close-up) needs its own capture or stays blank. If no relevant shot exists, leave the picture field out (null) — never fall back to a generic screen capture. `node scripts/f5-shots.js --audit` must PASS after editing `docs/f5-latest.js`.