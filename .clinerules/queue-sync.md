# Queue Sync Terminology

- **"Refresh the queue" / "Refreshing the queue" (Dev 2):** Means `Dev 2` (`dev2-media`) should merge `origin/main` into `dev2-media` (to pull the latest `docs/QUEUE.md` updates from `Dev 1`) and/or scan `G:\My Drive\Tickets\` for any new `Dev 2` tickets.
- **Show Next 10 Queue Items:** Whenever `Dev 1` generates/syncs the queue or `Dev 2` refreshes the queue, output (in **Act** mode) a clean list of the **next 10 ready items** in their respective queue.
- **Handover Prompt:** At the end of every completed task or session, always include a brief, copy-paste-ready **Handover Prompt** for the next chat summarizing current branch/status and the immediate next step.
- **Prioritize Bugfixes First:** When generating or syncing `docs/QUEUE.md`, try to place ready bugfix tickets (`B####`) first in the lane queue whenever dependencies allow.
- **Flag Status Clearly:** Use `✅` for steps/tasks that succeeded, and visibly flag any blocked, incomplete, or failed step/header with `⚠️` or `⛔` (never present a partially completed run simply as `Completed`).
- **Important Notes at the End:** Always end every message with a short **Important Notes** section highlighting anything critical (blockers, caveats, missing assets, skipped steps, or decisions needed).
