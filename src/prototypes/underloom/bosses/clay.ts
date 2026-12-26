/**
 * For heads, hands, bellies, ropes: whatever is round or soft and that a boss moves about. The mason builds of flat faces, which is right
 * for walls; this models curved sheets with their own normals, so that light goes over them as over skin and wool, and neighbours share
 * their points, so that it costs a quarter.
 *
 *   function* face(c: Clay): Slow {
 *     yield* egg(c, [0, 1, 0], [0.5, 0.6, 0.5], { tex: 'plain', cell: 99, solid: false }, { tint: (d) => mixed(PALE, RED, d.z) });
 *     yield* strand(c, points, (t) => 0.1 * (1 - t), wool, { round: true, out: () => v3(0, 0, 1) });
 *   }
 *   const c = new Clay();
 *   await c.knead(face(c), ring.breath && (() => ring.breath!()));
 *   const head = c.cast(ring.m); // head.node is moved about, head.skin.flash(1) as with any part
 *
 * - `sheet` is any surface over u and v; `egg` a ball that swells (`bump`) and may stop short (`from`, `to`); `strand` a tube along points.
 * - One mesh and one draw for each texture used, on the shader that everything else has: nothing to warm up. `glow` counts for all of it.
 * - `knead` stops after each row of points and lets the game draw. Keep it so: no long loops between two yields. `ring.breath` only
 *   answers while the room is being made; what is built later gets no pauses, and has to be small.
 * - A strand's `out` says which way its broad side faces. Never along the strand itself: there it would twist.
 * - For what has bones, say what the next things hang on, and dress the skeleton instead of casting:
 *   `const { i, from } = rest(bones, 'Head')`, `c.hang(from, () => [i, i, 0])`, then model in that bone's own frame, and at last
 *   `c.dress(rig.skin, bones)`.
 */
import * as T from 'three';
import type { Coat, Mason, P } from '../areas/mason';
import type { V3 } from '../game/types';
import type { Skin } from '../look/materials';
import { texture, type TextureName } from '../look/paint';

const { clamp, lerp } = T.MathUtils,
  tau = Math.PI * 2;
export const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mixed = (a: number, b: number, k: number) => new T.Color(a).lerp(new T.Color(b), clamp(k, 0, 1)).getHex(),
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
  private lumps = new Map<TextureName, Lump>();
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

/** A curved sheet over u and v, 0..1 each: u to the right and v upwards, seen from outside. */
export function* sheet(c: Clay, nu: number, nv: number, coat: Coat, at: (u: number, v: number) => V3, o: { tint?: (u: number, v: number) => number; uv?: [number, number]; nor?: (u: number, v: number) => V3; skip?: (u: number, v: number) => boolean } = {}): Slow {
  const e = 0.002,
    [ku, kv] = o.uv ?? [1, 1],
    l = c.lump(coat),
    first = l.pos.length / 3,
    nor =
      o.nor ??
      ((u: number, v: number) => {
        // Close to a pole the sheet has no width to measure.
        const w = clamp(v, 0.004, 0.996);
        return at(u + e, w)
          .sub(at(u - e, w))
          .cross(at(u, w + e).sub(at(u, w - e)))
          .normalize();
      });
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv;
      c.point(l, at(u, v), nor(u, v), u * ku, v * kv, o.tint?.(u, v) ?? coat.tint ?? 0xffffff);
    }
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
    Math.max(4, Math.round(n * 0.5)),
    coat,
    (u, v) => {
      const [a, e] = of(u, v),
        k = 1 + (o.bump?.(a, e) ?? 0);
      return way(a, e).multiply(v3(...r)).multiplyScalar(k).add(v3(...c));
    },
    { uv: o.uv, tint: o.tint && ((u, v) => o.tint!(way(...of(u, v)))) },
  );
}
/** A strand along some points, as wide as `r` says from one end (0) to the other (1), and `flat` times as thick. It lies on whatever faces `out`. */
export function* strand(m: Clay, pts: V3[], r: (t: number) => number, coat: Coat, o: { n?: number; bits?: number; flat?: number; out?: (t: number) => V3; tint?: (t: number) => number; uv?: [number, number]; round?: boolean } = {}): Slow {
  const line = new T.CatmullRomCurve3(pts),
    flat = o.flat ?? 1,
    frame = (t: number) => {
      const k = clamp(t, 0, 1),
        on = line.getTangent(k),
        s = on.clone().cross(o.out?.(k) ?? v3(0, 1, 0.01)).normalize();
      return { c: line.getPoint(k), s, q: on.cross(s) };
    };
  yield* sheet(
    m,
    o.n ?? 6,
    o.bits ?? 8,
    coat,
    (u, v) => {
      const { c, s, q } = frame(v),
        k = Math.max(0.002, r(clamp(v, 0, 1)));
      return c.addScaledVector(s, Math.cos(u * tau) * k).addScaledVector(q, Math.sin(u * tau) * k * flat);
    },
    {
      uv: o.uv,
      tint: o.tint && ((_, v) => o.tint!(v)),
      // By its ways round, which will do for a hair; `round`: and by how it swells and ends, for what has a tip.
      nor: o.round ? undefined : (u, v) => {
        const { s, q } = frame(v);
        return s.multiplyScalar(Math.cos(u * tau) * flat).addScaledVector(q, Math.sin(u * tau)).normalize();
      },
    },
  );
}
