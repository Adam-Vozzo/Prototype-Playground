/** The Dyeworks: everything black and wet, and marked by how high the colour has been. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { lay, plates, rivets, scatter, type Sheets } from './strokes';

const tau = Math.PI * 2;

/** Long lengths have no tie-dye repeat. The raised warp catches light,
 * with an occasional thicker thread where the spinner joined two ends. */
function loomlinen() {
  const e = new Easel(120, 120, 843),
    thread = e.noise(56, 4), weft = e.noise(5, 51), fluff = e.noise(54);
  e.each((i, x, y) => {
    const twill = (x + y) % 4 < 2 ? 1 : -1;
    e.tone[i] = 0.82 + twill * 0.035 + thread[i] * 0.18 + weft[i] * 0.08 + fluff[i] * 0.08;
  });
  return e.level(0.82, 0.064).done(ramps.chalk);
}

/** Four metres of the same brick as the vats. Lye has taken the glaze
 * off in patches and rounded the arrises, leaving pale gritty joints. */
function leached() {
  const e = new Easel(192, 192, 847),
    courses = lay(e, Array(16).fill(12), 19, 31, 1.4, 2.4, 1.1),
    bloom = e.noise(5, 4), pits = e.noise(82), runs = e.noise(22, 3);
  e.each((i) => {
    const lip = clamp(courses.d[i] / 3), brick = courses.blocks[courses.id[i]],
      salts = clamp(0.26 + bloom[i] + runs[i] * 0.36);
    e.tone[i] = 0.42 + lip * (0.15 + (brick?.tone ?? 0) * 0.14) + salts * 0.18 + pits[i] * 0.1;
    e.z[i] = (1.4 - salts * 0.9) * lip + pits[i] * 0.27;
  });
  return e.relief(0.09, 0.07).level(0.6, 0.09).done(ramps.stone);
}

