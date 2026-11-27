// The farm itself: what scrolls past, what can hurt you, what you can eat.
// Positions are in world pixels; the camera turns them into screen pixels.
import {
  GROUND_Y, GATE_DISTANCE, BASE_SPEED, TOP_SPEED, GRAVITY, JUMP_VELOCITY,
  START_HEARTS, INVULN_TIME, CORN_POINTS, PUMPKIN_POINTS, NEAR_MISS_POINTS,
  SPAWN_AHEAD, CLEANUP_BEHIND, HAZARD_GAP_MIN, HAZARD_GAP_SPREAD, PX_PER_METRE,
} from './config.js';

export function newWorld(rng) {
  return {
    rng,
    camera: 0,
    speed: BASE_SPEED,
    distance: 0,
    score: 0,
    hearts: START_HEARTS,
    turkey: { y: GROUND_Y, vy: 0, ducking: false, onGround: true, runPhase: 0 },
    invuln: 0,
    stumble: 0,
    hazards: [],   // {kind:'oven'|'knife', x, w, h, scored, nearMissed}
    treats: [],    // {kind:'corn'|'pumpkin', x, y, taken}
    clouds: [],
    hills: [],
    nextHazardAt: 900,
    nextTreatAt: 500,
    flash: 0,
    lastEvent: '',
    eventTimer: 0,
  };
}

function spawnHazard(world, x) {
  const kind = world.rng.chance(0.55) ? 'oven' : 'knife';
  if (kind === 'oven') {
    world.hazards.push({ kind, x, w: 120, h: 96, scored: false, nearMissed: false });
  } else {
    world.hazards.push({ kind, x, w: 110, h: 30, scored: false, nearMissed: false });
  }
}

function spawnTreat(world, x) {
  const kind = world.rng.chance(0.72) ? 'corn' : 'pumpkin';
  const high = world.rng.chance(0.4);
  world.treats.push({ kind, x, y: high ? GROUND_Y - 120 : GROUND_Y - 34, taken: false });
}

function seedScenery(world) {
  while (world.clouds.length < 7) {
    world.clouds.push({ x: world.rng.range(-200, 1600), y: world.rng.range(50, 210), s: world.rng.range(0.6, 1.5) });
  }
  while (world.hills.length < 6) {
    world.hills.push({ x: world.rng.range(-300, 1700), w: world.rng.range(320, 560), h: world.rng.range(70, 150) });
  }
}

export function turkeyBox(world) {
  const t = world.turkey;
  if (t.ducking && t.onGround) {
    return { x: 262, y: t.y - 46, w: 86, h: 46 };
  }
  return { x: 266, y: t.y - 88, w: 74, h: 88 };
}

