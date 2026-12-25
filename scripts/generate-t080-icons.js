// T080 — Melvor-style SVG icons, 128x128 grid (Dev 2 / dev2-media)
// Shared spec: viewBox "0 0 128 128", transparent background, ~12u safe margin,
// ink outline #14110f stroke-width 5 (visual equivalent of 2.5 at 64 grid),
// multi-tone dark-fantasy shading. No frames, badges, gradients, or text.
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'assets', 'icons');
fs.mkdirSync(OUT, { recursive: true });

const INK = '#14110f';
const SW = 5;
const p = (d, f) => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"/>`;
const pl = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"/>`;
const c = (cx, cy, r, f) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" stroke="${INK}" stroke-width="${SW}"/>`;
const r = (x, y, w, h, f, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 4}" fill="${f}" stroke="${INK}" stroke-width="${SW}"/>`;
const e = (cx, cy, rx, ry, f) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${INK}" stroke-width="${SW}"/>`;

const I = {}; // id -> inner SVG markup

// ============================== BAG ITEMS (26) ==============================

// 1. healing_herb — 3-leaf sprig with stem + berries
I['healing_herb'] =
  pl('M64 92 L64 112') +
  p('M64 92 C44 84 28 64 32 40 C52 48 64 68 64 92 Z', '#6b8e23') +
  p('M60 84 C46 74 36 58 38 44 C52 54 60 68 60 84 Z', '#9acd32') +
  p('M64 92 C84 84 100 64 96 40 C76 48 64 68 64 92 Z', '#6b8e23') +
  p('M64 72 C52 56 48 32 56 16 C72 28 76 52 64 72 Z', '#6b8e23') +
  p('M64 62 C58 50 56 34 60 22 C68 32 70 50 64 62 Z', '#9acd32') +
  c(46, 100, 5, '#9acd32') +
  c(82, 100, 5, '#9acd32');

// 2. mana_tonic — round flask + liquid + cork
I['mana_tonic'] =
  p('M48 34 L80 34 L80 42 C96 50 104 64 104 76 C104 96 88 108 64 108 C40 108 24 96 24 76 C24 64 32 50 48 42 Z', '#2f6f9e') +
  p('M30 78 C40 70 88 70 98 78 C96 96 82 106 64 106 C46 106 32 96 30 78 Z', '#3f9ad6') +
  p('M40 56 C46 46 58 42 64 44 C56 48 46 54 40 56 Z', '#a8d8ff') +
  r(48, 24, 32, 10, '#b08a54') +
  r(52, 12, 24, 10, '#7c5a34') +
  c(50, 90, 3, '#a8d8ff') +
  c(76, 86, 2.5, '#a8d8ff') +
  e(64, 104, 30, 6, '#2f6f9e');

// 3. camp_ration — wrapped parcel + knot
I['camp_ration'] =
  r(20, 42, 88, 56, '#8b5a2b', 8) +
  r(20, 62, 88, 16, '#b07a3c', 4) +
  pl('M64 42 L64 98') +
  p('M64 42 C56 32 48 30 44 34 C50 36 56 40 60 46 Z', '#b07a3c') +
  p('M64 42 C72 32 80 30 84 34 C78 36 72 40 68 46 Z', '#b07a3c') +
  c(64, 72, 7, '#6b4220') +
  c(44, 52, 3, '#6b4220') +
  c(84, 52, 3, '#6b4220');

// 4. viper_gall_antidote — slim green vial + venom drop
I['viper_gall_antidote'] =
  p('M50 36 L50 26 L78 26 L78 36 L86 52 L86 94 C86 104 78 110 64 110 C50 110 42 104 42 94 L42 52 Z', '#2f7a2f') +
  p('M46 72 L82 72 L82 94 C82 100 74 106 64 106 C54 106 46 100 46 94 Z', '#4fbf4f') +
  p('M52 56 L56 56 L56 92 L52 92 Z', '#9ae66a') +
  r(56, 14, 16, 10, '#4a3b1f') +
  p('M64 46 L68 54 L64 56 L60 54 Z', '#9ae66a') +
  c(56, 84, 3, '#9ae66a') +
  c(72, 92, 2.5, '#9ae66a') +
  e(64, 104, 18, 5, '#2f7a2f');

