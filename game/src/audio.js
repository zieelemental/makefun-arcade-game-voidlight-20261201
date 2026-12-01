// VOIDLIGHT — synthesized sound. One job: every beep, boom and bass note is
// made here with the Web Audio API; no audio file is ever loaded, so the game
// stays fully offline. Audio starts only after a user gesture.
let ctx = null;
let master = null;
let musicTimer = null;
let muted = false;
let musicStep = 0;

const MUSIC_BASS = [55, 0, 55, 65.41, 55, 0, 49, 58.27];
const MUSIC_ARP = [220, 261.63, 329.63, 440, 329.63, 261.63];

function ensure() {
  if (ctx) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Sound must never break the game.
  }
}

function noise(dur, vol, lowpass) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  } catch {
    // Sound must never break the game.
  }
}

export const audio = {
  // Call from the first key/click: browsers require a gesture to start audio.
  unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  },
  shoot() { tone(880, 0.07, 'square', 0.10, 320); },
  enemyDie() { tone(320, 0.16, 'sawtooth', 0.14, 60); noise(0.12, 0.10, 2400); },
  gem() { tone(1320, 0.09, 'sine', 0.12, 1980); },
  power() { tone(523, 0.12, 'triangle', 0.16, 784); tone(784, 0.14, 'triangle', 0.12, 1046); },
  playerHit() { tone(160, 0.35, 'sawtooth', 0.22, 40); noise(0.35, 0.25, 1200); },
  waveClear() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.14), i * 90)); },
  gameOver() { [392, 311, 233, 175].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.16), i * 160)); },
  nearMiss() { tone(1568, 0.06, 'sine', 0.07, 2093); },
  startMusic() {
    if (!ensure() || musicTimer) return;
    musicTimer = setInterval(() => {
      if (muted || !ctx) return;
      const bass = MUSIC_BASS[musicStep % MUSIC_BASS.length];
      if (bass) tone(bass, 0.22, 'triangle', 0.16);
      if (musicStep % 2 === 0) {
        tone(MUSIC_ARP[(musicStep / 2) % MUSIC_ARP.length], 0.16, 'sine', 0.045);
      }
      musicStep++;
    }, 170);
  },
  stopMusic() {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
  },
  toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  },
  get isMuted() {
    return muted;
  },
};
