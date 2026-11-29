// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), the lullaby fades with the dim, and
// the renderer paints what is there. The session moves between four screens: title, play,
// breathing and goodnight. There is no score, no timer and no fail state anywhere.
//
// ?seed=N fixes the night's layout. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATHING, EVENT_GOODNIGHT, EVENT_SETTLED } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_NEXT_RING, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_BREATH, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas, random);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.ensureStarted();
    announce('Playing. Turn each ring until its light finds its home.');
  }

  function handleActions() {
    const actions = input.takeActions();
    const selectRing = input.takeSelectRing();
    if (selectRing >= 0) world.state.selected = selectRing;
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_NEXT_RING) {
      world.state.selected = (world.state.selected + 1) % 3;
    }
    if (actions & ACTION_CONFIRM) {
      audio.ensureStarted();
      if (screen === SCREEN_TITLE || screen === SCREEN_GOODNIGHT) startGame();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen is a still night: only the stars twinkle.
      world.state.elapsed += STEP;
      return;
    }
    const events = world.step(STEP, input.direction(), input.dragAngle());
    // The lullaby fades as the night dims: bright at the first turn, a whisper by the end.
    audio.setLevel(1 - world.state.dim * 0.88);
    if (events & EVENT_SETTLED) {
      const names = ['The firefly rests home.', 'The crescent rests home.', 'The star rests home.'];
      announce(names[world.state.lastSettled] ?? 'A light rests home.');
    }
    if (events & EVENT_BREATHING) {
      screen = SCREEN_BREATH;
      announce('All three lights are home. Breathe in… and out…');
    }
    if (events & EVENT_GOODNIGHT) {
      screen = SCREEN_GOODNIGHT;
      announce('Goodnight. Press space to begin again.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, audio.isMuted());
  }

  // Leaving the tab quiets the lullaby rather than letting it play to an empty room.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.setLevel(0.05);
    else audio.setLevel(1 - world.state.dim * 0.88);
  });

  announce('Lullock. A bedtime puzzle that dims you to sleep. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
