import * as T from 'three';
import type { Player } from '../../game/types';
import type { Mover, Solids } from '../../game/solids';
import { clamp, lerp, smooth, UP, wrap } from './pose';

const down = new T.Vector3(0, -1, 0);

export class Foot {
  /** On the ground, under the ankle, in the world. */
  at = new T.Vector3();
  yaw = 0;
  /** + lifts the heel. */
  pitch = 0;
  /** Height above its ground while stepping. */
  lift = 0;
  planted = false;
  /** Where the current step left from, relative to the hero. */
  from = new T.Vector3();
  fromYaw = 0;
  /** Seconds into a standing step, or -1. */
  step = -1;
  /** What it stands on, if that goes anywhere, and where on it. */
  on: Mover | null = null;
  spot = new T.Vector3();
  turned = 0;
}
const heading = (m: Mover) => Math.atan2(m.matrix.elements[8], m.matrix.elements[10]);
/**
 * Feet that stay where they were put. A step's length sets the pace, so the cycle is locked to distance travelled, and
 * a foot on the ground is held in the world until it is lifted. Standing still, a foot that has drifted takes a small step.
 */
export class Gait {
  feet = [new Foot(), new Foot()] as const;
  /** 0..1, left foot lands at 0 and the right at 0.5. */
  phase = 0;
  speed = 0;
  /** The same, without the jolts, for how the body carries itself. */
  pace = 0;
  /** Part of the cycle each foot is down. */
  duty = 0.6;
  /** 0 standing .. 1 stepping properly. */
  moving = 0;
  private dir = new T.Vector3(0, 0, 1);
  private side = new T.Vector3();
  private goal = new T.Vector3();
  private o = new T.Vector3();
  private under: Mover | null = null;
  private stale = true;
  private walked = false;

