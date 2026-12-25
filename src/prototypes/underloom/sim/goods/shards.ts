import * as T from 'three';
import type { Game, V3 } from '../../game/types';
import { root } from '../../game/bus';
import type { Loom } from '../../game/game';
import { air, fogPars } from '../../look/materials';

const MAX = 110;
interface Bit {
  at: V3;
  v: V3;
  spin: V3;
  turn: T.Euler;
  size: V3;
  floor: number;
  life: number;
  /** Its colour whole, and 0..1 how far that has gone out of it. */
  color: T.Color;
  dead: number;
}
/** Broken pottery, splinters and glass. One draw call for all of it. */
export class Shards {
  mesh: T.InstancedMesh;
  private bits: Bit[] = [];
  private next = 0;
  private game: Loom;
  private ambient = new T.Color();
  private key = new T.Color();
  private dir = new T.Vector3(0, 1, 0);

  constructor(game: Game) {
    this.game = game as Loom;
    const g = new T.TetrahedronGeometry(0.62);
    g.computeVertexNormals();
    const mat = new T.ShaderMaterial({
      uniforms: { ...air, uAmbient: { value: this.ambient }, uKey: { value: this.key }, uKeyDir: { value: this.dir } },
      vertexShader: /* glsl */ `
        varying vec3 vCol, vN, vWorld;
        void main(){
          vCol = instanceColor;
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
          vWorld = w.xyz;
          vN = mat3(instanceMatrix) * normal;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vCol, vN;
        uniform vec3 uAmbient, uKey, uKeyDir;
        ${fogPars}
        void main(){
          vec3 n = normalize(vN);
          vec3 c = vCol * (uAmbient * (.75 + .25 * n.y) + uKey * smoothstep(-.3, .9, dot(n, uKeyDir)));
          gl_FragColor = vec4(airy(c), 1.);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.InstancedMesh(g, mat, MAX);
    this.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    for (let i = 0; i < MAX; i++) {
      this.bits.push({ at: new T.Vector3(), v: new T.Vector3(), spin: new T.Vector3(), turn: new T.Euler(), size: new T.Vector3(), floor: 0, life: 0, color: new T.Color(), dead: 1 });
      this.mesh.setMatrixAt(i, zero);
    }
    this.game.scene.add(this.mesh);
  }
  /** They go the way of `push`, end over end. `long` stretches bits into splinters. */
  burst(at: V3, push: V3, colors: number[], n: number, size: number, long = 1) {
    const h = this.game.solids.ray(at, down, 12),
      floor = h ? h.point.y : at.y - 12,
      r = Math.random,
      hard = Math.hypot(push.x, push.z),
      fling = Math.min(1, 7 / (hard || 1)) * 0.85,
      loose = hard > 1.5 ? 2.6 : 5;
    this.game.light.at(at, this.ambient, this.key, this.dir);
    for (let i = 0; i < n; i++) {
      const k = this.next++ % MAX,
        b = this.bits[k],
        s = size * (0.5 + r());
      b.at.set(at.x + (r() - 0.5) * size * 2, at.y + (r() - 0.3) * size * 2, at.z + (r() - 0.5) * size * 2);
      const go = fling * (0.45 + r() * 0.9),
        tumble = hard > 1.5 ? (10 + r() * 12) / hard : 0;
      b.v.set((r() - 0.5) * loose + push.x * go, 1.5 + r() * 3.5, (r() - 0.5) * loose + push.z * go);
      b.spin.set((r() - 0.5) * 12 + push.z * tumble, (r() - 0.5) * 20, (r() - 0.5) * 12 - push.x * tumble);
      b.turn.set(r() * 6, r() * 6, r() * 6);
      b.size.set(s, s * 0.35, s * long);
      b.floor = floor + s * 0.12;
      b.life = 4 + r() * 3;
      b.color.setHex(colors[(r() * colors.length) | 0]).multiplyScalar(0.8 + r() * 0.3);
      b.dead = 0;
      this.mesh.setColorAt(k, b.color);
    }
    this.mesh.instanceColor!.needsUpdate = true;
  }
  step(dt: number) {
    let any = false,
      paint = false;
    for (let i = 0; i < MAX; i++) {
      const b = this.bits[i];
      if (b.life <= 0) continue;
      any = true;
      b.life -= dt;
      // Bright as it breaks, dull by the time it lies still: nobody should try to pick it up.
      if (b.dead < 1) {
        b.dead = Math.min(1, b.dead + dt * 1.6);
        this.mesh.setColorAt(i, tint.copy(b.color).multiplyScalar(1 - 0.55 * b.dead));
        paint = true;
      }
      b.v.y -= 26 * dt;
      b.at.addScaledVector(b.v, dt);
      if (b.at.y < b.floor) {
        b.at.y = b.floor;
        if (b.v.y < -1.5) {
          b.v.y *= -0.32;
          b.spin.multiplyScalar(0.5);
        } else b.v.y = 0;
        b.v.x *= 1 - Math.min(1, dt * 9);
        b.v.z *= 1 - Math.min(1, dt * 9);
        b.spin.multiplyScalar(1 - Math.min(1, dt * 12));
        b.turn.x *= 1 - Math.min(1, dt * 10);
        b.turn.z *= 1 - Math.min(1, dt * 10);
      }
      b.turn.x += b.spin.x * dt;
      b.turn.y += b.spin.y * dt;
      b.turn.z += b.spin.z * dt;
      const shrink = Math.min(1, b.life / 0.8);
      m.compose(b.at, q.setFromEuler(b.turn), v.copy(b.size).multiplyScalar(Math.max(0.0001, shrink)));
      this.mesh.setMatrixAt(i, m);
    }
    this.mesh.visible = any;
    if (any) this.mesh.instanceMatrix.needsUpdate = true;
    if (paint) this.mesh.instanceColor!.needsUpdate = true;
  }
  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as T.Material).dispose();
    this.mesh.dispose();
    this.mesh.removeFromParent();
  }
}
const down = new T.Vector3(0, -1, 0),
  m = new T.Matrix4(),
  q = new T.Quaternion(),
  v = new T.Vector3(),
  tint = new T.Color(),
  zero = new T.Matrix4().makeScale(0, 0, 0);

const all = new WeakMap<Game, Shards>();
export function shards(game: Game): Shards {
  game = root(game);
  let s = all.get(game);
  if (!s) {
    all.set(game, (s = new Shards(game)));
    game.signal.addEventListener('abort', () => s!.dispose(), { once: true });
  }
  return s;
}
