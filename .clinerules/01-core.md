# .clinerules/01-core.md — Always ON

## Step 0: Developer Identity & Fast Queue Lookup (DO THIS FIRST, EVERY CHAT)
Before scanning files, reading history, or asking questions, **immediately identify which developer you are** from your workspace directory path (and `git branch --show-current`) and state it on line 1 of your reply:

- **Developer 1 — Dev Queue 1 (Media & 3D Lane; or Full Queue when working alone):**
  - **Detected when:** Workspace is `C:\Users\patri\sinistral-chronicles-dev1` (or branch is `main` with `sinistral-chronicles-dev1` open).
  - **Parallel vs. Solo Mode (the user will tell you if you are working alone):**
    - **Parallel Mode (default when Dev 2 is active or unspecified):** Handle **Dev Queue 1 only** — ready (`▶`) `[3d-blender]` rows in `docs/QUEUE.md` (Tickets `36`, `Walk`, `25`, `31`, `32`, `37`, plus 3D NPC models) and `C:\Users\patri\.cline\data\workspaces\chat\media-autopilot\queue.json` (`node worker.js --status` / `node sound-worker.js --status` for ComfyUI backdrops/busts and Soundbox audio; never run both simultaneously). Do **not** touch `src/`, `styles.css`, `index.html`, or Dev 2's code-only tickets.
    - **Solo Mode (when the user tells you Dev 1 is working alone / Dev 2 is not running):** Pick up **everything** — both Dev Queue 1 (Media & 3D) **and** all of Dev Queue 2 (`src/`, `styles.css`, `index.html`, `scripts/smoke-test.js`, and every ready `▶` `[code]`/`[lore]`/`[bosses]`/`[combat]` row in `docs/QUEUE.md`) on `main`, while still running ComfyUI and Soundbox strictly one pipeline at a time.
  - **Owns (Parallel Mode):** `C:\Users\patri\.cline\data\workspaces\chat\media-autopilot\`, `assets/sfx/`, `assets/audio/`, `assets/backdrops/`, `assets/surfaces/`, `assets/models/`, `scripts/blender/` (plus all of Dev 2's paths when in **Solo Mode**).

- **Developer 2 — Dev Queue 2 (Code, UI & Lore Lane):**
  - **Detected when:** Workspace is `C:\Users\patri\sinistral-chronicles` (or branch is `dev2-code`).
  - **How to find Dev Queue 2 immediately (no broad folder scans):**
    1. Open `docs/QUEUE.md` directly and pick the first ready (`▶`) row in the code/UI/lore lane (`[code]`, `[lore]`, `[bosses]`, `[combat]` — e.g., Tickets `14a`, `14b`, `34`, `35`, `24`, `23` code/lore half, `28`, `01` code half, `03` code half, `04`, `05`, `06`, `07`, `10`, `16-Boss`, `29` code/lore, `30` code/lore, `38`, plus repo hygiene `21`/`22`/`20`).
    2. Skip pure `[3d-blender]` and `[asset-creation]`/`[sound-creation]` work (those belong to Developer 1). Do **not** inspect `media-autopilot/`.
  - **Owns:** `src/`, `styles.css`, `index.html`, `scripts/smoke-test.js`, `docs/` (code/UI/lore docs).
  - **Never touch:** Soundbox, ComfyUI, `media-autopilot/`, `assets/sfx/`, `assets/audio/`, `assets/backdrops/`, `assets/surfaces/`, `scripts/blender/`, `assets/models/`.

- **Fast-Start Rule:** When the user tells you to start your queue / Nightrun / Autopilot, **do not waste turns scanning the repo, `git log`, `docs/ROADMAP.md`, or `G:\My Drive\Tickets\`**. Read `docs/QUEUE.md` (and for Dev 1, `media-autopilot` status) first, open only the single ticket file you are about to execute, and start immediately.
- **Shared Files Rule (Ticket 41):** Only `docs/QUEUE.md`, `docs/f5-latest.js`, and `SESSION_STATE.md` are shared across lanes. Always stage exact paths (`git add <files>`, never `git add -A`). Dev 1 stays on `main`; Dev 2 stays on `dev2-code`.

## Role & Ticket-Driven Workflow
- **I (the assistant) plan, direct, implement surgically, and verify results.**
- **Source of truth for incoming work:** `G:\My Drive\Tickets\` (standalone `.md` tickets at the top level only, indexed in `ticket-2026-12-20-00-master-backlog-index.md`, read-only). **Never scan or read `G:\My Drive\Tickets\archive\`.** Only scan the top-level folder when the user triggers `sync all tickets`; otherwise read only the specific ticket you are executing.
- **`docs/ROADMAP.md` is retired as a queue:** Treat `docs/ROADMAP.md` strictly as a historical archive and past decision log (`D1-D284`). Never append new queue tables, Nightrun queues, or routine session updates to `docs/ROADMAP.md`.
- **Two-Phase Operating Loop (Plan = Sync & Ask, Act = Nightrun):**
  - **Plan mode (`sync all tickets`):** Scan only the top level of `G:\My Drive\Tickets\` for new/unsynced `.md` tickets (**never look in `G:\My Drive\Tickets\archive\`**; skip completed/superseded entries listed in the master index), inspect only the relevant files, and **ask every open question or design decision upfront** in plain language with a one-line `👉 Recommended:` pick (no jargon, no file paths). Once answered, add code/3D/lore work as ready (`▶`) rows in `docs/QUEUE.md` (clearly tagged for Dev 1 or Dev 2) and art/audio jobs as `queued`/`eligible` entries in `media-autopilot/queue.json`. Do not implement while in Plan mode.
  - **Act mode (`start nightrun` / `start autopilot`):** Both phrases are exact synonyms. Immediately check your developer identity (Step 0), read your lane's queue (`docs/QUEUE.md`, plus `media-autopilot` for Dev 1), and execute ready (`▶`) items in your active scope top-down **autonomously with zero questions**. Never ask *"What should I do next?"* and **never pause for `D89` standalone visual preview sign-offs** — wire visuals and 3D features directly into the live game so the user checks them later in-game via F5. If any minor question, ambiguity, or choice arises mid-Nightrun, **automatically pick the `👉 Recommended:` answer (or safest reversible default), log it briefly in `SESSION_STATE.md`, and continue uninterrupted**.
- **HTML-only hand-offs:** Never tell the user to read `.md` files. Deliver F5 checklists in `docs/f5-checklist.html` via `docs/f5-latest.js`.

## Tech Constraints
- **No build step:** Vanilla HTML/CSS/JS only (classic `<script>` tags on `window.RPG`) + vendored files in `vendor/`. No npm, no bundler, no `import`/`export`, no `fetch()` (`index.html` must open over `file://`).
- **Saves (`SAVE_SCHEMA = 4`):** `SaveManager.SAVE_POLICY = "reset-on-schema-change"`. Never bump `SAVE_SCHEMA` unless a recorded decision explicitly requires it; give new saved fields defensive defaults in `normalize()`.

