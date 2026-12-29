/**
 * Sluice Head: a drain where three colours used to leave, and only the red still does. It falls out of the wall behind a stopped wheel as big as a
 * house, and it is the light of the room: what the dyer next door spills, day in, day out. All the rest has given its colour away: pewter stone,
 * wet timber, and steam. In out of the Treadles by a slope whose handrail doesn't stop where the water does; on over the low bridge, across the
 * front of the fall, and up the flying stair to where the steam is palest.
 *
 * 48 x 24 x 32. Quay 7, water 5.2. The race is z -10 .. 0.8, the landing north of it. The vault springs from the south wall at 9 and goes over at 22.9.
 */
import * as T from 'three';
import type { Shape } from '../../types';
import { along, beam, chance, d, deco, drained, drape, flight, mix, portal, rail, shade, shelf, tap, tau, tube, turned, type Coat, type Mason, type P } from './cellar';
import { bay, colonnade, iron, pale, paving, stone, timber } from './bones';
import { arcade, blend, flat, shapes, steam, type Tone } from './steam';

export const QUAY = 7,
  LEVEL = 5.2,
  /** Where the race runs, and the middle of what falls into it. */
  RACE = [-10, 0.8] as const,
  FALL = -2.6,
  MOUTH = 16.9,
  /** The wheel: its middle, its size, and how it stands across the race. */
  WHEEL = { at: [13.4, 11.7, -5.3] as P, R: 6.5, wide: 2.3, yaw: -1.33, lean: -0.05 };

const RED = d.dyes.red;
/** Once it runs clear, one sees how high it stood: as red under one ruled line as the street next door is blue. */
const MARK = LEVEL + 1.3,
  KEPT = 0xf03a28;
/** One stretch of it on a wall that faces (nx, nz), out from there by a finger; and the crust it dried to. */
function kept(m: Mason, [x0, z0]: readonly [number, number], [x1, z1]: readonly [number, number], out = 0.03) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    [nx, nz] = [-(z1 - z0) / l, (x1 - x0) / l],
    p = (x: number, y: number, z: number, o: number): P => [x + nx * o, y, z + nz * o],
    crust: Coat = { tex: 'plain', tint: 0xffdccc, glow: 0.6, solid: false, cell: 99, foot: 0 };
  m.quad(p(x0, LEVEL - 0.5, z0, out), p(x1, LEVEL - 0.5, z1, out), p(x1, MARK, z1, out), p(x0, MARK, z0, out), { ...stone, tint: KEPT, solid: false, cell: 3, foot: 0, glow: 0.9 });
  m.quad(p(x0, MARK - 0.05, z0, out + 0.05), p(x1, MARK - 0.05, z1, out + 0.05), p(x1, MARK + 0.05, z1, out + 0.05), p(x0, MARK + 0.05, z0, out + 0.05), crust);
  m.quad(p(x0, MARK + 0.05, z0, out + 0.05), p(x1, MARK + 0.05, z1, out + 0.05), p(x1, MARK + 0.05, z1, 0), p(x0, MARK + 0.05, z0, 0), crust);
}

/** Height of the vault over a line of the floor. */
const over = (z: number) => (z > -1 ? 9 + 13.9 * Math.sqrt(Math.max(0, 1 - ((z + 1) / 16.4) ** 2)) : 22.9 - 1.1 * ((-1 - z) / 14.4) ** 2);
const LINES = [15.4, 15.22, 14.7, 13.8, 12.4, 10.4, 7.8, 4.6, 1, -3, -7, -11, -15.4];

/** The steam: palest where the stair goes out, red by the fall, and going to the green dark of the Treadles in the west. */
const toneOf = (clear: boolean): Tone => (x, y, z) => {
  const up = Math.min(1, Math.max(0, (y - 5) / 16)),
    base = up < 0.55 ? blend(0x92a09c, 0xdce0d4, up / 0.55) : blend(0xdce0d4, 0xacb6b0, (up - 0.55) / 0.45),
    out = Math.exp(-((Math.hypot((x + 14.7) * 0.62, y - 19.6, (z + 15.4) * 0.6) / 6.2) ** 2)),
    lit = Math.exp(-((Math.hypot((x - 24) * 0.75, (y - 11) * 0.8, z - FALL) / 10.5) ** 2)),
    west = Math.min(1, Math.max(0, (-x - 13) / 11)) * (1 - out);
  return blend(blend(blend(base, 0x3a5054, west * 0.7), clear ? 0xd2dcd6 : 0xf07a58, lit * 0.95), 0xfff6e2, out);
};

/** Two rims, eight pairs of spokes and the boards between, round (0,0,0), its axle along z. `live` turns the same one once it is free. */
export function greatWheel(m: Mason, stain: number) {
  const { R, wide } = WHEEL,
    n = 24,
    band: Coat = { tex: 'iron', tint: 0xd68854, glow: 0.63, solid: 'metal', cell: 99 },
    wet: Coat = { ...timber, tint: blend(timber.tint!, stain, 0.55) },
    p = (a: number, q: number, z: number): P => [Math.sin(a) * q, Math.cos(a) * q, z];
  for (let i = 0; i < n; i++) {
    const [a, e] = [(i / n) * tau, ((i + 1) / n) * tau],
      low = Math.cos(a) < -0.35;
    for (const s of [-1, 1]) {
      const z = (s * wide) / 2;
      beam(m, p(a, R * 0.93, z), p(e, R * 0.93, z), 0.3, 0.62, low ? wet : timber);
      // Two brass tyres and the through bolts stand proud of the oak.
      const face = z + s * 0.32;
      beam(m, p(a, R * 0.93, face), p(e, R * 0.93, face), 0.14, 0.08, band);
      m.bar(p(a, R * 0.93, face), p(a, R * 0.93, face + s * 0.087), 0.102, band, 7);
      if (i % 3 === 0) {
        m.bar(p(a, 1.25, z * 0.7), p(a, 1.25, face), 0.14, band, 8);
        beam(m, p(a, 1.24, z * 0.72), p(a + tau / 8, 1.24, z * 0.72), 0.25, 0.12, band);
      }
      if (i % 2 === 0) beam(m, p(a, R * 0.7, z), p(a + tau / 12, R * 0.7, z), 0.2, 0.3, deco(timber));
      if (i % 3 === 0) beam(m, p(a, 0.4, z * 0.7), p(a, R * 0.92, z), 0.34, 0.42, { ...timber, solid: false });
    }
    // Two boards have gone, and one hangs by a nail.
    if (i === 5 || i === 16) continue;
    const t = i === 9 ? 0.5 : 0.12;
    m.quad(p(a, R * 0.8, -wide / 2), p(a, R * 0.8, wide / 2), p(a + t, R * 1.03, wide / 2), p(a + t, R * 1.03, -wide / 2), { ...(low ? wet : timber), double: true });
  }
  for (const s of [-1, 1]) {
    m.bar([0, 0, s * 1.6], [0, 0, s * 1.69], 0.72, band, 24);
    m.bar([0, 0, s * 1.69], [0, 0, s * 1.86], 0.37, deco(iron), 10);
  }
  m.bar([0, 0, -wide * 0.62], [0, 0, wide * 0.62], 0.85, timber, 10);
  for (const s of [-1, 1]) m.bar([0, 0, s * wide * 0.62], [0, 0, s * wide * 0.7], 0.95, deco(iron), 10);
}
/** The frame it hangs in: into it goes whatever is built round (0,0,0) with its axle along z. */
export const wheelFrame = () => new T.Matrix4().makeRotationFromEuler(new T.Euler(WHEEL.lean, WHEEL.yaw, 0, 'YXZ')).setPosition(...WHEEL.at);

