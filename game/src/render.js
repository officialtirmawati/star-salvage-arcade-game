// Star Salvage — every pixel the player sees: the starfield, the falling
// salvage, the skiff, the particles, the HUD and the title / pause /
// game-over screens. All art is drawn with canvas paths, no image files.
import { VIEW, SHIP, PALETTE, SCORE, RULES } from './config.js';
import { shieldActive } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Three slow nebula washes, fixed in place so the scene stays readable.
  ctx.fillStyle = PALETTE.nebulaA;
  ctx.beginPath();
  ctx.ellipse(180, 130, 260, 120, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.nebulaB;
  ctx.beginPath();
  ctx.ellipse(780, 380, 300, 140, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.nebulaC;
  ctx.beginPath();
  ctx.ellipse(700, 90, 200, 90, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Twinkling stars, drifting slowly downward.
  for (const star of world.stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#dfefff';
    ctx.beginPath();
    ctx.arc(star.x, (star.y + world.time * 6 * star.speed) % VIEW.height, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(Math.sin(shard.spin) * 0.35);
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.gold;
  if (shard.kind === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -shard.size);
    ctx.lineTo(shard.size * 0.7, 0);
    ctx.lineTo(0, shard.size);
    ctx.lineTo(-shard.size * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath();
    ctx.moveTo(0, -shard.size * 0.55);
    ctx.lineTo(shard.size * 0.35, 0);
    ctx.lineTo(0, shard.size * 0.55);
    ctx.lineTo(-shard.size * 0.35, 0);
    ctx.closePath();
    ctx.fill();
  } else if (shard.kind === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? shard.size : shard.size * 0.45;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, shard.size * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath();
    ctx.arc(-shard.size * 0.2, -shard.size * 0.2, shard.size * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMine(ctx, mine) {
  ctx.save();
  ctx.translate(mine.x, mine.y);
  const pulse = 1 + Math.sin(mine.pulse) * 0.12;
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 12;
  // Spikes.
  ctx.strokeStyle = '#7a1f2b';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = mine.spin + (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * mine.radius * 0.7, Math.sin(a) * mine.radius * 0.7);
    ctx.lineTo(Math.cos(a) * mine.radius * 1.45, Math.sin(a) * mine.radius * 1.45);
    ctx.stroke();
  }
  // Body.
  ctx.fillStyle = '#2a1218';
  ctx.beginPath();
  ctx.arc(0, 0, mine.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Hot core: the part the eye should fear.
  ctx.fillStyle = PALETTE.danger;
  ctx.beginPath();
  ctx.arc(0, 0, mine.radius * 0.42 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb3b3';
  ctx.beginPath();
  ctx.arc(0, 0, mine.radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, pickup) {
  ctx.save();
  ctx.translate(pickup.x, pickup.y);
  ctx.shadowBlur = 12;
  if (pickup.kind === 'heart') {
    ctx.shadowColor = PALETTE.magenta;
    ctx.fillStyle = PALETTE.magenta;
    const s = pickup.size;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.7);
    ctx.bezierCurveTo(-s * 1.1, -s * 0.1, -s * 0.6, -s * 0.9, 0, -s * 0.3);
    ctx.bezierCurveTo(s * 0.6, -s * 0.9, s * 1.1, -s * 0.1, 0, s * 0.7);
    ctx.fill();
    ctx.fillStyle = '#ffd3e6';
    ctx.beginPath();
    ctx.arc(-s * 0.3, -s * 0.25, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.shadowColor = PALETTE.cyan;
    ctx.strokeStyle = PALETTE.cyan;
    ctx.fillStyle = 'rgba(77, 232, 255, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2 + Math.sin(pickup.spin) * 0.2;
      const x = Math.cos(a) * pickup.size;
      const y = Math.sin(a) * pickup.size;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', 0, 1);
  }
  ctx.restore();
}

function drawShip(ctx, world) {
  const ship = world.ship;
  const x = ship.x;
  const y = SHIP.y;
  const flicker = 0.7 + Math.sin(world.time * 31) * 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.tilt * 0.08);
  if (world.time < world.graceUntil && Math.floor(world.time * 12) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  // Shield bubble.
  if (shieldActive(world)) {
    ctx.strokeStyle = 'rgba(77, 232, 255, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.fillStyle = 'rgba(77, 232, 255, 0.10)';
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Engine glow.
  ctx.shadowColor = '#ff9a3c';
  ctx.shadowBlur = 16 * flicker;
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.moveTo(-13, 12);
  ctx.lineTo(0, 12 + 16 * flicker + 8);
  ctx.lineTo(13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Hull: a wide salvage skiff with a swept nose.
  ctx.fillStyle = PALETTE.shipHull;
  ctx.beginPath();
  ctx.moveTo(-SHIP.width / 2, 4);
  ctx.lineTo(-28, -12);
  ctx.lineTo(28, -12);
  ctx.lineTo(SHIP.width / 2, 4);
  ctx.lineTo(30, 12);
  ctx.lineTo(-30, 12);
  ctx.closePath();
  ctx.fill();
  // Trim stripe.
  ctx.fillStyle = PALETTE.shipTrim;
  ctx.fillRect(-SHIP.width / 2 + 6, 2, SHIP.width - 12, 3);
  // Cockpit dome.
  ctx.fillStyle = '#2b6cb0';
  ctx.beginPath();
  ctx.arc(0, -10, 11, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#bfe6ff';
  ctx.beginPath();
  ctx.arc(-3, -13, 4, 0, Math.PI * 2);
  ctx.fill();
  // Magnet claws that reach up for the salvage.
  ctx.strokeStyle = PALETTE.shipTrim;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, -6);
  ctx.lineTo(-44, -20);
  ctx.moveTo(34, -6);
  ctx.lineTo(44, -20);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawLives(ctx, world) {
  const startX = 24;
  const y = 30;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('LIVES', startX, 14);
  for (let i = 0; i < RULES.maxLives; i++) {
    const cx = startX + 12 + i * 26;
    ctx.save();
    ctx.translate(cx, y);
    if (i < world.lives) {
      ctx.fillStyle = PALETTE.magenta;
      ctx.shadowColor = PALETTE.magenta;
      ctx.shadowBlur = 8;
    } else {
      ctx.fillStyle = 'rgba(143, 179, 204, 0.25)';
    }
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(-8, -2);
    ctx.lineTo(8, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawHud(ctx, world) {
  // Top bar: lives left, score centre, wave right — always on screen.
  drawLives(ctx, world);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hud;
  ctx.shadowColor = 'rgba(77, 232, 255, 0.55)';
  ctx.shadowBlur = 10;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 30);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('SCORE', VIEW.width / 2, 8);
  ctx.fillText(`HI ${String(world.hiScore).padStart(6, '0')}`, VIEW.width / 2, 54);

  if (world.combo > 1) {
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText(`COMBO x${world.combo}`, VIEW.width / 2, 76);
    // Combo timer bar.
    const w = 90 * Math.max(0, world.comboTimer / SCORE.comboLife);
    ctx.fillStyle = 'rgba(77, 232, 255, 0.35)';
    ctx.fillRect(VIEW.width / 2 - 45, 88, w, 4);
  }

  ctx.textAlign = 'right';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hud;
  ctx.fillText(`WAVE ${world.wave}`, VIEW.width - 24, 30);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('WAVE', VIEW.width - 24, 8);
  // Wave progress: catches still needed to clear this wave.
  const progress = world.caughtInWave / world.waveGoal;
  ctx.fillStyle = 'rgba(143, 179, 204, 0.30)';
  ctx.fillRect(VIEW.width - 124, 46, 100, 6);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(VIEW.width - 124, 46, 100 * progress, 6);
  ctx.fillText(`${world.caughtInWave}/${world.waveGoal} SHARDS`, VIEW.width - 24, 64);

  if (shieldActive(world)) {
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.cyan;
    const left = Math.max(0, world.shieldUntil - world.time);
    ctx.fillText(`SHIELD ${left.toFixed(1)}s`, 24, 62);
  }
}

function dimScreen(ctx, alpha) {
  ctx.fillStyle = `rgba(3, 5, 12, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawTitle(ctx, world) {
  dimScreen(ctx, 0.45);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#eafcff';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('STAR SALVAGE', VIEW.width / 2, 150);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('CATCH THE SHARDS  •  DODGE THE MINES', VIEW.width / 2, 200);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hud;
  ctx.fillText('Steer with the LEFT / RIGHT arrow keys or A / D, or move your mouse. P pauses, M mutes.', VIEW.width / 2, 250);
  ctx.fillText('Shards build your combo — each catch pays more. Mines cost a life.', VIEW.width / 2, 276);
  ctx.fillText('Hearts restore a life. Shield cells pop mines for bonus points.', VIEW.width / 2, 302);
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 372);
  }
  if (world.hiScore > 0) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(`BEST SALVAGE: ${world.hiScore}`, VIEW.width / 2, 420);
  }
}

function drawPaused(ctx) {
  dimScreen(ctx, 0.55);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 240);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Press P or click to keep salvaging', VIEW.width / 2, 292);
}

function drawGameOver(ctx, world) {
  dimScreen(ctx, 0.62);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb3b3';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('MISSION OVER', VIEW.width / 2, 140);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('THE SKIFF IS DOWN — BUT THE HAUL IS YOURS', VIEW.width / 2, 182);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 240);
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 292);
  ctx.shadowBlur = 0;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hud;
  ctx.fillText(
    `Wave ${world.wave}  •  ${world.stats.caught} shards caught  •  Best combo x${world.bestCombo}  •  ${world.stats.minesHit} mine${world.stats.minesHit === 1 ? '' : 's'} hit`,
    VIEW.width / 2,
    352,
  );
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(`Best salvage so far: ${world.hiScore}`, VIEW.width / 2, 382);
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW.width / 2, 438);
  }
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackground(ctx, world);
  for (const shard of world.shards) drawShard(ctx, shard);
  for (const mine of world.mines) drawMine(ctx, mine);
  for (const pickup of world.pickups) drawPickup(ctx, pickup);
  if (world.state !== 'title') drawShip(ctx, world);
  drawParticles(ctx, world);
  drawFloats(ctx, world);
  drawHud(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 60, ${world.flash * 0.9})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (world.missFlash > 0) {
    ctx.fillStyle = `rgba(255, 217, 74, ${world.missFlash})`;
    ctx.fillRect(0, 0, VIEW.width, 6);
  }
  if (world.state === 'title') drawTitle(ctx, world);
  else if (world.state === 'paused') drawPaused(ctx);
  else if (world.state === 'over') drawGameOver(ctx, world);
  ctx.restore();
}
