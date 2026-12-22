/**
 * People. One shared body plan for every card: the same proportions, joints, face and hands,
 * dressed by outfit modules. A figure is 120 units tall, stands at y = 0 and faces +z.
 * R is the figure's own right hand side (−x).
 */
import type { Clay, Paint, V3 } from '../engine/clay';
import { mix } from '../engine/color';
import type { Kit, NodeOpts } from '../engine/kit';

export const HIP = 62, SHOULDER: V3 = [11.6, 29.5, -0.5], NECK: V3 = [0, 34.5, -0.6], UPPER = 19, FORE = 17.5, HIP_X = 5.4, THIGH = 29, SHIN = 28;

/** Joint angles in degrees [x, y, z]. Arms and legs hang straight down at zero. x < 0 swings forward, z lifts sideways. */
export interface Pose { hips?: V3; body?: V3; head?: V3; armL?: V3; armR?: V3; foreL?: V3; foreR?: V3; handL?: V3; handR?: V3; legL?: V3; legR?: V3; shinL?: V3; shinR?: V3; footL?: V3; footR?: V3 }
export type Joint = keyof Pose;

/** Lay out the joints. Hang parts on `${name}.${joint}` with { parent }. Origin of every limb part is its upper joint. */
export function skeleton(k: Kit, name: string, pose: Pose, o: NodeOpts & { seated?: boolean } = {}): void {
  const { at = [0, 0, 0], seated, ...rest } = o, j = (n: Joint, parent: string, p: V3) => k.pivot(`${name}.${n}`, { parent, at: p, rot: pose[n] });
  k.pivot(name, { ...rest, at });
  j('hips', name, [0, seated ? 0 : HIP, 0]);
  j('body', `${name}.hips`, [0, 0, 0]);
  j('head', `${name}.body`, NECK);
  for (const s of ['L', 'R'] as const) {
    const x = s === 'L' ? 1 : -1;
    j(`arm${s}`, `${name}.body`, [SHOULDER[0] * x, SHOULDER[1], SHOULDER[2]]);
    j(`fore${s}`, `${name}.arm${s}`, [0, -UPPER, 0]);
    j(`hand${s}`, `${name}.fore${s}`, [0, -FORE, 0]);
    j(`leg${s}`, `${name}.hips`, [HIP_X * x, 0, 0]);
    j(`shin${s}`, `${name}.leg${s}`, [0, -THIGH, 0]);
    j(`foot${s}`, `${name}.shin${s}`, [0, -SHIN, 0]);
  }
}

export interface Face {
  skin?: number;
  lips?: number;
  brow?: number;
  iris?: number;
  /** 0 closed … 1 open wide. */
  eyes?: number;
  /** 0 closed … 1 shouting. */
  mouth?: number;
  /** −1 stern brow … 1 raised, tender. */
  mood?: number;
  /** Broader jaw and brow. */
  strong?: boolean;
}
export const SKIN = { fair: 0xefc39c, warm: 0xdda274, tan: 0xc07f52, brown: 0x8f5a3c, deep: 0x5f3b2a } as const;

