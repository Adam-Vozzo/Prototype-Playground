/**
 * The King Post: one tree, and everything in the mill hangs from it. It has split from top to bottom, there is light in the split, and somebody has laced it
 * up again like a boot, with red rope; the same rope goes round and round it, for whoever has to go up.
 *
 *   the tree     middle (2,-2), limbs to both sides, a round floor about its foot (y 0.2)
 *   the stair    round it from its north-east side, a turn every 14 to 16 m: landings at y 16 (the storm door), 26 (the loft's basket), 40 (the field)
 *   the storm door's gangway bends round towards it; the rope begins under one's hand
 *   west         the grating where the mill's warm air comes up, to a way at y 40
 *   south        the floor with the doors of the Walk, the Gutters and the Weathercock; the bed, and the stall
 */
import { b, beam, bears, c, copper, dark, deco, deck, duck, flight, iron, k, lead, porch, rod, shade, slab, timber, tube, turned, wall, type Coat, type Kit, type Mason, type P } from './roof';
import { arbor, round, sag, spline, way } from './turns';

const X = 2,
  Z = -2,
  Q = Math.PI / 180,
  RED = 0xd0402c,
  red: Coat = { tex: 'twist', tint: RED, solid: false, uv: 0.5, glow: 0.12 },
  bark: Coat = { ...timber, tint: 0xb88468, cell: 4 },
  heart: Coat = { ...dark, tint: 0xa06a54 },
  steps: Coat = { ...duck, tint: 0xd8b494 },
  /** Its thickness, by height. */
  ROWS: [number, number][] = [[-0.6, 4.3], [0.6, 3.75], [2, 3.4], [5, 3.15], [14, 2.95], [28, 2.75], [42, 2.55], [51, 2.4]],
  IN = 3.05,
  OUT = 5.6,
  /** Angle about the tree (degrees, 0 east, 90 north) and height: how the stair goes. */
  TURNS: [number, number][] = [[45, 0.2], [385, 16], [428, 16], [652, 26], [698, 26], [1012, 40], [1060, 40]];
const thick = (y: number) => {
    const i = Math.max(1, ROWS.findIndex((q) => q[0] >= y)),
      [[y0, r0], [y1, r1]] = [ROWS[i - 1], ROWS[i]];
    return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  },
  at = (deg: number, r: number, y: number): P => [X + Math.cos(deg * Q) * r, y, Z - Math.sin(deg * Q) * r];

/** Long seams under the iron. The facets turn a little as the tree grew.
 * One strip for the dark in each furrow, two more for its shoulders. */
function grain(m: Mason) {
  const flutes = 24, n = 24;
  const line = (i: number, j: number, side: number): P => {
    const y = 51 * j / n, a = i * 360 / flutes;
    const turn = 2.4 * Math.sin(0.37 * y + a * Q * 3) + 1.8 * Math.cos(0.9 * y + a * Q * 7);
    const rib = side === 0 ? -0.02 : side === 1 ? 0.075 : 0.1 + 0.055 * Math.cos(a * Q * 11 + y * 0.6);
    return at(a + turn + [0, 1.6, 9.2][side], thick(y) + rib, y);
  };
  for (let i = 0; i < flutes; i++) {
    for (let j = 0; j < n; j++) {
      if (j >= 8 && j < 21 && i >= 3 && i < 6) continue; // open seam for the lacing
      for (let k = 0; k < 3; k++) {
        const next = (q: number) => k === 2 ? line((i + 1) % flutes, q, 0) : line(i, q, k + 1);
        const tint = shade([0x51352c, 0xd19a71, 0x845142][k], 0.86 + 0.14 * Math.sin(i * 12.9 + j * 0.37) + 0.12 * Math.cos(i * 8.2));
        const u = i / 4, v = j / 2;
        m.quad(line(i, j, k), next(j), next(j + 1), line(i, j + 1, k), deco({ ...bark, tint, cell: 99 }),
          [[u, v], [u + 0.22, v], [u + 0.22, v + 0.5], [u, v + 0.5]]);
      }
    }
  }
  // The smith folded both edges over and drove the dogs in in pairs.
  for (const y of [5.5, 13, 22, 32.6, 43.2, 49]) {
    const r = thick(y) + 0.16;
    turned(m, X, y, Z, [[-0.15, r - 0.21], [-0.06, r + 0.12], [0.08, r + 0.12], [0.14, r + 0.04],
      [0.75, r + 0.04], [0.83, r + 0.1], [0.97, r + 0.1], [1.04, r - 0.21]], 28, deco({ ...iron, tint: 0x6d6766 }), { caps: false });
    for (let i = 0; i < 18; i++) {
      const a = i * 20 + y;
      m.bar(at(a, r - 0.07, y + 0.44), at(a, r + 0.12, y + 0.44), 0.126, deco({ ...copper, tint: 0xffb27a }), 7, 0.085);
      if (i % 4 === 0) beam(m, at(a, r + 0.05, y - 0.19), at(a, r + 0.05, y + 1.13), 0.27, 0.16, deco(iron));
    }
  }
}

