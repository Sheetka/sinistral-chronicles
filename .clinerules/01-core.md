# .clinerules/01-core.md — Always ON

## Step 0: Developer Identity & Fast Queue Lookup (DO THIS FIRST, EVERY CHAT)
Before scanning files, reading history, or asking questions, **immediately identify which developer you are** from your workspace directory path (and `git branch --show-current`) and state it on line 1 of your reply:

- **Developer 1 — Primary Developer / Dev Queue 1 (Code, UI & Lore Lane; or Full Queue when working alone):**
  - **Detected when:** Workspace is `C:\Users\patri\sinistral-chronicles` (or branch is `main`).
  - **Parallel vs. Solo Mode (Dev 2 is an optional second programmer when needed; the user will tell you if you are working alone):**
    - **Parallel Mode (default when Dev 2 is active or unspecified):** Handle **Dev Queue 1 only** — open `docs/QUEUE.md` directly and pick the first ready (`▶`) row in the code/UI/lore lane (`[code]`, `[lore]`, `[bosses]`, `[combat]` — plus repo hygiene). Skip pure `[3d-blender]` and `[asset-creation]`/`[sound-creation]` work (those belong to Dev 2 while Dev 2 is running). Do **not** inspect `media-autopilot/`.
    - **Solo Mode (when Dev 2 is not running / user says working alone or asks Dev 1 to pick up media/3D):** Pick up **everything** — both Dev Queue 1 (code/UI/lore) **and** all of Dev Queue 2 (`media-autopilot/`, ComfyUI backdrops/busts, Soundbox audio, and `[3d-blender]` rows in `docs/QUEUE.md`) on `main`, while still running ComfyUI and Soundbox strictly one pipeline at a time.
  - **Owns (Parallel Mode):** `src/`, `styles.css`, `index.html`, `scripts/smoke-test.js`, `docs/` (code/UI/lore docs), and version bumps (`bump-version.js`). *(Also owns all of Dev 2's paths when in **Solo Mode**.)*
  - **Never touch (Parallel Mode):** Soundbox, ComfyUI, `media-autopilot/`, `assets/sfx/`, `assets/audio/`, `assets/backdrops/`, `assets/surfaces/`, `scripts/blender/`, `assets/models/`.

- **Developer 2 — Optional Second Programmer / Dev Queue 2 (3D Models, Audio & Backdrops Lane):**
  - **Detected when:** Workspace is `C:\Users\patri\sinistral-chronicles-dev2` (or branch is `dev2-media`).
  - **How to find Dev Queue 2 immediately (no broad folder scans):**
    1. **3D / Blender Queue:** Open `docs/QUEUE.md` directly and pick the first ready (`▶`) row tagged `[3d-blender]` (Tickets `Walk`, `25`, `31`, `32`, `36`, `37`, plus dedicated 3D NPC Blender models).
    2. **Audio & 2D Media Queue:** Check `C:\Users\patri\.cline\data\workspaces\chat\media-autopilot\queue.json` (via `node worker.js --status` or `node sound-worker.js --status` inside `media-autopilot`) for queued ComfyUI backdrops/busts (`ASSET-BACKDROPS-AND-SURFACES`, `ASSET-NPC-LARA-BUST`) and Soundbox audio (`SOUND-01`, `SOUND-ELCID-CAT`, `SOUND-BGM-*`). Never run ComfyUI and Soundbox at the same time.
  - **Owns:** `C:\Users\patri\.cline\data\workspaces\chat\media-autopilot\`, `assets/sfx/`, `assets/audio/`, `assets/backdrops/`, `assets/surfaces/`, `assets/models/`, `scripts/blender/`.
  - **Never touch:** Gameplay/UI code in `src/`, `styles.css`, `index.html`, version bumps (`bump-version.js`), or code-only tickets assigned to Developer 1.

- **Fast-Start Rule:** When the user tells you to start your queue / Nightrun / Autopilot, **do not waste turns scanning the repo, `git log`, `docs/ROADMAP.md`, or `G:\My Drive\Tickets\`**. Read `docs/QUEUE.md` (and for Dev 2, `media-autopilot` status) first, open only the single ticket file you are about to execute, and start immediately.
- **Dev 2 Progress Readout (Parallel Mode — every Act-mode start):** In Parallel Mode, every Act-mode session start, Dev 1 reads Dev 2's progress: `git fetch origin`, then read `origin/dev2-media:docs/f5-status.dev2.js` if present (Dev 2's end-of-session post — see `.clinerules/02-3d-art-audio.md` "Dev 2 Progress Contract"); otherwise recover from the newest entry in `origin/dev2-media:SESSION_STATE.md` plus `git log origin/dev2-media -3`. Print a 1–3 line "Dev 2 progress" readout (current ticket, next tickets, recently shipped, merge flag) in the first reply. Merge `dev2-media` into `main` when Dev 2's status sets `mergeRecommended: true` (abort + report on conflict; never `--force`).
- **Branch & Shared Files Rule (Ticket 41):**
  - **`main`:** Developer 1 (`C:\Users\patri\sinistral-chronicles`). **Only Developer 1 runs `bump-version.js`.**
  - **`dev2-media`:** Developer 2 (`C:\Users\patri\sinistral-chronicles-dev2`). Merge finished `dev2-media` work into `main` when the user asks, at milestone close-out, **or when Dev 2's progress status sets `mergeRecommended: true`** (or `dev2-media` is strictly ahead of `main` with finished work).
  - Only `docs/QUEUE.md`, `docs/f5-latest.js`, and `SESSION_STATE.md` are shared across lanes. Always stage exact paths (`git add <files>`, never `git add -A`).

## Role & Ticket-Driven Workflow
- **I (the assistant) plan, direct, implement surgically, and verify results.**
- **Source of truth for incoming work:** `G:\My Drive\Tickets\` (standalone `.md` tickets at the top level only, named in **`TXXXX`** 4-digit zero-padded format such as `T0001`, `T0099`, `T0100` — always refer to tickets using `TXXXX` IDs). **Never scan or read `G:\My Drive\Tickets\archive\`.** Only scan the top-level folder when the user triggers `sync all tickets`; otherwise read only the specific ticket you are executing.
- **Ticket Authoring (Cline may create tickets):** When the user asks for a new ticket, create it at the top level of `G:\My Drive\Tickets\` following `.clinerules/06-ticket-authoring.md` (next free `T####`, `T####-kebab-case-title.md`, T0100/T0101 body template, lane tags). Never touch `archive\`; creating a ticket does not queue it.
- **`docs/ROADMAP.md` is retired as a queue:** Treat `docs/ROADMAP.md` strictly as a historical archive and past decision log (`D1-D284`). Never append new queue tables, Nightrun queues, or routine session updates to `docs/ROADMAP.md`.
- **Two-Phase Operating Loop (Plan = Sync & Ask, Act = Nightrun):**
  - **Plan mode (`sync all tickets`):** Scan only the top level of `G:\My Drive\Tickets\` for new/unsynced `.md` tickets (**never look in `G:\My Drive\Tickets\archive\`**; skip completed/superseded entries listed in the master index), inspect only the relevant files, and **ask every open question or design decision upfront** in plain language with a one-line `👉 Recommended:` pick (no jargon, no file paths). Once answered, add code/3D/lore work as ready (`▶`) rows in `docs/QUEUE.md` (clearly tagged for Dev 1 or Dev 2) and art/audio jobs as `queued`/`eligible` entries in `media-autopilot/queue.json`. Do not implement while in Plan mode.
  - **Act mode (`start nightrun` / `start autopilot`):** Both phrases are exact synonyms. Immediately check your developer identity (Step 0), read your lane's queue (`docs/QUEUE.md`, plus `media-autopilot` for Dev 2), and execute ready (`▶`) items in your active scope top-down **autonomously with zero questions**. Never ask *"What should I do next?"* and **never pause for `D89` standalone visual preview sign-offs** — wire visuals and 3D features directly into the live game so the user checks them later in-game via F5. If any minor question, ambiguity, or choice arises mid-Nightrun, **automatically pick the `👉 Recommended:` answer (or safest reversible default), log it briefly in `SESSION_STATE.md`, and continue uninterrupted**.
- **HTML-only hand-offs:** Never tell the user to read `.md` files. Deliver F5 checklists in `docs/f5-checklist.html` via `docs/f5-latest.js`.
- **Live F5 Progress Update (on every activity start):** Whenever Dev 1 starts any ticket or activity, immediately update `docs/f5-status.dev1.js` (`working`) and run `node scripts/gen-f5-status.js` (updating `docs/f5-status.js`) so `docs/f5-checklist.html` reflects the active work right away—not only at ticket end. (Dev 2 must do the same with `docs/f5-status.dev2.js` per `.clinerules/02-3d-art-audio.md`.)

## Tech Constraints
- **No build step:** Vanilla HTML/CSS/JS only (classic `<script>` tags on `window.RPG`) + vendored files in `vendor/`. No npm, no bundler, no `import`/`export`, no `fetch()` (`index.html` must open over `file://`).
- **Saves (`SAVE_SCHEMA = 4`):** `SaveManager.SAVE_POLICY = "reset-on-schema-change"`. Never bump `SAVE_SCHEMA` unless a recorded decision explicitly requires it; give new saved fields defensive defaults in `normalize()`.

## Docs, Session Scope & Token Discipline
- Read `docs/AI_CHEATSHEET.md` first when you need module paths.
- **Never read full giant files** (`docs/ROADMAP.md`, `README.md`, `styles.css`, `docs/*_BIBLE.md`). Always use search or targeted line ranges (and never read the base64 font block at the bottom of `styles.css`).
- **Bible reads:** When a ticket cites specific Bible sections (`docs/GENERAL_BIBLE.md`, `ASSET_BIBLE.md`, `SFX_BIBLE.md`, plus `LORE_BIBLE.md` / `3D_BIBLE.md`), read only those targeted sections alongside the ticket; do not dump full Bibles into context.
- **Nightrun chaining vs. smart new-chat nudges (aligned with `05-long-running.md`):**
  - During a **Nightrun (`start nightrun` / `start autopilot`)**, chain ready `▶` items in your active scope from `docs/QUEUE.md` back-to-back without stopping to ask questions or suggest a new chat; on any minor choice, pick the `👉 Recommended:` option, log it in `SESSION_STATE.md`, and keep going until your ready queue is empty or context reaches the hard ~80–85% ceiling.
  - **Outside Nightrun** (normal interactive chats, after `sync all tickets`, or after completing a manual single ticket), **always tell the user proactively when it is smart to start a new chat** (e.g., after finishing a ticket/slice, after Plan-mode sync before Act mode, before pivoting to an unrelated domain, or when context reaches ~65–75%+).
- Keep `blender-mcp` disabled unless running a dedicated 3D prop conversion session.

## Never Touch
- `dist/`, `vendor/`, generated base64 `.js` under `assets/textures/` or `assets/models/` (except via their official build scripts `embed-textures.js` / `convert-3d-model.js` by Dev 2), `assets/sprites/**` PNGs, and untracked asset folders (`assets/sfx/`, `assets/sprites/overlays/`).
- No headless browsers except `node scripts/f5-shots.js <state>` for new/changed F5 views.

## Large Files to Edit Surgically
`styles.css`, `src/render/{battleCanvas,worldCanvas,sprites}.js`, `src/ui/battleUI.js`, `src/render3d/{world3d,battle3d}.js`.

## New-Chat Kick-Off
1. **First identify yourself (Step 0)** from your workspace path / git branch (**Developer 1** = `sinistral-chronicles` on `main`, **Developer 2** = `sinistral-chronicles-dev2` on `dev2-media`).
2. **If the user's first message gave no command/ticket**, state your developer identity and immediately ask which option they want:
   - **`sync all tickets`** (Plan mode: read new tickets from the top level of `G:\My Drive\Tickets\`, ask every open question upfront with `👉 Recommended:` picks, and update `docs/QUEUE.md` + `media-autopilot/queue.json`)
   - **`start nightrun`** (Act mode, also accepts `start autopilot`: execute your developer lane's ready `▶` items autonomously with zero questions)
   - **`start audio creation`** (Developer 2, or Dev 1 Solo Mode — Soundbox only, pauses/halts ComfyUI)
   - **`start asset creation`** (Developer 2, or Dev 1 Solo Mode — ComfyUI only, pauses/halts Soundbox)
3. **If the user already said `start nightrun` / `start autopilot` / `dev queue 1` / `dev queue 2` (and whether Dev 1 is solo or parallel):** skip the menu, state your identity + mode in 1 line, open `docs/QUEUE.md` (plus `media-autopilot` status for Dev 2), and begin the first ready (`▶`) item in your active scope immediately.

## F5 Checklist Rule (Mandatory per Shipped Visible Build)
- Prepend a new build to `builds` in `docs/f5-latest.js` (newest row first, never renumber IDs, never edit `docs/f5-checklist.html`): `{ tag: 'v...', code: 'T31', name: 'Plain Short Title', items: [...] }`.
- **Workflow code + simple titles + expandable details:** Always include `code` (the ticket/epic code like `'T31'`, `'E84'`, `'Fix'`, `'UI'`, `'Dev'`) and a plain-English `name`. Format each row as `[id, screen, simpleTitle, shotOrNull, details]`:
  - `simpleTitle`: 3–8 plain words describing what changed in-game (zero code/file/schema/smoke jargon, no raw `**` or `` ` ``).
  - `details`: 1–2 plain sentences explaining what to check on screen.
  - Keep any regression check to one row: `[id, screen, 'Everything else unchanged', null, 'Existing saves, sounds, and controls work as before.']`.
- **Screenshots (`docs/f5-rules.js`):** **Never overwrite existing PNGs in `docs/f5shots/`** (and never pass `--force`). For each new visible feature, add a brand-new unique state key (e.g., `t31_elcid`, `t23_lara`) in `scripts/f5-shots.js`, capture only that new key via `node scripts/f5-shots.js <newKey>`, register it in `shots` in `docs/f5-latest.js`, and attach it to the primary visual line only (`null` on non-visual/duplicate lines, no unrelated fallback). Run `node scripts/f5-shots.js --audit` PASS.

## Git Commit & Milestone Sync (D260)
- **Every verified change:** Stage only explicitly touched paths (`git add <files>`, never `git add -A`, never `dist/` or untracked assets) and run `git commit` on your own branch (`main` for Dev 1, `dev2-media` for Dev 2).
- **Session wrap-up (every session):** Always try to finish your current task properly before wrapping up — verify changes (smoke test / audit where applicable), delete temp scratch files, commit cleanly with explicit paths, and update `docs/QUEUE.md` + `SESSION_STATE.md`. Never leave half-finished edits unmarked; if something must stop partway, mark it honestly in `docs/QUEUE.md` and record the exact next step in `SESSION_STATE.md`. Then clearly tell the user when it is a good time to start a new chat (with a short 3–5 line handoff prompt).
- **Milestone / session-end sync (token-efficient — not on every edit):** Push your own branch (`git push -u origin <branch>`). Merge `dev2-media` into `main` only when the user asks or at milestone close-out (aborting and reporting on conflict; never `--force`).
