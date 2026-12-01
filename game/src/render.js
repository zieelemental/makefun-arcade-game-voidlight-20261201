// VOIDLIGHT — rendering. One job: paint the whole game on the canvas —
// starfield, ships, bullets, gems, particles, the HUD and every screen —
// from the state game.js owns. Nothing here changes the state.
import { W, H, COLORS, PLAYER } from './config.js';
import { mulberry32, pad } from './random.js';
import { POWER_LABELS } from './entities.js';

let nebula = null;
let stars = null;

function buildBackdrop() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const next = mulberry32(99);
  const blobs = [
    [180, 150, 260, COLORS.nebulaA], [760, 120, 220, COLORS.nebulaB],
    [520, 480, 300, COLORS.nebulaC], [120, 500, 200, COLORS.nebulaB],
    [860, 470, 190, COLORS.nebulaA],
  ];
  for (const [x, y, r, color] of blobs) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: next() * W, y: next() * H,
      r: 0.6 + next() * 1.5,
      layer: 0.3 + next() * 0.7,
      phase: next() * Math.PI * 2,
      speed: 0.6 + next() * 1.8,
    });
  }
  nebula = c;
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function glowText(ctx, str, x, y, size, color, glow, align = 'center', weight = 800) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 18;
  text(ctx, str, x, y, size, color, align, weight);
  ctx.restore();
}

function drawShipShape(ctx, x, y, angle, scale, color, flame) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  if (flame > 0) {
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.lineTo(-20 - flame * 7, 0);
    ctx.lineTo(-12, -4);
    ctx.closePath();
    ctx.fillStyle = '#ffb03d';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-11, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, -10);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2, 0, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#eafcff';
  ctx.fill();
  ctx.restore();
}

function drawEnemyShape(ctx, e, time) {
  const color = {
    shard: COLORS.shard, weaver: COLORS.weaver, spitter: COLORS.spitter,
    splitter: COLORS.splitter, maw: COLORS.maw,
  }[e.kind];
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.spawnIn > 0) ctx.globalAlpha = 0.35 + 0.65 * (1 - e.spawnIn / 0.5);
  ctx.rotate(e.angle);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : color;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.4;
  const r = e.radius;
  if (e.kind === 'shard') {
    ctx.beginPath();
    ctx.moveTo(r, 0); ctx.lineTo(0, r * 0.72); ctx.lineTo(-r, 0); ctx.lineTo(0, -r * 0.72);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill();
  } else if (e.kind === 'weaver') {
    ctx.beginPath();
    ctx.moveTo(r, 0); ctx.lineTo(-r * 0.7, r * 0.85); ctx.lineTo(-r * 0.25, 0); ctx.lineTo(-r * 0.7, -r * 0.85);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (e.kind === 'spitter') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + 0.5) * r, Math.sin(a + 0.5) * r);
      ctx.closePath();
    }
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd7ef'; ctx.fill();
  } else if (e.kind === 'splitter') {
    ctx.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
    ctx.strokeRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
    ctx.rotate(-e.angle * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-r * 0.3, -r * 0.3, r * 0.6, r * 0.6);
  } else if (e.kind === 'maw') {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.rotate(-e.angle * 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
      ctx.lineTo(Math.cos(a) * r * 1.28, Math.sin(a) * r * 1.28);
      ctx.lineWidth = 4; ctx.strokeStyle = color; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = '#2b0010'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = '#ff5d5d'; ctx.fill();
    // Health ring.
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, -Math.PI / 2, -Math.PI / 2 + (e.hp / e.maxHp) * Math.PI * 2);
    ctx.strokeStyle = '#ff8ba0'; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
}

