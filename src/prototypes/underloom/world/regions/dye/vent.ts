/**
 * Vent Foot: the bottom of a chimney that breathes in snow. It comes down the middle of the room in one white shaft, out of a hole in the roof, and never
 * lands, as what comes up through the grate to meet it is red and warm; where the two meet the air is rose. Round that, stone as pale as frost, and the
 * stair to the loft, three flights along the walls beside open arches.
 *
 * 32 x 28 x 32. The grate is the middle 8 metres; galleries at 7, 15 and 22.
 */
import type { Shape } from '../../types';
import { bay, blind, colonnade, pale, paving, pilaster, seats, stone } from './bones';
import { along, b, d, deco, flight, portal, rail, shade, shelf, tap, tau, tube, turned, type Coat, type Mason, type P } from './cellar';
import { arcade, blend, flat, relief, shapes, steam, type Tone } from './steam';
import { arches } from './top';
import { chamber, lower, tray } from '../waste';
import { ventfootWork } from './work';

const NECK = 5.2;
/** Frost high up, and rose from the middle of the floor, on whatever it reaches. */
const tone: Tone = (x, y, z) => {
  const up = Math.min(1, Math.max(0, y / 22)),
    // White behind the shaft, and slate blue off in the corners.
    side = Math.min(1, Math.min(Math.abs(x), Math.abs(z)) / 14),
    base = blend(blend(0xa9b4b8, 0xe6ebea, Math.min(1, up * 1.5)), 0x7f939e, side * side * 0.75),
    mid = 1 - Math.min(1, Math.min(Math.abs(x), Math.abs(z)) / 15.4),
    rose = Math.exp(-((y / 8.5) ** 2)) * (0.35 + 0.65 * mid * mid);
  const c = blend(blend(base, 0x9aa8b0, Math.max(0, up - 0.75) * 2), 0xf0806c, rose * 0.85);
  // In the shadow of the first landing.
  return z < -15 && x < -2.6 && y < 7.3 ? blend(c, 0x4c545c, 0.5) : c;
};
// The same joints on the feed pipe and the rim of its vat. The smaller
// two feeds come through the east wall, under the run of tin already passed.
const copper: Coat = { tex: 'stainedcopper', tint: 0xc38767, glow: 0.29, cell: 3, solid: 'metal' };
const hoop = deco({ tex: 'iron', tint: 0x694655, glow: 0.22, cell: 99 });
const brass = deco({ tex: 'brass', tint: 0xffcb85, glow: 0.54, cell: 99, double: true });

function feed(m: Mason, x: number, h: number, z: number, dye: number) {
  const reach = Math.sign(x), elbow = h + 12;
  const turn = Array.from({ length: 8 }, (_, i): P => {
    const a = i * tau / 28;
    return [x + reach * 2.7 * (1 - Math.cos(a)), elbow + 2.7 * Math.sin(a), z];
  });
  tube(m, [[x, h + 2.3, z], ...turn, [reach * 15.6, elbow + 2.7, z]], 0.76, copper, { n: 16 });
  for (const u of [13.4, 14.15]) m.bar([reach * u, elbow + 2.7, z], [reach * (u + 0.42), elbow + 2.7, z], 1.27, hoop, 16);
  for (const y of [h + 3.1, elbow - 0.8]) {
    turned(m, x, y, z, [[0, 0.74], [0, 1.08], [0.47, 1.08], [0.47, 0.74]], 20, hoop, { caps: false });
    turned(m, x, y + 0.16, z, [[0, 1.1], [0.12, 1.1]], 20, brass, { caps: false });
  }
  turned(m, x, h + 2.12, z, [[0, 1.16], [0.16, 1.16], [0.63, 0.74]], 20, brass);
  // Narrow at the middle, flaring and turning to froth as it strikes.
  turned(m, x, h, z, [[-0.66, 1.07], [-0.19, 0.58], [0.66, 0.43], [2.17, 0.65]], 18, flat(dye), { caps: false });
  const froth = flat(blend(dye, 0xfff8ce, 0.66));
  for (let i = 0; i < 16; i++) {
    const a = tau * i / 16, r = 1.07 + 0.25 * Math.cos(i * 4.33);
    const size = 0.22 + 0.17 * Math.sin(i * 1.18);
    turned(m, x + r * Math.cos(a), h - 0.47, z + r * Math.sin(a),
      [[-0.25, size], [size * 0.44, size * 0.94], [size, 0.06]], 7, froth, { caps: 'top' });
  }
}