/** The great curve overhead, with a rib every eight metres; every other one carries one of the mill's own piers. */
function vault(m: Mason, tone: Tone) {
  const xs = Array.from({ length: 13 }, (_, i) => -23.4 + i * 3.9);
  let run = 0;
  for (let j = 1; j < LINES.length; j++) {
    const [s, n] = [LINES[j - 1], LINES[j]],
      [ys, yn] = [over(s), over(n)],
      long = Math.hypot(s - n, ys - yn);
    for (let i = 1; i < xs.length; i++) {
      const [w, e] = [xs[i - 1], xs[i]],
        y = (ys + yn) / 2,
        // Up there it is more steam than stone.
        far = Math.min(1, Math.max(0, (y - 12) / 9)) * 0.8,
        tint = blend(shade(j > 3 ? 0xaab0aa : 0xb0b6b0, 0.94 + ((i * 7 + j * 5) % 4) * 0.03), tone((w + e) / 2, y - 3, (s + n) / 2), far);
      m.quad([w, yn, n], [e, yn, n], [e, ys, s], [w, ys, s], { ...stone, tex: j > 3 ? 'plaster' : stone.tex, tint, glow: far * 0.62, cell: 4, foot: 0 }, [[w / 2, (run + long) / 2], [e / 2, (run + long) / 2], [e / 2, run / 2], [w / 2, run / 2]]);
    }
    run += long;
  }
  for (const x of [-20, -12, -4, 4, 12, 20]) {
    const big = (x + 12) % 16 === 0,
      half = big ? 0.75 : 0.42,
      deep = big ? 0.75 : 0.45,
      base = x < 4 ? 0 : QUAY,
      pts = LINES.map((z, j): [P, P] => {
        const [a, e] = [LINES[Math.max(0, j - 1)], LINES[Math.min(LINES.length - 1, j + 1)]],
          [dy, dz] = [over(e) - over(a), e - a],
          l = Math.hypot(dy, dz);
        // Its inner edge, square to the curve.
        return [[x, over(z), z], j ? [x, over(z) + (dz / l) * deep, z - (dy / l) * deep] : [x, 9, 15.4 - deep]];
      });
    for (let j = 1; j < pts.length; j++) {
      const [[a, A], [e, E]] = [pts[j - 1], pts[j]],
        far = Math.min(1, Math.max(0, (a[1] - 12) / 9)) * 0.55,
        coat: Coat = { ...stone, tint: blend(big ? 0x929894 : 0xa2a8a2, tone(x, a[1] - 3, a[2]), far), glow: far * 0.5, cell: 4, foot: 0, solid: false },
        at = (p: P, s: number): P => [x + s * half, p[1], p[2]];
      m.quad(at(E, -1), at(E, 1), at(A, 1), at(A, -1), coat);
      m.quad(at(A, 1), at(E, 1), at(e, 1), at(a, 1), coat);
      m.quad(at(E, -1), at(A, -1), at(a, -1), at(e, -1), coat);
    }
    m.box(x, base, 15.4 - deep / 2, half * 2, 9 - base, deep, { ...stone, tint: 0xa4aaa5 }, 'sbt');
    m.box(x, 8.6, 15.4 - deep / 2 - 0.06, half * 2 + 0.3, 0.4, deep + 0.12, deco(pale), 's');
  }
}

/** A mouth in a wall: a ring of stones, and the dark behind them. In the wall's own frame. */
function mouth(m: Mason, x: number, y: number, R: number, coat: Coat, n = 16, thick = 0.24, out = 0.5) {
  const p = (a: number, q: number, z: number): P => [x + Math.sin(a) * q, y + Math.cos(a) * q, z];
  for (let i = 0; i < n; i++) {
    const [a, e] = [(i / n) * tau, ((i + 1) / n) * tau],
      q = R * (1 + thick) * (i % 2 ? 1 : 1.05),
      k: Coat = { ...coat, tint: shade(coat.tint!, 0.92 + (i % 3) * 0.06), cell: 99, foot: 0 };
    m.quad(p(e, R, out), p(e, q, out), p(a, q, out), p(a, R, out), k);
    m.quad(p(e, q, 0), p(a, q, 0), p(a, q, out), p(e, q, out), k);
    m.quad(p(a, R, 0), p(e, R, 0), p(e, R, out), p(a, R, out), { ...k, tint: shade(k.tint!, 0.7) });
  }
}

