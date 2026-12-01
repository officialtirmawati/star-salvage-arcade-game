// Star Salvage — bootstrap: size the canvas, run the fixed-step loop, wire
// the keys and the pointer, and handle the deterministic screenshot modes.
// The live game runs on requestAnimationFrame with a 1/60 s accumulator so
// play feels the same on any display; the shot modes step the world
// synchronously instead and draw a single frame.
import { VIEW } from './config.js';
import { createWorld, startGame, stepWorld, togglePause, STEP } from './world.js';
import { drawWorld } from './render.js';
import { createInput } from './input.js';
import { ensureAudio, playSound, toggleMuted } from './audio.js';
import { runShotMode } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed') || '1');
const seed = Number.isFinite(seedParam) && seedParam !== 0 ? seedParam : 1;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function announce(world) {
  if (!statusLine) return;
  statusLine.textContent =
    `Star Salvage. Score ${world.score}. Lives ${world.lives}. Wave ${world.wave}. ` +
    (world.state === 'over' ? `Mission over. Final score ${world.score}.` : '');
}

// ---- Screenshot mode: one deterministic frame, then stop. ----
if (shot === 'start' || shot === 'play' || shot === 'end') {
  const world = runShotMode(shot, seed);
  drawWorld(ctx, world);
  announce(world);
  window.__world = world;
} else {
  // ---- Live game. ----
  const world = createWorld((Math.random() * 1e9) | 0);
  // A read-only handle for debugging and play-tests; the game never reads it.
  window.__world = world;
  const input = createInput(canvas);
  let last = performance.now();
  let accumulator = 0;
  let lastAnnounced = '';

  function playEvents(events) {
    for (const event of events) {
      if (event === 'catch') playSound('catch', world.combo);
      else if (event === 'miss') playSound('miss');
      else if (event === 'hit') playSound('hit');
      else if (event === 'shieldPop') playSound('shieldPop');
      else if (event === 'power') playSound('power');
      else if (event === 'wave') playSound('wave');
      else if (event === 'over') playSound('over');
    }
  }

  function launch() {
    ensureAudio();
    if (world.state === 'title' || world.state === 'over') {
      startGame(world);
      playSound('start');
    } else if (world.state === 'paused') {
      togglePause(world);
    }
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'enter' || key === ' ') {
      ensureAudio();
      launch();
    } else if (key === 'p' || key === 'escape') {
      if (world.state === 'playing' || world.state === 'paused') togglePause(world);
    } else if (key === 'r') {
      if (world.state === 'over' || world.state === 'paused') {
        ensureAudio();
        startGame(world);
        playSound('start');
      }
    } else if (key === 'm') {
      toggleMuted();
    }
  });
  canvas.addEventListener('pointerdown', () => {
    ensureAudio();
    if (world.state === 'title' || world.state === 'over') launch();
    else if (world.state === 'paused') togglePause(world);
  });

  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      accumulator -= STEP;
      guard += 1;
      const events = stepWorld(world, input, STEP);
      playEvents(events);
    }
    if (guard === 5) accumulator = 0;
    drawWorld(ctx, world);
    const summary = `${world.state}:${world.score}:${world.lives}:${world.wave}`;
    if (summary !== lastAnnounced) {
      lastAnnounced = summary;
      announce(world);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
