// The world of LUMEN DRIFT: the skiff, lumen orbs, void shards, particles
// and floating score text, plus waves, storms, combo and scoring. This
// module owns the simulation; render.js only draws what it returns.

import { CONFIG } from './config.js';
import { makeRng, range, pick, distance, clamp } from './random.js';

const SHARD_PATTERNS = ['straight', 'sine', 'drift', 'spiral'];

export function createWorld(seed) {
  const rng = makeRng(seed);
  const cfg = CONFIG;

  const ship = {
    x: cfg.width / 2,
    y: cfg.height / 2 + 120,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerable: 0,
    trail: [],
  };

  const state = {
    score: 0,
    lives: cfg.startLives,
    wave: 1,
    waveTime: 0,
    elapsed: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    bestCombo: 0,
    orbsCollected: 0,
    nearMisses: 0,
    storm: false,
    stormTimer: 0,
    shake: 0,
    flash: 0,
    orbs: [],
    shards: [],
    particles: [],
    texts: [],
    stars: [],
    orbTimer: 0,
    shardTimer: 0,
  };

  // A fixed starfield, seeded once so it never shimmers between frames.
  for (let i = 0; i < 130; i++) {
    state.stars.push({
      x: rng() * cfg.width,
      y: rng() * cfg.height,
      size: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0.4, 2.4),
      phase: rng() * Math.PI * 2,
    });
  }

  function spawnOrb() {
    const x = range(rng, 60, cfg.width - 60);
    const y = range(rng, 90, cfg.height - 60);
    // An orb is "risky" when it lands close to a shard: worth triple.
    let risky = false;
    for (const shard of state.shards) {
      if (distance(x, y, shard.x, shard.y) < cfg.riskDistance) {
        risky = true;
        break;
      }
    }
    state.orbs.push({
      x,
      y,
      vx: range(rng, -cfg.orbDrift, cfg.orbDrift),
      vy: range(rng, -cfg.orbDrift, cfg.orbDrift),
      radius: cfg.orbRadius,
      life: cfg.orbLifetime,
      age: rng() * Math.PI * 2,
      risky,
      pulse: range(rng, 1.6, 2.6),
    });
  }

  function shardTargetCount() {
    return Math.min(cfg.shardBaseCount + (state.wave - 1) * cfg.shardPerWave, cfg.shardMaxCount);
  }

  function spawnShard(stormBurst) {
    const pattern = pick(rng, SHARD_PATTERNS);
    const edge = Math.floor(rng() * 4);
    let x;
    let y;
    if (edge === 0) { x = range(rng, 0, cfg.width); y = -30; }
    else if (edge === 1) { x = range(rng, 0, cfg.width); y = cfg.height + 30; }
    else if (edge === 2) { x = -30; y = range(rng, 0, cfg.height); }
    else { x = cfg.width + 30; y = range(rng, 0, cfg.height); }
    const speed = cfg.shardBaseSpeed + (state.wave - 1) * cfg.shardSpeedPerWave + range(rng, -18, 30);
    const heading = Math.atan2(cfg.height / 2 + range(rng, -260, 260) - y, cfg.width / 2 + range(rng, -260, 260) - x);
    state.shards.push({
      x,
      y,
      vx: Math.cos(heading) * speed,
      vy: Math.sin(heading) * speed,
      radius: cfg.shardRadius + range(rng, -4, 8),
      pattern,
      phase: rng() * Math.PI * 2,
      wobble: range(rng, 40, 110),
      spin: range(rng, -2.2, 2.2),
      rotation: rng() * Math.PI * 2,
      age: 0,
      nearMissed: false,
      storm: !!stormBurst,
    });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const v = range(rng, speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: range(rng, 0.35, 0.8),
        age: 0,
        size: range(rng, 2, 5),
        color,
      });
    }
  }

  function addText(x, y, text, color, size) {
    state.texts.push({ x, y, text, color, size: size || 18, life: 1.1, age: 0 });
  }

  function applyMultiplier() {
    state.multiplier = Math.min(1 + state.combo * CONFIG.comboStep, CONFIG.comboMax);
  }

  function collectOrb(orb) {
    state.combo += 1;
    state.comboTimer = cfg.comboWindow;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    applyMultiplier();
    const base = orb.risky ? cfg.riskOrbValue : cfg.orbValue;
    const gained = Math.round(base * state.multiplier);
    state.score += gained;
    state.orbsCollected += 1;
    const color = orb.risky ? cfg.colors.riskOrb : cfg.colors.orb;
    burst(orb.x, orb.y, color, 12, 160);
    addText(orb.x, orb.y - 18, `+${gained}`, color, orb.risky ? 22 : 18);
    return orb.risky;
  }

  function hitShard(shard) {
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    applyMultiplier();
    state.shake = cfg.shakeOnHit;
    state.flash = 0.5;
    burst(ship.x, ship.y, cfg.colors.danger, cfg.burstParticles, 320);
    burst(ship.x, ship.y, cfg.colors.ship, 12, 220);
    ship.invulnerable = cfg.hitInvulnerable;
    // Knock the skiff away from the shard that hit it.
    const dx = ship.x - shard.x;
    const dy = ship.y - shard.y;
    const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    ship.vx = (dx / len) * 420;
    ship.vy = (dy / len) * 420;
    return state.lives <= 0;
  }

  function stepShip(dt, input, audio) {
    const move = input.moveVector();
    const hasKeys = move.x !== 0 || move.y !== 0;
    const targetX = input.state.mouseInside ? input.state.mouseX : ship.x;
    const targetY = input.state.mouseInside ? input.state.mouseY : ship.y;

    // Dash: a burst toward the current steering direction.
    if (input.consumeDash() && ship.dashCooldown <= 0 && ship.dashTimer <= 0) {
      let dx = hasKeys ? move.x : targetX - ship.x;
      let dy = hasKeys ? move.y : targetY - ship.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len < 1) { dx = Math.cos(ship.angle); dy = Math.sin(ship.angle); }
      else { dx /= len; dy /= len; }
      ship.vx = dx * cfg.dashSpeed;
      ship.vy = dy * cfg.dashSpeed;
      ship.dashTimer = cfg.dashTime;
      ship.dashCooldown = cfg.dashCooldown;
      ship.invulnerable = Math.max(ship.invulnerable, cfg.dashInvulnerable);
      burst(ship.x, ship.y, cfg.colors.ship, 10, 200);
      audio.dash();
    }

    if (ship.dashTimer > 0) {
      ship.dashTimer -= dt;
    } else if (hasKeys) {
      ship.vx += move.x * cfg.shipAccel * dt;
      ship.vy += move.y * cfg.shipAccel * dt;
    } else if (input.state.mouseInside) {
      // The skiff chases the cursor: spring toward it, fast enough to feel
      // instant, soft enough to glide.
      const dx = targetX - ship.x;
      const dy = targetY - ship.y;
      ship.vx += dx * 14 * dt;
      ship.vy += dy * 14 * dt;
    }

    const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    const max = ship.dashTimer > 0 ? cfg.dashSpeed : cfg.shipMaxSpeed;
    if (speed > max) {
      ship.vx = (ship.vx / speed) * max;
      ship.vy = (ship.vy / speed) * max;
    }
    ship.vx *= Math.pow(cfg.shipDrag, dt * 60);
    ship.vy *= Math.pow(cfg.shipDrag, dt * 60);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = clamp(ship.x, 24, cfg.width - 24);
    ship.y = clamp(ship.y, 24, cfg.height - 24);
    if (speed > 40) ship.angle = Math.atan2(ship.vy, ship.vx);

    ship.dashCooldown = Math.max(0, ship.dashCooldown - dt);
    ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    ship.trail.push({ x: ship.x, y: ship.y, age: 0 });
    if (ship.trail.length > 22) ship.trail.shift();
    for (const point of ship.trail) point.age += dt;
  }

  function stepOrbs(dt) {
    state.orbTimer -= dt;
    if (state.orbTimer <= 0) {
      spawnOrb();
      state.orbTimer = cfg.orbEvery;
    }
    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const orb = state.orbs[i];
      orb.age += dt * orb.pulse;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      orb.life -= dt;
      if (orb.x < 30 || orb.x > cfg.width - 30) orb.vx *= -1;
      if (orb.y < 80 || orb.y > cfg.height - 30) orb.vy *= -1;
      if (orb.life <= 0) state.orbs.splice(i, 1);
    }
  }

  function stepShards(dt) {
    state.shardTimer -= dt;
    if (state.shardTimer <= 0 && state.shards.length < shardTargetCount()) {
      spawnShard(false);
      state.shardTimer = cfg.shardSpawnEvery;
    }
    for (let i = state.shards.length - 1; i >= 0; i--) {
      const shard = state.shards[i];
      shard.age += dt;
      shard.rotation += shard.spin * dt;
      if (shard.pattern === 'sine') {
        const perp = Math.atan2(shard.vy, shard.vx) + Math.PI / 2;
        shard.x += shard.vx * dt + Math.cos(perp) * Math.sin(shard.age * 3 + shard.phase) * shard.wobble * dt;
        shard.y += shard.vy * dt + Math.sin(perp) * Math.sin(shard.age * 3 + shard.phase) * shard.wobble * dt;
      } else if (shard.pattern === 'spiral') {
        const turn = 1.1 * dt;
        const cos = Math.cos(turn);
        const sin = Math.sin(turn);
        const vx = shard.vx * cos - shard.vy * sin;
        const vy = shard.vx * sin + shard.vy * cos;
        shard.vx = vx;
        shard.vy = vy;
        shard.x += vx * dt;
        shard.y += vy * dt;
      } else {
        shard.x += shard.vx * dt;
        shard.y += shard.vy * dt;
      }
      const margin = 70;
      if (shard.x < -margin || shard.x > cfg.width + margin || shard.y < -margin || shard.y > cfg.height + margin) {
        state.shards.splice(i, 1);
      }
    }
  }

  function stepStorm(dt, audio) {
    if (state.wave % cfg.stormEvery === 0 && !state.storm && state.waveTime < cfg.stormSeconds) {
      state.storm = true;
      state.stormTimer = cfg.stormSeconds;
      for (let i = 0; i < 6; i++) spawnShard(true);
      addText(cfg.width / 2, 170, 'SHARD STORM!', cfg.colors.danger, 34);
      audio.storm();
    }
    if (state.storm) {
      state.stormTimer -= dt;
      if (Math.random() < dt * 6) spawnShard(true);
      if (state.stormTimer <= 0) state.storm = false;
    }
  }

  function stepCollisions(audio) {
    // Orbs.
    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const orb = state.orbs[i];
      if (distance(ship.x, ship.y, orb.x, orb.y) < cfg.shipRadius + orb.radius + 6) {
        const risky = collectOrb(orb);
        state.orbs.splice(i, 1);
        if (risky) audio.riskPickup(state.combo);
        else audio.pickup(state.combo);
      }
    }
    // Shards: a hit costs a life; a close skim pays a near-miss bonus once.
    for (const shard of state.shards) {
      const d = distance(ship.x, ship.y, shard.x, shard.y);
      if (ship.invulnerable <= 0 && d < cfg.shipRadius + shard.radius - 6) {
        const dead = hitShard(shard);
        audio.hit();
        return dead;
      }
      if (!shard.nearMissed && d < cfg.shipRadius + shard.radius + cfg.nearMissDistance && d >= cfg.shipRadius + shard.radius - 6) {
        shard.nearMissed = true;
        state.nearMisses += 1;
        state.score += cfg.nearMissValue;
        addText(ship.x, ship.y - 30, `NEAR MISS +${cfg.nearMissValue}`, cfg.colors.combo, 16);
        audio.nearMiss();
      }
    }
    return false;
  }

  function stepFx(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      if (p.age >= p.life) state.particles.splice(i, 1);
    }
    for (let i = state.texts.length - 1; i >= 0; i--) {
      const t = state.texts[i];
      t.age += dt;
      t.y -= 34 * dt;
      if (t.age >= t.life) state.texts.splice(i, 1);
    }
    state.shake = Math.max(0, state.shake - cfg.shakeDecay * dt);
    state.flash = Math.max(0, state.flash - dt * 1.4);
  }

  // Advance the simulation one frame. Returns 'dead' when a life was lost
  // and none remain, 'wave' when a new wave began, otherwise 'ok'.
  function update(dt, input, audio) {
    state.elapsed += dt;
    state.waveTime += dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        applyMultiplier();
      }
    }
    stepShip(dt, input, audio);
    stepOrbs(dt);
    stepShards(dt);
    stepStorm(dt, audio);
    const dead = stepCollisions(audio);
    stepFx(dt);

    if (state.waveTime >= cfg.waveSeconds) {
      state.wave += 1;
      state.waveTime = 0;
      addText(cfg.width / 2, 210, `WAVE ${state.wave}`, cfg.colors.text, 30);
      audio.waveUp();
      return dead ? 'dead' : 'wave';
    }
    return dead ? 'dead' : 'ok';
  }

  function reset(newSeed) {
    const fresh = createWorld(newSeed === undefined ? (seed + 1) : newSeed);
    Object.assign(state, fresh.state);
    Object.assign(ship, fresh.ship);
  }

  return { ship, state, update, reset, spawnOrb, spawnShard, addText, burst };
}
