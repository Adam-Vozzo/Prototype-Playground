/**
 * The one thing the Mooring is made of: a round landing of boards, threaded on the still heddle. An iron collar is clamped round both staves, eight ribs spring from it as from the
 * foot of a mushroom, and on the ribs lies the floor with a coping round it. Where there is a door a gangway goes to it: planks between two beams, on joists, and the joists hang by
 * their ends from two hawsers. They are all alike, large and small; whoever has seen one from below has seen what carries them all.
 */
import type { Coat, Mason } from '../../../areas/mason';
import type { Shape } from '../../types';
import { beam, deco, ring, shade, tube, turned, type P } from './kit';

/** The staves' middle, half the space between them, how thick and how deep they are. */
export const STAVE = { x: 3, z: 1, gap: 1.2, thick: 1.1, deep: 7 };
const out = STAVE.gap + STAVE.thick,
  half = STAVE.deep / 2;

export const floor: Coat = { tex: 'washedoak', tint: 0xaea292, solid: 'wood', cell: 3 },
  rib: Coat = { tex: 'washedoak', tint: 0x8a6448, solid: 'wood', cell: 6 },
  cope: Coat = { tex: 'washedoak', tint: 0x574650, solid: 'wood', cell: 4 },
  steel: Coat = { tex: 'reediron', tint: 0x7c8a94, solid: 'metal', cell: 6 },
  hawser: Coat = { tex: 'twist', tint: 0xe8d8b6, solid: false, cell: 6 };