function tree(m: Mason) {
  turned(m, X, 0, Z, ROWS, 16, bark, { caps: false });
  grain(m);
  turned(m, X, 51, Z, [[0, 3.6], [0.6, 3.6], [1, 2.8], [2, 2.4], [2.6, 0.4]], 10, { ...copper, tint: 0xa8c0b4 });
  // Roots, over the round floor and through it.
  for (const [a, l, w] of [[118, 8.6, 0.95], [168, 7.4, 0.8], [222, 9, 1], [262, 7, 0.7], [312, 8.8, 0.95], [352, 7.2, 0.8]]) {
    const bend = a + (a % 4 ? 9 : -8);
    tube(m, spline([at(a, 2.6, 3.4), at(a, 3.9, 1.7), at((a + bend) / 2, l * 0.66, 0.72), at(bend, l, 0.02)], 6), (t) => w * (1 - 0.72 * t), { ...bark, solid: 'wood' }, { n: 7 });
    // The lashings were paid out after the split. Their ends run through
    // the deck alongside the old woody roots, leaving the aisles between.
    for (const s of [-1, 1]) {
      const eye = at(bend + s * 3, l + 1.15, 0.34);
      const strand = spline([at(a + s * 4, 2.99, 5.9), at(a + s * 4, 3.53, 3.72),
        at(a + s * 5, 4.6, 2.35), at(bend + s * 3, l * 0.87, 1.18), eye], 12);
      tube(m, strand, 0.2, { ...red, solid: 'cloth', tint: s < 0 ? 0x982e20 : 0xdc6137 }, { n: 7 });
      turned(m, eye[0], 0.19, eye[2], [[0, 0.43], [0.13, 0.42], [0.25, 0.27]], 10, iron);
    }
  }
  // Its two limbs, down to the ends of the beam that all of it stands on.
  for (const s of [-1, 1]) {
    const foot = s > 0 ? 24.4 : -24.4;
    tube(m, spline([[foot, 0.6, Z], [foot * 0.8, 12, Z], [X + (foot - X) * 0.42, 28, Z], [X + s * 1.4, 48.6, Z]], 9), (t) => 1.15 - 0.3 * t, { ...bark, solid: 'wood' }, { n: 8 });
    m.box(foot, 0.16, Z, 2.8, 1.5, 3, { ...iron, cell: 3 });
    for (let i = 0; i < 4; i++) tube(m, circle(X + s * (2.2 + i * 0.32), 47.4 - i * 0.62, Z, 1.24, s), 0.13, red, { n: 5 });
  }
  lace(m);
}
/** A turn of rope round a limb. */
const circle = (x: number, y: number, z: number, r: number, s: number): P[] => Array.from({ length: 9 }, (_, i): P => [x + Math.cos((i / 8) * 2 * Math.PI) * r * 0.5, y + Math.cos((i / 8) * 2 * Math.PI) * r * 0.9 * s, z + Math.sin((i / 8) * 2 * Math.PI) * r]);
/** The split: on the side of the storm door, from over one's head to nearly the top. */
function lace(m: Mason) {
  const [y0, y1, mid] = [17.6, 44, 66],
    N = 16,
    y = (t: number) => y0 + (y1 - y0) * t,
    half = (t: number) => 15.5 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.03)) ** 0.7 + Math.sin(t * 23) * 1.4,
    lean = (t: number) => mid + Math.sin(t * 5) * 5,
    edge = (t: number, s: number, out: number) => at(lean(t) + s * half(t), thick(y(t)) + out, y(t));
  for (let i = 0; i < N; i++) {
    const [p, q] = [i / N, (i + 1) / N];
    for (const s of [-1, 1]) {
      // From its lip in to the heart, where the light is.
      const a = edge(p, s, 0.12),
        e = edge(q, s, 0.12),
        [f, g] = [at(lean(p), thick(y(p)) + 0.02, y(p)), at(lean(q), thick(y(q)) + 0.02, y(q))];
      m.quad(...((s < 0 ? [a, f, g, e] : [f, a, e, g]) as [P, P, P, P]), deco({ tint: 0xffb648, glow: 1 }), undefined, { tint: s < 0 ? [0xc8501c, 0xffe0a0, 0xffe0a0, 0xc8501c] : [0xffe0a0, 0xc8501c, 0xc8501c, 0xffe0a0] });
    }
  }
  for (const s of [-1, 1]) tube(m, Array.from({ length: N + 1 }, (_, i) => edge(i / N, s * 1.04, 0.1)), (t) => 0.13 + 0.12 * Math.sin(t * Math.PI), deco({ ...heart }), { n: 5 });
  const n = 13;
  for (let i = 0; i < n; i++) {
    const [p, q] = [(i + 0.6) / (n + 0.6), Math.min(0.985, (i + 1.35) / (n + 0.6))];
    for (const s of [-1, 1]) {
      const [a, e] = [edge(p, s * 1.3, 0.16), edge(q, -s * 1.3, 0.16)],
        over: P = at(lean((p + q) / 2), thick(y(p)) + 0.36 + s * 0.05, (a[1] + e[1]) / 2);
      tube(m, [a, over, e], 0.1, red, { n: 5 });
      m.bar(at(lean(p) + s * half(p) * 1.3, thick(y(p)) - 0.1, a[1]), at(lean(p) + s * half(p) * 1.3, thick(y(p)) + 0.3, a[1]), 0.15, deco(iron), 5);
    }
  }
  // The ends of it, not tied: it isn't finished.
  for (const s of [-1, 1]) tube(m, spline([edge(0.985, s * 1.2, 0.2), at(mid + s * 16, thick(43) + 0.7, 43.2), at(mid + s * 20, thick(40) + 0.5, 40.4)], 5), 0.09, red, { n: 4 });
  for (const h of [21, 27, 35]) {
    const p = at(mid, 5, h);
    m.lamp(p[0], p[1], p[2], 0xffa850, 9, 1.7);
  }
}
function stair(m: Mason) {
  const line: P[] = [];
  let u = 0;
  TURNS.slice(1).forEach(([a1, y1], i) => {
    const [a0, y0] = TURNS[i],
      n = y1 > y0 ? Math.ceil((y1 - y0) / 0.36) : 4,
      h = (y1 - y0) / n;
    for (let j = 0; j < n; j++) {
      const [p, q, y] = [a0 + ((a1 - a0) * j) / n, a0 + ((a1 - a0) * (j + 1)) / n, y0 + h * (j + 1)],
        low = y - h - 0.16,
        v = u + ((q - p) * Q * 4.4) / 2.4,
        r0 = Math.min(IN, thick(y) - 0.15),
        uv: [number, number][] = [[u, 0], [u, 1.1], [v, 1.1], [v, 0]];
      m.quad(at(p, r0, y), at(p, OUT, y), at(q, OUT, y), at(q, r0, y), { ...steps, cell: 99, tint: shade(steps.tint!, 0.92 + 0.08 * ((j * 7) % 3)) }, uv);
      if (h) m.quad(at(p, r0, low), at(p, OUT, low), at(p, OUT, y), at(p, r0, y), { ...heart, cell: 99, solid: 'wood' });
      m.quad(at(p, OUT, low), at(p, r0, low), at(q, r0, low), at(q, OUT, low), deco(heart), [uv[1], uv[0], uv[3], uv[2]]);
      m.quad(at(p, OUT, low), at(q, OUT, low), at(q, OUT, y), at(p, OUT, y), deco({ ...steps, tint: 0xf0dcc0 }));
      if (h && j === n - 1) m.quad(at(q, OUT, low), at(q, r0, low), at(q, r0, y), at(q, OUT, y), deco(heart));
      u = v;
    }
  });
  const rise = (a: number) => {
    const i = Math.max(1, TURNS.findIndex((q) => q[0] >= a));
    return TURNS[i - 1][1] + ((TURNS[i][1] - TURNS[i - 1][1]) * (a - TURNS[i - 1][0])) / (TURNS[i][0] - TURNS[i - 1][0]);
  };
  // Hammered in beside the stair. A different hand at every landing:
  // little brass heads left proud, a strip of a work shirt, a tally of days.
  for (let i = 0; i < 43; i++) {
    const a = 73 + i * 22.7 + Math.sin(i * 3.4) * 6, y = rise(a) + 1.48 + 0.23 * Math.sin(i);
    if (a % 360 > 40 && a % 360 < 95 && y > 17) continue;
    const r = thick(y) + 0.19;
    const grain = [0xeab676, 0x84523d, 0xb07348, 0xa38e69][i % 4];
    const face = (x: number, h: number, d = 0) => at(a + x, r + d, y + h + x * 0.013 * Math.cos(i * 7));
    beam(m, face(-6, 0), face(6, 0), 0.18, 0.4, deco({ ...steps, tint: grain, cell: 99 }));
    for (const x of [-4.7, 4.7]) m.bar(face(x, 0, -0.23), face(x, 0, 0.13), 0.045, deco(iron), 6);
    for (let j = 0; j <= i % 5; j++) m.bar(face(j * 1.2 - 2.5, -0.105, 0.1), face(j * 1.2 - 2.1, 0.12, 0.1), 0.016, deco({ ...heart, tint: 0x44241c }), 4);
    if (i % 3 === 0) m.quad(face(-5, 0, 0.12), face(-5.6, -0.78, 0.18), face(-2.7, -0.66, 0.2), face(-4, 0, 0.12), deco({ ...red, tint: i % 2 ? RED : 0xcac5a3 }));
  }
  // At the landings the scraps lie one over another. Light from the
  // split catches the twists of wire the climbers used instead of nails.
  for (const [a, level] of [[404, 16], [681, 26], [1031, 40]]) {
    for (let i = 0; i < 6; i++) {
      const h = level + 0.89 + (i % 3) * 0.49 + 0.09 * Math.sin(i * 2.2);
      const pin = a - 8 + (i >= 3 ? 15 : 0) + Math.cos(a + i * 5) * 2;
      const point = (u: number, v: number, r = 0) => at(pin + u, thick(h) + 0.22 + r, h + v + u * Math.sin(i * 6.7) * 0.017);
      beam(m, point(-6.8, 0), point(6.8, 0), 0.16, 0.34, deco({ ...steps, tint: [0xdbb76f, 0x8f3b27, 0xc2b7aa][i % 3], glow: 0.21 }));
      m.bar(point(0, 0, -0.25), point(0, 0, 0.15), 0.065, deco({ ...copper, tint: 0xfdd492, glow: 0.24 }), 7);
      for (const x of [-4.6, -3.5, 2.3, 3.4, 4.5].slice(i % 4))
        m.bar(point(x, -0.11, 0.09), point(x + 0.48, 0.11, 0.09), 0.016, deco(iron), 4);
    }
  }
  // Each flight is tied to an iron stringer. Lamps fixed to it light the
  // outside curve, so one can trace the winding from the Field and from below.
  for (const [start, finish] of [[52, 382], [432, 652], [702, 1009]]) {
    const n = Math.ceil((finish - start) / 9);
    const rim = Array.from({ length: n + 1 }, (_, j) => {
      const a = start + (finish - start) * j / n;
      return at(a, OUT - 0.05, rise(a) - 0.21);
    });
    tube(m, rim, 0.127, { ...iron, solid: false }, { n: 6 });
    for (let j = 0; j < n; j += 4) {
      const a = start + (finish - start) * j / n;
      m.bar(at(a, OUT - 0.26, rise(a) - 0.2), at(a, OUT + 0.15, rise(a) - 0.2), 0.105, { ...copper, solid: false }, 7);
    }
  }
  // Struts from the tree, and the rope, with a gap where one steps off.
  for (let a = 80; a < 1060; a += 46) if (rise(a) > 2.6) beam(m, at(a, OUT - 0.3, rise(a) - 0.34), at(a, thick(rise(a) - 3) - 0.1, rise(a) - 3), 0.26, 0.32, deco(heart));
  for (const [from, to] of [[62, 384], [430, 654], [700, 1014]]) {
    const n = Math.round((to - from) / 11);
    line.length = 0;
    for (let i = 0; i <= n; i++) line.push(at(from + ((to - from) * i) / n, OUT - 0.1, rise(from + ((to - from) * i) / n)));
    line.forEach((p, i) => i % 2 || m.bar([p[0], p[1] - 0.2, p[2]], [p[0], p[1] + 0.92, p[2]], 0.06, deco(heart), 4, 0.05));
    tube(m, line.map((p, i): P => [p[0], p[1] + (i % 2 ? 0.76 : 0.9), p[2]]), 0.075, red, { n: 5 });
  }
}