// 5. smelling_salts — broad bottle + wafting vapour lines
I['smelling_salts'] =
  pl('M44 18 Q50 10 44 4') +
  pl('M64 20 Q70 12 64 6') +
  pl('M84 18 Q90 10 84 4') +
  p('M44 44 L44 38 L84 38 L84 44 L92 58 L92 92 C92 102 84 108 64 108 C44 108 36 102 36 92 L36 58 Z', '#d2b48c') +
  p('M42 72 L86 72 L86 92 C86 100 78 104 64 104 C50 104 42 100 42 92 Z', '#e8d8b8') +
  p('M48 54 L56 50 L56 70 L48 70 Z', '#f4ead2') +
  r(56, 26, 16, 12, '#a5895f') +
  c(64, 86, 3, '#f4ead2');

// 6. brass_lamp_oil — oil lamp flask + wick flame
I['brass_lamp_oil'] =
  p('M52 30 L52 22 L76 22 L76 30 C92 34 104 44 104 60 C104 80 88 94 64 94 C40 94 24 80 24 60 C24 44 36 34 52 30 Z', '#b8860b') +
  p('M100 56 C112 54 118 62 114 72 L102 72 Z', '#daa520') +
  p('M84 36 Q92 22 86 10 Q100 20 98 36 Q92 32 84 36 Z', '#ffb347') +
  p('M44 44 C40 52 40 64 48 74 C46 64 46 52 44 44 Z', '#e8c25a') +
  pl('M30 58 C20 58 20 74 30 76') +
  c(64, 62, 5, '#e8c25a') +
  c(56, 74, 3, '#e8c25a') +
  c(76, 74, 3, '#e8c25a');

// 7. silver_tipped_cartridge — brass case + silver bullet
I['silver_tipped_cartridge'] =
  p('M48 68 L48 44 C48 30 56 22 64 18 C72 22 80 30 80 44 L80 68 Z', '#c8c8c8') +
  p('M54 44 L54 40 C54 30 60 24 64 22 C60 28 58 34 58 44 Z', '#f0f0f0') +
  r(48, 68, 32, 42, '#b8860b') +
  r(46, 104, 36, 8, '#8a6a10', 3) +
  pl('M56 78 L56 98') + pl('M72 78 L72 98') +
  c(52, 88, 2.5, '#8a6a10') +
  c(76, 88, 2.5, '#8a6a10');

// 8. crystal_powder_charge — sack + crystal shards
I['crystal_powder_charge'] =
  p('M28 68 C28 56 40 50 50 48 L78 48 C90 50 100 57 100 68 L100 96 C100 106 92 112 82 112 L46 112 C36 112 28 106 28 96 Z', '#9370db') +
  p('M46 48 L82 48 C78 38 72 34 64 34 C56 34 50 38 46 48 Z', '#7a5bc4') +
  p('M56 32 L60 10 L70 16 L68 34 Z', '#ba55d3') +
  p('M72 30 L84 16 L88 24 L80 36 Z', '#a578e0') +
  p('M40 64 L54 60 L58 82 L44 86 Z', '#c4a8ff') +
  c(56, 96, 4, '#e3d2ff') +
  c(76, 102, 4, '#e3d2ff') +
  c(84, 86, 3, '#e3d2ff');
// 9. oak_log — log with end-grain rings + bark lines
I['oak_log'] =
  p('M36 40 C58 36 92 38 100 46 C108 56 108 76 100 86 C92 94 58 96 36 92 Z', '#8d6e63') +
  e(36, 66, 18, 28, '#a58578') +
  e(36, 66, 11, 19, '#8d6e63') +
  e(36, 66, 5, 10, '#6b4f45') +
  pl('M58 56 Q70 62 84 58') +
  pl('M58 80 Q72 82 86 78') +
  pl('M58 68 Q74 72 90 68') +
  c(36, 66, 2.5, '#6b4f45');

