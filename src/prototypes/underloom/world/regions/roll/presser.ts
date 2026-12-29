/** The Pressing Room: three in the afternoon, hot. A cloth with a street in it comes in at the top still puffed up, and goes out at the bottom quite flat. */
import { turns } from './turn';
import type { Shape } from '../../types';
import { rim } from '../../hollow';
import { street as printedStreet } from './street';
import { beam, c, chance, deco, facing, flight, mix, put, slab, spline, tau, tube, type Coat, type P } from './wound';

const PI = Math.PI,
  /** The three lengths of the cloth between their rollers, the lowest first: from its low end to its high one. */
  BELTS: [a: P, b: P][] = [[[-7, 2.1, 17], [-7, 7.4, -15]], [[1.4, 7.4, -15], [1.4, 13, 16]], [[-7, 13, 16], [-7, 18, -2]]],
  WIDE = 6.4,
  /** Half the lane one runs up between the houses. */
  LANE = 1.18;

/** On a length: `t` of the way up it, `x` metres to the east of its middle, `off` metres over it. */
export const onBelt = (i: number, t: number, x: number, off = 0): P => {
  const [a, b] = BELTS[i],
    [dy, dz] = [b[1] - a[1], b[2] - a[2]],
    l = Math.hypot(dy, dz);
  return [a[0] + x, mix(a[1], b[1], t) + (Math.abs(dz) / l) * off, mix(a[2], b[2], t) - ((dy * Math.sign(dz)) / l) * off];
};
/** Where the rollers come down, by length and by z. */
export const NIPS = [{ belt: 0, z: 0.6 }, { belt: 1, z: 1.4 }, { belt: 2, z: 6.6 }].map((n) => ({ ...n, t: (n.z - BELTS[n.belt][0][2]) / (BELTS[n.belt][1][2] - BELTS[n.belt][0][2]) }));

/** The houses, lying on their backs along the lane, heads out. `puff`: how much air there still is in one. */
export const HOUSES = BELTS.flatMap(([a, b], belt) => {
  const long = Math.hypot(b[1] - a[1], b[2] - a[2]),
    n = Math.floor((long - 1.6) / 1.72),
    each = (long - 1.6) / n;
  return Array.from({ length: n * 2 }, (_, i) => {
    const [j, side] = [i >> 1, i % 2 ? 1 : -1],
      at = 0.8 + j * each,
      t = (at + each / 2) / long;
    return { belt, side, t0: (at + 0.05) / long, t1: (at + each - 0.05) / long, n: (j * 5 + (side > 0 ? 2 : 0) + belt * 3) % 6, puff: belt === 2 ? (t > NIPS[2].t + 0.08 ? 0.62 : 0.26) : 0 };
  });
});
/** A point of a house: `u` along the street, `v` from its step to its chimney. */
export const onHouse = (h: (typeof HOUSES)[number], u: number, v: number, off = 0): P =>
  onBelt(h.belt, mix(h.t0, h.t1, h.side > 0 === h.belt % 2 > 0 ? u : 1 - u), h.side * (LANE + v * 1.94), off + h.puff * Math.sqrt(Math.max(0, 16 * u * (1 - u) * v * (1 - v))));
/** One that has been done, hung up to dry on the frame: where its folds are, and how far it stands out there. */
export const DRY = { x: 6.32, top: 6.56, y: 2.32, z: Array.from({ length: 6 }, (_, i) => -7.4 + i * 3.2), out: [0.1, 0, 0.16, 0.02, 0.12, 0] };

