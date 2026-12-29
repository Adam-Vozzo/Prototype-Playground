/**
 * The two ways out of the Mooring. Below, the gate to the town: a gallows of two posts, bolted before the town's landing, with the harbour's hawsers made fast to its head.
 * Above, where the plank walk comes to the Mooring Head: the edge of that stage. Its parapet is plaster in a wooden frame, and the frame stands on the beam that the stage's joists end on.
 */
import type { Shape } from '../../types';
import { strap } from '../../kits/joinery';
import { beam, deco, shade, type Coat, type Mason, type P } from './kit';
import { clad } from './woollift';
import { iron as girder } from './bits';

const wood: Coat = { tex: 'washedoak', tint: 0xa9805c, solid: false, foot: 0, cell: 6 },
  steel: Coat = { ...girder, tint: 0x8c9294, solid: false, cell: 99 };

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

/** The gate to the town: a gallows on the edge of the town's landing. The harbour's hawsers are made fast to its head. */
export function townGate(m: Mason, r: Parameters<Shape>[1]) {
  const q = r.doors['se-mooring'],
    [X, , Z] = q.at,
    side = q.wide / 2 + 0.26,
    face = Z - 0.35,
    head = 4.75,
    under = -0.45;
  // What the tongue's end lies on.
  beam(m, [X - 2.6, under - 0.3, face - 0.39], [X + 2.6, under - 0.3, face - 0.39], 0.36, 0.42, { ...wood, tint: 0x946c4c });

  // The gallows.
  for (const s of [-1, 1]) {
    const px = X + s * side;
    m.box(px, -1.3, face, 0.46, head + 1.3, 0.46, { ...wood, solid: 'wood' }, 't');
    for (const y of [under - 0.38, under - 0.22]) m.bar([px, y, face - 0.6], [px, y, face - 0.53], 0.06, steel, 6);
    // Its foot is tied back to the strut that carries the town's landing.
    beam(m, [px, -0.53, face + 0.1], [X + s * 1.95, -0.53, Z + 0.6], 0.26, 0.3, { ...wood, tint: 0x8a6448 });
    strap(m, [px, -0.95, face - 0.231], [px, 0.5, face - 0.231], [0, 0, -1], 0.12);
    beam(m, [px + s * 0.16, head - 0.9, face], [px + s * 0.86, head + 0.02, face], 0.2, 0.22, wood);
    beam(m, [px, head - 0.95, face], [px - s * 0.75, head + 0.02, face], 0.2, 0.22, wood);
    // Beside it boards, over what the town built.
    clad(m, [px + s * 0.23, 0, Z - 0.14], [X + s * 2.36, 0, Z - 0.14], () => -0.42, () => 4.08, [0, 0, -1], { tint: 0xb08a66, wide: 0.27, ragged: 0.03 });
    m.clip(X + s * 2.05, -0.4, Z - 0.16, 0.6, 4.4, 0.2, 'wood');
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
    [lo, hi, high] = [8, 17.63, 4.02],
    pale: Coat = { ...wood, tint: 0xbbab98 },
    deep: Coat = { ...wood, tint: 0x876658 },
    w = q.wide / 2 + 0.24;
  // The next stage has its own edge. Stop this truss on the last stud.
  beam(m, [lo - 0.29, Y - 0.62, Z - 0.1], [hi + 0.29, Y - 0.62, Z - 0.1], 1.36, 1, deep);
  for (let x = lo + 0.5; x < hi; x += 2.1)
    m.box(x, Y - 0.86, Z - 0.92, 0.34, 0.42, 0.3, { ...deep, tint: shade(deep.tint!, 0.86 + ((x * 7) % 3) * 0.08) }, 's');
  m.box((lo + hi) / 2, Y + high - 0.02, Z + 0.25, hi - lo + 0.54, 0.28, 0.62, pale);
  for (const s of [-1, 1]) {
    const end = s < 0 ? lo : hi, post = X + s * (w + 0.24);
    m.box((end + post) / 2, Y - 0.12, Z + 0.22, Math.abs(end - post), 0.36, 0.34, pale, 'b');
    m.box(end, Y - 0.12, Z + 0.21, 0.38, high + 0.12, 0.54, pale, 'tb');
    beam(m, [end - s * 0.18, Y + 0.26, Z + 0.23], [post, Y + high - 0.14, Z + 0.23], 0.14, 0.24, deep);
    m.box(end, Y + high - 0.19, Z + 0.21, 0.46, 0.21, 0.56, steel);
  }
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
