// Keyboard and mouse state for LUMEN DRIFT. The game reads this module's
// snapshot each frame; it never touches the DOM itself beyond listening.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    mouseX: 0,
    mouseY: 0,
    mouseInside: false,
    mouseDown: false,
    dashQueued: false,
    anyKeyQueued: false,
    restartQueued: false,
    pauseQueued: false,
    muteQueued: false,
  };

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(key);
    state.anyKeyQueued = true;
    if (key === ' ' || key === 'Spacebar') state.dashQueued = true;
    if (key === 'r' || key === 'R' || key === 'Enter') state.restartQueued = true;
    if (key === 'p' || key === 'P') state.pauseQueued = true;
    if (key === 'm' || key === 'M') state.muteQueued = true;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const pos = toGameCoords(event);
    state.mouseX = pos.x;
    state.mouseY = pos.y;
    state.mouseInside = true;
  });
  canvas.addEventListener('mouseenter', (event) => {
    const pos = toGameCoords(event);
    state.mouseX = pos.x;
    state.mouseY = pos.y;
    state.mouseInside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouseInside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const pos = toGameCoords(event);
    state.mouseX = pos.x;
    state.mouseY = pos.y;
    state.mouseInside = true;
    state.mouseDown = true;
    state.dashQueued = true;
    state.anyKeyQueued = true;
  });
  canvas.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  // Movement keys held right now, as a unit-ish vector.
  function moveVector() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('A') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('d') || keys.has('D') || keys.has('ArrowRight')) x += 1;
    if (keys.has('w') || keys.has('W') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('s') || keys.has('S') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.SQRT1_2;
      x *= len;
      y *= len;
    }
    return { x, y };
  }

  function consumeDash() {
    const queued = state.dashQueued;
    state.dashQueued = false;
    return queued;
  }

  function consumeRestart() {
    const queued = state.restartQueued;
    state.restartQueued = false;
    return queued;
  }

  function consumePause() {
    const queued = state.pauseQueued;
    state.pauseQueued = false;
    return queued;
  }

  function consumeMute() {
    const queued = state.muteQueued;
    state.muteQueued = false;
    return queued;
  }

  function consumeAnyKey() {
    const queued = state.anyKeyQueued;
    state.anyKeyQueued = false;
    return queued;
  }

  return { state, moveVector, consumeDash, consumeRestart, consumePause, consumeMute, consumeAnyKey };
}
