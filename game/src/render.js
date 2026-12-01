// All canvas drawing for LUMEN DRIFT: the starfield, the skiff, orbs and
// shards, the HUD (score top-center, lives top-left, wave top-right), and
// the title, pause and game-over screens. Nothing here mutates the world.

import { CONFIG } from './config.js';

const cfg = CONFIG;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, cfg.height);
  grad.addColorStop(0, cfg.colors.bgTop);
  grad.addColorStop(1, cfg.colors.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cfg.width, cfg.height);

  // Faint drifting grid.
  ctx.strokeStyle = cfg.colors.grid;
  ctx.lineWidth = 1;
  const step = 64;
  const offset = (time * 12) % step;
  ctx.beginPath();
  for (let x = offset; x <= cfg.width; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, cfg.height);
  }
  for (let y = offset; y <= cfg.height; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(cfg.width, y);
  }
  ctx.stroke();

  // Stars, twinkling on a seeded phase.
  for (const star of world.state.stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * star.twinkle + star.phase));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // A soft nebula glow, fixed in place.
  const nebula = ctx.createRadialGradient(1020, 150, 20, 1020, 150, 320);
  nebula.addColorStop(0, 'rgba(120, 80, 255, 0.16)');
  nebula.addColorStop(1, 'rgba(120, 80, 255, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(700, 0, 580, 470);
}

