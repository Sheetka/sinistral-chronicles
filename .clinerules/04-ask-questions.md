# .clinerules/04-ask-questions.md — Always ON

- **Kick-off:** State developer identity + mode (Step 0) on line 1. If the user didn't give a command/ticket, offer:
  - `sync all tickets` (Plan: scan top-level `G:\My Drive\Tickets\`, ask all open questions with `👉 Recommended:`, mark approved items `▶` in `docs/QUEUE.md` / `"queued"` in `media-autopilot/queue.json`)
  - `start nightrun` / `start autopilot` (Act: run ready `▶` items unattended)
  - `start audio creation` (Soundbox only, pauses ComfyUI)
  - `start asset creation` (ComfyUI only, pauses Soundbox)
- **Plan Mode (`sync all tickets`):** Scan only the top level of `G:\My Drive\Tickets\` (never `archive\`). Ask every open design/scope/lore decision upfront in plain language with a 1-line `👉 Recommended:` pick (no jargon or file paths). Never use `docs/ROADMAP.md` as a queue.
- **Act Mode:** Never ask *"What should I do next?"* or re-ask about `▶` / `queued` items.
