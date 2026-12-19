# DECISIONS ARCHIVE — Retired & Historical Notes

This file collects retired/historical material extracted from the original monolithic `.clinerules` file and session logs, per Part A of the 2026-12-19 cleanup.

---

## 1. IMPROVEMENTS.txt History (Retired 2026-12-18)

> ⚰ **retired (deleted 2026-12-18, Patrick's decision: it stays gone).** It was the shared Antigravity handoff inbox; its old contents live in git history and are already routed. `docs/IMPROVEMENTS_GEMINI.md` is the one improvements record now — never recreate this file unless Patrick asks for it.

**Original purpose**: Served as the inbox for external handoffs (Antigravity). All items have been routed into epics/decisions/bibles. The current improvements mirror is `docs/IMPROVEMENTS_GEMINI.md` (read-only mirror of the Google Doc “IMPROVEMENTS_GEMINI — Redraft”).

---

## 2. Retired D113 / D114 — 2D Mannequin & Layer Rules (Superseded by D126)

> **Retired under D121 (superseded by D126, kept for history) — two shared base bodies (D113, 2026-12-17):** the party is built on **two featureless naked mannequins** — **Body A** (male: kael · torin · soren · bram → `assets/sprites/bases/body_a/`) and **Body B** (female: lyra · vesper → `assets/sprites/bases/body_b/`). The six per-hero painted bodies are retired; every hero is a body + a layer stack.

> **Retired under D121 (kept for history) — layer assets (D114):** hair, hood, the two shared outfit sets (`outfit_a` / `outfit_b`) and the 18 gear overlays are **separate per-frame PNGs** on the body frame's own canvas and origin (48×60 world / 66×78 battle, `assets/sprites/overlays/`), never cropped, re-centred or feet-lined on their own. Stack: `body → hair → outfit → hood → armor → accessory → shield → weapon`.

> `src/render/heroSprites.js` procedural bodies are **scratch** — the shipped hero art is the two Comfy body PNGs via `spriteAssets.js` → `SPRITE_OVERRIDES`; its palette-driven **code wardrobe** (outfit · hair · hood) stays the fallback for every layer that has not landed yet, and it is **mandatory** while the base body is naked.

> Style sheets (D89) must therefore show the **real Comfy body PNG** with the code wardrobe / gear layers on top — not the vector scratch body. *(3D style sheets, E35: the real three.js scene; the spike page may show a code-built placeholder mannequin (D89/D140), but every mesh that ships comes from a Blender script and is signed off on the sheet before wiring.)*

**Superseded by**: D126 (one universal hero rig, identity by palette tint), D127 (weapon-family gear meshes), D140 (Blender Python mesh scripts). The 2D layer system is retired; all hero art now flows through the 3D pipeline.

---

## 3. Old v0.7.15–v0.8.x Patch History (Condensed)

Key milestones extracted from session logs (`docs/archive/SESSION_LOG_ARCHIVE.md`) and `docs/ROADMAP.md`:

| Version | Codename | Summary |
|---------|----------|---------|
| `v0.7.15-alpha.001` — `v0.7.15-alpha.005` | Iron Ledger | HUD pass (compact enemy nameplates, catch odds in button, battle menu always expanded on desktop), SFX bible created (`docs/SFX_BIBLE.md`), 33 live keys + 2 aliases, 69 planned files. |
| `v0.7.16-alpha.001` | (E36 — Achievements) | Achievement system added (`src/data/achievements.js`), skill-tree points = achievement count only. |
| `v0.8.0` → `v0.8.14` | Phenomena / Clear Sight / etc. | Progressive 3D pivot: E35-L2 (renderer core + first scripted hero mesh), L3 (battle 3D replaces `battleCanvas.js`), L4 (world 3D planned). Camera presets locked (battleDiorama yaw −18°, pitch 17°; worldDiorama pitch 52°). Embedded texture pipeline (D156). F5 checklist gets pictures (`docs/f5-checklist.html`, `scripts/f5-shots.js`). Timelapse rule amended (on explicit request only). |

*Full session-by-session log retained in `docs/archive/SESSION_LOG_ARCHIVE.md`.*

---

## 4. Old Timelapse Details (Amended 2026-12-18)

> **Timelapse (D214, user instruction 2026-12-18 — amended 2026-12-18: on explicit request only)**
> - **Amendment (user instruction 2026-12-18):** the assistant launches **no** headless browser of its own accord — a timelapse shot is captured **only** when the user explicitly asks for one. The normal step hand-off is the short *what to look at* list (the `F5` check is the user's).
> - **On request, a verified step leaves two shots.** After each step that passes its check (a preview sheet, a wired change), capture BOTH the preview page and the battle screen with `node scripts/capture-shot.js <target> <session>` → `docs/timelapse/<date>-<session>-<nn>.png` (headless Edge, Chrome fallback, zero deps, auto-creates the folder and numbers the shot). `<session>` is the session slug (e.g. `straight-horizon`); the folder is the running record of how the look moves — never edit or delete a shot, just add the next number.
> - **When:** after the step is verified (`node scripts/smoke-test.js` / `validate-art.js` PASS) and before the version bump; the shots are part of the hand-off, never an `index.html` asset and never copied into `dist/`.
> - **Extra flags:** `--width=960 --height=460` (defaults), `--budget=3000` (headless virtual time in ms — raise it for a slower page), `--out=<file.png>`, `--browser=<path to msedge.exe / chrome.exe>`, or the `CAPTURE_BROWSER` env var.

**Previous (pre-amendment) behavior**: Automatic capture after every verified step; now strictly opt-in.

---

*End of archive. Active rules live in `.clinerules/01-core.md`, `.clinerules/02-3d-art-audio.md`, `.clinerules/03-afk-release.md`.*