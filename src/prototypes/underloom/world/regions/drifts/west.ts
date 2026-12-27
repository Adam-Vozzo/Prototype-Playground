/** Under the First Field: the warm store where Wray lives. */
import type { Shape } from '../../types';
import { boards, c, chance, columns, flight, gallery, girder, k, old, portal, skirt, smooth, tau, tube, wall, warmth, type Coat, type Kit, type Mason, type P } from './mill';
import { bench, boots, clock, mitts, skep } from './dress';

/* ---------- The Teasel ---------- */
/** The head of a teasel as tall as a house, brought in off the top floor on a cart and stood on its cut end. She has had the middle out of it. */
const HUT = { x: 3.4, z: -5.4, ways: [[-0.34, 0.37, 3.5], [2.42, 0.29, 3]] } as const;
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
      const tint = [0xa8806a, 0xbc9478, 0x94705c][Math.floor(rnd() * 3)];
      for (const [p, q] of [[lo, e], [e, h], [h, l], [l, lo]] as const) m.tri(p, q, tip, { ...husk, tint });
    }
  }
  // Two ways in, each with a hoop round it.
  for (const [to, half, high] of HUT.ways) tube(m, Array.from({ length: 11 }, (_, i): P => {
    const t = i / 10,
      a = to + half * 1.04 * -Math.cos(t * Math.PI);
    return at(a, Math.max(0, (high + 0.12) * Math.sin(t * Math.PI) ** 0.42), 0.1);
  }), 0.17, { ...husk, tint: 0x8a6a50, uv: 1.5 }, { n: 6 });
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
  gallery(m, [-11.35, 6, 9.1], [11.35, 6, 9.1], 4.6, { hold: 'post', rail: 'l', lint: false, open: [[20, 23]] });
  flight(m, [10.1, 0, -0.8], [10.1, 6, 6.85], 2.2, { rail: 'r' });
  teasel(m, r);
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
  // Everything she needs is within reach of the stove; everything the Fleeces need is on the floor.
  bench(m, [0.1, 0, -7.2], [1.9, 0, -9]);
  boots(m, [8.4, 0, -10.6], [9.6, 0, -10.6], 1);
  k.hooks(m, [11.3, 2.9, -10.6], [11.3, 2.9, -6.6], { each: 1.1, coats: 0.6 });
  // Where she combs them: by the wall between the two, and off the way from the loft to her door, which one runs with one's eyes on the light.
  k.hackle(m, -10.6, 0, -1.3, 2, 1.5, { yaw: Math.PI / 2, rows: 1, fluff: 4 });
  mitts(m, [0.2, 3.7, -8.2], [6.9, 3.6, -7.4], 7);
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
  r.mark('page', -9.6, 6.82, 10.9);
  m.box(-9.6, 6, 10.9, 1.6, 0.8, 0.7, { ...old, tint: 0x8d7c70 }, 'b');
  for (const [x, z] of [[-4, 2], [3.4, 2.6], [-7, -2.8]] as const) r.mark('haunt', x, 0, z);
};

export default { fold };
