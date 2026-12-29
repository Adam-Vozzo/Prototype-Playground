/** The Reed: iron worn bright by a hundred years of thread, and the thread. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { boards, type Sheets } from './strokes';

/** 2 m. A tooth of the comb: iron drawn up V, polished in long strokes where the threads went, black where they didn't. */
function reediron() {
  const e = new Easel(80, 80, 2001),
    { r } = e,
    draw = e.noise(40, 2),
    wide = e.noise(8, 2),
    heat = e.noise(3, 5);
  // Flat bands with an edge to each, as steel is where one tool after another went down it; blotches would make stone of it.
  e.each((i, x) => {
    const band = Math.sin((x / 80) * 6.283) * 0.5 + Math.sin((x / 80) * 6.283 * 3 + 1) * 0.3 + wide[i] * 0.3;
    e.tone[i] = 0.6 + (band > 0.42 ? 0.16 : band > 0 ? 0.05 : band > -0.4 ? -0.05 : -0.15) + draw[i] * 0.12 + heat[i] * 0.08;
  });
  for (let n = 0; n < 26; n++) {
    const tone = r() < 0.6 ? 0.2 : -0.18;
    e.walk(r() * 80, r() * 80, 1.57, 20 + r() * 50, 0.02, (i, t) => (e.tone[i] += tone * (1 - t)));
  }
  return e.relief(0.05).grime(0.08, 3, 4).level(0.62, 0.1).done(ramps.metal, ramps.slate);
}
/** 4 m. The frame that holds it: cast, black, a raised number and a flange every two metres. */
function reedcast() {
  const e = new Easel(128, 128, 2003),
    { r } = e,
    cast = e.noise(40),
    slow = e.noise(5);
  e.each((i, x, y) => {
    const k = y % 64;
    e.tone[i] = 0.42 + cast[i] * 0.18 + slow[i] * 0.2;
    e.z[i] = k < 7 ? 2.4 : cast[i];
    if (k === 7 || k === 8) e.tone[i] -= 0.14;
    if (k < 7 && x % 16 > 5 && x % 16 < 10 && k > 1 && k < 6) (e.z[i] = 3.6), (e.tone[i] += 0.1);
  });
  for (let n = 0; n < 9; n++) e.drip(r() * 128, (r() < 0.5 ? 8 : 72) + r() * 4, 12 + r() * 30, 2, -0.1, 0.6);
  return e.relief(0.1).grime(0.12, 4, 2).level(0.54, 0.1).done(ramps.metal, ramps.rust);
}
/** 1 m. The one bright thread, close by: two strands turned round each other. Runs up V. */
function brightthread() {
  const e = new Easel(48, 48, 2011),
    fine = e.noise(24);
  e.each((i, x, y) => {
    const s = (x + y * 0.75) % 12;
    e.tone[i] = 0.62 + (s < 1.2 ? -0.32 : s < 5 ? 0.22 : 0) + ((x * 2 + y) % 5 === 0 ? -0.07 : 0) + fine[i] * 0.12;
    e.z[i] = Math.sin((s / 12) * Math.PI) * 1.4;
  });
  return e.relief(0.05).level(0.74, 0.14).done(ramps.gilt);
}
/** 2 m. The shed as a floor: warp side by side up V, tight enough to walk on, a dark line between any two. */
function warpfloor(holes: boolean) {
  const e = new Easel(96, 96, 2017),
    { r } = e,
    slow = e.noise(3),
    fine = e.noise(50),
    odd = Array.from({ length: 24 }, () => r());
  if (holes) e.clear();
  e.each((i, x, y) => {
    const n = x >> 2,
      k = x % 4;
    if (holes && (k === 3 || n % 3 === 2 || odd[n] > 0.92)) return;
    e.solid[i] = 1;
    e.tone[i] = [0.58, 0.78, 0.62, 0.16][k] + (odd[n] - 0.5) * 0.16 + slow[i] * 0.14 + fine[i] * 0.08 + ((y + n * 5) % 9 === 0 ? -0.1 : 0);
    if (odd[n] > 0.9) e.pig[i] = 1;
  });
  return e.level(0.6, 0.17).done(ramps.bone, ramps.amber);
}
/** 2 m. The fell: cloth one row old. Beaten so close that it shines, and the last rows still loose. */
function fell() {
  const e = new Easel(96, 96, 2027),
    slow = e.noise(4),
    fine = e.noise(50);
  e.each((i, x, y) => {
    const over = ((x >> 1) + (y >> 1)) % 2;
    e.tone[i] = 0.62 + (over ? 0.12 : -0.08) + (x % 2 ? -0.05 : 0) + slow[i] * 0.16 + fine[i] * 0.08;
    if ((y >> 1) % 12 === 0) (e.pig[i] = over ? 1 : 0.4), (e.tone[i] -= 0.04);
  });
  return e.level(0.62, 0.12).done(ramps.bone, ramps.gilt);
}
/** 3 m. The batten: beech as long as a street, waxed by hands, dented all along where it beats. Grain along U. */
function batten() {
  const e = new Easel(96, 96, 2029),
    { r } = e,
    slow = e.noise(4);
  boards(e, [48, 48], false, 0.3, 0.2);
  e.each((i) => (e.tone[i] += clamp(slow[i]) * 0.2));
  for (let n = 0; n < 40; n++) e.rect(r() * 96, r() * 96, 1, 3 + (r() * 5) | 0, (i) => ((e.tone[i] -= 0.16), (e.z[i] = -1)));
  return e.relief(0.07).grime(0.1, 3).level(0.58, 0.11).done(ramps.wood);
}

