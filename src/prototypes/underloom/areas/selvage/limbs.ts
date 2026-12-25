/** The town's lamps and shutters: things that move without being entities. Kit leaves their places (`Hooks`), this draws them. */
import * as T from 'three';
import type { Loom } from '../../game/game';
import type { Game, V3 } from '../../game/types';
import { worldMaterial } from '../../look/materials';
import { texture } from '../../look/paint';
import type { Mason } from '../mason';

interface Limb {
  at: V3;
  rest: T.Quaternion;
  /** Hinged leaves turn about their own y by `open` when the town is calm. Lamps have none and swing. */
  open: number;
  phase: number;
  first: number;
  count: number;
  glow: number[];
}
const OUT = new T.Vector3(0, 0, 1);
/**
 * One mesh for every lamp, another for every shutter. They are a few dozen verts each, so moving them on the
 * CPU costs less than a draw call apiece. Lit once from the bake, on the first frame after the walls are done.
 */
export class Limbs {
  private rest: number[] = [];
  private uv: number[] = [];
  private rgb: number[] = [];
  private index: number[] = [];
  private limbs: Limb[] = [];
  private mesh: T.Mesh | null = null;
  constructor(private tex: string) {}

  /** `build` draws the thing round its own hook or hinge. Only this batch's texture is kept. */
  add(m: Mason, x: number, y: number, z: number, open: number, build: () => void, phase = 0) {
    const part = m.part(build);
    const first = this.rest.length / 3,
      glow: number[] = [];
    part.node.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const g = o.geometry as T.BufferGeometry,
        base = this.rest.length / 3;
      const shine = (o.material as T.ShaderMaterial).uniforms.uGlow.value as number;
      this.rest.push(...g.getAttribute('position').array);
      this.uv.push(...g.getAttribute('uv').array);
      this.rgb.push(...g.getAttribute('color').array);
      for (const i of g.index!.array) this.index.push(base + i);
      for (let i = 0; i < g.getAttribute('position').count; i++) glow.push(shine);
      g.dispose();
    });
    part.skin.dispose();
    this.limbs.push({
      at: m.world(x, y, z),
      rest: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m.frame)),
      open,
      phase,
      first,
      count: this.rest.length / 3 - first,
      glow,
    });
  }
  private start(game: Game, parent: T.Object3D) {
    const g = new T.BufferGeometry(),
      light = (game as Loom).light,
      c = new T.Color(),
      n = new T.Vector3(),
      rays = [new T.Vector3(0, 1, 0), new T.Vector3(0.7, 0.4, 0.6), new T.Vector3(-0.7, 0.4, 0.6), new T.Vector3(0, 0.4, -0.9)];
    for (const l of this.limbs) {
      n.set(0, l.open ? 0.3 : 1, l.open ? 1 : 0).applyQuaternion(l.rest).normalize();
      light.bake(l.open ? l.at.clone().addScaledVector(n, 0.2) : l.at, n, c, rays);
      for (let i = 0; i < l.count; i++) {
        const k = (l.first + i) * 3,
          s = l.glow[i];
        for (const [j, v] of [c.r, c.g, c.b].entries()) this.rgb[k + j] *= v * (1 - s) + s;
      }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(this.rest.slice(), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(this.rest.length), 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
    // A lamp can hang in front of the camera; a door leaf is part of a wall.
    const thin = new Float32Array(this.rest.length / 3);
    for (const l of this.limbs) if (!l.open) thin.fill(1, l.first, l.first + l.count);
    g.setAttribute('thin', new T.BufferAttribute(thin, 1));
    g.setIndex(this.index);
    this.mesh = new T.Mesh(g, worldMaterial(texture(this.tex), { double: true, thin: true }));
    this.mesh.frustumCulled = false;
    this.mesh.name = 'limbs:' + this.tex;
    parent.add(this.mesh);
  }
  private q = new T.Quaternion();
  private plumb = new T.Quaternion();
  private e = new T.Euler();
  private last = -1;
  /** `sway` is how hard lamps swing in radians; `shut` 0..1 closes the leaves; `lean` is how far the town itself is out of true. */
  update(game: Game, parent: T.Object3D, sway: number, shut: number, lean = 0) {
    if (!this.mesh) this.start(game, parent);
    if (this.limbs[0]?.open && Math.abs(shut - this.last) < 0.001) return;
    this.last = shut;
    const at = this.mesh!.geometry.getAttribute('position') as T.BufferAttribute,
      out = at.array as Float32Array,
      v = new T.Vector3(),
      t = game.time;
    for (const l of this.limbs) {
      if (l.open) {
        // Leaves don't all shut together: somebody always notices late.
        const late = Math.min(1, Math.max(0, shut * 1.6 - (l.phase % 1) * 0.6));
        this.e.set(0, l.open * (1 - late) + Math.sin(t * 9 + l.phase * 9) * 0.05 * late * (1 - late) * 4, 0);
      } else this.e.set(Math.sin(t * 1.7 + l.phase) * sway, 0, Math.cos(t * 1.45 + l.phase * 1.7) * sway * 0.8);
      this.q.setFromEuler(this.e).premultiply(l.rest);
      // Lamps hang straight down whatever the town does.
      if (lean && !l.open) this.q.premultiply(this.plumb.setFromAxisAngle(OUT, -lean));
      for (let i = l.first; i < l.first + l.count; i++) {
        v.set(this.rest[i * 3], this.rest[i * 3 + 1], this.rest[i * 3 + 2]).applyQuaternion(this.q).add(l.at);
        v.toArray(out, i * 3);
      }
    }
    at.needsUpdate = true;
  }
}
