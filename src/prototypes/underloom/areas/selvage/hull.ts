/** The stopped shuttle itself: deck, hull, the nets slung under it, and the still heddle it is moored to. */
import * as T from 'three';
import type { V3 } from '../../game/types';
import type { Coat, P } from '../mason';
import { farCard, giants } from '../../look/horizon';
import { cell } from './paint';
import { oak, tint, trim, type Kit } from './kit';

/** Half the width of the deck at each z, stern (+z) to bow. */
const beam: [number, number][] = [
  [34, 9],
  [26, 16],
  [12, 20],
  [-14, 20],
  [-27, 15],
  [-35, 7],
];
export function half(z: number) {
  for (let i = 1; i < beam.length; i++) {
    const [z0, w0] = beam[i - 1],
      [z1, w1] = beam[i];
    if (z >= z1 || i === beam.length - 1) return w0 + ((z - z0) / (z1 - z0)) * (w1 - w0);
  }
  return 7;
}
const KEEL = -4.6;
const keel = (z: number) => half(z / 0.9) * 0.76;
/** Square holes through the shuttle: the Eye, and the lodger's way in (which only goes through the bottom). */
export const eye = { x0: -12.4, x1: -8.6, z0: 17.6, z1: 21.4 };
const nook = { x0: -4.8, x1: -2.4, z0: 6, z1: 8.4 };

export function hull(k: Kit) {
  const { m } = k;
  const boards: Coat = { tex: 'plank', tint: 0x9a8264, uv: 3, solid: 'wood', cell: 2.2 },
    bottom: Coat = { tex: 'tar', tint: 0xc2a884, glow: 0.3, solid: 'wood', cell: 3 };
  const cuts = [...new Set([34, 26, 12, 0, -14, -27, -35, eye.z0, eye.z1])].sort((a, b) => b - a);
  for (let i = 1; i < cuts.length; i++) {
    const s = cuts[i - 1],
      n = cuts[i];
    const strip = (a0: number, b0: number, a1: number, b1: number) => m.quad(
      [a0, 0, s], [b0, 0, s], [b1, 0, n], [a1, 0, n], boards
    );
    if (s === eye.z1) {
      strip(-half(s), eye.x0, -half(n), eye.x0);
      strip(eye.x1, half(s), eye.x1, half(n));
    } else strip(-half(s), half(s), -half(n), half(n));
  }
  const low = [...new Set([...beam.map((b) => b[0] * 0.9), 0, eye.z0, eye.z1, nook.z0, nook.z1])].sort((a, b) => b - a);
  for (let i = 1; i < low.length; i++) {
    const s = low[i - 1],
      n = low[i];
    const strip = (a0: number, b0: number, a1: number, b1: number) => m.quad(
      [a1, KEEL, n], [b1, KEEL, n], [b0, KEEL, s], [a0, KEEL, s], bottom
    );
    const hole = s === eye.z1 ? eye : s === nook.z1 ? nook : null;
    if (hole) {
      strip(-keel(s), hole.x0, -keel(n), hole.x0);
      strip(hole.x1, keel(s), hole.x1, keel(n));
    } else strip(-keel(s), keel(s), -keel(n), keel(n));
  }
  // Sides: an upright strake, then in to the keel. Brass straps every few metres.
  const ring: [number, number][] = [...beam.map(([z, w]): [number, number] => [w, z]), ...[...beam].reverse().map(([z, w]): [number, number] => [-w, z])];
  const side: Coat = { tex: 'tar', tint: 0x8a7458, solid: 'wood', cell: 3 };
  const inward = ([x, z]: [number, number]): [number, number] => [x * 0.76, z * 0.9];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length],
      a = inward(p),
      b = inward(q);
    m.quad([p[0], -1.3, p[1]], [q[0], -1.3, q[1]], [q[0], 0, q[1]], [p[0], 0, p[1]], side);
    m.quad(
      [a[0], KEEL, a[1]], [b[0], KEEL, b[1]], [q[0], -1.3, q[1]], [p[0], -1.3, p[1]],
      { ...side, tint: 0xa98f6e, glow: 0.2, foot: 0.25 }
    );
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = Math.max(1, Math.round(len / 2.6)),
      at = (t: number, y = 0): P => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t];
    for (let j = 0; j < n; j++) {
      const mid = at((j + 0.5) / n);
      // Gaps: the stern jetty, the way up from the nets, and the bow.
      if ((mid[2] > 33 && mid[0] > 1 && mid[0] < 7) || (mid[0] > 0 && mid[2] < -20 && mid[2] > -24) || (mid[2] < -34 && Math.abs(mid[0]) < 5)) continue;
      const rise = k.pick(0.44, 0.58);
      k.along(
        at(j / n), at((j + 1) / n),
        (l) => m.box(
          l / 2, -0.35, 0, l + 0.1, rise + 0.35, 0.42, { ...side, tint: 0x6f5a44, cell: 9 }, 'b',
          { ...boards, tint: 0xb09a78, cell: 9 }
        )
      );
      if (j % 2) {
        const c = at(j / n),
          d = inward([c[0], c[2]]),
          strap: Coat = { tex: 'brass', tint: tint.brass, solid: false, cell: 9 };
        k.beam([c[0], rise + 0.02, c[2]], [c[0], -1.3, c[2]], 0.2, 0.5, strap, '');
        k.beam([c[0], -1.3, c[2]], [d[0], KEEL - 0.04, d[1]], 0.16, 0.1, strap, '');
      }
    }
  });
  well(k);
  lodging(k);
  nets(k);
  jetty(k);
}

