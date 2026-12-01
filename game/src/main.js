// LUMEN DRIFT — entry point. Owns the game loop, the state machine
// (title / playing / paused / over) and the screenshot hooks. The
// simulation lives in world.js, the drawing in render.js.

import { CONFIG } from './config.js';
import { createWorld } from './world.js';
import { drawWorld, drawTitle, drawGameOver, drawPaused } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

let world = createWorld(20261201);
let mode = 'title';
let best = 0;
let isNewBest = false;
let time = 0;
let last = performance.now();

try {
  best = Number(window.localStorage.getItem('lumen-drift-best') || 0) || 0;
} catch {
  best = 0;
}

function saveBest() {
  try {
    window.localStorage.setItem('lumen-drift-best', String(best));
  } catch {
    // Storage may be unavailable; the best score is a nicety, not the game.
  }
}

function startRun() {
  world = createWorld((Math.random() * 0xffffffff) >>> 0);
  mode = 'playing';
  isNewBest = false;
  audio.unlock();
  audio.start();
}

function endRun() {
  mode = 'over';
  isNewBest = world.state.score > best;
  if (isNewBest) {
    best = world.state.score;
    saveBest();
  }
  audio.gameOver();
}

function step(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  if (input.consumeMute()) {
    const muted = audio.toggleMute();
    void muted;
  }

  if (mode === 'title') {
    // A few decorative orbs drift behind the title.
    if (world.state.orbs.length < 6 && Math.random() < dt * 2) world.spawnOrb();
    for (const orb of world.state.orbs) {
      orb.age += dt * orb.pulse;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
    }
    drawTitle(ctx, world, best);
    if (input.consumeAnyKey() || input.consumeDash()) startRun();
  } else if (mode === 'playing') {
    if (input.consumePause()) {
      mode = 'paused';
    } else {
      const result = world.update(dt, input, audio);
      drawWorld(ctx, world, time, audio.isMuted());
      if (result === 'dead') endRun();
    }
  } else if (mode === 'paused') {
    drawWorld(ctx, world, time, audio.isMuted());
    drawPaused(ctx);
    if (input.consumePause()) mode = 'playing';
    else if (input.consumeRestart()) startRun();
  } else if (mode === 'over') {
    drawGameOver(ctx, world, best, isNewBest);
    if (input.consumeRestart()) startRun();
  }

  requestAnimationFrame(step);
}

// ---- Screenshot hooks -------------------------------------------------
// `?shot=title|play|intense|over` stages the real game in a state worth
// photographing. The game itself renders every pixel; the hook only sets
// up a plausible mid-run situation, the way loading a save would.

function stagePlay(intense) {
  world = createWorld(intense ? 777001 : 424242);
  mode = 'playing';
  const s = world.state;
  s.score = intense ? 1840 : 620;
  s.wave = intense ? 4 : 2;
  s.waveTime = intense ? 14 : 8;
  s.combo = intense ? 12 : 6;
  s.comboTimer = 2.4;
  s.multiplier = 1 + s.combo * CONFIG.comboStep;
  s.bestCombo = s.combo;
  s.orbsCollected = intense ? 47 : 18;
  s.nearMisses = intense ? 9 : 3;
  if (intense) {
    s.storm = true;
    s.stormTimer = 5;
  }
  // Seed the field: orbs scattered, shards drifting in, a couple of risk
  // orbs glowing pink beside shards.
  for (let i = 0; i < (intense ? 10 : 7); i++) world.spawnOrb();
  for (let i = 0; i < (intense ? 14 : 8); i++) world.spawnShard(false);
  world.ship.x = 560;
  world.ship.y = 480;
  world.ship.vx = 120;
  world.ship.vy = -60;
  world.ship.angle = -0.4;
  // Let the world tick a few frames so trails and glows settle.
  for (let i = 0; i < 12; i++) world.update(1 / 60, input, audio);
  drawWorld(ctx, world, time, false);
}

function stageOver() {
  world = createWorld(999111);
  mode = 'over';
  const s = world.state;
  s.score = 2470;
  s.wave = 5;
  s.orbsCollected = 63;
  s.bestCombo = 14;
  s.nearMisses = 11;
  isNewBest = true;
  best = 2470;
  drawGameOver(ctx, world, best, true);
}

if (shot === 'title') {
  drawTitle(ctx, world, 1250);
} else if (shot === 'play') {
  stagePlay(false);
} else if (shot === 'intense') {
  stagePlay(true);
} else if (shot === 'over') {
  stageOver();
}

window.__lumenDrift = {
  mode: () => mode,
  state: () => world.state,
  start: startRun,
};

requestAnimationFrame(step);
