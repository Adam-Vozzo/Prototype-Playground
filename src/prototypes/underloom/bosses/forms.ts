/**
 * Shapes for the Clay of clay.ts (which has a few plain ones of its own), for bodies that aren't hers: a curved sheet, an egg, a strand, a ring. Each is a piece of work that
 * can be put down after any row of points (Clay.knead), so that a body is never made in one frame.
 */
import * as T from 'three';
import type { Coat, Mason, P } from '../areas/mason';
import type { V3 } from '../game/types';
import { texture } from '../look/paint';
import type { Ring } from './fight';
import { Clay, type Slow } from './clay';

export type { Slow } from './clay';
const { clamp } = T.MathUtils;
export const tau = Math.PI * 2,
  v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mixed = (a: number, b: number, k: number) => tone.setHex(a).lerp(other.setHex(b), clamp(k, 0, 1)).getHex(),
  /** 1 in the middle, and soft on both sides. */
  hump = (x: number, w: number) => Math.exp(-((x / w) ** 2));
const tone = new T.Color(),
  other = new T.Color();

/** Clay that knows what it will want to be dyed with. */
class Dyed extends Clay {
  used = new Set<string>();
  lump(coat: Coat) {
    this.used.add(coat.tex ?? 'plain');
    return super.lump(coat);
  }
}
/** Have these sheets painted, one at a time, if nobody has yet. Mostly the worker has. */
export async function paint(ring: Pick<Ring, 'breath'>, names: Iterable<string>) {
  for (const name of names) {
    if (name === 'plain') continue;
    texture(name);
    await ring.breath?.();
  }
}
/** Model it a few milliseconds at a time, and hand it over as something that a boss moves about. */
export async function model(ring: Pick<Ring, 'm' | 'breath'>, work: (c: Clay) => Slow, m: Mason = ring.m) {
  const c = new Dyed(),
    breath = ring.breath && (() => ring.breath!());
  await c.knead(work(c), breath);
  await paint(ring, c.used);
  const part = c.cast(m);
  await breath?.();
  return part;
}

/** A curved sheet over u and v, 0..1 each: u to the right and v upwards, seen from outside. */
export function* sheet(c: Clay, nu: number, nv: number, coat: Coat, at: (u: number, v: number) => V3, o: { tint?: (u: number, v: number) => number; uv?: [number, number] | ((u: number, v: number) => [number, number]); nor?: (u: number, v: number) => V3 } = {}): Slow {
  const [eu, ev] = [0.06 / nu, 0.06 / nv],
    uv = typeof o.uv === 'function' ? o.uv : (u: number, v: number): [number, number] => [u * k[0], v * k[1]],
    k = Array.isArray(o.uv) ? o.uv : [1, 1],
    l = c.lump(coat),
    first = l.pos.length / 3,
    nor =
      o.nor ??
      ((u: number, v: number) => {
        // At an end there is only one side to measure from, and at a pole no width.
        const w = clamp(v, 0.004, 0.996),
          [a, b] = [Math.max(0, u - eu), Math.min(1, u + eu)],
          [d, e] = [Math.max(0, w - ev), Math.min(1, w + ev)];
        return at(b, w).sub(at(a, w)).cross(at(u, e).sub(at(u, d))).normalize();
      });
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) c.point(l, at(i / nu, j / nv), nor(i / nu, j / nv), ...uv(i / nu, j / nv), o.tint?.(i / nu, j / nv) ?? coat.tint ?? 0xffffff);
    yield;
  }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = first + j * (nu + 1) + i,
        q = k + nu + 1;
      l.index.push(k, k + 1, q + 1, k, q + 1, q);
    }
}
/** An egg round `c`, `r` to each side. `tint` is told which way a point looks. */
export function* egg(m: Clay, c: P, r: P, coat: Coat, o: { n?: number; tint?: (d: V3) => number; uv?: [number, number] } = {}): Slow {
  const n = o.n ?? 12,
    way = (u: number, v: number) => {
      const [a, e] = [u * tau, (v - 0.5) * Math.PI];
      return v3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    };
  yield* sheet(m, n, Math.max(4, n >> 1), coat, (u, v) => way(u, v).multiply(v3(...r)).add(v3(...c)), { uv: o.uv, tint: o.tint && ((u, v) => o.tint!(way(u, v))), nor: (u, v) => way(u, v).divide(v3(...r)).normalize() });
}
/** Which way is across and which is up, so far along a strand. */
const framed = (line: T.CatmullRomCurve3, out?: (t: number) => V3) => (t: number) => {
  const k = clamp(t, 0, 1),
    on = line.getTangent(k),
    s = on.clone().cross(out?.(k) ?? v3(0.01, 1, 0.02)).normalize();
  return { c: line.getPoint(k), s, q: on.cross(s) };
};
/** A strand along some points, as wide as `r` says from one end (0) to the other (1), and `flat` times as thick. It lies on whatever faces `out`. */
export function* strand(m: Clay, pts: V3[], r: number | ((t: number) => number), coat: Coat, o: { n?: number; bits?: number; flat?: number; out?: (t: number) => V3; tint?: (t: number, u: number) => number; uv?: [number, number]; closed?: boolean } = {}): Slow {
  const line = new T.CatmullRomCurve3(pts, o.closed),
    flat = o.flat ?? 1,
    frame = framed(line, o.out),
    n = o.n ?? 6,
    bits = o.bits ?? 8,
    wide = (t: number) => Math.max(0.002, typeof r === 'number' ? r : r(t)),
    // One frame for a whole row: finding one's place on a line is what takes the time.
    rows = new Map<number, ReturnType<typeof frame>>(),
    row = (v: number) => rows.get(v) ?? (rows.set(v, frame(v)), rows.get(v)!);
  yield* sheet(
    m,
    n,
    bits,
    coat,
    (u, v) => {
      const { c, s, q } = row(v),
        k = wide(v);
      return c.clone().addScaledVector(s, Math.cos(u * tau) * k).addScaledVector(q, Math.sin(u * tau) * k * flat);
    },
    {
      uv: o.uv,
      tint: o.tint && ((u, v) => o.tint!(v, u)),
      nor: (u, v) => {
        const { s, q } = row(v),
          h = 0.4 / bits,
          [a, b] = o.closed ? [v, v] : [Math.max(0, v - h), Math.min(1, v + h)],
          // How it swells and ends.
          slope = b > a ? (wide(b) - wide(a)) / Math.max(0.01, row(a).c.distanceTo(row(b).c)) : 0,
          on = s.clone().cross(q);
        return s.clone().multiplyScalar(Math.cos(u * tau) * flat).addScaledVector(q, Math.sin(u * tau)).normalize().addScaledVector(on, slope).normalize();
      },
    },
  );
}
/** A hoop round `c`, across `axis`. */
export function* hoop(m: Clay, c: V3, axis: V3, R: number, r: number, coat: Coat, o: { n?: number; bits?: number; flat?: number; tint?: (t: number, u: number) => number; uv?: [number, number] } = {}): Slow {
  const up = axis.clone().normalize(),
    s = up.clone().cross(Math.abs(up.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0)).normalize(),
    q = up.clone().cross(s);
  yield* strand(m, Array.from({ length: 12 }, (_, i) => c.clone().addScaledVector(s, Math.cos((i / 12) * tau) * R).addScaledVector(q, Math.sin((i / 12) * tau) * R)), r, coat, { bits: 24, ...o, closed: true, out: () => up });
}
