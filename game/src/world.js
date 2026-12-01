// Star Salvage — the world: every rule of the game, pure state plus a step
// function. No drawing and no sound here, so the same step can drive the
// live game and the deterministic screenshot runs alike.
import { VIEW, SHIP, FALL, SPAWN, SCORE, RULES } from './config.js';
import { makeRng } from './random.js';

export const STEP = 1 / 60;

export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: rng.range(0, VIEW.width),
      y: rng.range(0, VIEW.height),
      r: rng.range(0.6, 2.3),
      twinkle: rng.range(0, Math.PI * 2),
      speed: rng.range(0.3, 1.6),
    });
  }
  return {
    seed,
    rng,
    time: 0,
    // 'title' | 'playing' | 'paused' | 'over'
    state: 'title',
    ship: { x: VIEW.width / 2, targetX: VIEW.width / 2, tilt: 0, speed: 0 },
    lives: RULES.startLives,
    score: 0,
    hiScore: 0,
    combo: 0,
    bestCombo: 0,
    comboTimer: 0,
    wave: 1,
    caughtInWave: 0,
    waveGoal: RULES.waveGoal,
    shieldUntil: -1,
    graceUntil: -1,
    spawnTimer: 0.7,
    shards: [],
    mines: [],
    pickups: [],
    particles: [],
    floats: [],
    stars,
    shake: 0,
    flash: 0,
    missFlash: 0,
    overAt: 0,
    stats: { caught: 0, missed: 0, minesHit: 0, shieldPops: 0 },
  };
}

export function startGame(world) {
  world.state = 'playing';
  world.lives = RULES.startLives;
  world.score = 0;
  world.combo = 0;
  world.bestCombo = 0;
  world.comboTimer = 0;
  world.wave = 1;
  world.caughtInWave = 0;
  world.waveGoal = RULES.waveGoal;
  world.shieldUntil = -1;
  world.graceUntil = -1;
  world.spawnTimer = 0.7;
  world.shards = [];
  world.mines = [];
  world.pickups = [];
  world.particles = [];
  world.floats = [];
  world.shake = 0;
  world.flash = 0;
  world.missFlash = 0;
  world.stats = { caught: 0, missed: 0, minesHit: 0, shieldPops: 0 };
}

export function togglePause(world) {
  if (world.state === 'playing') world.state = 'paused';
  else if (world.state === 'paused') world.state = 'playing';
}

export function shieldActive(world) {
  return world.time < world.shieldUntil;
}

function spawnInterval(world) {
  return Math.max(SPAWN.minInterval, SPAWN.baseInterval - (world.wave - 1) * SPAWN.perWave);
}

function spawnOne(world) {
  const rng = world.rng;
  const mineWeight = SPAWN.mineWeight + (world.wave - 1) * SPAWN.minePerWave;
  const total = SPAWN.shardWeight + mineWeight + SPAWN.heartWeight + SPAWN.shieldWeight;
  const roll = rng.next() * total;
  const x = rng.range(36, VIEW.width - 36);
  const drift = rng.range(-FALL.drift, FALL.drift);
  if (roll < SPAWN.shardWeight) {
    world.shards.push({
      x, y: -18, vy: FALL.shardBase + (world.wave - 1) * FALL.shardPerWave + rng.range(0, FALL.shardJitter),
      vx: drift, spin: rng.range(0, Math.PI * 2), spinSpeed: rng.range(1.5, 3.5),
      size: rng.range(13, 17), kind: rng.pick(['diamond', 'star', 'orb']),
    });
  } else if (roll < SPAWN.shardWeight + mineWeight) {
    world.mines.push({
      x, y: -22, vy: FALL.mineBase + (world.wave - 1) * FALL.minePerWave + rng.range(0, FALL.mineJitter),
      vx: drift, spin: rng.range(0, Math.PI * 2), spinSpeed: rng.range(0.8, 2),
      radius: rng.range(15, 19), pulse: rng.range(0, Math.PI * 2),
    });
  } else if (roll < SPAWN.shardWeight + mineWeight + SPAWN.heartWeight) {
    world.pickups.push({
      x, y: -18, vy: FALL.pickupBase, vx: drift, kind: 'heart', spin: 0, size: 15,
    });
  } else {
    world.pickups.push({
      x, y: -18, vy: FALL.pickupBase, vx: drift, kind: 'shield', spin: 0, size: 15,
    });
  }
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng.range(0, Math.PI * 2);
    const v = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 30,
      life: world.rng.range(0.35, 0.8),
      maxLife: 0.8,
      size: world.rng.range(1.5, 4),
      color,
    });
  }
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

