/**
 * The Treadler's head: what one remembers of her. A very old face, round and soft, that is holding its breath; white wool combed back from
 * it, every lock into the one bun; and an ear with cotton in it. All of it curved surfaces with their own normals, so that light goes over it as
 * over skin and wool. Her own frame: the chin at 0, the crown at 2.45, the face along +z, one and a bit metres to a side.
 */
import * as T from 'three';
import type { Coat, Mason, P } from '../areas/mason';
import { texture, type TextureName } from '../look/paint';
import type { V3 } from '../game/types';

const { clamp, lerp, smoothstep } = T.MathUtils,
  tau = Math.PI * 2;
const plain = { tex: 'plain', cell: 99, solid: false } as const satisfies Coat,
  /** It has a little light of its own: wool lets the day in, and white has to stay white in water. */
  wool = { tex: 'roving', cell: 99, solid: false, glow: 0.8 } as const satisfies Coat;
const SKIN = 0xe6c2b0,
  BLUSH = 0xe08f84,
  SHADE = 0xc79a8a,
  /** Both a little warm: what is as cold as the water goes the water's colour. */
  WHITE = 0xfff8f0,
  GREY = 0xd2c8ca;
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mixed = (a: number, b: number, k: number) => new T.Color(a).lerp(new T.Color(b), clamp(k, 0, 1)).getHex();

/** A piece of work that can be put down after any row of points, and taken up again in the next frame. */
export type Slow = Generator<void, void>;
interface Lump {
  glow: number;
  pos: number[];
  nor: number[];
  uv: number[];
  rgb: number[];
  index: number[];
}
/**
 * What curved things are modelled in. The mason builds of flat faces with four corners each, which is right for walls; here neighbours
 * share their points, so that it takes a quarter of them. One lump, and one draw, for each sort of cloth.
 */
export class Clay {
  private lumps = new Map<TextureName, Lump>();
  private tone = new T.Color();
  lump(coat: Coat): Lump {
    const tex = coat.tex ?? 'plain';
    let l = this.lumps.get(tex);
    if (!l) this.lumps.set(tex, (l = { glow: 0, pos: [], nor: [], uv: [], rgb: [], index: [] }));
    l.glow = Math.max(l.glow, coat.glow ?? 0);
    return l;
  }
  point(l: Lump, p: V3, n: V3, u: number, v: number, tint: number) {
    const c = this.tone.set(tint);
    l.pos.push(p.x, p.y, p.z);
    l.nor.push(n.x, n.y, n.z);
    l.uv.push(u, v);
    l.rgb.push(c.r, c.g, c.b);
  }
  /** Work on it as long as this frame has time for it, and go on in the next. Without `breath`, all at once. */
  async knead(work: Slow, breath?: () => Promise<void>) {
    while (!work.next().done) await breath?.();
  }
  /** Done: something that a boss moves about, like `piece` in bits.ts. */
  cast(m: Mason) {
    const part = m.part(() => {});
    for (const [tex, l] of this.lumps) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(l.pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(l.nor, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(l.uv, 2));
      g.setAttribute('color', new T.Float32BufferAttribute(l.rgb, 3));
      g.setIndex(l.index);
      part.node.add(new T.Mesh(g, part.skin.material(tex === 'plain' ? null : texture(tex), { glow: l.glow })));
    }
    m.place(part, 0, 0, 0);
    part.node.rotation.set(0, 0, 0);
    part.skin.uniforms.uThin.value = 0;
    return part;
  }
}

