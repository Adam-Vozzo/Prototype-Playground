/**
 * The one thing the Mooring is made of: a round landing of boards, threaded on the still heddle. An iron collar is clamped round both staves, eight ribs spring from it as from the
 * foot of a mushroom, and on the ribs lies the floor with a coping round it. Where there is a door the floor has a tongue that goes to it, and that hangs from the next collar on two
 * hawsers. They are all alike, large and small; whoever has seen one from below has seen what carries them all.
 */
import type { Coat, Mason } from '../../../areas/mason';
import { beam, deco, shade, tube, type P } from './kit';

/** The staves' middle, half the space between them, how thick and how deep they are. */
export const STAVE = { x: 3, z: 1, gap: 1.2, thick: 1.1, deep: 7 };
const out = STAVE.gap + STAVE.thick,
  half = STAVE.deep / 2;

export const floor: Coat = { tex: 'washedoak', tint: 0xc6b496, solid: 'wood', cell: 3 },
  rib: Coat = { tex: 'washedoak', tint: 0x8a6448, solid: 'wood', cell: 6 },
  cope: Coat = { tex: 'washedoak', tint: 0x74523c, solid: 'wood', cell: 4 },
  steel: Coat = { tex: 'reediron', tint: 0x7c8a94, solid: 'metal', cell: 6 },
  hawser: Coat = { tex: 'twist', tint: 0xe8d8b6, solid: false, cell: 6 };

type Q = [x: number, z: number];
/** What a taut string round these points would be, going round from +z towards +x. */
function hull(pts: Q[]): Q[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    turn = (o: Q, a: Q, b: Q) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
    side = (list: Q[]) => {
      const h: Q[] = [];
      for (const p of list) {
        while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) >= 0) h.pop();
        h.push(p);
      }
      return h.slice(0, -1);
    };
  return [...side(s), ...side(s.reverse())];
}
export interface Landing {
  x?: number;
  z?: number;
  y: number;
  r: number;
  /** Where the tongue ends: the middle of a sill along x, and half how wide it is there. */
  to?: [x: number, z: number, half: number];
  /** The staves go through it. */
  on?: boolean;
  n?: number;
  tint?: number;
  /** Width of a board. */
  board?: number;
  deep?: number;
}
/** The floor alone, with its coping. Gives back its outline. */
export function boards(m: Mason, o: Landing): Q[] {
  const { x = STAVE.x, z = STAVE.z, y, r, to, on = true, n = 32, board = 0.78, deep = 0.5 } = o,
    round = Array.from({ length: n }, (_, i): Q => [x + Math.sin((i / n) * Math.PI * 2) * r, z + Math.cos((i / n) * Math.PI * 2) * r]),
    ends: Q[] = to ? [[to[0] - to[2], to[1]], [to[0] + to[2], to[1]]] : [],
    line = hull([...round, ...ends]),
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
        c = { ...floor, tint: shade(o.tint ?? floor.tint!, 0.97 + ((i * 7 + k * 3) % 5) * 0.012) },
        cut = on && k === 1,
        // Either side of the staves, or right across.
        lay = (l0: number, l1: number, r0: number, r1: number) => {
          m.quad([l1, y, z1], [r1, y, z1], [r0, y, z0], [l0, y, z0], c);
          m.quad([l0, y - 0.2, z0], [r0, y - 0.2, z0], [r1, y - 0.2, z1], [l1, y - 0.2, z1], { ...rib, tint: shade(0xa88462, 0.9 + ((i * 5) % 4) * 0.05) });
        };
      if (cut) lay(a[0], b[0], STAVE.x - out, STAVE.x - out), lay(STAVE.x + out, STAVE.x + out, a[1], b[1]);
      else lay(a[0], b[0], a[1], b[1]);
    }
  }
  // The coping: a hand high, so that one's foot finds the edge before one's eye does.
  const mid = line.reduce((s, q) => [s[0] + q[0] / line.length, s[1] + q[1] / line.length] as Q, [0, 0] as Q);
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length];
    // Not across the sill.
    if (to && Math.abs(a[1] - to[1]) < 1e-3 && Math.abs(b[1] - to[1]) < 1e-3) return;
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
  return line;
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
/** A landing on the heddle, whole. `deep`: how far below it its collar sits. `ribs`: at which of the eight there is one. */
export function landing(m: Mason, o: Landing & { drop?: number; ribs?: (x: number, z: number) => boolean }) {
  const line = boards(m, o),
    { y, r, drop = r * 0.5 } = o;
  collar(m, y - drop);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2,
      [x, z] = root(a),
      tip: Q = [STAVE.x + Math.sin(a) * (r - 0.3), STAVE.z + Math.cos(a) * (r - 0.3)];
    if (o.ribs && !o.ribs(...tip)) continue;
    bent(m, [x, y - drop, z], [tip[0], y - 0.36, tip[1]], 0.26 + r * 0.012, 0.32 + r * 0.014, rib);
  }
  return line;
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
/** What holds a tongue up: from each side of the sill a hawser to a collar on the heddle, and off it lines down to the coping. `post`: height of what it passes over by the door. */
export function sling(m: Mason, y: number, to: [number, number, number], line: Q[], post: number, up: number, o: { lines?: number; r?: number; own?: boolean } = {}) {
  const [X, Z, w] = to,
    many = o.lines ?? 4;
  if (o.own) collar(m, up);
  for (const s of [-1, 1]) {
    const from: P = [X + s * (w + 0.05), y + post, Z - 0.3],
      end: P = s < 0 ? [STAVE.x - 0.4, up, STAVE.z + half + 0.2] : [STAVE.x + out + 0.2, up, STAVE.z + half - 0.7],
      sag = 0.9,
      on = (t: number): P => [from[0] + (end[0] - from[0]) * t, from[1] + (end[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (end[2] - from[2]) * t];
    tube(m, Array.from({ length: 9 }, (_, i) => on(i / 8)), o.r ?? 0.13, hawser, { n: 6, caps: true });
    for (let i = 1; i <= many; i++) {
      // Down to the floor's own edge, as near under it as that goes.
      const [a, , c] = on((i / (many + 1)) * 0.72),
        at = on((i / (many + 1)) * 0.72);
      let best: Q = line[0],
        d = 1e9;
      line.forEach((p, k) => {
        const q = line[(k + 1) % line.length];
        for (let t = 0; t <= 1; t += 0.05) {
          const e: Q = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
            l = (e[0] - a) ** 2 + (e[1] - c) ** 2;
          if (Math.abs(e[1] - Z) > 0.2 && l < d) (d = l), (best = e);
        }
      });
      const foot: P = [best[0], y - 0.3, best[1]];
      m.bar(at, foot, 0.045, hawser, 5);
      m.bar([foot[0], y - 0.42, foot[2]], [foot[0], y - 0.2, foot[2]], 0.12, { ...steel, solid: false }, 6);
    }
  }
}
