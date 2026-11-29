// Everything Lullock shows, drawn on one canvas: a dusk sky that deepens into night, a
// sleeping moon, three rings with their shards and faint home markers, drifting fireflies,
// and the closing breathing orb. The whole scene dims smoothly with the world's dim, and the
// palette stays low-contrast and readable even at its darkest. Screens: title, play,
// breathing and goodnight.

import { BREATH, CENTRE, DIM_AT_END, DIM_OVERLAY, FIELD, FONT_BODY, FONT_TITLE, PALETTE, RINGS } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_BREATH = 2;
export const SCREEN_GOODNIGHT = 3;

const STAR_COUNT = 110;
const MOTE_COUNT = 14;

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${Math.round(ca[0] + (cb[0] - ca[0]) * t)}, ${Math.round(ca[1] + (cb[1] - ca[1]) * t)}, ${Math.round(ca[2] + (cb[2] - ca[2]) * t)})`;
}

function rgba(hex, alpha) {
  const c = hexToRgb(hex);
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  const stars = [];
  for (let index = 0; index < STAR_COUNT; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.62,
      radius: 0.6 + random() * 1.5,
      phase: random() * Math.PI * 2,
      speed: 0.3 + random() * 0.7,
    });
  }
  const motes = [];
  for (let index = 0; index < MOTE_COUNT; index += 1) {
    motes.push({
      x: random() * FIELD.width,
      y: 120 + random() * 480,
      radius: 1.4 + random() * 1.8,
      phase: random() * Math.PI * 2,
      speed: 0.15 + random() * 0.3,
      drift: 8 + random() * 18,
    });
  }

  function drawShape(kind, x, y, size, fill, glow) {
    ctx.save();
    ctx.translate(x, y);
    if (glow > 0) {
      ctx.shadowColor = fill;
      ctx.shadowBlur = 18 * glow;
    }
    ctx.fillStyle = fill;
    if (kind === 'star') {
      // A four-point sparkle.
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
      ctx.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
      ctx.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
      ctx.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'moon') {
      // A small crescent.
      ctx.beginPath();
      ctx.arc(0, 0, size, Math.PI * 0.35, Math.PI * 1.65);
      ctx.quadraticCurveTo(size * 0.35, -size * 0.25, 0, -size * 0.62);
      ctx.closePath();
      ctx.fill();
    } else {
      // A firefly mote: a soft round glow.
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHollowShape(kind, x, y, size, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    if (kind === 'star') {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
      ctx.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
      ctx.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
      ctx.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
      ctx.closePath();
      ctx.stroke();
    } else if (kind === 'moon') {
      ctx.beginPath();
      ctx.arc(0, 0, size, Math.PI * 0.35, Math.PI * 1.65);
      ctx.quadraticCurveTo(size * 0.35, -size * 0.25, 0, -size * 0.62);
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSky(dim, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mix(PALETTE.skyTop, PALETTE.nightTop, dim));
    gradient.addColorStop(0.55, mix(PALETTE.skyMid, PALETTE.nightMid, dim));
    gradient.addColorStop(1, mix(PALETTE.skyBottom, PALETTE.nightBottom, dim));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Stars wake up as the light leaves.
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.phase);
      ctx.globalAlpha = (0.12 + 0.8 * dim) * twinkle;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHills(dim) {
    ctx.fillStyle = mix(PALETTE.hillFar, PALETTE.nightBottom, dim * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, 720);
    ctx.lineTo(0, 640);
    ctx.bezierCurveTo(220, 590, 420, 655, 640, 628);
    ctx.bezierCurveTo(860, 602, 1060, 660, 1280, 622);
    ctx.lineTo(1280, 720);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mix(PALETTE.hillNear, PALETTE.nightBottom, dim * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, 720);
    ctx.lineTo(0, 682);
    ctx.bezierCurveTo(300, 650, 560, 700, 820, 672);
    ctx.bezierCurveTo(1020, 652, 1160, 690, 1280, 668);
    ctx.lineTo(1280, 720);
    ctx.closePath();
    ctx.fill();
  }

  function drawMoon(dim, progress, time) {
    const glow = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 20, CENTRE.x, CENTRE.y, 150);
    glow.addColorStop(0, rgba(PALETTE.moonGlow, 0.34 * (1 - dim * 0.7)));
    glow.addColorStop(1, rgba(PALETTE.moonGlow, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(CENTRE.x - 160, CENTRE.y - 160, 320, 320);

    ctx.save();
    ctx.shadowColor = PALETTE.moonGlow;
    ctx.shadowBlur = 34 * (1 - dim * 0.5);
    ctx.fillStyle = mix(PALETTE.moon, PALETTE.nightMid, dim * 0.45);
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // The moon's closed eye deepens as the rings settle, until it is fast asleep.
    const eye = 0.25 + progress * 0.75;
    ctx.strokeStyle = rgba('#5a4a6e', 0.55 * eye + 0.2);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(CENTRE.x - 2, CENTRE.y - 12, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // A small soft mouth, only once the night is nearly done.
    if (progress > 0.6) {
      ctx.strokeStyle = rgba('#5a4a6e', 0.4 * (progress - 0.6) * 2.5);
      ctx.beginPath();
      ctx.arc(CENTRE.x - 2, CENTRE.y + 16, 9, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
    // A slow drift of sleep, rising from the moon.
    const drift = (time * 0.05) % 1;
    ctx.globalAlpha = 0.28 * (1 - drift) * progress;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 26px ${FONT_TITLE}`;
    ctx.textAlign = 'center';
    ctx.fillText('z', CENTRE.x + 52, CENTRE.y - 58 - drift * 46);
    ctx.globalAlpha = 1;
  }

  function drawRings(worldObj, state, time, showLabels) {
    for (let index = 0; index < RINGS.length; index += 1) {
      const ring = state.rings[index];
      const selected = state.selected === index && !ring.settled;
      const radius = ring.def.radius;

      // The track.
      ctx.strokeStyle = rgba(PALETTE.track, selected ? 0.5 : 0.26);
      ctx.lineWidth = selected ? 3 : 2;
      ctx.beginPath();
      ctx.arc(CENTRE.x, CENTRE.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      // The home marker: a faint hollow shape, breathing almost imperceptibly.
      const home = worldObj.homePoint(index);
      const pulse = 0.5 + 0.2 * Math.sin(time * 0.6 + index * 2);
      drawHollowShape(ring.def.kind, home.x, home.y, 15, rgba(PALETTE.home, ring.settled ? 0.12 : 0.34 * pulse));

      // The shard.
      const point = worldObj.shardPoint(index);
      const size = ring.def.kind === 'mote' ? 9 : 15;
      const glow = ring.settled ? 0.9 + ring.glow * 0.4 : 0.55;
      drawShape(
        ring.def.kind,
        point.x,
        point.y,
        size,
        ring.settled ? PALETTE.settled : PALETTE.shard,
        glow,
      );

      // The selected ring's name, whispered beside its shard (play only, never over the title).
      if (selected && showLabels) {
        ctx.fillStyle = rgba(PALETTE.muted, 0.85);
        ctx.font = `15px ${FONT_BODY}`;
        ctx.textAlign = 'center';
        ctx.fillText(ring.def.label, point.x, point.y - 28);
      }
    }
  }

  function drawMotes(dim, time) {
    for (const mote of motes) {
      const x = mote.x + Math.sin(time * mote.speed + mote.phase) * mote.drift;
      const y = mote.y + Math.cos(time * mote.speed * 0.8 + mote.phase) * 10;
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * mote.speed * 1.4 + mote.phase));
      ctx.globalAlpha = (0.14 + 0.3 * dim) * twinkle;
      ctx.fillStyle = PALETTE.shardGlow;
      ctx.beginPath();
      ctx.arc(x, y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawVignette(dim) {
    const gradient = ctx.createRadialGradient(640, 360, 300, 640, 360, 760);
    gradient.addColorStop(0, 'rgba(4, 4, 14, 0)');
    gradient.addColorStop(1, `rgba(4, 4, 14, ${0.25 + DIM_OVERLAY * dim})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawText(text, x, y, font, colour, align = 'center') {
    ctx.fillStyle = colour;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
  }

  function drawTitle(dim) {
    ctx.save();
    ctx.shadowColor = PALETTE.moonGlow;
    ctx.shadowBlur = 26;
    drawText('Lullock', 640, 128, `76px ${FONT_TITLE}`, rgba(PALETTE.text, 0.96));
    ctx.restore();
    drawText('a bedtime puzzle that dims you to sleep', 640, 168, `italic 24px ${FONT_TITLE}`, rgba(PALETTE.muted, 0.95));
    drawText('Turn each ring until its light finds its home.', 640, 620, `19px ${FONT_BODY}`, rgba(PALETTE.text, 0.85));
    drawText('Drag a ring, or choose one with 1 · 2 · 3 and turn it with ← →', 640, 650, `16px ${FONT_BODY}`, rgba(PALETTE.muted, 0.9));
    drawText('No score. No timer. Nothing to lose. Press space to begin.', 640, 680, `16px ${FONT_BODY}`, rgba(PALETTE.faint, 0.9));
  }

  function drawPlayHints(world) {
    const settled = world.rings.filter((ring) => ring.settled).length;
    if (world.captionClock > 0 && world.lastSettled >= 0) {
      // Worded, never numbered: this is a wind-down, not a score.
      const names = ['the firefly rests', 'the crescent rests', 'the star rests'];
      const rest = ['all three lights still wander', 'one light rests · two still wander', 'two lights rest · one still wanders'];
      const alpha = Math.min(1, world.captionClock);
      drawText(`${names[world.lastSettled]} · ${rest[settled]}`, 640, 96, `italic 24px ${FONT_TITLE}`, rgba(PALETTE.text, 0.85 * alpha));
    } else if (settled === 0) {
      drawText('Turn a ring until its light meets its hollow twin', 640, 96, `italic 22px ${FONT_TITLE}`, rgba(PALETTE.muted, 0.9));
    } else {
      drawText('softly does it…', 640, 96, `italic 22px ${FONT_TITLE}`, rgba(PALETTE.muted, 0.75));
    }
    drawText('M sound · 1 2 3 choose a ring · ← → turn it', 640, 694, `14px ${FONT_BODY}`, rgba(PALETTE.faint, 0.8));
  }

  function drawBreath(world, time) {
    const inPhase = world.breathPhase === 'in';
    const phaseSeconds = inPhase ? BREATH.inSeconds : BREATH.outSeconds;
    const t = Math.min(1, world.breathClock / phaseSeconds);
    // Ease in and out so the orb never jumps: slow at both ends, like a real breath.
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const radius = inPhase ? 46 + eased * 74 : 120 - eased * 74;

    const glow = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 10, CENTRE.x, CENTRE.y, radius + 70);
    glow.addColorStop(0, rgba(PALETTE.breathOrb, 0.5));
    glow.addColorStop(0.6, rgba(PALETTE.breathOrb, 0.16));
    glow.addColorStop(1, rgba(PALETTE.breathOrb, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(CENTRE.x - radius - 90, CENTRE.y - radius - 90, (radius + 90) * 2, (radius + 90) * 2);

    // A soft translucent breath around the sleeping moon: the moon stays visible through it.
    ctx.save();
    ctx.fillStyle = rgba('#dfe9ff', 0.3);
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba('#dfe9ff', 0.75);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const word = inPhase ? 'breathe in…' : 'breathe out…';
    const wordAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * Math.PI));
    drawText(word, 640, 600, `italic 34px ${FONT_TITLE}`, rgba(PALETTE.text, wordAlpha));
    drawText('all three lights are home — the night is yours now', 640, 96, `italic 22px ${FONT_TITLE}`, rgba(PALETTE.muted, 0.9));

    // Three small dots: one lit per breath finished.
    for (let index = 0; index < BREATH.count; index += 1) {
      ctx.fillStyle = rgba(PALETTE.text, index < world.breathsDone ? 0.9 : 0.3);
      ctx.beginPath();
      ctx.arc(640 + (index - 1) * 26, 640, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGoodnight() {
    drawText('goodnight.', 640, 330, `64px ${FONT_TITLE}`, rgba(PALETTE.text, 0.95));
    drawText('the moon is asleep, and so, soon, are you', 640, 380, `italic 22px ${FONT_TITLE}`, rgba(PALETTE.muted, 0.9));
    drawText('press space to begin again', 640, 640, `16px ${FONT_BODY}`, rgba(PALETTE.faint, 0.85));
  }

  function draw(worldObj, screen, muted) {
    const world = worldObj.state;
    const dim = world.dim * DIM_AT_END;
    const time = world.elapsed;
    drawSky(dim, time);
    drawHills(dim);
    drawMotes(dim, time);
    if (screen === SCREEN_BREATH || screen === SCREEN_GOODNIGHT) {
      // The rings have done their work: only the moon and the breath remain.
      drawMoon(dim, 1, time);
      if (screen === SCREEN_BREATH) drawBreath(world, time);
      else drawGoodnight();
    } else {
      drawMoon(dim, world.progress, time);
      drawRings(worldObj, world, time, screen === SCREEN_PLAY);
      if (screen === SCREEN_TITLE) drawTitle(dim);
      else drawPlayHints(world);
    }
    drawVignette(dim);

    if (muted) {
      drawText('sound off · M to turn it on', 1180, 30, `14px ${FONT_BODY}`, rgba(PALETTE.faint, 0.85), 'right');
    } else {
      drawText('sound on · M to mute', 1180, 30, `14px ${FONT_BODY}`, rgba(PALETTE.faint, 0.6), 'right');
    }
  }

  return { draw };
}
