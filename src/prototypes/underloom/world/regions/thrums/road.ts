/** From the Snarl's hall to the gate of Selvage: Knot Hall, the Slipway, the Toll Road. */
import type { Shapes } from '../../types';
import { boards, c, dark, k, marks, onWall, net, oak, planks, road, shelf, timbers, type Mason, type ShapeKit, type Coat, type P } from './bits';
import { cart, festoon, hull, milestone, outside, perched, thicket, torn, verge, type Hole } from './dress';
import { windings } from './opening';

/** A deep timber light well between the trusses. The pale panes stop inside the rebate. */
function rooflight(m: Mason, r: ShapeKit, x: number, y: number, z: number, depth: number, fall: number) {
  const frame: Coat = { ...dark, solid: false }, reveal = { ...oak, tint: 0xb89e69, solid: false } as Coat;
  for (const s of [-1, 1]) {
    m.box(x + s * 4, y - 1.22, z, 0.54, 1.22, depth + 1, frame);
    m.box(x, y - 1.12, z + s * depth / 2, 7.52, 1.12, 0.5, frame, 'ew');
    m.box(x + s * 3.7, y - 0.87, z, 0.23, 0.84, depth - 0.42, reveal);
    m.box(x, y - 0.81, z + s * (depth / 2 - 0.3), 7.25, 0.78, 0.19, reveal);
  }
  for (const i of [-2, -1, 0, 1, 2]) {
    const X = x + i * 1.47;
    m.quad([X - 0.72, y - 0.1, z - depth / 2], [X + 0.72, y - 0.1, z - depth / 2], [X + 0.72, y - 0.1, z + depth / 2], [X - 0.72, y - 0.1, z + depth / 2], { tint: 0xeae6be, glow: i % 2 ? 0.67 : 0.88, solid: false });
    if (i < 2) m.box(X + 0.735, y - 0.42, z, 0.13, 0.38, depth - 0.48, frame, 'ns');
  }
  const n = fall > 15 ? 3 : 1;
  for (let i = 0; i < n; i++) m.lamp(x, y - 1 - ((fall - 2) * (i + 0.2)) / n, z, 0xdcebc4, 21, 1.2);
  r.mark('shaft', x, y - 0.6, z);
}