/** A curved sheet over u and v, 0..1 each: u to the right and v upwards, seen from outside. */
function* sheet(c: Clay, nu: number, nv: number, coat: Coat, at: (u: number, v: number) => V3, o: { tint?: (u: number, v: number) => number; uv?: [number, number]; nor?: (u: number, v: number) => V3; skip?: (u: number, v: number) => boolean } = {}): Slow {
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
const way = (a: number, e: number) => v3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
/** An egg. `from` and `to`: only that much of it, in height. */
function* egg(m: Clay, c: P, r: P, coat: Coat, o: { n?: number; from?: (a: number) => number; to?: (a: number) => number; tint?: (d: V3) => number; bump?: (a: number, e: number) => number; uv?: [number, number] } = {}): Slow {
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
function* strand(m: Clay, pts: V3[], r: (t: number) => number, coat: Coat, o: { n?: number; bits?: number; flat?: number; out?: (t: number) => V3; tint?: (t: number) => number; uv?: [number, number]; round?: boolean } = {}): Slow {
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

/* ---------- the face ---------- */
/** The middle of her skull. */
const MID = v3(0, 1.2, 0),
  /** Where it swells and gives: round, up, how wide and how high that is, and how far. Both sides alike. */
  FORMS = [
    [0, 0.1, 0.13, 0.3, 0.13], // the bridge of the nose
    [0.4, 0.36, 0.3, 0.1, 0.045], // over the eyes
    [0.4, 0.09, 0.2, 0.17, -0.1], // the eyes lie in
    [0, 0.62, 0.7, 0.35, 0.03], // forehead
    [0, -0.55, 0.36, 0.2, 0.09], // round the mouth
    [0, -0.98, 0.26, 0.17, 0.12], // chin
    [0.62, -0.75, 0.3, 0.2, 0.05], // and what hangs beside it
  ] as const,
  bell = (x: number, w: number) => Math.exp(-((x / w) ** 2));
/** Her skin in that direction, and `lift` over it. */
function skull(d: V3, lift = 0): V3 {
  const a = Math.abs(Math.atan2(d.x, d.z)),
    e = Math.asin(clamp(d.y, -1, 1)),
    low = smoothstep(-d.y, 0, 0.9);
  let k = 1 + lift;
  for (const [x, y, w, h, up] of FORMS) k += up * bell(a - x, w) * bell(e - y, h);
  return v3(d.x * 1.27 * (1 - 0.14 * low), d.y * 1.24, d.z * 1.2 + low * 0.08 * Math.max(0, d.z)).multiplyScalar(k).add(MID);
}
const on = (a: number, e: number, lift = 0) => skull(way(a, e), lift);

/** Skull, nose, mouth, lids, ears and all that is white. What moves by itself is made elsewhere: eyes and cheeks. */
export function* headOf(m: Clay, thread: number): Slow {
  yield* sheet(m, 48, 28, plain, (u, v) => on((u - 0.5) * tau, (v - 0.5) * Math.PI), {
    skip: (u, v) => (v - 0.5) * Math.PI > line(Math.abs(u - 0.5) * tau) + 0.22 || v < 0.1,
    tint: (u, v) => {
      const a = Math.abs(u - 0.5) * tau,
        e = (v - 0.5) * Math.PI;
      let c = mixed(SKIN, SHADE, smoothstep(-e, 0.75, 1.35));
      c = mixed(c, SHADE, 0.75 * bell(a - 0.4, 0.24) * bell(e - 0.13, 0.2));
      return mixed(c, BLUSH, 0.6 * bell(a - 0.75, 0.4) * bell(e + 0.35, 0.3) + 0.22 * bell(a, 0.3) * bell(e + 1, 0.2));
    },
  });
  // Her neck goes down into her collar.
  yield* egg(m, [0, -0.12, -0.12], [0.86, 0.62, 0.8], { ...plain, tint: SHADE }, { n: 16 });
  // The nose: a button at the end of a bridge, with a wing to each side.
  yield* egg(m, [0, 0.93, 1.33], [0.205, 0.175, 0.2], plain, { n: 18, tint: (d) => mixed(SKIN, BLUSH, 0.25 + 0.5 * d.z) });
  for (const s of [-1, 1]) {
    yield* egg(m, [s * 0.165, 0.89, 1.24], [0.1, 0.09, 0.13], plain, { n: 12, tint: (d) => mixed(mixed(SKIN, BLUSH, 0.4), SHADE, -d.y) });
    yield* egg(m, [s * 0.085, 0.79, 1.36], [0.045, 0.03, 0.055], plain, { n: 8, tint: () => 0x7d4a44 });
    // The white of an eye, with a lid that has got heavy and one that has let go a little.
    const x = s * 0.47;
    yield* egg(m, [x, 1.32, 1], [0.26, 0.26, 0.26], { ...plain, tint: 0xfff6e8, glow: 0.3 }, { n: 16 });
    yield* egg(m, [x, 1.32, 1], [0.3, 0.3, 0.3], plain, { n: 16, from: (a) => 0.36 - 0.3 * (1 - Math.cos(a)) * 0.5 + s * Math.sin(a) * -0.14, tint: (d) => mixed(BLUSH, SKIN, 0.35 + d.y * 0.65) });
    yield* egg(m, [x, 1.32, 1], [0.29, 0.29, 0.29], plain, { n: 16, to: () => -0.5, tint: () => mixed(SKIN, BLUSH, 0.35) });
    const skinny = (pts: [number, number][], r: number, c: number, lift = 0) => strand(m, pts.map(([a, e]) => on(s * a, e, lift)), (t) => r * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.7, plain, { bits: 6, n: 4, flat: 0.6, out: (t) => way(s * pts[0][0], lerp(pts[0][1], pts[pts.length - 1][1], t)), tint: () => c });
    // What eleven generations leave: under the eye, beside it, and from the nose down round the mouth.
    yield* skinny([[0.2, -0.12], [0.37, -0.2], [0.56, -0.13]], 0.032, mixed(SKIN, SHADE, 0.35), 0.005);
    yield* skinny([[0.66, 0.16], [0.76, 0.22], [0.84, 0.24]], 0.014, SHADE, 0.004);
    yield* skinny([[0.66, 0.08], [0.77, 0.07], [0.86, 0.04]], 0.014, SHADE, 0.004);
    yield* skinny([[0.17, -0.3], [0.3, -0.42], [0.37, -0.6], [0.35, -0.72]], 0.028, mixed(SKIN, SHADE, 0.55), 0.004);
    // A brow: seven tufts, each laid over the last, and all of them on her face.
    for (let i = 0; i < 7; i++) {
      const t = i / 6,
        a = lerp(0.17, 0.62, t),
        e = 0.42 + 0.09 * Math.sin(t * 2.6) - t * 0.05;
      yield* strand(m, [on(s * a, e - 0.035, 0.012), on(s * (a + 0.07), e + 0.012, 0.032), on(s * (a + 0.17), e + 0.01 - t * 0.03, 0.014)], (k) => 0.05 * (1 - t * 0.35) * Math.sin(Math.PI * clamp(k * 0.9 + 0.08, 0, 1)) ** 0.8, wool, { bits: 4, n: 5, flat: 0.55, out: () => way(s * a, e), tint: (k) => mixed(GREY, WHITE, 0.35 + k), uv: [0.2, 0.25] });
    }
    yield* ear(m, s);
  }
  // Lines on her forehead, from holding still.
  for (const [e, w] of [[0.6, 0.34], [0.69, 0.26]]) yield* strand(m, [-1, -0.5, 0, 0.5, 1].map((k) => on(k * w, e + 0.025 * Math.cos(k * 3), 0.003)), (t) => 0.013 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)), plain, { bits: 6, n: 4, flat: 0.5, out: (t) => way((t * 2 - 1) * w, e), tint: () => mixed(SKIN, SHADE, 0.8) });
  yield* mouth(m);
  yield* hair(m, thread);
}
/** Shut, on a breath. It has a mind to smile at one end. */
function* mouth(m: Clay): Slow {
  const W = 0.31,
    lip = (e: number, bow: number, lift: number) => [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((k) => on(k * W, -0.6 + e * (1 - k * k) + 0.055 * k * k + bow * (Math.abs(k) === 0.33 ? 1 : 0), lift * (1 - 0.6 * k * k))),
    full = (r: number) => (t: number) => r * Math.max(0.12, 1 - (t * 2 - 1) ** 2) ** 0.6,
    out = (t: number) => way((t * 2 - 1) * W, -0.55);
  yield* strand(m, lip(0.038, 0.014, 0.018), full(0.046), plain, { bits: 12, n: 6, flat: 0.8, out, tint: () => 0xbd7068 });
  yield* strand(m, lip(-0.052, 0, 0.02), full(0.06), plain, { bits: 12, n: 6, flat: 0.8, out, tint: () => 0xcd8478 });
  yield* strand(m, lip(-0.004, 0.005, 0.05), (t) => 0.013 * Math.sin(Math.PI * clamp(t, 0.04, 0.96)) ** 0.4, plain, { bits: 10, n: 4, flat: 0.8, out, tint: () => 0x70383a });
}
/** An ear: a rim that goes round, a lobe, and a hollow. In her right one there is cotton. */
function* ear(m: Clay, s: number): Slow {
  const x = s * 1.29,
    rim: [number, number, number][] = [[0.1, 1.1, 0.04], [0.19, 1.3, 0.05], [0.1, 1.5, 0.08], [-0.1, 1.55, 0.13], [-0.25, 1.4, 0.16], [-0.26, 1.18, 0.15], [-0.15, 0.98, 0.1], [-0.02, 0.88, 0.06]];
  yield* egg(m, [x, 1.2, -0.05], [0.09, 0.34, 0.24], plain, { n: 16, tint: (d) => mixed(SHADE, 0x9c6058, Math.abs(d.x) - 0.2) });
  yield* strand(m, rim.map(([z, y, o]) => v3(x + s * o, y, z)), (t) => 0.072 - 0.02 * Math.cos(t * 9), plain, { bits: 16, n: 7, out: () => v3(s, 0, 0), tint: (t) => mixed(SKIN, BLUSH, 0.25 + 0.4 * Math.sin(t * Math.PI)) });
  yield* egg(m, [x + s * 0.04, 0.86, 0], [0.08, 0.13, 0.11], plain, { n: 12, tint: () => mixed(SKIN, BLUSH, 0.5) });
  yield* egg(m, [x + s * 0.05, 1.12, 0.12], [0.06, 0.09, 0.05], plain, { n: 10, tint: () => SKIN });
  if (s < 0) yield* egg(m, [x - 0.1, 1.17, -0.02], [0.13, 0.16, 0.15], { ...wool, tint: WHITE }, { n: 14, bump: (a, e) => 0.1 * Math.sin(a * 3 + 1) * Math.cos(e * 4), uv: [0.6, 0.4] });
}

/* ---------- the hair ---------- */
/** Where the bun sits, from the middle of her skull. All of it is measured from there: round that point, and away from it towards the brow. */
const BUN = v3(0, 0.86, -0.51).normalize(),
  FORE = v3(0, 0.51, 0.86).normalize();
/** Where it begins, going round from the front: high over the brow, back at the temples, in front of the ear, behind it, and the nape. */
const LINE: [number, number][] = [[0, 0.8], [0.45, 0.82], [0.85, 0.62], [1.1, 0.16], [1.3, 0.12], [1.5, 0.3], [1.72, 0.2], [1.95, -0.25], [2.4, -0.66], [Math.PI, -0.76]];
const line = (a: number) => {
  const i = Math.max(1, LINE.findIndex(([x]) => x >= Math.min(a, Math.PI))),
    [x0, y0] = LINE[i - 1],
    [x1, y1] = LINE[i];
  return lerp(y0, y1, smoothstep(a, x0, x1));
};
const from = (th: number, s: number) => BUN.clone().multiplyScalar(Math.cos(s)).addScaledVector(FORE, Math.sin(s) * Math.cos(th)).add(v3(Math.sin(s) * Math.sin(th), 0, 0));
/** How far from the bun the hair goes, round that way. */
const ends = (th: number) => {
  let s = 0.3;
  for (; s < 2.9; s += 0.01) {
    const d = from(th, s);
    if (Math.asin(clamp(d.y, -1, 1)) < line(Math.abs(Math.atan2(d.x, d.z)))) break;
  }
  return s;
};
function* hair(m: Clay, thread: number): Slow {
  const N = 84,
    // Measured a little apart and drawn together, so that the line has no corners.
    raw = Array.from({ length: N }, (_, i) => ends((i / N) * tau)),
    soft = raw.map((_, i) => [-2, -1, 0, 1, 2].reduce((a, k) => a + raw[(i + k + N) % N], 0) / 5),
    end = (u: number) => {
      const k = (((u % 1) + 1) % 1) * N,
        i = Math.floor(k);
      return lerp(soft[i % N], soft[(i + 1) % N], k - i) + 0.022 * Math.sin(u * tau * 13 + 1) + 0.014 * Math.sin(u * tau * 29);
    },
    // Locks: some broad, some narrow, each a little round.
    lock = (u: number, v: number) => 0.6 * Math.sin(u * tau * 14 + Math.sin(u * tau * 3) * 1.5 + v * 0.7) + 0.4 * Math.sin(u * tau * 23 + v * 1.5),
    at = (u: number, v: number) => {
      const s = lerp(end(u), 0.2, v),
        rise = smoothstep(v, 0, 0.2),
        front = Math.max(0, Math.cos(u * tau));
      return skull(from(u * tau, s), -0.025 + 0.12 * rise + 0.05 * front * bell(v - 0.24, 0.16) + 0.021 * rise * lock(u, v));
    };
  yield* sheet(m, 120, 9, wool, at, {
    uv: [7, 1.1],
    tint: (u, v) => mixed(mixed(WHITE, GREY, 0.4 - 0.55 * lock(u, v)), SKIN, 0.85 * (1 - smoothstep(v, 0, 0.09))),
  });
  // Where it begins it is thin: hairs that start on the skin and are combed in with the rest.
  for (let i = 0; i < 110; i++) {
    const u = (i + 0.9 * Math.sin(i * 7.3)) / 110,
      drift = 0.07 * Math.sin(i * 2.9),
      s = end(u),
      far = 0.02 + 0.035 * Math.sin(i * 3.7) ** 2,
      go = (k: number, lift: number) => skull(from(u * tau + drift * clamp(k * 6 + 0.6, 0, 1), s + k), lift);
    yield* strand(m, [go(far, -0.004), go(0, 0.012), go(-0.12, 0.07), go(-0.34, 0.122)], (t) => 0.017 * Math.sin(Math.PI * clamp(0.02 + t * 0.9, 0, 1)), wool, { bits: 4, n: 3, flat: 0.5, out: () => from(u * tau, s), tint: (t) => mixed(mixed(SKIN, WHITE, 0.2), WHITE, t * 3), uv: [0.1, 0.4] });
  }
  // And a few that won't have it.
  for (const [a, e, s] of [[1.02, 0.12, 1], [1.1, 0.02, 1], [-1.04, 0.1, 1], [-1.1, 0, 1], [2.3, -0.5, 0.6], [-2.4, -0.52, 0.6]] as const)
    yield* strand(m, [on(a, e + 0.16, 0.04), on(a, e, 0.06), on(a * 0.97, e - 0.13 * s, 0.05), on(a * 0.93, e - 0.2 * s, 0.075), on(a * 0.96, e - 0.25 * s, 0.09)], (t) => 0.02 * (1.02 - t) + 0.003, wool, { bits: 8, n: 3, out: () => way(a, e), tint: () => WHITE, uv: [0.1, 0.5] });
  // The bun: wound, and wound again, and tied round with what everything here is tied with.
  const c = MID.clone().addScaledVector(BUN, 1.72).toArray() as P;
  yield* egg(m, c, [0.66, 0.54, 0.62], wool, {
    n: 30,
    bump: (a, e) => 0.055 * Math.sin(a * 3 + e * 7) + 0.018 * Math.sin(a * 6 + e * 15 + 1),
    tint: (d) => mixed(WHITE, GREY, 0.34 - 0.5 * Math.sin(Math.atan2(d.x, d.z) * 3 + Math.asin(clamp(d.y, -1, 1)) * 7)),
    uv: [3, 1.2],
  });
  const tie = Array.from({ length: 17 }, (_, i) => skull(from((i / 16) * tau, 0.36), 0.125));
  yield* strand(m, tie, () => 0.06, { ...plain, tint: thread }, { bits: 24, n: 6, out: (t) => from(t * tau, 0.36) });
}

/** A roll of knitting round her neck, wide enough to put a chin in. */
export const collarOf = (m: Clay, x: number, y: number, z: number, coat: Coat) =>
  strand(m, Array.from({ length: 17 }, (_, i) => v3(x + Math.sin((i / 16) * tau) * 0.96, y + 0.05 * Math.cos((i / 16) * tau), z + Math.cos((i / 16) * tau) * 0.96)), () => 0.19, coat, { bits: 32, n: 9, uv: [0.6, 3] });
/** What looks out of it: made round the middle of each eye, a hand's breadth ahead of the white. */
export function* eyesOf(m: Clay): Slow {
  for (const s of [-1, 1]) {
    const x = s * 0.47;
    yield* egg(m, [x, 1.31, 1.135], [0.128, 0.128, 0.128], plain, { n: 16, tint: (d) => mixed(0x2f4f6c, 0x7fa6b8, d.z * 1.3 - 0.4) });
    yield* egg(m, [x, 1.31, 1.2], [0.07, 0.07, 0.075], plain, { n: 12, tint: () => 0x141a24 });
    yield* egg(m, [x + 0.04, 1.36, 1.255], [0.022, 0.022, 0.02], { ...plain, tint: 0xffffff, glow: 0.8 }, { n: 7 });
  }
}
/** Full of the last breath she took. */
export function* cheeksOf(m: Clay): Slow {
  for (const s of [-1, 1]) yield* egg(m, [s * 0.6, 0.72, 0.68], [0.47, 0.4, 0.47], { ...plain, glow: 0.3 }, { n: 20, tint: (d) => mixed(SKIN, BLUSH, 1.5 * Math.max(0, d.x * s * 0.55 + d.z * 0.8) ** 2 - 0.45) });
}

/* ---------- a hand ---------- */
/**
 * An old, soft hand, a metre and a half across: palm in the middle at half its height, fingers along +z, the thumb on the side of `s`.
 * `up`: it lies on its back, and the fingers curl.
 */
export function* handOf(m: Clay, at: P, s: number, up: boolean): Slow {
  const [x, y, z] = at,
    flesh = { ...plain, glow: 0.3 },
    tip = (t: number) => (t > 0.76 ? Math.sqrt(Math.max(0, 1 - ((t - 0.76) / 0.24) ** 2)) : 1),
    // Thick at the joints, as they get.
    joints = (t: number) => 1 + 0.13 * bell(t - 0.3, 0.09) + 0.1 * bell(t - 0.62, 0.07),
    red = (t: number) => mixed(mixed(SKIN, BLUSH, 0.12 + 0.35 * bell(t - 0.3, 0.1) + 0.3 * bell(t - 0.62, 0.08)), BLUSH, 0.6 * smoothstep(t, 0.75, 1)),
    curl = up ? 1 : -1;
  yield* egg(m, [x, y, z], [0.86, 0.44, 0.88], flesh, {
    n: 26,
    // Flat where it lies, full at the heel and under the thumb.
    bump: (a, e) => 0.09 * Math.cos(a * 2) ** 2 * Math.cos(e) - 0.16 * bell(e - curl * 1.4, 0.7) + 0.07 * bell(a - s * 1.4, 0.6),
    tint: (d) => mixed(mixed(SKIN, SHADE, 0.8 * Math.max(0, up ? -d.y : d.y * 0.2) + 0.35 * bell(d.z - 0.1, 0.12) * (up ? Math.max(0, d.y) : 0)), BLUSH, 0.28 * Math.max(0, d.z)),
  });
  for (let i = 0; i < 4; i++) {
    const k = i - 1.5,
      long = [0.88, 1.06, 1.02, 0.78][s > 0 ? 3 - i : i],
      fx = x + k * 0.4,
      wide = k * 0.04;
    const pts = up
      ? [v3(fx * 1 - k * 0.04, y + 0.02, z + 0.42), v3(fx + wide, y + 0.08, z + 0.78), v3(fx + wide * 1.6, y + 0.26, z + 0.78 + long * 0.42), v3(fx + wide * 1.4, y + 0.54, z + 0.78 + long * 0.66)]
      : [v3(fx - k * 0.04, y + 0.06, z + 0.4), v3(fx + wide, y + 0.13, z + 0.76), v3(fx + wide * 1.8, y + 0.04, z + 0.76 + long * 0.5), v3(fx + wide * 2, y - 0.2, z + 0.76 + long * 0.86)];
    yield* strand(m, pts, (t) => 0.215 * (1 - 0.14 * t) * joints(t) * tip(t), flesh, { bits: 20, n: 12, round: true, out: () => v3(1, 0, 0), tint: red });
    // A nail, on the side that is away from the palm.
    if (!up) yield* egg(m, [pts[3].x, pts[3].y + 0.13, pts[3].z - 0.13], [0.1, 0.05, 0.13], { ...flesh, tint: 0xf4dcd0 }, { n: 10 });
  }
  yield* strand(m, [v3(x + s * 0.42, y - 0.02, z - 0.3), v3(x + s * 0.86, y + curl * 0.06, z + 0.02), v3(x + s * 1.18, y + curl * 0.12, z + 0.4), v3(x + s * 1.2, y + curl * 0.16, z + 0.72)], (t) => 0.25 * (1 - 0.18 * t) * joints(t) * tip(t), flesh, { bits: 20, n: 12, flat: 0.9, round: true, out: () => v3(0, 1, 0.01), tint: red });
}
