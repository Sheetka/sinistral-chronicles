# .clinerules/03-afk-release.md — Toggle ON for AFK / night-shift / release sessions

## Roadmap-autonomous protocol (D155 → D259)

When the user says they are going **AFK / night-shift** (or switches autopilot on for the night), the assistant walks the roadmap's **`## Autopilot list`** top-down and takes every **▶** row unattended — no new chat, no waiting for a fresh plan between items. There is no separate autopilot list: readiness lives on the roadmap items themselves (**D259**, 2026-12-19 — D162 / D163 superseded).

### Readiness marks (D259)
- **▶ runs unattended** — every decision answered, `Depends on` ✅, no style-sheet / sign-off / keyboard gate.
- **✋ needs the user** — an open decision, a style-sheet sign-off, an at-the-keyboard pick, an `F5` check. **Never run a ✋ item unattended.**
- **⛔ waits on a dependency** — skip it and note it in the hand-off.

### Loop per ▶ item
1. Implement the epic.
2. `node scripts/smoke-test.js` PASS.
3. `node scripts/bump-version.js <tag> ["Codename"]`.
4. `README.md` log line + roadmap header / ✅ / session-log entry ending in **Next:**.
5. `git commit`.
6. Next ▶ row.

### Filing rule (D259)
Every filing pass keeps **at least 2 ▶ rows standing ahead of the first ✋ gate** — split a new epic's no-decision layers (data → engine → UI) into ▶ rows ahead of its style-sheet / sign-off part (✋); if no ▶ row exists, the pass names the next no-decision slice instead.

### Hard stops (end the run + write hand-off)
- Missing / ambiguous decision that blocks the item (never guess saves, balance, or architecture).
- Smoke test fails twice on the same block.
- Chat close to length / token limit.
- Item needs something on the never-touch list.
- The next row is ✋ or ⛔ and nothing ▶ stands above it.

### Never touch unattended
- PNG assets under `assets/sprites/**` (Comfy art).
- User's untracked asset folders (`assets/sfx/`, `assets/sprites/overlays/`).
- `dist/`.
- `scripts/build-standalone.js` (only on explicit request).
- `SaveManager.SAVE_SCHEMA` unless the item's own recorded decision requires the bump.
- Any open design decision.

### Hand-off at end of run
One message — every shipped tag + commit, every item left and why the run stopped, what still needs user `F5` and which `D`-number sign-offs are pending, and the next-session line.

---

## Versioning & Save Policy
- **Version numbers are assistant-owned** (user decision 2026-12-16): the user never edits them. `RPG.VERSION.tag` lives in `src/version.js`; the assistant picks the bump and codename and does the whole pass.
- **Which bump:** `patch + 1` per shipped epic inside the current train (`0.7.0` → `0.7.1` → `0.7.2`); `minor` bump only when the roadmap's release train changes (`0.8.0` = first playable Phenomena, E4+E5); the 3-digit build stays `001` unless a same-patch hotfix ships. Docs-only sessions and epic layers that ship nothing visible get **no** bump.
- **How:** `node scripts/bump-version.js <tag> ["Codename"]` rewrites `src/version.js` (all 7 fields) + every `?v=` query string in `index.html` (one per `<script src>` tag + `styles.css` — 52 today) + the visible `<span id="version-tag">` span, and refuses to write unless the counts match. Then write the `README.md` changelog line and the `docs/ROADMAP.md` header/✅ yourself, and state the new tag in the hand-off. `node scripts/smoke-test.js` asserts every `?v=` spot + the span equal `RPG.VERSION.tag`, so a missed spot fails the test.
- **A bump never touches `SAVE_SCHEMA`** — never bundle a save wipe into a version bump.
- Saves live in `localStorage` under `sinistral.save.v1` (+ `.backup` slot), managed by `src/engine/saveManager.js` (`RPG.Engine.SaveManager`).
- `SaveManager.SAVE_POLICY = "reset-on-schema-change"` (since `v0.7.0`, schema 2): **only a `SAVE_SCHEMA` change wipes saves** — a `RPG.VERSION.tag` bump keeps them, so every persisted field needs a defensive default in the rehydrate path (a missing key must never throw).
- `SaveManager.STALE_SAVE_POLICY = "delete"` controls stale save treatment on boot.
- Snapshots are durable-only (`RPG.Engine.Party.serialize/rehydrate`, `TileWorldEngine.serialize/restore`); never persist transient state (animations, paths, toasts) and never save mid-battle.
- `SaveManager` API stays Promise-based (`peek/save/load/clear/exportCode/importCode`). Dev Tools has Save Now / Copy Save Code / Import Code / Delete Save.

---

## Release Build
- Only run `node scripts/build-standalone.js` when the user explicitly asks for a release build.

---

## Timelapse (D214 — on explicit request only)
- Assistant launches **no** headless browser of its own accord. A timelapse shot is captured **only** when the user explicitly asks.
- On request: after each verified step (`smoke-test.js` / `validate-art.js` PASS), capture BOTH the preview page and the battle screen with `node scripts/capture-shot.js <target> <session>` → `docs/timelapse/<date>-<session>-<nn>.png`. Shots are part of the hand-off, never an `index.html` asset and never copied into `dist/`.