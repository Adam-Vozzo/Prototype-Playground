/** The Cards, where the machines are: the Press, the Hall of Holes, the Laced Stair and the Chain Drive. */
import type { Mason } from '../../../areas/mason';
import type { Shapes } from '../../types';
import { drape, ring, spline, tilted } from '../../kits/line';
import { around, beam, board, c, climb, deck, deco, iron, k, LAMP, lip, looseCard, stockFloor, wear, mix, newel, oak, pages, panel, rail, shell, spill, tau, tube, WHITE, type Coat, type Kit, type P } from './hall';
import { runner, scraps } from './cliffs';
import { laced } from '../../../player/holds';
import { cards } from './pattern';

const PI = Math.PI;

/* ---------- The Press ---------- */

/** Six stamps across the floor: middle of each (z), size, how high they wait. `holes`: x of the holes in it, and half their width. */
export const STAMP = { x: 0.6, w: 23, d: 4.2, h: 1.5, up: 5.2, half: 1.3, z: [-17.4, -10.8, -4.2, 2.4, 9, 15.6], holes: [[], [6], [-7, 5], [0], [-8, 8], [-5.4, 7.4]] as number[][] };

/** Under the arch that a head runs in: how high it is there, x from the middle of the head. */
export const vault = (x: number, more = 0) => 5.6 + 6.4 * (1 - Math.min(1, Math.abs(x) / 11.6) ** 2.8) ** (1 / 2.8) + more * (1.7 - 0.5 * Math.min(1, Math.abs(x) / 11.6));
/** What a head carries: a weight on every length of it between two holes, so that where nothing stands on it one can stand under it. Middle, width, height, and the rods it hangs from. */
export function loads(i: number): { x: number; w: number; h: number; rods: number[] }[] {
  const out: ReturnType<typeof loads> = [],
    ends = [-STAMP.w / 2, ...[...STAMP.holes[i]].sort((a, b) => a - b).flatMap((x) => [x - STAMP.half, x + STAMP.half]), STAMP.w / 2];
  for (let j = 0; j < ends.length; j += 2) {
    const long = ends[j + 1] - ends[j],
      n = Math.max(1, Math.floor(long / 6.6));
    for (let q = 0; q < n; q++) {
      const w = long / n,
        x = ends[j] + (q + 0.5) * w;
      // Both sides of the shaft, where it would go up through it.
      out.push({ x, w, h: Math.min(2.1, vault(Math.abs(x) + w * 0.29) - STAMP.up - STAMP.h - 0.25), rods: Math.abs(x) < 1.4 ? [x - w / 4, x + w / 4] : [x] });
    }
  }
  return out;
}

/** Where the worn hammers hang along the stair's side: how far along it, how big, how far down the lowest of it comes. One of them is gone. */
export const WORN = [4.9, 3.5, 1.9, 0.1, -1.9, -4, -6.3, -8.9].map((x, i) => ({ x, s: 0.8 + i * 0.17, low: 2.35 + i * 0.36, gone: i === 4 }));
/**
 * A hammer as in a piano, out of use, hanging from (0,0,0) by the end of a shank `long` metres long and seen from +z: a head across the end of a stick, wood
 * with a red felt and a thick pale one drawn round its nose, and the grooves the strings have cut there. `gone`: only the stick.
 */
function hammer(m: Mason, s: number, long: number, gone: boolean) {
  const thick = 0.21 * s, half = 11,
    wood = { ...oak, solid: false, tint: 0xffc596, glow: 0.2, cell: 1.2 } as const,
    pale = { tex: 'felt', tint: 0xf4e4c8, glow: 0.24, solid: false, cell: 1.2 } as const,
    red = { tex: 'felt', tint: 0xb83026, glow: 0.24, solid: false, cell: 1.2 } as const,
    brass = { tex: 'brass', tint: 0xffc070, glow: 0.36, solid: false, cell: 99 } as const;
  m.bar([0, -0.1, 0], [0, gone ? -long + 0.12 * s : -long, 0], 0.045 + 0.02 * s, { ...wood, solid: 'wood' }, 7);
  m.bar([0, -0.02, 0], [0, -0.26, 0], 0.075 + 0.02 * s, brass, 7);
  if (gone) {
    // The end that was glued into the head: paler, thinner, a rag of red still on it.
    m.bar([0, -long + 0.12 * s, 0], [0, -long - 0.3 * s, 0], 0.04 + 0.014 * s, { ...wood, tint: 0xfff0d4, glow: 0.55 }, 7);
    m.bar([0, -long + 0.16 * s, 0], [0, -long + 0.06 * s, 0], 0.06 + 0.022 * s, red, 7);
    return;
  }
  const y = -long,
    // Round the nose, from the upper shoulder to the lower one; `q` 1 is the outside of the felt.
    round = (j: number, q: number, z: number): P => {
      const a = (118 - (236 * j) / half) * (PI / 180), c = Math.cos(a);
      return [s * (0.36 + 0.62 * q * c), y + s * 0.44 * q * Math.sin(a) * (1 - 0.3 * Math.max(0, c)), z];
    };
  for (const f of [1, -1]) {
    const z = f * thick, face = (a: P, b: P, c: P, e: P, k: Coat) => (f > 0 ? m.quad(a, b, c, e, k) : m.quad(b, a, e, c, k));
    for (let j = 0; j < half; j++) for (const [q0, q1, k] of [[0.56, 0.7, red], [0.7, 1, pale]] as const) face(round(j + 1, q0, z), round(j + 1, q1, z), round(j, q1, z), round(j, q0, z), k);
    for (let j = 0; j < half; j++) face([s * 0.36, y, z], round(j + 1, 0.56, z), round(j, 0.56, z), [s * 0.36, y, z], wood);
    // The tail, slimmer towards its end.
    face([-0.52 * s, y - 0.12 * s, z], round(half, 0.56, z), round(0, 0.56, z), [-0.52 * s, y + 0.12 * s, z], wood);
    face([s * 0.36, y, z], round(0, 0.56, z), round(half, 0.56, z), [s * 0.36, y, z], wood);
  }
  for (let j = 0; j < half; j++) m.quad(round(j, 1, thick), round(j + 1, 1, thick), round(j + 1, 1, -thick), round(j, 1, -thick), pale);
  for (const j of [0, half]) {
    const [a, b] = j ? [1, -1] : [-1, 1];
    m.quad(round(j, 0.56, b * thick), round(j, 1, b * thick), round(j, 1, a * thick), round(j, 0.56, a * thick), pale);
    m.quad(...((j ? [[-0.52 * s, y - 0.12 * s, -thick], round(j, 0.56, -thick), round(j, 0.56, thick), [-0.52 * s, y - 0.12 * s, thick]] : [[-0.52 * s, y + 0.12 * s, thick], round(j, 0.56, thick), round(j, 0.56, -thick), [-0.52 * s, y + 0.12 * s, -thick]]) as [P, P, P, P]), wood);
  }
  m.box(-0.52 * s, y - 0.12 * s, 0, 0.012, 0.24 * s, thick * 2, wood, 'e');
  // Worn by three strings, all in the same place.
  for (const z of [-0.5, 0, 0.5]) for (const j of [4, 5, 6]) m.quad(round(j, 1.012, (z + 0.13) * thick), round(j + 1, 1.012, (z + 0.13) * thick), round(j + 1, 1.012, (z - 0.13) * thick), round(j, 1.012, (z - 0.13) * thick), { ...pale, tint: 0x6a5240, glow: 0.1 });
  // What one stands on, to the shape of what is drawn: the low tail, the step up to the shoulders, and the round nose.
  for (const [from, to, half] of [[-0.52, 0.07, 0.17], [0.07, 0.72, 0.4], [0.72, 0.93, 0.25]]) m.clip(((from + to) / 2) * s, y - half * s, 0, (to - from) * s, 2 * half * s, thick * 2, 'wood');
}

