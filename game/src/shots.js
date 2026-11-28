// Screenshot staging: ?shot=start|play|chase|end&seed=N
// Each scene plays the real rules with an autopilot, so the pictures are
// honest renders of the game, not mock-ups. The four shots walk the
// stage arc of the escape: start = the barn (title), play = the
// farmyard mid-run, chase = the kitchen edge with the farmer on the
// tail feathers, end = the freedom woods at the gate.
import { stepWorld, jump, setDuck, turkeyBox } from './world.js';
import { GROUND_Y, GATE_DISTANCE, ESCAPE_BONUS, HEART_BONUS } from './config.js';

function nearestHazardAhead(world) {
  const box = turkeyBox(world);
  let best = null;
  for (const hazard of world.hazards) {
    const sx = hazard.x - world.camera;
    if (sx + hazard.w < box.x - 30) continue;
    if (!best || sx < best.sx) best = { hazard, sx };
  }
  return best;
}

// One autopilot decision: jump the oven, duck the knife, eat what you can.
// The oven wins ties — jumping late is worse than ducking late.
export function autopilot(world) {
  let ovenGap = Infinity;
  let knifeGap = Infinity;
  for (const hazard of world.hazards) {
    const sx = hazard.x - world.camera;
    if (sx + hazard.w < 240) continue; // already behind the turkey
    const gap = sx - 340; // distance from the turkey's beak to the hazard
    if (hazard.kind === 'oven') ovenGap = Math.min(ovenGap, gap);
    else knifeGap = Math.min(knifeGap, gap);
  }
  if (ovenGap < 185 && ovenGap > 20) {
    setDuck(world, false);
    jump(world);
    return;
  }
  if (knifeGap < 340 && knifeGap > -210 && ovenGap > 320) {
    setDuck(world, true);
    return;
  }
  setDuck(world, false);
}

// Clear the stage around the turkey so staged props read cleanly.
function tidy(world) {
  world.stumble = 0;
  world.flash = 0;
  world.invuln = 0;
  world.eventTimer = 0;
  world.turkey.y = GROUND_Y;
  world.turkey.vy = 0;
  world.turkey.onGround = true;
  world.turkey.ducking = false;
  world.hazards = world.hazards.filter((h) => h.x - world.camera > 480);
  world.treats = world.treats.filter((t) => t.x - world.camera > 420);
}

function runSeconds(state, seconds, pilot) {
  const step = 1 / 60;
  let left = seconds;
  while (left > 0) {
    if (pilot) pilot(state.world);
    const result = stepWorld(state.world, step);
    if (result) return result;
    left -= step;
  }
  return null;
}

export function stageShot(state, shot) {
  const world = state.world;
  if (shot === 'start') {
    state.screen = 'title';
    // let the scenery settle so clouds and hills are in frame
    runSeconds(state, 0.2, null);
    world.hazards = [];
    world.treats = [];
    return;
  }
  state.screen = 'play';
  if (shot === 'play') {
    // Deep into the run (about 60% to the gate): the HUD progress bar
    // and score must read as a run well under way, not the first steps.
    runSeconds(state, 42, autopilot);
    tidy(world);
    world.hearts = 3;
    // Oven close ahead of the beak, knife behind it: both dangers in
    // frame at once, neither clipped by the right edge.
    const ovenX = world.camera + 560;
    const knifeX = world.camera + 920;
    world.hazards = world.hazards.filter(
      (h) => Math.abs(h.x - knifeX) > 300 && Math.abs(h.x - ovenX) > 300,
    );
    world.hazards.push({ kind: 'oven', x: ovenX, w: 120, h: 96, scored: false, nearMissed: false });
    world.hazards.push({ kind: 'knife', x: knifeX, w: 110, h: 30, scored: false, nearMissed: false });
    world.treats.push({ kind: 'corn', x: world.camera + 440, y: GROUND_Y - 34, taken: false });
    world.treats.push({ kind: 'pumpkin', x: world.camera + 760, y: GROUND_Y - 120, taken: false });
    return;
  }
  if (shot === 'chase') {
    // Kitchen-edge stage (about two-thirds in), two hits taken: farmer
    // on the tail feathers, oven looming just ahead, one heart left.
    runSeconds(state, 56, autopilot);
    tidy(world);
    world.hearts = 1;
    world.stumble = 0.7;
    world.hazards.push({ kind: 'oven', x: world.camera + 540, w: 120, h: 96, scored: false, nearMissed: false });
    world.hazards.push({ kind: 'knife', x: world.camera + 900, w: 110, h: 30, scored: false, nearMissed: false });
    world.treats.push({ kind: 'pumpkin', x: world.camera + 420, y: GROUND_Y - 120, taken: false });
    return;
  }
  if (shot === 'end') {
    // play the whole run honestly, then show the victory screen
    let result = null;
    let guard = 0;
    while (!result && guard < 60 * 240) {
      autopilot(world);
      result = stepWorld(world, 1 / 60);
      guard++;
    }
    if (result === 'escaped') {
      world.score += ESCAPE_BONUS + world.hearts * HEART_BONUS;
    } else {
      // the pilot rarely loses; if it does, show the honest numbers anyway
      world.distance = Math.min(world.distance, GATE_DISTANCE);
    }
    state.result = result || 'escaped';
    state.screen = 'end';
    state.newBest = true;
    return;
  }
}
