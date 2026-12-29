/** How one leaves the town by other ways than the toll gate: the oven at the stern, the stair to the Berth, the hatch, the ledge up at the mooring. The goods quay behind the lace gate is in quay.ts. */
import { Matrix4 } from 'three';
import type { Coat, P } from '../../../areas/mason';
import { oak, tint, trim, type Kit } from '../../../areas/selvage/kit';
import { TOLL } from '../../../areas/selvage/streets';
import { skirt } from './bits';
import { EYE, half, wire } from '../../../areas/selvage/hull';
import { DREAMT } from '../../bake';
import type { Doorway, ShapeKit } from '../../types';
import type { SurfaceName } from '../../../game/types';

const board: Coat = { tex: 'plank', tint: tint.board, solid: 'wood', cell: 2.2 },
  brick: Coat = { tex: 'stone', tint: 0xa8806a, foot: 0.45, cell: 1.8 },
  slab: Coat = { tex: 'slab', tint: tint.pale, cell: 2 };
/** The face the doorway is in, x along it, z out of the room, from the outer edge of the box. */
const yaws = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2, up: 0, down: 0 };

/** A piece of wall with the doorway in it and a sill, standing on the box's own edge. `w` wide, `h` high over the sill. */
export function doorWall(k: Kit, q: Doorway, w: number, h: number, coat: Coat, inner = coat, off = 0) {
  const { m } = k;
  m.at(q.at[0], q.at[1], q.at[2], yaws[q.face], () => {
    m.at(off, 0, 0, 0, () => k.wall(w, h, 0.6, [{ x: -off, w: q.wide, y: 0, h: q.high }], { ...coat, cell: 9 }, inner, true));
    m.quad([-q.wide / 2, 0.034, 0], [q.wide / 2, 0.034, 0], [q.wide / 2, 0.034, -0.7], [-q.wide / 2, 0.034, -0.7], { ...slab, foot: 0 });
  });
}


/** One strip of bent brass over each of the three ways out.
 * The station's shuttle, the Mooring's pink eye, the blue hatch rope.
 * Cut from the same boards and iron as the town itself. */
function port(k: Kit, q: Doorway, kind: 'ring' | 'car' | 'hatch') {
  const { m } = k, ring = kind === 'ring', hatch = kind === 'hatch',
    paint: Coat = { tex: 'plank', tint: ring ? 0x38596b : hatch ? 0x355172 : 0x23574f, solid: false, glow: 0.25, cell: 9 },
    brass = { ...paint, tex: 'iron', tint: 0xf4bf72, glow: 0.56 },
    light = { ...brass, tint: ring ? 0xee4984 : 0xffeacc, glow: 0.83 };
  m.at(...q.at, yaws[q.face], () => {
    const h = q.high, w = q.wide / 2;
    for (const s of [-1, 1]) {
      const x = s * (w + 0.14);
      m.box(x, 0, -0.658, 0.27, h, 0.118, paint, 'bts');
      for (const y of [0.21, h - 0.36]) m.box(x, y, -0.72, 0.3, 0.08, 0.061, brass, 's');
    }
    m.box(0, h, -0.667, 2 * w + 0.85, 0.154, 0.14, brass, 's');
    if (hatch) return;
    const crown = (i: number, d: number, y: number): P =>
      [(i - 8) * 0.25, h + 0.15 + y * Math.sin(Math.PI * i / 16), d];
    for (let i = 0; i < 16; i++) {
      m.quad(crown(i + 1, -0.68, 0), crown(i, -0.68, 0), crown(i, -0.68, 0.79), crown(i + 1, -0.68, 0.79), paint);
      m.quad(crown(i + 1, -0.69, 0.79), crown(i, -0.69, 0.79), crown(i, -0.69, 0.87), crown(i + 1, -0.69, 0.87), brass);
    }
    const face = (i: number, r: number): P => [(ring ? 0.32 : 1.04) * r * Math.cos(i * Math.PI / 8), h + 0.54 + 0.3 * r * Math.sin(i * Math.PI / 8), -0.716];
    for (let i = 0; i < 16; i++) m.quad(face(i, 0.67), face(i + 1, 0.67), face(i + 1, 1), face(i, 1), light);
    if (!ring) m.box(0, h + 0.46, -0.72, 0.86, 0.16, 0.05, { ...brass, tint: 0xd9513c }, 's');
    const end = ring ? -3.56 : -10.49, u = ring ? 0 : -0.46;
    for (const s of [-1, 1]) {
      const a = s * 0.82 + u;
      m.quad([a - 0.075, 0.015, -0.71], [a + 0.075, 0.015, -0.71], [a + 0.075, 0.015, end], [a - 0.075, 0.015, end], brass);
    }
    m.quad([u - 0.75, 0.015, -0.71], [u + 0.75, 0.015, -0.71], [u + 0.75, 0.015, end], [u - 0.75, 0.015, end], paint);
    for (const s of [-1, 1]) for (const y of [-1.25, -1.64]) {
      const a = Math.min(s, 0), b = Math.max(s, 0);
      const p = (x: number, v: number): P => [u + 0.43 * x, 0.025, y - Math.abs(x) * 0.26 - v];
      m.quad(p(a, 0), p(b, 0), p(b, 0.13), p(a, 0.13), light);
    }
  });
}

