/** The Creel: beech, oil, dust and wound thread. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { boards, type Sheets } from './strokes';

const tau = Math.PI * 2;

/** 2 m. Turned beech: U goes round, so grain is short flecks and the chisel has left rings. For bobbins, spindles, balusters. */
function beech() {
  const e = new Easel(80, 80, 503, 0.6),
    { r } = e,
    ring = Array.from({ length: 80 }, () => r() - 0.5),
    fleck = e.noise(16, 44),
    big = e.noise(3, 4),
    hand = e.noise(5);
  e.each((i, _x, y) => {
    e.tone[i] = 0.62 + ring[y] * 0.1 + (ring[(y >> 2) << 2] > 0.3 ? -0.09 : 0) + fleck[i] * 0.15 + big[i] * 0.16;
    e.z[i] = ring[(y >> 1) << 1] * 0.9;
    // Dark where hands have been.
    e.pig[i] = clamp((hand[i] - 0.1) * 2.4) * 0.6;
  });
  for (let n = 0; n < 130; n++) e.rect(r() * 80, r() * 80, 1, 2 + r() * 3, (i) => (e.tone[i] -= 0.13));
  for (let n = 0; n < 9; n++) e.crack(r() * 80, r() * 80, 1.57 + (r() - 0.5) * 0.2, 10 + r() * 18, 0.26);
  return e.relief(0.09).grime(0.13, 3).level(0.58, 0.115).done(ramps.wood, ramps.rust);
}
/** 1 m. Thread wound on something: U goes round. Near-neutral, so a tint makes it any thread there is. */
function wound() {
  const e = new Easel(64, 64, 509),
    { r } = e,
    sheen = e.noise(4, 2),
    slub = e.noise(20, 40),
    big = e.noise(3);
  const rows = Array.from({ length: 32 }, () => (r() - 0.5) * 0.12);
  e.each((i, x, y) => {
    // Threads climb a little as they go round, and one tile's end meets the next one's start two rows up.
    const q = (y + Math.floor((x / 64) * 4)) % 64,
      t = q >> 1;
    e.tone[i] = 0.64 + rows[t] + (q % 2 ? -0.13 : 0.04) + sheen[i] * 0.2 + slub[i] * 0.1 + big[i] * 0.1;
  });
  // The top layer crosses over, going back.
  for (let k = 0; k < 9; k++) {
    const y0 = r() * 64;
    for (let x = 0; x < 64; x++) {
      const i = e.at(x, y0 - x * 1);
      e.tone[i] += 0.16;
      e.tone[e.at(x, y0 - x + 1)] -= 0.13;
    }
  }
  for (let n = 0; n < 5; n++) e.walk(r() * 64, r() * 64, r() * tau, 5 + r() * 6, 0.9, (i) => (e.tone[i] += 0.16));
  return e.grime(0.11, 3).level(0.6, 0.115).done(ramps.cloth);
}
/** 2 m. Planks with ten thousand days scratched into them, four and a stroke. */
function tally() {
  const e = new Easel(96, 96, 521),
    { r } = e,
    dust = e.noise(6);
  boards(e, [16, 15, 17, 16, 16, 16], true, 0.25, 0.24);
  for (let row = 0; row < 8; row++) {
    let x = 3 + r() * 4;
    const y = row * 12 + 2;
    while (x < 88) {
      if (r() < 0.12) {
        x += 5 + r() * 9;
        continue;
      }
      const h = 6 + r() * 2;
      for (let k = 0; k < 4; k++)
        e.rect(x + k * 2 + (r() < 0.2 ? 1 : 0), y + r() * 1.5, 1, h, (i) => ((e.tone[i] = 0.18), (e.z[i] = -1.6)));
      for (let k = 0; k < 9; k++) {
        const i = e.at(x - 1 + k, y + h - 1 - k * 0.7);
        e.tone[i] = 0.16;
        e.tone[e.at(x - 1 + k, y + h - k * 0.7)] += 0.1;
      }
      x += 11 + r() * 2;
    }
  }
  e.each((i) => (e.tone[i] += dust[i] * 0.16));
  return e.relief(0.08).grime(0.11, 3).level(0.54, 0.14).done(ramps.wood);
}
/** 3 m. Floorboards with a year of dust in the joints and a way worn through it down the middle. Boards run up V. */
function dustboard() {
  const e = new Easel(128, 128, 523),
    { r } = e,
    big = e.noise(3),
    drift = e.noise(9, 5),
    fine = e.noise(48);
  boards(e, [21, 22, 21, 21, 22, 21], true, 0.3, 0.3);
  e.each((i, x) => {
    const joint = Math.min(...[0, 21, 43, 64, 85, 107, 128].map((q) => Math.abs(x - q))),
      k = drift[i] + big[i] * 0.8 + fine[i] * 0.3 + (joint < 4 ? 0.22 - joint * 0.05 : 0);
    if (k > 0.14) (e.pig[i] = clamp((k - 0.1) * 4)), (e.tone[i] = Math.max(e.tone[i], 0.6 + fine[i] * 0.14)), (e.z[i] = Math.max(e.z[i], 0.6));
  });
  for (let n = 0; n < 20; n++) e.walk(r() * 128, r() * 128, r() * tau, 6 + r() * 14, 0.6, (i) => (e.tone[i] += 0.1));
  return e.relief(0.09).grime(0.12, 3).level(0.5, 0.12).done(ramps.wood, ramps.sand);
}
/** 3 m. Rack timber: oiled, square-sawn, bored for pegs. Goes with anything upright. */
function rack() {
  const e = new Easel(96, 96, 541),
    { r } = e,
    oil = e.noise(4),
    saw = e.noise(5, 40);
  boards(e, [24, 24, 24, 24], true, 0.4, 0.12);
  e.each((i) => ((e.tone[i] += saw[i] * 0.16), (e.pig[i] = clamp((oil[i] - 0.05) * 3) * 0.75)));
  for (let k = 0; k < 4; k++)
    for (let y = 8; y < 96; y += 24) {
      e.dab(k * 24 + 12, y, 2.4, 0.1, true, -2);
      e.drip(k * 24 + 12, y + 2, 6 + r() * 12, 2, -0.12, 0.5);
    }
  return e.relief(0.09).grime(0.14, 3).level(0.44, 0.115).done(ramps.wood, ramps.rust);
}
/** 4 m. A wall of the ends of bobbins, eight along and six up, every one a different thread. For racks too far off to have real ones. */
function racked() {
  const e = new Easel(192, 192, 547, 0.12),
    { r } = e,
    grain = e.noise(50),
    dust = e.noise(5);
  e.each((i, x, y) => {
    const gx = (x % 24) - 11.5,
      gy = (y % 32) - 13.5,
      q = Math.hypot(gx, gy);
    e.pig[i] = 0;
    if (y % 32 >= 28) {
      e.tone[i] = 0.52 - ((y % 32) - 28) * 0.09 + grain[i] * 0.2;
      e.z[i] = 3;
      return;
    }
    const b = ((y / 32) | 0) * 8 + ((x / 24) | 0),
      gone = [5, 18, 27, 40].includes(b);
    if (q > 10.6 || gone) {
      e.tone[i] = 0.1 + grain[i] * 0.06;
      return;
    }
    if (q > 8.6) e.tone[i] = 0.62 + grain[i] * 0.2 - (gy > 0 ? 0.14 : 0);
    else if (q > 3.2) {
      e.tone[i] = 0.62 - (Math.round(q) % 2) * 0.14 + (gy < 0 ? 0.1 : -0.12) + grain[i] * 0.1;
      e.pig[i] = [0, 1, 2, 3, 0, 2, 1, 0][(b * 5 + ((b / 8) | 0) * 3) % 8] + 0.95;
    } else e.tone[i] = q < 1.6 ? 0.08 : 0.5;
    e.z[i] = q > 8.6 ? 1.4 : 0;
  });
  e.each((i) => (e.tone[i] += dust[i] * 0.14));
  void r;
  return e.relief(0.06).grime(0.1, 3).done(ramps.wood, [ramps.madder, ramps.weld, ramps.cloth, ramps.moss]);
}
/**
 * 4 m. The same racks from the front, with the bobbins standing: two shelves of four, wound with undyed thread, so that the tint of a bay is the
 * colour of what is on it. For the walls of rooms and for everything too far off to have real ones.
 */
