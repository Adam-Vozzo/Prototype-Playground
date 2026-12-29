/**
 * The Eaten Hall: a wedding, woven whole on seven hangings that stand one behind the other like the wings of a theatre. The grubs liked the people: of
 * every guest there is a hole left in the shape of them, to walk through, and the evening comes through all of them. They have eaten their way in towards
 * the light, too, so that from the door one looks through six rooms full of nobody to the last cloth. There is the bride. Her they have left alone.
 */
import type { Shape, ShapeKit } from '../../types';
import { blend, drapes, eaten, gather, laid, once, outside, skin, steps, stitching, WOOL, type Hole } from './coats';
import { scorched } from './scorched';
import { chimney, deco, draped, fell, k, land, mix, outdoors, post, shade, smooth, spline, strand, swell, tau, thread, track, tube, type Coat, type Mason, type P } from './wood';

const PLUM = 0x4c3468,
  ROSE = 0xe08ca8,
  GLOW = 0xffd0a8,
  TEAL = 0x00ccb8,
  DEEP = 0x0a4a78;
/** From the door to her: every hanging is eaten away round this line, and the further in the more. */
const EYE: P = [8.3, 2.6, -27],
  BRIDE = { x: -2.7, y: 1.3, z: 27 },
  GROOM = { x: -3.1, y: 1.3 };

/* ---------- people, as holes: how far (u, v) is from them, less than nought inside; their feet at 0, a man 5.4 m high ---------- */
const ball = (u: number, v: number, x: number, y: number, a: number, b: number) => (Math.hypot((u - x) / a, (v - y) / b) - 1) * Math.min(a, b),
  slab = (u: number, v: number, y0: number, y1: number, w0: number, w1: number, x = 0) => Math.max(Math.abs(u - x) - mix(w0, w1, Math.max(0, Math.min(1, (v - y0) / (y1 - y0)))), y0 - v, v - y1),
  people: ((u: number, v: number) => number)[] = [
    // In a tall hat.
    (u, v) => Math.min(slab(u, v, 4.9, 6.1, 0.46, 0.56), slab(u, v, 4.8, 5.12, 0.98, 0.94), ball(u, v, 0, 4.5, 0.4, 0.5), slab(u, v, 3.9, 4.3, 0.55, 0.2), slab(u, v, 2.4, 3.95, 0.78, 1.08), slab(u, v, -1, 2.6, 0.84, 0.78)),
    // In a crinoline, her hair up.
    (u, v) => Math.min(ball(u, v, 0, 4.3, 0.4, 0.48), ball(u, v, 0.16, 4.92, 0.34, 0.32), slab(u, v, 2.7, 3.9, 0.42, 0.78), slab(u, v, -1, 3, 1.75, 0.42)),
    // With a fan, and a train behind her.
    (u, v) => Math.min(ball(u, v, 0, 4.7, 0.52, 0.8), slab(u, v, 2.6, 4, 0.44, 0.72), slab(u, v, -1, 2.9, 1.3, 0.44), ball(u, v, -0.9, 1.7, 0.9, 1.1), slab(u, v, -1, 1, 2, 1.1, -0.9), ball(u, v, 1.2, 3.5, 0.62, 0.5)),
    // Two who would rather be by themselves.
    (u, v) => Math.min(ball(u, v, -0.6, 4.5, 0.42, 0.5), ball(u, v, 0.4, 4.1, 0.4, 0.46), slab(u, v, 2, 4, 0.95, 0.75, -0.7), slab(u, v, 2, 3.7, 0.9, 0.65, 0.5), slab(u, v, -1, 2.2, 1.35, 1.2)),
    // Small, with a bow.
    (u, v) => Math.min(ball(u, v, 0, 2.9, 0.42, 0.46), ball(u, v, -0.32, 3.4, 0.3, 0.2), ball(u, v, 0.32, 3.4, 0.3, 0.2), slab(u, v, -1, 2.6, 1.1, 0.4)),
  ];

/** Him she was married to: hat, coat tails, two legs, and an arm for her. */
const husband = (u: number, v: number) => Math.min(people[0](u, Math.max(v, 2)), slab(u, v, 1.3, 2.6, 1.02, 0.8), slab(u, v, -0.1, 1.6, 0.36, 0.34, -0.48), slab(u, v, -0.1, 1.6, 0.36, 0.34, 0.48), slab(u, v, 2.5, 3.9, 0.4, 0.34, 1.1 + 0.3 * (3.9 - v)));