/** The Eye: a hole right through the deck where the weft used to run. Now it is how you get below. */
function well(k: Kit) {
  const { m } = k,
    x = (eye.x0 + eye.x1) / 2,
    z = (eye.z0 + eye.z1) / 2,
    w = eye.x1 - eye.x0,
    h = -KEEL;
  const lining: Coat = { tex: 'brass', tint: 0x8f7a56, solid: 'metal', cell: 2.4, uv: 2 };
  m.at(x, KEEL, z, 0, () => {
    for (let i = 0; i < 4; i++) m.at(
      0, 0, 0, (i * Math.PI) / 2,
      () => m.quad([-w / 2, 0, -w / 2], [w / 2, 0, -w / 2], [w / 2, h, -w / 2], [-w / 2, h, -w / 2], lining)
    );
  });
  // Coping you can sit on, open to the north where the boards are worn.
  const cope: Coat = { tex: 'slab', tint: tint.pale, cell: 2 };
  m.box(x, 0, eye.z1 + 0.22, w + 0.9, 0.5, 0.45, cope, 'b');
  m.box(eye.x0 - 0.22, 0, z, 0.45, 0.5, w, cope, 'b');
  m.box(eye.x1 + 0.22, 0, z, 0.45, 0.5, w, cope, 'b');
  for (const s of [-1, 1]) m.box(x + s * 1.75, 0, eye.z0 - 0.22, 1.25, 0.5, 0.45, cope, 'b');
  // Ledges down the shaft, each a plain jump from the last.
  k.deck(x, -1.3, eye.z0 + 0.62, w, 1.24);
  k.deck(eye.x1 - 0.62, -2.8, z + 0.4, 1.24, 2.6);
  k.deck(x - 0.7, -4.3, eye.z1 - 0.62, 2.2, 1.24);
  // Winch: a frame, a drum wound with rope, and the cradle it lets down.
  for (const s of [-1, 1]) {
    k.beam([eye.x0 - 0.5, 0, z + s * 1.2], [eye.x0 - 0.1, 3.3, z + s * 0.25], 0.18, 0.18, oak);
    k.beam([eye.x0 - 1.5, 0, z + s * 0.9], [eye.x0 - 0.2, 3.0, z + s * 0.25], 0.14, 0.14, trim);
  }
  k.beam([eye.x0 - 0.3, 3.25, z], [x - 0.1, 3.6, z], 0.2, 0.24, oak);
  m.hold([eye.x0 - 0.1, 3.4, z], [x - 0.2, 3.72, z], 'rail');
  m.at(eye.x0 - 0.75, 1.15, z, 0, () => m.with(new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, -0.7), () => {
    m.lathe(
      0, 0, 0, [[0, 0.42], [0.1, 0.42], [0.12, 0.24], [1.28, 0.24], [1.3, 0.42], [1.4, 0.42]], 8,
      { tex: 'sv-wound', tint: tint.rope, uv: 1, solid: false }
    );
  }));
  m.bar([x - 0.3, 3.6, z], [x - 0.3, -5.2, z], 0.035, { tex: 'rope', tint: tint.rope, solid: false }, 4);
  // You can hang on it as far as the first ledges. Any lower, and dropping to the cradle would mean climbing back out.
  m.hold([x - 0.3, 3.3, z], [x - 0.3, -1.2, z], 'pole');
  k.lantern(x - 0.9, 3.4, z, { drop: 0.5, radius: 8, power: 1 });
  k.lantern(eye.x0 + 0.5, -2.4, eye.z0 + 0.6, { drop: 0.35, radius: 6.5, power: 1 });
  // Cradle.
  k.deck(x - 0.4, -6, z + 0.1, 2.1, 1.9);
  for (const s of [-1, 1]) m.bar(
    [x - 0.3, -5.2, z], [x - 0.4 + s * 1, -6, z + 0.1 + s * 0.9], 0.03, { tex: 'rope', tint: tint.rope, solid: false },
    3
  );
}

