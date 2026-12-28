# .clinerules/06-ticket-authoring.md — Always ON

- **Authorized:** Create new tickets at the top level of `G:\My Drive\Tickets\` when asked (`make a ticket for…`, `write up T####/B####/F#### for…`). Never edit/overwrite existing tickets or touch `G:\My Drive\Tickets\archive\`.
- **Auto-Prefix:** Automatically choose the prefix from the request content: `B####` for **Bugs** (broken behavior, regressions, crashes, fixes), `F####` for **Features** (new functionality, gameplay, UI, or content), and `T####` for **Tasks** (refactors, tech debt, tooling, docs, setup, cleanup).
- **Naming:** `<Prefix>####-kebab-case-title.md` (next free 4-digit ID above the highest top-level ticket with that prefix). Title: `### [lane] <Prefix>#### — Title`.
- **Body:** Include `- **Owner:**`, `- **Status:** ready`, `- **Trigger / Execution Rule:**`, `- **Output Path:**`, `**Objective**`, `**Inputs & References**`, `**Acceptance Criteria**` (`- [ ]`), and `**Agent Prompt (Copy-Paste)**`.
- **Lane tags:** `[code]`/`[lore]`/`[combat]`/`[bosses]` (Dev 1 → `docs/QUEUE.md`), `[3d-blender]` (Dev 2 → `docs/QUEUE.md`), `[asset-creation]`/`[sound-creation]` (Dev 2/Solo → `media-autopilot/queue.json`).
- **Rules:** Ask open questions first with `👉 Recommended:` (or record `**Assumptions**` if told to use judgement). Creating a ticket does not queue it unless asked (`"queue it"`). Obey `02-3d-art-audio.md` media rules, then re-list `G:\My Drive\Tickets\` to confirm the file exists.