/** A boarded station stair from `a` (its foot) `n` treads along z, with a rail on each side. */
function flight(k: Kit, x: number, y: number, z: number, way: 1 | -1, n: number, rise: number, run: number, w: number) {
  const { m } = k,
    top = y + n * rise,
    end = z + way * n * run;
  // Closed against the wind. Keep the nosing of every tread, with
  // one long soffit below and the ends let into the two stringers.
  const p = (s: number, i: number, h: number): P =>
    [x + way * s * (w - 0.12) / 2, y + rise * i + h - 0.015, z + way * (i * run - 0.05)];
  const frame = { ...board, tint: 0x3e665f, cell: 9 };
  for (let i = 0; i < n; i++) {
    m.quad(p(1, i, 0), p(-1, i, 0), p(-1, i, rise), p(1, i, rise), frame);
    m.quad(p(-1, i + 1, 0), p(1, i + 1, 0), p(1, i, rise), p(-1, i, rise),
      { ...board, tint: i % 3 ? 0xb19776 : 0xc3a887, cell: 9 });
  }
  m.quad(p(-1, 0, -0.14), p(1, 0, -0.14), p(1, n, -0.14), p(-1, n, -0.14), frame);
  m.quad(p(-1, n, -0.14), p(1, n, -0.14), p(1, n, 0), p(-1, n, 0), frame);
  m.quad(p(1, 0, -0.14), p(-1, 0, -0.14), p(-1, 0, 0), p(1, 0, 0), frame);
  for (const s of [-1, 1]) {
    k.beam([x + (s * w) / 2, y + 0.09, z - way * 0.05], [x + (s * w) / 2, top + 0.09, end - way * 0.05], 0.12, 0.48, trim);
    k.rail([[x + (s * w) / 2, y + rise, z + way * 0.2], [x + (s * w) / 2, top, end]], 0.95);
  }
}

/** The way up to the Berth: a loading stage in three flights at the south-east quarter, on posts, with a view that gets better. */
export function station(k: Kit, r: ShapeKit) {
  const { m } = k,
    q = r.doors['se-berth'],
    H = q.at[1],
    lift = H / 3,
    n = 20;
  flight(k, 12, 0, 27.4, 1, n, lift / n, 0.48, 1.9);
  k.deck(14, lift, 38.1, 6, 2.2);
  k.rail([[11, lift, 37.1], [11, lift, 39.1], [16.9, lift, 39.1], [16.9, lift, 37.1]]);
  flight(k, 15.8, lift, 37, -1, n, lift / n, 0.48, 1.9);
  k.deck(17.8, lift * 2, 26.3, 6, 2.2);
  k.rail([[14.8, lift * 2, 27.3], [14.8, lift * 2, 25.3], [20.7, lift * 2, 25.3], [20.7, lift * 2, 27.3]]);
  flight(k, 19.7, lift * 2, 27.4, 1, n, lift / n, 0.48, 1.9);
  k.deck(20.6, H, 42.2, 4.4, 10.2);
  k.rail([[18.45, H, 37.2], [18.45, H, 47.2]]);
  k.rail([[20.7, H, 37.15], [22.75, H, 37.15], [22.75, H, 47.2]]);
  // Rims, so that what one walks on is as thick from below as it feels from above.
  for (const [x, y, z, w, d] of [[14, lift, 38.1, 6, 2.2], [17.8, lift * 2, 26.3, 6, 2.2], [20.6, H, 42.2, 4.4, 10.2]]) skirt(m, x, y - 0.17, z, w, d, { h: 0.5, out: 0.02, coat: { tex: 'plank', tint: tint.oak } });
  // Posts on the deck, or on bearers that reach out over the side.
  const post = (x: number, z: number, y: number) => k.beam([x, 0, z], [x, y - 0.06, z], 0.34, 0.34, { ...oak, foot: 0.3 }, 'b');
  for (const [z, hs] of [[26.6, [lift * 2, H - 5, H - 5]], [37.4, [lift, H, H]]] as const) {
    k.beam([8.5, -0.02, z], [21.2, -0.02, z], 0.4, 0.36, oak);
    ([[13.9, hs[0]], [17.7, hs[1]], [20.8, hs[2]]] as const).forEach(([x, y]) => post(x, z, y));
  }
  for (const [a, b] of [[[13.9, 0.4, 26.6], [13.9, lift - 0.4, 37.4]], [[17.7, lift + 0.4, 37.4], [17.7, lift * 2 - 0.3, 26.6]], [[20.8, 1, 37.4], [20.8, lift * 1.7, 26.6]], [[13.9, 0.6, 37.4], [20.8, lift * 1.4, 37.4]], [[20.8, lift * 1.5, 37.4], [17.7, lift * 2.6, 37.4]]] as [P, P][])
    k.beam(a, b, 0.18, 0.2, trim);
  // The last ten metres hang out past her stern on two struts and a stay.
  for (const s of [-1, 1]) k.beam([20.6 + s * 0.6, H - 7.5, 37.5], [20.6 + s * 1.8, H - 0.3, 46.4], 0.26, 0.3, oak);
  k.beam([20.8, H, 37.4], [20.8, H + 5, 37.4], 0.26, 0.26, oak);
  for (const s of [-1, 1]) m.bar([20.8, H + 4.8, 37.4], [20.6 + s * 2.1, H, 46.6], 0.06, { tex: 'iron', tint: tint.iron, solid: false, cell: 9 }, 4);
  port(k, q, 'car');
  doorWall(k, q, 4.8, 4.2, { ...board, tint: 0x7d6a50 }, { ...board, tint: 0x62867e }, -0.3);
  k.lantern(20.6, H + 4.4, 38, { drop: 0.4, radius: 9, power: 1.2 });
  k.lantern(19.2, H + 3.6, 46.9, { drop: 0.3, radius: 7, power: 1 });
  k.lantern(13.9, lift + 3, 37.4, { drop: 0.3, radius: 8, power: 1 });
  k.lantern(17.7, lift * 2 + 3, 26.6, { drop: 0.3, radius: 8, power: 1 });
  for (const [x, y, z] of [[13.9, lift, 37.4], [17.7, lift * 2, 26.6]]) k.beam([x, y, z], [x, y + 3.1, z], 0.2, 0.2, oak);
  // A gate with nothing to say but where it goes, and a bench for those who came early.
  for (const s of [-1, 1]) k.beam([12 + s * 1.3, 0, 26.9], [12 + s * 1.3, 3.2, 26.9], 0.2, 0.2, oak);
  k.beam([10.3, 3.2, 26.9], [13.7, 3.2, 26.9], 0.22, 0.26, oak);
  m.at(12, 0, 26.8, Math.PI, () => k.fascia(0, 2.5, 'town', 2.2));
  k.bench(8.7, 0, 30.4, 1.9, -Math.PI / 2);
  r.mark('stage', 20.6, H, 41, Math.PI);
}