const press: Shapes['press'] = (m, r) => {
  const s = STAMP,
    [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  shell(m, r, {
    sill: stockFloor, floor: { ...stockFloor, glow: 0.17, tint: 0xb8a097 }, coat: { ...panel, tint: 0x877688, glow: 0.16 },
    east: { wins: s.z.map((z) => ({ at: z, y: 11.3, w: 3.2, h: 6.2, open: true })) },
  });
  r.mist(0, 0, 0, 41, 25, 60, 0xe7ae92, 0.0036);
  r.mark('spawn.ca-9', -11.5, 14.02, -22, 1.07);
  // A single drive runs through the six frames. The wheels on it are live.
  m.bar([s.x, 14.2, -19.48], [s.x, 14.2, 18.1], 0.54, deco({ ...iron, tint: 0xffc888, glow: 0.35 }), 12);
  m.clip(15.64, 11.3, -0.9, 0.2, 6.2, 36.4);
  const casting = { ...iron, tint: 0x666077, glow: 0.22, cell: 3.6 };
  const rim = { tex: 'brass', tint: 0xffb86c, solid: false, glow: 0.39, cell: 99 } as const;
  r.mark('spawn.ca-4', 3.1, 0.02, -23.65, 0.29);
  looseCard(m, 0.12, 0, -22.39, -0.24, 3.4, 2.27);
  wear(m, 3.32, 0, -22.46, 0.26, 5.1, 1.5, 0xb8a097);
  // The bed of it: a plate under each stamp, sunk a finger and polished by what comes down on it, with a pale line where it is safe.
  for (const [i, z] of s.z.entries()) {
    m.box(s.x, 0, z, s.w, 0.05, s.d, { ...iron, tint: 0x907a83, glow: 0.14, cell: 2 }, 'b');
    for (const q of [-1, 1]) m.box(s.x, 0, z + q * (s.d / 2 + 0.16), s.w, 0.07, 0.16, lip, 'b');
    // Two gauge plates on each cheek of the arch. The heavy indices
    // run all the way down to the sole the hammer strikes.
    for (const sign of [-1, 1]) {
      const x = s.x + sign * (s.w / 2 + 0.044);
      for (const f of [-1, 1]) {
        const side = z + f * 1.53;
        m.box(x + sign * 0.32, 0.21, side, 0.57, 7.86, 0.072, deco({ ...iron, tint: 0x332f42, glow: 0.18 }));
        for (let j = 0; j < 13; j++) {
          const h = j * 0.57 + 0.44;
          m.box(x + sign * 0.32, h, side + f * 0.048, j % 3 ? 0.18 : 0.48, j % 3 ? 0.046 : 0.105, 0.042, { ...rim, glow: 0.78 });
        }
      }
      for (let j = 0; j < 6; j++) {
        const u = s.x + sign * (10.85 - j * 1.91);
        for (const f of [-1, 1]) m.bar([u, 0.05, z + f * 1.82], [u, 0.069, z + f * 1.82], 0.088, rim, 7);
      }
    }
    // The holes, drawn on the floor as they'll come down round you.
    for (const x of s.holes[i]) for (const [px, pz, w, d] of [[0, -1, 2, 0.14], [0, 1, 2, 0.14], [-1, 0, 0.14, 2], [1, 0, 0.14, 2]]) m.box(s.x + x + px * s.half, 0.05, z + pz * s.half, w > 1 ? s.half * 2 : w, 0.02, d > 1 ? s.half * 2 : d, lip, 'b');
    // What each one runs in: an arch from wall to wall, its feet the only thing you can walk round, and you can't.
    for (const side of [-1, 1]) {
      const edge = s.x + side * s.w / 2, outer = side < 0 ? x0 : x1;
      m.box((edge + outer) / 2, 0, z, Math.abs(edge - outer) - 0.1, 10, s.d - 1.4, casting, 'b');
      for (const f of [-1, 1]) m.box(edge + side * 0.3, 0, z + f * 1.46, 0.36, vault(11.4), 0.16, rim, 'bt');
    }
    const n = 22, at = (j: number, up: number, out: number, f: number): P => {
      const x = -11.6 * Math.cos(j * PI / n);
      return [s.x + x, vault(x, up) + out, z + f];
    };
    for (let j = 0; j < n; j++) {
      m.quad(at(j + 1, 0, 0, 1.26), at(j, 0, 0, 1.26), at(j, 0, 0, -1.26), at(j + 1, 0, 0, -1.26), { ...casting, solid: false });
      m.quad(at(j, 1, 0, 1.26), at(j + 1, 1, 0, 1.26), at(j + 1, 1, 0, -1.26), at(j, 1, 0, -1.26), { ...casting, solid: false });
      for (const f of [-1, 1]) {
        const [p, q] = f > 0 ? [j, j + 1] : [j + 1, j];
        m.quad(at(p, 0, 0, f * 1.26), at(q, 0, 0, f * 1.26), at(q, 1, 0, f * 1.26), at(p, 1, 0, f * 1.26), { ...casting, solid: false });
        m.quad(at(p, 0, 0, f * 1.3), at(q, 0, 0, f * 1.3), at(q, 0, 0.3, f * 1.3), at(p, 0, 0.3, f * 1.3), rim);
      }
    }
    // A collar for every rod that goes up through it.
    for (const { rods } of loads(i)) for (const x of rods) {
      const y = vault(x);
      m.lathe(s.x + x, y - 0.3, z, [[0, 0.62], [0.3, 0.7], [1.9, 0.7], [2.1, 0.56]], 8, deco({ ...casting, tint: 0xc09a7c }));
      // And on top a dark flange with a gland in it, bolted down through the arch.
      const ends = [-0.8, 0, 0.8].map((q) => vault(Math.max(-11.6, Math.min(11.6, x + q)), 1)), low = Math.min(...ends) - 0.05, top = Math.max(...ends) + 0.1, dark = deco({ ...iron, tint: 0x6c574e, glow: 0.2, cell: 99 });
      m.lathe(s.x + x, low, z, [[0, 0.88], [top - low, 0.88], [top - low, 0.62], [top - low + 0.42, 0.56], [top - low + 0.42, 0.4]], 12, dark, false);
      for (let q = 0; q < 6; q++) m.bar([s.x + x + 0.75 * Math.sin(q * tau / 6), top, z + 0.75 * Math.cos(q * tau / 6)], [s.x + x + 0.75 * Math.sin(q * tau / 6), top + 0.09, z + 0.75 * Math.cos(q * tau / 6)], 0.075, { ...dark, tint: 0xb08a6c, glow: 0.3 }, 5);
    }
    r.mark('stamp', s.x, 0.05, z);
  }
  board(m, r, cards.press, x1 - 0.3, 1.2, -21.6, -PI / 2, 6.6, { h: 4.4 });
  board(m, r, { ...cards.press, id: 'press2' }, -6, 1, z1 - 0.5, PI, 6.6, { h: 4.4 });
  // Up at the far end and back over the top.
  climb(m, [13.6, 0, 21.4], [-10.8, 14, 21.4], 3.2, { cell: 0.8 });
  // Where the hammers go when they are worn: a brass bar on brackets along its side, the smallest first. Too high to walk into.
  {
    const bar = (x: number, off = 0.52): P => [x, (14 * (13.6 - x)) / 24.4 - 1.15, 19.8 - off], brass = { tex: 'brass', tint: 0xffc070, glow: 0.34, cell: 99 } as const;
    m.bar(bar(6), bar(-10.4), 0.085, { ...brass, solid: 'metal' }, 8);
    for (let i = 0; i < 6; i++) {
      const [x, y, z] = bar(5.6 - i * 3.14);
      m.bar([x, y, z], [x, y, 19.8], 0.06, deco(iron), 6);
      m.bar([x, y, z + 0.06], [x, y - 0.5, 19.8], 0.05, deco(iron), 5);
      m.box(x, y - 0.62, 19.77, 0.2, 0.76, 0.05, deco(iron), 's');
    }
    for (const { x, s, low, gone } of WORN) {
      const [, y, z] = bar(x), long = y - 0.16 - low - 0.44 * s;
      tube(m, ring(x, y - 0.03, z, 0.15, { up: true, n: 10 }), 0.03, deco(brass), { n: 4 });
      // It hangs with its weight under the ring.
      tilted(m, x, y - 0.16, z, PI, 0, gone ? 0.02 : (-0.24 * s) / long, () => hammer(m, s, long, gone));
    }
  }
  // One walk round a corner: the boards go on, and the rails share a post.
  deck(m, x0, -20.4, -10.8, z1, 14, { wall: 'w', open: 'n', top: stockFloor });
  // A timber cheek just above the first safe band, between the
  // first two presses. Leave the landing clear above the pin.
  rail(m, [-10.9, 14, -20.5], [-10.9, 14, -15.24]);
  rail(m, [-10.9, 14, -12.96], [-10.9, 14, 19.7]);
  m.box(-10.68, 12.48, -14.1, 0.26, 1.52, 2.14, { ...oak, tint: 0xeaba83, glow: 0.45 }, 'w', stockFloor);
  for (const t of [-1, 1]) {
    const z = -14.1 + t * 0.83;
    m.box(-10.54, 12.48, z, 0.06, 1.49, 0.16, rim);
    beam(m, [-10.72, 12.55, z], [-12.36, 13.76, z], 0.16, 0.17, deco(iron));
    m.bar([-10.65, 12.54, z], [-10.65, 12.54, z + t * 0.96], 0.058, rim, 6);
  }
  // The same brass eye set into the oiler's mat and the timber above.
  // One can see the loose end of the binding from under either foot.
  const strap = { tex: 'felt', solid: false, tint: 0x18aa9b, glow: 0.75, cell: 99, double: true } as const;
  const eye = { ...strap, tex: 'plain', tint: 0xffe1a0, glow: 1.19 } as const;
  m.box(-1.5, 0.05, -14.1, 2.04, 0.019, 1.5, strap, 'b');
  for (const s of [-1, 1]) {
    m.box(-1.5, 0.07, -14.1 + s * 0.65, 2.01, 0.012, 0.06, eye, 'b');
    for (let i = 0; i < 7; i++) m.box(-2.74 - i * 1.16, 0.05, -14.1 + s * 0.12, 0.71, 0.022, 0.055, eye, 'b');
    const edge = (j: number, u: number): P => [-10.48 + 0.17 * Math.sin(j * 0.77), 13.98 - j * 0.76, -14.1 + s * (0.64 + 0.26 * u + 0.043 * Math.sin(j))];
    for (let i = 0; i < 17; i++) m.quad(edge(i, 0), edge(i, 1), edge(i + 1, 1), edge(i + 1, 0), i % 5 === 4 ? eye : strap);
  }
  for (const floor of [true, false]) {
    const at = (i: number, r: number): P => {
      const u = Math.cos(tau * i / 24) * r, v = Math.sin(tau * i / 24) * r;
      return floor ? [-1.5 + u, 0.079, -14.1 + v] : [-10.522, 13.36 + u, -14.1 + v];
    };
    for (let i = 0; i < 24; i++) m.quad(at(i, 0.39), at(i + 1, 0.39), at(i + 1, 0.53), at(i, 0.53), eye);
  }
  m.lamp(-9.7, 12.75, -14.1, LAMP, 7, 4.3);
  looseCard(m, -12.38, 14, -14.08, -0.13, 2.09, 1.6);
  // A loading notch on the way back from the Chain. Jumping over the
  // old straight rail dropped a copyist onto the first moving weight.
  deck(m, x0, z0, 9, -22.94, 14, { wall: 'n', open: 'sw', top: stockFloor });
  deck(m, x0, -22.94, -8.1, -20.4, 14, { open: 'nsw', top: stockFloor });
  deck(m, -2.6, -22.94, 9, -20.4, 14, { open: 'ne', top: stockFloor });
  m.box(-5.35, 14, -22.88, 5.5, 0.014, 0.12, lip, 'b');
  rail(m, [-10.9, 14, -20.5], [-8.22, 14, -20.5]);
  rail(m, [-2.48, 14, -20.5], [8.9, 14, -20.5]);
  for (const x of [-8.22, -2.48]) {
    rail(m, [x, 14, -20.5], [x, 14, -22.76]);
    newel(m, x, 14, -22.76);
    beam(m, [x, 11.27, z0], [x, 13.56, -20.61], 0.18, 0.2, deco(oak));
  }
  looseCard(m, -5.4, 0, -21.83, -0.07, 3.82, 2.7);
  m.lamp(-5.4, 2.6, -21.6, LAMP, 6.2, 2.57);
  rail(m, [8.9, 14, z0], [8.9, 14, -20.5]);
  for (const x of [-10.9, 8.9]) newel(m, x, 14, -20.5);
  // See the pendulum through the first cut-out from the strip before it.
  // The mark is in the cut-out even at bottom dead centre.
  r.mark('item:ca-notion-metro', s.x + 6, 0.08, s.z[1]);
  m.box(s.x + 6, 0.052, s.z[1], 1.98, 0.022, 2, { tex: 'felt', tint: 0x207361, glow: 0.46, solid: false }, 'b');
  m.lamp(s.x + 6, 2.22, s.z[1], 0xffeaaf, 5.28, 3.8);
  r.halo(s.x + 6, 0.56, s.z[1], LAMP, 1.88, 0.36);
  for (const z of [-14.1, -7.5, -0.9, 5.7, 12.3]) {
    for (const x of [-8, -4, 0, 4, 8]) {
      m.box(x, 0.037, z, 3.94, 0.009, 1.52, { ...stockFloor, tint: 0xe5cb9b, glow: 0.39, solid: false }, 'b');
    }
  }
  // Out of the way of the lot, for whoever is waiting: a step against the wall by the door.
  k.stack(m, -11, 0, -22.6, 4, 1.6, 3, {});
  k.nook(m, r, 11, 0, -23, 'returns');
  // Burnished guides let you read the width of each clear trench at speed.
  for (const z of [-14.1, -7.5, -0.9, 5.7, 12.3]) {
    m.box(s.x, 0.006, z, s.w, 0.03, 1.64, { ...oak, tint: 0xffbd88, glow: 0.24 }, 'b');
    for (const x of [-10.74, 11.94]) {
      m.box(x, 0.1, z, 0.1, 0.32, 1.48, { tex: 'plain', tint: 0xffb566, glow: 1, solid: false });
      m.lamp(x, 1.34, z, 0xff994f, 10, 2.7);
      r.halo(x, 0.32, z, LAMP, 1.5, 0.5);
    }
  }
  for (const [x, z] of [[-4, -21.6], [4, 19.4], [-8, 19]]) r.mark('den', x, 0, z);
  for (const z of [-14, -7.5, -0.9, 5.7, 12.3, 19]) r.mark('haunt', -2, 0, z);
  for (const [x, z] of [[0, -22], [-13, -8], [-13, 10], [0, 22]]) c.lamp(m, r, x, 19.4, z, { kind: 'hang', drop: 2.55, reach: 14, power: 2.1, color: LAMP });
  // The oilers keep the tools along the inside of the gallery.
  for (const z of [-15, -3, 8, 16]) {
    k.drawers(m, -15.38, 14, z, 3.44, 1.26, { yaw: PI / 2, deep: 0.74, size: 1.2 });
    m.box(-14.92, 15.4, z, 0.58, 0.21, 1.65, deco(iron));
  }
  for (const z of [-20.6, -7.5, 5.7]) m.lamp(0, 3.4, z, WHITE, 13, 1.86);
  // On the worn hammers, and the side of the stair behind them.
  m.lamp(-0.4, 3.8, 16.6, WHITE, 15, 2.5);
  m.zone('shelter', x0 + 3, 0, z0 + 3, 9, 13, 5);
};

/* ---------- The Hall of Holes ---------- */

/** Squares of light, by letter (pattern.ts): the middle of the top of each. */
export const SQUARES: Record<string, P> = {
  a: [13.2, 5, -5.4], b: [9, 6.1, -8], c: [4.6, 7.2, -10], d: [0, 8.3, -11], e: [-4.6, 9.5, -11.2], f: [-9.2, 10.7, -10.8], g: [-13.4, 11.9, -9], h: [-16.8, 13.1, -6],
  i: [4.4, 8.6, -5.2], j: [3.2, 10, -0.6], k: [4.8, 11.4, 3.8], l: [8.4, 12.8, 6.8],
};
export const SQUARE = 2.7;
/** The card the light comes through, under the roof. */
export const SIEVE = 31;

/** And what gets past the squares to the floor: from the foot of the lamp's stair to under the way out, brighter as it goes. x, z, how bright. */
export const SPOTS: [x: number, z: number, power: number][] = [[18.4, 9.4, 0.5], [13.4, 6.6, 0.56], [8.2, 4.5, 0.62], [3, 6.2, 0.7], [-1.8, 8.6, 0.78], [-6.6, 8.4, 0.88], [-11.7, 6.4, 1]];

const holes: Shapes['holes'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  // The only light across the room comes from the projecting lamp. The
  // stacks tail off into the shadow beneath the bright road.
  shell(m, r, {
    lid: false, coat: { tex: 'shelved', solid: 'wood', tint: 0x98aad4, glow: 0.22, cell: 5 },
    sill: stockFloor, floor: { ...stockFloor, tint: 0x8292b5, glow: 0.16, cell: 3 },
  });
  r.ceiling({ ...panel, cell: 9 });
  r.mist(0, -1, 0, 56, 33, 44, 0x576081, 0.0017);
  for (const [x, z, w, h, yaw] of [[-18, -15.5, 8, 11, 0.13], [-11, -15.49, 5.6, 4.4, -0.11], [6.2, -15.48, 7, 3, 0.1], [15.7, -14.6, 8, 7.3, -0.38], [-21.2, 4, 8, 6, 1.42], [1.8, 15.3, 11, 8, 3.1]]) {
    k.stack(m, x, 0, z, w, h, 2.9, { n: 4, yaw, slip: 0.64, lean: 0.064, tint: 0x9195ac });
  }
  // In at the level of the lamp.
  deck(m, 16.4, -8.4, x1, 4.4, 4, { thick: 4, top: { ...stockFloor, tint: 0xb5a698, glow: 0.16 } });
  r.mark('spawn.ca-5', 22.06, 4.03, -2.23, -1.87);
  wear(m, 19.84, 4, -2.8, PI / 2, 6.7, 1.04, 0xb5a698);
  looseCard(m, 19.47, 4, -0.33, 0.22, 3.65, 1.9);
  // A deep hood shields the road from the lamp. At intervals a filing
  // bay drops out of the long wall, leaving the brass rack in relief.
  for (const z of [-17.01, 17.01]) {
    for (let x = -20; x <= 20; x += 5) {
      const side = z < 0 ? 1 : -1;
      m.box(x, 0, z, 0.57, 30.64, 0.7, deco({ ...oak, tint: 0x706074 }), 'bt');
      for (const y of [8.8, 17.6, 26.4]) {
        m.box(x, y, z + side * 0.14, 0.78, 0.54, 0.83, deco({ tex: 'brass', tint: 0xb3886c, glow: 0.3 }));
        if (x < 20) m.box(x + 2.5, y + 0.15, z, 4.64, 0.15, 0.39, deco(oak), 'ew');
      }
    }
  }
  climb(m, [20, 0, 11.4], [20, 4, 4.4], 3);
  // The lamp, that stands for the sun, and the stand its cards are kept in.
  const gunmetal = { ...iron, tint: 0x8790a6, glow: 0.18 },
    brass: Coat = { tex: 'brass', tint: 0xffcf87, glow: 0.48, solid: false },
    glass: Coat = { tex: 'plain', tint: WHITE, glow: 1, solid: false };
  m.lathe(19.6, 4, -6, [[0, 1], [0.24, 1], [0.46, 0.53], [1.2, 0.42], [1.32, 1.47]], 12, gunmetal);
  // The trunnions carry the lantern between the cheeks of a cast fork.
  for (const s of [-1, 1]) {
    const z = -6 + s * 1.36;
    m.box(19.6, 5.2, z, 0.74, 1.56, 0.22, gunmetal);
    m.bar([19.6, 6.54, -6], [19.6, 6.54, z + s * 0.18], 0.53, deco(gunmetal), 12);
    m.bar([19.6, 6.54, z + s * 0.18], [19.6, 6.54, z + s * 0.28], 0.31, brass, 6);
  }
  // Measure along the throw to the mirror. The thin rings stand proud of
  // the barrel so the lens can be read even from behind, at the door.
  const at = (t: number): P => [19.6 - 0.62 * t, 6.54 + 0.785 * t, -6];
  m.bar(at(-1.28), at(0.96), 0.78, gunmetal, 16, 1.14);
  m.bar(at(0.96), at(2.32), 1.14, gunmetal, 16, 1.69);
  for (const [t, d] of [[-1.23, 0.88], [-0.8, 0.96], [0.88, 1.24], [1.24, 1.38], [2.22, 1.79]]) m.bar(at(t), at(t + 0.12), d, brass, 16);
  m.bar(at(2.34), at(2.45), 1.72, deco(gunmetal), 20);
  m.bar(at(2.45), at(2.56), 1.48, glass, 20, 1.2);
  m.bar(at(2.56), at(2.68), 1.17, glass, 20, 0.68);
  r.halo(17.9, 8.6, -6, WHITE, 5.2, 0.65, 0.02);
  m.lamp(17, 6.6, -6.4, WHITE, 14, 4.8);
  // The iris, with the light showing between its rivets.
  for (let i = 0; i < 16; i++) {
    const a = i * tau / 16;
    const bolt = (t: number): P => {
      const [x, y, z] = at(t);
      return [x + Math.sin(a) * 1.28, y + Math.sin(a) * 1.01, z + Math.cos(a) * 1.63];
    };
    m.bar(bolt(2.31), bolt(2.49), 0.073, brass, 8);
  }
  r.mark('lamp', 19.6, 4, -4.2);
  r.mark('rack', 20.6, 4, 1.8);
  m.box(21.8, 4, 1.8, 1.4, 0.5, 3.4, oak, 'b');
  for (const s of [-1, 1]) {
    m.box(21.8, 4.5, 1.8 + s * 1.58, 1.34, 0.19, 0.13, brass, 'b');
    const z = 1.8 + s * 0.74;
    m.box(21.8, 4.5, z, 0.16, 1.68, 1.29, { ...stockFloor, tex: 'rag', cell: 99, glow: 0.44 }, 'b');
    // The two silhouettes on the rack, stairs and bobbin.
    for (let i = 0; i < 8; i++) {
      const a = i * tau / 8;
      m.bar([21.68, 5.4 + (s < 0 ? (i - 3.5) * 0.11 : 0.41 * Math.cos(a)), z + (s < 0 ? (i - 3.5) * 0.12 : 0.41 * Math.sin(a))],
        [21.73, 5.4 + (s < 0 ? (i - 3.5) * 0.11 : 0.41 * Math.cos(a)), z + (s < 0 ? (i - 3.5) * 0.12 : 0.41 * Math.sin(a))], 0.079, deco(gunmetal), 8);
    }
  }
  m.lamp(20.4, 6.4, 1.67, WHITE, 5, 2.4);
  // Under the roof: a card as big as a floor, hung level, and a mirror to throw the light through it.
  for (const z of [-16, 0, 16]) m.box(0, SIEVE - 0.46, z, 46.8, 0.48, 0.42, deco(oak), 'ew');
  const mask = [...Object.values(SQUARES).map(([x, , z]) => [x, z, 1.13]), ...SPOTS.map(([x, z]) => [x, z, 0.7])].map(([x, z, q]) => ({ x0: x - q, x1: x + q, y0: z - q, y1: z + q }));
  around(x0 + 2, x1 - 2, z0 + 1, z1 - 1, mask, (a, b, c, d) => {
    m.quad([a, SIEVE, c], [b, SIEVE, c], [b, SIEVE, d], [a, SIEVE, d], { tex: 'punched', tint: 0x838cac, glow: 0.11, solid: false, double: true, cell: 6 });
  });
  for (const [x, , z] of Object.values(SQUARES)) {
    m.box(x, SIEVE + 0.14, z, 2.38, 0.08, 2.38, { tex: 'plain', glow: 1, tint: WHITE, solid: false });
  }
  for (const [i, [x, z, power]] of SPOTS.entries()) {
    m.box(x, SIEVE + 0.14, z, 1.5, 0.08, 1.5, { tex: 'plain', glow: 1, tint: WHITE, solid: false });
    // Dots on the boards, turned towards the next of them, and what is thrown up from them on the air.
    const next = SPOTS[i + 1] ?? [-11.7, 12, 1],
      yaw = Math.atan2(next[0] - x, next[1] - z),
      long = i === SPOTS.length - 1 ? 4.4 : 3;
    spill(m, x - Math.sin(yaw) * long / 2, 0.01, z - Math.cos(yaw) * long / 2, 2.2 + 0.12 * i, long, yaw, { power, wide: 1.2 });
    r.halo(x, 0.5, z, 0xcfe0ff, 3 + 0.3 * i, 0.12 + 0.03 * i, 0.02);
  }
  m.bar([1, 30.8, -6], [1, 29.9, -6], 3.3, deco(iron), 12, 2.6);
  m.bar([1, 29.88, -6], [1, 29.6, -6], 2.6, { tex: 'brass', tint: 0xffdf9c, glow: 0.82, solid: false }, 12, 2.4);
  // A pier of card where the road ends: from here it is a long way to the door, with nothing in between.
  k.stack(m, -18.4, 0, -4, 5, 13.4, 5, { n: 9, slip: 0.05 });
  // The door out, twelve metres up. Two sheets of card stand under it, close enough to touch both.
  deck(m, -16.4, 12.5, -7, z1, 12, { wall: 's', rail: 'ew', top: { ...stockFloor, tint: 0xbdb3ac, glow: 0.18 } });
  looseCard(m, -14.25, 12, 15.19, -0.22, 2.68, 2.1);
  runner(m, [[-11.68, 12.028, 16.94], [-11.82, 12.028, 14.9], [-11.7, 12.028, 12.94]], 1.54,
    { tex: 'felt', tint: 0x1e9588, glow: 0.48 }, { tex: 'felt', tint: 0xe1be74, glow: 0.58 });
  for (const x of [-13.1, -10.3]) m.box(x, 0, 10.6, 0.4, 14.4, 3.8, { ...pages, cell: 3 }, 'b');
  laced(m, -12.9, 0, 10.6, 13.6, { yaw: PI / 2 });
  laced(m, -10.5, 0, 10.6, 13.6, { yaw: -PI / 2 });
  // What says from the floor which way it is: the cloth off those two, over the edge between them, in the light of the lamp above.
  const teal: Coat = { tex: 'felt', tint: 0x1fb9a3, glow: 0.46, solid: false, double: false };
  drape(m, 10, 12, (u, v) => [-11.7 - (u - 0.5) * (5.6 - 0.8 * Math.sin(v * PI)), 4.2 + 7.95 * v + 0.55 * Math.sin(u * PI) * (1 - v) - 0.2, 12.36 + 0.12 * Math.sin(u * 27 + v * 2)], teal, { wide: 6, high: 8 });
  m.box(-11.7, 11.96, 12.6, 6, 0.16, 0.5, teal, 'b');
  // Between here and there the box they held a card against, to see whether it was cut right. It has been left on, with one in it.
  tilted(m, -11.4, 0.2, -3.4, 1.25, -0.11, 0, () => {
    m.box(0, 0, -0.26, 4.6, 6.7, 0.36, { ...oak, tint: 0x9aa6cc, glow: 0.12 }, '');
    m.box(0, 0.24, -0.08, 4.1, 6.22, 0.05, { tex: 'plain', tint: 0xe4ecff, glow: 0.92, solid: false }, 'b');
    m.quad([-2.12, 0.18, 0.05], [2.12, 0.18, 0.05], [2.12, 6.52, 0.05], [-2.12, 6.52, 0.05], { tex: 'punchhole', tint: 0x7f8cba, glow: 0.2, solid: false, double: true }, [[0, 0], [0.62, 0], [0.62, 0.93], [0, 0.93]]);
    for (const q of [-1, 1]) m.box(q * 2.2, 0, 0.02, 0.2, 6.7, 0.24, deco({ ...oak, tint: 0xb9c3e2, glow: 0.2 }), 'b');
    for (const y of [0, 6.5]) m.box(0, y, 0.02, 4.2, 0.2, 0.24, deco({ ...oak, tint: 0xb9c3e2, glow: 0.2 }));
  });
  for (const q of [-1.5, 1.5]) m.at(-11.4, 0, -3.4, 1.25, () => m.box(q, 0, -0.3, 0.34, 0.3, 2.2, { ...oak, tint: 0x9aa6cc, glow: 0.12 }, 'b'));
  spill(m, -10.3, 0.004, -3, 3.4, 4.2, 1.25, { power: 0.5, wide: 1.4 });
  r.halo(-10.9, 3.4, -3.2, 0xcfe0ff, 5.5, 0.16, 0.02);
  // A shelf that the other card goes to.
  deck(m, 11.2, 8, 17.2, 13.6, 14, { top: stockFloor });
  // The lamp throws a ring down from the spool. Hang its card below
  // the shelf edge so the shelf itself cannot hide it from the rack.
  m.at(14.46, 5.54, 7.66, PI - 0.19, () => {
    for (const x of [-1.78, 1.78]) {
      m.bar([x, 3.52, -0.08], [x, 8.06, -0.92], 0.047, brass, 6);
      m.box(x, 0.18, -0.08, 0.14, 3.51, 0.17, deco(oak));
      for (const y of [0.34, 3.36]) m.box(x, y, 0, 0.45, 0.15, 0.26, brass);
    }
    m.box(0, 0.28, -0.05, 3.49, 3.35, 0.098, deco({ tex: 'rag', tint: 0xffd69a, glow: 0.9, cell: 1 }));
    r.mark('screen', 0, 1.96, 0.023);
  });
  m.lamp(14.4, 16, 11.7, WHITE, 8, 2.8);
  for (const [x, z] of [[12, 13], [16.4, 13], [12, 8.6], [16.4, 8.6]]) m.box(x, 0, z, 0.5, 13.5, 0.5, { ...oak }, 'tb');
  r.mark('item:ca-spool-holes', 14.4, 14, 11);
  k.stack(m, 4, 0, 12, 5, 2.2, 3, { yaw: 0.2 });
  k.stack(m, 7.6, 0, 13, 3, 4.2, 3, { yaw: -0.1 });
  k.nook(m, r, 0, 0, 2, 'returns');
  k.nook(m, r, -6, 0, -14, 'clerk');
  // Whoever comes off the road finds somebody down there with a lamp. He knows the way: to the corner behind the pier.
  r.mark('waits', -4.4, 0, 3.2, 1.3);
  r.mark('den', -20.6, 0, -11);
  for (const [x, z] of [[-6, 3], [7, 7], [-1, -8], [10, -11], [-17, 4]]) r.mark('haunt', x, 0, z);
  m.lamp(1, 27, -6, WHITE, 27, 2.2);
  m.lamp(-17.6, 16.3, -5, WHITE, 12, 2);
  m.lamp(-11.7, 9, 9, 0xc5dcff, 10, 1.4);
  c.lamp(m, r, 23, 9.4, -2.7, { kind: 'wall', yaw: -PI / 2, color: 0xc5dcff, reach: 10, power: 1 });
  c.lamp(m, r, -11.7, 16.6, 17, { kind: 'wall', yaw: PI, color: WHITE, reach: 12, power: 1.6 });
  m.zone('shelter', 19, 0, 13, 8, 4, 8);
};

/* ---------- The Laced Stair ---------- */

/** Leaves going round: up on the west side, over, and down on the east. Middle x and z, half the distance, lowest and highest floor. */
export const LEAF = { x: 0, z: 4.6, half: 6, low: 0.5, top: 38, n: 11, size: [3.4, 3.2] as [number, number], speed: 2.4 };
/** Below the last washline you can see the valley through the wire. Higher up
 * you would look into the floors of the Crown. Here the glass is milk white. */
function dryingWindows(m: Mason, timber: Coat) {
  const wire: Coat = { ...iron, tint: 0xe6c99b, cell: 99, glow: 0.8 };
  const glass: Coat = { tex: 'plain', tint: 0xffe5bb, glow: 1.12, solid: 'glass', cell: 99 };
  const brass: Coat = { tex: 'brass', tint: 0xffc984, glow: 0.55, solid: false, cell: 99 };
  // Standing wires let the air through. Each sixth one is a timber instead.
  const light = (width: number, y: number, h: number, n: number) => {
    for (let i = 0; i <= n; i++) {
      const x = width * (i / n - 0.5), bar = i % 6 === 0;
      m.box(x, y, 0, bar ? 0.13 : 0.023, h, bar ? 0.19 : 0.025, bar ? timber : wire, 'bt');
    }
  };
  m.at(-13.68, 0, -2, PI / 2, () => {
    light(11, 6, 44, 24);
    for (const y of [6, 19, 31.9, 48.6]) m.box(0, y, 0, 11, 0.24, 0.42, timber, 'ew');
  });
  m.at(0, 0, 13.57, PI, () => {
    light(26.8, 1.15, 47.6, 54);
    for (const y of [1.15, 6.4, 19, 31.9, 48.6]) m.box(0, y, 0, 26.8, 0.28, 0.56, timber);
    for (const y of [48.88, 58.28, 67.08, 70.98]) m.box(0, y, 0.02, 26.8, 0.32, 0.42, timber);
    for (let i = -4; i < 4; i++) {
      const x = i * 3.35;
      m.box(x + 1.675, 48.9, -0.08, 3.35, 22.4, 0.08, { ...glass, tint: i % 2 ? 0xffe4ae : 0xfff2d7 }, 'nbtew');
      for (const u of [x, x + 1.675]) m.box(u, 49, 0.05, u === x ? 0.21 : 0.09, 22.18, 0.25, timber, 'bt');
    }
    // Each pair of lights is laced together at the head and foot.
    for (let i = -4; i < 4; i++) {
      const x = (i + 0.5) * 3.35;
      for (const [bottom, top] of [[49, 58.4], [58.4, 67.24], [67.24, 71]]) {
        for (const s of [-1, 1]) {
          beam(m, [x + s * 1.64, bottom, 0.14], [x, bottom + 1.58, 0.14], 0.14, 0.14, timber);
          beam(m, [x + s * 1.64, top, 0.14], [x, top - 1.58, 0.14], 0.14, 0.14, timber);
          // The colour of the binding, in little panes just above the walk.
          if (bottom > 67) {
            const blue: Coat = { ...glass, tint: (i + (s > 0 ? 1 : 0)) % 2 ? 0x388e84 : 0x69bbab, glow: 0.83, solid: false, double: true };
            m.tri([x + s * 1.64, bottom, 0], [x, bottom, 0], [x, bottom + 1.58, 0], blue);
            m.tri([x + s * 1.64, top, 0], [x, top, 0], [x, top - 1.58, 0], blue);
          }
        }
        m.bar([x, top - 1.58, 0.13], [x, top - 1.58, 0.24], 0.21, brass, 8);
      }
    }
  });

  // The top rail is a narrow walk. Look back along the tops of the
  // linen lines, almost thirty metres above the turn of the wheel.
  m.box(0, 66.84, 11.66, 26.8, 0.3, 1.26, timber, 's', stockFloor);
  m.box(0, 64.68, 13.29, 26.8, 0.39, 0.41, timber, 'ew');
  for (const s of [-1, 1]) {
    for (const x of [0.5, 6.4, 12.32]) {
      m.box(s * x, 66.48, 12, 0.28, 0.36, 2.18, timber, 'st');
      beam(m, [s * x, 64.9, 13.31], [s * x, 66.53, 11.2], 0.24, 0.27, timber);
    }
    m.box(s * 6.4, 58.14, 13.13, 0.45, 8.56, 0.6, timber, 'bt');
  }
  // A hand at the top of the west window, on the way to the last line.
  m.box(-11.9, 58.04, -1, 3, 0.46, 5.4, timber, 'w', stockFloor);
  for (const z of [-3.35, 1.35]) {
    m.box(-11.94, 57.7, z, 2.92, 0.34, 0.32, timber, 'wt');
    beam(m, [-13.36, 55.05, z], [-10.72, 57.8, z], 0.26, 0.34, timber);
  }
  for (const x of [-12.9, 0, 12.9]) m.box(x, 68, 12.86, 0.72, 2.8, 0.78, timber, 'bt');
  for (const z of [-12.9, -6.45, 0, 6.45, 12.86]) {
    m.box(0, 70.74, z, 26.8, 0.56, 0.49, timber, 'tew');
    for (const s of [-1, 1]) {
      beam(m, [s * 13.35, 68.4, z], [s * 10.86, 70.85, z], 0.36, 0.37, timber);
      m.box(s * 12.99, 70.55, z, 0.74, 0.14, 0.62, brass);
    }
  }
  // A glazed strip between the roof boards throws light down the stair.
  for (const s of [-1, 1]) {
    m.box(s * 9.91, 71.3, 0, 7, 0.4, 26.8, timber, 'tnsew');
    for (const x of [2.13, 4.26, 6.43]) m.box(s * x, 71.1, 0, 0.18, 0.22, 26.8, timber, 'nst');
  }
  m.box(0, 71.3, 0, 12.84, 0.4, 26.8, glass, 'tnsew');
  m.box(0, 71.05, 0, 0.38, 0.3, 26.8, timber, 'nst');
  m.lamp(0, 69.4, 8, WHITE, 21, 2.1);
}

const lacestair: Shapes['lacestair'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  // The south wall stops at the sill. The wire and wash lines take its place.
  const lime = { ...panel, tint: 0x8187a0, glow: 0.26, cell: 5 };
  shell(m, r, {
    sill: stockFloor, floor: { ...stockFloor, cell: 1.55, glow: 0.24, tint: 0xe5d3b9 }, coat: lime, lid: false, piers: false,
    south: { to: 1.15 }, west: { wins: [{ at: -2, y: 6, w: 11, h: 44, open: true }] },
  });
  r.mist(0, 0, 0, 36, 77, 36, 0xb1d1df, 0.0033);
  // Far enough in that the dark of the Hall is behind one.
  r.mark('spawn.ca-8', 2.2, 0.03, -8.9, -0.17);
  m.lamp(2.3, 3.4, -11.6, 0xffd9a0, 9, 2.4);
  r.mark('spawn.ca-11', 10, 0.03, 1.3, -1.23);
  const timber = { ...oak, tint: 0xcc9873, glow: 0.19, cell: 6 };
  dryingWindows(m, timber);
  for (const x of [-12.9, 0, 12.9]) m.box(x, 0, 12.86, 0.74, 68, 0.8, timber, 'b');
  for (const y of [6.4, 19, 31.9, 48.6, 66.7]) {
    m.box(0, y - 0.42, 12.68, 26.8, 0.86, 0.78, timber);
    m.box(-12.98, y - 0.3, 0, 0.65, 0.66, 26.8, timber);
    for (const s of [-1, 1]) {
      beam(m, [s * 12.9, y - 4.5, 12.66], [s * 8.7, y - 0.18, 12.66], 0.31, 0.39, timber);
      beam(m, [s * 0.13, y - 2.74, 12.66], [s * 2.8, y - 0.18, 12.66], 0.22, 0.28, timber);
    }
  }
  // Shallow bays of card built into the two closed sides. Stay out of the
  // swing between the upper wheel and the catch above the landing.
  for (const [x, z, h, a] of [[-9.9, -11.7, 23, 0.16], [-4.9, -12.1, 9, -0.12], [11.94, 6.4, 27, -1.57], [11.86, -3, 16, -1.57]]) {
    k.stack(m, x, -0.004 * h, z, 5, h, 2.47, { n: 5, yaw: a, slip: 0.39, lean: 0.027, tint: 0xffe5be });
  }
  // What gets blown out of the stacks fetches up against the uprights.
  for (const [x, z, a] of [[-11.7, -4.6, 0.94], [-11.5, 8.1, 0.32], [8.7, 10, -0.82], [9.4, -2.4, -0.26]]) {
    k.stack(m, x, 0, z, 2.72, 1.23, 1.48, { n: 4, yaw: a, slip: 0.52, tint: 0xffddad });
    scraps(m, x - 1, 0, z + 1.28, a, 7);
  }
  for (const [x, z, a] of [[-9.3, -5.2, 0.43], [5.8, -3.3, -0.36], [-7.2, 11, -0.17], [-3.2, -2.5, 0.83]]) scraps(m, x, 0, z, a, 11);
  // A worn arc leads up to the feet of the wheel. The offcuts
  // still have a dog-ear and the eight punches of the binder.
  wear(m, 1.18, 0, -5.1, -0.25, 9.8, 1.25);
  wear(m, 7.8, 0, 1.8, 1.63, 10.8);
  looseCard(m, -1.1, 0, -6.57, 0.21, 3.25, 2.57);
  looseCard(m, 3.86, 0, -4.47, -0.32, 3.86, 2.73);
  looseCard(m, -7.7, 0, -2.4, 0.33, 3.5, 1.76);
  // Rows of late sun through a punched blind, in the shade of the wheel.
  for (const [x, z] of [[-8.76, 0.3], [2.63, -7.5], [8.21, 6.46]]) {
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
      if ((i + j * 3) % 5 < 2) continue;
      m.poly(Array.from({ length: 12 }, (_, k): P => [x + i * 0.61 + j * 0.36 + 0.22 * Math.sin(k * tau / 12), 0.029, z + j * 0.46 + 0.136 * Math.cos(k * tau / 12)]),
        { tex: 'plain', tint: 0xffedbd, glow: 0.99 - i * 0.045, solid: false, cell: 99 });
    }
  }
  // The turning spokes are on the same centres as the path of the leaves.
  for (const y of [LEAF.top - LEAF.half - 0.1, LEAF.low + LEAF.half - 0.1]) {
    for (const s of [-1, 1]) {
      tube(m, Array.from({ length: 25 }, (_, i): P => [Math.cos(i * tau / 24) * LEAF.half, y + Math.sin(i * tau / 24) * LEAF.half, LEAF.z + s * 2]), 0.17, deco({ tex: 'brass', tint: 0xffc45e, glow: y < 20 ? 1 : 0.7, cell: 99 }), { n: 5 });
    }
    // The dark wheel rim sits behind the ten lamps and keeps them
    // distinct from the glazed wall. Spokes turn inside this race.
    for (const z of [LEAF.z - 1.95, LEAF.z + 1.95]) {
      const p = (i: number, r: number): P => [Math.cos(i * tau / 64) * r, y + Math.sin(i * tau / 64) * r, z];
      for (let i = 0; i < 64; i++) {
        m.quad(p(i, 5.48), p(i, 6.27), p(i + 1, 6.27), p(i + 1, 5.48), { tex: 'brass', double: true, tint: 0x26354a, glow: 0.18, solid: false, cell: 99 });
        if (i % 2 === 0) m.bar(p(i, 5.55), p(i + 1, 5.55), 0.085, deco({ tex: 'brass', tint: 0xffb35c, glow: 0.61 }), 6);
      }
    }
    // Lit from its own hub, so that from the door it is the one warm thing.
    r.halo(0, y, LEAF.z - 2.6, 0xffb14a, 6.5, 0.6);
    m.lamp(0, y, LEAF.z - 4.4, 0xffa845, 15, 4.8);
    m.bar([0, y, LEAF.z - 2.25], [0, y, z1 - 0.32], 0.37, deco(iron), 9);
    m.box(0, y - 1, 12.08, 1.8, 2, 1.25, deco(timber));
  }
  for (const x of [-LEAF.half, LEAF.half]) for (const q of [-2, 2]) m.bar([x, LEAF.low + LEAF.half - 0.1, LEAF.z + q], [x, LEAF.top - LEAF.half - 0.1, LEAF.z + q], 0.078, deco({ tex: 'twist', tint: 0xc98451 }), 5);
  // A pair of brass arcs on the floor shows where the cards sweep down.
  for (const d of [6.2, 6.53]) {
    const at = (a: number, r: number): P => [Math.sin(a) * r, 0.016, LEAF.z + Math.cos(a) * r];
    for (let i = -15; i < 15; i++) {
      const a = i * 0.2, b = a + 0.194;
      m.quad(at(a, d), at(a, d + 0.124), at(b, d + 0.124), at(b, d), { tex: 'brass', tint: 0xffce86, glow: 0.48, solid: false, double: true, cell: 99 });
    }
  }
  // This end of the binding comes to the loading place.
  runner(m, [[0, 0.037, 6.3], [0.08, 0.037, 8.8], [-0.06, 0.037, 11.16]], 1.26,
    { tex: 'felt', tint: 0x128a7b, glow: 0.42 }, { tex: 'felt', tint: 0xe6c079, glow: 0.5 });
  m.lamp(0, 4.3, 8.8, WHITE, 11, 2.4);
  // And this is where it comes from: over the beam under the upper wheel and thirty metres down to there, the one loud thing in a pale room.
  const fall: P[] = spline([[-4.6, 31.4, 12.1], [-4.7, 24, 11.9], [-4.3, 14, 11.85], [-4.4, 5, 11.6], [-3.9, 1.1, 11.1], [-2.7, 0.1, 10], [-1, 0.05, 9]], 30);
  drape(m, 8, 30, (u, v) => {
    const i = Math.round((1 - v) * 30), [x, y, z] = fall[Math.min(i, fall.length - 1)], low = Math.max(0, 1 - y / 5),
      turn = 0.75 * low + 0.16 * Math.sin(y * 0.33), w = (u - 0.5) * (4.3 - 1.9 * low);
    return [x - w * Math.cos(turn), y + (0.09 * low + 0.02) * (1 + Math.sin(u * 14)), z + w * Math.sin(turn) + 0.11 * Math.sin(u * 19 + y * 0.2) * (1 - low)];
  }, { tex: 'felt', tint: 0x1fb9a3, glow: 0.6, double: false }, { wide: 4.3, high: 34 });
  drape(m, 8, 2, (u, v) => [-4.6 - (u - 0.5) * 4.3, 31.4 + 0.96 * v, 12.1 - 0.02 + 0.11 * Math.sin(u * 19 + 6.3)], { tex: 'felt', tint: 0x1fb9a3, glow: 0.6, double: false }, { wide: 4.3, high: 1 });
  // Leave the front of the landing open for the swing to the ring.
  deck(m, -3.4, z0, 6, -9.2, 40, { wall: 'n', rail: 'ew', top: stockFloor });
  looseCard(m, -0.37, 40, -11, 0.17, 3.58, 2.54);
  looseCard(m, -11.34, 22, 1.42, -0.47, 2.37, 2.86);
  m.box(1.6, 48.54, -10.3, 0.46, 0.46, 6.42, timber);
  beam(m, [1.6, 45.5, -13.38], [1.6, 48.61, -8.66], 0.28, 0.28, timber);
  r.mark('ring', 1.6, 48, -8);
  // Somewhere to get off half way: the reader's own shelf, with a chair.
  deck(m, x0, -2, -9, 9, 22, { wall: 'w', rail: '', top: stockFloor });
  k.desk(m, r, -11.8, 22, 6.6, { yaw: PI / 2 });
  // The bed is tucked under a low gallery, with a sloping brace at its foot.
  deck(m, 6.7, z0, x1, -5.9, 4.5, { wall: 'e', top: stockFloor });
  beam(m, [6.8, 3.34, -6.5], [6.8, 4.14, -8], 0.23, 0.27, timber);
  // A bed at the foot, behind stacks, where nothing sees in.
  k.stack(m, 9.4, 0, -6.4, 6, 3.4, 1.6, {});
  k.stack(m, 5.9, 0, -8.6, 1.4, 1.9, 2.4, { yaw: -0.2 });
  r.mark('bed', 10, 0, -10.6, PI);
  c.lamp(m, r, 11.6, 2.6, -12.8, { kind: 'wall', yaw: 0, color: LAMP, reach: 8, power: 1.6 });
  for (const [x, y, z, s] of [[0, 9, -10, 16], [0, 30, -8, 20], [0, 52, 0, 26]]) m.lamp(x, y, z, WHITE, s, 1);
  c.lamp(m, r, 1.3, 44.6, z0 + 0.1, { kind: 'wall', yaw: 0, color: WHITE, reach: 12, power: 1.6 });
  c.lamp(m, r, 12.9, 4.2, 4.4, { kind: 'wall', yaw: -PI / 2, color: 0xff9a78, reach: 9, power: 1.5 });
  for (const [x, z] of [[-9, -9], [-10, 9]]) r.mark('den', x, 0, z);
  for (const [x, z] of [[-6, -6], [0, -5], [9, 9]]) r.mark('haunt', x, 0, z);
  m.zone('shelter', 9.8, 0, -10, 7, 4, 6);
};