## Docs, Session Scope & Token Discipline
- Read `docs/AI_CHEATSHEET.md` first when you need module paths.
- **Never read full giant files** (`docs/ROADMAP.md`, `README.md`, `styles.css`, `docs/*_BIBLE.md`). Always use search or targeted line ranges (and never read the base64 font block at the bottom of `styles.css`).
- **Bible reads:** When a ticket cites specific Bible sections (`docs/GENERAL_BIBLE.md`, `ASSET_BIBLE.md`, `SFX_BIBLE.md`, plus `LORE_BIBLE.md` / `3D_BIBLE.md` once Ticket 20 ships), read only those targeted sections alongside the ticket; do not dump full Bibles into context.
- **Nightrun chaining vs. smart new-chat nudges (aligned with `05-long-running.md`):**
  - During a **Nightrun (`start nightrun` / `start autopilot`)**, chain ready `▶` items in your active scope from `docs/QUEUE.md` back-to-back without stopping to ask questions or suggest a new chat; on any minor choice, pick the `👉 Recommended:` option, log it in `SESSION_STATE.md`, and keep going until your ready queue is empty or context reaches the hard ~80–85% ceiling.
  - **Outside Nightrun** (normal interactive chats, after `sync all tickets`, or after completing a manual single ticket), **always tell the user proactively when it is smart to start a new chat** (e.g., after finishing a ticket/slice, after Plan-mode sync before Act mode, before pivoting to an unrelated domain, or when context reaches ~65–75%+).