// 10. amber_resin — amber drop with inner glow
I['amber_resin'] =
  p('M64 14 C84 40 92 58 92 72 C92 90 80 102 64 102 C48 102 36 90 36 72 C36 58 44 40 64 14 Z', '#e0a020') +
  p('M62 28 C76 46 82 60 82 70 C82 82 74 90 66 92 C60 82 58 66 62 50 Z', '#ffd25e') +
  c(54, 60, 6, '#ffeb9a') +
  c(72, 78, 4, '#ffeb9a') +
  p('M46 84 C52 92 76 92 82 84 C74 98 54 98 46 84 Z', '#b87818') +
  pl('M50 40 C46 52 44 62 46 72') +
  e(64, 106, 26, 5, '#b8860b') +
  c(64, 30, 3, '#ffeb9a');

// 11. copper_ore — rocky chunk with copper flecks
I['copper_ore'] =
  p('M20 84 L30 52 L54 36 L86 42 L106 66 L100 96 L70 110 L40 106 Z', '#8a5a3c') +
  p('M30 52 L54 36 L86 42 L74 60 L46 62 Z', '#b87333') +
  c(50, 74, 5, '#cd7f32') +
  c(74, 66, 4, '#cd7f32') +
  c(84, 84, 4, '#cd7f32') +
  pl('M44 92 L58 86') +
  c(36, 72, 3, '#cd7f32') +
  c(64, 88, 3, '#cd7f32');

// 12. rough_gem — uncut faceted crystal
I['rough_gem'] =
  p('M64 12 L92 36 L102 68 L84 108 L44 106 L22 72 L34 38 Z', '#a9a9a9') +
  p('M64 12 L92 36 L72 52 L46 46 Z', '#d3d3d3') +
  p('M46 46 L72 52 L84 108 L44 106 Z', '#8f8f8f') +
  pl('M72 52 L64 12') +
  pl('M46 46 L34 38') +
  pl('M72 52 L84 108') +
  c(58, 70, 4, '#e8e8e8') +
  c(84, 66, 3, '#e8e8e8');

// 13. sinistral_crystal — dark violet crystal cluster
I['sinistral_crystal'] =
  p('M64 8 L84 42 L76 102 L52 106 L42 56 Z', '#4b0082') +
  p('M64 8 L84 42 L68 52 L54 30 Z', '#8a2be2') +
  p('M42 56 L54 30 L68 52 L60 98 L52 106 Z', '#6a1fb0') +
  p('M32 62 L44 50 L50 78 L42 104 L34 92 Z', '#4b0082') +
  p('M86 44 L102 56 L100 92 L88 104 L80 80 Z', '#4b0082') +
  pl('M54 30 L64 8') +
  c(64, 60, 3, '#e9d5ff') +
  c(88, 70, 3, '#e9d5ff');

// 14–16. fish silhouette (shared by river_trout / pale_carp / smoked_trout)
const fish = (base, hi) =>
  p('M16 64 C32 40 70 34 94 46 C102 50 106 56 108 64 C106 72 102 78 94 82 C70 94 32 88 16 64 Z', base) +
  p('M44 56 C58 46 80 44 94 50 C76 52 58 54 44 56 Z', hi) +
  p('M56 44 L72 26 L80 42 Z', base) +
  p('M108 64 L124 44 L120 64 L124 84 Z', base) +
  pl('M46 54 Q51 64 46 76') +
  c(31, 60, 5, INK) +
  c(20, 60, 2.5, '#222') +
  c(96, 60, 2.5, '#222');

I['river_trout'] = fish('#2f6f6f', '#5f9ea0');
I['pale_carp'] = fish('#c8c8c8', '#eef2f5');

// 16. charcoal — dark coal lumps with facet highlights
I['charcoal'] =
  p('M22 88 L32 56 L58 44 L82 62 L78 96 L46 106 Z', '#2f2f2f') +
  p('M32 56 L58 44 L78 62 L62 70 L40 66 Z', '#4a4a4a') +
  p('M62 82 L82 72 L88 96 L74 108 L60 101 Z', '#2f2f2f') +
  p('M66 84 L80 78 L84 94 L74 101 Z', '#4a4a4a') +
  c(44, 84, 4, '#5a5a5a') +
  c(72, 60, 3, '#5a5a5a') +
  c(50, 74, 3, '#5a5a5a') +
  c(38, 88, 2.5, '#5a5a5a');