/** 40 texels per metre. Blueing is on the section of the blade.
 * A few hairline scuffs run across it in the direction of the pick. */
function reedSteel() {
  const e = new Easel(96, 96, 2051), chill = e.noise(3, 5);
  e.each((i) => { e.tone[i] = 0.93 + 0.043 * chill[i] + 0.025 * e.r(); });
  for (let i = 0; i < 13; i++) {
    const start = Math.floor(e.r() * 96), row = Math.floor(e.r() * 96);
    const length = 3 + e.r() * 26;
    for (let j = 0; j < length; j++) e.tone[row * 96 + (start + j) % 96] -= 0.14 * Math.sin(Math.PI * j / length);
  }
  return e.done(['#152644', '#728aa9', '#c4d6df', '#fffdfa'], undefined, 48);
}

/** Eight replaceable strips of oak in the iron shoes. Sixteen pixels
 * of heartwood inside the two checked edges. Grain runs along V. */
function cradleOak() {
  const e = new Easel(144, 144, 2041);
  boards(e, Array(8).fill(18), true, 0.52, 0.24);
  const polish = e.noise(13, 3);
  e.each((i, x) => {
    e.tone[i] += polish[i] * 0.13;
    e.pig[i] = x % 18 < 2 ? 0.4 : 0.76;
  });
  return e.relief(0.068).grime(0.085, 3).level(0.72, 0.086).done(ramps.wood, ramps.chalk);
}

/** Four threads over, two under. Reverse at each herringbone.
 * A little of the uneven dye follows one yarn for the whole pick. */
function rowTwill() {
  const e = new Easel(96, 96, 2056), haze = e.noise(4, 7), dye = e.noise(3, 30);
  e.each((i, x, y) => {
    const u = x % 24, k = (Math.min(u, 23 - u) + y) % 6;
    e.tone[i] = 0.81 + 0.055 * haze[i] + 0.035 * dye[i] + (k < 4 ? 0.052 : -0.095) + (y % 2 ? 0.021 : -0.017);
  });
  return e.done(['#44343b', '#96828a', '#dacfc5', '#fffdf1'], undefined, 36);
}

export const reed: Sheets = {
  rowTwill: [2.4, rowTwill],
  reedSteel: [2.4, reedSteel],
  cradleOak: [3.8, cradleOak],
  reediron: [2, reediron],
  reedcast: [4, reedcast],
  brightthread: [1, brightthread],
  warpfloor: [2, () => warpfloor(false)],
  warpnet: [2, () => warpfloor(true), true],
  fell: [2, fell],
  batten: [3, batten],
};
