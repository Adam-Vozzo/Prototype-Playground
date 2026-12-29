/** Under the First Field: the warm store where Wray lives. */
import type { Shape } from '../../types';
import { boards, c, chance, columns, flight, gallery, girder, k, old, portal, skirt, smooth, tau, tube, turned, wall, warmth, type Coat, type Kit, type Mason, type P } from './mill';
import { bench, boots, clock, mitts, skep } from './dress';

/* ---------- The Teasel ---------- */
/** The head of a teasel as tall as a house, brought in off the top floor on a cart and stood on its cut end. She has had the middle out of it. */
const HUT = { x: 3.4, z: -5.4, ways: [[-0.34, 0.37, 3.5], [2.42, 0.35, 5.3]] } as const;
/** How far out it goes at that height. */
const belly = (y: number) => 5.15 * Math.sqrt(Math.max(0, 1 - ((y - 3.4) / 6.1) ** 2)) * (1 - 0.1 * smooth(5, 9, y));
function teasel(m: Mason, r: Kit) {
  const rnd = chance(m, 4, 0, 4),
    n = 22,
    rows = [0, 1.05, 2.1, 3.2, 4.3, 5.3, 6.3, 7.2, 8, 8.7, 9.2],
    at = (a: number, y: number, out = 0): P => [HUT.x + Math.sin(a) * (belly(y) + out), y, HUT.z + Math.cos(a) * (belly(y) + out)],
    open = (a: number, y: number) => HUT.ways.some(([to, half, high]) => Math.abs(Math.atan2(Math.sin(a - to), Math.cos(a - to))) < half && y < high),
    // Blankets, sewn in from the inside. The stove shows through them, and through every gap between the scales.
    wool = [0xffc070, 0xffae58, 0xffd290, 0xf0903e, 0xffc070, 0xd85a30, 0xffc880],
    husk: Coat = { ...old, tint: 0xa8806a, solid: false, cell: 99, foot: 0 };
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, y0, y1] = [(i / n) * tau, ((i + 1) / n) * tau, rows[j - 1], rows[j]];
      if (open((a + b) / 2, (y0 + y1) / 2)) continue;
      // Brightest behind the stove.
      const lit = (y: number, q: number) => 0.92 - 0.3 * smooth(4, 9, y) - 0.2 * smooth(3, 8.5, Math.hypot(at(q, y)[0] - 4.9, at(q, y)[2] + 8.1)),
        u = (t: number) => t * belly(3.4);
      m.quad(at(a, y0), at(b, y0), at(b, y1), at(a, y1), { tex: 'cloth', tint: wool[Math.floor(rnd() * 7)], solid: 'cloth', double: true, cell: 99 }, [[u(a), y0], [u(b), y0], [u(b), y1], [u(a), y1]], { glow: [lit(y0, a), lit(y0, b), lit(y1, b), lit(y1, a)] });
    }
  // The scales: each a thorn as long as an arm, on a foot like a kite, one row in the gaps of the next.
  for (let j = 0; j < 17; j++) {
    const y = 0.45 + j * 0.52,
      many = Math.max(6, Math.round((belly(y) * tau) / 1.12)),
      s = y > 7.4 ? 0.8 : 1;
    for (let i = 0; i < many; i++) {
      const a = ((i + (j % 2) / 2) / many) * tau,
        w = (0.47 * s) / Math.max(0.8, belly(y));
      if (open(a, y - 0.35)) continue;
      const [lo, l, h, e] = [at(a, Math.max(0.02, y - 0.5 * s), 0.05), at(a - w, y, 0.05), at(a, Math.min(9.2, y + 0.5 * s), 0.05), at(a + w, y, 0.05)],
        tip = at(a, y, 0.62 + rnd() * 0.25);
      tip[1] += 0.55;
      // Over the door the dry scales have curled back in the heat.
      const warm = Math.max(0, Math.cos(a + 0.46)) ** 3 * (1 - smooth(4, 8.5, y));
      for (const v of [l, e]) {
        v[0] += (lo[0] - v[0]) * 0.32 * warm;
        v[2] += (lo[2] - v[2]) * 0.32 * warm;
      }
      tip[1] += warm * 0.24;
      const tint = [0xa8806a, 0xbc9478, 0x94705c][Math.floor(rnd() * 3)];
      for (const [p, q] of [[lo, e], [e, h], [h, l], [l, lo]] as const) m.tri(p, q, tip, { ...husk, tint });
    }
  }
  // The high hoop at the back frames the wool wicket from the hearth.
  for (const [to, half, high] of HUT.ways) tube(m, Array.from({ length: 11 }, (_, i): P => {
    const t = i / 10,
      a = to + half * 1.04 * -Math.cos(t * Math.PI);
    return at(a, Math.max(0, (high + 0.12) * Math.sin(t * Math.PI) ** 0.42), 0.1);
  }), 0.17, { ...husk, tint: 0x8a6a50, uv: 1.5 }, { n: 6 });
  // Two bright bindings on the stitched inner edge of each opening.
  for (const [to, half, high] of HUT.ways) {
    const rim = (a: number, u: number) => at(to - half * Math.cos(a), (high + 0.08) * Math.sin(a) ** 0.42, u);
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 32, b = (i + 1) * Math.PI / 32;
      m.quad(rim(a, -0.1), rim(b, -0.1), rim(b, 0.42), rim(a, 0.42), { tex: 'wool', tint: 0x993526, double: true, solid: false, glow: 0.21 });
      m.bar(rim(a + 0.02, 0.42), rim(b - 0.02, 0.43), 0.041, { tex: 'twist', tint: 0xffc45a, glow: 0.73, solid: false }, 5);
    }
  }
  m.lamp(0.44, 4.9, 1.08, 0xffaf58, 9.4, 4.7);
  // The long ones, from under it, that kept the cattle off.
  for (const a of [-2.3, -1.45, 0.45, 1.2, 3.1]) {
    const b = belly(0.6);
    tube(m, c.spline([[0, 0.3], [1.3, 0.35], [2.4, 1.3], [2.7, 3], [2.4, 4.6]].map(([q, y]): P => [HUT.x + Math.sin(a) * (b + q), y, HUT.z + Math.cos(a) * (b + q)]), 9), (t) => 0.2 * (1 - t * 0.9), { ...husk, tint: 0x80604a, uv: 1.5, solid: 'wood' }, { n: 5 });
  }
  // It has the girder on its head, where a column used to be.
  m.box(4, 8.9, -4.2, 0.9, 1.25, 0.9, { ...old, tint: 0x6a5648 }, 'b');
  // A rug: rings of whatever there was.
  for (const [q, tint, y] of [[2.9, 0x8a3c34, 0.02], [2.35, 0xd8a25a, 0.032], [1.7, 0x4c5a7c, 0.044], [0.95, 0xb4503c, 0.056]] as const) m.poly(Array.from({ length: 16 }, (_, i): P => [HUT.x - 0.4 + Math.sin((i / 16) * tau) * q, y, HUT.z + 1 + Math.cos((i / 16) * tau) * q]), { tex: 'wool', tint, solid: false, cell: 99 });
  m.lamp(HUT.x, 3.4, HUT.z, 0xffb060, 9, 2.6);
  // What it throws out: through both doors, on to the boards.
  for (const [to, , high] of HUT.ways) {
    m.lamp(HUT.x + Math.sin(to) * 7, 1.8, HUT.z + Math.cos(to) * 7, 0xffa858, high * 2.6, 1.9);
    r.halo(HUT.x + Math.sin(to) * 4.6, 1.8, HUT.z + Math.cos(to) * 4.6, 0xffa858, 3.4, 0.22);
  }
  m.lamp(HUT.x - 7.4, 4.6, HUT.z + 2.4, 0xff9a50, 11, 1.8);
  m.lamp(HUT.x, 8, HUT.z + 8, 0xffa858, 13, 1.7);
  m.lamp(HUT.x + 6.6, 3.4, HUT.z + 1, 0xffa858, 9, 1.6);
}