/** What lies heaped against a wall, along x from -len / 2 to len / 2, the wall at z = 0 and the room on +z. Steeper than one can stand on and lower than the
 * camera looks over: it keeps whoever comes in an arm's length off the wall, so that there is always air behind them. */
function heap(k: Kit, len: number, reach: number, coat: Coat, surface: SurfaceName) {
  const { m } = k,
    a = len / 2,
    h = reach * STEEP;
  m.with(new Matrix4().makeRotationX(Math.atan2(h, reach)).setPosition(0, 0, reach), () => m.clip(0, -0.1, -Math.hypot(h, reach) / 2, len, 0.1, Math.hypot(h, reach), surface));
  m.poly([[a, 0, reach], [a, 0, 0], [a, h, 0]], coat);
  m.poly([[-a, 0, 0], [-a, 0, reach], [-a, h, 0]], coat);
}
const STEEP = 1.26;
/** Flour for a week: rows of sacks, each lying on the shoulders of the one below. */
function flour(k: Kit, len: number, reach = 1) {
  const { m } = k,
    flax: Coat = { tex: 'cloth', double: true, tint: 0x9a835f, uv: 1, solid: 'cloth', foot: 0.4, cell: 9 },
    h = reach * STEEP,
    n = Math.round(len / 0.88),
    s = len / n,
    tall = h / 3;
  heap(k, len, reach, flax, 'cloth');
  m.quad([-len / 2, 0, reach - 0.12], [len / 2, 0, reach - 0.12], [len / 2, h - 0.12, 0], [-len / 2, h - 0.12, 0], { ...flax, solid: false, tint: 0x7a6548 });
  for (let j = 0; j < 3; j++) for (let i = 0; i < Math.max(1, n - (j % 2)); i++) {
    const y = (j + 0.5) * tall;
    m.with(
      new Matrix4().makeTranslation((i + 0.5 + (n > 1 ? (j % 2) / 2 : 0)) * s - len / 2, y, reach * (1 - y / h) - 0.17).multiply(new Matrix4().makeRotationY(k.pick(-0.09, 0.09))).multiply(new Matrix4().makeRotationZ(-Math.PI / 2 + k.pick(-0.05, 0.05))).multiply(new Matrix4().makeScale(tall * 0.66, 1, 0.34)),
      () => {
        // Four sides of six: the other two lie on the ones behind.
        const p = (e: number, [at, r]: number[]): P => [r * Math.cos(e * 1.047), at * s - s / 2, r * Math.sin(e * 1.047)],
          row = [[0, 0.55], [0.17, 1], [0.74, 1], [0.93, 0.36], [1.02, 0.5]],
          own: Coat = { ...flax, solid: false, tint: [0xcdb78c, 0xdfcda6, 0xbda376][(i * 2 + j) % 3] };
        for (let q = 1; q < 5; q++) for (let e = 0; e < 4; e++) m.quad(p(e, row[q]), p(e + 1, row[q]), p(e + 1, row[q - 1]), p(e, row[q - 1]), own);
      }
    );
  }
}
/** Split logs, stacked with their cut ends to the room, every row a hand further back. */
function logs(k: Kit, len: number, reach = 1) {
  const { m } = k,
    bark: Coat = { ...trim, tint: 0x6e5142, cell: 9 },
    h = reach * STEEP,
    tall = h / 3,
    n = Math.round(len / (tall * 1.02)),
    s = len / n;
  heap(k, len, reach, bark, 'wood');
  for (let j = 0; j < 3; j++) {
    const y = (j + 0.5) * tall,
      front = reach * (1 - y / h) + 0.04;
    m.quad([-len / 2, j * tall, front - 0.1], [len / 2, j * tall, front - 0.1], [len / 2, y + tall * 0.3, front - 0.1], [-len / 2, y + tall * 0.3, front - 0.1], { ...bark, tint: 0x3c2c26 });
    for (let i = 0; i < n - (j % 2); i++) {
      const x = (i + 0.5 + (j % 2) / 2) * s - len / 2,
        q = front + ((i * 3 + j) % 4) * 0.03 - 0.05,
        turn = i * 0.4,
        p = (e: number, z: number): P => [x + Math.cos(e * 1.047 + turn) * s * 0.5, y + Math.sin(e * 1.047 + turn) * tall * 0.52, z];
      m.poly(Array.from({ length: 6 }, (_, e) => p(e, q)), { ...bark, tint: [0xc09a74, 0xdab68a, 0xaa8462][(i + j * 2) % 3] });
      for (let e = 0; e < 3; e++) m.quad(p(e, q), p(e, q - 0.42), p(e + 1, q - 0.42), p(e + 1, q), { ...bark, tint: i % 2 ? 0x6e5142 : 0x7d5f4c });
    }
  }
}

