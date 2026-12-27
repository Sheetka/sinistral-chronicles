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
- **Dev 2 Progress Readout (Parallel Mode — every Act-mode start):** In Parallel Mode, every Act-mode session start, Dev 1 reads Dev 2's progress: `git fetch origin`, then read `origin/dev2-media:tools/progress/dev2-status.js` if present (Dev 2's end-of-session post — see `.clinerules/02-3d-art-audio.md` "Dev 2 Progress Contract"); otherwise recover from the newest entry in `origin/dev2-media:SESSION_STATE.md` plus `git log origin/dev2-media -3`. Print a 1–3 line "Dev 2 progress" readout (current ticket, next tickets, recently shipped, merge flag) in the first reply. Merge `dev2-media` into `main` when Dev 2's status sets `mergeRecommended: true` (abort + report on conflict; never `--force`).
- **Branch & Shared Files Rule (Ticket 41):**
  - **`main`:** Developer 1 (`C:\Users\patri\sinistral-chronicles`). **Only Developer 1 runs `bump-version.js`.**
  - **`dev2-media`:** Developer 2 (`C:\Users\patri\sinistral-chronicles-dev2`). Merge finished `dev2-media` work into `main` when the user asks, at milestone close-out, **or when Dev 2's progress status sets `mergeRecommended: true`** (or `dev2-media` is strictly ahead of `main` with finished work).
  - Only `docs/QUEUE.md`, `tools/progress/*`, and `SESSION_STATE.md` are shared across lanes. Always stage exact paths (`git add <files>`, never `git add -A`).

## Role & Ticket-Driven Workflow
- **I (the assistant) plan, direct, implement surgically, and verify results.**
- **Source of truth for incoming work:** `G:\My Drive\Tickets\` (standalone `.md` tickets at the top level only, named in **`TXXXX`** 4-digit zero-padded format such as `T0001`, `T0099`, `T0100` — always refer to tickets using `TXXXX` IDs). **Never scan or read `G:\My Drive\Tickets\archive\`.** Only scan the top-level folder when the user triggers `sync all tickets`; otherwise read only the specific ticket you are executing.
- **Ticket Authoring (Cline may create tickets):** When the user asks for a new ticket, create it at the top level of `G:\My Drive\Tickets\` following `.clinerules/06-ticket-authoring.md` (next free `T####`, `T####-kebab-case-title.md`, T0100/T0101 body template, lane tags). Never touch `archive\`; creating a ticket does not queue it.
- **`docs/ROADMAP.md` is retired as a queue:** Treat `docs/ROADMAP.md` strictly as a historical archive and past decision log (`D1-D284`). Never append new queue tables, Nightrun queues, or routine session updates to `docs/ROADMAP.md`.
- **Two-Phase Operating Loop (Plan = Sync & Ask, Act = Nightrun):**
  - **Plan mode (`sync all tickets`):** Scan only the top level of `G:\My Drive\Tickets\` for new/unsynced `.md` tickets (**never look in `G:\My Drive\Tickets\archive\`**; skip completed/superseded entries listed in the master index), inspect only the relevant files, and **ask every open question or design decision upfront** in plain language with a one-line `👉 Recommended:` pick (no jargon, no file paths). Once answered, add code/3D/lore work as ready (`▶`) rows in `docs/QUEUE.md` (clearly tagged for Dev 1 or Dev 2) and art/audio jobs as `queued`/`eligible` entries in `media-autopilot/queue.json`. Do not implement while in Plan mode.
  - **Act mode (`start nightrun` / `start autopilot`):** Both phrases are exact synonyms. Immediately check your developer identity (Step 0), read your lane's queue (`docs/QUEUE.md`, plus `media-autopilot` for Dev 2), and execute ready (`▶`) items in your active scope top-down **autonomously with zero questions**. Never ask *"What should I do next?"* and **never pause for `D89` standalone visual preview sign-offs** — wire visuals and 3D features directly into the live game so the user checks them later in-game via F5. If any minor question, ambiguity, or choice arises mid-Nightrun, **automatically pick the `👉 Recommended:` answer (or safest reversible default), log it briefly in `SESSION_STATE.md`, and continue uninterrupted**.
- **HTML-only hand-offs:** Never tell the user to read `.md` files. Deliver the progress report via `Progress.bat` / `tools/progress/progress.html` (regenerated by `node scripts/gen-progress.js`).
- **Live Progress Update (on every activity start):** Whenever Dev 1 starts any ticket or activity, immediately edit `tools/progress/dev1-status.js` (`working`) and run `node scripts/gen-progress.js` (it also runs inside `bump-version.js`) so `tools/progress/progress.txt`/`progress.html` reflect the active work right away—not only at ticket end. (Dev 2 must do the same with `tools/progress/dev2-status.js` per `.clinerules/02-3d-art-audio.md`.)

## Tech Constraints
- **No build step:** Vanilla HTML/CSS/JS only (classic `<script>` tags on `window.RPG`) + vendored files in `vendor/`. No npm, no bundler, no `import`/`export`, no `fetch()` (`index.html` must open over `file://`).
- **Saves (`SAVE_SCHEMA = 4`):** `SaveManager.SAVE_POLICY = "reset-on-schema-change"`. Never bump `SAVE_SCHEMA` unless a recorded decision explicitly requires it; give new saved fields defensive defaults in `normalize()`.

