// Keyboard and mouse, translated into three verbs: jump, duck, confirm.
export function createInput(canvas, handlers) {
  const keys = new Set();
  let mouseDown = false;

  function isDown(code) {
    return keys.has(code);
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'ArrowUp' || event.code === 'KeyW' || event.code === 'Space') handlers.onJump();
    if (event.code === 'Enter') handlers.onConfirm();
    if (event.code === 'KeyP' || event.code === 'Escape') handlers.onPause();
    if (event.code === 'KeyM') handlers.onMute();
    if (event.code === 'KeyR') handlers.onRestart();
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });

  canvas.addEventListener('mousedown', (event) => {
    mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    const y = (event.clientY - rect.top) / rect.height;
    // lower part of the screen = duck, upper part = jump; any click
    // also confirms on the title and end screens
    if (y > 0.62) handlers.onDuckPress();
    else handlers.onJump();
    handlers.onConfirm();
  });
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    mouseDown = true;
    handlers.onJump();
    handlers.onConfirm();
  }, { passive: false });
  canvas.addEventListener('touchend', () => {
    mouseDown = false;
  });
  window.addEventListener('mouseup', () => {
    mouseDown = false;
  });

  return {
    duckHeld() {
      return keys.has('ArrowDown') || keys.has('KeyS') || mouseDown;
    },
    isDown,
  };
}
