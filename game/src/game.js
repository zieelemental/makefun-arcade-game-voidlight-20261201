// VOIDLIGHT — game state and rules. One job: own the state machine (title,
// playing, paused, game over) and every rule that changes it: firing,
// collisions, combos, gems, power-ups, waves and dying.
import { W, H, PLAYER, COMBO, POWER, WAVES, ENEMIES, COLORS } from './config.js';
import { rng, rand, chance, pick, dist2, clamp } from './random.js';
import {
  makePlayer, makeEnemy, spawnEdgeEnemy, makeBullet, makeGem, makePowerup,
  makeParticle, makeFloater, updatePlayer, updateEnemy, updateBullet,
  updateGem, updateParticle, updateFloater, POWER_KINDS,
} from './entities.js';
import { createDirector, directorTick, directorDone } from './waves.js';
import { audio } from './audio.js';

export function createGame() {
  const state = {
    screen: 'title',
    time: 0,
    score: 0,
    hi: 0,
    lives: PLAYER.startLives,
    wave: 1,
    chain: 0,
    comboTimer: 0,
    mult: 1,
    player: makePlayer(),
    enemies: [],
    bullets: [],
    ebullets: [],
    gems: [],
    powers: [],
    parts: [],
    floaters: [],
    director: createDirector(1),
    banner: null,
    clearTimer: 0,
    shake: 0,
    muted: false,
    decor: [],
    stats: { kills: 0, gems: 0, nearMiss: 0 },
  };
  seedDecor(state);
  return state;
}

function seedDecor(state) {
  // Title-screen drifters only: kept to the top band and the lower corners so
  // they never cross the title, the controls or the "press enter" prompt.
  state.decor = [];
  const kinds = ['shard', 'weaver', 'spitter', 'splitter'];
  const spots = [
    [140, 150], [330, 120], [640, 140], [820, 160],
    [110, 545], [860, 545],
  ];
  for (let i = 0; i < spots.length; i++) {
    state.decor.push({
      kind: kinds[i % kinds.length],
      x: spots[i][0], y: spots[i][1],
      angle: rand(0, Math.PI * 2), spin: rand(-0.8, 0.8),
      vx: rand(-14, 14), vy: rand(-10, 10),
    });
  }
}

export function startGame(state) {
  state.screen = 'playing';
  state.score = 0;
  state.lives = PLAYER.startLives;
  state.wave = 1;
  state.chain = 0;
  state.comboTimer = 0;
  state.mult = 1;
  state.player = makePlayer();
  state.enemies = [];
  state.bullets = [];
  state.ebullets = [];
  state.gems = [];
  state.powers = [];
  state.parts = [];
  state.floaters = [];
  state.director = createDirector(1);
  state.banner = { text: 'WAVE 1', sub: 'SHARDS INBOUND — GOOD HUNTING', timer: 2.0 };
  state.clearTimer = 0;
  state.shake = 0;
  state.stats = { kills: 0, gems: 0, nearMiss: 0 };
  audio.startMusic();
}

function nextWave(state) {
  state.wave += 1;
  state.director = createDirector(state.wave);
  const maw = state.wave % WAVES.mawEvery === 0;
  state.banner = {
    text: `WAVE ${state.wave}`,
    sub: maw ? 'WARNING — VOID MAW APPROACHING' : pick([
      'THEY COME FASTER NOW', 'HOLD THE LINE, PILOT', 'THE VOID STIRS',
      'MORE SHARDS ON THE SCAN', 'STAY SHARP',
    ]),
    timer: 2.0,
  };
}

function addScore(state, base, x, y, label) {
  const gained = base * state.mult;
  state.score += gained;
  state.floaters.push(makeFloater(x, y, `${label || ''}+${gained}`, state.mult > 1 ? '#ffd94d' : '#eaf6ff'));
  return gained;
}

function burst(state, x, y, color, count, speed, life, size) {
  state.parts.push(...makeParticle(x, y, color, count, speed, life, size));
}

