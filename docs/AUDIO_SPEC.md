================================================================================
GAME AUDIO ARCHITECTURE & SOUND DESIGN SPECIFICATION
Structural Inspiration: Lufia II: Rise of the Sinistrals (Melodic Pacing & Cues)
Sonic & Thematic Palette: Dark Gothic, Visceral, Gritty & Gory (Modern Production)
================================================================================

1. EXECUTIVE SUMMARY & CORE PHILOSOPHY
--------------------------------------------------------------------------------
- Structural DNA Meets Dark Gothic Tone: Retain the structural strengths of 
  Lufia II—memorable melodic hooks, escalating combat tiers, and distinct 
  musical micro-jingles for gameplay state changes—but transform the sonic 
  palette into a dark, gothic, visceral, and brutal experience.
- Modernized Dark Hybrid Production: Do NOT use 16-bit lo-fi or bright, cheerful 
  synth tones. Use brooding gothic instrumentation: pipe organs, harpsichords, 
  dark cello/double-bass ensembles, haunting choirs, distorted low-end synths, 
  and heavy industrial/war percussion.
- Visceral, Gory Combat & Foley: Combat audio must feel heavy, sharp, and 
  consequential. Every weapon type requires distinct physical foley—from the 
  razor-sharp steel ring and wet tear of a sword slash to the sickening, 
  bone-crunching thud of a heavy mace.
- Frequency Separation: Keep BGM low-mid frequencies controlled so sharp 
  metallic transients, visceral gore impacts, and dark melodic cues cut cleanly 
  through the mix.


2. TECHNICAL BUDGET, FILE FORMATS & OPTIMIZATION RULES
--------------------------------------------------------------------------------
To achieve high-impact modern audio while keeping the total game build compact:

- File Formats:
  * Background Music (BGM): Ogg Vorbis (.ogg) at 128–160 kbps (44.1 kHz, Stereo).
    (Ogg Vorbis supports seamless loop points natively without MP3 silence gaps).
  * Micro-Jingles (3–25s): Ogg Vorbis (.ogg) at 128 kbps (44.1 kHz, Stereo).
  * Combat Foley & UI SFX (< 2s): Mono Ogg Vorbis (.ogg) at 96–112 kbps, or 
    16-bit / 44.1 kHz Mono WAV for crisp high-frequency steel/gore transients.

- File Size Targets (Keep Total Audio Package Under ~15–25 MB):
  * BGM Loops: 60 to 105 seconds per track with clean loop markers (~1.0 MB to 
    1.8 MB per track).
  * Micro-Jingles: 50 KB to 350 KB per cue.
  * Combat & UI SFX: 15 KB to 75 KB per sound.

- Dynamic Mixing & Audio Engine Behavior:
  * BGM Ducking: Automatically duck BGM volume by -6 dB to -10 dB (fast 40ms 
    attack, 300ms release) when Micro-Jingles trigger, and apply subtle 
    sidechain ducking (-2 to -3 dB) on heavy combat impacts so hits feel massive.
  * Variation / Anti-Fatigue: Provide 3–4 variations per weapon swing/impact 
    and apply +/- 4% pitch and velocity randomization so repeated melee combos 
    never sound robotic.


3. VISCERAL COMBAT FOLEY & WEAPON AUDIO (< 2 SECONDS)
--------------------------------------------------------------------------------
Layer physical weapon materials with visceral impact textures (whoosh + material 
transient + flesh/armor hit):

A. BLADED WEAPONS (Swords, Daggers, Greatswords, Scythes)
- [Combat_Sword_Swing_Whoosh] (0.20s–0.35s)
  * Sonic Profile: Sharp, cutting air-slice paired with a subtle, cold metallic 
    ring of drawn steel. Faster/higher pitch for daggers; deeper, wind-shearing 
    roar for greatswords.
- [Combat_Sword_Hit_Flesh_Gore] (0.30s–0.45s)
  * Sonic Profile: Crisp metallic blade slice layered with a visceral, wet 
    flesh-tearing transient and subtle blood splatter foley.
- [Combat_Sword_Hit_Armor_Parry] (0.35s–0.50s)
  * Sonic Profile: Harsh, resonant steel-on-steel clang with high-frequency 
    metallic ring and spark-like transient.

B. BLUNT & CRUSHING WEAPONS (Maces, Warhammers, Flails, Clubs)
- [Combat_Mace_Swing_Whoosh] (0.25s–0.40s)
  * Sonic Profile: Heavy, low-end air displacement ("woomph") with a subtle 
    chain/iron rattle on wind-up.