type Q = [x: number, z: number];
export interface Landing {
  x?: number;
  z?: number;
  y: number;
  r: number;
  /** Where a gangway goes off, there is no coping: which way (from +z towards +x), and half how wide. */
  mouths?: [way: number, half: number][];
  /** The staves go through it. */
  on?: boolean;
  n?: number;
  tint?: number;
  /** Width of a board. */
  board?: number;
  deep?: number;
}
/** The floor alone, with its coping. */
export function boards(m: Mason, o: Landing) {
  const { x = STAVE.x, z = STAVE.z, y, r, mouths = [], on = true, n = 32, board = 0.78, deep = 0.5 } = o,
    // Round, but for the mouths: there it is cut off straight, for the planks to butt against.
    off = (a: number, b: number) => Math.abs(((((a - b) / Math.PI + 1) % 2) + 2) % 2 - 1) * Math.PI,
    turns = [
      ...Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2).filter((a) => mouths.every(([w, h]) => off(a, w) > Math.asin(h / r) + 0.04)),
      ...mouths.flatMap(([w, h]) => [w - Math.asin(h / r), w + Math.asin(h / r)].map((a) => (a + Math.PI * 4) % (Math.PI * 2))),
    ].sort((a, b) => a - b),
    line = turns.map((a): Q => [x + Math.sin(a) * r, z + Math.cos(a) * r]),
    [lo, hi] = [Math.min(...line.map((q) => q[1])), Math.max(...line.map((q) => q[1]))],
    /** From where to where it goes at this z. */
    span = (v: number): Q => {
      const at: number[] = [];
      line.forEach((a, i) => {
        const b = line[(i + 1) % line.length];
        if (Math.min(a[1], b[1]) <= v + 1e-6 && Math.max(a[1], b[1]) >= v - 1e-6) at.push(...(Math.abs(a[1] - b[1]) < 1e-6 ? [a[0], b[0]] : [a[0] + ((b[0] - a[0]) * Math.min(1, Math.max(0, (v - a[1]) / (b[1] - a[1]))))]));
      });
      return at.length ? [Math.min(...at), Math.max(...at)] : [x, x];
    },
    cuts = [lo, hi, ...(on ? [STAVE.z - half, STAVE.z + half] : [])].sort((a, b) => a - b);
  for (let k = 0; k + 1 < cuts.length; k++) {
    const many = Math.max(1, Math.round((cuts[k + 1] - cuts[k]) / board));
    for (let i = 0; i < many; i++) {
      const [z0, z1] = [cuts[k] + ((cuts[k + 1] - cuts[k]) * i) / many, cuts[k] + ((cuts[k + 1] - cuts[k]) * (i + 1)) / many],
        [a, b] = [span(z0), span(z1)],
        c = { ...floor, tint: shade(o.tint ?? floor.tint!, 0.91 + ((i * 7 + k * 3 + y) % 11) * 0.018) },
        cut = on && k === 1,
        // Either side of the staves, or right across.
        lay = (l0: number, l1: number, r0: number, r1: number) => {
          // The annual rings follow a plank right through the cut-out.
          const u = ((i * 3 + k) % 8 * 18 + 1.5) / 144;
          const v = (i * 0.683 + k * 0.264) % 1;
          const surface = (f: number, h: number): P => [l0 * (1 - f) + r0 * f + ((l1 - l0) * (1 - f) + (r1 - r0) * f) * h, y, z0 + (z1 - z0) * h];
          const mark = (f: number, h: number) => {
            const [a, , b] = surface(f, h);
            const wear = Math.exp(-(((Math.hypot(a - x, b - z) - r * 0.71) / 1.35) ** 2));
            return shade(c.tint, (0.88 + 0.23 * wear) * (h === 0 ? 0.56 : 1));
          };
          const n = Math.max(1, Math.ceil(Math.max(r1 - l1, r0 - l0) / 1.45));
          for (let j = 0; j < n; j++) {
            const a = j / n, b = (j + 1) / n;
            for (const [e, g] of [[0, 0.035], [0.035, 1]]) {
              const uv = (f: number, h: number): [number, number] => [u + h * 15 / 144, v + surface(f, h)[0] / 4.8];
              m.quad(surface(a, g), surface(b, g), surface(b, e), surface(a, e), { ...c, cell: 99 },
                [uv(a, g), uv(b, g), uv(b, e), uv(a, e)], { tint: [mark(a, g), mark(b, g), mark(b, e), mark(a, e)] });
            }
          }
          m.quad([l0, y - 0.2, z0], [r0, y - 0.2, z0], [r1, y - 0.2, z1], [l1, y - 0.2, z1], { ...rib, tint: shade(0xa88462, 0.9 + ((i * 5) % 4) * 0.05) });
        };
      if (cut) lay(a[0], b[0], STAVE.x - out, STAVE.x - out), lay(STAVE.x + out, STAVE.x + out, a[1], b[1]);
      else lay(a[0], b[0], a[1], b[1]);
    }
  }
  // The coping: a hand high, so that one's foot finds the edge before one's eye does.
  const mid: Q = [x, z];
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length];
    if (mouths.some(([w, h]) => [a, b].every((q) => off(Math.atan2(q[0] - x, q[1] - z), w) < Math.asin(h / r) + 0.02))) return;
    const pull = (p: Q, d: number, h: number): P => {
        const l = Math.hypot(p[0] - mid[0], p[1] - mid[1]);
        return [p[0] + ((mid[0] - p[0]) / l) * d, y + h, p[1] + ((mid[1] - p[1]) / l) * d];
      },
      ccw = (a[0] - mid[0]) * (b[1] - mid[1]) - (a[1] - mid[1]) * (b[0] - mid[0]) < 0,
      [p, q] = ccw ? [a, b] : [b, a],
      w = Math.min(0.5, r * 0.14),
      strip = (d0: number, h0: number, d1: number, h1: number, tint = cope.tint!) => m.quad(pull(p, d0, h0), pull(q, d0, h0), pull(q, d1, h1), pull(p, d1, h1), { ...cope, tint });
    strip(0, 0.14, w, 0.14);
    strip(w, 0.14, w + 0.04, 0);
    strip(0, -deep, 0, 0.14, shade(cope.tint!, 0.92));
    strip(w, -deep, 0, -deep);
    strip(w, -0.2, w, -deep);
  });
}
/** An iron band round both staves, its middle at y. */
export function collar(m: Mason, y: number, h = 0.56, t = 0.16) {
  for (const s of [-1, 1]) {
    m.box(STAVE.x + s * (out + t / 2), y - h / 2, STAVE.z, t, h, STAVE.deep + t * 2, steel);
    m.box(STAVE.x, y - h / 2, STAVE.z + s * (half + t / 2), out * 2, h, t, steel, 'ew');
    // Where its two halves are drawn together.
    for (const u of [-1, 1]) m.box(STAVE.x + s * (out + t + 0.05), y - h * 0.3, STAVE.z + u * 1.1, 0.12, h * 0.6, 0.18, deco({ ...steel, tint: 0xa4b0b8 }));
  }
}
/** The point on the collar's outside in this direction. */
const root = (a: number, t = 0.16): Q => {
  const [s, c] = [Math.sin(a), Math.cos(a)],
    k = Math.min((out + t) / Math.max(1e-6, Math.abs(s)), (half + t) / Math.max(1e-6, Math.abs(c)));
  return [STAVE.x + s * k, STAVE.z + c * k];
};
/** One bent timber from a to b, first out and then up. */
export function bent(m: Mason, a: P, b: P, w: number, h: number, c: Coat, n = 4) {
  const k: P = [a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.3, a[2] + (b[2] - a[2]) * 0.55],
    at = (t: number): P => [0, 1, 2].map((i) => a[i] * (1 - t) ** 2 + 2 * k[i] * t * (1 - t) + b[i] * t * t) as P;
  for (let i = 0; i < n; i++) beam(m, at(i / n - (i ? 0.012 : 0)), at((i + 1) / n + 0.012), w, h, c);
}
/** Where the rib's end comes out under the coping, and something can be hung on it. */
export const nose = (r: number, i: number, over = 0.3): Q => [STAVE.x + Math.sin(((i + 0.5) / 8) * Math.PI * 2) * (r + over), STAVE.z + Math.cos(((i + 0.5) / 8) * Math.PI * 2) * (r + over)];
/** A landing on the heddle, whole. `drop`: how far below it its collar sits. */
export function landing(m: Mason, o: Landing & { drop?: number }) {
  boards(m, o);
  const { y, r, drop = r * 0.5 } = o;
  collar(m, y - drop);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2,
      [x, z] = root(a),
      tip: Q = [STAVE.x + Math.sin(a) * (r - 0.3), STAVE.z + Math.cos(a) * (r - 0.3)];
    bent(m, [x, y - drop, z], [tip[0], y - 0.36, tip[1]], 0.26 + r * 0.012, 0.32 + r * 0.014, rib);
    const e = nose(r, i);
    beam(m, [tip[0], y - 0.32, tip[1]], [e[0], y - 0.32, e[1]], 0.3, 0.3, deco(rib));
  }
}
/** A small one beside the heddle, on one bent arm. */
export function perch(m: Mason, x: number, y: number, z: number, r = 1.85) {
  boards(m, { x, y, z, r, on: false, n: 16, board: 0.62, deep: 0.36 });
  const q = Math.max(STAVE.z - half + 0.3, Math.min(STAVE.z + half - 0.3, z)),
    face = STAVE.x + out;
  beam(m, [face, y - 0.4, q], [x + r * 0.55, y - 0.4, z], 0.3, 0.36, rib);
  bent(m, [face, y - 3, q], [x - r * 0.1, y - 0.5, z], 0.24, 0.28, rib, 5);
  for (const [h, k] of [[-0.4, 0.62], [-2.94, 0.5]]) m.box(face + 0.05, y + h - k / 2, q, 0.1, k, k, { ...steel, solid: false }, 'w');
}
/** Which way a door is from the heddle. */
export const toward = (x: number, z: number) => Math.atan2(x - STAVE.x, z - STAVE.z);
/** From a landing's mouth, `half` wide each way, to a sill along x at `to`, `to[2]` each way. Gives back the joists' ends, those on the left (-x) and those on the right. */
export function gangway(m: Mason, y: number, r: number, half: number, to: [x: number, z: number, half: number], apart = 1.9): [P[], P[]] {
  const a = toward(to[0], to[1]),
    [s, c] = [Math.sin(a), Math.cos(a)],
    f = Math.sqrt(r * r - half * half),
    from = (k: number): Q => [STAVE.x + s * f + c * half * k, STAVE.z + c * f - s * half * k],
    side = (k: number, t: number, over = 0): Q => {
      const [p, q] = [from(k), [to[0] + to[2] * k, to[1]]];
      return [p[0] + (q[0] - p[0]) * t + over * k * (c + (1 - c) * t), p[1] + (q[1] - p[1]) * t - over * k * s * (1 - t)];
    },
    long = Math.hypot(to[0] - STAVE.x, to[1] - STAVE.z) - f,
    many = Math.round(long / 0.52),
    joists = Math.round(long / apart);
  // Planks across it. The first lies square to the way one goes and the last along the sill, and those between turn with it.
  for (let i = 0; i < many; i++) {
    const [t0, t1] = [i / many, (i + 1) / many],
      [p, q, u, v] = [side(-1, t1), side(1, t1), side(1, t0), side(-1, t0)],
      w = Math.atan2(-(q[1] - p[1]), q[0] - p[0]),
      o: Q = [(p[0] + u[0]) / 2, (p[1] + u[1]) / 2],
      local = ([x, z]: Q, h = 0): P => [(x - o[0]) * Math.cos(w) - (z - o[1]) * Math.sin(w), h, (x - o[0]) * Math.sin(w) + (z - o[1]) * Math.cos(w)];
    m.at(o[0], y, o[1], w, () => {
      const a = ((i * 3) % 8 * 18 + 1.5) / 144, b = a + 15 / 144, d = Math.sin(i * 7.3);
      const tone = shade(0xbba99b, 0.89 + 0.17 * Math.abs(d));
      // The planks are shadowed at both ends by the coping. Sample
      // the middle of the way too, where the nails have worn bright.
      for (let j = 0; j < 4; j++) {
        const l = j / 2 - 1, h = l + 0.5;
        const uv = (s: number, t: number): [number, number] => [s, d + 0.43 * (t + 1)];
        const stain = (t: number) => shade(tone, 1.05 - 0.26 * Math.abs(t));
        m.quad(local(side(l, t1)), local(side(h, t1)), local(side(h, t0)), local(side(l, t0)),
          { ...floor, tint: tone, cell: 99 }, [uv(a, l), uv(a, h), uv(b, h), uv(b, l)],
          { tint: [stain(l), stain(h), stain(h), stain(l)] });
      }
      for (const j of [-1, 1]) {
        const [x, z] = side(j * 0.8, (t0 + t1) / 2);
        m.bar(local([x, z]), local([x, z], 0.018), 0.044, deco(steel), 5);
      }
      m.quad(local(v, -0.2), local(u, -0.2), local(q, -0.2), local(p, -0.2), { ...rib, tint: 0xa88462 });
    });
  }
  const ends: [P[], P[]] = [[], []];
  for (const k of [-1, 1]) {
    const [p, q] = [side(k, -0.02, 0.05), side(k, 1, 0.05)];
    beam(m, [p[0], y - 0.17, p[1]], [q[0], y - 0.17, q[1]], 0.34, 0.65, cope);
  }
  for (let i = 0; i < joists; i++) {
    const t = (i + 0.6) / joists,
      [p, q] = [side(-1, t, 0.62), side(1, t, 0.62)];
    beam(m, [p[0], y - 0.62, p[1]], [q[0], y - 0.62, q[1]], 0.26, 0.3, { ...rib, solid: false });
    ends[0].push([p[0], y - 0.62, p[1]]);
    ends[1].push([q[0], y - 0.62, q[1]]);
  }
  // Where the landing's boards and the planks meet lies one broad plank over both.
  const [p, q] = [side(-1, 0, -0.1), side(1, 0, -0.1)];
  beam(m, [p[0], y - 0.01, p[1]], [q[0], y - 0.01, q[1]], 0.62, 0.09, cope);
  return ends;
}
/** What holds a gangway up: from each side of its door a hawser to a collar on the heddle, and off that a line down to every joist's end but the last. `post`: how high up by the door. */
export function sling(m: Mason, y: number, to: [number, number, number], ends: [P[], P[]], post: number, up: number, o: { r?: number; own?: boolean } = {}) {
  const [X, Z, w] = to;
  if (o.own) collar(m, up);
  for (const s of [-1, 1]) {
    const from: P = [X + s * (w + 0.05), y + post, Z - 0.3],
      end: P = s < 0 ? [STAVE.x - 0.4, up, STAVE.z + half + 0.2] : [STAVE.x + out + 0.2, up, STAVE.z + half - 0.7],
      on = (t: number): P => [from[0] + (end[0] - from[0]) * t, from[1] + (end[1] - from[1]) * t - 3.6 * t * (1 - t), from[2] + (end[2] - from[2]) * t],
      long = (end[0] - from[0]) ** 2 + (end[2] - from[2]) ** 2;
    tube(m, Array.from({ length: 9 }, (_, i) => on(i / 8)), o.r ?? 0.13, hawser, { n: 6, caps: true });
    for (const foot of ends[s < 0 ? 0 : 1].slice(0, -1)) {
      // The hawser's nearest point, seen from above.
      const t = ((foot[0] - from[0]) * (end[0] - from[0]) + (foot[2] - from[2]) * (end[2] - from[2])) / long;
      m.bar(on(Math.min(0.95, t)), foot, 0.035, hawser, 5);
      m.bar([foot[0], y - 0.79, foot[2]], [foot[0], y - 0.45, foot[2]], 0.12, { ...steel, solid: false }, 6);
    }
  }
}
/** A stout iron post that a hawser is made fast to, with three turns of it on. */
export function bollard(m: Mason, x: number, y: number, z: number) {
  turned(m, x, y, z, [[0, 0.46], [0.1, 0.46], [0.14, 0.27], [0.78, 0.25], [0.86, 0.42], [0.98, 0.42], [1.04, 0]], 10, { ...steel, solid: 'metal' });
  for (const h of [0.34, 0.5, 0.66]) tube(m, ring(x, y + h, z, 0.35, { n: 10 }), 0.095, hawser, { n: 5, caps: false });
}
/** A landing's lantern, hung by its top at y: oiled cloth on three hoops, so big and so plain that from below it is a round light and nothing else. */
export function lantern(m: Mason, r: Parameters<Shape>[1], x: number, y: number, z: number) {
  const warm = 0xffc27a,
    low = y - 2.1;
  m.bar([x, y, z], [x, low + 1.24, z], 0.035, { ...steel, solid: false, tint: 0x4c5860 }, 4);
  turned(m, x, low, z, [[0, 0.3], [0.2, 0.5], [0.55, 0.6], [0.9, 0.5], [1.1, 0.3]], 10, { tint: warm, glow: 0.95, solid: false });
  turned(m, x, low + 1.08, z, [[0, 0.36], [0.1, 0.34], [0.24, 0.08]], 10, { ...steel, solid: false, tint: 0x4c5860 });
  for (const [h, k] of [[0.2, 0.51], [0.55, 0.61], [0.9, 0.51]]) tube(m, ring(x, low + h, z, k, { n: 10 }), 0.018, { ...steel, solid: false, tint: 0x8c6a48 }, { n: 3, caps: false });
  m.lamp(x, low + 0.5, z, warm, 16, 2.4);
  r.halo(x, low + 0.5, z, warm, 5, 0.6, 0.06);
}
/** What is left over of a hawser, laid down in turns. */
export function coil(m: Mason, x: number, y: number, z: number, r = 0.85, turn = 0) {
  const pts: P[] = [];
  // Out along the floor, up a turn and in again, and the end lying over it.
  for (let i = 0; i <= 44; i++) {
    const a = turn + i * 0.5236,
      k = i < 15 ? r * (0.62 + (0.38 * i) / 15) : i < 36 ? r * (1 - ((i - 15) % 12) * 0.014) : r * (1 - (i - 36) * 0.055);
    pts.push([x + Math.sin(a) * k, y + 0.1 + (i < 15 ? 0 : Math.min(3, (i - 15) / 9) * 0.17), z + Math.cos(a) * k]);
  }
  tube(m, pts, 0.1, { ...hawser, solid: 'cloth' }, { n: 5, caps: true });
}