/** The hot air comes through a cast-iron register. The embers show through
 * the slits. Where the draught is fastest the iron has gone blue. */
function register(m: Mason, r: Kit) {
  const point = (a: number, d: number, y: number): P => [-13 + Math.cos(a) * d, y, -Math.sin(a) * d * 1.35];
  const loop = (d: number, y: number) => Array.from({ length: 49 }, (_, j) => point(j * Math.PI / 24, d, y));
  const hot = deco({ tint: 0xffa04c, glow: 0.94 }), grate = { ...iron, solid: false, cell: 99 } as const;
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16, b = a + Math.PI / 16;
    for (const [d, e] of [[0.41, 1.32], [1.48, 2.12], [2.23, 2.78]]) {
      const u = a + 0.032, v = b - 0.032;
      m.quad(point(u, d, 0.127), point(u, e, 0.127), point(v, e, 0.127), point(v, d, 0.127), hot, undefined,
        { tint: [0xffd487, 0x9a3818, 0xba4824, 0xffda9a] });
    }
    beam(m, point(a, 0.26, 0.15), point(a, 2.87, 0.15), 0.09, 0.078, grate);
    if (!(i % 2)) m.bar(point(a, 2.89, 0.13), point(a, 2.89, 0.26), 0.085, grate, 6);
  }
  for (const d of [0.5, 1.41, 2.17, 2.89]) tube(m, loop(d, 0.16), d === 2.89 ? 0.136 : 0.085, { ...grate, tint: d < 2 ? 0x697780 : 0x776258 }, { n: 6, caps: false });
  turned(m, -13, 0.11, 0, [[0, 0.46], [0.09, 0.45], [0.16, 0.22]], 16, grate, { caps: 'top' });
  m.lamp(-13, 1.3, 0, 0xff8e43, 11, 2.2);
  r.halo(-13, 0.55, 0, 0xff9c4c, 5.2, 0.22);
}

