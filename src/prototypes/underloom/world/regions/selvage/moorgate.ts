/**
 * The two ways out of the Mooring. Below, the gate to the town: a gallows of two posts, bolted before the town's landing, with the button by the door hanging from its head like a bridge that can be drawn up.
 * Above, where the plank walk comes to the Mooring Head: the edge of that stage. Its parapet is plaster in a wooden frame, and the frame stands on the beam that the stage's joists end on.
 */
import type { Shape } from '../../types';
import { strap } from '../../kits/joinery';
import { beam, deco, shade, tube, type Coat, type Mason, type P } from './kit';
import { clad } from './woollift';
import { iron as girder } from './bits';

const wood: Coat = { tex: 'washedoak', tint: 0xa9805c, solid: false, foot: 0, cell: 6 },
  steel: Coat = { ...girder, tint: 0x8c9294, solid: false, cell: 99 },
  rope: Coat = { tex: 'twist', tint: 0xf0dcb4, solid: false, cell: 6 };

/** The town's own sign, a shuttle cut out of a board, `w` long, looking along -z. */
function shuttle(m: Mason, x: number, y: number, z: number, w: number) {
  const n = 9,
    c: Coat = { tex: 'washedoak', tint: 0xf0dcb0, solid: false, cell: 99 },
    up = (i: number) => 0.2 * w * (1 - ((i / n) * 2 - 1) ** 2) ** 0.8,
    at = (i: number, s: number, d: number): P => [x + (i / n - 0.5) * w, y + s * up(i), z + d];
  for (let i = 0; i < n; i++) {
    m.quad(at(i + 1, -1, 0), at(i, -1, 0), at(i, 1, 0), at(i + 1, 1, 0), c);
    m.quad(at(i, -1, 0.08), at(i + 1, -1, 0.08), at(i + 1, 1, 0.08), at(i, 1, 0.08), { ...c, tint: 0xa89068 });
    m.quad(at(i, 1, 0.08), at(i + 1, 1, 0.08), at(i + 1, 1, 0), at(i, 1, 0), { ...c, tint: 0xc8b084 });
    m.quad(at(i, -1, 0), at(i + 1, -1, 0), at(i + 1, -1, 0.08), at(i, -1, 0.08), { ...c, tint: 0x806a48 });
  }
  // The hollow for the pirn, with red on it.
  m.box(x, y - 0.1 * w * 0.8, z - 0.012, w * 0.46, 0.16 * w, 0.02, deco({ tex: 'plain', tint: 0x4a3426 }));
  m.bar([x - w * 0.19, y, z - 0.03], [x + w * 0.17, y, z - 0.03], 0.055 * w, { tex: 'twist', tint: 0xc8483c, solid: false, cell: 99 }, 7, 0.03 * w);
}

