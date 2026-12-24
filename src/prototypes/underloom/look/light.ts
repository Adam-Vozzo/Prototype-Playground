import * as T from 'three';
import type { Palette, V3 } from '../game/types';
import type { Solids } from '../game/solids';

export interface Lamp {
  at: V3;
  color: T.Color;
  /** Reach in metres; fades to nothing there. */
  radius: number;
  power: number;
  /** Set to 0 at runtime to put a lamp out for characters (the baked walls keep their glow). */
  on: number;
}
const probe = new T.Vector3();

/**
 * All light in the game. Walls take it once, into their vertex colours (Mason.finish).
 * Things that move sample it every few frames with `at()`.
 */
export class Light {
  lamps: Lamp[] = [];
  sun = new T.Color();
  sunDir = new T.Vector3(0.4, 0.8, 0.3);
  ambient = new T.Color();
  ground = new T.Color();
  shadow = new T.Color();
  private solids: Solids;
  constructor(solids: Solids) {
    this.solids = solids;
  }
  set(p: Palette) {
    this.lamps = [];
    this.sun.setHex(p.sun).multiplyScalar(p.sunPower);
    this.sunDir.fromArray(p.sunDir).normalize();
    this.ambient.setHex(p.ambient);
    this.ground.setHex(p.ground);
    this.shadow.setHex(p.shadow);
  }
  lamp(at: V3, color: number, radius: number, power = 1): Lamp {
    const l = { at: at.clone(), color: new T.Color(color), radius, power, on: 1 };
    this.lamps.push(l);
    return l;
  }
  /** Colour arriving at a wall vertex. */
  bake(p: V3, n: V3, out: T.Color, rays: V3[]): T.Color {
    const o = probe.copy(p).addScaledVector(n, 0.04);
    // Short feelers find corners, eaves and the feet of walls.
    let open = 0,
      total = 0;
    for (const r of rays) {
      const w = r.dot(n);
      if (w < 0.12) continue;
      total += w;
      const h = this.solids.ray(o, r, 2.6);
      open += w * (h ? Math.min(1, h.distance / 2.6) ** 0.8 : 1);
    }
    const ao = total ? open / total : 1;
    const sky = 0.5 + 0.5 * n.y;
    out.copy(this.ground).lerp(this.ambient, sky).multiplyScalar(0.36 + 0.64 * ao);
    const s = n.dot(this.sunDir);
    if (s > 0 && !this.solids.ray(o, this.sunDir, 90)) add(out, this.sun, s * (0.6 + 0.4 * ao));
    for (const l of this.lamps) {
      const d = p.distanceTo(l.at);
      if (d > l.radius) continue;
      const dir = new T.Vector3().copy(l.at).sub(p).divideScalar(d || 1);
      const c = n.dot(dir) * 0.75 + 0.25;
      if (c <= 0) continue;
      const fall = (1 - d / l.radius) ** 2;
      if (d > 0.5 && this.solids.ray(o, dir, d - 0.35)) continue;
      add(out, l.color, c * fall * l.power);
    }
    return out;
  }
  /** Light at a point in the air: `out` ambient, `key` the strongest light and `dir` where it comes from. */
  at(p: V3, out: T.Color, key: T.Color, dir: V3) {
    out.copy(this.ground).lerp(this.ambient, 0.6);
    key.setRGB(0, 0, 0);
    dir.copy(this.sunDir);
    let best = 0;
    if (!this.solids.ray(p, this.sunDir, 70)) {
      key.copy(this.sun);
      best = this.sun.r + this.sun.g + this.sun.b;
    }
    for (const l of this.lamps) {
      if (!l.on) continue;
      const d = p.distanceTo(l.at);
      if (d > l.radius) continue;
      const k = (1 - d / l.radius) ** 2 * l.power * l.on;
      add(out, l.color, k * 0.45);
      const power = (l.color.r + l.color.g + l.color.b) * k;
      if (power > best) {
        best = power;
        key.copy(l.color).multiplyScalar(k);
        dir.copy(l.at).sub(p).normalize();
      }
    }
  }
}
function add(a: T.Color, b: T.Color, k: number) {
  a.r += b.r * k;
  a.g += b.g * k;
  a.b += b.b * k;
}
/** Evenly spread unit vectors. */
export function sphere(n: number): V3[] {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n,
      a = i * 2.39996,
      r = Math.sqrt(1 - y * y);
    return new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  });
}
