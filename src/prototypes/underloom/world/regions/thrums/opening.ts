/** The first three rooms: where the hero wakes, the comb she climbs, and somebody else's stair. */
import type { Shapes } from '../../types';
import { bales, ball, bundles, button, festoon, picture, torn, type Hole } from './dress';
import { c, dark, flight, k, lid, net, oak, onWall, planks, shelf, skyhole, timbers, windowed, type Coat, type Mason, type P, type ShapeKit } from './bits';

/** Height of the great heap at a point of its room: a mound, the hollow she wakes in, and a trench that winds up out of it. */
const wound: P[] = [[-4.5, 3.2, 2.4], [-7.4, 4.1, 2.2], [-9.2, 5.3, -0.6], [-8.8, 6.4, -4], [-6.2, 7.3, -6.6], [-3, 8.3, -6.4], [-0.6, 9.4, -3.6]];
export function heapAt(x: number, z: number) {
  const d = Math.hypot(x + 2.5, z * 0.94),
    bump = (Math.sin(x * 1.7 + z * 0.9) + Math.sin(z * 2.3 - x * 0.6)) * 0.12;
  let y = 8 - Math.max(0, d - 4.4) * 0.97 + bump * Math.min(1, Math.max(0, 11 - d) / 3);
  // A cap on the north side, to look round from.
  const cap = Math.hypot(x + 0.6, z + 3.6);
  y = Math.max(y, Math.min(9.4, 9.4 - (cap - 1.6) * 0.95));
  // Out of the sides of the hollow, steep.
  const cr = Math.hypot(x + 4.5, z - 2.4);
  y = Math.min(y, 3.2 + Math.max(0, cr - 2) * 2.6);
  // The trench.
  let near = 1e9,
    at = 0;
  for (let i = 1; i < wound.length; i++) {
    const [a, b] = [wound[i - 1], wound[i]],
      vx = b[0] - a[0],
      vz = b[2] - a[2],
      t = Math.min(1, Math.max(0, ((x - a[0]) * vx + (z - a[2]) * vz) / (vx * vx + vz * vz))),
      q = Math.hypot(x - a[0] - vx * t, z - a[2] - vz * t);
    if (q < near) {
      near = q;
      at = a[1] + (b[1] - a[1]) * t;
    }
  }
  const s = Math.min(1, Math.max(0, (near - 1.3) / 1.1));
  y = at + (y - at) * s * s * (3 - 2 * s);
  return Math.max(-0.06, y);
}

/** One blade of a pair of shears, point down: from its tip up `h`, leaning. */
function blade(m: Mason, x: number, y: number, z: number, yaw: number, h: number) {
  const steel: Coat = { tex: 'iron', tint: 0xb9c2b4, solid: 'metal', cell: 3 },
    edge: Coat = { ...steel, tint: 0xe6ecd8 };
  c.tilted(m, x, y, z, yaw, -0.05, 0.13, () => {
    const w = h * 0.11,
      rows: [number, number, number][] = [[0, -0.1, 0.1], [h * 0.12, -w * 0.55, w * 0.3], [h * 0.4, -w * 0.9, w * 0.5], [h * 0.58, -w, w * 0.55], [h * 0.66, -w * 0.8, w * 0.5], [h * 0.72, -w * 0.35, w * 0.45], [h * 0.98, -w * 0.25, w * 0.35]];
    for (let i = 1; i < rows.length; i++) {
      const [ya, la, ra] = rows[i - 1],
        [yb, lb, rb] = rows[i],
        t = 0.34;
      m.quad([la, ya, t * 0.3], [ra, ya, t], [rb, yb, t], [lb, yb, t * 0.3], steel);
      m.quad([ra, ya, -t], [la, ya, -t * 0.3], [lb, yb, -t * 0.3], [rb, yb, -t], steel);
      m.quad([ra, ya, t], [ra, ya, -t], [rb, yb, -t], [rb, yb, t], steel);
      m.quad([la, ya, -t * 0.3], [la, ya, t * 0.3], [lb, yb, t * 0.3], [lb, yb, -t * 0.3], edge);
    }
    // The pivot.
    m.with(new Mat().makeRotationX(Math.PI / 2).setPosition(-w * 0.2, h * 0.6, 0.45), () => c.turned(m, 0, 0, 0, [[-0.1, w * 0.3], [0.12, w * 0.3], [0.2, w * 0.2]], 10, { tex: 'brass', tint: 0x9a8f68, solid: false }));
  });
}
import { Matrix4 as Mat } from 'three';