/** 52 x 56 x 44. */
export function arch(m: Mason, r: Kit) {
  r.mark('spawn.kr-8', 22.24, 39.99, -3.66, -1.34);
  r.mark('spawn.kr-6', -18.5, 0.06, 19.36, 2.37);
  r.mark('spawn.kr-3', 9.3, 6.04, 19.82, -2.74);
  r.mark('spawn.kr-5', 16.3, 0.04, 19.64, -2.31);
  tree(m);
  stair(m);
  for (const [a, y] of [[124, 3.87], [273, 10.0], [445, 16.76], [590, 23.25], [764, 28.96], [930, 36.34]]) {
    const shoe = at(a, OUT - 0.1, y), [x, , z] = at(a, OUT + 0.42, y);
    beam(m, shoe, [x, y, z], 0.18, 0.23, heart);
    m.bar([x, y - 0.34, z], [x, y + 0.34, z], 0.11, iron, 6);
    c.lamp(m, r, x, y - 0.01, z, { drop: 0.52, color: 0xffc37a, power: 1.1, reach: 6, size: 1.12 });
  }
  // The beam all of it stands on, and the floors that lie on that: a round one, and a straight one along the south with three doors in it.
  beam(m, [-25.9, -0.36, Z], [-9, -0.36, Z], 2, 1.1, { ...bark, tint: 0x9a7058 });
  beam(m, [12.6, -0.36, Z], [25.9, -0.36, Z], 2, 1.1, { ...bark, tint: 0x9a7058 });
  round(m, X, 0.2, Z, 3.6, 12.4, { n: 28, thick: 0.24, coat: steps, ribs: 10, rim: iron, lip: 0.05 });
  slab(m, -22, 9, 20.6, 21.96, 0, { ...steps, tint: 0xc08a72 }, { open: 'ewn' });
  // The other end of the red rope, from the lower door to the foot of the stair.
  tube(m, spline([[15.6, 0.07, 20.6], [11.4, 0.07, 18.4], [5.6, 0.07, 15.8], [3.4, 0.1, 12.6], [3.8, 0.29, 9.6], [8, 0.29, 8.4], [11.6, 0.29, 3.8], [9.8, 0.29, -2.6], [7.2, 0.29, -5.6]], 22), 0.08, red, { n: 5 });
  root(m);
  for (const z of [11.4, 20]) beam(m, [-23, -0.46, z], [21.6, -0.46, z], 0.8, 0.84, { ...dark, solid: 'wood' });
  // Its two ends have a sill one feels before one is over it.
  for (const x of [-21.9, 20.5]) beam(m, [x, 0.12, 9.1], [x, 0.12, 21.8], 0.4, 0.5, bark);
  for (const [x0, x1] of [[-21.8, -17.2], [13.4, 20.4]]) beam(m, [x0, 0.1, 9.05], [x1, 0.1, 9.05], 0.36, 0.44, bark);
  // North: the mill's own wall, bay by bay lower to the west. The storm door stands in the last one that is whole.
  const bay = (x: number, w: number, h: number, gap: number, high: number) => m.arch(x, 0, -21.7, w, h, gap, high, 0.6, { ...wall, tint: 0xb4aaa6 }, 7);
  bay(23.3, 5, 25.3, 3, 21);
  bay(18.2, 5.2, 21, 3.4, 16.6);
  bay(12.6, 6, 17.4, 3.8, 13);
  bay(6.3, 6.6, 15.4, 4, 12.4);
  bay(-0.2, 6.4, 9.6, 4, 7.4);
  m.box(-4.8, 0, -21.7, 2.8, 4.2, 0.6, wall);
  m.box(-7, 0, -21.7, 1.6, 1.7, 0.6, wall);
  beam(m, [-8, -0.3, -21.6], [25.9, -0.3, -21.6], 0.9, 0.9, dark);
  // From the storm door: under a low hood, and round to the tree.
  porch(m, r, 'kr-storm', { side: 1.4, coat: wall, high: 0.3 });
  const gang: P[] = [[6.3, 15.98, -21.5], [6.4, 15.98, -18.6], [8.8, 15.98, -14.4], [8.6, 15.98, -9.6], [5, 15.98, -5]];
  way(m, gang, [5.4, 4, 2.3, 2.3, 2.6], { coat: steps, rail: 'l', tint: RED, n: 13, thick: 0.22 });
  for (const [p, h] of [[[9.8, 16, -14.4], 33], [[9.7, 16, -10.4], 30]] as [P, number][]) b.cable(m, at(48, 2.8, h), p, { r: 0.05, sag: 0.1, bare: 'ab', hold: false, coat: bears.rope });
  beam(m, [6.4, 15.6, -20.9], [6.4, 11.4, -21.3], 0.3, 0.3, deco(dark));
  // At y 26, out over the drop and round to the basket: a bridge of rope, and it sags.
  const bridge: P[] = [[5, 25.98, 1], [11.6, 25.1, 4.4], [19.4, 24.9, 3.2], [23.2, 25.3, -4.4], [23.4, 25.9, -13], [23.3, 25.98, -21.5]];
  way(m, bridge, [2.6, 2, 2, 2, 2.2, 4.6], { coat: steps, rail: 'lr', n: 24 });
  const fan: [P, P][] = [[[12, 25.2, 5.3], [3.4, 45, -0.4]], [[19.4, 25, 4.2], [3.6, 47, -0.4]], [[24.1, 25.4, -4.4], [3.6, 49, -1.6]], [[24.3, 26, -13], [3.4, 49.6, -3]]];
  for (const [p, q] of fan) b.cable(m, q, p, { r: 0.05, sag: 0.5, bare: 'ab', hold: false, coat: bears.rope });
  porch(m, r, 'kr-11', { side: 0.9, coat: wall, hood: false });
  // At y 40: east to the field, and west over the warm air.
  way(m, [[4.8, 39.98, 0.8], [11.6, 39.6, 2.2], [18.6, 39.8, -2.4], [25.9, 39.98, -4.7]], [2.6, 2.4, 3.4, 5.4], { coat: steps, rail: 'r', tint: RED, n: 16 });
  way(m, [[-16.4, 39.94, -6], [-8, 39.94, -6.6], [2, 39.94, -9.4], [10.4, 39.94, -6.4], [12, 39.7, 1.6]], [4, 2.6, 2, 2, 2.2], { coat: steps, rail: 'l', n: 22 });
  // The riggers' davit on the outside of the bend. Its two falls
  // stand clear of one another from the storm window and the basket.
  const pole = deco(timber), band = deco(iron);
  for (const [x, z, end] of [[10, -6.42, -7], [10.86, -4.95, -4.8]]) {
    beam(m, [x, 39.52, z], [x, 42.55, z], 0.23, 0.27, pole);
    beam(m, [x - 0.19, 42.48, z], [13.38, 42.48, end], 0.23, 0.24, pole);
    beam(m, [x, 40.64, z], [12.81, 42.43, end], 0.18, 0.19, band);
    for (const y of [40.2, 41.74]) m.box(x, y, z, 0.31, 0.16, 0.32, band, 'tb');
    for (const s of [-1, 1]) m.bar([13, 42.36, end + s * 0.09], [13, 42.36, end + s * 0.14], 0.28, band, 12);
    m.bar([13, 42.35, end - 0.09], [13, 42.35, end + 0.09], 0.21, deco(copper), 12);
  }
  beam(m, [10, 40.8, -6.42], [10.86, 40.8, -4.95], 0.12, 0.12, band);
  for (const p of [[-15.8, 40, -7.8], [-15.8, 40, -4.2], [-4, 40, -8.8], [8, 40, -8.8], [19.4, 40, -4], [24.6, 40, -7.2]] as P[]) b.cable(m, [X + Math.sign(p[0] - X) * 1.2, 50.6, Z - 1], p, { r: 0.05, sag: 0.2, bare: 'ab', hold: false, coat: bears.rope });
  arbor(m, r, 'kr-8', { lash: RED, wraps: 3 });
  rod(m, r, 23.5, 39.9, -2.8, 9);
  k.nest(m, 24.4, 39.95, -6.7, 1.6);
  // The step up to the Gutters.
  deck(m, 6.6, 18.6, 12, 21.98, 6);
  flight(m, [-3.5, 0, 20.2], [6.58, 6, 20.2], 2.4, steps, 'r');
  for (const x of [7, 11.6]) {
    m.bar([x, -0.12, 19], [x, 5.55, 19], 0.2, { ...bark, cell: 99 }, 7);
    beam(m, [x, 3.4, 19], [x + (x < 9 ? 1.7 : -1.7), 5.3, 19], 0.2, 0.22, deco(heart));
  }
  for (const id of ['kr-3', 'kr-5', 'kr-6']) arbor(m, r, id, { lash: RED, wraps: 3 });
  // The air that goes up, out of the mill, through a grating; and all its warmth with it.
  slab(m, -17, -5.4, -9.4, 8.96, 0.1, { ...lead, tint: 0x8a7468 }, { open: 'nesw', thick: 0.2 });
  register(m, r);
  m.zone('updraft', -13, 0.4, 0, 6, 43, 7, { force: 32 });
  r.mark('gust', -13, 0.4, 0);
  // Guys from its head, and what a working floor has lying about.
  for (const [x, z] of [[-21, 20.8], [19.6, 20.8], [9.6, -10.6], [-5.4, -11]] as const) {
    b.cable(m, [X + Math.sign(x - X) * 1.6, 49, Z + Math.sign(z) * 1.6], [x, 0.5, z], { r: 0.09, sag: 0.6, bare: 'ab', hold: false, coat: bears.rope });
    m.box(x, 0.1, z, 0.9, 0.42, 0.9, { ...iron, cell: 99 }, 'b');
  }
  k.nook(m, r, 11, 0.2, 2.6, 'rope', { s: 2.4, yaw: 0.8 });
  k.nook(m, r, 19, 0, 17.6, 'bell', { yaw: -1.1 });
  k.nook(m, r, -4, 0, 12.6, 'slater', { yaw: 1.9 });
  c.clutter(m, 9.6, 0.2, -7.6, 0.5, ['crate', 'crate', 'bucket', 'reel'], { n: 5 });
  k.stackpots(m, -19.6, 0, 11, 6, { yaw: Math.PI / 2 });
  // Bed, and room for a trader, each under a red cloth.
  r.mark('bed', -14.6, 0, 13.4, Math.PI / 2);
  awning(m, [[-18.6, 3.6, 16.6], [-18.6, 3.6, 10.4], [-11.4, 4.4, 10.4], [-11.4, 4.4, 16.6]]);
  m.zone('shelter', -15, 0, 13.5, 7, 4, 6);
  c.lamp(m, r, -15, 3.7, 13.4, { drop: 0.8, color: k.hue.glow, reach: 12, power: 1.8 });
  m.box(-9, 0, 21, 5.4, 4.4, 0.5, wall);
  r.mark('stall', -9, 0, 19.4, Math.PI);
  awning(m, [[-11.7, 3.7, 20.7], [-11.7, 3, 17.2], [-6.3, 3, 17.2], [-6.3, 3.7, 20.7]]);
  m.zone('shelter', -9, 0, 19, 5.4, 3.6, 3.6);
  r.mark('kite', -10, 30, 8);
  r.mark('kite', 14, 46, 10);
  r.mark('perch', 24.4, 1.7, -2);
  r.mark('perch', -24.4, 1.7, -2);
}
/**
 * Across the south floor, between its doors and the tree: one root of it that didn't stay under the boards. It came up through them, and they lie on its back
 * and against it, every which way. West of it one walks past; it can be climbed as well.
 */
