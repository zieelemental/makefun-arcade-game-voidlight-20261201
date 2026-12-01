// VOIDLIGHT — wave director. One job: decide what each wave throws at the
// player and drip-feed it in, so the pressure rises in a readable pattern.
import { WAVES } from './config.js';
import { rng, rand, pick } from './random.js';

const MIX = [
  { kind: 'shard', weight: 10 },
  { kind: 'weaver', weight: 5 },
  { kind: 'spitter', weight: 3 },
  { kind: 'splitter', weight: 2 },
];

function pickKind(wave) {
  // Tougher kinds unlock as waves climb; wave 1 is shards only.
  const pool = MIX.filter((m) => {
    if (m.kind === 'weaver') return wave >= 2;
    if (m.kind === 'spitter') return wave >= 3;
    if (m.kind === 'splitter') return wave >= 4;
    return true;
  });
  let total = 0;
  for (const m of pool) total += m.weight;
  let roll = rng.next() * total;
  for (const m of pool) {
    roll -= m.weight;
    if (roll <= 0) return m.kind;
  }
  return 'shard';
}

// Build the spawn queue for a wave: a list of { kind, at } entries, `at` being
// seconds after the wave starts. A Maw headlines every 5th wave.
export function buildWave(wave) {
  const queue = [];
  let budget = WAVES.budget(wave);
  let t = 0.6;
  if (wave % WAVES.mawEvery === 0) {
    queue.push({ kind: 'maw', at: 1.2 });
    budget -= 10;
  }
  while (budget > 0) {
    const kind = pickKind(wave);
    const cost = { shard: 1, weaver: 2, spitter: 3, splitter: 4 }[kind];
    if (cost > budget && budget < 4) {
      queue.push({ kind: 'shard', at: t });
      budget -= 1;
    } else {
      queue.push({ kind, at: t });
      budget -= cost;
    }
    // Enemies arrive in small clusters with a breather between them.
    t += rand(0.25, 0.7);
    if (rng.next() < 0.3) t += rand(0.5, 1.1);
  }
  return queue;
}

export function createDirector(wave) {
  return { queue: buildWave(wave), timer: 0, interval: WAVES.interval(wave) };
}

// Pull every enemy whose time has come. Returns the kinds to spawn now.
export function directorTick(director, dt) {
  director.timer += dt;
  const due = [];
  while (director.queue.length > 0 && director.queue[0].at <= director.timer) {
    due.push(director.queue.shift().kind);
  }
  return due;
}

export function directorDone(director) {
  return director.queue.length === 0;
}

export { pick };