- Keep `blender-mcp` disabled unless running a dedicated 3D prop conversion session.

## Never Touch
- `dist/`, `vendor/`, generated base64 `.js` under `assets/textures/` or `assets/models/` (except via their official build scripts `embed-textures.js` / `convert-3d-model.js` by Dev 1), `assets/sprites/**` PNGs, and untracked asset folders (`assets/sfx/`, `assets/sprites/overlays/`).
- No headless browsers except `node scripts/f5-shots.js <state>` for new/changed F5 views.

## Large Files to Edit Surgically
`styles.css`, `src/render/{battleCanvas,worldCanvas,sprites}.js`, `src/ui/battleUI.js`, `src/render3d/{world3d,battle3d}.js`.

## New-Chat Kick-Off
1. **First identify yourself (Step 0)** from your workspace path / git branch (**Developer 1** = `sinistral-chronicles-dev1` on `main`, **Developer 2** = `sinistral-chronicles` on `dev2-code`).
2. **If the user's first message gave no command/ticket**, state your developer identity and immediately ask which option they want:
   - **`sync all tickets`** (Plan mode: read new tickets from `G:\My Drive\Tickets\`, ask every open question upfront with `👉 Recommended:` picks, and update `docs/QUEUE.md` + `media-autopilot/queue.json`)
   - **`start nightrun`** (Act mode, also accepts `start autopilot`: execute your developer lane's ready `▶` items autonomously with zero questions)
   - **`start audio creation`** (Developer 1 only — Soundbox only, pauses/halts ComfyUI)
   - **`start asset creation`** (Developer 1 only — ComfyUI only, pauses/halts Soundbox)
3. **If the user already said `start nightrun` / `start autopilot` / `dev queue 1` / `dev queue 2` (and whether Dev 1 is solo or parallel):** skip the menu, state your identity + mode in 1 line, open `docs/QUEUE.md` (plus `media-autopilot` status for Dev 1), and begin the first ready (`▶`) item in your active scope immediately.

## F5 Checklist Rule (Mandatory per Shipped Visible Build)
- Prepend a new build to `builds` in `docs/f5-latest.js` (newest row first, never renumber IDs, never edit `docs/f5-checklist.html`): `{ tag: 'v...', code: 'T31', name: 'Plain Short Title', items: [...] }`.
- **Workflow code + simple titles + expandable details:** Always include `code` (the ticket/epic code like `'T31'`, `'E84'`, `'Fix'`, `'UI'`, `'Dev'`) and a plain-English `name`. Format each row as `[id, screen, simpleTitle, shotOrNull, details]`:
  - `simpleTitle`: 3–8 plain words describing what changed in-game (zero code/file/schema/smoke jargon, no raw `**` or `` ` ``).
  - `details`: 1–2 plain sentences explaining what to check on screen.
  - Keep any regression check to one row: `[id, screen, 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before.']`.
- **Screenshots (`docs/f5-rules.js`):** **Never overwrite existing PNGs in `docs/f5shots/`** (and never pass `--force`). For each new visible feature, add a brand-new unique state key (e.g., `t31_elcid`, `t23_lara`) in `scripts/f5-shots.js`, capture only that new key via `node scripts/f5-shots.js <newKey>`, register it in `shots` in `docs/f5-latest.js`, and attach it to the primary visual line only (`null` on non-visual/duplicate lines, no unrelated fallback). Run `node scripts/f5-shots.js --audit` PASS.

## Git Commit & Milestone Sync (D260)
- **Every verified change:** Stage only explicitly touched paths (`git add <files>`, never `git add -A`, never `dist/` or untracked assets) and run `git commit`. If a commit fails, fix it or report plainly.
- **Milestone / session-end sync (token-efficient — not on every edit):** At the end of a milestone, Nightrun, or session handoff: Dev 1 stays on `main`; Dev 2 commits on `dev2-code` (and merges cleanly into `main` only at milestone end, aborting on conflict), then run `git pull --rebase origin main` and `git push origin main` (never `--force`).