/** She stands on the last cloth, twelve metres high, `on` it: x to the right as one looks at her, y up from her hem. */
function bride(m: Mason) {
  const cloth: Coat = { tex: WOOL, solid: false, cell: 99 },
    trim = (tint: number, glow = 0.3) => deco({ tex: 'twist', tint, uv: 0.8, glow }),
    // Her veil first: it comes down behind all of her.
    veil = (u: number, v: number): P => [u * mix(4.7, 0.8, v ** 0.55) + 0.5 * (1 - v), mix(-0.1, 11.6, v) - (v > 0.94 ? u * u * 0.9 : 0), 0.14 + 0.12 * Math.cos(u * 13)];
  skin(m, veil, steps(-1, 1, 0.1), steps(0, 1, 0.125), cloth, { feel: 0.02, uv: (u, v) => [u * 1.4, v * 4], tint: (u) => shade(0xfdf0ec, 0.86 + 0.14 * Math.cos(u * 13)), glow: (u, v) => 0.42 + 0.14 * Math.cos(u * 13) * (1 - v) });
  // Her skirt, wide as a bell, in pleats; and round its hem eyes, as a peacock has them.
  const wide = (v: number) => mix(3.5, 0.62, v ** 0.62),
    skirt = (u: number, v: number): P => [Math.sin(u * 1.5) * wide(v), v * 6.3, 0.42 + Math.cos(u * 1.5) * wide(v) * 0.26 + 0.1 * Math.cos(u * 17) * (1 - v)];
  skin(m, skirt, steps(-1, 1, 1 / 14), steps(0, 1, 1 / 9), cloth, { feel: 0.02, uv: (u, v) => [u * 2, v * 2.4], tint: (u, v) => shade(blend(DEEP, TEAL, smooth(0.02, 0.5, v)), 0.8 + 0.3 * Math.cos(u * 17)), glow: (u, v) => 0.5 + 0.16 * Math.cos(u * 17) + 0.1 * v });
  for (const [v, n, s] of [[0.1, 7, 0.44], [0.3, 6, 0.3]] as const)
    for (let i = 0; i < n; i++) {
      const [x, y, z] = skirt(((i + 0.5) / n) * 1.8 - 0.9, v);
      for (const [w, t, up, g] of [[1, 0x18e0c0, 0.12, 0.6], [0.72, 0x143a9c, 0.14, 0.4], [0.36, 0xd8fff0, 0.16, 0.9]] as const) m.poly(Array.from({ length: 10 }, (_, j): P => [x + Math.cos((j / 10) * tau) * s * w, y + Math.sin((j / 10) * tau) * s * w * 1.3 - (1 - w) * 0.1, z + up]), deco({ tint: t, glow: g }));
    }
  for (const v of [0.02, 0.42]) tube(m, steps(-1, 1, 0.1).map((u): P => { const p = skirt(u, v); return [p[0], p[1], p[2] + 0.04]; }), () => 0.08, trim(0xc8fff0, 0.5), { n: 4, caps: false });
  // Bodice, and a sash.
  const bodice = (u: number, v: number): P => [Math.sin(u * 1.5) * mix(0.62, 1.12, v), 6.2 + v * 2.3, 0.5 + Math.cos(u * 1.5) * mix(0.3, 0.42, v)];
  skin(m, bodice, steps(-1, 1, 0.25), steps(0, 1, 0.25), cloth, { feel: 0.02, uv: (u, v) => [u, v], tint: (u) => shade(TEAL, 0.86 + 0.24 * Math.cos(u * 1.5)), glow: () => 0.4 });
  tube(m, steps(-1, 1, 0.25).map((u): P => { const p = bodice(u, 0); return [p[0] * 1.06, p[1], p[2] + 0.05]; }), () => 0.17, trim(0xf8e8f0, 0.4), { n: 6 });
  // Neck, face, hair. She looks down and to one side, and has no more of a face than the grubs would have known what to do with.
  const flesh: Coat = { tex: WOOL, tint: 0xf4d0c0, solid: false, cell: 99, glow: 0.4 },
    oval = (x: number, y: number, a: number, b: number, z: number, tilt: number, paint: Coat) =>
      m.poly(Array.from({ length: 14 }, (_, j): P => { const [p, q] = [Math.cos((j / 14) * tau) * a, Math.sin((j / 14) * tau) * b]; return [x + p * Math.cos(tilt) - q * Math.sin(tilt), y + p * Math.sin(tilt) + q * Math.cos(tilt), z]; }), paint);
  m.poly([[-0.24, 8.3, 0.84], [0.24, 8.3, 0.84], [0.2, 9.2, 0.86], [-0.2, 9.2, 0.86]], { ...flesh, tint: 0xdcb0a4 });
  oval(-0.1, 9.86, 0.86, 1.02, 0.9, 0.2, { ...cloth, tint: 0x4a2a34, glow: 0.12 });
  oval(-0.2, 9.68, 0.58, 0.78, 0.96, 0.2, flesh);
  tube(m, spline([[-0.72, 9.9, 1], [-0.44, 10.3, 1.04], [0, 10.44, 1.04], [0.34, 10.2, 1]], 7), () => 0.1, deco({ tint: 0x4a2a34, glow: 0.12 }), { n: 4 });
  for (const x of [-0.42, -0.02]) tube(m, [[x - 0.12, 9.72, 0.99], [x, 9.67, 1], [x + 0.12, 9.74, 0.99]], () => 0.028, deco({ tint: 0x5a3038 }), { n: 3 });
  for (let i = 0; i < 9; i++) {
    const a = -0.95 + i * 0.29;
    m.lathe(-0.1 + Math.sin(a) * 0.86, 9.98 + Math.cos(a) * 0.86, 1, [[-0.14, 0.02], [0, 0.17], [0.14, 0.02]], 6, deco({ tint: i % 2 ? 0xffffff : 0xf8c8d0, glow: 0.6 }));
  }
  // One hand holds the flowers. The other he had.
  const sleeve = (pts: P[]) => tube(m, spline(pts, 10), (t) => mix(0.42, 0.24, t), { ...cloth, tint: shade(TEAL, 0.92), glow: 0.36 }, { n: 7 });
  sleeve([[1.02, 8.2, 0.6], [1.7, 7.2, 0.8], [1.3, 6.5, 1.3], [0.4, 6.6, 1.5]]);
  sleeve([[-1.02, 8.2, 0.6], [-1.9, 7.4, 0.7], [-2.6, 6.7, 0.7], [-3.1, 6.2, 0.5]]);
  for (const [x, y, z] of [[0.3, 6.6, 1.55], [-3.32, 6.1, 0.46]]) m.lathe(x, y - 0.2, z, [[0, 0.1], [0.14, 0.24], [0.36, 0.2], [0.46, 0.04]], 7, flesh);
  for (let i = 0; i < 9; i++) m.lathe(0.05 + Math.sin(i * 2.4) * 0.4 * Math.sqrt(i / 5), 6.9 + Math.cos(i * 2.4) * 0.4 * Math.sqrt(i / 5), 1.7, [[-0.2, 0.05], [0, 0.26], [0.18, 0.16], [0.24, 0.02]], 6, deco({ tint: i % 3 ? 0xfffaf4 : 0xf8b8c4, glow: 0.5 }));
}

