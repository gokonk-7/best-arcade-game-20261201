// Tuning constants for LUMEN DRIFT. One place for every number the game
// balances on, so a rebalance is an edit here and nowhere else.

export const CONFIG = {
  // Logical playfield size. The canvas is scaled to fit the window.
  width: 1280,
  height: 800,

  // The skiff.
  shipRadius: 16,
  shipAccel: 2600,
  shipMaxSpeed: 620,
  shipDrag: 0.86,
  dashSpeed: 1150,
  dashTime: 0.16,
  dashCooldown: 1.15,
  dashInvulnerable: 0.28,
  hitInvulnerable: 1.6,

  // Lives and waves.
  startLives: 3,
  waveSeconds: 20,
  stormEvery: 5,
  stormSeconds: 7,

  // Spawning.
  orbEvery: 0.85,
  orbLifetime: 9,
  orbRadius: 11,
  orbDrift: 26,
  shardBaseCount: 5,
  shardPerWave: 2,
  shardMaxCount: 26,
  shardBaseSpeed: 95,
  shardSpeedPerWave: 13,
  shardRadius: 20,
  shardSpawnEvery: 1.35,

  // Scoring.
  orbValue: 10,
  riskOrbValue: 30,
  riskDistance: 150,
  nearMissValue: 5,
  nearMissDistance: 46,
  comboWindow: 3.0,
  comboStep: 0.25,
  comboMax: 6,

  // Particles and shake.
  burstParticles: 26,
  shakeOnHit: 14,
  shakeDecay: 26,

  // Colours.
  colors: {
    bgTop: '#050816',
    bgBottom: '#0a1030',
    grid: 'rgba(90, 140, 255, 0.07)',
    ship: '#7df9ff',
    shipCore: '#ffffff',
    shipTrail: 'rgba(125, 249, 255, 0.35)',
    orb: '#ffd94d',
    orbCore: '#fff7cc',
    riskOrb: '#ff7ad9',
    riskOrbCore: '#ffe3f6',
    shard: '#b14bff',
    shardCore: '#e9ccff',
    shardEdge: '#7a1fd0',
    text: '#eaf2ff',
    dimText: '#8fa3c8',
    danger: '#ff5d6c',
    combo: '#7dff9e',
    dashReady: '#7df9ff',
    dashCool: '#3a4a6b',
  },
};