function loseLife(world, x, y) {
  world.lives -= 1;
  world.stats.minesHit += 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.graceUntil = world.time + RULES.graceAfterHit;
  world.shake = 0.45;
  world.flash = 0.35;
  burst(world, x, y, '#ff5f5f', 26, 260);
  if (world.lives <= 0) {
    world.lives = 0;
    world.state = 'over';
    world.overAt = world.time;
    if (world.score > world.hiScore) world.hiScore = world.score;
    burst(world, world.ship.x, SHIP.y, '#ffd94a', 40, 320);
    return 'over';
  }
  return 'hit';
}

// Steer the skiff. Human input is {left, right, pointerX}; the screenshot
// autopilot passes {autopilot: skill} where skill 1 is sharp and 0 is clumsy.
function steerShip(world, input, dt) {
  const ship = world.ship;
  let target = ship.targetX;
  if (input && typeof input.autopilot === 'number') {
    target = autopilotTarget(world, input.autopilot);
  } else if (input) {
    if (input.pointerX !== null && input.pointerX !== undefined) {
      target = input.pointerX;
    } else {
      if (input.left) target -= SHIP.speed * dt;
      if (input.right) target += SHIP.speed * dt;
      target = Math.max(SHIP.width / 2, Math.min(VIEW.width - SHIP.width / 2, target));
      ship.targetX = target;
      ship.x = target;
      ship.tilt = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      return;
    }
  }
  // Glide toward the target; a clumsy pilot glides slower.
  const glide = input && typeof input.autopilot === 'number'
    ? 9 - (1 - input.autopilot) * 5.5
    : 14;
  const prev = ship.x;
  ship.x += (target - ship.x) * Math.min(1, glide * dt);
  ship.x = Math.max(SHIP.width / 2, Math.min(VIEW.width - SHIP.width / 2, ship.x));
  ship.targetX = ship.x;
  ship.tilt = Math.max(-1, Math.min(1, (ship.x - prev) / Math.max(1, 7 * dt) / 40));
}

// Where the autopilot wants to be: under the lowest shard it can reach,
// sidestepping a mine that is falling straight at the skiff. Lower skill
// means a noisier read of the sky and no mine-dodging at all.
function autopilotTarget(world, skill) {
  const ship = world.ship;
  let best = null;
  let bestY = -Infinity;
  for (const shard of world.shards) {
    if (shard.y > bestY && shard.y < SHIP.y - 40) {
      best = shard;
      bestY = shard.y;
    }
  }
  let target = best ? best.x : VIEW.width / 2;
  if (skill > 0.5) {
    for (const mine of world.mines) {
      const dy = SHIP.y - mine.y;
      if (dy > 0 && dy < 150 && Math.abs(mine.x - ship.x) < 64) {
        target = mine.x < ship.x ? ship.x + 120 : ship.x - 120;
        break;
      }
    }
  }
  if (skill < 1) {
    target += world.rng.range(-1, 1) * (1 - skill) * 170;
  }
  return Math.max(SHIP.width / 2, Math.min(VIEW.width - SHIP.width / 2, target));
}

