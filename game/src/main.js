// Turkey Run — entry point. Wires input, sound, world and rendering,
// and runs the game loop with a fixed-ish timestep.
import { makeRng } from './random.js';
import { newWorld, stepWorld, jump, setDuck } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { BEST_KEY, ESCAPE_BONUS, HEART_BONUS } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261127;
const shot = params.get('shot');

const audio = createAudio();

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // storage may be unavailable; the game still works without it
  }
}

function freshState() {
  return {
    world: newWorld(makeRng(seed)),
    screen: 'title',
    result: null,
    best: loadBest(),
    newBest: false,
    muted: false,
  };
}

let state = freshState();

function startRun() {
  const best = state.best;
  state = freshState();
  state.best = best;
  state.screen = 'play';
  audio.gobble();
}

function finishRun(result) {
  state.result = result;
  state.screen = 'end';
  if (result === 'escaped') {
    state.world.score += ESCAPE_BONUS + state.world.hearts * HEART_BONUS;
    audio.win();
  } else {
    audio.lose();
  }
  const finalScore = Math.floor(state.world.score);
  if (finalScore > state.best) {
    state.best = finalScore;
    state.newBest = true;
    saveBest(finalScore);
  }
}

const input = createInput(canvas, {
  onJump() {
    if (state.screen === 'play' && jump(state.world)) audio.jump();
  },
  onDuckPress() {
    if (state.screen === 'play') audio.duck();
  },
  onConfirm() {
    if (state.screen === 'title' || state.screen === 'end') startRun();
  },
  onPause() {
    if (state.screen === 'play') state.screen = 'pause';
    else if (state.screen === 'pause') state.screen = 'play';
  },
  onMute() {
    state.muted = audio.toggleMute();
  },
  onRestart() {
    if (state.screen === 'end' || state.screen === 'pause') startRun();
  },
});

if (shot) {
  stageShot(state, shot);
  render(ctx, state, 3.25);
  document.title = 'Turkey Run — shot: ' + shot;
  window.__shotReady = true;
} else {
  let last = performance.now();
  let elapsed = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    if (state.screen === 'play') {
      setDuck(state.world, input.duckHeld());
      const heartsBefore = state.world.hearts;
      const scoreBefore = state.world.score;
      const result = stepWorld(state.world, dt);
      if (state.world.hearts < heartsBefore) audio.hurt();
      else if (state.world.score - scoreBefore > 40) audio.eat();
      else if (state.world.score - scoreBefore > 20) audio.nearMiss();
      if (result) finishRun(result);
    }
    render(ctx, state, elapsed);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
