/** The Crown: slate, copper and lead that have had all the weather there is, and timber that never dries. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { boards, flaked, lay, type Sheets } from './strokes';

/** 3 m. Slates in ten courses, tails down, each its own grey, a few slipped, moss under the laps. */
function slates() {
  const e = new Easel(120, 120, 1801),
    { r } = e,
    fine = e.noise(50),
    damp = e.noise(5),
    split = e.noise(8, 60),
    odd = Array.from({ length: 200 }, () => r());
  e.each((i, x, y) => {
    const row = Math.floor(y / 12),
      off = row % 2 ? 6 : 0,
      n = row * 10 + Math.floor(((x + off) % 120) / 12),
      k = odd[n],
      slip = k > 0.93 ? 3 : 0,
      dx = (x + off) % 12,
      dy = (y % 12) - slip;
    e.tone[i] = 0.5 + (odd[n + 60] - 0.5) * 0.24 + split[i] * 0.16 + fine[i] * 0.08 + (dy > 9 ? 0.08 : 0);
    e.z[i] = dy < 0 ? -1.4 : 0.4 + dy * 0.1;
    if (dx === 0) (e.tone[i] = 0.2), (e.z[i] = -1);
    if (dy < 0) e.tone[i] = 0.14;
    if (dy === 0 || dy === 1) e.tone[i] -= 0.2 - dy * 0.1;
    // A corner gone.
    if (k < 0.09 && dx + (11 - dy) < 6) (e.tone[i] = 0.2), (e.z[i] = -1);
    if (dy < 4 && damp[i] + fine[i] * 0.4 > 0.16) (e.pig[i] = 0.8), (e.tone[i] += 0.06);
  });
  return e.relief(0.1).grime(0.12, 4, 2).level(0.5, 0.125).done(ramps.slate, ramps.moss);
}
/** 3 m. Copper sheet with standing seams up V, gone green and washed pale in streaks; brown where a hand or a foot goes. */
function copperroof() {
  const e = new Easel(108, 108, 1811),
    { r } = e,
    wash = e.noise(30, 4),
    bare = flaked(e, 0.24),
    fine = e.noise(48);
  e.each((i, x, y) => {
    const s = x % 27;
    e.tone[i] = 0.58 + wash[i] * 0.3 + fine[i] * 0.1;
    e.z[i] = s < 3 ? 2.2 : 0;
    if (s === 3) e.tone[i] -= 0.2;
    if ((y + Math.floor(x / 27) * 40) % 108 === 0) (e.tone[i] -= 0.22), (e.z[i] = 0.8);
    if (bare[i] > 0) (e.pig[i] = clamp(bare[i] * 6)), (e.tone[i] -= 0.1);
  });
  for (let n = 0; n < 16; n++) e.drip(r() * 108, r() * 108, 16 + r() * 40, 2 + r() * 2, r() < 0.5 ? 0.14 : -0.12);
  return e.relief(0.09).grime(0.12, 3, 3).level(0.56, 0.12).done(ramps.verdigris, ramps.rust);
}
/** 3 m. Beams and duckboards that are always wet: grey, raised grain, light lying in the hollows. Grain up V. */
function rainwood() {
  const e = new Easel(96, 96, 1823),
    { r } = e,
    pool = e.noise(8, 3),
    fine = e.noise(50, 12);
  boards(e, [24, 24, 24, 24], true, 0.4, 0.36);
  e.each((i) => {
    const k = pool[i] + fine[i] * 0.3;
    if (k > 0.14) (e.pig[i] = clamp((k - 0.1) * 5)), (e.tone[i] += 0.14);
  });
  for (let n = 0; n < 14; n++) e.walk(r() * 96, r() * 96, 1.57, 8 + r() * 26, 0.08, (i) => (e.tone[i] -= 0.24));
  return e.relief(0.09).grime(0.12, 3, 2).level(0.48, 0.13).done(ramps.wood, ramps.slate);
}
/** 2 m. Lead: dressed by hand, dented, white along every fold. */
function leadsheet() {
  const e = new Easel(72, 72, 1831),
    { r } = e,
    dent = e.noise(9),
    slow = e.noise(3);
  e.each((i, x) => {
    const s = x % 36;
    e.tone[i] = 0.56 + slow[i] * 0.2 + dent[i] * 0.1;
    e.z[i] = dent[i] * 3 + (s < 3 ? 2 : 0);
    if (s === 0) e.tone[i] += 0.2;
    if (s === 3) e.tone[i] -= 0.18;
  });
  for (let n = 0; n < 12; n++) e.walk(r() * 72, r() * 72, r() * 6.28, 6 + r() * 12, 0.5, (i) => (e.tone[i] += 0.13));
  return e.relief(0.08).grime(0.12, 3, 2).level(0.54, 0.12).done(ramps.slate);
}
/** 3 m. Storm canvas laced over holes: stiff, patched, chalk white where it is dry. */
function stormcloth() {
  const e = new Easel(96, 96, 1847),
    { r } = e,
    fold = e.noise(5, 9),
    wet = e.noise(4),
    fine = e.noise(48);
  e.each((i, x, y) => {
    e.tone[i] = 0.66 + fold[i] * 0.3 + ((x + y) % 2 ? 0.025 : -0.025) + fine[i] * 0.07 - (y % 48 < 1 ? 0.24 : 0);
    e.z[i] = fold[i] * 4;
    // Damp rises into it from the hem of every strip.
    const k = wet[i] * 0.7 + fine[i] * 0.35 + ((y % 48) / 48) * 0.5;
    if (k > 0.42) (e.pig[i] = clamp((k - 0.36) * 4)), (e.tone[i] -= 0.08);
    if (y % 48 === 3 && x % 5 < 3) e.tone[i] = 0.4;
  });
  for (let n = 0; n < 5; n++) e.crack(r() * 96, r() * 96, r() * 6.28, 10 + r() * 14, 0.14);
  return e.relief(0.06).grime(0.11, 3).level(0.62, 0.12).done(ramps.chalk, ramps.slate);
}
/** 3 m. The gable walls: big pale ashlar streaked black down from the gutters. */
function gablestone() {
  const e = new Easel(96, 96, 1861),
    { r } = e,
    { d, id, blocks } = lay(e, [24, 20, 28, 24], 26, 44, 1.6, 2.4, 0.7),
    fine = e.noise(46);
  e.each((i) => {
    const b = blocks[id[i]];
    e.tone[i] = d[i] < 0 || !b ? 0.36 : 0.62 + b.tone * 0.16 + fine[i] * 0.18;
    e.z[i] = d[i] < 0 ? -1 : Math.min(1, d[i] * 0.5);
  });
  for (let n = 0; n < 15; n++) e.drip(r() * 96, r() * 96, 24 + r() * 60, 2 + r() * 4, -0.17, 0.5);
  return e.relief(0.09).grime(0.12, 4, 3).level(0.56, 0.13).done(ramps.stone, ramps.slate);
}
/** The slaters' duckboards, eight to the sheet. Rain has lifted the summer grain. */
function driftOak() {
  const e = new Easel(144, 144, 1858), wet = e.noise(13, 4);
  boards(e, Array(8).fill(18), true, 0.66, 0.32);
  e.each((i) => {
    e.pig[i] = clamp(0.32 + wet[i]);
    e.tone[i] -= 0.25 * wet[i];
  });
  return e.relief(0.08).grime(0.09, 4, 3).level(0.68, 0.1).done(ramps.wood, ramps.chalk);
}

