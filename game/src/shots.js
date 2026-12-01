// VOIDLIGHT — screenshot scenes. One job: turn a `?shot=` URL into one fixed,
// reproducible frame of the game, so the entry's screenshots are real renders
// of the game's own code: `?shot=title|play|wave|over&seed=N`.
import { W, H } from './config.js';
import { rng, rand } from './random.js';
import { createGame, startGame, update } from './game.js';
import { createDirector } from './waves.js';
import { makeEnemy, makeGem, makePowerup, makeParticle } from './entities.js';

export function getShotParams() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get('shot'), seed: Number(q.get('seed') || 7) || 7 };
}

// Scripted pilot for the simulation: the aim sweeps a circle, the ship orbits,
// and the trigger stays down, so a frozen frame is full of bullets and motion.
function scriptedInput(state, tick) {
  const p = state.player;
  const a = tick * 0.045;
  const input = {
    up: false, down: false, left: false, right: false, fire: true,
    aimX: p.x + Math.cos(a) * 230,
    aimY: p.y + Math.sin(a) * 170,
    pressedEnter: false, pressedRestart: false,
    pressedPause: false, pressedMute: false, clicked: false,
  };
  const dir = Math.floor(tick / 28) % 4;
  if (dir === 0) input.up = true;
  else if (dir === 1) input.right = true;
  else if (dir === 2) input.down = true;
  else input.left = true;
  return input;
}

function simulate(state, ticks) {
  const dt = 1 / 60;
  state.player.invuln = 999;
  for (let t = 0; t < ticks; t++) update(state, scriptedInput(state, t), dt);
  state.player.invuln = 0;
}

function stageEnemies(state, kinds) {
  for (const kind of kinds) {
    const e = makeEnemy(kind, rand(90, W - 90), rand(110, H - 110), state.wave);
    e.spawnIn = 0;
    state.enemies.push(e);
  }
}

function stageGems(state, n) {
  for (let i = 0; i < n; i++) {
    state.gems.push(makeGem(rand(90, W - 90), rand(110, H - 110)));
  }
}

// Build one frozen scene. Returns the game state, or null when no `?shot=`.
export function applyShot() {
  const { shot, seed } = getShotParams();
  if (!shot) return null;
  rng.seed(seed);
  const state = createGame();
  if (shot === 'title') {
    state.hi = 12480;
    state.time = 0.4; // blink phase: the "PRESS ENTER" prompt is lit at this time
  } else if (shot === 'play') {
    startGame(state);
    state.wave = 3;
    state.score = 1840;
    state.chain = 6;
    state.mult = 3;
    state.comboTimer = 2.0;
    state.director = createDirector(3);
    stageEnemies(state, ['shard', 'shard', 'shard', 'weaver', 'weaver', 'weaver', 'spitter', 'splitter']);
    stageGems(state, 6);
    simulate(state, 120);
  } else if (shot === 'wave') {
    startGame(state);
    state.wave = 7;
    state.score = 9210;
    state.lives = 2;
    state.chain = 12;
    state.mult = 5;
    state.comboTimer = 2.2;
    state.director = createDirector(7);
    state.player.triTimer = 6;
    stageEnemies(state, ['shard', 'shard', 'shard', 'weaver', 'weaver', 'spitter', 'splitter', 'splitter']);
    stageGems(state, 7);
    state.powers.push(makePowerup(rand(200, W - 200), rand(150, H - 150), 'over'));
    simulate(state, 210);
  } else if (shot === 'over') {
    startGame(state);
    state.wave = 6;
    state.score = 12480;
    state.chain = 9;
    state.mult = 4;
    state.director = createDirector(6);
    stageEnemies(state, ['shard', 'weaver', 'spitter', 'splitter']);
    stageGems(state, 4);
    simulate(state, 120);
    // The fatal hit: ship gone, explosion mid-burst, final score on screen.
    const p = state.player;
    state.stats = { kills: 47, gems: 38, nearMiss: 6 };
    state.parts.push(...makeParticle(p.x, p.y, '#5ff2ff', 42, 340, 0.9, 4));
    state.parts.push(...makeParticle(p.x, p.y, '#ffffff', 14, 200, 0.5, 3));
    p.alive = false;
    state.lives = 0;
    state.screen = 'over';
    if (state.score > state.hi) state.hi = state.score;
    state.shake = 0;
    const dt = 1 / 60;
    for (let t = 0; t < 25; t++) update(state, scriptedInput(state, t), dt);
    state.time = 2.0; // blink phase: the "PRESS R" prompt is lit at this time
  } else {
    return null;
  }
  state.frozen = true;
  return state;
}