function killEnemy(state, e, index) {
  state.enemies.splice(index, 1);
  state.stats.kills += 1;
  state.chain += 1;
  state.comboTimer = COMBO.window;
  state.mult = Math.min(COMBO.maxMult, 1 + Math.floor(state.chain / COMBO.perLevel));
  addScore(state, e.score, e.x, e.y - 10);
  const color = { shard: COLORS.shard, weaver: COLORS.weaver, spitter: COLORS.spitter, splitter: COLORS.splitter, maw: COLORS.maw }[e.kind];
  burst(state, e.x, e.y, color, e.kind === 'maw' ? 46 : 18, e.kind === 'maw' ? 320 : 220, 0.7, e.kind === 'maw' ? 5 : 3.5);
  burst(state, e.x, e.y, '#ffffff', 6, 160, 0.4, 2.5);
  audio.enemyDie();
  if (e.kind === 'maw') {
    state.shake = Math.max(state.shake, 0.6);
    state.powers.push(makePowerup(e.x, e.y, pick(POWER_KINDS)));
  }
  const def = ENEMIES[e.kind];
  for (let i = 0; i < def.gems; i++) {
    if (chance(POWER.gemChance)) state.gems.push(makeGem(e.x + rand(-14, 14), e.y + rand(-14, 14)));
  }
  if (e.kind !== 'maw' && chance(POWER.dropChance)) {
    state.powers.push(makePowerup(e.x, e.y, pick(POWER_KINDS)));
  }
  if (e.kind === 'splitter') {
    for (let i = 0; i < 3; i++) {
      const s = makeEnemy('shard', e.x + rand(-18, 18), e.y + rand(-18, 18), state.wave);
      s.spawnIn = 0.25;
      const a = rand(0, Math.PI * 2);
      s.vx = Math.cos(a) * 160;
      s.vy = Math.sin(a) * 160;
      state.enemies.push(s);
    }
  }
}

function damagePlayer(state) {
  const p = state.player;
  if (p.invuln > 0 || !p.alive) return;
  if (p.shield) {
    p.shield = false;
    p.invuln = 1.5;
    state.floaters.push(makeFloater(p.x, p.y - 24, 'AEGIS!', COLORS.shield));
    burst(state, p.x, p.y, COLORS.shield, 22, 260, 0.5, 3);
    audio.playerHit();
    return;
  }
  state.lives -= 1;
  state.chain = 0;
  state.mult = 1;
  state.comboTimer = 0;
  burst(state, p.x, p.y, COLORS.player, 40, 340, 0.9, 4);
  burst(state, p.x, p.y, '#ffffff', 14, 200, 0.5, 3);
  state.shake = Math.max(state.shake, 0.55);
  audio.playerHit();
  if (state.lives <= 0) {
    p.alive = false;
    state.screen = 'over';
    if (state.score > state.hi) state.hi = state.score;
    audio.gameOver();
    audio.stopMusic();
    return;
  }
  p.x = W / 2;
  p.y = H / 2 + 80;
  p.vx = 0;
  p.vy = 0;
  p.invuln = PLAYER.respawnInvuln;
  state.ebullets = [];
}

function firePlayer(state, input) {
  const p = state.player;
  if (!p.alive || p.fireTimer > 0) return;
  if (!input.fire) return;
  p.fireTimer = p.overTimer > 0 ? PLAYER.overdriveInterval : PLAYER.fireInterval;
  const nose = p.radius + 10;
  const angles = p.triTimer > 0 ? [-0.22, 0, 0.22] : [0];
  for (const off of angles) {
    const a = p.angle + off;
    state.bullets.push(makeBullet(
      p.x + Math.cos(a) * nose, p.y + Math.sin(a) * nose,
      a, PLAYER.bulletSpeed, true,
    ));
  }
  burst(state, p.x + Math.cos(p.angle) * nose, p.y + Math.sin(p.angle) * nose, COLORS.bolt, 2, 90, 0.18, 2);
  audio.shoot();
}

