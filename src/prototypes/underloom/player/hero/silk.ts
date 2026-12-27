import * as T from 'three';

/** A pale swatch of the hero's picture, coloured by its corners. */
const BONE = [242 / 256, 229.5 / 256];
const PLIES = [
  [0.52, 0.34, 1],
  [0.86, 0.46, 0.98],
  [0.74, 0.66, 1],
];

/**
 * The Thread of Fate as a thing: three plies of silk, looped a few times round nothing, with one end that hangs out. Made here and not in the model file,
 * for it is nothing but a line. It hangs down along Y from what it is put over, facing +Z. `like`: a part it is to be merged with, for the kinds of
 * its numbers.
 */
export function silk(like: T.BufferGeometry): T.BufferGeometry {
  const pos: number[] = [],
    uv: number[] = [],
    col: number[] = [],
    p = new T.Vector3(),
    ahead = new T.Vector3(),
    next = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3();
  const TURNS = 3,
    N = 44;
  /** Along one ply: round and round, no turn quite like the last, and then off at the bottom. */
  const at = (out: T.Vector3, t: number, ply: number) => {
    const turn = Math.min(1, t / 0.76),
      a = turn * TURNS * Math.PI * 2 + ply * 0.35,
      wide = 0.027 + 0.005 * Math.sin(turn * 11 + ply * 2),
      long = 0.042 + 0.006 * Math.sin(turn * 7 + ply * 1.3);
    out.set(Math.sin(a) * wide, -0.045 + Math.cos(a) * long, 0.004 + 0.007 * Math.sin(a * 1.5 + ply * 2.1));
    if (t <= 0.76) return out;
    const k = (t - 0.76) / 0.24;
    return out.add(ahead.set(0.012 * k + Math.sin(k * 4.4 + ply * 0.5) * 0.012 * k, -(0.135 + ply * 0.012) * k, 0.008 * k));
  };
  for (let ply = 0; ply < 3; ply++) {
    const ring: T.Vector3[][] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      at(p, t, ply);
      at(next, t + 0.004, ply).sub(p).normalize();
      side.crossVectors(next, up.set(0.2, 1, 0.1)).normalize();
      up.crossVectors(side, next).normalize();
      const r = 0.0042 * (i === N ? 0.3 : 1);
      ring.push([0, 1, 2].map((c) => p.clone().addScaledVector(side, Math.cos((c * Math.PI * 2) / 3) * r).addScaledVector(up, Math.sin((c * Math.PI * 2) / 3) * r)));
    }
    for (let i = 0; i < N; i++)
      for (let c = 0; c < 3; c++) {
        const d = (c + 1) % 3,
          // A gleam here and there, as on silk.
          light = i % 5 === ply ? 1 : 0.8;
        for (const v of [ring[i][c], ring[i][d], ring[i + 1][d], ring[i][c], ring[i + 1][d], ring[i + 1][c]]) {
          v.toArray(pos, pos.length);
          uv.push(...BONE);
          col.push(...PLIES[ply].map((n) => n * light), 1);
        }
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  for (const [name, list, size] of [['uv', uv, 2], ['color', col, 4]] as const) {
    const was = like.getAttribute(name) as T.BufferAttribute,
      Kind = was.array.constructor as new (n: number) => T.TypedArray,
      own = new T.BufferAttribute(new Kind((list.length / size) * was.itemSize), was.itemSize, was.normalized);
    for (let i = 0; i < own.count; i++) for (let c = 0; c < was.itemSize; c++) own.setComponent(i, c, list[i * size + c]);
    g.setAttribute(name, own);
  }
  return g;
}
