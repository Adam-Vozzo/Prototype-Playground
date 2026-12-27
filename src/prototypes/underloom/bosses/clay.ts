/**
 * For heads, hands, bellies, ropes: whatever is round or soft and that a boss moves about. The mason builds of flat faces, which is right
 * for walls; this models curved sheets with their own normals, so that light goes over them as over skin and wool, and neighbours share
 * their points, so that it costs a quarter.
 *
 *   function* face(c: Clay): Slow {
 *     yield* egg(c, [0, 1, 0], [0.5, 0.6, 0.5], { tex: 'plain', cell: 99, solid: false }, { tint: (d) => mixed(PALE, RED, d.z) });
 *     yield* strand(c, points, (t) => 0.1 * (1 - t), wool, { out: () => v3(0, 0, 1) });
 *   }
 *   const head = await model(ring, face); // head.node is moved about, head.skin.flash(1) as with any part
 *
 * - `sheet` is any surface over u and v; `egg` a ball that swells (`bump`) and may stop short (`from`, `to`); `strand` a tube along points,
 *   and `hoop` one that closes round an axis; `turned` comes off a lathe.
 * - One mesh and one draw for each texture used, on the shader that everything else has: nothing to warm up. `glow` counts for all of it.
 * - `model` stops after each row of points and lets the game draw. Keep it so: no long loops between two yields. `ring.breath` only
 *   answers while the room is being made; what is built later gets no pauses, and has to be small.
 * - A strand's `out` says which way its broad side faces. Never along the strand itself: there it would twist.
 * - For what has bones, take a `new Clay()` and `knead` it, say what the next things hang on, and `dress` the skeleton instead of casting:
 *   `const { i, from } = rest(bones, 'Head')`, `c.hang(from, () => [i, i, 0])`, then model in that bone's own frame, and at last
 *   `c.dress(rig.skin, bones)`.
 */
import * as T from 'three';
import type { Coat, Mason, P } from '../areas/mason';
import type { V3 } from '../game/types';
import type { Skin } from '../look/materials';
import { texture, type TextureName } from '../look/paint';
import type { Ring } from './fight';

const { clamp, lerp } = T.MathUtils,
  tone = new T.Color(),
  other = new T.Color();
export const tau = Math.PI * 2,
  v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mixed = (a: number, b: number, k: number) => tone.setHex(a).lerp(other.setHex(b), clamp(k, 0, 1)).getHex(),
  /** A soft hill, 1 in the middle and gone at twice `w`. */
  bell = (x: number, w: number) => Math.exp(-((x / w) ** 2));

