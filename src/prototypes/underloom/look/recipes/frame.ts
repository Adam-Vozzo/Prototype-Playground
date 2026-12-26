/** What holds the world up: black oak and iron, the undersides of floors, the threads, the walls and roof of the hall. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { rivets, type Sheets } from './strokes';

const tau = Math.PI * 2;

/** 4 m. The Posts' oak: adzed, tarred, checked with age. Grain up V. Pale where the checks have lifted. */
function oak(e: Easel) {
  const { r, w, h } = e,
    grain = e.noise(46, 4),
    long = e.noise(9, 2),
    adze = e.noise(12, 16),
    fine = e.noise(50, 20);
  e.each((i) => {
    e.tone[i] = 0.46 + grain[i] * 0.3 + long[i] * 0.2 + fine[i] * 0.07;
    e.z[i] = adze[i] * 2.4 + grain[i] * 1.2;
  });
  for (let n = 0; n < 16; n++) {
    const x = r() * w,
      y = r() * h,
      len = 20 + r() * 70;
    // Checks run with the grain, dark, with one pale edge.
    e.walk(x, y, 1.57, len, 0.03, (i) => ((e.tone[i] -= 0.34), (e.z[i] -= 3)));
    e.walk(x + 1.4, y, 1.57, len * 0.8, 0.03, (i) => (e.tone[i] += 0.14));
  }
  for (let n = 0; n < 5; n++) {
    const x = r() * w,
      y = r() * h;
    for (let q = 6; q > 0; q -= 1.6) e.dab(x, y, q, q > 5 ? 0.3 : 0.5 - (q % 3) * 0.08, true, 0);
  }
  return e;
}
const blackoak = () => oak(new Easel(128, 128, 1001)).relief(0.09, 0.07).grime(0.12, 3, 2).level(0.44, 0.115).done(ramps.wood);
/** 4 m. The same with one iron strap right round it and its bolts, at the bottom quarter. */
function oakstrap() {
  const e = oak(new Easel(128, 128, 1001)),
    rust = e.noise(8),
    fine = e.noise(40);
  e.each((i, x, y) => {
    const t = y - 88;
    if (t < 0 || t >= 20) {
      // Black weeps down the wood below it.
      if (t >= 20 && t < 36) e.tone[i] -= clamp((36 - t) / 60 + rust[i] * 0.4, 0, 0.24);
      return;
    }
    e.tone[i] = 0.42 + rust[i] * 0.26 + fine[i] * 0.09 + (t < 2 ? 0.2 : t > 17 ? -0.16 : 0);
    e.z[i] = 5 - Math.abs(t - 9.5) * 0.04;
    e.pig[i] = 0.6 + clamp(rust[i] * 1.5, 0, 0.35);
    void x;
  });
  for (let x = 16; x < 128; x += 32) e.dab(x, 98, 3, 0.66, true, 3);
  return e.relief(0.09, 0.07).grime(0.1, 3, 2).level(0.44, 0.13).done(ramps.wood, ramps.rust);
}
/** Fitted: ten white numerals side by side, brushed on by somebody on a ladder who meant them to be read. Digit n is u n/10 to (n+1)/10. */
function numeral() {
  const w = 32,
    e = new Easel(w * 10, 48, 1009).clear(),
    worn = e.noise(90),
    // Strokes: points a brush goes through, in a box 32 by 48.
    P: number[][][] = [
      [[16, 5, 25, 12, 26, 24, 25, 36, 16, 43, 7, 36, 6, 24, 7, 12, 16, 5]],
      [[9, 13, 18, 5, 18, 43]],
      [[7, 13, 12, 6, 20, 5, 25, 11, 23, 20, 14, 31, 6, 42], [6, 42, 26, 42]],
      [[7, 7, 14, 5, 22, 6, 25, 13, 21, 20, 14, 23], [14, 23, 22, 25, 26, 33, 22, 41, 13, 43, 6, 39]],
      [[19, 5, 6, 31, 27, 31], [20, 20, 20, 44]],
      [[24, 6, 9, 6, 8, 22], [8, 22, 16, 19, 24, 23, 26, 32, 21, 41, 13, 43, 6, 39]],
      [[23, 6, 13, 9, 7, 21, 6, 33, 11, 42, 20, 42, 26, 34, 23, 25, 15, 22, 7, 29]],
      [[6, 6, 26, 6, 17, 24, 13, 44]],
      [[16, 23, 8, 18, 9, 8, 16, 5, 23, 8, 24, 18, 16, 23, 7, 29, 6, 38, 16, 43, 26, 38, 25, 29, 16, 23]],
      [[25, 18, 18, 25, 9, 22, 6, 13, 11, 6, 20, 5, 25, 12, 25, 25, 21, 38, 12, 43]],
    ];
  P.forEach((strokes, n) => {
    for (const s of strokes) for (let i = 2; i < s.length; i += 2) e.line(n * w + s[i - 2], s[i - 1], n * w + s[i], s[i + 1], 2.9, 0.84 + (i % 4) * 0.03, false);
  });
  // Wear shows as thin paint. Holes in the strokes broke the figures up as soon as they were small.
  e.each((i) => worn[i] > 0.3 && (e.tone[i] -= 0.2));
  return e.grime(0.1, 3).done(ramps.bone);
}
/** A floor from below: joists every metre along V, boards across, cobwebbed. */
function under(gaps: boolean) {
  const e = new Easel(108, 108, gaps ? 1019 : 1013),
    { r } = e,
    grain = e.noise(5, 46),
    up = e.noise(40, 4),
    big = e.noise(4),
    tones = Array.from({ length: 9 }, () => (r() - 0.5) * 0.2);
  if (gaps) e.solid.fill(1);
  e.each((i, x, y) => {
    const j = x % 36,
      b = (y / 12) | 0,
      t = y % 12;
    if (j < 9) {
      e.tone[i] = 0.5 + up[i] * 0.26 + big[i] * 0.12 + (j === 0 ? 0.12 : j === 8 ? -0.2 : 0);
      e.z[i] = 5;
      return;
    }
    e.tone[i] = 0.3 + tones[b] * 0.6 + grain[i] * 0.2 + big[i] * 0.1 - (j < 13 ? 0.1 : 0);
    if (t < (gaps ? 1.5 + (b % 3 === 1 ? 1 : 0) : 1)) {
      e.tone[i] = 0.06;
      if (gaps && (x + b * 31) % 108 > 9) e.solid[i] = 0;
    }
  });
  if (!gaps) for (let n = 0; n < 7; n++) e.drip(r() * 108, r() * 108, 6 + r() * 12, 4 + r() * 5, -0.06);
  return e.relief(0.05, 0.04).grime(0.12, 3).level(0.36, 0.13).done(ramps.wood);
}
/** 3 m. The Warp close to: threads as thick as a finger or a wrist, all going one way (up V). */
function warp() {
  const e = new Easel(120, 120, 1021).clear(),
    { r } = e;
  let x = 1;
  while (x < 118) {
    const w = r() < 0.2 ? 4 : r() < 0.6 ? 2 : 1,
      tone = 0.62 + (r() - 0.5) * 0.24,
      lay = 5 + ((r() * 3) | 0);
    for (let y = 0; y < 120; y++)
      for (let k = 0; k < w; k++) {
        const i = e.at(x + k, y);
        e.solid[i] = 1;
        e.tone[i] = tone + (k === 0 ? 0.1 : k === w - 1 && w > 1 ? -0.16 : 0) + ((y + k * 2) % (120 / Math.round(120 / lay)) < 1 ? -0.14 : 0);
      }
    x += w + 3 + ((r() * 6) | 0);
  }
  return e.done(ramps.cloth);
}
/** 12 m. The Warp far off: a sheet of it, dense, in bands of slightly different thread. */
function warpfar() {
  const e = new Easel(128, 64, 1031),
    { r } = e,
    band = e.noise(9, 1),
    tones = Array.from({ length: 128 }, () => (r() - 0.5) * 0.3 - (r() < 0.12 ? 0.3 : 0));
  e.each((i, x) => (e.tone[i] = 0.58 + tones[x] + band[i] * 0.3));
  return e.done(ramps.cloth);
}
/** 16 m along by 16 up. The hall's own wall: brick piers, a tall window between, a stone course. Ten texels a metre: it is a long way off. */
function millwall() {
  const e = new Easel(176, 176, 1033),
    { r } = e,
    big = e.noise(4),
    soot = e.noise(9, 3),
    fine = e.noise(80);
  const panes = Array.from({ length: 200 }, () => r());
  e.each((i, x, y) => {
    const u = Math.abs(x - 87.5),
      row = (y / 4) | 0,
      brick = y % 4 === 0 || (x + (row % 2) * 4) % 8 === 0;
    e.tone[i] = 0.5 + fine[i] * 0.16 + soot[i] * 0.3 + big[i] * 0.16 - (brick ? 0.13 : 0) + (((row * 7 + (((x + (row % 2) * 4) / 8) | 0) * 13) % 5) - 2) * 0.02;
    e.z[i] = u > 62 ? 4 : 0;
    const head = 34 + 26 * (1 - Math.sqrt(Math.max(0, 1 - (u / 40) ** 2)));
    if (u < 40 && y > head && y < 148) {
      const bar = u < 1 || Math.abs(u - 20) < 1 || y % 14 < 1.5 || u > 38,
        p = panes[(((x - 47) / 20) | 0) + ((y / 14) | 0) * 5];
      e.pig[i] = bar ? 0 : 1;
      e.tone[i] = bar ? 0.2 : p < 0.16 ? 0.2 : 0.62 + p * 0.3 + big[i] * 0.2;
      e.z[i] = -3;
    } else if (u < 47 && y > head - 8 && y < 152) (e.tone[i] += 0.1), (e.z[i] = 1.6);
    if (y >= 160 && y < 168) (e.tone[i] = 0.7 + fine[i] * 0.16 - (y - 160) * 0.02), (e.z[i] = 6);
  });
  for (let n = 0; n < 14; n++) e.drip(r() * 176, 166, 14 + r() * 50, 4 + r() * 8, -0.08);
  return e.relief(0.07, 0.05).grime(0.12, 3, 2).level(0.48, 0.14).done(ramps.stone, ramps.chalk);
}
/** 6 m. Roof iron from below: ribbed sheet, a purlin across every two metres, rivets, rust from each. */
function roofiron() {
  const e = new Easel(144, 144, 1039),
    { r } = e,
    rust = e.noise(5),
    rag = e.noise(20, 7),
    fine = e.noise(50);
  e.each((i, x, y) => {
    const s = Math.sin(((x % 12) / 12) * tau);
    e.tone[i] = 0.44 + s * 0.13 + fine[i] * 0.09;
    e.z[i] = s;
    const k = rust[i] + rag[i] * 0.4;
    if (k > 0.1) e.pig[i] = clamp(k * 2.6);
    if (y % 48 < 7) (e.tone[i] = 0.4 + (y % 48 === 0 ? 0.24 : y % 48 === 6 ? -0.2 : 0) + rust[i] * 0.2), (e.z[i] = 4);
  });
  rivets(e, 48, 48, 24, 1.4);
  for (let n = 0; n < 12; n++) e.drip(r() * 144, ((r() * 3) | 0) * 48 + 7, 10 + r() * 26, 2 + r() * 4, -0.05, 0.7);
  return e.relief(0.06).grime(0.12, 3).level(0.42, 0.13).done(ramps.metal, ramps.rust);
}
/** 2 m. Riveted plate girder: flange top and bottom, stiffener, paint gone to scale. Runs along U. */
function girder() {
  const e = new Easel(80, 80, 1049),
    { r } = e,
    rust = e.noise(6),
    rag = e.noise(22),
    fine = e.noise(40);
  e.each((i, x, y) => {
    const flange = y < 11 || y >= 69,
      stiff = x < 7;
    e.tone[i] = 0.44 + fine[i] * 0.1 + rust[i] * 0.16 + (flange ? 0.08 : 0) + (y === 0 || y === 69 || (x === 0 && !flange) ? 0.18 : 0) - (y === 10 || y === 79 || (x === 6 && !flange) ? 0.18 : 0);
    e.z[i] = flange ? 4 : stiff ? 2.6 : 0;
    const k = rust[i] + rag[i] * 0.5;
    if (k > 0.08) (e.pig[i] = clamp(k * 3)), (e.z[i] -= 0.8);
  });
  for (let x = 5; x < 80; x += 10) for (const y of [5, 74]) (e.dab(x, y, 1.6, 0.66, true, 2), e.drip(x, y + 2, 4 + r() * 7, 2, -0.06, 0.8));
  for (let y = 18; y < 66; y += 9) e.dab(3, y, 1.3, 0.62, true, 1.6);
  return e.relief(0.08, 0.06).grime(0.12, 3).level(0.44, 0.13).done(ramps.metal, ramps.rust);
}

export const frame: Sheets = {
  blackoak: [4, blackoak],
  oakstrap: [4, oakstrap],
  numeral: [0, numeral, true],
  underboards: [3, () => under(false)],
  crackboards: [3, () => under(true), true],
  warp: [3, warp, true],
  warpfar: [12, warpfar],
  millwall: [16, millwall],
  roofiron: [6, roofiron],
  girder: [2, girder],
};