export const ventfoot: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  chamber(m, r, [0, 0, 39], [32, 28, 32], hall);
  tray(m, r, lower);
  const brick: Coat = { ...stone, tint: 0x6b4853, cell: 5, glow: 0.31 };
  r.wall('n', brick);
  for (const s of [-1, 1]) {
    m.box(s * 15.7, 0, -16, 0.6, 72, 78, brick, 'nsbt' + (s === 1 ? 'e' : 'w'));
    for (let z = -51; z < 23; z += 10) {
      m.box(s * 14.7, 0, z, 1.5, 72, 1.7, { ...brick, tint: 0x563441 }, 'tb');
      // Steam-lit galleries behind the feeds, stepping down to the floor
      // of the chimney. The upper vault is just visible through the joint.
      if (z < 19) m.at(s * 15.36, 0, z + 5, -s * Math.PI / 2, () => {
        const y = 51 - (z + 51) * 0.75;
        const lit = blend(0xffd992, 0xf4956d, (z + 51) / 68);
        m.quad([-4.15, y, 0.034], [4.15, y, 0.034], [4.15, y + 14.7, 0.034], [-4.15, y + 14.7, 0.034],
          flat(lit, 0.84), undefined, { tint: [0xaf6663, 0xaf6663, lit, lit] });
        for (const u of [-2.9, 0, 2.9]) {
          m.arch(u, y, 0.26, 2.9, 14.7, 2.04, u ? 11.2 : 13.6, 0.42, deco({ ...brick, tint: 0x74535a }));
          m.box(u, y, 0.09, 0.12, 13.74, 0.22, hoop, 'nb');
        }
        for (const high of [0.09, 4.6, 8.8]) m.box(0, y + high, 0.15, 8.46, 0.17, 0.13, hoop);
      });
      for (let y = 5; y < 72; y += 15) {
        const lintel = { ...pale, tint: 0x97746f, cell: 3 };
        m.box(s * 14, y, z, 1, 1.1, 2, lintel);
        if (z < 19) m.box(s * 14.9, y + 0.42, z + 5, 1.12, 0.52, 8.1, lintel, 'ns');
      }
    }
  }
  m.box(0, -0.5, -16, 32, 0.5, 78, brick, 'nsewb');
  m.box(0, 71.7, -16, 32, 0.3, 78, brick, 'nsewt');
  m.box(0, 4.6, 22.7, 32, 67.4, 0.6, brick, 'sewt');
  for (const [l, h] of [[-16, -11.9], [-6.1, 16]]) m.box((l + h) / 2, 0, 22.7, h - l, 4.6, 0.6, brick, 'sewtb');
  // The warm air leaks back through the last arch. Its crown is also
  // the sill of the galleries that come down the wall beside it.
  m.arch(-9, 0, 21.95, 8.6, 6.8, 5.92, 4.68, 1.12, { ...pale, tint: 0xc58c7e }, 14);
  for (const x of [-12.56, -5.44]) {
    m.box(x, 0, 21.3, 0.8, 6.76, 0.56, { ...hoop, solid: 'metal' }, 'b');
    for (const y of [0.34, 5.64]) m.box(x, y, 21.23, 1, 0.36, 0.72, brass);
    m.box(x, 1.64, 20.96, 0.4, 2.72, 0.24, flat(0xffdeb2, 1.32));
    r.halo(x, 3, 20.6, 0xffb17a, 5, 0.62);
  }
  m.lamp(-9, 3.6, 19.6, 0xffbc86, 14, 6);
  for (let i = 1; i <= 9; i++) {
    const q = lower.getPointAt(i / 10), y = q.y + 144, z = q.z + 49;
    // Ties sit under the dish, turned to follow the bends.
    const v = lower.getTangentAt(i / 10).setY(0).normalize(), x = q.x - 142;
    const pin = (s: number, h: number): P => [x + s * v.z, h, z - s * v.x];
    if (y > 1) {
      m.bar(pin(-2.5, y - 0.42), pin(2.5, y - 0.42), 0.16, { ...pale, solid: false, cell: 4 }, 6);
      for (const s of [-2.4, 2.4]) m.bar(pin(s, -0.12), pin(s, y - 0.42), 0.18, { ...stone, solid: false, cell: 4 }, 6);
    }
    m.lamp(q.x - 142, y + 4, z, i < 4 ? 0xffb664 : 0xff5769, 18, 3);
  }
  // Three samples, each fed by a long copper pipe. The same three colours
  // flash by on the white paper as it takes the last turn.
  for (const [x, z, h, dye] of [[-8, -26, 34, 0xffbe4b], [7.5, -4, 21, 0x42bddc], [2.4, 12, 9, 0xff4e6a]]) {
    turned(m, x, 0, z, [[-0.1, 4.7], [h - 2, 5.4], [h, 5.4], [h, 4.9], [h - 0.6, 4.9]], 32, copper, { caps: false });
    for (let y = h - 2.15; y > 0; y -= 5.8) {
      const R = 4.7 + 0.7 * (y + 0.1) / (h - 1.9);
      turned(m, x, y, z, [[-0.31, R - 0.06], [-0.28, R + 0.17], [0.28, R + 0.17], [0.32, R - 0.04]], 32, hoop, { caps: false });
      turned(m, x, y, z, [[-0.07, R + 0.19], [0.07, R + 0.19]], 32, brass, { caps: false });
    }
    turned(m, x, h, z, [[-0.55, 5.4], [-0.47, 5.67], [-0.1, 5.67], [0.08, 5.53], [0.08, 4.95], [-0.04, 4.83], [-0.26, 4.83], [-0.27, 4.94]], 32, brass, { caps: false });
    for (let i = 0; i < 16; i++) {
      const a = (i + 0.25) * tau / 16;
      m.at(x, h, z, a, () => {
        m.box(0, -2.44, 5.49, 0.36, 2.48, 0.46, hoop);
        m.box(0, 0.02, 5.21, 0.36, 0.17, 0.86, hoop);
        m.bar([0, 0.17, 5.13], [0, 0.3, 5.13], 0.12, brass, 6);
      });
    }
    // The liquid dips towards the pipe, with a lip of bubbles round the foot of it.
    const surface = (i: number, rad: number, y: number): P => {
      const a = i * tau / 32, radius = rad + Math.sin(3 * a) * Math.min(rad * 0.5, 0.09 * (4.9 - rad));
      return [x + radius * Math.sin(a), h + y, z + radius * Math.cos(a)];
    };
    for (let i = 0; i < 32; i++) {
      const pool = (a: number, y: number, b: number, low: number, tint: number) =>
        m.quad(surface(i, a, y), surface(i + 1, a, y), surface(i + 1, b, low), surface(i, b, low), flat(tint, 0.85));
      pool(4.9, -0.36, 4.4, -0.38, blend(dye, 0x462535, 0.35));
      pool(4.4, -0.38, 1.56, -0.53, dye);
      pool(1.56, -0.53, 1.38, -0.44, blend(dye, 0xfff6b5, 0.46));
      pool(1.38, -0.44, 0.15, -0.72, blend(dye, 0x462535, 0.26));
    }
    feed(m, x, h, z, dye);
    r.halo(x, h + 0.1, z, dye, 10, 0.55);
    m.lamp(x, h + 1.5, z, dye, 18, 4);
  }
  r.mist(0, 0, -16, 32, 72, 78, 0xae4350, 0.009);
  r.mark('spawn.ca-waste', -9, 0.08, 30, 0);
};