// Advance the world one fixed step. Returns the sound events that fired.
export function stepWorld(world, input, dt) {
  const events = [];
  world.time += dt;
  for (const star of world.stars) {
    star.twinkle += dt * star.speed;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
  if (world.missFlash > 0) world.missFlash = Math.max(0, world.missFlash - dt);
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 140 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floats) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  world.floats = world.floats.filter((f) => f.life > 0);

  if (world.state === 'title') {
    // Attract mode: shards drift down behind the title, nothing is caught.
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = 0.9;
      spawnOne(world);
    }
    driftFalling(world, dt);
    world.shards = world.shards.filter((s) => s.y < VIEW.height + 30);
    world.mines = world.mines.filter((m) => m.y < VIEW.height + 30);
    world.pickups = world.pickups.filter((p) => p.y < VIEW.height + 30);
    return events;
  }
  if (world.state !== 'playing') return events;

  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  steerShip(world, input, dt);

  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    world.spawnTimer = spawnInterval(world) * world.rng.range(0.75, 1.25);
    spawnOne(world);
  }

  driftFalling(world, dt);

  const ship = world.ship;
  const shielded = shieldActive(world);
  const graced = world.time < world.graceUntil;

  // Shards: catch them on the skiff's deck, or lose the combo when one
  // slips past.
  for (const shard of world.shards) {
    if (Math.abs(shard.x - ship.x) < SHIP.catchReach && Math.abs(shard.y - SHIP.y) < SHIP.catchHeight) {
      shard.caught = true;
      world.combo = Math.min(world.combo + 1, SCORE.maxCombo);
      world.bestCombo = Math.max(world.bestCombo, world.combo);
      world.comboTimer = SCORE.comboLife;
      const mult = world.combo;
      const points = SCORE.shard * mult;
      world.score += points;
      world.caughtInWave += 1;
      world.stats.caught += 1;
      burst(world, shard.x, shard.y, '#ffd94a', 10, 170);
      addFloat(world, shard.x, shard.y - 12, `+${points}`, mult > 1 ? '#4de8ff' : '#ffd94a');
      events.push('catch');
      if (world.caughtInWave >= world.waveGoal) {
        world.wave += 1;
        world.caughtInWave = 0;
        world.waveGoal += RULES.waveGoalGrowth;
        events.push('wave');
        addFloat(world, VIEW.width / 2, 170, `WAVE ${world.wave}`, '#4de8ff');
      }
    } else if (shard.y > VIEW.height + 24) {
      shard.missed = true;
      world.stats.missed += 1;
      if (world.combo > 0) {
        world.combo = 0;
        world.comboTimer = 0;
        world.missFlash = RULES.missFlash;
        events.push('miss');
      }
    }
  }
  world.shards = world.shards.filter((s) => !s.caught && !s.missed && s.y < VIEW.height + 30);

  // Mines: a shield pops them for points; otherwise they cost a life.
  for (const mine of world.mines) {
    const hit = Math.abs(mine.x - ship.x) < SHIP.catchReach - 6 && Math.abs(mine.y - SHIP.y) < SHIP.catchHeight - 4;
    if (hit && !graced) {
      mine.gone = true;
      if (shielded) {
        world.score += SCORE.shieldedMine;
        world.stats.shieldPops += 1;
        burst(world, mine.x, mine.y, '#4de8ff', 18, 240);
        addFloat(world, mine.x, mine.y - 12, `+${SCORE.shieldedMine}`, '#4de8ff');
        events.push('shieldPop');
      } else {
        const outcome = loseLife(world, mine.x, mine.y);
        events.push(outcome);
      }
    } else if (mine.y > VIEW.height + 30) {
      mine.gone = true;
    }
  }
  world.mines = world.mines.filter((m) => !m.gone);

  // Pickups: a heart restores a life, a shield cell arms the deflector.
  for (const pickup of world.pickups) {
    if (Math.abs(pickup.x - ship.x) < SHIP.catchReach && Math.abs(pickup.y - SHIP.y) < SHIP.catchHeight) {
      pickup.taken = true;
      if (pickup.kind === 'heart') {
        world.lives = Math.min(RULES.maxLives, world.lives + 1);
        addFloat(world, pickup.x, pickup.y - 12, '+1 LIFE', '#ff5fa2');
      } else {
        world.shieldUntil = world.time + RULES.shieldSeconds;
        addFloat(world, pickup.x, pickup.y - 12, 'SHIELD UP', '#4de8ff');
      }
      burst(world, pickup.x, pickup.y, pickup.kind === 'heart' ? '#ff5fa2' : '#4de8ff', 12, 180);
      events.push('power');
    } else if (pickup.y > VIEW.height + 30) {
      pickup.taken = true;
    }
  }
  world.pickups = world.pickups.filter((p) => !p.taken);

  return events;
}

function driftFalling(world, dt) {
  for (const list of [world.shards, world.mines, world.pickups]) {
    for (const item of list) {
      item.y += item.vy * dt;
      item.x += item.vx * dt;
      if (item.x < 20 || item.x > VIEW.width - 20) item.vx *= -1;
      if (item.spin !== undefined) item.spin += (item.spinSpeed || 1) * dt;
      if (item.pulse !== undefined) item.pulse += dt * 3;
    }
  }
}