/** Behind her last house: the town's one oven. Everybody's bread goes in at the front. What is behind it is Oakum's business. */
export function oven(k: Kit, r: ShapeKit) {
  const { m } = k,
    q = r.doors['se-stove'],
    x = q.at[0],
    wall: Coat = { tex: 'sv-wash', tint: 0xb98f6c, foot: 0.55, cell: 1.9 },
    inn: Coat = { tex: 'sv-wash', tint: 0x6f563f, foot: 0.5, cell: 1.5 },
    w = 8.6,
    z0 = 39.4,
    z1 = 48,
    h = 4.6;
  m.box(x, 0, (z0 + z1) / 2, w - 0.2, 0.06, z1 - z0 - 0.3, { ...slab, tint: 0x9a8468, cell: 1.4 }, 'bsew');
  doorWall(k, q, w, h, brick, brick);
  m.at(x, 0, z0, Math.PI, () => {
    k.wall(w, h, 0.4, [{ x: 0, w: 4, y: 0, h: 3 }, { x: 3.05, w: 1.2, y: 1.16, h: 1.3 }, { x: -3.05, w: 1.2, y: 1.16, h: 1.3 }], wall, inn, true);
    for (const s of [-1, 1]) {
      k.beam([s * 2.1, 0, 0.06], [s * 2.05, 3, 0.06], 0.3, 0.3, oak);
      k.panel(s * 3.05, 1.16, 1.2, 1.3, s > 0 ? 'home' : 'shop', -0.12, { double: true, glow: 0.85, solid: 'glass' });
      k.halo(s * 3.05, 1.7, -0.05, 0xffa24e, 2.8, 0.33);
    }
    k.beam([-2.6, 3.14, 0.08], [2.6, 3.16, 0.08], 0.34, 0.36, trim);
    k.sign(-2.5, 2.9, 'stove', 1.6);
    k.wallLamp(2.65, 2.8, { radius: 8, power: 1.5 });
    // The week's wood under the one window, what has just come up from the mill under the other.
    m.at(3.3, 0, 0, 0, () => logs(k, 2, 0.86));
    m.at(-3.3, 0, 0, 0, () => flour(k, 2, 0.86));
  });
  for (const s of [-1, 1]) m.at(x + (s * w) / 2, 0, (z0 + z1) / 2, (s * Math.PI) / 2, () => {
    k.wall(z1 - z0, h, 0.4, [{ x: s * 1.6, w: 1.1, y: 1.2, h: 1.2 }], wall, inn, true);
    k.panel(s * 1.6, 1.2, 1.1, 1.2, 'lit', -0.12, { double: true, glow: 0.85, solid: 'glass' });
  });
  m.at(x, h, (z0 + z1) / 2, 0, () => k.roof(w, z1 - z0 - 1, { kind: 'z', rise: 3, eave: 0.45, sag: 0.1, coat: { tex: 'shingle', tint: 0xa8684c, solid: 'stone' } }, wall));
  // Its underside. Without it one looks up through the shingles into the sky.
  m.at(x, h, (z0 + z1) / 2, 0, () => {
    const [a, d] = [w / 2, (z1 - z0 - 1) / 2],
      c: Coat = { ...board, tint: 0x5e4a3c, solid: false, cell: 3 };
    m.quad([-a, -0.02, -d], [0, 2.82, -d], [0, 2.82, d], [-a, -0.02, d], c);
    m.quad([0, 2.82, -d], [a, -0.02, -d], [a, -0.02, d], [0, 2.82, d], c);
    // And its south end, over the bricks.
    m.tri([a, -0.02, d - 0.02], [-a, -0.02, d - 0.02], [0, 2.82, d - 0.02], { ...c, tint: 0x6e5846 });
  });
  for (const z of [41, 43.6]) k.beam([x - w / 2 + 0.1, h - 0.1, z], [x + w / 2 - 0.1, h - 0.1, z], 0.24, 0.3, oak);
  // The oven itself: its mouth is the size of a door, because it is one. No deeper than an arm, so that whoever goes through is through at once.
  m.arch(x, 0, 47, 7.8, 4.4, 4.2, 3.9, 0.9, { ...brick, tint: 0x9a6c56, solid: 'stone' }, 8);
  m.at(x, 0, 46.55, Math.PI, () => {
    k.beam([-2.4, 4.08, 0.06], [2.4, 4.08, 0.06], 0.2, 0.24, { tex: 'iron', tint: tint.iron, solid: false });
    for (const s of [-1, 1]) {
      m.box(s * 2.72, 0, 0.45, 2.32, 0.5, 0.9, { ...brick, tint: 0x9a6c56 }, 'b', slab);
      // Pots all along it, so that nobody stands up there with their back to the bricks.
      for (const [i, r, h] of [[0, 0.3, 0.42], [1, 0.34, 0.6], [2, 0.27, 0.36]])
        m.lathe(s * (1.94 + i * 0.76), 0.5, 0.42, [[0, r * 0.95], [h, r * 0.85], [h + 0.1, 0.03]], 6, { tex: 'iron', tint: 0x7a7270, solid: 'metal', cell: 2 }, false);
      // This morning's, put down in front of them to cool.
      for (let i = 0; i < 3; i++) m.lathe(s * (2.12 + i * 0.6), 0.5, 0.74 - (i % 2) * 0.05, [[0, 0.17], [0.1, 0.2], [0.18, 0.12], [0.21, 0]], 5, { tex: 'cloth', double: true, tint: i % 2 ? 0xd8a860 : 0xc4904e, solid: false, cell: 9 }, false);
    }
  });
  // What was raked out of it lies against both sides of the mouth, too steep to stand on: whoever goes through keeps to the middle.
  for (const s of [-1, 1]) {
    const p = (o: number, y: number, z: number): P => [x + s * o, y, z],
      ash: Coat = { tex: 'stone', tint: 0x5a443c, solid: 'stone', cell: 1 },
      [a, b, c, d] = [p(0.78, 0, 46.5), p(0.78, 0, 47.68), p(2.1, 1.68, 47.68), p(2.1, 1.68, 46.5)];
    if (s > 0) m.quad(a, b, c, d, ash);
    else m.quad(b, a, d, c, ash);
    m.poly(s > 0 ? [p(2.1, 0, 46.5), a, d] : [a, p(2.1, 0, 46.5), d], { ...brick, tint: 0x9a6c56 });
    for (let i = 0; i < 5; i++) {
      const t = 0.08 + ((i * 3) % 5) * 0.13;
      m.lathe(x + s * (0.78 + t * 1.32), t * 1.68 - 0.04, 46.62 + i * 0.17, [[0, 0.1], [0.12, 0]], 5, { tex: 'stone', tint: i % 2 ? 0x3a2e2c : 0xff9a4c, glow: i % 2 ? 0 : 0.9, solid: false, cell: 9 }, false);
    }
  }
  // Its warmth lies on the bread at both sides. In the mouth there is only as much of it as comes round the edge of a door.
  for (const s of [-1, 1]) k.light(x + s * 2.75, 1.5, 45.2, 0xff8a3c, 5.5, 1.3);
  m.quad([x + 1.07, 0.08, 47.72], [x + 1.01, 0.08, 47.72], [x + 1.03, 1.95, 47.72], [x + 1.05, 1.95, 47.72], { tex: 'cloth', double: true, tint: 0xff9a4c, glow: 1, solid: false, cell: 9 });
  k.halo(x + 1.02, 0.7, 47.6, 0xff8a3c, 1.7, 0.36, 0.16);
  // Its chimney is the tallest she has.
  m.box(x + 2, 4.3, 46.6, 1.5, 8.2, 1.4, { tex: 'stone', tint: 0xa07a62, uv: 1.3, foot: 0.3, cell: 3 }, 'b');
  m.box(x + 2, 12.4, 46.6, 1.8, 0.2, 1.7, { ...slab, cell: 9 });
  for (const s of [-0.35, 0.35]) m.lathe(x + 2 + s, 12.6, 46.6, [[0, 0.24], [0.8, 0.18], [0.9, 0.26]], 7, { tex: 'sv-wash', tint: tint.rust, solid: false, cell: 9 });
  r.mark('flue', x + 2, 13.6, 46.6);
  // Along her walls, what goes in at the front of it: what is baked to the one side, what is burnt to the other. Round the corners as well.
  for (const s of [-1, 1]) {
    const pile = s < 0 ? flour : logs;
    m.at(x + s * (w / 2 - 0.4), 0.03, 42.88, (-s * Math.PI) / 2, () => pile(k, 5.3));
    m.at(x + s * 2.52, 0.03, z0 + 0.4, 0, () => pile(k, 0.92, 0.9));
  }
  k.lantern(x, h - 0.25, 42.3, { drop: 0.7, power: 0.7, lone: false });
}

