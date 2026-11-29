// Keyboard and pointer input. Held keys give a slow turning direction; one-shot presses
// (begin, begin again, mute, ring selection) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice. A drag around
// the moon turns the selected ring: the pointer's angle about the centre is the target angle.

import { CENTRE, RINGS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;
export const ACTION_NEXT_RING = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const MUTE = new Set(['KeyM']);
const NEXT_RING = new Set(['Tab']);
const RING_KEYS = new Map([['Digit1', 0], ['Digit2', 1], ['Digit3', 2]]);

export function createInput(canvas, world) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragging = false;
  let dragAngle = null;
  let selectRing = -1;

  function angleOf(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    return Math.atan2(y - CENTRE.y, x - CENTRE.x);
  }

  function ringAt(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (1280 / rect.width);
    const y = (event.clientY - rect.top) * (720 / rect.height);
    const dx = x - CENTRE.x;
    const dy = y - CENTRE.y;
    const distance = Math.hypot(dx, dy);
    let best = -1;
    let bestGap = Infinity;
    for (let index = 0; index < RINGS.length; index += 1) {
      const gap = Math.abs(distance - RINGS[index].radius);
      if (gap < bestGap) {
        bestGap = gap;
        best = index;
      }
    }
    return bestGap <= 34 ? best : -1;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (NEXT_RING.has(event.code)) {
      if (!event.repeat) actions |= ACTION_NEXT_RING;
      event.preventDefault();
    } else if (RING_KEYS.has(event.code)) {
      selectRing = RING_KEYS.get(event.code);
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
    dragAngle = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const ring = ringAt(event);
    if (ring >= 0) world.state.selected = ring;
    dragging = true;
    dragAngle = angleOf(event);
    // A click also begins (or begins again): the loop only acts on it on the title and
    // goodnight screens, so a drag mid-session never restarts anything.
    actions |= ACTION_CONFIRM;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (dragging) dragAngle = angleOf(event);
  });
  canvas.addEventListener('pointerup', (event) => {
    dragging = false;
    dragAngle = null;
    try {
      canvas.releasePointerCapture(event.pointerId);
    } catch {
      // The pointer was already released: nothing to do.
    }
  });
  canvas.addEventListener('pointercancel', () => {
    dragging = false;
    dragAngle = null;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both: the slow turn of the selected ring. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The pointer's angle about the moon while dragging, null when not dragging. */
    dragAngle() {
      return dragging ? dragAngle : null;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A ring key (1, 2 or 3) pressed since the last call, or -1. */
    takeSelectRing() {
      const taken = selectRing;
      selectRing = -1;
      return taken;
    },
  };
}
