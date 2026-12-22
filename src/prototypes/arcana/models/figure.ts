/**
 * The body plan everyone shares: 120 units tall, standing on y = 0, facing +z, R = the figure's own right (−x).
 * knight.ts and people.ts dress it.
 */
import type { V3 } from '../engine/clay';
import type { Kit, NodeOpts } from '../engine/kit';

export const HIP = 62, SHOULDER: V3 = [11.6, 29.5, -0.5], NECK: V3 = [0, 34.5, -0.6], UPPER = 19, FORE = 17.5, HIP_X = 5.4, THIGH = 29, SHIN = 28;

/** Joint angles in degrees [x, y, z]. Arms and legs hang straight down at zero. x < 0 swings forward, z lifts sideways. */
export interface Pose { hips?: V3; body?: V3; head?: V3; armL?: V3; armR?: V3; foreL?: V3; foreR?: V3; handL?: V3; handR?: V3; legL?: V3; legR?: V3; shinL?: V3; shinR?: V3; footL?: V3; footR?: V3 }
export type Joint = keyof Pose;

/** Lay out the joints. Hang parts on `${name}.${joint}` with { parent }. Origin of every limb part is its upper joint. */
export function skeleton(k: Kit, name: string, pose: Pose, o: NodeOpts & { seated?: boolean; /** Shoulder and hip width, 1 = a broad man in armour. */ width?: number } = {}): void {
  const { at = [0, 0, 0], seated, width = 1, ...rest } = o, j = (n: Joint, parent: string, p: V3) => k.pivot(`${name}.${n}`, { parent, at: p, rot: pose[n] });
  k.pivot(name, { ...rest, at });
  j('hips', name, [0, seated ? 0 : HIP, 0]);
  j('body', `${name}.hips`, [0, 0, 0]);
  j('head', `${name}.body`, NECK);
  for (const s of ['L', 'R'] as const) {
    const x = s === 'L' ? 1 : -1;
    j(`arm${s}`, `${name}.body`, [SHOULDER[0] * x * width, SHOULDER[1], SHOULDER[2]]);
    j(`fore${s}`, `${name}.arm${s}`, [0, -UPPER, 0]);
    j(`hand${s}`, `${name}.fore${s}`, [0, -FORE, 0]);
    j(`leg${s}`, `${name}.hips`, [HIP_X * x * Math.min(1, width + 0.08), 0, 0]);
    j(`shin${s}`, `${name}.leg${s}`, [0, -THIGH, 0]);
    j(`foot${s}`, `${name}.shin${s}`, [0, -SHIN, 0]);
  }
}

export const SKIN = { fair: 0xefc39c, warm: 0xdda274, tan: 0xc07f52, brown: 0x8f5a3c, deep: 0x5f3b2a } as const;
