/**
 * FIRE and what falls with it, drawn the way an animator draws it: three drawings of a flame shown in turn, each a cut-out of red,
 * orange and yellow with real thickness. For torches, burning towers, flaming leaves.
 *
 *   flame(k, 'f', { at, h: 40, lean: 0.2 })      stands on its origin, h high; `lean` −1…1 is where the wind blows it
 *   burn(r, 'f', t, { beats: 8 })                call every frame with a held t; `beats` whole rounds of the three drawings per loop
 *   yod(k, 'y0', { at })                         a falling spark in the shape of the letter yod; `like: 'y0'` for more of the same
 *   bolt(k, 'b', points, { w, head })            lightning: a flat zigzag of gold through scene points, with an arrow head
 *   studio
 */
import type { P2 } from '../engine/clay';
import { defineScene, held, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';

export interface FlameOpts extends NodeOpts { h?: number; w?: number; lean?: number; /** [outside, middle, heart]. */ colors?: readonly [number, number, number]; res?: number; /** Share the drawings of another flame. */ like?: string }
/** Tongues from left to right for each drawing: [foot x, tip x, tip height], then the height of the notch after it. */
const DRAWN: readonly (readonly (readonly [number, number, number])[])[] = [
  [[-0.36, -0.42, 0.52], [-0.06, 0.06, 1], [0.28, 0.40, 0.66]],
  [[-0.34, -0.30, 0.7], [0.02, -0.02, 0.92], [0.30, 0.44, 0.46]],
  [[-0.36, -0.46, 0.4], [-0.08, 0.10, 0.86], [0.24, 0.30, 0.8]],
];
/** Outline of one drawing: every tongue climbs in an S and ends in a point, the notches between them are round. */
function outline(d: (typeof DRAWN)[number], w: number, h: number, lean: number): P2[] {
  const out: P2[] = [], sway = (x: number, y: number): P2 => [(x + lean * 0.5 * y * y) * w, y * h], bow = (a: P2, c: P2, b: P2) => { for (let i = 1; i <= 5; i++) { const t = i / 5, s = 1 - t; out.push(sway(s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1])); } };
  let at: P2 = [-0.3, 0]; out.push(sway(...at));
  d.forEach(([foot, tip, top], i) => {
    const next = d[i + 1], from: P2 = i ? at : [-0.52, 0.2]; if (!i) bow(at, [-0.5, 0.02], from);
    const peak: P2 = [tip, top], notch: P2 = next ? [(foot + next[0]) / 2 + 0.03, Math.min(top, next[2]) * 0.52] : [0.5, 0.18];
    bow(from, [foot - 0.2, from[1] + (top - from[1]) * 0.62], peak); bow(peak, [foot + 0.17, notch[1] + (top - notch[1]) * 0.42], notch); at = notch;
  });
  bow(at, [0.46, 0.02], [0.28, 0]);
  return out;
}
export function flame(k: Kit, name: string, o: FlameOpts = {}): string {
  const { like, h = 40, w = h * 0.62, lean = 0, colors = [0xd83c2a, 0xf68b2c, 0xffe07a], res = Math.max(0.7, Math.min(2.2, 46 / h)), ...node } = o;
  k.pivot(name, node);
  DRAWN.forEach((d, i) => like ? k.copy(`${name}.${i}`, `${like}.${i}`, { parent: name, group: node.group ?? name }) : k.clay(`${name}.${i}`, { parent: name, group: node.group ?? name, res, soft: 0.3, shadow: false, ink: 'soft', pop: node.pop }, (c) => c.glow(4, () => {
    c.prism(outline(d, w, h, lean), 'z', -w * 0.08, w * 0.08, colors[0]);
    c.prism(outline(d, w * 0.7, h * 0.7, lean * 0.8), 'z', -w * 0.12, w * 0.12, colors[1]);
    c.prism(outline(d, w * 0.38, h * 0.4, lean * 0.6), 'z', -w * 0.16, w * 0.16, colors[2]);
  })));
  return name;
}
/** Shows the three drawings in turn, and lets the whole flame stretch a little. */
export function burn(r: Rig, name: string, t: number, o: { beats?: number; phase?: number; size?: number } = {}): void {
  const { beats = 8, phase = 0, size = 1 } = o, now = Math.floor((((t + phase) * beats * 3) % 3 + 3) % 3);
  for (let i = 0; i < 3; i++) r.show(`${name}.${i}`, i === now);
  r.scale(name, size * (1 + 0.07 * wave(t, beats, phase)));
}
/** A falling spark, drawn like the letter yod: a drop with a hooked head. About 11 high. */
export function yod(k: Kit, name: string, o: NodeOpts & { color?: number; like?: string } = {}): string {
  const { color = 0xf7dc55, like, ...node } = o;
  if (like) return k.copy(name, like, { group: name, ...node });
  return k.clay(name, { shadow: false, group: name, ...node, res: 1.8, soft: 0.4 }, (c) => c.glow(4, () => c.prism([[-5, 5.8], [-1, 5.6], [2.6, 4], [4.4, 1], [4, -2.4], [1.6, -5], [-1.8, -5.8], [-3.6, -4], [-3.4, -1], [-2, 1.6], [-3.4, 3.8]], 'z', -1.6, 1.6, color)));
}
/** Lightning through scene points, first the far end, last the tip. */
export function bolt(k: Kit, name: string, pts: readonly P2[], o: NodeOpts & { w?: number; /** Size of the arrow head, 0 = none. */ head?: number; color?: number } = {}): string {
  const { w = 7, head = 0, color = 0xf9dc4a, ...node } = o, n = pts.length;
  return k.clay(name, { ink: 'soft', shadow: false, group: name, ...node, res: 1.1, soft: 0.3 }, (c) => c.glow(6, () => {
    // Each stroke is a sliver, fat at the elbow, so it looks cut with a knife.
    const [tip, from] = [pts[n - 1], pts[n - 2]], D: P2 = [tip[0] - from[0], tip[1] - from[1]], L = Math.hypot(...D), u: P2 = [D[0] / L, D[1] / L];
    for (let i = 0; i + 1 < n; i++) {
      const a = pts[i], b: P2 = i + 2 === n && head ? [tip[0] - u[0] * head * 0.7, tip[1] - u[1] * head * 0.7] : pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, A = w * (i ? 0.62 : 0.4), B = w * 0.5, e = w * 0.4;
      c.prism([[a[0] - (dx / l) * e + nx * A * 0.6, a[1] - (dy / l) * e + ny * A * 0.6], [b[0] + (dx / l) * e * 0.5 + nx * B, b[1] + (dy / l) * e * 0.5 + ny * B], [b[0] + (dx / l) * e - nx * B * 0.4, b[1] + (dy / l) * e - ny * B * 0.4], [a[0] - (dx / l) * e * 0.5 - nx * A, a[1] - (dy / l) * e * 0.5 - ny * A]], 'z', -w * 0.24, w * 0.24, color);
    }
    if (head) c.prism([tip, [tip[0] - u[0] * head * 1.25 - u[1] * head * 0.62, tip[1] - u[1] * head * 1.25 + u[0] * head * 0.62], [tip[0] - u[0] * head * 0.72, tip[1] - u[1] * head * 0.72], [tip[0] - u[0] * head * 1.25 + u[1] * head * 0.62, tip[1] - u[1] * head * 1.25 - u[0] * head * 0.62]], 'z', -w * 0.3, w * 0.3, color);
  }));
}
export const studio = defineScene({ loop: 3, build(k) {
  k.sky({ stops: [[-1, 0x2c2440], [1, 0x3c3458]] }); k.light({ dir: [-0.5, 0.6, 0.6], tones: 'night' }); k.hold(24);
  flame(k, 'a', { at: [-50, 0, 0], h: 70 }); flame(k, 'b', { at: [10, 0, 0], h: 40, lean: 0.6 }); flame(k, 'c', { at: [50, 0, 0], h: 22, lean: -0.4 }); yod(k, 'y', { at: [-90, 40, 0] }); yod(k, 'y2', { at: [-94, 60, 0], like: 'y' });
  bolt(k, 'l', [[110, 100], [100, 60], [80, 84], [84, 50], [66, 58], [40, 40]], { head: 16 });
}, tick(r, time) { const t = held(time, 24); burn(r, 'a', t); burn(r, 'b', t, { phase: 0.05 }); burn(r, 'c', t, { phase: 0.02 }); },
audio: { root: 'D3', scale: 'minor', layers: [{ type: 'fire', gain: 0.3 }] } });
