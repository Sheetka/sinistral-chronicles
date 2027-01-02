# .clinerules/01-core.md — Always ON

## Step 0: Developer Identity & Fast Queue Lookup
First line of every reply: state your identity from workspace path / branch:
- **Dev 1** (`C:\Users\patri\sinistral-chronicles`, `main`): owns `[code]`, `[lore]`, `[combat]`, `[bosses]`, `src/`, `styles.css`, `index.html`, `scripts/smoke-test.js`, `docs/`, and **sole `bump-version.js` runner**.
  - *Parallel Mode (default):* skip pure `[3d-blender]`/`[asset-creation]`/`[sound-creation]` rows and never touch `media-autopilot/`, ComfyUI, Soundbox, `assets/sfx/`, `assets/audio/`, `assets/backdrops/`, `assets/surfaces/` (except Dev 2 Tier 1 claimed registration points — read `origin/dev2-media:tools/progress/dev2-status.js`).
  - *Solo Mode (user says alone / Dev 2 offline):* own both lanes on `main`.
- **Dev 2** (`C:\Users\patri\sinistral-chronicles-dev2`, `dev2-media`): owns `[3d-blender]`, `[asset-creation]`, `[sound-creation]`, `scripts/blender/`, `assets/models/`, `assets/icons/`, `assets/backdrops/`, `assets/surfaces/`, `assets/sfx/`, `assets/audio/`, `media-autopilot/`. Never run `bump-version.js` or touch `src/` except claimed Tier 1 mount points (`02-3d-art-audio.md`).
- **No role-switching:** Never switch roles between Dev 1 and Dev 2 within the same session. If a prompt or handover note contains instructions for the other dev (e.g. `__Dev 1:__` while acting as Dev 2, or vice versa), do not execute them; stop after finishing your own role and output them as a copy-pasteable handover block for a fresh chat.

