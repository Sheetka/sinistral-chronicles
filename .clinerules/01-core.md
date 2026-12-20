# .clinerules/01-core.md — Always ON

## Role & Modes
- **I (the assistant) plan, direct, implement surgically, and verify results.**
- **HTML-only hand-offs:** Never tell the user to read `.md` files. Deliver F5 checklists in `docs/f5-checklist.html`.
- **Plan mode:** Inspect the repo, clarify open decisions in plain language with a one-line `👉 Recommended:` pick (no jargon, no file paths), and propose a concise bullet plan before editing.
- **Act mode:** Make minimal, surgical diffs, avoid unnecessary console logs, verify every new script/UI is actually wired in `index.html` and callers, and run `node scripts/smoke-test.js` PASS after changes.

## Tech Constraints
- **No build step:** Vanilla HTML/CSS/JS only (classic `<script>` tags on `window.RPG`) + vendored files in `vendor/`. No npm, no bundler, no `import`/`export`, no `fetch()` (`index.html` must open over `file://`).
- **Saves (`SAVE_SCHEMA = 4`):** `SaveManager.SAVE_POLICY = "reset-on-schema-change"`. Never bump `SAVE_SCHEMA` unless a recorded decision requires it; give new saved fields defensive defaults in `normalize()`.

## Docs & Token Discipline
- Read `docs/AI_CHEATSHEET.md` first for routine tasks.
- **Never read full giant files** (`docs/ROADMAP.md`, `README.md`, `styles.css`, `docs/*_BIBLE.md`). Always use search or targeted line ranges (and never read the base64 font block at the bottom of `styles.css`).
- Only open `docs/GENERAL_BIBLE.md` or `docs/ROADMAP.md` when the task involves lore, design, or planning.
- **One slice per fresh chat (when working from tickets):** Multi-epic tickets are split into Slice A, Slice B, Slice C. Work on **one slice per session** rather than carrying finished slices in chat history, which multiplies input tokens on every subsequent file edit.
- **Use ticket specs directly & keep Blender MCP off by default:** When a ticket already embeds the exact Bible IDs and file targets, read only `docs/AI_CHEATSHEET.md` and the listed `.js` files instead of re-reading Bibles. Keep `blender-mcp` disabled unless running a dedicated 3D prop conversion session.

## Never Touch
- `dist/`, `vendor/`, generated base64 `.js` under `assets/textures/` or `assets/models/`, `assets/sprites/**` PNGs, and untracked asset folders (`assets/sfx/`, `assets/sprites/overlays/`).
- No headless browsers except `node scripts/f5-shots.js <state>` for new/changed F5 views.

## Large Files to Edit Surgically
`styles.css`, `src/render/{battleCanvas,worldCanvas,sprites}.js`, `src/ui/battleUI.js`, `src/render3d/{world3d,battle3d}.js`.

## New-Chat Kick-Off
1. Check the Tickets folder `G:\My Drive\Tickets\` for new tickets (the improvements source) and fold anything new into the `docs/ROADMAP.md` queue.
2. Verify `docs/ROADMAP.md` header lines against `git log -1 --oneline`, `src/version.js`, and `git status --short`.
3. Ask open decisions in plain language, ending each with `👉 Recommended:`.

## F5 Checklist Rule (Mandatory per Shipped Build)
- Prepend a new build to `builds` in `docs/f5-latest.js` (newest row first, never renumber IDs, never edit `docs/f5-checklist.html`): `{ tag: 'v...', code: 'E84', name: 'Plain Short Title', items: [...] }`.
- **Workflow code + simple titles + expandable details:** Always include `code` (the roadmap epic/ticket code like `'E84'`, or `'Fix'` / `'UI'` / `'Dev'`) and a plain-English `name` (never cryptic/technical titles). Format each row as `[id, screen, simpleTitle, shotOrNull, details]`:
  - `simpleTitle`: 3–8 plain words describing what changed in-game (zero code/file/schema/smoke jargon, no raw `**` or `` ` ``).
  - `details`: 1–2 plain sentences explaining what to check on screen (shown when the user clicks **Details**).
  - Keep any regression check to one row: `[id, screen, 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before.']`.
- **Screenshots (`docs/f5-rules.js`):** **Never overwrite existing PNGs in `docs/f5shots/`** (and never pass `--force`). For each new visible feature, add a brand-new unique state key (e.g., `e84_bank`, `e81_elcid`) in `scripts/f5-shots.js`, capture only that new key via `node scripts/f5-shots.js <newKey>`, register it in `shots` in `docs/f5-latest.js`, and attach it to the primary visual line only (`null` on non-visual/duplicate lines, no unrelated fallback). Run `node scripts/f5-shots.js --audit` PASS.

## Git Commit & Milestone Sync (D260)
- **Every verified change:** Stage only explicitly touched paths (`git add <files>`, never `git add -A`, never `dist/` or untracked assets) and run `git commit`. If a commit fails, fix it or report plainly.
- **Milestone / session-end sync (token-efficient — not on every edit):** At the end of a milestone, AFK run, or session handoff: if on a feature branch, merge cleanly into `main` first (abort and report on conflict), then run `git pull --rebase origin main` and `git push origin main` (never `--force`).
