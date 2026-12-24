import * as T from 'three';
import type { Fx, Game } from '../game/types';

/** Stand-in particles: little squares. The look agent replaces this with the real thing. */
export function makeFx(scene: T.Scene): Fx & { dispose(): void } {
  const N = 600;
  const geo = new T.BufferGeometry();
  const pos = new Float32Array(N * 3).fill(-999),
    col = new Float32Array(N * 3);
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  const mat = new T.PointsMaterial({ size: 0.09, vertexColors: true });
  const points = new T.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  const bits = Array.from({ length: N }, () => ({ v: new T.Vector3(), life: 0 }));
  let at = 0;
  const c = new T.Color();
  return {
    burst(_name, p, o = {}) {
      c.setHex(o.color ?? 0xe6dcc0);
      for (let i = 0; i < (o.count ?? 10); i++) {
        at = (at + 1) % N;
        pos.set([p.x, p.y, p.z], at * 3);
        col.set([c.r, c.g, c.b], at * 3);
        const s = o.speed ?? 2.5;
        bits[at].v.set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(s * 2);
        if (o.dir) bits[at].v.addScaledVector(o.dir, s);
        bits[at].life = 0.4 + Math.random() * 0.4;
      }
    },
    word() {},
    decal() {},
    arc() {},
    update(dt: number, _game: Game) {
      for (let i = 0; i < N; i++) {
        const b = bits[i];
        if (b.life <= 0) continue;
        if ((b.life -= dt) <= 0) {
          pos[i * 3 + 1] = -999;
          continue;
        }
        b.v.y -= 12 * dt;
        pos[i * 3] += b.v.x * dt;
        pos[i * 3 + 1] += b.v.y * dt;
        pos[i * 3 + 2] += b.v.z * dt;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      points.removeFromParent();
    },
  };
}