- [Combat_Mace_Hit_Blunt_Gore] (0.35s–0.55s)
  * Sonic Profile: Massive sub-bass thud, heavy blunt leather/iron impact, and a 
    sickening, wet bone-crunch / dull visceral squelch. Emphasize 60–150 Hz 
    punch so the blow feels devastating.
- [Combat_Mace_Hit_Armor] (0.40s–0.55s)
  * Sonic Profile: Dull, heavy iron-on-plate denting thud with low metallic 
    groan rather than a bright sword ring.

C. RANGED, MAGIC & ENEMY GORE CUES
- [Combat_Bow_Crossbow_Release] (0.20s): Tight gut-string twang + mechanical 
  wooden latch snap + sharp arrow whistle.
- [Combat_Projectile_Flesh_Thud] (0.25s): Wet, punching meat-thud with a 
  subtle shaft rattle.
- [Combat_Critical_Gore_Finisher] (0.60s–0.85s): Layered heavy impact, tearing 
  flesh, visceral blood burst, and a low, dramatic sub-drop.
- [Enemy_Death_Gore] (0.50s–0.80s): Collapsing armor/body foley layered with 
  guttural rasp and wet visceral collapse.


4. GOTHIC UI & ENVIRONMENTAL INTERACTION SFX (< 2 SECONDS)
--------------------------------------------------------------------------------
Replace generic digital clicks with tactile gothic materials (iron, bone, stone):

- [UI_Cursor_Move] (0.06s): Soft, dry bone tap or muted harpsichord/wood click.
- [UI_Confirm_Select] (0.18s): Deep iron latch click layered with a dark, 
  resonant bell or low cello harmonic.
- [UI_Cancel_Back] (0.15s): Heavy stone scrape or dull muted iron thud.
- [UI_Error_Invalid] (0.20s): Deep, hollow double-thud (like a locked crypt door).
- [Puzzle_Stone_Push] (0.40s): Grinding, gritty crypt-stone scrape ending in a 
  heavy stone-on-stone thud.
- [Puzzle_Mechanism_Unlock] (0.35s): Heavy iron gears turning, chain clank, 
  and a solid deadbolt lock release.
- [Chest_Coffin_Open] (0.50s): Rusty iron latch snap, creaking aged wood/stone 
  lid, and a faint eerie draft.


5. DARK GOTHIC MICRO-JINGLES & EVENT CUES (3–25 SECONDS)
--------------------------------------------------------------------------------
Adapts Lufia II's iconic immediate-feedback jingles into a brooding, gothic, 
dark-fantasy musical language:

[Jingle_Puzzle_Solved] (3–4s) | Ref: "Puzzle Solved!"
- Musical Direction: Ominous yet rewarding ascending arpeggio on harpsichord 
  and tubular bells, resolving on a haunting minor-add9 chord.
- Purpose: Plays immediately upon solving a crypt puzzle or unsealing a passage.

[Jingle_Item_Standard] (4–5s) | Ref: "Item"
- Musical Direction: Crisp, dark baroque 4-note motif played on harpsichord, 
  muted brass, and plucked cello.
- Purpose: Standard loot, consumables, and common weapons.

[Jingle_Item_Key_Relic] (6s) | Ref: "Scenario Item"
- Musical Direction: Dramatic pipe organ and low brass swell with a tolling 
  cathedral bell and timpani strike.
- Purpose: Cursed artifacts, key quest relics, and major progression items.

[Jingle_Item_Skill_Ritual] (5–6s) | Ref: "Skill Item"
- Musical Direction: Eerie, shimmering bowed glass/strings layered with a dark 
  whispers/choir swell and celesta chime.
- Purpose: Learning dark arts, blood magic, or weapon techniques.

[Jingle_Companion_Evolution] (10–14s) | Ref: "Growth!" / "Mutation"
- Musical Direction: Visceral, rising dark synth pulse, heartbeat percussion, 
  and ascending dissonant strings culminating in a powerful organ/brass chord.
- Purpose: Familiar/minion mutation, blood-pact upgrades, or dark transformations.

[Jingle_Party_Recruit] (7s) | Ref: "Comrade"
- Musical Direction: Somber, noble low-string and French horn oath motif—grim 
  resolve rather than cheerful celebration.
- Purpose: A new survivor or hunter joining your party.

[Jingle_Sanctuary_Rest] (7–8s) | Ref: "Light Slumber"
- Musical Direction: Melancholic solo cello and soft music-box/harp lullaby 
  fading into quiet embers.
- Purpose: Resting at a grim sanctuary, campfire, or safe haven.

[Jingle_Dread_Shock] (3–4s) | Ref: "Shock"
- Musical Direction: Sharp, terrifying dissonant string screech (psycho-style 
  staccato) paired with a deep sub-bass drop.