/** Black oak, `s` 1 for somebody of the hero's size. */
function chairs(m: Mason) {
  const oak = { tex: 'blackoak', tint: 0xb09a8c, solid: 'wood' as const, cell: 99 };
  return (x: number, z: number, yaw: number, s = 1) =>
    m.at(x, 0.02, z, yaw, () => {
      m.box(0, 0.5 * s, 0, 0.62 * s, 0.1 * s, 0.6 * s, oak);
      m.box(0, 0.6 * s, -0.28 * s, 0.6 * s, 0.9 * s, 0.08 * s, oak);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box(a * 0.25 * s, 0, b * 0.24 * s, 0.09 * s, 0.5 * s, 0.09 * s, { ...oak, solid: false });
    });
}

/** The lace mat below the best plate copies its painted flowers. The last one lies under the feet.
 * Let the warm light run out along the selvage, right up to the empty chair by the door. */
function landing(m: Mason, r: ShapeKit, floor: (x: number, z: number) => number) {
  const [x, z] = [-11.9, -24.4],
    yarn = (tint: number, glow = 0.18) => deco({ tex: 'twist', tint, glow, uv: 0.9 }),
    rim = (a: number, d: number, y: number): P => [x + Math.cos(a) * d, y, z + Math.sin(a) * d],
    edge = steps(0, tau, tau / 60),
    size = (a: number) => 2.15 + 0.17 * Math.cos(a * 10);
  skin(m, (a, t) => rim(a, size(a) * t, 0.04 + 0.08 * smooth(1, 0.78, t)), edge, [0, 0.51, 0.55, 0.59, 0.76, 0.88, 0.94, 1], { tex: 'herringbone', solid: false }, {
    uv: (a, t) => [Math.cos(a) * t * 0.84, Math.sin(a) * t * 0.84],
    tint: (_, t) => t === 0.55 || t === 0.88 ? 0x804e72 : t < 0.59 ? 0xffe4bd : 0xda9086,
    glow: (_, t) => t < 0.54 ? 0.52 : 0.19,
  });
  tube(m, edge.map((a) => rim(a, size(a), 0.05)), 0.06, yarn(0xffdeaf, 0.4), { n: 5, caps: false });
  for (let i = 0; i < 10; i++) {
    const a = tau * i / 10;
    tube(m, [-1, -0.7, 0, 0.7, 1].map((s) => rim(a + 0.17 * Math.sin(s * Math.PI), 1.14 + 0.68 * (1 - s * s), 0.133)), 0.043, yarn(0xffdfa6, 0.5), { n: 5, caps: false, mitre: true });
  }
  stitching(m, () => 0.14, [[-12.8, 0, -24.4], [-11, 0, -24.4]], { side: 0, tint: 0xad4a62, every: 1.6, wide: 0.26, hole: PLUM });
  stitching(m, floor, spline([[-9.35, 0, -24.4], [-5, 0, -23.8], [0, 0, -24], [5.3, 0, -23], [7, 0, -20]], 22), { side: 0, tint: 0xf0ac9c, every: 2, wide: 0.25, glow: 0.23, hole: PLUM });
  post(m, r, -14.4, floor(-14.4, -24.1), -24.1, { h: 3.8, yaw: Math.PI / 2, reach: 18, power: 6.5 });
  r.halo(-14, 2.6, -24.1, 0xffb080, 4.2, 0.6, 0.08);
  // The second lamp catches the edge of the plate. Its cord gives the eye something to follow down the dark wall.
  k.lanternPost(m, r, -12.2, 21, -26.6, { kind: 'hang', drop: 10.7, reach: 17, power: 4 });
  r.halo(-12.2, 10.3, -26.6, 0xffc898, 4, 0.55, 0.06);
}

