// VOIDLIGHT — bootstrap and frame loop. One job: size the canvas, own the
// requestAnimationFrame loop, and hand each frame to game.js (update) and
// render.js (draw). A `?shot=` URL freezes one simulated frame instead.
import { createGame, update } from './game.js';
import { createInput, consumeEdges } from './input.js';
import { applyShot } from './shots.js';
import { draw } from './render.js';
import { audio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let state = applyShot();
if (!state) state = createGame();
const input = createInput(canvas);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

// Browsers require a gesture before audio may start.
window.addEventListener('keydown', () => audio.unlock(), { once: false });
window.addEventListener('mousedown', () => audio.unlock(), { once: false });

let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  if (!state.frozen) {
    update(state, input, dt);
    consumeEdges(input);
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  draw(ctx, state, window.innerWidth, window.innerHeight, dpr);
  if (status) {
    const line = state.screen === 'playing'
      ? `Score ${state.score}, wave ${state.wave}, ${state.lives} lives.`
      : state.screen === 'over'
        ? `Game over. Final score ${state.score}, wave ${state.wave}.`
        : 'Voidlight title screen. Press Enter to fly.';
    if (status.textContent !== line) status.textContent = line;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