  /** The lift, barrow or bell they are standing on. */
  get on() {
    return this.under;
  }
  /** Feet are somewhere else now (air, a wall): forget where they stood. */
  lose() {
    this.stale = true;
    this.under = null;
  }
  private floor(solids: Solids, at: T.Vector3, base: number) {
    this.o.copy(at).y = base + 0.45;
    const h = solids.ray(this.o, down, 0.95);
    this.under = h?.mover ?? null;
    at.y = h && h.normal.y > 0.5 ? h.point.y : base;
    return at;
  }
  /** `size`: legs so much shorter go a little less far each step, and take more of them. */
  update(dt: number, p: Player, solids: Solids, size = 1) {
    const flat = Math.hypot(p.vel.x, p.vel.z);
    this.speed = flat;
    this.pace += (flat - this.pace) * (1 - Math.exp(-dt * 13));
    this.moving += (smooth(flat, 0.25, 1.1) - this.moving) * (1 - Math.exp(-dt * 16));
    if (flat > 0.2) this.dir.set(p.vel.x / flat, 0, p.vel.z / flat);
    const low = p.crouch ? 0.8 : 1;
    const stride = (0.42 + 0.27 * flat + 0.006 * flat * flat) * low * Math.sqrt(size);
    // A foot can only stay down for as long as the leg reaches it.
    const reach = Math.min(0.58 * size, stride * lerp(0.62, 0.26, clamp((flat - 1.2) / 5))) / 2;
    this.duty = (2 * reach) / stride;
    const walking = flat > 0.45;
    if (walking) {
      if (!this.walked) this.phase = this.duty; // set off with the left foot
      this.phase = (this.phase + (flat * dt) / stride) % 1;
    }
    this.walked = walking;
    this.side.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw)); // the hero's left

    for (let i = 0; i < 2; i++) {
      const f = this.feet[i],
        s = i ? -1 : 1,
        wide = (p.crouch ? 0.11 : lerp(0.082, 0.05, clamp((flat - 2) / 5))) * size;
      if (f.on && f.planted && !this.stale) {
        // The floor has gone somewhere, and what stands on it goes along: a lift, a barrow, a bell.
        f.at.copy(f.spot).applyMatrix4(f.on.matrix);
        f.yaw += wrap(heading(f.on) - f.turned);
      }
      if (this.stale) {
        this.floor(solids, f.at.copy(p.pos).addScaledVector(this.side, s * 0.085 * size), p.pos.y);
        f.yaw = p.yaw;
        f.pitch = f.lift = 0;
        f.planted = true;
        f.step = -1;
      }
      if (walking) {
        f.step = -1;
        const t = (this.phase + i * 0.5) % 1;
        if (t < this.duty) {
          const k = t / this.duty;
          this.goal.copy(p.pos).addScaledVector(this.dir, reach * (1 - 2 * k)).addScaledVector(this.side, s * wide);
          if (!f.planted) {
            f.at.copy(this.floor(solids, this.goal, p.pos.y));
            f.yaw = p.yaw + s * 0.08;
            f.planted = true;
          } else if (Math.hypot(this.goal.x - f.at.x, this.goal.z - f.at.z) > 0.22) {
            // Turned or braked harder than the leg allows: let the foot scuff after the body.
            f.at.lerp(this.floor(solids, this.goal, p.pos.y), 1 - Math.exp(-dt * 14));
          }
          f.lift = 0;
          f.pitch = lerp(-0.22, 0, clamp(k * 5)) + 0.75 * smooth(k, 0.55, 1);
        } else {
          if (f.planted) {
            f.planted = false;
            f.from.subVectors(f.at, p.pos);
            f.fromYaw = f.yaw;
          }
          const k = (t - this.duty) / (1 - this.duty),
            e = smooth(k);
          this.goal.copy(p.pos).addScaledVector(this.dir, reach).addScaledVector(this.side, s * wide);
          this.floor(solids, this.goal, p.pos.y).sub(p.pos);
          f.at.lerpVectors(f.from, this.goal, e).add(p.pos);
          f.yaw = f.fromYaw + wrap(p.yaw - f.fromYaw) * e;
          // Running heels kick up behind; walking feet barely clear the floor.
          const fast = clamp((flat - 1.5) / 4.5);
          f.lift = Math.sin(Math.PI * Math.pow(k, 0.8)) * lerp(0.055, 0.21, fast) * (p.crouch ? 0.7 : 1);
          f.pitch = lerp(0.75, lerp(0.75, 1.25, fast), clamp(k * 5)) * (1 - smooth(k, 0.25, 0.8)) - 0.22 * smooth(k, 0.6, 1);
        }
        continue;
      }
      // Standing: feet a little apart, left one ahead.
      const other = this.feet[1 - i];
      this.goal
        .copy(p.pos)
        .addScaledVector(this.side, s * (p.crouch ? 0.12 : 0.09) * size)
        .addScaledVector(this.o.crossVectors(this.side, UP), s * (p.crouch ? -0.09 : -0.045) * size);
      const toe = p.yaw + s * 0.22;
      if (!f.planted && f.step < 0) {
        f.step = 0.06;
        f.from.subVectors(f.at, p.pos);
        f.fromYaw = f.yaw;
        f.planted = true;
      }
      const far = Math.hypot(this.goal.x - f.at.x, this.goal.z - f.at.z);
      if (f.step < 0 && other.step < 0 && (far > 0.15 * size || Math.abs(wrap(toe - f.yaw)) > 0.6)) {
        f.step = 0;
        f.from.subVectors(f.at, p.pos);
        f.fromYaw = f.yaw;
      }
      if (f.step >= 0) {
        f.step += dt;
        const k = clamp(f.step / 0.17),
          e = smooth(k);
        this.floor(solids, this.goal, p.pos.y).sub(p.pos);
        f.at.lerpVectors(f.from, this.goal, e).add(p.pos);
        f.yaw = f.fromYaw + wrap(toe - f.fromYaw) * e;
        f.lift = Math.sin(Math.PI * k) * 0.05;
        f.pitch = Math.sin(Math.PI * k) * 0.35;
        if (k >= 1) f.step = -1;
      } else {
        f.lift = 0;
        f.pitch *= Math.exp(-dt * 20);
      }
    }
    for (const f of this.feet) {
      if (f.planted && f.step < 0) this.floor(solids, this.goal.copy(f.at), p.pos.y);
      f.on = f.planted && f.step < 0 ? this.under : null;
      if (!f.on) continue;
      f.spot.copy(f.at).applyMatrix4(f.on.inverse);
      f.turned = heading(f.on);
    }
    this.stale = false;
  }
}