/** A trapdoor by a winch, or so everybody calls it. The trap was let into the side when they got tired of lifting it. */
export function hatch(k: Kit, r: ShapeKit) {
  const { m } = k,
    q = r.doors['se-hatch'],
    z = q.at[2],
    x0 = half(z) - 0.4;
  m.box((x0 + 24) / 2, -0.31, z, 24 - x0, 0.3, 4.4, board);
  port(k, q, 'hatch');
  doorWall(k, q, 4.4, 3.6, { ...board, tint: 0x7a6450 });
  for (const s of [-1, 1]) {
    k.beam([22, 0, z + s * 2.1], [22, 3.3, z + s * 2.1], 0.2, 0.2, oak);
    k.beam([22, 3.3, z + s * 2.1], [24, 3.7, z + s * 2.1], 0.16, 0.18, oak);
    m.box(22.98, 0.01, z + s * 2.12, 1.9, 1, 0.1, { ...board, cell: 9 }, 'b');
  }
  m.with(new Matrix4().makeRotationZ(0.225).setPosition(22.75, 3.52, z), () => m.box(0, 0, 0, 2.5, 0.12, 5, { tex: 'shingle', tint: tint.roof, solid: 'wood', cell: 3 }));
  // The high end beds onto the door head. The lamp hangs from a tie between the rafters.
  m.box(23.64, 3.56, z, 0.56, 0.21, 4.4, trim, 'tb');
  m.box(22.2, 3.18, z, 0.24, 0.23, 4.32, trim, 't');
  k.lantern(22.2, 3.2, z, { drop: 0.3, radius: 9, power: 1.9 });
  // Bulbs over the yard, from the gallery to the porch.
  k.festoon([15.2, 4.75, -21.1], [22, 3.4, z - 2.1], 0.5, 11, 1.7);
  // Set the drum clear of the house, with the crank on the yard side. The standing end
  // goes through a fairlead over the shutter, clear of the lamp on the porch.
  const drum: P = [20.6, 1.3, z + 1.92],
    iron: Coat = { tex: 'iron', tint: tint.iron, solid: 'metal' },
    blue: Coat = { tex: 'rope', tint: 0x399fff, glow: 1, solid: false, cell: 9 };
  m.at(...drum, 0, () => {
    for (const s of [-1, 1]) {
      k.beam([0, -1.3, s * 0.7], [0, 0, s * 0.6], 0.18, 0.18, oak);
      m.box(0, 0, s * 0.6, 0.18, 1.65, 0.18, oak);
      m.bar([0, 0, s * 0.47], [0, 0, s * 0.53], 0.39, { ...oak, solid: false }, 8);
    }
    m.box(0, 1.65, 0, 0.24, 0.18, 1.52, oak);
    k.beam([0, 0, -1], [0, 0, 0.8], 0.1, 0.1, iron);
    m.with(new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, -0.48), () =>
      m.lathe(0, 0, 0, Array.from({ length: 7 }, (_, i) => [i * 0.16, i % 2 ? 0.36 : 0.29]), 7, blue, false));
    m.bar([0, 0, -1], [0.32, 0.38, -1], 0.06, { ...iron, solid: false }, 4);
    m.bar([0.32, 0.38, -1], [0.32, 0.38, -1.3], 0.08, { ...oak, solid: false }, 5);
  });
  m.box(23.4, 2.99, z + 0.84, 0.46, 0.43, 0.47, { ...iron, solid: false });
  m.bar([drum[0], 1.53, drum[2] + 0.19], [23.41, 3.2, z + 0.84], 0.105, blue, 6);
  // It is there to be followed by its blue. Dreamt, there is another thread to follow.
  if (!r.flag(DREAMT)) blueLine(k, drum, blue);
}