/** The gate to the town. `x`, `z` are the button's middle, `R` its radius: what it hangs from is this. */
export function townGate(m: Mason, r: Parameters<Shape>[1], x: number, z: number, R: number) {
  const q = r.doors['se-mooring'],
    [X, , Z] = q.at,
    side = q.wide / 2 + 0.26,
    face = Z - 0.35,
    head = 4.75;
  // Two bearers, that the button lies on and is sewn to; they lie on a cross-beam, bolted before the posts.
  const holes = [-0.9, 0.9],
    under = -0.45;
  for (const u of holes) beam(m, [x + u, under - 0.18, z - R + 0.5], [x + u, under - 0.18, Z - 0.02], 0.3, 0.36, wood);
  beam(m, [X - 2.5, under - 0.54, face - 0.39], [X + 2.5, under - 0.54, face - 0.39], 0.32, 0.36, { ...wood, tint: 0x946c4c });
  for (const u of holes) for (const v of holes) m.bar([x + u, -0.02, z + v], [x + u, 0.012, z + v], 0.21, deco({ tex: 'plain', tint: 0x3a2018 }), 12);
  for (const [a, b] of [[-1, 1], [1, 1]] as const) for (const off of [-0.07, 0.07]) {
    const p = (k: number, y: number, more = 1): P => [x + a * k * 0.9 * more + off, y, z + b * k * 0.9 * more - a * off];
    tube(m, [p(-1, -0.05), p(-0.86, 0.09), p(0, 0.13 + (a > 0 ? 0.09 : 0)), p(0.86, 0.09), p(1, -0.05)], 0.075, rope, { n: 5, caps: false });
  }
  for (const u of holes) for (const v of holes) for (const o of [-0.07, 0.07]) tube(m, [[x + u - 0.2, under + 0.02, z + v + o], [x + u - 0.2, under - 0.42, z + v + o], [x + u + 0.2, under - 0.42, z + v + o], [x + u + 0.2, under + 0.02, z + v + o]], 0.055, rope, { n: 4, caps: false });

  // The gallows.
  for (const s of [-1, 1]) {
    const px = X + s * side;
    m.box(px, -1.3, face, 0.46, head + 1.3, 0.46, { ...wood, solid: 'wood' }, 't');
    for (const y of [under - 0.62, under - 0.46]) m.bar([px, y, face - 0.6], [px, y, face - 0.53], 0.06, steel, 6);
    // Its foot is tied back to the strut that carries the town's landing.
    beam(m, [px, -0.53, face + 0.1], [X + s * 1.95, -0.53, Z + 0.6], 0.26, 0.3, { ...wood, tint: 0x8a6448 });
    strap(m, [px, -0.95, face - 0.231], [px, 0.5, face - 0.231], [0, 0, -1], 0.12);
    beam(m, [px + s * 0.16, head - 0.9, face], [px + s * 0.86, head + 0.02, face], 0.2, 0.22, wood);
    beam(m, [px, head - 0.95, face], [px - s * 0.75, head + 0.02, face], 0.2, 0.22, wood);
    // Beside it boards, over what the town built.
    clad(m, [px + s * 0.23, 0, Z - 0.14], [X + s * 2.36, 0, Z - 0.14], () => -0.42, () => 4.08, [0, 0, -1], { tint: 0xb08a66, wide: 0.27, ragged: 0.03 });
    m.clip(X + s * 2.05, -0.4, Z - 0.16, 0.6, 4.4, 0.2, 'wood');
    // From its head a rope to each side of the button, to a ring on the rim.
    const eyes: P[] = s < 0 ? [[x - R * 0.985, 0.1, z - 0.4], [x - R * 0.62, 0.1, z + R * 0.76]] : [[x + R * 0.94, 0.1, z - R * 0.3], [x + R * 0.84, 0.1, z + R * 0.52]];
    for (const [i, e] of eyes.entries()) {
      const top: P = [px + s * (0.42 + i * -0.2), head + 0.2, face - 0.02],
        d: P = [e[0] - top[0], e[1] - top[1], e[2] - top[2]],
        at = (t: number): P => [top[0] + d[0] * t, top[1] + (d[1] + 0.22) * t - 0.1 * Math.sin(t * Math.PI), top[2] + d[2] * t];
      tube(m, [0, 0.25, 0.5, 0.75, 1].map(at), 0.055, rope, { n: 5, caps: false });
      tube(m, Array.from({ length: 9 }, (_, k): P => [e[0] + d[0] * 0.02 * Math.cos((k / 8) * 6.283), e[1] + 0.13 * Math.sin((k / 8) * 6.283) + 0.1, e[2] + d[2] * 0.02 * Math.cos((k / 8) * 6.283) - 0.1 * Math.cos((k / 8) * 6.283)]), 0.032, steel, { n: 4, caps: false });
      m.bar([e[0], -0.02, e[2]], [e[0], 0.1, e[2]], 0.07, steel, 6);
      // Three turns round the head.
      for (const k of [-0.07, 0, 0.07]) tube(m, Array.from({ length: 7 }, (_, j): P => [top[0] + k, head + 0.2 + 0.27 * Math.sin((j / 6) * 6.283), face + 0.27 * Math.cos((j / 6) * 6.283)]), 0.045, rope, { n: 4, caps: false });
    }
    // And a low windbreak from the post to where the button begins.
    const from = z + Math.sqrt(Math.max(0, R * R - (px - x) ** 2)) + 0.05;
    if (face - 0.23 - from > 0.5) {
      m.box(px, -0.62, from, 0.16, 1.72, 0.16, { ...wood, solid: 'wood' });
      clad(m, [px, 0, from + 0.08], [px, 0, face - 0.23], () => -0.36, () => 0.92, [-s, 0, 0], { tint: 0xb08a66, wide: 0.27, ragged: 0.03 });
      beam(m, [px, 1, from - 0.08], [px, 1, face - 0.2], 0.17, 0.1, wood);
      beam(m, [px, -0.5, from - 0.1], [px, -0.5, face - 0.2], 0.17, 0.22, wood);
      m.clip(px, -0.3, (from + face - 0.23) / 2, 0.16, 1.3, face - 0.23 - from, 'wood');
    }
  }
  beam(m, [X - side - 1, head + 0.2, face], [X + side + 1, head + 0.2, face], 0.42, 0.42, { ...wood, tint: 0xb48c64 });
  // The door in it: a head to butt against, boards over that, and a step.
  m.box(X, q.high, face, side * 2 - 0.46, 0.36, 0.42, { ...wood, solid: 'wood' }, 'ew');
  clad(m, [X - side + 0.23, 0, Z - 0.14], [X + side - 0.23, 0, Z - 0.14], () => q.high + 0.3, () => 4.08, [0, 0, -1], { tint: 0xb08a66, wide: 0.3, ragged: 0.02 });
  m.box(X, -0.22, Z - 0.3, q.wide, 0.246, 0.6, { ...wood, solid: 'wood', tint: 0xd8b48c }, 'b');
  shuttle(m, X, 4.02, face - 0.3, 2.3);
  for (const a of [-0.6, 0.6]) m.bar([X + a, 4.3, face - 0.27], [X + a, head + 0.06, face - 0.12], 0.025, steel, 5);
}

