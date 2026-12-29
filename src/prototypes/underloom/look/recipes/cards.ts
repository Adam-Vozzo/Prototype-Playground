/** The Card Library: card by the million, seen from the edge, the front, and with the light through it; drawers, desks, wax. */
import { cards as patterns } from '../../world/regions/cards/pattern';
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { type Sheets } from './strokes';

const tau = Math.PI * 2;

/** 2 m. Cards in a stack from the edge. Lines along U; a coloured slip sticks out here and there. */
function cardedge() {
  const e = new Easel(96, 96, 1701),
    { r } = e,
    dirt = e.noise(4, 7),
    fine = e.noise(60, 20);
  let y = 0;
  while (y < 96) {
    const h = r() < 0.7 ? 1 : 2,
      tone = 0.56 + (r() - 0.5) * 0.36,
      from = r() * 96,
      long = r() < 0.4 ? 20 + r() * 40 : 96,
      slip = r() < 0.05;
    for (let k = 0; k < h && y < 96; k++, y++)
      for (let x = 0; x < 96; x++) {
        const i = e.at(x, y),
          in_ = (x - from + 96) % 96 < long;
        e.tone[i] = (in_ ? tone : tone - 0.24) + fine[i] * 0.16;
        e.z[i] = in_ ? 0.8 : 0;
        if (slip && (x - from + 96) % 96 < 9) (e.pig[i] = 1), (e.tone[i] = 0.6);
      }
  }
  e.each((i) => (e.tone[i] += dirt[i] * 0.2));
  return e.relief(0.05).grime(0.1, 3).level(0.56, 0.14).done(ramps.bone, ramps.madder);
}
/** Rows of punched holes on a card, by a rule that never quite repeats. Eight tracks to the metre. */
const punches = (x: number, y: number, pitch: number) => {
  const c = Math.floor(x / pitch),
    k = Math.floor(y / pitch),
    q = Math.hypot((x % pitch) + 0.5 - pitch / 2, (y % pitch) + 0.5 - pitch / 2);
  return { q, on: ((c * 7 + k * 13 + ((c * k) % 5) * 3) % 11) % 3 !== 0 && k % 8 !== 7, edge: k % 8 === 7 };
};
function card(holes: boolean) {
  const e = new Easel(128, 128, 1709),
    { r } = e,
    age = e.noise(4),
    fine = e.noise(50);
  e.each((i, x, y) => {
    const p = punches(x, y, 8);
    e.tone[i] = 0.7 + age[i] * 0.2 + fine[i] * 0.08;
    // Between two cards: the lacing.
    if (y % 64 < 1) (e.tone[i] = 0.24), (e.z[i] = -1);
    if (y % 64 === 1) e.tone[i] += 0.12;
    if (p.on && p.q < 2.6) {
      if (holes) e.solid[i] = 0;
      else (e.tone[i] = 0.12), (e.z[i] = -1.2);
    } else if (p.on && p.q < 3.7) e.tone[i] -= 0.08;
  });
  for (let x = 12; x < 128; x += 52) for (let y = 0; y < 128; y += 64) for (let k = -4; k < 5; k++) e.dab(x + (k % 2), y + k, 0.9, 0.4, true, 2);
  for (let n = 0; n < 5; n++) e.dab(r() * 128, r() * 128, 3 + r() * 4, 0.6, true, 0.01);
  return e.relief(0.05).grime(0.1, 3).level(holes ? 0.66 : 0.62).done(ramps.bone, ramps.wool);
}
/** 2 m. Drawers, four across and six down, each with a brass pull and a card in a holder. One stands open a finger. */
function drawers() {
  const e = new Easel(128, 126, 1721),
    { r } = e,
    grain = e.noise(7, 50),
    fine = e.noise(50),
    odd = Array.from({ length: 24 }, () => r());
  e.each((i, x, y) => {
    const dx = x % 32,
      dy = y % 21,
      n = Math.floor(y / 21) * 4 + Math.floor(x / 32),
      in_ = Math.min(dx, 31 - dx, dy, 20 - dy),
      open = odd[n] > 0.9;
    e.tone[i] = 0.5 + (odd[n] - 0.5) * 0.14 + grain[i] * 0.24 + fine[i] * 0.08;
    e.z[i] = in_ < 1 ? -1.4 : in_ < 3 ? 1.4 : 0.8;
    if (in_ < 1) e.tone[i] = 0.12;
    if (open && dy < 4 && in_ >= 1) (e.tone[i] = 0.08), (e.z[i] = -2);
    // The holder and its card.
    if (dx > 8 && dx < 23 && dy > 4 && dy < 11) {
      const rim = dx === 9 || dx === 22 || dy === 5 || dy === 10;
      e.pig[i] = rim ? 0.95 : 1.95;
      e.tone[i] = rim ? 0.66 : 0.76 + fine[i] * 0.1;
      e.z[i] = rim ? 2 : 1;
      if (!rim && dy === 7 && dx > 10 && dx < 12 + odd[n] * 9) e.tone[i] = 0.3;
    }
    const pull = Math.hypot(dx - 15.5, (dy - 15) * 1.2);
    if (pull < 2.8) (e.pig[i] = 0.95), (e.tone[i] = 0.72 - pull * 0.08), (e.z[i] = 3 - pull);
    else if (pull < 4 && dy > 15) e.tone[i] -= 0.16;
  });
  return e.relief(0.08).grime(0.13, 3).level(0.44, 0.15).done(ramps.wood, [ramps.brass, ramps.bone]);
}
/** 1 m. Sealing wax that ran and set: domes, folds, one pressed seal. */
function wax() {
  const e = new Easel(64, 64, 1723, 0.5),
    { r } = e,
    run = e.noise(9, 3),
    fine = e.noise(30);
  e.each((i) => ((e.tone[i] = 0.5 + run[i] * 0.4 + fine[i] * 0.06), (e.z[i] = run[i] * 5)));
  for (let n = 0; n < 10; n++) {
    const x = r() * 64,
      y = r() * 64,
      l = 8 + r() * 22;
    e.curve((t) => [x, y + l * t], l, (t) => 1.4 + t * 1.6, 0.52, true);
    e.dab(x - 0.8, y + l - 1, 0.7, 0.92, true, 9);
  }
  e.dab(40, 24, 9, 0.46, true, 5);
  for (let a = 0; a < 24; a++) e.dab(40 + Math.cos((a / 24) * tau) * 6, 24 + Math.sin((a / 24) * tau) * 6, 0.8, 0.66, true, 9);
  return e.relief(0.09).level(0.48, 0.15).done(ramps.madder);
}
/** 2 m. A page of the register: ruled, columns of a small hand, corrected in red. */
function register() {
  const e = new Easel(112, 112, 1733),
    { r } = e,
    age = e.noise(4);
  e.each((i, x, y) => {
    e.tone[i] = 0.78 + age[i] * 0.18;
    if (y % 7 === 6) e.tone[i] -= 0.09;
    if (x % 56 === 6) (e.pig[i] = 1), (e.tone[i] = 0.62);
  });
  for (let row = 0; row < 16; row++)
    for (const c of [9, 65]) {
      let x = c;
      const end = c + 26 + r() * 18,
        red = r() < 0.08;
      while (x < end) {
        const l = 2 + r() * 5;
        for (let k = 0; k < l; k++) {
          const i = e.at(x + k, row * 7 + 3 + (r() < 0.4 ? 1 : 0));
          e.tone[i] = red ? 0.5 : 0.28;
          if (red) e.pig[i] = 1;
        }
        x += l + 1.6;
      }
      if (r() < 0.5) for (let k = 0; k < 6; k++) e.tone[e.at(c + 42 + k * (r() < 0.8 ? 1 : 0), row * 7 + 3)] = 0.3;
    }
  return e.grime(0.1, 3).done(ramps.bone, ramps.madder);
}
/** 2 m. Black panelling with a raised field, rubbed brown at elbow height. */
function panelled() {
  const e = new Easel(96, 96, 1741),
    grain = e.noise(50, 5),
    rub = e.noise(3, 2);
  e.each((i, x, y) => {
    const dx = x % 48,
      in_ = Math.min(dx, 47 - dx, y, 95 - y);
    e.z[i] = in_ < 1 ? -1 : in_ < 7 ? 1 : in_ < 9 ? -0.6 : in_ < 13 ? (in_ - 9) * 0.5 : 2;
    e.tone[i] = 0.5 + grain[i] * 0.3 - (in_ < 1 || (in_ >= 7 && in_ < 9) ? 0.24 : 0);
    e.pig[i] = clamp(rub[i] * 2.4 + 0.3);
  });
  return e.relief(0.1).grime(0.12, 3).level(0.44, 0.13).done(ramps.ink, ramps.wood);
}
/** One whole leaf in the moving V of the Index. Each drawer has a
 * track. Feed the bottom of the card into the rollers first. */
