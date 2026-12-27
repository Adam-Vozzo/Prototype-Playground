import * as T from 'three';
import type { Palette, V3 } from '../game/types';
import type { Solids } from '../game/solids';
import { SUN, SUN_LATER } from './sun';

export interface Lamp {
  at: V3;
  color: T.Color;
  /** Reach in metres; fades to nothing there. */
  radius: number;
  power: number;
  /** Set to 0 at runtime to put a lamp out for characters (the baked walls keep their glow). */
  on: number;
  /** Made at run time (a fire): never baked; the nearest few light the scenery through `air.uLive`. */
  live?: boolean;
}
interface Feel {
  /** How open it is close by, and to the sky. */
  ao: number;
  open: number;
  r: number;
  g: number;
  b: number;
}
const probe = new T.Vector3(),
  hitN = new T.Vector3(),
  toLamp = new T.Vector3(),
  aim = new T.Vector3(),
  bounce = new T.Color(),
  tone = new T.Color(),
  ray = new T.Ray();
const cream = new T.Color(1, 0.93, 0.8),
  skyward = new T.Vector3(0.28, 0.9, 0.34).normalize(),
  up = new T.Vector3(0, 1, 0);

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
  /**
   * For baking one room by itself. `roofed`: nothing gets in from the sky even where a ray gets out, because the room stands
   * inside something. `plugs`: openings that are something else than sky, such as doorways.
   */
  roofed = false;
  plugs: T.Box3[] = [];
  private solids: Solids;
  private felt = new Map<number, Feel>();
  /** Two rays either side of the sun: their average is a penumbra. */
  private suns = [new T.Vector3(), new T.Vector3()];
  private sunTint = new T.Color();
  /** Only once the sun has gone on: where it used to stand. */
  private before: V3 | null = null;

  constructor(solids: Solids) {
    this.solids = solids;
  }
  set(p: Palette) {
    this.lamps = [];
    this.tone(p);
  }
  /** The colours alone. */
  tone(p: Palette) {
    this.felt.clear();
    this.sun.setHex(p.sun).multiplyScalar(p.sunPower);
    this.sunDir.fromArray(p.sunDir).normalize();
    this.ambient.setHex(p.ambient);
    this.ground.setHex(p.ground);
    this.shadow.setHex(p.shadow);
    const side = new T.Vector3().crossVectors(this.sunDir, up).normalize().multiplyScalar(0.05);
    this.suns[0].copy(this.sunDir).add(side).normalize();
    this.suns[1].copy(this.sunDir).sub(side).addScaledVector(up, 0.03).normalize();
    this.before = this.sunDir.distanceTo(aim.fromArray(SUN_LATER).normalize()) < 0.02 ? new T.Vector3().fromArray(SUN).normalize() : null;
    this.sunTint.copy(this.sun).multiply(this.ground);
  }
  lamp(at: V3, color: number, radius: number, power = 1): Lamp {
    const l: Lamp = { at: at.clone(), color: new T.Color(color), radius, power, on: 1 };
    this.lamps.push(l);
    return l;
  }
  /**
   * Feelers: short ones find corners, eaves and the feet of walls; those that point up also look for the sky.
   * Shared by everything that faces the same way within a hand's breadth, or small props would cost as much as a street. Not by what is `own`: that neither borrows nor lends.
   */
  private feel(o: V3, n: V3, rays: V3[], own: boolean): Feel {
    const at = (v: number) => (Math.round(v * 2.4) & 2047) >>> 0,
      key = (at(o.x) + at(o.y) * 2048) * 2048 + at(o.z) + (Math.round(n.x * 1.6 + 2) * 25 + Math.round(n.y * 1.6 + 2) * 5 + Math.round(n.z * 1.6 + 2)) * 2 ** 33;
    let f = own ? undefined : this.felt.get(key);
    if (f) return f;
    let near = 0,
      total = 0,
      sky = 0,
      skies = 0;
    bounce.setRGB(0, 0, 0);
    for (const r of rays) {
      const w = r.dot(n);
      if (w < 0.14) continue;
      total += w;
      const high = r.y > 0.25,
        d = this.solids.reach(o, r, high ? 16 : 3.2, hitN);
      if (high) skies += w;
      if (d < 0) {
        near += w;
        if (high && !this.closed(o, r)) sky += w;
        continue;
      }
      if (high) sky += w * 0.5 * (d / 16);
      near += w * Math.min(1, d / 2.4) ** 0.75;
      // A lit wall opposite hands some of its warmth across.
      const lit = hitN.dot(this.sunDir);
      if (lit > 0.1) add(bounce, this.sunTint, w * lit * Math.max(0, 1 - d / 5));
    }
    const k = total ? 1.5 / total : 0;
    f = { ao: total ? near / total : 1, open: skies ? sky / skies : 0.45, r: bounce.r * k, g: bounce.g * k, b: bounce.b * k };
    if (!own) this.felt.set(key, f);
    return f;
  }
  /** Does a ray that found nothing here still not reach the sky? */
  private closed(o: V3, dir: V3) {
    if (this.roofed) return true;
    ray.origin.copy(o);
    ray.direction.copy(dir);
    for (const p of this.plugs) if (ray.intersectBox(p, aim)) return true;
    return false;
  }
  /** Colour arriving at a wall vertex. `rays` are the feelers, evenly spread over the whole sphere. */
  bake(p: V3, n: V3, out: T.Color, rays: V3[], own = false): T.Color {
    const o = probe.copy(p).addScaledVector(n, 0.05),
      solids = this.solids,
      { ao, open, r, g, b } = this.feel(o, n, rays, own),
      deep = ao * ao * (1.45 - 0.45 * ao);
    // Shade is the zone's own dark, never grey.
    tone.copy(this.ground).lerp(this.ambient, (0.5 + 0.5 * n.y) * (0.35 + 0.65 * open));
    out.copy(this.shadow).multiplyScalar(0.55 * (0.4 + 0.6 * deep));
    add(out, tone, (0.18 + 0.82 * deep) * (0.6 + 0.4 * open));
    out.r += r;
    out.g += g;
    out.b += b;

    const s = n.dot(this.sunDir);
    if (s > 0.01 && !this.roofed) {
      let lit = !solids.shut(o, this.suns[0], 90) && !this.closed(o, this.suns[0]) ? 0.5 : 0;
      lit += !solids.shut(o, this.suns[1], 90) && !this.closed(o, this.suns[1]) ? 0.5 : 0;
      // The strip beside every shadow that was in the shade for eleven generations: it never bleached, so it is deeper than the rest.
      if (lit && this.before && solids.shut(o, this.before, 90)) lit *= 0.62;
      // A low sun still has to light a floor: grazing light counts for more than it should.
      if (lit) add(out, this.sun, Math.sqrt(s) * (0.6 + 0.4 * s) * lit * (0.55 + 0.45 * ao));
    }
    for (const l of this.lamps) {
      if (l.live) continue;
      const d = p.distanceTo(l.at);
      if (d > l.radius) continue;
      toLamp.copy(l.at).sub(p).divideScalar(d || 1);
      const c = n.dot(toLamp) * 0.8 + 0.2,
        t = d / l.radius,
        fall = (1 - t) ** 2 * (0.62 + 0.9 / (1 + d * d * 0.4)) * l.power;
      if (c * fall < 0.012) continue;
      if (d > 0.6 && solids.shut(o, toLamp, d - 0.45)) continue;
      add(out, warm(l.color, t), c * fall * (0.4 + 0.6 * ao));
    }
    // Soft shoulder: a pool of light fills up, it doesn't bleach.
    out.r /= 1 + out.r * 0.16;
    out.g /= 1 + out.g * 0.16;
    out.b /= 1 + out.b * 0.16;
    return out;
  }
  /** Light at a point in the air: `out` ambient, `key` the strongest light and `dir` where it comes from. */
  at(p: V3, out: T.Color, key: T.Color, dir: V3) {
    const roof = this.solids.reach(p, up, 14),
      open = roof < 0 ? (this.roofed ? 0.82 : 1) : 0.62 + 0.2 * (roof / 14);
    out.copy(this.ground).lerp(this.ambient, 0.62).multiplyScalar(open);
    add(out, this.shadow, 0.5);
    // With nothing else about, the sky still has a direction: shapes never go flat.
    key.copy(this.ambient).multiplyScalar(0.55 * open);
    dir.copy(skyward);
    let best = lum(key);
    if (!this.roofed && !this.solids.ray(p, this.sunDir, 70)) {
      key.copy(this.sun);
      dir.copy(this.sunDir);
      best = lum(this.sun);
    }
    for (const l of this.lamps) {
      if (l.on <= 0) continue;
      const d = p.distanceTo(l.at);
      if (d > l.radius) continue;
      const t = d / l.radius,
        k = (1 - t) ** 2 * (0.62 + 0.9 / (1 + d * d * 0.4)) * l.power * l.on,
        c = warm(l.color, t);
      add(out, c, k * 0.4);
      if (lum(c) * k > best) {
        best = lum(c) * k;
        key.copy(c).multiplyScalar(k);
        dir.copy(l.at).sub(p).normalize();
      }
    }
    // Never so dark that someone standing there is lost.
    const least = 0.16,
      l = lum(out);
    if (l < least) out.multiplyScalar(least / Math.max(0.02, l));
  }
  /** Fill the shader's slots with the live lamps that matter most from `eye`. */
  near(eye: V3, slots: { at: T.Vector4[]; color: V3[] }) {
    const n = slots.at.length;
    let used = 0;
    for (let i = 0; i < n; i++) slots.at[i].w = 0;
    for (const l of this.lamps) {
      if (!l.live || l.on <= 0) continue;
      const far = eye.distanceTo(l.at) - l.radius;
      // Keep the nearest: when full, replace the furthest slot.
      let slot = used < n ? used++ : -1;
      if (slot < 0) {
        let worst = far;
        for (let i = 0; i < n; i++) {
          const s = slots.at[i],
            d = aim.set(s.x, s.y, s.z).distanceTo(eye) - s.w;
          if (d > worst) {
            worst = d;
            slot = i;
          }
        }
        if (slot < 0) continue;
      }
      slots.at[slot].set(l.at.x, l.at.y, l.at.z, l.radius);
      slots.color[slot].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.power * l.on);
    }
  }
}
const lampTone = new T.Color();
/** Flame is cream at its heart and falls away into its own deeper colour. `t` is 0 at the lamp, 1 at its reach. */
function warm(c: T.Color, t: number) {
  const k = Math.min(1, t * 1.6);
  lampTone.copy(c).lerp(cream, 0.3 * (1 - k));
  lampTone.r *= 1 - k * 0.25 * (1 - c.r);
  lampTone.g *= 1 - k * 0.55 * (1 - c.g);
  lampTone.b *= 1 - k * 0.6 * (1 - c.b);
  return lampTone;
}
const lum = (c: T.Color) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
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
