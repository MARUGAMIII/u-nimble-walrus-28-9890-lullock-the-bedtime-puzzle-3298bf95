// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Lullock is a slow bedtime puzzle: three rings turn around a sleeping moon, and the scene
// dims and the music-box quiets as each ring's shard settles home. Nothing here is a score,
// a timer or a fail state: there is nothing to win and nothing to lose.

export const FIELD = { width: 1280, height: 720 };
export const CENTRE = { x: 640, y: 372 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The three rings, innermost first. Each carries one shard that must turn home. */
export const RINGS = [
  { name: 'firefly', kind: 'mote', radius: 116, home: 2.15, label: 'the firefly ring' },
  { name: 'crescent', kind: 'moon', radius: 182, home: -0.62, label: 'the crescent ring' },
  { name: 'star', kind: 'star', radius: 248, home: 1.18, label: 'the star ring' },
];

/** How far, in radians, a shard may sit from home and still settle. */
export const SETTLE_WINDOW = 0.1;
/** Seconds a shard takes to ease into its home once it is close enough. */
export const SETTLE_SECONDS = 1.4;
/** Radians per second a ring turns while an arrow key is held: slow on purpose. */
export const KEY_TURN_SPEED = 0.55;
/** How quickly a dragged ring catches up to the pointer's angle. */
export const DRAG_EASE = 14;

/** How much of the light leaves by the end of the session (0 keeps it, 1 takes it all). */
export const DIM_AT_END = 0.62;
/** Extra darkness laid over the scene at full dim, on top of the palette darkening. */
export const DIM_OVERLAY = 0.32;

/** The breathing cue: seconds to breathe in, seconds to breathe out, breaths before goodnight. */
export const BREATH = { inSeconds: 4, outSeconds: 6, count: 3 };

export const PALETTE = {
  // Dusk sky, top to bottom, at the start of the session.
  skyTop: '#2e3358',
  skyMid: '#3d3a63',
  skyBottom: '#57455f',
  // The same sky when the session has fully dimmed.
  nightTop: '#0a0c1e',
  nightMid: '#10122a',
  nightBottom: '#181226',
  hillFar: '#241f38',
  hillNear: '#1a1628',
  moon: '#f6e8c8',
  moonGlow: '#ffe9b8',
  track: '#8d86b8',
  home: '#cfc4ee',
  shard: '#ffe9a8',
  shardGlow: '#ffd97a',
  settled: '#bfe8c9',
  text: '#f2ecdf',
  muted: '#b9b2d1',
  faint: '#8f88b0',
  breathOrb: '#cfe3ff',
};

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';