const hall: Shape = (m, r) => {
  const wall: Coat = { ...stone, tint: 0xc4c8c2, cell: 3 };
  const cobbles: Coat = { tex: 'wetcobble', tint: 0xa9b0ae, solid: 'stone', foot: 0, cell: 3.4 };
  r.floor(cobbles);
  for (const s of ['n', 's', 'e'] as const) r.wall(s, { ...wall, cell: 9 }, { reveal: paving });
  arches(m, r, 'w', 15.4, 16.6, 28, [{ at: -9, w: 6, h: 8 }, { at: 0, w: 6, h: 8 }, { at: 9, w: 6, h: 8 }], { ...wall, cell: 4 }, 7);
  // Brick as far as one can touch it, then what the breath has made of it.
  const near: Coat = { ...stone, solid: false, foot: 0, cell: 99 };
  for (const [s, top] of [['n', 25.4], ['s', 25.4], ['e', 25.4], ['w', 15.4]] as const) {
    steam(m, r, s, tone, { y0: 0.02, y1: 4.2, w: 3.9, h: 2.1, on: near, glow: 0.42, smooth: true });
    steam(m, r, s, tone, { y0: 4.2, y1: top, w: 3.9, h: 2 });
    along(m, r, s, () => {
      const ledge = (a: number, b: number, depth = 1) => m.box((a + b) / 2, 4, depth / 2, b - a, 0.24, depth, deco({ ...pale, cell: 4 }), 'new');
      if (s === 'n') ledge(-5, 15.4, 0.2);
      else if (s === 's') {
        ledge(-15.4, 2.65);
        ledge(8.75, 15.4);
      } else ledge(-14.4, 14.4);
    });
  }
  const dim = (side: 'n' | 's' | 'e' | 'w', k: number) => (u: number, y: number) => {
      const [x, z] = side === 'n' ? [u, -15.4] : side === 's' ? [-u, 15.4] : side === 'e' ? [15.4, u] : [-15.4, -u];
      return blend(tone(x, y, z), 0x5a6a72, k);
    },
    far = { n: shapes(m, r, 'n'), s: shapes(m, r, 's'), e: shapes(m, r, 'e'), w: shapes(m, r, 'w') };
  // What one sees through it all: the works going on, bay behind bay.
  far.e.band(arcade([-14, -8.6, -3.2, 2.2, 7.6, 13], 0.9, 4.2, 12, 16.4), dim('e', 0.16), 5);
  far.n.band(arcade([-10, 0, 10], 1, 11.2, 14.8, 20), dim('n', 0.14), 6);
  far.s.band(arcade([-9.4, 0.1, 9.6], 0.9, 4.2, 8, 11.4), dim('s', 0.16), 5);
  far.w.band(arcade([-11.2, -4.8], 0.7, 4.2, 7, 10), dim('w', 0.14), 5);
  // And the row one could walk up to, which is as thick as a wall. It stands on the ledge over the brick, and in the north on one of its own.
  relief(m, r, 'e', arcade([-14.6, -5, 4.6, 14.2], 1.7, 4.24, 13.4, 21), 0.95, dim('e', 0.3));
  relief(m, r, 'n', arcade([-14.7, -5, 5, 14.7], 1.5, 11.2, 15.4, 22.4), 0.8, dim('n', 0.24));
  relief(m, r, 's', arcade([-14.7, -4.6, 4.8, 14.7], 1.4, 4.24, 9.4, 14), 0.95, dim('s', 0.28));
  // The windows bear on the same arcade as the gallery. Two piers under
  // the corbels, the rest behind the flight where the steam used to cut it off.
  along(m, r, 'w', () => {
    const at = [-14.6, -9.9, -5.3, -0.7, 4.5, 9.6, 14.6],
      brick: Coat = { ...stone, solid: false, tint: 0x98a4a8, glow: 0.4, cell: 99 };
    for (let i = 1; i < at.length; i++) {
      const [a, e] = [at[i - 1], at[i]];
      m.arch((a + e) / 2, 4.24, 0.16, e - a, 10.78, e - a - 1.34, 9.28, 0.44, brick);
    }
    m.box(0, 15.02, 0.2, 30.8, 0.38, 0.62, { ...pale, solid: false, cell: 4 }, 'nt');
  });
  // Its ledge comes out of the wall in two courses, and is as much steam as what stands on it.
  relief(m, r, 'n', [[-15.4, 10.72, 11.2], [15.4, 10.72, 11.2]], 1, dim('n', 0.12));
  relief(m, r, 'n', [[-15.4, 10.2, 10.72], [15.4, 10.2, 10.72]], 0.5, dim('n', 0.3));

  // The flue closes over you like a bottle: eight ribs lean in from the walls to a ring, and in the ring is the white hole.
  const n = 16,
    out = (a: number, y: number): P => {
      const s = 15.4 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
      return [Math.sin(a) * s, y, Math.cos(a) * s];
    },
    ring = (a: number, R: number, y: number): P => [Math.sin(a) * R, y, Math.cos(a) * R],
    step = (a: number, t: number): P => {
      const [o, i] = [out(a, 24.9), ring(a, NECK, 27)],
        k = Math.sin((t * Math.PI) / 2);
      return [o[0] + (i[0] - o[0]) * t, 24.9 + 2.1 * k, o[2] + (i[2] - o[2]) * t];
    };
  for (let i = 0; i < n; i++) {
    const [a, e] = [(i / n) * tau + tau / 8, ((i + 1) / n) * tau + tau / 8];
    for (let j = 0; j < 3; j++) m.quad(step(a, j / 3), step(a, (j + 1) / 3), step(e, (j + 1) / 3), step(e, j / 3), { tex: 'plaster', tint: shade(blend(0xa9b2b6, 0xf2f4f2, (j + 0.6) / 3), 0.96 + (i % 2) * 0.04), solid: 'stone', cell: 3, foot: 0, glow: 0.25 + j * 0.2 });
    m.quad(ring(a, NECK, 27), ring(a, NECK, 27.36), ring(e, NECK, 27.36), ring(e, NECK, 27), { ...flat(0xf4f6f8, 1) });
    // The ring itself, standing down out of the vault.
    for (const [R0, y0, R1, y1] of [[NECK, 27, NECK, 26.3], [NECK, 26.3, NECK + 0.7, 26.3], [NECK + 0.7, 26.3, NECK + 0.7, 27]]) m.quad(ring(a, R0, y0), ring(e, R0, y0), ring(e, R1, y1), ring(a, R1, y1), { ...pale, solid: false, double: true, glow: 0.3, cell: 99 });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau + tau / 16,
      side: P = [Math.cos(a) * 0.32, 0, -Math.sin(a) * 0.32],
      go = (t: number, s: number, dn: number): P => {
        const p = step(a, t);
        return [p[0] + side[0] * s, p[1] - dn, p[2] + side[2] * s];
      },
      k: Coat = { ...stone, tint: 0xa3aaaa, solid: false, double: true, cell: 99, foot: 0, glow: 0.3 };
    for (let j = 0; j < 3; j++) {
      const [t, u] = [j / 3, (j + 1) / 3];
      m.quad(go(t, -1, 0.5), go(t, 1, 0.5), go(u, 1, 0.5), go(u, -1, 0.5), k);
      for (const s of [-1, 1]) m.quad(go(t, s, 0), go(u, s, 0), go(u, s, 0.5), go(t, s, 0.5), k);
    }
  }
  m.poly(Array.from({ length: n }, (_, i) => ring(-(i / n) * tau, NECK, 27.36)), flat(0xffffff, 1));

  // Under it the grate the warm comes up through, in a kerb of its own, and the ring the lint leaves, which never lands inside it.
  d.floorGrate(m, r, 0, 0, 0, 8, 8, { power: 2.4 });
  m.quad([-3.98, 0.03, 3.98], [3.98, 0.03, 3.98], [3.98, 0.03, -3.98], [-3.98, 0.03, -3.98], flat(0xff5232, 1));
  for (let i = -3; i <= 3; i++) m.box(i, 0.03, 0, 0.14, 0.09, 8, { ...flat(0x6a2a26, 0.4) }, 'nsb');
  for (const z of [-2, 0, 2]) m.box(0, 0.03, z, 8, 0.07, 0.2, { ...flat(0x6a2a26, 0.4) }, 'ewb');
  for (const [x, z, w, e] of [[0, -4.35, 9.4, 0.7], [0, 4.35, 9.4, 0.7], [-4.35, 0, 0.7, 8], [4.35, 0, 0.7, 8]] as const) m.box(x, 0, z, w, 0.16, e, { ...pale, tint: 0xd8c8c2, cell: 2 }, 'b');
  // Meltwater darkens the toe of the drift. The updraft leaves scallops
  // in the inner edge, and the snow nearest the grate takes the light.
  const bank = [[0.008, 11.2, 0x866878], [0.08, 11.16, 0xb68b90], [0.14, 10.99, 0xe2bfb9],
    [0.26, 10.1, 0xf5dfde], [0.32, 9.35, 0xffede6], [0.33, 8.8, 0xffe5da], [0.29, 8.35, 0xffd4c6],
    [0.08, 7.28, 0xec968e], [0.012, 7.1, 0xb95b60]];
  const drift = (i: number, j: number): P => {
    const a = i * tau / 96, [h, r] = bank[j];
    const fold = 0.21 * Math.cos(a * 5) + 0.17 * Math.sin(9 * a - j * 0.28) + 0.08 * Math.sin(a * 17);
    return ring(a, r + fold, h * (1.05 + 0.74 * fold));
  };
  for (let i = 0; i < 96; i++) for (let j = 1; j < bank.length; j++) {
    const [a, e] = [bank[j - 1][2], bank[j][2]];
    m.quad(drift(i, j - 1), drift(i + 1, j - 1), drift(i + 1, j), drift(i, j),
      { tex: 'lint', solid: 'cloth', cell: 2, glow: 0.19 }, undefined, { tint: [a, a, e, e] });
  }
  m.zone('updraft', 0, 0.3, 0, 7.5, 23, 7.5, { force: 40 });

  /* Round the wall and up: three flights, and the arches on the way. */
  const o = { coat: { ...stone, cell: 4 }, top: { ...pale, cell: 4 } };
  flight(m, [11, 0, -13.8], [-2.6, 7, -13.8], 3.1, { ...o, foot: 0, rail: 'l' });
  shelf(m, [-2.6, 7, -13.8], [-15.4, 7, -13.8], 3.1, { ...o, rail: '' });
  // A single span carries the stair over the chute. Nothing hangs
  // from the centre of the landing, where the camera comes through.
  m.arch(-9, 0, -13.91, 8.12, 6.3, 5.85, 4.68, 2.94, { ...stone, cell: 1.4 }, 14);
  for (const x of [-12.5, -5.5]) {
    pilaster(m, x, -12.47, 0, { y0: 0, y1: 6.3, w: 0.92, tone });
    m.box(x, 0, -12.33, 1.17, 0.54, 0.62, pale, 'b');
    m.box(x, 5.54, -12.33, 1.28, 0.76, 0.76, deco(pale), 't');
    m.box(x, 2.66, -12.12, 0.4, 0.91, 0.39, flat(0xffd39c, 1.24));
    for (const y of [2.55, 3.56]) m.box(x, y, -12.12, 0.67, 0.16, 0.57, hoop);
    r.halo(x, 3.13, -11.84, 0xffb967, 3.4, 0.53);
    m.lamp(x, 3.13, -11.68, 0xffc590, 8, 2.45);
  }
  // A folded bullnose takes the weight of the tin right down to the setts.
  m.box(-9, 0, -9.08, 3.04, 0.041, 0.8, hoop, 'b');
  m.bar([-10.53, 0.004, -9], [-7.47, 0.004, -9], 0.061, brass, 10);
  for (const s of [-1, 1]) {
    const x = -9 + s * 1.77;
    m.box(x, 0, -9.73, 0.33, 0.28, 1.6, hoop, 'b');
    m.bar([x, 0.26, -9.02], [x, 0.36, -9.02], 0.16, brass, 8);
  }
  flight(m, [-13.8, 7, -12.2], [-13.8, 15, 3], 3.1, { ...o, rail: 'l' });
  shelf(m, [-13.8, 15, 3], [-13.8, 15, 12.2], 3.1, { ...o, hold: 'r', rail: 'l' });
  shelf(m, [-15.4, 15, 13.8], [-7, 15, 13.8], 3.1, { ...o, rail: '' });
  // One bracket for this one, over the middle of its arch, and so the arch has a post there.
  b.corbel(m, -9.7, 14.3, 15.4, 2.48, 1.1, { ...stone, cell: 99 }, { yaw: Math.PI });
  pilaster(m, -9.7, 15.4, Math.PI, { y0: 4.24, y1: 11.18, w: 0.9, deep: 0.8, tone });
  flight(m, [-7, 15, 13.8], [6.6, 22, 13.8], 3.1, { ...o, rail: 'l' });
  shelf(m, [6.6, 22, 13.8], [15.4, 22, 13.8], 3.1, { ...o, hold: 'r', rail: 'l' });
  // The last landing stands on the back row of arches.
  seats(m, [6.6, 22, 13.8], [15.4, 22, 13.8], 3.1, 'r', 14, tone);
  // Two edges nobody had thought of: where a landing goes past the flight that leaves it.
  rail(m, [-2.7, 7, -12.35], [-12.15, 7, -12.35]);
  rail(m, [-12.15, 15, 12.35], [-7.1, 15, 12.35]);
  colonnade(m, r, 'n', { at: [-15, -10.8, -6.6, -2.4, 1.8, 6], base: (x) => Math.min(7, Math.max(0, ((11 - x) / 13.6) * 7)), tone, far: far.n });
  colonnade(m, r, 's', { at: [-15, -10.7, -6.4, -2.1, 2.2, 6.5], base: (u) => Math.min(22, Math.max(15, 22 - ((u + 6.6) / 13.6) * 7)), tone, far: far.s, high: 2.75 });
  bay(m, r, 'dy-2', tone, { to: [6.6, 15.4], ends: 'l' });
  // Under the first flight they keep the rakes: three blind arches, the last one low.
  along(m, r, 'n', () => blind(m, [[-0.6, 1.5, 3.6], [3.4, 1.3, 1.9], [6.9, 0.8, 1]], 3.16));

  /* Light: white from above, red from below, and nothing from the sides. */
  m.lamp(0, 24, 0, 0xf0f2fa, 34, 3.4);
  m.lamp(0, 14, 0, 0xf2e6e6, 28, 1.6);
  m.lamp(0, 2.2, 0, 0xff6a48, 12, 1.7);
  m.lamp(-5.7, 2.6, 13.2, 0xffda77, 15, 7);
  for (const x of [-7.3, -4.1]) {
    m.box(x, 0, 15.03, 0.27, 4, 0.26, flat(0xffd376, 1));
    r.halo(x, 2.7, 14.7, 0xffce5e, 3, 0.6);
  }
  m.lamp(0, 6.5, 0, 0xff9a86, 22, 1.6);
  r.halo(0, 1, 0, 0xff7a5c, 9, 0.35, 0.08);
  r.mist(0, 0.2, 0, 11, 9, 11, 0xff8a74, 0.055);
  r.mist(0, 7, 0, 10, 20, 10, 0xf6eef0, 0.045);
  // A head of stone over the warm shutter. The ledge butts into the two piers.
  m.arch(-5.7, 0, 14.86, 6.2, 5.75, 4.25, 4.96, 1.16, { ...stone, tint: 0xaba49b, cell: 1.25 }, 14);
  for (const x of [-8.32, -3.08]) {
    m.box(x, 0, 14.73, 1.18, 0.64, 1.35, pale, 'b');
    m.box(x, 2.59, 14.73, 1.26, 0.3, 1.4, deco(pale));
  }
  m.box(-5.7, 5.69, 14.77, 6.55, 0.29, 1.36, deco(pale));
  // The shutter only comes up to the springing. The light comes
  // through a fan of iron above it even when the slats are shut.
  m.box(-5.7, 4.07, 14.56, 4.34, 1.06, 0.14, flat(0xffcd82, 1.16), 'sewtb');
  m.box(-5.7, 3.99, 14.45, 4.42, 0.16, 0.26, hoop);
  for (const u of [-1.6, -0.88, 0, 0.88, 1.6]) {
    const high = 2.835 + Math.sqrt(2.125 ** 2 - u * u);
    m.bar([-5.7 + u * 0.19, 4.1, 14.38], [-5.7 + u, high + 0.07, 14.38], 0.063, hoop, 6);
  }
  portal(m, r, 'dy-vent', { tint: 0xc8c8c0 });
  portal(m, r, 'dy-1', { tint: 0xc8c8c0 });
  portal(m, r, 'dy-2', { tint: 0xe4dfd0 });
  tap(m, r, 15.3, 0, -7, -Math.PI / 2);
  r.mark('bed', 11.6, 0.02, 6, -Math.PI / 2);
  // Beside the way from the tin to the lit door.
  r.mark('snell', -10.9, 0.02, 1.6, Math.PI * 0.75);
  r.mark('snell-hero', -10.35, 0.02, 1.05);
  r.mark('yellow', -13.4, 0.02, 3.6);
  r.mark('red', -8.4, 0.02, 10.4);
  r.mark('blue', 11, 0.02, -8.4);
  r.mark('embers', -8.2, 5.2, 11.2);
  r.mark('wire', 11.4, 2.1, -8.8);
  for (const [x, z] of [[12, 11], [-11.6, 8], [-4, -9]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[6.4, 5], [-6.8, 4], [-5, -6.6], [7, -5]] as const) r.mark('haunt', x, 0, z);
  ventfootWork(m, r, cobbles);
};
