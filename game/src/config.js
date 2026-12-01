// VOIDLIGHT — tuning, palette and enemy definitions. One job: every number the
// game balances on lives here, so a tweak never means hunting through logic.
export const W = 960;
export const H = 600;

export const COLORS = {
  bgTop: '#0b1030',
  bgBottom: '#05060f',
  nebulaA: 'rgba(88, 40, 180, 0.30)',
  nebulaB: 'rgba(16, 120, 160, 0.26)',
  nebulaC: 'rgba(200, 60, 120, 0.20)',
  star: '#cfe8ff',
  player: '#5ff2ff',
  playerCore: '#eafcff',
  bolt: '#8ff7ff',
  gem: '#ffd94d',
  gemCore: '#fff3b0',
  shard: '#ff4d8d',
  weaver: '#ff9a3d',
  spitter: '#c26bff',
  splitter: '#3dffb8',
  maw: '#ff3d5e',
  orb: '#ff5fa2',
  text: '#eaf6ff',
  dim: '#8fa8c8',
  danger: '#ff5d5d',
  shield: '#7dd8ff',
};

export const PLAYER = {
  radius: 14,
  accel: 2600,
  maxSpeed: 360,
  drag: 2.6,
  fireInterval: 0.13,
  overdriveInterval: 0.065,
  bulletSpeed: 640,
  bulletLife: 0.85,
  bulletRadius: 5,
  invulnTime: 2.0,
  respawnInvuln: 2.2,
  startLives: 3,
};

export const COMBO = {
  window: 2.5,
  perLevel: 3,
  maxMult: 8,
  gemValue: 25,
  nearMissValue: 25,
  nearMissRadius: 30,
};

export const POWER = {
  dropChance: 0.09,
  triSeconds: 12,
  overSeconds: 8,
  gemChance: 0.62,
};

// kind -> shape, health, speed, score, radius, gem drops
export const ENEMIES = {
  shard:    { hp: 1, speed: 105, score: 50,  radius: 14, gems: 1, cost: 1 },
  weaver:   { hp: 2, speed: 135, score: 100, radius: 16, gems: 1, cost: 2 },
  spitter:  { hp: 3, speed: 62,  score: 150, radius: 18, gems: 2, cost: 3 },
  splitter: { hp: 4, speed: 55,  score: 200, radius: 26, gems: 3, cost: 4 },
  maw:      { hp: 46, speed: 42, score: 1500, radius: 46, gems: 8, cost: 10 },
};

export const WAVES = {
  // Spawn budget grows with the wave; the mix shifts toward tougher kinds.
  budget: (wave) => 8 + wave * 4,
  interval: (wave) => Math.max(0.45, 1.15 - wave * 0.06),
  clearBonus: (wave) => 100 * wave,
  mawEvery: 5,
  hpBonus: (wave) => (wave >= 6 ? 1 : 0),
};

export const SHOT_SEED = 7;
