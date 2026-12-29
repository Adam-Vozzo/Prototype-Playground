import { neighbourhood, type Terrace } from './neighbourhood';
import { createAudio, noiseBuffer } from '../../lib/audio';
import {
  center,
  height,
  track,
  districts,
  finish,
  finale,
  hasIntake,
  shutterDepth,
  shutters,
  walls,
} from './course';
import type { Action } from './runner';

type Fall = { x: number; y: number; d: number };
const unit = (x: number) => Math.min(1, Math.max(0, x));
const vary = () => 0.91 + 0.18 * Math.random();

// The halls and beds in waterworks follow the shuffled districts. Feather
// their edges over a few metres so they open up gradually, even at speed.
function surroundings(d: number, x: number, y: number, roofs: Terrace[]) {
  const span = (start: number, end: number, fade = 4) => unit(1 - Math.max(start - d, d - end) / fade);
  let cover =
    finale === 'locks'
      ? 0.36 * span(finish + 5, finish + 8)
      : 0.52 * span(finish - 2, finish + (finale === 'spillway' ? 3 : 11));
  let garden = Math.max(
    span(-3, 3),
    finale === 'garden'
      ? span(finish - 14, finish + 12)
      : finale === 'spillway'
        ? span(finish - 14, finish - 3)
        : 0,
  );
  if (hasIntake) {
    cover = Math.max(cover, 0.72 * span(51, 62), 0.52 * span(76, 81.4));
    garden = Math.max(garden, span(3, 14), span(27, 35));
  }
  for (const gate of shutters) cover = Math.max(cover, 0.65 * span(gate, gate + shutterDepth, 2));
  for (const wall of walls) garden = Math.max(garden, span(wall.end + 2, wall.end + 12));
  for (const { kind, start, end } of districts) {
    if (kind === 'arcade') {
      garden = Math.max(garden, span(start + 1, start + 10));
      cover = Math.max(cover, span(start + 12, start + 23));
    } else if (kind === 'atrium') {
      cover = Math.max(cover, 0.82 * span(start + 19, start + 35));
    } else if (kind === 'roofs') {
      garden = Math.max(garden, span(start + 21, end - 22));
    }
  }
  const s = track(d);
  const road = unit(1 - (Math.abs(x - center(s, d)) - 5.5) / 3) * unit((height(s, d) + 5 - y) / 1.5);
  const last = districts[districts.length - 1];
  const bay = track(last.start + 1).end;
  if (finale === 'pier' || finale === 'spillway') cover = Math.max(cover, span(bay + 1, bay + 13));
  if (finale === 'garden') garden = Math.max(garden, span(bay, bay + 20));
  cover *= road;
  garden *= road;
  for (const t of roofs) {
    if (d < t.d - 3 || d > t.d + t.depth + 3) continue;
    const f = d - t.d;
    const near = span(t.d, t.d + t.depth, 3) * unit((t.width * 0.5 + 1.5 - Math.abs(x - t.x - t.dx * f)) / 2);
    if (t.use === 'loggia') cover = Math.max(cover, 0.84 * near * unit((t.y + t.dy * f + 5.4 - y) / 2));
    if (t.use === 'garden') garden = Math.max(garden, near);
  }
  return { cover, garden };
}

/** Create on a user gesture. All timing and pitch changes run on the audio clock. */
export function createSound(signal: AbortSignal) {
  try {
    if (!signal.aborted && typeof AudioContext !== 'undefined') return coast(createAudio(signal));
  } catch {
    // Output may be unavailable, including when a device has exhausted its contexts.
  }
  const silent = () => {};
  return { ctx: undefined, update: silent, event: silent, setActive: silent, setMuted: silent, setFalls: silent };
}