/** From the post with the arms over the bobbin, then down where one can see it from the street.
 * The two lamps take the strain between the corners of the drying gallery. */
function blueLine(k: Kit, drum: P, blue: Coat) {
  const { m } = k,
    line: [P, number][] = [
      [[-0.9, 3.72, 11.6], 0], [[0.3, 6.71, 0.19], 0.55],
      [[6.3, 2.14, -6.9], 0.22], [[6.08, 2.53, -20.91], 0.21],
      [[10.2, 2.24, -21.8], 0.08], [[15.78, 2.54, -20.91], 0.12],
      [[drum[0] - 0.19, drum[1] + 1.53, drum[2] - 0.19], 0.14],
    ];
  for (let i = 1; i < line.length; i++) {
    const [[x, y, z], sag] = line[i];
    k.cord(line[i - 1][0], line[i][0], sag, 0.1, blue);
    if (i === line.length - 1) break;
    // Braced hangers under the two corners. Leave the setts clear below.
    if (i === 3 || i === 5) {
      const timber = { ...oak, solid: false } as const;
      m.box(x, y - 0.4, z, 0.22, 5 - y, 0.22, timber);
      k.beam([x, y + 0.31, z], [x + (i === 3 ? 1.2 : -1.2), 4.57, z], 0.14, 0.16, timber);
      k.beam([x, y + 0.31, z], [x, 4.57, z + 1.2], 0.14, 0.16, timber);
    }
    for (const h of [-0.18, 0.02]) m.lathe(x, y + h, z, [[0, 0.14], [0.1, 0.23], [0.2, 0.14]], 6, blue, false);
  }
  // Up through the guide so the line clears the heads of people crossing the yard.
  const [guide] = line[line.length - 1];
  m.box(guide[0], guide[1] - 0.14, guide[2], 0.32, 0.3, 0.32, { ...trim, tex: 'iron' });
  m.bar(guide, [drum[0] - 0.26, drum[1] + 0.08, guide[2]], 0.1, blue, 6);
  for (const y of [3.5, 3.65]) m.lathe(-0.9, y, 11.6, [[0, 0.12], [0.07, 0.16], [0.14, 0.12]], 6, blue, false);
}