function drawShip(ctx, ship, world) {
  // Engine trail.
  for (let i = 0; i < ship.trail.length; i++) {
    const p = ship.trail[i];
    const age = p.age;
    if (age > 0.35) continue;
    const alpha = (1 - age / 0.35) * 0.5;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = cfg.colors.shipTrail;
    ctx.beginPath();
    ctx.arc(p.x, p.y, cfg.shipRadius * (1 - age), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const blinking = ship.invulnerable > 0 && Math.floor(ship.invulnerable * 14) % 2 === 0;
  if (blinking) ctx.globalAlpha = 0.35;

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // A dart-shaped light-skiff.
  ctx.fillStyle = cfg.colors.ship;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-14, -13);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-14, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cfg.colors.shipCore;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  // Dash glow while dashing: a soft halo, never hiding the dart.
  if (ship.dashTimer > 0) {
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#bff6ff';
    ctx.beginPath();
    ctx.arc(0, 0, cfg.shipRadius + 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawOrb(ctx, orb) {
  const pulse = 1 + Math.sin(orb.age) * 0.12;
  const radius = orb.radius * pulse;
  const color = orb.risky ? cfg.colors.riskOrb : cfg.colors.orb;
  const core = orb.risky ? cfg.colors.riskOrbCore : cfg.colors.orbCore;
  const glow = ctx.createRadialGradient(orb.x, orb.y, 1, orb.x, orb.y, radius * 2.6);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, radius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  if (orb.risky) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawShard(ctx, shard) {
  const glow = ctx.createRadialGradient(shard.x, shard.y, 1, shard.x, shard.y, shard.radius * 2.2);
  glow.addColorStop(0, 'rgba(177, 75, 255, 0.5)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(shard.x, shard.y, shard.radius * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.rotation);
  // A jagged void shard: a six-pointed star.
  ctx.fillStyle = cfg.colors.shard;
  ctx.strokeStyle = cfg.colors.shardEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const points = 6;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? shard.radius : shard.radius * 0.45;
    const a = (i / (points * 2)) * Math.PI * 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = cfg.colors.shardCore;
  ctx.beginPath();
  ctx.arc(0, 0, shard.radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.state.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTexts(ctx, world) {
  ctx.textAlign = 'center';
  for (const t of world.state.texts) {
    ctx.globalAlpha = Math.max(0, 1 - t.age / t.life);
    ctx.font = `bold ${t.size}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -4, -4, -11, 0, -5);
  ctx.bezierCurveTo(4, -11, 9, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5d6c' : 'rgba(255, 93, 108, 0.18)';
  ctx.fill();
  if (!filled) {
    ctx.strokeStyle = 'rgba(255, 93, 108, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, world, muted) {
  const s = world.state;
  // Score, big and top-center.
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.text;
  ctx.fillText(String(s.score).padStart(6, '0'), cfg.width / 2, 52);
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.dimText;
  ctx.fillText('SCORE', cfg.width / 2, 72);

  // Lives, top-left corner.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.dimText;
  ctx.fillText('LIVES', 28, 34);
  for (let i = 0; i < cfg.startLives; i++) {
    drawHeart(ctx, 44 + i * 34, 56, 22, i < s.lives);
  }

  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.dimText;
  ctx.fillText('WAVE', cfg.width - 28, 34);
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.text;
  ctx.fillText(String(s.wave), cfg.width - 28, 66);
  if (s.storm) {
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = cfg.colors.danger;
    ctx.fillText('SHARD STORM', cfg.width - 28, 92);
  }

  // Combo meter under the score.
  if (s.combo >= 2) {
    const w = 180;
    const x = cfg.width / 2 - w / 2;
    const y = 84;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    roundRect(ctx, x, y, w, 10, 5);
    ctx.fill();
    ctx.fillStyle = cfg.colors.combo;
    roundRect(ctx, x, y, w * (s.comboTimer / cfg.comboWindow), 10, 5);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = cfg.colors.combo;
    ctx.fillText(`COMBO x${s.multiplier.toFixed(2)}  (${s.combo})`, cfg.width / 2, y + 30);
  }

  // Dash cooldown, bottom-center.
  const dashW = 150;
  const dashX = cfg.width / 2 - dashW / 2;
  const dashY = cfg.height - 34;
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.dimText;
  ctx.fillText('DASH', cfg.width / 2, dashY - 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  roundRect(ctx, dashX, dashY, dashW, 8, 4);
  ctx.fill();
  const ready = world.ship.dashCooldown <= 0;
  ctx.fillStyle = ready ? cfg.colors.dashReady : cfg.colors.dashCool;
  const frac = ready ? 1 : 1 - world.ship.dashCooldown / cfg.dashCooldown;
  roundRect(ctx, dashX, dashY, dashW * frac, 8, 4);
  ctx.fill();
  if (ready) {
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = cfg.colors.dashReady;
    ctx.fillText('READY — CLICK / SPACE', cfg.width / 2, dashY + 24);
  }

  // Mute state, bottom-left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.dimText;
  ctx.fillText(muted ? 'MUTED (M)' : 'SOUND ON (M)', 28, cfg.height - 22);
}

function drawCenteredPanel(ctx, title, lines, accent) {
  const w = 640;
  const h = 120 + lines.length * 34;
  const x = cfg.width / 2 - w / 2;
  const y = cfg.height / 2 - h / 2;
  ctx.fillStyle = 'rgba(5, 10, 28, 0.82)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(title, cfg.width / 2, y + 64);
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.text;
  lines.forEach((line, i) => {
    ctx.fillText(line, cfg.width / 2, y + 108 + i * 34);
  });
}

export function drawTitle(ctx, world, best) {
  drawBackground(ctx, world, 0);
  for (const orb of world.state.orbs) drawOrb(ctx, orb);
  ctx.fillStyle = 'rgba(4, 8, 22, 0.55)';
  ctx.fillRect(0, 0, cfg.width, cfg.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.ship;
  ctx.fillText('LUMEN DRIFT', cfg.width / 2, 210);
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.orb;
  ctx.fillText('Ride the light. Dodge the void.', cfg.width / 2, 252);
  const lines = [
    'MOUSE steers your skiff — CLICK or SPACE to dash',
    'WASD / ARROWS move too — collect lumen orbs, chain combos',
    'Orbs near a void shard pay TRIPLE — near misses pay +5',
    'Touch a shard and you lose a life. Three lives. Good luck.',
    '',
    'CLICK or press ENTER to start',
  ];
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.text;
  lines.forEach((line, i) => {
    ctx.fillText(line, cfg.width / 2, 330 + i * 36);
  });
  if (best > 0) {
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = cfg.colors.combo;
    ctx.fillText(`BEST SCORE: ${best}`, cfg.width / 2, 330 + lines.length * 36 + 8);
  }
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.dimText;
  ctx.fillText('P pause · M mute · R restart', cfg.width / 2, cfg.height - 40);
}

export function drawGameOver(ctx, world, best, isNewBest) {
  drawBackground(ctx, world, 0);
  ctx.fillStyle = 'rgba(4, 8, 22, 0.6)';
  ctx.fillRect(0, 0, cfg.width, cfg.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.danger;
  ctx.fillText('GAME OVER', cfg.width / 2, 210);
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.dimText;
  ctx.fillText('THE VOID CLAIMS ANOTHER SKIFF', cfg.width / 2, 246);
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.text;
  ctx.fillText('FINAL SCORE', cfg.width / 2, 330);
  ctx.font = 'bold 72px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.orb;
  ctx.fillText(String(world.state.score), cfg.width / 2, 412);
  ctx.font = '22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.text;
  ctx.fillText(`Wave reached: ${world.state.wave}    ·    Orbs collected: ${world.state.orbsCollected}    ·    Best combo: x${world.state.bestCombo}`, cfg.width / 2, 470);
  ctx.fillText(`Near misses: ${world.state.nearMisses}`, cfg.width / 2, 504);
  if (isNewBest) {
    ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = cfg.colors.combo;
    ctx.fillText('★ NEW BEST SCORE ★', cfg.width / 2, 552);
  } else {
    ctx.font = '20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = cfg.colors.dimText;
    ctx.fillText(`Best score: ${best}`, cfg.width / 2, 552);
  }
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = cfg.colors.ship;
  ctx.fillText('Press R or ENTER to play again', cfg.width / 2, 620);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 8, 22, 0.55)';
  ctx.fillRect(0, 0, cfg.width, cfg.height);
  drawCenteredPanel(ctx, 'PAUSED', ['Press P to resume', 'R restarts the run'], cfg.colors.ship);
}

export function drawWorld(ctx, world, time, muted) {
  ctx.save();
  if (world.state.shake > 0) {
    const mag = world.state.shake;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackground(ctx, world, time);
  for (const orb of world.state.orbs) drawOrb(ctx, orb);
  for (const shard of world.state.shards) drawShard(ctx, shard);
  drawShip(ctx, world.ship, world);
  drawParticles(ctx, world);
  drawTexts(ctx, world);
  ctx.restore();
  if (world.state.flash > 0) {
    ctx.globalAlpha = world.state.flash * 0.5;
    ctx.fillStyle = cfg.colors.danger;
    ctx.fillRect(0, 0, cfg.width, cfg.height);
    ctx.globalAlpha = 1;
  }
  drawHud(ctx, world, muted);
}
