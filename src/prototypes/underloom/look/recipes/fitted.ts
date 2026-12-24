/** Whole things painted to fit one face: pass corner UVs 0..1 (m.card does). */
import { Easel } from '../easel';
import { ramps } from '../pigments';

/** Dark opening behind six panes, a stone sill that has wept. About 1.2 by 1.6 m. */
export function window() {
  const e = new Easel(64, 80, 223, 0.6),
    r = e.r,
    dust = e.noise(30),
    murk = e.noise(6);
  const bar = (x: number, y: number, w: number, h: number, tone: number, z: number) => e.rect(x, y, w, h, (i) => ((e.tone[i] = tone + dust[i] * 0.12), (e.z[i] = z), (e.pig[i] = 1)));
  e.each((i) => ((e.tone[i] = 0.56 + dust[i] * 0.14 + murk[i] * 0.1), (e.z[i] = 1)));
  e.rect(6, 5, 52, 62, (i, dx, dy) => {
    // A little of the sky in the upper panes, nothing in the lower ones.
    const pane = ((dx / 17) | 0) + ((dy / 21) | 0) * 3,
      lit = pane === 0 || pane === 4 ? 0.12 : 0;
    e.tone[i] = 0.1 + lit * (dx + dy < 30 + pane * 9 ? 1 : 0.3) + murk[i] * 0.06;
    e.z[i] = -1;
    e.pig[i] = 0;
  });
  for (const x of [6, 22, 39, 55]) bar(x, 5, 3, 62, 0.42, 0.7);
  for (const y of [5, 24, 45, 64]) bar(6, y, 52, 3, 0.45, 0.8);
  e.rect(1, 68, 62, 6, (i, _x, dy) => ((e.tone[i] = dy < 1 ? 0.84 : 0.66), (e.z[i] = dy < 5 ? 1.8 : 0.4)));
  e.relief(0.11, 0.12);
  for (let n = 0; n < 7; n++) e.drip(4 + r() * 56, 74, 3 + r() * 4, 2 + r() * 2, -0.12);
  return e.grime(0.08, 3).done(ramps.stone, ramps.wood);
}
/** Ledged boards, two straps, a ring. About 1.3 by 2.6 m. */
export function door() {
  const e = new Easel(64, 128, 227, 0.5),
    r = e.r,
    grain = e.noise(40, 8),
    pit = e.noise(20, 20);
  e.each((i, x, y) => {
    const s = (x - 5) % 9,
      jamb = x < 5 || x > 58 || y < 5;
    e.tone[i] = jamb ? 0.5 + grain[i] * 0.16 : 0.44 + ((((x - 5) / 9) | 0) % 2 ? 0.05 : -0.03) + grain[i] * 0.22;
    e.z[i] = jamb ? 1.4 : 0.5;
    if (!jamb && s === 0) (e.tone[i] = 0.16), (e.z[i] = -0.4);
    if (x === 5 || x === 58 || y === 5) (e.tone[i] = 0.12), (e.z[i] = -0.8);
    if (!jamb && y > 104) e.tone[i] -= ((y - 104) / 24) * 0.16;
  });
  for (const y of [24, 92])
    e.rect(6, y, 46, 7, (i, dx, dy) => {
      if (dx > 40 && Math.abs(dy - 3) > 46 - dx) return;
      e.tone[i] = 0.3 + pit[i] * 0.16;
      e.z[i] = 1.3;
      e.pig[i] = pit[i] > 0.1 ? 1 : 0.5;
      if (dx % 11 === 4 && dy === 3) e.tone[i] = 0.7;
    });
  e.curve((t) => [48 + Math.cos(t * 6.3) * 4, 64 + Math.sin(t * 6.3) * 4], 25, () => 1.1, 0.5);
  e.dab(48, 59, 2, 0.62);
  e.relief(0.1, 0.1);
  for (let n = 0; n < 5; n++) e.drip(8 + r() * 44, r() < 0.5 ? 31 : 99, 8 + r() * 14, 2, -0.09, 0.7);
  return e.grime(0.1, 3, 2).done(ramps.wood, ramps.metal);
}
/** One side of a packing case, with somebody's mark. */
export function crate() {
  const e = new Easel(64, 64, 229, 0.56),
    long = e.noise(8, 44),
    tall = e.noise(44, 8);
  e.each((i, _x, y) => {
    const s = y % 11;
    e.tone[i] = 0.54 + (((y / 11) | 0) % 2 ? 0.06 : -0.03) + long[i] * 0.24;
    e.z[i] = 0.3;
    if (s === 0) (e.tone[i] = 0.18), (e.z[i] = -0.4);
  });
  const batten = (i: number, k: number, wide: number, up: boolean) => {
    e.tone[i] = 0.62 + (up ? tall[i] : long[i]) * 0.24 - (k === wide - 1 ? 0.16 : 0);
    e.z[i] = 1.3;
  };
  e.each((i, x, y) => {
    const s = (x + y - 63) * 0.7 + 4;
    if (s >= 0 && s < 8) batten(i, s | 0, 8, true);
  });
  for (const x of [0, 56]) e.rect(x, 0, 8, 64, (i, dx) => batten(i, dx, 8, true));
  for (const y of [0, 56]) e.rect(0, y, 64, 8, (i, _dx, dy) => batten(i, dy, 8, false));
  // The mark: a reel, stencilled.
  for (const [x, y, w, h] of [
    [17, 13, 12, 2],
    [17, 25, 12, 2],
    [20, 16, 6, 8],
  ])
    e.rect(x, y, w, h, (i, dx, dy) => {
      if (h > 2 && (dx + dy) % 3 === 0) return;
      e.tone[i] = 0.24;
    });
  e.relief(0.1, 0.13);
  for (const x of [3, 59]) for (const y of [3, 31, 59]) (e.tone[e.at(x, y)] = 0.86), (e.tone[e.at(x, y + 1)] = 0.2);
  return e.grime(0.13, 3).done(ramps.wood);
}
/** Knotted runner: eyelets and reeds inside a border of bells. Two parts wide to three long. */
export function carpet() {
  const e = new Easel(96, 144, 233, 0.4),
    pile = e.noise(48),
    wear = e.noise(4),
    r = e.r;
  const put = (x: number, y: number, t: number, dye = 0) => {
    // Everything is woven in mirror image, both ways.
    for (const [a, b] of [
      [x, y],
      [95 - x, y],
      [x, 143 - y],
      [95 - x, 143 - y],
    ]) {
      const i = e.at(a, b);
      e.tone[i] = t;
      e.pig[i] = dye;
    }
  };
  for (let y = 0; y < 72; y++)
    for (let x = 0; x < 48; x++) {
      const d = Math.min(x, y),
        s = x < y ? y : x;
      if (d < 2) put(x, y, 0.7);
      else if (d < 4) put(x, y, 0.22);
      else if (d < 15) {
        // Bells, one every twelve knots.
        const p = Math.abs((s % 12) - 6),
          q = d - 4,
          bell = q > 1 && q < 8 && p < 1.2 + (q > 3 ? 1 : 0) + (q > 6 ? 1.6 : 0),
          clap = q === 8 && p < 1;
        put(x, y, bell || clap ? 0.72 : 0.34, bell || clap ? 0 : 1);
      } else if (d < 16 || d === 18) put(x, y, 0.66);
      else if (d < 18) put(x, y, s % 4 < 2 ? 0.22 : 0.5);
      else {
        // Field: a lattice of eyes.
        const u = (((x + y) % 18) + 18) % 18,
          v = (((x - y) % 18) + 18) % 18,
          m = Math.max(Math.abs(u - 9), Math.abs(v - 9));
        put(x, y, m > 8 ? 0.62 : m > 4 && m < 6.5 ? 0.46 : m < 2 ? 0.76 : 0.26, m < 6.5 && m > 4 ? 1 : 0);
      }
    }
  // Medallion.
  for (let y = 30; y < 72; y++)
    for (let x = 18; x < 48; x++) {
      const d = Math.abs(47.5 - x) * 1.5 + Math.abs(71.5 - y);
      if (d < 38) put(x, y, d > 35 ? 0.72 : d > 32 ? 0.2 : d > 24 ? (Math.floor(x / 2 + y / 2) % 2 ? 0.5 : 0.36) : d > 21 ? 0.7 : d > 9 ? 0.24 : d > 6 ? 0.76 : 0.4, d <= 32 && d > 24 ? 1 : d < 6 ? 1 : 0);
    }
  e.each((i, _x, y) => {
    // Threadbare along the middle, and one row in two catches the light.
    const thin = wear[i] > 0.24 ? 0.5 : 0;
    e.tone[i] += (0.52 - e.tone[i]) * thin + pile[i] * 0.13 + (y % 2 ? 0.02 : -0.02);
    if (r() < 0.02) e.tone[i] -= 0.14;
  });
  return e.grime(0.08, 3).done(ramps.cloth, ramps.rust);
}
