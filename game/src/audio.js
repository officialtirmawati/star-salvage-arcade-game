// Star Salvage — all sound is synthesized with WebAudio: short oscillator
// blips and slides, no audio files, nothing fetched over the network.
// The context is created on the first user gesture, so browsers allow it.
let audioCtx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

// Create (or wake) the audio context. Safe to call on every gesture.
export function ensureAudio() {
  if (typeof window === 'undefined') return;
  if (!audioCtx) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      audioCtx = new Ctor();
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function tone(freq, duration, type, volume, slideTo) {
  if (!audioCtx || muted) return;
  try {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Sound is garnish; a failed blip never stops the game.
  }
}

// One named sound per game event. `combo` lifts the catch pitch as the
// combo climbs, so a hot streak sounds hotter.
export function playSound(name, combo = 0) {
  if (!audioCtx || muted) return;
  switch (name) {
    case 'catch': {
      const base = 520 + Math.min(combo, 5) * 70;
      tone(base, 0.09, 'sine', 0.14);
      tone(base * 1.5, 0.12, 'sine', 0.08, base * 2);
      break;
    }
    case 'miss':
      tone(220, 0.16, 'triangle', 0.07, 130);
      break;
    case 'hit':
      tone(180, 0.28, 'square', 0.16, 55);
      tone(90, 0.32, 'sawtooth', 0.10, 40);
      break;
    case 'shieldPop':
      tone(880, 0.10, 'sine', 0.12, 1400);
      break;
    case 'power':
      tone(660, 0.08, 'sine', 0.12);
      setTimeout(() => tone(990, 0.12, 'sine', 0.12), 70);
      break;
    case 'wave':
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.11), i * 75));
      break;
    case 'start':
      [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.10), i * 80));
      break;
    case 'over':
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 140));
      break;
    default:
      break;
  }
}