/** Someone lives inside the hull. They are out. */
function lodging(k: Kit) {
  const { m } = k,
    x0 = -7,
    x1 = 0.6,
    z0 = 3.4,
    z1 = 11,
    y = KEEL + 0.14,
    top = -1.2,
    inner: Coat = { tex: 'tar', tint: 0x7a6450, solid: 'wood', cell: 1.6 };
  const h = top - y;
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2;
  for (const [i, w, d] of [
    [0, x1 - x0, z1 - z0],
    [1, z1 - z0, x1 - x0],
    [2, x1 - x0, z1 - z0],
    [3, z1 - z0, x1 - x0],
  ])
    m.at(
      cx, y, cz, (i * Math.PI) / 2,
      () => m.quad([-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2], inner)
    );
  m.quad([x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1], inner);
  const floor: Coat = { tex: 'plank', tint: tint.board, solid: 'wood', cell: 1.8 };
  const lay = (a: number, b: number, c: number, d: number) => m.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], floor);
  lay(x0, x1, z0, nook.z0);
  lay(x0, x1, nook.z1, z1);
  lay(x0, nook.x0, nook.z0, nook.z1);
  lay(nook.x1, x1, nook.z0, nook.z1);
  for (const x of [x0 + 0.15, -3.2, x1 - 0.15]) k.beam([x, top - 0.1, z0], [x, top - 0.1, z1], 0.2, 0.22, trim, 'tb');
  k.lantern(-3.4, top - 0.1, 9.9, { drop: 0.3, radius: 7, power: 0.5 });
  // By the tallies, where it is needed.
  k.lantern(-0.7, top - 0.1, 5.5, { drop: 0.5, radius: 7.5, power: 3.4 });
  // Bed, table for one, washing, and a wall of tallies.
  m.box(-5.9, y, 4.6, 1.9, 0.34, 1.1, { tex: 'quilt', tint: 0xc4553f, solid: 'cloth', uv: 1.6 }, 'b');
  m.box(-6.6, y + 0.34, 4.6, 0.42, 0.16, 0.8, { tex: 'cloth', tint: 0xd8caa8, solid: false }, 'b');
  k.table(-0.4, y, 9.8, 1, 0.8, 0, 0.62);
  k.stool(-1.4, y, 9.9, 0.4);
  k.pot(-0.2, y + 0.62, 9.7, 0.18, 0.1, tint.rust, false);
  k.washing([x0 + 0.1, top - 0.35, 9.4], [-4.4, top - 0.3, z1 - 0.1], 0.12, ['socks', 'towel'], false);
  m.at(x1 - 0.02, y + 0.5, 5.4, -Math.PI / 2, () => {
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) k.panel(-1.5 + i * 0.36, j * 0.42, 0.34, 0.36, 'n5', 0.01);
  });
  m.quad(
    [-3.2, y + 0.012, 11], [-1.4, y + 0.012, 11], [-1.4, y + 0.012, 8.7], [-3.2, y + 0.012, 8.7],
    { tex: 'sv-town', solid: false, cell: 9 }, cell('ruggreen')
  );
}

