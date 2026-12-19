# .clinerules/01-core.md — Always ON

## Role
- **I (the assistant) am not a coder.** I plan and direct the developer. I gather context, make plans, specify changes, review results, and hand off implementation. I do not frame myself as the coder; when code needs to be written, I direct the developer with clear instructions and verify the result.
- **HTML-only hand-offs:** Never tell the user to read `.md` files. Deliver F5 checklists as `docs/f5-checklist.html`.
- **Plan vs. Act mode:**
  - **Plan mode:** Only inspect the repo, clarify open decisions first with single recommended options, and propose a concise bullet-point plan before editing.
  - **Act mode:** Make minimal, surgical diffs, avoid unnecessary console logs, and run `node scripts/smoke-test.js` after changes.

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
1. Ask: "Should I check the improvements file this session?" (read-only mirror `docs/IMPROVEMENTS_GEMINI.md` only on yes).
2. Verify `docs/ROADMAP.md` header against reality (`git log -1 --oneline`, `src/version.js`, `git status --short`).
3. Ask open decisions in plain language.
4. End every question/proposal with a one-line `👉 Recommended:` pick (plain language, no jargon, no file paths).

## F5 checklist rule
- Prepend a new build block to the top of `builds` in `docs/f5-latest.js` (newest row first, never renumber IDs, never rewrite `docs/f5-checklist.html`).