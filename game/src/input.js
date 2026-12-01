// Keyboard and mouse state for the garden: held keys, fresh presses and
// the last click position, cleared once per frame by the main loop.
export function createInput(canvas) {
  const input = {
    held: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false },
  };
  const keyName = (e) => e.key.toLowerCase();
  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (!input.held.has(k)) input.pressed.add(k);
    input.held.add(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => input.held.delete(keyName(e)));
  const toLocal = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toLocal(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toLocal(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  return input;
}

export function wasPressed(input, key) {
  return input.pressed.has(key);
}

export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