/** A low arch in a wall of its own frame, shut with boards or only bricked in: who works here keeps things under stairs. */
function under(m: Mason, x: number, R: number, spring: number, door: boolean) {
  const p = (a: number, q: number, z: number): P => [x - Math.cos(a) * q, spring + Math.sin(a) * q, z],
    k: Coat = { ...stone, tint: 0xb0b5b0, solid: false, cell: 99, foot: 0 },
    fill: Coat = door ? { tex: 'plank', tint: 0x8d8a84, solid: false, cell: 99 } : { ...stone, tint: 0x5f6664, solid: false, cell: 99, foot: 0 };
  m.quad([x - R, 0, 0.02], [x + R, 0, 0.02], [x + R, spring, 0.02], [x - R, spring, 0.02], fill);
  m.poly(Array.from({ length: 9 }, (_, i) => p(Math.PI - (i / 8) * Math.PI, R, 0.02)), fill);
  for (const s of [-1, 1]) m.box(x + s * (R + 0.15), 0, 0.07, 0.3, spring, 0.14, k, 'bnt');
  for (let i = 0; i < 8; i++) {
    const [a, e] = [(i / 8) * Math.PI, ((i + 1) / 8) * Math.PI];
    m.quad(p(e, R, 0.14), p(e, R + 0.3, 0.14), p(a, R + 0.3, 0.14), p(a, R, 0.14), { ...k, tint: shade(k.tint!, 0.92 + (i % 3) * 0.06) });
    m.quad(p(a, R, 0), p(e, R, 0), p(e, R, 0.14), p(a, R, 0.14), k);
  }
  if (!door) return;
  for (const y of [0.5, spring]) m.box(x, y, 0.05, R * 1.8, 0.12, 0.05, deco(iron), 'n');
  turned(m, x + R * 0.55, 0.95, 0.09, [[0, 0.05], [0.09, 0.05]], 6, deco(iron));
}

/** What carries the stair: brick arches that climb with it, over the water, and the steam showing through. */
function flying(m: Mason, clear: boolean) {
  const deck = (x: number) => Math.min(18, QUAY + ((9.4 - x) / 20.4) * 11),
    [near, back] = [-12.16, -15.4],
    legs = [2.6, -4, -10.8, -17.2],
    T_ = 0.65,
    side = { ...stone, solid: 'stone', tint: 0xb6bbb4 } as Coat,
    face = (a: number, e: number, lo0: number, lo1: number) => m.quad([a, lo0, near], [e, lo1, near], [e, deck(e) - 0.05, near], [a, deck(a) - 0.05, near], { ...side, foot: 0 });
  legs.forEach((x, i) => {
    const top = deck(x + T_) - 0.6;
    m.box(x, 0, (near + back) / 2, T_ * 2, top, near - back, { ...side, foot: 0.4 }, 'nbt');
    if (clear) (kept(m, [x - T_, near], [x + T_, near]), kept(m, [x + T_, near], [x + T_, back]), kept(m, [x - T_, back], [x - T_, near]));
    else m.box(x, LEVEL - 0.1, (near + back) / 2, T_ * 2 + 0.06, 0.7, near - back + 0.06, deco({ ...side, tint: RED.stain }), 'nbt');
    face(x - T_, x + T_, top, top);
    const next = legs[i + 1];
    if (next === undefined) return;
    const [e, w] = [x - T_, next + T_],
      n = 8,
      at = (k: number): [number, number] => {
        const t = k / n,
          q = mix(e, w, t),
          lift = Math.sqrt(1 - (2 * t - 1) ** 2);
        return [q, deck(q) - 4.1 + lift * 3.4];
      };
    for (let k = 0; k < n; k++) {
      const [[a, ya], [q, yq]] = [at(k), at(k + 1)];
      face(q, a, yq, ya);
      m.quad([q, yq, back], [a, ya, back], [a, ya, near], [q, yq, near], { ...side, tint: 0x6f7675, foot: 0 });
    }
  });
}

/** The low bridge across the race, in front of the fall. */
function bridge(m: Mason) {
  const [n, s] = RACE,
    X = 6.6,
    w = 2.6,
    long = s - n,
    N = 12,
    top = (t: number) => QUAY + Math.sin(t * Math.PI) * 1.15,
    under = (t: number) => {
      const k = (t * 3) % 1,
        i = Math.min(2, Math.floor(t * 3)),
        edge = 0.42 / (long / 3),
        q = (k - edge) / (1 - 2 * edge);
      return q <= 0 || q >= 1 ? 0 : LEVEL + 0.15 + Math.sqrt(1 - (2 * q - 1) ** 2) * (i === 1 ? 2.1 : 1.35);
    },
    z = (t: number) => s - t * long;
  for (let i = 0; i < N; i++) {
    const [a, e] = [i / N, (i + 1) / N];
    m.quad([X - w / 2, top(a), z(a)], [X + w / 2, top(a), z(a)], [X + w / 2, top(e), z(e)], [X - w / 2, top(e), z(e)], paving);
    for (const k of [-1, 1]) beam(m, [X + k * (w / 2 - 0.1), top(a) + 0.16, z(a)], [X + k * (w / 2 - 0.1), top(e) + 0.16, z(e)], 0.36, 0.42, { ...pale, cell: 99 });
  }
  // Its sides, and what one sees under it: cut where the arches begin and end.
  const ts = Array.from({ length: 3 }, (_, i) => i).flatMap((i) => {
    const edge = 0.42 / long;
    return [i / 3, i / 3 + edge, ...[0.08, 0.25, 0.5, 0.75, 0.92].map((q) => i / 3 + edge + q * (1 / 3 - 2 * edge)), (i + 1) / 3 - edge];
  });
  ts.push(1);
  for (let i = 1; i < ts.length; i++) {
    const [a, e] = [ts[i - 1], ts[i]],
      solid = i % 8 === 1 || i % 8 === 0,
      [ua, ue] = solid ? [0, 0] : [Math.max(LEVEL, under(a + 1e-6)), Math.max(LEVEL, under(e - 1e-6))],
      coat: Coat = { ...stone, tint: 0xb0b5ae, cell: 99, foot: 0 };
    for (const k of [-1, 1]) {
      const x = X + (k * w) / 2,
        q: P[] = k > 0 ? [[x, ua, z(a)], [x, ue, z(e)], [x, top(e), z(e)], [x, top(a), z(a)]] : [[x, ue, z(e)], [x, ua, z(a)], [x, top(a), z(a)], [x, top(e), z(e)]];
      m.quad(q[0], q[1], q[2], q[3], coat);
    }
    if (!solid) m.quad([X - w / 2, ue, z(e)], [X + w / 2, ue, z(e)], [X + w / 2, ua, z(a)], [X - w / 2, ua, z(a)], { ...coat, tint: 0x6c7372 });
  }
  for (const i of [1, 2]) m.box(X, 0, z(i / 3), w + 0.5, LEVEL + 0.35, 0.95, { ...stone, tint: blend(stone.tint!, RED.stain, 0.6), cell: 3 }, 'b');
}