function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, COLORS.bgTop);
  grad.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  if (!nebula) buildBackdrop();
  ctx.drawImage(nebula, 0, 0);
  const px = state.player ? (state.player.x - W / 2) * 0.02 : 0;
  const py = state.player ? (state.player.y - H / 2) * 0.02 : 0;
  for (const s of stars) {
    const tw = 0.55 + 0.45 * Math.sin(state.time * s.speed + s.phase);
    const x = (((s.x - px * s.layer) % W) + W) % W;
    const y = (((s.y - py * s.layer + state.time * 2 * s.layer) % H) + H) % H;
    ctx.globalAlpha = tw * (0.35 + s.layer * 0.5);
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(120,180,255,0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(7, 49, W - 14, H - 56);
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(4,8,20,0.62)';
  ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = 'rgba(120,180,255,0.35)';
  ctx.fillRect(0, 44, W, 1);
  text(ctx, 'WAVE', 16, 16, 11, COLORS.dim, 'left', 600);
  text(ctx, pad(state.wave, 2), 16, 33, 21, COLORS.text, 'left', 800);
  text(ctx, 'SCORE', W / 2, 13, 11, COLORS.dim, 'center', 600);
  text(ctx, pad(state.score, 6), W / 2, 30, 23, COLORS.text, 'center', 800);
  const label = 'LIVES';
  ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
  const lw = ctx.measureText(label).width;
  text(ctx, label, W - 16 - state.lives * 24 - lw - 8, 22, 11, COLORS.dim, 'left', 600);
  for (let i = 0; i < state.lives; i++) {
    drawShipShape(ctx, W - 16 - i * 24 - 10, 22, -Math.PI / 2, 0.62, COLORS.player, 0);
  }
  if (state.mult > 1) {
    const frac = state.comboTimer / 2.5;
    text(ctx, `COMBO x${state.mult}`, W / 2, 58, 13, COLORS.gem, 'center', 800);
    ctx.fillStyle = 'rgba(255,217,77,0.35)';
    ctx.fillRect(W / 2 - 40, 68, 80, 3);
    ctx.fillStyle = COLORS.gem;
    ctx.fillRect(W / 2 - 40, 68, 80 * Math.max(0, frac), 3);
  }
  // Active power-ups, bottom-left.
  let py = H - 18;
  const p = state.player;
  const timers = [];
  if (p.triTimer > 0) timers.push(['TRI-SHOT', p.triTimer / 12, POWER_LABELS.tri.color]);
  if (p.overTimer > 0) timers.push(['OVERDRIVE', p.overTimer / 8, POWER_LABELS.over.color]);
  if (p.shield) timers.push(['AEGIS', 1, POWER_LABELS.aegis.color]);
  let px = 16;
  for (const [name, frac, color] of timers) {
    text(ctx, name, px, py, 12, color, 'left', 800);
    const w = ctx.measureText(name).width;
    if (frac < 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(px, py + 9, w, 3);
      ctx.fillStyle = color;
      ctx.fillRect(px, py + 9, w * frac, 3);
    }
    px += w + 18;
  }
  text(ctx, 'M SOUND · P PAUSE', W - 16, H - 18, 11, COLORS.dim, 'right', 600);
}

function drawBanner(ctx, state) {
  const b = state.banner;
  if (!b || b.timer <= 0) return;
  const alpha = Math.min(1, b.timer / 0.6);
  ctx.save();
  ctx.globalAlpha = alpha;
  glowText(ctx, b.text, W / 2, H / 2 - 70, 44, '#ffffff', 'rgba(95,242,255,0.8)');
  text(ctx, b.sub, W / 2, H / 2 - 30, 15, COLORS.gem, 'center', 700);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3,5,14,0.55)';
  ctx.fillRect(0, 0, W, H);
  for (const d of state.decor) {
    drawEnemyShape(ctx, {
      kind: d.kind, x: d.x, y: d.y, angle: d.angle,
      radius: { shard: 14, weaver: 16, spitter: 18, splitter: 26 }[d.kind],
      spawnIn: 0, flash: 0, hp: 1, maxHp: 1, shootTimer: 0, burstTimer: 0,
    }, state.time);
  }
  drawShipShape(ctx, W / 2, 208, -Math.PI / 2, 2.4, COLORS.player, 0.8 + 0.2 * Math.sin(state.time * 6));
  ctx.save();
  ctx.globalAlpha = 0.5 + 0.2 * Math.sin(state.time * 2);
  for (let i = 0; i < 5; i++) {
    const a = state.time * 0.7 + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(W / 2 + Math.cos(a) * 86, 208 + Math.sin(a) * 40, 4, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.gem;
    ctx.fill();
  }
  ctx.restore();
  const grad = ctx.createLinearGradient(W / 2 - 260, 0, W / 2 + 260, 0);
  grad.addColorStop(0, '#5ff2ff');
  grad.addColorStop(0.5, '#ffffff');
  grad.addColorStop(1, '#ff4d8d');
  ctx.save();
  ctx.shadowColor = 'rgba(95,242,255,0.9)';
  ctx.shadowBlur = 26;
  ctx.font = '800 72px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = grad;
  ctx.fillText('VOIDLIGHT', W / 2, 308);
  ctx.restore();
  text(ctx, 'A NEON ARENA ARCADE  ·  ONE SHIP AGAINST THE VOID', W / 2, 352, 14, COLORS.dim, 'center', 600);
  text(ctx, 'WASD / ARROWS — FLY      MOUSE — AIM      HOLD CLICK / SPACE — FIRE', W / 2, 408, 14, COLORS.text, 'center', 600);
  text(ctx, 'CATCH GOLD SHARDS TO RAISE YOUR COMBO  ·  GRAB POWER-UPS  ·  DODGE THE MAW', W / 2, 434, 13, COLORS.dim, 'center', 600);
  if (Math.sin(state.time * 4) > -0.2) {
    glowText(ctx, 'PRESS ENTER OR CLICK TO FLY', W / 2, 492, 20, '#ffffff', 'rgba(255,217,77,0.7)');
  }
  if (state.hi > 0) text(ctx, `BEST  ${pad(state.hi, 6)}`, W / 2, 530, 14, COLORS.gem, 'center', 700);
  text(ctx, 'AN ORIGINAL GAME — NO NETWORK, NO ADS, JUST YOU AND THE VOID', W / 2, H - 16, 11, COLORS.dim, 'center', 600);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(3,4,12,0.74)';
  ctx.fillRect(0, 0, W, H);
  glowText(ctx, 'GAME OVER', W / 2, 168, 58, '#ff5d6e', 'rgba(255,61,94,0.8)');
  text(ctx, 'THE VOID CLAIMS ANOTHER PILOT', W / 2, 212, 14, COLORS.dim, 'center', 600);
  text(ctx, 'FINAL SCORE', W / 2, 268, 13, COLORS.dim, 'center', 600);
  text(ctx, pad(state.score, 6), W / 2, 302, 44, '#ffffff', 'center', 800);
  text(ctx, `WAVE REACHED  ${pad(state.wave, 2)}`, W / 2, 352, 16, COLORS.text, 'center', 700);
  text(ctx, `BEST  ${pad(state.hi, 6)}`, W / 2, 380, 14, COLORS.gem, 'center', 700);
  text(ctx, `KILLS ${state.stats.kills}   ·   SHARDS ${state.stats.gems}   ·   NEAR MISSES ${state.stats.nearMiss}`, W / 2, 416, 13, COLORS.dim, 'center', 600);
  if (Math.sin(state.time * 4) > -0.2) {
    glowText(ctx, 'PRESS R OR CLICK TO FLY AGAIN', W / 2, 476, 19, '#ffffff', 'rgba(255,217,77,0.7)');
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3,5,14,0.66)';
  ctx.fillRect(0, 0, W, H);
  glowText(ctx, 'PAUSED', W / 2, H / 2 - 12, 46, '#ffffff', 'rgba(95,242,255,0.8)');
  text(ctx, 'PRESS P TO RESUME', W / 2, H / 2 + 34, 15, COLORS.dim, 'center', 600);
}

export function draw(ctx, state, cw, ch, dpr) {
  const scale = Math.min(cw / W, ch / H);
  const ox = (cw - W * scale) / 2;
  const oy = (ch - H * scale) / 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#02030a';
  ctx.fillRect(0, 0, cw, ch);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 14);
  }
  drawBackground(ctx, state);

  // Gems, power-ups, enemies, bullets, player, particles, floaters.
  for (const g of state.gems) {
    const blink = g.life < 2 ? (Math.sin(state.time * 14) > 0 ? 1 : 0.35) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(g.x, g.y);
    ctx.rotate(g.spin);
    ctx.shadowColor = COLORS.gem;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.gem;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6.5, 0); ctx.lineTo(0, 9); ctx.lineTo(-6.5, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.gemCore;
    ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const pw of state.powers) {
    const label = POWER_LABELS[pw.kind];
    const bobY = pw.y + Math.sin(pw.bob) * 3;
    const blink = pw.life < 2 ? (Math.sin(state.time * 14) > 0 ? 1 : 0.4) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(pw.x, bobY);
    ctx.rotate(Math.sin(pw.spin) * 0.2);
    ctx.shadowColor = label.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(6,10,24,0.9)';
    ctx.strokeStyle = label.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 15, py = Math.sin(a) * 15;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    text(ctx, label.letter, 0, 1, 15, label.color, 'center', 800);
    ctx.restore();
  }
  for (const e of state.enemies) drawEnemyShape(ctx, e, state.time);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of state.bullets) {
    ctx.strokeStyle = COLORS.bolt;
    ctx.lineWidth = 3;
    ctx.shadowColor = COLORS.bolt;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (const b of state.ebullets) {
    ctx.fillStyle = COLORS.orb;
    ctx.shadowColor = COLORS.orb;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd7ef';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const p = state.player;
  if (p.alive && state.screen !== 'title') {
    const blink = p.invuln > 0 && Math.sin(state.time * 20) > 0;
    if (!blink) {
      const flame = p.thrust > 0 ? 0.7 + 0.3 * Math.sin(state.time * 30) : 0;
      drawShipShape(ctx, p.x, p.y, p.angle, 1, COLORS.player, flame);
      if (p.shield) {
        ctx.save();
        ctx.strokeStyle = COLORS.shield;
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(state.time * 5);
        ctx.lineWidth = 2;
        ctx.shadowColor = COLORS.shield;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of state.parts) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * (0.5 + pt.life / pt.maxLife), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, f.x, f.y, 14, f.color, 'center', 800);
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, state);
  drawBanner(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'over') drawGameOver(ctx, state);
  if (state.screen === 'paused') drawPaused(ctx);
  ctx.restore();
}