const shapes: Shapes = {
  /* 44 x 24 x 44. The inside of a knot. In at the south, y 0; out at the west, y 18, by what the Snarl leaves hanging. */
  knot(m, r) {
    const out = r.doors['th-4'].at;
    r.floor({ ...k.floor, cell: 3 });
    // Inside a knot: brown rope as thick as a bed, course on course, and one loop of it slack, on the side of the sun.
    const rope: Coat = { tex: 'wetrope', tint: 0x9c7b52, solid: 'cloth', cell: 4, uv: 3, foot: 0.4 },
      hole: Hole = ['s', 3.6, 13, 11.8, 20.6];
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, rope);
    torn(m, r, hole, rope, { edge: { tex: 'twist', tint: 0xb08a5a, solid: 'cloth', cell: 2 }, tint: 0xb98f5c });
    windings(m, r, 'nsew', { thick: 2.4, tint: 0xb58e5e, holes: [hole], to: 4.68 });
    // Higher up the courses have slipped, and the weight bows them between the corner posts.
    for (const side of ['n', 'e', 'w', 's'] as const) onWall(r, m, side, (end, doors) => {
      for (let i = 0; i < 8; i++) {
        const y = 5.85 + i * 2.34, dye = [0x896646, 0xb59060, 0xaa784e, 0x95774f][i % 4],
          gaps = [...doors, ...(side === 's' ? [{ x: 8.3, w: 9.4, y: 11.8, h: 8.8 }] : [])];
        const cut = gaps.find((g) => g.y - 1.5 < y && y < g.y + g.h + 1.5);
        for (const [a, b] of cut ? [[-end, cut.x - cut.w / 2 - 0.4], [cut.x + cut.w / 2 + 0.4, end]] : [[-end, end]]) {
          const points = Array.from({ length: 11 }, (_, j): P => {
            const t = j / 10, bow = Math.sin(Math.PI * t), wave = Math.sin(6 * t + i * 1.3);
            return [c.mix(a, b, t), y - bow * (1.6 - 0.65 * wave), 0.28 + bow * (1 + 0.77 * wave)];
          });
          c.tube(m, points, 1.39, c.deco({ tex: 'twist', tint: dye, cell: 3 }), { n: 9 });
        }
      }
    });
    r.ceiling({ ...rope, tint: 0x795b40 });
    for (const x of [-19.6, -11, -0.7, 8.7, 19.6]) m.box(x, 22.07, 0, 1.1, 1.33, 42.8, { ...dark, solid: false });
    // What it is tied to: a post in each corner of its ground.
    const ties: P[] = [[-19.6, 12, -19.6], [19.6, 12, -19.6], [19.6, 12, 12], [-19.6, 12, 12]];
    for (const [x, y, z] of ties) {
      m.box(x, 0, z, 1.8, 23.4, 1.8, oak, 'bt');
      c.tube(m, c.ring(x, y, z, 1.35, { turns: 3, rise: 1, n: 30 }), 0.2, c.deco({ tex: 'twist', tint: k.hue.rust }), { n: 5 });
      r.mark('snarl-tie', x + (x > 0 ? -1 : 1), y + 0.5, z + (z > 0 ? -1 : 1));
    }
    rooflight(m, r, 4, 23.39, -4, 8, 21);
    // Its ground: a rope let into the floor, trodden flat on the inside; and lamps, which somebody brings when there is something to see.
    c.tube(m, c.ring(4, 0.02, -4, 14.6, { n: 44 }), 0.3, c.deco({ tex: 'twist', tint: k.hue.rust, cell: 2 }), { n: 6, caps: false });
    festoon(m, r, [-19.6, 15.4, -19.6], [19.6, 15.4, -19.6], 3.4, 3.6);
    m.lamp(4, 13, -18, 0xffb060, 20, 1.5);
    m.lamp(18, 13, 2, 0xffb060, 18, 1.2);
    m.lamp(-18, 13, -8, 0xffb060, 18, 1.2);
    for (const [x, z, s, tint] of [[-17, -16.6, 4.6, k.hue.rust], [16.4, 17.4, 4, k.hue.cord], [16.6, -17.4, 3.4, 0xb58e5e], [-2, 19.4, 3, k.hue.rust]] as const) k.coil(m, x, 0, z, s, { tint, high: 4 });
    for (const [x, z, n] of [[-19, -6, 5], [19.6, -8, 4], [8, 19.6, 5], [-12, -19.4, 5]]) k.tufts(m, x, 0, z, { r: 1.6, n, h: 0.6, tint: 0xb0945e });
    // To jump from, and to get behind. Outside a ring of 14 m round (4, -4).
    for (const [x, z] of [[18.8, -13], [-9.8, -13.4], [2.4, 12.2]]) {
      c.turned(m, x, 0, z, [[0, 1.75], [0.3, 1.5], [1.8, 1.4]], 11, { tex: 'twist', tint: k.hue.cord, solid: 'cloth', cell: 2, uv: 2 }, { cap: { ...k.floor }, caps: 'top' });
      k.tufts(m, x, 1.8, z, { r: 1, n: 3, h: 0.4 });
    }
    for (const [x, z, yaw] of [[17.6, 6, 0.6], [-11.6, 2, 1.4], [11, 12.4, 0.2], [-4, -18.4, 0.1]]) c.tube(m, [[x - Math.cos(yaw) * 2, 0.32, z + Math.sin(yaw) * 2], [x, 0.4, z], [x + Math.cos(yaw) * 2, 0.32, z - Math.sin(yaw) * 2]], 0.52, { tex: 'twist', tint: k.hue.old, solid: 'cloth' }, { n: 8 });
    // The way out, up in the wall, and one shelf on the way to it that nobody can reach yet.
    shelf(m, r, 'w', -out[2] + 0.6, out[1], 6.6, 3.8);
    shelf(m, r, 's', 9.4, 6.4, 6, 3.2);
    k.braid(m, -21.2, out[1], out[2], 2.6, 3, { yaw: Math.PI / 2 });
    k.light(m, r, -20.4, out[1] + 3.6, out[2] + 2.4, { drop: 0.8 });
    // The end of the released line settles into the bight on the floor.
    k.coil(m, -9.24, 0, 16.8, 1.6, { high: 2, tint: k.hue.rust });
    for (const x of [-8.6, -15.3]) {
      const first = x === -8.6, z = first ? 16.8 : 17.2, y = first ? 10.6 : 21.6;
      c.beam(m, [x, y, z], first ? [x, y - 3.6, 21.4] : [-21.4, y - 1.25, z], 0.51, 0.52, { ...oak, solid: false });
      k.knot(m, x, y, z, 0.53, k.hue.rust);
    }
    r.mark('loose', -8.6, 10.6, 16.8);
    r.mark('loose', -15.3, 21.6, 17.2);
    c.beam(m, [-8.6, 10.6, 21.4], [-8.6, 10.6, 16.4], 0.3, 0.3, dark);
    c.beam(m, [-21.4, 21.7, 17.2], [-14.9, 21.7, 17.2], 0.34, 0.4, dark);
    k.light(m, r, -15.6, 0, 20, { kind: 'post' });
    r.mark('snarl', 4, 0, -4, Math.atan2(-22.7, 26));
    r.mark('stitch', 4, 0, -4);
    r.mark('snarl-door', out[0] + 1, out[1], out[2], Math.PI / 2);
    for (const p of [[-18.7, 0, 19], [-9, 0, 15], [-4, 0, 8]] as P[]) r.mark('farthing', ...p);
  },

  /* 64 x 36 x 24. A race for shuttles, on trestles. A cage takes you up over all of it from the east door, and then you run it. */
  slipway(m, r) {
    const out = r.doors['th-5'].at;
    // Tarred boards, and the whole south side open between its posts, down where the boats go out.
    const tar: Coat = { tex: 'drownedoak', tint: 0x6e6058, solid: 'wood', cell: 4, foot: 0.4 },
      hole: Hole = ['s', -21, 27, 7, 21];
    r.floor({ tex: 'plank', tint: 0x6a5c4c, solid: 'wood', cell: 4 });
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, tar);
    torn(m, r, hole, tar, { edge: { ...tar, cell: 2 }, posts: 5, cords: 9, hang: 2.6, tint: 0x9a8a6c });
    timbers(m, r, 'nsew', { every: 10, rails: [11, 22], coat: { ...oak, tint: 0x4c4036 }, skip: (s, x, y) => s === 's' && x > -21.6 && x < 27.6 && y !== 22 });
    r.ceiling({ ...boards, tint: 0x796755 }, { y: 35.4 });
    for (const x of [-29, -24.7, -15.3, -7, 1.3, 10.7, 20, 29]) m.box(x, 34.39, 0, 1, 1.01, 22.8, { ...dark, solid: false });
    // What was built here last, and never went out: a shuttle, red below, on its cradles.
    hull(m, -11, 6.4, 0, 38, 3.4);
    for (const x of [-25, -18, -11, -4, 3]) {
      m.box(x, 0, 0, 0.9, 1.1, 9, { ...oak, tint: 0x4c4036 }, 'b');
      for (const s of [-1, 1]) c.beam(m, [x, 0.9, s * 3.9], [x, 5.6, s * 3.2], 0.6, 0.6, { ...oak, tint: 0x4c4036 });
      m.box(x, 1.1, 0, 0.8, Math.max(0.4, 2.1 + Math.abs(x + 11) * 0.03), 2.4, oak, 'b');
    }
    for (const [x, z, s] of [[-28, 8, 3.2], [20, -8, 2.8], [18, 8.4, 3]] as const) k.nook(m, null, x, 0, z, 'coils', { s });
    // Red to the waterline and no further: there are three pots of it left, and one that got stood in.
    c.stain(m, -2, 0.02, 7.6, 3.6, 0x8a3a30, 0.4);
    c.clutter(m, 0.4, 0, 7.4, 0.3, ['bucket'], { tint: 0xb4483a, n: 4, wide: 2.4 });
    c.clutter(m, 14, 0, -9.6, 0.2, ['reel', 'basket'], { n: 6, wide: 4 });
    c.clutter(m, 24, 0, 9.4, 3, ['basket', 'reel'], { n: 5, wide: 3.4 });
    // Trestles with a plank across, half planed.
    for (const [x, z, yaw] of [[14.6, -3.6, 0.1], [13.4, 6.8, -0.25]] as const) m.at(x, 0, z, yaw, () => {
      m.box(0, 1.3, 0, 7, 0.24, 1, { ...boards, cell: 2 });
      for (const s of [-1, 1]) for (const t of [-1, 1]) c.beam(m, [s * 2.6, 1.3, t * 0.2], [s * 2.6 + s * 0.2, 0, t * 0.75], 0.2, 0.2, c.deco({ tex: 'wetwood', tint: 0x6a5844 }));
    });
    m.lamp(20, 6, -8, 0xffb868, 16, 1.5);
    m.lamp(-2, 6, -8, 0xffb868, 16, 1.4);
    for (const [x, z] of [[-13.6, -8.4], [8.8, -8.4], [1.4, 9]]) k.light(m, r, x, 34.8, z, { drop: 2 });
    // Over the east end the town begins: its floor, lying on its own joists (world/frame.ts puts those in).
    m.box(22.4, 34.01, 0, 18, 0.3, 22.8, { ...boards, tint: 0x5b6350 }, 'ensw');
    m.box(13.2, 33.6, 0, 0.5, 1.8, 22.8, oak, 'ns');
    const deck: Coat = { ...boards, cell: 2 },
      N = -6.6,
      S = 6.6,
      W = 4.4;
    // Trestles: a beam from wall to wall under both legs, on props.
    const under = (x: number, y: number) => {
      // Leave a lane for the rising cage, and the drop into the second net.
      if (x < -10 || x === 0) {
        m.box(x, y - 1.1, -6.7, 0.7, 0.8, 9.4, oak, 'n');
        if (x !== 0) m.box(x, y - 1.1, 7, 0.7, 0.8, 8.8, oak, 's');
      } else m.box(x, y - 1.1, 0, 0.7, 0.8, 22.8, oak, 'ns');
      for (const z of x === 0 ? [-9.6] : [-9.6, 9.6]) c.beam(m, [x, y - 1.1, z * 0.7], [x, y - 7, z + Math.sign(z) * 1.6], 0.4, 0.5, { ...oak, solid: false });
    };
    const plank = (a: P, b: P, rails = true) => {
      c.ramp(m, a, b, W, 0.62, deck);
      if (rails) for (const s of [-1, 1]) c.beam(m, [a[0], a[1] + 0.2, a[2] + (s * (W + 0.3)) / 2], [b[0], b[1] + 0.2, b[2] + (s * (W + 0.3)) / 2], 0.3, 0.9, { ...oak, cell: 3 });
    };
    // A beam across to get under: one metre, and a cloth on it to the rails.
    const low = (x: number, y: number, z: number) => {
      m.box(x, y + 1.02, z, 0.8, 1.5, W + 1.4, { ...oak, cell: 1.5 });
      for (const s of [-1, 1]) m.box(x, y - 0.3, z + s * (W / 2 + 0.45), 0.8, 1.4, 0.5, oak);
    };
    planks(m, -29.7, 32, 0, 3.4, 22.7, deck, { open: 'w' });
    plank([-28, 32, N], [-14, 30.7, N]);
    plank([-8.6, 30, N], [8, 28.3, N]);
    low(-1.4, 29.3, N);
    planks(m, 10.4, 28.3, 0, 4.8, 19, deck);
    plank([8, 28.3, S], [3.6, 27.9, S]);
    plank([-1.6, 27.3, S], [-4.6, 27, S]);
    planks(m, -9.6, 26, 7, 10.2, 8.7, deck, { open: 's' });
    planks(m, -18.4, 26, 7, 7.4, 5, deck);
    c.beam(m, [-4.75, 26.4, S - W / 2], [-4.75, 26.4, S + W / 2], 0.3, 1.2, oak);
    for (const [x, y] of [[-24, 31.6], [-15, 30.8], [-7.6, 29.9], [0, 29.1], [10, 28], [-12.4, 26]] as [number, number][]) under(x, y - (x === -12.4 ? 0 : 0.1));
    // Under each gap a net, and a cord to go back up by.
    net(m, -11.3, 26.6, N, 7, 6.4, 1.2, [[-15, 29.8, N - 3], [-7.6, 29, N - 3], [-7.6, 29, N + 3], [-15, 29.8, N + 3]]);
    for (const [x, z] of [[-13.2, N + 1.6], [2.8, S - 1.6]]) m.box(x, 34.62, z, 0.48, 0.78, 0.49, { ...oak, solid: false });
    k.cord(m, [-13.2, 34.8, N + 1.6], [-13.2, 26.4, N + 1.6], { r: 0.1, hold: 'pole', knots: 4 });
    net(m, 1, 24, S, 7, 6.4, 1.2, [[-3, 26.64, S - 2], [4, 27.36, S - 2], [4, 27.36, S + 2], [-3, 26.64, S + 2]]);
    k.cord(m, [2.8, 34.8, S - 1.6], [2.8, 23.8, S - 1.6], { r: 0.1, hold: 'pole', knots: 4 });
    // The cable the cage hangs from.
    c.beam(m, [-31.4, 34.9, 0.6], [-26, 34.9, 0.6], 0.5, 0.5, dark);
    m.box(30.4, 0, 0.6, 0.6, 5.4, 0.6, oak, 'b');
    // One straight line parallel to the two stops, through the iron yoke 2.7 m above the deck.
    k.cord(m, [30.4, 0.4, 0.6], [-27.1, 35, 0.6], { r: 0.135, tint: k.hue.old });
    m.box(30.4, 0.08, 0.6, 0.86, 0.76, 0.86, { ...dark, solid: false });
    c.beam(m, [30.4, 5.26, 0.6], [31.6, 5.26, 0.6], 0.52, 0.45, { ...oak, solid: false });
    r.mark('cage', 26, 0.35, 0.6);
    r.mark('cage', -26.6, 32, 0.6);
    r.mark('lintwall', -4.7, 27, S, -Math.PI / 2);
    r.mark('lintwall', -14.8, 26, 7, -Math.PI / 2);
    r.mark('notion', -20, 26, 7);
    rooflight(m, r, -20, 35.36, 6, 6, 12);
    rooflight(m, r, 6, 35.36, 0, 6, 12);
    k.light(m, r, 29, 0, -9.6, { kind: 'post' });
    k.light(m, r, out[0] - 2.4, out[1], out[2] - 1.4, { kind: 'post' });
    // Beside the cage: keep the handle clear and a floor under Farthing when it goes.
    for (const p of [[29, 0, -6.7], [26, 0, -2.6]] as P[]) r.mark('farthing', ...p);
  },

  /* 80 x 44 x 36, open. The toll beam from the Post to the town; world/frame.ts makes both. Its top is at y 4, z -9..1. */
  tollroad(m, r) {
    const gate = r.doors['th-gate'].at,
      inn = r.doors['th-5'].at,
      TOP = 4;
    k.braid(m, inn[0], 0, -17.7, 2.6, 3);
    // What the Slipway looks like from here: boards on posts, with the wood growing down over them.
    m.at(17, 0, -17.95, 0, () => outside(m, 45.6, -0.5, 9.8, [[inn[0] - 17, 0, 4.2, 3.6]], 0x6d7058));
    // The shipwrights' windows, two lit, and their notice, which has been altered.
    for (const [x, y, lit] of [[1.6, 5.6, 1], [6.2, 5.8, 0], [25, 5.4, 1], [30.4, 5.6, 1], [-2.6, 6.2, 0]] as const) {
      m.quad([x - 0.9, y, -17.36], [x + 0.9, y, -17.36], [x + 0.9, y + 1.5, -17.5], [x - 0.9, y + 1.5, -17.5], { tex: 'plain', tint: lit ? 0xffc468 : 0x26281f, glow: lit ? 0.95 : 0, solid: false, cell: 99 });
      for (const s of [-1, 0, 1]) m.box(x + s * 0.95, y - 0.05, -17.38, 0.12, 1.65, 0.12, c.deco({ tex: 'wetwood', tint: 0x4a3c2a }));
      m.box(x, y - 0.14, -17.24, 2.3, 0.14, 0.4, c.deco({ tex: 'wetwood', tint: 0x8a7250 }));
      for (const s of [-1, 1]) m.at(x + s * 1.4, y, -17.3, s * 0.2, () => m.box(0, 0, 0, 0.8, 1.55, 0.08, c.deco({ tex: 'wetwood', tint: 0x4f6f66 })));
      if (lit) r.halo(x, y + 0.7, -17, 0xffc468, 5, 0.4, 0.1);
    }
    // The landing outside it, slung from the beam.
    road(m, [[inn[0] - 6.4, 0, -14.6], [inn[0] - 3, 0, -14.6], [inn[0], 0, -14.6], [inn[0] + 3.2, 0, -14.6]], 5.6, { h: 0.5, bands: 2.2, top: { cell: 1.6 } });
    m.box(inn[0], -0.0, -17.6, 3.2, 0.011, 0.9, k.floor, 'b');
    for (const x of [inn[0] - 5.6, inn[0] + 2.6]) {
      k.cord(m, [x, -0.2, -12], [x, TOP - 0.3, -9.1], { r: 0.16 });
      k.cord(m, [x, 0.1, -17.2], [x, TOP + 5, -17.5], { r: 0.12 });
    }
    verge(m, [inn[0] - 6.4, 0, -17.2], [inn[0] - 2, 0, -17.2], { hang: 0 });
    verge(m, [inn[0] + 3.1, 0, -17], [inn[0] + 3.1, 0, -12], { out: Math.PI / 2, hang: 0.4 });
    // Rugs over the edge of the road, put out to air, and a line of lamps up to it: what one sees first, coming out of the dark.
    for (const [x, w, h, tints] of [[20.4, 3.4, 3.4, [0xb4574a, 0xe0c890, 0xb4574a, 0x4f7088, 0xb4574a]], [15.8, 2.6, 2.7, [0xd9a83e, 0x7a4a34, 0xd9a83e, 0x7a4a34, 0xd9a83e]]] as const)
      for (const [i, tint] of tints.entries()) {
        const a = x - w / 2 + (w * i) / 5,
          b = a + w / 5,
          Y = TOP + 0.72;
        m.quad([b, Y - h, -9.2], [a, Y - h, -9.2], [a, Y, -9.1], [b, Y, -9.1], { tex: 'weave', tint, solid: false, double: true, cell: 1.4 });
        m.quad([a, Y + 0.04, -7.6], [b, Y + 0.04, -7.6], [b, Y, -9.1], [a, Y, -9.1], { tex: 'weave', tint, solid: false, double: true, cell: 1.4 });
      }
    festoon(m, r, [inn[0] + 1.8, 4.4, -17.5], [13.4, TOP + 2.6, -8.7], 0.7, 1.5);
    m.box(13.4, TOP + 0.4, -8.7, 0.2, 2.3, 0.2, dark, 'b');
    // Spools to climb by, one on another, and a lamp to say so.
    const spool = (x: number, y: number, z: number, h: number, w: number) => c.turned(m, x, y, z, [[0, w], [0.24, w], [0.3, w * 0.8], [h - 0.3, w * 0.8], [h - 0.24, w], [h, w]], 12, { ...boards, tint: 0xa3a184, foot: 0, cell: 1.5 }, { cap: { ...boards, tint: 0xb3b094, foot: 0 } });
    spool(12.4, 0, -13.2, 1.4, 1.2);
    spool(12, 0, -10.6, 1.4, 1.1);
    spool(12, 1.4, -10.6, 1.3, 1.05);
    k.light(m, r, 10.8, 0, -15.6, { kind: 'post', yaw: 0.6 });
    // The road: thread ends in bundles as thick as a waist, laid along the beam and lashed round it, trodden to felt in the middle.
    const X0 = -21.6,
      X1 = 26.5,
      wob = (x: number) => Math.sin(x * 0.23) * 0.3,
      pts: P[] = [];
    for (let x = X0; x <= X1; x += 2.4) pts.push([x, TOP + 0.5 + Math.sin(x * 0.7) * 0.04, -4 + wob(x)]);
    road(m, pts, 9, { h: 0.5, bands: 4.8, cords: 1, tint: 0xb3a878, top: { cell: 3, tint: 0xb9ad7e } });
    [-4.1, -3.45, -2.85, 2.7, 3.35, 4.0].forEach((o, i) =>
      c.tube(m, pts.map(([x, y, z], j): P => [x + (j === 0 ? -0.5 - (i % 3) * 0.4 : 0), y - 0.06 + Math.sin(x * 0.4 + i * 2) * 0.05, z + o + Math.sin(x * 0.31 + i) * 0.12]), 0.34, { tex: 'twist', tint: c.shade([0xb3a878, 0x8f9a5e, 0xc2a066][i % 3], 0.86 + (i % 3) * 0.08), solid: false, cell: 4 }, { n: 7 }),
    );
    for (let x = X0 + 3; x < X1; x += 6.1) for (const s of [-1, 1]) k.knot(m, x, TOP + 0.62, -4 + wob(x) + s * 4.2, 0.34, k.hue.rust);
    verge(m, [X0, TOP + 0.4, -8.6], [X1, TOP + 0.4, -8.6], { hang: 2.4, out: Math.PI });
    verge(m, [X0, TOP + 0.4, 0.6], [X1, TOP + 0.4, 0.6], { hang: 2.4, out: 0 });
    // Milestones. They count down, and the last is not at the gate.
    for (const [x, n] of [[-18, '5'], [-9.6, '4'], [-1.2, '3'], [7.2, '2'], [15.6, '1']] as const) milestone(m, x, TOP + 0.5, -7.3 + wob(x), n, 0);
    const tar: Coat = { ...dark, solid: false }, brass = c.deco({ tex: 'iron', tint: 0xe5ad50, glow: 0.09 });
    // Joist ends for a ramp to the gate, on legs that stand on the beam.
    const a: P = [26, TOP + 0.5, -4],
      b: P = [37, gate[1], gate[2]],
      n = 18;
    for (let i = 0; i < n; i++) {
      const [x, , z] = c.mixP(a, b, (i + 0.5) / n),
        y = c.mix(a[1], b[1], (i + 0.93) / n),
        w = 6.4 + ((i * 7) % 3) * 0.5;
      m.box(x, y - 0.42, z, 0.72, 0.42, w, { ...oak, tint: c.shade(0xbfa779, 0.88 + ((i * 5) % 4) * 0.07), uv: 1.4, cell: 1 });
      m.box(x - 0.36, y - 0.12, z, 0.08, 0.115, w - 0.02, tar);
      for (const side of [-1, 1]) m.box(x, y - 0.43, z + side * (w / 2 - 0.33), 0.74, 0.44, 0.24, tar);
    }
    c.ramp(m, [a[0] - 0.2, a[1] - 0.3, a[2] - 2], [b[0], b[1] - 0.42, b[2] - 2], 0.4, 0.5, dark);
    c.ramp(m, [a[0] - 0.2, a[1] - 0.3, a[2] + 2], [b[0], b[1] - 0.42, b[2] + 2], 0.4, 0.5, dark);
    m.box(38.4, gate[1] - 0.6, gate[2], 3.2, 0.6, 7, { ...oak, tint: 0xbfa779, cell: 2 });
    for (const x of [30, 34, 37.6]) for (const z of [-2.2, 0.4]) m.box(x, TOP, z - (x < 32 ? 1.2 : 0), 0.5, c.mix(a[1], b[1], Math.min(1, (x - 26) / 11)) - TOP - 0.7, 0.5, dark, 'b');
    for (const s of [-1, 1]) c.railing(m, [0, 0.35, 0.7, 1].map((t): P => [c.mix(27, 37.6, t), c.mix(5.1, b[1], t), c.mix(-3.9, b[2], t) + s * 3.1]), { tint: 0x8c8c70, gap: 2.6 });
    // The shutter runs in a pair of deep jambs on the end beam of the town.
    m.box(39.7, gate[1] - 1.1, 0, 0.58, 1.09, 35.64, tar);
    for (const side of [-1, 1]) {
      const z = gate[2] + side * 1.94;
      m.box(39.6, gate[1], z, 0.78, 4.35, 0.72, tar);
      for (const dy of [0.1, 3.55]) m.box(39.6, gate[1] + dy, z, 0.87, 0.28, 0.85, { ...oak, solid: false });
      k.light(m, r, 39.22, gate[1] + 2.65, z, { kind: 'wall', yaw: -Math.PI / 2, reach: 7, power: 1.4 });
    }
    m.box(39.48, gate[1] + 3.94, gate[2], 0.9, 0.68, 5.6, { ...oak, solid: false });
    m.box(39.46, gate[1] + 4.61, gate[2], 1.06, 0.21, 6.2, tar);
    // The toll-keeper's box: shut, swept, with its brass done.
    const hut: Coat = { ...boards, tint: 0xa79f80, cell: 2 };
    m.at(23.4, TOP + 0.5, -7, 0, () => {
      m.box(0, 0, -0.2, 3, 2.5, 2, hut, 'b');
      m.box(0, 0.95, 0.86, 2.3, 0.12, 0.42, { ...oak, tint: 0xb0a883, cell: 1 });
      // The lamp is still on. The ledgers on the sill cut into its light.
      m.box(0, 1.07, 0.83, 2.12, 1.08, 0.04, { tint: 0xf3a95e, glow: 0.46, solid: false });
      for (const x of [-0.85, -0.71, -0.54, 0.78]) m.box(x, 1.065, 0.886, 0.12, 0.28 + 0.21 * Math.sin(19 * x), 0.055, tar);
      for (let i = -3; i <= 3; i++) m.box(i * 0.35, 1.06, 0.95, Math.abs(i) === 3 ? 0.14 : 0.05, 1.1, 0.09, tar);
      for (const y of [1.76, 2.12]) m.box(0, y, 0.95, 2.28, y > 2 ? 0.16 : 0.05, 0.1, tar);
      for (const s of [-1, 1]) {
        m.box(s * 1.43, 0, 0.8, 0.19, 2.91, 0.25, tar);
        c.beam(m, [s * 1.43, 1.87, 0.85], [s * 1.43, 2.51, 1.73], 0.14, 0.16, tar);
      }
      c.turned(m, 0.37, 1.07, 0.965, [[0, 0.093], [0.03, 0.09]], 9, brass);
      m.box(0, 0.34, 0.84, 1.12, 0.48, 0.1, tar);
      m.box(0, 0.42, 0.9, 0.96, 0.32, 0.04, brass);
      for (const x of [-0.33, -0.18, -0.04, 0.24, 0.33]) m.box(x, 0.51, 0.926, 0.044, 0.14, 0.02, tar);
      for (const s of [-1, 1]) c.beam(m, [s * 1, 2.44, 1.8], [s * 1, 2.95, -1.4], 0.12, 0.12, dark);
      c.beam(m, [0, 2.35, 2], [0, 3.45, -0.25], 4, 0.12, { ...hut, tint: 0x8a7f66 });
      c.beam(m, [0, 3.45, -0.2], [0, 2.7, -1.6], 3.96, 0.12, { ...hut, tint: 0x7c7058 });
      // Overlapping courses and a rolled ridge.
      m.box(0, 2.47, -0.2, 2.97, 0.4, 1.97, { ...hut, solid: false });
      for (const s of [-1, 1]) {
        const end: P = [0, s > 0 ? 2.35 : 2.7, s > 0 ? 2 : -1.6], ridge: P = [0, 3.45, -0.225];
        const rows = s > 0 ? 5 : 3;
        for (let i = 0; i < rows; i++) {
          const [, y, z] = c.mixP(end, ridge, i / rows), [, top, back] = c.mixP(end, ridge, (i + 1) / rows);
          c.beam(m, [0, y + 0.105, z + s * 0.075], [0, top + 0.08, back], 4.1, 0.12, { ...hut, tint: i % 2 ? 0x55716a : 0x608075, solid: false });
        }
      }
      m.bar([-2.06, 3.54, -0.225], [2.06, 3.54, -0.225], 0.16, tar, 8);
      // A stamped four-hole button above the charges.
      m.box(2.3, 0, 1.3, 0.14, 2, 0.14, dark, 'b');
      m.box(2.3, 1.11, 1.4, 1, 1.18, 0.1, tar);
      for (const y of [1.08, 2.24]) m.box(2.3, y, 1.44, 1.1, 0.08, 0.16, { ...oak, solid: false });
      const stamp = (x: number, y: number, z: number, radius: number, coat: Coat) => m.poly(Array.from({ length: 12 }, (_, i): P =>
        [x + radius * Math.cos(i * Math.PI / 6), y + radius * Math.sin(i * Math.PI / 6), z]), coat);
      stamp(2.3, 1.92, 1.463, 0.25, brass);
      for (const i of [-1, 1]) for (const j of [-1, 1]) stamp(2.3 + i * 0.073, 1.92 + j * 0.073, 1.472, 0.038, tar);
      for (let i = 1; i <= 3; i++) {
        m.box(2.13, 1.64 - 0.135 * i, 1.46, 0.45 - 0.04 * i, 0.045, 0.02, brass);
        for (let j = 0; j < i; j++) m.box(2.63 - j * 0.085, 1.62 - 0.135 * i, 1.46, 0.036, 0.084, 0.02, brass);
      }
    });
    k.light(m, r, 21, TOP + 0.5, -5.4, { kind: 'post', yaw: 0.8 });
    // Half a bobbin somebody rolled this far, to wait out the Beat under.
    m.at(17.4, TOP + 0.5, -1.7, 0, () => {
      const N = 9,
        arc = (R: number): [number, number][] => Array.from({ length: N + 1 }, (_, i) => [Math.cos((i / N) * Math.PI) * R, Math.sin((i / N) * Math.PI) * R * 1.12]),
        [o, inn2] = [arc(2.7), arc(2.4)],
        stave: Coat = { tex: 'wetwood', tint: 0xa79c7a, solid: 'wood', cell: 2 };
      for (let i = 0; i < N; i++) {
        const t = { ...stave, tint: c.shade(stave.tint!, 0.82 + ((i * 5) % 4) * 0.08) };
        m.quad([o[i][0], o[i][1], 1.9], [o[i][0], o[i][1], -1.9], [o[i + 1][0], o[i + 1][1], -1.9], [o[i + 1][0], o[i + 1][1], 1.9], t);
        m.quad([inn2[i + 1][0], inn2[i + 1][1], 1.9], [inn2[i + 1][0], inn2[i + 1][1], -1.9], [inn2[i][0], inn2[i][1], -1.9], [inn2[i][0], inn2[i][1], 1.9], { ...t, tint: c.shade(t.tint, 0.6) });
        for (const s of [-1, 1]) {
          const q = [[inn2[i][0], inn2[i][1]], [o[i][0], o[i][1]], [o[i + 1][0], o[i + 1][1]], [inn2[i + 1][0], inn2[i + 1][1]]].map(([x, y]): P => [x, y, 1.9 * s]);
          m.poly(s > 0 ? q : q.reverse(), t);
        }
      }
      for (const z of [-1.3, 1.3]) c.tube(m, arc(2.76).map(([x, y]): P => [x, y, z]), 0.1, c.deco({ tex: 'iron', tint: 0x6a5648 }), { n: 5, caps: false });
      verge(m, [-1.6, 2.4, 0.4], [1.6, 2.7, 0.4], { hang: 0 });
      k.coil(m, 1.3, 0, -0.9, 1.1);
    });
    k.light(m, r, -10.4, TOP + 0.5, -0.4, { kind: 'post', yaw: Math.PI });
    r.mark('board', 23.4, TOP + 0.5, -5.8, 0);
    // The riggers' shelf on the Post, and their rungs.
    planks(m, -20.7, 10, -4, 2.8, 6);
    for (const z of [-6.4, -1.6]) c.beam(m, [-19.6, 9.6, z], [-22, 7.4, z], 0.3, 0.3, dark);
    for (let y = TOP + 1.3; y < 11; y += 0.8) c.tube(m, [[-21.7, y, -0.4], [-21.7, y, 0.7]], 0.06, { tex: 'iron', tint: 0x77726c }, { n: 5 });
    m.hold([-21.6, TOP + 0.6, 0.15], [-21.6, 11.6, 0.15], 'pole');
    k.coil(m, -20.7, 10, -6, 1.2, { tint: k.hue.rust });
    k.light(m, r, -20.2, 10, -1.6, { kind: 'post', h: 1.8 });
    r.mark('page', -20.8, 10, -4);
    marks(r, 'perch', [[17.4, TOP + 2.7, -1.7], [23.4, TOP + 3, -5.6]]);
    // Under both sides something to fall into. The outer corners come back to the beam on outriggers.
    for (const x of [-11, 15]) {
      c.beam(m, [x, 3.62, 0.78], [x, 2.58, 17], 0.47, 0.58, tar);
      k.cord(m, [x, 2.6, 17], [x < 0 ? -17.6 : 9, 8.86, 0.3], { r: 0.12, tint: k.hue.old });
    }
    net(m, 2, 1.6, 6.6, 26, 9.4, 1.2, [[-11, TOP - 0.4, 1], [15, TOP - 0.4, 1], [15, 2.6, 17], [-11, 2.6, 17]]);
    net(m, -2, 1.6, -13.4, 24, 7.6, 1.2, [[-14, 2.6, -17.6], [10, 2.6, -17.6], [10, TOP - 0.4, -9], [-14, TOP - 0.4, -9]]);
    for (const [x, z] of [[8, 1.6], [-6, 1.6], [-9, -9.8]]) {
      const edge = z > 0 ? 0.24 : -8.25;
      m.box(x, TOP, edge, 0.32, 3.65, 0.32, tar);
      c.beam(m, [x, TOP + 3.47, edge], [x, TOP + 3.47, z], 0.31, 0.28, tar);
      c.beam(m, [x, TOP + 2.46, edge], [x, TOP + 3.47, z], 0.18, 0.19, tar);
      k.cord(m, [x, TOP + 3.4, z], [x, 0.8, z], { r: 0.09, hold: 'pole', knots: 3 });
    }
    for (const x of [1, 12.6]) k.light(m, r, x, TOP + 0.5, -0.4, { kind: 'post' });
    // The wood itself: cables from the Post to the walls of the town, and all that has been thrown over them. Thin over the road, thick to
    // the sides, and thinnest to the west, where one looks out.
    const kinds = 'sshscsshcw';
    thicket(m, [
      { a: [-22, 34, 1], b: [39.6, 27, 13], sag: 4, long: (t) => 4 + t * 11, r: 0.34, each: 3.4, kinds, trees: [[0.14, 9, 3.4], [0.33, 7, 3], [0.5, 10, 3.8], [0.68, 7, 3.2], [0.85, 9, 3.6]] },
      { a: [-22, 37, 1], b: [39.6, 31, 17], sag: 3, long: (t) => 5 + t * 9, r: 0.3, each: 4, gaps: 0.3, kinds, trees: [[0.24, 17, 4.6], [0.44, 13, 4], [0.6, 20, 4.4], [0.77, 14, 4]] },
      { a: [-22, 40, -2], b: [39.6, 36, 9], sag: 3, long: (t) => 3 + t * 7, r: 0.3, each: 3.8, gaps: 0.25, kinds, trees: [[0.2, 9, 3], [0.42, 7, 2.8], [0.63, 8, 3], [0.86, 10, 3.4]] },
      { a: [-22, 38, -8], b: [39.6, 35, -8], sag: 3.4, long: (t) => 3 + Math.sin(t * 3.1) * 5, r: 0.3, each: 3.6, gaps: 0.3, kinds, trees: [[0.12, 12, 3.4], [0.36, 9, 3.2], [0.58, 11, 3.4], [0.8, 8, 3]] },
      { a: [-22, 31, -10], b: [39.6, 28, -15], sag: 4, long: (t) => 5 + t * 8, r: 0.34, each: 3.4, kinds, trees: [[0.24, 6, 3], [0.47, 9, 3], [0.72, 6, 3], [0.9, 8, 3]] },
      { a: [-6, 9.9, -17.3], b: [39, 9.9, -17.3], sag: 0.1, long: [3, 9], r: 0.12, each: 2.4, kinds: 'sssshs' },
      { a: [-14, 34, -17.4], b: [-8, 33, 17.4], sag: 1.6, long: [3, 8], r: 0.24, kinds },
      { a: [22, 31, -17.4], b: [24, 30, 17.4], sag: 1.6, long: [3, 9], r: 0.24, gaps: 0.3, kinds },
    ]);
    // The riggers' street goes up the Post, not along anything: five doors, one above another, and a sixth round the north side.
    for (const [x, y, z, yaw, o] of [
      [-24.6, 5.2, 2.1, 0, { w: 4.8, tint: 0xb99a66, roof: 0x9a4f38 }],
      [-30.4, 9.4, 2.1, 0, { w: 4.4, d: 3, tint: 0x9c8a6a, roof: 0x6f7a4c }],
      [-24.4, 13.2, 2.1, 0, { w: 4.4, d: 4.2, h: 3.8, tint: 0xc7a873, roof: 0x55707c }],
      [-29.6, 18.6, 2.1, 0, { w: 5, d: 3.2, tint: 0xa88a5c, roof: 0x9a4f38, lit: false }],
      [-24.2, 23.4, 2.1, 0, { w: 4, d: 3.4, tint: 0xb99a66, roof: 0x9a4f38 }],
      [-25.4, 15.4, -10.1, Math.PI, { w: 5, d: 4, tint: 0xb08e60, roof: 0x9a4f38 }],
      [-26, 21.6, -10.1, Math.PI, { w: 4.2, d: 3.2, tint: 0xc7a873, roof: 0x55707c }],
    ] as const) perched(m, r, x, y, z, yaw, o);
    for (const [x, z, y0, y1] of [[-27.4, 2.24, 5, 9.2], [-27.3, 2.24, 9.6, 13.2], [-27, 2.24, 13.6, 18.4], [-26.8, 2.24, 18.8, 23.2]] as const) {
      for (const s of [-0.32, 0.32]) m.bar([x + s, y0, z], [x + s, y1 + 0.8, z], 0.05, c.deco({ tex: 'wetwood', tint: 0x6a553a }), 4);
      for (let y = y0 + 0.4; y < y1 + 0.6; y += 0.62) m.bar([x - 0.32, y, z], [x + 0.32, y, z], 0.04, c.deco({ tex: 'wetwood', tint: 0x8a7250 }), 4);
    }
    // Their hoist, with a bale on it that has been on its way up for some time, and their washing.
    c.beam(m, [-23.4, 28.6, 1], [-17.4, 30, 1], 0.4, 0.5, dark);
    k.cord(m, [-17.8, 29.7, 1], [-17.8, 16.4, 1], { r: 0.06, tint: 0x8a7a58 });
    m.box(-17.8, 14.8, 1, 2.2, 1.6, 1.8, { tex: 'weave', tint: 0xc05a48, solid: false, cell: 1.4, uv: 0.8 });
    const dry = c.sag([-22, 17.6, 5.2], [-13.4, 16, 9.6], 0.7, 8);
    c.tube(m, dry, 0.04, c.deco({ tex: 'twist', tint: 0xd8d0b4 }), { n: 4 });
    for (const [i, tint] of [0xe8e2cc, 0xc05a48, 0xe8e2cc, 0x6f8fb0, 0xd9b45a].entries()) {
      const [a, b] = [dry[i + 1], dry[i + 2]].map((p): P => [c.mix(dry[i + 1][0], p[0], 0.8), p[1], c.mix(dry[i + 1][2], p[2], 0.8)]);
      m.quad([a[0], a[1] - 1.5 - (i % 3) * 0.4, a[2] + 0.2], [b[0], b[1] - 1.5 - (i % 2) * 0.5, b[2] + 0.2], b, a, { tex: 'weave', tint, solid: false, double: true, cell: 1.4 });
    }
    // A winch house on two sleepers let into the Post, carried at the far end by stays.
    m.box(-28, -0.5, 14.7, 7.38, 0.78, 0.48, tar);
    for (const x of [-31.46, -24.54]) {
      m.box(x, -0.61, 8.3, 1.08, 0.55, 13, tar);
      k.cord(m, [x, 26.2, 1.85], [x, 0.12, 14.7], { r: 0.16, tint: k.hue.old });
    }
    perched(m, r, -28, 0.36, 9.6, 0, { w: 5.4, d: 5, h: 4.2, tint: 0xa98c5e, roof: 0x55707c, stands: true });
    // A line of lamps along the south side, all the way to the gate.
    const post = (x: number, y: number, z: number, h: number) => (m.box(x, y, z, 0.34, h, 0.34, dark, 'b'), [x, y + h - 0.1, z] as P),
      poles = [post(-17.6, TOP + 0.5, 0.3, 4.6), post(-3, TOP + 0.5, 0.5, 4.4), post(9, TOP + 0.5, 0.3, 4.6), post(25.4, TOP + 0.5, 0.4, 4.8), [39.36, 14.39, gate[2] + 2.6] as P];
    for (let i = 1; i < poles.length; i++) festoon(m, r, poles[i - 1], poles[i], 1.3);
    // Half a load, left where the news reached it. Nobody remembers which news.
    cart(m, 2.8, TOP + 0.5, -1.7, 0.24);
    for (const p of [[17.3, 0, -15], [14, 0, -13], [12, 2.7, -10.6], [10, 4.5, -5], [18, 4.5, -4], [25, 4.5, -3.6], [31, 7.2, -2], [37, 10, 0.3]] as P[]) r.mark('farthing', ...p);
  },
};
export default shapes;