/** A piece of work that can be put down after any row of points, and taken up again in the next frame. */
export type Slow = Generator<void, void>;
/** What a point hangs on: a bone, another, and how much of it (0..1) on the other. */
export type Hold = [bone: number, other: number, share: number];
interface Lump {
  glow: number;
  pos: number[];
  nor: number[];
  uv: number[];
  rgb: number[];
  index: number[];
  bones: number[];
  shares: number[];
}
/** Where a bone was, and how it was turned, when the skeleton was made: what hangs on it alone is modelled in there. */
export function rest(bones: T.Skeleton, name: string) {
  const i = bones.bones.findIndex((b) => b.name === name);
  if (i < 0) throw new Error(`no bone "${name}"`);
  return { i, from: bones.boneInverses[i].clone().invert() };
}
/** What it is modelled in. One lump, and one draw, for each sort of cloth. */
export class Clay {
  /** By the texture each is dyed with. */
  lumps = new Map<TextureName, Lump>();
  private tone = new T.Color();
  private from: T.Matrix4 | null = null;
  private to: ((p: V3) => Hold) | null = null;
  private p = v3();
  private n = v3();
  /** From here on: `from` is the frame it is modelled in, and `to` says which bones each point of that frame follows. */
  hang(from: T.Matrix4, to: (p: V3) => Hold) {
    [this.from, this.to] = [from, to];
  }
  lump(coat: Coat): Lump {
    const tex = coat.tex ?? 'plain';
    let l = this.lumps.get(tex);
    if (!l) this.lumps.set(tex, (l = { glow: 0, pos: [], nor: [], uv: [], rgb: [], index: [], bones: [], shares: [] }));
    l.glow = Math.max(l.glow, coat.glow ?? 0);
    return l;
  }
  point(l: Lump, p: V3, n: V3, u: number, v: number, tint: T.ColorRepresentation) {
    const c = this.tone.set(tint);
    if (this.to) {
      const [a, b, k] = this.to(p);
      l.bones.push(a, b, 0, 0);
      l.shares.push(Math.round((1 - k) * 255), Math.round(k * 255), 0, 0);
    }
    if (this.from) {
      p = this.p.copy(p).applyMatrix4(this.from);
      n = this.n.copy(n).transformDirection(this.from);
    }
    l.pos.push(p.x, p.y, p.z);
    l.nor.push(n.x, n.y, n.z);
    l.uv.push(u, v);
    l.rgb.push(c.r, c.g, c.b);
  }
  /** Work on it as long as this frame has time for it, and go on in the next. Without `breath`, all at once. */
  async knead(work: Slow, breath?: () => Promise<void>) {
    while (!work.next().done) await breath?.();
  }
  private *done(skin: Skin) {
    for (const [tex, l] of this.lumps) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(l.pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(l.nor, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(l.uv, 2));
      g.setAttribute('color', new T.Float32BufferAttribute(l.rgb, 3));
      if (l.bones.length) {
        g.setAttribute('skinIndex', new T.Uint8BufferAttribute(l.bones, 4));
        g.setAttribute('skinWeight', new T.Uint8BufferAttribute(l.shares, 4, true));
      }
      g.setIndex(l.index);
      yield [g, skin.material(tex === 'plain' ? null : texture(tex), { glow: l.glow })] as const;
    }
  }
  /** Done, on bones: to be added where the skeleton's own model is. Whoever has them disposes of their geometry. */
  dress(skin: Skin, bones: T.Skeleton) {
    return [...this.done(skin)].map(([g, m]) => {
      const o = new T.SkinnedMesh(g, m);
      o.bind(bones, new T.Matrix4());
      return o;
    });
  }
  /** Done: something that a boss moves about, like `piece` in bits.ts. */
  cast(m: Mason) {
    const part = m.part(() => {});
    for (const [g, dye] of this.done(part.skin)) part.node.add(new T.Mesh(g, dye));
    m.place(part, 0, 0, 0);
    part.node.rotation.set(0, 0, 0);
    part.skin.uniforms.uThin.value = 0;
    return part;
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
  const c = new Clay(),
    breath = ring.breath && (() => ring.breath!());
  await c.knead(work(c), breath);
  await paint(ring, c.lumps.keys());
  const part = c.cast(m);
  await breath?.();
  return part;
}

/** A curved sheet over u and v, 0..1 each: u to the right and v upwards, seen from outside. */
export function* sheet(c: Clay, nu: number, nv: number, coat: Coat, at: (u: number, v: number) => V3, o: { tint?: (u: number, v: number) => number; uv?: [number, number] | ((u: number, v: number) => [number, number]); nor?: (u: number, v: number) => V3; skip?: (u: number, v: number) => boolean } = {}): Slow {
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
      // What lies under something else isn't drawn.
      if (o.skip?.((i + 0.5) / nu, (j + 0.5) / nv)) continue;
      const k = first + j * (nu + 1) + i,
        q = k + nu + 1;
      l.index.push(k, k + 1, q + 1, k, q + 1, q);
    }
}
/** Which way: `a` round from the front towards her left, `e` up. */
export const way = (a: number, e: number) => v3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
/** An egg. `from` and `to`: only that much of it, in height. */
export function* egg(m: Clay, c: P, r: P, coat: Coat, o: { n?: number; from?: (a: number) => number; to?: (a: number) => number; tint?: (d: V3) => number; bump?: (a: number, e: number) => number; uv?: [number, number] } = {}): Slow {
  const n = o.n ?? 16,
    of = (u: number, v: number) => {
      const a = u * tau;
      return [a, lerp(o.from?.(a) ?? -Math.PI / 2, o.to?.(a) ?? Math.PI / 2, v)] as const;
    };
  yield* sheet(
    m,
    n,
    Math.max(4, n >> 1),
    coat,
    (u, v) => {
      const [a, e] = of(u, v),
        k = 1 + (o.bump?.(a, e) ?? 0);
      return way(a, e).multiply(v3(...r)).multiplyScalar(k).add(v3(...c));
    },
    { uv: o.uv, tint: o.tint && ((u, v) => o.tint!(way(...of(u, v)))), nor: o.bump ? undefined : (u, v) => way(...of(u, v)).divide(v3(...r)).normalize() },
  );
}
/** Which way is across and which is up, so far along a strand. */
const framed = (line: T.CatmullRomCurve3, out?: (t: number) => V3) => (t: number) => {
  const k = clamp(t, 0, 1),
    on = line.getTangent(k),
    s = on.clone().cross(out?.(k) ?? v3(0.01, 1, 0.02)).normalize();
  return { c: line.getPoint(k), s, q: on.cross(s) };
};
/** A strand along some points, as wide as `r` says from one end (0) to the other (1), but never under `least`, and `flat` times as thick. It lies on whatever faces `out`. */
export function* strand(m: Clay, pts: V3[], r: number | ((t: number) => number), coat: Coat, o: { n?: number; bits?: number; flat?: number; least?: number; out?: (t: number) => V3; tint?: (t: number, u: number) => number; uv?: [number, number]; closed?: boolean } = {}): Slow {
  const line = new T.CatmullRomCurve3(pts, o.closed),
    flat = o.flat ?? 1,
    frame = framed(line, o.out),
    n = o.n ?? 6,
    bits = o.bits ?? 8,
    wide = (t: number) => Math.max(o.least ?? 0.002, typeof r === 'number' ? r : r(t)),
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
          // How it swells and ends: where it grows, it faces back a little.
          slope = b > a ? (wide(b) - wide(a)) / Math.max(0.01, row(a).c.distanceTo(row(b).c)) : 0,
          on = s.clone().cross(q);
        return s.clone().multiplyScalar(Math.cos(u * tau) * flat).addScaledVector(q, Math.sin(u * tau)).normalize().addScaledVector(on, -slope).normalize();
      },
    },
  );
}
/** Turned on a lathe that lies along +z: how far along, and how wide there. */
export function* turned(m: Clay, c: P, line: [number, number][], n: number, coat: Coat, o: { tint?: (u: number, v: number) => number; uv?: [number, number]; bump?: (u: number, z: number) => number; bits?: number } = {}): Slow {
  const at = (v: number) => {
    const k = clamp(v, 0, 1) * (line.length - 1),
      i = Math.min(line.length - 2, Math.floor(k));
    return [lerp(line[i][0], line[i + 1][0], k - i), lerp(line[i][1], line[i + 1][1], k - i)];
  };
  yield* sheet(
    m,
    n,
    (line.length - 1) * (o.bits ?? 1),
    coat,
    (u, v) => {
      const [z, r] = at(v),
        k = r + (o.bump?.(u, z) ?? 0);
      return v3(c[0] + Math.cos(u * tau) * k, c[1] + Math.sin(u * tau) * k, c[2] + z);
    },
    { tint: o.tint, uv: o.uv },
  );
}
/** A hoop round `c`, across `axis`. */
export function* hoop(m: Clay, c: V3, axis: V3, R: number, r: number, coat: Coat, o: { n?: number; bits?: number; flat?: number; tint?: (t: number, u: number) => number; uv?: [number, number] } = {}): Slow {
  const up = axis.clone().normalize(),
    s = up.clone().cross(Math.abs(up.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0)).normalize(),
    q = up.clone().cross(s);
  yield* strand(m, Array.from({ length: 12 }, (_, i) => c.clone().addScaledVector(s, Math.cos((i / 12) * tau) * R).addScaledVector(q, Math.sin((i / 12) * tau) * R)), r, coat, { bits: 24, ...o, closed: true, out: () => up });
}