/** 2 m. Glazed brick: black-brown, each with a lick of light painted along its top where the glaze is thick. */
function vatbrick() {
  const e = new Easel(96, 96, 801),
    { r } = e,
    L = lay(e, Array(8).fill(12), 20, 28, 2, 1.6, 0.8),
    fine = e.noise(44),
    craze = e.noise(26),
    soak = e.noise(4);
  e.each((i, _x, y) => {
    const d = L.d[i],
      b = L.blocks[L.id[i]],
      t = y % 12;
    if (d < 0) {
      (e.tone[i] = 0.18 + fine[i] * 0.16), (e.z[i] = -0.8);
      return;
    }
    e.tone[i] = 0.4 + b.tone * 0.24 + fine[i] * 0.06 + soak[i] * 0.16;
    e.z[i] = Math.min(1.8, d * 0.8);
    if (t >= 3 && t <= 4 && d > 1.6 && b.deep > 0.24) e.tone[i] += 0.26 + craze[i] * 0.3;
    if (Math.abs(craze[i]) < 0.014) e.tone[i] -= 0.1;
    if (b.deep > 0.9) (e.tone[i] = 0.54 + fine[i] * 0.4), (e.z[i] = 0);
  });
  for (let n = 0; n < 12; n++) e.drip(r() * 96, r() * 96, 10 + r() * 30, 1 + r() * 2, 0.09);
  return e.relief(0.1, 0.09).grime(0.12, 3).level(0.42, 0.15).done(ramps.stone);
}
/** 4 m, and it starts at the floor. Plaster that has been a wall of a full vat: lines of red, blue and yellow, each a flood. */
function tidemark() {
  const e = new Easel(160, 160, 809),
    { r } = e,
    big = e.noise(3),
    fine = e.noise(56),
    wob = e.noise(6, 2),
    rag = e.noise(26, 8),
    marks: [number, number, number][] = [[22, 0, 9], [48, 1, 13], [70, 0, 5], [92, 2, 14], [118, 1, 7]];
  e.each((i, _x, y) => {
    const up = 159 - y;
    e.tone[i] = 0.5 + big[i] * 0.2 + fine[i] * 0.12 - (up < 40 ? (40 - up) * 0.004 : 0);
    e.z[i] = fine[i] * 0.8;
    for (const [h, pig, deep] of marks) {
      const k = h + wob[i] * 7 + rag[i] * 3 - up;
      if (k < 0 || k > deep) continue;
      e.pig[i] = pig + clamp(0.94 - (k / deep) * 0.8, 0.02, 0.95);
      e.tone[i] += k < 1.4 ? -0.2 : 0.02;
    }
  });
  for (let n = 0; n < 26; n++) {
    const [h, pig] = marks[(r() * marks.length) | 0],
      x = r() * 160,
      len = 8 + r() * 26;
    for (let k = 0; k < len; k++) {
      const i = e.at(x + (r() < 0.1 ? 1 : 0), 159 - h + k);
      e.pig[i] = pig + 0.8 * (1 - k / len);
      e.tone[i] -= 0.05;
    }
  }
  for (let n = 0; n < 4; n++) e.crack(r() * 160, r() * 160, r() * tau, 18 + r() * 30, 0.2);
  return e.relief(0.09, 0.07).grime(0.13, 3, 2).level(0.5, 0.12).done(ramps.stone, [ramps.madder, ramps.woad, ramps.weld]);
}
/** 3 m. Cobbles with standing water in the joints that holds a bit of light. */
function wetcobble() {
  const e = new Easel(120, 120, 811),
    S = scatter(e, 9, 11, 0.5, 1.4),
    fine = e.noise(50),
    big = e.noise(4);
  e.each((i, x, y) => {
    const d = S.d[i];
    if (d < 1.1) {
      e.tone[i] = 0.16 + (big[i] > 0.04 ? 0.36 : 0) + fine[i] * 0.06;
      e.pig[i] = big[i] > 0.04 ? 0.9 : 0;
      e.z[i] = -1;
      return;
    }
    e.tone[i] = 0.42 + (S.id[i] % 5) * 0.035 + fine[i] * 0.14 + big[i] * 0.1;
    e.z[i] = Math.min(3, d * 0.8);
    void x;
    void y;
  });
  return e.relief(0.13, 0.1).grime(0.12, 3).level(0.42, 0.14).done(ramps.stone, ramps.slate);
}
/** 2 m. Copper sheet, riveted, brown to green, with the three dyes down it. */
function stainedcopper() {
  const e = new Easel(96, 96, 821),
    { r } = e,
    big = e.noise(4),
    fine = e.noise(40),
    wet = e.noise(9, 3);
  plates(e, 48, 48, 2);
  e.each((i) => {
    e.tone[i] += big[i] * 0.2 + fine[i] * 0.08;
    const k = wet[i] + big[i] * 0.4;
    e.pig[i] = k > 0.06 ? clamp(k * 3.4, 0, 0.95) : 0;
  });
  for (let n = 0; n < 9; n++) {
    const pig = 1 + ((r() * 3) | 0),
      x = r() * 96,
      y = r() * 96,
      len = 14 + r() * 40,
      w = 1 + ((r() * 3) | 0);
    for (let k = 0; k < len; k++) for (let j = 0; j < w; j++) (e.pig[e.at(x + j, y + k)] = pig + 0.85 * (1 - k / len)), (e.tone[e.at(x + j, y + k)] -= 0.04);
  }
  rivets(e, 48, 48, 12, 1.4);
  return e.relief(0.1, 0.08).grime(0.13, 3).level(0.48, 0.13).done(ramps.rust, [ramps.verdigris, ramps.madder, ramps.woad, ramps.weld]);
}
/** 3 m. Cloth dyed and hung wet: pale where a string was tied round it, darker toward each hem. Tint it with the dye. */
function dyed() {
  const e = new Easel(96, 96, 823),
    { r } = e,
    fold = e.noise(6, 2),
    weave = e.noise(48),
    bleed = e.noise(5, 9),
    crease = e.noise(4, 14);
  e.each((i, x, y) => {
    const tie = Math.min(...[20, 52, 84].map((q) => Math.abs(y - q + bleed[i] * 12)));
    e.tone[i] = 0.5 + fold[i] * 0.4 + weave[i] * 0.09 + ((x + y) % 2 ? 0.02 : -0.02) + bleed[i] * 0.16 + (tie < 3 ? 0.24 - tie * 0.05 : 0) + (Math.abs(crease[i]) < 0.02 ? -0.12 : 0);
  });
  for (let n = 0; n < 10; n++) e.drip(r() * 96, r() * 96, 20 + r() * 40, 2 + r() * 4, -0.05);
  return e.grime(0.1, 3, 2).level(0.52, 0.15).done(ramps.cloth);
}
/** 2 m. Wax that ran and stopped: rivulets over rivulets, a bead at the end of each. */
function runwax() {
  const e = new Easel(80, 96, 827, 0.6),
    { r } = e,
    big = e.noise(4);
  e.each((i) => (e.tone[i] = 0.58 + big[i] * 0.14));
  for (let n = 0; n < 60; n++) {
    const x = r() * 80,
      y = r() * 96,
      len = 14 + r() * 50,
      w = 1 + r() * 1.8,
      wob = r() * 6;
    e.curve((t) => [x + Math.sin(t * 3 + wob) * 1.4, y + len * t], len, (t) => w * (t > 0.92 ? 1.5 : 0.8 + t * 0.2), (t) => 0.56 + t * 0.14, true);
  }
  return e.relief(0.13, 0.13).grime(0.08, 3, 2).level(0.62, 0.13).done(ramps.bone, ramps.sand);
}
/** 1 m. Kermes: round backs close together, each with its shine. */
function kermes() {
  const e = new Easel(48, 48, 829, 0.14),
    { r } = e;
  for (let n = 0; n < 46; n++) {
    const x = (n % 7) * 6.86 + ((((n / 7) | 0) % 2) * 3.4) + r() * 1.6,
      y = ((n / 7) | 0) * 6.86 + r() * 1.6,
      s = 2.4 + r() * 1.4;
    e.dab(x, y, s, 0.4 + r() * 0.12, true, 2.4);
    e.dab(x - s * 0.36, y - s * 0.4, s * 0.3, 0.86, true, 0);
  }
  return e.relief(0.1, 0.1).done(ramps.madder);
}
/** 2 m. Vat staves: soaked oak and two iron hoops. U round. */
function stave() {
  const e = new Easel(96, 96, 839),
    { r } = e,
    grain = e.noise(44, 5),
    soak = e.noise(5, 3),
    tones = Array.from({ length: 12 }, () => (r() - 0.5) * 0.18);
  e.each((i, x, y) => {
    const k = (x / 8) | 0;
    e.tone[i] = 0.44 + tones[k] + grain[i] * 0.24 + soak[i] * 0.2 - (x % 8 === 0 ? 0.26 : 0);
    e.pig[i] = clamp(soak[i] * 3) * 0.6;
    if ((y >= 20 && y < 27) || (y >= 68 && y < 75)) {
      const t = y >= 68 ? y - 68 : y - 20;
      e.tone[i] = 0.34 + (t === 0 ? 0.24 : t === 6 ? -0.16 : 0) + soak[i] * 0.14 + grain[i] * 0.05;
      e.z[i] = 2;
      e.pig[i] = 0.9;
    }
  });
  return e.relief(0.08).grime(0.12, 3).level(0.4, 0.13).done(ramps.wood, ramps.rust);
}
/** Fitted, square: twelve pinned swatches and one pin with nothing on it. */
function swatches() {
  const e = new Easel(80, 80, 853, 0.24),
    { r } = e,
    fine = e.noise(40);
  e.each((i) => (e.tone[i] = 0.3 + fine[i] * 0.12));
  for (let n = 0; n < 16; n++) {
    const x = 5 + (n % 4) * 18.5,
      y = 5 + ((n / 4) | 0) * 18.5,
      pig = (n * 7 + 1) % 3,
      deep = 0.25 + ((n * 5) % 7) * 0.1;
    if (n !== 10) e.rect(x, y, 13, 11 + (n % 3), (i, dx, dy) => ((e.tone[i] = 0.36 + deep * 0.5 + fine[i] * 0.14 - (dy > 9 ? 0.06 : 0)), (e.pig[i] = pig + 0.95), dx === 0 && (e.tone[i] += 0.1)));
    e.dab(x + 6, y + 1, 1, 0.95, false);
    e.rect(x + 1, y + 15, 9 - r() * 4, 1, (i) => ((e.tone[i] = 0.62), (e.pig[i] = 0)));
  }
  return e.done(ramps.stone, [ramps.madder, ramps.woad, ramps.weld]);
}

/** Small overlapping blows on the Boiler. Keep oxide out of the sheet.
 * The seams and drips have their own colour on the pot. */
function planished() {
  const e = new Easel(128, 128, 957),
    dents = e.noise(19, 17), grain = e.noise(59), scorch = e.noise(4, 6);
  e.each((i, x, y) => {
    const side = (x + 2) % 128 + (y + 1) % 128 * 128;
    e.tone[i] = 0.84 + (dents[i] - dents[side]) * 0.36 + grain[i] * 0.06 + scorch[i] * 0.08;
  });
  return e.level(0.84, 0.066).done(ramps.chalk);
}

export const dye: Sheets = {
  planished: [3, planished],
  loomlinen: [3.75, loomlinen],
  leached: [5, leached],
  vatbrick: [2, vatbrick],
  tidemark: [4, tidemark],
  wetcobble: [3, wetcobble],
  stainedcopper: [2, stainedcopper],
  dyed: [3, dyed],
  runwax: [2, runwax],
  kermes: [1, kermes],
  stave: [2, stave],
  swatches: [0, swatches],
};
