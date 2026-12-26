import * as T from 'three';
import type { Rig, RigMaker, RigState, V3 } from '../../game/types';
import { Skin } from '../../look/materials';
import { random } from '../../look/paint';
import { clamp, mix } from './kit';

/** What the brain tells it. */
export interface Spark extends Rig {
  /** What it has its mind on, and how nearly that is made up: at 1 every end of it points there. */
  aim: V3 | null;
  tight: number;
  /** 0 spent .. 1 full. */
  charge: number;
}
const LOOPS = 34,
  ENDS = 6,
  BITS = 6;

/**
 * The Filament: lightning, wound on a bent needle for want of anywhere better. The needle is dark, so that it can be seen on a bright sky; the
 * rest is pale thread that stands off it, with loose ends that feel about. Before it goes, the winding pulls tight and all the ends point one way.
 */
const filament: RigMaker = async (seed = 1, size) => {
  const rand = random(seed * 7919 + 13),
    scale = size ?? 1,
    node = new T.Group(),
    skin = new Skin();

  // The needle.
  const needle = new T.Group();
  {
    const at: number[] = [],
      tint: number[] = [],
      index: number[] = [];
    const rings: [number, number, number, number][] = [
      [0.07, 0.2, 0.004, 0.5], [0.03, 0.12, 0.013, 0.34], [0, 0.03, 0.017, 0.3], [-0.01, -0.08, 0.018, 0.3], [0, -0.19, 0.017, 0.3], [0.015, -0.225, 0.028, 0.42], [0.03, -0.275, 0.026, 0.42], [0.04, -0.3, 0.008, 0.5],
    ];
    rings.forEach(([x, z, r, v], i) => {
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5;
        // The eye end is beaten flat.
        at.push(x + Math.cos(a) * r, Math.sin(a) * r * (i > 4 ? 0.45 : 1), z);
        const c = v * (0.8 + 0.4 * Math.sin(a));
        tint.push(c * 0.4, c * 0.41, c * 0.52);
      }
      if (i) for (let k = 0; k < 5; k++) {
        const a = (i - 1) * 5 + k,
          b = (i - 1) * 5 + ((k + 1) % 5);
        index.push(a, a + 5, b, b, a + 5, b + 5);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Array((at.length / 3) * 2).fill(0), 2));
    g.setIndex(index);
    g.computeVertexNormals();
    needle.add(new T.Mesh(g, skin.material(null)));
  }
  node.add(needle);

  // What is wound on it, and its loose ends: one mesh, moved by hand.
  const count = (LOOPS + ENDS * BITS) * 3,
    at = new Float32Array(count * 3),
    tint = new Float32Array(count * 3),
    index: number[] = [];
  const string = (from: number, n: number) => {
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < 3; k++) {
        const a = (from + i) * 3 + k,
          b = (from + i) * 3 + ((k + 1) % 3);
        index.push(a, b, a + 3, b, b + 3, a + 3);
      }
  };
  string(0, LOOPS);
  for (let e = 0; e < ENDS; e++) string(LOOPS + e * BITS, BITS);
  const geo = new T.BufferGeometry(),
    place = new T.BufferAttribute(at, 3).setUsage(T.DynamicDrawUsage),
    color = new T.BufferAttribute(tint, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', place);
  geo.setAttribute('color', color);
  geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(count * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(count * 2), 2));
  geo.setIndex(index);
  const light = new T.Mesh(geo, skin.material(null, { glow: 1 }));
  light.frustumCulled = false;
  light.matrixAutoUpdate = false;
  node.add(light);

  const ends = Array.from({ length: ENDS }, () => ({ dir: new T.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(), want: new T.Vector3(0, 1, 0), wait: 0, long: 0.3 + 0.25 * rand(), off: rand() * 20 }));
  const p = new T.Vector3(),
    d = new T.Vector3(),
    side = new T.Vector3(),
    over = new T.Vector3(),
    mid = new T.Vector3(),
    q = new T.Quaternion(),
    Z = new T.Vector3(0, 0, 1);
  // Bends slowly between one crooked shape and the next: it must fizz without flickering.
  const kink = (k: number, t: number) => {
    const i = Math.floor(t),
      f = t - i,
      s = (n: number) => {
        const v = Math.sin((n + k * 17.3 + seed * 0.013) * 127.1) * 43758.5453;
        return (v - Math.floor(v)) * 2 - 1;
      };
    return mix(s(i), s(i + 1), f * f * (3 - 2 * f));
  };
  let tick = rand() * 50,
    pull = 0,
    full = 1,
    spin = rand() * 6;
  const paint = (o: number, k: number) => {
    // White in the middle, blue at the ends, and hardly anything when it is spent.
    const v = 0.35 + 0.65 * full;
    tint[o] = mix(1, 0.56, k) * v;
    tint[o + 1] = mix(1, 0.72, k) * v;
    tint[o + 2] = mix(0.98, 1, k) * mix(0.75, 1, full);
  };
  const ring = (i: number, thick: number, k: number) => {
    side.set(d.y, d.z, d.x).cross(d).normalize();
    over.crossVectors(d, side);
    for (let j = 0; j < 3; j++) {
      const a = (j * Math.PI * 2) / 3,
        o = (i * 3 + j) * 3;
      at[o] = p.x + (side.x * Math.cos(a) + over.x * Math.sin(a)) * thick;
      at[o + 1] = p.y + (side.y * Math.cos(a) + over.y * Math.sin(a)) * thick;
      at[o + 2] = p.z + (side.z * Math.cos(a) + over.z * Math.sin(a)) * thick;
      paint(o, k);
    }
  };
  const mouth = new T.Object3D();
  node.add(mouth);

  const rig: Spark = {
    node,
    skin,
    mouth,
    eye: mouth,
    size: { radius: 0.24 * scale, height: 0.44 * scale, length: 0.6 * scale },
    aim: null,
    tight: 0,
    charge: 1,
    update(s: RigState) {
      const dt = Math.min(s.dt, 1 / 20);
      tick += dt;
      pull += (rig.tight - pull) * (1 - Math.exp(-dt * 16));
      full += (rig.charge - full) * (1 - Math.exp(-dt * 3));
      mid.copy(s.pos).y += 0.22 * scale + 0.05 * Math.sin(tick * 2.3) * (1 - pull);
      node.worldToLocal(p.copy(mid));
      needle.position.copy(p);
      mouth.position.copy(p);
      // It turns over and over, until it doesn't.
      spin += dt * (1.5 + 3 * full) * (1 - pull);
      const aim = rig.aim ? d.subVectors(rig.aim, mid).normalize() : null;
      q.setFromAxisAngle(over.set(0.35, 1, 0.2).normalize(), spin);
      node.getWorldQuaternion(needle.quaternion).invert();
      if (aim && pull > 0.02) q.slerp(new T.Quaternion().setFromUnitVectors(Z, aim), clamp(pull * 1.3));
      needle.quaternion.multiply(q);
      needle.scale.setScalar(scale);
      // The winding: a fat loose skein, or a tight reel.
      const wide = scale * mix(0.17 + 0.05 * full, 0.045, pull),
        run = scale * mix(0.13, 0.2, pull);
      let i = 0;
      const wrap = (k: number, out: T.Vector3) => {
        const a = k * 5.5 * Math.PI * 2 + tick * mix(1.2, 14, pull),
          r = wide * (1 + (0.42 * kink(1, tick * 2.6 + k * 11) + 0.25 * Math.sin(k * 40)) * (1 - pull));
        return out.set(Math.cos(a) * r, Math.sin(a) * r, (k - 0.5) * 2 * run + 0.05 * scale * kink(2, tick * 2.2 + k * 7) * (1 - pull)).applyQuaternion(q).add(mid);
      };
      for (; i < LOOPS; i++) {
        const k = i / (LOOPS - 1);
        wrap(k, p);
        d.copy(wrap(k + 0.01, side)).sub(p).normalize();
        ring(i, scale * 0.0085 * (0.6 + 0.4 * full) * (k < 0.03 || k > 0.97 ? 0.2 : 1), 0.25 + 0.2 * Math.sin(k * 30));
      }
      ends.forEach((e, n) => {
        if ((e.wait -= dt) < 0) {
          e.wait = 0.35 + 0.9 * rand();
          e.want.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
          // They feel towards metal before the rest of it has noticed.
          if (aim && rand() < 0.5) e.want.lerp(d.subVectors(rig.aim!, mid).normalize(), 0.7).normalize();
        }
        side.copy(e.want);
        if (rig.aim && pull > 0.05) side.lerp(d.subVectors(rig.aim, mid).normalize(), clamp(pull * 1.2)).normalize();
        e.dir.lerp(side, 1 - Math.exp(-dt * mix(5, 20, pull))).normalize();
        const long = scale * e.long * mix(0.55 + 0.45 * full, 1.55, pull),
          fan = mix(0.12, 0.05, pull) * scale,
          a = (n / ENDS) * 6.283 + spin;
        const bit = (k: number, out: T.Vector3) => {
          out.copy(e.dir).multiplyScalar(wide * 0.8 + long * k).add(mid);
          const w = Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5) * fan;
          out.x += w * (kink(n + 5, tick * 3 + k * 9) + pull * 1.4 * Math.cos(a));
          out.y += w * (kink(n + 15, tick * 3 + k * 9) + pull * 1.4 * Math.sin(a));
          out.z += w * (kink(n + 25, tick * 3 + k * 9) + pull * 1.4 * Math.sin(a + 2));
          return out;
        };
        for (let b = 0; b < BITS; b++, i++) {
          const k = b / (BITS - 1);
          bit(k, p);
          d.copy(bit(k + 0.05, side)).sub(p).normalize();
          ring(i, scale * mix(0.012, 0.0025, k) * (0.6 + 0.4 * full), k);
        }
      });
      place.needsUpdate = color.needsUpdate = true;
      // Worked out where it is, so whatever the node does has to be taken off again.
      light.matrix.copy(node.matrixWorld).invert();
      light.updateMatrixWorld(true);
      needle.updateMatrixWorld(true);
    },
    flash: (v) => skin.flash(v),
    dispose() {
      geo.dispose();
      (needle.children[0] as T.Mesh).geometry.dispose();
      skin.dispose();
    },
  };
  return rig;
};
export default filament;
