// VOIDLIGHT — keyboard and mouse. One job: turn browser events into one plain
// input object the update step reads, with logical (arena) mouse coordinates.
import { W, H } from './config.js';

export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,
    aimX: W / 2,
    aimY: H / 2 - 120,
    // Edge-triggered actions, consumed by the game each frame.
    pressedEnter: false,
    pressedRestart: false,
    pressedPause: false,
    pressedMute: false,
    clicked: false,
  };

  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'fire',
  };

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    const ox = (rect.width - W * scale) / 2;
    const oy = (rect.height - H * scale) / 2;
    return {
      x: (clientX - rect.left - ox) / scale,
      y: (clientY - rect.top - oy) / scale,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Enter') input.pressedEnter = true;
    if (e.code === 'KeyR') input.pressedRestart = true;
    if (e.code === 'KeyP') input.pressedPause = true;
    if (e.code === 'KeyM') input.pressedMute = true;
    const field = keyMap[e.code];
    if (field) {
      input[field] = true;
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e) => {
    const field = keyMap[e.code];
    if (field) input[field] = false;
  });

  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.fire = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e.clientX, e.clientY);
    input.aimX = p.x;
    input.aimY = p.y;
  });

  canvas.addEventListener('mousedown', (e) => {
    const p = toLogical(e.clientX, e.clientY);
    input.aimX = p.x;
    input.aimY = p.y;
    input.fire = true;
    input.clicked = true;
  });

  window.addEventListener('mouseup', () => {
    input.fire = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}

// Clear the edge-triggered flags after the game has read them.
export function consumeEdges(input) {
  input.pressedEnter = false;
  input.pressedRestart = false;
  input.pressedPause = false;
  input.pressedMute = false;
  input.clicked = false;
}