/* ---------- The Chain Drive ---------- */

/**
 * Links on a chain round two wheels in the plane z: up on the west, down on the east. It moves on by exactly one link at a time, and where one of
 * them stands (`first`, metres along from the lowest point) the next one will: at the brass plate, at either landing, and level with the way off.
 */
export const LINK = { x: 0, z: -4, R: 10, low: 12, high: 44, n: 8, first: 4, size: [3, 2.8] as [number, number] };
/** Where the k-th part (0..1) of the way round is, from the lowest point, going up on the west side: the floor of the link. */
export function linkAt(t: number): P {
  const L = LINK,
    straight = L.high - L.low,
    half = PI * L.R,
    all = 2 * straight + 2 * half;
  let s = (((t % 1) + 1) % 1) * all;
  const turn = (y: number, a: number): P => [L.x + Math.sin(a) * L.R, y - Math.cos(a) * L.R, L.z];
  if (s < half / 2) return turn(L.low, -s / L.R);
  s -= half / 2;
  if (s < straight) return [L.x - L.R, L.low + s, L.z];
  s -= straight;
  if (s < half) return turn(L.high, -PI / 2 - s / L.R);
  s -= half;
  if (s < straight) return [L.x + L.R, L.high - s, L.z];
  s -= straight;
  return turn(L.low, PI / 2 - s / L.R);
}
export const LOOP = 2 * (LINK.high - LINK.low) + 2 * PI * LINK.R;

