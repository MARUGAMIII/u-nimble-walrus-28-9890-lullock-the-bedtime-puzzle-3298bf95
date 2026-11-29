// The sound of Lullock: a music-box lullaby made with the Web Audio API, no audio files.
// A slow pentatonic melody plucks one soft note at a time over a low warm pad, and the whole
// of it fades as the night dims, until only a whisper is left for the breathing cue. Sound
// starts only after the player's first gesture, as browsers require, and M or the corner
// note mutes it. Nothing here is loud, sudden or startling.

const MELODY = [
  // A slow lullaby in C major pentatonic, one note per bar, with rests to breathe in.
  659.25, 0, 783.99, 0, 880.0, 0, 783.99, 0,
  659.25, 0, 587.33, 0, 523.25, 0, 0, 0,
  659.25, 0, 783.99, 0, 1046.5, 0, 880.0, 0,
  783.99, 0, 659.25, 0, 587.33, 0, 523.25, 0,
];
const NOTE_SECONDS = 1.15;
const PAD_FREQUENCIES = [130.81, 196.0, 261.63];

export function createAudio() {
  let context = null;
  let master = null;
  let padGain = null;
  let melodyGain = null;
  let muted = false;
  let started = false;
  let noteTimer = null;
  let noteIndex = 0;
  let level = 1;

  /** A music-box pluck: a sine with a faint overtone, fading slowly away. */
  function pluck(frequency, when, volume) {
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    const shimmer = context.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.value = frequency * 3;
    const gain = context.createGain();
    const shimmerGain = context.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 2.6);
    shimmerGain.gain.setValueAtTime(0, when);
    shimmerGain.gain.linearRampToValueAtTime(volume * 0.12, when + 0.01);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.9);
    osc.connect(gain);
    shimmer.connect(shimmerGain);
    gain.connect(melodyGain);
    shimmerGain.connect(melodyGain);
    osc.start(when);
    shimmer.start(when);
    osc.stop(when + 2.8);
    shimmer.stop(when + 1.0);
  }

  function scheduleNote() {
    if (!context) return;
    const frequency = MELODY[noteIndex % MELODY.length];
    noteIndex += 1;
    if (frequency > 0) pluck(frequency, context.currentTime + 0.05, 0.5);
  }

  function startPad() {
    for (const frequency of PAD_FREQUENCIES) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.value = 0.05;
      osc.connect(gain);
      gain.connect(padGain);
      osc.start();
    }
  }

  function start() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      padGain = context.createGain();
      padGain.gain.value = 0.5;
      padGain.connect(master);
      melodyGain = context.createGain();
      melodyGain.gain.value = 1;
      melodyGain.connect(master);
      startPad();
      noteTimer = window.setInterval(scheduleNote, NOTE_SECONDS * 1000);
      started = true;
    } catch {
      // No audio on this browser: the game plays on silently.
      context = null;
    }
  }

  return {
    /** Begin the lullaby (safe to call before any gesture: it waits for one). */
    ensureStarted() {
      if (!started) start();
      if (context && context.state === 'suspended') context.resume().catch(() => {});
    },
    /** 1 while the room is bright, fading toward 0.12 as the night dims. */
    setLevel(value) {
      level = value;
      if (master && !muted) master.gain.setTargetAtTime(0.5 * value, context.currentTime, 0.8);
    },
    level() {
      return level;
    },
    toggleMute() {
      muted = !muted;
      if (master && context) master.gain.setTargetAtTime(muted ? 0 : 0.5 * level, context.currentTime, 0.2);
      return muted;
    },
    isMuted() {
      return muted;
    },
    isStarted() {
      return started;
    },
    stop() {
      if (noteTimer !== null) window.clearInterval(noteTimer);
      noteTimer = null;
      if (context) context.close().catch(() => {});
      context = null;
      started = false;
    },
  };
}