## Docs, Session Scope & Token Discipline
- **Fast Execution & Context Cap (OpenRouter `:free` friendly):**
  - Always batch independent `read_file` / `search_files` calls in the same turn instead of 1 tool call per turn.
  - Always search with `search_files` first and read only the matching 50–120 line slice (never dump full large files).
  - Wrap up, commit, and suggest a fresh chat once context reaches **~120k tokens or ~35 messages (or ~55% on smaller-window models, whichever comes first)**—even during a Nightrun (percentage-only caps on 1M-token windows let chats bloat past 100+ messages and loop).
  - **2-Strike Anti-Loop Rule:** Never retry the same failed `replace_in_file` or command—if an edit fails to match, `read_file` the exact 30–40 lines around the target first (never include comment lines with Unicode symbols like `‑`, `—`, `→`, `·` in `SEARCH` blocks—match pure ASCII code lines only); if the same edit or check fails twice, stop and report the blocker instead of looping. Never re-read a file range you already read in the same chat unless you edited it. **Post-Edit Check:** Never claim an edit landed if `replace_in_file` reported a mismatch—always verify `git diff <file>` before moving on or reporting done.
  - **Windows PowerShell 5.1 & Long-Command Rule:** Never use POSIX utilities (`head`, `tail`, `grep`, `cat`, `rm -rf`) or `node -e "..."` one-liners with inner quotes (PowerShell 5.1 strips inner quotes); write a temp `.js` file and run `node script.js`, or use PowerShell cmdlets (`Select-Object -First`, `Get-Content -Tail`). Never write or redirect repo files (`.js`/`.html`/`.css`/`.json`) with PowerShell `>`, `Out-File`, or `Set-Content` (PowerShell 5.1 defaults to UTF-16 LE BOM, which breaks Node/smoke-test)—always use `replace_in_file`/`write_to_file` or Node (`utf8`). Never block a shell command >120s or use `Start-Sleep` loops (hits the 180s timeout / drops stdout)—launch `sound-worker.js` / `worker.js` detached with `Start-Process` + log redirection and check `--status` or the log in short commands.
