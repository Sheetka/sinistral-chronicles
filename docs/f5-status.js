window.F5_STATUS = {
  "generatedAt": "2026-12-24",
  "newestBuild": {
    "tag": "v0.8.49-alpha.001",
    "name": "Square Bag"
  },
  "nightrunOrder": [
    "pick (locked in the footer); stop when the ready lane is empty or context hits ~80–85%. PARALLEL mode — Dev 1 takes [code]/[lore] rows only; Dev 2 runs the 3D lane block below on dev2-media. All Soundbox/ComfyUI generation stays parked ⏸ until a dedicated audio session — but T67 music-engine code and T68 mastering tooling are Dev 1 [code] and ARE in scope. Locked nightrun order (2026-12-24): T65",
    "T56",
    "T60",
    "T55-B",
    "T22",
    "T34",
    "T35",
    "T01",
    "T03",
    "T04",
    "T07",
    "T16-Boss",
    "T23",
    "T24",
    "T26",
    "T28",
    "T29",
    "T30",
    "T68",
    "T67"
  ],
  "dev1": {
    "lane": "code/UI/lore",
    "branch": "main",
    "mode": "parallel",
    "updated": "2026-12-24",
    "working": {
      "ticket": "T68",
      "title": "Master BGM loop-wrap & mastering CLI",
      "note": "scripts/master-bgm-loops.js: silence trim → equal-power wrap → −2.5 dB mid-scoop @ ~450 Hz → two-pass loudnorm −15 LUFS / TP −1.0 → stereo Ogg Vorbis 44.1 kHz; detects missing ffmpeg",
      "since": "2026-12-24"
    },
    "next": [
      "T68",
      "T55-B",
      "T22"
    ],
    "titles": {
      "T55-B": "Architecture readability (wall/fence breaks, piers, trim)"
    },
    "shipped": [
      {
        "tag": "v0.8.49-alpha.001",
        "name": "Square Bag"
      },
      {
        "tag": "v0.8.49-alpha.001",
        "name": "Melodic Resonance"
      },
      {
        "tag": "v0.8.48-alpha.001",
        "name": "True Measure"
      }
    ]
  },
  "dev2": {
    "lane": "3D, Audio & Backdrops",
    "branch": "dev2-media",
    "mode": "dev2-media",
    "updated": "2026-12-23",
    "working": {
      "ticket": "T54",
      "title": "NPC silhouette meshes (mesh half)",
      "note": "Dev 2 progress recovered from dev2-media SESSION_STATE.md (no f5-status.dev2.js posted yet)",
      "since": "2026-12-23"
    },
    "next": [
      "T54",
      "T32",
      "T37-Slice B"
    ],
    "titles": {},
    "shipped": [
      { "ticket": "T58", "title": "Hero walk rebuild" }
    ],
    "mergeRecommended": true,
    "mergeNote": "5 commit(s) on dev2-media are not in main yet"
  },
  "queue": [
    {
      "o": 1,
      "t": "Ticket 63",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Fix invisible surface textures — merged groundMesh groups tiles by colour hex (byColor in world3d.js:454)…",
      "dep": "—",
      "working": false
    },
    {
      "o": 2,
      "t": "Ticket 62",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Elcid east exit + new-game spawn — town's east gate elcid_woods_gate (58,29,w2,h3) goes to instance_woods;…",
      "dep": "—",
      "working": false
    },
    {
      "o": 3,
      "t": "Ticket 61",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Party follower snake facing — followers in world.partyChain[] get facing from leader only; add yaw derived…",
      "dep": "—",
      "working": false
    },
    {
      "o": 4,
      "t": "Ticket 64",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Toasts inside game screen frame — .banner-stack currently position: absolute; top:68px; left:12px; move…",
      "dep": "—",
      "working": false
    },
    {
      "o": 5,
      "t": "Ticket 65",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Match NPC scale to player (scene-aware scale) — hero keeps WORLD_HERO_SCALE 1.7 on the zoomed-out…",
      "dep": "—",
      "working": false
    },
    {
      "o": 6,
      "t": "Ticket 56",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Fix empty F5 dashboard + commit Review.bat/f5-review.js — docs/f5-checklist.html:371 has unguarded…",
      "dep": "—",
      "working": false
    },
    {
      "o": 7,
      "t": "Ticket 66",
      "g": [
        "[sound-creation]"
      ],
      "l": "dev2",
      "s": "⏸",
      "open": true,
      "title": "—|BGM loops, 3 variants per track.",
      "dep": "—",
      "working": false
    },
    {
      "o": 8,
      "t": "Ticket 67",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Music engine (src/engine/music.js) — seamless looping, _v1.._v3 option picking, ~1.0 s equal-power…",
      "dep": "—",
      "working": false
    },
    {
      "o": 9,
      "t": "Ticket 68",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "—|Master BGM loop-wrap & mastering CLI (scripts/master-bgm-loops.js, ffmpeg: silence trim → equal-power…",
      "dep": "—",
      "working": true
    },
    {
      "o": 10,
      "t": "Ticket 55",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Procedural surface textures — replace the 4 ComfyUI surface PNGs (grass_moss, forest_leaflet, plaza_slab,…",
      "dep": "—",
      "working": false
    },
    {
      "o": 11,
      "t": "Ticket 57",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Mark/Achievement + Ledger toasts to top-left — .banner-stack right:16px → left:16px, align-items →…",
      "dep": "—",
      "working": false
    },
    {
      "o": 12,
      "t": "Ticket 59",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Overworld camera zoom out + bigger hero — projection.js: worldDiorama.distance 32 → 42, WORLD_HERO_SCALE…",
      "dep": "—",
      "working": false
    },
    {
      "o": 13,
      "t": "Ticket 21",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Ticket hygiene leftovers — delete 193-byte docs/IMPROVEMENTS_GEMINI.md stub; verify/slim docs/ROADMAP.md +…",
      "dep": "—",
      "working": false
    },
    {
      "o": 14,
      "t": "Ticket 58",
      "g": [
        "[3d-blender]"
      ],
      "l": "dev2",
      "s": "✅",
      "open": false,
      "title": "—|Dev 2 lane — Hero walk rebuild: scripts/blender/hero_rig.py walk clip → LINEAR tangents, symmetric ±~30°…",
      "dep": "—",
      "working": false
    },
    {
      "o": 15,
      "t": "Ticket 58",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "Ticket 58 (Dev 2 model)|Dev 1 lane (blocked) — walk-code clean-up in units.js: remove/simplify…",
      "dep": "Ticket 58 (Dev 2 model)",
      "working": false
    },
    {
      "o": 16,
      "t": "Ticket 52",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Exact 2× map (nightrun #1).",
      "dep": "—",
      "working": false
    },
    {
      "o": 17,
      "t": "Ticket 43",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Monster revert (nightrun #2).",
      "dep": "—",
      "working": false
    },
    {
      "o": 18,
      "t": "Ticket 44",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 19,
      "t": "Ticket 45",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 20,
      "t": "Ticket 47",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "after T52|",
      "dep": "after T52",
      "working": false
    },
    {
      "o": 21,
      "t": "Ticket 53",
      "g": [
        "[code]",
        "[3d-blender]"
      ],
      "l": "dev2",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 22,
      "t": "Ticket 54",
      "g": [
        "[3d-blender]",
        "[code]"
      ],
      "l": "dev2",
      "s": "✅ code half / ▶ mesh half (Dev 2 in progress)",
      "open": true,
      "title": "Dev 2 (or Dev 1 Solo)|Code half",
      "dep": "Dev 2 (or Dev 1 Solo)",
      "working": true
    },
    {
      "o": 23,
      "t": "Ticket 33 (code half)",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 24,
      "t": "Ticket 55-A",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Ground & material hierarchy implemented: 4 surface textures wired to tile kinds (meadow→grass/moss,…",
      "dep": "—",
      "working": false
    },
    {
      "o": 25,
      "t": "Ticket 60",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Fix Global Bag & Shop Slot Grid Layout — despite Ticket 16 (v0.8.28-alpha.001) being marked shipped, the…",
      "dep": "—",
      "working": false
    },
    {
      "o": 26,
      "t": "Ticket 61-lore",
      "g": [
        "[lore]"
      ],
      "l": "dev1",
      "s": "⛔",
      "open": true,
      "title": "Ticket 38|Yesod's Relay & Cave Projection lore — blocked until T038 (Yesods discovery gate) ships; do not add…",
      "dep": "Ticket 38",
      "working": false
    },
    {
      "o": 27,
      "t": "Ticket 55-B",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "Architecture readability (wall/fence breaks, piers, trim)",
      "dep": "—",
      "working": false
    },
    {
      "o": 28,
      "t": "Ticket 55-C",
      "g": [
        "[3d-blender]"
      ],
      "l": "dev2",
      "s": "✅",
      "open": false,
      "title": "—|Secondary massing on the 9 bld_* models via bld_kit.py → convert-3d-model.js, plus T31b's # wall coping.",
      "dep": "—",
      "working": false
    },
    {
      "o": 29,
      "t": "Ticket 20",
      "g": [
        "[code]",
        "[lore]",
        "[3d-blender]"
      ],
      "l": "dev2",
      "s": "✅",
      "open": false,
      "title": "—|5-Bible single source of truth: split LORE_BIBLE.md & 3D_BIBLE.md from GENERAL/ASSET, update…",
      "dep": "—",
      "working": false
    },
    {
      "o": 30,
      "t": "Ticket 22",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "—|Split scripts/smoke-test.js into scripts/smoke/*.js; isolate base64 Cinzel font into…",
      "dep": "—",
      "working": false
    },
    {
      "o": 31,
      "t": "Ticket 01",
      "g": [
        "[code]",
        "[3d-blender]"
      ],
      "l": "dev2",
      "s": "▶",
      "open": true,
      "title": "—|Instance street-level camera + DD2 toon ramp & lantern fog (",
      "dep": "—",
      "working": false
    },
    {
      "o": 32,
      "t": "Ticket 03",
      "g": [
        "[code]",
        "[3d-blender]"
      ],
      "l": "dev2",
      "s": "▶",
      "open": true,
      "title": "Ticket 02 ✅|E70 passive dodge/parry + numeric resistances; E40/E49/E63.",
      "dep": "Ticket 02 ✅",
      "working": false
    },
    {
      "o": 33,
      "t": "Ticket 04",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "Ticket 02 ✅|E50 right-click/long-press Active/Idle/Examine; E46 9 new life skills; E44 Warden's Task Board.|",
      "dep": "Ticket 02 ✅",
      "working": false
    },
    {
      "o": 34,
      "t": "Ticket 07",
      "g": [
        "[code]",
        "[3d-blender]"
      ],
      "l": "dev2",
      "s": "▶",
      "open": true,
      "title": "—|Codex, banter, essences, gamepad/keys, humor, Babel's Spine, Madness of Alifia.|",
      "dep": "—",
      "working": false
    },
    {
      "o": 35,
      "t": "Ticket 10",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "—|Slice A: music.js crossfader + jingle ducking; Slice B: diegetic Sheol stems.",
      "dep": "—",
      "working": false
    },
    {
      "o": 36,
      "t": "Ticket 16-Boss",
      "g": [
        "[lore]",
        "[bosses]",
        "[combat]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "Ticket 02|26 living human bosses & mini-bosses wired into lore.js & enemies.js.|",
      "dep": "Ticket 02",
      "working": false
    },
    {
      "o": 37,
      "t": "Ticket 23",
      "g": [
        "[code]",
        "[lore]",
        "[asset-creation]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "—|Code half ready for",
      "dep": "—",
      "working": false
    },
    {
      "o": 38,
      "t": "Ticket 24",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "—|11 overworld diorama effects — now keeps only animated effects (cloud shadows, Kael lantern glow, mist…",
      "dep": "—",
      "working": false
    },
    {
      "o": 39,
      "t": "Ticket 26",
      "g": [
        "[code]",
        "[sound-creation]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "—|Unblocked (Ticket 25 ✅): 5-spot Elcid routine + Pet/Playful Mode + lore L-15; SFX queued in…",
      "dep": "—",
      "working": false
    },
    {
      "o": 40,
      "t": "Ticket 28",
      "g": [
        "[code]",
        "[lore]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "—|Diegetic Seasonal Cosmic Audit / Forced Redraft wipe cycle preserving soul-bound Heirlooms & Codex unlocks.|",
      "dep": "—",
      "working": false
    },
    {
      "o": 41,
      "t": "Ticket 29",
      "g": [
        "[code]",
        "[lore]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "Ticket 02|10 anomalies + 5 mundane humans in code/lore (2D cutouts cancelled per Ticket 40; uses 3D mon_*…",
      "dep": "Ticket 02",
      "working": false
    },
    {
      "o": 42,
      "t": "Ticket 30",
      "g": [
        "[code]",
        "[lore]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "Ticket 02|8 Elcid Valley fauna in code/lore (2D cutouts cancelled per Ticket 40; uses 3D mon_* meshes).|",
      "dep": "Ticket 02",
      "working": false
    },
    {
      "o": 43,
      "t": "Ticket 31b (Remainder)",
      "g": [
        "[3d-blender]"
      ],
      "l": "dev2",
      "s": "✅",
      "open": false,
      "title": "—|Part 1",
      "dep": "—",
      "working": false
    },
    {
      "o": 44,
      "t": "Ticket 32",
      "g": [
        "[3d-blender]",
        "[code]"
      ],
      "l": "dev2",
      "s": "✅",
      "open": false,
      "title": "—|Low-poly models for Town Well, streetlamps, canal boats, signposts, grass tufts, market stalls, nodes,…",
      "dep": "—",
      "working": false
    },
    {
      "o": 45,
      "t": "Ticket 34",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "—|Chrome: pure CSS notched/double-frame borders (Recommended); vignette alpha ≈ 0.22 (Recommended).|",
      "dep": "—",
      "working": false
    },
    {
      "o": 46,
      "t": "Ticket 35",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "▶",
      "open": true,
      "title": "alongside/after T07 E80|Save schema: persist defensively on SAVE_SCHEMA = 4 (Recommended).",
      "dep": "alongside/after T07 `E80`",
      "working": false
    },
    {
      "o": 47,
      "t": "Ticket 37",
      "g": [
        "[3d-blender]",
        "[code]"
      ],
      "l": "dev2",
      "s": "✅ (Slice B), ✋ (Slice A)",
      "open": true,
      "title": "—|Slice B first: Woods/Peak perimeter silhouettes + actor rim readability.",
      "dep": "—",
      "working": false
    },
    {
      "o": 48,
      "t": "Ticket 05",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "⛔",
      "open": true,
      "title": "Pre-1 & T04|E45/E64 conviction mutations; 3 world lenses; smuggling vs 50% tax.|",
      "dep": "Pre-1 & T04",
      "working": false
    },
    {
      "o": 49,
      "t": "Ticket 06",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "⛔",
      "open": true,
      "title": "Tickets 03 & 05|Lantern fuel + Tether Dial; relics/shrines; nine circles; permadeath.|",
      "dep": "Tickets 03 & 05",
      "working": false
    },
    {
      "o": 50,
      "t": "Ticket 11",
      "g": [
        "[code]",
        "[lore]"
      ],
      "l": "dev1",
      "s": "⛔",
      "open": true,
      "title": "T07 & Pre-1|Blocked until T07 + Pre-1 ship.",
      "dep": "T07 & Pre-1",
      "working": false
    },
    {
      "o": 51,
      "t": "Ticket 12",
      "g": [
        "[code]",
        "[lore]"
      ],
      "l": "dev1",
      "s": "⛔",
      "open": true,
      "title": "alongside T05 & T06|Blocked until T05 + T06 ship.",
      "dep": "alongside T05 & T06",
      "working": false
    },
    {
      "o": 52,
      "t": "Ticket 13",
      "g": [
        "[code]",
        "[lore]"
      ],
      "l": "dev1",
      "s": "⛔",
      "open": true,
      "title": "T04 & T07|Blocked until T04 + T07 ship.",
      "dep": "T04 & T07",
      "working": false
    },
    {
      "o": 53,
      "t": "Ticket 38",
      "g": [
        "[code]",
        "[lore]"
      ],
      "l": "dev1",
      "s": "⛔ (Slice A), ⏸ (Slice B)",
      "open": true,
      "title": "—|Yesods discovery gate: 4 investigative clues, one per major faction; unclaimed E77 palette; 3 base golem…",
      "dep": "—",
      "working": false
    },
    {
      "o": 54,
      "t": "Ticket 18",
      "g": [
        "[lore]",
        "[design]"
      ],
      "l": "dev1",
      "s": "⏸",
      "open": true,
      "title": "—|Noumena vs.",
      "dep": "—",
      "working": false
    },
    {
      "o": 55,
      "t": "Ticket 39",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 56,
      "t": "Ticket 14a",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 57,
      "t": "Ticket 14b",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 58,
      "t": "Ticket 15",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 59,
      "t": "Ticket 16",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 60,
      "t": "Ticket 17",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 61,
      "t": "Walk",
      "g": [
        "[3d-blender]",
        "[code]"
      ],
      "l": "dev2",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 62,
      "t": "Ticket 42",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 63,
      "t": "Ticket 41",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Parallel lanes locked in .clinerules (",
      "dep": "—",
      "working": false
    },
    {
      "o": 64,
      "t": "Ticket 02",
      "g": [
        "[code]"
      ],
      "l": "dev1",
      "s": "✅",
      "open": false,
      "title": "—|Already",
      "dep": "—",
      "working": false
    },
    {
      "o": 65,
      "t": "Ticket 25",
      "g": [
        "[3d-blender]"
      ],
      "l": "dev2",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 66,
      "t": "Ticket 31 (Inn)",
      "g": [
        "[3d-blender]",
        "[code]"
      ],
      "l": "dev2",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    },
    {
      "o": 67,
      "t": "Ticket 36",
      "g": [
        "[3d-blender]",
        "[code]"
      ],
      "l": "dev2",
      "s": "✅",
      "open": false,
      "title": "—|",
      "dep": "—",
      "working": false
    }
  ]
};
// generated by gen-f5-status.js