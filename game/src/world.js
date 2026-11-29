// The game's rules and state, with no drawing and no browser in it: the three rings around
// the sleeping moon, their shards, how a shard settles home, how far the night has dimmed,
// and the breathing cue that closes the session. step() advances one fixed step and returns
// what happened as bit flags, so the caller can react without the world knowing about screens
// or sound. Nothing here allocates after createWorld returns, and nothing here is a score,
// a timer or a fail state: a ring can only settle, never be lost.

import { BREATH, CENTRE, DRAG_EASE, KEY_TURN_SPEED, RINGS, SETTLE_SECONDS, SETTLE_WINDOW, STEP } from './config.js';

export const EVENT_SETTLED = 1;
export const EVENT_BREATHING = 2;
export const EVENT_GOODNIGHT = 4;

const TWO_PI = Math.PI * 2;

function wrapAngle(angle) {
  let a = angle % TWO_PI;
  if (a > Math.PI) a -= TWO_PI;
  if (a < -Math.PI) a += TWO_PI;
  return a;
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function createWorld(random) {
  const rings = [];
  for (let index = 0; index < RINGS.length; index += 1) {
    rings.push({
      def: RINGS[index],
      angle: 0,
      home: RINGS[index].home,
      settled: false,
      settling: 0,
      settleFrom: 0,
      glow: 0,
    });
  }

  const state = {
    rings,
    // 0 at the first turn, 1 when every shard rests home.
    progress: 0,
    // 0 while the room is bright, 1 at the darkest the session gets.
    dim: 0,
    elapsed: 0,
    // The breathing cue: 'off' | 'in' | 'out' | 'done'. Only after every ring settles.
    breathPhase: 'off',
    breathClock: 0,
    breathsDone: 0,
    // The last ring that settled, for the soft caption the renderer shows.
    lastSettled: -1,
    captionClock: 0,
    selected: 2,
  };

  function reset() {
    for (let index = 0; index < rings.length; index += 1) {
      const ring = rings[index];
      // Home angles drift a little each session so no two nights are identical, but the
      // drift is seeded, so a screenshot seed always stages the same night.
      ring.home = RINGS[index].home + (random() - 0.5) * 0.5;
      // Start each shard well away from home, so the player always has turning to do.
      ring.angle = ring.home + Math.PI * (0.55 + random() * 0.5) * (random() < 0.5 ? -1 : 1);
      ring.settled = false;
      ring.settling = 0;
      ring.settleFrom = 0;
      ring.glow = 0;
    }
    state.progress = 0;
    state.dim = 0;
    state.elapsed = 0;
    state.breathPhase = 'off';
    state.breathClock = 0;
    state.breathsDone = 0;
    state.lastSettled = -1;
    state.captionClock = 0;
    state.selected = 2;
  }

  /** How close a ring sits to home, 0 far away to 1 exactly home. */
  function alignment(ring) {
    return 1 - clamp(Math.abs(wrapAngle(ring.angle - ring.home)) / 0.9, 0, 1);
  }

  function turnRing(index, delta) {
    const ring = rings[index];
    if (ring.settled || ring.settling > 0) return;
    ring.angle = wrapAngle(ring.angle + delta);
  }

  function step(dt, turn, drag) {
    let events = 0;
    state.elapsed += dt;

    if (state.breathPhase !== 'off' && state.breathPhase !== 'done') {
      state.breathClock += dt;
      const phaseSeconds = state.breathPhase === 'in' ? BREATH.inSeconds : BREATH.outSeconds;
      if (state.breathClock >= phaseSeconds) {
        state.breathClock = 0;
        if (state.breathPhase === 'in') state.breathPhase = 'out';
        else {
          state.breathsDone += 1;
          if (state.breathsDone >= BREATH.count) {
            state.breathPhase = 'done';
            events |= EVENT_GOODNIGHT;
          } else state.breathPhase = 'in';
        }
      }
      return events;
    }

    // Turning: arrow keys turn the selected ring at a gentle fixed pace; a drag turns it
    // toward the pointer's angle, eased so it never jumps.
    if (turn !== 0) turnRing(state.selected, turn * KEY_TURN_SPEED * dt);
    if (drag !== null) {
      const ring = rings[state.selected];
      if (!ring.settled && ring.settling <= 0) {
        ring.angle = wrapAngle(ring.angle + wrapAngle(drag - ring.angle) * Math.min(1, DRAG_EASE * dt));
      }
    }

    // Settling: a shard close enough to home eases into place, then locks with a soft glow.
    let settledCount = 0;
    let closeness = 0;
    for (let index = 0; index < rings.length; index += 1) {
      const ring = rings[index];
      if (ring.settled) {
        settledCount += 1;
        ring.glow = Math.min(1, ring.glow + dt * 0.5);
        continue;
      }
      if (ring.settling > 0) {
        ring.settling += dt / SETTLE_SECONDS;
        const t = clamp(ring.settling, 0, 1);
        const eased = 1 - (1 - t) * (1 - t);
        ring.angle = ring.settleFrom + wrapAngle(ring.home - ring.settleFrom) * eased;
        if (ring.settling >= 1) {
          ring.settling = 0;
          ring.settled = true;
          ring.angle = ring.home;
          ring.glow = 0.2;
          settledCount += 1;
          state.lastSettled = index;
          state.captionClock = 4;
          events |= EVENT_SETTLED;
        }
        continue;
      }
      const diff = Math.abs(wrapAngle(ring.angle - ring.home));
      closeness += alignment(ring);
      if (diff <= SETTLE_WINDOW) {
        ring.settling = STEP;
        ring.settleFrom = ring.angle;
      }
    }

    // Progress counts settled rings fully and near-aligned rings partly, so the night dims
    // a little with every turn toward home and never jumps when a ring locks.
    state.progress = clamp((settledCount + closeness * 0.45) / RINGS.length, 0, 1);
    const targetDim = state.progress;
    state.dim += (targetDim - state.dim) * Math.min(1, dt * 0.6);
    if (state.captionClock > 0) state.captionClock -= dt;

    if (settledCount === RINGS.length && state.breathPhase === 'off') {
      state.breathPhase = 'in';
      state.breathClock = 0;
      events |= EVENT_BREATHING;
    }
    return events;
  }

  /** Where a ring's shard sits on the canvas, for the renderer and the pointer. */
  function shardPoint(index) {
    const ring = rings[index];
    return {
      x: CENTRE.x + Math.cos(ring.angle) * ring.def.radius,
      y: CENTRE.y + Math.sin(ring.angle) * ring.def.radius,
    };
  }

  /** Where a ring's home marker sits on the canvas. */
  function homePoint(index) {
    const ring = rings[index];
    return {
      x: CENTRE.x + Math.cos(ring.home) * ring.def.radius,
      y: CENTRE.y + Math.sin(ring.home) * ring.def.radius,
    };
  }

  return { state, reset, step, turnRing, alignment, shardPoint, homePoint };
}