/**
 * What the ride goes by, on the wall one faces: first where the oilers live, level with the first halt; then what the whole library is being fed,
 * lit from behind; then the cloth off a bale and the day outside.
 */
function ascent(m: Mason, r: Kit, z0: number) {
  const teal: Coat = { tex: 'felt', tint: 0x1fb9a3, glow: 0.42, solid: false, cell: 99, double: false },
    warm: Coat = { ...panel, tint: 0xffc48a, glow: 0.8, cell: 4 };
  // Sixteen metres up: a floor on brackets, a papered corner, a table laid for one. The curtain is drawn back on the side one comes past.
  const [x0, x1, y, z] = [-17.4, -6.4, 15.9, z0 + 4];
  deck(m, x0, z0, x1, z, y, { top: stockFloor, wall: 'n', rail: 's' });
  m.box((x0 + x1) / 2, y, z0 + 0.06, x1 - x0 - 0.3, 4.7, 0.12, warm, 'nb');
  for (const x of [x0 + 0.2, x1 - 0.2]) {
    m.box(x, y, z - 0.2, 0.34, 4.8, 0.34, { ...oak, tint: 0xd79b6c, glow: 0.2 }, 'b');
    m.box(x, y + 4.5, (z0 + z) / 2, 0.3, 0.34, z - z0, deco({ ...oak, tint: 0xd79b6c, glow: 0.2 }));
  }
  m.box((x0 + x1) / 2, y + 4.8, z - 0.2, x1 - x0 + 0.3, 0.36, 0.42, deco({ ...oak, tint: 0xd79b6c, glow: 0.24 }));
  const curtain = (from: number, to: number, tie: number) => drape(m, 9, 7, (u, v) => {
    const pull = Math.sin(Math.min(1, (1 - v) * 1.6) * PI * 0.5);
    return [mix(mix(from, to, u), mix(tie - 0.32, tie + 0.32, u), pull * (0.86 - 0.3 * Math.max(0, 0.36 - v))), y + 0.34 + v * 4.3, z - 0.32 + 0.13 * Math.sin(u * 21)];
  }, teal, { wide: 3, high: 4.4 });
  curtain(x0 + 0.4, x0 + 3.7, x0 + 0.8);
  curtain(x1 - 2.6, x1 - 0.4, x1 - 0.8);
  k.desk(m, r, -11.6, y, z0 + 1.1, {});
  k.drawers(m, -15.4, y, z0 + 0.12, 2.6, 2.2, { deep: 0.7 });
  m.lamp(-12, y + 2.4, z0 + 2.6, 0xffb765, 8, 2.4);
  m.box(-8.4, y + 1.9, z0 + 0.32, 2.4, 0.1, 0.5, deco(oak));
  for (const [i, h] of [0.5, 0.34, 0.62, 0.44].entries()) m.lathe(-9.3 + i * 0.58, y + 2, z0 + 0.34, [[0, 0.15], [h * 0.7, 0.17], [h, 0.08]], 7, deco({ tex: 'brass', tint: [0xffd18c, 0xdf8f55, 0xffc070, 0xcf9a62][i], glow: 0.4 }));
  c.lamp(m, r, -11.6, y + 4.6, z0 + 2.2, { kind: 'hang', drop: 1.1, color: 0xffb765, reach: 13, power: 3, size: 2 });
  // Between the two halts: the card all this is for, as high as a house, and the lamps behind it.
  board(m, r, { id: 'fed', rows: ['xx.x..xx', '.xxx.xx.', 'x.xx.x.x', '..x.xx.x', 'xxx..x.x', 'x..xx.xx', '.xx.x.x.'] }, -9.4, 23.3, z0 + 0.02, 0, 9.4, { h: 8.2 });
  // Past the second: a bale undone. It has fallen from the beam past the window, and nobody has taken it in.
  m.box(-13.4, 47.2, z0 + 0.5, 9, 0.5, 0.6, deco(oak), 'n');
  for (const [x, w, to, lag] of [[-16.6, 1.7, 33.6, 0], [-9.7, 2.6, 35.2, 2]]) {
    drape(m, 8, 12, (u, v) => {
      const down = 1 - v;
      return [x + (u - 0.5) * w * (1 - 0.3 * Math.sin(down * PI)) + 0.3 * Math.sin(down * 5 + lag) * down, mix(47.9, to, down) + 0.4 * Math.sin(u * 4 + lag) * down, z0 + 0.86 + 0.16 * Math.sin(u * 17 + lag) + 0.3 * down * down];
    }, teal, { wide: w, high: 13 });
  }
  m.lamp(-13, 41, z0 + 2.6, 0xe4f0ff, 15, 3);
}