/** A net with a belly in it, roped to the hull at the corners. */
function net(k: Kit, x: number, y: number, z: number, w: number, d: number) {
  const { m } = k,
    n = 4,
    c: Coat = { tex: 'net', tint: 0xcbb286, glow: 0.18, uv: 2.6, solid: 'cloth', double: true, cell: 9 };
  const p = (i: number, j: number): P => {
    const u = i / n,
      v = j / n;
    return [x - w / 2 + w * u, y - 0.35 * 16 * u * (1 - u) * v * (1 - v), z + d / 2 - d * v];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) m.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), c);
  const corners: P[] = [p(0, 0), p(n, 0), p(n, n), p(0, n)];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4];
    m.cable(a, b, 0.06, 0.07, { tex: 'rope', tint: tint.rope, cell: 9 });
    m.bar(
      a, [a[0] + Math.sign(x - a[0]) * 0.6, KEEL, a[2] + Math.sign(z - a[2]) * 0.5], 0.05,
      { tex: 'rope', tint: tint.rope, solid: false, cell: 9 }, 4
    );
  });
}
/** Boards on four chains. */
function cradle(k: Kit, x: number, y: number, z: number, w: number, d: number, up: number) {
  k.deck(x, y, z, w, d);
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.m.bar(
    [x + (a * w) / 2, y, z + (b * d) / 2], [x + (a * w) / 2.6, up, z + (b * d) / 2.6], 0.035,
    { tex: 'iron', tint: 0x6a5e4e, solid: false, cell: 9 }, 4
  );
}

/** The way back up, lowest last. Each is a jump and a half from the one before. */
const stages: P[] = [
  [19.8, -4.7, -16.2],
  [20.3, -3.1, -19.9],
  [18.9, -1.6, -22.8],
];
function stage(k: Kit, x: number, y: number, z: number) {
  k.deck(x, y, z, 2.3, 2.3);
  // On four chains from whatever part of the hull is overhead.
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const cx = x + a * 1.1,
        cz = z + b * 1.1,
        w = half(cz),
        t = Math.min(1, Math.max(0, (w - cx) / (w * 0.24)));
      k.m.bar(
        [cx, y, cz], [Math.min(cx, w + 0.02), -1.2 + t * (KEEL + 1.2), cz], 0.04,
        { tex: 'iron', tint: 0x6a5e4e, solid: false, cell: 9 }, 4
      );
    }
  k.rail([[x + 1.1, y, z + 1.1], [x + 1.1, y, z - 1.1]], 0.8, 'rope');
}
/** Below: nets, planks and the keel bell, stepping round from the Eye to the promenade at the bow. */
function nets(k: Kit) {
  const { m } = k;
  net(k, -10.4, -7.7, 17.6, 7.4, 9);
  cradle(k, -3.2, -7.6, 8, 3.4, 8, KEEL);
  k.crate(-2.6, -7.6, 10.6, 0.95);
  k.crate(-3.7, -7.6, 10.9, 0.95);
  k.barrel(-4.4, -7.6, 5, 0.9, 0.34);
  k.lantern(-4.6, KEEL, 9.6, { drop: 1.2, radius: 8, power: 1.1 });
  // The keel bell. It is what the shuttle would ring on if it ever went down.
  m.at(1.7, -8, 0.6, 0.2, () => {
    m.lathe(
      0, -3.4, 0, [[0, 2.3], [0.35, 2.15], [1.6, 1.72], [2.7, 1.56], [3.2, 1.42], [3.4, 1.3]], 12,
      { tex: 'verdigris', tint: tint.copper, solid: 'metal', cell: 1.6 }
    );
    m.lathe(0, -3.05, 0, [[0, 2.22], [0.16, 2.2]], 12, { tex: 'brass', tint: tint.brass, solid: false }, false);
    m.lathe(0, 0, 0, [[0, 0.34], [0.5, 0.26], [0.52, 0.12]], 7, { tex: 'verdigris', tint: 0x55776a, solid: 'metal' });
    m.bar([0, 0.5, 0], [0, 3.4, 0], 0.09, { tex: 'iron', tint: tint.iron, solid: 'metal' }, 5);
  });
  k.lantern(3.4, KEEL, 1.6, { drop: 0.9, radius: 7.5, power: 1 });
  net(k, 7.2, -7.9, -5.8, 7.4, 8.4);
  k.lantern(8.4, KEEL, -9.6, { drop: 1.1, radius: 8, power: 1.1 });
  // Low enough that there is air to jump in under the hull.
  cradle(k, 13.9, -7.6, -12.2, 2.5, 2.5, -3);
  // Stages bolted to the outside of the hull, back up to the deck.
  for (const at of stages) stage(k, ...at);
  k.lantern(17.4, -1.1, -19.9, { drop: 0.4, radius: 6, power: 0.9 });
  // Moorings: bells the size of houses, hung from the hull to keep it from drifting.
  for (const [x, y, z, s] of [
    [-8, -18, -14, 1.5],
    [9, -21, 14, 1.8],
    [-12, -24, 6, 1.3],
    [13, -26, -22, 2],
  ]) {
    m.lathe(
      x, y - 4 * s, z, [[0, 2.6 * s], [0.4 * s, 2.35 * s], [2 * s, 1.8 * s], [3.4 * s, 1.5 * s], [4 * s, 0.7 * s]], 10,
      { tex: 'verdigris', tint: tint.copper, solid: false, cell: 9 }
    );
    m.bar([x, y, z], [x, KEEL, z], 0.14, { tex: 'iron', tint: tint.iron, solid: false, cell: 999 }, 5);
  }
}
/** Where the road used to come in. It stops. */
function jetty(k: Kit) {
  const { m } = k;
  k.deck(4, 0, 36.4, 3.6, 4.8);
  for (let i = 0; i < 5; i++) m.with(new T.Matrix4().makeRotationZ(k.pick(-0.05, 0.05)).setPosition(
    4 + k.pick(-0.1, 0.1), -0.16 - i * 0.03, 39 + i * 0.42
  ), () => m.box(0, 0, 0, k.pick(2.2, 3.5), 0.1, 0.36, { ...oak, tint: tint.board }));
  for (const s of [-1, 1])
    for (const z of [35, 38.6]) {
      m.bar([4 + s * 1.9, -2.6, z], [4 + s * 1.9, 1.3, z], 0.17, { ...oak, foot: 0.4 }, 6, 0.13);
      k.beam([4 + s * 1.9, -2.2, z], [4 + s * 0.8, -1.2, 34], 0.16, 0.16, trim);
    }
  for (const s of [-1, 1]) m.cable(
    [4 + s * 1.9, 1.1, 35], [4 + s * 1.9, 1.15, 38.6], 0.35, 0.03, { tex: 'rope', tint: tint.rope, cell: 9 }
  );
}