function pianola() {
  const e = new Easel(200, 92, 1777),
    fibres = e.noise(75, 26), age = e.noise(6, 3);
  e.each((i, x, y) => {
    const col = Math.floor(x / 25), row = Math.floor((91 - y) / 11.5),
      dx = Math.abs(x - 12 - col * 25), dy = Math.abs(91.5 - y - (row + 0.5) * 11.5);
    e.tone[i] = 0.68 + fibres[i] * 0.07 + age[i] * 0.17;
    if (dx === 12 || y < 2 || y > 89) e.tone[i] -= 0.19;
    if (patterns.index.rows[col][row] === 'x' && dx < 8 && dy < 3.6) {
      e.tone[i] = dy < 2.8 ? 0.03 : 0.37;
      e.z[i] = -2;
    }
  });
  return e.relief(0.06).done(ramps.bone);
}

/** Old cards laid face down, four courses to twelve metres. Pulled nails,
 * plugs and the occasional glimpse of wood run along the punched margins. */
function pasteboard() {
  const size = 432, e = new Easel(size, size, 1748),
    fibres = e.noise(110, 127), wash = e.noise(9, 11), board = e.noise(5, 120);
  const cuts = [0, 103, 232, 324, size], joins = [37, 144, 82, 197];
  e.each((i, x, y) => {
    const row = cuts.findIndex(v => v > y) - 1,
      t = y - cuts[row], high = cuts[row + 1] - cuts[row],
      a = (x + joins[row] + Math.floor(t * (row % 2 ? 0.055 : -0.04))) % size,
      joint = 187 + row * 13, left = a < joint, u = left ? a : a - joint,
      w = left ? joint : size - joint, id = 2 * row + Number(left),
      edge = Math.min(t, u), under = Math.min(high - t, w - u),
      fluff = wash[i] * 0.1 + fibres[i] * 0.12;
    e.tone[i] = 0.63 + 0.065 * Math.sin(id * 7.8) + fluff;
    if (edge < 4) e.tone[i] -= (4 - edge) * 0.072;
    if (under <= 2) e.tone[i] += 0.12;
    // A pair of fine ruled lines and part of an old tally.
    if (t === high - 10 || (u === 16 && id % 3)) e.tone[i] -= 0.085;
    if (t > high - 9 && t < high - 4 && (a + id) % 16 === 0) e.tone[i] -= 0.14;
    const k = Math.floor((t - 5) / 15);
    if (t < 6 || t > high - 12 || u > 15 || (k + id * 2) % 7 === 2) return;
    const d = Math.hypot(u - 8, t - 12 - k * 15) + fibres[i] * 0.4;
    if (d >= 4.6) return;
    e.tone[i] = d > 3.6 ? 0.82 : d > 2.8 ? 0.35 : 0.54 + fluff;
    if (d < 3.2 && (id + k * 3) % 5 < 2) {
      e.pig[i] = 1;
      e.tone[i] = 0.37 + 0.21 * board[i];
    }
  });
  return e.done(ramps.bone, ramps.wood);
}
/** 3 m. Reading-room floor: narrow boards laid herring-bone, waxed, black at the joints. */
function parquet() {
  const e = new Easel(96, 96, 1747),
    a = e.noise(48, 6),
    b = e.noise(6, 48),
    wear = e.noise(3);
  e.each((i, x, y) => {
    const u = (x + y) >> 0,
      v = (x - y + 960) >> 0,
      row = Math.floor(u / 24) % 2,
      s = row ? v % 8 : (v + 4) % 8,
      n = Math.floor((v + row * 4) / 8) * 5 + Math.floor(u / 24) * 3;
    e.tone[i] = 0.54 + ((n % 7) / 7 - 0.5) * 0.18 + (row ? a[i] : b[i]) * 0.2 + clamp(wear[i]) * 0.24;
    if (s === 0 || u % 24 === 0) (e.tone[i] = 0.2), (e.z[i] = -0.8);
  });
  return e.relief(0.07).grime(0.12, 3).level(0.46, 0.12).done(ramps.wood);
}
/** Cutout, 3 m: what falls on a floor under a punched card with a lamp behind it. Lit dots in rows. */
function dotlight() {
  const e = new Easel(128, 128, 1753).clear();
  e.each((i, x, y) => {
    const p = punches(x, y, 8);
    if (p.on && p.q < 2.7) (e.solid[i] = 1), (e.tone[i] = p.q < 1.9 ? 0.98 : 0.84);
  });
  return e.done(ramps.marble);
}
/** 3 m. Shelves of box files and bundles from the front, six to a shelf: for stacks too high to have real ones. */
function shelved() {
  const e = new Easel(120, 120, 1759, 0.1),
    { r } = e,
    fine = e.noise(50);
  for (let s = 0; s < 4; s++) {
    const y0 = s * 30;
    let x = 0;
    while (x < 120) {
      const w = 5 + Math.floor(r() * 9),
        h = 15 + Math.floor(r() * 9),
        kind = r(),
        tone = 0.42 + r() * 0.3,
        gap = r() < 0.1;
      if (!gap)
        e.rect(x, y0 + 26 - h, Math.min(w - 1, 119 - x), h, (i, dx, dy) => {
          e.tone[i] = tone + fine[i] * 0.14 + (dx === 0 ? 0.12 : dx > w - 3 ? -0.14 : 0);
          e.pig[i] = kind < 0.45 ? 0.95 : kind < 0.55 ? 1.9 : 0;
          e.z[i] = 1;
          if (dy > 3 && dy < 9 && dx > 1 && dx < w - 3) (e.pig[i] = 0.95), (e.tone[i] = 0.78 - (dy === 6 ? 0.36 : 0));
          if (kind > 0.8 && (dy === 12 || dy === 13)) e.tone[i] = 0.7;
        });
      x += w;
    }
    e.rect(0, y0 + 26, 120, 4, (i, _x, dy) => ((e.tone[i] = 0.56 - dy * 0.1 + fine[i] * 0.16), (e.z[i] = 2)));
  }
  return e.relief(0.05).grime(0.12, 3).level(0.36, 0.17).done(ramps.wood, [ramps.bone, ramps.madder]);
}

export const cards: Sheets = {
  cardedge: [2, cardedge],
  punched: [3, () => card(false)],
  punchhole: [3, () => card(true), true],
  drawers: [2, drawers],
  wax: [1, wax],
  register: [2, register],
  panelled: [2, panelled],
  pasteboard: [12, pasteboard],
  pianola: [0, pianola],
  parquet: [3, parquet],
  shelved: [3, shelved],
  dotlight: [3, dotlight, true],
};