// 17–19. ingot silhouette shared by bronze / iron / steel bars
const ingot = (top, front, hi) =>
  p('M34 44 L104 44 L118 68 L48 68 Z', top) +
  p('M48 68 L118 68 L110 102 L38 102 Z', front) +
  p('M56 52 L98 52 L106 62 L64 62 Z', hi) +
  p('M40 96 L108 96 L104 100 L44 100 Z', hi) +
  c(58, 60, 3, INK) +
  c(88, 60, 3, INK) +
  pl('M56 80 L104 80') +
  pl('M62 84 Q80 90 98 84');

I['bronze_ingot'] = ingot('#e8a84c', '#a8651e', '#ffc86a');
I['wrought_iron_bar'] = ingot('#8a8a8a', '#4a4a4a', '#b0b0b0');
I['crucible_steel_bar'] = ingot('#b0c4de', '#5a6b7a', '#d6e4f5');

// 20. purified_ash — grey ash mound + speckles + dish rim
I['purified_ash'] =
  p('M18 96 C30 62 50 44 64 44 C78 44 98 62 110 96 Z', '#808080') +
  p('M48 60 C56 52 72 52 80 60 C70 56 58 56 48 60 Z', '#b8b8b8') +
  c(44, 80, 4, '#e0e0e0') +
  c(68, 72, 4, '#e0e0e0') +
  c(84, 86, 3, '#e0e0e0') +
  e(64, 102, 44, 9, '#5f5f5f') +
  c(56, 88, 3, '#e0e0e0') +
  c(92, 92, 3, '#e0e0e0');

// 21. blight_distillation — sickly olive vial + bubbles
I['blight_distillation'] =
  p('M50 36 L50 26 L78 26 L78 36 L86 52 L86 94 C86 104 78 110 64 110 C50 110 42 104 42 94 L42 52 Z', '#556b2f') +
  p('M46 72 L82 72 L82 94 C82 100 74 106 64 106 C54 106 46 100 46 94 Z', '#8fb02f') +
  p('M52 56 L56 56 L56 92 L52 92 Z', '#c8e060') +
  r(56, 14, 16, 10, '#3a3a1f') +
  c(62, 60, 4, '#c8e060') +
  c(70, 68, 3, '#c8e060') +
  c(58, 84, 3, '#c8e060') +
  e(64, 108, 20, 4, '#556b2f');

// 22. sheol_salvage — scrap heap + violet core shard
I['sheol_salvage'] =
  p('M18 98 L26 70 L52 56 L78 66 L84 98 L68 110 L34 108 Z', '#2f2f2f') +
  p('M26 70 L52 56 L78 66 L64 76 L40 74 Z', '#4a4a4a') +
  p('M54 70 L62 34 L74 42 L70 76 Z', '#8a2be2') +
  p('M74 82 L92 74 L96 98 L82 108 L72 102 Z', '#3f3f3f') +
  c(48, 88, 4, '#5a5a5a') +
  c(30, 86, 3, '#5a5a5a') +
  c(62, 96, 3, '#8a2be2') +
  pl('M36 66 L48 62');

// 23. smoked_trout — dark fish + smoke wisps
I['smoked_trout'] =
  fish('#3b2f2f', '#6b5b5b') +
  pl('M74 22 Q78 14 72 8') +
  pl('M90 20 Q94 12 88 6');

// 24. salted_ration — parcel with salt crystals
I['salted_ration'] =
  r(20, 44, 88, 54, '#8b5a2b', 8) +
  r(20, 64, 88, 14, '#b07a3c', 4) +
  c(36, 54, 4, '#f0f0e0') +
  c(52, 54, 4, '#f0f0e0') +
  c(68, 54, 4, '#f0f0e0') +
  c(84, 54, 4, '#f0f0e0') +
  c(44, 88, 4, '#f0f0e0') +
  c(64, 88, 4, '#f0f0e0') +
  c(84, 88, 4, '#f0f0e0');