/** Head without hair: origin at the base of the skull, crown at y ≈ 18, nose toward +z. Sculpt at res 2.5–3. */
export function head(c: Clay, o: Face = {}): void {
  const { skin = SKIN.fair, eyes = 0.75, mouth = 0, mood = 0, strong = false } = o, brow = o.brow ?? 0x4a2a1c, iris = o.iris ?? 0x3b4a5e;
  const lips = o.lips ?? mix(skin, 0xa8323a, 0.55), blush = mix(skin, 0xd85a48, 0.28), w = strong ? 1.06 : 1;
  // Warmth in the cheeks, nose and chin, painted into the skin.
  const flesh: Paint = (_a, _b, _c, x, y, z) => {
    const cheek = Math.exp(-((Math.abs(x) - 3.7) ** 2 + (y - 6.4) ** 2) / 4.2) * (z > 0 ? 1 : 0), nose = Math.exp(-(x * x + (y - 6.6) ** 2) / 1.4) * (z > 6 ? 0.7 : 0);
    return mix(skin, blush, Math.round(Math.min(1, cheek + nose) * 5) / 5);
  };
  c.ball(0, 11.6, -1.2, [5.55 * w, 6.2, 6.9], flesh);
  c.soft(3.2, () => {
    c.limb([0, 9.6, 1.2], [0, 4.0, 2.6], 5.1 * w, 3.0 * w, flesh);
    c.mirror(() => c.ball(2.9 * w, 4.9, 0.4, [2.0, 2.7, 3.3], flesh));
    c.limb([0, 4, -1.6], [0, -5, -2.4], 2.65 * w, 2.95 * w, flesh);
  });
  c.soft(1.6, () => {
    c.ball(0, 1.75, 4.5, [1.6 * w, 1.3, 1.5], flesh);
    c.mirror(() => c.ball(3.45 * w, 7.0, 3.6, [1.6, 1.35, 1.7], flesh));
    c.mirror(() => c.limb([0.8, 10.35, 5.6], [4.1, 10.5 + mood * 0.4, 3.9], 0.85, 0.7, flesh));
  });
  // Sockets first, then the nose stands proud between them.
  c.soft(1.1, () => c.cut(() => c.mirror(() => c.ball(2.4, 8.85, 6.9, [1.65, 1.0, 1.25], flesh))));
  c.soft(0.9, () => {
    c.limb([0, 9.9, 5.8], [0, 6.75, 7.35], 0.56, 0.72, flesh);
    c.ball(0, 6.55, 7.25, 0.82, flesh);
    c.mirror(() => c.ball(0.82, 6.35, 6.6, [0.58, 0.5, 0.75], flesh));
  });
  c.soft(0.5, () => {
    c.mirror(() => c.ball(5.75 * w, 7.9, -0.7, [0.8, 1.95, 1.3], flesh));
    c.cut(() => c.mirror(() => c.ball(6.55 * w, 8.1, -0.4, [0.55, 1.05, 0.65], flesh)));
  });
  // Eyes: painted almonds under a dark lash line.
  c.mirror(() => c.ball(2.35, 8.75, 4.95, [1.65, 1.0, 1.25], (x, y) => {
    const u = (x - 2.35) / 1.65, v = (y - 8.75) / 1.0, lid = 0.62 - (1 - eyes) * 1.35 - u * u * 0.45;
    if (v > lid + 0.34) return flesh(0, 0, 0, x, y, 5) as number;
    if (v > lid) return u > 0.8 || eyes > 0.1 ? 0x2a1a18 : mix(skin, 0x2a1a18, 0.8);
    if (v < -0.62 + u * u * 0.4) return mix(skin, 0x8a4a3a, 0.3);
    return Math.abs(u + 0.02) < 0.40 ? (Math.hypot(u, v - 0.05) < 0.2 ? 0x14121a : iris) : 0xf3ece0;
  }));
  c.mirror(() => c.tube([[0.9, 10.3 + mood * 0.7, 6.15], [2.5, 10.95 + mood * 0.3, 5.5], [4.2, 10.45 - mood * 0.3, 3.95]], [0.2, 0.26, 0.1], mix(skin, brow, 0.78)));
  if (mouth > 0.05) {
    const h = 0.35 + mouth * 1.15, y = 4.5 - mouth * 0.7;
    c.soft(0.6, () => c.ball(0, y, 5.6, [1.75, h + 0.65, 1.3], lips));
    c.cut(() => c.ball(0, y, 7.2, [1.2, h, 1.7], 0));
    c.ball(0, y, 4.9, [1.35, h, 0.9], 0x3a1418);
    if (mouth > 0.4) c.box(0, y + h * 0.72, 5.75, 1.9, 0.45, 0.7, 0.15, 0xf3ece0);
  } else {
    c.soft(0.4, () => {
      c.tube([[-1.75, 4.62, 5.35], [-0.6, 4.95, 6.15], [0, 4.8, 6.3], [0.6, 4.95, 6.15], [1.75, 4.62, 5.35]], [0.2, 0.44, 0.4, 0.44, 0.2], lips);
      c.tube([[-1.4, 4.35, 5.5], [0, 4.05, 6.15], [1.4, 4.35, 5.5]], [0.25, 0.55, 0.25], lips);
    });
  }
}

/**
 * A hand, origin at the wrist, fingers toward −y. side 1 = left, −1 = right (palms face inward).
 * 'grip' closes around a shaft that runs along z through [0, −4.4, 0]; 'open' is relaxed; 'point' extends the first finger.
 */
export function hand(c: Clay, side: 1 | -1, kind: 'grip' | 'open' | 'point', p: Paint): void {
  const s = side, f = 0.88;
  c.soft(1.2, () => { c.limb([0, 1.5, 0], [0.2 * s, -1.4, 0], 1.75, 2.1, p); c.box(1.0 * s, -3.0, 0, 2.6, 4.6, 5.6, 1.1, p); });
  for (let i = 0; i < 4; i++) {
    const z = 2.25 - i * 1.5, len = [0.92, 1, 0.95, 0.8][i];
    if (kind === 'grip') c.tube([[1.7 * s, -4.6, z], [1.1 * s, -6.6, z], [-0.9 * s, -6.9, z], [-2.0 * s, -5.3, z], [-1.6 * s, -3.6, z]], [f, f, f * 0.98, f * 0.95, f * 0.85], p);
    else if (kind === 'point' && i > 0) c.tube([[1.4 * s, -4.8, z], [0.8 * s, -6.6, z], [-0.8 * s, -6.2, z], [-0.7 * s, -4.4, z]], [f, f, f * 0.95, f * 0.85], p);
    else c.tube([[1.2 * s, -4.6, z], [1.1 * s, -7.2 * len, z * 1.12], [0.2 * s, -9.6 * len, z * 1.15], [-0.9 * s, -11.2 * len, z * 1.12]], [f, f * 0.95, f * 0.86, f * 0.7], p);
  }
  if (kind === 'grip') c.tube([[0.4 * s, -1.6, 2.6], [-1.2 * s, -2.6, 3.5], [-2.6 * s, -4.2, 2.6]], [1.05, 0.98, 0.8], p);
  else c.tube([[0.4 * s, -1.4, 2.4], [-0.6 * s, -3.4, 4.0], [-1.0 * s, -5.6, 4.5]], [1.05, 0.95, 0.72], p);
}