function hazardBox(hazard, camera) {
  const sx = hazard.x - camera;
  if (hazard.kind === 'oven') {
    return { x: sx + 8, y: GROUND_Y - hazard.h, w: hazard.w - 16, h: hazard.h };
  }
  // the knife flies at head height: duck, or be under it when it passes
  return { x: sx, y: GROUND_Y - 96, w: hazard.w, h: 30 };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function jump(world) {
  const t = world.turkey;
  if (t.onGround) {
    t.vy = JUMP_VELOCITY;
    t.onGround = false;
    t.ducking = false;
    return true;
  }
  return false;
}

export function setDuck(world, ducking) {
  const was = world.turkey.ducking;
  world.turkey.ducking = ducking;
  if (ducking && !was && !world.turkey.onGround) {
    world.turkey.vy += 900; // slam back down once — a fast drop beats a slow fall
  }
}

function announce(world, text) {
  world.lastEvent = text;
  world.eventTimer = 1.4;
}

// Advances the farm by dt seconds. Returns 'caught' | 'escaped' | null.
export function stepWorld(world, dt) {
  seedScenery(world);
  const t = world.turkey;
  const pace = 1 - world.stumble * 0.45;
  world.speed = Math.min(TOP_SPEED, BASE_SPEED + world.distance * 0.09);
  const move = world.speed * pace * dt;
  world.camera += move;
  world.distance = world.camera / PX_PER_METRE;
  world.score += move / PX_PER_METRE;
  t.runPhase += dt * (world.speed / 46);

  // turkey physics
  t.vy += GRAVITY * dt;
  t.y += t.vy * dt;
  if (t.y >= GROUND_Y) {
    t.y = GROUND_Y;
    t.vy = 0;
    t.onGround = true;
  }
  if (world.invuln > 0) world.invuln -= dt;
  if (world.stumble > 0) world.stumble = Math.max(0, world.stumble - dt * 1.6);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 2.2);
  if (world.eventTimer > 0) world.eventTimer -= dt;

  // spawning, a fixed distance ahead of the camera
  const horizon = world.camera + SPAWN_AHEAD;
  while (world.nextHazardAt < horizon) {
    if (world.nextHazardAt / PX_PER_METRE < GATE_DISTANCE - 40) {
      spawnHazard(world, world.nextHazardAt);
    }
    world.nextHazardAt += HAZARD_GAP_MIN + world.rng.next() * HAZARD_GAP_SPREAD;
  }
  while (world.nextTreatAt < horizon) {
    spawnTreat(world, world.nextTreatAt);
    world.nextTreatAt += world.rng.range(260, 640);
  }

  // collisions
  const box = turkeyBox(world);
  for (const hazard of world.hazards) {
    const hb = hazardBox(hazard, world.camera);
    if (hb.x + hb.w < CLEANUP_BEHIND) continue;
    if (!hazard.scored && hb.x + hb.w < box.x) {
      hazard.scored = true;
      if (!hazard.nearMissed) world.score += 5;
    }
    if (overlaps(box, hb)) {
      if (world.invuln <= 0) {
        world.hearts -= 1;
        world.invuln = INVULN_TIME;
        world.stumble = 1;
        world.flash = 1;
        announce(world, hazard.kind === 'oven' ? 'OUCH! Hot oven!' : 'OUCH! That knife!');
        if (world.hearts <= 0) return 'caught';
      }
    } else if (!hazard.nearMissed && hb.x < box.x + box.w + 26 && hb.x + hb.w > box.x - 10) {
      // squeezed past it — worth a little bonus
      hazard.nearMissed = true;
      world.score += NEAR_MISS_POINTS;
      announce(world, 'CLOSE ONE! +' + NEAR_MISS_POINTS);
    }
  }
  for (const treat of world.treats) {
    if (treat.taken) continue;
    const tb = { x: treat.x - world.camera - 16, y: treat.y - 16, w: 32, h: 32 };
    if (overlaps(box, tb)) {
      treat.taken = true;
      const pts = treat.kind === 'corn' ? CORN_POINTS : PUMPKIN_POINTS;
      world.score += pts;
      world.stumble = 0; // a snack puts the spring back in your step
      announce(world, (treat.kind === 'corn' ? 'CORN! +' : 'PUMPKIN! +') + pts);
    }
  }

  // scenery drifts slower than the farm
  for (const cloud of world.clouds) {
    cloud.x -= move * 0.12;
    if (cloud.x < -260) { cloud.x = 1500; cloud.y = world.rng.range(50, 210); }
  }
  for (const hill of world.hills) {
    hill.x -= move * 0.35;
    if (hill.x + hill.w < -80) { hill.x = 1400; hill.w = world.rng.range(320, 560); }
  }

  world.hazards = world.hazards.filter((h) => h.x - world.camera > CLEANUP_BEHIND);
  world.treats = world.treats.filter((t2) => !t2.taken && t2.x - world.camera > CLEANUP_BEHIND);

  if (world.distance >= GATE_DISTANCE) return 'escaped';
  return null;
}

// How close the farmer is, 0 (far behind) .. 1 (hands on your tail feathers).
export function farmerPressure(world) {
  const lost = START_HEARTS - world.hearts;
  return Math.min(1, 0.22 + lost * 0.26 + world.stumble * 0.3);
}