/** Rope wound round a hall, coil on coil: the inside of a knot. Flat to touch. */
export function windings(m: Mason, r: ShapeKit, sides: string, o: { thick?: number; from?: number; to?: number; tint?: number; every?: number; holes?: Hole[] } = {}) {
  const t = o.thick ?? 1.6,
    from = o.from ?? 0,
    to = o.to ?? r.h - 0.6;
  for (const side of sides as unknown as Iterable<'n' | 's' | 'e' | 'w'>)
    onWall(r, m, side, (long, doors) => {
      const n = Math.round((to - from) / t),
        z = Math.max(-0.1, t * 0.52 - 0.5);
      for (let i = 0; i < n; i++) {
        if (o.every && i % o.every) continue;
        const y = from + ((i + 0.5) * (to - from)) / n,
          tint = c.shade(o.tint ?? k.hue.old, 0.72 + ((i * 7) % 5) * 0.09);
        let a = -long;
        const gaps = (o.holes ?? []).filter((q) => q[0] === side).map((q) => ({ x: (q[1] + q[2]) / 2, w: q[2] - q[1] + 0.8, y: q[3] - 0.3, h: q[4] - q[3] + 0.3 }));
        for (const q of [...[...doors, ...gaps].filter((q) => y + t * 0.6 > q.y - 0.1 && y - t * 0.6 < q.y + q.h + 0.3).sort((p, q) => p.x - q.x), { x: 1e3, w: 1.6e3 }]) {
          const b = Math.min(long, q.x - q.w / 2 - 0.35);
          if (b - a > 1) c.tube(m, [[a, y, z], [c.mix(a, b, 0.3), y + 0.12, z + 0.1], [c.mix(a, b, 0.7), y - 0.08, z + 0.06], [b, y + 0.04, z]], t * 0.52, c.deco({ tex: 'twist', tint, cell: 4 }), { n: 8, caps: b < long || a > -long });
          if (b - a > 1 && z > 0.2 && y < from + 5) m.clip((a + b) / 2, y - t / 2, (z + t * 0.35) / 2, b - a, t, z + t * 0.35, 'cloth');
          a = q.x + q.w / 2 + 0.35;
        }
      }
    });
}