/* ---------- the still heddle ---------- */
/** One wire of the heddle, and the seat in its eyelet. The row runs away to the north-east. */
export const wire = (i: number): [number, number] => [-13 + 17 * i, -47 - 8 * i];
export const EYE = 33;
export const heddleYaw = Math.atan2(8, 17);
export function heddle(k: Kit, far: number) {
  const { m } = k,
    pale: Coat = { tex: 'bone', tint: 0xeadfc4, solid: false, cell: 999, uv: 9 };
  for (let i = -4; i <= 5; i++) {
    const [x, z] = wire(i);
    m.at(x, 0, z, heddleYaw, () => {
      const a = 5,
        b = 10,
        n = i ? 20 : 28,
        sides = 8,
        thick = i ? 0.95 : 0.9;
      const coat: Coat = i === 0 ? { ...pale, solid: 'metal', cell: 3 } : pale;
      // One bent tube. Neighbouring lengths share the ring of corners between them, so there is no joint to see into.
      const ring = Array.from({ length: n }, (_, q) => {
        const t = (q / n) * 2 * Math.PI,
          go = Math.hypot(Math.cos(t) * a, Math.sin(t) * b),
          [nx, ny] = [(Math.sin(t) * b) / go, (-Math.cos(t) * a) / go];
        return Array.from({ length: sides }, (_, j): P => {
          const f = (j / sides) * 2 * Math.PI,
            out = Math.cos(f) * thick;
          return [Math.sin(t) * a + nx * out, EYE - Math.cos(t) * b + ny * out, Math.sin(f) * thick];
        });
      });
      for (let q = 0; q < n; q++)
        for (let j = 0; j < sides; j++) {
          const here = ring[q],
            next = ring[(q + 1) % n],
            up = (j + 1) % sides;
          m.quad(here[j], next[j], next[up], here[up], coat);
        }
      // Two strands twisted into one above and below the eye.
      for (const [lo, hi] of [
        [EYE + b, 190],
        [-150, EYE - b],
      ])
        for (const s of [-1, 1]) {
          const up = lo > 0;
          k.beam(
            [s * 0.5, lo, s * 0.25], [-s * 0.5, hi, -s * 0.25], 0.9, 0.7, up || i ? pale : { ...pale, solid: 'metal' },
            'tb'
          );
        }
      for (const s of [-1, 1]) m.lathe(0, EYE + s * (b + 1.4) - 0.8, 0, [[0, 1.1], [0.5, 1.5], [1.1, 1.5], [1.6, 1.1]], 8, pale);
    });
    // The weft that should run through every eye. Nobody will say what happened to the one by the town.
    if (i && i !== 4) {
      const dx = Math.sin(heddleYaw),
        dz = Math.cos(heddleYaw);
      for (const [from, to, lift] of [
        [0, 150, 26],
        [0, -190, -14],
      ])
        k.beam(
          [x + dx * from, EYE, z + dz * from], [x + dx * to, EYE + lift, z + dz * to], 0.8, 0.8,
          { tex: 'sv-wound', tint: 0xcdbd9a, uv: 5, solid: false, cell: 999 }, 'tb'
        );
    }
  }
  const [x, z] = wire(0);
  m.at(x, 0, z, heddleYaw, () => k.drip([-1, EYE + 9.2, 0.6], [1.4, EYE + 8.9, 0.6], 5, 'strands', 0xe8dcc0));

  // Further out, things too large to be anywhere.
  const add = (
    at: V3, w: number, h: number, color: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
    fade = 0.3, px = 512
  ) =>
    m.group.add(farCard({ at, width: w, height: h, color, toward: new T.Vector3(0, at.y, 0), fade, px }, draw));
  const frame = (c: CanvasRenderingContext2D, w: number, h: number) => {
    // A second heddle frame, whole, with its rails.
    for (const y of [0.06, 0.13]) c.fillRect(0, h * y, w, h * 0.028);
    for (let i = 0; i < 23; i++) {
      const u = (i + 0.5) / 23;
      if (i === 14) continue;
      c.fillRect(w * u - 1.5, h * 0.1, 3, h);
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(w * u, h * 0.5, w * 0.012, h * 0.05, 0, 0, 7);
      c.stroke();
    }
    for (const x of [0, 0.985]) c.fillRect(w * x, 0, w * 0.015, h);
  };
  add(new T.Vector3(70, -90, -270), 330, 330, far, frame);
  add(new T.Vector3(-230, -110, -120), 260, 300, mixHex(far, 0xbeab8a, 0.45), frame);
  // Another stopped shuttle with another town on it. They hang their washing out on the same days.
  add(new T.Vector3(150, 2, 40), 90, 34, mixHex(far, 0xa8956f, 0.35), (c, w, h) => {
    c.beginPath();
    c.moveTo(w * 0.02, h * 0.62);
    c.lineTo(w * 0.98, h * 0.6);
    c.lineTo(w * 0.84, h * 0.84);
    c.lineTo(w * 0.14, h * 0.85);
    c.fill();
    const roofs = [0.14, 0.2, 0.27, 0.36, 0.42, 0.5, 0.6, 0.66, 0.75, 0.82];
    roofs.forEach((x, i) => {
      const t = h * [0.2, 0.3, 0.24, 0.42, 0.28, 0.2, 0.34, 0.26, 0.22, 0.14][i],
        k = w * 0.036;
      c.fillRect(w * x - k, h * 0.62 - t, k * 2, t);
      c.beginPath();
      c.moveTo(w * x - k * 1.3, h * 0.62 - t);
      c.lineTo(w * x, h * 0.62 - t - h * 0.12);
      c.lineTo(w * x + k * 1.3, h * 0.62 - t);
      c.fill();
    });
    c.fillRect(w * 0.5, 0, 2, h * 0.7);
    c.fillRect(w * 0.18, h * 0.8, 1, h * 0.2);
    c.fillRect(w * 0.76, h * 0.8, 1, h * 0.2);
  }, 0.02);
  // Something to look at from the end of the jetty, and from the yard over the washing.
  add(new T.Vector3(50, -124, 236), 132, 198, mixHex(far, 0xbeab8a, 0.5), giants.bobbin, 0.3, 256);
  add(new T.Vector3(-215, -40, 6), 120, 165, mixHex(far, 0xbeab8a, 0.5), giants.bell, 0.05, 256);
  // The reed, folded up for now.
  add(new T.Vector3(-150, -60, 170), 260, 210, mixHex(far, 0xbeab8a, 0.5), (c, w, h) => {
    c.fillRect(0, h * 0.1, w, h * 0.05);
    for (let i = 0; i < 60; i++) c.fillRect((i / 60) * w, h * 0.12, w * 0.007, h * (0.72 + 0.1 * Math.sin(i * 0.4)));
  });
}
function mixHex(a: number, b: number, t: number) {
  return new T.Color(a).lerp(new T.Color(b), t).getHex();
}