// 25. bitter_draught — dark purple round flask
I['bitter_draught'] =
  p('M52 32 L52 24 L76 24 L76 32 L80 40 C96 48 104 62 104 74 C104 94 88 106 64 106 C40 106 24 94 24 74 C24 62 32 48 48 40 Z', '#4b0082') +
  p('M30 76 C40 68 88 68 98 76 C96 94 82 104 64 104 C46 104 32 94 30 76 Z', '#7b1fa2') +
  p('M40 56 C46 46 58 42 64 44 C56 48 46 54 40 56 Z', '#b388d6') +
  r(48, 24, 32, 10, '#3a2a4a') +
  r(54, 12, 20, 10, '#2f1a3f') +
  c(50, 90, 3, '#b388d6') +
  c(74, 86, 2.5, '#b388d6') +
  e(64, 106, 28, 5, '#4b0082');

// 26. ether_tincture — glowing cyan vial
I['ether_tincture'] =
  p('M50 36 L50 26 L78 26 L78 36 L86 52 L86 94 C86 104 78 110 64 110 C50 110 42 104 42 94 L42 52 Z', '#1e7fb8') +
  p('M46 72 L82 72 L82 94 C82 100 74 106 64 106 C54 106 46 100 46 94 Z', '#54d6ff') +
  p('M52 56 L56 56 L56 92 L52 92 Z', '#d6f6ff') +
  c(64, 46, 6, '#aef0ff') +
  r(56, 14, 16, 10, '#1f4a6b') +
  c(56, 84, 3, '#d6f6ff') +
  c(72, 92, 2.5, '#d6f6ff') +
  e(64, 110, 20, 4, '#1e7fb8');
// ================================ GEAR (17) ================================

// 27. flame_brand — greatsword with ember blade
I['flame_brand'] =
  p('M64 10 L78 34 L78 78 L50 78 L50 34 Z', '#b22222') +
  p('M64 22 L72 40 L72 74 L56 74 L56 40 Z', '#fb923c') +
  pl('M64 30 L64 70') +
  p('M50 40 L42 32 L50 30 Z', '#ff4500') +
  p('M78 40 L86 32 L78 30 Z', '#ff4500') +
  r(34, 78, 60, 12, '#f59e0b') +
  r(56, 90, 16, 20, '#7c2d12') +
  c(64, 116, 8, '#fb923c');

// 28. glacier_blade — frost greatsword
I['glacier_blade'] =
  p('M64 10 L78 34 L78 78 L50 78 L50 34 Z', '#87ceeb') +
  p('M64 22 L72 40 L72 74 L56 74 L56 40 Z', '#e0ffff') +
  pl('M64 30 L64 70') +
  p('M50 40 L42 34 L50 32 Z', '#bae6fd') +
  p('M78 40 L86 34 L78 32 Z', '#bae6fd') +
  r(34, 78, 60, 12, '#94a3b8') +
  r(56, 90, 16, 20, '#1e3a5f') +
  c(64, 116, 8, '#bae6fd');

// 29. viper_dagger — venom curved dagger
I['viper_dagger'] =
  p('M64 16 L76 44 L72 82 L56 82 L52 44 Z', '#4ade80') +
  p('M64 26 L70 46 L68 76 L60 76 L58 46 Z', '#bbf7d0') +
  pl('M64 32 L64 72') +
  p('M52 50 L46 56 L52 60 Z', '#4ade80') +
  p('M76 50 L82 56 L76 60 Z', '#4ade80') +
  r(40, 82, 48, 10, '#166534') +
  r(56, 92, 16, 18, '#14532d') +
  c(64, 114, 7, '#4ade80');

// 30. storm_staff — shaft + lightning orb + prongs
I['storm_staff'] =
  r(60, 52, 8, 60, '#6b4f35') +
  pl('M46 52 C40 40 44 24 56 16') +
  pl('M82 52 C88 40 84 24 72 16') +
  c(64, 40, 22, '#a78bfa') +
  c(64, 40, 11, '#e9d5ff') +
  p('M64 8 L70 20 L64 18 L58 20 Z', '#facc15') +
  c(64, 40, 4, '#facc15') +
  c(64, 104, 4, '#facc15');

