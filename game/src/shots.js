// The screenshot scenes behind ?shot=start|play|end. Each one stages a real world state —
// the title screen, a session two thirds through (two rings settled, the night well
// dimmed), and the closing breathing cue — by turning the same rings the player turns, so the frame
// is what a short session really looks like, and the same seed always gives the same frame.

import { STEP } from './config.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Turn a ring toward its home in fixed steps until it settles, as a slow player would. */
function turnRingHome(world, index) {
  const ring = world.state.rings[index];
  let guard = 0;
  while (!ring.settled && guard < 60 * 120) {
    const diff = ring.home - ring.angle;
    const wrapped = ((diff + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    const step = Math.sign(wrapped) * Math.min(Math.abs(wrapped), 0.55 * STEP);
    world.turnRing(index, step);
    world.step(STEP, 0, null);
    guard += 1;
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < 4 / STEP; index += 1) world.step(STEP, 0, null);
    return { screen: SCREEN_TITLE };
  }

  if (name === 'play') {
    // Two rings already home, the third most of the way there: the night is well
    // into its dimming, clearly darker than the title and still short of the end.
    turnRingHome(world, 2);
    turnRingHome(world, 0);
    // The middle ring, turned most of the way home but not yet settled.
    const ring = world.state.rings[1];
    ring.angle = ring.home + 0.35;
    for (let index = 0; index < 2 / STEP; index += 1) world.step(STEP, 0, null);
    return { screen: SCREEN_PLAY };
  }

  // End: every ring home, the night fully dimmed, mid-way through the first slow breath in.
  for (let index = 0; index < 3; index += 1) turnRingHome(world, index);
  for (let index = 0; index < 2 / STEP; index += 1) world.step(STEP, 0, null);
  return { screen: SCREEN_BREATH };
}