/** Her count stays above the bench where wet wool can't reach it. Five locks
 * above the pin cushion. The last loop is still waiting for the sixth. */
function count(m: Mason, r: Kit) {
  const yaw = 0.36,
    at = (x: number, y: number, out: number): P => [
      HUT.x + x * Math.cos(yaw) - (4.55 - out) * Math.sin(yaw), y,
      HUT.z - x * Math.sin(yaw) - (4.55 - out) * Math.cos(yaw),
    ],
    felt: Coat = { tex: 'wool', tint: 0x40879c, glow: 0.37, solid: 'cloth', cell: 2 },
    cord: Coat = { tex: 'twist', tint: 0xf7ca79, glow: 0.55, solid: false, cell: 1 },
    ash: Coat = { ...old, tint: 0x684335, solid: false };
  m.at(...at(0, 0, 0), yaw, () => {
    for (const s of [-1, 1]) {
      m.bar([s * 1.31, 4.58, -0.48], [s * 1.31, 4.58, 0.19], 0.07, ash, 7);
      m.bar([s * 1.31, 4.58, 0.1], [s * 1.31, 4.78, 0.16], 0.06, ash, 7);
    }
    m.bar([-1.5, 4.72, 0], [1.5, 4.72, 0], 0.09, ash, 8);
    m.box(0, 0.86, 0, 2.36, 3.86, 0.18, felt);
    m.bar([-1.2, 0.86, 0], [1.2, 0.86, 0], 0.12, { ...felt, solid: false }, 8);
    for (const s of [-1, 1]) {
      m.box(s * 1.07, 0.86, 0.1, 0.17, 3.86, 0.04, { ...felt, tint: 0xb84128, solid: false });
      for (let i = 0; i < 16; i++) m.bar([s * 1.07, 0.95 + i * 0.24, 0.12], [s * 1.07, 1.09 + i * 0.24, 0.12], 0.02, cord, 4);
    }
    // Wray finds her pin by touch. The whipping has outlasted the cloth.
    const eye = (a: number, q: number): P => [Math.sin(a) * q, 1.67 + Math.cos(a) * q, 0.11];
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      m.bar(eye(a, 0.07), eye(a + 0.1, 0.17), 0.025, cord, 5);
    }
    tube(m, c.spline([eye(2.5, 0.14), [0.21, 1.46, 0.18], [0.04, 1.29, 0.16], [0.12, 1.14, 0.14]], 8), 0.02, cord, { n: 5 });
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.33;
      tube(m, [[x - 0.08, 3.25, 0.08], [x, 3.1, 0.19], [x + 0.08, 3.25, 0.08]], 0.025, cord, { n: 5 });
      if (i === 5) continue;
      const wool: Coat = { ...felt, tint: [0xffe2a4, 0xead0ab, 0xb47b57, 0xffead7, 0xd79974][i], solid: false };
      const h = 0.35 + (i % 3) * 0.06;
      turned(m, x, 3.16 - h, 0.21, [[0, 0.02], [0.08, 0.1], [0.2, 0.13], [h - 0.05, 0.055], [h, 0.02]], 7, wool);
    }
  });
  bench(m, at(-1.25, 0, 0.78), at(1.25, 0, 0.78));
  r.mark('page', ...at(0, 3.51, 0.56));
  // The drying line is pegged to the crown of the hoop, above the sight of the wicket.
  const crown: P = [6.59, 5.42, -9.02];
  m.bar(crown, [6.34, 5.42, -8.79], 0.06, ash, 6);
  const peg = at(1.4, 4.72, 0);
  mitts(m, peg, [6.38, 5.42, -8.83], 3);
  r.mark('count-mitt', ...peg);
  m.lamp(2.08, 4.3, -8.35, 0xffc46f, 5.6, 2.8);
}

