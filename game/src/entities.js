// VOIDLIGHT — entities. One job: build every thing that flies in the arena
// (player, enemies, bullets, gems, power-ups, particles, floating text) and
// move each one for a single tick. Collision and scoring live in game.js.
import { W, H, PLAYER, ENEMIES, COMBO } from './config.js';
import { rand, randInt, pick, angleTo, clamp } from './random.js';

export function makePlayer() {
  return {
    x: W / 2, y: H / 2 + 80, vx: 0, vy: 0,
    angle: -Math.PI / 2, radius: PLAYER.radius,
    fireTimer: 0, invuln: 0, alive: true,
    triTimer: 0, overTimer: 0, shield: false,
    thrust: 0,
  };
}

export function makeEnemy(kind, x, y, wave) {
  const def = ENEMIES[kind];
  const hpBonus = wave >= 6 && kind !== 'maw' ? 1 : 0;
  return {
    kind, x, y, vx: 0, vy: 0,
    hp: def.hp + hpBonus, maxHp: def.hp + hpBonus,
    radius: def.radius, score: def.score,
    speed: def.speed * rand(0.9, 1.1),
    angle: rand(0, Math.PI * 2),
    spin: rand(-1.6, 1.6),
    seed: rand(0, Math.PI * 2),
    shootTimer: rand(1.2, 2.4),
    burstTimer: rand(1.5, 2.8),
    spawnIn: 0.5,
    flash: 0,
  };
}

export function spawnEdgeEnemy(kind, wave) {
  const side = randInt(0, 3);
  const m = 30;
  let x, y;
  if (side === 0) { x = rand(m, W - m); y = m; }
  else if (side === 1) { x = rand(m, W - m); y = H - m; }
  else if (side === 2) { x = m; y = rand(m, H - m); }
  else { x = W - m; y = rand(m, H - m); }
  return makeEnemy(kind, x, y, wave);
}

export function makeBullet(x, y, angle, speed, friendly) {
  return {
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: friendly ? PLAYER.bulletRadius : 7,
    life: friendly ? PLAYER.bulletLife : 4.5,
    friendly, nearMissed: false,
  };
}

export function makeGem(x, y) {
  return {
    x, y, vx: rand(-40, 40), vy: rand(-70, -20),
    radius: 9, life: 6, value: COMBO.gemValue, spin: rand(0, Math.PI * 2),
  };
}

export function makePowerup(x, y, kind) {
  return { x, y, kind, radius: 15, life: 9, spin: 0, bob: rand(0, Math.PI * 2) };
}

export function makeParticle(x, y, color, count, speed, life, size) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = rand(0, Math.PI * 2);
    const s = rand(speed * 0.25, speed);
    parts.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: rand(life * 0.5, life), maxLife: life,
      size: rand(size * 0.5, size), color,
    });
  }
  return parts;
}

export function makeFloater(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1 };
}

export function updatePlayer(p, input, dt) {
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(ax, ay) || 1;
  p.vx += (ax / len) * PLAYER.accel * dt * (ax || ay ? 1 : 0);
  p.vy += (ay / len) * PLAYER.accel * dt * (ax || ay ? 1 : 0);
  const damp = Math.exp(-PLAYER.drag * dt);
  p.vx *= damp;
  p.vy *= damp;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER.maxSpeed) {
    p.vx = (p.vx / speed) * PLAYER.maxSpeed;
    p.vy = (p.vy / speed) * PLAYER.maxSpeed;
  }
  p.x = clamp(p.x + p.vx * dt, p.radius, W - p.radius);
  p.y = clamp(p.y + p.vy * dt, p.radius + 44, H - p.radius);
  p.angle = angleTo(p.x, p.y, input.aimX, input.aimY);
  p.thrust = ax || ay ? 1 : Math.max(0, p.thrust - dt * 6);
  if (p.invuln > 0) p.invuln -= dt;
  if (p.triTimer > 0) p.triTimer -= dt;
  if (p.overTimer > 0) p.overTimer -= dt;
  p.fireTimer -= dt;
}

export function updateEnemy(e, player, dt, time) {
  if (e.spawnIn > 0) e.spawnIn -= dt;
  if (e.flash > 0) e.flash -= dt;
  const d = Math.hypot(player.x - e.x, player.y - e.y) || 1;
  const tx = (player.x - e.x) / d;
  const ty = (player.y - e.y) / d;
  if (e.kind === 'shard') {
    e.vx += tx * e.speed * 2.2 * dt;
    e.vy += ty * e.speed * 2.2 * dt;
  } else if (e.kind === 'weaver') {
    const wob = Math.sin(time * 3 + e.seed) * 0.9;
    e.vx += (tx - ty * wob) * e.speed * 2.0 * dt;
    e.vy += (ty + tx * wob) * e.speed * 2.0 * dt;
  } else if (e.kind === 'spitter') {
    const want = 250;
    const toward = d > want + 30 ? 1 : d < want - 30 ? -1 : 0;
    e.vx += tx * toward * e.speed * 2.0 * dt;
    e.vy += ty * toward * e.speed * 2.0 * dt;
    e.vx += -ty * Math.sin(time + e.seed) * 40 * dt;
    e.vy += tx * Math.sin(time + e.seed) * 40 * dt;
  } else if (e.kind === 'splitter') {
    e.vx += tx * e.speed * 1.8 * dt;
    e.vy += ty * e.speed * 1.8 * dt;
  } else if (e.kind === 'maw') {
    e.vx += tx * e.speed * 1.6 * dt;
    e.vy += ty * e.speed * 1.6 * dt;
  }
  const damp = Math.exp(-1.8 * dt);
  e.vx *= damp;
  e.vy *= damp;
  const sp = Math.hypot(e.vx, e.vy);
  const cap = e.kind === 'maw' ? 60 : e.speed * 1.25;
  if (sp > cap) {
    e.vx = (e.vx / sp) * cap;
    e.vy = (e.vy / sp) * cap;
  }
  e.x = clamp(e.x + e.vx * dt, e.radius, W - e.radius);
  e.y = clamp(e.y + e.vy * dt, e.radius + 44, H - e.radius);
  e.angle += e.spin * dt;
  e.shootTimer -= dt;
  e.burstTimer -= dt;
}

export function updateBullet(b, dt) {
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.life -= dt;
}

export function updateGem(g, player, dt) {
  const d = Math.hypot(player.x - g.x, player.y - g.y) || 1;
  if (player.alive && d < 120) {
    const pull = 620 * (1 - d / 140);
    g.vx += ((player.x - g.x) / d) * pull * dt;
    g.vy += ((player.y - g.y) / d) * pull * dt;
  }
  g.vx *= Math.exp(-1.5 * dt);
  g.vy *= Math.exp(-1.5 * dt);
  g.x += g.vx * dt;
  g.y += g.vy * dt;
  g.x = clamp(g.x, 10, W - 10);
  g.y = clamp(g.y, 54, H - 10);
  g.spin += dt * 5;
  g.life -= dt;
}

export function updateParticle(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= Math.exp(-2.2 * dt);
  p.vy *= Math.exp(-2.2 * dt);
  p.life -= dt;
}

export function updateFloater(f, dt) {
  f.y -= 42 * dt;
  f.life -= dt;
}

export const POWER_LABELS = {
  tri: { letter: 'T', name: 'TRI-SHOT', color: '#ffd94d' },
  aegis: { letter: 'A', name: 'AEGIS SHIELD', color: '#7dd8ff' },
  over: { letter: 'O', name: 'OVERDRIVE', color: '#ff9a3d' },
};

export const POWER_KINDS = ['tri', 'aegis', 'over'];
