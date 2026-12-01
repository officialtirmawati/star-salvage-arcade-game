// Star Salvage — keyboard, mouse and touch input. The skiff is steered with
// the arrow keys or A/D, or by moving the pointer: the ship follows the
// pointer's x. Clicks and taps also start, pause and restart the game.
// This module only tracks state; main.js decides what each press means.
export function createInput(canvas) {
  const keys = new Set();
  let pointerX = null;
  let pointerActive = false;

  function keyName(event) {
    return event.key.toLowerCase();
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) {
      event.preventDefault();
    }
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
    pointerActive = false;
  });

  function trackPointer(clientX) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    // Map the pointer onto the game's own 960-wide coordinate space.
    const scale = canvas.width / rect.width;
    pointerX = (clientX - rect.left) * scale;
    pointerActive = true;
  }

  canvas.addEventListener('mousemove', (event) => trackPointer(event.clientX));
  canvas.addEventListener('pointerdown', (event) => {
    trackPointer(event.clientX);
  });
  canvas.addEventListener('touchmove', (event) => {
    if (event.touches.length > 0) trackPointer(event.touches[0].clientX);
    event.preventDefault();
  }, { passive: false });

  return {
    get left() {
      return keys.has('arrowleft') || keys.has('a');
    },
    get right() {
      return keys.has('arrowright') || keys.has('d');
    },
    get pointerX() {
      return pointerActive ? pointerX : null;
    },
  };
}
