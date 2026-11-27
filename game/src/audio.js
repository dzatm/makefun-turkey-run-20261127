// Tiny synthesized sound effects. No audio files, nothing to download.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    amp.gain.setValueAtTime(gain || 0.06, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  return {
    jump() { tone(420, 0.16, 'square', 0.05, 760); },
    duck() { tone(300, 0.1, 'triangle', 0.04, 180); },
    gobble() {
      tone(520, 0.07, 'sawtooth', 0.05, 380);
      setTimeout(() => tone(560, 0.07, 'sawtooth', 0.05, 400), 90);
      setTimeout(() => tone(600, 0.1, 'sawtooth', 0.05, 420), 180);
    },
    eat() { tone(880, 0.09, 'sine', 0.07, 1240); },
    hurt() { tone(200, 0.25, 'sawtooth', 0.09, 90); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.08), i * 130));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.26, 'triangle', 0.08), i * 150));
    },
    nearMiss() { tone(660, 0.08, 'sine', 0.05, 990); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
  };
}