function enemyFire(state, e) {
  const p = state.player;
  if (e.kind === 'spitter' && e.shootTimer <= 0 && e.spawnIn <= 0 && p.alive) {
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (d < 560) {
      const base = Math.atan2(p.y - e.y, p.x - e.x);
      state.ebullets.push(makeBullet(e.x, e.y, base + rand(-0.12, 0.12), 175, false));
      e.shootTimer = rand(1.9, 2.6);
      burst(state, e.x, e.y, COLORS.orb, 4, 80, 0.25, 2);
    }
  }
  if (e.kind === 'maw' && e.burstTimer <= 0 && e.spawnIn <= 0) {
    const n = 10;
    const offset = rand(0, Math.PI * 2);
    for (let i = 0; i < n; i++) {
      state.ebullets.push(makeBullet(e.x, e.y, offset + (i / n) * Math.PI * 2, 150, false));
    }
    e.burstTimer = rand(2.4, 3.1);
    state.shake = Math.max(state.shake, 0.25);
  }
}

export function update(state, input, dt) {
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.4);
  if (state.banner && state.banner.timer > 0) state.banner.timer -= dt;
  for (let i = state.parts.length - 1; i >= 0; i--) {
    updateParticle(state.parts[i], dt);
    if (state.parts[i].life <= 0) state.parts.splice(i, 1);
  }
  for (let i = state.floaters.length - 1; i >= 0; i--) {
    updateFloater(state.floaters[i], dt);
    if (state.floaters[i].life <= 0) state.floaters.splice(i, 1);
  }

  if (input.pressedMute) {
    state.muted = audio.toggleMute();
  }

  if (state.screen === 'title') {
    for (const d of state.decor) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.angle += d.spin * dt;
      if (d.x < 30) d.x = W - 30;
      if (d.x > W - 30) d.x = 30;
      if (d.y < 100) d.y = H - 40;
      if (d.y > H - 40) d.y = 100;
    }
    if (input.pressedEnter || input.clicked) {
      audio.unlock();
      startGame(state);
    }
    return;
  }

  if (state.screen === 'paused') {
    if (input.pressedPause || input.pressedEnter) state.screen = 'playing';
    return;
  }

  if (state.screen === 'over') {
    if (input.pressedRestart || input.pressedEnter || input.clicked) {
      audio.unlock();
      startGame(state);
    }
    return;
  }

  // ---- playing ----
  if (input.pressedPause) {
    state.screen = 'paused';
    return;
  }

  const p = state.player;
  if (p.alive) {
    updatePlayer(p, input, dt);
    firePlayer(state, input);
  }

  for (const kind of directorTick(state.director, dt)) {
    state.enemies.push(spawnEdgeEnemy(kind, state.wave));
  }

  for (const e of state.enemies) {
    updateEnemy(e, p, dt, state.time);
    enemyFire(state, e);
  }

  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    updateBullet(b, dt);
    if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < 30 || b.y > H + 20) {
      state.bullets.splice(i, 1);
    }
  }
  for (let i = state.ebullets.length - 1; i >= 0; i--) {
    const b = state.ebullets[i];
    updateBullet(b, dt);
    if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < 30 || b.y > H + 20) {
      state.ebullets.splice(i, 1);
    }
  }

  // Player bullets vs enemies.
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    let hit = false;
    for (let j = state.enemies.length - 1; j >= 0; j--) {
      const e = state.enemies[j];
      if (e.spawnIn > 0) continue;
      const rr = e.radius + b.radius;
      if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
        e.hp -= 1;
        e.flash = 0.12;
        e.vx += b.vx * 0.04;
        e.vy += b.vy * 0.04;
        burst(state, b.x, b.y, COLORS.bolt, 3, 120, 0.25, 2);
        if (e.hp <= 0) killEnemy(state, e, j);
        hit = true;
        break;
      }
    }
    if (hit) state.bullets.splice(i, 1);
  }

  // Enemy bullets and enemies vs the player.
  if (p.alive && p.invuln <= 0) {
    for (let i = state.ebullets.length - 1; i >= 0; i--) {
      const b = state.ebullets[i];
      const rr = p.radius + b.radius - 2;
      if (dist2(b.x, b.y, p.x, p.y) < rr * rr) {
        state.ebullets.splice(i, 1);
        damagePlayer(state);
        break;
      }
    }
  }
  if (p.alive && p.invuln <= 0) {
    for (const e of state.enemies) {
      if (e.spawnIn > 0) continue;
      const rr = p.radius + e.radius - 3;
      if (dist2(p.x, p.y, e.x, e.y) < rr * rr) {
        damagePlayer(state);
        break;
      }
    }
  }
  // Near miss: an enemy bullet that threads past the ship pays for nerve.
  if (p.alive) {
    for (const b of state.ebullets) {
      if (b.nearMissed) continue;
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < p.radius + COMBO.nearMissRadius && d > p.radius + b.radius) {
        b.nearMissed = true;
        state.stats.nearMiss += 1;
        state.score += COMBO.nearMissValue;
        state.floaters.push(makeFloater(p.x, p.y - 26, `NEAR MISS +${COMBO.nearMissValue}`, '#9be8ff'));
        audio.nearMiss();
      }
    }
  }

  // Gems and power-ups.
  for (let i = state.gems.length - 1; i >= 0; i--) {
    const g = state.gems[i];
    updateGem(g, p, dt);
    if (g.life <= 0) { state.gems.splice(i, 1); continue; }
    if (p.alive) {
      const rr = p.radius + g.radius + 4;
      if (dist2(g.x, g.y, p.x, p.y) < rr * rr) {
        state.gems.splice(i, 1);
        state.stats.gems += 1;
        addScore(state, g.value, g.x, g.y - 8, '');
        burst(state, g.x, g.y, COLORS.gem, 5, 120, 0.3, 2);
        audio.gem();
      }
    }
  }
  for (let i = state.powers.length - 1; i >= 0; i--) {
    const pw = state.powers[i];
    pw.spin += dt * 2;
    pw.bob += dt * 3;
    pw.life -= dt;
    if (pw.life <= 0) { state.powers.splice(i, 1); continue; }
    if (p.alive) {
      const rr = p.radius + pw.radius + 4;
      if (dist2(pw.x, pw.y, p.x, p.y) < rr * rr) {
        state.powers.splice(i, 1);
        if (pw.kind === 'tri') p.triTimer = POWER.triSeconds;
        if (pw.kind === 'over') p.overTimer = POWER.overSeconds;
        if (pw.kind === 'aegis') p.shield = true;
        const label = { tri: 'TRI-SHOT!', aegis: 'AEGIS SHIELD!', over: 'OVERDRIVE!' }[pw.kind];
        state.floaters.push(makeFloater(p.x, p.y - 26, label, '#ffd94d'));
        burst(state, pw.x, pw.y, '#ffd94d', 14, 180, 0.5, 3);
        audio.power();
      }
    }
  }

  // Combo decay.
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.chain = 0;
      state.mult = 1;
    }
  }

  // Wave clear: queue empty and arena empty.
  if (directorDone(state.director) && state.enemies.length === 0) {
    if (state.clearTimer <= 0) {
      const bonus = WAVES.clearBonus(state.wave);
      state.score += bonus;
      state.banner = { text: `WAVE ${state.wave} CLEAR`, sub: `BONUS +${bonus}`, timer: 2.2 };
      state.clearTimer = 2.2;
      audio.waveClear();
    } else {
      state.clearTimer -= dt;
      if (state.clearTimer <= 0) {
        state.clearTimer = 0;
        nextWave(state);
      }
    }
  }
}