/** What goes up to the Larder: the gallery where they stood and played, the wax, and two folds that stand near enough together. All of it as it was. */
function galleries(m: Mason, r: ShapeKit) {
  const wool = (tint: number): Coat => ({ tex: WOOL, tint, solid: 'cloth', uv: 3, cell: 3 }),
    lead = deco({ tex: 'iron', tint: 0x936878, glow: 0.07 }),
    coat = { coat: { ...wool(0xd4a7b7), tex: 'herringbone' as const, uv: 2.6, cell: 1.8 }, under: { ...wool(0x7c5470), cell: 5 } };
  fell(m, [[-15.4, 14, 20], [-15.4, 14, -21]], 4, coat);
  thread(m, -13.2, 0.3, 14.7, 6, Math.PI / 2, 0xe07898);
  for (const z of [5.47, 6.53]) tube(m, [[-13.2, 0, z], [-13.2, 14.43, z], [-13.2, 14.63, z], [-13.32, 14.74, z], [-13.47, 14.62, z], [-13.98, 14, z]], 0.066, deco({ tex: 'twist', tint: 0xf4bcac, glow: 0.15 }), { n: 5 });
  stitching(m, () => 14, [[-14, 14, 6], [-14.6, 14, 4], [-14.6, 14, -14.6], [-13.9, 14, -18.8]], { side: 0, tint: 0xf5bf9c, every: 2.3, glow: 0.3, wide: 0.23 });
  post(m, r, -16.1, 14, -15.7, { h: 3, reach: 14, power: 4, yaw: Math.PI / 2 });
  // Glazed in front and roofed over: the way in is the casement that stands open at the top, off the end of the folds, and that is no way out.
  // The way out is the hole in its floor, and a dish lies over that (index.ts). Broken, it is a way in as well, for whoever turns on the bias.
  m.box(-7.4, 21, -25.2, 6, 1, 4.4, wool(0x9c6c84));
  m.box(-15.4, 21, -25.2, 4, 1, 4.4, wool(0x9c6c84));
  m.box(-11.9, 21, -26.7, 3, 1, 1.4, wool(0x9c6c84));
  m.box(-11.9, 21, -23.25, 3, 1, 0.5, wool(0x9c6c84));
  // Its edge is hemmed, and a lamp stands under it, on what one lands on: that is the way out, and it goes down.
  tube(m, [[-13.4, 21.97, -23.5], [-13.4, 21.97, -26], [-10.4, 21.97, -26], [-10.4, 21.97, -23.5], [-13.4, 21.97, -23.5]], () => 0.12, deco({ tex: 'twist', tint: blend(ROSE, 0xffffff, 0.35), uv: 0.8, glow: 0.9 }), { n: 6, mitre: true, caps: false });
  stitching(m, () => 22.03, [[-9.7, 22, -27.2], [-9.9, 22, -26.7], [-11.9, 22, -26.7]], { side: 0, tint: ROSE, every: 1.5, glow: 0.7, hole: 0x2c1a34 });
  // The braid goes round the break and turns down with the lip.
  for (const x of [-10.1, -13.7]) {
    const side = x > -12 ? -1 : 1;
    for (const z of [-23.88, -24.5, -25.12, -25.72]) {
      tube(m, [[x - 0.23 * side, 21.96, z], [x, 22.08, z], [x + 0.34 * side, 22.13, z + 0.12],
        [x + 0.36 * side, 21.58, z + 0.18], [x, 21.22, z + 0.18]], 0.074,
        deco({ tex: 'twist', tint: 0xffbc5b, glow: 0.73 }), { n: 6 });
    }
  }
  stitching(m, () => 22.018, [[-6, 22, -23.56], [-7.3, 22, -23.48], [-9.3, 22, -23.54], [-10.22, 22, -24.22]],
    { side: 0, tint: 0xffb34f, wide: 0.19, every: 1.32, glow: 0.8, hole: PLUM });
  m.lamp(-11.9, 19.6, -24.75, 0xffc090, 9, 2);
  r.mark('plate', -11.9, 22, -24.75);
  k.lanternPost(m, r, -14.6, 21, -23.5, { kind: 'hang', drop: 1.7, reach: 12, power: 3 });
  k.lanternPost(m, r, -11.9, 31.2, -25.6, { kind: 'hang', drop: 6.6, reach: 9, power: 3.4 });
  m.box(-10.9, 31.2, -25.2, 13, 0.7, 4.4, wool(0x6c4668));
  // Leaded lights turning the corner, one of them open: that is the way in for whoever comes down from the folds. The rest is solid for the climb.
  const [W, E, SILL] = [-13.7, -9.9, 27.2],
    light = (a: P, b: P, bays: number, rows: number, shut = true, posts = true) => {
      const at = (i: number, j: number): P => [mix(a[0], b[0], i / bays), mix(a[1], b[1], j / rows), mix(a[2], b[2], i / bays)];
      if (shut) m.quad(a, at(bays, 0), b, at(0, rows), { unseen: true, solid: 'glass' });
      r.mark('glass-sill', ...a);
      r.mark('glass-head', ...b);
      for (let i = 0; i <= bays; i++) if (posts || i % bays) m.bar(at(i, 0), at(i, rows), 0.07, lead, 6);
      for (let j = 0; j <= rows; j++) m.bar(at(0, j), at(bays, j), j === 0 || j === rows ? 0.1 : 0.05, lead, 5);
      for (let i = 0; i < bays; i++) for (let j = 0; j < rows; j++) {
        const diamond = [at(i, j + 0.5), at(i + 0.5, j + 1), at(i + 1, j + 0.5), at(i + 0.5, j)];
        for (let n = 0; n < 4; n++) m.bar(diamond[n], diamond[(n + 1) % 4], 0.034, lead, 4);
      }
    };
  light([-17.4, 22, -22.96], [W, 31.2, -22.96], 2, 4);
  light([W, 22, -22.96], [E, SILL, -22.96], 2, 2, true, false); // between the posts of the two beside it
  light([E, 22, -22.96], [-4.4, 31.2, -22.96], 3, 4);
  light([-4.36, 22, -22.96], [-4.36, 31.2, -27.4], 2, 4);
  // The casement, folded back on its hinges, and the sill one comes in over.
  light([E + 0.05, SILL + 0.05, -22.78], [E + 3.3, 31.1, -21.33], 2, 2, false);
  m.bar([W, SILL, -22.96], [E, SILL, -22.96], 0.13, { ...lead, solid: 'glass', glow: 0.25 }, 6);
  // A lamp in it: one sees that it is open, and what lies under it.
  k.lanternPost(m, r, -13, 31.2, -24.6, { kind: 'hang', drop: 1.2, reach: 11, power: 3 });
  // It hangs over in swags along the front, and that is what one sees of it from the floor.
  for (let i = 0; i < 6; i++) {
    const x = -16.4 + i * 2.2;
    skin(m, (u, v) => [x + u * 1.1, 21.9 - v * (0.5 + 1.1 * (1 - u * u)), -22.9 + 0.22 * Math.sin(v * 9) * (1 - u * u)], steps(-1, 1, 0.34), steps(0, 1, 0.25), { tex: WOOL, solid: false, cell: 99 }, { flip: true, feel: 0.03, uv: (u, v) => [u / 2, v / 2], tint: (_u, v) => shade(ROSE, 0.8 + 0.3 * Math.cos(v * 9)), glow: () => 0.2 });
  }
  k.lanternPost(m, r, -6.2, 22, -24.4, { kind: 'post', h: 2.8 });
  // Wax has run down this corner for as long as there have been candles. It shines, and nothing holds on it.
  const wax: Coat = { tint: 0xd79d83, solid: 'glass', cell: 2.4 };
  m.lathe(-16.2, 14, -26.2, [[0, 1.75], [1.4, 1.6], [4, 1.5], [7.1, 1.4]], 16, wax, false);
  m.lathe(-16.2, 12.3, -26.2, [[0, 0.05], [0.23, 0.6], [0.9, 1.45], [1.7, 1.75]], 16, wax, false);
  for (const [a, h] of [[-0.45, 2.1], [0.34, 3.4], [0.84, 1.6], [1.28, 2.6]]) {
    const down = (y: number, radius: number): P => [-16.2 + Math.cos(a) * radius, y, -26.2 + Math.sin(a) * radius];
    tube(m, [down(16, 1.41), down(14, 1.62), down(14 - h, 1.55), down(13.76 - h, 1.55), down(13.55 - h, 1.55)], (t) => 0.04 + 0.2 * (1 - t) + 0.11 * Math.sin(t * Math.PI * 2) ** 2, deco({ tint: 0xf8c59c, glow: 0.16 }), { n: 8, smooth: true });
  }
  // The gallery still has its wedding ribbon. The fold at the end is the only one with a spine of pale piping.
  tube(m, [[-13.37, 13.88, 19.95], [-13.37, 13.88, 6.6], [-13.37, 13.88, 5.4], [-13.37, 13.88, -17.64]], 0.104, deco({ tex: 'twist', tint: 0xe8a69c, glow: 0.24 }), { n: 6 });
  // A place to come down from: up between two folds at the end of the lower gallery, to the top of the nearer.
  for (const [x, y, h, t] of [[-15.4, 14, 14.2, 1], [-11.8, 0.03, 28.4, 1.6]] as const) {
    m.box(x, y, -19.4, t, h, 3.6, { ...wool(0xa87890), cell: 4 }, 'b', wool(0xd8a8b0));
    const rib = deco({ tex: 'twist', uv: 0.85, tint: 0xffd6b4, glow: 0.3 });
    for (const q of [-1, 1]) {
      const x1 = x + q * t * 0.31;
      tube(m, [[x1, y, -17.58 + t * 0.39], [x1, y + h - 0.5, -17.58 + t * 0.39], [x1, y + h - 0.16, -17.6 + t * 0.24], [x1, y + h - 0.02, -17.51], [x1, y + h - 0.02, -21.2]], 0.062, rib, { n: 5 });
    }
    for (const z of [-17.58, -21.22]) tube(m, [[x, y, z], [x, y + h - 0.04, z]], t * 0.5, { ...wool(0x9c6c84), solid: false }, { n: 12 });
  }
  fell(m, [[-14.8, 14.03, -19.4], [-12.4, 14.03, -19.4]], 3.4, { thick: 0.6, ...coat });
  chimney(m, [-14.9, 14, -19], [-12.6, 14, -19], 14);
  // Over the open casement the brighter light reaches both faces.
  m.lamp(-13.75, 25, -18.9, 0xffdead, 15, 2.8);
  k.lanternPost(m, r, -11.8, 28.4, -18.4, { kind: 'post', h: 2.2, cold: true });
}