/** The edge of the Mooring Head's stage, from outside. The plaster is the Harness's own (world/vistas); this is what holds it, `lo` to `hi` along x, and the door in it. */
export function stageEdge(m: Mason, r: Parameters<Shape>[1]) {
  const q = r.doors['ha-moor'],
    [X, Y, Z] = q.at,
    [lo, hi, high] = [8, 40, 4.02],
    /** The plaster stands half a metre in from the edge of the room. The frame is close before it as far as this room goes; beyond that it keeps to the edge, for what lies further in is the Mooring Head's. */
    step = 18.45,
    F = (x: number) => (x > step ? Z - 0.03 : Z + 0.26),
    pale: Coat = { ...wood, tint: 0xdcc49c },
    deep: Coat = { ...wood, tint: 0x9c7a58 },
    w = q.wide / 2 + 0.24;
  // The beam, and out of it the ends of the joists.
  beam(m, [lo - 0.5, Y - 0.62, Z - 0.1], [step, Y - 0.62, Z - 0.1], 1.36, 1, deep);
  beam(m, [step, Y - 0.62, Z - 0.35], [hi + 0.5, Y - 0.62, Z - 0.35], 0.86, 1, deep);
  for (let x = lo + 0.5; x < hi; x += 2.1) m.box(x, Y - 0.86, Z - 0.92, 0.34, 0.42, 0.3, { ...deep, tint: shade(deep.tint!, 0.86 + ((x * 7) % 3) * 0.08) }, 's');
  // On it the frame: a sole, a stud every four metres and one at each side of the door, a rail along the top that covers the wall's edge.
  for (const [a, b] of [[lo - 0.14, X - w - 0.24], [X + w + 0.24, step], [step, hi + 0.14]]) m.box((a + b) / 2, Y - 0.12, F(b) - 0.04, b - a, 0.36, 0.3, pale, 'b');
  for (const [a, b] of [[lo - 0.3, step], [step, hi + 0.3]]) m.box((a + b) / 2, Y + high - 0.02, F(b) - (b > step ? 0.14 : -0.1), b - a, 0.28, 0.44, pale);
  for (const x of [lo + 0.05, 22.4, 26.8, 31.2, 35.6, hi - 0.05]) m.box(x, Y + 0.24, F(x), 0.36, high - 0.26, 0.24, pale, 'tb');
  // Where the edge steps back a hand's breadth, one post for both.
  m.box(step, Y - 0.12, Z + 0.08, 0.44, high + 0.1, 0.9, pale, 'tb');
  // Its end, so that one sees how thick it is.
  m.box(lo - 0.06, Y - 0.12, Z + 0.38, 0.2, high + 0.12, 0.42, pale, 'tb');
  // One brace in each bay, up towards the door.
  for (const [a, b] of [[lo + 0.3, X - w - 0.3], [X + w + 0.3, step - 0.3], [22.1, step + 0.3], [26.5, 22.7], [30.9, 27.1], [35.3, 31.5], [39.6, 35.9]]) beam(m, [a, Y + 0.3, F(b) + 0.02], [b, Y + high - 0.1, F(b) + 0.02], 0.13, 0.26, { ...pale, tint: 0xc8ae88 });
  // The door.
  for (const s of [-1, 1]) {
    m.box(X + s * w, Y - 0.12, Z - 0.03, 0.48, high + 0.12, 0.74, { ...pale, solid: 'wood' }, 'tb');
    beam(m, [X + s * (w - 0.1), Y + q.high - 0.75, Z - 0.34], [X + s * (w - 0.95), Y + q.high + 0.06, Z - 0.34], 0.2, 0.2, pale);
    strap(m, [X + s * w, Y - 0.95, Z - 0.79], [X + s * w, Y - 0.2, Z - 0.79], [0, 0, -1], 0.12);
  }
  m.box(X, Y + q.high, Z - 0.3, w * 2 - 0.48, 0.42, 0.56, { ...pale, solid: 'wood' }, 'ew');
  clad(m, [X - w + 0.24, 0, Z - 0.12], [X + w - 0.24, 0, Z - 0.12], () => Y + q.high + 0.4, () => Y + high, [0, 0, -1], { tint: 0xd0b890, wide: 0.33, ragged: 0 });
  m.box(X, Y - 0.2, Z - 0.33, q.wide, 0.226, 0.66, { ...pale, solid: 'wood' }, 'b');
  for (const [a, b] of [[lo, X - w], [X + w, hi]]) m.clip((a + b) / 2, Y - 0.1, Z - 0.06, b - a, high + 0.36, 0.3, 'wood');
}
