import * as T from 'three';
import type { Skin } from '../../look/materials';
import type { Joints } from './model';
import type { Scene } from './acting';

const dark = 0x3e4a5c,
  pale = 0xe9e2cf,
  rust = 0xb1583a;

/** One long feather off the Old Kite, cut on the slant and sewn in the hat. It stands up when it is used. */
export class Feather {
  private node = new T.Group();
  private geo: T.BufferGeometry;
  private lean = 0;
  private speed = 0;
  constructor(j: Joints, skin: Skin) {
    this.geo = cut();
    this.node.add(new T.Mesh(this.geo, skin.material(null, { double: true })));
    this.node.position.set(0.13, 0.06, -0.06);
    this.node.scale.setScalar(1.3);
    this.node.visible = false;
    j.hat.add(this.node);
  }
  update(dt: number, on: boolean, s: Scene) {
    this.node.visible = on;
    if (!on) return;
    // Swept back by going forward, up by falling, straight up for a jump off nothing.
    const want = s.flip < 0.3 ? -0.5 : T.MathUtils.clamp(s.vel.z * 0.07 + s.vel.y * 0.05, -0.55, 0.7);
    this.speed += ((want - this.lean) * 190 - this.speed * 11) * Math.min(dt, 0.03);
    this.lean += this.speed * Math.min(dt, 0.03);
    this.node.rotation.set(-0.5 - this.lean, 0.75, -0.34 + 0.03 * Math.sin(s.time * 5), 'YXZ');
  }
  dispose() {
    this.node.removeFromParent();
    this.geo.dispose();
  }
}
function cut(): T.BufferGeometry {
  const pos: number[] = [],
    col: number[] = [],
    c = new T.Color();
  const tri = (a: number[], b: number[], d: number[], hue: number, k = 1) => {
    pos.push(...a, ...b, ...d);
    c.setHex(hue).multiplyScalar(k);
    for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b);
  };
  // Seven vanes a side on a quill that curves back, barred dark and pale.
  const quill = (k: number) => [0, 0.42 * k, -0.11 * k * k];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const k0 = 0.14 + (0.86 * i) / n,
      k1 = 0.14 + (0.86 * (i + 1)) / n,
      w = (k: number) => 0.062 * Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.86 + 0.25);
    const hue = i === n - 1 ? rust : i % 2 ? pale : dark;
    for (const s of [1, -1]) {
      const a = quill(k0),
        b = quill(k1),
        out = [s * w(k0) * (s > 0 ? 1 : 0.7), a[1] + 0.035, a[2] - 0.012],
        out1 = [s * w(k1) * (s > 0 ? 1 : 0.7), b[1] + 0.03, b[2] - 0.012];
      tri(a, out, b, hue, s > 0 ? 1 : 0.78);
      tri(b, out, i === n - 1 ? b : out1, hue, s > 0 ? 1.08 : 0.85);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = quill(i / 4),
      b = quill((i + 1) / 4),
      r = 0.007;
    tri([-r, a[1], a[2] + 0.004], [r, a[1], a[2] + 0.004], [0, b[1], b[2] + 0.004], pale, 0.8);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}
