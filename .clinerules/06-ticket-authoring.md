# .clinerules/06-ticket-authoring.md — Always ON

## Ticket Authoring (Cline may create tickets in G:\My Drive\Tickets\)
- **Authorized:** Cline creates new ticket files directly at the top level of `G:\My Drive\Tickets\` (Google Drive for Desktop mount, write access verified) whenever the user asks — no extra confirmation needed once the user has said what the ticket should cover.
- **Triggers:** `make a ticket for …`, `create tickets for …`, `add this to the ticket queue`, `write up T#### for …`.
- **Never:** overwrite, renumber, or edit an existing ticket unless the user explicitly asks; never create, move, or edit anything inside `G:\My Drive\Tickets\archive\`.

### Naming & Numbering
- Filename: `T####-kebab-case-title.md` (lowercase, hyphens, no spaces) — e.g. `T0100-linear-filtering-for-surface-textures.md`.
- Number: next free 4-digit `T####` above the highest ticket currently at the top level — list the folder first; as of 2026-12-25 the highest is `T0101`, so the next is `T0102`. Create multiple tickets in one pass as consecutive numbers.
- Title line uses the short form like existing tickets: `### [lane] T102 — Title`.

### Required Body (mirror T0100 / T0101 exactly)
    ### [lane] T### — Title
    - **Owner:** Cline (Dev 1 lane) | Blender / Dev 2 (`dev2-media`)
    - **Status:** ready (<lane> queue)
    - **Trigger / Execution Rule:** <lane> queue
    - **Output Path:** `C:\Users\patri\...`

    **Objective**
    <one paragraph, plain language, what changes and why>

    **Inputs & References**
    - <exact files / docs / ticket IDs>

    **Acceptance Criteria**
    - [ ] <verifiable outcome>
    - [ ] <verification step: smoke test / audit / re-export / status file>

    **Agent Prompt (Copy-Paste for Cline | Dev 2)**
    ```text
    <one-paragraph self-contained prompt referencing the T### ID>
    ```

### Lane Tags
| Tag | Owner | Consumed by |
|---|---|---|
| `[code]` `[lore]` `[combat]` `[bosses]` | Dev 1 (Cline) | `docs/QUEUE.md` |
| `[3d-blender]` | Dev 2 (`dev2-media`) | `docs/QUEUE.md` |
| `[asset-creation]` `[sound-creation]` | Dev 2 / Dev 1 Solo | `media-autopilot/queue.json` |

### Rules
- **Ask first:** ask every open design / scope / lore question before writing the ticket, each with a one-line `👉 Recommended:` pick (per `04-ask-questions.md`). If the user says "just make it" / "use your judgement", pick the recommended answer and record it under an **Assumptions** line inside the ticket.
- **No auto-queue:** creating a ticket does not queue it. It becomes ready via the normal Plan-mode pass (`▶` row in `docs/QUEUE.md`, or `queued`/`eligible` in `media-autopilot/queue.json`) or immediately when the user says "queue it" (then `queued` = `eligible`, no second promotion step).
- **Media tickets obey the locked style rules:** no 2D monster cutouts, no pixel art; ComfyUI is only for painted backdrops/surfaces and dialogue busts; never run ComfyUI and Soundbox simultaneously.
- **Verify after writing:** re-list `G:\My Drive\Tickets\`, confirm each new file exists at the top level with the correct name, then report the new `T####` IDs (and note Drive sync status) to the user.
- Ticket files never live in the repos — `G:\My Drive\Tickets\` is the only source of truth.