/** Up beside the eye: the ledge the rings lead to. Two staves stand close under it, close enough for a back and two feet. */
export function mooring(k: Kit, r: ShapeKit) {
  const { m } = k,
    q = r.doors['se-mooring'],
    [x, y] = q.at,
    bone: Coat = { tex: 'sv-wash', tint: 0xbcae96, uv: 5, cell: 3, solid: 'metal' };
  port(k, q, 'ring');
  doorWall(k, q, 4.6, 4, { ...board, tint: 0x93806d }, { ...board, tint: 0x78909c });
  k.deck(x, y, -45.9, 4.6, 3.6);
  k.rail([[x - 2.2, y, -47.2], [x - 2.2, y, -44.2]], 0.9, 'rope');
  k.rail([[x + 2.2, y, -47.2], [x + 2.2, y, -45.4]], 0.9, 'rope');
  const shoe: Coat = { tex: 'iron', tint: 0x6f6a62, solid: false, cell: 0.9 },
    turns: Coat = { tex: 'rope', tint: tint.rope, solid: false, cell: 9 };
  for (const s of [-1, 1]) m.at(x + s * 1.5, 0, -43.7, 0, () => {
    const top = y + (s < 0 ? 2.2 : 1.2),
      brow = top - 0.13,
      crown = (w: number, d: number, h: number): P[] => [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]];
    m.box(0, EYE - 10.4, 0, 0.5, brow - EYE + 10.4, 1.7, bone, 't');
    // Its head: shod in iron against splitting, and rubbed round by everybody who has come up over it.
    const [low, high] = [crown(0.31, 0.91, brow), crown(0.17, 0.74, top)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      m.quad(low[i], low[j], high[j], high[i], { ...bone, tint: 0xb4a68c, solid: false });
    }
    m.poly(high, { ...bone, tint: 0xc8bca0 });
    m.box(0, brow - 0.3, 0, 0.62, 0.3, 1.82, shoe, 't');
    // Where it comes up through the boards they are cut round it, and an iron lies over the cut.
    m.box(0, y - 0.05, 0, 0.7, 0.13, 1.9, shoe, 'b');
    // One of them has the end of the rail made fast to it.
    if (s < 0) for (const h of [0.74, 0.83, 0.92]) m.box((h - 0.83) * 0.1, y + h, 0, 0.57, 0.085, 1.77, turns, 'b');
  });
  k.cord([x - 2.2, y + 0.67, -44.18], [x - 1.77, y + 0.8, -43.9], 0.04, 0.035, turns);
  // Bars between them, too far apart for a ladder.
  for (const h of [EYE - 10.2, EYE - 4]) m.box(x, h, -43.9, 2.6, 0.3, 1.2, bone);
  for (const s of [-1, 1]) k.beam([x + s * 2, y - 0.3, -47.6], [x + s * 1.6, y - 4, -44.4], 0.2, 0.24, oak);
  k.lantern(x + 1.6, y + 3.4, -46.6, { drop: 0.3, radius: 9, power: 1.1 });
  k.beam([x + 1.6, y + 3.4, -47.4], [x + 1.6, y + 3.45, -46.4], 0.1, 0.1, trim);
  // Rings for a line, the first four metres over the seat, each beside a board to come down on (heights.ts, belt).
  const [wx, wz] = wire;
  r.mark('ring', wx + 0.63, EYE - 4.4, wz - 0.06);
  r.mark('ring', wx - 1.03, EYE + 1, wz + 1.12);
  r.mark('ring', x + 0.4, y + 4.4, -45.2);

  // A cradle left hanging off the eye. The forward half of its gangway tore loose,
  // taking the sail with it. From the seat (or a miss), run up the belly of the sail.
  const rope: Coat = { tex: 'rope', tint: tint.rope, solid: false, cell: 4 },
    nest = -19.3,
    lip = -32.8,
    deck = 30.2;
  k.deck(nest, deck, lip + 4.6, 4, 9.2);
  k.rail([[nest - 1.9, deck, lip + 1], [nest - 1.9, deck, lip + 9], [nest + 1.9, deck, lip + 9], [nest + 1.9, deck, lip + 0.6]], 0.9, 'rope');
  for (const z of [lip + 0.4, lip + 8.4]) {
    k.beam([nest - 2.4, deck - 0.32, z], [nest + 2.4, deck - 0.32, z], 0.24, 0.26);
    for (const s of [-1, 1]) {
      const foot: P = [nest + s * 2.22, deck - 0.32, z];
      // These four are taut. Only the lines to the eye need a curve.
      m.bar(foot, [nest + s * 1.3, 48, z + 1.2], 0.085, rope, 4);
      k.cord(foot, [wx, 43, wz], 1.2, 0.055, rope);
    }
  }
  // Two torn stringers and the last length of handrail.
  for (const s of [-1, 1]) {
    const a: P = [nest + 1.8 * s, deck - 0.16, lip],
      b: P = [a[0] + 0.22, deck - 1.2 - s * 0.7, lip - 0.85];
    k.beam(a, b, 0.19, 0.15);
    k.cord([a[0], deck + 0.6, lip + (s < 0 ? 1 : 0.6)], b, 0.35, 0.045, rope);
    k.beam([nest + s * 2.2, deck - 0.3, lip + 0.4], [nest + s * 2.6, 28.65, lip], 0.15, 0.2);
  }
  // A scrap of sail still caught under the board across the gap.
  const rag: Coat = { tex: 'cloth', tint: 0xb04e34, solid: false, double: true, cell: 2 };
  m.tri([-19.5, 32.12, -40.65], [-18.4, 32.12, -41.14], [-19.1, 31.5, -40.4], rag);
  k.cord([-19.5, 32.12, -40.65], [-19.1, 31.5, -40.4], 0.08, 0.04, rope);
  k.cord([-19.1, 31.5, -40.4], [-19.3, 30.65, -40.7], 0.1, 0.035, rope);

  // Carry it under the staves too, for a fast jump that slips under the board.
  const hem = (u: number, v: number): P => [
    nest + 2.6 * u,
    25.35 - (1 - u * u) * 0.22 + (v < 0 ? -v * 0.8 : 3.3 * v - 2.4 * v * (1 - v)),
    -42.9 + 10.1 * v,
  ];
  for (const t of [-0.45, 0, 1]) k.beam(hem(-1, t), hem(1, t), 0.18, 0.15);
  k.rail([hem(-1, -0.44), hem(1, -0.44)], 1, 'rope');
  for (let j = -1; j < 6; j++) {
    const a = j < 0 ? -0.45 : j / 6,
      b = (j + 1) / 6;
    for (const s of [-1, 1]) k.cord(hem(s, a), hem(s, b), 0, 0.075, rope);
    for (let i = -3; i < 3; i++) {
      const u = i / 3, v = (i + 1) / 3;
      m.quad(hem(u, a), hem(u, b), hem(v, b), hem(v, a), { ...rag, tint: i === -3 || i === 2 ? rag.tint : 0xdabe89, solid: 'cloth' });
    }
  }
  k.strip(hem(-1, 1), hem(1, 1), 0.2, 'bunting', 0.4, 4);
}