- Read `docs/AI_CHEATSHEET.md` first when you need module paths.
- **Never read full giant files** (`docs/ROADMAP.md`, `README.md`, `styles.css`, `docs/*_BIBLE.md`). Always use search or targeted line ranges (and never read the base64 font block at the bottom of `styles.css`).
- **Bible reads:** When a ticket cites specific Bible sections (`docs/GENERAL_BIBLE.md`, `ASSET_BIBLE.md`, `SFX_BIBLE.md`, plus `LORE_BIBLE.md` / `3D_BIBLE.md`), read only those targeted sections alongside the ticket; do not dump full Bibles into context.
- **Nightrun chaining vs. smart new-chat nudges (aligned with `05-long-running.md`):**
  - During a **Nightrun (`start nightrun` / `start autopilot`)**, chain ready `▶` items in your active scope from `docs/QUEUE.md` back-to-back without stopping to ask questions or suggest a new chat; on any minor choice, pick the `👉 Recommended:` option, log it in `SESSION_STATE.md`, and keep going until your ready queue is empty or context reaches the hard ~80–85% ceiling.
  - **Nightrun = queue top-down (single list):** there is no separate nightrun list - the nightrun is simply the `docs/QUEUE.md` queue walked top-down (ready rows first, then blocked/held, then the shipped archive). `scripts/gen-progress.js` renders the queue table (the progress report shows only the queue).
  - **Outside Nightrun** (normal interactive chats, after `sync all tickets`, or after completing a manual single ticket), **always tell the user proactively when it is smart to start a new chat** (e.g., after finishing a ticket/slice, after Plan-mode sync before Act mode, before pivoting to an unrelated domain, or when context reaches ~65–75%+).
- Keep `blender-mcp` disabled unless running a dedicated 3D prop conversion session.

## Never Touch
- `dist/`, `vendor/`, generated base64 `.js` under `assets/textures/` or `assets/models/` (except via their official build scripts `embed-textures.js` / `convert-3d-model.js` by Dev 2), `assets/sprites/**` PNGs, and untracked asset folders (`assets/sfx/`, `assets/sprites/overlays/`).
- **Visual Self-Check Gate (3D, Terrain, Shaders & UI Layout):** For any ticket that changes 3D geometry, terrain/shorelines, materials/shaders, or UI layout, **open `index.html` in a WebGL-capable browser (or Cline's browser tool), take 1 screenshot of the affected view, and visually inspect it yourself** before marking the ticket done—checking specifically for black/inverted faces, degenerate normals, z-fighting, missing tiles, or misaligned seams. Save the verified screenshot sample to `tools/progress/previews/<ticket>-<slug>.png` and include/attach it in your wrap-up (without pausing Nightruns for sign-off). **Never take a baseline screenshot when the user already showed the bug, and cap screenshot capture at 2 attempts:** if headless Chrome hangs or fails twice, stop debugging Chrome immediately, delete any temp capture script, verify with `node scripts/smoke-test.js`, and hand off for F5 review. (Do not revive the retired `eb095ec` batch F5-shot pipeline.)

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

## Progress Report Rule (per activity / ticket)
- Regenerate the progress report whenever work starts or ships: `node scripts/gen-progress.js` (also runs inside `node scripts/bump-version.js <tag> ["Codename"]`, so version bumps refresh it automatically) — outputs `tools/progress/progress.txt` + `tools/progress/progress.html`.
- Keep `tools/progress/dev1-status.js` / `tools/progress/dev2-status.js` current (working ticket, next tickets, shipped list, `mergeRecommended`); `gen-progress.js` derives everything else from git, `docs/QUEUE.md`, and `src/version.js`.
- View it anytime: `Progress.bat` (opens `progress.html`) or `type tools\progress\progress.txt`.

## Git Commit & Milestone Sync (D260)
- **Every verified change:** Stage only explicitly touched paths (`git add <files>`, never `git add -A`, never `dist/` or untracked assets) and run `git commit` on your own branch (`main` for Dev 1, `dev2-media` for Dev 2).
- **Session wrap-up (every session):** Always try to finish your current task properly before wrapping up — verify changes (smoke test / audit where applicable), delete temp scratch files, commit cleanly with explicit paths, and update `docs/QUEUE.md` + `SESSION_STATE.md`. Never leave half-finished edits unmarked; if something must stop partway, mark it honestly in `docs/QUEUE.md` and record the exact next step in `SESSION_STATE.md`. Then clearly tell the user when it is a good time to start a new chat (with a short 3–5 line handoff prompt).
- **Milestone / session-end sync (token-efficient — not on every edit):** Push your own branch (`git push -u origin <branch>`). Merge `dev2-media` into `main` only when the user asks or at milestone close-out (aborting and reporting on conflict; never `--force`).
