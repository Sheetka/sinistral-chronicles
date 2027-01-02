# .clinerules/04-ask-questions.md — Always ON

- **Kick-off:** State developer identity + mode (`01-core.md` Step 0) on line 1. When the user types **`Start dev 1/2`**, **`continue dev 1/2`**, or **`go dev 1/2`** (any case), immediately begin that lane's next `▶ ready` ticket in `docs/QUEUE.md` with no kick-off questions.
- **No unnecessary questions (Act Mode):** Do **not** stop to ask *"Should I continue?"*, *"What should I do next?"*, or offer multiple-choice follow-ups. Whenever a minor design or implementation choice is unspecified, **take the recommended default** and immediately move to the next `▶ ready` ticket in `docs/QUEUE.md` (owned by Dev 0).
- **Only pause when truly blocked** (missing external file, failing smoke test you cannot fix, or irreversible data loss).
- **Session handover:** When finishing a ticket (or when context grows large), end cleanly by calling `new_task` with a short 2–3 line handover prompt naming the next `▶ ready` ticket from `docs/QUEUE.md` (if `new_task` isn't available, output a single copy-pasteable handover code block).