// 31. hunters_bow — bow, string, arrow
I['hunters_bow'] =
  p('M34 14 C76 34 76 94 34 114 L48 106 C74 84 74 44 48 22 Z', '#8c6239') +
  pl('M34 14 L34 114') +
  pl('M46 64 L104 64') +
  p('M104 58 L116 64 L104 70 Z', '#bef264') +
  p('M46 64 L38 58 L44 64 L38 70 Z', '#bef264') +
  r(58, 58, 12, 12, '#5c3a1e', 3) +
  c(34, 14, 3, '#8c6239') +
  c(34, 114, 3, '#8c6239');

// 32. sunlit_spear — shaft + golden spearhead
I['sunlit_spear'] =
  r(60, 44, 8, 68, '#78573a') +
  p('M64 10 L80 40 L64 52 L48 40 Z', '#fcd34d') +
  p('M64 20 L72 40 L64 46 L56 40 Z', '#fef3c7') +
  pl('M52 44 L76 44') +
  p('M56 44 L64 34 L72 44 Z', '#fcd34d') +
  r(58, 66, 12, 8, '#c9a25e', 2) +
  c(64, 120, 4, '#fcd34d') +
  pl('M62 78 L66 78');

// 33. alchemist_flask — censer with orb + cage
I['alchemist_flask'] =
  pl('M64 8 L64 28') +
  c(64, 36, 8, '#94a3b8') +
  p('M40 52 L88 52 L76 40 L68 48 L64 42 L60 48 L52 40 Z', '#334155') +
  c(64, 78, 32, '#5eead4') +
  c(64, 78, 16, '#ccfbf1') +
  pl('M42 66 L86 90') +
  pl('M86 66 L42 90') +
  c(64, 20, 3, '#94a3b8');

// 34. valkyrie_halberd — pole + axe head + spike
I['valkyrie_halberd'] =
  r(60, 28, 8, 84, '#78573a') +
  p('M64 6 L76 26 L64 34 L52 26 Z', '#e0f2fe') +
  p('M68 38 C92 38 104 50 104 62 C104 78 92 88 68 90 L68 78 C84 74 88 70 88 64 C88 56 84 52 68 50 Z', '#93c5fd') +
  pl('M68 56 L88 64') +
  r(56, 40, 16, 6, '#c9a25e', 2) +
  c(64, 20, 3, '#e0f2fe') +
  c(64, 106, 3, '#5a4430') +
  pl('M60 90 L68 90');

// 35. eclipse_katana — curved dark blade + tsuba + hilt
I['eclipse_katana'] =
  p('M46 100 C64 78 86 46 96 16 L106 24 C94 52 72 84 52 108 Z', '#4c1d95') +
  p('M50 98 C68 76 88 46 98 20 L101 23 C91 49 71 79 53 101 Z', '#c4b5fd') +
  p('M34 96 L44 86 L56 98 L46 108 Z', '#7c3aed') +
  p('M20 108 L32 96 L42 106 L30 118 Z', '#1e1b4b') +
  c(26, 112, 5, '#7c3aed') +
  c(78, 40, 3, '#e9d5ff') +
  c(90, 22, 3, '#e9d5ff') +
  pl('M38 104 L44 98');
// shared armour silhouettes (used by gear + tier sets)
const cuirass = (base, hi, dark, trim) =>
  c(28, 50, 14, base) +
  c(100, 50, 14, base) +
  p('M36 28 Q46 20 54 20 L58 28 Q64 34 70 28 L74 20 Q82 20 92 28 L104 52 L92 60 L92 104 Q64 112 36 104 L36 60 L24 52 Z', base) +
  p('M44 40 Q64 34 84 40 L84 96 Q64 102 44 96 Z', hi) +
  r(42, 66, 44, 8, trim, 3) +
  c(64, 50, 5, trim) +
  c(54, 84, 3, dark) +
  c(74, 84, 3, dark) +
  c(64, 84, 3, dark);

const robe = (base, hi, dark, trim) =>
  p('M40 28 Q52 16 64 20 Q76 16 88 28 L98 46 L114 80 L94 88 L90 110 L38 110 L34 88 L14 80 L30 46 Z', base) +
  p('M46 30 Q64 8 82 30 Q74 38 64 34 Q54 38 46 30 Z', hi) +
  p('M58 46 L70 46 L72 106 L56 106 Z', trim) +
  pl('M64 46 L64 106') +
  pl('M32 78 Q64 92 96 78') +
  c(64, 74, 4, dark) +
  p('M44 100 L84 100 L80 106 L48 106 Z', dark) +
  c(48, 60, 2.5, dark);