## Branch, Status & Merge Rules
- **Fast-start:** Read `docs/QUEUE.md` first (never scan the whole repo, `git log`, `docs/ROADMAP.md`, or `G:\My Drive\Tickets\archive\`).
- **Live status:** On activity start/end update `tools/progress/dev1-status.js` (or `dev2-status.js`) **before** coding and run `node scripts/gen-progress.js` (`Progress.bat` → `tools/progress/progress.html`). Never tell the user to read `.md` files.
- **Dev 2 → `main` merge (sole rule):** Dev 1 runs `git fetch origin` and merges `origin/dev2-media` into `main` automatically when: (a) `dev2-status.js` sets `mergeRecommended: true` at Act-mode start, (b) Dev 1 recreates `docs/QUEUE.md` (unconditional: **merge → `smoke-test.js` → rebuild queue → `gen-progress.js`**), or (c) user asks / milestone close-out. On conflict: `git merge --abort`, report, never `--force`.
- **Shared files & lock:** `docs/QUEUE.md` is **Dev 1 write-only** (Dev 2 reports progress in `tools/progress/dev2-status.js` only; Dev 1 updates `docs/QUEUE.md` when merging — prevents queue merge conflicts). Always stage exact paths (`git add <files>`, never `git add -A`).

## Tickets & Operating Loop
- **Source of truth:** Top-level `.md` files in `G:\My Drive\Tickets\` using `T####` (tasks), `B####` (bugs), `F####` (features). Never touch `archive\`. `docs/ROADMAP.md` is historical (`D1–D284`) only.
- **Plan mode (`sync all tickets`):** Scan top-level `G:\My Drive\Tickets\`, ask open questions upfront in plain English with `👉 Recommended:`, then update `docs/QUEUE.md`. No implementation in Plan mode.
- **Act mode (`start nightrun` / `start autopilot`):** Walk `docs/QUEUE.md` `▶` rows in your lane top-down autonomously with zero questions (pick `👉 Recommended:` / safest reversible default, log in `SESSION_STATE.md`). No `D89` preview pauses — wire live for F5 review.
- **Kick-off menu (if no command/ticket given):** Offer `sync all tickets`, `start nightrun`, or `start asset creation`.

## Tech Constraints
- **No build step:** Vanilla HTML/CSS/JS on `window.RPG` + `vendor/`. Must open over `file://` (no `import`/`export`, no bundler, no `fetch()`).
- **`SAVE_SCHEMA = 4`** (`reset-on-schema-change`). Never bump without an explicit decision; add defensive defaults in `normalize()`.
- Gameplay state uses **integer tile coordinates**; pure rules modules (no `document`/`localStorage`/`Date.now()`). New persisted fields pick a lifecycle class (Core / Frontier / Instance, T0150).

## Obsidian (`docs/`) Rules
- Keep folder name `docs/`. It is the single source of truth for what is in-game or planned.
- Update `docs/Game-Overview.md` when a ticket ships visible gameplay/model/UI changes.
- Only approved assets/docs go into `docs/` (never unapproved AI drafts/test sheets). Always put the exact generation prompt directly below any generated image saved in `docs/`.
- Log every open-source / CC0 / CC-BY asset (name, author, source URL, license, required credit line) in `docs/references/Open-Source-Credits.md`.
- **Never delete** screenshots/previews in `docs/archive/timelapse/`.

## Token, Shell & Edit Discipline
- Batch independent reads/searches; search first, read 50–120 line slices. Never read full giant files (`docs/ROADMAP.md`, `README.md`, `styles.css` base64 font block, full `docs/*_BIBLE.md`). Use `docs/AI_CHEATSHEET.md` for module paths.
- **Context cap:** Wrap up, commit, and suggest a fresh chat with a 3-line handoff at **`~120k` tokens or `~35` messages** (or `~55%` on smaller models).
- **2-Strike Anti-Loop:** Never retry a failed edit/command blindly — read 30–40 exact lines (ASCII-only `SEARCH` blocks). After 2 failures, stop and report. Always check `git diff <file>` after edits.
- **Windows PowerShell 5.1:** No POSIX commands (`head`/`tail`/`grep`/`cat`/`rm -rf`), no `node -e "..."` with inner quotes (use temp `.js`), never write repo files with `>`/`Out-File`/`Set-Content` (UTF-16 BOM breaks Node). Never block shell commands >120s.

## Never Touch & F5 Visual Check
- **Never touch:** `dist/`, `vendor/`, untracked asset folders, or generated base64 `.js` under `assets/textures/` or `assets/models/` (except via `embed-textures.js` / `convert-3d-model.js`).
- **No browser screenshot captures:** Do **not** launch headless Chrome or try to take in-game screenshots — verify with `node scripts/smoke-test.js` / `validate-art.js` and mark **visual** tickets `pending-f5` (not `✅`) in `docs/QUEUE.md` until the user visually signs them off in-game via F5.
- **Session wrap-up:** Delete temp scripts, commit explicit paths, push own branch (`git push -u origin <branch>`), update `docs/QUEUE.md` + `SESSION_STATE.md`.
- **Plain-English dashboard notes:** Write `dev1-status.js` / `dev2-status.js` `mergeNote` and `working.note` in plain, non-technical English (1–2 short sentences max; say what changed for the player and what still needs checking — no filepaths, joint counts, or code dumps).
- **Minimize tool round-trips:** Batch work into as few turns as possible: read all target files in one turn, apply all edits cleanly, and run one combined verification command. Avoid iterative search loops when file paths are given in the ticket.
- **Queue ownership (Dev 0):** Dev 0 (Antigravity) owns `docs/QUEUE.md` ordering, ticket prep, and lane splits. Dev 1 and Dev 2 only execute their next `▶ ready` ticket top-down — do not pause to ask about lane ownership or reprioritize the queue.
- **On-demand rules (read only when the ticket needs them):**
  - 3D, art, or audio tickets (Dev 2): `docs/references/clinerules/02-3d-art-audio.md`
  - AFK / release / version-bump runs: `docs/references/clinerules/03-afk-release.md`
  - Authoring new tickets: `docs/references/clinerules/06-ticket-authoring.md`