/** A sack turned over the loading shelf. The hatch and the boots fit under the left end. */
function wicket(m: Mason, r: Kit) {
  const ash: Coat = { ...old, tint: 0x734432 };
  const wool: Coat = { tex: 'wool', solid: 'cloth', tint: 0x40879c, glow: 0.36 };
  const cord: Coat = { tex: 'twist', tint: 0xf7ca79, glow: 0.58, solid: false };
  // The shelf stops at the face of the brick: run on into it, it is a ledge behind the wall with nothing over it.
  m.box(9.48, 4.24, -10.63, 3.74, 0.26, 1.54, ash);
  for (const x of [7.82, 10.92]) {
    m.box(x, 3.94, -10.605, 0.24, 0.31, 1.59, ash);
    m.bar([x, 3.5, -11.58], [x, 4, -10.06], 0.14, ash, 6);
  }
  // The same binding as the count inside. The turned end is the only soft face.
  m.box(10.42, 1.34, -9.72, 1.52, 3.14, 0.24, wool);
  m.box(10.42, 4.49, -10.36, 1.52, 0.035, 1.28, { ...wool, solid: false });
  m.bar([9.66, 4.38, -9.74], [11.18, 4.38, -9.74], 0.16, { ...wool, solid: false }, 9);
  for (const x of [9.77, 11.07]) {
    m.box(x, 1.24, -9.59, 0.13, 3.18, 0.04, { ...wool, tint: 0xb84128, solid: false });
    for (let i = 0; i < 13; i++) m.bar([x, 1.32 + i * 0.24, -9.55], [x, 1.45 + i * 0.24, -9.55], 0.023, cord, 5);
  }
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12;
    m.bar([10.34 + Math.sin(a) * 0.09, 3 + Math.cos(a) * 0.09, -9.58], [10.34 + Math.sin(a) * 0.23, 3 + Math.cos(a) * 0.23, -9.58], 0.034, cord, 6);
  }
  m.box(10.23, 0, -8.63, 1.98, 1.22, 2.4, ash);
  m.box(10.23, 1.22, -8.63, 2.04, 0.12, 2.46, boards);
  for (const x of [9.49, 10.97]) m.box(x, 0, -7.41, 0.15, 1.22, 0.1, { ...old, solid: false });
  // From the stove the wicket is above the door of the teasel. A lock caught on the box shows below it.
  // A return down the side of the box carries the whipping and its sample.
  m.box(9.72, 1.34, -10.03, 0.14, 3.14, 0.38, { ...wool, solid: false });
  m.bar([9.73, 2.14, -10.05], [9.27, 2.14, -10.05], 0.052, ash, 6);
  tube(m, [[9.37, 1.89, -10.08], [9.37, 2.17, -10.12], [9.37, 2.21, -9.99], [9.37, 1.9, -10.02]], 0.026, cord, { n: 5 });
  turned(m, 9.37, 1.38, -10.05, [[0, 0.05], [0.15, 0.17], [0.36, 0.18], [0.55, 0.09], [0.59, 0.04]], 8, { ...wool, tint: 0xffe2a4, solid: false });
  m.lamp(9.05, 2.9, -9.13, 0xffcb84, 5, 2.3);
  k.light(m, r, 10.98, 7.4, -11.23, { kind: 'wall', reach: 8, power: 2.5 });
}