function coast(ctx: AudioContext) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  let active = true,
    muted = false;
  function volume() {
    const live = active && !muted;
    master.gain.setTargetAtTime(live ? 1.72 : 0, ctx.currentTime, 0.009);
    if (live && ctx.state === 'suspended') void ctx.resume().catch(() => {});
  }

  // Only short sounds excite the walls. Three dark, staggered returns give
  // a landing some space without putting a tail on the continuous wind.
  const impacts = ctx.createGain();
  impacts.connect(master);
  const room = ctx.createGain();
  room.gain.value = 0;
  const reflection = ctx.createBiquadFilter();
  reflection.type = 'lowpass';
  reflection.frequency.value = 1720;
  impacts.connect(room).connect(reflection);
  for (const [time, level, pan] of [
    [0.024, 0.24, -0.53],
    [0.043, 0.17, 0.66],
    [0.081, 0.09, -0.21],
  ]) {
    const tap = ctx.createDelay(0.1);
    tap.delayTime.value = time;
    const gain = ctx.createGain();
    gain.gain.value = level;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    reflection.connect(tap).connect(gain).connect(stereo).connect(master);
  }

  const noise = noiseBuffer(ctx, 3);
  function voice(buffer: AudioBuffer, hz: number, q: number, pan: number, output = master) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    source.connect(filter).connect(gain).connect(stereo).connect(output);
    return { source, filter, gain, level: gain.gain, frequency: filter.frequency, pan: stereo.pan };
  }

  function loop(buffer: AudioBuffer, hz: number, pan: number) {
    const sound = voice(buffer, hz, 0.72, pan);
    sound.source.loop = true;
    sound.source.start(0, Math.random() * buffer.duration);
    return sound;
  }
  const wash = loop(noise, 420, 0);
  wash.filter.type = 'lowpass';
  wash.filter.Q.value = -2;
  const wind = loop(noise, 110, 0.08);
  const air = loop(noise, 530, 0);
  // Soft pressure against cloth. Filter a continuous source so that crossing
  // a roof seam never retriggers a scrape or snaps the playback rate.
  const slide = loop(noise, 410, -0.06);
  slide.filter.type = 'lowpass';
  slide.filter.Q.value = -1.5;
  const lowCut = ctx.createBiquadFilter();
  lowCut.type = 'highpass';
  lowCut.frequency.value = 92;
  slide.filter.disconnect();
  slide.filter.connect(lowCut).connect(slide.gain);
  const spray = loop(noise, 1200, 0);
  spray.source.playbackRate.value = 0.79;
  let falls: readonly Fall[] = [];
  let roofs = neighbourhood();
  volume();

  function water(now: number, x: number, y: number, d: number, yaw: number, exposure: number) {
    // Blend nearby outlets by energy so that passing between two chutes
    // never snaps the wash from one ear to the other. +d points down-course.
    const rightX = Math.cos(yaw),
      rightD = -Math.sin(yaw);
    const radius = 30;
    let power = 0,
      balance = 0;
    for (const fall of falls) {
      const dx = fall.x - x,
        dd = fall.d - d;
      if (Math.abs(dd) > radius || Math.abs(dx) > radius) continue;
      // The jet also radiates below the lip.
      const dy = (fall.y - y) * (fall.y > y ? 0.55 : 1);
      const weight = unit((radius - Math.hypot(dx, dy, dd)) / 18) ** 2;
      power += weight;
      balance += (weight * (dx * rightX + dd * rightD)) / Math.hypot(dx, dd, 5);
    }
    const shore = unit(1 - (finish - d) / 78);
    const pan = power ? (0.84 * balance) / power : 0;
    const chute = (1 - shore) * unit(Math.sqrt(power));
    // At sea level the low surge spreads out. A lighter crest follows it
    // on the other side, then both recede before the next breaker.
    const phase = now * 1.32 + 0.52 * Math.sin(now * 0.51);
    const surge = shore * (0.55 + 0.45 * Math.sin(phase));
    const foam = shore * (0.5 + 0.5 * Math.sin(phase - 0.71)) ** 2;
    const turbulence = 1 + 0.13 * Math.sin(now * 4.3) + 0.08 * Math.sin(now * 7.2);
    wash.level.setTargetAtTime(exposure * (0.14 * chute * turbulence + 0.15 * surge), now, 0.1);
    wash.frequency.setTargetAtTime(275 + 325 * chute + 180 * surge, now, 0.15);
    wash.pan.setTargetAtTime(pan * (1 - shore) - 0.47 * shore * rightX, now, 0.07);
    spray.level.setTargetAtTime(exposure * (0.04 * chute * turbulence + 0.052 * foam), now, 0.11);
    spray.frequency.setTargetAtTime(730 + 720 * chute + 580 * foam, now, 0.13);
    spray.pan.setTargetAtTime(pan * (1 - shore) + 0.52 * shore * rightX, now, 0.07);
  }

  function burst(
    from: number,
    to: number,
    duration: number,
    level: number,
    pan = 0,
    delay = 0,
    attack = 0.003,
    q = 1,
  ) {
    const t = ctx.currentTime + delay;
    const sound = voice(noise, from, q, pan, impacts);
    sound.frequency.setValueAtTime(from, t);
    sound.frequency.exponentialRampToValueAtTime(to, t + duration);
    sound.level.setValueAtTime(0, t);
    sound.level.linearRampToValueAtTime(level, t + attack);
    sound.level.exponentialRampToValueAtTime(0.0001, t + duration);
    sound.source.start(t, Math.random() * (noise.duration - duration), duration);
  }

  let side = 1;
  // A heel loads the slab before the sole slaps down and scuffs across it.
  function shoe(weight: number, drag: number) {
    side *= -1;
    const p = side * 0.18;
    const pitch = vary() * (1 + p * 0.24);
    burst(177 * pitch, 76, 0.14 + weight * 0.08, weight * 1.22, p, 0, 0.004, 1.6);
    burst(860 * pitch, 360, 0.085, weight * 0.31, p, 0.008);
    burst(3550 * pitch, 900, drag, weight * 0.14, p, 0.014, 0.013, 0.7);
  }

  // A distant, wavering call with an airy edge.
  function gull(pan: number) {
    const t = ctx.currentTime;
    const pitch = vary();
    const call = ctx.createOscillator();
    const gain = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    call.type = 'triangle';
    call.connect(gain).connect(stereo).connect(master);
    call.frequency.setValueCurveAtTime(
      [680, 970, 1060, 1020, 990, 1010, 920, 830, 670, 510].map((f) => f * pitch),
      t,
      0.48,
    );
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.013, t + 0.11);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    call.start(t);
    call.stop(t + 0.49);
    burst(2100 * pitch, 1500, 0.5, 0.049, pan, 0, 0.11, 12);
  }

  let stride = 0,
    nextCall = 3 + Math.random() * 4;
  function update(
    dt: number,
    speed: number,
    vertical: number,
    grounded: boolean,
    sliding: boolean,
    x = 0,
    y = 0,
    d = 0,
    yaw = 0,
  ) {
    if (!active || muted) return;
    const now = ctx.currentTime;
    const pace = unit(speed / 15);
    const rush = unit(Math.hypot(speed, grounded ? 0 : vertical) / 17);
    const contact = grounded && sliding && speed > 1;
    const { cover, garden } = surroundings(d, x, y, roofs);
    const exposure = 1 - 0.65 * cover;
    room.gain.setTargetAtTime(cover, now, 0.045);
    impacts.gain.setTargetAtTime(1 - 0.1 * cover, now, 0.04);
    water(now, x, y, d, yaw, exposure);

    // Follow the travelling breeze in the gardens. Leave a lull between
    // gusts and ease the rustle back as the runner's own rush takes over.
    const breeze = Math.cos(now * 1.22 - d * 0.19) + 0.37 * Math.sin(now * 2.9);
    const gust = garden * unit(breeze - 0.18) * (1 - 0.65 * rush);
    const flow = rush * (1 + 0.09 * Math.sin(now * 3.4) + 0.12 * Math.sin(now * 0.7));
    wind.level.setTargetAtTime(exposure * (0.29 * flow + 0.09 * gust), now, 0.09);
    wind.frequency.setTargetAtTime(110 + rush * 142 + 65 * gust, now, 0.12);
    air.level.setTargetAtTime(exposure * (rush ** 2 * 0.11 + 0.031 * gust), now, 0.09);
    air.frequency.setTargetAtTime(exposure * (450 + rush * 830 + 420 * gust), now, 0.08);
    air.pan.setTargetAtTime(0.57 * gust * Math.sin(now * 1.8 - yaw), now, 0.12);
    slide.frequency.setTargetAtTime(310 + pace * 210, now, 0.14);
    slide.level.setTargetAtTime(contact ? 0.04 + pace * 0.08 : 0, now, contact ? 0.055 : 0.078);
    if (grounded && !sliding && speed > 0.6) {
      stride += dt * Math.min(speed / 1.55, 2 + 3.2 * pace);
      if (stride >= 1) {
        stride %= 1;
        shoe((0.46 + pace * 0.46) * vary(), 0.127 * vary());
      }
    } else stride = 0;
    nextCall -= dt;
    if (nextCall < 0) {
      if (rush < 0.85 && cover < 0.3) gull(Math.random() < 0.5 ? -0.68 : 0.68);
      nextCall = 11 + 13 * Math.random();
    }
  }

  function event(name: Action, strength = 0.5) {
    if (!active || muted) return;
    const weight = unit(strength);
    const pitch = vary();
    switch (name) {
      case 'boost':
        // The plate engages once, then air sweeps out to either side.
        burst(215, 80, 0.2, 0.82, 0, 0, 0.006);
        burst(180, 1280 * pitch, 0.51, 0.38, -0.52, 0.018, 0.08);
        burst(340, 1810 * pitch, 0.65, 0.25, 0.52, 0.042, 0.11);
        break;
      case 'mantle':
        burst(340, 145, 0.14, 0.53, -0.3, 0, 0.008);
        burst(430, 190, 0.13, 0.36, 0.34, 0.047, 0.008);
        burst(205, 610, 0.26, 0.105, 0.08, 0.058, 0.059);
        break;
      case 'jump':
        shoe(0.68, 0.18);
        burst(410, 2300 * pitch, 0.35, 0.19, 0.22, 0, 0.058);
        break;
      case 'kick':
        shoe(1.25, 0.14);
        burst(1370 * pitch, 2900, 0.17, 0.29, 0, 0.006, 0.008, 2.5);
        burst(530, 270, 0.24, 0.35, -side * 0.55, 0.071);
        break;
      case 'land':
        stride = 0;
        shoe(0.61 + weight * 0.87, 0.16 + weight * 0.12);
        if (weight > 0.35) burst(129, 64, 0.44, weight, -0.22, 0.058, 0.01);
        break;
      case 'fall':
        burst(1300, 92, 0.59, 0.24, 0, 0, 0.084, 0.64);
        burst(230, 48, 0.69, 0.77, 0, 0.04, 0.084);
        break;
      case 'gate':
      case 'finish': {
        // A metal fitting ringing in the passing air, with open surf at the exit.
        const end = name === 'finish';
        const ring = end ? 1.23 : 0.49;
        burst(620, 178, 0.4, 0.41, 0, 0, 0.023);
        burst(1370, 1370, ring, 1.14, -0.29, 0.015, 0.006, 84);
        burst(3160, 3160, ring * 0.65, 0.53, 0.38, 0.03, 0.008, 106);
        if (end) {
          resetMotion();
          burst(520, 2400, 2.2, 0.24, 0.66, 0, 0.32, 0.65);
          burst(2150, 370, 2.6, 0.16, -0.68, 0.1, 0.38, 0.72);
        }
      }
    }
  }

  function resetMotion() {
    stride = 0;
    for (const bed of [wind, air, slide, wash, spray]) {
      bed.level.setTargetAtTime(0, ctx.currentTime, 0.024);
    }
    room.gain.setTargetAtTime(0, ctx.currentTime, 0.024);
    impacts.gain.setTargetAtTime(1, ctx.currentTime, 0.024);
  }

  return {
    ctx,
    update,
    event,
    setFalls(points: readonly Fall[]) {
      falls = points;
      roofs = neighbourhood();
    },
    setActive(on: boolean) {
      active = on;
      if (!active) resetMotion();
      volume();
    },
    setMuted(off: boolean) {
      muted = off;
      if (muted) resetMotion();
      volume();
    },
  };
}