const vest = (base, hi, dark, trim) =>
  p('M44 24 L56 18 L58 30 Q64 36 70 30 L72 18 L84 24 L96 46 L94 100 Q64 112 34 100 L32 46 Z', base) +
  p('M48 34 Q64 30 80 34 L80 96 Q64 102 48 96 Z', hi) +
  pl('M64 34 L64 102') +
  r(56, 84, 16, 8, trim, 2) +
  c(52, 52, 3, dark) +
  c(76, 52, 3, dark) +
  p('M50 96 L58 100 L66 100 L60 96 Z', '#000') +
  c(58, 58, 1.5, INK);

// 36. knights_plate — steel cuirass with gold trim
I['knights_plate'] = cuirass('#94a3b8', '#e2e8f0', '#475569', '#c9a25e');

// 37. crimson_robe — red hooded robe
I['crimson_robe'] = robe('#991b1b', '#dc2626', '#450a0a', '#f59e0b');

// 38. ranger_vest — leather vest
I['ranger_vest'] = vest('#5d4037', '#8d6e63', '#3a2820', '#c9a25e');

// 39. glacial_mail — icy mail with link dots
I['glacial_mail'] =
  cuirass('#5f9ea0', '#87ceeb', '#2f5f66', '#bae6fd') +
  c(50, 46, 3, '#d6f6ff') + c(78, 46, 3, '#d6f6ff') +
  c(56, 58, 3, '#d6f6ff') + c(72, 58, 3, '#d6f6ff');

// 40. silver_charm — pendant medal on chain
I['silver_charm'] =
  pl('M30 18 Q64 52 98 18') +
  c(64, 78, 28, '#c0c0c0') +
  c(64, 78, 14, '#e8e8e8') +
  p('M64 66 L70 78 L64 90 L58 78 Z', '#f4f4f4') +
  c(30, 18, 4, '#c0c0c0') +
  c(98, 18, 4, '#c0c0c0') +
  c(64, 44, 4, '#c0c0c0') +
  c(64, 78, 6, '#f4f4f4');

// 41. volt_ring — gold ring + lightning bolt
I['volt_ring'] =
  '<path d="M64 44 A34 28 0 1 0 64 100 A34 28 0 1 0 64 44 Z M64 60 A16 12 0 1 1 64 84 A16 12 0 1 1 64 60 Z" fill="#ffd700" fill-rule="evenodd" stroke="#14110f" stroke-width="5"/>' +
  p('M50 46 Q64 40 78 46 Q64 52 50 46 Z', '#fff7c2') +
  p('M70 28 L56 54 L66 54 L58 76 L80 46 L68 46 Z', '#fff7c2') +
  c(56, 22, 5, '#fff7c2') +
  c(82, 100, 5, '#fff7c2') +
  c(64, 60, 4, '#fff7c2') +
  e(64, 62, 26, 22, '#ffd700') +
  pl('M64 100 Q54 82 64 70 Q74 82 64 100');

// 42. lion_crest — shield with lion head
I['lion_crest'] =
  p('M64 12 L108 28 L102 78 C98 100 80 112 64 118 C48 112 30 100 26 78 L20 28 Z', '#c0c0c0') +
  p('M64 24 L96 36 L92 76 C88 94 76 104 64 108 C52 104 40 94 36 76 L32 36 Z', '#e8e8e8') +
  p('M64 40 L76 48 L86 44 L82 58 L90 66 L78 70 L76 82 L64 76 L52 82 L50 70 L38 66 L46 58 L42 44 L52 48 Z', '#c9a25e') +
  c(64, 62, 12, '#f5deb3') +
  c(59, 58, 3, INK) +
  c(69, 58, 3, INK) +
  pl('M60 70 Q64 74 68 70') +
  c(64, 96, 4, '#c9a25e');