/* ---------- Wray's Fold ---------- */
/** The drying cellar under the mixing floor. The Dyeworks' warmth comes up between its boards, which is why anybody would live here. */
const fold: Shape = (m, r) => {
  r.floor({ ...boards, tint: 0xa08c7c });
  skirt(m, r);
  r.walls({ ...wall, tint: 0xa08274, tex: 'brick' }, { reveal: old });
  r.ceiling({ ...old, tint: 0x6e6260 }, { y: 11.2 });
  c.joists(m, [-11.2, 11.2, -11.3], [11.2, 11.2, -11.3], 22.6, { ...old, tint: 0x6a5d58 }, { every: 2.4, h: 0.34 });
  for (const z of [-4, 4]) girder(m, [-11.4, 10.9, z], [11.4, 10.9, z], 0.8);
  columns(m, r, 0, 10.2, { r: 0.3, skip: (x, z) => x > 0 && z < 0 });
  // The loft you come in by, and down.
  gallery(m, [-11.35, 6, 9.1], [11.35, 6, 9.1], 4.6, { hold: 'post', rail: 'l', lint: false, open: [[2.1, 7.7], [20, 23]] });
  flight(m, [10.1, 0, -0.8], [10.1, 6, 6.85], 2.2, { rail: 'r' });
  // A low loading sill leaves a view of the warm house from the door.
  m.box(-6.45, 6, 6.91, 5.6, 0.17, 0.19, old, 'b');
  teasel(m, r);
  const cord: Coat = { tex: 'twist', tint: 0xf1bd6d, solid: false, glow: 0.27 };
  tube(m, [[4, 8.73, 4], [6, 8.02, 4], [8.05, 7.84, 4], [9.83, 7.97, 4], [11.4, 8.44, 4]], 0.034, cord, { n: 5 });
  r.mark('stair-mitt', 8.05, 7.84, 4);
  // Drying skins against the cold wall. The bands are the same wool as the pin cushion.
  for (let i = 0; i < 3; i++) {
    const z = 0.4 + i * 2.1, h = 5.54 - 0.51 * Math.sin(i * 3.84);
    m.bar([-11.09, 9.42, z - 1.06], [-11.09, 9.42, z + 1.06], 0.07, old, 8);
    for (const s of [-1, 1]) m.bar([-11.38, 9.47, z + s * 0.86], [-11.04, 9.47, z + s * 0.86], 0.061, old, 6);
    for (let j = 0; j < 10; j++) {
      const side = (t: number, y: number): P => [-11.07 + 0.14 * Math.sin(t * 13) + y * 0.2, 9.44 - y * (h + 0.16 * Math.cos(t * 5)), z + 1.86 * (t - 0.5)];
      for (const [u, v, tint] of [[0, 0.1, 0xd49250], [0.1, 0.84, [0x944a35, 0x645062, 0x367381][i]], [0.84, 0.88, 0xf4c376], [0.88, 1, 0xb34d29]]) {
        m.quad(side(j / 10, u), side((j + 1) / 10, u), side((j + 1) / 10, v), side(j / 10, v), { tex: 'wool', tint, glow: 0.16, solid: false, double: true });
      }
    }
  }
  k.stove(m, r, 4.9, 0, -8.1, { yaw: -0.4, pipe: 10, power: 2.4 });
  k.light(m, r, -3.4, 11, 8.6, { drop: 2.4, reach: 10, power: 1.8 });
  // The higher line, in the warm air above the stove. The two ends are pegged
  // to the brick and the girder post, just out beyond the loft rail.
  const peg: P = [-11.36, 8.8, 2.6], post: P = [-4, 9.2, 4];
  mitts(m, peg, post, 7);
  for (const p of [peg, post]) m.box(p[0], p[1] - 0.1, p[2], 0.42, 0.2, 0.45, { ...old, solid: false });
  k.light(m, r, -8.4, 10.18, 4.25, { drop: 2.6, reach: 13, power: 5.4, size: 1.4 });
  k.light(m, r, 11.38, 8.1, 7, { kind: 'wall', yaw: -Math.PI / 2, reach: 13, power: 4.8, size: 1.4 });
  portal(m, r, 'dr-2', { lamp: false });
  portal(m, r, 'dr-12', { lamp: false });
  portal(m, r, 'dr-eye', { lamp: false });
  wicket(m, r);
  // Everything she needs is within reach of the stove; everything the Fleeces need is on the floor.
  boots(m, [8.4, 0, -10.6], [9.6, 0, -10.6], 1);
  k.hooks(m, [11.3, 2.9, -7.24], [11.3, 2.9, -6.6], { each: 1.1, coats: 0.6 });
  // Where she combs them: by the wall between the two, and off the way from the loft to her door, which one runs with one's eyes on the light.
  k.hackle(m, -10.6, 0, -1.3, 2, 1.5, { yaw: Math.PI / 2, rows: 1, fluff: 4 });
  count(m, r);
  skep(m, 6.7, 0, -4.4, 0.4);
  skep(m, -10, 0, -4.6, 0.1);
  clock(m, -4, 4.4, -11.36, 0, 0.6);
  k.bale(m, -9.8, 0, 3.4, 2, 1.1, 1.4, { yaw: 1.5 });
  k.bale(m, -9.6, 1.1, 3.6, 1.8, 1, 1.3, { yaw: 1.6 });
  // One against its warm side, one by the bales.
  for (const [x, z, yaw] of [[-7, 1.4, 1.1], [-4.4, -6.8, 1.2]] as const) r.mark('fleece', x, 0, z, yaw);
  r.mark('person', 3.2, 0, -4.6, 0.4);
  r.mark('wray', 3.2, 0, -4.6, -0.3);
  warmth(m, 4.9, 0, -7, 7);
  r.mark('hatch', r.doors['dr-12'].at[0], 0.2, -11);
  r.mark('bed', -8.6, 0, -8.8, 0.9);
  for (const [x, z] of [[-4, 2], [3.4, 2.6], [-7, -2.8]] as const) r.mark('haunt', x, 0, z);
};

export default { fold };