/** The net under the east rail, between two tall houses. Things that go over the side go in it, and one of them was a bell. */
export const NET: P = [22.9, -0.08, -18.8];
export function bellnet(k: Kit) {
  const { m } = k,
    [x, y, z] = NET,
    [w, d, n] = [2.1, 5, 4],
    at = (i: number, j: number): P => {
      const [u, v] = [(i / n) * 2 - 1, (j / n) * 2 - 1];
      return [x + (u * w) / 2, y - 0.42 * (1 - u * u) * (1 - v * v), z + (v * d) / 2];
    },
    rope: Coat = { tex: 'rope', tint: tint.rope, solid: false, cell: 9 };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++)
    m.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), { tex: 'lace', double: true, tint: 0x9a8a68, solid: 'web', cell: 9 }, [[0, 0], [2, 0], [2, 1], [0, 1]]);
  // Its poles, run out from her side, and the ropes back up to the rail.
  for (const s of [-1, 1]) {
    k.beam([x - w / 2 - 0.5, y - 0.3, z + (s * d) / 2], [x + w / 2 + 0.05, y + 0.035, z + (s * d) / 2], 0.13, 0.13, { ...oak, cell: 9 });
    k.cord([x + w / 2, y, z + (s * d) / 2], [half(z + (s * d) / 2) - 0.2, 1, z + (s * d) / 2], 0, 0.03, rope);
  }
  k.beam([x + w / 2 - 0.02, y + 0.1, z - d / 2 - 0.1], [x + w / 2 - 0.02, y + 0.1, z + d / 2 + 0.1], 0.09, 0.09, { ...trim, cell: 9 });
  // Somebody has built it a frame, down there, out of a chair.
  for (const s of [-1, 1]) k.beam([x - 0.1, y - 0.5, z - 0.6 + s * 0.52], [x - 0.1, y + 1.2, z - 0.6 + s * 0.36], 0.09, 0.09, trim, 'b');
  k.beam([x - 0.1, y + 1.2, z - 1.1], [x - 0.1, y + 1.2, z - 0.1], 0.11, 0.11, trim);
}

/** What the Toll Road leaves on the mat: rust-red ends off its bundles, swept to the side, a little of its green light, and the last of its rope made fast to something of the town's. */
export function threshold(k: Kit) {
  const { m } = k,
    { x, z } = TOLL,
    red: Coat = { tex: 'cloth', double: true, tint: 0x8e3f2c, solid: false, cell: 9 };
  for (const [dx, dz, a, l] of [[1, -1.75, 0.3, 0.5], [1.25, -1.5, 1.4, 0.36], [0.85, -1.4, 2.4, 0.42], [1.1, 1.72, 0.9, 0.46], [1.5, 1.6, 2, 0.3]]) {
    const y = 0.09 + (a > 2 ? 0.12 : 0);
    m.bar([x + dx - Math.cos(a) * l * 0.5, y, z + dz - Math.sin(a) * l * 0.5], [x + dx + Math.cos(a) * l * 0.5, y, z + dz + Math.sin(a) * l * 0.5], 0.075, { ...red, tint: a > 1 ? 0x8e3f2c : 0xa8553a }, 5);
  }
  m.lamp(x - 1.2, 0.8, z, 0x9fd8a8, 5, 0.9);
  m.lathe(x + 1.9, 0, z + 2.05, [[0, 0.16], [0.5, 0.13], [0.56, 0.2], [0.66, 0.18], [0.7, 0]], 7, { tex: 'iron', tint: tint.iron, solid: 'metal', cell: 9 }, false);
  k.cord([x - 2, 0.2, z + 1.2], [x + 1.75, 0.45, z + 2], 0.2, 0.05, { tex: 'rope', tint: 0x9a5a40, cell: 9 });
  for (const y of [0.24, 0.33, 0.42]) m.lathe(x + 1.9, y, z + 2.05, [[0, 0.17], [0.045, 0.2], [0.09, 0.17]], 7, { tex: 'rope', tint: 0x9a5a40, solid: false, cell: 9 }, false);
}
