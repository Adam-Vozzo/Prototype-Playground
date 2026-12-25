/**
 * Wings that open and shut. A shape says which way every bone of the left wing points, in the body's own space, and which
 * way its cloth faces; the right wing mirrors it. Poses then mix shapes by weight, so nothing ever folds through itself.
 */
import * as T from 'three';
import { clamp } from './kit';

type Dir = readonly [number, number, number];
/** Per bone: along, and the cloth's upper face. */
export type Shape = readonly (readonly [along: Dir, face: Dir])[];

const x = new T.Vector3(),
  y = new T.Vector3(),
  z = new T.Vector3(),
  m = new T.Matrix4();
const frame = (d: Dir, n: Dir, s: number) => {
  x.set(d[0] * s, d[1], d[2]).normalize();
  y.set(n[0] * s, n[1], n[2]);
  y.addScaledVector(x, -y.dot(x)).normalize();
  z.crossVectors(x, y);
  return new T.Quaternion().setFromRotationMatrix(m.makeBasis(x, y, z));
};

export class Folds<K extends string> {
  private laid: Record<K, T.Quaternion[]>[];
  private names: K[];
  private first: K;
  /** `built`: how the bones lie in the model file, left wing, cloth facing up. The first shape is the one it starts from. */
  constructor(built: Dir[], shapes: Record<K, Shape>) {
    this.names = Object.keys(shapes) as K[];
    this.first = this.names[0];
    this.laid = [1, -1].map((s) => {
      const out = {} as Record<K, T.Quaternion[]>;
      for (const k of this.names) out[k] = built.map((rest, i) => frame(shapes[k][i][0], shapes[k][i][1], s).multiply(frame(rest, [0, 1, 0], s).invert()));
      return out;
    });
  }
  /** How bone `part` of wing `side` (0 left, 1 right) should stand in the body's space. */
  mix(out: T.Quaternion, side: number, part: number, weight: (k: K) => number) {
    const from = this.laid[side];
    let sum = 0;
    out.copy(from[this.first][part]);
    for (const k of this.names) {
      const v = clamp(weight(k));
      if (v < 0.01) continue;
      sum += v;
      out.slerp(from[k][part], v / sum);
    }
    return out;
  }
}
