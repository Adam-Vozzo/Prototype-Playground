/**
 * Wings. Few, long, broad feathers in three tiers, cut like paper: each has a dark trailing edge and a slanted tip.
 *
 *   wings(k, 'w', { at: [0, 92, -6], parent: 'angel.body', fold: 0.45, colors: 'red' })
 *       A pair of bird's wings. The origin sits between the shoulder blades, the wearer faces +z. `fold` 0 = thrown
 *       wide open, 0.45 = raised and hanging (Temperance, Judgement), 1 = closed at the back. `span` = tip to tip
 *       when open, 200 for a grown person. colors: 'red' | 'crimson' | 'white' | 'gold' or your own WingColors.
 *   beatWings(r, 'w', t, { beats: 2, amp: 10 })
 *       Slow beat; the hands of the wings follow late. Give it a held t. amp in degrees: 3 a breath, 10 hovering, 30 flight.
 *   batWings(k, 'w', { fold, span, colors })   The Devil's: bones, hooks and a scalloped skin. Same origin, same beatWings.
 *   studio, studioOpen, studioClosed, studioWhite, studioBat   Turntables.
 */
import { curve, facet, type Clay, type P2, type V3 } from '../engine/clay';
import { mix } from '../engine/color';
import { defineScene, held, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';

export interface WingColors {
  /** The arm and its short down. */
  edge: number;
  /** Middle feathers. */
  covert: number;
  /** Long feathers, taken in turn from the body outward. */
  long: readonly number[];
  /** Drawn edges between feathers. */
  line: number;
}
export const WING = {
  red: { edge: 0xdc3f42, covert: 0xa92c40, long: [0x74243e, 0x8c2a40, 0x5e2442, 0x74243e, 0x4f3a5e], line: 0x3a1630 },
  crimson: { edge: 0xc93440, covert: 0x7e2238, long: [0x54203a, 0x662440], line: 0x2c1228 },
  white: { edge: 0xf3ece2, covert: 0xe6dcd6, long: [0xd6cad0, 0xdfd4d4], line: 0x8d7f94 },
  gold: { edge: 0xf6d358, covert: 0xeabb3e, long: [0xdca132, 0xe6b03a], line: 0x8c5420 },
} satisfies Record<string, WingColors>;

export interface WingOpts extends NodeOpts {
  colors?: keyof typeof WING | WingColors;
  /** Tip to tip when wide open. */
  span?: number;
  fold?: number;
  /** Degrees the wings sweep back from the shoulders. */
  sweep?: number;
}

const RAD = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Values at fold 0, ½ and 1. */
const at3 = (f: number, a: number, b: number, c: number) => (f < 0.5 ? lerp(a, b, f * 2) : lerp(b, c, f * 2 - 1));
const go = (p: P2, a: number, l: number): P2 => [p[0] + Math.cos(a * RAD) * l, p[1] + Math.sin(a * RAD) * l];

/** Outline of a feather: [along, width before the quill, width behind it]. The tip is cut on the slant. */
const VANE = [[0, 0.55, 0.6], [0.3, 0.86, 0.9], [0.62, 1, 1], [0.82, 0.96, 0.82], [0.93, 0.66, 0.36], [1, 0.12, -0.02]];
/** Across it: the two edges, where the line is drawn, and the ridge of the quill. */
const ACROSS = [-1, -0.8, 0, 0.8, 1];
export interface Feather { p: P2; a: number; l: number; w: number; z: number; tone: number; line: number; bend?: number; tilt?: number }
/** One feather, for wings and tails of every bird. s = 1 left wing (+x), −1 right. */
export function feather(c: Clay, s: 1 | -1, f: Feather): void {
  const nv = VANE.length - 1, bend = f.bend ?? 0, tilt = f.tilt ?? 1.3;
  const surf = (u: number, v: number): V3 => {
    const i = Math.min(nv - 1, Math.floor(v * nv)), t = v * nv - i, q = VANE[i].map((n, k) => lerp(n, VANE[i + 1][k], t)), j = Math.min(3, Math.floor(u * 4)), a = lerp(ACROSS[j], ACROSS[j + 1], u * 4 - j);
    const m = go(f.p, f.a + bend * q[0] * 0.5, f.l * q[0]), d = (f.a + bend * q[0]) * RAD, o = a * (a < 0 ? q[2] : q[1]) * f.w;
    return [s * (m[0] - Math.sin(d) * o), m[1] + Math.cos(d) * o, f.z + a * tilt + (1 - Math.abs(a)) * Math.min(0.9, f.l * 0.018) - f.l * 0.04 * q[0] * q[0]];
  };
  c.sheet(Object.assign(surf, { grid: [4, nv] as const }), 0.9, (u, _v, side) => ((side === s ? u < 0.25 : u > 0.75) ? f.line : f.tone));
}

/** Where the bones are, as seen from the front, and which way the feathers hang from them. */
function frame(fold: number, span: number) {
  const k = span / 200, wrist = go([0, 0], at3(fold, 32, 47, 72), at3(fold, 40, 38, 34) * k), hand = at3(fold, 4, -58, -90), tip = go(wrist, at3(fold, 16, -26, -78), 13 * k);
  // The arm runs out before it climbs, so its upper edge is a hollow curve.
  const elbow: P2 = [wrist[0] * 0.56, wrist[1] * 0.36];
  return { k, wrist, tip, hand, elbow, inner: at3(fold, -100, -106, -97), outer: at3(fold, -56, -88, -92) };
}

export function wings(k: Kit, name: string, o: WingOpts = {}): void {
  const { colors = 'red', span = 200, fold = 0.45, sweep = 14, ...node } = o, col: WingColors = typeof colors === 'string' ? WING[colors] : colors, F = frame(fold, span), K = F.k;
  k.pivot(name, node);
  for (const [id, s] of [['L', 1], ['R', -1]] as const) {
    const n = (q: string) => `${name}.${q}${id}`, base = { group: `${node.group ?? name}.${id}`, turn: 0.05, res: 0.15 / K };
    k.pivot(n('arm'), { parent: name, group: base.group, at: [2.5 * s * K, 0, 0], rot: [0, sweep * s, 0] });
    k.pivot(n('hand'), { parent: n('arm'), at: [F.wrist[0] * s, F.wrist[1], 0] });
    const bone = (u: number): P2 => { const q = curve([[0, 0, 0], [F.elbow[0], F.elbow[1], 0], [F.wrist[0], F.wrist[1], 0]], u * 2); return [q[0], q[1]]; };
    /** Root of a feather on the hand (from its own joint) and its direction. */
    const finger = (u: number, a = 0): { p: P2; a: number } => ({ p: [(F.tip[0] - F.wrist[0]) * u, (F.tip[1] - F.wrist[1]) * u], a: lerp(F.outer + 5, F.hand, u) + a });
    const along = (u: number): { p: P2; a: number } => ({ p: bone(u), a: lerp(F.inner, F.outer, u ** 1.2) });
    const tone = (i: number) => col.long[i % col.long.length], line = col.line;
    // Long feathers: six on the hand, a fan whose tips stand apart, and five on the arm, shorter toward the body.
    k.clay(n('prim'), { ...base, parent: n('hand') }, (c) => {
      for (let i = 0; i < 6; i++) feather(c, s, { ...finger(i / 5), l: [48, 56, 62, 66, 65, 53][i] * K, w: [5.4, 5.4, 5.2, 5, 4.7, 4.2][i] * K, z: (-1.6 - 0.7 * i) * K, tone: tone(i + 1), line, bend: -10 });
    });
    k.clay(n('sec'), { ...base, parent: n('arm') }, (c) => {
      for (let i = 0; i < 5; i++) feather(c, s, { ...along(lerp(0.22, 0.98, i / 4)), l: lerp(29, 47, i / 4) * K, w: 5.6 * K, z: (3.2 - 0.6 * i) * K * 0.5, tone: tone(i), line, bend: -7 });
    });
    // Two tiers of coverts, before and behind; those of the hand go with the hand.
    for (const [part, up] of [['covA', 'arm'], ['covH', 'hand']] as const) k.clay(n(part), { ...base, parent: n(up), shadow: false }, (c) => {
      for (const f of [1, -1]) {
        const tier = (N: number, l0: number, l1: number, w: number, z: number, c0: number, off = 0) => { for (let i = 0; i < N; i++) { const u = (i + off) / (N - 1); feather(c, s, { ...(up === 'arm' ? along(lerp(0.16, 0.96, Math.min(1, u))) : finger(Math.min(1, u), 2)), l: lerp(l0, l1, u) * K, w: w * K, z: (f * z + 0.5 * (N / 2 - i) - (up === 'hand' ? 2 : 0)) * K, tone: c0, line, bend: -6, tilt: 0.9 * f }); } };
        if (up === 'arm') { tier(5, 18, 28, 5.6, 3, col.covert); if (f > 0) tier(4, 11, 15, 6, 4.4, mix(col.covert, col.edge, 0.5), 0.3); }
        else { tier(4, 29, 27, 5, 3, col.covert, 0.2); if (f > 0) tier(3, 15, 13, 5, 4.4, mix(col.covert, col.edge, 0.5), 0.3); }
      }
    });
    // The arm itself: one hard ridge from the shoulder over the wrist.
    k.clay(n('edge'), { ...base, parent: n('arm'), shadow: false, res: 1 / K, soft: 0.6 }, (c) => c.soft(2 * K, () => {
      const P = (p: P2): V3 => [p[0] * s, p[1], 0];
      c.tube([P([-1, -2]), P(F.elbow), P(F.wrist)], [4.4 * K, 5 * K, 5 * K], col.edge, 1);
      c.limb(P(F.wrist), P(go(F.tip, F.hand - 20, 5 * K)), 5 * K, 1.6 * K, col.edge, 1);
    }));
  }
}

export interface BatOpts extends NodeOpts { span?: number; fold?: number; sweep?: number; colors?: { skin: number; back: number; bone: number } }
/** Leather on long bones. A hook at the wrist and at every finger's end, the skin cut in hollow curves between them. */
export function batWings(k: Kit, name: string, o: BatOpts = {}): void {
  const { span = 190, fold = 0.14, sweep = 10, colors: col = { skin: 0xb9abb3, back: 0x8d7c8c, bone: 0x54414f }, ...node } = o, K = span / 190;
  const wrist = go([0, 0], at3(fold, 46, 58, 82), at3(fold, 46, 44, 40) * K), elbow: P2 = [wrist[0] * 0.62, wrist[1] * 0.4], foot: P2 = [2 * K, -34 * K];
  // Fingers from the wrist: [direction, length].
  const fan = [0, 1, 2].map((i) => [at3(fold, [38, -10, -62][i], [-8, -44, -76][i], [-76, -84, -92][i]), [40, 56, 60][i] * K]), tip = (i: number): P2 => go([0, 0], fan[i][0], fan[i][1]);
  k.pivot(name, node);
  for (const [id, s] of [['L', 1], ['R', -1]] as const) {
    const n = (q: string) => `${name}.${q}${id}`, base = { group: `${node.group ?? name}.${id}`, turn: 0.3, shade: 0.9 };
    k.pivot(n('arm'), { parent: name, group: base.group, at: [2.5 * s * K, 0, 0], rot: [0, sweep * s, 0] });
    k.pivot(n('hand'), { parent: n('arm'), at: [wrist[0] * s, wrist[1], 0] });
    /** Skin between two edges, a to b, running from its root (v = 0) to a hollow hem. */
    const skin = (c: Clay, root: (u: number) => P2, a: P2, b: P2, hollow: number, belly: number, z = 0) => c.sheet(facet((u, v) => {
      const q = root(u), h = Math.sin(Math.PI * u), w = v * (1 - hollow * h), x = lerp(q[0], lerp(a[0], b[0], u), w), y = lerp(q[1], lerp(a[1], b[1], u), w);
      return [x * s, y, z + belly * K * h * Math.sin(Math.PI * v * 0.75) * (1 - 0.3 * u)];
    }, 6, 4), 1.1, (_u, _v, side) => (side === s ? col.skin : col.back));
    const claw = (c: Clay, p: P2, a: number, r: number) => c.tube([[p[0] * s, p[1], 0], [go(p, a, 5 * K)[0] * s, go(p, a, 5 * K)[1], 0.5], [go(p, a - 38, 9.5 * K)[0] * s, go(p, a - 38, 9.5 * K)[1], 1.5]], [r, r * 0.8, 0.15], col.bone);
    k.clay(n('inner'), { ...base, parent: n('arm'), res: 0.3 / K }, (c) => {
      const under = go(wrist, fan[2][0] + 3, fan[2][1] * 0.9);
      skin(c, (u) => { const q = curve([[wrist[0], wrist[1], 0], [elbow[0], elbow[1], 0], [0, 0, 0]], u * 2); return [q[0], q[1]]; }, under, foot, 0.42, 7, -1.2);
    });
    k.clay(n('outer'), { ...base, parent: n('hand'), res: 0.3 / K }, (c) => { for (const i of [0, 1]) skin(c, () => [0, 0], tip(i), tip(i + 1), 0.3, 7); });
    const bone = { ...base, res: 1 / K, soft: 0.6, turn: 0.1, shadow: false };
    k.clay(n('bone'), { ...bone, parent: n('arm') }, (c) => c.tube([[-1 * s, -2, 0], [elbow[0] * s, elbow[1], 0.6], [wrist[0] * s, wrist[1], 0]], [3.6 * K, 2.5 * K, 2.2 * K], col.bone));
    k.clay(n('fingers'), { ...bone, parent: n('hand') }, (c) => {
      c.ball(0, 0, 0, 2.9 * K, col.bone);
      claw(c, [0, 0], at3(fold, 96, 100, 110), 1.9 * K);
      fan.forEach(([a, l], i) => { const m = go([0, 0], a + 5, l * 0.5), e = tip(i); c.tube([[0, 0, 0], [m[0] * s, m[1], 3 * K], [e[0] * s, e[1], 0.6]], [2.2 * K, 1.5 * K, 1.1 * K], col.bone); claw(c, e, a + 14, 1.1 * K); });
    });
  }
}

/** One slow beat of a pair. The wearer's right and left move together; the hands trail behind the arms. */
export function beatWings(r: Rig, name: string, t: number, o: { beats?: number; amp?: number; phase?: number } = {}): void {
  const { beats = 2, amp = 8, phase = 0 } = o;
  for (const [id, s] of [['L', 1], ['R', -1]] as const) {
    r.turn(`${name}.arm${id}`, 0, -s * amp * 0.5 * wave(t, beats, phase + 0.2), s * amp * wave(t, beats, phase));
    r.turn(`${name}.hand${id}`, 0, 0, s * amp * 0.9 * wave(t, beats, phase - 0.17));
  }
}

// ---- studio ------------------------------------------------------------------------------------------
const stage = (k: Kit, sky = 0xb9b0b4) => {
  k.hold(48);
  k.sky({ stops: [[-0.2, mix(sky, 0xffffff, 0.5)], [0.3, sky]] });
  k.light({ dir: [-0.66, 0.66, 0.36], tones: 'day', ink: 0.55, area: { r: 170, at: [0, 60, 0] } });
  k.land({ rect: [-200, -200, 200, 200], color: 0xd9b468 });
};
const pair = (o: WingOpts, sky?: number) => defineScene({
  loop: 6, build(k) {
    stage(k, sky);
    // A block for the wearer, so that size and seat can be judged.
    k.clay('body', { at: [0, 0, 0] }, (c) => { c.plate([[0, 14, 12], [60, 9, 7], [92, 12, 7], [96, 5, 5], [100, 4, 4]], 0xe6ded8, { n: 8, turn: 22.5 }); c.plate([[101, 4, 5], [108, 5.4, 6.4], [118, 4, 5]], 0xdda274, { n: 8, turn: 22.5 }); });
    wings(k, 'w', { at: [0, 90, -7], ...o });
  }, tick: (r, t) => beatWings(r, 'w', held(t, 48)), audio: { layers: [] },
});
export const studio = pair({});
export const studioOpen = pair({ fold: 0, colors: 'gold' });
export const studioClosed = pair({ fold: 1, colors: 'crimson' });
export const studioWhite = pair({ fold: 0.25, colors: 'white' });
export const studioBat = defineScene({ loop: 6, build(k) { stage(k, 0x4a3a52); batWings(k, 'w', { at: [0, 90, -7] }); k.clay('body', {}, (c) => { c.plate([[0, 14, 12], [60, 9, 7], [92, 12, 7], [96, 5, 5], [100, 4, 4]], 0xb4582e, { n: 8, turn: 22.5 }); c.plate([[101, 4, 5], [108, 5.4, 6.4], [118, 4, 5]], 0xb4582e, { n: 8, turn: 22.5 }); }); }, tick: (r, t) => beatWings(r, 'w', held(t, 48), { amp: 5 }), audio: { layers: [] } });
