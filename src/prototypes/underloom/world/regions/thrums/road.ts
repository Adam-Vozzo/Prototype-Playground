/** From the Snarl's hall to the gate of Selvage: Knot Hall, the Slipway, the Toll Road. */
import type { Shapes } from '../../types';
import { boards, c, dark, k, lid, net, oak, road, shelf, skyhole, timbers, type Coat, type P } from './bits';
import { windings } from './opening';

const shapes: Shapes = {
  /* 44 x 24 x 44. The inside of a knot. In at the south, y 0; out at the west, y 18, by what the Snarl leaves hanging. */
  knot(m, r) {
    const out = r.doors['th-4'].at;
    r.floor({ ...k.floor, cell: 3 });
    r.walls({ ...k.wall, tint: 0x5f6b52, cell: 4 });
    windings(m, r, 'nsew', { thick: 2.4, tint: 0x8c9276 });
    r.ceiling({ ...k.wall, tint: 0x4a5441, cell: 4 });
    // What it is tied to: a post in each corner of its ground.
    const ties: P[] = [[-19.6, 12, -19.6], [19.6, 12, -19.6], [19.6, 12, 12], [-19.6, 12, 12]];
    for (const [x, y, z] of ties) {
      m.box(x, 0, z, 1.8, 23.4, 1.8, oak, 'bt');
      c.tube(m, c.ring(x, y, z, 1.35, { turns: 3, rise: 1, n: 30 }), 0.2, c.deco({ tex: 'twist', tint: k.hue.rust }), { n: 5 });
      r.mark('snarl-tie', x + (x > 0 ? -1 : 1), y + 0.5, z + (z > 0 ? -1 : 1));
    }
    skyhole(m, r, 4, 23.3, -4, 8, 8, 21, { n: 3, power: 2 });
    // To jump from, and to get behind. Outside a ring of 14 m round (4, -4).
    for (const [x, z] of [[18.8, -13], [-9.8, -13.4], [2.4, 12.2]]) {
      c.turned(m, x, 0, z, [[0, 1.75], [0.3, 1.5], [1.8, 1.4]], 11, { tex: 'twist', tint: k.hue.cord, solid: 'cloth', cell: 2, uv: 2 }, { cap: { ...k.floor }, caps: 'top' });
      k.tufts(m, x, 1.8, z, { r: 1, n: 3, h: 0.4 });
    }
    for (const [x, z, yaw] of [[17.6, 6, 0.6], [-11.6, 2, 1.4], [11, 12.4, 0.2], [-4, -18.4, 0.1]]) c.tube(m, [[x - Math.cos(yaw) * 2, 0.32, z + Math.sin(yaw) * 2], [x, 0.4, z], [x + Math.cos(yaw) * 2, 0.32, z - Math.sin(yaw) * 2]], 0.52, { tex: 'twist', tint: k.hue.old, solid: 'cloth' }, { n: 8 });
    // The way out, up in the wall, and one shelf on the way to it that nobody can reach yet.
    shelf(m, r, 'w', -out[2] + 0.6, out[1], 6.6, 3.8);
    shelf(m, r, 's', 8.6, 6.4, 4.6, 3.2);
    k.braid(m, -21.2, out[1], out[2], 2.6, 3, { yaw: Math.PI / 2 });
    k.light(m, r, -20.4, out[1] + 3.6, out[2] + 2.4, { drop: 0.8 });
    if (r.flag('#snarl')) {
      k.cord(m, [-8.6, 10.6, 16.8], [-8.6, 0.6, 16.9], { r: 0.13, hold: 'pole', knots: 6, ends: [false, true], tint: k.hue.rust });
      k.cord(m, [-14.6, 21.6, 17.2], [-14.6, 5.6, 17.2], { r: 0.13, hold: 'pole', knots: 8, ends: [false, true], tint: k.hue.rust });
      c.beam(m, [-8.6, 10.6, 21.4], [-8.6, 10.6, 16.4], 0.3, 0.3, dark);
      c.beam(m, [-21.4, 21.7, 17.2], [-14.2, 21.7, 17.2], 0.34, 0.4, dark);
    }
    k.light(m, r, -15.6, 0, 20, { kind: 'post' });
    r.mark('snarl', 4, 0, -4, Math.atan2(-22.7, 26));
    r.mark('stitch', 4, 0, -4);
    r.mark('snarl-door', out[0] + 1, out[1], out[2], Math.PI / 2);
    for (const p of [[-18.7, 0, 19], [-9, 0, 15], [-4, 0, 8]] as P[]) r.mark('farthing', ...p);
  },

  /* 64 x 36 x 24. A race for shuttles, on trestles. A cage takes you up over all of it from the east door, and then you run it. */
  slipway(m, r) {
    const out = r.doors['th-5'].at;
    r.floor({ ...k.floor, cell: 4 });
    r.walls({ ...k.wall, cell: 4 });
    timbers(m, r, 'nsew', { every: 10, rails: [11, 22] });
    lid(m, r, { every: 5, along: 'x', h: 0.5 });
    // Over the east end the town begins: its floor, lying on its own joists (world/frame.ts puts those in).
    m.box(22.4, 34.01, 0, 18, 0.3, 22.8, { ...boards, tint: 0x5b6350 }, 'ensw');
    m.box(13.2, 33.6, 0, 0.5, 1.8, 22.8, oak, 'ns');
    const deck: Coat = { ...boards, cell: 2 },
      N = -6.6,
      S = 6.6,
      W = 4.4;
    // Trestles: a beam from wall to wall under both legs, on props.
    const under = (x: number, y: number) => {
      m.box(x, y - 1.1, 0, 0.7, 0.8, 22.8, oak, 'ns');
      for (const z of [-9.6, 9.6]) c.beam(m, [x, y - 1.1, z * 0.7], [x, y - 7, z + Math.sign(z) * 1.6], 0.4, 0.5, { ...oak, solid: false });
    };
    const plank = (a: P, b: P, rails = true) => {
      c.ramp(m, a, b, W, 0.3, deck);
      if (rails) for (const s of [-1, 1]) c.beam(m, [a[0], a[1] + 0.2, a[2] + (s * (W + 0.3)) / 2], [b[0], b[1] + 0.2, b[2] + (s * (W + 0.3)) / 2], 0.3, 0.9, { ...oak, cell: 3 });
    };
    // A beam across to get under: one metre, and a cloth on it to the rails.
    const low = (x: number, y: number, z: number) => {
      m.box(x, y + 1.02, z, 0.8, 1.5, W + 1.4, { ...oak, cell: 1.5 });
      for (const s of [-1, 1]) m.box(x, y - 0.3, z + s * (W / 2 + 0.45), 0.8, 1.4, 0.5, oak);
    };
    m.box(-29.7, 31.7, 0, 3.4, 0.3, 22.7, deck, 'w');
    plank([-28, 32, N], [-14, 30.7, N]);
    plank([-8.6, 30, N], [8, 28.3, N]);
    low(-1.4, 29.3, N);
    m.box(10.4, 27.9, 0, 4.8, 0.4, 19, deck);
    plank([8, 28.3, S], [3.6, 27.9, S]);
    plank([-1.6, 27.3, S], [-4.6, 27, S]);
    m.box(-9.6, 25.6, 6.5, 10.2, 0.4, 9.7, deck, 's');
    m.box(-18.4, 25.6, 7, 7.4, 0.4, 5, deck);
    c.beam(m, [-4.75, 26.4, S - W / 2], [-4.75, 26.4, S + W / 2], 0.3, 1.2, oak);
    for (const [x, y] of [[-24, 31.6], [-15, 30.8], [-7.6, 29.9], [0, 29.1], [10, 28], [-12.4, 26]] as [number, number][]) under(x, y - (x === -12.4 ? 0 : 0.1));
    // Under each gap a net, and a cord to go back up by.
    net(m, -11.3, 26.6, N, 7, 6.4, 1.2, [[-15, 29.8, N - 3], [-7.6, 29, N - 3], [-7.6, 29, N + 3], [-15, 29.8, N + 3]]);
    k.cord(m, [-13.2, 34.8, N + 1.6], [-13.2, 26.4, N + 1.6], { r: 0.1, hold: 'pole', knots: 4 });
    net(m, 1, 24, S, 7, 6.4, 1.2, [[-3, 26.4, S - 3], [4, 27, S - 3], [4, 27, S + 3], [-3, 26.4, S + 3]]);
    k.cord(m, [2.8, 34.8, S - 1.6], [2.8, 23.8, S - 1.6], { r: 0.1, hold: 'pole', knots: 4 });
    // The cable the cage hangs from.
    c.beam(m, [-31.4, 34.9, 0.6], [-26, 34.9, 0.6], 0.5, 0.5, dark);
    m.box(30.4, 0, 0.6, 0.6, 5.4, 0.6, oak, 'b');
    k.cord(m, [30.2, 5, 0.6], [-27.4, 34.8, 0.6], { r: 0.09 });
    r.mark('cage', 26, 0.35, 0.6);
    r.mark('cage', -26.6, 32, 0.6);
    r.mark('lintwall', -4.7, 27, S, -Math.PI / 2);
    r.mark('lintwall', -14.8, 26, 7, -Math.PI / 2);
    r.mark('notion', -20, 26, 7);
    skyhole(m, r, -20, 34.8, 6, 8, 6, 30, { n: 2 });
    skyhole(m, r, 6, 34.8, 0, 8, 6, 30, { n: 2 });
    m.lamp(20, 8, 0, 0xdcebc4, 18, 0.7);
    k.light(m, r, 29, 0, -9.6, { kind: 'post' });
    k.light(m, r, out[0] - 2.4, out[1], out[2] - 1.4, { kind: 'post' });
    for (const p of [[29, 0, -6.7], [26, 0.4, 0.6]] as P[]) r.mark('farthing', ...p);
  },

  /* 80 x 44 x 36, open. The toll beam from the Post to the town; world/frame.ts makes both. Its top is at y 4, z -9..1. */
  tollroad(m, r) {
    const gate = r.doors['th-gate'].at,
      inn = r.doors['th-5'].at,
      TOP = 4;
    k.braid(m, inn[0], 0, -17.7, 2.6, 3);
    // The landing outside the Slipway, slung from the beam.
    road(m, [[inn[0] - 6.4, 0, -14.6], [inn[0] - 3, 0, -14.6], [inn[0], 0, -14.6], [inn[0] + 3.2, 0, -14.6]], 5.6, { h: 0.5, bands: 2.2, top: { cell: 1.6 } });
    m.box(inn[0], -0.0, -17.6, 3.2, 0.011, 0.9, k.floor, 'b');
    for (const x of [inn[0] - 5.6, inn[0] + 2.6]) {
      k.cord(m, [x, -0.2, -12], [x, TOP - 0.3, -9.1], { r: 0.16 });
      k.cord(m, [x, 0.1, -17.2], [x, TOP + 5, -17.6], { r: 0.12 });
    }
    // Spools to climb by, one on another.
    const spool = (x: number, y: number, z: number, h: number, w: number) => c.turned(m, x, y, z, [[0, w], [0.24, w], [0.3, w * 0.8], [h - 0.3, w * 0.8], [h - 0.24, w], [h, w]], 12, { ...boards, foot: 0, cell: 1.5 }, { cap: { ...boards, foot: 0 } });
    spool(12.4, 0, -13.2, 1.4, 1.2);
    spool(12, 0, -10.6, 1.4, 1.1);
    spool(12, 1.4, -10.6, 1.3, 1.05);
    // The road: bundles laid on the beam and lashed round it.
    const pts: P[] = [];
    for (let x = -21.6; x <= 26.5; x += 2.4) pts.push([x, TOP + 0.5 + Math.sin(x * 0.7) * 0.04, -4 + Math.sin(x * 0.23) * 0.3]);
    road(m, pts, 9, { h: 0.5, bands: 4.8, cords: 1 });
    // Joist ends for a ramp to the gate, on legs that stand on the beam.
    const a: P = [26, TOP + 0.5, -4],
      b: P = [37, gate[1], gate[2]],
      n = 18;
    for (let i = 0; i < n; i++) {
      const p = c.mixP(a, b, (i + 0.5) / n);
      m.box(p[0], c.mix(a[1], b[1], (i + 0.93) / n) - 0.42, p[2], 0.72, 0.42, 6.4 + ((i * 7) % 3) * 0.5, { ...oak, cell: 2 });
    }
    c.ramp(m, [a[0] - 0.2, a[1] - 0.3, a[2] - 2], [b[0], b[1] - 0.42, b[2] - 2], 0.4, 0.5, dark);
    c.ramp(m, [a[0] - 0.2, a[1] - 0.3, a[2] + 2], [b[0], b[1] - 0.42, b[2] + 2], 0.4, 0.5, dark);
    m.box(38.4, gate[1] - 0.4, gate[2], 3.2, 0.4, 7, { ...oak, cell: 2 });
    for (const x of [30, 34, 37.6]) for (const z of [-2.2, 0.4]) m.box(x, TOP, z - (x < 32 ? 1.2 : 0), 0.5, c.mix(a[1], b[1], Math.min(1, (x - 26) / 11)) - TOP - 0.7, 0.5, dark, 'b');
    // A roof to wait out the Beat under: the toll-keeper's box, and half a bobbin further west.
    m.box(24.6, TOP + 0.5, -7.2, 3.2, 3.2, 2.4, { ...boards }, 'b');
    m.box(24.6, TOP + 3.7, -6, 4.6, 0.3, 5.4, oak);
    for (const x of [22.8, 26.4]) m.box(x, TOP + 0.5, -3.8, 0.3, 3.2, 0.3, oak, 'b');
    m.at(-7, TOP + 0.5, -6.4, 0, () => {
      m.box(0, 3, 0, 5.4, 0.3, 4.2, oak);
      for (const s of [-1, 1]) for (const t of [-1, 1]) m.box(s * 2.4, 0, t * 1.8, 0.35, 3, 0.35, oak, 'b');
    });
    r.mark('board', 22.4, TOP + 0.5, -3.4, 0);
    // The riggers' shelf on the Post, and their rungs.
    m.box(-20.7, 9.7, -4, 2.8, 0.3, 6, boards);
    for (const z of [-6.4, -1.6]) c.beam(m, [-19.6, 9.6, z], [-22, 7.4, z], 0.3, 0.3, dark);
    for (let y = TOP + 1.3; y < 11; y += 0.8) c.tube(m, [[-21.7, y, -0.4], [-21.7, y, 0.7]], 0.06, { tex: 'iron', tint: 0x77726c }, { n: 5 });
    m.hold([-21.6, TOP + 0.6, 0.15], [-21.6, 11.6, 0.15], 'pole');
    r.mark('page', -20.8, 10, -4.6);
    // Under both sides something to fall into.
    net(m, 2, 1.6, 6.6, 26, 9.4, 1.2, [[-11, TOP - 0.4, 1], [15, TOP - 0.4, 1], [15, 2.6, 17], [-11, 2.6, 17]]);
    net(m, -2, 1.6, -13.4, 24, 7.6, 1.2, [[-14, 2.6, -17.6], [10, 2.6, -17.6], [10, TOP - 0.4, -9], [-14, TOP - 0.4, -9]]);
    for (const [x, z] of [[8, 1.6], [-6, 1.6], [-9, -9.8]]) k.cord(m, [x, TOP + 3.4, z], [x, 0.8, z], { r: 0.09, hold: 'pole', knots: 3 });
    for (const [x, z] of [[-14, 0.6], [2, -8.6], [14, 0.6], [31, 3.8]] as [number, number][]) k.light(m, r, x, x > 30 ? 7.4 : TOP + 0.5, z, { kind: 'post' });
    for (const p of [[17.3, 0, -15], [14, 0, -13], [12, 2.7, -10.6], [10, 4.5, -7], [18, 4.5, -4], [25, 4.5, -4], [31, 7.2, -2], [37, 10, 0.3]] as P[]) r.mark('farthing', ...p);
  },
};
export default shapes;
