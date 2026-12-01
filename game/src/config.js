// Star Salvage — tuning constants. One place for every number that shapes how
// the game feels: speeds, spawn rates, scoring and wave growth.
export const VIEW = { width: 960, height: 540 };

export const SHIP = {
  y: 484,
  width: 92,
  height: 30,
  // How fast the skiff answers the keys, in pixels per second.
  speed: 520,
  // Catch window: a shard counts when its centre is within this reach of the
  // skiff's centre, horizontally, and close to the skiff's deck, vertically.
  catchReach: 52,
  catchHeight: 34,
};

export const FALL = {
  // Base fall speed of a shard, plus a little per wave and per-item jitter.
  shardBase: 132,
  shardPerWave: 13,
  shardJitter: 70,
  mineBase: 118,
  minePerWave: 16,
  mineJitter: 60,
  pickupBase: 96,
  // Sideways drift range for falling things, pixels per second.
  drift: 26,
};

export const SPAWN = {
  // Seconds between spawns at wave 1, shrinking every wave down to the floor.
  baseInterval: 0.72,
  perWave: 0.045,
  minInterval: 0.30,
  // Spawn mix weights (they shift toward mines as waves climb).
  shardWeight: 62,
  mineWeight: 26,
  minePerWave: 2.2,
  heartWeight: 5,
  shieldWeight: 7,
};

export const SCORE = {
  shard: 10,
  // A mine destroyed by an active shield pays a small bonus.
  shieldedMine: 25,
  // Combo multiplier tops out here; each catch without a miss raises it.
  maxCombo: 5,
  // Seconds a combo survives after the last catch before it cools off.
  comboLife: 2.6,
};

export const RULES = {
  startLives: 3,
  maxLives: 5,
  // Catches needed to clear a wave; grows a little each wave.
  waveGoal: 16,
  waveGoalGrowth: 4,
  // Seconds of invulnerability after a mine hit.
  graceAfterHit: 1.6,
  // Seconds a shield pickup protects the skiff.
  shieldSeconds: 8,
  // How long a missed shard's warning lingers on screen.
  missFlash: 0.35,
};

export const PALETTE = {
  skyTop: '#0a1030',
  skyBottom: '#05070f',
  nebulaA: 'rgba(88, 40, 180, 0.20)',
  nebulaB: 'rgba(16, 120, 140, 0.16)',
  nebulaC: 'rgba(200, 40, 120, 0.10)',
  hud: '#e8f6ff',
  hudDim: '#8fb3cc',
  gold: '#ffd94a',
  cyan: '#4de8ff',
  magenta: '#ff5fa2',
  danger: '#ff4d4d',
  shipHull: '#cfe6ff',
  shipTrim: '#ffb347',
};