function root(m: Mason) {
  const line = spline([at(330, 2.6, 2.6), [7.4, 1.5, 3.6], [9.6, 0.55, 7.4], [11.2, 1.5, 10.6], [13.7, 2.05, 12.6], [16.2, 1.15, 13.4], [18.2, -0.2, 14.8]], 18),
    r = (t: number) => 0.92 - 0.5 * t;
  tube(m, line, r, { ...bark, solid: 'wood' }, { n: 9 });
  // Two that leave it, and go down between the boards again.
  tube(m, spline([[11.4, 1.5, 10.8], [10.2, 1.5, 12.6], [8.3, 0.9, 14], [6.6, -0.15, 14.4]], 9), (t) => 0.46 - 0.3 * t, { ...bark, solid: 'wood' }, { n: 7 });
  tube(m, spline([[14.6, 1.8, 12.9], [14.8, 1.7, 14.6], [13.6, 0.7, 16], [13.3, -0.1, 17.2]], 8), (t) => 0.34 - 0.22 * t, { ...bark, solid: 'wood' }, { n: 7 });
  // The boards it lifted: each still fast at one end.
  const board = (x: number, z: number, yaw: number, long: number, up: number, tint: number) => {
    const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
    beam(m, [x, 0.06, z], [x + dx * long, up, z + dz * long], 0.66, 0.13, { ...steps, tint, cell: 99 });
  };
  for (const [x, z, yaw, long, up, tint] of [[9.3, 14.9, 2.72, 3.4, 1.9, 0xd8a688], [12.2, 15.7, 3.05, 3.1, 2.5, 0xb87c64], [15.7, 16, 3.32, 2.7, 1.9, 0xe0b090], [16.9, 15.8, 3.6, 2.4, 1.3, 0xa86c58], [15.9, 10.4, -0.5, 2.5, 1.7, 0xc89478], [12.9, 9.7, 0.2, 2.6, 2.3, 0xd8a688]] as const) board(x, z, yaw, long, up, tint);
  // Splinters, where they broke.
  for (const [x, z, a] of [[10.7, 13.6, 0.3], [13.9, 14.6, 1.9], [16.4, 12, 4], [12, 11.5, 5.2]] as const) for (let i = 0; i < 3; i++) m.bar([x + i * 0.22, 0, z], [x + i * 0.22 + Math.sin(a + i) * 0.4, 0.7 + (i % 2) * 0.4, z + Math.cos(a + i) * 0.4], 0.09, { ...heart, solid: false, cell: 99 }, 4, 0.01);
}
/** Cloth between four corners, sagging, each on a pole. */
function awning(m: Mason, [a, e, f, g]: P[]) {
  const n = 4,
    p = (u: number, v: number): P => [0, 1, 2].map((q) => (a[q] * (1 - u) + g[q] * u) * (1 - v) + (e[q] * (1 - u) + f[q] * u) * v - (q === 1 ? 0.5 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) : 0)) as P;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) m.quad(p(i / n, j / n), p((i + 1) / n, j / n), p((i + 1) / n, (j + 1) / n), p(i / n, (j + 1) / n), { tex: 'awning', tint: 0xe0604a, solid: false, double: true, cell: 99 });
  for (const v of [0, 1]) {
    const edge = Array.from({ length: 13 }, (_, i) => p(i / 12, v));
    tube(m, edge, 0.055, red, { n: 5 });
    for (let i = 0; i < 6; i++) {
      const [x, y, z] = edge[2 * i + 1];
      m.tri(edge[2 * i], edge[2 * i + 2], [x, y - 0.26 - i % 2 * 0.13, z],
        { tex: 'awning', tint: i % 2 ? 0xc45a3c : 0xffdfa2, double: true, solid: false });
    }
  }
  for (const q of [a, e, f, g]) m.bar([q[0], 0, q[2]], [q[0], q[1] + 0.15, q[2]], 0.08, { ...timber, cell: 99 }, 5);
}
export { sag };