function spools() {
  const e = new Easel(192, 192, 571, 0.12),
    { r } = e,
    grain = e.noise(50),
    big = e.noise(4),
    of = Array.from({ length: 8 }, () => ({ tone: (r() - 0.5) * 0.16, full: 0.72 + r() * 0.28, slant: r() < 0.5 ? 1 : -1 }));
  e.each((i, x, y) => {
    const row = (y / 96) | 0,
      b = row * 4 + ((x / 48) | 0),
      gx = (x % 48) - 23.5,
      gy = y % 96,
      s = of[b],
      // The board they stand on, its lit edge and the dark under it.
      board = gy >= 88;
    if (board) {
      e.tone[i] = (gy < 90 ? 0.92 : 0.6 - (gy - 90) * 0.05) + grain[i] * 0.16;
      e.pig[i] = 1;
      e.z[i] = 4;
      return;
    }
    const end = (gy > 13 && gy < 21) || gy > 79,
      half = end ? 21.5 : 6 + 14 * s.full,
      k = Math.abs(gx) / half;
    if (gy <= 13 || k > 1 || b === 6) {
      e.tone[i] = 0.17 + Math.min(1, gy / 60) * 0.12 + grain[i] * 0.05;
      return;
    }
    // Round: lit from the left, dark at both rims.
    const round = 0.2 * (1 - k * k) - 0.17 * Math.max(0, gx / half) - 0.14 * Math.max(0, k - 0.72) * 3;
    if (end) {
      e.tone[i] = 0.62 + round + (gy === 14 || gy === 80 ? 0.16 : 0) + grain[i] * 0.12;
      e.pig[i] = 1;
      e.z[i] = 3;
    } else {
      e.tone[i] = 0.72 + s.tone + round + (((gy + s.slant * gx * 0.16) | 0) % 3 === 0 ? -0.1 : 0) + (gy < 24 ? -0.16 : 0) + grain[i] * 0.06;
      e.z[i] = 2;
    }
  });
  e.each((i) => (e.tone[i] += big[i] * 0.1));
  return e.relief(0.05).grime(0.07, 3).done(ramps.bone, ramps.cloth);
}
/** 1.5 m. Threads side by side going up, nothing between them: the web of the loom before it is one. */
function strung() {
  const e = new Easel(72, 72, 557).clear(),
    { r } = e;
  for (let k = 0; k < 9; k++) {
    if (k === 6) continue;
    const x = k * 8 + 2 + ((r() * 3) | 0),
      w = r() < 0.4 ? 2 : 1,
      tone = 0.6 + (r() - 0.5) * 0.24;
    for (let y = 0; y < 72; y++)
      for (let j = 0; j < w; j++) {
        const i = e.at(x + j, y);
        e.solid[i] = 1;
        e.tone[i] = tone - j * 0.16 + ((y + k * 3) % 5 === 0 ? -0.1 : 0);
      }
  }
  return e.done(ramps.cloth);
}
/** Card, 0.5 by 1.6 m. A feather, quill down. */
function feather() {
  const e = new Easel(28, 80, 563).clear(),
    { r } = e;
  e.each((i, x, y) => {
    const t = y / 80,
      w = t > 0.8 ? 0 : 11 * Math.sin(Math.min(1, t * 1.7 + 0.12) * Math.PI * 0.62),
      dx = x - 13.5 - Math.sin(t * 2) * 2,
      barb = (y + Math.abs(dx) * 1.4) % 9;
    if (Math.abs(dx) < 0.9 && t > 0.03) (e.solid[i] = 1), (e.tone[i] = 0.86);
    else if (Math.abs(dx) < w && barb > 0.8) (e.solid[i] = 1), (e.tone[i] = 0.52 + (barb < 2 ? -0.16 : 0) + (dx > 0 ? 0.08 : -0.04) + (t < 0.3 ? -0.14 : 0));
  });
  void r;
  return e.done(ramps.wool);
}
/** Fitted, 0.8 by 0.5 m: a paper label, tied on, with a number too faded to help. */
function label() {
  const e = new Easel(48, 30, 569, 0.78),
    { r } = e,
    stain = e.noise(6);
  e.each((i, x, y) => {
    e.tone[i] = 0.78 + stain[i] * 0.2 - (x < 1 || y < 1 || x > 46 || y > 28 ? 0.3 : 0);
    if ((x === 3 || x === 44 || y === 3 || y === 26) && x > 2 && x < 45 && y > 2 && y < 27) (e.tone[i] = 0.4), (e.pig[i] = 1);
  });
  for (const [y, h] of [[8, 7], [19, 3]]) for (let x = 8; x < 40; x += h > 5 ? 5 : 3) if (r() > 0.14) for (let k = 0; k < 3; k++) e.walk(x + r() * 2, y + r() * h, r() < 0.5 ? 1.57 : r() * tau, h * 0.7, 0.2, (i) => (e.tone[i] = 0.26));
  e.dab(6, 15, 1.4, 0.1, false);
  return e.grime(0.1, 3).done(ramps.bone, ramps.rust);
}

export const creel: Sheets = {
  beech: [2, beech],
  wound: [1, wound],
  tally: [2, tally],
  dustboard: [3, dustboard],
  rack: [3, rack],
  racked: [4, racked],
  spools: [4, spools],
  strung: [1.5, strung, true],
  feather: [0, feather, true],
  label: [0, label],
};