/** 28 x 24 x 48. In from the galleries at the north-east, y 0; out to the town at the east, y 18. The south end stands open, for the steam. */
export const presser: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const rust = (tint: number): Coat => ({ tex: 'plateiron', tint, solid: 'metal', foot: 0, cell: 4 }),
    white: Coat = { tex: 'worsted', tint: 0xfff5eb, solid: 'cloth', foot: 0, cell: 3 },
    copper: Coat = { tex: 'plateiron', tint: 0xf09058, solid: 'metal', foot: 0, cell: 3 },
    tread: Coat = { tex: 'pressPlate', tint: 0xaaa6a7, solid: 'metal', foot: 0, cell: 3 },
    brass = deco({ tex: 'plain', tint: 0xf0b868, glow: 0.12 }),
    open = { x0: -9, x1: 9, y0: 1.2, y1: 20 };
  // White enamel as high as people reach, and over that rust.
  for (const s of ['n', 'e', 'w'] as const) {
    r.wall(s, { tex: 'plain', tint: 0x75838c, solid: 'metal', foot: 0.3, cell: 4 }, { reveal: rust(0xffc0a0), thick: 0.6, to: 3.4 });
    r.wall(s, { ...rust(0x6b707f), tex: 'pressPlate' }, { reveal: rust(0xffc0a0), thick: 0.6, from: 3.4 });
  }
  r.floor({ ...tread, tint: 0x9398a3, cell: 1.8, glow: 0.046 });
  r.ceiling({ ...tread, tint: 0x595567 });
  // Behind the press the lining is still wound over the oak spindle.
  turns(m, 13.42, -23.42, -6, 7.6, 23.5, [0x746364, 0x594958, 0x9c8276, 0x77606a, 0x957268, 0x6d6067]);
  // Plates want ribs. They begin over people's heads.
  for (const s of [-1, 1]) {
    const door = Object.values(r.doors).filter((d) => d.face === (s > 0 ? 'e' : 'w'));
    for (let z = -21.6; z < 23; z += 4.3) {
      if (door.some((d) => d.at[1] > 3 && Math.abs(d.at[2] - z) < 2.2)) continue;
      m.box(s * 13.24, 3.5, z, 0.34, 20, 0.5, rust(0x99909a), 'b');
    }
    for (const y of [3.3, 11.4]) m.box(s * 13.26, y, 0, 0.36, 0.34, 47, rust(0xb4a196), 'ns');
  }
  for (const x of [-9, -3, 3, 9]) m.box(x, 3.5, -23.24, 0.5, 20, 0.34, rust(0x99909a), 'b');
  for (const y of [3.3, 11.4]) m.box(0, y, -23.26, 26.6, 0.34, 0.36, rust(0xb4a196), 'ew');
  // The open end: a sill to lean on, two iron cheeks, bars as a factory has them; it is for looking out of.
  m.box(0, 0, 23.7, 18, open.y0, 0.5, rust(0xc87858));
  m.clip(0, open.y0, 23.8, 18, open.y1 - open.y0, 0.2, 'glass');
  for (const s of [-1, 1]) m.box(s * 11.2, 0, 23.36, 4.4, 23.36, 1.2, rust(0xc06c4e));
  m.box(0, open.y1, 23.34, 18.1, 3.36, 1.1, rust(0xc06c4e));
  for (const x of [-4.5, 0, 4.5]) m.box(x, open.y0, 23.72, 0.22, open.y1 - open.y0, 0.22, deco(rust(0x8c4c3a)), 'b');
  for (const y of [6.2, 11, 15.8]) m.box(0, y, 23.7, 18, 0.18, 0.18, deco(rust(0x8c4c3a)), 'ew');
  beam(m, r);

  // The cloth, tight between hot rollers, one length over the other's end; and a lane up the middle.
  BELTS.forEach(([a, b], i) => {
    c.ramp(m, a, b, WIDE, 0.3, white);
    for (let j = 0; j < 12; j++) {
      const [t0, t1] = [0.012 + (j / 12) * 0.976, 0.012 + ((j + 0.94) / 12) * 0.976],
        q: [P, P, P, P] = [onBelt(i, t0, -LANE, 0.016), onBelt(i, t0, LANE, 0.016), onBelt(i, t1, LANE, 0.016), onBelt(i, t1, -LANE, 0.016)];
      facing(m, q, onBelt(i, t0, 0, 9), deco({ tex: 'worsted', tint: j % 2 ? 0xd4b899 : 0xcfae93, cell: 2 }));
    }
    // Its selvedge, red, down both sides.
    for (const s of [-1, 1]) facing(m, [onBelt(i, 0, s * 3.19, 0.016), onBelt(i, 1, s * 3.19, 0.016), onBelt(i, 1, s * 3.12, 0.016), onBelt(i, 0, s * 3.12, 0.016)], onBelt(i, 0.5, 0, 9), deco({ tex: 'plain', tint: 0xc8402c }));
    const [x0, x1] = i === 1 ? [-2.66, 5.34] : [-11.2, -2.94];
    for (const p of [a, b]) {
      const barrel = p[1] < 3 ? 0.8 : 0.9;
      tube(m, [[x0, p[1] - 1.25, p[2]], [x1, p[1] - 1.25, p[2]]], barrel, copper, { n: 24, smooth: true });
      for (const x of [x0 + 0.3, x1 - 0.3]) tube(m, [[x - 0.09, p[1] - 1.25, p[2]], [x + 0.09, p[1] - 1.25, p[2]]], barrel + 0.05, rust(0x8c4c3a), { n: 24, smooth: true });
    }
  });
  // What is not pressed yet stands up from it like bolsters.
  for (const h of HOUSES) {
    if (!h.puff) continue;
    const n = h.puff > 0.5 ? 4 : 2,
      eye = onBelt(h.belt, h.t0, h.side * 2, 9);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) facing(m, [onHouse(h, i / n, j / n), onHouse(h, (i + 1) / n, j / n), onHouse(h, (i + 1) / n, (j + 1) / n), onHouse(h, i / n, (j + 1) / n)], eye, white);
  }

  // On at the bottom, and from each length to the next.
  flight(m, [-7, 0, 22.4], [-7, 2.1, 18], 5, { deep: 0.4, rods: false, carpet: 2.2, coat: { ...tread, tint: 0xd09878 } });
  // The iron apron bridges the last tread and the cylinder.
  slab(m, -9.5, 17, -4.5, 18, 2.1, 0.35, { hem: false, top: tread, side: copper });
  const deck = { hem: false, top: tread, side: rust(0xd07c58) };
  slab(m, -10.6, -20, 5, -15, 7.4, 0.5, deck);
  slab(m, -10.6, 16, 5, 20.4, 13, 0.5, deck);
  slab(m, -10.6, -7, 13.4, -2, 18, 0.5, { open: 'e', ...deck });
  slab(m, 7, -2, 13.4, 8, 18, 0.5, { open: 'en', ...deck });
  rim(m, r, 'ro-5', rust(0x99909a));
  printedStreet(true, m);
  const rail = { style: 'iron' as const, tint: 0xa85c44, gap: 2.6 };
  c.railing(m, [[-10.4, 7.4, -15.4], [-10.4, 7.4, -19.8], [4.8, 7.4, -19.8], [4.8, 7.4, -15.4]], rail);
  c.railing(m, [[-10.4, 13, 16.4], [-10.4, 13, 20.2], [4.8, 13, 20.2], [4.8, 13, 16.4]], rail);
  c.railing(m, [[-10.4, 18, -2.4], [-10.4, 18, -6.8], [13.2, 18, -6.8]], rail);
  c.railing(m, [[7.2, 18, -1.8], [7.2, 18, 7.8], [13.2, 18, 7.8]], rail);
  // The frame it all runs in.
  for (const x of [-11.6, 5.8]) {
    for (const z of [-17.4, 18]) m.box(x, 0, z, 0.8, 23.4, 1.3, rust(0xa58979));
    for (const y of [6.3, 11.9, 16.9]) m.box(x, y, 0.3, 0.5, 0.6, 34.2, rust(0xae9078));
  }
  for (const z of [-15.35, 16.4]) m.box(-2.8, 0, z, 0.36, 23.4, 0.36, rust(0xa58979));
  for (const y of [11.9, 16.9]) m.box(-2.8, y, 0.5, 0.3, 0.4, 31.6, rust(0xae9078), 'ns');
  // Sole plates on the four cast legs. A crosshead carries each landing.
  for (const x of [-11.6, 5.8]) for (const z of [-17.4, 18]) {
    m.box(x, 0, z, 1.28, 0.27, 1.78, rust(0x736462), 'b');
    m.box(x, 0.27, z, 1.04, 0.46, 1.55, copper, 'b');
    for (const h of [0.72, 6.3, 11.9, 16.9]) m.box(x, h, z, 0.94, 0.16, 1.44, brass);
  }
  for (const [y, z] of [[6.9, -17.4], [12.5, 18], [17.5, -4.2]]) {
    const x1 = y > 17 ? 13.4 : 5.8;
    m.box((x1 - 11.6) / 2, y - 0.57, z, x1 + 11.6, 0.55, 0.72, rust(0x93827b), 'ew');
    for (const [x, dir] of [[-11.4, 1], [5.6, -1]]) {
      if (y < 17) m.bar([x, y - 2.65, z], [x + dir * 2.5, y - 0.32, z], 0.19, rust(0xa79583), 8);
      m.box(x, y - 0.65, z, 0.8, 0.72, 0.94, copper);
    }
  }
  // Guides fixed to the frame catch the moving shanks on either side of a hot iron.
  for (const { belt, t } of NIPS) {
    const [x, , z] = onBelt(belt, t, 0), head = [12.2, 17.2, 22.4][belt];
    for (const d of [-1, 1]) {
      const u = x + d * 3.72;
      m.box(u, head - 1.8, z, 0.66, 1.86, 0.84, rust(0x675959));
      for (const off of [-1.84, -0.34]) m.box(u, head + off, z, 0.75, 0.18, 0.93, brass);
      const rail = (belt === 1 ? [-2.8, 5.8] : [-11.6, -2.8])[d > 0 ? 1 : 0];
      if (belt < 2) for (const side of [-1, 1]) m.bar([u, head - 0.7, z], [rail, head, z + side * 1.9], 0.13, copper, 8);
    }
    m.box(x, head - 0.1, z, 8.9, 0.5, 0.72, rust(0x958678));
    if (belt === 2) for (const d of [-1, 1]) m.box(x + d * 3.72, head + 0.4, z, 0.55, 0.67, 0.6, copper);
  }
  // Rollers under the lengths, or they would sag.
  for (const [i, t] of [[0, 0.25], [0, 0.72], [1, 0.27], [1, 0.76], [2, 0.3]] as const) {
    const p = onBelt(i, t, 0, -0.52);
    tube(m, [[p[0] - (i === 1 ? 4.1 : 4.4), p[1], p[2]], [p[0] + (i === 1 ? 4.2 : 4.1), p[1], p[2]]], 0.2, copper, { n: 8 });
    // From the frame over it, by two straps.
    const over = i === 0 ? 11.9 : 16.9;
    for (const x of i === 1 ? [-2.7, 5.6] : [-11.4, -2.9]) m.bar([x, p[1] - 0.2, p[2]], [x, p[1] > over ? over + 0.3 : over + 0.05, p[2]], 0.07, rust(0x8c4c3a), 5);
  }

  // One that has been done, on the east side of it, pegged to the rail. One goes under.
  for (let i = 1; i < DRY.z.length; i++)
    for (const [y0, y1, tint] of [[DRY.y - 0.22, DRY.y - 0.08, 0xc8402c], [DRY.y - 0.08, DRY.top + 0.1, 0xfbf4ec]] as const) {
      const [a, b] = [DRY.x + DRY.out[i - 1], DRY.x + DRY.out[i]];
      m.quad([b, y0, DRY.z[i]], [a, y0, DRY.z[i - 1]], [a, y1, DRY.z[i - 1]], [b, y1, DRY.z[i]], { ...white, tint, solid: false, double: true });
    }
  // The ends of the drying rail stand in sockets, the street hanging clear of the floor.
  for (const z of [-7.75, 8.95]) {
    m.lathe(6.24, 0, z, [[0, 0.54], [0.22, 0.54], [0.28, 0.44], [0.86, 0.35], [1, 0.24], [6.25, 0.24], [6.44, 0.33], [6.77, 0.33], [6.9, 0.18]], 16, rust(0x958477));
    for (const y of [0.24, 0.96, 2.12, 6.28]) m.lathe(6.24, y, z, [[0, y < 0.3 ? 0.48 : 0.31], [0.13, y < 0.3 ? 0.47 : 0.31]], 16, brass);
    tube(m, [[6.24, DRY.top, z - 0.39], [6.24, DRY.top, z + 0.39]], 0.32, copper, { n: 16 });
  }
  // The dyer's clamp. Two iron straps clasp the rail. Its beech face
  // takes a pin, and the street doubles back across the top of it.
  const block: Coat = { tex: 'limewood', tint: 0xe8af77, solid: 'wood', cell: 1.5 },
    stripe = deco({ tex: 'cloth', tint: 0xa32f29, glow: 0.16 });
  m.box(6.77, 5.31, -5.6, 0.52, 1.55, 2.78, block, 't');
  for (const z of [-6.84, -4.36]) {
    m.box(6.69, 5.26, z, 0.77, 1.6, 0.14, brass, 't');
    m.bar([7.06, 5.6, z], [7.14, 5.6, z], 0.115, copper, 8);
    m.bar([5.6, 6.62, z], [6.92, 6.62, z], 0.25, copper, 10);
  }
  for (let j = 0; j < 3; j++) {
    const y = 6.87 + 0.115 * j;
    m.box(6.17, y, -5.6, 1.72 - j * 0.04, 0.115, 2.94 - j * 0.04, { ...white, solid: 'cloth', tint: j === 1 ? 0xd46948 : 0xffedc6 }, j === 2 ? 'b' : 'tb');
    tube(m, [[6.99, y + 0.053, -6.98], [6.99, y + 0.053, -4.22]], 0.058, j === 1 ? stripe : deco(white), { n: 6 });
  }
  // The roof of the last house is still hanging over the face. Its
  // checked darn goes with the patch above it.
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++)
    m.box(7.047, 6.51 + j * 0.18, -5.94 + i * 0.22, 0.03, 0.18, 0.219, (i + j) % 2 ? stripe : deco(white), 'b');

  // A curl round the drying rail, with a weighted hem and brass clips.
  tube(m, [[6.24, DRY.top, -7.74], [6.24, DRY.top, 8.94]], 0.22, copper, { n: 16, smooth: true });
  tube(m, DRY.z.map((z, i): P => [DRY.x + DRY.out[i], DRY.y - 0.16, z]), 0.09, { ...white, solid: false, tint: 0xa4563b }, { n: 10 });
  for (const z of DRY.z) {
    m.box(6.16, DRY.top - 0.53, z, 0.88, 0.75, 0.24, rust(0x756054));
    tube(m, [[6.53, DRY.top - 0.34, z], [6.67, DRY.top - 0.34, z]], 0.09, brass, { n: 10 });
  }


  // What makes it hot: a boiler, its fire, and the pipes from it.
  const [bx, bz] = [11, 3];
  m.lathe(bx, 0, bz, [[0, 1.5], [0.35, 1.5], [0.36, 1.86], [4.7, 1.86], [5.4, 1.5], [5.9, 0.8], [6.05, 0]], 32, { ...copper, tint: 0xf48c53 });
  for (const y of [0.7, 2.7, 4.5]) m.lathe(bx, y, bz, [[0, 1.87], [0.02, 1.95], [0.2, 1.95], [0.22, 1.87]], 32, brass, false);
  // Face the firing door and dial towards the approach. The hot side lights the track.
  const fire = -2.54;
  m.lathe(bx, 0, bz, [[0, 2.06], [0.17, 2.06], [0.26, 1.89], [0.4, 1.89]], 32, rust(0x73534a), false);
  m.at(bx + 1.87 * Math.sin(fire), 0, bz + 1.87 * Math.cos(fire), fire, () => {
    m.box(0, 0.9, 0.02, 1.36, 1.1, 0.24, rust(0x6c3a2c));
    m.box(0, 1.04, 0.15, 1.04, 0.8, 0.02, deco({ tex: 'plain', tint: 0xffa040, glow: 1 }), 'b');
    for (const x of [-0.3, 0, 0.3]) m.bar([x, 1, 0.2], [x, 1.88, 0.2], 0.035, deco(rust(0x4c2820)), 5);
    // How it is doing: a dial, well over.
    const on = (a: number, q: number, z: number): P => [Math.sin(a) * q, 3.4 + Math.cos(a) * q, z];
    m.poly(Array.from({ length: 14 }, (_, i) => on(-(i / 14) * tau, 0.42, 0.13)), brass);
    m.poly(Array.from({ length: 14 }, (_, i) => on(-(i / 14) * tau, 0.35, 0.145)), deco({ tex: 'plain', tint: 0xfff8ec, glow: 0.3 }));
    for (let i = -5; i <= 5; i++) m.bar(on(i * 0.46, 0.26, 0.155), on(i * 0.46, 0.33, 0.155), 0.012, deco(rust(0x361f1a)), 4);
    m.bar(on(PI + 1.9, 0.08, 0.16), on(1.9, 0.29, 0.16), 0.02, deco({ tex: 'plain', tint: 0xc8301c }), 4);
  });
  const pipe = (pts: P[], q: number) => tube(m, pts.length > 3 ? spline(pts, pts.length * 3) : pts, q, copper, { n: 8 });
  pipe([[bx, 5.8, bz], [bx, 10.4, bz], [bx - 0.5, 12.4, bz], [bx - 2.2, 12.9, bz], [6, 12.9, bz]], 0.3);
  pipe([[5.8, 12.85, -16.6], [5.8, 12.85, 17.2]], 0.32);
  for (const [z, y] of [[1.4 - 1.9, 9.96], [1.4 + 1.9, 10.7], [-12, 8]]) pipe([[5.8, 12.8, z], [5.34, 12.2, z], [5.2, y + 0.4, z], [4.7, y + 0.16, z]], 0.12);
  for (const z of [-9, 9]) m.lathe(5.8, 12.6, z, [[0, 0.4], [0.5, 0.4], [0.52, 0.12], [0.9, 0.12], [0.92, 0.4], [0.98, 0.4]], 12, { ...brass, solid: 'metal' });

  // And what it makes: towns, folded, in piles, for collection.
  for (const [x, z, w, n, yaw] of [[11, 19.4, 2.1, 9, 0.06], [8.6, 20.4, 1.8, 5, -0.12], [10.9, 14.6, 2, 6, 0.1]] as const)
    m.at(x, 0, z, yaw, () => {
      m.box(0, 0, 0, w + 0.2, 0.14, 1.7, rust(0x9c5440), 'b');
      for (let i = 0; i < n; i++) {
        const [s, y] = [i % 3 ? 0.03 : -0.05, 0.14 + i * 0.2];
        m.box(s, y, 0, w, 0.13, 1.5, { ...white, cell: 2 }, 'b');
        m.box(s, y + 0.13, 0, w - 0.08, 0.07, 1.42, { ...white, tint: i % 2 ? 0xc8583c : 0xd8b8a0, cell: 2 }, 'bt');
      }
    });
  // The finished end of it runs out over the floor, and that is the way on to the rest.
  const out = chance(m, 8, 8, 8, 12),
    end: [x: number, z: number][] = [[11.3, -11.7], [9.7, -11.6], [8.3, -10.7], [7.85, -9.1], [7.7, -5], [7.6, 1], [7.5, 7], [7.3, 13], [7, 19], [6.4, 21.6], [4.6, 22.5], [0, 22.55], [-4, 22.5], [-9.2, 22.5]];
  for (let i = 1; i < end.length; i++) {
    const n = (j: number): [number, number] => {
        const [p, q] = [end[Math.max(0, j - 1)], end[Math.min(end.length - 1, j + 1)]],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
      },
      at = (j: number, w: number): P => [end[j][0] + n(j)[0] * w, 0.03 + (j % 2) * 0.004, end[j][1] + n(j)[1] * w];
    for (const [a, b, tint] of [[-0.78, -0.56, 0xa04932], [-0.56, 0.56, out() > 0.5 ? 0xfffaf0 : 0xf4ece0], [0.56, 0.78, 0xa04932]]) facing(m, [at(i - 1, a), at(i, a), at(i, b), at(i - 1, b)], [end[i][0], 9, end[i][1]], deco({ tex: 'worsted', tint, glow: 0.02, cell: 1 }));
    for (const s of [-1, 1]) {
      const a = at(i - 1, s * 0.67), b = at(i, s * 0.67),
        count = Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / 0.33),
        point = (t: number): P => [mix(a[0], b[0], t), 0.05, mix(a[2], b[2], t)];
      for (let j = 0; j < count; j++) m.bar(point(j / count), point((j + 0.62) / count), 0.022, brass, 4);
    }
  }
  tube(m, [[11.26, 0.24, -12.47], [11.34, 0.24, -10.93]], 0.23, white, { n: 18 });
  for (const z of [-12.36, -11.04]) tube(m, [[11.3, 0.24, z - 0.09], [11.3, 0.24, z + 0.09]], 0.265, { ...white, tint: 0xa04932 }, { n: 18 });
  // A few turns show at the end where it was left half wound.
  for (const z of [-12.48, -10.92]) for (let j = 1; j < 4; j++) {
    const rim = Array.from({ length: 21 }, (_, k): P => [11.3 + (z + 11.7) * 0.052 + j * 0.054 * Math.cos(tau * k / 20), 0.24 + j * 0.054 * Math.sin(tau * k / 20), z]);
    tube(m, rim, 0.012, deco({ ...white, tint: 0x866855 }), { n: 4, caps: false });
  }
  c.lamp(m, r, -3.7, 0, 20.6, { kind: 'post', h: 3.6, yaw: 2.6, color: 0xffa850, reach: 15, power: 4, size: 2.2, tint: 0x8c4c3a });
  r.halo(-3.3, 2.7, 20, 0xffb060, 3.4, 0.7, 0.12);
  // Wet, where it drips.
  for (const [x, z, q] of [[-7, 8, 2], [1.4, -9, 1.7], [0.6, 5, 1.3], [8.2, 6.8, 1.1], [-6, -9, 1.5]] as const) m.poly(Array.from({ length: 13 }, (_, i): P => ((a, s) => [x + Math.cos(a) * s, 0.013, z - Math.sin(a) * s * 0.7])((i / 13) * tau, q * (0.8 + ((i * 5) % 4) * 0.1))), deco({ tex: 'pressPlate', tint: 0x59616e }));

  m.lamp(9.4, 1.55, 0.25, 0xff913c, 9, 4.6);
  r.halo(9.78, 1.48, 1.18, 0xff9848, 3.7, 0.86, 0.12);
  m.lamp(1, 6, 21, 0xffdfb8, 22, 4.8);
  m.lamp(-4, 12, -16, 0xd7bdad, 18, 2.4);
  m.lamp(-4, 20, 3, 0xf4cdac, 13, 3.8);
  for (const n of NIPS) {
    const p = onBelt(n.belt, n.t, 0, 2.2);
    m.lamp(p[0], p[1], p[2], 0xffa468, 9, 1.8);
  }
  for (const [x, y, z, reach, power] of [[0, 14, 19, 22, 1.8], [0, 8, 8, 19, 1.3], [9.4, 4, -12, 12, 1.5], [-4, 3, -10, 13, 1.3], [-4, 11, -12, 14, 1.4], [8.8, 21, 2, 13, 1.6], [-6, 21, 4, 14, 1.4]]) m.lamp(x, y, z, 0xffeede, reach, power);
  // It lies on the floor. Over the cloth the air is clear, or nobody would see what is coming down.
  r.mist(-4, 0, 1, 16, 0.74, 39, 0xffeadc, 0.007);

  for (const entry of ['start', 'ro-4']) r.mark('spawn.' + entry, 9.1, 0.02, -11.6, -0.14);
  r.mark('spawn.ro-5', 9.9, 18.02, 3.6, -PI / 2 - 0.64);
  // Where what presses goes up and down: `yaw` along the cloth.
  r.mark('nip', -7, 4.9, 0.6, 0);
  r.mark('nip', 1.4, 10.3, 1.4, 0);
  r.mark('nip', -7, 15.6, 6.6, 0);
  put(r, 'ro-patch-press', 6.72, 7.38, -5.6);
  for (const [x, y, z] of [[8, 0, 16], [9, 0, -6]]) r.mark('bristletail', x, y, z);
};