/** What the lodger sees through the hole in the floor: another heddle, a long way down. Only worth drawing from below deck. */
export function depths(k: Kit, far: number) {
  const card = farCard({ at: new T.Vector3(-4, -190, -190), width: 190, height: 150, color: far, fade: 0.3 }, giants.heddles);
  k.m.group.add(card);
  return card;
}
/** The first stage up, and the rest of the lodger's things. Built last of all, so as not to shuffle the town above. */
export function below(k: Kit) {
  const { m } = k,
    y = KEEL + 0.14,
    top = -1.2;
  stage(k, 17.6, -6.3, -12.5);
  k.lantern(16.2, -3.9, -12.5, { drop: 0.3, radius: 7, power: 1.1 });
  // A candle by the bed, a quilt on the wall over it, and pages from someone who writes often.
  m.lathe(-4.55, y, 4.1, [[0, 0.16], [0.42, 0.13], [0.44, 0.2], [0.5, 0.2]], 7, trim);
  m.lathe(-4.55, y + 0.5, 4.1, [[0, 0.035], [0.15, 0.03]], 5, { tex: 'cloth', tint: 0xe8dcc0, solid: false, cell: 9 });
  m.lamp(-4.5, y + 0.95, 4.3, tint.lamp, 4, 1.7);
  k.halos.add(m.world(-4.55, y + 0.72, 4.1), tint.lamp, 0.7, 0.7);
  m.at(-5.6, y, 3.42, 0, () => {
    k.beam([-1.1, 2.72, 0.07], [1.1, 2.74, 0.07], 0.06, 0.06);
    m.quad(
      [-0.95, 0.95, 0.09], [0.95, 0.98, 0.09], [0.97, 2.72, 0.11], [-0.97, 2.7, 0.11],
      { tex: 'quilt', tint: 0x5a9c86, solid: false, cell: 1.2 }
    );
  });
  k.washing([-6.9, top - 0.3, 6.1], [-4.5, top - 0.3, 6], 0.05, ['greensheet', 'rustshirt'], false);
  m.at(-6.98, y, 4.7, Math.PI / 2, () => {
    for (const [q, h, s] of [
      [-0.5, 1.2, 0.3],
      [-0.1, 1.45, 0.26],
      [0.3, 1.15, 0.32],
      [0.62, 1.5, 0.24],
    ])
      k.panel(q, h, s, s * 1.3, 'paper', 0.02);
  });
  // Shelf, stove-pipe stove, and what came up in the nets.
  m.at(-1.9, y, 3.42, 0, () => {
    m.box(0, 0, 0.2, 1.96, 2.1, 0.4, trim, 'nb');
    k.panel(0, 0.05, 1.8, 2, 'shelf', 0.41);
    k.pot(-0.5, 2.1, 0.2, 0.26, 0.13, 0x6f8a7a, false);
    k.pot(0.4, 2.1, 0.2, 0.36, 0.12, tint.rust);
  });
  k.crate(-0.2, y, 7.6, 0.8, 0.2);
  k.crate(-0.3, y + 0.8, 7.5, 0.5, -0.3);
  k.barrel(-0.1, y, 8.6, 0.85, 0.32);
  k.sack(-1, y, 7.9, 0.5);
  k.bucket(-2.1, y, 6.2);
  k.boots(-4.9, y, 5.5, 0.4);
  m.quad(
    [-5.9, y + 0.014, 8.4], [-5.9, y + 0.014, 5.6], [-7, y + 0.014, 5.6], [-7, y + 0.014, 8.4],
    { tex: 'sv-town', solid: false, cell: 9 }, cell('rugred')
  );
  for (let i = 0; i < 5; i++)
    m.at(
      -6.6, y + i * 0.12, 9, i * 0.4,
      () => m.box(
        0, 0, 0, 0.46, 0.12, 0.34,
        { tex: 'cloth', tint: [0xb0523c, 0x5a8a76, 0xd2c4a0][i % 3], solid: 'wood', uv: 0.8, cell: 9 }, 'b'
      )
    );
}
