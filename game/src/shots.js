// Star Salvage — deterministic screenshot runs. A URL like
// ?shot=play&seed=1 plays the real rules forward from a fresh world with an
// autopilot steering the skiff, for a fixed number of fixed steps, so each
// screenshot is exactly what a real game looks like at that moment.
//   start — the title screen over five seconds of drifting salvage.
//   play  — a sharp pilot playing for about twenty-six seconds.
//   end   — a clumsy pilot that keeps flying until the mission ends.
import { createWorld, startGame, stepWorld, STEP } from './world.js';

export function runShotMode(mode, seed) {
  const world = createWorld(seed);
  if (mode === 'start') {
    for (let i = 0; i < 300; i++) {
      stepWorld(world, null, STEP);
    }
    return world;
  }
  startGame(world);
  const maxSteps = mode === 'play' ? 26 * 60 : 240 * 60;
  const skill = mode === 'play' ? 1 : 0.15;
  for (let step = 0; step < maxSteps; step++) {
    stepWorld(world, { autopilot: skill }, STEP);
    if (mode === 'end' && world.state === 'over') break;
  }
  return world;
}
