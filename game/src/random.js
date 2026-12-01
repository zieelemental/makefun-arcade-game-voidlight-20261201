// VOIDLIGHT — seeded random numbers. One job: every random choice in the game
// draws from here, so a screenshot scene can be replayed exactly by reseeding.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The game's single shared stream. Gameplay reseeds it per wave; screenshots
// reseed it per scene, which is what makes a shot reproducible.
export const rng = {
  next: mulberry32(20261202),
  seed(value) {
    this.next = mulberry32(value >>> 0);
  },
};

export function rand(min, max) {
  return min + rng.next() * (max - min);
}

export function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}

export function pick(list) {
  return list[Math.floor(rng.next() * list.length)];
}

export function chance(p) {
  return rng.next() < p;
}

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

export function dist2(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function pad(n, width) {
  return String(Math.max(0, Math.floor(n))).padStart(width, '0');
}