/** Three metres of crushed straw, combed along U. Lay the long fibres round the bowl. */
function bentStraw() {
  const e = new Easel(120, 120, 1865, 0.43), { r } = e;
  for (let i = 0; i < 640; i++) {
    const x = r() * 120, y = r() * 120, l = 6 + r() * 37, dy = (r() - 0.5) * l * 0.8,
      knee = dy * 0.5 + r() * 4 - 2, tone = 0.44 + r() * 0.34;
    for (const d of [-1, 0]) {
      const k = d ? tone * 0.64 : tone;
      e.line(x, y + d, x + l / 2, y + d + knee, 0.65, k);
      e.line(x + l / 2, y + d + knee, x + l, y + d + dy, 0.58, k);
    }
  }
  return e.grime(0.07, 4).level(0.64, 0.1).done(ramps.wool);
}

/** Fitted cutout, 1 by 1 m: a sheaf of straw and wool from the big nest, lying across itself. */
function nesting() {
  const e = new Easel(64, 64, 1867).clear(),
    { r } = e;
  for (let n = 0; n < 60; n++) {
    const x = 32 + (r() - 0.5) * 40,
      y = 40 + (r() - 0.5) * 26,
      a = (r() - 0.5) * 1.5,
      l = 12 + r() * 20,
      tone = 0.34 + r() * 0.42;
    e.line(x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l, r() < 0.3 ? 1.2 : 0.6, tone, false);
  }
  return e.done(ramps.wool);
}

export const crown: Sheets = {
  slates: [3, slates],
  copperroof: [3, copperroof],
  rainwood: [3, rainwood],
  leadsheet: [2, leadsheet],
  stormcloth: [3, stormcloth],
  gablestone: [3, gablestone],
  driftOak: [4, driftOak],
  bentStraw: [3, bentStraw],
  nesting: [0, nesting, true],
};