const shapes: Shapes = {
  /* 24 x 28 x 24. The bay under the hole in Selvage where the sweepings go. Out by the east door. */
  heap(m, r) {
    const D = r.doors['th-1'].at;
    // Rag: red bales and blue ones, pressed and tied, to the ceiling. One has come out, on the side of the sun.
    const rag = { tex: 'folded', tint: 0x9a5a4c, solid: 'cloth', cell: 3, foot: 0.4 } as const,
      hole: Hole = ['w', -11, -3.6, 14, 21.4];
    r.floor({ ...k.floor, cell: 3 });
    for (const s of ['n', 's', 'e'] as const) r.wall(s, rag);
    torn(m, r, hole, rag, { tint: 0xa8705a });
    bales(m, r, 'nsew', [0xb4574a, 0xb4574a, 0x5d7ea6, 0x5d7ea6, 0x8f3f3c, 0xcdb792], { holes: [hole], h: 2.2 });
    timbers(m, r, 'nsew', { every: 11, rails: [9, 18], skip: (s, x, y) => s === 'w' && x < -3 && x > -11.2 && y !== 9 });
    lid(m, r, { every: 3.4 });
    bundles(m, r, 9, [0xb4574a, 0x5d7ea6, 0xcdb792], { low: 17, keep: (x, z) => Math.hypot(x + 4.2, z - 1.6) < 4.4 });
    const N = 34;
    c.lie(m, 0, 0, 22.8, 22.8, N, N, (u, v) => heapAt(u * 11.4, v * 11.4), { ...k.litter, tint: 0xb39c80, solid: 'cloth' });
    // The hole they all fell through.
    skyhole(m, r, -4.2, 26.6, 1.6, 5, 5, 23, { n: 3 });
    // What lies across the way out: over the first, on to the second.
    k.cord(m, [-11.2, 6.3, -2.7], [-6.1, 6.4, -1.7], { r: 0.5, sag: 0.2, solid: true, tint: 0xb4574a });
    // Rags on the heap, that it is made of.
    for (const [x, z, w, d, yaw, tint] of [[-7.8, 7.6, 3.4, 2.4, 0.4, 0xb4574a], [2.4, -7.4, 3, 2.6, 1.2, 0x5d7ea6], [3.4, 3.4, 3.6, 2.2, -0.5, 0xcdb792], [-3.6, 7.8, 2.6, 2.2, 0.9, 0x5d7ea6], [2.6, -1.8, 2.4, 1.8, 0.2, 0x8f3f3c], [7.2, 0.6, 2.8, 2, 0.8, 0x5d7ea6], [-9.4, -7.4, 3, 2.4, 0.1, 0xb4574a]] as const)
      m.at(x, 0, z, yaw, () => c.lie(m, 0, 0, w, d, 5, 4, (u, v) => (Math.abs(u) + Math.abs(v) > 1.75 ? null : heapAt(x + (Math.cos(yaw) * u * w + Math.sin(yaw) * v * d) / 2, z + (Math.cos(yaw) * v * d - Math.sin(yaw) * u * w) / 2) + 0.07), { tex: 'weave', tint, solid: false, cell: 2, uv: 2, double: true }));
    blade(m, 7.6, 0.05, -7.4, -0.72, 26.6);
    k.light(m, r, D[0] - 1.6, 0, D[2] + 2.6, { kind: 'post', power: 2.4, reach: 13 });
    r.mark('wake', -4.5, 3.3, 2.6, Math.PI * 0.9);
    r.mark('ahead', -7.4, 4.1, 2.2);
    r.mark('crook', -5.6, 3.3, 1, 0.4);
    r.mark('wake-cam', -3.4, 4.4, 4.6, 2.6);
    r.mark('lookup', -4.2, 27, 1.6);
    r.mark('summit', -0.6, 9.4, -3.6, Math.PI / 2);
    for (const [x, z] of [[-9, -1], [-6.4, -6.4], [-0.6, -3.6], [4, -1.4], [10.6, 0.3]]) r.mark('farthing', x, heapAt(x, z), z);
    r.mark('nib', 8.6, heapAt(8.6, 4), 4);
    // Where the boot goes: along the trench to the top, and a little way down towards the door.
    for (const [x, , z] of [...wound, [1.6, 0, -2.6]] as P[]) r.mark('boot', x, heapAt(x, z), z, Math.PI / 2);
  },

  /* 28 x 24 x 40. A comb stood on its back, wedged between the walls. In at the west, z 6.3, y 0. Out at the south, y 12. */
  combings(m, r) {
    const out = r.doors['th-2'].at;
    // Straw, or what combs bring out that is like it.
    const straw = { tex: 'thrum', tint: 0xc9a862, solid: 'cloth', cell: 3, foot: 0.4 } as const,
      hole: Hole = ['s', 1.4, 12.4, 15.8, 22.6];
    r.floor({ ...k.litter, tint: 0xb39a62, cell: 3 });
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, straw);
    torn(m, r, hole, straw, { tint: 0xd2b878, edge: { ...straw, cell: 2 } });
    bales(m, r, 'nsew', [0xd8b668, 0xc9a052, 0xe2c987, 0xb08c4c], { holes: [hole], tex: 'wound', h: 2.6, long: 5.4, tie: 0x9a5236 });
    timbers(m, r, 'nsew', { every: 9, rails: [10.2], skip: (s, x) => s === 's' && x > 1 && x < 13 });
    lid(m, r, { along: 'x' });
    bundles(m, r, 12, [0xd8b668, 0xe2c987, 0xb08c4c], { low: 16.5, keep: (x, z) => Math.hypot(x - 5, z - 6) < 5 || Math.abs(x - 10) < 2 });
    const horn: Coat = { tex: 'bone', tint: 0xc2895a, solid: 'wood', cell: 2 };
    // Its back, bedded in the floor, wall to wall; the teeth, and those that broke.
    m.box(0, 0, -5, 26.8, 0.5, 2.6, horn, 'bew');
    const stubs = [1.1, 2.3, 3.6, 4.9, 4.9];
    for (let i = 0; i < 14; i++) {
      const x = -12.4 + i * 1.9,
        h = i < 5 ? stubs[i] : i < 6 ? 0.9 : 17 + Math.sin(i) * 0.6;
      m.box(x, 0.5, -5, i < 6 ? 1.72 : 1.4, h - 0.5, i < 6 ? 2.2 : 1.5, horn, 'b');
      if (h > 9) c.turned(m, x, h, -5, [[0, 0.75], [1.4, 0.36], [2, 0.05]], 4, { ...horn, solid: false }, { turn: Math.PI / 4 });
    }
    // What it combed out, caught on it: a shelf of felt, and a higher one.
    const wad: Coat = { ...k.litter, tint: 0xc4a868, solid: 'cloth', cell: 2 };
    m.box(2.75, 0, -2, 7.7, 4.9, 6.6, wad, 'b', k.floor);
    m.box(10, 0, -4.2, 6.8, 7.6, 11, wad, 'b', k.floor);
    m.box(5.5, 4.9, -3.6, 2.2, 1.45, 3.3, wad, 'be', k.floor);
    // A beam over all of it, wall to wall, with a cord down to where you stand.
    m.box(12.1, 12.2, 0, 1.7, 1, 38.8, oak, 'ns');
    for (const z of [-17, 3.4]) m.box(12.1, 0, z, 1, 12.2, 1, oak, 'bt');
    k.cord(m, [10, 15.4, -1.4], [10, 7.7, -1.4], { r: 0.11, hold: 'pole', knots: 5, ends: [false, true] });
    c.beam(m, [6, 15.4, -1.4], [13.4, 15.4, -1.4], 0.4, 0.4, dark);
    // Down off the beam to the way out.
    shelf(m, r, 's', -out[0] + 0.4, out[1], 8.2, 6.4);
    // Lower, off the way, seen from the beam.
    shelf(m, r, 'e', 9.6, 7.2, 4.6, 3.4);
    r.mark('lint', 11.8, 7.2, 9.6);
    r.mark('tangle', 12.1, 13.2, 7.4);
    skyhole(m, r, 5, 22.6, 6, 5, 4, 18, { n: 1, power: 1 });
    // What becomes of it: wound up, by somebody, and put by the wall in order of finishing.
    ball(m, -11, 0, 16.4, 1.7, 0xb4574a, [-5, 0, 10.6]);
    ball(m, -7.6, 0, 17.6, 1.1, 0x5d7ea6);
    ball(m, -5, 0, 17.9, 0.8, 0xe2c987);
    ball(m, 11.6, 0, 9.4, 1.5, 0x7f9a56, [5, 0, 13.4]);
    ball(m, 11.9, 0, 12.6, 0.9, 0xb4574a);
    ball(m, 4.9, 4.9, 0.2, 0.55, 0x5d7ea6);
    // Two teeth it has lost, long ago; there is a groove in one from being sat on.
    for (const [a, b] of [[[-12.6, 0.7, -9], [4, 0.7, -12.4]], [[-10, 0.7, -16.6], [6.6, 0.7, -15.2]]] as [P, P][]) c.tube(m, [a, c.mixP(a, b, 0.86), b], (t) => (t > 0.9 ? 0.2 : 0.8), horn, { n: 6 });
    c.clutter(m, -11.6, 0, 10.6, 0.6, ['basket', 'basket', 'reel'], { tint: 0xb39460, n: 5, wide: 3 });
    c.clutter(m, 12.2, 7.6, -7.6, -1.2, ['basket', 'sack'], { tint: 0xb39460, n: 3 });
    for (const [x, y, z, n] of [[-12, 0, 18.4, 5], [-12.6, 0, -2.6, 4], [0.6, 0, 15.6, 3], [12.4, 0, 16.6, 5], [-0.4, 4.9, -4, 2], [8, 7.6, -8.8, 3], [-3, 0, 2.6, 2]]) k.tufts(m, x, y, z, { r: 1.4, n, h: 0.7, tint: 0xd8b668 });
    k.light(m, r, -0.2, 4.9, 0.4, { kind: 'post', yaw: 2.4 });
    k.light(m, r, 7.4, 7.6, 0.4, { kind: 'post', yaw: 2.4 });
    k.light(m, r, -12.2, 0, 8.6, { kind: 'post' });
    k.light(m, r, out[0] - 3.2, out[1], 18, { kind: 'post' });
    for (const p of [[-12.6, 0, 5], [-6.7, 5, -5], [3.4, 5, -1.4], [10, 7.6, -5], [9.3, 12, 18.6]] as P[]) r.mark('farthing', ...p);
    for (const [x, y, z] of [[-9, 0, 12], [-3, 0, 12], [1, 4.9, -1], [9, 7.6, -7]]) r.mark('nib', x, y, z);
  },

  /* 28 x 40 x 28. A stairwell in a house for somebody twenty times her size. In at the bottom, north west; out at the top, north east. */
  stair(m, r) {
    // Stone, with moss in the joints: the only house wall for a long way round.
    const stone: Coat = { ...k.rock, tint: 0xb4b2a0, cell: 3 },
      ashlar: Coat = { tex: 'quaystone', tint: 0xc4c2ae, solid: 'stone', cell: 3.4, foot: 0.4 };
    r.floor(stone);
    for (const s of ['n', 'w'] as const) r.wall(s, ashlar);
    windowed(m, r, 'e', ashlar, -5.4, 4.4, 24, 33);
    torn(m, r, ['s', 3.4, 12, 20.6, 30.6], ashlar, { edge: { tex: 'gablestone', tint: 0xcac4b0, solid: 'stone', cell: 2 }, cords: 2, tint: 0x8fa06a, hang: 3 });
    timbers(m, r, 'nsew', { every: 13, rails: [12, 24], skip: (s, x, y) => (s === 'e' && Math.abs(x) < 6 && y !== 12) || (s === 's' && x > 2.8 && x < 12.6 && y !== 12) });
    lid(m, r);
    bundles(m, r, 7, [0x9fae74, 0xc8c0a0, 0x7f9462], { low: 33, long: [1.5, 3], keep: (_, z) => z < -5 });
    // Moss down the joints, from where the wet gets in.
    for (const [s, x, y, h] of [['n', 1.6, 12, 7], ['n', -5, 30, 9], ['w', -8, 22, 8], ['w', 3, 36, 12], ['s', -4, 30, 9], ['e', 9, 20, 8]] as const) onWall(r, m, s, () => c.strands(m, [x - 2, y, 0.16], [x + 2, y, 0.16], h, { tint: 0x86a05c, wide: 1.6, gaps: 0.2 }));
    const red = 0xb8483a,
      rise = 1.7,
      run = 2.8,
      W = 6.4;
    // Up the west wall, along the north, down... no: up the east, and back over itself to the door.
    flight(m, -10.2, 0, 7, W, 5, rise, run, { inner: 1, runner: red });
    planks(m, -10.22, 8.5, -10.22, W + 0.04, 6.44);
    m.at(-7, 0, -10.2, -Math.PI / 2, () => flight(m, 0, 8.5, 0, W, 5, rise, run, { inner: 1, skip: [2], runner: red }));
    planks(m, 10.22, 17, -10.22, W + 0.04, 6.44);
    m.at(10.2, 0, -7, Math.PI, () => flight(m, 0, 17, 0, W, 5, rise, run, { inner: 1, runner: red }));
    planks(m, 7.12, 25.5, 10.22, 12.64, 6.44);
    flight(m, 3.9, 25.5, 7, W - 0.4, 5, rise, run, { inner: -1, runner: red });
    planks(m, 7.02, 34, -10.22, 12.84, 6.44);
    // The carpet goes all the way up. It has been taken care of; nobody can say by whom.
    for (const [x, y, z, w, d] of [[-7.35, 0, -11.9, 6.3, 3], [-5, 0, -0.5, 2.6, 19.8], [-7.75, 0, 10.9, 8.1, 3], [-10.2, 0, 8.38, 3.2, 2.04], [-10.2, 8.5, -9.4, 3.1, 4.9], [-7.8, 8.5, -10.2, 1.7, 3.2], [7.8, 17, -10.2, 1.7, 3.2], [10.2, 17, -9.3, 3.2, 5], [10.2, 25.5, 9.4, 3.2, 5], [5.45, 25.5, 10.3, 6.4, 3.2], [3.9, 25.5, 7.8, 3, 1.9], [3.9, 34, -9.4, 3, 5], [8.2, 34, -10.4, 5.7, 3], [11.3, 34, -12.6, 2.4, 1.5]] as const) m.box(x, y - 0.02, z, w, 0.08, d, { tex: 'weave', tint: red, solid: false, cell: 1.6 }, 'b');
    // A week's washing between the walls. The one between the shirts was hung out as a bell and taken in as a bell: its pegs are still up.
    const line: P[] = c.sag([-13.4, 23.4, 4.6], [6.9, 22.7, 4.6], 0.9, 10);
    c.tube(m, line, 0.05, c.deco({ tex: 'twist', tint: 0xd8d0b4 }), { n: 4, hold: 'cable' });
    const pegged = (x: number) => c.mix(23.4, 22.7, (x + 13.4) / 20.3) - 0.9 * (1 - ((x + 3.25) / 10.15) ** 2);
    for (const [x, w, h, tint] of [[-10.6, 2.2, 3, 0xe8e2cc], [-7.7, 1.5, 2.2, 0xb4574a], [-5.4, 2, 3.4, 0xd9c9a0], [1.9, 2, 3.2, 0xe8e2cc], [4.6, 2.2, 2, 0x6f8fb0]] as const) {
      const y = pegged(x);
      m.quad([x - w / 2, y - h, 4.7 + (x % 1) * 0.3], [x + w / 2, y - h * 0.97, 4.6], [x + w / 2, y, 4.62], [x - w / 2, y, 4.62], { tex: 'weave', tint, solid: false, cell: 2, uv: 1.4, double: true });
      for (const s of [-1, 1]) m.box(x + s * (w / 2 - 0.1), pegged(x + s * (w / 2 - 0.1)) - 0.14, 4.62, 0.07, 0.3, 0.12, c.deco({ tex: 'plain', tint: 0xc09a62 }));
    }
    for (const x of [-3.7, 0.1]) m.box(x, pegged(x) - 0.14, 4.62, 0.07, 0.3, 0.12, c.deco({ tex: 'plain', tint: 0xe0b44e }));
    // A baluster that fell where a tread is gone.
    c.beam(m, [-2.6, 11.1, -8.2], [2.8, 14.9, -8.6], 0.8, 0.7, { ...oak, cell: 2 });
    // Down from the door of the Ropewalk.
    const t = r.doors['th-16'].at;
    m.at(t[0], 0, t[2] - 2.6, 0, () => {
      m.box(0, 0, 1, 4, 2, 2, stone, 'b');
      m.with(new Mat().makeRotationY(Math.PI), () => c.stair(m, 0, 0, 2.4, 3.4, 2, 2.4, stone));
    });
    // The family, up the wall as one goes up the stair. One is out at present.
    picture(m, r, 'w', -0.8, 6.8, 2, 2.6, 'tapestry');
    picture(m, r, 'w', 3.6, 9, 2.6, 2.2, 'clothback');
    picture(m, r, 'n', -3.7, 13.2, 1.9, 2.7, 'clothback', 0xc8d8c0);
    picture(m, r, 'n', 0.2, 15.2, 2.3, 3);
    picture(m, r, 'n', 4, 17.8, 2.8, 2.2, 'tapestry', 0xb8c4d8);
    picture(m, r, 'e', -3, 20.6, 1.8, 2.3, 'clothback', 0xd8b8b0);
    button(m, 11.6, 0, -11.9, 1.5, -0.5);
    c.clutter(m, 10.8, 0, 10.6, 2.4, ['bucket', 'basket', 'reel'], { n: 5, wide: 3 });
    for (const [x, z, n] of [[12.4, 4, 5], [-12.4, -12.4, 3], [12.6, -6, 4], [1, 12.6, 5], [-1.6, 12.4, 3], [4.4, -12.6, 4]]) k.tufts(m, x, 0, z, { r: 1.2, n, h: 0.55, tint: 0x8aa65c });
    // A lamp at every turn, on the wall: somebody still goes round with the oil.
    k.light(m, r, -13.3, 11.6, -10.4, { kind: 'wall', yaw: Math.PI / 2, power: 4, reach: 15, size: 1.4 });
    k.light(m, r, 13.3, 20, -10.4, { kind: 'wall', yaw: -Math.PI / 2, power: 4, reach: 15, size: 1.4 });
    k.light(m, r, 13.3, 28.6, 10.4, { kind: 'wall', yaw: -Math.PI / 2, power: 4, reach: 15, size: 1.4 });
    festoon(m, r, [0.4, 37.6, -13], [13, 37.8, -13], 0.7, 1.5);
    net(m, 0, 15.4, 0.6, 12.6, 12, 1.8, [[-7, 17, -7], [7, 18, -7], [7, 24, 7], [-7, 19, 13]]);
    m.lamp(0, 36, -2, 0xdcebc4, 20, 1.2);
    m.lamp(0, 20, 8, 0xdcebc4, 18, 0.8);
    k.light(m, r, -4, 0, -11.6, { kind: 'post', power: 3, reach: 13 });
    k.light(m, r, 5.6, 34, -11, { kind: 'post' });
    r.mark('bed', 2.6, 34, -11.6, 0);
    r.mark('page', -10.4, 0, 9.4);
    r.mark('hide', -10.2, 0, -1);
    for (const p of [[-8.7, 0, -11], [-10, 0, 8], [-10, 8.5, -10], [10, 17, -10], [10, 25.5, 10], [11.3, 34, -11]] as P[]) r.mark('farthing', ...p);
    for (const [x, z] of [[6, 4], [0, -4], [9, -2]]) r.mark('nib', x, 0, z);
  },
};
export default shapes;