- Purpose: Ambush reveals, gruesome discoveries, or betrayal beats.

[Jingle_Battle_Victory] (18–24s) | Ref: "Triumph"
- Musical Direction: Heavy war-drum cadence leading into a grim, victorious 
  gothic brass and pipe-organ fanfare (first 6 seconds), transitioning into a 
  brooding, loopable 12-second dark string/percussion bed for spoils tallying.


6. BACKGROUND MUSIC (BGM) PACING & GOTHIC COMPOSITION GUIDE
--------------------------------------------------------------------------------
Retains Lufia II's clear structural pacing and 4-tier combat escalation, reimagined 
for a dark gothic world:

A. EXPLORATION & SAFE ZONES
1. Overworld / Cursed Lands | Ref: "The Earth"
   - Tempo & Feel: 112–120 BPM, relentless, brooding dark march.
   - Instrumentation: Driving cello ostinato, heroic yet tragic French horns, 
     heavy war snare, and atmospheric wind/choir pads.

2. Towns, Keeps & Sanctuaries | Ref: "Town" / "Village"
   - Tempo & Feel: 85–100 BPM, somber, weary, gothic baroque.
   - Instrumentation: Classical guitar/lute, melancholic solo violin or oboe, 
     soft harpsichord accompaniment, sparse subtle percussion.

3. Tavern / Underground Den | Ref: "Forfeit Island Casino"
   - Tempo & Feel: 120–130 BPM, rowdy, dark gypsy-folk / grim waltz or jig.
   - Instrumentation: Scratchy fiddle, detuned upright piano, stomping boots 
     percussion, and booming upright bass.

B. DUNGEONS & TENSION
4. Catacombs, Sewers & Crypts | Ref: "Cave" / "Labyrinth"
   - Tempo & Feel: 80–95 BPM, claustrophobic, dripping, tense groove.
   - Instrumentation: Deep sub-bass drones, echoing metallic hits, eerie bowed 
     contrabass, and sparse, haunting bell motifs.

5. Cathedrals, Towers & Fortresses | Ref: "Tower" / "The Island in the Void"
   - Tempo & Feel: 128–138 BPM, urgent, grandiose gothic horror.
   - Instrumentation: Dramatic pipe organ arpeggios, pounding timpani, dark 
     Latin-style choir, and razor-sharp violin runs.

C. 4-TIER COMBAT ESCALATION SYSTEM
6. Tier 1 — Standard Encounter | Ref: "Battle #1"
   - Tempo & Feel: 145–155 BPM, aggressive, fast-paced, gritty.
   - Instrumentation: Punchy heavy drums, distorted bass, aggressive staccato 
     strings, and sharp harpsichord/lead synth riffs.

7. Tier 2 — Abomination / Mini-Boss | Ref: "Battle #2"
   - Tempo & Feel: 150–160 BPM, brutal, heavy, oppressive low-end.
   - Instrumentation: Chugging low-tuned guitars/synths, thunderous war drums, 
     growling low brass, and tense chromatic string trills.

8. Tier 3 — Major Villain / Arc Boss | Ref: "Battle #3" (Sinistral Theme)
   - Tempo & Feel: 158–168 BPM, high-intensity gothic symphonic metal/rock hybrid.
   - Instrumentation: Virtuosic baroque pipe organ & harpsichord runs battling 
     against heavy percussion, soaring tragic violin/guitar leads, and choir.

9. Tier 4 — Final Eldritch / Lord Boss | Ref: "Final Battle"
   - Tempo & Feel: 165–175 BPM, apocalyptic, multi-phase gothic climax.
   - Instrumentation: Full dark orchestra, massive cathedral organ, roaring choir, 
     industrial percussion, weaving earlier motifs into an overwhelming finale.


7. IMPLEMENTATION CHECKLIST FOR DEVELOPER AI
--------------------------------------------------------------------------------
[ ] Layer all melee SFX from 3 distinct components: [Air Whoosh] + [Weapon 
    Material Transient] + [Target Impact (Flesh/Gore vs. Armor)].
[ ] Create 3–4 micro-variations per weapon hit/swing and randomize pitch (+/- 4%).
[ ] Generate all BGM tracks with clean loop start/end timestamps (no fade-outs).
[ ] Normalize BGM tracks to -14 to -16 LUFS so heavy combat impacts punch through.
[ ] Normalize Combat Foley & Micro-Jingles to -9 to -11 LUFS for visceral impact.
[ ] Route audio through: Master -> [BGM Bus], [Jingle Bus], [Combat Foley Bus], 
    [UI Bus], with automatic BGM ducking on Jingles and heavy impacts.
================================================================================