/** Flat boards on trestles, a hook here and there, and who worked here: hands, all of it. */
function wares(m: Mason) {
  // Laid by before a holiday: boots, none of them pairs. Undyed linen over the rail.
  m.at(15.4, QUAY, 14.7, Math.PI, () => {
    const q = chance(m, 5, 5, 5, 5);
    m.hand(0, 0, 0.3, 0, () => {
      m.box(0, 0.44, 0, 5, 0.1, 0.62, { ...timber, solid: 'wood' });
      for (const x of [-2.1, 0, 2.1]) m.box(x, 0, 0, 0.14, 0.44, 0.5, deco(timber), 'b');
      for (let i = 0; i < 7; i++) m.at(-2.1 + i * 0.7, 0.54, 0, (q() - 0.5) * 1.2, () => {
        const tint = [0x4e5254, 0x6a6660, 0x7c4438, 0x4e5254, 0x5c625e, 0x6a6660, 0x44484a][i],
          s = 0.8 + q() * 0.5;
        m.box(0, 0, 0.06 * s, 0.15 * s, 0.13 * s, 0.34 * s, deco({ tint }), 'b');
        m.box(0, 0.12 * s, -0.04 * s, 0.14 * s, 0.28 * s, 0.16 * s, deco({ tint: shade(tint, 0.85) }), 'b');
      });
    });
    for (const x of [-3, 3]) m.box(x, 0, -0.3, 0.12, 2.1, 0.12, { ...timber, solid: false }, 'b');
    m.bar([-3.2, 2.05, -0.3], [3.2, 2.05, -0.3], 0.045, deco(timber), 5);
    for (const [x, w, h] of [[-2.2, 0.8, 1.1], [-1.1, 0.7, 0.8], [0.4, 1, 1.3], [1.7, 0.8, 0.9]]) m.quad([x - w / 2, 2.05 - h, -0.22], [x + w / 2, 2.05 - h, -0.22], [x + w / 2 + 0.02, 2.07, -0.24], [x - w / 2 - 0.02, 2.07, -0.24], deco({ tex: 'dyed', tint: 0xcdc7b8, double: true }));
  });
  for (const [x, z] of [[5, 13.6], [5, 6.8], [5, -10.9]] as const) m.hand(x, QUAY, z, 0, () => turned(m, 0, 0, 0, [[0, 0.3], [0.5, 0.22], [0.62, 0.36], [0.78, 0.34]], 8, { ...iron, tint: 0x6c7274 }));
  tube(m, [[5, QUAY + 0.35, 13.6], [4.4, QUAY + 0.1, 13.8], [3.85, QUAY - 0.2, 13.9], [3.6, 5.6, 14], [3.5, 1, 14.2]], 0.05, deco({ tex: 'twist', tint: 0xb9b4a6 }), { n: 5 });
}