const chain: Shapes['chain'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  // High slots put a cool edge on the back of the case. Keep the lamps
  // moving against an unbroken dark wall.
  shell(m, r, {
    sill: stockFloor, floor: { ...stockFloor, tint: 0x908fa5, glow: 0.22 }, coat: { ...panel, cell: 5, tint: 0x6c8abf, glow: 0.16 },
    west: { wins: [{ at: 6, y: 20, w: 2.2, h: 10 }, { at: 6, y: 52, w: 2.2, h: 6 }] },
    south: { shelves: [6, 20] }, north: { wins: [{ at: -13.4, y: 36.6, w: 4.2, h: 9.4 }] },
  });
  ascent(m, r, z0);
  r.mist(0, 0, 0, 46, 60, 32, 0x627fac, 0.0039);
  r.mark('spawn.ca-9', 16.2, 0.02, 9.4, -2.29);
  r.mark('spawn.ca-10', -7.5, 0.02, 9.3, 2.62);
  r.mark('spawn.ca-15', -17.7, 48.02, 11.5, 2.64);
  // The case: trusses over it, and two uprights either side that carry the axles.
  for (const y of [LINK.low, LINK.high])
    for (const q of [z0 + 0.9, LINK.z + 3.1]) {
      m.box(0, y - 0.6, q, 2.2, 1.2, 0.9, deco(iron));
    }
  m.box(0, 0, z0 + 0.9, 1.5, 59, 0.8, { ...oak, cell: 6 }, 'tb');
  // Fork the front bearing round the place where one steps off the
  // returning link. A single post caught the hero in a wall cling.
  const face = LINK.z + 3.1;
  m.box(0, 10.36, face, 1.5, 48.64, 0.8, { ...oak, cell: 6 }, 'tb');
  for (const s of [-1, 1]) {
    const x = s * 4.92;
    m.box(x, 2, face, 0.68, 4.8, 0.78, oak, 'bt');
    m.box(x, 2, face, 1.03, 0.42, 1.18, iron, 'b');
    beam(m, [x, 6.5, face], [0, 10.92, face], 0.79, 0.67, oak);
    m.box(x, 6.27, face, 0.82, 0.33, 0.88, deco(iron));
  }
  m.bar([0, LINK.low, z0 + 0.4], [0, LINK.low, LINK.z + 3.4], 0.5, deco(iron), 8);
  m.bar([0, LINK.high, z0 + 0.4], [0, LINK.high, LINK.z + 3.4], 0.5, deco(iron), 8);
  // Two cast cheeks carry the axles. Their edges catch the light
  // behind the teeth. The gaps between each pair of rods stay dark.
  for (const y of [LINK.low, LINK.high]) {
    const hub = (a: number, d: number, depth: number): P => [Math.cos(a) * d, y + Math.sin(a) * d, LINK.z + depth];
    const casting: Coat = { tex: 'brass', tint: 0x414058, glow: 0.28, double: true, solid: false, cell: 99 };
    const gold = deco({ tex: 'brass', glow: 0.65, tint: 0xffb464, cell: 99 });
    for (let i = 0; i < 64; i++) {
      const a = tau * i / 64, b = tau * (i + 1) / 64;
      m.quad(hub(a, 6.78, -3.81), hub(a, 9.57, -3.81), hub(b, 9.57, -3.81), hub(b, 6.78, -3.81), casting);
      m.quad(hub(a, 9.57, -3.81), hub(a, 9.57, -4.37), hub(b, 9.57, -4.37), hub(b, 9.57, -3.81), casting);
      if (i % 4 === 0) {
        m.bar(hub(a, 7.8, -3.84), hub(a, 7.8, -3.71), 0.22, gold, 6);
        beam(m, hub(a, 9.06, -4.2), hub(a, 9.06, z0 + 5.08), 0.31, 0.31, deco(iron));
      }
    }
    m.bar([0, y, -6.34], [0, y, -5.93], 1.54, gold, 24, 1.35);
    m.bar([0, y, -5.93], [0, y, -5.67], 0.91, deco(iron), 20, 0.71);
    m.lamp(0, y - 0.4, -4.66, 0xffa054, 14, 3.6);
  }
  // The pins on the backs of the carriages ride between the strands.
  const z = LINK.z - 2.9, chain = deco({ ...iron, tint: 0xf1b979, glow: 0.54, cell: 99 });
  for (const s of [-1, 1]) {
    const x = s * LINK.R;
    for (const t of [-0.22, 0.22]) {
      m.bar([x, LINK.low, z + t], [x, LINK.high, z + t], 0.13, chain, 6);
      for (let i = 0; i < 16; i++) {
        const point = (j: number): P => [LINK.R * Math.cos(j * PI / 16), (s < 0 ? LINK.low : LINK.high) + s * LINK.R * Math.sin(j * PI / 16), z + t];
        m.bar(point(i), point(i + 1), 0.13, chain, 5);
      }
    }
    for (let y = LINK.low; y <= LINK.high; y += 1.6) m.bar([x, y, z - 0.32], [x, y, z + 0.32], 0.21, chain, 6);
    // The long straight runs bear against guides on the two crossbeams.
    // Only the back strand touches them. The cars pass in front.
    for (const y of [22.4, 34.4]) {
      m.bar([x - s * 0.59, y, z0 + 0.9], [x - s * 0.59, y, z - 0.22], 0.14, deco(iron), 8);
      m.bar([x - s * 0.59, y, z - 0.43], [x - s * 0.59, y, z - 0.09], 0.49, chain, 12);
    }
  }
  for (const y of [22, 34]) m.box(0, y, z0 + 0.9, LINK.R * 2 + 2, 0.8, 0.6, { ...oak }, '');
  for (const y of [LINK.low, LINK.high]) {
    r.mark('wheel', 0, y, z);
    for (const x of [-9, 9]) m.lamp(x, y, z + 3, 0xffc887, 13, 2.1);
  }
  // Where one steps in: a dais along the bottom of the loop, a step lower than the links.
  deck(m, -6, -1.9, 6, 2.6, 2, { top: stockFloor, thick: 2 });
  climb(m, [0, 0, 6], [0, 2, 2.6], 4);
  // The drive belt is threaded through brass eyes set in the floor.
  // Both ends lead round the desks to the foot of the stair.
  const strip: Coat = { tex: 'brass', tint: 0xf0ae74, glow: 0.41, cell: 99, double: true, solid: false };
  for (const s of [-1, 1]) {
    const run = (i: number, edge: number): P => {
      const t = i / 32;
      return [s * (1.23 + (s < 0 ? 7.47 : 20) * t * t) + edge * (1 - t), 0.016, 6 + (s < 0 ? 7.24 * t : 5.3 * t + 1.8 * Math.sin(2 * PI * t)) - s * edge * t];
    };
    for (let i = 0; i < 32; i++) {
      m.quad(run(i, -0.15), run(i + 1, -0.15), run(i + 1, 0.15), run(i, 0.15), strip);
      if (!(i % 4)) m.bar(run(i, -0.47), run(i, 0.47), 0.085, deco(iron), 6);
    }
  }
  looseCard(m, 11.84, 0, 8.26, -0.33, 3.91, 2.07);
  looseCard(m, -4.38, 0, 7.1, 0.15, 2.71, 1.79);
  // A worn brass plate beside the first rising link.
  m.box(-3.2, 2.02, -1.1, 2.9, 0.028, 1.46, { tex: 'brass', tint: 0xffc779, glow: 0.65, solid: false }, 'b');
  for (const x of [-4.36, -2.04]) for (const z of [-1.6, -0.58]) m.bar([x, 2.04, z], [x, 2.09, z], 0.12, deco(iron), 6);
  for (const s of [-1, 1]) {
    m.box(s * 2.28, 0, 3.1, 0.42, 2.73, 0.42, iron, 'b');
    m.box(s * 2.28, 2.73, 3.1, 0.36, 0.72, 0.36, { tex: 'plain', tint: 0xffb951, glow: 1, solid: false }, 'bt');
    m.box(s * 2.28, 3.45, 3.1, 0.58, 0.12, 0.58, deco(iron));
    r.halo(s * 2.28, 3.1, 3.1, LAMP, 2.9, 0.54);
    m.lamp(s * 2.28, 3.1, 3.1, LAMP, 9, 1.7);
  }
  // Off again at the top, on the west side, and round to the door.
  deck(m, -16.6, -7.4, -11.9, z1, 48, { top: stockFloor, rail: '' });
  deck(m, x0, -1.2, -16.6, z1, 48, { top: stockFloor, wall: 'w' });
  rail(m, [-11.95, 48, -1.6], [-11.95, 48, z1]);
  rail(m, [-16.6, 48, -7.3], [-11.95, 48, -7.3]);
  for (const [x, z] of [[-12.6, 12], [-12.6, 2], [-16.2, -6.6]]) m.bar([x, 47.6, z], [x, 59.4, z], 0.09, deco(iron), 5);
  for (const [x, y, z] of [[-16.2, 16, 6.9], [-16.2, 32, -4.2], [-12, 48, -1.6]]) {
    m.box(x, y, z, 0.24, 1.28, 0.24, deco(iron), 'b');
    m.lathe(x, y + 1.28, z, [[0, 0.17], [0.44, 0.17], [0.52, 0.08]], 6, { tex: 'plain', tint: 0xffbf64, glow: 1, solid: false });
    r.halo(x, y + 1.5, z, LAMP, 2, 0.54);
  }
  // The green binding turns along the landing to the high shutter.
  runner(m, [[-14.2, 48.036, -2.92], [-14.02, 48.036, 2.12], [-14.55, 48.036, 6.5], [-17.01, 48.036, 10.82], [-17.7, 48.036, 13.31]], 1.16,
    { tex: 'felt', glow: 0.52, tint: 0x1c9085 }, { tex: 'felt', glow: 0.65, tint: 0xeed4a1 });
  for (const [y, z, u] of [[16, 3.5, -18], [32, -1.3, -18.7], [48, 0.9, -14.46]]) {
    looseCard(m, u, y, z, 0.08 * Math.sin(y), 2.61, 1.88);
    m.lamp(u + 1, y + 2.21, z, LAMP, 8, 2.6);
    m.box(-21.05, y, z, 0.62, 4.1, 2.75, { ...oak, tint: 0x545476 }, 'bw');
    k.drawers(m, -20.73, y + 0.16, z, 2.64, 3.84, { yaw: PI / 2, deep: 0.49, size: 0.84 });
  }
  // For whoever had to oil it: three ladders, and two landings to be out of breath on.
  k.ladder(m, -18.8, 0, -4.2, 16.7, { yaw: PI, lean: 2.8 });
  deck(m, x0, -1.2, -16, 8, 16, { top: stockFloor, wall: 'w', rail: 'e' });
  k.ladder(m, -18.8, 16, 6.9, 16.7, { yaw: 0, lean: 2.8 });
  deck(m, x0, -6, -16, 4, 32, { top: stockFloor, wall: 'w', rail: 'e' });
  k.ladder(m, -18.8, 32, -4.2, 16.7, { yaw: PI, lean: 2.8 });
  board(m, r, cards.chain, 4.4, 2.4, z1 - 0.4, PI, 5, { h: 3 });
  k.stack(m, 14, 0, -8, 5, 3, 4, {});
  k.stack(m, 17.4, 0, 2, 3, 1.8, 3, { yaw: 0.3 });
  k.nook(m, r, -14, 0, 9, 'returns');
  k.nook(m, r, 8, 0, 9, 'clerk');
  for (const [x, z] of [[12, 6], [-14, -9]]) r.mark('den', x, 0, z);
  for (const [x, z] of [[-4, 9], [8, 6], [14, 0]]) r.mark('haunt', x, 0, z);
  for (const [x, y, z] of [[-12.6, 46.8, 8], [0, 58, 6], [-17, 31, 0]]) r.mark('perch', x, y, z);
  for (const [x, y, z, s] of [[0, 8, 4, 18], [0, 28, 2, 24], [0, 52, 4, 22]]) m.lamp(x, y, z, WHITE, s, 1);
  c.lamp(m, r, x1 - 0.1, 4.2, 8, { kind: 'wall', yaw: -PI / 2, color: LAMP, reach: 10, power: 1.3 });
  c.lamp(m, r, -12, 4.4, z1 - 0.1, { kind: 'wall', yaw: PI, color: LAMP, reach: 10, power: 1.3 });
  c.lamp(m, r, -20, 52.4, z1 - 0.1, { kind: 'wall', yaw: PI, color: LAMP, reach: 11, power: 1.4 });
  m.zone('shelter', -14, 0, 9, 8, 5, 8);
};

const works: Shapes = { press, holes, lacestair, chain };
export default works;
