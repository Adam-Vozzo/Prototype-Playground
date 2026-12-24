/** Ribbons that follow things: a pin in flight, a scarf at full tilt. All in one draw. */
import * as T from 'three';
import { air, fogPars } from '../air';

const MAX = 10,
  LEN = 22,
  EVERY = 1 / 90;
interface Ribbon {
  on: boolean;
  held: boolean;
  what: T.Object3D | null;
  width: number;
  n: number;
  pts: Float32Array;
  color: T.Color;
}

export class Ribbons {
  mesh: T.Mesh;
  private geo = new T.BufferGeometry();
  private pos = new Float32Array(MAX * LEN * 6);
  private col = new Float32Array(MAX * LEN * 6);
  private all: Ribbon[] = Array.from({ length: MAX }, () => {
    return { on: false, held: false, what: null, width: 0, n: 0, pts: new Float32Array(LEN * 3), color: new T.Color() };
  });
  private clock = 0;
  private p = new T.Vector3();
  private side = new T.Vector3();
  private to = new T.Vector3();
  private dir = new T.Vector3();

  constructor(scene: T.Scene) {
    const index: number[] = [];
    for (let k = 0; k < MAX; k++)
      for (let i = 0; i < LEN - 1; i++) {
        const a = (k * LEN + i) * 2;
        index.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    this.geo.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
    this.geo.setAttribute('aCol', new T.BufferAttribute(this.col, 3).setUsage(T.DynamicDrawUsage));
    this.geo.setIndex(index);
    const m = new T.ShaderMaterial({
      uniforms: { ...air },
      side: T.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec3 aCol; varying vec3 vCol, vWorld;
        void main(){ vCol = aCol; vWorld = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vCol;
        ${fogPars}
        void main(){
          gl_FragColor = vec4(mix(airy(vCol), vCol, .5), 1.);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.Mesh(this.geo, m);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'ribbons';
    scene.add(this.mesh);
  }
  follow(what: T.Object3D, color: number, width: number) {
    const r = this.all.find((k) => !k.on) ?? this.all[0];
    r.on = r.held = true;
    r.what = what;
    r.width = width;
    r.n = 0;
    r.color.setHex(color);
    return {
      stop() {
        // Let go: it runs out by itself. The ribbon may have been taken for something else since.
        if (r.what === what) r.held = false;
      },
    };
  }
  update(dt: number, eye: T.Vector3) {
    this.clock += dt;
    const tick = this.clock > EVERY;
    if (tick) this.clock = 0;
    let any = false;
    for (let k = 0; k < MAX; k++) {
      const r = this.all[k];
      if (!r.on) continue;
      any = true;
      if (tick) this.pull(r);
      this.lay(r, k, eye);
    }
    this.mesh.visible = any;
    if (!any) return;
    this.geo.getAttribute('position').needsUpdate = true;
    this.geo.getAttribute('aCol').needsUpdate = true;
  }
  /** One more point at the front, or one fewer at the back. */
  private pull(r: Ribbon) {
    if (r.held && r.what) {
      r.what.getWorldPosition(this.p);
      r.pts.copyWithin(3, 0, (LEN - 1) * 3);
      this.p.toArray(r.pts, 0);
      r.n = Math.min(LEN, r.n + 1);
    } else if (--r.n < 2) {
      r.on = false;
      r.n = 0;
    }
  }
  private lay(r: Ribbon, k: number, eye: T.Vector3) {
    const { p, dir, side, to, pos, col } = this,
      last = Math.max(0, r.n - 1),
      f = r.pts;
    for (let i = 0; i < LEN; i++) {
      const j = Math.min(i, last),
        a = Math.max(0, j - 1) * 3,
        b = Math.min(last, j + 1) * 3,
        w = r.on ? r.width * 0.5 * (1 - j / Math.max(1, last)) ** 0.8 : 0;
      p.fromArray(f, j * 3);
      dir.set(f[a] - f[b], f[a + 1] - f[b + 1], f[a + 2] - f[b + 2]);
      side.crossVectors(dir, to.copy(eye).sub(p));
      if (side.lengthSq() > 1e-10) side.normalize();
      for (let s = 0; s < 2; s++) {
        const o = (k * LEN + i) * 6 + s * 3,
          e = s ? w : -w;
        pos[o] = p.x + side.x * e;
        pos[o + 1] = p.y + side.y * e;
        pos[o + 2] = p.z + side.z * e;
        r.color.toArray(col, o);
      }
    }
  }
  clear() {
    for (const r of this.all) {
      r.on = r.held = false;
      r.what = null;
    }
    this.pos.fill(0);
  }
  dispose() {
    this.geo.dispose();
    (this.mesh.material as T.Material).dispose();
    this.mesh.removeFromParent();
  }
}
