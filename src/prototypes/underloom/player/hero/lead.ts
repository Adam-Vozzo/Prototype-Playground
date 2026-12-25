import * as T from 'three';
import type { Skin } from '../../look/materials';
import { damp } from './pose';
import type { Joints } from './model';

const grey = 0x6b7076,
  dull = 0x4b4f55,
  brass = 0xb98f4e;

/** Two slabs of lead with a strap over each. Buckled on under water, gone again on the way up. */
export class Lead {
  private soles: T.Mesh[];
  private geo: T.BufferGeometry;
  private on = 0;
  constructor(j: Joints, skin: Skin) {
    this.geo = sole();
    const paint = skin.material(null);
    this.soles = [j.footL, j.footR].map((foot) => {
      const m = new T.Mesh(this.geo, paint);
      m.visible = false;
      foot.add(m);
      return m;
    });
  }
  update(dt: number, on: boolean) {
    this.on += ((on ? 1 : 0) - this.on) * damp(on ? 22 : 12, dt);
    for (const m of this.soles) {
      m.visible = this.on > 0.05;
      // They land on the boot with a little too much of themselves.
      m.scale.setScalar(on ? 1 + 0.35 * Math.sin(Math.min(1, this.on) * Math.PI) : this.on);
    }
  }
  dispose() {
    for (const m of this.soles) m.removeFromParent();
    this.geo.dispose();
  }
}
function sole(): T.BufferGeometry {
  const pos: number[] = [],
    col: number[] = [],
    c = new T.Color();
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, hue: number, taper = 1) => {
    const at = (i: number, j: number, k: number) => {
      const s = j ? taper : 1;
      return [x + (i - 0.5) * w * s, y + j * h, z + (k - 0.5) * d * s];
    };
    const faces: [number, number, number][][] = [
      [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
      [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
      [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
      [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
      [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
      [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
    ];
    faces.forEach((f, n) => {
      const p = f.map((v) => at(...v));
      for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...p[i]);
      c.setHex(hue).multiplyScalar([1, 0.72, 0.85, 0.85, 1.2, 0.5][n]);
      for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b);
    });
  };
  // In the foot's space: ankle at the origin, toes to +Z.
  slab(0, -0.105, 0.04, 0.135, 0.05, 0.25, grey, 0.92);
  slab(0, -0.125, 0.045, 0.115, 0.022, 0.22, dull);
  slab(0, -0.058, 0.09, 0.128, 0.06, 0.04, dull, 0.85);
  slab(0.045, -0.02, 0.112, 0.034, 0.03, 0.012, brass);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}