export const hall: Shape = (m, r) => {
  outdoors(r);
  const s = swell(r),
    way = track([[8.3, 0, -28.4], [8.3, 0, -20], [2, 0, -8], [1, 0, 10], [8, 0, 12.3], [18.4, 0, 12.3]], 3.4),
    ground = once(draped([way], (x, z) => Math.max(0, s(x, z, 9)) * 0.7 * smooth(13, 17, Math.max(Math.abs(x), Math.abs(z) * 0.62)), 2)),
    // From the door to the evening.
    late = (z: number) => smooth(-24, 25, z);
  land(m, r, ground, {
    step: 1.9,
    uv: 3.6,
    dry: true,
    coat: () => ({ tex: 'heather', solid: 'cloth', foot: 0 }),
    detail: (x, z) => z < -20 || way.at(x, z).off < 4.5 ? 2 : 1,
    soft: (x, z) => {
      const along = smooth(-20.6, -23.8, z) * smooth(-28, -25, z) * smooth(-16, -10, x) * smooth(8, 4, x),
        on = Math.max(smooth(2.4, 1, way.at(x, z).off), along),
        pool = smooth(6, 1, Math.hypot(x - 6, z + 19)),
        lit = smooth(20, 3, Math.hypot(x - 1, z - 22));
      return { tint: blend(blend(blend(0x5a4070, 0xa87c98, late(z)), 0xf0b4ae, on * 0.76), GLOW, lit * 0.6 + pool * 0.83), glow: 0.025 + 0.15 * on + 0.2 * lit + 0.34 * pool };
    },
  });
  r.floor({ tex: 'plain', tint: 0x3c2844, solid: 'cloth', cell: 28 }, { y: -0.1 });
  stitching(m, laid(r, ground, { step: 1.9 }), way.pts.filter((p) => p[2] > -25 && p[0] < 15.6), { side: 1.5, tint: ROSE, wide: 0.26, every: 2.4, glow: 0.2, hole: 0x2c1a34 });

  /* The sides, plum at the door and rose at the other end. */
  const back: Coat = { tex: 'plain', tint: 0x20122a, solid: 'cloth', cell: 14 },
    side = (z: number, y: number) => blend(blend(PLUM, 0xb07ca0, late(z)), 0x806494, smooth(12, 30, y) * 0.8);
  for (const e of ['e', 'w'] as const) {
    const z = (x: number) => (e === 'e' ? x : -x);
    drapes(m, r, e, { top: 31, over: ground, behind: back, tex: WOOL, uv: 3, deep: 0.8, swing: e === 'w' ? 0.1 : 0.5, every: 1.4, rows: 5, tint: (x, y) => side(z(x), y), glow: (x, y) => 0.03 + 0.2 * late(z(x)) * smooth(24, 2, y) + 0.08 * smooth(16, 30, y), nibbles: e === 'e' ? [[-10, 17, 0.4], [4, 20, 0.3], [5.4, 19, 0.2]] : [[3, 24, 0.36], [-14, 22, 0.3]] });
  }
  drapes(m, r, 'n', { top: 31, over: ground, behind: back, tex: WOOL, uv: 3, deep: 0.6, swing: 0.1, every: 1.4, rows: 5, tint: (_x, y) => side(-28, y), glow: (_x, y) => 0.03 + 0.08 * smooth(16, 30, y) });
  // The last cloth. Behind it there is nothing but the evening, and one sees that by him who stood next to her.
  const him = (x: number, y: number) => husband((x - GROOM.x) / 2.05, (y - GROOM.y) / 2.05) * 2.05,
    sky = (x: number, y: number) => Math.exp(-(((x + 1) / 9) ** 2) - ((y - 6.5) / 8) ** 2);
  m.quad([18, 0, 27.72], [-18, 0, 27.72], [-18, 31, 27.72], [18, 31, 27.72], { tex: 'plain', solid: 'cloth', cell: 99 }, undefined, { tint: [0xffc890, 0xffc890, 0xd890a0, 0xd890a0], glow: [1.5, 1.5, 0.8, 0.8] });
  drapes(m, r, 's', {
    top: 30,
    over: ground,
    tex: WOOL,
    uv: 4,
    deep: 0.12,
    swing: 0.04,
    every: 0.62,
    rows: 0.62,
    // (Seen from inside the west is on the right.) His feet are behind the table; nobody gets out by him.
    keep: (x, y) => (y < 1.4 ? 9 : Math.min(him(x, y), y > 14 ? outside([{ u: 9, v: 19, r: 1 }, { u: -10, v: 22, r: 1.3 }], x, y) : 9)),
    tint: (x, y) => blend(blend(0xa87498, 0x74588c, smooth(10, 26, y)), GLOW, sky(x, y) * 1.1 + 0.6 * smooth(1.6, 0, him(x, y))),
    glow: (x, y) => 0.1 + 0.55 * sky(x, y) + 0.4 * smooth(1.2, 0, him(x, y)),
  });
  m.at(BRIDE.x, BRIDE.y, BRIDE.z, Math.PI, () => bride(m));

  // A scattering of the bride's rosettes blows through the last gap
  // and across the turn for the door. Follow them back to their source.
  const carpet = laid(r, ground, { step: 1.9 }),
    train = spline([[12.1, 0, 7.9], [9.2, 0, 10.8], [4.1, 0, 11.85], [1, 0, 14.3],
      [-0.3, 0, 18], [-2.8, 0, 20.3], [-2.6, 0, 25.7]], 31);
  train.forEach(([u, , v], i) => {
    const x = u + 0.67 * Math.sin(i * 13.8), z = v + 0.57 * Math.sin(i * 3.6),
      y = carpet(x, z), whole = i % 3 === 1, size = whole ? 0.54 : 0.29;
    for (let j = 0; j < (whole ? 5 : 1); j++) {
      const a = tau * j / 5 + i * 2.5;
      const petal = (t: number, w: number): P => [x + size * (t * Math.cos(a) - w * Math.sin(a)),
        y + 0.045 + 0.102 * t, z + size * (t * Math.sin(a) + w * Math.cos(a))];
      tube(m, [petal(0, 0), petal(0.62, 0.33), petal(1, 0.07), petal(0.73, -0.34), petal(0, 0)], 0.059,
        deco({ tex: 'twist', tint: whole ? 0xffdcab : 0xff8783, glow: 0.86 }), { n: 5, caps: false });
    }
    if (whole) m.lathe(x, y, z, [[0, 0.13], [0.09, 0.104], [0.115, 0.032]], 6, deco({ tint: 0xffca6d, glow: 0.62 }));
  });
  m.lamp(7.3, 2.5, 11.6, 0xffc378, 9, 2.6);
  m.lamp(0.3, 3.6, 17.8, 0xffc486, 12, 3.5);

  /* The hangings. */
  for (const [n, [z, x0, x1, who]] of ([[-14, -10, 9, [2, 1, 0]], [-8.5, -6, 14, [0, 3, 1]], [-3, -11, 8, [1, 4, 0]], [3, -5, 14, [2, 0, 1]], [9, -12, 6, [0, 1, 4]], [15.5, -8, 13, [3, 0, 2]]] as const).entries()) {
    const wide = (x1 - x0) / who.length,
      // Whoever stands nearest the way stands on it.
      wx = way.pts.reduce((b, p) => (Math.abs(p[2] - z) < Math.abs(b[2] - z) ? p : b))[0],
      at = who.map((_, i) => x0 + (i + 0.5) * wide),
      near = at.reduce((b, x, i) => (Math.abs(x - wx) < Math.abs(at[b] - wx) ? i : b), 0);
    if (n < 5) at[near] = wx;
    const t = (z - EYE[2]) / (BRIDE.z - EYE[2]),
      cx = mix(EYE[0], 0.8, t),
      cy = mix(EYE[1] + 0.6, 7.8, t),
      hole: Hole[] = [n < 5 ? { u: cx, v: cy, r: 0.5 + 3.9 * t } : { u: 0.2, v: 7, r: 5.8 }],
      top = 12.4 + n * 0.5,
      dye = late(z),
      // At the top table the last scraps have gone right to the ground.
      keep = (u: number, v: number) => Math.min(...who.map((q, i) => people[q]((i % 2 ? at[i] - u : u - at[i]) / (i === near ? 1.22 : 1), v)), outside(hole, u, v), n === 5 ? Math.max(Math.abs(u - 0.2) - 3.7, v - 6) : 9, top - 0.3 + 0.7 * Math.abs(Math.sin(((u - x0) / (x1 - x0)) * Math.PI * 5)) - v),
      wave = (u: number, v: number): P => [u, v, z + (0.3 * Math.sin(u * 0.9 + n) + 0.12 * Math.sin(u * 2.3)) * smooth(0, 5, v) * 0.8 + 0.1 * Math.sin(u * 1.4)],
      near1 = (u: number, v: number) => smooth(0.86, 0, keep(u, v));
    eaten(m, steps(x0, x1, 0.5), [...steps(-0.1, 6.4, 0.46), ...steps(6.4, top + 0.4, 1).slice(1)], wave, keep, () => ({ tex: 'heather', solid: 'cloth', cell: 99, double: true }), (u, v) => [u / 3.6, v / 3.6], {
      // Darker the nearer to the door, so that each stands out against the next; and thin where it has been eaten.
      tint: (u, v) => blend(blend(blend(0x312244, 0xb87c9c, dye), 0x30204a, 0.5 * smooth(1.5, 0, v) + 0.25 * (0.5 + 0.5 * Math.sin(u * 0.9 + n))), 0xffdcc0, near1(u, v) * (0.53 + 0.34 * dye)),
      glow: (u, v) => 0.04 + 0.22 * dye + near1(u, v) * (0.26 + 0.29 * dye),
    });
    m.bar([x0 - 0.9, top + 0.3, z], [x1 + 0.9, top + 0.3, z], 0.14, deco({ tex: 'iron', tint: 0xa88890 }), 7);
    // A folded binding runs over the rod. Five tucks carry the weight of the hanging.
    for (let i = 0; i < 5; i++) {
      const x = mix(x0, x1, (i + 0.5) / 5), [,, base] = wave(x, top - 0.1);
      const binding = deco({ tex: 'twist', tint: 0xd79a94, uv: 0.85, glow: 0.16, double: true });
      const loop: [number, number][] = [[-0.28, base], [0.24, z + 0.18], [0.42, z + 0.15], [0.5, z], [0.42, z - 0.15], [0.24, z - 0.18], [-0.19, base - 0.03]];
      for (let j = 1; j < loop.length; j++) {
        const at = (k: number, side: number): P => [x + 0.17 * side, top + loop[k][0], loop[k][1]];
        m.quad(at(j - 1, -1), at(j - 1, 1), at(j, 1), at(j, -1), binding);
      }
    }
    // Each hangs from two posts of itself, gathered.
    for (const x of [x0 - 0.6, x1 + 0.6]) if (Math.abs(x) < 16) gather(m, x, -0.2, z, 13.4 + n * 0.5, 0.62, { crown: 1, foot: 2, tex: WOOL, uv: 3, lobes: 5, tint: (h) => blend(blend(0x3e2a58, 0xa87090, dye), 0x806090, h), glow: () => 0.03 + 0.14 * dye });
  }
  // The great pole goes through here at the height of a guest, and for once somebody had a use for it.
  strand(m, r, [14.6, 6, -1], [-12.6, 6, -1], 9, [0xffd8b0, 0xf8b0a0, 0xffe8d0]);
  for (const [x, y] of [[14.6, 30.2], [-12.6, 14.2]]) {
    m.bar([x, 6, -1], [x > 0 ? x : -14.1, y, -1], 0.056, deco({ tex: 'twist', tint: 0xc3968e }), 5);
    m.bar([x, 6, -1], [x > 0 ? 17.4 : -17.4, 6.8, -1], 0.06, deco({ tex: 'twist', tint: 0xc3968e }), 5);
  }

  /* Overhead. */
  const rents: Hole[] = [{ u: 6, v: -19, r: 1.6 }, { u: -6, v: -6, r: 1.8 }, { u: 9, v: 4, r: 1.5 }, { u: -8, v: 14, r: 1.7 }],
    // (Room to stand and to jump on the top of the fold in the corner.)
    roof = (x: number, z: number) => mix(30.2 - 1.4 * Math.abs(Math.sin(x * 0.25 + 0.3)) + 0.5 * Math.sin(z * 0.3), 31.15, smooth(-1, -5, x) * smooth(-10, -15, z));
  r.ceiling({ tex: 'plain', tint: 0xf0c8c0, glow: 1.1, solid: false, cell: 99 }, { y: 31.4 });
  eaten(m, steps(-17.7, 17.7, 2.5), steps(-27.7, 27.7, 2.7), (x, z) => [x, roof(x, z), z], (x, z) => outside(rents, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: (_x, z) => blend(0x54406c, 0xb87c90, late(z)), glow: (_x, z) => 0.06 + 0.14 * late(z) });
  for (const h of [rents[0], rents[1], rents[3]]) r.mark('fall', h.u, ground(h.u, h.v), h.v);
  m.lamp(6, 80, -19, 0xe0c8e8, 150, 3.4);
  // And the evening itself, from where he stood.
  m.lamp(3.6, 7, 22.6, 0xffcca0, 34, 3);
  m.lamp(-1, 9, 6, 0xffb8a8, 22, 1.2);
  m.lamp(5.4, 6, -17, 0xf0c0b8, 18, 2.3);
  k.lanternPost(m, r, -5.1, 21, -24, { kind: 'hang', drop: 17.8, reach: 13, power: 3.4 });
  r.halo(3.1, 8, 26.8, 0xffc890, 15, 0.6, 0.05);
  r.mist(0, 0, 4, 32, 7, 44, 0xe8b0b0, 0.006);

  galleries(m, r);
  landing(m, r, laid(r, ground, { step: 1.9 }));

  /* The top table: four places, and two chairs at one of them. A chair by the door. Small chairs at the far end. */
  const chair = chairs(m),
    linen: Coat = { tex: WOOL, tint: 0xfff4ea, solid: 'cloth', cell: 99, uv: 3, glow: 0.12 };
  m.box(0, 0.02, 23, 8.4, 0.98, 1.6, linen);
  skin(m, (u, v) => { const q = u * 4.4; return [q, 1.02 - v * (0.86 + 0.1 * Math.sin(q * 2.6)), 22.1 - 0.1 * Math.sin(q * 5) * v]; }, steps(-1, 1, 1 / 22), [0, 0.5, 1], { ...linen, solid: false }, { flip: true, feel: 0.02, uv: (u, v) => [u * 1.6, v / 3], tint: (u, v) => shade(0xfff4ea, 0.92 + 0.12 * Math.sin(u * 22) * v), glow: () => 0.16 });
  for (const [i, x] of [-3, -1, 1, 3].entries()) {
    m.lathe(x, 1, 22.8, [[0, 0.3], [0.04, 0.42], [0.06, 0.36], [0.03, 0.1]], 14, { tint: 0xf4f2ec, solid: false, cell: 99, glow: 0.1 });
    if (i === 2) chair(x - 0.42, 24.3, Math.PI), chair(x + 0.42, 24.3, Math.PI);
    else chair(x, 24.3, Math.PI);
  }
  for (const x of [-2, 0, 2]) {
    m.lathe(x, 1, 23.2, [[0, 0.16], [0.06, 0.17], [0.1, 0.07], [0.95 - Math.abs(x) * 0.12, 0.06]], 7, deco({ tint: 0xfff0dc, glow: 0.4 }));
    m.lathe(x, 1.96 - Math.abs(x) * 0.12, 23.2, [[0, 0.02], [0.1, 0.07], [0.3, 0.01]], 6, deco({ tint: 0xffe0a0, glow: 1.3 }));
    r.halo(x, 2.1, 23.2, 0xffc080, 1.4, 0.5, 0.6);
  }
  chair(5.4, -26, 0.5);
  for (let i = 0; i < 5; i++) chair(9.6 + i * 1.1, 23.6 + (i % 2) * 0.4, Math.PI + 0.2, 0.55);
  post(m, r, 5.6, 0, -25, { h: 3 });
  post(m, r, 13.2, ground(13.2, 9.4), 9.4, { h: 3, power: 3.2 });
  post(m, r, 5, ground(5, 13.8), 13.8, { h: 2.5, power: 3.4, reach: 12 });
  scorched(m, 14.2, 15.2, laid(r, ground, { step: 1.9 }), 0.5);
  r.mark('table', 0, 0.02, 23);
  r.mark('mo-page-hall', -4, 0.05, 20.6);
  r.mark('den', -11, ground(-11, 22), 22);
  for (const [x, z] of [[11, -20], [-10, -20], [12, 5]]) r.mark('case', x, ground(x, z), z);
};
