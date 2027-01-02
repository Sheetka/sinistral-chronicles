window.F5_STATUS_DEV0 = {
  updated: '2027-01-02',
  mode: 'parallel',
  working: 'Helper lane (antigravity): cleared T0230 (overworld hero scale 1.35x), B0033 (NPC nameplate offset/zoom clipping), B0032 (animation pace/weight reset), verified T0225 already wired, ran embed-textures.js for T0223, and wired src/engine/debugLog.js into index.html for T0222.',
  next: [ 'T0222 UI panel', 'T0229', 'F0046' ],
  shipped: [
    { ticket: 'T0230', title: 'Scale up overworld player character model (1.35x)', note: 'WORLD_HERO_SCALE 1.15 -> 1.55 in src/render3d/projection.js; collider and ring untouched. Smoke PASS.', since: '2027-01-02' },
    { ticket: 'B0033', title: 'NPC floating nameplate offset & zoom clipping', note: 'Scaled drawH by WORLD/TOWN_HERO_SCALE with minimum 12px screen gap and rounded Y in src/render3d/world3dRenderer.js. Smoke PASS.', since: '2027-01-02' },
    { ticket: 'B0032', title: 'Walk/jog animation pace & weight reset', note: 'Added setEffectiveTimeScale (walk 0.9, jog 1.05) and setEffectiveWeight(1) in src/render3d/units.js configureAction. Smoke PASS.', since: '2027-01-02' },
    { ticket: 'T0222', title: 'Core debug ring-buffer logger module', note: 'Created src/engine/debugLog.js (window.RPG.DebugLog, 200-entry ring buffer, error/rejection hooks, throttled >100ms spike detector). Smoke PASS.', since: '2027-01-02' }
  ]
};