// 43. sinistral_sigil — dark pendant with violet sigil
I['sinistral_sigil'] =
  pl('M28 16 Q64 54 100 16') +
  c(64, 78, 30, '#2f2f2f') +
  p('M64 46 L76 62 L70 102 L58 102 L52 62 Z', '#a855f7') +
  p('M64 52 L70 64 L66 92 L62 92 L58 64 Z', '#e9d5ff') +
  c(28, 16, 4, '#c0c0c0') +
  c(100, 16, 4, '#c0c0c0') +
  c(64, 40, 5, '#a855f7') +
  pl('M50 78 Q64 88 78 78');
// ============================ ARMOUR TIERS (9) ============================
// cloth: linen -> runed silk -> voidweave (shared robe silhouette)
I['cloth_t1'] = robe('#f5deb3', '#ffe4b5', '#c9b28a', '#b89a5a');
I['cloth_t2'] = robe('#9370db', '#ba55d3', '#6b4ba8', '#e0c060');
I['cloth_t3'] = robe('#4b0082', '#8a2be2', '#2e0052', '#c68bff');

// leather: rawhide -> studded -> shadowhide (shared vest silhouette)
I['leather_t1'] = vest('#8b4513', '#a0522d', '#5c2f0d', '#c9a25e');
I['leather_t2'] = vest('#5d4037', '#8d6e63', '#3a2820', '#c9a25e') +
  c(48, 48, 3, '#d4c9a8') + c(80, 48, 3, '#d4c9a8') +
  c(48, 62, 3, '#d4c9a8') + c(80, 62, 3, '#d4c9a8');
I['leather_t3'] = vest('#2f2f2f', '#4a4a4a', '#1c1c1c', '#7a5bc4');

// plate: bronze -> iron -> steel (shared cuirass silhouette)
I['plate_t1'] = cuirass('#cd7f32', '#e8a84c', '#8a5218', '#c9a25e');
I['plate_t2'] = cuirass('#555555', '#888888', '#333333', '#a0a0a0');
I['plate_t3'] = cuirass('#708090', '#b0c4de', '#3f4d5a', '#d6e4f5');

// ============================== VALIDATE + WRITE ==============================
const IDS = [
  // bag items
  'healing_herb','mana_tonic','camp_ration','viper_gall_antidote','smelling_salts','brass_lamp_oil',
  'silver_tipped_cartridge','crystal_powder_charge','oak_log','amber_resin','copper_ore','rough_gem',
  'sinistral_crystal','river_trout','pale_carp','charcoal','bronze_ingot','wrought_iron_bar',
  'crucible_steel_bar','purified_ash','blight_distillation','sheol_salvage','smoked_trout',
  'salted_ration','bitter_draught','ether_tincture',
  // gear
  'flame_brand','glacier_blade','viper_dagger','storm_staff','hunters_bow','sunlit_spear',
  'alchemist_flask','valkyrie_halberd','eclipse_katana','knights_plate','crimson_robe','ranger_vest',
  'glacial_mail','silver_charm','volt_ring','lion_crest','sinistral_sigil',
  // armour tiers
  'cloth_t1','cloth_t2','cloth_t3','leather_t1','leather_t2','leather_t3','plate_t1','plate_t2','plate_t3'
];

let failed = 0, written = 0;
for (const id of IDS) {
  const inner = I[id];
  if (!inner) { console.error('MISSING', id); failed++; continue; }
  const shapes = (inner.match(/<(path|circle|rect|ellipse|line)\b/g) || []).length;
  const hasInk = inner.includes('stroke="#14110f"');
  const hasW = inner.includes('stroke-width="5"');
  if (!hasInk || !hasW || shapes < 8) {
    console.error('INVALID', id, 'shapes=' + shapes, 'ink=' + hasInk, 'w=' + hasW);
    failed++; continue;
  }
  const svg = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">' + inner + '</svg>\n';
  fs.writeFileSync(path.join(OUT, id + '.svg'), svg);
  written++;
}
for (const k of Object.keys(I)) if (!IDS.includes(k)) console.error('UNLISTED', k);
console.log('T080: wrote ' + written + '/' + IDS.length + ' icons' + (failed ? ' — FAILED ' + failed : ' — OK'));
if (failed) process.exit(1);

