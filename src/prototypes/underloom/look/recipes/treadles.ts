/** The Treadles: iron as long as a road, glazed tile gone green, oak that has been under water for years, and what grows on all of it. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { boards, flaked, lay, plates, rivets, type Sheets } from './strokes';

const tau = Math.PI * 2;

/** 4 m. Boiler plate in lapped sheets, riveted, black where it is whole and orange where it isn't. */
function plateiron() {
  const e = new Easel(128, 128, 1601),
    gone = flaked(e, 0.36),
    mid = e.noise(12);
  plates(e, 64, 42.67 | 0, 5);
  e.each((i) => {
    e.tone[i] += mid[i] * 0.2;
    if (gone[i] > 0) (e.pig[i] = clamp(gone[i] * 6)), (e.tone[i] += 0.04 - (gone[i] < 0.04 ? 0.16 : 0)), (e.z[i] -= 0.5);
  });
  rivets(e, 64, 42, 10.67, 0.7);
  return e.relief(0.09).grime(0.16, 4, 2).level(0.46, 0.125).done(ramps.metal, ramps.rust);
}
/** 2 m. Kitchen tile, ten to two metres, glaze crazed, green in every joint and coming out of it. */
function algaetile() {
  const e = new Easel(100, 100, 1607),
    { r } = e,
    creep = e.noise(6),
    fine = e.noise(40),
    odd = Array.from({ length: 100 }, () => r());
  e.each((i, x, y) => {
    const dx = x % 10,
      dy = y % 10,
      who = odd[Math.floor(y / 10) * 10 + Math.floor(x / 10)],
      joint = dx === 0 || dy === 0,
      green = creep[i] + fine[i] * 0.4 + (joint ? 0.16 : dx < 2 || dy < 2 || dx > 8 || dy > 8 ? 0.04 : 0);
    e.tone[i] = joint ? 0.26 : 0.64 + (who - 0.5) * 0.2 + fine[i] * 0.06 + (dx + dy < 6 ? 0.12 : 0) - (dy === 9 || dx === 9 ? 0.1 : 0);
    if (!joint && who > 0.94) (e.tone[i] = 0.34 + fine[i] * 0.2), (e.z[i] = -0.8);
    if (green > 0.13) (e.pig[i] = clamp((green - 0.08) * 5)), (e.tone[i] -= 0.12);
  });
  for (let n = 0; n < 9; n++) e.crack(r() * 100, r() * 100, r() * tau, 8 + r() * 10, 0.16);
  for (let n = 0; n < 12; n++) e.drip(r() * 100, r() * 100, 10 + r() * 24, 2, -0.12, 0.8);
  return e.relief(0.06).grime(0.1, 3, 2).level(0.58, 0.14).done(ramps.copper, ramps.moss);
}
/** 4 m. Oak that has drowned: black, swollen, split along the grain, weed in the splits. Grain up V. */
function drownedoak() {
  const e = new Easel(128, 128, 1613),
    { r } = e,
    weed = e.noise(7, 4),
    fine = e.noise(40, 14);
  boards(e, [32, 32, 32, 32], true, 0.5, 0.34);
  e.each((i) => weed[i] + fine[i] * 0.4 > 0.2 && ((e.pig[i] = clamp((weed[i] + fine[i] * 0.4 - 0.16) * 6)), (e.tone[i] -= 0.06)));
  for (let n = 0; n < 22; n++) {
    const x = r() * 128,
      y = r() * 128,
      l = 10 + r() * 40;
    e.walk(x, y, 1.57, l, 0.06, (i) => ((e.tone[i] -= 0.3), (e.z[i] -= 2)));
    e.walk(x + 1.3, y, 1.57, l * 0.8, 0.06, (i) => (e.tone[i] += 0.12));
  }
  return e.relief(0.09).grime(0.14, 4, 2).level(0.42, 0.12).done(ramps.wood, ramps.moss);
}
/** 4 m. Quay stone: big blocks, iron cramps weeping, a slime line that isn't level. */
function quaystone() {
  const e = new Easel(128, 128, 1619),
    { r } = e,
    { d, id, blocks } = lay(e, [26, 22, 28, 24, 28], 30, 56, 2, 4, 1),
    slime = e.noise(5, 3),
    fine = e.noise(44);
  e.each((i) => {
    const b = blocks[id[i]];
    e.tone[i] = d[i] < 0 || !b ? 0.24 : 0.56 + b.tone * 0.2 + fine[i] * 0.2;
    e.z[i] = d[i] < 0 ? -1.4 : Math.min(1.2, d[i] * 0.5);
    if (slime[i] + fine[i] * 0.3 > 0.12) (e.pig[i] = 0.8), (e.tone[i] -= 0.1);
  });
  for (let n = 0; n < 5; n++) {
    const x = r() * 128,
      y = r() * 128;
    e.rect(x, y, 9, 3, (i) => ((e.tone[i] = 0.3), (e.z[i] = 1.4)));
    e.drip(x + 2, y + 4, 24, 2, -0.16);
    e.drip(x + 7, y + 4, 16, 2, -0.12);
  }
  return e.relief(0.1).grime(0.13, 4, 2).level(0.5, 0.135).done(ramps.stone, ramps.moss);
}
/** 2 m. The face of a pedal: cast in rows of lozenges, bright on top where feet went. */
function treadplate() {
  const e = new Easel(96, 96, 1621),
    wear = e.noise(3),
    fine = e.noise(40);
  e.each((i, x, y) => {
    const a = (x + y) % 16,
      b = (x - y + 96) % 16,
      cell = (Math.floor((x + y) / 8) + Math.floor((x - y + 96) / 8)) % 2,
      in_ = Math.min(a % 8, 8 - (a % 8), b % 8, 8 - (b % 8));
    e.z[i] = cell && in_ >= 1 ? 1.6 : 0;
    e.tone[i] = (e.z[i] ? 0.62 + clamp(wear[i] + 0.2) * 0.36 : 0.4) + fine[i] * 0.16;
    if (!e.z[i] && wear[i] < 0.05) e.pig[i] = 0.7;
  });
  return e.relief(0.1).grime(0.14, 3).level(0.52, 0.15).done(ramps.metal, ramps.rust);
}
/** Fitted cutout, 1 by 2 m, hangs from its top: ribbon weed and lost thread. */
function weed() {
  const e = new Easel(56, 104, 1627).clear(),
    { r } = e;
  for (let n = 0; n < 20; n++) {
    const x = 5 + r() * 46,
      l = 34 + r() * 66,
      p = r() * tau,
      tone = 0.3 + r() * 0.34,
      w = r() < 0.4 ? 2 : 0.9;
    e.curve((t) => [x + Math.sin(p + t * 5) * 3.4 * t, l * t], l, (t) => w * (1 - t * 0.6), (t) => tone + Math.sin(t * 20 + p) * 0.06 + t * 0.14, false);
  }
  return e.done(ramps.moss);
}
/** 3 m. Sailcloth, boat awnings and nets of the ferry folk: patched, salted at the edges of old wet. */
function oilcanvas() {
  const e = new Easel(96, 96, 1637),
    { r } = e,
    wet = e.noise(4),
    fine = e.noise(48);
  e.each((i, x, y) => {
    e.tone[i] = 0.6 + ((x + y) % 2 ? 0.03 : -0.03) + fine[i] * 0.1 + (x % 32 === 0 ? -0.2 : x % 32 === 1 ? 0.1 : 0);
    if (wet[i] > 0.08) (e.tone[i] -= 0.12), wet[i] < 0.12 && (e.tone[i] += 0.26);
  });
  for (let n = 0; n < 4; n++) {
    const x = r() * 96,
      y = r() * 96,
      w = 14 + r() * 12,
      h = 12 + r() * 10,
      t = (r() - 0.5) * 0.2;
    e.rect(x, y, w | 0, h | 0, (i, dx, dy) => {
      const edge = dx < 1 || dy < 1 || dx > w - 2 || dy > h - 2;
      e.tone[i] = 0.6 + t + fine[i] * 0.12 - (edge ? 0.16 : 0);
      e.pig[i] = 0.7;
      if ((dx === 2 || dy === 2 || dx === (w | 0) - 3 || dy === (h | 0) - 3) && (dx + dy) % 4 < 2) e.tone[i] = 0.84;
    });
  }
  return e.relief(0.05).grime(0.12, 3, 2).level(0.54, 0.12).done(ramps.cloth, ramps.copper);
}
/** 1.5 m. Rope wound tight on a drum, wet: for cranks, bollards and capstans. */
function wetrope() {
  const e = new Easel(72, 72, 1657),
    fine = e.noise(30);
  e.each((i, x, y) => {
    const k = y % 9,
      s = (x + k * 0.9 + Math.floor(y / 9) * 3) % 6;
    e.tone[i] = 0.56 - (k > 6 ? 0.28 : 0) + (k < 3 ? 0.12 : 0) + (s < 1.2 ? -0.16 : 0.04) + fine[i] * 0.16;
    e.z[i] = Math.sin((k / 9) * Math.PI) * 1.6;
  });
  return e.relief(0.06).grime(0.12, 3).level(0.46, 0.14).done(ramps.wool);
}

export const treadles: Sheets = {
  plateiron: [4, plateiron],
  algaetile: [2, algaetile],
  drownedoak: [4, drownedoak],
  quaystone: [4, quaystone],
  treadplate: [2, treadplate],
  oilcanvas: [3, oilcanvas],
  wetrope: [1.5, wetrope],
  weed: [0, weed, true],
};