/** Sluice Head. */
export const sluicehead: Shape = (m, r) => {
  const clear = drained(r),
    tone = toneOf(clear),
    [N, S] = RACE;
  r.floor({ ...d.floor, tint: 0x7c8584, cell: 8 });
  for (const s of ['n', 's', 'e', 'w'] as const) r.wall(s, { ...stone, tint: s === 'e' ? 0xa8aba6 : 0xb4bab4, cell: s === 'e' ? 2.4 : 5 }, { reveal: paving });
  r.ceiling({ ...flat(0x6c7476, 0.5), solid: 'stone' });
  vault(m, tone);
  steam(m, r, 'n', tone, { y0: 7, y1: 22.6, w: 2.1, h: 1.05 });
  // By the fall one still sees the bricks, and that they are red with it.
  steam(m, r, 'e', tone, { y0: 7, y1: 22.6, w: 2.2, h: 1.35, glow: 0.72, on: { ...stone, solid: false, foot: 0, cell: 99 } });
  steam(m, r, 'w', tone, { y0: 5.4, y1: 23, x0: -15.2, x1: 15.2, w: 3, h: 1.35 });

  /* In the steam: more of the works than anybody has counted, going away. */
  const dim = (k: number) => (x: number, y: number) => blend(tone(x, y, -15.4), 0x44545a, k),
    far = shapes(m, r, 'n');
  far.band(arcade([-20, -14.7, -9.4, -1.4, 6.6, 12, 17.4], 1.2, 6, 11.8, 16.2), dim(0.16), 3.6);
  far.band(arcade([-28, -12, 4, 20], 2.2, 6, 13.6, 23), dim(0.34), 3.6);

  bay(m, r, 'dy-19', tone, { to: [-20.4, -11.6], ends: 'l' });
  // And what the stair climbs along, from the quay to the door.
  colonnade(m, r, 'n', { at: Array.from({ length: 9 }, (_, i) => -11.9 + i * 3.4), base: (x) => Math.min(18, QUAY + Math.max(0, (9.4 - x) / 20.4) * 11), tone, far, fine: 5 });
  along(m, r, 'n', () => {
    // On the landing the wall goes on as far as the corner.
    const near = blend(0xa2a8a2, tone(18, QUAY, -15.4), 0.1);
    m.box(19.5, QUAY, 0.04, 7.8, 0.85, 0.08, { ...stone, tint: near, solid: false, cell: 4, foot: 0 }, 'nb');
    m.box(19.5, QUAY + 0.84, 0.08, 7.8, 0.12, 0.16, { ...pale, solid: false }, 'n');
  });

  /* The way out to the Treadles: ring in ring, into green dark. */
  const out = shapes(m, r, 'w'),
    dusk = (k: number) => (u: number, y: number) => blend(tone(-23.4, y, -u), 0x33474c, k);
  for (const s of [-1, 1]) {
    out.band(arcade(s < 0 ? [-15.6, -11.4, -7.2] : [7.2, 11.4, 15.6], 0.9, 5, 12.4, 15.4), dusk(0.22), 3.6);
    out.band(arcade(s < 0 ? [-17, -9.4] : [9.4, 17], 1.6, 5, 10, 14.4), dusk(0.42), 3.6);
  }
  // And over there, for whoever stands at the top of the stair, a window on more of it.
  out.band(arcade([8.6, 11.9, 15.2], 0.5, 17.6, 19.4, 21.8), dusk(0.3), 3);
  for (const [R, tint] of [[6.4, 0x4c6164], [5.5, 0x3d5357], [4.6, 0x2f454a], [3.7, 0x22373d], [2.8, 0x172a31]] as const) out.round(-0.3, 4.2 + (6.4 - R) * 0.3, R, R, tint, 14);
  along(m, r, 'w', () => {
    for (let i = 0; i < 13; i++) {
      const [a, e] = [(i / 13) * Math.PI, ((i + 1) / 13) * Math.PI],
        p = (t: number, q: number, z: number): P => [-0.3 - Math.cos(t) * q, 4.2 + Math.sin(t) * q, z],
        k: Coat = { ...stone, tint: shade(0x8c9493, 0.9 + (i % 3) * 0.07), cell: 99, solid: false, foot: 0 },
        R = i % 2 ? 7.5 : 7.8;
      m.quad(p(a, 6.3, 0.5), p(e, 6.3, 0.5), p(e, R, 0.5), p(a, R, 0.5), { ...k, double: true });
      m.quad(p(a, 6.3, 0), p(e, 6.3, 0), p(e, 6.3, 0.5), p(a, 6.3, 0.5), { ...k, double: true, tint: shade(k.tint!, 0.7) });
      m.quad(p(a, R, 0), p(e, R, 0), p(e, R, 0.5), p(a, R, 0.5), { ...k, double: true });
    }
  });

  /* Quay, landing and the slope. */
  const wall: Coat = { ...stone, tint: 0xacb1ab },
    tide = (x0: number, z0: number, x1: number, z1: number) => {
      // What it has left at the waterline, on anything that stands in it.
      if (clear) return kept(m, [x0, z0], [x1, z1]);
      const l = Math.hypot(x1 - x0, z1 - z0),
        [nx, nz] = [-(z1 - z0) / l, (x1 - x0) / l],
        o = 0.02;
      m.quad([x0 + nx * o, LEVEL - 0.4, z0 + nz * o], [x1 + nx * o, LEVEL - 0.4, z1 + nz * o], [x1 + nx * o, LEVEL + 0.62, z1 + nz * o], [x0 + nx * o, LEVEL + 0.62, z0 + nz * o], { ...stone, tint: 0x9a4a3c, solid: false, cell: 3, foot: 0 });
    };
  m.box(13.7, 0, (S + 15.4) / 2, 19.4, QUAY, 15.4 - S, wall, 'bse', paving);
  m.box(13.7, 0, (N - 15.4) / 2, 19.4, QUAY, 15.4 + N, wall, 'bne', paving);
  tide(23.4, S, 4, S);
  tide(4, N, 23.4, N);
  tide(4, -15.4, 4, N);
  tide(4, 5.8, 4, 15.4);
  if (clear) {
    // Round the pool as well, up to the way out and on from it.
    kept(m, [-23.4, 15.4], [-23.4, 7.9], 0.07);
    kept(m, [-23.4, -7.3], [-23.4, -15.4], 0.07);
    kept(m, [4, 15.4], [-23.4, 15.4], 0.05);
    kept(m, [-23.4, -15.4], [4, -15.4], 0.05);
    kept(m, [23.4, N], [23.4, S], 0.05);
  }
  // A kerb, so that the edge can be read from anywhere.
  for (const [x, z, w, q] of [[15.6, S + 0.2, 15.6, 0.4], [15.6, N - 0.2, 15.6, 0.4], [4.2, 10.6, 0.4, 9.6]] as const) m.box(x, QUAY - 0.02, z, w, 0.14, q, { ...pale, cell: 3 }, 'b');
  const slope = (z0: number, z1: number) => {
    m.quad([-17, 0.02, z1], [4, QUAY, z1], [4, QUAY, z0], [-17, 0.02, z0], { ...pale, tint: 0xb4b9b4, cell: 2.4 });
    m.quad([-17, 0, z1], [4, 0, z1], [4, QUAY, z1], [-17, 0.02, z1], wall);
    m.quad([4, 0, z0], [-17, 0, z0], [-17, 0.02, z0], [4, QUAY, z0], wall);
    for (let i = 1; i < 14; i++) {
      // Slats across it, for feet and for wheels.
      const x = -17 + i * 1.5;
      m.box(x, ((x + 17) / 3) - 0.04, (z0 + z1) / 2, 0.16, 0.1, z1 - z0 - 0.5, deco({ ...pale, tint: 0x8c9290 }), 'bns');
    }
  };
  slope(0.2, 5.8);
  {
    const Z = 5.6,
      at = (x: number, up: number): P => [x, ((x + 17) / 21) * QUAY + up, Z];
    for (let i = 0; i <= 8; i++) {
      const x = -16.6 + i * 2.55;
      m.hand(x, ((x + 17) / 21) * QUAY, Z, 0, () => m.bar([0, 0, 0], [0, 1.15, 0], 0.05, deco({ ...iron, tint: 0xa8a48f }), 5));
    }
    tube(m, [at(-17, 0.5), at(-16.6, 0.92), at(-6, 0.92), at(4, 0.92), [4.7, QUAY + 0.9, Z], [4.9, QUAY + 0.5, Z]], 0.055, { tex: 'iron', tint: 0xe2dcc4, solid: 'metal', cell: 4 }, { n: 6 });
  }
  bridge(m);

  /* The two ways up. */
  shelf(m, [-17.4, 18, -13.8], [-11, 18, -13.8], 3.2, { rail: 'r', coat: { ...stone, cell: 4 }, top: pale });
  rail(m, [-17.3, 18, -15.2], [-17.3, 18, -12.42]);
  flight(m, [9.4, QUAY, -13.8], [-11, 18, -13.8], 3.2, { rail: 'l', coat: { ...stone, cell: 4 }, top: pale, thick: 0.5 });
  flying(m, clear);
  m.quad([2.6, QUAY, -12.17], [9.4, QUAY, -12.17], [9.4, QUAY + 0.1, -12.17], [2.6, 10.6, -12.17], { ...stone, tint: 0xb6bbb4, foot: 0 });
  // Along the wall beside it, the pipe that all of this steam is supposed to be in.
  const pipe = (x: number, up = 1.7): P => [x, QUAY + ((9.4 - x) / 20.4) * 11 + up, -15.18];
  tube(m, [[13.6, QUAY + 0.1, -15.18], [13.6, QUAY + 1.4, -15.18], [13, QUAY + 1.72, -15.18], [9.4, QUAY + 1.72, -15.18], pipe(8.6), pipe(-1), pipe(-10.4), [-11.2, 21.6, -15.18], [-11.2, 22.3, -15.18]], 0.13, { ...d.copper, tint: 0xb3a79a, solid: false, cell: 99 }, { n: 7 });
  for (const x of [8, 4.6, 1.2, -2.2, -5.6, -9]) {
    const q = pipe(x);
    m.box(x, q[1] - 0.17, -15.27, 0.07, 0.34, 0.25, deco({ ...iron, tint: 0x8a908e }), 'n');
  }
  flight(m, [9.2, QUAY, 9.3], [20, 14, 9.3], 3, { foot: QUAY, rail: 'l', coat: { ...stone, cell: 4 }, top: paving });
  m.box(21.7, QUAY, 9.3, 3.4, 7, 3.6, { ...stone, cell: 4 }, 'eb', paving);
  rail(m, [20.1, 14, 7.6], [23.3, 14, 7.6]);
  rail(m, [9.6, QUAY + 0.26, 10.7], [20, 14, 10.7]);
  rail(m, [20.15, 14, 11], [23.3, 14, 11]);
  m.at(14.6, QUAY, 7.8, Math.PI, () => {
    under(m, -3, 1.1, 1.7, true);
    under(m, 0.5, 0.75, 1, false);
  });
  portal(m, r, 'dy-17', { tint: 0x9aa09d });
  portal(m, r, 'dy-19', { tint: 0xe4dfd0, lamp: 14 });
  portal(m, r, 'dy-sluice', { tint: 0x9aa09d, lamp: 12 });

  // The hoist for the old sluice. From the landing in Tidemark
  // the weight and the pulley stand out against the steam. Three
  // iron teeth still trail the colours the gate used to hold back.
  const winch = { ...iron, tint: 0xd48543, glow: 0.68 };
  const centre: P = [-14.7, 18.2, -7.1];
  for (const x of [-16.3, -13.1]) {
    m.bar([x, 18.2, -7.1], [x, over(-7.1), -7.1], 0.13, iron, 9);
    m.bar([x, 18.2, -7.1], centre, 0.17, iron, 9);
    m.bar([x, 18.2, -7.1], [x, 10.8, -7.1], 0.092, iron, 8);
  }
  m.bar([-14.7, 18.2, -7.8], [-14.7, 18.2, -6.4], 0.43, winch, 16);
  for (let i = 0; i < 40; i++) {
    const dot = (j: number, z: number): P => [-14.7 + Math.sin(j * tau / 40) * 1.58, 18.2 + Math.cos(j * tau / 40) * 1.58, z];
    for (const z of [-7.39, -6.81]) m.bar(dot(i, z), dot(i + 1, z), 0.135, winch, 7);
    if (i % 5 === 0) m.bar(centre, dot(i, -7.1), 0.105, iron, 8);
  }
  m.box(-14.7, 10.6, -7.1, 4.35, 0.42, 0.72, timber);
  for (const [i, tint] of [0xe44a31, 0xe8ab32, 0x4675ad].entries()) {
    const x = -16.1 + i * 1.4, height = 3.3 - i * 0.42;
    m.box(x, 10.6 - height, -7.1, 1.18, height, 0.34, timber, 't');
    m.box(x, 10.6 - height, -7.1, 1.21, 0.78, 0.38, { ...iron, tint, glow: 0.6 }, 't');
  }
  m.lamp(-14.6, 18.1, -8.6, 0xffbe80, 9.4, 3.2);
  // The cage of the race. Three bent ribs throw the height of the
  // flying stair into relief. The old flood line catches on their feet.
  for (const [x, top] of [[-9, 19.9], [-2.7, 19.8], [3.8, 19.6]]) {
    const rib: P[] = [[x, LEVEL - 0.4, 13.5], [x, 10.1, 13.5], [x, 14, 11.2],
      [x, top - 1.6, 7], [x, top, 1], [x, top, -4], [x, top - 1.2, -11.5], [x, top - 2.6, -15.4]];
    tube(m, rib, 0.28, { ...iron, tint: 0x664744, glow: 0.34, solid: 'metal' }, { n: 10 });
    for (const y of [MARK, 9.6]) turned(m, x, y, 13.5, [[0, 0.33], [0.06, 0.48], [0.38, 0.48], [0.46, 0.32]], 14,
      { ...iron, tint: y === MARK ? 0xbd412e : 0xa77d5c, glow: 0.44 });
    m.bar([x, LEVEL - 0.6, 13.5], [x, 8.6, 15.4], 0.45, { ...stone, tint: 0x853b37 }, 10);
  }
  /* Three mouths. Out of the big one it still comes; the other two have been shut, and somebody has leant on them. */
  along(m, r, 'e', () => {
    mouth(m, FALL, MOUTH, 3.8, { ...stone, tint: 0x9a9e9a }, 18);
    mouth(m, 5, 10.4, 1.15, { ...stone, tint: 0x9a9e9a }, 12, 0.3, 0.35);
    // What has run down under it since there was a wall.
    if (!clear) for (const [x, w, y] of [[FALL, 5.4, 5], [FALL - 3.5, 1.2, 8], [FALL + 3.6, 1, 9.2]]) m.quad([x - w * 0.42, y, 0.03], [x + w * 0.46, y, 0.03], [x + w / 2, MOUTH - 2.4, 0.03], [x - w / 2, MOUTH - 2.4, 0.03], { ...stone, tint: 0xa04432, solid: false, foot: 0, cell: 3 });
    // And all of it since, with the two edges it kept to.
    else {
      const [top, foot] = [MOUTH - 1.6, LEVEL - 0.4],
        [q0, q1] = [4.05, 4.5],
        red: Coat = { ...stone, solid: false, foot: 0, cell: 3 },
        crust: Coat = { tex: 'plain', tint: 0xffdccc, glow: 0.6, solid: false, cell: 99, foot: 0 },
        half = (y: number) => mix(q1, q0, (y - foot) / (top - foot));
      for (const [y0, y1, k] of [[foot, 8, 1], [8, 11.6, 0.93], [11.6, top, 0.84]] as const) m.quad([FALL - half(y0), y0, 0.05], [FALL + half(y0), y0, 0.05], [FALL + half(y1), y1, 0.05], [FALL - half(y1), y1, 0.05], { ...red, tint: shade(KEPT, k), glow: 0.9 });
      for (const s of [-1, 1]) {
        const at = (y: number, o: number): P => [FALL + s * (half(y) + o), y, 0.09],
          q: P[] = [at(foot, -0.06), at(foot, 0.06), at(top, 0.06), at(top, -0.06)];
        m.quad(...((s > 0 ? q : [q[1], q[0], q[3], q[2]]) as [P, P, P, P]), crust);
      }
    }
  });
  const hole = shapes(m, r, 'e'),
    lit = (q: number, y0: number, y1: number, tint: number) => hole.band([[FALL - q, y1, y1], [FALL - q * 0.8, y0, y1], [FALL + q * 0.8, y0, y1], [FALL + q, y1, y1]], tint);
  for (const [R, y, tint] of [[3.82, MOUTH, clear ? 0x55666a : 0x8a3428], [3, MOUTH + 0.45, clear ? 0x3c4c52 : 0x5c2220], [2.1, MOUTH + 0.85, clear ? 0x28363c : 0x341418]] as const) hole.round(FALL, y, R, R, tint, 16);
  // And what comes along in there: near and bright, far and less.
  lit(3, MOUTH - 2.4, MOUTH - 1.1, clear ? 0x7f9c9a : 0xa83a28);
  lit(3.3, MOUTH - 2.6, MOUTH - 1.75, clear ? 0xa4bebb : 0xe0522f);
  along(m, r, 'n', () => mouth(m, 18, 10.4, 1.15, { ...stone, tint: 0x9a9e9a }, 12, 0.3, 0.35));
  const lid = (x: number, y: number, dye: 'blue' | 'yellow') => {
    const tint = d.dyes[dye].stain;
    m.poly(Array.from({ length: 12 }, (_, i): P => [x - Math.sin((i / 12) * tau) * 1.12, y + Math.cos((i / 12) * tau) * 1.12, clear ? 0.03 : 0.2]), { ...iron, tint: clear ? 0x1e262a : blend(0x7c8486, tint, 0.3), solid: false });
    if (!clear) for (const s of [-0.6, 0.6]) m.box(x + s, y - 0.9, 0.24, 0.14, 1.9, 0.1, deco(iron), 'n');
    m.quad([x - 0.16, y - 3.3, 0.03], [x + 0.2, y - 3.3, 0.03], [x + 0.42, y - 1, 0.03], [x - 0.46, y - 1, 0.03], deco({ ...stone, tint: blend(0x7f8787, tint, 0.75), foot: 0 }));
  };
  along(m, r, 'e', () => lid(5, 10.4, 'yellow'));
  along(m, r, 'n', () => lid(18, 10.4, 'blue'));

  /* The wheel, and what holds it. */
  if (!clear) m.with(wheelFrame(), () => greatWheel(m, RED.stain));
  m.at(WHEEL.at[0], 0, WHEEL.at[2], WHEEL.yaw, () => {
    const y = WHEEL.at[1],
      BALK = 8.75;
    for (const s of [-1, 1]) {
      const z = s * 1.95;
      // One balk from quay to landing, and a post under each end of it: nothing stands in the water, so nothing stands before the fall, and from the pool the bridge hides the balk.
      m.box(0, BALK, z, 14.2, 0.62, 0.62, { ...timber, cell: 3 });
      for (const f of [-6.5, 6.6]) {
        m.box(f, QUAY, z, 0.62, BALK - QUAY, 0.62, { ...timber, cell: 2 }, 'tb');
        m.box(f, QUAY, z, 0.95, 0.3, 0.95, { ...stone, cell: 99 }, 'b');
        beam(m, [f, BALK - 1.1, z], [f - Math.sign(f) * 1.2, BALK + 0.05, z], 0.3, 0.34, deco(timber));
      }
      // The bearing stands on a chair of its own, so that the balk can lie low and leave the fall alone.
      for (const f of [-1, 1]) beam(m, [f * 1.15, BALK + 0.62, z], [f * 0.32, y - 0.3, z], 0.34, 0.4, timber);
      // Wide enough to stand on: on the way from the balk to the axle it is the step in between.
      m.box(0, y - 0.62, z, 1.7, 0.3, 0.9, iron);
      m.bar([0, y, z - 0.45], [0, y, z + 0.45], 0.42, { ...iron, tint: 0x747a7c }, 9);
    }
  });
  r.mark('wheel', 11.4, QUAY + 1.6, -0.4);

  /* Water. */
  const look = clear ? { murk: 0.35, mirror: 0x9db8b0 } : { murk: 0.86, dye: 'red' as const, mirror: 0x952725, glow: 0.34 },
    color = clear ? 0x3f6e6a : 0x892628;
  // The cart road is a lock. At the foot it widens to let the cart swing round to the
  // shutter. When the Left Treadle empties it takes the lock too, down to the paving.
  // The two coping stones run out where the road itself has risen above the race.
  const crest = LEVEL + 0.2,
    end = -17 + 3 * crest,
    cheek = (x0: number, z0: number, x1: number, z1: number) => {
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      m.box(x, 0, z, x1 - x0, crest - 0.24, z1 - z0, wall, 'tb');
      m.box(x, crest - 0.24, z, x1 - x0, 0.24, z1 - z0, { ...pale, cell: 2 }, 'b');
    };
  cheek(-23.4, 5.8, end, 6.4);
  cheek(-23.4, -3, -17, -2.4);
  cheek(-17, -3, -16.4, -0.4);
  cheek(-17, -0.4, end, 0.2);
  const reach = (x0: number, z0: number, x1: number, z1: number) =>
    r.water((x0 + x1) / 2, LEVEL, (z0 + z1) / 2, x1 - x0, z1 - z0, LEVEL, color, { ...look, flow: [-1.1, 0] });
  if (r.flag('#treadler')) {
    reach(-23.4, -15.4, -16.7, -2.7);
    reach(-16.7, -15.4, end, -0.1);
    reach(-23.4, 6.1, end, 15.4);
    reach(end, -15.4, 4, 15.4);
  } else reach(-23.4, -15.4, 4, 15.4);
  r.water(13.7, LEVEL, (N + S) / 2, 19.4, S - N, LEVEL, color, { ...look, foam: true, flow: [-1.1, 0] });

  /* Light: the red, what the water hands on of it, and the pale of the steam from the north west. */
  const glow = clear ? 0xc4dcd8 : 0xff6a44;
  m.lamp(19, 10, FALL, glow, 28, clear ? 2.4 : 6);
  m.lamp(17, 6.4, FALL, glow, 17, clear ? 1.2 : 3.4);
  m.lamp(2, 6.6, -4, glow, 17, clear ? 0.8 : 1.6);
  m.lamp(-10, 6.6, -2, glow, 18, clear ? 0.6 : 1);
  r.halo(20.6, 9.5, FALL, glow, 15, 0.48, 0.04);
  m.lamp(10, 10.8, -4.7, glow, 14, clear ? 1.8 : 4.6);
  r.mist(17, LEVEL - 0.13, FALL - 1.35, 12, 5, 9, clear ? 0xb2e8dc : 0xff683d, 0.042);
  r.mist(-6, LEVEL - 0.2, 1, 20, 1.9, 23, clear ? 0x8cc8ca : 0xd43b22, 0.018);
  m.lamp(-12, 19, -8, 0xc2d2d4, 32, 2.5);
  m.lamp(8, 17, 2, 0xc8d4d0, 30, 1.3);
  m.lamp(9, 12, 10, 0xe6e4d8, 22, 1.8);
  m.lamp(-14, 4, 3, 0x7fa8a4, 14, 0.8);
  d.light(m, r, 4.9, QUAY, -0.4, { kind: 'post', yaw: 0.8, reach: 12, power: 2 });
  d.light(m, r, 9.6, QUAY, -10.9, { kind: 'post', yaw: -2.4, reach: 12, power: 2 });
  d.light(m, r, 18.7, QUAY + 2.5, 15.35, { kind: 'wall', yaw: Math.PI, reach: 12, power: 2.4 });
  d.light(m, r, 12, QUAY + 2.7, 15.35, { kind: 'wall', yaw: Math.PI, reach: 11, power: 1.9 });
  r.mist(19.6, LEVEL, FALL, 7, 4.6, 8, clear ? 0xcfdcd8 : 0xe0988a, 0.07);
  r.mist(-12, 13, -9, 22, 9, 12, 0xd8dcd2, 0.012);

  /* What hangs: linen that was never dyed. */
  for (const [x, z, y, w, long] of [[-13.4, 9.6, 16.6, 3.2, 8.4], [-7.6, 9.2, 17, 3.4, 9.2], [-1.4, 10, 16.4, 3, 7.4]] as const) {
    m.bar([x, y, z - 2.3], [x, y, z + 2.3], 0.12, deco(timber), 7);
    for (const s of [-1, 1]) m.bar([x, y, z + s * 2], [x, over(z + s * 2), z + s * 2], 0.035, deco(iron), 4);
    for (const [k, l] of [[1, long], [-1, long * 0.72]] as const) {
      const cloth = (dn: number, u: number): P => [x + k * (0.16 + Math.sin(u * 9 + dn * 0.25 + x) * 0.17 * Math.min(1, dn / 3)), y + 0.13 - dn, z + (u - 0.5) * w * (1 - 0.05 * Math.min(1, dn / 3))],
        rag: Coat = { tex: 'rag', tint: 0xf6eedc, glow: 0.55, solid: false };
      drape(m, 4, 7, (u, v) => cloth((1 - v) * (l - 1.1), u), rag, { wide: w, high: l });
      // It has been let down too far, once.
      drape(m, 4, 1, (u, v) => cloth(l - 1.1 * v - (v ? 0 : 0.1 * Math.sin(u * 14)), u), { ...rag, tint: clear ? 0xf04a34 : 0xd07058, glow: clear ? 0.75 : 0.55 }, { wide: w, high: 1.1 });
    }
  }
  // Lye has taken the glaze off every brick as far as the spray.
  m.dye(batch => {
    if (batch.tex !== 'vatbrick') return;
    batch.tex = 'leached';
    for (let i = 0; i < batch.uv.length; i++) batch.uv[i] *= 0.4;
  });
  wares(m);
  tap(m, r, 8, QUAY, 15.4, Math.PI);

  /* What the living half asks for. */
  r.mark('lint', -20, 0.1, 12.6);
  r.mark('red', 17.4, QUAY + 0.02, 5.4);
  r.mark('yellow', 21.4, QUAY + 0.02, 5);
  r.mark('blue', 18, QUAY + 0.02, -13.2);
  r.mark('embers', 17.4, QUAY + 5, 6);
  r.mark('wire', 20.4, QUAY + 2.1, -14.6);
  for (const [x, z] of [[21.6, 13], [21.4, -12.4]] as const) r.mark('den', x, QUAY, z);
  r.mark('eel', -10, 2, -8);
  for (const [x, z] of [[11, 4], [13, -12.6]] as const) r.mark('haunt', x, QUAY, z);
};
